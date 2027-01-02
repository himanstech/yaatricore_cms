export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'https://yaatricore-backend.onrender.com'
).replace(/\/+$/, '');

export const ADMIN_TOKEN_KEY = 'yc_admin_token';

export function getAdminToken() {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token) {
  if (typeof window === 'undefined') return;
  try {
    if (token) window.localStorage.setItem(ADMIN_TOKEN_KEY, token);
    else window.localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {}
}

export function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, token, isFormData = false, headers = {} } = options;
  const authToken = token !== undefined ? token : getAdminToken();

  const reqHeaders = { ...headers };
  if (authToken) reqHeaders.Authorization = `Bearer ${authToken}`;
  if (!isFormData && body !== undefined && !reqHeaders['Content-Type']) {
    reqHeaders['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: reqHeaders,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    const err = new Error(json?.message || json?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = json;
    throw err;
  }

  return json;
}

/* ==========================================================================
   CMS Admin API Endpoints
   ========================================================================== */

export const metaApi = {
  get: () => apiRequest('/api/config/meta', { token: null }),
};

export const adminAuthApi = {
  login: (email, password) =>
    apiRequest('/api/admin/auth/login', { method: 'POST', body: { email, password }, token: null }),
  logout: () => apiRequest('/api/admin/auth/logout', { method: 'POST' }),
  me: () => apiRequest('/api/admin/auth/me'),
  updateProfile: (payload, isFormData = false) =>
    apiRequest('/api/admin/auth/profile', { method: 'PUT', body: payload, isFormData }),
  changePassword: (currentPassword, newPassword, confirmPassword) =>
    apiRequest('/api/admin/auth/password', {
      method: 'PUT',
      body: { currentPassword, newPassword, confirmPassword },
    }),
  forgotPassword: (email) =>
    apiRequest('/api/admin/auth/forgot-password', { method: 'POST', body: { email }, token: null }),
  resetPassword: (email, otp, newPassword) =>
    apiRequest('/api/admin/auth/reset-password', {
      method: 'POST',
      body: { email, otp, newPassword },
      token: null,
    }),
};

export const dashboardApi = {
  getOverview: () => apiRequest('/api/admin/dashboard'),
};

