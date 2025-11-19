const express = require('express');
const router = express.Router();

// IMPORT ALL 3 FUNCTIONS
const { 
  getPriceAdvice, 
  analyzeLead, 
  generateUnitPitch 
} = require('../controllers/aiController'); 

const { protect, authorize } = require('../middlewares/authMiddleware');
const { ROLES } = require('../utils/enums');

router.use(protect);

// 1. Pricing (Admin Only)
router.get('/project/:projectId/price-advice', 
  authorize(ROLES.ORG_ADMIN, ROLES.BUSINESS_HEAD), 
  getPriceAdvice
);

// 2. Lead Analysis (Agents + Managers)
router.get('/lead/:leadId/analyze', 
  authorize(ROLES.SALES_MANAGER, ROLES.AGENT, ROLES.ORG_ADMIN), 
  analyzeLead
);

// 3. Pitch Generation (Agents + Managers)
router.post('/generate-pitch', 
  authorize(ROLES.SALES_MANAGER, ROLES.AGENT, ROLES.ORG_ADMIN), 
  generateUnitPitch
);

module.exports = router;