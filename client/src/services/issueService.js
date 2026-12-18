import api from './api.js';

export async function fetchHealth() {
  const response = await api.get('/health', {
    validateStatus: (status) => status === 200 || status === 503,
  });
  return response.data;
}

export async function fetchDashboardStats() {
  const response = await api.get('/dashboard/stats');
  return response.data.data;
}

export async function fetchIssues(params = {}) {
  const cleanParams = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'All') {
      cleanParams[key] = value;
    }
  });
  const response = await api.get('/issues', { params: cleanParams });
  return response.data.data;
}

export async function fetchIssueById(id) {
  const response = await api.get(`/issues/${id}`);
  return response.data.data;
}

export async function createIssue(payload) {
  const response = await api.post('/issues', payload);
  return response.data.data.issue;
}

export async function updateIssue(id, payload) {
  const response = await api.put(`/issues/${id}`, payload);
  return response.data.data;
}

export async function updateIssueStatus(id, payload) {
  const response = await api.patch(`/issues/${id}/status`, payload);
  return response.data.data;
}

export async function deleteIssue(id) {
  const response = await api.delete(`/issues/${id}`);
  return response.data.data;
}
