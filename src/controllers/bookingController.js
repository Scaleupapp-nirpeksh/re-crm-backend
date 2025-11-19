const Booking = require('../models/Booking');
const Unit = require('../models/Unit');
const Quotation = require('../models/Quotation');
const PaymentPlan = require('../models/PaymentPlan');
const Transaction = require('../models/Transaction');
const { generateCommissionLiability, processCommissionTriggers } = require('./commissionController');
const mongoose = require('mongoose');

// @desc    Create a New Booking (Convert Quote -> Booking)
// @route   POST /api/bookings
// @access  Private
exports.createBooking = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction(); // ATOMICITY: All or Nothing

  try {
    const { 
      quotationId, 
      paymentPlanId, 
      customerName, 
      bookingAmount, 
      paymentMode, 
      referenceNumber,
      bankName,
      instrumentDate
    } = req.body;

    // 1. FETCH CONTEXT
    const quote = await Quotation.findById(quotationId).session(session);
    if (!quote || quote.status !== 'active') {
      throw new Error('Quotation is invalid or expired');
    }

    const plan = await PaymentPlan.findById(paymentPlanId).session(session);
    if (!plan) throw new Error('Invalid Payment Plan');

    const unit = await Unit.findById(quote.unit).session(session);
    if (unit.status !== 'available') {
      throw new Error('Unit is no longer available');
    }

    // 2. GENERATE PAYMENT SCHEDULE (The Math)
    const grandTotal = quote.costBreakup.grandTotal;
    
    const schedule = plan.milestones.map((ms, index) => {
      // Calculate precise amount
      const amount = Math.round((grandTotal * ms.percentage) / 100);
      return {
        milestoneName: ms.name,
        percentage: ms.percentage,
        totalAmountDue: amount,
        status: index === 0 ? 'demanded' : 'upcoming', // First milestone is always due immediately
        amountReceived: 0
      };
    });

    // 3. CREATE BOOKING RECORD
    const booking = await Booking.create([{
      organization: req.user.organization._id,
      project: quote.unit.project, // Assume quote populated this, or fetch from Unit
      unit: quote.unit,
      lead: quote.lead,
      customerName: customerName || 'Valued Customer',
      bookedBy: req.user._id,
      
      quotation: quote._id,
      selectedPlan: plan._id,
      
      agreementValue: quote.costBreakup.basicCost,
      totalTaxAmount: quote.costBreakup.gstAmount,
      totalDealValue: grandTotal,
      
      paymentSchedule: schedule,
      totalPending: grandTotal, // Nothing paid yet (technically)
      status: 'booked'
    }], { session });

    const bookingId = booking[0]._id;
    // INITIATE COMMISSION LIABILITY CREATION ASYNC
    await generateCommissionLiability(booking[0]);

    // 4. RECORD INITIAL TOKEN PAYMENT (If provided)
    if (bookingAmount > 0) {
      await Transaction.create([{
        organization: req.user.organization._id,
        booking: bookingId,
        unit: unit._id,
        customer: quote.lead,
        amount: bookingAmount,
        mode: paymentMode,
        referenceNumber,
        bankName,
        instrumentDate,
        status: 'pending', // Must be cleared by Accounts team later
        recordedBy: req.user._id
      }], { session });
    }

    // 5. UPDATE UNIT & QUOTE
    unit.status = 'booked';
    unit.bookedBy = req.user._id;
    unit.customerName = customerName;
    await unit.save({ session });

    quote.status = 'converted'; // Invalidate the quote so it can't be used again
    await quote.save({ session });

    await session.commitTransaction();
    res.status(201).json(booking[0]);

  } catch (error) {
    await session.abortTransaction();
    res.status(500).json({ message: error.message });
  } finally {
    session.endSession();
  }
};

// @desc    Get Full Financial Analysis of a Unit/Booking
// @route   GET /api/bookings/:id/analysis
exports.getBookingAnalysis = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('unit', 'unitNumber')
      .populate('selectedPlan', 'name');

    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    // Calculate % Collected
    const percentageCollected = ((booking.totalReceived / booking.totalDealValue) * 100).toFixed(2);

    res.json({
      summary: {
        totalDealValue: booking.totalDealValue,
        totalReceived: booking.totalReceived,
        totalPending: booking.totalPending,
        percentageCollected: `${percentageCollected}%`
      },
      breakdown: booking.paymentSchedule, // <--- This is the array showing what is Paid vs Pending
      transactions: await Transaction.find({ booking: booking._id }).sort({ createdAt: -1 }) // Ledger
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Accountant Clears a Transaction
// @route   POST /api/transactions/:id/clear
// @access  Private (Finance Head)
exports.clearTransaction = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
  
    try {
      const txn = await Transaction.findById(req.params.id).session(session);
      if (!txn || txn.status === 'cleared') {
        throw new Error('Transaction not found or already cleared');
      }
  
      // 1. Update Transaction
      txn.status = 'cleared';
      txn.clearedDate = new Date();
      await txn.save({ session });
  
      // 2. Update Booking Totals
      const booking = await Booking.findById(txn.booking).session(session);
      booking.totalReceived += txn.amount;
      booking.totalPending -= txn.amount;
  
      // 3. WATERFALL LOGIC (Auto-allocate money to milestones)
      let moneyToAllocate = txn.amount;
  
      for (let milestone of booking.paymentSchedule) {
        if (moneyToAllocate <= 0) break;
  
        const pendingForMilestone = milestone.totalAmountDue - milestone.amountReceived;
        
        if (pendingForMilestone > 0) {
          if (moneyToAllocate >= pendingForMilestone) {
            // Fully pay off this milestone
            milestone.amountReceived += pendingForMilestone;
            milestone.status = 'paid';
            moneyToAllocate -= pendingForMilestone;
          } else {
            // Partially pay off
            milestone.amountReceived += moneyToAllocate;
            milestone.status = 'partially_paid';
            moneyToAllocate = 0;
          }
        }
      }
  
      await booking.save({ session });
      
      // ✅ COMMIT THE FINANCIAL DATA FIRST
      await session.commitTransaction(); 
  
      // ---------------------------------------------------------
      // 4. TRIGGER CHANNEL PARTNER COMMISSION LOGIC (NEW ADDITION)
      // ---------------------------------------------------------
      // We run this outside the transaction block. 
      // If this fails, we log it, but we DO NOT revert the payment.
      try {
        await processCommissionTriggers(booking._id);
      } catch (cpError) {
        console.error('⚠️ Commission Trigger Warning:', cpError.message);
        // Optional: Send alert to Admin that CP logic failed
      }
  
      res.json({ message: 'Transaction cleared and allocation updated', booking });
  
    } catch (error) {
      await session.abortTransaction();
      res.status(500).json({ message: error.message });
    } finally {
      session.endSession();
    }
  };