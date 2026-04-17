'use client';

import { useState, useEffect, useRef } from 'react';
import { Loader2, Settings, Sparkles, Eye, Flame, Shield, CreditCard, Wallet, MessageSquare, Phone, Megaphone, Cog } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { toast } from 'sonner';
import { cn } from '../../../lib/utils';

// Import all tab components
import AIApisTab from '../../../components/config/AIApisTab';
import VisionTab from '../../../components/config/VisionTab';
import FirebaseClientTab from '../../../components/config/FirebaseClientTab';
import FirebaseAdminTab from '../../../components/config/FirebaseAdminTab';
import PaymentRazorpayTab from '../../../components/config/PaymentRazorpayTab';
import PaymentCashfreeTab from '../../../components/config/PaymentCashfreeTab';
import WhatsAppTab from '../../../components/config/WhatsAppTab';
import PhoneGatewayTab from '../../../components/config/PhoneGatewayTab';
import AdsTab from '../../../components/config/AdsTab';
import AppSettingsTab from '../../../components/config/AppSettingsTab';

export default function ConfigsPage() {
  const { data: session } = useSession();

  // Helper function for authenticated requests
  const makeAuthenticatedRequest = async (url, options = {}) => {
    const defaultOptions = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    const response = await fetch(url, defaultOptions);
    
    if (response.status === 401) {
      throw new Error('Unauthorized');
    }

    return response;
  };

  // State for all config categories
  const [configs, setConfigs] = useState({
    ai_apis: null,
    vision: null,
    firebase_client: null,
    firebase_admin: null,
    payment_razorpay: null,
    payment_cashfree: null,
    whatsapp: null,
    phone_gateway: null,
    ads: null,
    app_settings: null
  });

  const [formData, setFormData] = useState({
    ai_apis: { default_provider: '', gemini: { api_key: '', base_url: '', model: '' }, openai: { api_key: '', base_url: '', model: '' } },
    vision: { api_key: '', base_url: '' },
    firebase_client: { api_key: '', auth_domain: '', project_id: '', storage_bucket: '', messaging_sender_id: '', app_id: '', measurement_id: '' },
    firebase_admin: { project_id: '', client_email: '', private_key: '' },
    payment_razorpay: { test: { key_id: '', key_secret: '' }, production: { key_id: '', key_secret: '' } },
    payment_cashfree: { test: { client_id: '', client_secret: '' }, production: { client_id: '', client_secret: '' } },
    whatsapp: { api_token: '', base_url: '', template_namespace: '', template_name: '', template_language: '' },
    phone_gateway: { api_key: '', api_url: '' },
    ads: { 
      ads_enabled: true,
      app_ads_txt_content: '', 
      ads_txt_content: '', 
      rewarded_ad_cooldown_minutes: 30, 
      rewarded_ad_coins: 10,
      banner_ad_id_test: '',
      banner_ad_id_android: '',
      banner_ad_id_ios: '',
      rewarded_ad_id_test: '',
      rewarded_ad_id_android: '',
      rewarded_ad_id_ios: '',
      rewarded_interstitial_ad_id_test: '',
      rewarded_interstitial_ad_id_android: '',
      rewarded_interstitial_ad_id_ios: '',
      interstitial_ad_id_test: '',
      interstitial_ad_id_android: '',
      interstitial_ad_id_ios: '',
      use_test_ads: false
    },
    app_settings: { 
      min_version_android: '1.0.0', 
      min_version_ios: '1.0.0', 
      force_update_required: false, 
      maintenance_mode: false, 
      maintenance_message: 'The app is currently under maintenance. Please try again later.', 
      update_message: 'A new version of the app is available. Please update to continue.', 
      play_store_url: 'https://play.google.com/store/apps/details?id=com.padhaq.app', 
      app_store_url: 'https://apps.apple.com/app/padhaq/id', 
      daily_quiz_limit: 1,
      available_version_android: '',
      available_version_ios: '',
      bugs_fixed: [],
      improvements: []
    }
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState({});
  const [showPasswords, setShowPasswords] = useState({});
  const [activeTab, setActiveTab] = useState('ai_apis');
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const contentRef = useRef(null);

  // Fetch all configs
  const fetchConfigs = async () => {
    try {
      setLoading(true);
      const response = await makeAuthenticatedRequest('/api/admin/configs');
      const result = await response.json();

      if (result.success) {
        const configsMap = {};
        result.data.forEach(config => {
          configsMap[config.category] = config;
          
          // Populate form data with config values
                 if (config.category === 'ai_apis' && config.ai_apis) {
                   setFormData(prev => ({
                     ...prev,
                     ai_apis: {
                       default_provider: config.ai_apis.default_provider || prev.ai_apis.default_provider || '',
                       gemini: config.ai_apis.gemini || prev.ai_apis.gemini,
                       openai: config.ai_apis.openai || prev.ai_apis.openai
                     }
                   }));
                 } else if (config.category === 'app_settings' && config.app_settings) {
                   setFormData(prev => ({
                     ...prev,
                     app_settings: {
                       ...prev.app_settings,
                       ...config.app_settings,
                       // Ensure bugs_fixed and improvements are arrays
                       bugs_fixed: Array.isArray(config.app_settings.bugs_fixed) 
                         ? config.app_settings.bugs_fixed 
                         : (config.app_settings.bugs_fixed ? [config.app_settings.bugs_fixed] : []),
                       improvements: Array.isArray(config.app_settings.improvements) 
                         ? config.app_settings.improvements 
                         : (config.app_settings.improvements ? [config.app_settings.improvements] : [])
                     }
                   }));
                 } else if (config[config.category]) {
                   setFormData(prev => ({
                     ...prev,
                     [config.category]: config[config.category] || prev[config.category]
                   }));
                 }
        });
        setConfigs(configsMap);
      }
    } catch (error) {
      console.error('Error fetching configs:', error);
      toast.error('Failed to load configurations');
    } finally {
      setLoading(false);
    }
  };

  // Save config by category
  const saveConfig = async (category) => {
    try {
      setSaving(prev => ({ ...prev, [category]: true }));

      const updates = {};
      updates[category] = formData[category];

      const response = await makeAuthenticatedRequest('/api/admin/configs', {
        method: 'POST',
        body: JSON.stringify({ category, updates })
      });

      const result = await response.json();

      if (result.success) {
        toast.success(`${category.replace(/_/g, ' ')} saved successfully`);
        await fetchConfigs(); // Reload to get updated configs
      } else {
        toast.error(result.message || 'Failed to save');
      }
    } catch (error) {
      console.error('Error saving config:', error);
      toast.error('Failed to save configuration');
    } finally {
      setSaving(prev => ({ ...prev, [category]: false }));
    }
  };

  // Update form field
  const updateField = (category, path, value) => {
    setFormData(prev => {
      const newData = { ...prev };
      const keys = path.split('.');
      let current = newData[category];
      
      for (let i = 0; i < keys.length - 1; i++) {
        if (!current[keys[i]]) current[keys[i]] = {};
        current = current[keys[i]];
      }
      
      current[keys[keys.length - 1]] = value;
      return newData;
    });
  };

  // Toggle password visibility
  const togglePasswordVisibility = (key) => {
    setShowPasswords(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Handle scroll to hide/show header
  useEffect(() => {
    const contentElement = contentRef.current;
    if (!contentElement) return;

    const handleScroll = () => {
      const currentScrollY = contentElement.scrollTop;
      
      if (currentScrollY < 10) {
        // Always show header at the top
        setIsHeaderVisible(true);
      } else if (currentScrollY > lastScrollY) {
        // Scrolling down - hide header
        setIsHeaderVisible(false);
      } else {
        // Scrolling up - show header
        setIsHeaderVisible(true);
      }
      
      setLastScrollY(currentScrollY);
    };

    contentElement.addEventListener('scroll', handleScroll, { passive: true });
    return () => contentElement.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  // Effects
  useEffect(() => {
    if (session) {
      fetchConfigs();
    }
  }, [session]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const tabs = [
    { id: 'ai_apis', label: 'AI APIs', icon: Sparkles },
    { id: 'vision', label: 'Vision API', icon: Eye },
    { id: 'firebase_client', label: 'Firebase Client', icon: Flame },
    { id: 'firebase_admin', label: 'Firebase Admin', icon: Shield },
    { id: 'payment_razorpay', label: 'Razorpay', icon: CreditCard },
    { id: 'payment_cashfree', label: 'Cashfree', icon: Wallet },
    { id: 'whatsapp', label: 'WhatsApp', icon: MessageSquare },
    { id: 'phone_gateway', label: 'Phone Gateway', icon: Phone },
    { id: 'ads', label: 'Ads', icon: Megaphone },
    { id: 'app_settings', label: 'App Settings', icon: Cog },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'ai_apis':
        return (
          <AIApisTab
            formData={formData}
            updateField={updateField}
            saveConfig={saveConfig}
            saving={saving}
            showPasswords={showPasswords}
            togglePasswordVisibility={togglePasswordVisibility}
          />
        );
      case 'vision':
        return (
          <VisionTab
            formData={formData}
            updateField={updateField}
            saveConfig={saveConfig}
            saving={saving}
            showPasswords={showPasswords}
            togglePasswordVisibility={togglePasswordVisibility}
          />
        );
      case 'firebase_client':
        return (
          <FirebaseClientTab
            formData={formData}
            updateField={updateField}
            saveConfig={saveConfig}
            saving={saving}
          />
        );
      case 'firebase_admin':
        return (
          <FirebaseAdminTab
            formData={formData}
            updateField={updateField}
            saveConfig={saveConfig}
            saving={saving}
          />
        );
      case 'payment_razorpay':
        return (
          <PaymentRazorpayTab
            formData={formData}
            updateField={updateField}
            saveConfig={saveConfig}
            saving={saving}
            showPasswords={showPasswords}
            togglePasswordVisibility={togglePasswordVisibility}
          />
        );
      case 'payment_cashfree':
        return (
          <PaymentCashfreeTab
            formData={formData}
            updateField={updateField}
            saveConfig={saveConfig}
            saving={saving}
            showPasswords={showPasswords}
            togglePasswordVisibility={togglePasswordVisibility}
          />
        );
      case 'whatsapp':
        return (
          <WhatsAppTab
            formData={formData}
            updateField={updateField}
            saveConfig={saveConfig}
            saving={saving}
            showPasswords={showPasswords}
            togglePasswordVisibility={togglePasswordVisibility}
          />
        );
      case 'phone_gateway':
        return (
          <PhoneGatewayTab
            formData={formData}
            updateField={updateField}
            saveConfig={saveConfig}
            saving={saving}
            showPasswords={showPasswords}
            togglePasswordVisibility={togglePasswordVisibility}
          />
        );
      case 'ads':
        return (
          <AdsTab
            formData={formData}
            updateField={updateField}
            saveConfig={saveConfig}
            saving={saving}
          />
        );
      case 'app_settings':
        return (
          <AppSettingsTab
            formData={formData}
            updateField={updateField}
            saveConfig={saveConfig}
            saving={saving}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="container mx-auto py-6">
      <div 
        className={`mb-6 transition-transform duration-300 ${
          isHeaderVisible ? 'translate-y-0' : '-translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        <h1 className="text-3xl font-bold">Configuration Management</h1>
        <p className="text-muted-foreground">Manage all app configurations in one place</p>
      </div>

      <div className="flex gap-6 h-[calc(100%-5rem)]">
        {/* Sidebar - Sticky */}
        <div className="w-64 flex-shrink-0">
          <div className="sticky top-6 bg-card border rounded-lg p-2">
            <nav className="space-y-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors',
                      activeTab === tab.id
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Content - Scrollable */}
        <div ref={contentRef} className="flex-1 min-w-0 overflow-y-auto pr-2">
          {renderTabContent()}
        </div>
      </div>
    </div>
  );
}
