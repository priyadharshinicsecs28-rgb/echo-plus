/**
 * Centralized API Service for PROJECT ECHO+
 * Connects to Flask REST API; gracefully reports offline status if backend is unreachable.
 */

const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `API error (${res.status})`);
  }
  return data;
}

export const apiService = {
  getHealth: () => request('/health'),
  getStatistics: () => request('/statistics'),
  getAlerts: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    });
    const query = qs.toString();
    return request(`/alerts${query ? `?${query}` : ''}`);
  },
  getAlertById: (id) => request(`/alerts/${id}`),
  createAlert: (payload) =>
    request('/alerts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getSecurityEvents: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    });
    const query = qs.toString();
    return request(`/security/events${query ? `?${query}` : ''}`);
  },
  getSettings: () => request('/settings'),
  updateSettings: (settings) =>
    request('/settings', {
      method: 'POST',
      body: JSON.stringify({ settings }),
    }),
};
