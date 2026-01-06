// routes/officerRoutes.js (SQLite Version)
const express = require('express');
const db = require('../db');
const { requireAuth, requireOfficerOrAdmin } = require('../middleware');
const router = express.Router();

router.use(requireAuth);
router.use(requireOfficerOrAdmin);

// --- GET: Officer Dashboard ---
router.get('/dashboard', (req, res) => {
  const officerId = req.session.userId;
  const userType = req.session.userType;

  let query, params, departmentName;

  if (userType === 'admin') {
    // Admin sees all requests
    query = `
      SELECT r.id, r.status, r.submitted_at, s.name AS service_name, 
             u.first_name, u.last_name, d.name AS department_name
      FROM requests r
      JOIN services s ON r.service_id = s.id
      JOIN departments d ON s.department_id = d.id
      JOIN users u ON r.citizen_id = u.id
      ORDER BY r.submitted_at DESC
    `;
    params = [];
    departmentName = "All Departments";
  } else {
    // Officer sees only their department's requests
    // First, get the officer's department ID
    db.get('SELECT department_id FROM users WHERE id = ?', [officerId], (err, officer) => {
      if (err) {
        console.error(err);
        return res.status(500).send('Server Error');
      }
      const officerDeptId = officer.department_id;

      // Then get the department name
      db.get('SELECT name FROM departments WHERE id = ?', [officerDeptId], (err, dept) => {
        if (err) {
          console.error(err);
          return res.status(500).send('Server Error');
        }
        departmentName = dept.name;

        // Now get requests for that department
        query = `
          SELECT r.id, r.status, r.submitted_at, s.name AS service_name, 
                 u.first_name, u.last_name, d.name AS department_name
          FROM requests r
          JOIN services s ON r.service_id = s.id
          JOIN departments d ON s.department_id = d.id
          JOIN users u ON r.citizen_id = u.id
          WHERE d.id = ?
          ORDER BY r.submitted_at DESC
        `;
        params = [officerDeptId];

        // Execute the query
        db.all(query, params, (err, requests) => {
          if (err) {
            console.error(err);
            return res.status(500).send('Server Error');
          }
          res.render('officer/dashboard', {
            title: 'Officer Dashboard',
            requests: requests,
            departmentName: departmentName,
            userType: userType
          });
        });
      });
    });
    return; // Important: return early for the officer branch
  }

  // Execute the query for admin
  db.all(query, params, (err, requests) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Server Error');
    }
    res.render('officer/dashboard', {
      title: 'Officer Dashboard',
      requests: requests,
      departmentName: departmentName,
      userType: userType
    });
  });
});

// --- GET: View a specific request in detail ---
router.get('/request/:requestId', (req, res) => {
  const requestId = req.params.requestId;
  const officerId = req.session.userId;
  const userType = req.session.userType;

  let query, params;

  if (userType === 'admin') {
    query = `
      SELECT r.*, s.name AS service_name, s.fee, 
             u.first_name, u.last_name, u.national_id, u.contact_number,
             d.name AS department_name,
             rev.first_name AS reviewer_first_name, rev.last_name AS reviewer_last_name
      FROM requests r
      JOIN services s ON r.service_id = s.id
      JOIN departments d ON s.department_id = d.id
      JOIN users u ON r.citizen_id = u.id
      LEFT JOIN users rev ON r.reviewed_by = rev.id
      WHERE r.id = ?
    `;
    params = [requestId];
  } else {
    query = `
      SELECT r.*, s.name AS service_name, s.fee, 
             u.first_name, u.last_name, u.national_id, u.contact_number,
             d.name AS department_name,
             rev.first_name AS reviewer_first_name, rev.last_name AS reviewer_last_name
      FROM requests r
      JOIN services s ON r.service_id = s.id
      JOIN departments d ON s.department_id = d.id
      JOIN users u ON r.citizen_id = u.id
      LEFT JOIN users rev ON r.reviewed_by = rev.id
      WHERE r.id = ? AND d.id = (SELECT department_id FROM users WHERE id = ?)
    `;
    params = [requestId, officerId];
  }

  db.get(query, params, (err, request) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Server Error');
    }
    if (!request) {
      return res.status(404).send('Request not found or you do not have permission to view it.');
    }

    res.render('officer/request-detail', {
      title: `Request #${requestId}`,
      request: request
    });
  });
});

// --- POST: Process a decision (Approve/Reject) on a request ---
router.post('/request/:requestId/decision', (req, res) => {
  const requestId = req.params.requestId;
  const officerId = req.session.userId;
  const { decision, notes } = req.body;
  const userType = req.session.userType;

  let permissionQuery, permissionParams;

  if (userType === 'admin') {
    permissionQuery = 'SELECT r.id FROM requests r JOIN services s ON r.service_id = s.id WHERE r.id = ?';
    permissionParams = [requestId];
  } else {
    permissionQuery = `
      SELECT r.id 
      FROM requests r 
      JOIN services s ON r.service_id = s.id 
      JOIN departments d ON s.department_id = d.id 
      WHERE r.id = ? AND d.id = (SELECT department_id FROM users WHERE id = ?)
    `;
    permissionParams = [requestId, officerId];
  }

  // First, check permission
  db.get(permissionQuery, permissionParams, (err, row) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Server Error');
    }
    if (!row) {
      return res.status(403).send('You do not have permission to review this request.');
    }

    // Update the request
    db.run(
      `UPDATE requests 
       SET status = ?, reviewed_by = ?, reviewed_at = datetime('now'), notes = ? 
       WHERE id = ?`,
      [decision, officerId, notes, requestId],
      (err) => {
        if (err) {
          console.error(err);
          return res.status(500).send('Server Error');
        }
        console.log(`Request #${requestId} has been ${decision} by officer #${officerId}.`);
        res.redirect(`/officer/request/${requestId}?message=Decision submitted successfully!`);
      }
    );
  });
});

module.exports = router;