// routes/citizenRoutes.js (SQLite Version)
const express = require('express');
const db = require('../db');
const { requireAuth, requireCitizen } = require('../middleware');
const router = express.Router();

router.use(requireAuth);
router.use(requireCitizen);

// --- GET: Citizen Dashboard ---
router.get('/dashboard', (req, res) => {
  const citizenId = req.session.userId;

  // 1. Get citizen profile
  db.get('SELECT first_name, last_name, email, national_id, date_of_birth, contact_number FROM users WHERE id = ?', [citizenId], (err, citizen) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Server Error');
    }

    // 2. Get all services
    db.all(
      `SELECT s.id, s.name, s.description, s.fee, d.name AS department_name 
       FROM services s 
       JOIN departments d ON s.department_id = d.id 
       ORDER BY d.name, s.name`,
      (err, services) => {
        if (err) {
          console.error(err);
          return res.status(500).send('Server Error');
        }

        // 3. Get citizen's requests
        db.all(
          `SELECT r.id, r.status, r.submitted_at, s.name AS service_name, d.name AS department_name
           FROM requests r
           JOIN services s ON r.service_id = s.id
           JOIN departments d ON s.department_id = d.id
           WHERE r.citizen_id = ?
           ORDER BY r.submitted_at DESC`,
          [citizenId],
          (err, requests) => {
            if (err) {
              console.error(err);
              return res.status(500).send('Server Error');
            }

            // Render the dashboard with all the data
            res.render('citizen/dashboard', {
              title: 'Citizen Dashboard',
              citizen: citizen,
              services: services,
              requests: requests
            });
          }
        );
      }
    );
  });
});

// --- GET: Form to apply for a new service ---
router.get('/apply/:serviceId', (req, res) => {
  const serviceId = req.params.serviceId;

  db.get('SELECT id, name, description, required_documents, fee FROM services WHERE id = ?', [serviceId], (err, service) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Server Error');
    }
    if (!service) {
      return res.status(404).send('Service not found.');
    }

    // Convert the required_documents string back to an array for display
    service.required_documents = service.required_documents ? service.required_documents.split(', ') : [];
    res.render('citizen/apply', { title: `Apply for ${service.name}`, service: service });
  });
});

// --- POST: Process the application form submission ---
router.post('/apply/:serviceId', (req, res) => {
  const citizenId = req.session.userId;
  const serviceId = req.params.serviceId;

  db.run(
    `INSERT INTO requests (citizen_id, service_id, status) VALUES (?, ?, ?)`,
    [citizenId, serviceId, 'Submitted'],
    function(err) {
      if (err) {
        console.error(err);
        return res.status(500).send('Server Error');
      }
      console.log(`New request #${this.lastID} created by citizen #${citizenId} for service #${serviceId}.`);
      res.redirect('/citizen/dashboard?message=Application submitted successfully!');
    }
  );
});

module.exports = router;