import { connectDB } from '../lib/mongodb.js';

export class WhatsAppService {
  static API_BASE_URL = 'https://app.assistx.in/api';
  /** Set WHATSAPP_AUTH_TOKEN in .env.local */
  static AUTH_TOKEN = process.env.WHATSAPP_AUTH_TOKEN || '';
  
  // Template configurations for different OTP types
  static TEMPLATES = {
    login: {
      namespace: 'authentication',
      name: 'authentication',
      language: {
        code: 'en',
        policy: 'deterministic'
      }
    },
    register: {
      namespace: 'authentication',
      name: 'authentication',
      language: {
        code: 'en',
        policy: 'deterministic'
      }
    },
    setup: {
      namespace: 'authentication',
      name: 'authentication',
      language: {
        code: 'en',
        policy: 'deterministic'
      }
    }
  };

  /**
   * Send OTP via WhatsApp
   * @param {string} phone - Phone number with country code
   * @param {string} otp - OTP code
   * @param {string} type - OTP type (login, register, setup)
   * @param {Object} metadata - Additional metadata
   * @returns {Promise<Object>} - API response
   */
  static async sendOTP(phone, otp, type = 'login', metadata = {}) {
    try {
      // Validate inputs
      if (!phone || !otp) {
        throw new Error('Phone number and OTP are required');
      }

      if (!this.AUTH_TOKEN) {
        throw new Error('WHATSAPP_AUTH_TOKEN is not set in environment (.env.local)');
      }

      if (!this.TEMPLATES[type]) {
        throw new Error(`Invalid OTP type: ${type}. Supported types: ${Object.keys(this.TEMPLATES).join(', ')}`);
      }

      // Format phone number
      const formattedPhone = this.formatPhoneNumber(phone);
      
      // Get template configuration
      const template = this.TEMPLATES[type];
      
      // Prepare the request payload
      const payload = {
        phone: formattedPhone,
        template: {
          ...template,
          components: [
            {
              type: 'body',
              parameters: [
                {
                  type: 'text',
                  text: otp
                }
              ]
            },
            {
              type: 'button',
              sub_type: 'url',
              index: 0,
              parameters: [
                {
                  type: 'text',
                  text: otp
                }
              ]
            }
          ]
        }
      };

      // Make API request
      const response = await fetch(`${this.API_BASE_URL}/send/template`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.AUTH_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(`WhatsApp API error: ${responseData.message || response.statusText}`);
      }

      // Store send attempt in database for tracking
      await this.logOTPSend(phone, otp, type, 'success', responseData, metadata);
      
      return {
        success: true,
        message: 'OTP sent successfully via WhatsApp',
        data: {
          phone: formattedPhone,
          type,
          otp: otp, // Note: In production, you might want to mask this
          timestamp: new Date(),
          whatsappResponse: responseData
        }
      };

    } catch (error) {
      // Log failed attempt
      await this.logOTPSend(phone, otp, type, 'failed', null, { ...metadata, error: error.message });
      
      throw new Error(`Failed to send WhatsApp OTP: ${error.message}`);
    }
  }

  /**
   * Format phone number for WhatsApp API
   * @param {string} phone - Raw phone number
   * @returns {string} - Formatted phone number
   */
  static formatPhoneNumber(phone) {
    // Remove all non-digit characters
    let cleaned = phone.replace(/\D/g, '');
    
    // Add country code if not present
    if (!cleaned.startsWith('91') && cleaned.length === 10) {
      cleaned = '91' + cleaned;
    }
    
    // Format as +91 XXXXXXXXXX
    return `+${cleaned}`;
  }

  /**
   * Log OTP send attempt for tracking and analytics
   * @param {string} phone - Phone number
   * @param {string} otp - OTP code
   * @param {string} type - OTP type
   * @param {string} status - success/failed
   * @param {Object} response - API response
   * @param {Object} metadata - Additional metadata
   */
  static async logOTPSend(phone, otp, type, status, response, metadata = {}) {
    try {
      await connectDB();
      
      // Import here to avoid circular dependencies
      const { Otp } = await import('../models/index.js');
      
      // Create log entry
      const logEntry = {
        phone: this.formatPhoneNumber(phone),
        otp: otp,
        type: type,
        status: status,
        channel: 'whatsapp',
        response: response,
        metadata: {
          ...metadata,
          timestamp: new Date(),
          userAgent: metadata.userAgent || 'WhatsAppService',
          ip: metadata.ip || 'unknown'
        }
      };

      // Store in OTP collection with additional WhatsApp-specific fields
      await Otp.create({
        ...logEntry,
        validFor: 5 * 60 * 1000, // 5 minutes
        attempts: 0,
        isUsed: false
      });

    } catch (error) {
      // Don't throw error here as it's just logging
    }
  }


  /**
   * Get WhatsApp service statistics
   * @returns {Promise<Object>} - Service statistics
   */
  static async getStatistics() {
    try {
      await connectDB();
      const { Otp } = await import('../models/index.js');
      
      const now = new Date();
      const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      const [totalSent, last24HoursSent, last7DaysSent, successRate] = await Promise.all([
        Otp.countDocuments({ channel: 'whatsapp' }),
        Otp.countDocuments({ 
          channel: 'whatsapp', 
          createdAt: { $gte: last24Hours } 
        }),
        Otp.countDocuments({ 
          channel: 'whatsapp', 
          createdAt: { $gte: last7Days } 
        }),
        Otp.aggregate([
          { $match: { channel: 'whatsapp' } },
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 }
            }
          }
        ])
      ]);

      return {
        totalSent,
        last24Hours: last24HoursSent,
        last7Days: last7DaysSent,
        successRate: successRate,
        timestamp: new Date()
      };

    } catch (error) {
      throw error;
    }
  }

}
