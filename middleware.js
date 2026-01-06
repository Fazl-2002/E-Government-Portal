// middleware.js

// Middleware to check if a user is logged in
const requireAuth = (req, res, next) => {
  if (req.session.userId) {
    // User is authenticated, proceed to the next middleware/route handler
    next();
  } else {
    // User is not authenticated, redirect to login
    res.redirect('/login');
  }
};

// Middleware to check if a user is a Citizen
const requireCitizen = (req, res, next) => {
  if (req.session.userType === 'citizen') {
    next();
  } else {
    // User is not a citizen, send them to a relevant dashboard or show error
    res.status(403).send('Access denied. Citizen area only.');
  }
};
// Middleware to check if a user is an Officer, Dept Head, or Admin
const requireOfficerOrAdmin = (req, res, next) => {
  if (req.session.userType && (req.session.userType === 'officer' || req.session.userType === 'dept_head' || req.session.userType === 'admin')) {
    next();
  } else {
    res.status(403).send('Access denied. Requires officer or admin privileges.');
  }
};

// Middleware to check if a user is specifically an Admin
const requireAdmin = (req, res, next) => {
  if (req.session.userType === 'admin') {
    next();
  } else {
    res.status(403).send('Access denied. Requires administrator privileges.');
  }
};
// We can add more middleware later for officers, admins, etc.
module.exports = { requireAuth, requireCitizen, requireOfficerOrAdmin, requireAdmin };