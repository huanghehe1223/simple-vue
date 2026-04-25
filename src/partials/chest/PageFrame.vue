<script setup>
import OrganicHeader from './OrganicHeader.vue';

defineProps({
  title: {
    type: String,
    required: true,
  },
  subtitle: {
    type: String,
    default: '',
  },
  maxWidth: {
    type: String,
    default: 'max-w-7xl',
  },
});
</script>

<template>
  <div class="chest-app relative overflow-hidden">
    <OrganicHeader />

    <div class="organic-blob organic-blob-a h-72 w-72 left-[-5rem] top-[5rem]" aria-hidden="true"></div>
    <div class="organic-blob organic-blob-b h-80 w-80 right-[-6rem] top-[10rem]" aria-hidden="true"></div>
    <div class="organic-blob organic-blob-a h-64 w-64 right-[22%] bottom-[-4rem]" aria-hidden="true"></div>

    <main class="organic-section">
      <section :class="[maxWidth, 'mx-auto px-4 sm:px-6 lg:px-8']">
        <header class="mb-8 md:mb-12">
          <span class="organic-tag">ChestAI 模块</span>
          <h1 class="text-4xl md:text-6xl mt-4 text-[#2C2C24] leading-tight">{{ title }}</h1>
          <p v-if="subtitle" class="text-[#78786C] mt-4 text-base md:text-lg max-w-3xl">{{ subtitle }}</p>
        </header>
        <slot />
      </section>
    </main>
  </div>
</template>
