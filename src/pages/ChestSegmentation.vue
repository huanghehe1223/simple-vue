<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import PageFrame from '../partials/chest/PageFrame.vue';
import { isLoggedIn, segmentImage } from '../utils/chestApi';

const router = useRouter();
const selectedFile = ref(null);
const previewUrl = ref('');
const loading = ref(false);
const errorMessage = ref('');
const outputUrl = ref('');
const previewDialog = ref({
  open: false,
  type: 'original',
});

const previewTitle = computed(() => {
  if (previewDialog.value.type === 'original') return '原图预览';
  if (previewDialog.value.type === 'mask') return '掩码图像预览';
  return '分割叠加图预览';
});

onMounted(() => {
  window.addEventListener('keydown', onWindowKeydown);

  if (!isLoggedIn()) {
    router.replace('/auth');
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onWindowKeydown);
  document.body.style.overflow = '';

  if (previewUrl.value && previewUrl.value.startsWith('blob:')) {
    URL.revokeObjectURL(previewUrl.value);
  }
});

watch(
  () => previewDialog.value.open,
  (open) => {
    document.body.style.overflow = open ? 'hidden' : '';
  },
);

function onSelectFile(event) {
  const file = event.target.files?.[0];
  errorMessage.value = '';
  outputUrl.value = '';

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
    errorMessage.value = '请先上传一张胸片图像。';
    return;
  }

  loading.value = true;
  errorMessage.value = '';
  try {
    const response = await segmentImage(selectedFile.value);
    outputUrl.value = response.output_url;
  } catch (error) {
    errorMessage.value = error.message || '分割推理失败，请稍后重试。';
  } finally {
    loading.value = false;
  }
}

function canOpenPreview(type) {
  if (type === 'original') return Boolean(previewUrl.value);
  if (type === 'mask') return Boolean(outputUrl.value);
  return Boolean(previewUrl.value || outputUrl.value);
}

function openPreview(type) {
  if (!canOpenPreview(type)) return;

  previewDialog.value = {
    open: true,
    type,
  };
}

function closePreview() {
  previewDialog.value = {
    ...previewDialog.value,
    open: false,
  };
}

function onWindowKeydown(event) {
  if (event.key === 'Escape' && previewDialog.value.open) {
    closePreview();
  }
}

function onPreviewKeydown(event, type) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    openPreview(type);
  }
}
</script>

