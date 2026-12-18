import api from './api.js';

export async function fetchUsers() {
  const response = await api.get('/users');
  return response.data.data.users;
}

export async function createUser(payload) {
  const response = await api.post('/users', payload);
  return response.data.data.user;
}

export async function updateUser(id, payload) {
  const response = await api.patch(`/users/${id}/role`, payload);
  return response.data.data.user;
}

export async function deleteUser(id) {
  const response = await api.delete(`/users/${id}`);
  return response.data.data;
}
