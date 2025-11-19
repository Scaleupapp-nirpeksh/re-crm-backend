const mongoose = require('mongoose');

const PaymentPlanSchema = new mongoose.Schema({
  organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  
  name: { type: String, required: true, trim: true }, // e.g. "Tower A - Standard CLP"
  description: String,
  
  // LOGIC TYPE
  type: { 
    type: String, 
    enum: ['CLP', 'DownPayment', 'TimeLinked', 'Hybrid'], 
    default: 'CLP' 
  },

  // THE MILESTONES (Must total 100%)
  milestones: [{
    name: { type: String, required: true }, // e.g. "On Booking", "On Excavation"
    percentage: { type: Number, required: true }, // e.g. 10
    
    // Execution Triggers
    stageDescription: String, // For construction team to map
    monthsFromBooking: Number // For time-linked plans
  }],

  isActive: { type: Boolean, default: true }

}, { timestamps: true });

module.exports = mongoose.model('PaymentPlan', PaymentPlanSchema);