import { createRouter, createWebHistory } from 'vue-router';
import Home from './views/Home.vue';
import Admin from './views/Admin.vue';
import MenuManage from './views/admin/MenuManage.vue';
import CardManage from './views/admin/CardManage.vue';
import AdManage from './views/admin/AdManage.vue';
import FriendLinkManage from './views/admin/FriendLinkManage.vue';
import UserManage from './views/admin/UserManage.vue';
import Login from './views/Login.vue';
import { useAuthStore } from './stores/auth.js';
import { hasToken } from './utils/auth.js';

const routes = [
  { path: '/', name: 'home', component: Home },
  { path: '/login', name: 'login', component: Login, meta: { public: true } },
  {
    path: '/admin',
    component: Admin,
    meta: { requiresAuth: true, requiresAdmin: true },
    children: [
      { path: '', redirect: '/admin/menu' },
      { path: 'menu', name: 'admin-menu', component: MenuManage, meta: { requiresAuth: true, requiresAdmin: true } },
      { path: 'card', name: 'admin-card', component: CardManage, meta: { requiresAuth: true, requiresAdmin: true } },
      { path: 'ad', name: 'admin-ad', component: AdManage, meta: { requiresAuth: true, requiresAdmin: true } },
      { path: 'friend', name: 'admin-friend', component: FriendLinkManage, meta: { requiresAuth: true, requiresAdmin: true } },
      { path: 'user', name: 'admin-user', component: UserManage, meta: { requiresAuth: true, requiresAdmin: true } },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach(async (to) => {
  const authStore = useAuthStore();
  const tokenExists = hasToken();

  if (to.meta?.requiresAuth || to.meta?.requiresAdmin) {
    if (!tokenExists) {
      authStore.logout();
      return {
        path: '/login',
        query: to.fullPath ? { redirect: to.fullPath } : undefined,
      };
    }

    try {
      const user = authStore.state.user || (await authStore.fetchProfile());
      if (!user) {
        return {
          path: '/login',
          query: to.fullPath ? { redirect: to.fullPath } : undefined,
        };
      }

      if (to.meta?.requiresAdmin && user.role !== 'admin') {
        return { path: '/' };
      }
    } catch (error) {
      authStore.logout();
      return {
        path: '/login',
        query: to.fullPath ? { redirect: to.fullPath } : undefined,
      };
    }
  }

  if (to.path === '/login' && tokenExists) {
    try {
      const user = authStore.state.user || (await authStore.fetchProfile());
      const redirectTarget = typeof to.query?.redirect === 'string' ? to.query.redirect : null;
      if (user?.role === 'admin') {
        return { path: redirectTarget || '/admin/menu' };
      }
      if (redirectTarget && !redirectTarget.startsWith('/admin')) {
        return { path: redirectTarget };
      }
      return { path: '/' };
    } catch (error) {
      authStore.logout();
    }
  }

  return true;
});

export default router;
