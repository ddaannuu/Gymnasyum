import { useCallback, useEffect, useState } from 'react';

const BASE = import.meta.env.VITE_API_URL || '/api';
export const getToken = () => localStorage.getItem('token');

export class ApiError extends Error {
  constructor(message, status, details) { super(message); this.status = status; this.details = details || {}; }
}

async function req(path, { method = 'GET', body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401 && !path.startsWith('/auth/login')) {
    localStorage.removeItem('token');
    window.location.href = '/login';
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || 'Terjadi kesalahan', res.status, data.details);
  return data;
}

export const api = {
  get: (p) => req(p),
  post: (p, b = {}) => req(p, { method: 'POST', body: b }),
  put: (p, b) => req(p, { method: 'PUT', body: b }),
  patch: (p, b) => req(p, { method: 'PATCH', body: b }),
  del: (p) => req(p, { method: 'DELETE' }),
};

// Hook sederhana: muat data dan sediakan reload
export function useLoad(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const load = useCallback(async () => {
    try { setState((s) => ({ ...s, error: null })); setState({ data: await fn(), loading: false, error: null }); }
    catch (e) { setState({ data: null, loading: false, error: e.message }); }
  }, deps); // eslint-disable-line
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}

export const errMsg = (e) => e.details && Object.keys(e.details).length ? Object.values(e.details).join('. ') : e.message;
