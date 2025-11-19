const express = require('express');
const router = express.Router();
const { 
  getUnits, 
  getUnitById, 
  updateUnit,
  bulkUpdateUnits
} = require('../controllers/unitController');
const { protect, authorize } = require('../middlewares/authMiddleware');
const { ROLES } = require('../utils/enums');

router.use(protect);

// Get all units (with filters)
router.get('/project/:projectId', getUnits);

// Get single unit
router.get('/:id', getUnitById);

// Edit single unit (Admin/Manager only)
router.put('/:id', authorize(ROLES.ORG_ADMIN, ROLES.BUSINESS_HEAD, ROLES.SALES_MANAGER), updateUnit);

// Bulk Update (Admin only)
router.put('/project/:projectId/bulk', authorize(ROLES.ORG_ADMIN), bulkUpdateUnits);

module.exports = router;