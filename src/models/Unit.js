const mongoose = require('mongoose');

// Status Enums
const UNIT_STATUS = {
  AVAILABLE: 'available',
  BLOCKED: 'blocked',        
  BOOKED: 'booked',          
  MANAGEMENT_HOLD: 'hold',   
  NOT_FOR_SALE: 'not_for_sale' 
};

const UnitSchema = new mongoose.Schema({
  organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
  tower: { type: mongoose.Schema.Types.ObjectId, ref: 'Tower', required: true, index: true },

  // --------------------------------------------
  // LOGICAL LOCATION
  // --------------------------------------------
  // For Towers: The actual floor (1, 2, 3...)
  // For Villas/Plots: Defaults to 0
  floorNumber: { type: Number, required: true }, 
  
  // The Label: "101", "Villa-24", "Plot-55"
  unitNumber: { type: String, required: true, trim: true },  

  // --------------------------------------------
  // PHYSICAL SPECS (Hybrid Compatible)
  // --------------------------------------------
  type: { type: String, required: true }, // e.g., "3BHK", "4BHK Villa", "30x40 Plot"
  
  // APARTMENT METRICS
  carpetArea: { type: Number, default: 0 }, // RERA Carpet
  superBuiltUpArea: { type: Number, default: 0 }, // Billable Area (SBA)
  balconyArea: { type: Number, default: 0 },

  // VILLA/PLOT METRICS (New Addition)
  plotArea: { type: Number, default: 0 }, // Land Area in SqFt (Crucial for Villas)

  // --------------------------------------------
  // PRICING ENGINE
  // --------------------------------------------
  // Usually applies to SBA for Apts, and Plot Area for Plots
  basePricePerSqFt: { type: Number, required: true }, 
  
  // Adjustments
  floorRiseCharge: { type: Number, default: 0 }, // Only for Towers
  plcCharge: { type: Number, default: 0 },       // View/Corner charges
  
  // The Final "Base Cost" (Before Taxes). 
  // Logic: (Area * BaseRate) + FloorRise + PLC
  totalBasePrice: { type: Number }, 

  // --------------------------------------------
  // STATUS & SALES
  // --------------------------------------------
  status: {
    type: String,
    enum: Object.values(UNIT_STATUS),
    default: UNIT_STATUS.AVAILABLE,
    index: true 
  },

  // --------------------------------------------
  // VISUAL ASSETS (S3 Links)
  // --------------------------------------------
  media: {
    floorPlan: String, // The specific layout for this unit
    viewImage: String, // The actual view from the balcony
    videoTour: String
  },

  // --------------------------------------------
  // CUSTOM ATTRIBUTES (The Flex Layer)
  // --------------------------------------------
  // Example Villa: { "has_pool": true, "garden_direction": "North" }
  attributes: {
    type: Map,
    of: mongoose.Schema.Types.Mixed 
  },

  // Sales Tracking
  bookedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, 
  customerName: String, 
  bookingDate: Date

}, { timestamps: true });

// --------------------------------------------
// INDEXING STRATEGY
// --------------------------------------------
// 1. Prevent Duplicate Units: You cannot have Unit "101" inside "Tower A" twice.
UnitSchema.index({ tower: 1, unitNumber: 1 }, { unique: true });

// 2. Fast Filtering: "Show me all Available 3BHKs in Project X"
UnitSchema.index({ project: 1, status: 1, type: 1 });

module.exports = mongoose.model('Unit', UnitSchema);