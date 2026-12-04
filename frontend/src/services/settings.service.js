import api from './api.js';

const get = (url, params) => api.get(url, { params }).then((r) => r.data);

// My profile
export const updateProfile = (body) => api.patch('/settings/profile', body).then((r) => r.data);
export const changePassword = (body) => api.put('/settings/password', body).then((r) => r.data);

// Staff accounts (needs users.manage)
export const getRoles = () => get('/settings/roles');
export const listStaff = () => get('/settings/users');
export const createStaff = (body) => api.post('/settings/users', body).then((r) => r.data);
export const updateStaff = (id, body) => api.patch(`/settings/users/${id}`, body).then((r) => r.data);
export const resetStaffPassword = (id, password) => api.post(`/settings/users/${id}/reset-password`, { password }).then((r) => r.data);

// Activity logs (needs logs.view)
export const listLogs = (params) => get('/settings/logs', params);
