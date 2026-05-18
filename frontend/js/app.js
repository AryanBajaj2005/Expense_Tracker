// ============================================================
// app.js — Main Application Logic
// ============================================================

// ── State ─────────────────────────────────────────────────
let state = {
    currentPage: 'dashboard',
    txnType: 'expense',
    modalTxnType: 'expense',
    categories: [],
    pieChart: null,
    barChart: null,
    reportPie: null,
    reportBar: null,
};

// ── Category color lookup ─────────────────────────────────
const CAT_COLORS = {
    'Food & Dining':'#f59e0b','Transport':'#3b82f6','Shopping':'#ec4899',
    'Entertainment':'#8b5cf6','Health':'#10b981','Rent & Housing':'#f97316',
    'Education':'#06b6d4','Utilities':'#84cc16','Salary':'#22c55e',
    'Freelance':'#a855f7','Investment':'#14b8a6','Other':'#94a3b8',
};
const getCatColor = (name) => CAT_COLORS[name] || '#6366f1';
const getCatIcon  = (cats, name) => {
    const c = cats.find(c => c.name === name);
    return c ? c.icon : '📦';
};

// ── Format helpers ────────────────────────────────────────
const fmt = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
const monthStr = (d) => new Date(d).toISOString().slice(0, 7);
const today = () => new Date().toISOString().slice(0, 10);
const currentMonth = () => new Date().toISOString().slice(0, 7);

// ── Toast ─────────────────────────────────────────────────
function toast(msg, type = 'success') {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.className = `toast ${type}`;
    el.classList.remove('hidden');
    setTimeout(() => el.classList.add('hidden'), 3000);
}

// ════════════════════════════════════════════
//  AUTH
// ════════════════════════════════════════════
function switchTab(tab) {
    document.querySelectorAll('.auth-tab').forEach((t, i) => {
        t.classList.toggle('active', (i === 0 && tab === 'login') || (i === 1 && tab === 'register'));
    });
    document.getElementById('login-form').classList.toggle('hidden', tab !== 'login');
    document.getElementById('register-form').classList.toggle('hidden', tab !== 'register');
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const pass  = document.getElementById('login-password').value;
    const errEl = document.getElementById('login-error');
    errEl.classList.add('hidden');
    try {
        const data = await authAPI.login(email, pass);
        setToken(data.token);
        setUser(data.user);
        initApp();
    } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const name  = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const pass  = document.getElementById('reg-password').value;
    const errEl = document.getElementById('register-error');
    errEl.classList.add('hidden');
    try {
        const data = await authAPI.register(name, email, pass);
        setToken(data.token);
        setUser(data.user);
        initApp();
    } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
    }
}

function logout() {
    clearAuth();
    document.getElementById('app').classList.add('hidden');
    document.getElementById('auth-screen').classList.remove('hidden');
}

// ════════════════════════════════════════════
//  INIT
// ════════════════════════════════════════════
async function initApp() {
    if (!getToken()) return;
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');

    const user = getUser();
    if (user) {
        document.getElementById('sidebar-user').innerHTML =
            `<strong>${user.name}</strong><br/><span style="font-size:0.75rem">${user.email}</span>`;
    }

    // Load categories first (used everywhere)
    state.categories = await catAPI.list().catch(() => []);

    // Set date defaults
    document.getElementById('dash-month').value = currentMonth();
    document.getElementById('report-month').value = currentMonth();
    document.getElementById('budget-month').value = currentMonth();
    document.getElementById('txn-date').value = today();
    document.getElementById('dash-date').textContent =
        new Date().toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long', year:'numeric' });

    // Populate category dropdowns
    populateCategorySelects();

    navigate('dashboard');
}

