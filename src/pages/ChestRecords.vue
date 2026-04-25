<script setup>
import { computed, onMounted, ref } from 'vue';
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

onMounted(() => {
  if (!isLoggedIn()) {
    router.replace('/auth');
    return;
  }
  refreshAll();
});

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
    errorMessage.value = error.message || '记录查询失败，请稍后重试。';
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
</script>

<template>
  <PageFrame
    title="推理记录查看"
    subtitle="系统按用户维度查询分类、分割、报告三类历史记录。"
    max-width="max-w-7xl"
  >
    <article class="organic-card p-5 md:p-8">
      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div class="flex gap-2 bg-[#F0EBE5]/70 rounded-full p-1 w-full md:w-auto overflow-x-auto">
          <button
            class="h-10 px-4 rounded-full text-sm font-bold whitespace-nowrap"
            :class="activeTab === 'classification' ? 'bg-[#5D7052] text-[#F3F4F1]' : 'text-[#4A4A40]'"
            @click="activeTab = 'classification'"
          >
            分类记录 ({{ classificationRecords.length }})
          </button>
          <button
            class="h-10 px-4 rounded-full text-sm font-bold whitespace-nowrap"
            :class="activeTab === 'segmentation' ? 'bg-[#5D7052] text-[#F3F4F1]' : 'text-[#4A4A40]'"
            @click="activeTab = 'segmentation'"
          >
            分割记录 ({{ segmentationRecords.length }})
          </button>
          <button
            class="h-10 px-4 rounded-full text-sm font-bold whitespace-nowrap"
            :class="activeTab === 'report' ? 'bg-[#5D7052] text-[#F3F4F1]' : 'text-[#4A4A40]'"
            @click="activeTab = 'report'"
          >
            报告记录 ({{ reportRecords.length }})
          </button>
        </div>

        <button class="organic-btn organic-btn-outline md:w-auto" @click="refreshAll" :disabled="loading">
          {{ loading ? '刷新中...' : '刷新记录' }}
        </button>
      </div>

      <p v-if="errorMessage" class="mt-4 rounded-2xl p-3 text-sm bg-[#A85448]/10 text-[#A85448]">{{ errorMessage }}</p>

      <div class="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3" v-if="currentRecords.length">
        <article v-for="item in currentRecords" :key="item.classification_id || item.segmentation_id || item.report_id" class="organic-card organic-surface p-4">
          <div class="image-preview-canvas image-preview-canvas-sm">
            <img v-if="item.image_url" :src="item.image_url" alt="输入图像" class="image-preview-image image-preview-image-sm">
            <p v-else class="text-sm text-[#78786C]">无图像</p>
          </div>

          <div class="mt-3 space-y-2 text-sm text-[#4A4A40]">
            <p class="text-[#78786C]">时间：{{ formatTime(item.created_at) }}</p>

            <template v-if="activeTab === 'classification'">
              <p>结果：<span class="font-bold text-[#355030]">{{ item.final_result }}</span></p>
              <p>Normal：{{ (Number(item.normal_prob || 0) * 100).toFixed(2) }}%</p>
              <p>Lung_Opacity：{{ (Number(item.lung_opacity_prob || 0) * 100).toFixed(2) }}%</p>
              <p>No_Lung_Opacity_Not_Normal：{{ (Number(item.nlo_nn_prob || 0) * 100).toFixed(2) }}%</p>
            </template>

            <template v-else-if="activeTab === 'segmentation'">
              <p>分割输出：</p>
              <div class="image-preview-canvas image-preview-canvas-sm mt-2">
                <img v-if="item.output_url" :src="item.output_url" alt="分割输出" class="image-preview-image image-preview-image-sm">
                <p v-else class="text-[#78786C]">无 output_url</p>
              </div>
            </template>

            <template v-else>
              <p class="rounded-xl bg-white/75 p-3 leading-6">{{ item.output_report }}</p>
            </template>
          </div>
        </article>
      </div>

      <div v-else class="mt-8 rounded-[1.5rem] bg-[#F0EBE5]/60 p-8 text-center text-[#78786C]">
        当前标签页暂无记录。
      </div>
    </article>
  </PageFrame>
</template>
