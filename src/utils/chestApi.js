const TOKEN_KEY = 'chestai_token';
const USER_KEY = 'chestai_user';
const RECORD_KEYS = {
  classification: 'chestai_records_classification',
  segmentation: 'chestai_records_segmentation',
  report: 'chestai_records_report',
};

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
const MOCK_UPLOAD_URL = import.meta.env.VITE_MOCK_UPLOAD_URL || 'https://file.upchh.cn/upload_single.php';
const MOCK_UPLOAD_YEAR = import.meta.env.VITE_MOCK_UPLOAD_YEAR || '123456789hh';
const MOCK_UPLOAD_DIR_PREFIX = import.meta.env.VITE_MOCK_UPLOAD_DIR_PREFIX || 'chestai';

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function safeDirectoryName(raw) {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_.-]/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 64);

  return cleaned || 'default';
}

async function uploadMockImage(file, task) {
  const username = getCurrentUser()?.username || 'guest';
  const directory = safeDirectoryName(`${MOCK_UPLOAD_DIR_PREFIX}_${task}_${username}`);

  const formData = new FormData();
  formData.append('year', MOCK_UPLOAD_YEAR);
  formData.append('directory', directory);
  formData.append('file', file, file?.name || `${task}.png`);

  const response = await fetch(MOCK_UPLOAD_URL, {
    method: 'POST',
    body: formData,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch (_) {
    throw new Error('图片上传服务返回格式错误');
  }

  if (!response.ok) {
    throw new Error(payload?.error || '图片上传失败');
  }

  if (!payload?.url) {
    throw new Error(payload?.error || '图片上传失败，未返回 URL');
  }

  return payload.url;
}

function sampleClassification() {
  const a = Number((Math.random() * 0.7 + 0.2).toFixed(4));
  const b = Number((Math.random() * (1 - a)).toFixed(4));
  const c = Number((1 - a - b).toFixed(4));
  const tuple = [
    { label: 'Normal', value: a },
    { label: 'Lung_Opacity', value: b },
    { label: 'No_Lung_Opacity_Not_Normal', value: c },
  ].sort((x, y) => y.value - x.value);

  return {
    normal_prob: tuple.find((x) => x.label === 'Normal').value,
    lung_opacity_prob: tuple.find((x) => x.label === 'Lung_Opacity').value,
    nlo_nn_prob: tuple.find((x) => x.label === 'No_Lung_Opacity_Not_Normal').value,
    final_result: tuple[0].label,
  };
}

function nowIso() {
  return new Date().toISOString();
}

function pushRecord(type, record) {
  const key = RECORD_KEYS[type];
  const oldRecords = readJson(key, []);
  writeJson(key, [record, ...oldRecords]);
}

function getRecords(type) {
  return readJson(RECORD_KEYS[type], []);
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };
  const isFormData = options.body instanceof FormData;

  if (!isFormData && options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method || 'GET',
    headers,
    body: isFormData || !options.body ? options.body : JSON.stringify(options.body),
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch (_) {
    payload = null;
  }

  if (!response.ok) {
    const message = payload?.message || '请求失败';
    throw new Error(message);
  }

  return payload;
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function getCurrentUser() {
  return readJson(USER_KEY, null);
}

export function isLoggedIn() {
  return Boolean(getToken());
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export async function registerUser(payload) {
  if (!USE_MOCK) {
    return request('/api/auth/register', { method: 'POST', body: payload });
  }

  const users = readJson('chestai_users', []);
  const exists = users.some((u) => u.username === payload.username);
  if (exists) {
    throw new Error('用户名已存在');
  }

  const newUser = {
    id: Date.now(),
    username: payload.username,
    password: payload.password,
    created_at: nowIso(),
  };

  writeJson('chestai_users', [newUser, ...users]);
  return { message: '注册成功' };
}

export async function loginUser(payload) {
  if (!USE_MOCK) {
    const data = await request('/api/auth/login', { method: 'POST', body: payload });
    localStorage.setItem(TOKEN_KEY, data.token);
    writeJson(USER_KEY, data.user || { username: payload.username });
    return data;
  }

  const users = readJson('chestai_users', []);
  const user = users.find((u) => u.username === payload.username && u.password === payload.password);
  if (!user) {
    throw new Error('用户名或密码错误');
  }

  const token = `mock-token-${user.id}-${Date.now()}`;
  localStorage.setItem(TOKEN_KEY, token);
  writeJson(USER_KEY, { id: user.id, username: user.username });
  return { token, user: { id: user.id, username: user.username } };
}

export async function classifyImage(file) {
  if (!USE_MOCK) {
    const formData = new FormData();
    formData.append('image', file);
    return request('/api/inference/classification', { method: 'POST', body: formData });
  }

  const imageUrl = await uploadMockImage(file, 'classification');
  const result = sampleClassification();
  const record = {
    classification_id: Date.now(),
    user_id: getCurrentUser()?.id || 0,
    image_url: imageUrl,
    ...result,
    created_at: nowIso(),
  };
  pushRecord('classification', record);
  return record;
}

export async function segmentImage(file) {
  if (!USE_MOCK) {
    const formData = new FormData();
    formData.append('image', file);
    return request('/api/inference/segmentation', { method: 'POST', body: formData });
  }

  const imageUrl = await uploadMockImage(file, 'seg_input');
  const outputUrl = await uploadMockImage(file, 'seg_output');
  const record = {
    segmentation_id: Date.now(),
    user_id: getCurrentUser()?.id || 0,
    image_url: imageUrl,
    output_url: outputUrl,
    created_at: nowIso(),
  };
  pushRecord('segmentation', record);
  return record;
}

export async function generateReport(file) {
  if (!USE_MOCK) {
    const formData = new FormData();
    formData.append('image', file);
    return request('/api/inference/report', { method: 'POST', body: formData });
  }

  const imageUrl = await uploadMockImage(file, 'report');
  const labels = ['双肺纹理增粗', '右下肺可疑斑片影', '心影大小未见明显异常', '未见明显胸腔积液'];
  const report = `【影像所见】${labels.sort(() => Math.random() - 0.5).slice(0, 3).join('；')}。\n【印象】建议结合临床进一步评估。`;
  const record = {
    report_id: Date.now(),
    user_id: getCurrentUser()?.id || 0,
    image_url: imageUrl,
    output_report: report,
    created_at: nowIso(),
  };
  pushRecord('report', record);
  return record;
}

export async function getClassificationRecords() {
  if (!USE_MOCK) {
    return request('/api/records/classification');
  }
  return getRecords('classification');
}

export async function getSegmentationRecords() {
  if (!USE_MOCK) {
    return request('/api/records/segmentation');
  }
  return getRecords('segmentation');
}

export async function getReportRecords() {
  if (!USE_MOCK) {
    return request('/api/records/report');
  }
  return getRecords('report');
}
