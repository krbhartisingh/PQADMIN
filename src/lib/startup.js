import { CleanupService } from './cleanup.js';

// Initialize cleanup service on app startup
export function initializeApp() {
  try {
    // Start cleanup service
    CleanupService.scheduleCleanup();
  } catch (error) {
    console.error('App initialization failed:', error);
  }
}

// Auto-initialize if this is the main module
if (typeof window === 'undefined') {
  initializeApp();
}
