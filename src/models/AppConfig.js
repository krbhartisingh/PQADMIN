import mongoose from 'mongoose';

/**
 * AppConfig Schema - Grouped Configuration Model
 * Stores configurations grouped by category (AI APIs, Vision, Firebase, etc.)
 */
const AppConfigSchema = new mongoose.Schema({
  category: {
    type: String,
    required: true,
    enum: ['ai_apis', 'vision', 'firebase_client', 'firebase_admin', 'payment_razorpay', 'payment_cashfree', 'whatsapp', 'phone_gateway', 'ads', 'app_settings'],
    unique: true
  },
  
  // AI APIs configuration
  ai_apis: {
    default_provider: { 
      type: String, 
      enum: ['openai', 'gemini', ''], 
      default: '' // Empty means no default set
    },
    gemini: {
      api_key: { type: String, default: '' },
      base_url: { type: String, default: '' },
      model: { type: String, default: '' }
    },
    openai: {
      api_key: { type: String, default: '' },
      base_url: { type: String, default: '' },
      model: { type: String, default: '' }
    }
  },

  // Vision API configuration
  vision: {
    api_key: { type: String, default: '' },
    base_url: { type: String, default: '' }
  },

  // Firebase Client Configuration (public - sent to mobile app)
  firebase_client: {
    api_key: { type: String, default: '' },
    auth_domain: { type: String, default: '' },
    project_id: { type: String, default: '' },
    storage_bucket: { type: String, default: '' },
    messaging_sender_id: { type: String, default: '' },
    app_id: { type: String, default: '' },
    measurement_id: { type: String, default: '' }
  },

  // Firebase Admin SDK (server-side only)
  firebase_admin: {
    project_id: { type: String, default: '' },
    client_email: { type: String, default: '' },
    private_key: { type: String, default: '' }
  },

  // Payment: Razorpay (test & production)
  payment_razorpay: {
    test: {
      key_id: { type: String, default: '' },
      key_secret: { type: String, default: '' }
    },
    production: {
      key_id: { type: String, default: '' },
      key_secret: { type: String, default: '' }
    }
  },

  // Payment: Cashfree (test & production)
  payment_cashfree: {
    test: {
      client_id: { type: String, default: '' },
      client_secret: { type: String, default: '' }
    },
    production: {
      client_id: { type: String, default: '' },
      client_secret: { type: String, default: '' }
    }
  },

  // WhatsApp API (AssistX)
  whatsapp: {
    api_token: { type: String, default: '' },
    base_url: { type: String, default: 'https://app.assistx.in/api/send/template' },
    template_namespace: { type: String, default: 'authentication' },
    template_name: { type: String, default: 'authentication' },
    template_language: { type: String, default: 'en' }
  },

  // Phone Gateway
  phone_gateway: {
    api_key: { type: String, default: '' },
    api_url: { type: String, default: '' }
  },

  // Ads Configuration
  ads: {
    ads_enabled: { type: Boolean, default: true }, // Master toggle to enable/disable all ads
    app_ads_txt_content: { type: String, default: '' },
    ads_txt_content: { type: String, default: '' },
    rewarded_ad_cooldown_minutes: { type: Number, default: 1 }, // Cooldown period in minutes between rewarded ad watches
    rewarded_ad_coins: { type: Number, default: 1 }, // Number of coins rewarded per ad watch
    // Ad Unit IDs
    banner_ad_id_test: { type: String, default: '' },
    banner_ad_id_android: { type: String, default: '' },
    banner_ad_id_ios: { type: String, default: '' },
    rewarded_ad_id_test: { type: String, default: '' },
    rewarded_ad_id_android: { type: String, default: '' },
    rewarded_ad_id_ios: { type: String, default: '' },
    rewarded_interstitial_ad_id_test: { type: String, default: '' },
    rewarded_interstitial_ad_id_android: { type: String, default: '' },
    rewarded_interstitial_ad_id_ios: { type: String, default: '' },
    interstitial_ad_id_test: { type: String, default: '' },
    interstitial_ad_id_android: { type: String, default: '' },
    interstitial_ad_id_ios: { type: String, default: '' },
    use_test_ads: { type: Boolean, default: false } // Toggle to use test ads
  },

  // App Settings
  app_settings: {
    min_version_android: { type: String, default: '1.0.0' },
    min_version_ios: { type: String, default: '1.0.0' },
    force_update_required: { type: Boolean, default: false },
    maintenance_mode: { type: Boolean, default: false },
    maintenance_message: { type: String, default: 'The app is currently under maintenance. Please try again later.' },
    update_message: { type: String, default: 'A new version of the app is available. Please update to continue.' },
    play_store_url: { type: String, default: 'https://play.google.com/store/apps/details?id=com.padhaq.app' },
    app_store_url: { type: String, default: 'https://apps.apple.com/app/padhaq/id' },
    daily_quiz_limit: { type: Number, default: 1 }, // Number of quizzes a user can generate per day
    // Version details for update dialog
    available_version_android: { type: String, default: '' }, // Available version on Play Store
    available_version_ios: { type: String, default: '' }, // Available version on App Store
    bugs_fixed: { type: [String], default: [] }, // Array of bugs fixed in new version
    improvements: { type: [String], default: [] } // Array of improvements in new version
  },

  // Metadata
  lastUpdatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
  }, {
  timestamps: true
});

// Static method: Get config by category
AppConfigSchema.statics.getByCategory = async function (category) {
  const config = await this.findOne({ category });
  if (!config) return null;
  return config;
};

// Static method: Update config by category
AppConfigSchema.statics.updateByCategory = async function (category, updates, lastUpdatedBy = null) {
  const config = await this.findOne({ category });

  // Get the actual category data (updates might be wrapped in category key or direct)
  const categoryData = updates[category] || updates;

  if (!config) {
    // Create new config - use findOneAndUpdate with $set to only set what we need
    const updateObj = {
      $set: {
        category,
        [category]: categoryData,
        lastUpdatedBy
      }
    };

    // Unset all other category fields to prevent them from being created
    const allCategories = ['ai_apis', 'vision', 'firebase_client', 'firebase_admin', 'payment_razorpay', 'payment_cashfree', 'whatsapp', 'phone_gateway', 'ads', 'app_settings'];
    const otherCategories = allCategories.filter(cat => cat !== category);
    
    updateObj.$unset = {};
    otherCategories.forEach(cat => {
      updateObj.$unset[cat] = '';
    });

    return await this.findOneAndUpdate(
      { category },
      updateObj,
      { upsert: true, new: true, setDefaultsOnInsert: false }
    );
  }

  // Update existing config - use findOneAndUpdate with $set to only update the category field
  const updateObj = {
    $set: {
      [category]: categoryData,
      lastUpdatedBy
    }
  };

  const updatedConfig = await this.findOneAndUpdate(
    { category },
    updateObj,
    { new: true }
  );

  return updatedConfig;
};

const AppConfig = mongoose.models.AppConfig || mongoose.model('AppConfig', AppConfigSchema);

export default AppConfig;
