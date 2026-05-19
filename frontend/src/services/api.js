const API_BASE = 'http://localhost/carMeet/backend';

function getToken() {
  return localStorage.getItem('carmeet_token');
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw { status: res.status, message: data.error || 'Error desconocido', data };
  }

  return data;
}

// ── Auth ──────────────────────────────────────────────────────────
export const api = {
  auth: {
    login:    (body) => request('/auth/login',    { method: 'POST', body: JSON.stringify(body) }),
    register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
    me:       ()     => request('/auth/me'),
  },

  // ── Events ────────────────────────────────────────────────────
  events: {
    list:   (params = {}) => request('/events?' + new URLSearchParams(params)),
    get:    (id)          => request(`/events/${id}`),
    create: (body)        => request('/events',    { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body)    => request(`/events/${id}`, { method: 'PUT',  body: JSON.stringify(body) }),
    delete: (id)          => request(`/events/${id}`, { method: 'DELETE' }),
  },

  // ── Cars ──────────────────────────────────────────────────────
  cars: {
    list:   (params = {}) => request('/cars?' + new URLSearchParams(params)),
    get:    (id)          => request(`/cars/${id}`),
    create: (body)        => request('/cars',    { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body)    => request(`/cars/${id}`, { method: 'PUT',  body: JSON.stringify(body) }),
    delete: (id)          => request(`/cars/${id}`, { method: 'DELETE' }),
  },

  // ── Participants ──────────────────────────────────────────────
  participants: {
    register:  (body) => request('/participants/register', { method: 'POST', body: JSON.stringify(body) }),
    myEvents:  ()     => request('/participants/my-events'),
    verify:    (qr)   => request(`/participants/verify/${qr}`),
  },

  // ── Check-ins ─────────────────────────────────────────────────
  checkins: {
    checkin: (body)     => request('/checkins', { method: 'POST', body: JSON.stringify(body) }),
    stats:   (eventId)  => request(`/checkins/stats/${eventId}`),
  },

  // ── Users ─────────────────────────────────────────────────────
  users: {
    profile:     ()           => request('/users/profile'),
    updateProfile: (body)     => request('/users/profile', { method: 'PUT', body: JSON.stringify(body) }),
    all:         ()           => request('/users/all'),
    changeRole:  (id, role)   => request(`/users/role/${id}`,  { method: 'PUT', body: JSON.stringify({ role }) }),
    block:       (id)         => request(`/users/block/${id}`,  { method: 'PUT' }),
  },

  // ── Shops ─────────────────────────────────────────────────────
  shops: {
    list:   (params = {}) => request('/shops?' + new URLSearchParams(params)),
    get:    (id)          => request(`/shops/${id}`),
    create: (body)        => request('/shops', { method: 'POST', body: JSON.stringify(body) }),
  },
};
