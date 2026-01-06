const express = require('express');
const path = require('path');
const session = require('express-session');
const authRoutes = require('./routes/authRoutes');
const citizenRoutes = require('./routes/citizenRoutes');
const officerRoutes = require('./routes/officerRoutes');
const adminRoutes = require('./routes/adminRoutes');
require('dotenv').config(); // Load environment variables

const app = express();
const port = process.env.PORT || 3000; // Use the port from environment variable or default to 3000

// Setup EJS as the view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Serve static files (CSS, JS, images) from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Parse incoming request bodies (for form data)
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Setup session middleware - THIS MUST COME FIRST!
app.use(session({
  secret: process.env.SESSION_SECRET || 'temporary_secret_key_1234567890_for_testing', // Use .env secret or temporary one
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false }
}));

// Configure layout rendering function
app.use((req, res, next) => {
  const originalRender = res.render;
  res.render = function(view, options, callback) {
    options = options || {};
    // If layout is not explicitly set to false, use it
    if (options.layout !== false) {
      originalRender.call(this, view, options, (err, html) => {
        if (err) return callback ? callback(err) : null;
        originalRender.call(this, 'layout', { ...options, body: html }, callback);
      });
    } else {
      originalRender.call(this, view, options, callback);
    }
  };
  next();
});

// Custom middleware to make session data available in all EJS templates
// THIS MUST COME AFTER session middleware!
app.use((req, res, next) => {
  res.locals.userId = req.session.userId;
  res.locals.userType = req.session.userType;
  res.locals.userEmail = req.session.userEmail;
  res.locals.firstName = req.session.firstName;
  next();
});

// Define a simple route for the home page
app.get('/', (req, res) => {
  res.render('index', { title: 'Citizen Services Portal', layout: false });
});

// Use authentication routes
app.use(authRoutes);

// Use citizen routes with a base path
app.use('/citizen', citizenRoutes);

// Use officer routes with a base path
app.use('/officer', officerRoutes);

// Use admin routes with a base path
app.use('/admin', adminRoutes);

// Start the server
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});