// ============================================================
// Expense Tracker - Backend Server (Node.js + Express)
// ============================================================

require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = 'expense_tracker_secret_2025'; // In production use env var

// ──────────────────────────────────────────────
// Middleware
// ──────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// ──────────────────────────────────────────────
// Database Setup (MySQL)
// ──────────────────────────────────────────────
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'Aryan',
    database: process.env.DB_NAME || 'expense',
    port: process.env.DB_PORT || 3306,
    dateStrings: true
};

let pool;

async function initDB() {
    try {
        // Use DATABASE_URL if provided (common in cloud hosting), otherwise use dbConfig
        if (process.env.DATABASE_URL) {
            pool = mysql.createPool({
                uri: process.env.DATABASE_URL,
                multipleStatements: true,
                dateStrings: true
            });
            console.log('✅ Connected to MySQL database via URL');
        } else {
            // First, connect without a database to ensure it exists (Local only)
            const connection = await mysql.createConnection({
                host: dbConfig.host,
                user: dbConfig.user,
                password: dbConfig.password,
                port: dbConfig.port
            });
            await connection.query(`CREATE DATABASE IF NOT EXISTS ${dbConfig.database}`);
            await connection.end();

            pool = mysql.createPool({
                ...dbConfig,
                multipleStatements: true
            });
            console.log('✅ Connected to MySQL database pool');
        }

        // Initialize tables
        const schema = fs.readFileSync(path.join(__dirname, 'mysql_schema.sql'), 'utf8');
        await pool.query(schema);
        console.log('✅ Database tables verified/created');
    } catch (err) {
        console.error('❌ MySQL Initialization Error:', err);
    }
}
initDB();

// Helper: run query with promise
const dbRun = async (sql, params = []) => {
    const [result] = await pool.query(sql, params);
    return result;
};

const dbAll = async (sql, params = []) => {
    const [rows] = await pool.query(sql, params);
    return rows;
};

const dbGet = async (sql, params = []) => {
    const [rows] = await pool.query(sql, params);
    return rows[0];
};

// ──────────────────────────────────────────────
// Auth Middleware
// ──────────────────────────────────────────────
const authenticate = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'No token provided' });
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.userId = decoded.id;
        next();
    } catch {
        res.status(401).json({ error: 'Invalid token' });
    }
};

// ──────────────────────────────────────────────
// AUTH ROUTES
// ──────────────────────────────────────────────

