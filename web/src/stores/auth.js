import { reactive, computed } from 'vue';
import api from '../api.js';
import { hasToken, clearToken, setToken } from '../utils/auth.js';

const state = reactive({
  user: null,
  loading: false,
  error: null,
  initialized: false,
});

let currentProfilePromise = null;

const setUser = (user) => {
  state.user = user ? { ...user } : null;
};

const resetProfileState = () => {
  state.loading = false;
  state.error = null;
};

const fetchProfile = async (options = { force: false }) => {
  if (!hasToken()) {
    setUser(null);
    state.initialized = true;
    return null;
  }

  if (state.loading && currentProfilePromise && !options.force) {
    return currentProfilePromise;
  }

  state.loading = true;
  state.error = null;

  currentProfilePromise = api
    .get('/auth/profile')
    .then(({ data }) => {
      setUser(data);
      state.initialized = true;
      return data;
    })
    .catch((error) => {
      setUser(null);
      state.error = error;
      state.initialized = true;
      throw error;
    })
    .finally(() => {
      state.loading = false;
      currentProfilePromise = null;
    });

  return currentProfilePromise;
};

const loginWithToken = (token, user) => {
  setToken(token);
  setUser(user ?? null);
  state.error = null;
  state.loading = false;
  state.initialized = true;
};

const logout = () => {
  clearToken();
  setUser(null);
  resetProfileState();
  state.initialized = false;
};

export const useAuthStore = () => ({
  state,
  fetchProfile,
  loginWithToken,
  logout,
  setUser,
  isAdmin: computed(() => state.user?.role === 'admin'),
});
