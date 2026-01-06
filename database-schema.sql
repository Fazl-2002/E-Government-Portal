-- SQLite Schema for citizen_portal_db
-- Turn on foreign keys for this database
PRAGMA foreign_keys = ON;

-- 1. Table for 'departments'
CREATE TABLE IF NOT EXISTS departments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT
);

-- 2. Table for 'users'
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    national_id TEXT UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    date_of_birth TEXT,
    contact_number TEXT,
    user_type TEXT NOT NULL CHECK (user_type IN ('citizen', 'officer', 'admin', 'dept_head')),
    department_id INTEGER,
    job_title TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (department_id) REFERENCES departments(id)
);

-- 3. Table for 'services'
CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    required_documents TEXT,
    department_id INTEGER NOT NULL,
    fee REAL DEFAULT 0,
    FOREIGN KEY (department_id) REFERENCES departments(id)
);

-- 4. Table for 'requests'
CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    citizen_id INTEGER NOT NULL,
    service_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'Submitted' CHECK (status IN ('Submitted', 'Under Review', 'Approved', 'Rejected')),
    submitted_at TEXT DEFAULT (datetime('now')),
    reviewed_by INTEGER,
    reviewed_at TEXT,
    notes TEXT,
    FOREIGN KEY (citizen_id) REFERENCES users(id),
    FOREIGN KEY (service_id) REFERENCES services(id),
    FOREIGN KEY (reviewed_by) REFERENCES users(id)
);

-- Insert sample departments
INSERT OR IGNORE INTO departments (name, description) VALUES
('Interior', 'Handles passports, national IDs, and civil records.'),
('Commerce', 'Handles business licenses and registrations.'),
('Housing', 'Handles land registration and property services.');

-- Insert a default ADMIN user (password will be hashed later)
INSERT OR IGNORE INTO users (email, password_hash, first_name, last_name, user_type)
VALUES ('admin@portal.gov', 'plain_text_for_now_admin123', 'System', 'Administrator', 'admin');

-- Insert a test officer user (Password: officer123)
INSERT OR IGNORE INTO users (email, password_hash, first_name, last_name, user_type, department_id, job_title)
SELECT 
    'officer@interior.gov',
    'plain_text_for_now_officer123',
    'Jane',
    'Smith',
    'officer',
    (SELECT id FROM departments WHERE name = 'Interior'),
    'Passport Review Officer'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'officer@interior.gov');

-- Insert sample services
INSERT OR IGNORE INTO services (name, description, required_documents, department_id, fee) 
SELECT 
    'Passport Renewal',
    'Renew your expiring or expired passport.',
    'Current Passport, National ID Copy, Passport Photo',
    (SELECT id FROM departments WHERE name = 'Interior'),
    75.00
WHERE NOT EXISTS (SELECT 1 FROM services WHERE name = 'Passport Renewal');