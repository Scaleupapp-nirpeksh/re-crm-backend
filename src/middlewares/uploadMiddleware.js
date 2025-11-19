const multer = require('multer');

// Store file in memory (RAM) temporarily
const storage = multer.memoryStorage();

// Filter: Only allow Images and PDFs
const fileFilter = (req, file, cb) => {
  if (
    file.mimetype === 'image/jpeg' ||
    file.mimetype === 'image/png' ||
    file.mimetype === 'image/webp' ||
    file.mimetype === 'application/pdf'
  ) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, WEBP and PDF are allowed!'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 1024 * 1024 * 5 // Limit to 5MB
  },
  fileFilter: fileFilter
});

module.exports = upload;