const Quotation = require('../models/Quotation');
const Unit = require('../models/Unit');
const Project = require('../models/Project');
const Lead = require('../models/Lead');

// @desc    Generate a Dynamic Cost Sheet
// @route   POST /api/quotations
// @access  Private
exports.generateQuotation = async (req, res) => {
  // manualAdditions: [{ label: "Corner Charges", amount: 50000 }]
  const { leadId, unitId, discountAmount = 0, manualAdditions = [] } = req.body;

  try {
    // 1. FETCH DATA
    const unit = await Unit.findById(unitId);
    if (!unit) return res.status(404).json({ message: 'Unit not found' });

    // Critical: We fetch the Project to get the "Pricing Policy"
    const project = await Project.findById(unit.project);
    if (!project) return res.status(404).json({ message: 'Project logic not found' });

    const policy = project.pricingPolicy || {};

    // 2. CALCULATE FIXED COMPONENTS
    // All values come from the Project Document, defaulting to 0 if not set
    const basicCost = unit.superBuiltUpArea * unit.basePricePerSqFt;
    const floorRise = unit.superBuiltUpArea * (unit.floorRiseCharge || 0);
    const plc = unit.plcCharge || 0;
    
    const carParking = policy.carParkingCost || 0;
    const clubMembership = policy.clubMembershipCost || 0;
    const infraCharges = policy.infraSupportCharges || 0;
    const legalCharges = policy.legalCharges || 0;

    // 3. CALCULATE DYNAMIC ATTRIBUTE COSTS
    // We loop through the Project's "Attribute Pricing Rules" and check if the Unit has that attribute
    const attributeCosts = [];
    let totalAttributeCost = 0;

    if (policy.attributeCharges && policy.attributeCharges.length > 0) {
      
      // Iterate through the rules defined in Project
      for (const rule of policy.attributeCharges) {
        // Check if Unit has this key (e.g., "private_terrace_area")
        // Note: Unit.attributes is a Mongoose Map
        if (unit.attributes && unit.attributes.has(rule.key)) {
          
          const value = unit.attributes.get(rule.key); // e.g., 500 (sqft) or true (boolean)
          let cost = 0;

          // Logic based on Charge Type
          if (rule.chargeType === 'fixed' && value === true) {
            // Example: "Has Pool" = true -> Charge Fixed Amount
            cost = rule.rate;
          } else if (rule.chargeType === 'per_sqft' && typeof value === 'number') {
            // Example: "Terrace Area" = 500 -> 500 * Rate
            cost = value * rule.rate;
          } else if (rule.chargeType === 'percentage') {
             // Advanced: % of Base Cost
             cost = (basicCost * rule.rate) / 100;
          }

          if (cost > 0) {
            totalAttributeCost += cost;
            attributeCosts.push({
              label: rule.label || rule.key,
              amount: cost
            });
          }
        }
      }
    }

    // 4. CALCULATE MANUAL ADDITIONS
    let totalManual = 0;
    if (Array.isArray(manualAdditions)) {
      totalManual = manualAdditions.reduce((acc, item) => acc + (Number(item.amount) || 0), 0);
    }

    // 5. TOTALS
    const subTotal = basicCost + floorRise + plc + 
                     carParking + clubMembership + infraCharges + legalCharges + 
                     totalAttributeCost + totalManual;

    const taxableValue = subTotal - discountAmount;

    // GST Logic (Rate comes from Project)
    const gstRate = policy.gstRatePercent || 5; // Default only if missing in DB
    const gstAmount = (taxableValue * gstRate) / 100;
    
    const grandTotal = taxableValue + gstAmount;

    // 6. SAVE IMMUTABLE RECORD
    const quotation = await Quotation.create({
      organization: req.user.organization._id,
      lead: leadId,
      unit: unitId,
      generatedBy: req.user._id,
      validityDate: new Date(+new Date() + 7*24*60*60*1000), // 7 Days

      snapshotData: {
        unitNumber: unit.unitNumber,
        unitType: unit.type,
        sba: unit.superBuiltUpArea,
        carpetArea: unit.carpetArea,
        baseRate: unit.basePricePerSqFt,
        attributes: unit.attributes
      },

      costBreakup: {
        basicCost,
        floorRise,
        plc,
        carParking,
        clubMembership,
        infraCharges,
        legalCharges,
        attributeCosts, // The breakdown of the custom fields
        manualAdditions,
        subTotal,
        discountAmount,
        taxableValue,
        gstAmount,
        gstRateSnapshot: gstRate,
        grandTotal
      }
    });

    res.status(201).json(quotation);

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get Quote History
// @route   GET /api/quotations/lead/:leadId
exports.getQuotationsForLead = async (req, res) => {
  try {
    const quotes = await Quotation.find({ lead: req.params.leadId })
      .populate('unit', 'unitNumber floorNumber tower') // Just for reference
      .sort({ createdAt: -1 });
    res.json(quotes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get Quote by ID
// @route   GET /api/quotations/:id
exports.getQuotationById = async (req, res) => {
  try {
    const quote = await Quotation.findById(req.params.id)
      .populate('lead', 'firstName lastName phone email')
      .populate('organization', 'name address contact'); // For generating the PDF Header
    
    if(!quote) return res.status(404).json({message: 'Quotation not found'});

    res.json(quote);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};