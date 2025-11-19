const mongoose = require('mongoose');

const BookingSchema = new mongoose.Schema({
  organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  unit: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit', required: true },
  
  // THE ACTORS
  lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', required: true },
  customerName: { type: String, required: true }, // Legal Name
  bookedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // Agent
  channelPartner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Broker (if any)

  // SOURCE DOCUMENTS
  quotation: { type: mongoose.Schema.Types.ObjectId, ref: 'Quotation', required: true },
  selectedPlan: { type: mongoose.Schema.Types.ObjectId, ref: 'PaymentPlan', required: true },

  // -------------------------------------------------------
  // FINANCIAL SNAPSHOT (Frozen from Quote)
  // -------------------------------------------------------
  agreementValue: { type: Number, required: true }, // Base Cost
  totalTaxAmount: { type: Number, required: true }, // Total GST
  totalDealValue: { type: Number, required: true }, // Grand Total (The Target)

  // -------------------------------------------------------
  // THE LIVE SCHEDULE (Your "Analysis" Data)
  // -------------------------------------------------------
  paymentSchedule: [{
    milestoneName: String, // "On Booking"
    percentage: Number,    // 10%
    
    // The Exact Demand
    totalAmountDue: Number, // (DealValue * %)
    
    // Dates
    dueDate: Date,         
    demandLetterSentDate: Date,

    // Tracking
    status: { 
      type: String, 
      enum: ['upcoming', 'demanded', 'partially_paid', 'paid', 'overdue'], 
      default: 'upcoming' 
    },
    amountReceived: { type: Number, default: 0 } // Sum of cleared transactions for this milestone
  }],

  // -------------------------------------------------------
  // GLOBAL LEDGER STATUS
  // -------------------------------------------------------
  totalReceived: { type: Number, default: 0 }, // Cleared funds only
  totalPending: { type: Number, required: true }, // (DealValue - Received)
  
  status: {
    type: String,
    enum: ['booked', 'agreement_signed', 'cancelled', 'handed_over'],
    default: 'booked'
  },
  
  cancellationReason: String,
  bookingDate: { type: Date, default: Date.now },
  agreementDate: Date,

  // DOCUMENTS (S3 Links)
  documents: {
    bookingForm: String,
    agreementDraft: String,
    kyc: [String]
  }

}, { timestamps: true });

// Indexes for Analytics
BookingSchema.index({ project: 1, status: 1 });
BookingSchema.index({ lead: 1 });

module.exports = mongoose.model('Booking', BookingSchema);