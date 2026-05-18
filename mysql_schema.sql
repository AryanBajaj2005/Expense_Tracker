-- ============================================================
-- Expense Tracker - MySQL Database Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS expense;
USE expense;

-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT DEFAULT NULL,
    name VARCHAR(255) NOT NULL,
    icon VARCHAR(10) DEFAULT '💰',
    color VARCHAR(20) DEFAULT '#6366f1',
    UNIQUE KEY `user_cat` (`user_id`, `name`),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Seed predefined categories (using INSERT IGNORE to prevent duplicates)
INSERT IGNORE INTO categories (user_id, name, icon, color) VALUES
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

-- 3. TRANSACTIONS TABLE
CREATE TABLE IF NOT EXISTS transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    type ENUM('income', 'expense') NOT NULL,
    category VARCHAR(255) NOT NULL,
    description TEXT,
    date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 4. BUDGETS TABLE
CREATE TABLE IF NOT EXISTS budgets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    month VARCHAR(7) NOT NULL, -- format: YYYY-MM
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, month),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);