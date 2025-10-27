import axios from 'axios';
import { getToken, clearToken } from './utils/auth.js';

let routerRef = null;

export const setRouterInstance = (router) => {
  routerRef = router;
};

const api = axios.create({
  baseURL: '/api',
  timeout: 8000,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers = {
      ...config.headers,
      Authorization: `Bearer ${token}`,
    };
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    if (status === 401 || status === 403) {
      clearToken();

      if (routerRef) {
        const currentRoute = routerRef.currentRoute.value;
        const redirect = currentRoute?.fullPath || '/';
        if (currentRoute?.path !== '/login') {
          routerRef.push({ path: '/login', query: { redirect } }).catch(() => {});
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