function populateCategorySelects() {
    const cats = state.categories;
    const makeOptions = (selId, filterType) => {
        const sel = document.getElementById(selId);
        if (!sel) return;
        sel.innerHTML = '';
        cats.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.name;
            opt.textContent = `${c.icon} ${c.name}`;
            sel.appendChild(opt);
        });
    };
    makeOptions('txn-category');
    makeOptions('modal-category');

    // Filter bar
    const filterCat = document.getElementById('filter-category');
    if (filterCat) {
        filterCat.innerHTML = '<option value="">All Categories</option>';
        cats.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.name;
            opt.textContent = `${c.icon} ${c.name}`;
            filterCat.appendChild(opt);
        });
    }
}

// ════════════════════════════════════════════
//  NAVIGATION
// ════════════════════════════════════════════
const PAGE_TITLES = {
    dashboard: 'Dashboard', transactions: 'Transactions', add: 'Add Entry',
    reports: 'Reports', budget: 'Budget', categories: 'Categories',
};

function navigate(page) {
    // Close sidebar on mobile
    document.getElementById('sidebar').classList.remove('open');

    state.currentPage = page;

    // Update nav active
    document.querySelectorAll('.nav-item').forEach(el => {
        el.classList.toggle('active', el.dataset.page === page);
    });

    // Show/hide pages
    document.querySelectorAll('.page').forEach(el => {
        el.classList.toggle('active', el.id === `page-${page}`);
    });

    // Topbar title
    document.getElementById('topbar-title').textContent = PAGE_TITLES[page] || page;

    // Load data for page
    const loaders = {
        dashboard: loadDashboard,
        transactions: loadTransactions,
        reports: loadReports,
        budget: loadBudgets,
        categories: loadCategories,
    };
    if (loaders[page]) loaders[page]();
    return false;
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
}

// ════════════════════════════════════════════
//  DASHBOARD
// ════════════════════════════════════════════
async function loadDashboard() {
    const month = document.getElementById('dash-month').value;
    try {
        const d = await dashAPI.stats(month);

        document.getElementById('stat-income').textContent   = fmt(d.totalIncome);
        document.getElementById('stat-expenses').textContent = fmt(d.totalExpenses);
        document.getElementById('stat-balance').textContent  = fmt(d.balance);
        document.getElementById('stat-budget').textContent   = d.budget ? fmt(d.budget) : 'Not set';

        // Budget bar
        if (d.budget) {
            console.log("Budget data:", { expenses: d.monthExpenses, budget: d.budget });
            const pct = Math.min((d.monthExpenses / d.budget) * 100, 100);
            document.getElementById('budget-bar-fill').style.width = pct + '%';
            document.getElementById('budget-bar-fill').style.background =
                pct > 100 ? 'linear-gradient(90deg,#f87171,#ef4444)' :
                pct > 80  ? 'linear-gradient(90deg,#fbbf24,#f59e0b)' :
                            'linear-gradient(90deg,#6ee7b7,#34d399)';
            document.getElementById('budget-bar-label').textContent =
                `${fmt(d.monthExpenses)} / ${fmt(d.budget)}`;
            
            const exceeded = d.monthExpenses - d.budget;
            const warningEl = document.getElementById('budget-warning');
            const percentUsed = (d.monthExpenses / d.budget) * 100;
            console.log("Warning check:", { exceeded, percentUsed });

            if (exceeded > 0) {
                warningEl.textContent = `⚠️ You've exceeded your monthly budget by ${fmt(exceeded)}!`;
                warningEl.style.color = '#ef4444';
                warningEl.classList.remove('hidden');
                console.log("Showing exceeded warning");
            } else if (percentUsed >= 90) {
                const remaining = d.budget - d.monthExpenses;
                warningEl.textContent = `⚠️ Warning: You've used ${percentUsed.toFixed(0)}% of your budget. Only ${fmt(remaining)} left!`;
                warningEl.style.color = '#f59e0b';
                warningEl.classList.remove('hidden');
                console.log("Showing 90% warning");
            } else {
                warningEl.classList.add('hidden');
                console.log("Hiding warning");
            }
            document.getElementById('budget-bar-wrap').style.display = 'block';
        } else {
            console.log("No budget set for this month");
            document.getElementById('budget-bar-wrap').style.display = 'none';
        }

        // Pie chart
        renderPieChart('pie-chart', d.categoryBreakdown);

        // Bar chart
        renderBarChart('bar-chart', d.monthlyTrend);

        // Recent transactions
        renderTxnList('recent-list', d.recentTransactions, true);
    } catch (err) {
        console.error(err);
    }
}

