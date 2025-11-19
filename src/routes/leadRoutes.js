const express = require('express');
const router = express.Router();
const { createLead, getLeads, addActivity } = require('../controllers/leadController');
const { protect } = require('../middlewares/authMiddleware');

router.use(protect);

// The Pipeline
router.get('/', getLeads);
router.post('/', createLead);

// The Interaction (Moving cards on Kanban)
router.post('/:id/activity', addActivity);

module.exports = router;