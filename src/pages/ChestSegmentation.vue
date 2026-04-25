<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import PageFrame from '../partials/chest/PageFrame.vue';
import { isLoggedIn, segmentImage } from '../utils/chestApi';

const router = useRouter();
const selectedFile = ref(null);
const previewUrl = ref('');
const loading = ref(false);
const errorMessage = ref('');
const outputUrl = ref('');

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
    errorMessage.value = '请先上传一张图像。';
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
</script>

<template>
  <PageFrame
    title="胸部X光分割"
    subtitle="点击推理后将图像传输至分割接口，返回分割结果图并生成推理记录。"
  >
    <div class="grid gap-6 lg:grid-cols-2">
      <article class="organic-card organic-asym-2 p-6 md:p-8">
        <h2 class="text-2xl text-[#2C2C24]">上传图像</h2>
        <p class="mt-2 text-[#78786C]">分割结果图像会由后端存储并返回 output_url。</p>

        <div class="mt-5 space-y-4">
          <div class="upload-zone">
            <input id="segmentation-upload" class="upload-zone-input" type="file" accept="image/*" @change="onSelectFile">
            <div class="upload-zone-content">
              <div class="upload-zone-top">
                <span class="upload-zone-badge">Segmentation Input</span>
                <span class="upload-zone-action">点击或拖拽到这里上传</span>
              </div>
              <p class="upload-zone-title">上传待分割胸片</p>
              <p class="upload-zone-meta">上传后先显示原图，再返回分割结果图。</p>
              <div class="upload-zone-fileline">
                <span class="upload-zone-filelabel">当前文件</span>
                <span class="upload-zone-filepill">{{ selectedFile ? selectedFile.name : '未选择图像文件' }}</span>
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
        <h2 class="text-2xl text-[#2C2C24]">结果对比</h2>
        <div class="mt-5 grid gap-4 sm:grid-cols-2">
          <div class="image-preview-shell p-3">
            <p class="text-sm font-bold text-[#4A4A40] mb-2">原图</p>
            <div class="image-preview-canvas image-preview-canvas-md">
              <img v-if="previewUrl" :src="previewUrl" alt="原图" class="image-preview-image image-preview-image-md">
              <p v-else class="text-[#78786C] text-sm">暂无</p>
            </div>
          </div>

          <div class="image-preview-shell p-3">
            <p class="text-sm font-bold text-[#4A4A40] mb-2">分割结果</p>
            <div class="image-preview-canvas image-preview-canvas-md">
              <img v-if="outputUrl" :src="outputUrl" alt="分割结果" class="image-preview-image image-preview-image-md">
              <p v-else class="text-[#78786C] text-sm">等待推理</p>
            </div>
          </div>
        </div>
      </article>
    </div>
  </PageFrame>
</template>
