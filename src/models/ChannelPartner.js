const mongoose = require('mongoose');

const ChannelPartnerSchema = new mongoose.Schema({
  organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true }, // Login Access
  
  // BUSINESS IDENTITY
  firmName: { type: String, required: true, trim: true },
  reraNumber: { type: String, required: true, trim: true }, 
  panNumber: { type: String, required: true },
  gstNumber: String,

  // ---------------------------------------------------
  // THE RULE ENGINE (Configurable per Partner)
  // ---------------------------------------------------
  commissionStructure: {
    type: String,
    enum: ['percentage', 'fixed'],
    default: 'percentage'
  },
  commissionValue: { type: Number, default: 2 }, // e.g., 2% or ₹50,000
  
  // PAYOUT TERMS (The Trigger Logic)
  // Example: "Release 50% of brokerage when Customer pays 10%"
  //          "Release remaining 50% when Customer pays 40%"
  payoutTriggers: [{
    customerPaidPercentage: { type: Number, required: true }, // e.g. 10
    commissionReleasePercentage: { type: Number, required: true } // e.g. 50
  }],

  status: {
    type: String,
    enum: ['active', 'blacklisted', 'pending_approval'],
    default: 'pending_approval'
  },
  
  documents: {
    agreement: String, // URL
    kyc: String // URL
  }

}, { timestamps: true });

module.exports = mongoose.model('ChannelPartner', ChannelPartnerSchema);