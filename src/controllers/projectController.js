const Project = require('../models/Project');
const Tower = require('../models/Tower');
const Unit = require('../models/Unit');
const mongoose = require('mongoose');

// @desc    Create a new Project
// @route   POST /api/projects
// @access  Private (Admin)
exports.createProject = async (req, res) => {
  try {
    // req.user.organization is populated from authMiddleware
    // ...req.body automatically handles 'pricingPolicy', 'financials', 'media' etc.
    const project = await Project.create({
      ...req.body,
      organization: req.user.organization._id
    });

    res.status(201).json(project);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Create a Block (Tower/Villa Cluster)
// @route   POST /api/projects/:projectId/blocks
// @access  Private (Admin)
exports.createBlock = async (req, res) => {
  try {
    const { projectId } = req.params;
    
    const block = await Tower.create({
      ...req.body,
      project: projectId,
      organization: req.user.organization._id
    });

    res.status(201).json(block);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    The "Factory" - Bulk Generate Units
// @route   POST /api/projects/:projectId/blocks/:blockId/generate
// @access  Private (Admin)
exports.generateInventory = async (req, res) => {
  const { projectId, blockId } = req.params;
  const {
    startFloor = 1,
    endFloor,         // e.g., 20 (For Towers) OR Total Count (For Villas)
    unitsPerFloor,    // e.g., 4 (For Towers)
    seriesName,       // e.g., ["A", "B", "C", "D"] OR [1, 2, 3, 4]
    baseRate,         // ₹6000
    floorRiseRate = 0, // Default to 0 if not provided
    unitType,         // "3BHK" or "4BHK Villa"
    areas,            // { carpet: 1200, superBuiltUpArea: 1500, plotArea: 0 }
    structureType     // 'tower' or 'villa_cluster'
  } = req.body;

  try {
    const unitsToCreate = [];

    // --------------------------------------
    // SCENARIO A: HIGH RISE TOWER
    // --------------------------------------
    if (structureType === 'tower') {
      for (let floor = startFloor; floor <= endFloor; floor++) {
        // Skip Floor 13 (Standard Developer Superstition)
        if (floor === 13) continue; 

        // Calculate Floor Rise Cost
        const floorRiseCost = (floor - startFloor) * floorRiseRate; 
        
        for (let i = 0; i < unitsPerFloor; i++) {
          const series = Array.isArray(seriesName) ? seriesName[i] : (i + 1);
          
          // Standard naming: 101, 102... 
          const unitNumber = `${floor}${series.toString().padStart(2, '0')}`;

          // Price Logic: (SBA * Base) + (SBA * FloorRise)
          const totalBasePrice = (areas.superBuiltUpArea * baseRate) + 
                                 (areas.superBuiltUpArea * floorRiseCost);

          unitsToCreate.push({
            organization: req.user.organization._id,
            project: projectId,
            tower: blockId,
            floorNumber: floor,
            unitNumber: unitNumber,
            type: unitType,
            
            // Areas
            carpetArea: areas.carpet,
            superBuiltUpArea: areas.superBuiltUpArea,
            balconyArea: areas.balconyArea || 0,
            plotArea: 0, // Towers don't have plot area per unit

            // Pricing
            basePricePerSqFt: baseRate,
            floorRiseCharge: floorRiseCost,
            totalBasePrice: totalBasePrice,
            status: 'available'
          });
        }
      }
    } 
    
    // --------------------------------------
    // SCENARIO B: VILLA / PLOTS
    // --------------------------------------
    else {
      // For Villas, 'endFloor' acts as the 'Total Number of Units' to create
      const count = endFloor; 
      
      for (let i = 1; i <= count; i++) {
         // V-001, V-002...
         const unitNumber = `V-${i.toString().padStart(3, '0')}`; 
         
         // Pricing Logic:
         // If it's a built Villa, we charge on SBA.
         // If it's just a Plot, we charge on Plot Area.
         const chargeableArea = areas.superBuiltUpArea || areas.plotArea;
         const totalBasePrice = (chargeableArea * baseRate);

         unitsToCreate.push({
            organization: req.user.organization._id,
            project: projectId,
            tower: blockId,
            floorNumber: 0, // Ground level
            unitNumber: unitNumber,
            type: unitType, 
            
            // Areas
            plotArea: areas.plotArea || 0,
            superBuiltUpArea: areas.superBuiltUpArea || 0,
            carpetArea: areas.carpet || 0,

            // Pricing
            basePricePerSqFt: baseRate,
            floorRiseCharge: 0, // No floor rise for villas
            totalBasePrice: totalBasePrice,
            status: 'available'
         });
      }
    }

    // BULK INSERT (Performance: 1 DB Call instead of 1000)
    await Unit.insertMany(unitsToCreate);

    res.status(201).json({ 
      message: `Successfully generated ${unitsToCreate.length} units`,
      sample: unitsToCreate[0] 
    });

  } catch (error) {
    // Duplicate key error (Unit number collision)
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Unit numbers generated already exist. Check your parameters or Series Name.' });
    }
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get Project Hierarchy (Dashboard View)
// @route   GET /api/projects/:id/dashboard
// @access  Private
exports.getProjectDashboard = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    const blocks = await Tower.find({ project: req.params.id });
    
    // Aggregation to get counts per status (Real-time stats)
    const stats = await Unit.aggregate([
      { $match: { project: new mongoose.Types.ObjectId(req.params.id) } },
      { $group: { _id: "$status", count: { $sum: 1 }, value: { $sum: "$totalBasePrice" } } }
    ]);

    res.json({
      project,
      blocks,
      inventoryStats: stats
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};