<script setup>
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getCurrentUser, isLoggedIn, logout } from '../../utils/chestApi';

const route = useRoute();
const router = useRouter();
const mobileOpen = ref(false);

const loggedIn = computed(() => isLoggedIn());
const username = computed(() => getCurrentUser()?.username || '访客');

const navItems = [
  { label: '分类推理', to: '/classification' },
  { label: '分割推理', to: '/segmentation' },
  { label: '报告生成', to: '/report' },
  { label: '推理记录', to: '/records' },
];

function isActive(path) {
  return route.path === path;
}

function handleLogout() {
  logout();
  mobileOpen.value = false;
  router.push('/auth');
}
</script>

<template>
  <header class="sticky top-4 z-40 px-4 sm:px-6 lg:px-8">
    <div class="max-w-7xl mx-auto organic-pill-nav px-3 sm:px-5 py-2.5">
      <div class="flex items-center justify-between gap-3">
        <router-link to="/classification" class="inline-flex items-center gap-3">
          <span class="h-10 w-10 rounded-full bg-[#5D7052] text-white grid place-items-center shadow-[0_8px_20px_-10px_rgba(93,112,82,.5)]">
            C
          </span>
          <div>
            <p class="text-sm font-extrabold text-[#2C2C24] leading-tight">ChestAI</p>
            <p class="text-xs text-[#78786C] leading-tight">胸部X光智能辅助分析</p>
          </div>
        </router-link>

        <nav class="hidden md:flex items-center gap-2" v-if="loggedIn">
          <router-link
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            class="px-4 h-10 rounded-full inline-flex items-center text-sm font-bold transition-all duration-300"
            :class="isActive(item.to)
              ? 'bg-[#5D7052] text-[#F3F4F1] shadow-[0_4px_20px_-2px_rgba(93,112,82,0.3)]'
              : 'text-[#4A4A40] hover:bg-[#E6DCCD]/70'"
          >
            {{ item.label }}
          </router-link>
        </nav>

        <div class="hidden md:flex items-center gap-2">
          <p v-if="loggedIn" class="px-4 h-10 rounded-full bg-[#F0EBE5] text-[#4A4A40] inline-flex items-center text-sm font-bold">
            {{ username }}
          </p>
          <router-link v-if="!loggedIn" to="/auth" class="organic-btn organic-btn-outline h-10 px-6">登录/注册</router-link>
          <button v-else class="organic-btn organic-btn-outline h-10 px-6" @click="handleLogout">退出</button>
        </div>

        <button
          class="md:hidden h-10 w-10 rounded-full bg-[#F0EBE5] text-[#4A4A40] font-extrabold"
          @click="mobileOpen = !mobileOpen"
          :aria-expanded="mobileOpen"
          aria-label="切换菜单"
        >
          {{ mobileOpen ? '×' : '≡' }}
        </button>
      </div>

      <transition
        enter-active-class="transition-all duration-300"
        enter-from-class="opacity-0 -translate-y-2"
        enter-to-class="opacity-100 translate-y-0"
        leave-active-class="transition-all duration-200"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div v-show="mobileOpen" class="md:hidden mt-3 p-3 rounded-[2rem] bg-white/75 border border-[#DED8CF]">
          <div v-if="loggedIn" class="grid gap-2">
            <router-link
              v-for="item in navItems"
              :key="item.to"
              :to="item.to"
              class="h-11 rounded-full px-4 inline-flex items-center text-sm font-bold"
              :class="isActive(item.to) ? 'bg-[#5D7052] text-[#F3F4F1]' : 'bg-[#F0EBE5]/70 text-[#4A4A40]'"
              @click="mobileOpen = false"
            >
              {{ item.label }}
            </router-link>
            <button class="organic-btn organic-btn-outline" @click="handleLogout">退出登录</button>
          </div>
          <div v-else>
            <router-link to="/auth" class="organic-btn organic-btn-primary" @click="mobileOpen = false">前往登录/注册</router-link>
          </div>
        </div>
      </transition>
    </div>
  </header>
</template>
