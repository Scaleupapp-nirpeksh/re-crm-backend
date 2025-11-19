const mongoose = require('mongoose');
const { PROJECT_STATUS } = require('../utils/enums');

const ProjectSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  name: { type: String, required: true, trim: true },
  location: {
    city: String,
    address: String,
    coordinates: { lat: Number, lng: Number }
  },
  type: {
    type: String,
    enum: ['residential', 'commercial', 'plotted', 'mixed'],
    required: true
  },
  status: {
    type: String,
    enum: Object.values(PROJECT_STATUS),
    default: PROJECT_STATUS.UPCOMING
  },

  // -----------------------------------------------
  // 1. VISUAL ASSETS (S3 Links)
  // -----------------------------------------------
  media: {
    masterPlan: String, 
    brochure: String,
    images: [String] 
  },

  // -----------------------------------------------
  // 2. THE BLUEPRINT ENGINE (Custom Field Definitions)
  // -----------------------------------------------
  unitCustomFields: [{
    key: { type: String, required: true }, 
    label: { type: String, required: true }, 
    dataType: { 
      type: String, 
      enum: ['text', 'number', 'boolean', 'date', 'select'], 
      required: true 
    },
    options: [String] 
  }],

  // -----------------------------------------------
  // 3. FINANCIAL BASELINE (Budgets)
  // -----------------------------------------------
  financials: {
    estimatedConstructionCost: { type: Number, default: 0 }, 
    marketingBudget: { type: Number, default: 0 },
    landCost: { type: Number, default: 0 },
    targetRevenue: { type: Number, default: 0 }
  },

  // -----------------------------------------------
  // 4. PRICING POLICY (The Quotation Engine Rules)
  // -----------------------------------------------
  pricingPolicy: {
    // Taxes
    gstRatePercent: { type: Number, default: 5 }, 
    
    // Fixed Project Costs
    carParkingCost: { type: Number, default: 0 },
    clubMembershipCost: { type: Number, default: 0 },
    infraSupportCharges: { type: Number, default: 0 }, 
    legalCharges: { type: Number, default: 0 },

    // Dynamic Attribute Charges (e.g., Terrace Cost)
    attributeCharges: [{
      key: { type: String, required: true }, // Matches unitCustomFields key
      label: String, 
      chargeType: { 
        type: String, 
        enum: ['fixed', 'per_sqft', 'percentage'], 
        default: 'fixed' 
      },
      rate: Number 
    }]
  },

  reraNumber: String,
  launchDate: Date,
  possessionDate: Date

}, { timestamps: true });

module.exports = mongoose.model('Project', ProjectSchema);