export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/';

async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  // Add token if available
  const token = localStorage.getItem('token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.message || 'Request failed';
    const error = new Error(message);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}

export const AuthAPI = {
  login: ({ email, password }) =>
    request('api/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),
  signup: ({ name, email, password, confirmPassword, userType, cnic, phone }) =>
    request('api/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, confirmPassword, userType, cnic, phone })
    }),
  profile: (token) =>
    request('api/profile', {
      headers: { Authorization: `Bearer ${token}` }
    }),
  forgotPassword: ({ email }) =>
    request('api/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email })
    }),
  verifyOtp: ({ email, otp }) =>
    request('api/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp })
    }),
  resetPassword: ({ token, password, confirmPassword }) =>
  request('api/reset-password', {
    method: 'POST',
    body: JSON.stringify({
      token,
      newPassword: password,
      confirmPassword
    })
  }),
  verifyLoginOTP: ({ email, otp }) =>
    request('api/login-verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp })
    })
};

export const CampaignAPI = {
  getAll: () => request('api/campaigns'),
  getById: (id) => request(`api/campaigns/${id}`),
  create: ({ name, description }) =>
    request('api/campaigns', {
      method: 'POST',
      body: JSON.stringify({ name, description })
    }),
  update: (id, { name, description }) =>
    request(`api/campaigns/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name, description })
    }),
  delete: (id) =>
    request(`api/campaigns/${id}`, {
      method: 'DELETE'
    }),
  addPosition: (campaignId, positionName) =>
    request(`api/campaigns/${campaignId}/positions`, {
      method: 'POST',
      body: JSON.stringify({ positionName })
    }),
  getPositions: (campaignId) =>
    request(`api/campaigns/${campaignId}/positions`),
  removePosition: (campaignId, positionName) =>
    request(`api/campaigns/${campaignId}/positions/${encodeURIComponent(positionName)}`, {
      method: 'DELETE'
    })
};
