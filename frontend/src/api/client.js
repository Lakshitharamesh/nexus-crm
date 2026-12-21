import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

let authToken = sessionStorage.getItem('nexus_token') || null;

export const setAuthToken = (token) => {
  authToken = token;
  if (token) {
    sessionStorage.setItem('nexus_token', token);
  } else {
    sessionStorage.removeItem('nexus_token');
  }
};

export const getAuthToken = () => authToken;

api.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      setAuthToken(null);
      window.dispatchEvent(new CustomEvent('nexus:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export default api;
