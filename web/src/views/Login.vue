<template>
  <div class="login-page">
    <div class="login-card" role="form" aria-labelledby="login-title">
      <h1 id="login-title">导航管理登录</h1>
      <p class="login-subtitle">请输入管理员账号密码以访问后台功能</p>

      <form @submit.prevent="handleSubmit" class="login-form">
        <label class="form-field">
          <span>用户名</span>
          <input
            v-model.trim="form.username"
            type="text"
            name="username"
            autocomplete="username"
            required
            :disabled="isSubmitting"
          />
        </label>

        <label class="form-field">
          <span>密码</span>
          <input
            v-model="form.password"
            type="password"
            name="password"
            autocomplete="current-password"
            required
            minlength="6"
            :disabled="isSubmitting"
          />
        </label>

        <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

        <button type="submit" class="submit-btn" :disabled="isSubmitting">
          <span v-if="isSubmitting" class="spinner" aria-hidden="true"></span>
          <span>{{ isSubmitting ? '登录中...' : '登录' }}</span>
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import api from '../api.js';
import { useAuthStore } from '../stores/auth.js';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();

const form = reactive({
  username: '',
  password: '',
});

const isSubmitting = ref(false);
const errorMessage = ref('');

const handleSubmit = async () => {
  if (!form.username || !form.password) {
    errorMessage.value = '请输入用户名和密码';
    return;
  }

  isSubmitting.value = true;
  errorMessage.value = '';

  try {
    const { data } = await api.post('/auth/login', {
      username: form.username,
      password: form.password,
    });

    authStore.loginWithToken(data.token, data.user);

    const redirectTarget = typeof route.query.redirect === 'string' ? route.query.redirect : null;

    if (data.user?.role === 'admin') {
      await authStore.fetchProfile({ force: true }).catch(() => {});
      router.replace(redirectTarget || '/admin/menu');
    } else {
      router.replace(redirectTarget && !redirectTarget.startsWith('/admin') ? redirectTarget : '/');
    }
  } catch (error) {
    errorMessage.value = error.response?.data?.error || '登录失败，请检查账号密码';
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  background: radial-gradient(120% 120% at 50% 0%, rgba(46, 138, 255, 0.2) 0%, rgba(255, 255, 255, 0.1) 60%, rgba(255, 255, 255, 1) 100%);
}

.login-card {
  width: min(440px, 100%);
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(6px);
  padding: 2.5rem 2rem;
  border-radius: 18px;
  box-shadow: 0 20px 60px rgba(15, 23, 42, 0.2);
  border: 1px solid rgba(99, 102, 241, 0.12);
}

.login-card h1 {
  font-size: 1.75rem;
  margin-bottom: 0.75rem;
  text-align: center;
  color: #111827;
}

.login-subtitle {
  text-align: center;
  margin-bottom: 2rem;
  color: #6b7280;
  font-size: 0.95rem;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  font-weight: 600;
  color: #374151;
}

.form-field input {
  padding: 0.85rem 1rem;
  border-radius: 10px;
  border: 1px solid rgba(148, 163, 184, 0.6);
  font-size: 1rem;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.form-field input:focus {
  outline: none;
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.error {
  color: #dc2626;
  background: rgba(252, 165, 165, 0.2);
  border: 1px solid rgba(248, 113, 113, 0.4);
  padding: 0.75rem 1rem;
  border-radius: 10px;
  font-size: 0.95rem;
  line-height: 1.4;
}

.submit-btn {
  margin-top: 0.5rem;
  display: inline-flex;
  justify-content: center;
  align-items: center;
  gap: 0.6rem;
  background: linear-gradient(120deg, #2563eb 0%, #7c3aed 100%);
  border: none;
  border-radius: 12px;
  color: #fff;
  font-weight: 600;
  font-size: 1rem;
  padding: 0.9rem 1rem;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
}

.submit-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 16px 35px rgba(79, 70, 229, 0.28);
}

.submit-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
  box-shadow: none;
}

.spinner {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 3px solid rgba(255, 255, 255, 0.4);
  border-top-color: #fff;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 520px) {
  .login-card {
    padding: 2rem 1.5rem;
  }
}
</style>