export const eventsApi = {
  list: (params = {}) => apiRequest(`/api/events${buildQuery({ limit: 100, status: 'All', ...params })}`),
  get: (id) => apiRequest(`/api/events/${encodeURIComponent(id)}`),
  create: (payload) => apiRequest('/api/events', { method: 'POST', body: payload }),
  update: (id, payload) =>
    apiRequest(`/api/events/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  changeStatus: (id, status) =>
    apiRequest(`/api/events/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { status },
    }),
  changeFeatured: (id, featured) =>
    apiRequest(`/api/events/${encodeURIComponent(id)}/featured`, {
      method: 'PATCH',
      body: { featured },
    }),
  remove: (id) => apiRequest(`/api/events/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const hostsApi = {
  list: (params = {}) => apiRequest(`/api/hosts${buildQuery({ status: 'All', ...params })}`),
  get: (id) => apiRequest(`/api/hosts/${encodeURIComponent(id)}`),
  create: (payload) => apiRequest('/api/hosts', { method: 'POST', body: payload }),
  update: (id, payload) =>
    apiRequest(`/api/hosts/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  remove: (id) => apiRequest(`/api/hosts/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const citiesApi = {
  list: (all = true) => apiRequest(`/api/cities${buildQuery(all ? { all: 'true' } : {})}`),
  create: (payload) => apiRequest('/api/cities', { method: 'POST', body: payload }),
  update: (id, payload) =>
    apiRequest(`/api/cities/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  remove: (id) => apiRequest(`/api/cities/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const bookingsApi = {
  listAdmin: (params = {}) =>
    apiRequest(`/api/bookings${buildQuery({ limit: 100, status: 'All', ...params })}`),
  exportCsv: async (params = {}) => {
    const authToken = getAdminToken();
    const res = await fetch(`${API_BASE_URL}/api/bookings/export/csv${buildQuery(params)}`, {
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
    });
    if (!res.ok) throw new Error(`CSV export failed (${res.status})`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'yatracore_payment_records.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },
  refund: (id, payload = {}) =>
    apiRequest(`/api/bookings/${encodeURIComponent(id)}/refund`, { method: 'POST', body: payload }),
  rejectCancelRequest: (id, payload = {}) =>
    apiRequest(`/api/bookings/${encodeURIComponent(id)}/cancel-request/reject`, {
      method: 'POST',
      body: payload,
    }),
  getRefundPreview: (id) =>
    apiRequest(`/api/bookings/${encodeURIComponent(id)}/refund-preview`),
  updateStatus: (id, status) =>
    apiRequest(`/api/bookings/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { status },
    }),
  bulkMessage: ({ bookingIds, channel, subject, message }) =>
    apiRequest('/api/bookings/bulk-message', {
      method: 'POST',
      body: { bookingIds, channel, subject, message },
    }),
  remove: (id) => apiRequest(`/api/bookings/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const paymentsApi = {
  getConfig: () => apiRequest('/api/payments/config', { token: null }),
  getRefundPolicy: () => apiRequest('/api/payments/refund-policy', { token: null }),
  getPaymentDetails: (paymentId) =>
    apiRequest(`/api/payments/${encodeURIComponent(paymentId)}`),
  getRefundStatus: (refundId) =>
    apiRequest(`/api/payments/refunds/${encodeURIComponent(refundId)}`),
};

export const blogsApi = {
  list: (params = {}) => apiRequest(`/api/blogs${buildQuery({ limit: 100, status: 'All', ...params })}`),
  get: (idOrSlug) => apiRequest(`/api/blogs/${encodeURIComponent(idOrSlug)}`),
  create: (payload) => apiRequest('/api/blogs', { method: 'POST', body: payload }),
  update: (idOrSlug, payload) =>
    apiRequest(`/api/blogs/${encodeURIComponent(idOrSlug)}`, { method: 'PUT', body: payload }),
  changeStatus: (idOrSlug, status) =>
    apiRequest(`/api/blogs/${encodeURIComponent(idOrSlug)}/status`, {
      method: 'PATCH',
      body: { status },
    }),
  remove: (idOrSlug) =>
    apiRequest(`/api/blogs/${encodeURIComponent(idOrSlug)}`, { method: 'DELETE' }),
};

export const faqsApi = {
  list: (tab) => apiRequest(`/api/faqs${buildQuery(tab ? { tab } : {})}`),
  addTab: (name) => apiRequest('/api/faqs/tabs', { method: 'POST', body: { name } }),
  deleteTab: (name, moveTo) =>
    apiRequest(`/api/faqs/tabs/${encodeURIComponent(name)}${buildQuery({ moveTo })}`, {
      method: 'DELETE',
    }),
  create: (payload) => apiRequest('/api/faqs', { method: 'POST', body: payload }),
  update: (id, payload) =>
    apiRequest(`/api/faqs/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  remove: (id) => apiRequest(`/api/faqs/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const testimonialsApi = {
  list: (params = {}) => apiRequest(`/api/testimonials${buildQuery(params)}`),
  create: (payload) => apiRequest('/api/testimonials', { method: 'POST', body: payload }),
  update: (id, payload) =>
    apiRequest(`/api/testimonials/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  remove: (id) => apiRequest(`/api/testimonials/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const leadsApi = {
  list: (params = {}) =>
    apiRequest(`/api/leads${buildQuery({ limit: 100, status: 'All', ...params })}`),
  updateStatus: (id, status, note) =>
    apiRequest(`/api/leads/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { status, note },
    }),
  sendMessage: (id, { channel, subject, message }) =>
    apiRequest(`/api/leads/${encodeURIComponent(id)}/message`, {
      method: 'POST',
      body: { channel, subject, message },
    }),
  remove: (id) => apiRequest(`/api/leads/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const supportApi = {
  list: (params = {}) => apiRequest(`/api/support${buildQuery({ status: 'All', ...params })}`),
  create: (payload) => apiRequest('/api/support', { method: 'POST', body: payload }),
  updateStatus: (id, status, adminReply) =>
    apiRequest(`/api/support/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { status, adminReply },
    }),
  remove: (id) => apiRequest(`/api/support/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const mediaApi = {
  uploadImage: (file, { folder = 'media', label, tags } = {}) => {
    const fd = new FormData();
    fd.append('image', file);
    if (folder) fd.append('folder', folder);
    if (label) fd.append('label', label);
    if (tags) fd.append('tags', Array.isArray(tags) ? tags.join(',') : tags);
    return apiRequest('/api/uploads/image', { method: 'POST', body: fd, isFormData: true });
  },
  uploadImages: (files, folder = 'events') => {
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append('images', f));
    if (folder) fd.append('folder', folder);
    return apiRequest('/api/uploads/images', { method: 'POST', body: fd, isFormData: true });
  },
  list: (params = {}) => apiRequest(`/api/media${buildQuery(params)}`),
  remove: (id) => apiRequest(`/api/media/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
