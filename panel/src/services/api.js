import { apiFetch } from './apiClient';

const api = {
  get: async (url, options = {}) => {
    const json = await apiFetch(url, { ...options, method: 'GET' });
    return { data: json };
  },
  post: async (url, body, options = {}) => {
    const json = await apiFetch(url, {
      ...options,
      method: 'POST',
      body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
    });
    return { data: json };
  },
  put: async (url, body, options = {}) => {
    const json = await apiFetch(url, {
      ...options,
      method: 'PUT',
      body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
    });
    return { data: json };
  },
  delete: async (url, options = {}) => {
    const json = await apiFetch(url, { ...options, method: 'DELETE' });
    return { data: json };
  },
};

export default api;
