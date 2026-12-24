import axios from 'axios';

const api = axios.create({ baseURL: '/api/v1', timeout: 10000 });
// sessionStorage survives refresh but is per tab. It is still readable by injected scripts (XSS).
export const tokenStore = {
  get: () => sessionStorage.getItem('token'),
  set: (t) => sessionStorage.setItem('token', t),
  clear: () => sessionStorage.removeItem('token'),
};
api.interceptors.request.use((config) => {
  if (tokenStore.get()) config.headers.Authorization = `Bearer ${tokenStore.get()}`;
  return config;
});
api.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && !error.config.url.includes('/auth/login')) {
    window.dispatchEvent(new Event('session-expired'));
  }
  return Promise.reject(error);
});
export const message = (e) => e.response?.data?.error?.message || 'Cannot reach the server.';
export default api;
