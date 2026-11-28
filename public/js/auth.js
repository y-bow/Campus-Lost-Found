import { api } from './api.js';
import { clearSession, getCachedUser, getToken, setToken, setUser } from './session.js';

export function startSession(data) {
  setToken(data.token);
  setUser(data.user);
  window.dispatchEvent(new CustomEvent('session:changed'));
}

export async function login(email, password) {
  const data = await api.post('/auth/login', { email, password });
  startSession(data.data);
  return data.data.user;
}

export async function register(name, email, password) {
  const data = await api.post('/auth/register', { name, email, password });
  startSession(data.data);
  return data.data.user;
}

export async function updateName(name) {
  const data = await api.patch('/auth/me', { name });
  setUser(data.data.user);
  window.dispatchEvent(new CustomEvent('session:changed'));
  return data.data.user;
}

export function logout() {
  clearSession();
  window.dispatchEvent(new CustomEvent('session:changed'));
}

export function cachedUser() {
  return getCachedUser();
}

export async function fetchCurrentUser() {
  if (!getToken()) return null;

  try {
    const data = await api.get('/auth/me');
    setUser(data.data.user);
    window.dispatchEvent(new CustomEvent('session:changed'));
    return data.data.user;
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}

export async function requireAuth({ admin = false, next } = {}) {
  const user = await fetchCurrentUser();

  if (!user) {
    const returnTo = next || `${location.pathname}${location.search}`;
    location.replace(`pages/login.html?next=${encodeURIComponent(returnTo)}`);
    return null;
  }

  if (admin && user.role !== 'admin') {
    location.replace('pages/dashboard.html');
    return null;
  }

  return user;
}
