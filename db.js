// db.js - SQLite database connection
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Create/connect to the database file. It will be created in your project folder.
const dbPath = path.join(__dirname, 'citizen_portal.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to SQLite database:', err);
  } else {
    console.log('Connected to the SQLite database at', dbPath);
  }
});

// Make the database available to other files
module.exports = db;