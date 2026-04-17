import { User, Wallet, Otp, Transaction, DeletedAccount } from '../models/index.js';

/**
 * Helper function to create wallet with welcome bonus transaction
 * @param {Object} user - User object
 * @param {Object} options - Options for wallet creation
 * @returns {Promise<Wallet>} Created wallet
 */
async function createWalletWithWelcomeBonus(user, options = {}) {
  const { coins = 100, quizCredits = 5 } = options;
  
  // Create wallet
  const wallet = new Wallet({
    userId: user._id,
    coins,
    quizGenerationCredits: quizCredits,
    totalEarned: { coins }, // Track welcome bonus in totalEarned
    totalSpent: { coins: 0 },
    isActive: true
  });
  await wallet.save();

  // Create transaction record for welcome bonus
  const welcomeTransaction = new Transaction({
    userId: user._id,
    type: 'admin_adjustment',
    direction: 'credit',
    amount: {
      coins,
      quizCredits
    },
    description: 'Welcome bonus for new user registration',
    balanceAfter: {
      coins: wallet.coins,
      quizCredits: wallet.quizGenerationCredits
    },
    status: 'completed',
    metadata: {
      source: 'welcome_bonus',
      reason: 'new_user_registration'
    }
  });
  await welcomeTransaction.save();

  return wallet;
}
import { AuthService, OTPService } from '../lib/auth-server.js';
import { connectDB } from '../lib/mongodb.js';

