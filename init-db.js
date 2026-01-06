// init-db.js - Run this once to set up your database tables
const db = require('./db');
const fs = require('fs');
const path = require('path');

// Read the SQL schema file
const schemaPath = path.join(__dirname, 'database-schema.sql');
const sql = fs.readFileSync(schemaPath, 'utf8');

console.log('Setting up database...');

// Execute the SQL commands
db.exec(sql, (err) => {
  if (err) {
    console.error('Error executing schema script:', err);
  } else {
    console.log('Database setup completed successfully!');
  }
  // Close the database connection after setup
  db.close();
});