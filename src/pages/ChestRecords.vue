<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import PageFrame from '../partials/chest/PageFrame.vue';
import {
  getClassificationRecords,
  getReportRecords,
  getSegmentationRecords,
  isLoggedIn,
} from '../utils/chestApi';

const router = useRouter();
const loading = ref(false);
const errorMessage = ref('');
const activeTab = ref('classification');

const classificationRecords = ref([]);
const segmentationRecords = ref([]);
const reportRecords = ref([]);
const previewDialog = ref({
  open: false,
  tab: 'classification',
  item: null,
});

const tabList = computed(() => [
  { key: 'classification', label: '分类记录', count: classificationRecords.value.length },
  { key: 'segmentation', label: '分割记录', count: segmentationRecords.value.length },
  { key: 'report', label: '报告记录', count: reportRecords.value.length },
]);

onMounted(() => {
  window.addEventListener('keydown', onWindowKeydown);

  if (!isLoggedIn()) {
    router.replace('/auth');
    return;
  }

  refreshAll();
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onWindowKeydown);
  document.body.style.overflow = '';
});

watch(
  () => previewDialog.value.open,
  (open) => {
    document.body.style.overflow = open ? 'hidden' : '';
  },
);

async function refreshAll() {
  loading.value = true;
  errorMessage.value = '';
  try {
    const [cls, seg, rep] = await Promise.all([
      getClassificationRecords(),
      getSegmentationRecords(),
      getReportRecords(),
    ]);

    classificationRecords.value = Array.isArray(cls) ? cls : cls?.records || [];
    segmentationRecords.value = Array.isArray(seg) ? seg : seg?.records || [];
    reportRecords.value = Array.isArray(rep) ? rep : rep?.records || [];
  } catch (error) {
    errorMessage.value = error.message || '加载记录失败，请稍后重试。';
  } finally {
    loading.value = false;
  }
}

const currentRecords = computed(() => {
  if (activeTab.value === 'classification') return classificationRecords.value;
  if (activeTab.value === 'segmentation') return segmentationRecords.value;
  return reportRecords.value;
});

function formatTime(value) {
  if (!value) return '--';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function getRecordKey(item) {
  return item.classification_id || item.segmentation_id || item.report_id || `${item.created_at}-${item.image_url}`;
}

function normalizeLabel(value) {
  if (!value) return '--';
  return String(value).replace(/_/g, ' ');
}

function toPercent(value) {
  return `${(Number(value || 0) * 100).toFixed(2)}%`;
}

function getClassProbabilities(item) {
  return [
    { label: 'Normal', value: item.normal_prob, color: '#5D7052' },
    { label: 'Lung Opacity', value: item.lung_opacity_prob, color: '#C18C5D' },
    { label: 'No Lung Opacity Not Normal', value: item.nlo_nn_prob, color: '#3F5E6E' },
  ];
}

function getRecordId(item) {
  const rawId = item.segmentation_id || item.classification_id || item.report_id;
  if (!rawId) return '--';
  const raw = String(rawId);
  return raw.length > 8 ? raw.slice(-8) : raw;
}

function openPreview(item) {
  previewDialog.value = {
    open: true,
    tab: activeTab.value,
    item,
  };
}

function closePreview() {
  previewDialog.value = {
    ...previewDialog.value,
    open: false,
    item: null,
  };
}

function onWindowKeydown(event) {
  if (event.key === 'Escape' && previewDialog.value.open) {
    closePreview();
  }
}

function onCardKeydown(event, item) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    openPreview(item);
  }
}
</script>

