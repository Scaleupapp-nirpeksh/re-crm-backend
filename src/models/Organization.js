const mongoose = require('mongoose');

const OrganizationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Organization name is required'], // Custom Error Message
    trim: true,
    unique: true
  },
  slug: { 
    // specialized URL-friendly name (e.g., "prestige-group") for subdomains
    type: String, 
    lowercase: true, 
    trim: true 
  },
  address: {
    street: String,
    city: String,
    state: String,
    zip: String,
    country: { type: String, default: 'India' }
  },
  contact: {
    phone: String,
    email: String,
    website: String
  },
  // GLOBAL CONFIGURATION (The "Brain" of the Org)
  settings: {
    currency: { type: String, default: 'INR' },
    allow_over_booking: { type: Boolean, default: false },
    default_booking_amount: { type: Number, default: 100000 },
    rera_compliant_mode: { type: Boolean, default: true } 
  },
  isActive: {
    type: Boolean,
    default: true // Soft delete flag. Never delete data physically.
  }
}, {
  timestamps: true // Automatically manages createdAt and updatedAt
});

module.exports = mongoose.model('Organization', OrganizationSchema);