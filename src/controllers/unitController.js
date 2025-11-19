const Unit = require('../models/Unit');

// @desc    Get all units for a project (with filters)
// @route   GET /api/projects/:projectId/units
// @access  Private
exports.getUnits = async (req, res) => {
  try {
    const { status, tower, floorNumber, type } = req.query;
    const query = { project: req.params.projectId };

    // Dynamic Filtering
    if (status) query.status = status;
    if (tower) query.tower = tower;
    if (floorNumber) query.floorNumber = floorNumber;
    if (type) query.type = type;

    const units = await Unit.find(query)
      .sort({ tower: 1, floorNumber: 1, unitNumber: 1 }); // Logical Sort

    res.json(units);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get Single Unit Details
// @route   GET /api/units/:id
// @access  Private
exports.getUnitById = async (req, res) => {
  try {
    const unit = await Unit.findById(req.params.id)
      .populate('tower', 'name structureType'); // Show Tower Name
    
    if (!unit) return res.status(404).json({ message: 'Unit not found' });
    res.json(unit);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update Specific Unit (The "Override" Feature)
// @route   PUT /api/units/:id
// @access  Private (Admin/Manager)
exports.updateUnit = async (req, res) => {
  try {
    let unit = await Unit.findById(req.params.id);
    if (!unit) return res.status(404).json({ message: 'Unit not found' });

    const { 
      superBuiltUpArea, 
      basePricePerSqFt, 
      plcCharge, 
      floorRiseCharge,
      attributes, 
      status,
      type
    } = req.body;

    // 1. Update Fields if provided
    if (type) unit.type = type;
    if (status) unit.status = status;
    if (attributes) unit.attributes = attributes; // Update Custom Fields (JSONB)

    // 2. FINANCIAL RE-CALCULATION ENGINE
    // If User updates Area OR Rates, we must fix the Final Price
    let hasFinancialChange = false;

    if (superBuiltUpArea) {
      unit.superBuiltUpArea = superBuiltUpArea;
      hasFinancialChange = true;
    }
    if (basePricePerSqFt) {
      unit.basePricePerSqFt = basePricePerSqFt;
      hasFinancialChange = true;
    }
    if (plcCharge !== undefined) {
      unit.plcCharge = plcCharge;
      hasFinancialChange = true;
    }
    if (floorRiseCharge !== undefined) {
      unit.floorRiseCharge = floorRiseCharge;
      hasFinancialChange = true;
    }

    // The Math: Re-calculate Total Base Price
    if (hasFinancialChange) {
      // Formula: (SBA * Base) + (SBA * FloorRise) + PLC
      // Note: PLC is usually a fixed amount, or sometimes Per Sqft. 
      // Assuming Fixed Amount for this MVP (common in India)
      
      // If Floor Rise is per Sqft:
      const totalFloorRise = unit.superBuiltUpArea * (unit.floorRiseCharge || 0);
      const baseCost = unit.superBuiltUpArea * unit.basePricePerSqFt;
      
      unit.totalBasePrice = baseCost + totalFloorRise + (unit.plcCharge || 0);
    }

    await unit.save();
    res.json(unit);

  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Bulk Update (e.g., "Increase price of all units on Floor 10")
// @route   PUT /api/projects/:projectId/units/bulk-update
// @access  Private (Admin)
exports.bulkUpdateUnits = async (req, res) => {
  const { unitIds, updates } = req.body; // unitIds: ["id1", "id2"], updates: { basePricePerSqFt: 9000 }

  try {
    // Note: For bulk updates involving price, doing it via loop is safer 
    // to trigger the "Recalculation Logic" above. 
    // MongoDB .updateMany() skips the "save" middleware/logic.
    
    // Finding all units first
    const units = await Unit.find({ _id: { $in: unitIds } });

    const updatedUnits = [];
    for (let unit of units) {
      // Apply updates manually to trigger logic
      if (updates.basePricePerSqFt) unit.basePricePerSqFt = updates.basePricePerSqFt;
      if (updates.plcCharge) unit.plcCharge = updates.plcCharge;
      if (updates.status) unit.status = updates.status;

      // Re-calculate (Simplified version of logic above)
      const totalFloorRise = unit.superBuiltUpArea * (unit.floorRiseCharge || 0);
      const baseCost = unit.superBuiltUpArea * unit.basePricePerSqFt;
      unit.totalBasePrice = baseCost + totalFloorRise + (unit.plcCharge || 0);

      await unit.save();
      updatedUnits.push(unit);
    }

    res.json({ message: `Updated ${updatedUnits.length} units`, sample: updatedUnits[0] });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};