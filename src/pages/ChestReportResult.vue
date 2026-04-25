<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import PageFrame from '../partials/chest/PageFrame.vue';
import { generateReport, isLoggedIn } from '../utils/chestApi';

const router = useRouter();
const selectedFile = ref(null);
const defaultFileName = '0c5407a6-797d199a-ac8d23c8-a68a4e9f-745bca9a.jpg';
const previewUrl = ref('https://file.upchh.cn/uploads/cxr-segment/69ec8b573ccc5_525730dc-e5ef5012-11152b22-54b80c4f-0a06982b.jpg');
const loading = ref(false);
const errorMessage = ref('');
const reportText = ref('The heart is at the upper limits of normal size. The mediastinal and hilar contours appear within normal limits. There is a moderate degree of hyperinflation. The right hemidiaphragm is elevated. There is a vague nodular focus projecting over the right upper lung, but the lungs appear clear. There is no pleural effusion or pneumothorax. A moderate-to-severe compression deformity along the lower thoracic vertebral body appears unchanged.');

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
  reportText.value = '';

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
    errorMessage.value = '请先上传图像。';
    return;
  }

  loading.value = true;
  errorMessage.value = '';
  try {
    const response = await generateReport(selectedFile.value);
    reportText.value = response.output_report || '';
  } catch (error) {
    errorMessage.value = error.message || '报告生成失败，请稍后重试。';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <PageFrame
    title="诊断报告生成"
    subtitle="系统根据上传的胸部X光图像自动生成影像所见文本，并将结果保存到报告记录表。"
  >
    <div class="grid gap-6 lg:grid-cols-2">
      <article class="organic-card organic-asym-3 p-6 md:p-8">
        <h2 class="text-2xl text-[#2C2C24]">图像输入</h2>
        <div class="mt-5 space-y-4">
          <div class="upload-zone">
            <input id="report-result-upload" class="upload-zone-input" type="file" accept="image/*" @change="onSelectFile">
            <div class="upload-zone-content">
              <div class="upload-zone-top">
                <span class="upload-zone-badge">Report Input</span>
                <span class="upload-zone-action">点击或拖拽到这里上传</span>
              </div>
              <p class="upload-zone-title">上传胸部X光图像</p>
              <p class="upload-zone-meta">系统将结合图像内容自动生成影像所见文本。</p>
              <div class="upload-zone-fileline">
                <span class="upload-zone-filelabel">当前文件</span>
                <span class="upload-zone-filepill">{{ selectedFile ? selectedFile.name : defaultFileName }}</span>
              </div>
            </div>
          </div>
          <button class="organic-btn organic-btn-primary" @click="runInference" :disabled="loading">
            {{ loading ? '生成中...' : '生成诊断报告' }}
          </button>
          <p v-if="errorMessage" class="rounded-2xl p-3 text-sm bg-[#A85448]/10 text-[#A85448]">{{ errorMessage }}</p>
        </div>

        <div class="mt-5 image-preview-shell p-4">
          <div class="image-preview-canvas image-preview-canvas-lg">
            <img v-if="previewUrl" :src="previewUrl" alt="X光预览图" class="image-preview-image image-preview-image-lg">
            <p v-else class="text-[#78786C]">上传后在此预览</p>
          </div>
        </div>
      </article>

      <article class="organic-card organic-asym-1 p-6 md:p-8 organic-surface">
        <h2 class="text-2xl text-[#2C2C24]">自动生成结果</h2>
        <div class="mt-5 rounded-[1.5rem] border border-[#DED8CF] bg-white/75 p-5 min-h-[20rem]">
          <p v-if="!reportText" class="text-[#78786C]">点击“生成诊断报告”后显示文本结果。</p>
          <pre v-else class="whitespace-pre-wrap text-[#4A4A40] leading-7 font-[Nunito]">{{ reportText }}</pre>
        </div>
      </article>
    </div>
  </PageFrame>
</template>
