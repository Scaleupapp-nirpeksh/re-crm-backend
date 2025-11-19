const Unit = require('../models/Unit');
const Booking = require('../models/Booking');
const Project = require('../models/Project');
const Lead = require('../models/Lead');
const { getAiRecommendation } = require('../utils/openaiService'); // Uses the new Multi-Mode Service
const mongoose = require('mongoose');

// @desc    Get AI Price Suggestion (Strategy Mode)
// @route   GET /api/ai/project/:projectId/price-advice
// @access  Private (Admin/Business Head)
exports.getPriceAdvice = async (req, res) => {
  try {
    const { projectId } = req.params;
    const ObjectId = mongoose.Types.ObjectId;

    // 1. GATHER INTELLIGENCE (Data Aggregation)
    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    // Inventory Stats
    const totalUnits = await Unit.countDocuments({ project: projectId });
    const availableUnits = await Unit.countDocuments({ project: projectId, status: 'available' });
    
    // Current Average Price
    const priceStats = await Unit.aggregate([
      { $match: { project: new ObjectId(projectId), status: 'available' } },
      { $group: { _id: null, avgPrice: { $avg: "$basePricePerSqFt" } } }
    ]);
    const currentPrice = priceStats[0]?.avgPrice || 0;

    // Sales Velocity (Last 30 Days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentSales = await Booking.find({
      project: projectId,
      bookingDate: { $gte: thirtyDaysAgo },
      status: { $ne: 'cancelled' }
    });

    // Lead Velocity
    const newLeadsCount = await Lead.countDocuments({
      preferredProject: projectId,
      createdAt: { $gte: thirtyDaysAgo }
    });

    // Mock Competitors (In Prod, you would fetch this from a Competitor Model)
    const competitors = [
      { name: "Nearest Competitor A", price: currentPrice * 1.05 }, // 5% higher
      { name: "Nearest Competitor B", price: currentPrice * 0.95 }  // 5% lower
    ];

    // 2. BUILD CONTEXT
    const dataContext = {
      projectName: project.name,
      currentPrice: currentPrice,
      unitsSoldLast30Days: recentSales.length,
      newLeadsCount,
      totalUnits,
      availableUnits,
      percentSold: totalUnits > 0 ? ((totalUnits - availableUnits) / totalUnits * 100).toFixed(2) : 0,
      competitors
    };

    // 3. ASK AI
    const aiResponse = await getAiRecommendation('PRICING_STRATEGY', dataContext);

    res.json({
      contextUsed: dataContext,
      recommendation: aiResponse
    });

  } catch (error) {
    console.error("AI Pricing Error:", error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Analyze Lead Intent (Scoring Mode)
// @route   GET /api/ai/lead/:leadId/analyze
// @access  Private (Agents/Managers)
exports.analyzeLead = async (req, res) => {
  try {
    const { leadId } = req.params;
    
    const lead = await Lead.findById(leadId);
    if (!lead) return res.status(404).json({ message: 'Lead not found' });

    const context = {
      leadName: lead.firstName,
      source: lead.source,
      timeline: lead.timeline // Passes the history of calls/visits
    };

    const response = await getAiRecommendation('LEAD_SCORING', context);
    
    res.json(response);

  } catch (error) {
    console.error("AI Lead Analysis Error:", error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Generate Marketing Pitch (Copywriter Mode)
// @route   POST /api/ai/generate-pitch
// @access  Private (Agents)
exports.generateUnitPitch = async (req, res) => {
  try {
    const { unitId, leadName } = req.body;
    
    const unit = await Unit.findById(unitId);
    if (!unit) return res.status(404).json({ message: 'Unit not found' });

    const context = {
      leadName: leadName || 'Valued Customer',
      unitNumber: unit.unitNumber,
      type: unit.type,
      attributes: unit.attributes // The custom fields like "Pool Facing"
    };

    const response = await getAiRecommendation('MARKETING_COPY', context);
    
    res.json(response);

  } catch (error) {
    console.error("AI Pitch Gen Error:", error);
    res.status(500).json({ message: error.message });
  }
};