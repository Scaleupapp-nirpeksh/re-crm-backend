const ChannelPartner = require('../models/ChannelPartner');
const Commission = require('../models/Commission');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { ROLES } = require('../utils/enums');

// @desc    Onboard a new CP
// @route   POST /api/partners
exports.createPartner = async (req, res) => {
  try {
    const { 
      email, password, name, // User fields
      firmName, reraNumber, panNumber, gstNumber, payoutTriggers // CP fields
    } = req.body;

    // 1. Create User Login
    const user = await User.create({
      name,
      email,
      password,
      role: ROLES.CHANNEL_PARTNER,
      organization: req.user.organization._id
    });

    // 2. Create Partner Profile
    // Default Triggers if not provided: 50% on 10% Paid, 50% on 40% Paid
    const triggers = payoutTriggers || [
      { customerPaidPercentage: 10, commissionReleasePercentage: 50 },
      { customerPaidPercentage: 40, commissionReleasePercentage: 50 }
    ];

    const partner = await ChannelPartner.create({
      organization: req.user.organization._id,
      user: user._id,
      firmName,
      reraNumber,
      panNumber,
      gstNumber,
      payoutTriggers: triggers
    });

    res.status(201).json(partner);

  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// -------------------------------------------------------
// INTERNAL HELPER: Generate Commission Record
// -------------------------------------------------------
// This is NOT an API route. It is called by bookingController.createBooking
exports.generateCommissionLiability = async (booking) => {
  try {
    if (!booking.channelPartner) return; // Direct Booking, no CP

    // 1. Fetch CP Rules
    // We find the CP profile linked to the User ID stored in booking.channelPartner
    const cp = await ChannelPartner.findOne({ user: booking.channelPartner });
    if (!cp) return;

    // 2. Calculate Total Commission
    let totalAmount = 0;
    if (cp.commissionStructure === 'percentage') {
      totalAmount = (booking.agreementValue * cp.commissionValue) / 100;
    } else {
      totalAmount = cp.commissionValue;
    }

    // 3. Create Release Schedule (Snapshot)
    const releases = cp.payoutTriggers.map((trigger, index) => ({
      stageName: `Release ${index + 1} (${trigger.commissionReleasePercentage}%)`,
      triggerPercent: trigger.customerPaidPercentage,
      amountToRelease: (totalAmount * trigger.commissionReleasePercentage) / 100,
      status: 'locked' // Default state
    }));

    // 4. Save to DB
    await Commission.create({
      organization: booking.organization,
      channelPartner: cp._id,
      booking: booking._id,
      unit: booking.unit,
      dealValue: booking.agreementValue,
      commissionType: cp.commissionStructure,
      commissionValue: cp.commissionValue,
      totalCommissionAmount: totalAmount,
      releases: releases
    });

    console.log(`💰 Commission Liability Created: ₹${totalAmount} for ${cp.firmName}`);

  } catch (error) {
    console.error('Commission Generation Failed:', error);
    // Don't crash booking if CP logic fails, just log error
  }
};

// -------------------------------------------------------
// THE TRIGGER: Check if CP should be paid
// -------------------------------------------------------
// Called by bookingController.clearTransaction
exports.processCommissionTriggers = async (bookingId) => {
  try {
    const booking = await Booking.findById(bookingId);
    const commission = await Commission.findOne({ booking: bookingId });

    if (!commission || commission.status === 'void') return;

    // 1. Calculate Customer Payment Status
    const percentCollected = (booking.totalReceived / booking.totalDealValue) * 100;

    let hasUpdates = false;

    // 2. Check Triggers
    commission.releases.forEach(release => {
      if (release.status === 'locked') {
        if (percentCollected >= release.triggerPercent) {
          release.status = 'due'; // UNLOCK!
          hasUpdates = true;
          console.log(`🔓 Commission Unlocked: ${release.amountToRelease} for Booking ${booking.unit}`);
        }
      }
    });

    if (hasUpdates) {
      await commission.save();
    }

  } catch (error) {
    console.error('Commission Trigger Failed:', error);
  }
};

// @desc    Get Dashboard for a CP (Their view)
// @route   GET /api/partners/dashboard
exports.getPartnerDashboard = async (req, res) => {
  // Assuming req.user is the CP
  const cp = await ChannelPartner.findOne({ user: req.user._id });
  if (!cp) return res.status(404).json({ message: 'Partner profile not found' });

  const commissions = await Commission.find({ channelPartner: cp._id })
    .populate('unit', 'unitNumber')
    .populate('booking', 'customerName status');

  res.json(commissions);
};