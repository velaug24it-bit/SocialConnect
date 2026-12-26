import axios from 'axios';

const rawApiUrl = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
)
  .trim()
  .replace(/\/+$/, '');

const API_BASE_URL = rawApiUrl.endsWith('/api')
  ? rawApiUrl
  : `${rawApiUrl}/api`;

const TOKEN_KEY = 'sc_auth_token';

export const getStoredToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setStoredToken = (token) => {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
};

let unauthorizedHandler = null;
export const registerUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 25000,
});

// Attach Bearer token if stored (supports cross-origin Vercel + Render deployments)
api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle expired/invalid tokens and normalize API error messages
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isAuthAttempt =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/signup');

    if (status === 401 && !isAuthAttempt) {
      setStoredToken(null);
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler();
      }
    }

    const message =
      error.response?.data?.message ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out. Please try again.'
        : error.message === 'Network Error'
        ? 'Unable to connect to the server. Please check your internet connection.'
        : 'Something went wrong. Please try again.');

    const normalizedError = new Error(message);
    normalizedError.status = status;
    normalizedError.original = error;
    return Promise.reject(normalizedError);
  }
);

export const authAPI = {
  signup: (payload) => api.post('/auth/signup', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  getMe: () => api.get('/auth/me').then((r) => r.data),
};

export const postsAPI = {
  getPosts: (params = {}) => api.get('/posts', { params }).then((r) => r.data),
  getPostById: (id) => api.get(`/posts/${id}`).then((r) => r.data),
  createPost: (formData) =>
    api
      .post('/posts', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  deletePost: (id) => api.delete(`/posts/${id}`).then((r) => r.data),
  toggleLike: (id) => api.post(`/posts/${id}/like`).then((r) => r.data),
  getPostLikes: (id) => api.get(`/posts/${id}/likes`).then((r) => r.data),
  addComment: (id, text) =>
    api.post(`/posts/${id}/comment`, { text }).then((r) => r.data),
  deleteComment: (postId, commentId) =>
    api.delete(`/posts/${postId}/comment/${commentId}`).then((r) => r.data),
  getPostComments: (id) => api.get(`/posts/${id}/comments`).then((r) => r.data),
};

export default api;
