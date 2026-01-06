// routes/authRoutes.js (FIXED VERSION)
const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../db'); // Import the SQLite database connection
const router = express.Router();

// --- GET Routes (Display Forms) ---
router.get('/login', (req, res) => {
  res.render('auth/login', { title: 'Login', error: null });
});

router.get('/register', (req, res) => {
  res.render('auth/register', { title: 'Register', error: null });
});

// --- POST Routes (Process Form Submissions) ---
router.post('/register', async (req, res) => {
  const { nationalId, email, password, confirmPassword, firstName, lastName, dob, contactNumber, role } = req.body;

  if (password !== confirmPassword) {
    return res.render('auth/register', { title: 'Register', error: 'Passwords do not match.' });
  }

  // Validate role
  const validRoles = ['citizen', 'officer', 'admin'];
  if (!validRoles.includes(role)) {
    return res.render('auth/register', { title: 'Register', error: 'Please select a valid role.' });
  }

  try {
    // Check if user already exists
    db.get('SELECT id FROM users WHERE email = ? OR national_id = ?', [email, nationalId], async (err, row) => {
      if (err) {
        console.error(err);
        return res.render('auth/register', { title: 'Register', error: 'Database error.' });
      }
      if (row) {
        return res.render('auth/register', { title: 'Register', error: 'User with this email or National ID already exists.' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Insert new user - use user_type instead of role
      db.run(
        `INSERT INTO users (national_id, email, password_hash, first_name, last_name, date_of_birth, contact_number, user_type)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [nationalId, email, hashedPassword, firstName, lastName, dob, contactNumber, role],
        function(err) {
          if (err) {
            console.error(err);
            return res.render('auth/register', { title: 'Register', error: 'Could not create user.' });
          }
          console.log('New user registered with ID:', this.lastID, 'Role:', role);
          res.redirect('/login?message=Registration successful. Please log in.');
        }
      );
    });
  } catch (err) {
    console.error(err);
    res.render('auth/register', { title: 'Register', error: 'An error occurred.' });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    // Use user_type instead of role
    db.get('SELECT id, email, password_hash, user_type, first_name FROM users WHERE email = ?', [email], async (err, user) => {
      if (err) {
        console.error(err);
        return res.render('auth/login', { title: 'Login', error: 'Database error.' });
      }
      if (!user) {
        return res.render('auth/login', { title: 'Login', error: 'Invalid email or password.' });
      }

      const isValidPassword = await bcrypt.compare(password, user.password_hash);
      if (!isValidPassword) {
        return res.render('auth/login', { title: 'Login', error: 'Invalid email or password.' });
      }

      // Login successful
      req.session.userId = user.id;
      req.session.userEmail = user.email;
      req.session.userType = user.user_type;
      req.session.role = user.user_type; // Use user_type as role
      req.session.firstName = user.first_name;

      console.log('User logged in:', user.email, 'Role:', user.user_type);
      
      // Redirect based on role (user_type)
      if (user.user_type === 'admin') {
        res.redirect('/admin/dashboard');
      } else if (user.user_type === 'officer' || user.user_type === 'dept_head') {
        res.redirect('/officer/dashboard');
      } else {
        res.redirect('/citizen/dashboard');
      }
    });
  } catch (err) {
    console.error(err);
    res.render('auth/login', { title: 'Login', error: 'An error occurred.' });
  }
});

router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Error destroying session:', err);
    }
    res.redirect('/');
  });
});

module.exports = router;