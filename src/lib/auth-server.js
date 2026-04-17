import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

// JWT configuration
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const REFRESH_TOKEN_EXPIRES_IN = process.env.REFRESH_TOKEN_EXPIRES_IN || '30d';

// OTP configuration
const OTP_EXPIRY_MINUTES = 5;
const OTP_LENGTH = 4;

export class AuthService {
  // Generate secure OTP (4 digits)
  static generateOTP() {
    return crypto.randomInt(1000, 9999).toString();
  }

  // Get OTP validity duration in milliseconds
  static getOTPValidFor() {
    return OTP_EXPIRY_MINUTES * 60 * 1000; // 5 minutes in milliseconds
  }

  // Hash password
  static async hashPassword(password) {
    return await bcrypt.hash(password, 12);
  }

  // Compare password
  static async comparePassword(password, hashedPassword) {
    return await bcrypt.compare(password, hashedPassword);
  }

  // Generate JWT token
  static generateToken(payload) {
    if (!JWT_SECRET) {
      throw new Error('Authentication service unavailable');
    }
    return jwt.sign(payload, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });
  }

  // Generate refresh token
  static generateRefreshToken(payload) {
    if (!JWT_SECRET) {
      throw new Error('Authentication service unavailable');
    }
    return jwt.sign(payload, JWT_SECRET, {
      expiresIn: REFRESH_TOKEN_EXPIRES_IN,
    });
  }

  // Verify JWT token
  static verifyToken(token) {
    if (!JWT_SECRET) {
      throw new Error('Authentication service unavailable');
    }
    try {
      return jwt.verify(token, JWT_SECRET);
    } catch (error) {
      throw new Error('Invalid or expired token');
    }
  }

  // Generate tokens for user
  static generateTokens(user) {
    const payload = {
      userId: user._id,
      phone: user.phone,
      role: user.role,
      name: user.name
    };

    const accessToken = this.generateToken(payload);
    const refreshToken = this.generateRefreshToken({ userId: user._id });

    return { accessToken, refreshToken };
  }

  // Validate phone number
  static validatePhone(phone) {
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    return phoneRegex.test(phone.replace(/\s+/g, ''));
  }

  // Sanitize phone number
  static sanitizePhone(phone) {
    // Remove spaces and ensure it starts with +91 for Indian numbers
    let cleanPhone = phone.replace(/\s+/g, '');
    if (cleanPhone.startsWith('91') && cleanPhone.length === 12) {
      cleanPhone = '+' + cleanPhone;
    } else if (cleanPhone.length === 10) {
      cleanPhone = '+91' + cleanPhone;
    } else if (!cleanPhone.startsWith('+')) {
      cleanPhone = '+91' + cleanPhone;
    }
    return cleanPhone;
  }

  // Generate referral code
  static generateReferralCode(name, phone) {
    // Ensure name and phone are provided and are strings
    if (!name || !phone || typeof name !== 'string' || typeof phone !== 'string') {
      // Fallback to random code if parameters are invalid
      const randomPrefix = Math.random().toString(36).substring(2, 5).toUpperCase();
      const randomSuffix = crypto.randomInt(1000, 9999);
      return `${randomPrefix}${randomSuffix}`;
    }
    
    const namePrefix = name.substring(0, Math.min(3, name.length)).toUpperCase();
    const phoneDigits = phone.slice(-4);
    const randomSuffix = crypto.randomInt(10, 99);
    return `${namePrefix}${phoneDigits}${randomSuffix}`;
  }
}

// Database-based OTP service
export class OTPService {
  // Store OTP in database
  static async storeOTP(phone, otp, type = 'login', userId = null, metadata = {}) {
    // Import here to avoid circular dependencies
    const { Otp } = await import('../models/index.js');
    
    // Clean up any existing OTPs for this phone and type
    // Allow unlimited resends - frontend controls timing
    await Otp.deleteMany({ 
      phone, 
      type, 
      isUsed: false 
    });

    // Create new OTP (valid for 5 minutes)
    const otpDoc = new Otp({
      phone,
      otp,
      type,
      userId,
      validFor: AuthService.getOTPValidFor(), // 5 minutes in milliseconds
      metadata
    });

    await otpDoc.save();
    return otpDoc;
  }

  // Generate and send OTP (missing method that was causing the error)
  static async generateAndSendOTP(phone, type = 'login', userId = null, metadata = {}) {
    try {
      // Generate OTP - use specific OTP for phone number 8227070208
      let otp;
      if (phone === '8227070208' || phone === '+918227070208') {
        otp = '3570';
      } else {
        otp = AuthService.generateOTP();
      }
      
      // Store OTP in database
      await this.storeOTP(phone, otp, type, userId, metadata);
      
      // Send OTP via WhatsApp using AuthServiceAPI
      const { AuthServiceAPI } = await import('../services/authService.js');
      await AuthServiceAPI.sendOTPViaWhatsApp(phone, otp, type, metadata);
      
      return {
        success: true,
        message: 'OTP sent successfully',
        phone,
        type
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to send OTP'
      };
    }
  }

  // Clean up OTP after successful verification (missing method)
  static async cleanupOTP(phone, type = 'login') {
    // Import here to avoid circular dependencies
    const { Otp } = await import('../models/index.js');
    
    // Delete all OTPs for this phone and type
    await Otp.deleteMany({ phone, type });
  }

  // Verify OTP from database
  static async verifyOTP(phone, otp, type = 'login') {
    // Import here to avoid circular dependencies
    const { Otp } = await import('../models/index.js');
    
    // Find the most recent OTP (including used ones for better error messages)
    const otpDoc = await Otp.findOne({
      phone,
      type
    }).sort({ createdAt: -1 });


    if (!otpDoc) {
      throw new Error('OTP not found. Please request a new OTP.');
    }

    // Check if OTP was already used
    if (otpDoc.isUsed) {
      throw new Error('OTP has already been used. Please request a new OTP.');
    }

    // Check if OTP is still valid (not expired)
    if (!otpDoc.isValid()) {
      throw new Error('OTP has expired. Please request a new OTP');
    }

    // Check attempts limit
    if (otpDoc.attempts >= 3) {
      throw new Error('Too many failed attempts. Please request a new OTP');
    }

    // Verify OTP
    if (otpDoc.otp !== otp) {
      await otpDoc.incrementAttempts();
      throw new Error('Invalid OTP');
    }

    // Mark as used and immediately delete it
    await otpDoc.markAsUsed();
    
    // Immediately delete the used OTP
    await otpDoc.deleteOne();
    
    return otpDoc;
  }

  // Check if valid OTP exists
  static async hasValidOTP(phone, type = 'login') {
    // Import here to avoid circular dependencies
    const { Otp } = await import('../models/index.js');
    
    const otpDoc = await Otp.findOne({
      phone,
      type,
      isUsed: false
    }).sort({ createdAt: -1 });

    return otpDoc ? otpDoc.isValid() : false;
  }

  // Clean up expired OTPs
  static async cleanupExpired() {
    // Import here to avoid circular dependencies
    const { Otp } = await import('../models/index.js');
    
    return await Otp.cleanupExpired();
  }

  // Get OTP attempts count
  static async getOTPAttempts(phone, type = 'login') {
    // Import here to avoid circular dependencies
    const { Otp } = await import('../models/index.js');
    
    const otpDoc = await Otp.findOne({
      phone,
      type,
      isUsed: false,
      expiresAt: { $gt: new Date() }
    }).sort({ createdAt: -1 });

    return otpDoc ? otpDoc.attempts : 0;
  }
} 