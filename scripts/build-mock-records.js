import fs from 'node:fs';

const raw = JSON.parse(fs.readFileSync('random20_infer_upload_results.json', 'utf8'));
const top10 = raw.slice(0, 10);

const userId = 1777037881692;
const start = new Date('2026-04-24T10:12:01+08:00').getTime();
const end = new Date('2026-04-24T10:17:59+08:00').getTime();

function toBeijingIso(ms) {
  const bj = new Date(ms + 8 * 60 * 60 * 1000);
  const y = bj.getUTCFullYear();
  const m = String(bj.getUTCMonth() + 1).padStart(2, '0');
  const d = String(bj.getUTCDate()).padStart(2, '0');
  const h = String(bj.getUTCHours()).padStart(2, '0');
  const mm = String(bj.getUTCMinutes()).padStart(2, '0');
  const s = String(bj.getUTCSeconds()).padStart(2, '0');
  return `${y}-${m}-${d}T${h}:${mm}:${s}+08:00`;
}

function avoidWholeMinute(ms) {
  const sec = new Date(ms).getUTCSeconds();
  if (sec !== 0) return ms;
  if (ms + 1000 <= end) return ms + 1000;
  return ms - 1000;
}

const ascendingTimes = top10.map((_, idx) => {
  if (top10.length === 1) return avoidWholeMinute(start);
  const point = start + Math.round(((end - start) * idx) / (top10.length - 1));
  return avoidWholeMinute(point);
});

// 页面当前按数组顺序展示，这里输出“最新在前”。
const records = top10.map((item, idx) => {
  const ts = ascendingTimes[ascendingTimes.length - 1 - idx];
  return {
    classification_id: 1777037881692000 + (top10.length - idx),
    user_id: userId,
    image_url: item.image_url,
    final_result: item.final_result,
    normal_prob: Number(item.normal_prob ?? 0),
    lung_opacity_prob: Number(item.lung_opacity_prob ?? 0),
    nlo_nn_prob: Number(item.nlo_nn_prob ?? 0),
    created_at: toBeijingIso(ts),
  };
});

fs.writeFileSync('mock_classification_records.json', JSON.stringify(records, null, 2), 'utf8');
console.log('done:', records.length, records[0]?.created_at, records.at(-1)?.created_at);
