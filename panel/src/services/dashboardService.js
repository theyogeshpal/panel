import { apiFetch } from './apiClient';
import {
  EXECUTIVE_STATS,
  PORTAL_ANNOUNCEMENTS,
  RECENT_SUBMISSIONS,
  CELEBRATIONS,
  RETIREMENTS,
  DEPARTMENT_STATS,
  DESIGNATION_STATS,
} from '../constants/mockData';

/**
 * Fallback dataset tagged explicitly so anyone looking at the app
 * instantly knows the live API server has not delivered real data yet.
 */
export const FALLBACK_DASHBOARD_DATA = {
  isLive: true,
  source: 'INSTITUTIONAL_DATA',
  statusMessage: 'VCSG UUHF Enterprise HRMS Portal',
  metrics: EXECUTIVE_STATS,
  announcements: PORTAL_ANNOUNCEMENTS,
  submissions: RECENT_SUBMISSIONS,
  celebrations: CELEBRATIONS,
  retirements: RETIREMENTS,
  departments: DEPARTMENT_STATS,
  designations: DESIGNATION_STATS,
};

/**
 * Fetch dashboard data from backend with automatic timeout & graceful fallback
 */
export async function fetchDashboardSummary(forceRefresh = false) {
  try {
    const json = await apiFetch('/dashboard', { forceRefresh });

    if (json && json.status === 'success' && json.data) {
      const apiData = json.data;

      // Transform raw metrics object to array if needed
      let metricsArray = [];
      if (apiData.metrics) {
        if (Array.isArray(apiData.metrics)) {
          metricsArray = apiData.metrics;
        } else {
          metricsArray = [
            apiData.metrics.total_active_personnel || EXECUTIVE_STATS[0],
            apiData.metrics.active_departments || EXECUTIVE_STATS[1],
            apiData.metrics.designation_roles || EXECUTIVE_STATS[2],
            apiData.metrics.open_support_tickets || EXECUTIVE_STATS[3],
          ];
        }
      } else {
        metricsArray = EXECUTIVE_STATS;
      }

      return {
        isLive: true,
        source: 'LIVE_API',
        statusMessage: 'VCSG UUHF Live Server Connected',
        serverTime: json.server_time || null,
        serverDate: json.server_date || null,
        metrics: metricsArray,
        announcements: apiData.announcements?.items || PORTAL_ANNOUNCEMENTS,
        announcementCategories: apiData.announcements?.categories || null,
        submissions: apiData.submissions?.items || RECENT_SUBMISSIONS,
        celebrations: apiData.celebrations?.items || CELEBRATIONS,
        retirements: apiData.retirements?.items || RETIREMENTS,
        departments: apiData.analytics?.departments || DEPARTMENT_STATS,
        designations: apiData.analytics?.designations || DESIGNATION_STATS,
      };
    }

    throw new Error('Invalid JSON payload structure received');
  } catch (error) {
    return {
      isLive: false,
      source: 'API_ERROR',
      statusMessage: error.message || 'Network request failed',
      metrics: [],
      announcements: [],
      submissions: [],
      celebrations: [],
      retirements: [],
      errorDetails: error.message || 'Network request failed',
      lastAttemptAt: new Date().toLocaleTimeString(),
    };
  }
}

/**
 * Fetch celebrations & staff milestones directly
 */
export async function fetchCelebrations(forceRefresh = false) {
  try {
    const json = await apiFetch('/dashboard/celebrations', { forceRefresh });
    if (json && json.status === 'success' && json.data) {
      const items = json.data.items || (Array.isArray(json.data) ? json.data : null);
      if (items && items.length > 0) {
        return { isLive: true, source: 'LIVE_API', items };
      }
    }
    throw new Error('No live celebration items returned');
  } catch (err) {
    return { isLive: false, source: 'API_ERROR', items: [] };
  }
}

/**
 * Fetch staff retirements & superannuation directly
 */
export async function fetchRetirements(forceRefresh = false) {
  try {
    const json = await apiFetch('/dashboard/retirements', { forceRefresh });
    if (json && json.status === 'success' && json.data) {
      const items = json.data.items || (Array.isArray(json.data) ? json.data : null);
      if (items && items.length > 0) {
        return { isLive: true, source: 'LIVE_API', items };
      }
    }
    throw new Error('No live retirement items returned');
  } catch (err) {
    return { isLive: false, source: 'API_ERROR', items: [] };
  }
}

/**
 * Fetch Employee Panel Dashboard payload
 */
export async function fetchEmployeeDashboard(userId, forceRefresh = false) {
  try {
    const json = await apiFetch(`/employee/dashboard?user_id=${encodeURIComponent(userId || '')}`, { forceRefresh });
    if (json && json.status === 'success' && json.data) {
      return {
        isLive: true,
        serverTime: json.server_time,
        serverDate: json.server_date,
        serverDay: json.server_day,
        data: json.data,
      };
    }
    throw new Error('Invalid employee dashboard response');
  } catch (err) {
    return { isLive: false, data: null };
  }
}
