// server.js
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const nodemailer = require('nodemailer');
const otpGenerator = require('otp-generator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const Campaign = require('./models/Campaign');
const initializeDatabase = require('./scripts/initDatabase');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

// -------------------------
// Middleware
// -------------------------
app.use(cors());
app.use(bodyParser.json());

// -------------------------
// In-memory OTP Store
// -------------------------
const otpStore = {}; // { email: { otp: "123456", expiresAt: Date, verified: bool } }

// -------------------------
// Email Transporter Setup
// -------------------------
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'your-email@gmail.com',
    pass: process.env.EMAIL_PASS || 'app-password-here'
  }
});

// -------------------------
// Database Initialization
// -------------------------
initializeDatabase()
  .then(async () => {
    await Campaign.createTable();
    console.log('Database initialized and sample data ready.');
  })
  .catch((err) => console.error('Database initialization failed:', err));

// -------------------------
// Helper Functions
// -------------------------
const sendOTPEmail = async (email, otp) => {
  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject: 'Your Voting App OTP Code',
    text: `Your OTP code is ${otp}. It will expire in 2 minutes.`
  });
};

const generateOTP = () => otpGenerator.generate(6, { digits: true, upperCaseAlphabets: false, specialChars: false });

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, userType: user.user_type || user.userType },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
};

// -------------------------
// JWT Authentication Middleware
// -------------------------
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>
  if (!token) return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      console.error('JWT verification error:', err);
      return res.status(403).json({ success: false, message: 'Invalid or expired token.' });
    }
    console.log('Decoded user from token:', user);
    req.user = user;
    next();
  });
};

// -------------------------
// Routes
// -------------------------

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Server is running', timestamp: new Date() });
});

// -------------------------
// User Registration
// -------------------------
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password, userType, cnic, phone } = req.body;

    if (!name || !email || !password || !userType || !cnic || !phone) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    if (!['admin', 'candidate', 'voter'].includes(userType)) {
      return res.status(400).json({ success: false, message: 'Invalid user type.' });
    }

    const existingUser = await User.findByEmail(email);
    if (existingUser) return res.status(409).json({ success: false, message: 'User with this email already exists.' });

    const existingCNIC = await User.findByCNIC(cnic);
    if (existingCNIC) return res.status(409).json({ success: false, message: 'User with this CNIC already exists.' });

    await User.create({ name, email, password, userType, cnic, phone });
    res.status(201).json({ success: true, message: 'User registered successfully!' });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ success: false, message: 'Internal server error.' });
  }
});

// -------------------------
// Send OTP for Login
// -------------------------
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // ---------------------- VALIDATION ----------------------
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    // ---------------------- CHECK USER ----------------------
    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    // ---------------------- CHECK PASSWORD ----------------------
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid password.' });
    }

    // ---------------------- GENERATE TOKEN ----------------------
    const token = jwt.sign(
      { id: user.id, email: user.email, userType: user.user_type },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    // ---------------------- RESPONSE ----------------------
    res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        userType: user.user_type
      }
    });

  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ success: false, message: 'Error logging in.' });
  }
});

// -------------------------
// Verify OTP and Login (Return Token)
// -------------------------
app.post('/api/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ success: false, message: 'Email and OTP are required.' });

    const record = otpStore[email];
    if (!record || record.otp !== otp) return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });

    record.verified = true; // OTP verified
    const user = await User.findByEmail(email);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    const token = generateToken(user);
    delete otpStore[email]; // remove after successful login

    res.json({
      success: true,
      message: 'Login successful!',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        userType: user.user_type || user.userType
      }
    });
  } catch (err) {
    console.error('Verify OTP error:', err);
    res.status(500).json({ success: false, message: 'Error verifying OTP.' });
  }
});

// -------------------------
// Forgot Password (Send OTP)
// -------------------------
app.post('/api/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required.' });

    const user = await User.findByEmail(email);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    const otp = generateOTP();
    otpStore[email] = { otp, expiresAt: Date.now() + 2 * 60 * 1000, verified: false };

    await sendOTPEmail(email, otp);
    setTimeout(() => delete otpStore[email], 2 * 60 * 1000); // auto-expire

    res.json({ success: true, message: 'OTP sent to your email.' });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ success: false, message: 'Error sending OTP.' });
  }
});

// -------------------------
// Verify OTP for Password Reset
// -------------------------
app.post('/api/verify-reset-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ success: false, message: 'Email and OTP are required.' });

    const record = otpStore[email];
    if (!record || record.otp !== otp) return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });

    record.verified = true;
    res.json({ success: true, message: 'OTP verified. You can now reset your password.' });
  } catch (err) {
    console.error('Verify reset OTP error:', err);
    res.status(500).json({ success: false, message: 'Error verifying OTP.' });
  }
});

// -------------------------
// Reset Password
// -------------------------
app.post('/api/reset-password', async (req, res) => {
  try {
    const { token, newPassword, confirmPassword } = req.body;

    // 1. Check required fields
    if (!token || !newPassword || !confirmPassword) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    // 2. Verify Token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || "MY_SECRET");
    } catch (err) {
      return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
    }

    const email = decoded.email;

    // 3. Update Password
    await User.updatePassword(email, newPassword);

    // 4. Delete OTP from store if exists
    if (otpStore[email]) {
      delete otpStore[email];
    }

    res.json({ success: true, message: 'Password reset successful!' });

  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ success: false, message: 'Error resetting password.' });
  }
});


