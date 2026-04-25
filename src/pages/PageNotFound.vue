<script setup>
import PageFrame from '../partials/chest/PageFrame.vue';
</script>

<template>
  <PageFrame title="页面不存在" subtitle="请返回认证页或切换到任一推理模块。" max-width="max-w-5xl">
    <article class="organic-card organic-asym-2 p-8 md:p-12 text-center">
      <p class="text-[#78786C] text-lg">404</p>
      <h2 class="text-3xl md:text-5xl mt-2 text-[#2C2C24]">路径未找到</h2>
      <p class="mt-4 text-[#4A4A40]">当前地址不属于 ChestAI 系统路由，请返回登录或分类页面继续操作。</p>
      <div class="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
        <router-link class="organic-btn organic-btn-primary" to="/auth">返回登录页</router-link>
        <router-link class="organic-btn organic-btn-outline" to="/classification">进入分类页</router-link>
      </div>
    </article>
  </PageFrame>
</template>