<template>
  <PageFrame
    title="胸部 X 光分割"
    subtitle="上传胸片图像后，系统会返回掩码结果，并展示原图、掩码图像与分割叠加图。"
  >
    <div class="grid gap-6 lg:grid-cols-2">
      <article class="organic-card organic-asym-2 p-6 md:p-8">
        <h2 class="text-2xl text-[#2C2C24]">上传待分割图像</h2>
        <p class="mt-2 text-[#78786C]">分割结果图像会由后端存储并返回 `output_url`。</p>

        <div class="mt-5 space-y-4">
          <div class="upload-zone">
            <input id="segmentation-upload" class="upload-zone-input" type="file" accept="image/*" @change="onSelectFile">
            <div class="upload-zone-content">
              <div class="upload-zone-top">
                <span class="upload-zone-badge">Segmentation Input</span>
                <span class="upload-zone-action">点击或拖拽文件到此区域上传</span>
              </div>
              <p class="upload-zone-title">支持常见图像格式</p>
              <p class="upload-zone-meta">建议上传清晰胸片，系统将输出分割掩码并生成叠加预览。</p>
              <div class="upload-zone-fileline">
                <span class="upload-zone-filelabel">已选文件</span>
                <span class="upload-zone-filepill">{{ selectedFile ? selectedFile.name : '尚未选择图像文件' }}</span>
              </div>
            </div>
          </div>

          <button class="organic-btn organic-btn-primary" @click="runInference" :disabled="loading">
            {{ loading ? '分割中...' : '开始分割推理' }}
          </button>
          <p v-if="errorMessage" class="rounded-2xl p-3 text-sm bg-[#A85448]/10 text-[#A85448]">{{ errorMessage }}</p>
        </div>
      </article>

      <article class="organic-card organic-asym-1 p-6 md:p-8 organic-surface">
        <h2 class="text-2xl text-[#2C2C24]">分割效果展示</h2>

        <div class="mt-5 grid gap-4 md:grid-cols-3">
          <div
            class="image-preview-shell p-3 preview-trigger"
            role="button"
            tabindex="0"
            @click="openPreview('original')"
            @keydown="onPreviewKeydown($event, 'original')"
          >
            <p class="text-sm font-bold text-[#4A4A40] mb-2">原图</p>
            <div class="image-preview-canvas image-preview-canvas-md">
              <img v-if="previewUrl" :src="previewUrl" alt="原图" class="image-preview-image image-preview-image-md">
              <p v-else class="text-[#78786C] text-sm">暂无图像</p>
            </div>
            <p class="preview-tip">点击放大预览</p>
          </div>

          <div
            class="image-preview-shell p-3 preview-trigger"
            role="button"
            tabindex="0"
            @click="openPreview('mask')"
            @keydown="onPreviewKeydown($event, 'mask')"
          >
            <p class="text-sm font-bold text-[#4A4A40] mb-2">掩码图像</p>
            <div class="image-preview-canvas image-preview-canvas-md">
              <img v-if="outputUrl" :src="outputUrl" alt="掩码图像" class="image-preview-image image-preview-image-md">
              <p v-else class="text-[#78786C] text-sm">等待推理结果</p>
            </div>
            <p class="preview-tip">点击放大预览</p>
          </div>

          <div
            class="image-preview-shell p-3 preview-trigger"
            role="button"
            tabindex="0"
            @click="openPreview('overlay')"
            @keydown="onPreviewKeydown($event, 'overlay')"
          >
            <p class="text-sm font-bold text-[#4A4A40] mb-2">分割叠加图</p>
            <div class="image-preview-canvas image-preview-canvas-md seg-overlay-canvas">
              <template v-if="previewUrl && outputUrl">
                <img :src="previewUrl" alt="原图叠加底图" class="image-preview-image image-preview-image-md seg-overlay-base-image">
                <img :src="outputUrl" alt="分割叠加图" class="image-preview-image image-preview-image-md seg-overlay-image">
              </template>
              <img v-else-if="outputUrl" :src="outputUrl" alt="分割叠加图" class="image-preview-image image-preview-image-md">
              <p v-else class="text-[#78786C] text-sm">等待推理结果</p>
            </div>
            <p class="preview-tip">点击放大预览</p>
          </div>
        </div>
      </article>
    </div>

    <div
      v-if="previewDialog.open"
      class="preview-modal-backdrop"
      @click="closePreview"
    >
      <section
        class="preview-modal-panel organic-card"
        role="dialog"
        aria-modal="true"
        :aria-label="previewTitle"
        @click.stop
      >
        <header class="flex items-start justify-between gap-4">
          <div>
            <p class="text-xs uppercase tracking-[0.1em] text-[#78786C] font-bold">Preview</p>
            <h3 class="text-2xl text-[#2C2C24] mt-1">{{ previewTitle }}</h3>
          </div>
          <button class="organic-btn organic-btn-outline preview-close" @click="closePreview">
            关闭
          </button>
        </header>

        <div class="mt-5">
          <div v-if="previewDialog.type === 'original'" class="image-preview-canvas preview-canvas-xl">
            <img v-if="previewUrl" :src="previewUrl" alt="原图大图预览" class="image-preview-image preview-image-xl">
            <p v-else class="text-[#78786C] text-sm">暂无原图</p>
          </div>

          <div v-else-if="previewDialog.type === 'mask'" class="image-preview-canvas preview-canvas-xl">
            <img v-if="outputUrl" :src="outputUrl" alt="掩码图像大图预览" class="image-preview-image preview-image-xl">
            <p v-else class="text-[#78786C] text-sm">暂无掩码图像</p>
          </div>

          <div v-else class="image-preview-canvas preview-canvas-xl seg-overlay-canvas">
            <template v-if="previewUrl && outputUrl">
              <img :src="previewUrl" alt="原图叠加底图大图预览" class="image-preview-image preview-image-xl seg-overlay-base-image">
              <img :src="outputUrl" alt="分割叠加大图预览" class="image-preview-image preview-image-xl seg-overlay-image">
            </template>
            <img v-else-if="outputUrl" :src="outputUrl" alt="分割叠加大图预览" class="image-preview-image preview-image-xl">
            <p v-else class="text-[#78786C] text-sm">暂无分割结果</p>
          </div>
        </div>
      </section>
    </div>
  </PageFrame>
</template>

<style scoped>
.preview-trigger {
  cursor: pointer;
  transition: all 300ms ease;
}

.preview-trigger:hover {
  transform: translateY(-2px);
  box-shadow: 0 18px 32px -20px rgba(93, 112, 82, 0.5);
}

.preview-trigger:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px rgba(93, 112, 82, 0.3);
}

.preview-tip {
  margin: 0.55rem 0 0;
  font-size: 0.75rem;
  color: #78786c;
}

.seg-overlay-canvas {
  position: relative;
  isolation: isolate;
  --overlay-inset: 0.75rem;
}

.seg-overlay-base-image,
.seg-overlay-image {
  position: absolute;
  inset: var(--overlay-inset);
  width: calc(100% - (var(--overlay-inset) * 2));
  height: calc(100% - (var(--overlay-inset) * 2));
  object-fit: contain;
  border-radius: 0.75rem;
}

.seg-overlay-base-image {
  z-index: 1;
}

.seg-overlay-image {
  z-index: 2;
  mix-blend-mode: screen;
  opacity: 0.86;
  filter: sepia(1) saturate(3.2) hue-rotate(48deg) brightness(0.9) contrast(1.12);
  pointer-events: none;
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
  width: min(64rem, 100%);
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

.preview-canvas-xl {
  min-height: 28rem;
}

.preview-image-xl {
  max-height: 26rem;
}
</style>
