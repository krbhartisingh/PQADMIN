import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/mongodb';
import { getConfigByCategory } from '../../../../lib/configService';

// Force dynamic rendering - no caching
export const dynamic = 'force-dynamic';
export const revalidate = 0;

/**
 * GET /api/config/app-status
 * Public endpoint (no auth required) to check app status, version requirements, and maintenance mode
 * Called on app startup to determine if app should show maintenance or update screen
 * Force dynamic - always fetches fresh data from database
 */
export async function GET(request) {
  try {
    await connectDB();

    // Get app settings config
    const appConfig = await getConfigByCategory('app_settings');

    if (!appConfig || !appConfig.app_settings) {
      // No config found - allow app to continue (default behavior)
      return NextResponse.json({
        success: true,
        data: {
          maintenance_mode: false,
          force_update_required: false,
          min_version_android: '1.0.0',
          min_version_ios: '1.0.0',
          maintenance_message: '',
          update_message: '',
          play_store_url: '',
          app_store_url: '',
          daily_quiz_limit: 1
        }
      });
    }

    const settings = appConfig.app_settings;

    // Get ads config for rewarded ad settings
    const adsConfig = await getConfigByCategory('ads');
    const adsSettings = adsConfig?.ads || {};

    // Return app status
    return NextResponse.json({
      success: true,
      data: {
        maintenance_mode: settings.maintenance_mode || false,
        force_update_required: settings.force_update_required || false,
        min_version_android: settings.min_version_android || '1.0.0',
        min_version_ios: settings.min_version_ios || '1.0.0',
        maintenance_message: settings.maintenance_message || 'The app is currently under maintenance. Please try again later.',
        update_message: settings.update_message || 'A new version of the app is available. Please update to continue.',
        play_store_url: settings.play_store_url || 'https://play.google.com/store/apps/details?id=com.padhaq.app',
        app_store_url: settings.app_store_url || 'https://apps.apple.com/app/padhaq/id',
        daily_quiz_limit: settings.daily_quiz_limit || 5,
        // Ads settings
        ads_enabled: adsSettings.ads_enabled !== undefined ? adsSettings.ads_enabled : true,
        rewarded_ad_cooldown_minutes: adsSettings.rewarded_ad_cooldown_minutes || 1,
        rewarded_ad_coins: adsSettings.rewarded_ad_coins || 1,
        use_test_ads: adsSettings.use_test_ads || false,
        banner_ad_id_test: adsSettings.banner_ad_id_test || '',
        banner_ad_id_android: adsSettings.banner_ad_id_android || '',
        banner_ad_id_ios: adsSettings.banner_ad_id_ios || '',
        rewarded_ad_id_test: adsSettings.rewarded_ad_id_test || '',
        rewarded_ad_id_android: adsSettings.rewarded_ad_id_android || '',
        rewarded_ad_id_ios: adsSettings.rewarded_ad_id_ios || '',
        rewarded_interstitial_ad_id_test: adsSettings.rewarded_interstitial_ad_id_test || '',
        rewarded_interstitial_ad_id_android: adsSettings.rewarded_interstitial_ad_id_android || '',
        rewarded_interstitial_ad_id_ios: adsSettings.rewarded_interstitial_ad_id_ios || '',
        interstitial_ad_id_test: adsSettings.interstitial_ad_id_test || '',
        interstitial_ad_id_android: adsSettings.interstitial_ad_id_android || '',
        interstitial_ad_id_ios: adsSettings.interstitial_ad_id_ios || '',
        // Version details for update dialog
        available_version_android: settings.available_version_android || '',
        available_version_ios: settings.available_version_ios || '',
        bugs_fixed: Array.isArray(settings.bugs_fixed) ? settings.bugs_fixed : (settings.bugs_fixed ? [settings.bugs_fixed] : []),
        improvements: Array.isArray(settings.improvements) ? settings.improvements : (settings.improvements ? [settings.improvements] : [])
      }
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });

  } catch (error) {
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to fetch app status',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    );
  }
}

