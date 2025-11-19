require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');
const unitRoutes = require('./routes/unitRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const leadRoutes = require('./routes/leadRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const commisionRoutes = require('./routes/commissionRoutes');
const aiRoutes = require('./routes/aiRoutes');
const documentRoutes = require('./routes/documentRoutes');

// Initialize App
const app = express();

// Middleware - Security & Parsing
app.use(helmet()); // Security Headers
app.use(cors());   // Allow Frontend Access
app.use(express.json()); // Parse JSON bodies
app.use(morgan('dev')); // Logger
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/units', unitRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/commissions', commisionRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/documents', documentRoutes);


// Database Connection
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ MongoDB Connected Successfully');
  } catch (err) {
    console.error('❌ MongoDB Connection Error:', err.message);
    process.exit(1);
  }
};

// Basic Health Check Route
app.get('/', (req, res) => {
  res.status(200).json({ 
    status: 'active', 
    system: 'Real Estate OS API', 
    version: '1.0.0' 
  });
});

// Start Server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
};

startServer();