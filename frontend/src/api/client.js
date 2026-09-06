const DEFAULT_URL = import.meta.env.DEV
  ? 'http://localhost:8080'
  : 'https://vyqor-backend.onrender.com';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || DEFAULT_URL).replace(/\/$/, '');

export async function apiRequest(endpoint, methodOrOptions = 'GET', data = null, isFormData = false) {
  let method = 'GET';
  let requestData = data;
  let formDataFlag = isFormData;

  if (typeof methodOrOptions === 'object' && methodOrOptions !== null) {
    method = methodOrOptions.method || 'GET';
    formDataFlag = methodOrOptions.isFormData || false;
    if (methodOrOptions.data !== undefined) {
      requestData = methodOrOptions.data;
    } else if (methodOrOptions.body !== undefined) {
      requestData = methodOrOptions.body;
      if (typeof requestData === 'string' && !formDataFlag) {
        try {
          requestData = JSON.parse(requestData);
        } catch (e) {
          // If not JSON, leave as string
        }
      }
    }
  } else if (typeof methodOrOptions === 'string') {
    method = methodOrOptions.toUpperCase();
  }

  const token = localStorage.getItem('accessToken');

  const headers = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (!formDataFlag && requestData && method !== 'GET') {
    headers['Content-Type'] = 'application/json';
  }

  const options = {
    method,
    headers,
  };

  if (requestData && method !== 'GET') {
    options.body = formDataFlag
      ? requestData
      : (typeof requestData === 'string' ? requestData : JSON.stringify(requestData));
  }

  let response = await fetch(`${BASE_URL}${endpoint}`, options);

  if (response.status === 401 && !endpoint.includes('/api/auth/login') && !endpoint.includes('/api/auth/refresh')) {
    const refreshToken = localStorage.getItem('refreshToken');
    if (refreshToken) {
      try {
        const refreshResp = await fetch(`${BASE_URL}/api/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });

        if (refreshResp.ok) {
          const refreshData = await refreshResp.json();
          localStorage.setItem('accessToken', refreshData.accessToken);
          localStorage.setItem('refreshToken', refreshData.refreshToken);

          headers['Authorization'] = `Bearer ${refreshData.accessToken}`;
          response = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });
        } else {
          localStorage.clear();
          window.location.href = '/login';
        }
      } catch (err) {
        localStorage.clear();
        window.location.href = '/login';
      }
    }
  }

  const responseData = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = responseData.message || responseData.error || 'API Request Failed';
    throw new Error(errorMsg);
  }

  return responseData;
}

export async function uploadDataset(file) {
  const formData = new FormData();
  formData.append('file', file);
  return apiRequest('/api/datasets/upload', 'POST', formData, true);
}

export async function deleteDatasetApi(id) {
  return apiRequest(`/api/datasets/${id}`, 'DELETE');
}

export async function downloadUserDataExport() {
  let token = localStorage.getItem('accessToken');
  let headers = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response = await fetch(`${BASE_URL}/api/users/me/export`, { method: 'GET', headers });

  if (response.status === 401) {
    const refreshToken = localStorage.getItem('refreshToken');
    if (refreshToken) {
      const refreshResp = await fetch(`${BASE_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (refreshResp.ok) {
        const refreshData = await refreshResp.json();
        localStorage.setItem('accessToken', refreshData.accessToken);
        localStorage.setItem('refreshToken', refreshData.refreshToken);
        token = refreshData.accessToken;
        headers['Authorization'] = `Bearer ${token}`;
        response = await fetch(`${BASE_URL}/api/users/me/export`, { method: 'GET', headers });
      }
    }
  }

  if (response.status === 401) {
    throw new Error('Your session has expired. Please sign in again.');
  }

  if (!response.ok) {
    throw new Error('Unable to export your data. Please try again.');
  }

  const blob = await response.blob();
  const contentDisposition = response.headers.get('Content-Disposition');
  let filename = `vyqor-my-data-${new Date().toISOString().split('T')[0]}.json`;
  if (contentDisposition && contentDisposition.includes('filename=')) {
    const match = contentDisposition.match(/filename="?([^"]+)"?/);
    if (match && match[1]) {
      filename = match[1];
    }
  }

  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

