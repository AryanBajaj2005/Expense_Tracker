-- ============================================================
-- Expense Tracker - Database Schema (SQLite compatible)
-- ============================================================

-- Drop tables if they exist (for fresh setup)
DROP TABLE IF EXISTS budgets;
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;

-- ============================================================
-- USERS TABLE
-- ============================================================
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,          -- stores bcrypt hash
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- CATEGORIES TABLE
-- ============================================================
CREATE TABLE categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,                 -- NULL = predefined/global
    name TEXT NOT NULL,
    icon TEXT DEFAULT '💰',
    color TEXT DEFAULT '#6366f1',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Seed predefined categories (user_id = NULL means global)
INSERT INTO categories (user_id, name, icon, color) VALUES
(NULL, 'Food & Dining',    '🍽️',  '#f59e0b'),
(NULL, 'Transport',        '🚗',  '#3b82f6'),
(NULL, 'Shopping',         '🛍️',  '#ec4899'),
(NULL, 'Entertainment',    '🎬',  '#8b5cf6'),
(NULL, 'Health',           '💊',  '#10b981'),
(NULL, 'Rent & Housing',   '🏠',  '#f97316'),
(NULL, 'Education',        '📚',  '#06b6d4'),
(NULL, 'Utilities',        '⚡',  '#84cc16'),
(NULL, 'Salary',           '💼',  '#22c55e'),
(NULL, 'Freelance',        '💻',  '#a855f7'),
(NULL, 'Investment',       '📈',  '#14b8a6'),
(NULL, 'Other',            '📦',  '#94a3b8');

-- ============================================================
-- TRANSACTIONS TABLE
-- ============================================================
CREATE TABLE transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
    category TEXT NOT NULL,
    description TEXT,
    date DATE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================================
-- BUDGETS TABLE
-- ============================================================
CREATE TABLE budgets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    month TEXT NOT NULL,             -- format: YYYY-MM
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, month),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
