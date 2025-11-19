const mongoose = require('mongoose');

const CommissionSchema = new mongoose.Schema({
  organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
  
  // LINKS
  channelPartner: { type: mongoose.Schema.Types.ObjectId, ref: 'ChannelPartner', required: true },
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true }, // 1 Commission per Booking
  unit: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit' },

  // THE CALCULATION SNAPSHOT
  dealValue: Number,
  commissionType: String, // 'percentage' or 'fixed'
  commissionValue: Number, // 2 or 50000
  totalCommissionAmount: Number, // The Total Liability (e.g., ₹2,00,000)
  
  // THE PAYOUT SCHEDULE (State Machine)
  releases: [{
    stageName: String, // "Release 1 (50%)"
    triggerPercent: Number, // 10% Customer Payment
    amountToRelease: Number, // ₹1,00,000
    
    // STATUS
    status: { 
      type: String, 
      enum: ['locked', 'due', 'in_process', 'paid'], 
      default: 'locked' 
    },
    
    // ACCOUNTING
    invoiceNumber: String, // CP raises invoice
    transactionRef: String, // UTR of payment to CP
    paidAt: Date
  }],

  // GLOBAL STATUS
  status: { 
    type: String, 
    enum: ['active', 'void', 'fully_paid'], 
    default: 'active' 
  }

}, { timestamps: true });

module.exports = mongoose.model('Commission', CommissionSchema);