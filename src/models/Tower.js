const mongoose = require('mongoose');

const TowerSchema = new mongoose.Schema({
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  organization: { 
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true
  },
  
  // --------------------------------------------
  // HYBRID STRUCTURE CONFIGURATION
  // --------------------------------------------
  name: {
    type: String,
    required: true, // e.g., "Tower A", "Villa Phase 1", "East Sector Plots"
  },
  structureType: {
    type: String,
    enum: ['tower', 'villa_cluster', 'plot_sector'], 
    default: 'tower',
    required: true
  },

  // --------------------------------------------
  // VISUAL ASSETS (Added for Consistency)
  // --------------------------------------------
  media: {
    typicalFloorPlan: String, // URL for "Typical Floor Plan" (Common in Towers)
    clusterLayout: String,    // URL for "Phase Layout" (Common in Villas)
    image: String             // Render/Photo of this specific block
  },

  // --------------------------------------------
  // GRID GENERATION RULES
  // --------------------------------------------
  // For Towers: The vertical height.
  // For Villas/Plots: Just used for logical grouping (optional)
  floorCount: {
    type: Number,
    default: 1 
  },
  
  // For Towers: Units per floor.
  // For Villas: Total units in this cluster (used for batch creation limits)
  unitsPerFloor: {
    type: Number,
    default: 1
  },
  
  // --------------------------------------------
  // BLOCK LEVEL FINANCIALS
  // --------------------------------------------
  basePriceOverride: { type: Number }, // If this block is premium (e.g. "Premium Tower")
  completionDate: Date

}, { timestamps: true });

// Index: Name must be unique inside the project. 
// You cannot have "Phase 1" twice in "Greenfield Project"
TowerSchema.index({ project: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Tower', TowerSchema);