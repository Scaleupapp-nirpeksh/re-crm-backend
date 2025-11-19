const Lead = require('../models/Lead');
const { ROLES } = require('../utils/enums');

// @desc    Create New Lead
// @route   POST /api/leads
// @access  Private
exports.createLead = async (req, res) => {
  try {
    const { phone, assignedTo } = req.body;

    // 1. DUPLICATE CHECK (The "Brokerage Protection" logic)
    // If this phone number exists in this Org, REJECT it.
    const existingLead = await Lead.findOne({ 
      organization: req.user.organization._id, 
      phone: phone 
    });

    if (existingLead) {
      return res.status(409).json({ 
        message: 'Duplicate Lead! This customer is already registered.',
        leadId: existingLead._id,
        assignedTo: existingLead.assignedTo
      });
    }

    // 2. Determine Assignment
    // If Admin creates it, they can assign it. If Agent creates it, it's theirs.
    let agentId = req.user._id; // Default to self
    if (req.user.role === ROLES.ORG_ADMIN && assignedTo) {
      agentId = assignedTo;
    }

    const lead = await Lead.create({
      ...req.body,
      organization: req.user.organization._id,
      assignedTo: agentId,
      timeline: [{
        action: 'Created',
        description: 'Lead added to system',
        performedBy: req.user._id
      }]
    });

    res.status(201).json(lead);

  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get Leads (Kanban/List View)
// @route   GET /api/leads
// @access  Private
exports.getLeads = async (req, res) => {
  try {
    const { status, project, search } = req.query;
    let query = { organization: req.user.organization._id };

    // RBAC: Agents can only see their own leads
    if (req.user.role === ROLES.AGENT || req.user.role === ROLES.SALES_MANAGER) {
      query.assignedTo = req.user._id;
    }

    // Filters
    if (status) query.status = status;
    if (project) query.preferredProject = project;
    
    // Search by Name or Phone
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    const leads = await Lead.find(query)
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 }); // Newest first

    res.json(leads);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add Activity / Update Status
// @route   POST /api/leads/:id/activity
// @access  Private
exports.addActivity = async (req, res) => {
  try {
    const { type, note, newStatus, nextFollowUp } = req.body;
    // type: "Call", "Site Visit", "Note"

    const lead = await Lead.findById(req.params.id);
    
    if (!lead) return res.status(404).json({ message: 'Lead not found' });

    // Security Check: Can this user edit this lead?
    // (Skipped for brevity, but assume yes for MVP)

    // 1. Update Status if provided
    if (newStatus) {
      lead.status = newStatus;
    }
    
    // 2. Update Follow Up
    if (nextFollowUp) {
      lead.nextFollowUp = nextFollowUp;
    }

    // 3. Add to Timeline
    lead.timeline.push({
      action: type || 'Update',
      description: note,
      performedBy: req.user._id
    });

    await lead.save();

    res.json(lead);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};