function renderPieChart(canvasId, data) {
    const key = canvasId === 'pie-chart' ? 'pieChart' : 'reportPie';
    if (state[key]) { state[key].destroy(); state[key] = null; }
    const canvas = document.getElementById(canvasId);
    if (!canvas || !data || !data.length) return;

    state[key] = new Chart(canvas.getContext('2d'), {
        type: 'doughnut',
        data: {
            labels: data.map(d => d.category),
            datasets: [{
                data: data.map(d => d.total),
                backgroundColor: data.map(d => getCatColor(d.category)),
                borderColor: '#1a1e28',
                borderWidth: 2,
                hoverOffset: 6,
            }],
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: {
                legend: { position:'right', labels: { color:'#8892a4', font:{size:11}, padding:12, boxWidth:12 }},
                tooltip: { callbacks: { label: ctx => ` ${fmt(ctx.parsed)}` } }
            },
            cutout: '65%',
        }
    });
}

function renderBarChart(canvasId, data) {
    const key = canvasId === 'bar-chart' ? 'barChart' : 'reportBar';
    if (state[key]) { state[key].destroy(); state[key] = null; }
    const canvas = document.getElementById(canvasId);
    if (!canvas || !data || !data.length) return;

    state[key] = new Chart(canvas.getContext('2d'), {
        type: 'bar',
        data: {
            labels: data.map(d => d.month),
            datasets: [
                {
                    label: 'Income',
                    data: data.map(d => d.income),
                    backgroundColor: 'rgba(74,222,128,0.7)',
                    borderRadius: 6,
                },
                {
                    label: 'Expenses',
                    data: data.map(d => d.expenses),
                    backgroundColor: 'rgba(248,113,113,0.7)',
                    borderRadius: 6,
                },
            ],
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color:'#8892a4', font:{size:11} } },
                tooltip: { callbacks: { label: ctx => ` ${fmt(ctx.parsed.y)}` } }
            },
            scales: {
                x: { ticks:{ color:'#8892a4' }, grid:{ color:'rgba(255,255,255,0.04)' } },
                y: { ticks:{ color:'#8892a4', callback: v => '₹'+v }, grid:{ color:'rgba(255,255,255,0.04)' } },
            },
        }
    });
}

// ════════════════════════════════════════════
//  TRANSACTIONS
// ════════════════════════════════════════════
async function loadTransactions() {
    const params = {
        type:     document.getElementById('filter-type')?.value     || '',
        category: document.getElementById('filter-category')?.value || '',
        from:     document.getElementById('filter-from')?.value     || '',
        to:       document.getElementById('filter-to')?.value       || '',
        limit:    200,
    };
    // Remove empty params
    Object.keys(params).forEach(k => { if (!params[k]) delete params[k]; });

    try {
        const txns = await txnAPI.list(params);
        renderTxnList('txn-list-full', txns, false);
    } catch (err) { console.error(err); }
}

function clearFilters() {
    ['filter-type','filter-category','filter-from','filter-to'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    loadTransactions();
}

function renderTxnList(containerId, txns, compact) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (!txns || !txns.length) {
        el.innerHTML = `<div class="empty-state"><div class="empty-icon">🪙</div><p>No transactions found</p></div>`;
        return;
    }

    el.innerHTML = txns.map(t => {
        const icon  = getCatIcon(state.categories, t.category);
        const color = getCatColor(t.category);
        const sign  = t.type === 'income' ? '+' : '-';
        return `
        <div class="txn-item">
            <div class="txn-cat-icon" style="background:${color}22;color:${color}">${icon}</div>
            <div class="txn-info">
                <div class="txn-name">${t.description || t.category}</div>
                <div class="txn-meta">${t.category} · ${fmtDate(t.date)}</div>
            </div>
            <div class="txn-amount ${t.type}">${sign}${fmt(t.amount)}</div>
            ${!compact ? `
            <div class="txn-actions">
                <button class="btn-icon edit" onclick="openEditModal(${JSON.stringify(t).replace(/"/g,"&quot;")})" title="Edit">✏️</button>
                <button class="btn-icon" onclick="deleteTxn(${t.id})" title="Delete">🗑️</button>
            </div>` : ''}
        </div>`;
    }).join('');
}

