/**
 * Authentication Routes
 * Handles user login, OTP verification, and token management
 */

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');

const User = require('../models/User');
const OTPService = require('../services/OTPService');
const AuthService = require('../services/AuthService');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Rate limiting for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: 'Too many authentication attempts, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * @swagger
 * /api/v1/auth/login:
 *   post:
 *     summary: User login
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username:
 *                 type: string
 *               password:
 *                 type: string
 *               deviceInfo:
 *                 type: object
 *     responses:
 *       200:
 *         description: Login successful or OTP required
 *       401:
 *         description: Invalid credentials
 */
router.post('/login', 
  authLimiter,
  [
    body('username').isLength({ min: 3 }).trim(),
    body('password').isLength({ min: 6 }),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { username, password, deviceInfo } = req.body;

      // Find user
      const user = await User.findOne({ where: { username, is_active: true } });
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials'
        });
      }

      // Check password
      const isValidPassword = await bcrypt.compare(password, user.password_hash);
      if (!isValidPassword) {
        // Increment failed login attempts
        await user.increment('failed_login_attempts');
        
        // Lock account after 5 failed attempts
        if (user.failed_login_attempts >= 4) {
          await user.update({
            account_locked_until: new Date(Date.now() + 30 * 60 * 1000) // 30 minutes
          });
        }

        return res.status(401).json({
          success: false,
          message: 'Invalid credentials'
        });
      }

      // Check if account is locked
      if (user.account_locked_until && new Date() < user.account_locked_until) {
        return res.status(423).json({
          success: false,
          message: 'Account temporarily locked. Please try again later.'
        });
      }

      // Check if 2FA is enabled
      if (user.two_factor_enabled) {
        // Generate and send OTP
        const otpResult = await OTPService.generateAndSend(user.mobile_number);
        
        // Create temporary session
        const tempToken = jwt.sign(
          { userId: user.user_id, purpose: 'otp_verification' },
          process.env.JWT_SECRET,
          { expiresIn: '10m' }
        );

        return res.json({
          success: true,
          requiresOtp: true,
          tempToken,
          message: 'OTP sent to registered mobile number'
        });
      }

      // Generate tokens and complete login
      const tokens = await AuthService.generateTokens(user);
      
      // Update user login info
      await user.update({
        last_login: new Date(),
        failed_login_attempts: 0,
        account_locked_until: null
      });

      // Log successful login
      await AuthService.logActivity(user.user_id, 'login', {
        deviceInfo,
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });

      res.json({
        success: true,
        user: {
          user_id: user.user_id,
          username: user.username,
          full_name: user.full_name,
          role: user.role,
          permissions: user.permissions,
          department: user.department,
          depot_location: user.depot_location
        },
        ...tokens
      });

    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

/**
 * @swagger
 * /api/v1/auth/verify-otp:
 *   post:
 *     summary: Verify OTP for 2FA login
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               otp:
 *                 type: string
 *               tempToken:
 *                 type: string
 *     responses:
 *       200:
 *         description: OTP verified successfully
 *       401:
 *         description: Invalid OTP
 */
router.post('/verify-otp',
  authLimiter,
  [
    body('otp').isLength({ min: 6, max: 6 }).isNumeric(),
    body('tempToken').notEmpty(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { otp, tempToken } = req.body;

      // Verify temp token
      const decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
      if (decoded.purpose !== 'otp_verification') {
        return res.status(401).json({
          success: false,
          message: 'Invalid token'
        });
      }

      // Find user
      const user = await User.findByPk(decoded.userId);
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'User not found'
        });
      }

      // Verify OTP
      const isValidOtp = await OTPService.verify(user.mobile_number, otp);
      if (!isValidOtp) {
        return res.status(401).json({
          success: false,
          message: 'Invalid or expired OTP'
        });
      }

      // Generate tokens and complete login
      const tokens = await AuthService.generateTokens(user);
      
      // Update user login info
      await user.update({
        last_login: new Date(),
        failed_login_attempts: 0
      });

      res.json({
        success: true,
        user: {
          user_id: user.user_id,
          username: user.username,
          full_name: user.full_name,
          role: user.role,
          permissions: user.permissions,
          department: user.department,
          depot_location: user.depot_location
        },
        ...tokens
      });

    } catch (error) {
      console.error('OTP verification error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

/**
 * @swagger
 * /api/v1/auth/refresh-token:
 *   post:
 *     summary: Refresh JWT token
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               refreshToken:
 *                 type: string
 *     responses:
 *       200:
 *         description: Token refreshed successfully
 *       401:
 *         description: Invalid refresh token
 */
router.post('/refresh-token', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token required'
      });
    }

    const tokens = await AuthService.refreshTokens(refreshToken);
    
    res.json({
      success: true,
      ...tokens
    });

  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(401).json({
      success: false,
      message: 'Invalid refresh token'
    });
  }
});

/**
 * @swagger
 * /api/v1/auth/logout:
 *   post:
 *     summary: User logout
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logout successful
 */
router.post('/logout', authenticate, async (req, res) => {
  try {
    // Invalidate refresh token
    await AuthService.invalidateRefreshToken(req.user.user_id);
    
    // Log logout activity
    await AuthService.logActivity(req.user.user_id, 'logout', {
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      success: true,
      message: 'Logout successful'
    });

  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /api/v1/auth/validate:
 *   get:
 *     summary: Validate JWT token
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Token is valid
 *       401:
 *         description: Invalid token
 */
router.get('/validate', authenticate, (req, res) => {
  res.json({
    success: true,
    valid: true,
    user: {
      user_id: req.user.user_id,
      username: req.user.username,
      role: req.user.role,
      permissions: req.user.permissions
    }
  });
});

module.exports = router;
