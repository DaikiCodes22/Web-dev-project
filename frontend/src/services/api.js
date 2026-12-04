import axios from 'axios';

export const TOKEN_KEY = 'apd_token';
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use((r) => r, (error) => {
  const isAuthCall = error.config?.url?.startsWith('/auth/login');
  if (error.response?.status === 401 && !isAuthCall) {
    localStorage.removeItem(TOKEN_KEY);
    if (!location.pathname.startsWith('/login')) location.assign('/login');
  }
  return Promise.reject(error);
});

export const errMsg = (e) => e?.response?.data?.message || e?.message || 'Something went wrong';
export default api;