// POST /api/auth/register
app.post('/api/auth/register', async (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
        return res.status(400).json({ error: 'All fields required' });

    try {
        const exists = await dbGet('SELECT id FROM users WHERE email = ?', [email]);
        if (exists) return res.status(400).json({ error: 'Email already registered' });

        const hash = await bcrypt.hash(password, 10);
        const result = await dbRun(
            'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
            [name, email, hash]
        );
        const token = jwt.sign({ id: result.insertId }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ token, user: { id: result.insertId, name, email } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await dbGet('SELECT * FROM users WHERE email = ?', [email]);
        if (!user) return res.status(401).json({ error: 'Invalid credentials' });

        const match = await bcrypt.compare(password, user.password);
        if (!match) return res.status(401).json({ error: 'Invalid credentials' });

        const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/auth/me
app.get('/api/auth/me', authenticate, async (req, res) => {
    try {
        const user = await dbGet('SELECT id, name, email FROM users WHERE id = ?', [req.userId]);
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ──────────────────────────────────────────────
// TRANSACTIONS ROUTES
// ──────────────────────────────────────────────

// GET /api/transactions — list with optional filters
app.get('/api/transactions', authenticate, async (req, res) => {
    const { category, type, from, to, limit = 100 } = req.query;
    let sql = 'SELECT * FROM transactions WHERE user_id = ?';
    const params = [req.userId];

    if (category) { sql += ' AND category = ?'; params.push(category); }
    if (type)     { sql += ' AND type = ?';     params.push(type); }
    if (from)     { sql += ' AND date >= ?';    params.push(from); }
    if (to)       { sql += ' AND date <= ?';    params.push(to); }

    sql += ' ORDER BY date DESC, created_at DESC LIMIT ?';
    params.push(parseInt(limit));

    try {
        const rows = await dbAll(sql, params);
        console.log(`Fetched ${rows.length} transactions for user ${req.userId}`);
        // Ensure amounts are numbers
        const formattedRows = rows.map(r => ({ ...r, amount: parseFloat(r.amount) }));
        res.json(formattedRows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/transactions — create
app.post('/api/transactions', authenticate, async (req, res) => {
    const { amount, type, category, description, date } = req.body;
    if (!amount || !type || !category || !date)
        return res.status(400).json({ error: 'amount, type, category, date required' });

    try {
        const result = await dbRun(
            'INSERT INTO transactions (user_id, amount, type, category, description, date) VALUES (?, ?, ?, ?, ?, ?)',
            [req.userId, parseFloat(amount), type, category, description || '', date]
        );
        const row = await dbGet('SELECT * FROM transactions WHERE id = ?', [result.insertId]);
        res.json({ ...row, amount: parseFloat(row.amount) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/transactions/:id — update
app.put('/api/transactions/:id', authenticate, async (req, res) => {
    const { amount, type, category, description, date } = req.body;
    try {
        await dbRun(
            'UPDATE transactions SET amount=?, type=?, category=?, description=?, date=? WHERE id=? AND user_id=?',
            [parseFloat(amount), type, category, description || '', date, req.params.id, req.userId]
        );
        const row = await dbGet('SELECT * FROM transactions WHERE id = ?', [req.params.id]);
        res.json({ ...row, amount: parseFloat(row.amount) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/transactions/:id
app.delete('/api/transactions/:id', authenticate, async (req, res) => {
    try {
        await dbRun('DELETE FROM transactions WHERE id = ? AND user_id = ?', [req.params.id, req.userId]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ──────────────────────────────────────────────
// DASHBOARD STATS
// ──────────────────────────────────────────────

// GET /api/dashboard
app.get('/api/dashboard', authenticate, async (req, res) => {
    const { month } = req.query; // YYYY-MM
    const currentMonth = month || new Date().toISOString().slice(0, 7);
    const monthStart = `${currentMonth}-01`;
    const monthEnd = `${currentMonth}-31`;

    try {
        // Total income
        const incRow = await dbGet(
            "SELECT COALESCE(SUM(amount),0) as total FROM transactions WHERE user_id=? AND type='income'",
            [req.userId]
        );
        // Total expenses
        const expRow = await dbGet(
            "SELECT COALESCE(SUM(amount),0) as total FROM transactions WHERE user_id=? AND type='expense'",
            [req.userId]
        );
        // This month expenses
        const monthExpRow = await dbGet(
            "SELECT COALESCE(SUM(amount),0) as total FROM transactions WHERE user_id=? AND type='expense' AND date BETWEEN ? AND ?",
            [req.userId, monthStart, monthEnd]
        );
        // Budget for this month
        const budget = await dbGet(
            'SELECT amount FROM budgets WHERE user_id=? AND month=?',
            [req.userId, currentMonth]
        );
        // Category breakdown (expenses this month)
        const categoryData = await dbAll(
            "SELECT category, SUM(amount) as total FROM transactions WHERE user_id=? AND type='expense' AND date BETWEEN ? AND ? GROUP BY category ORDER BY total DESC",
            [req.userId, monthStart, monthEnd]
        );
        // Monthly trend (last 6 months)
        const trend = await dbAll(
            "SELECT DATE_FORMAT(date, '%Y-%m') as month, SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) as expenses, SUM(CASE WHEN type='income' THEN amount ELSE 0 END) as income FROM transactions WHERE user_id=? GROUP BY DATE_FORMAT(date, '%Y-%m') ORDER BY month DESC LIMIT 6",
            [req.userId]
        );
        // Recent transactions
        const recent = await dbAll(
            'SELECT * FROM transactions WHERE user_id=? ORDER BY date DESC, created_at DESC LIMIT 8',
            [req.userId]
        );

        // Ensure amounts are numbers for recent transactions
        const formattedRecent = recent.map(r => ({ ...r, amount: parseFloat(r.amount) }));

        res.json({
            totalIncome: parseFloat(incRow.total),
            totalExpenses: parseFloat(expRow.total),
            balance: parseFloat(incRow.total) - parseFloat(expRow.total),
            monthExpenses: parseFloat(monthExpRow.total),
            budget: budget ? parseFloat(budget.amount) : null,
            categoryBreakdown: categoryData.map(c => ({ ...c, total: parseFloat(c.total) })),
            monthlyTrend: trend.reverse().map(t => ({ 
                ...t, 
                expenses: parseFloat(t.expenses), 
                income: parseFloat(t.income) 
            })),
            recentTransactions: formattedRecent
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ──────────────────────────────────────────────
// BUDGET ROUTES
// ──────────────────────────────────────────────

// GET /api/budgets
app.get('/api/budgets', authenticate, async (req, res) => {
    try {
        const rows = await dbAll('SELECT * FROM budgets WHERE user_id=? ORDER BY month DESC', [req.userId]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/budgets (upsert)
app.post('/api/budgets', authenticate, async (req, res) => {
    const { amount, month } = req.body;
    if (!amount || !month)
        return res.status(400).json({ error: 'amount and month required' });

    try {
        await dbRun(
            'INSERT INTO budgets (user_id, amount, month) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE amount=VALUES(amount)',
            [req.userId, parseFloat(amount), month]
        );
        const row = await dbGet('SELECT * FROM budgets WHERE user_id=? AND month=?', [req.userId, month]);
        res.json(row);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ──────────────────────────────────────────────
// CATEGORIES ROUTES
// ──────────────────────────────────────────────

// GET /api/categories
app.get('/api/categories', authenticate, async (req, res) => {
    try {
        const rows = await dbAll(
            'SELECT * FROM categories WHERE user_id IS NULL OR user_id = ? ORDER BY id',
            [req.userId]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/categories
app.post('/api/categories', authenticate, async (req, res) => {
    const { name, icon, color } = req.body;
    if (!name) return res.status(400).json({ error: 'name required' });
    try {
        const result = await dbRun(
            'INSERT INTO categories (user_id, name, icon, color) VALUES (?, ?, ?, ?)',
            [req.userId, name, icon || '📦', color || '#6366f1']
        );
        const row = await dbGet('SELECT * FROM categories WHERE id=?', [result.insertId]);
        res.json(row);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ──────────────────────────────────────────────
// Serve index.html for all frontend routes
// ──────────────────────────────────────────────
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ──────────────────────────────────────────────
// Start Server
// ──────────────────────────────────────────────
app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🚀 Expense Tracker running at http://0.0.0.0:${PORT}\n`);
});