<template>
  <PageFrame
    title="胸片历史记录"
    subtitle="统一查看分类、分割与报告结果，支持快速切换与回顾。"
    max-width="max-w-7xl"
  >
    <article class="records-shell organic-card p-5 md:p-8">
      <div class="records-blob records-blob-a" aria-hidden="true"></div>
      <div class="records-blob records-blob-b" aria-hidden="true"></div>

      <div class="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div class="flex gap-2 bg-[#F0EBE5]/75 rounded-full p-1 w-full md:w-auto overflow-x-auto border border-[#DED8CF]/80">
          <button
            v-for="tab in tabList"
            :key="tab.key"
            class="h-10 px-4 rounded-full text-sm font-bold whitespace-nowrap transition-all duration-300"
            :class="activeTab === tab.key
              ? 'bg-[#5D7052] text-[#F3F4F1] shadow-[0_6px_18px_-8px_rgba(93,112,82,0.6)]'
              : 'text-[#4A4A40] hover:bg-white/70'"
            @click="activeTab = tab.key"
          >
            {{ tab.label }} ({{ tab.count }})
          </button>
        </div>

        <button class="organic-btn organic-btn-outline md:w-auto shrink-0" @click="refreshAll" :disabled="loading">
          {{ loading ? '刷新中...' : '刷新记录' }}
        </button>
      </div>

      <p v-if="errorMessage" class="relative z-10 mt-4 rounded-2xl p-3 text-sm bg-[#A85448]/10 text-[#A85448]">{{ errorMessage }}</p>

      <template v-if="currentRecords.length">
        <div v-if="activeTab === 'segmentation'" class="relative z-10 mt-6 grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          <article
            v-for="item in currentRecords"
            :key="getRecordKey(item)"
            class="seg-record-card transition-all duration-300 hover:-translate-y-1"
            role="button"
            tabindex="0"
            @click="openPreview(item)"
            @keydown="onCardKeydown($event, item)"
          >
            <header class="flex items-center justify-between gap-3">
              <div class="min-w-0">
                <p class="text-[0.76rem] uppercase tracking-[0.14em] text-[#78786C] font-extrabold">Segmentation</p>
                <p class="text-sm text-[#4A4A40] mt-1 truncate">时间：{{ formatTime(item.created_at) }}</p>
              </div>
              <!-- <span class="seg-id-pill">#{{ getRecordId(item) }}</span> -->
            </header>

            <div class="mt-4 grid gap-3 md:grid-cols-2">
              <section class="seg-pane">
                <p class="seg-pane-title">原始图像</p>
                <div class="image-preview-canvas segmentation-canvas">
                  <img
                    v-if="item.image_url"
                    :src="item.image_url"
                    alt="原始胸片"
                    class="image-preview-image seg-image"
                  >
                  <p v-else class="text-sm text-[#78786C]">暂无原图</p>
                </div>
              </section>

              <section class="seg-pane">
                <p class="seg-pane-title">分割叠加</p>
                <div class="image-preview-canvas segmentation-canvas seg-overlay-canvas">
                  <template v-if="item.image_url && item.output_url">
                    <img :src="item.image_url" alt="原图叠加底图" class="image-preview-image seg-image">
                    <img :src="item.output_url" alt="分割掩膜叠加图" class="image-preview-image seg-overlay-image">
                  </template>
                  <img
                    v-else-if="item.output_url"
                    :src="item.output_url"
                    alt="分割掩膜图"
                    class="image-preview-image seg-image"
                  >
                  <p v-else class="text-sm text-[#78786C]">暂无分割输出</p>
                </div>
              </section>
            </div>

            <footer class="mt-3 flex items-center justify-between gap-3">
              <span class="seg-status">Chest Mask</span>
              <span class="text-xs text-[#78786C]">点击卡片可放大查看</span>
            </footer>
          </article>
        </div>

        <div v-else class="relative z-10 mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <article
            v-for="item in currentRecords"
            :key="getRecordKey(item)"
            class="organic-card organic-surface p-4 rounded-[1.75rem] transition-all duration-300 hover:-translate-y-1"
            role="button"
            tabindex="0"
            @click="openPreview(item)"
            @keydown="onCardKeydown($event, item)"
          >
            <div class="image-preview-canvas image-preview-canvas-sm">
              <img
                v-if="item.image_url"
                :src="item.image_url"
                alt="记录图像预览"
                class="image-preview-image image-preview-image-sm"
              >
              <p v-else class="text-sm text-[#78786C]">暂无图像</p>
            </div>

            <div class="mt-3 text-sm text-[#4A4A40]">
              <p class="text-[#78786C]">时间：{{ formatTime(item.created_at) }}</p>

              <template v-if="activeTab === 'classification'">
                <div class="mt-3 p-3 rounded-2xl bg-white/70 border border-[#DED8CF]/70">
                  <p class="text-xs uppercase tracking-[0.08em] text-[#78786C] font-bold">最终分类</p>
                  <p class="mt-1 text-base font-extrabold text-[#355030] break-words">{{ normalizeLabel(item.final_result) }}</p>
                </div>

                <div class="mt-3 grid gap-2">
                  <div v-for="prob in getClassProbabilities(item)" :key="`${getRecordKey(item)}-${prob.label}`" class="rounded-2xl bg-white/70 p-2.5 border border-[#DED8CF]/65">
                    <div class="flex items-center justify-between text-xs text-[#78786C]">
                      <span>{{ prob.label }}</span>
                      <span class="font-bold tabular-nums text-[#4A4A40]">{{ toPercent(prob.value) }}</span>
                    </div>
                    <div class="mt-2 h-2 rounded-full overflow-hidden" :style="{ backgroundColor: `${prob.color}2A` }">
                      <div class="h-full transition-all duration-500" :style="{ width: toPercent(prob.value), backgroundColor: prob.color }"></div>
                    </div>
                  </div>
                </div>
              </template>

              <template v-else>
                <p class="mt-3 rounded-xl bg-white/75 p-3 leading-6 border border-[#DED8CF]/70 report-text">
                  {{ item.output_report || '暂无报告内容。' }}
                </p>
              </template>
            </div>
          </article>
        </div>
      </template>

      <div v-else class="relative z-10 mt-8 rounded-[1.75rem] bg-[#F0EBE5]/60 p-8 text-center text-[#78786C] border border-[#DED8CF]/70">
        当前暂无记录，完成一次推理后会显示在这里。
      </div>
    </article>

    <div
      v-if="previewDialog.open"
      class="preview-modal-backdrop"
      @click="closePreview"
    >
      <section
        class="preview-modal-panel organic-card"
        role="dialog"
        aria-modal="true"
        aria-label="记录放大预览"
        @click.stop
      >
        <header class="flex items-start justify-between gap-4">
          <div>
            <p class="text-xs uppercase tracking-[0.1em] text-[#78786C] font-bold">Preview</p>
            <h3 class="text-2xl text-[#2C2C24] mt-1">
              {{ previewDialog.tab === 'segmentation' ? '分割记录预览' : previewDialog.tab === 'classification' ? '分类记录预览' : '报告记录预览' }}
            </h3>
            <p class="text-sm text-[#78786C] mt-1">
              时间：{{ formatTime(previewDialog.item?.created_at) }}
            </p>
          </div>
          <button class="organic-btn organic-btn-outline preview-close" @click="closePreview">
            关闭
          </button>
        </header>

        <template v-if="previewDialog.tab === 'segmentation'">
          <div class="mt-5 grid gap-4 lg:grid-cols-2">
            <section class="seg-pane">
              <p class="seg-pane-title">原始图像</p>
              <div class="image-preview-canvas preview-canvas-lg">
                <img
                  v-if="previewDialog.item?.image_url"
                  :src="previewDialog.item.image_url"
                  alt="分割原始图像大图预览"
                  class="image-preview-image preview-image-lg"
                >
                <p v-else class="text-sm text-[#78786C]">暂无原图</p>
              </div>
            </section>

            <section class="seg-pane">
              <p class="seg-pane-title">分割叠加</p>
              <div class="image-preview-canvas preview-canvas-lg seg-overlay-canvas">
                <template v-if="previewDialog.item?.image_url && previewDialog.item?.output_url">
                  <img :src="previewDialog.item.image_url" alt="分割叠加原图大图预览" class="image-preview-image preview-image-lg">
                  <img :src="previewDialog.item.output_url" alt="分割叠加掩膜大图预览" class="image-preview-image seg-overlay-image">
                </template>
                <img
                  v-else-if="previewDialog.item?.output_url"
                  :src="previewDialog.item.output_url"
                  alt="分割掩膜大图预览"
                  class="image-preview-image preview-image-lg"
                >
                <p v-else class="text-sm text-[#78786C]">暂无分割输出</p>
              </div>
            </section>
          </div>
        </template>

        <template v-else>
          <div class="mt-5 image-preview-canvas preview-canvas-xl">
            <img
              v-if="previewDialog.item?.image_url"
              :src="previewDialog.item.image_url"
              alt="记录大图预览"
              class="image-preview-image preview-image-xl"
            >
            <p v-else class="text-sm text-[#78786C]">暂无图像</p>
          </div>

          <template v-if="previewDialog.tab === 'classification'">
            <div class="mt-4 p-3 rounded-2xl bg-white/70 border border-[#DED8CF]/70">
              <p class="text-xs uppercase tracking-[0.08em] text-[#78786C] font-bold">最终分类</p>
              <p class="mt-1 text-base font-extrabold text-[#355030] break-words">{{ normalizeLabel(previewDialog.item?.final_result) }}</p>
            </div>

            <div class="mt-3 grid gap-2">
              <div
                v-for="prob in getClassProbabilities(previewDialog.item || {})"
                :key="`preview-${prob.label}`"
                class="rounded-2xl bg-white/70 p-2.5 border border-[#DED8CF]/65"
              >
                <div class="flex items-center justify-between text-xs text-[#78786C]">
                  <span>{{ prob.label }}</span>
                  <span class="font-bold tabular-nums text-[#4A4A40]">{{ toPercent(prob.value) }}</span>
                </div>
                <div class="mt-2 h-2 rounded-full overflow-hidden" :style="{ backgroundColor: `${prob.color}2A` }">
                  <div class="h-full transition-all duration-500" :style="{ width: toPercent(prob.value), backgroundColor: prob.color }"></div>
                </div>
              </div>
            </div>
          </template>

          <template v-else>
            <p class="mt-4 rounded-xl bg-white/75 p-4 leading-7 border border-[#DED8CF]/70 report-text">
              {{ previewDialog.item?.output_report || '暂无报告内容。' }}
            </p>
          </template>
        </template>
      </section>
    </div>
  </PageFrame>
</template>

<style scoped>
.records-shell {
  position: relative;
  overflow: hidden;
  border-radius: 2rem;
}

.records-blob {
  position: absolute;
  filter: blur(28px);
  pointer-events: none;
  opacity: 0.4;
}

.records-blob-a {
  right: -3.5rem;
  top: -2.5rem;
  width: 12rem;
  height: 12rem;
  border-radius: 38% 62% 52% 48% / 46% 44% 56% 54%;
  background: rgba(230, 220, 205, 0.82);
}

.records-blob-b {
  left: -2.5rem;
  bottom: -3.2rem;
  width: 11rem;
  height: 11rem;
  border-radius: 62% 38% 34% 66% / 44% 62% 38% 56%;
  background: rgba(93, 112, 82, 0.2);
}

.seg-record-card {
  border-radius: 2rem 1.65rem 2.25rem 1.85rem;
  border: 1px solid rgba(222, 216, 207, 0.82);
  background:
    radial-gradient(circle at 88% 15%, rgba(230, 220, 205, 0.45), transparent 42%),
    linear-gradient(145deg, rgba(240, 235, 229, 0.78), rgba(255, 255, 255, 0.9));
  box-shadow: 0 16px 30px -22px rgba(93, 112, 82, 0.55);
  padding: 1rem;
  cursor: pointer;
}

.seg-record-card:hover {
  box-shadow: 0 24px 42px -24px rgba(93, 112, 82, 0.48);
}

.seg-record-card:focus-visible,
.organic-surface[role='button']:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px rgba(93, 112, 82, 0.3);
}

