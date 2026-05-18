// ============================================================
// api.js — All HTTP calls to the backend
// ============================================================

const API = '/api';

// ── Storage helpers ──────────────────────────────────────
const getToken  = () => localStorage.getItem('et_token');
const setToken  = (t) => localStorage.setItem('et_token', t);
const getUser   = () => JSON.parse(localStorage.getItem('et_user') || 'null');
const setUser   = (u) => localStorage.setItem('et_user', JSON.stringify(u));
const clearAuth = () => { localStorage.removeItem('et_token'); localStorage.removeItem('et_user'); };

// ── Base fetch ───────────────────────────────────────────
async function apiFetch(path, { method = 'GET', body, auth = true } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (auth && getToken()) headers['Authorization'] = `Bearer ${getToken()}`;
    const res = await fetch(`${API}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
}

// ── Auth ─────────────────────────────────────────────────
const authAPI = {
    login:    (email, password) => apiFetch('/auth/login',    { method:'POST', body:{email, password}, auth:false }),
    register: (name, email, password) => apiFetch('/auth/register', { method:'POST', body:{name, email, password}, auth:false }),
    me:       () => apiFetch('/auth/me'),
};

// ── Transactions ─────────────────────────────────────────
const txnAPI = {
    list:   (params = {}) => apiFetch('/transactions?' + new URLSearchParams(params)),
    create: (data) => apiFetch('/transactions', { method:'POST', body:data }),
    update: (id, data) => apiFetch(`/transactions/${id}`, { method:'PUT', body:data }),
    delete: (id) => apiFetch(`/transactions/${id}`, { method:'DELETE' }),
};

// ── Dashboard ────────────────────────────────────────────
const dashAPI = {
    stats: (month) => apiFetch('/dashboard' + (month ? `?month=${month}` : '')),
};

// ── Budget ───────────────────────────────────────────────
const budgetAPI = {
    list:  () => apiFetch('/budgets'),
    save:  (amount, month) => apiFetch('/budgets', { method:'POST', body:{ amount, month } }),
};

// ── Categories ───────────────────────────────────────────
const catAPI = {
    list:   () => apiFetch('/categories'),
    create: (data) => apiFetch('/categories', { method:'POST', body:data }),
};
