const express = require('express');
const router = express.Router();
const { generateCostSheetPdf } = require('../controllers/documentController');
const { protect } = require('../middlewares/authMiddleware');

router.use(protect);

router.post('/generate-cost-sheet', generateCostSheetPdf);

module.exports = router;