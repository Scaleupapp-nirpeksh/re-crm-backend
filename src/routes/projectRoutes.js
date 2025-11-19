const express = require('express');
const router = express.Router();
const { 
  createProject, 
  createBlock, 
  generateInventory,
  getProjectDashboard 
} = require('../controllers/projectController');
const { protect, authorize } = require('../middlewares/authMiddleware');
const { ROLES } = require('../utils/enums');

// All routes here require Login
router.use(protect);

// Create Project (Only Org Admin or higher)
router.post('/', authorize(ROLES.ORG_ADMIN, ROLES.SUPER_ADMIN), createProject);

// Get Dashboard
router.get('/:id/dashboard', getProjectDashboard);

// Create Block
router.post('/:projectId/blocks', authorize(ROLES.ORG_ADMIN), createBlock);

// The Bulk Generator
router.post('/:projectId/blocks/:blockId/generate', authorize(ROLES.ORG_ADMIN), generateInventory);

module.exports = router;