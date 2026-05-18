# 📊 ExpenseIQ — Expense Tracker System
### Minor Project | SSBT's College of Engineering and Technology, Jalgaon
**Team:** Jayesh Chaudhari · Aryan Bajaj · Muhib Kazi · Sunny Chaute  
**Guide:** Prof. Dr. K.P. Adhiya

---

## 📁 Folder Structure

```
expense-tracker/
├── backend/
│   ├── server.js          ← Express.js API server
│   ├── schema.sql         ← SQLite database schema
│   ├── package.json       ← Node.js dependencies
│   └── expense_tracker.db ← Auto-created SQLite database
│
├── frontend/
│   ├── index.html         ← Single-page application shell
│   ├── css/
│   │   └── style.css      ← All styles
│   └── js/
│       ├── api.js         ← HTTP API helper functions
│       └── app.js         ← Main application logic + UI
│
└── README.md
```

## 🚀 How to Run

### Step 1 — Install dependencies
```bash
cd expense-tracker/backend
npm install
```

### Step 2 — Start the server
```bash
node server.js
```

### Step 3 — Open the app
Go to http://localhost:3000 in your browser.

## Tech Stack
- Frontend: HTML5, CSS3, Vanilla JS, Chart.js
- Backend: Node.js + Express.js
- Database: SQLite3
- Auth: bcryptjs + JWT
