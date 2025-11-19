const mongoose = require('mongoose');

const TransactionSchema = new mongoose.Schema({
  organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
  
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  // Redundant links for faster searching
  unit: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit' },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead' },

  // PAYMENT DETAILS
  amount: { type: Number, required: true },
  mode: { 
    type: String, 
    enum: ['cheque', 'neft', 'rtgs', 'upi', 'cash', 'demand_draft'], 
    required: true 
  },
  
  // RECONCILIATION DETAILS
  referenceNumber: { type: String, required: true }, // UTR / Cheque No
  bankName: String,
  instrumentDate: Date, // Date written on Cheque
  
  // STATUS FLOW
  status: {
    type: String,
    enum: ['pending', 'cleared', 'bounced', 'rejected'],
    default: 'pending'
  },
  clearedDate: Date,
  remarks: String,

  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }

}, { timestamps: true });

module.exports = mongoose.model('Transaction', TransactionSchema);