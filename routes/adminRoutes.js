// routes/adminRoutes.js (SQLite Version)
const express = require('express');
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware');
const router = express.Router();

router.use(requireAuth);
router.use(requireAdmin);

// --- GET: Admin Dashboard (Reports Overview) ---
router.get('/dashboard', (req, res) => {
  // We'll run multiple queries and collect the results
  let results = {};

  // 1. Get total users
  db.get('SELECT COUNT(*) AS count FROM users', (err, userCount) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Server Error');
    }
    results.totalUsers = userCount.count;

    // 2. Get total requests
    db.get('SELECT COUNT(*) AS count FROM requests', (err, requestCount) => {
      if (err) {
        console.error(err);
        return res.status(500).send('Server Error');
      }
      results.totalRequests = requestCount.count;

      // 3. Get total revenue (for now, we'll use total fees from requests as we don't have payments setup)
      db.get(`
        SELECT COALESCE(SUM(s.fee), 0) AS total_revenue 
        FROM requests r
        JOIN services s ON r.service_id = s.id
        WHERE r.status = 'Approved'
      `, (err, revenue) => {
        if (err) {
          console.error(err);
          return res.status(500).send('Server Error');
        }
        results.totalRevenue = revenue.total_revenue;

        // 4. Get requests by status
        db.all('SELECT status, COUNT(*) AS count FROM requests GROUP BY status', (err, statusData) => {
          if (err) {
            console.error(err);
            return res.status(500).send('Server Error');
          }
          results.requestsByStatus = statusData;

          // 5. Get requests by department
          db.all(`
            SELECT d.name AS department_name, COUNT(r.id) AS count 
            FROM requests r
            JOIN services s ON r.service_id = s.id
            JOIN departments d ON s.department_id = d.id
            GROUP BY d.name
            ORDER BY COUNT(r.id) DESC
          `, (err, deptData) => {
            if (err) {
              console.error(err);
              return res.status(500).send('Server Error');
            }
            results.requestsByDepartment = deptData;

            // Render the dashboard with all collected data
            res.render('admin/dashboard', {
              title: 'Admin Dashboard',
              totalUsers: results.totalUsers,
              totalRequests: results.totalRequests,
              totalRevenue: results.totalRevenue,
              requestsByStatus: results.requestsByStatus,
              requestsByDepartment: results.requestsByDepartment
            });
          });
        });
      });
    });
  });
});

// --- GET: Manage Users ---
router.get('/users', (req, res) => {
  db.all(`
    SELECT u.id, u.national_id, u.email, u.first_name, u.last_name, u.user_type, 
           u.created_at, d.name AS department_name, u.job_title
    FROM users u
    LEFT JOIN departments d ON u.department_id = d.id
    ORDER BY u.created_at DESC
  `, (err, users) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Server Error');
    }

    db.all('SELECT id, name FROM departments', (err, departments) => {
      if (err) {
        console.error(err);
        return res.status(500).send('Server Error');
      }

      res.render('admin/users', {
        title: 'Manage Users',
        users: users,
        departments: departments
      });
    });
  });
});

// --- GET: Manage Departments ---
router.get('/departments', (req, res) => {
  db.all('SELECT * FROM departments ORDER BY name', (err, departments) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Server Error');
    }

    res.render('admin/departments', {
      title: 'Manage Departments',
      departments: departments
    });
  });
});

// --- POST: Add a New Department ---
router.post('/departments', (req, res) => {
  const { name, description } = req.body;

  db.run(
    'INSERT INTO departments (name, description) VALUES (?, ?)',
    [name, description],
    (err) => {
      if (err) {
        console.error(err);
        return res.redirect('/admin/departments?error=Could not add department. It may already exist.');
      }
      res.redirect('/admin/departments?message=Department added successfully!');
    }
  );
});

// --- GET: Manage Services ---
router.get('/services', (req, res) => {
  db.all(`
    SELECT s.*, d.name AS department_name 
    FROM services s 
    JOIN departments d ON s.department_id = d.id 
    ORDER BY d.name, s.name
  `, (err, services) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Server Error');
    }

    db.all('SELECT id, name FROM departments ORDER BY name', (err, departments) => {
      if (err) {
        console.error(err);
        return res.status(500).send('Server Error');
      }

      res.render('admin/services', {
        title: 'Manage Services',
        services: services,
        departments: departments
      });
    });
  });
});

// --- POST: Add a New Service ---
router.post('/services', (req, res) => {
  const { name, description, required_documents, department_id, fee } = req.body;

  db.run(
    `INSERT INTO services (name, description, required_documents, department_id, fee) 
     VALUES (?, ?, ?, ?, ?)`,
    [name, description, required_documents, department_id, fee],
    (err) => {
      if (err) {
        console.error(err);
        return res.redirect('/admin/services?error=Could not add service.');
      }
      res.redirect('/admin/services?message=Service added successfully!');
    }
  );
});

// --- GET: View System Reports ---
router.get('/reports', (req, res) => {
  // Popular services report
  db.all(`
    SELECT s.name, COUNT(r.id) AS request_count 
    FROM services s 
    LEFT JOIN requests r ON s.id = r.service_id 
    GROUP BY s.name 
    ORDER BY request_count DESC
  `, (err, popularServices) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Server Error');
    }

    // Revenue report by department
    db.all(`
      SELECT d.name, COALESCE(SUM(s.fee), 0) AS total_revenue
      FROM departments d
      LEFT JOIN services s ON d.id = s.department_id
      LEFT JOIN requests r ON s.id = r.service_id AND r.status = 'Approved'
      GROUP BY d.name
      ORDER BY total_revenue DESC
    `, (err, revenueByDept) => {
      if (err) {
        console.error(err);
        return res.status(500).send('Server Error');
      }

      res.render('admin/reports', {
        title: 'System Reports',
        popularServices: popularServices,
        revenueByDept: revenueByDept
      });
    });
  });
});

module.exports = router;