import { clearSession, getToken } from './session.js';

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// GitHub Pages has no backend. Serve the seeded example data directly from
// seed_data.json so the preview still shows the found/lost items.
const params = new URLSearchParams(location.search);
const STATIC_PREVIEW = location.hostname.endsWith('github.io') || params.has('static');
const seedUrl = new URL('../seed/seed_data.json', import.meta.url);
const siteRoot = new URL('../', import.meta.url).pathname;
let seedCache;

async function getSeedData() {
  if (!seedCache) {
    seedCache = fetch(seedUrl).then((response) => {
      if (!response.ok) throw new Error('Could not load the example data.');
      return response.json();
    });
  }
  return seedCache;
}

function staticItem(record, type, index) {
  const date = new Date(Date.now() - (record.daysAgo ?? 1) * 24 * 60 * 60 * 1000).toISOString();
  const imageUrl = record.imageUrl?.startsWith('/')
    ? `${siteRoot}${record.imageUrl.slice(1)}`
    : record.imageUrl;

  return {
    _id: `${type}-${index}`,
    title: record.title,
    category: record.category,
    description: record.description,
    location: record.location,
    imageUrl,
    date,
    createdAt: date,
    type,
    status: 'open',
    owner: { name: 'Campus member', email: '' }
  };
}

async function staticRequest(path) {
  const url = new URL(path, location.origin);
  const parts = url.pathname.split('/').filter(Boolean);

  if (url.pathname === '/claims/mine') {
    return { success: true, data: { claims: [] } };
  }

  if (parts[0] !== 'items') {
    throw new ApiError(
      501,
      'STATIC_PREVIEW',
      'Accounts, reporting and claims need the server and are disabled in this preview.'
    );
  }

  const seed = await getSeedData();
  const all = [
    ...seed.found.map((record, index) => staticItem(record, 'found', index)),
    ...seed.lost.map((record, index) => staticItem(record, 'lost', index))
  ];

  if (parts[1]) {
    const item = all.find((entry) => entry._id === decodeURIComponent(parts[1]));
    if (!item) throw new ApiError(404, 'NOT_FOUND', 'Item not found');
    return { success: true, data: { item } };
  }

  const q = (url.searchParams.get('q') || '').toLowerCase();
  const locationFilter = (url.searchParams.get('location') || '').toLowerCase();
  const category = url.searchParams.get('category') || '';
  const type = url.searchParams.get('type') || '';
  const status = url.searchParams.get('status') || '';

  const items = all.filter((item) => {
    if (q && !`${item.title} ${item.description}`.toLowerCase().includes(q)) return false;
    if (locationFilter && !item.location.toLowerCase().includes(locationFilter)) return false;
    if (category && item.category !== category) return false;
    if (type && item.type !== type) return false;
    if (status && item.status !== status) return false;
    return true;
  });

  const sort = url.searchParams.get('sort') || 'newest';
  items.sort((a, b) => {
    if (sort === 'oldest') return new Date(a.date) - new Date(b.date);
    if (sort === 'date_asc') return new Date(a.date) - new Date(b.date);
    if (sort === 'date_desc') return new Date(b.date) - new Date(a.date);
    return new Date(b.date) - new Date(a.date);
  });

  const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
  const limit = Number(url.searchParams.get('limit')) || 12;
  const total = items.length;

  return {
    success: true,
    data: {
      items: items.slice((page - 1) * limit, page * limit),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    }
  };
}

async function request(path, { method = 'GET', body, headers = {} } = {}) {
  if (STATIC_PREVIEW) return staticRequest(path);

  const finalHeaders = { ...headers };
  let payload;

  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const token = getToken();
  if (token) finalHeaders.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: finalHeaders,
      body: payload
    });
  } catch {
    if (method === 'GET' && path.startsWith('/items')) return staticRequest(path);
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Please try again.');
  }

  const contentType = response.headers.get('content-type') || '';
  if (
    method === 'GET' &&
    path.startsWith('/items') &&
    (response.status === 404 || contentType.includes('text/html'))
  ) {
    return staticRequest(path);
  }

  let data = {};
  try {
    data = await response.json();
  } catch {
    // A non-JSON response is still an error below.
  }

  if (!response.ok) {
    const error = data.error || {};
    const isAuthAttempt = path.startsWith('/auth/login') || path.startsWith('/auth/register');

    if (response.status === 401 && !isAuthAttempt) {
      clearSession();
      sessionStorage.setItem('clf_expired', '1');
      window.dispatchEvent(new CustomEvent('session:expired'));
    }

    throw new ApiError(
      response.status,
      error.code || 'REQUEST_FAILED',
      error.message || 'The request could not be completed',
      error.details
    );
  }

  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  del: (path) => request(path, { method: 'DELETE' }),
  upload: (path, formData) => request(path, { method: 'POST', body: formData })
};
