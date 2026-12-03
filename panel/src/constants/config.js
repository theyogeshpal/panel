// VCSG UUHF HRMS Application Configuration

export const APP_CONFIG = {
  // Live server production backend URL
  API_BASE_URL: 'https://hrms.vcsguuhf.ac.in/api/v1',
  PRODUCTION_API_URL: 'https://hrms.vcsguuhf.ac.in/api/v1',
  
  // Fast timeout (5000ms) for reliable live network response
  REQUEST_TIMEOUT_MS: 5000,
  OFFLINE_COOLDOWN_MS: 15000,
  GET_CACHE_TTL_MS: 30000,

  // App Metadata
  APP_NAME: 'UUHF HRMS Mobile',
  VERSION: 'v2.4.0',
};
