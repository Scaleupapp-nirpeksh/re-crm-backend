const express = require('express');
const router = express.Router();
const { registerOrg, loginUser, getMe } = require('../controllers/authController');
const { protect } = require('../middlewares/authMiddleware');

// Public Routes
router.post('/register-org', registerOrg);
router.post('/login', loginUser);

// Protected Routes (Requires Token)
router.get('/me', protect, getMe);

module.exports = router;