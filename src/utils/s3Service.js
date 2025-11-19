const AWS = require('aws-sdk');
const path = require('path');

// Configure AWS (v2 SDK style as per your initial install)
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION
});

const s3 = new AWS.S3();

// @desc    Upload file to S3
// @param   file (from multer), folder (string e.g., 'projects', 'kyc')
// @returns Promise resolving to the File URL
const uploadFileToS3 = (file, folder = 'general') => {
  return new Promise((resolve, reject) => {
    
    // 1. Generate Unique Filename
    // e.g. projects/178237823_floorplan.pdf
    const fileName = `${folder}/${Date.now()}_${path.basename(file.originalname)}`;

    // 2. Prepare Payload
    const params = {
      Bucket: process.env.AWS_S3_BUCKET,
      Key: fileName,
      Body: file.buffer, // Multer provides this buffer
      ContentType: file.mimetype,
      // ACL: 'public-read' // UNCOMMENT if your bucket is not public by policy. 
      // Ideally, keep bucket private and use CloudFront, but for MVP public-read is common.
    };

    // 3. Upload
    s3.upload(params, (err, data) => {
      if (err) {
        console.error('AWS Upload Error:', err);
        reject(err);
      } else {
        // Return the Location (URL)
        resolve(data.Location);
      }
    });
  });
};

module.exports = { uploadFileToS3 };