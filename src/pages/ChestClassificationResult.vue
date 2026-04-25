<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import PageFrame from '../partials/chest/PageFrame.vue';
import { classifyImage, isLoggedIn } from '../utils/chestApi';

const router = useRouter();
const selectedFile = ref(null);
const previewUrl = ref('https://file.upchh.cn/uploads/cxr-class/69eb8dfab86ad_efd664f2-0666-4422-9408-3ea22c3e2e34.png');
const loading = ref(false);
const errorMessage = ref('');
const result = ref({
  classification_id: 1777037881692010,
  user_id: 1777037881692,
  image_url: 'https://file.upchh.cn/uploads/cxr-class/69eb8dfab86ad_efd664f2-0666-4422-9408-3ea22c3e2e34.png',
  final_result: 'Normal',
  normal_prob: 0.93505859375,
  lung_opacity_prob: 0.010650634765625,
  nlo_nn_prob: 0.054412841796875,
  created_at: '2026-04-24T10:17:59+08:00',
});

const CLASS_COLOR_MAP = {
  Normal: '#5D7052',
  Lung_Opacity: '#C18C5D',
  No_Lung_Opacity_Not_Normal: '#3F5E6E',
};

function getDisplayLabel(label) {
  if (label === 'No_Lung_Opacity_Not_Normal') return 'No Lung Opacity Not Normal';
  return String(label || '').replace(/_/g, ' ');
}

onMounted(() => {
  if (!isLoggedIn()) {
    router.replace('/auth');
  }
});

onBeforeUnmount(() => {
  if (previewUrl.value && previewUrl.value.startsWith('blob:')) {
    URL.revokeObjectURL(previewUrl.value);
  }
});

function onSelectFile(event) {
  const file = event.target.files?.[0];
  result.value = null;
  errorMessage.value = '';

  if (!file) {
    selectedFile.value = null;
    previewUrl.value = '';
    return;
  }

  selectedFile.value = file;
  if (previewUrl.value && previewUrl.value.startsWith('blob:')) {
    URL.revokeObjectURL(previewUrl.value);
  }
  previewUrl.value = URL.createObjectURL(file);
}

async function runInference() {
  if (!selectedFile.value) {
    errorMessage.value = '请先上传一张胸部X光图像。';
    return;
  }

  loading.value = true;
  errorMessage.value = '';
  try {
    result.value = await classifyImage(selectedFile.value);
  } catch (error) {
    errorMessage.value = error.message || '分类推理失败，请稍后重试。';
  } finally {
    loading.value = false;
  }
}

const probabilities = computed(() => {
  if (!result.value) return [];
  return [
    {
      label: 'Normal',
      displayLabel: getDisplayLabel('Normal'),
      value: result.value.normal_prob,
      color: CLASS_COLOR_MAP.Normal,
    },
    {
      label: 'Lung_Opacity',
      displayLabel: getDisplayLabel('Lung_Opacity'),
      value: result.value.lung_opacity_prob,
      color: CLASS_COLOR_MAP.Lung_Opacity,
    },
    {
      label: 'No_Lung_Opacity_Not_Normal',
      displayLabel: getDisplayLabel('No_Lung_Opacity_Not_Normal'),
      value: result.value.nlo_nn_prob,
      color: CLASS_COLOR_MAP.No_Lung_Opacity_Not_Normal,
    },
  ];
});

const pieData = computed(() => {
  if (!probabilities.value.length) return [];

  const total = probabilities.value.reduce((sum, item) => sum + (Number(item.value) || 0), 0) || 1;

  return probabilities.value.map((item) => ({
    ...item,
    ratio: (Number(item.value) || 0) / total,
  }));
});

const pieGradient = computed(() => {
  if (!pieData.value.length) {
    return 'conic-gradient(#F0EBE5 0deg 360deg)';
  }

  let current = 0;
  const slices = pieData.value.map((item) => {
    const start = current;
    const end = start + item.ratio * 360;
    current = end;
    return `${item.color} ${start}deg ${end}deg`;
  });

  return `conic-gradient(${slices.join(', ')})`;
});

const pieCoreLabel = computed(() => {
  if (!result.value?.final_result) return '';
  if (result.value.final_result === 'No_Lung_Opacity_Not_Normal') return 'NLONN';
  return result.value.final_result;
});

function asPercent(value) {
  if (typeof value !== 'number') return '--';
  return `${(value * 100).toFixed(2)}%`;
}
</script>

