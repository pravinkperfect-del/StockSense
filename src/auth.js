import { api } from './api';

const KEY = 'stocksense-token';
export const isSignedIn = () => !!localStorage.getItem(KEY);

// Send the token with every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// An expired session goes back to the login screen
api.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && isSignedIn()) {
    localStorage.removeItem(KEY);
    window.location.reload();
  }
  return Promise.reject(error);
});

async function send(request) {
  try {
    return (await request).data;
  } catch (error) {
    const detail = error.response?.data?.detail;
    throw new Error(typeof detail === 'string' ? detail : 'Cannot reach the backend.');
  }
}

export async function login(email, password) {
  const data = await send(api.post('/auth/login', { email, password }));
  localStorage.setItem(KEY, data.token);
}

export async function logout() {
  try {
    await send(api.post('/auth/logout'));
  } catch {
    // Sign out on this device even if the server is unreachable
  } finally {
    localStorage.removeItem(KEY);
  }
}

export const getAccount = () => send(api.get('/auth/me'));
export const updateAccount = (body) => send(api.put('/auth/account', body));