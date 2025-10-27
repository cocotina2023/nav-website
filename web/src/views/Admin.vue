<template>
  <div class="admin-layout">
    <aside class="admin-sidebar">
      <div class="admin-sidebar__header">
        <h1>导航后台</h1>
        <p>管理站点内容与权限</p>
      </div>
      <nav class="admin-sidebar__nav">
        <router-link to="/admin/menu">菜单管理</router-link>
        <router-link to="/admin/card">卡片管理</router-link>
        <router-link to="/admin/ad">广告管理</router-link>
        <router-link to="/admin/friend">友链管理</router-link>
        <router-link to="/admin/user">用户管理</router-link>
      </nav>
    </aside>

    <main class="admin-main">
      <header class="admin-main__header">
        <div>
          <h2>管理控制台</h2>
          <p>根据左侧菜单选择功能进行管理操作</p>
        </div>
        <div class="admin-user">
          <div class="admin-user__info">
            <span class="admin-user__name">{{ currentUser?.username }}</span>
            <span class="admin-user__role" :class="{ 'is-admin': currentUser?.role === 'admin' }">
              {{ currentUser?.role === 'admin' ? '管理员' : '用户' }}
            </span>
          </div>
          <button type="button" class="admin-user__logout" @click="handleLogout">退出登录</button>
        </div>
      </header>

      <section class="admin-main__content">
        <router-view />
      </section>
    </main>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth.js';

const authStore = useAuthStore();
const router = useRouter();

const currentUser = computed(() => authStore.state.user);

const handleLogout = () => {
  authStore.logout();
  router.replace({ path: '/login', query: { redirect: router.currentRoute.value.fullPath } });
};
</script>

<style scoped>
.admin-layout {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 260px 1fr;
  background: #f5f7fb;
}

.admin-sidebar {
  background: linear-gradient(180deg, #1d4ed8 0%, #1e3a8a 100%);
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  padding: 2rem 1.75rem;
  gap: 2rem;
  box-shadow: 4px 0 18px rgba(15, 23, 42, 0.2);
}

.admin-sidebar__header h1 {
  font-size: 1.55rem;
  font-weight: 700;
  margin-bottom: 0.4rem;
}

.admin-sidebar__header p {
  color: rgba(241, 245, 249, 0.75);
  font-size: 0.95rem;
}

.admin-sidebar__nav {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.admin-sidebar__nav a {
  padding: 0.75rem 1rem;
  border-radius: 12px;
  color: rgba(248, 250, 252, 0.92);
  font-weight: 600;
  transition: background-color 0.2s ease, transform 0.2s ease;
}

.admin-sidebar__nav a:hover {
  background: rgba(255, 255, 255, 0.12);
  transform: translateX(4px);
}

.admin-sidebar__nav a.router-link-active {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.25);
}

.admin-main {
  display: flex;
  flex-direction: column;
  padding: 2rem 2.5rem;
  gap: 1.75rem;
}

.admin-main__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1.5rem;
}

.admin-main__header h2 {
  font-size: 1.6rem;
  font-weight: 700;
  color: #0f172a;
}

.admin-main__header p {
  margin-top: 0.35rem;
  color: #475569;
}

.admin-user {
  display: inline-flex;
  align-items: center;
  gap: 1rem;
  background: rgba(226, 232, 240, 0.6);
  border-radius: 999px;
  padding: 0.6rem 1rem 0.6rem 0.8rem;
}

.admin-user__info {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.admin-user__name {
  font-weight: 600;
  color: #0f172a;
}

.admin-user__role {
  align-self: flex-start;
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
  font-size: 0.75rem;
  background: rgba(148, 163, 184, 0.35);
  color: #475569;
  font-weight: 600;
}

.admin-user__role.is-admin {
  background: rgba(59, 130, 246, 0.15);
  color: #1d4ed8;
}

.admin-user__logout {
  border: none;
  background: linear-gradient(120deg, #f97316 0%, #ef4444 100%);
  color: #fff;
  font-weight: 600;
  padding: 0.55rem 0.9rem;
  border-radius: 999px;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.admin-user__logout:hover {
  transform: translateY(-1px);
  box-shadow: 0 14px 28px rgba(239, 68, 68, 0.25);
}

.admin-main__content {
  background: #fff;
  border-radius: 20px;
  box-shadow: 0 35px 70px rgba(15, 23, 42, 0.08);
  padding: 2rem;
  min-height: 60vh;
}

@media (max-width: 1024px) {
  .admin-layout {
    grid-template-columns: 220px 1fr;
  }

  .admin-main {
    padding: 1.75rem;
  }
}

@media (max-width: 768px) {
  .admin-layout {
    grid-template-columns: 1fr;
  }

  .admin-sidebar {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: 1.5rem 1.25rem;
  }

  .admin-sidebar__nav {
    flex-direction: row;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .admin-sidebar__nav a {
    padding: 0.6rem 0.9rem;
  }
}

@media (max-width: 640px) {
  .admin-main__content {
    padding: 1.5rem 1rem;
  }

  .admin-main__header {
    flex-direction: column;
    align-items: flex-start;
  }

  .admin-user {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
