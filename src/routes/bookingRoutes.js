const express = require('express');
const router = express.Router();
const { 
  createBooking, 
  getBookingAnalysis, 
  clearTransaction 
} = require('../controllers/bookingController');
const { protect, authorize } = require('../middlewares/authMiddleware');
const { ROLES } = require('../utils/enums');

router.use(protect);

// Sales Agent can Create
router.post('/', createBooking);

// Anyone can view analysis (Role restrictions can be added)
router.get('/:id/analysis', getBookingAnalysis);

// Only Finance Head/Admin can clear payments
router.post('/transactions/:id/clear', authorize(ROLES.FINANCE_HEAD, ROLES.ORG_ADMIN), clearTransaction);

module.exports = router;