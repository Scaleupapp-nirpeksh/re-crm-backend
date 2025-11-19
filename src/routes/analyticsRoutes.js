const express = require('express');
const router = express.Router();
const { getProjectHealth, getCashFlowForecast } = require('../controllers/analyticsController');
const { protect, authorize } = require('../middlewares/authMiddleware');
const { ROLES } = require('../utils/enums');

router.use(protect);

// Only Leadership should see this
router.get('/project/:projectId/overview', 
  authorize(ROLES.ORG_ADMIN, ROLES.FINANCE_HEAD, ROLES.BUSINESS_HEAD), 
  getProjectHealth
);

router.get('/project/:projectId/forecast', 
  authorize(ROLES.ORG_ADMIN, ROLES.FINANCE_HEAD), 
  getCashFlowForecast
);

module.exports = router;