<template>
  <PageFrame
    title="胸部X光分类"
    subtitle="上传图像后点击推理，系统将调用分类接口并展示三类概率与最终分类结果。"
  >
    <div class="grid gap-6 lg:grid-cols-2">
      <article class="organic-card organic-asym-1 p-6 md:p-8">
        <h2 class="text-2xl text-[#2C2C24]">上传与推理</h2>
        <p class="mt-2 text-[#78786C]">支持常见图片格式。上传后先本地预览，不立即请求后端。</p>

        <div class="mt-5 space-y-4">
          <div class="upload-zone">
            <input id="classification-upload" class="upload-zone-input" type="file" accept="image/*" @change="onSelectFile">
            <div class="upload-zone-content">
              <div class="upload-zone-top">
                <span class="upload-zone-badge">X-Ray Upload</span>
                <span class="upload-zone-action">点击或拖拽到这里上传</span>
              </div>
              <p class="upload-zone-title">上传胸部X光图像</p>
              <p class="upload-zone-meta">推荐 PNG/JPG/JPEG，系统会按原始比例展示。</p>
              <div class="upload-zone-fileline">
                <span class="upload-zone-filelabel">当前文件</span>
                <span class="upload-zone-filepill">{{ selectedFile ? selectedFile.name : 'a22c3e2e34.png' }}</span>
              </div>
            </div>
          </div>
          <button class="organic-btn organic-btn-primary" @click="runInference" :disabled="loading">
            {{ loading ? '推理中...' : '开始分类推理' }}
          </button>
          <p v-if="errorMessage" class="rounded-2xl p-3 text-sm bg-[#A85448]/10 text-[#A85448]">{{ errorMessage }}</p>
        </div>

        <div v-if="result" class="mt-6 rounded-[1.5rem] bg-[#F0EBE5]/65 p-5">
          <p class="text-sm text-[#78786C]">最终结果</p>
          <p class="text-2xl font-extrabold text-[#355030] mt-1">{{ result.final_result }}</p>

          <div class="mt-4 grid md:grid-cols-[12rem_1fr] gap-4 items-center">
            <div class="pie-chart-wrap" aria-label="分类结果饼状图">
              <div class="pie-chart" :style="{ background: pieGradient }"></div>
              <div class="pie-chart-core">{{ pieCoreLabel }}</div>
            </div>

            <div class="grid gap-2">
              <div
                v-for="item in pieData"
                :key="item.label"
                class="pie-legend-card p-3"
                :style="{ backgroundColor: item.color }"
              >
                <div class="flex items-center gap-3 text-sm font-bold text-white">
                  <span class="inline-flex items-center gap-2 min-w-0 flex-1">
                    <span class="pie-dot pie-dot-light"></span>
                    <span class="min-w-0 break-words">{{ item.displayLabel }}</span>
                  </span>
                  <span class="shrink-0 ml-2 tabular-nums">{{ asPercent(item.value) }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="mt-4 grid gap-3">
            <div v-for="item in probabilities" :key="`${item.label}-bar`" class="rounded-2xl bg-white/70 p-3">
              <div class="flex items-center justify-between text-xs font-bold text-[#78786C]">
                <span class="inline-flex items-center gap-2">
                  <span class="pie-dot" :style="{ backgroundColor: item.color }"></span>
                  {{ item.displayLabel }}
                </span>
                <span>{{ asPercent(item.value) }}</span>
              </div>
              <div class="mt-2 h-2 rounded-full overflow-hidden" :style="{ backgroundColor: `${item.color}2A` }">
                <div class="h-full transition-all duration-500" :style="{ width: asPercent(item.value), backgroundColor: item.color }"></div>
              </div>
            </div>
          </div>
        </div>
      </article>

      <article class="organic-card organic-asym-3 p-6 md:p-8 organic-surface">
        <h2 class="text-2xl text-[#2C2C24]">图像预览</h2>
        <div class="mt-5 image-preview-shell min-h-[18rem] p-4 md:p-5">
          <div class="image-preview-canvas image-preview-canvas-lg">
            <img v-if="previewUrl" :src="previewUrl" alt="X光预览图" class="image-preview-image image-preview-image-lg">
            <p v-else class="text-[#78786C]">请选择胸部X光图像</p>
          </div>
          <p class="mt-3 text-xs text-[#78786C]">预览按原始比例展示，不会被异形容器裁切。</p>
        </div>
      </article>
    </div>
  </PageFrame>
</template>

<style scoped>
.pie-chart-wrap {
  position: relative;
  height: 12rem;
  width: 12rem;
  margin: 0 auto;
}

.pie-chart {
  height: 100%;
  width: 100%;
  border-radius: 999px;
  border: 1px solid rgba(222, 216, 207, 0.8);
  box-shadow: 0 10px 24px -16px rgba(93, 112, 82, 0.5);
}

.pie-chart-core {
  position: absolute;
  inset: 25%;
  border-radius: 999px;
  background: #fdfcf8;
  border: 1px solid rgba(222, 216, 207, 0.9);
  display: grid;
  place-items: center;
  text-align: center;
  font-size: 0.7rem;
  color: #4a4a40;
  font-weight: 800;
  padding: 0.4rem;
  line-height: 1.2;
}

.pie-legend-card {
  border-radius: 1rem;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.24);
}

.pie-dot {
  height: 0.7rem;
  width: 0.7rem;
  border-radius: 999px;
}

.pie-dot-light {
  background: rgba(255, 255, 255, 0.9);
}
</style>
