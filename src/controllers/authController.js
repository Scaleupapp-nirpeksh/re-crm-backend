const User = require('../models/User');
const Organization = require('../models/Organization');
const jwt = require('jsonwebtoken');
const { ROLES } = require('../utils/enums');

// Helper: Generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d', // Token valid for 30 days
  });
};

// @desc    Register a new Organization and the First Admin User
// @route   POST /api/auth/register-org
// @access  Public
exports.registerOrg = async (req, res) => {
  const { orgName, userName, email, password, phone } = req.body;

  try {
    // 1. Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // 2. Create the Organization
    const org = await Organization.create({
      name: orgName
    });

    // 3. Create the Admin User linked to that Org
    const user = await User.create({
      name: userName,
      email,
      password, // Hashing happens in Model pre-save hook
      phone,
      organization: org._id,
      role: ROLES.ORG_ADMIN // Force them to be Admin
    });

    // 4. Respond with Token
    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      organization: org,
      token: generateToken(user._id),
    });

  } catch (error) {
    // Duplicate Key Error (e.g., Org Name taken)
    if (error.code === 11000) {
       return res.status(400).json({ message: 'Organization name or Email already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
exports.loginUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    // 1. Find user and explicitly select password (hidden by default)
    const user = await User.findOne({ email }).select('+password');

    // 2. Check if user exists and password matches
    if (user && (await user.matchPassword(password))) {
      
      // Check if User or Org is deactivated
      const org = await Organization.findById(user.organization);
      if (!user.isActive || !org.isActive) {
         return res.status(403).json({ message: 'Account suspended. Contact Support.' });
      }

      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        organization: user.organization, // Returns Org ID
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  // req.user is already populated by the 'protect' middleware
  res.status(200).json(req.user);
};