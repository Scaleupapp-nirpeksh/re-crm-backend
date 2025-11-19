const mongoose = require('mongoose');

const ExpenseSchema = new mongoose.Schema({
  organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  
  // CATEGORIZATION
  category: { 
    type: String, 
    enum: ['construction', 'marketing', 'land', 'legal', 'technology', 'labour', 'admin'],
    required: true 
  },
  description: String, // e.g. "FB Ads Oct 2025" or "Cement Vendor Payment"

  // FINANCIALS
  amount: { type: Number, required: true },
  dateIncurred: { type: Date, default: Date.now },
  
  // PROJECTION vs ACTUAL
  isProjected: { type: Boolean, default: false }, // If true, this is a future estimate
  
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }

}, { timestamps: true });

module.exports = mongoose.model('Expense', ExpenseSchema);