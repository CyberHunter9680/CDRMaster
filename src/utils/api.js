const API_BASE = '/api';

function getAuthHeaders() {
  const token = sessionStorage.getItem('cdr_auth_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const headers = {
    ...getAuthHeaders(),
    ...(options.headers || {})
  };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const config = {
    ...options,
    headers
  };

  try {
    const res = await fetch(url, config);
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      if (res.status === 401) {
        sessionStorage.removeItem('cdr_auth_token');
        sessionStorage.removeItem('cdr_auth_user');
      }
      throw new Error(data.error || `Request failed with status ${res.status}`);
    }

    return data;
  } catch (err) {
    console.error(`API Error on ${endpoint}:`, err);
    throw err;
  }
}

export const api = {
  // Auth
  login: (email, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),

  register: (userData) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    }),

  getMe: () => request('/auth/me'),

  // Cases
  getCases: () => request('/cases'),
  getCaseById: (id) => request(`/cases/${id}`),
  getCaseNumbers: (caseId, { limit = 200, offset = 0, search = '' } = {}) =>
    request(`/cases/${caseId}/numbers?limit=${limit}&offset=${offset}&search=${encodeURIComponent(search)}`),
  getTrajectory: (caseId, numbersList = [], bParty = null) => {
    let url = `/cases/${caseId}/trajectory?numbers=${encodeURIComponent(numbersList.join(','))}`;
    if (bParty) url += `&bParty=${encodeURIComponent(bParty)}`;
    return request(url);
  },
  getBParties: (caseId, { aParties = [], search = '', sortBy = 'calls', limit = 100, offset = 0 } = {}) =>
    request(`/cases/${caseId}/b-parties?aParties=${encodeURIComponent(Array.isArray(aParties) ? aParties.join(',') : aParties)}&search=${encodeURIComponent(search)}&sortBy=${sortBy}&limit=${limit}&offset=${offset}`),
  getRecords: (caseId, { limit = 50, offset = 0, target = '', search = '', filterType = 'ALL' } = {}) =>
    request(`/cases/${caseId}/records?limit=${limit}&offset=${offset}&target=${encodeURIComponent(target || '')}&search=${encodeURIComponent(search)}&filterType=${filterType}`),

  createCase: (caseData) =>
    request('/cases', {
      method: 'POST',
      body: JSON.stringify(caseData)
    }),
  updateCase: (id, caseData) =>
    request(`/cases/${id}`, {
      method: 'PUT',
      body: JSON.stringify(caseData)
    }),
  deleteCase: (id) =>
    request(`/cases/${id}`, {
      method: 'DELETE'
    }),
  clearCaseCDR: (caseId) =>
    request(`/cases/${caseId}/cdr`, {
      method: 'DELETE'
    }),

  // CDR Upload
  uploadCDR: (caseId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request(`/cases/${caseId}/upload-cdr`, {
      method: 'POST',
      body: formData
    });
  },

  // Suspects
  getSuspects: () => request('/suspects'),
  addSuspect: (suspectData) =>
    request('/suspects', {
      method: 'POST',
      body: JSON.stringify(suspectData)
    }),
  removeSuspect: (id) =>
    request(`/suspects/${id}`, {
      method: 'DELETE'
    }),

  // Admin
  getAdminStats: () => request('/admin/stats'),
  getAdminUsers: () => request('/admin/users'),
  getAdminAuditLogs: () => request('/admin/audit-logs'),
};
