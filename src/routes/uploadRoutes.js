const express = require('express');
const router = express.Router();
const { uploadFile } = require('../controllers/uploadController');
const upload = require('../middlewares/uploadMiddleware');
const { protect } = require('../middlewares/authMiddleware');

// Route: POST /api/upload
// Expects form-data key: "file"
router.post('/', protect, upload.single('file'), uploadFile);

module.exports = router;