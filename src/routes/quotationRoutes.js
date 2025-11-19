const express = require('express');
const router = express.Router();
const { 
  generateQuotation, 
  getQuotationsForLead,
  getQuotationById 
} = require('../controllers/quotationController');
const { protect } = require('../middlewares/authMiddleware');

router.use(protect);

router.post('/', generateQuotation);
router.get('/lead/:leadId', getQuotationsForLead);
router.get('/:id', getQuotationById);

module.exports = router;