// ════════════════════════════════════════════
//  ADD TRANSACTION FORM
// ════════════════════════════════════════════
function setType(type) {
    state.txnType = type;
    document.querySelectorAll('#txn-form .type-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.type === type);
    });
}

function resetForm() {
    document.getElementById('txn-form').reset();
    document.getElementById('txn-date').value = today();
    document.getElementById('edit-id').value = '';
    document.getElementById('add-page-title').textContent = 'Add Transaction';
    document.getElementById('txn-submit-btn').textContent = 'Save Transaction';
    setType('expense');
}

async function handleTxnSubmit(e) {
    e.preventDefault();
    const payload = {
        amount:      parseFloat(document.getElementById('txn-amount').value),
        type:        state.txnType,
        category:    document.getElementById('txn-category').value,
        description: document.getElementById('txn-desc').value,
        date:        document.getElementById('txn-date').value,
    };
    const editId = document.getElementById('edit-id').value;
    try {
        if (editId) {
            await txnAPI.update(editId, payload);
            toast('Transaction updated ✓');
        } else {
            await txnAPI.create(payload);
            toast('Transaction saved ✓');
        }
        resetForm();
        navigate('transactions');
    } catch (err) { toast(err.message, 'error'); }
}

async function deleteTxn(id) {
    if (!confirm('Delete this transaction?')) return;
    try {
        await txnAPI.delete(id);
        toast('Deleted ✓');
        loadTransactions();
        if (state.currentPage === 'dashboard') loadDashboard();
    } catch (err) { toast(err.message, 'error'); }
}

// ════════════════════════════════════════════
//  EDIT MODAL
// ════════════════════════════════════════════
function openEditModal(txn) {
    document.getElementById('modal-id').value       = txn.id;
    document.getElementById('modal-amount').value   = txn.amount;
    document.getElementById('modal-date').value     = txn.date;
    document.getElementById('modal-desc').value     = txn.description || '';
    document.getElementById('modal-category').value = txn.category;
    setModalType(txn.type);
    document.getElementById('edit-modal').classList.remove('hidden');
}

function closeEditModal() {
    document.getElementById('edit-modal').classList.add('hidden');
}

function setModalType(type) {
    state.modalTxnType = type;
    document.querySelectorAll('#edit-form .type-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.type === type);
    });
}

async function handleEditSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('modal-id').value;
    const payload = {
        amount:      parseFloat(document.getElementById('modal-amount').value),
        type:        state.modalTxnType,
        category:    document.getElementById('modal-category').value,
        description: document.getElementById('modal-desc').value,
        date:        document.getElementById('modal-date').value,
    };
    try {
        await txnAPI.update(id, payload);
        toast('Transaction updated ✓');
        closeEditModal();
        loadTransactions();
    } catch (err) { toast(err.message, 'error'); }
}