// -------------------------
// Protected Routes (JWT Required)
// -------------------------
app.get('/api/candidates', authenticateToken, async (req, res) => {
  try {
    const candidates = await User.findByUserType('candidate');
    res.json({ success: true, data: candidates });
  } catch (err) {
    console.error('Get candidates error:', err);
    res.status(500).json({ success: false, message: 'Error fetching candidates.' });
  }
});

app.get('/api/voters', authenticateToken, async (req, res) => {
  try {
    const voters = await User.findByUserType('voter');
    res.json({ success: true, data: voters });
  } catch (err) {
    console.error('Get voters error:', err);
    res.status(500).json({ success: false, message: 'Error fetching voters.' });
  }
});

app.get('/api/users', authenticateToken, async (req, res) => {
  try {
    const allUsers = await User.getAllUsers();
    res.json({ success: true, data: allUsers });
  } catch (err) {
    console.error('Get all users error:', err);
    res.status(500).json({ success: false, message: 'Error fetching users.' });
  }
});

// -------------------------
// Campaign Routes (Protected)
// -------------------------

// Get all campaigns
app.get('/api/campaigns', authenticateToken, async (req, res) => {
  try {
    const campaigns = await Campaign.getAll();
    res.json({ success: true, data: campaigns });
  } catch (err) {
    console.error('Get campaigns error:', err);
    res.status(500).json({ success: false, message: 'Error fetching campaigns.' });
  }
});

// Get campaign by ID
app.get('/api/campaigns/:id', authenticateToken, async (req, res) => {
  try {
    const campaign = await Campaign.getCampaignWithPositions(req.params.id);
    if (!campaign) {
      return res.status(404).json({ success: false, message: 'Campaign not found.' });
    }
    res.json({ success: true, data: campaign });
  } catch (err) {
    console.error('Get campaign error:', err);
    res.status(500).json({ success: false, message: 'Error fetching campaign.' });
  }
});

// Create campaign (Admin only)
app.post('/api/campaigns', authenticateToken, async (req, res) => {
    try {
      console.log("User from token:", req.user);
      console.log("User type check:", req.user.userType);
      console.log("User type from token:", req.user.userType);
      
      // Check if userType exists and is admin
      if (!req.user.userType) {
        console.error("UserType missing in token. Token payload:", req.user);
        return res.status(403).json({ success: false, message: 'User type not found in token. Please login again.' });
      }
      
      if (req.user.userType !== 'admin') {
        return res.status(403).json({ success: false, message: 'Only admin can create campaigns.' });
      }

    const { name, description } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: 'Campaign name is required.' });
    }

    const existingCampaign = await Campaign.findByName(name);
    if (existingCampaign) {
      return res.status(409).json({ success: false, message: 'Campaign with this name already exists.' });
    }

    const campaign = await Campaign.create({
      name,
      description,
      createdBy: req.user.id
    });

    res.status(201).json({ success: true, message: 'Campaign created successfully!', data: campaign });
  } catch (err) {
    console.error('Create campaign error:', err);
    res.status(500).json({ success: false, message: 'Error creating campaign.' });
  }
});

// Update campaign (Admin only)
app.put('/api/campaigns/:id', authenticateToken, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only admin can update campaigns.' });
    }

    const campaign = await Campaign.update(req.params.id, req.body);
    if (!campaign) {
      return res.status(404).json({ success: false, message: 'Campaign not found.' });
    }

    res.json({ success: true, message: 'Campaign updated successfully!', data: campaign });
  } catch (err) {
    console.error('Update campaign error:', err);
    res.status(500).json({ success: false, message: 'Error updating campaign.' });
  }
});

// Delete campaign (Admin only)
app.delete('/api/campaigns/:id', authenticateToken, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only admin can delete campaigns.' });
    }

    const campaign = await Campaign.delete(req.params.id);
    if (!campaign) {
      return res.status(404).json({ success: false, message: 'Campaign not found.' });
    }

    res.json({ success: true, message: 'Campaign deleted successfully!' });
  } catch (err) {
    console.error('Delete campaign error:', err);
    res.status(500).json({ success: false, message: 'Error deleting campaign.' });
  }
});

// Add position to campaign (Admin only)
app.post('/api/campaigns/:id/positions', authenticateToken, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only admin can add positions.' });
    }

    const { positionName } = req.body;
    if (!positionName) {
      return res.status(400).json({ success: false, message: 'Position name is required.' });
    }

    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) {
      return res.status(404).json({ success: false, message: 'Campaign not found.' });
    }

    const position = await Campaign.addPosition(req.params.id, positionName);
    res.status(201).json({ success: true, message: 'Position added to campaign!', data: position });
  } catch (err) {
    console.error('Add position error:', err);
    res.status(500).json({ success: false, message: 'Error adding position.' });
  }
});

// Get positions for a campaign
app.get('/api/campaigns/:id/positions', authenticateToken, async (req, res) => {
  try {
    const positions = await Campaign.getPositions(req.params.id);
    res.json({ success: true, data: positions });
  } catch (err) {
    console.error('Get positions error:', err);
    res.status(500).json({ success: false, message: 'Error fetching positions.' });
  }
});

// Remove position from campaign (Admin only)
app.delete('/api/campaigns/:id/positions/:positionName', authenticateToken, async (req, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only admin can remove positions.' });
    }

    const position = await Campaign.removePosition(req.params.id, req.params.positionName);
    if (!position) {
      return res.status(404).json({ success: false, message: 'Position not found in campaign.' });
    }

    res.json({ success: true, message: 'Position removed from campaign!' });
  } catch (err) {
    console.error('Remove position error:', err);
    res.status(500).json({ success: false, message: 'Error removing position.' });
  }
});

// -------------------------
// Start Server
// -------------------------
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
