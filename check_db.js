const mysql = require('mysql2/promise');

const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: 'Aryan',
    database: 'expense'
};

async function check() {
    const connection = await mysql.createConnection(dbConfig);
    const [users] = await connection.execute('SELECT id, name, email FROM users');
    const [txns] = await connection.execute('SELECT * FROM transactions');
    console.log('--- USERS ---');
    console.log(users);
    console.log('--- TRANSACTIONS ---');
    console.log(txns);
    await connection.end();
}

check().catch(console.error);