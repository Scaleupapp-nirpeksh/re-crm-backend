const { uploadFileToS3 } = require('../utils/s3Service');

// @desc    Upload a single file
// @route   POST /api/upload
// @access  Private
exports.uploadFile = async (req, res) => {
  try {
    // req.file is injected by multer
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    // Get "type" from body to organize folder (optional)
    // e.g., req.body.type = 'floor-plans'
    const folder = req.body.type || 'uploads';

    const fileUrl = await uploadFileToS3(req.file, folder);

    res.status(200).json({
      message: 'File uploaded successfully',
      url: fileUrl,
      type: req.file.mimetype,
      originalName: req.file.originalname
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};