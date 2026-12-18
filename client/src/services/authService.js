import api from './api.js';

export async function fetchBootstrapStatus() {
  const response = await api.get('/auth/bootstrap-status');
  return response.data.data;
}

export async function bootstrapAdmin(payload) {
  const response = await api.post('/auth/bootstrap-admin', payload);
  return response.data.data;
}

export async function registerUser(payload) {
  const response = await api.post('/auth/register', payload);
  return response.data.data;
}

export async function loginUser(payload) {
  const response = await api.post('/auth/login', payload);
  return response.data.data;
}

export async function fetchCurrentUser() {
  const response = await api.get('/auth/me');
  return response.data.data.user;
}
