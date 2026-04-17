import { connectDB } from './mongodb';
import AppConfig from '../models/AppConfig';

/**
 * Simplified Config Service
 * Works with grouped configurations by category
 */

/**
 * Get configuration by category
 * @param {string} category - Configuration category
 * @returns {Promise<object|null>}
 */
export async function getConfigByCategory(category) {
  await connectDB();
  return await AppConfig.getByCategory(category);
}

/**
 * Update configuration by category
 * @param {string} category - Configuration category
 * @param {object} updates - Updates to apply
 * @param {string} lastUpdatedBy - User ID who updated
 * @returns {Promise<object>}
 */
export async function updateConfigByCategory(category, updates, lastUpdatedBy = null) {
  await connectDB();
  return await AppConfig.updateByCategory(category, updates, lastUpdatedBy);
}

/**
 * Get all configurations
 * @returns {Promise<array>}
 */
export async function getAllConfigs() {
  await connectDB();
  const configs = await AppConfig.find({});
  return configs;
}

/**
 * Get public configurations (for mobile app)
 * Only returns non-sensitive, client-side configs
 * @returns {Promise<object>}
 */
export async function getPublicConfigs() {
  await connectDB();
  
  const publicConfigs = {};
  
  // Get Firebase Client (public)
  const firebaseClient = await AppConfig.getByCategory('firebase_client');
  if (firebaseClient) {
    publicConfigs.firebase_client = firebaseClient.firebase_client;
  }
  
  // Get App Settings (public - includes rewarded ad settings)
  const appSettings = await AppConfig.getByCategory('app_settings');
  if (appSettings) {
    publicConfigs.app_settings = appSettings.app_settings;
  }
  
  // Get Ads (public)
  const ads = await AppConfig.getByCategory('ads');
  if (ads) {
    publicConfigs.ads = ads.ads;
  }
  
  return publicConfigs;
}

/**
 * Get specific field from config
 * @param {string} category - Configuration category
 * @param {string} path - Dot-notation path to field (e.g., 'ai_apis.gemini.api_key')
 * @returns {Promise<any>}
 */
export async function getConfigField(category, path) {
  const config = await getConfigByCategory(category);
  if (!config) return null;
  
  const keys = path.split('.');
  let value = config;
  
  for (const key of keys) {
    if (value && typeof value === 'object') {
      value = value[key];
    } else {
      return null;
    }
  }
  
  return value;
}
