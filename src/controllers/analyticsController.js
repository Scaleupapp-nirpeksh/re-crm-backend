const Booking = require('../models/Booking');
const Expense = require('../models/Expense');
const Unit = require('../models/Unit');
const Project = require('../models/Project');
const mongoose = require('mongoose');

// @desc    Get High-Level Project Health (The Founder Dashboard)
// @route   GET /api/analytics/project/:projectId/overview
// @access  Private (Admin/Business Head)
exports.getProjectHealth = async (req, res) => {
  try {
    const { projectId } = req.params;
    const ObjectId = mongoose.Types.ObjectId;

    // 1. REVENUE METRICS (Money IN)
    const revenueStats = await Booking.aggregate([
      { $match: { project: new ObjectId(projectId), status: { $ne: 'cancelled' } } },
      { 
        $group: { 
          _id: null, 
          totalSoldValue: { $sum: "$totalDealValue" },
          totalCollected: { $sum: "$totalReceived" },
          totalPending: { $sum: "$totalPending" }
        } 
      }
    ]);

    // 2. INVENTORY METRICS (Stock)
    const inventoryStats = await Unit.aggregate([
      { $match: { project: new ObjectId(projectId) } },
      { 
        $group: { 
          _id: "$status", 
          count: { $sum: 1 },
          potentialValue: { $sum: "$totalBasePrice" } // Value of unsold stock
        } 
      }
    ]);

    // 3. EXPENSE METRICS (Money OUT)
    const expenseStats = await Expense.aggregate([
      { $match: { project: new ObjectId(projectId), isProjected: false } },
      { $group: { _id: "$category", totalSpent: { $sum: "$amount" } } }
    ]);

    // 4. CALCULATE "PROJECTED PROFIT"
    // Profit = (Sold Revenue + Unsold Potential Revenue) - (Actual Expenses + Projected Expenses)
    
    const soldRevenue = revenueStats[0]?.totalSoldValue || 0;
    const collected = revenueStats[0]?.totalCollected || 0;
    
    let unsoldPotential = 0;
    inventoryStats.forEach(stat => {
      if (stat._id === 'available') unsoldPotential += stat.potentialValue;
    });

    const totalSpent = expenseStats.reduce((acc, item) => acc + item.totalSpent, 0);

    // Fetch Project Budget to check remaining budget
    const project = await Project.findById(projectId);
    const budgetConstruction = project.financials.estimatedConstructionCost || 0;
    const budgetMarketing = project.financials.marketingBudget || 0;
    const totalBudget = budgetConstruction + budgetMarketing;

    res.json({
      cashFlow: {
        collected,
        spent: totalSpent,
        netCashPosition: collected - totalSpent
      },
      salesPerformance: {
        soldRevenue,
        unsoldPotentialRevenue: unsoldPotential,
        totalProjectValue: soldRevenue + unsoldPotential
      },
      expensesBreakdown: expenseStats,
      projections: {
        estimatedProfit: (soldRevenue + unsoldPotential) - totalBudget,
        breakEvenProgress: ((soldRevenue / totalBudget) * 100).toFixed(2) + '%'
      }
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get Cash Flow Forecast (Next 6 Months)
// @route   GET /api/analytics/project/:projectId/cashflow-forecast
exports.getCashFlowForecast = async (req, res) => {
  // This requires complex aggregation on PaymentSchedules
  // Logic: Look at all "Upcoming" payments in Bookings and group by Date
  
  try {
    const { projectId } = req.params;
    
    const forecast = await Booking.aggregate([
      { $match: { project: new mongoose.Types.ObjectId(projectId), status: { $ne: 'cancelled' } } },
      { $unwind: "$paymentSchedule" },
      { $match: { "paymentSchedule.status": { $in: ['upcoming', 'demanded'] } } },
      {
        $group: {
          _id: { 
            month: { $month: "$paymentSchedule.dueDate" }, 
            year: { $year: "$paymentSchedule.dueDate" } 
          },
          expectedCollection: { $sum: "$paymentSchedule.totalAmountDue" }
        }
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } }
    ]);

    res.json(forecast);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};