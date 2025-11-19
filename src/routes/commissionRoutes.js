const express = require('express');
const router = express.Router();
const { createPartner, getPartnerDashboard } = require('../controllers/commissionController');
const { protect, authorize } = require('../middlewares/authMiddleware');
const { ROLES } = require('../utils/enums');

router.use(protect);

// Admin Onboards CP
router.post('/', authorize(ROLES.ORG_ADMIN, ROLES.SALES_MANAGER), createPartner);

// CP Views their own stats
router.get('/dashboard', authorize(ROLES.CHANNEL_PARTNER), getPartnerDashboard);

module.exports = router;