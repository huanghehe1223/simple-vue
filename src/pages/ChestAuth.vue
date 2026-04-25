<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import PageFrame from '../partials/chest/PageFrame.vue';
import { isLoggedIn, loginUser, registerUser } from '../utils/chestApi';

const router = useRouter();
const activeTab = ref('login');
const loading = ref(false);
const tip = ref('');
const tipType = ref('info');

const loginForm = reactive({
  username: '',
  password: '',
});

const registerForm = reactive({
  username: '',
  password: '',
  confirmPassword: '',
});

onMounted(() => {
  if (isLoggedIn()) {
    router.replace('/classification');
  }
});

function setTip(message, type = 'info') {
  tip.value = message;
  tipType.value = type;
}

async function handleLogin() {
  loading.value = true;
  setTip('');
  try {
    await loginUser({ username: loginForm.username, password: loginForm.password });
    setTip('登录成功，正在进入分类页面。', 'success');
    router.push('/classification');
  } catch (error) {
    setTip(error.message || '登录失败，请检查输入信息。', 'error');
  } finally {
    loading.value = false;
  }
}

async function handleRegister() {
  if (registerForm.password !== registerForm.confirmPassword) {
    setTip('两次密码不一致。', 'error');
    return;
  }

  loading.value = true;
  setTip('');
  try {
    await registerUser({ username: registerForm.username, password: registerForm.password });
    setTip('注册成功，请使用新账号登录。', 'success');
    activeTab.value = 'login';
    loginForm.username = registerForm.username;
    loginForm.password = '';
    registerForm.username = '';
    registerForm.password = '';
    registerForm.confirmPassword = '';
  } catch (error) {
    setTip(error.message || '注册失败，请稍后重试。', 'error');
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <PageFrame
    title="登录与注册"
    subtitle=""
    max-width="max-w-5xl"
  >
    <div class="relative max-w-xl mx-auto auth-stage">
      <div class="auth-chip -left-12 top-14 hidden md:flex">
        <span class="auth-chip-dot bg-[#5D7052]"></span>
        胸片上传
      </div>
      <div class="auth-chip -right-14 top-28 hidden md:flex auth-chip-alt">
        <span class="auth-chip-dot bg-[#C18C5D]"></span>
        智能推理
      </div>

      <article class="organic-card organic-surface auth-card p-6 md:p-9 relative overflow-hidden">
        <div class="absolute -top-9 right-6 auth-paper-tape" aria-hidden="true"></div>
        <div class="absolute -left-10 bottom-10 h-20 w-20 rounded-[56%_44%_66%_34%_/_44%_52%_48%_56%] bg-[#E6DCCD]/55 blur-sm" aria-hidden="true"></div>

        <header class="relative z-10 text-center mb-6">
          <p class="text-xs tracking-[0.2em] uppercase text-[#78786C] font-bold">ChestAI Secure Access</p>
          <h2 class="text-3xl md:text-4xl text-[#2C2C24] mt-3">进入胸部X光智能辅助系统</h2>
        </header>

        <div class="relative z-10 flex gap-2 mb-6 bg-[#F0EBE5]/70 p-1 rounded-full max-w-xs mx-auto border border-[#DED8CF]/80">
          <button
            class="h-11 rounded-full px-5 font-bold text-sm transition-all duration-300 flex-1"
            :class="activeTab === 'login' ? 'bg-[#5D7052] text-[#F3F4F1] shadow-[0_4px_18px_-6px_rgba(93,112,82,0.6)]' : 'text-[#4A4A40]'"
            @click="activeTab = 'login'"
          >
            登录
          </button>
          <button
            class="h-11 rounded-full px-5 font-bold text-sm transition-all duration-300 flex-1"
            :class="activeTab === 'register' ? 'bg-[#5D7052] text-[#F3F4F1] shadow-[0_4px_18px_-6px_rgba(93,112,82,0.6)]' : 'text-[#4A4A40]'"
            @click="activeTab = 'register'"
          >
            注册
          </button>
        </div>

        <form v-if="activeTab === 'login'" class="relative z-10 space-y-4" @submit.prevent="handleLogin">
          <div>
            <label class="block mb-2 text-sm font-bold text-[#4A4A40]" for="login-username">用户名</label>
            <input id="login-username" v-model="loginForm.username" class="organic-input" type="text" required>
          </div>
          <div>
            <label class="block mb-2 text-sm font-bold text-[#4A4A40]" for="login-password">密码</label>
            <input id="login-password" v-model="loginForm.password" class="organic-input" type="password" required>
          </div>
          <button class="organic-btn organic-btn-primary" type="submit" :disabled="loading">
            {{ loading ? '登录中...' : '登录系统' }}
          </button>
        </form>

        <form v-else class="relative z-10 space-y-4" @submit.prevent="handleRegister">
          <div>
            <label class="block mb-2 text-sm font-bold text-[#4A4A40]" for="register-username">用户名</label>
            <input id="register-username" v-model="registerForm.username" class="organic-input" type="text" required>
          </div>
          <div>
            <label class="block mb-2 text-sm font-bold text-[#4A4A40]" for="register-password">密码</label>
            <input id="register-password" v-model="registerForm.password" class="organic-input" type="password" minlength="6" required>
          </div>
          <div>
            <label class="block mb-2 text-sm font-bold text-[#4A4A40]" for="register-confirm">确认密码</label>
            <input id="register-confirm" v-model="registerForm.confirmPassword" class="organic-input" type="password" minlength="6" required>
          </div>
          <button class="organic-btn organic-btn-primary" type="submit" :disabled="loading">
            {{ loading ? '注册中...' : '创建账号' }}
          </button>
        </form>

        <p
          v-if="tip"
          class="relative z-10 mt-5 rounded-xl p-3 text-sm"
          :class="tipType === 'error'
            ? 'bg-[#A85448]/10 text-[#A85448]'
            : tipType === 'success'
              ? 'bg-[#5D7052]/10 text-[#355030]'
              : 'bg-[#E6DCCD]/70 text-[#4A4A40]'"
        >
          {{ tip }}
        </p>

        <!-- <p class="relative z-10 mt-5 text-center text-sm text-[#78786C]">
          默认启用前端演示模式。
          <span class="text-[#4A4A40] font-semibold">接后端时设置 VITE_USE_MOCK=false。</span>
        </p> -->
      </article>
    </div>
  </PageFrame>
</template>

<style scoped>
:deep(.organic-section) {
  padding-top: 3.8rem;
  padding-bottom: 2.25rem;
}

.auth-stage {
  margin-top: -1.5rem;
}

.auth-card {
  border-radius: 1.7rem;
  border-color: rgba(222, 216, 207, 0.8);
  box-shadow: 0 18px 40px -24px rgba(93, 112, 82, 0.36);
}

.auth-card::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.38;
  background: linear-gradient(120deg, rgba(240, 235, 229, 0.56), rgba(255, 255, 255, 0));
}

.auth-chip {
  position: absolute;
  z-index: 3;
  align-items: center;
  gap: 0.5rem;
  padding: 0.42rem 0.8rem;
  border-radius: 999px;
  border: 1px solid rgba(222, 216, 207, 0.85);
  background: rgba(255, 255, 255, 0.82);
  color: #4a4a40;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.03em;
  transform: rotate(-6deg);
  box-shadow: 0 8px 18px -12px rgba(93, 112, 82, 0.4);
}

.auth-chip-alt {
  transform: rotate(7deg);
}

.auth-chip-dot {
  height: 0.5rem;
  width: 0.5rem;
  border-radius: 999px;
  animation: chipPulse 2.8s ease-in-out infinite;
}

.auth-paper-tape {
  width: 96px;
  height: 26px;
  background: rgba(230, 220, 205, 0.72);
  border: 1px dashed rgba(193, 140, 93, 0.65);
  border-radius: 0.55rem;
  transform: rotate(8deg);
}

@keyframes chipPulse {
  0%,
  100% {
    transform: scale(0.9);
    opacity: 0.75;
  }
  50% {
    transform: scale(1.1);
    opacity: 1;
  }
}

@media (max-width: 768px) {
  :deep(.organic-section) {
    padding-top: 3rem;
    padding-bottom: 1.75rem;
  }

  .auth-stage {
    margin-top: -1.2rem;
  }
}
</style>
