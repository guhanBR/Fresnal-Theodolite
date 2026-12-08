import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('fresnel_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  profile: () => api.get('/auth/profile')
};

export const playerAPI = {
  dashboard: () => api.get('/player/dashboard'),
  profile: () => api.get('/player/profile'),
  progress: () => api.get('/player/progress'),
  updateSettings: (data) => api.put('/player/settings', data),
  achievements: () => api.get('/player/achievements')
};

export const levelsAPI = {
  list: () => api.get('/levels'),
  get: (id) => api.get(`/levels/${id}`),
  unlockStatus: (id) => api.get(`/levels/${id}/unlock-status`)
};

export const gameAPI = {
  start: (levelNumber) => api.post('/game/start', { levelNumber }),
  submit: (payload) => api.post('/game/submit', payload),
  history: () => api.get('/game/history'),
  result: (id) => api.get(`/game/results/${id}`),
  saveCheckpoint: (levelId, checkpointData) => api.post('/game/checkpoint', { levelId, checkpointData }),
  getCheckpoint: (levelId) => api.get(`/game/checkpoint/${levelId}`)
};

export const leaderboardAPI = {
  list: (sort = 'score') => api.get(`/leaderboard?sort=${sort}`),
  achievements: () => api.get('/achievements')
};

export const adminAPI = {
  dashboard: () => api.get('/admin/dashboard'),
  users: () => api.get('/admin/users'),
  sessions: () => api.get('/admin/game-sessions'),
  statistics: () => api.get('/admin/statistics'),
  createLevel: (data) => api.post('/admin/levels', data),
  updateLevel: (id, data) => api.put(`/admin/levels/${id}`, data),
  deleteLevel: (id) => api.delete(`/admin/levels/${id}`)
};

export default api;
