const mongoose = require('mongoose');

const QuotationSchema = new mongoose.Schema({
  organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
  lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', required: true },
  unit: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit', required: true },
  generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  // SNAPSHOT: We freeze the Unit and Project details here
  // If Project prices change tomorrow, this quotation MUST remain valid at old rates
  snapshotData: {
    unitNumber: String,
    unitType: String,
    sba: Number,            // Super Built Up Area
    carpetArea: Number,
    baseRate: Number,       // The Base Rate per sqft at moment of creation
    attributes: Map         // The Custom Fields of the unit
  },

  // THE FINANCIALS
  costBreakup: {
    basicCost: Number,      // Area * BaseRate
    floorRise: Number,
    plc: Number,
    
    // Project Level Fixed Costs (Fetched from Project Model)
    carParking: Number,
    clubMembership: Number,
    infraCharges: Number,
    legalCharges: Number,

    // Dynamic Costs (Calculated from Attributes)
    // Array of objects: { label: "Terrace Cost", amount: 500000 }
    attributeCosts: [], 

    // Ad-hoc additions by Sales Head (e.g. "Documentation Fee")
    manualAdditions: [],

    subTotal: Number,
    
    discountAmount: Number,
    taxableValue: Number,
    
    gstAmount: Number,
    gstRateSnapshot: Number, // e.g. 5 (Saved from Project)

    grandTotal: Number
  },

  status: {
    type: String,
    enum: ['active', 'expired', 'converted', 'rejected'],
    default: 'active'
  },
  pdfUrl: String,
  validityDate: Date

}, { timestamps: true });

module.exports = mongoose.model('Quotation', QuotationSchema);