import apiClient from './apiClient';

// Auth (Admin)
export const authApi = {
  login: (credentials) => apiClient.post('/auth/login', credentials).then((r) => r.data),
  logout: () => apiClient.post('/auth/logout').then((r) => r.data),
  me: () => apiClient.get('/auth/me').then((r) => r.data),
};

// Client Auth (Google Sign-In for Project Brief submissions)
export const clientAuthApi = {
  getConfig: () => apiClient.get('/client-auth/config').then((r) => r.data),
  loginWithGoogle: (credential) =>
    apiClient.post('/client-auth/google', { credential }).then((r) => r.data),
  me: () => apiClient.get('/client-auth/me').then((r) => r.data),
  logout: () => apiClient.post('/client-auth/logout').then((r) => r.data),
};

// Profile
export const profileApi = {
  get: () => apiClient.get('/profile').then((r) => r.data),
  update: (payload) => apiClient.put('/profile', payload).then((r) => r.data),
};

// Projects
export const projectsApi = {
  list: (params = {}) => apiClient.get('/projects', { params }).then((r) => r.data),
  getById: (id) => apiClient.get(`/projects/${id}`).then((r) => r.data),
  create: (payload) => apiClient.post('/projects', payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/projects/${id}`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/projects/${id}`).then((r) => r.data),
};

// Services
export const servicesApi = {
  list: (params = {}) => apiClient.get('/services', { params }).then((r) => r.data),
  create: (payload) => apiClient.post('/services', payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/services/${id}`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/services/${id}`).then((r) => r.data),
};

// Inquiries
const apiBaseUrl = (() => {
  const raw = (import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '');
  return raw ? `${raw}/api` : '/api';
})();

export const inquiriesApi = {
  checkEmail: (email) =>
    apiClient.post('/inquiries/check-email', { email }).then((r) => r.data),
  sendOtp: (email) =>
    apiClient.post('/inquiries/send-otp', { email }).then((r) => r.data),
  verifyOtp: (email, code) =>
    apiClient.post('/inquiries/verify-otp', { email, code }).then((r) => r.data),
  verifyLink: (email, token) =>
    apiClient.post('/inquiries/verify-link', { email, token }).then((r) => r.data),
  create: (payload) => apiClient.post('/inquiries', payload).then((r) => r.data),
  mine: () => apiClient.get('/inquiries/mine').then((r) => r.data),
  getMyPdfUrl: (id, download = false) =>
    `${apiBaseUrl}/inquiries/mine/${id}/pdf${download ? '?download=1' : ''}`,
  getAdminPdfUrl: (id, download = false) =>
    `${apiBaseUrl}/inquiries/${id}/pdf${download ? '?download=1' : ''}`,
  list: (params = {}) => apiClient.get('/inquiries', { params }).then((r) => r.data),
  updateStatus: (id, status) =>
    apiClient.patch(`/inquiries/${id}`, { status }).then((r) => r.data),
  updateReview: (id, payload) =>
    apiClient.patch(`/inquiries/${id}/review`, payload).then((r) => r.data),
  shareBrief: (id) =>
    apiClient.post(`/inquiries/${id}/share-brief`).then((r) => r.data),
  remove: (id) => apiClient.delete(`/inquiries/${id}`).then((r) => r.data),
};

// Admin dashboard & upload status
export const adminApi = {
  getOverview: () => apiClient.get('/admin/overview').then((r) => r.data),
  getUploadStatus: () => apiClient.get('/upload/status').then((r) => r.data),
};