export class AuthServiceAPI {
  // Send OTP for login/register
  static async sendOTP(phone, type = 'login', userData = null) {
    try {
      await connectDB();
      
      const sanitizedPhone = AuthService.sanitizePhone(phone);
      
      if (!AuthService.validatePhone(sanitizedPhone)) {
        throw new Error('Invalid phone number format');
      }

      // Check if phone number is in deleted accounts (for login and register)
      if (type === 'login' || type === 'register') {
        const deletedAccount = await DeletedAccount.findOne({ phoneNumber: sanitizedPhone });
        if (deletedAccount) {
          throw new Error('Your account has been deleted based on your concern.');
        }
      }

      let user = null;
      let userId = null;

      if (type === 'login') {
        // For admin login, user must exist, be active, and be admin
        user = await User.findOne({ 
          phone: sanitizedPhone, 
          accountStatus: 'active',
          phoneVerified: true,
          role: 'admin' // Only allow admin users for admin login
        });
        if (!user) {
          throw new Error('Admin user not found or not verified. Please contact system administrator.');
        }
        userId = user._id;
      } else if (type === 'setup') {
        // For admin setup, create temp user if doesn't exist
        const existingUser = await User.findOne({ phone: sanitizedPhone });
        
        if (existingUser && existingUser.accountStatus === 'active') {
          throw new Error('User already exists and is active.');
        }
        
        if (existingUser && existingUser.accountStatus === 'temp') {
          // Update existing temp user data
          user = existingUser;
          user.name = userData.name;
          user.tempUserExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
          await user.save();
          userId = user._id;
        } else if (!existingUser) {
          // Create new temp user for admin setup
          if (!userData || !userData.name) {
            throw new Error('User data is required for setup');
          }

          // Create temp user (will be converted to admin after OTP verification)
          user = new User({
            name: userData.name.trim(),
            phone: sanitizedPhone,
            password: await AuthService.hashPassword(sanitizedPhone), // Default password as phone
            role: 'user', // Will be changed to admin after verification
            accountStatus: 'temp',
            phoneVerified: false,
            tempUserExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours from creation
          });

          await user.save();
          userId = user._id;
        }
      } else if (type === 'register') {
        // For registration, check if user already exists
        const existingUser = await User.findOne({ phone: sanitizedPhone });
        
        if (existingUser && existingUser.accountStatus === 'active') {
          throw new Error('User already exists and is verified. Please login instead.');
        }
        
        if (existingUser && existingUser.accountStatus === 'temp') {
          // Update existing temp user data
          user = existingUser;
          user.name = userData.name;
          user.tempUserExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
          await user.save();
          userId = user._id;
        } else {
          // Create new temp user
          if (!userData || !userData.name) {
            throw new Error('User data is required for registration');
          }

          // Handle referral if provided
          let referredBy = null;
          if (userData.referralCode) {
            const referrer = await User.findOne({ 
              referralCode: userData.referralCode.toUpperCase(),
              accountStatus: 'active'
            });
            if (referrer) {
              referredBy = referrer._id;
            }
          }

          // Generate unique referral code
          const userReferralCode = AuthService.generateReferralCode(userData.name, sanitizedPhone);

          // Create temp user
          user = new User({
            name: userData.name.trim(),
            phone: sanitizedPhone,
            password: await AuthService.hashPassword(sanitizedPhone), // Default password as phone
            referralCode: userReferralCode,
            referredBy,
            role: 'user',
            accountStatus: 'temp',
            phoneVerified: false
          });

          await user.save();
          userId = user._id;
        }
      }

      // Frontend controls OTP resend timing - no backend validation needed

      // Generate OTP
      const otp = AuthService.generateOTP();
      
      // Store OTP in database
      await OTPService.storeOTP(sanitizedPhone, otp, type, userId);

      // Send OTP via WhatsApp (using your AssistX API)
      await this.sendOTPViaWhatsApp(sanitizedPhone, otp);

      return {
        success: true,
        message: 'OTP sent successfully',
        phone: sanitizedPhone,
        isNewUser: type === 'register'
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  // Verify OTP and activate user account
  static async verifyOTPAndActivate(phone, otp) {
    try {
      await connectDB();

      const sanitizedPhone = AuthService.sanitizePhone(phone);

      // Check if phone number is in deleted accounts
      const deletedAccount = await DeletedAccount.findOne({ phoneNumber: sanitizedPhone });
      if (deletedAccount) {
        throw new Error('Your account has been deleted based on your concern.');
      }

      // Verify OTP
      const otpDoc = await OTPService.verifyOTP(sanitizedPhone, otp, 'register');

      // Find the temp user
      const user = await User.findOne({ 
        phone: sanitizedPhone, 
        accountStatus: 'temp'
      });

      if (!user) {
        throw new Error('Temp user not found. Please start registration again.');
      }

      // Activate the user account
      user.accountStatus = 'active';
      user.phoneVerified = true;
      user.phoneVerifiedAt = new Date();
      user.tempUserExpiresAt = undefined; // Remove expiry since user is now active
      user.stats.lastActive = new Date();

      await user.save();

      // Handle referral bonus if user was referred
      if (user.referredBy) {
        // Increment referrer's total referrals
        await User.findByIdAndUpdate(user.referredBy, {
          $inc: { totalReferrals: 1 }
        });
      }

      // Create wallet for user with welcome bonus transaction
      const wallet = await createWalletWithWelcomeBonus(user, {
        coins: 100,
        quizCredits: user.referredBy ? 7 : 5 // Bonus credits for referred users
      });

      // Generate tokens
      const tokens = AuthService.generateTokens(user);

      return {
        success: true,
        message: 'Registration completed successfully',
        user: {
          id: user._id,
          name: user.name,
          phone: user.phone,
          role: user.role,
          referralCode: user.referralCode
        },
        ...tokens
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  // Legacy register method (kept for backward compatibility)
  static async register(userData) {
    try {
      return await this.verifyOTPAndActivate(userData.phone, userData.otp);
    } catch (error) {
      throw new Error(error.message);
    }
  }

  // Login user with OTP verification
  static async login(loginData) {
    try {
      await connectDB();

      const { phone, otp } = loginData;
      const sanitizedPhone = AuthService.sanitizePhone(phone);

      // Check if phone number is in deleted accounts
      const deletedAccount = await DeletedAccount.findOne({ phoneNumber: sanitizedPhone });
      if (deletedAccount) {
        throw new Error('Your account has been deleted based on your concern.');
      }

      // Verify OTP
      const otpDoc = await OTPService.verifyOTP(sanitizedPhone, otp, 'login');

      // Find user
      const user = await User.findOne({ 
        phone: sanitizedPhone, 
        isActive: true,
        accountStatus: 'active',
        phoneVerified: true
      });
      
      if (!user) {
        throw new Error('User not found or not verified');
      }

      // Update last active
      await User.findByIdAndUpdate(user._id, {
        'stats.lastActive': new Date()
      });

      // Generate tokens
      const tokens = AuthService.generateTokens(user);

      return {
        success: true,
        message: 'Login successful',
        user: {
          id: user._id,
          name: user.name,
          phone: user.phone,
          role: user.role,
          referralCode: user.referralCode
        },
        ...tokens
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  // Refresh token
  static async refreshToken(refreshToken) {
    try {
      const decoded = AuthService.verifyToken(refreshToken);
      
      const user = await User.findById(decoded.userId);
      if (!user || !user.isActive) {
        throw new Error('User not found or inactive');
      }

      const tokens = AuthService.generateTokens(user);
      
      return {
        success: true,
        ...tokens
      };
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  }

  // Get user profile
  static async getProfile(userId) {
    try {
      await connectDB();
      
      const user = await User.findById(userId).select('-password');
      if (!user) {
        throw new Error('User not found');
      }

      const wallet = await Wallet.findOne({ userId });

      return {
        success: true,
        user: {
          ...user.toObject(),
          wallet: wallet || null
        }
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  // Send OTP via WhatsApp using the new WhatsApp service
  static async sendOTPViaWhatsApp(phone, otp, type = 'login', metadata = {}) {
    try {
      // Import the new WhatsApp service
      const { WhatsAppService } = await import('./whatsappService.js');
      
      // Use the new WhatsApp service
      const result = await WhatsAppService.sendOTP(phone, otp, type, metadata);
      
      return result;
    } catch (error) {
      throw new Error(`Failed to send OTP via WhatsApp: ${error.message}`);
    }
  }

  // Admin login (email + password)
  static async adminLogin(email, password) {
    try {
      await connectDB();

      const admin = await User.findOne({ 
        email: email.toLowerCase(), 
        role: 'admin',
        isActive: true 
      });

      if (!admin) {
        throw new Error('Admin not found');
      }

      const isValidPassword = await AuthService.comparePassword(password, admin.password);
      if (!isValidPassword) {
        throw new Error('Invalid credentials');
      }

      const tokens = AuthService.generateTokens(admin);

      return {
        success: true,
        message: 'Admin login successful',
        user: {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          role: admin.role
        },
        ...tokens
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }
} 