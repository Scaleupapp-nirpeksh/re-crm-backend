const puppeteer = require('puppeteer');
const hbs = require('handlebars');
const fs = require('fs-extra');
const path = require('path');
const { uploadFileToS3 } = require('./s3Service');

// Compile HTML with Data
const compileTemplate = async (templateName, data) => {
  const filePath = path.join(process.cwd(), 'src', 'templates', `${templateName}.hbs`);
  const html = await fs.readFile(filePath, 'utf-8');
  return hbs.compile(html)(data);
};

/**
 * Generates PDF and Uploads to S3
 * @param {string} templateName - Filename in templates folder (no extension)
 * @param {object} data - JSON data to inject
 * @param {string} outputFilename - Desired filename for S3
 */
exports.generatePdfAndUpload = async (templateName, data, outputFilename) => {
  try {
    // 1. Prepare Browser
    const browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox'] // Required for cloud deployment
    });
    const page = await browser.newPage();

    // 2. Compile HTML
    const content = await compileTemplate(templateName, data);
    
    // 3. Render
    await page.setContent(content);
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '20px', bottom: '20px' }
    });

    await browser.close();

    // 4. Mock Multer File Object for our existing S3 Service
    // The S3 service expects { buffer, mimetype, originalname }
    const fileObject = {
      buffer: pdfBuffer,
      mimetype: 'application/pdf',
      originalname: outputFilename
    };

    // 5. Upload
    const s3Url = await uploadFileToS3(fileObject, 'generated-docs');
    return s3Url;

  } catch (error) {
    console.error('PDF Generation Error:', error);
    throw new Error('Failed to generate PDF document');
  }
};