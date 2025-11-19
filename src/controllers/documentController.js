const Quotation = require('../models/Quotation');
const { generatePdfAndUpload } = require('../utils/pdfService');

// @desc    Generate PDF for an existing Quotation
// @route   POST /api/documents/generate-cost-sheet
exports.generateCostSheetPdf = async (req, res) => {
  const { quotationId } = req.body;

  try {
    // 1. Fetch the Quotation with all details
    const quote = await Quotation.findById(quotationId)
      .populate('lead')
      .populate('organization')
      .populate('unit')
      .populate({
         path: 'unit',
         populate: { path: 'project' } // Deep populate to get Project Name
      });

    if (!quote) return res.status(404).json({ message: 'Quotation not found' });

    // 2. Prepare Data for Handlebars
    // We format numbers nicely (e.g. 100000 -> 1,00,000)
    const fmt = (num) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(num);

    const data = {
      organization: { name: quote.organization.name },
      date: new Date(quote.createdAt).toLocaleDateString(),
      quotationNumber: `QT-${quote._id.toString().slice(-6).toUpperCase()}`,
      
      lead: {
        name: `${quote.lead.firstName} ${quote.lead.lastName || ''}`,
        phone: quote.lead.phone
      },
      
      project: { name: quote.unit.project.name },
      unit: {
        number: quote.snapshotData.unitNumber,
        type: quote.snapshotData.unitType,
        area: quote.snapshotData.sba
      },

      financials: {
        baseRate: quote.costBreakup.baseRate,
        basicCost: fmt(quote.costBreakup.basicCost),
        floorRise: fmt(quote.costBreakup.floorRise),
        plc: fmt(quote.costBreakup.plc),
        
        // Combine fixed charges
        fixedCharges: fmt(quote.costBreakup.carParking + quote.costBreakup.clubMembership + quote.costBreakup.infraCharges),
        
        // Format the dynamic array
        attributeCosts: quote.costBreakup.attributeCosts.map(a => ({ label: a.label, amount: fmt(a.amount) })),

        subTotal: fmt(quote.costBreakup.subTotal),
        gstRate: quote.costBreakup.gstRateSnapshot,
        gstAmount: fmt(quote.costBreakup.gstAmount),
        grandTotal: fmt(quote.costBreakup.grandTotal)
      }
    };

    // 3. Generate
    const filename = `CostSheet_${quote.snapshotData.unitNumber}_${Date.now()}.pdf`;
    const s3Url = await generatePdfAndUpload('costSheet', data, filename);

    // 4. Update Quotation Record (Optional: save the link)
    // quote.pdfUrl = s3Url; 
    // await quote.save();

    res.json({ url: s3Url });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};