.seg-id-pill {
  display: inline-flex;
  align-items: center;
  height: 1.75rem;
  padding: 0 0.75rem;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 800;
  color: #4a4a40;
  background: rgba(230, 220, 205, 0.75);
  border: 1px solid rgba(193, 140, 93, 0.35);
}

.seg-pane {
  border-radius: 1.25rem;
  padding: 0.5rem;
  border: 1px solid rgba(222, 216, 207, 0.75);
  background: rgba(255, 255, 255, 0.55);
}

.seg-pane-title {
  margin: 0 0 0.45rem;
  font-size: 0.75rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #78786c;
}

.segmentation-canvas {
  min-height: 12.5rem;
}

.seg-overlay-canvas {
  position: relative;
  isolation: isolate;
}

.seg-image {
  max-height: 11rem;
}

.seg-overlay-image {
  position: absolute;
  inset: 0.75rem;
  width: calc(100% - 1.5rem);
  height: calc(100% - 1.5rem);
  object-fit: contain;
  border-radius: 0.75rem;
  mix-blend-mode: screen;
  opacity: 0.86;
  filter: sepia(1) saturate(3.2) hue-rotate(48deg) brightness(0.9) contrast(1.12);
  pointer-events: none;
}

.seg-status {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  height: 1.7rem;
  padding: 0 0.8rem;
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #f3f4f1;
  background: #5d7052;
}

.report-text {
  white-space: pre-wrap;
}

.preview-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 80;
  background: rgba(44, 44, 36, 0.5);
  backdrop-filter: blur(6px);
  display: grid;
  place-items: center;
  padding: 1rem;
}

.preview-modal-panel {
  width: min(70rem, 100%);
  max-height: calc(100vh - 2rem);
  overflow: auto;
  border-radius: 2rem;
  padding: 1.25rem;
}

.preview-close {
  min-width: 5.25rem;
  height: 2.5rem;
  padding: 0 1rem;
}

.preview-canvas-lg {
  min-height: 22rem;
}

.preview-canvas-xl {
  min-height: 26rem;
}

.preview-image-lg {
  max-height: 20.5rem;
}

.preview-image-xl {
  max-height: 24rem;
}
</style>
