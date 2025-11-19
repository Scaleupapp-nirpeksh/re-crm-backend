const mongoose = require('mongoose');
const { LEAD_STATUS, LEAD_SOURCE } = require('../utils/enums');

const LeadSchema = new mongoose.Schema({
  organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
  
  // THE AGENT (Who is working on this?)
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, 
  
  // CUSTOMER DETAILS
  firstName: { type: String, required: true, trim: true },
  lastName: String,
  phone: { 
    type: String, 
    required: true,
    trim: true
    // We will create a compound index for uniqueness below
  },
  email: { type: String, trim: true, lowercase: true },
  
  // SOURCING (Crucial for ROI & Brokerage)
  source: { type: String, enum: Object.values(LEAD_SOURCE), default: LEAD_SOURCE.WEBSITE },
  channelPartnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // If source is CP

  // REQUIREMENTS
  budget: { type: Number },
  preferredProject: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
  preferredType: String, // e.g., "3BHK"

  // THE PIPELINE
  status: { 
    type: String, 
    enum: Object.values(LEAD_STATUS), 
    default: LEAD_STATUS.NEW,
    index: true
  },
  
  // NEXT ACTION (For the Daily To-Do List)
  nextFollowUp: Date,
  
  // THE AUDIT TRAIL (No separate model needed for MVP, embed it)
  timeline: [{
    action: String, // "Call", "Note", "Status Change", "Site Visit"
    description: String,
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    timestamp: { type: Date, default: Date.now }
  }]

}, { timestamps: true });

// UNIQUE INDEX: A phone number can only exist ONCE per Organization
// This prevents agents from uploading the same lead twice.
LeadSchema.index({ organization: 1, phone: 1 }, { unique: true });

module.exports = mongoose.model('Lead', LeadSchema);