// ════════════════════════════════════════════
//  REPORTS
// ════════════════════════════════════════════
async function loadReports() {
    const month = document.getElementById('report-month').value;
    const monthStart = `${month}-01`;
    const monthEnd   = `${month}-31`;

    try {
        const d = await dashAPI.stats(month);

        // Stats row
        const savingsRate = d.totalIncome > 0
            ? Math.round(((d.totalIncome - d.totalExpenses) / d.totalIncome) * 100)
            : 0;
        document.getElementById('report-stats').innerHTML = `
            <div class="report-stat-item">
                <div class="label">Month Income</div>
                <div class="value" style="color:var(--income)">${fmt(d.monthlyTrend.find(m=>m.month===month)?.income || 0)}</div>
            </div>
            <div class="report-stat-item">
                <div class="label">Month Expenses</div>
                <div class="value" style="color:var(--expense)">${fmt(d.monthExpenses)}</div>
            </div>
            <div class="report-stat-item">
                <div class="label">Net Balance</div>
                <div class="value" style="color:var(--accent)">${fmt(d.balance)}</div>
            </div>`;

        renderPieChart('report-pie', d.categoryBreakdown);
        renderBarChart('report-bar', d.monthlyTrend);

        // Category bars
        const total = d.categoryBreakdown.reduce((s,c) => s + c.total, 0);
        const barsHtml = d.categoryBreakdown.slice(0, 8).map(c => {
            const pct = total > 0 ? (c.total / total * 100).toFixed(1) : 0;
            const color = getCatColor(c.category);
            const icon  = getCatIcon(state.categories, c.category);
            return `
            <div class="category-bar-item">
                <div class="category-bar-label">${icon} ${c.category}</div>
                <div class="category-bar-track">
                    <div class="category-bar-fill" style="width:${pct}%;background:${color}"></div>
                </div>
                <div class="category-bar-val">${fmt(c.total)}</div>
            </div>`;
        }).join('');
        document.getElementById('category-bars').innerHTML = barsHtml || '<p style="color:var(--text-muted);padding:1rem">No expense data for this month.</p>';

    } catch (err) { console.error(err); }
}

// ════════════════════════════════════════════
//  BUDGET
// ════════════════════════════════════════════
async function loadBudgets() {
    try {
        const budgets = await budgetAPI.list();
        if (!budgets.length) {
            document.getElementById('budgets-list').innerHTML =
                `<div class="empty-state"><div class="empty-icon">🎯</div><p>No budgets set yet</p></div>`;
            return;
        }
        document.getElementById('budgets-list').innerHTML = budgets.map(b => `
            <div class="budget-item">
                <div class="budget-item-header">
                    <span class="budget-item-month">📅 ${b.month}</span>
                    <span class="budget-item-amount">${fmt(b.amount)}</span>
                </div>
            </div>`).join('');
    } catch (err) { console.error(err); }
}

async function handleBudgetSubmit(e) {
    e.preventDefault();
    const amount = parseFloat(document.getElementById('budget-amount').value);
    const month  = document.getElementById('budget-month').value;
    try {
        await budgetAPI.save(amount, month);
        toast('Budget saved ✓');
        loadBudgets();
    } catch (err) { toast(err.message, 'error'); }
}

// ════════════════════════════════════════════
//  CATEGORIES
// ════════════════════════════════════════════
async function loadCategories() {
    try {
        const cats = await catAPI.list();
        state.categories = cats;
        const grid = document.getElementById('categories-grid');
        grid.innerHTML = cats.map(c => `
            <div class="cat-chip">
                <div class="icon" style="color:${c.color}">${c.icon}</div>
                <div class="name">${c.name}</div>
            </div>`).join('');
    } catch (err) { console.error(err); }
}

async function handleCategorySubmit(e) {
    e.preventDefault();
    const name  = document.getElementById('cat-name').value;
    const icon  = document.getElementById('cat-icon').value || '📦';
    const color = document.getElementById('cat-color').value;
    try {
        await catAPI.create({ name, icon, color });
        toast('Category added ✓');
        state.categories = await catAPI.list();
        populateCategorySelects();
        loadCategories();
        document.getElementById('cat-form').reset();
        document.getElementById('cat-color').value = '#6366f1';
    } catch (err) { toast(err.message, 'error'); }
}

// ════════════════════════════════════════════
//  BOOTSTRAP
// ════════════════════════════════════════════
(async function bootstrap() {
    if (getToken()) {
        try {
            await authAPI.me(); // verify token still valid
            initApp();
        } catch {
            clearAuth();
        }
    }
    // Demo account seed helper shown on auth screen
})();
