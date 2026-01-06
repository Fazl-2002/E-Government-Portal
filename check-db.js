// check-db.js
const db = require('./db');

console.log('Checking database structure...');

db.all("PRAGMA table_info(users)", function(err, rows) {
    if (err) {
        console.error('Error:', err);
    } else {
        console.log('Columns in users table:');
        rows.forEach(row => {
            console.log('-', row.name, '(', row.type, ')');
        });
    }
    
    // Check if we have any users
    db.all("SELECT id, email, user_type FROM users LIMIT 5", function(err, users) {
        if (err) {
            console.error('Error:', err);
        } else {
            console.log('\nCurrent users:');
            users.forEach(user => {
                console.log('- ID:', user.id, 'Email:', user.email, 'User Type:', user.user_type);
            });
        }
        db.close();
    });
});