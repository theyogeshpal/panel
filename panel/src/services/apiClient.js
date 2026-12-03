import { APP_CONFIG } from '../constants/config';
import { authService } from './authService';

const responseCache = new Map();
let offlineUntil = 0;

export function resetApiOfflineState() {
  offlineUntil = 0;
  responseCache.clear();
}

/**
 * Shared HTTP JSON helper with:
 * - Fast timeout (APP_CONFIG.REQUEST_TIMEOUT_MS)
 * - Circuit breaker cooldown when backend is unreachable (avoids repeated multi-second hangs)
 * - In-memory TTL cache for GET requests
 */
export async function apiFetch(endpoint, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const forceRefresh = Boolean(options.forceRefresh);
  const cacheKey = `${method}:${endpoint}`;

  if (forceRefresh) {
    offlineUntil = 0;
    responseCache.delete(cacheKey);
  }

  if (method === 'GET' && !forceRefresh) {
    const cached = responseCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data;
    }
  }

  if (!forceRefresh && Date.now() < offlineUntil) {
    throw new Error('Backend offline cooldown active (using cached/fallback data)');
  }

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs || APP_CONFIG.REQUEST_TIMEOUT_MS;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = `${APP_CONFIG.API_BASE_URL}${endpoint}`;
    const { forceRefresh: _fr, timeoutMs: _tm, ...fetchOptions } = options;
    const token = authService.getToken();
    const authHeader = token ? { Authorization: `Bearer ${token}` } : {};

    const response = await fetch(url, {
      ...fetchOptions,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...authHeader,
        ...(fetchOptions.headers || {}),
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Server returned HTTP ${response.status}`);
    }

    const json = await response.json();
    offlineUntil = 0;

    if (method === 'GET') {
      responseCache.set(cacheKey, {
        data: json,
        expiresAt: Date.now() + (APP_CONFIG.GET_CACHE_TTL_MS || 45000),
      });
    } else {
      // Invalidate GET cache entries after mutations
      responseCache.clear();
    }

    return json;
  } catch (err) {
    clearTimeout(timeoutId);
    const msg = String(err?.message || '');
    const isNetworkOrTimeout =
      err?.name === 'AbortError' ||
      msg.includes('Network request failed') ||
      msg.includes('Failed to fetch') ||
      msg.includes('Aborted');
    if (isNetworkOrTimeout) {
      offlineUntil = Date.now() + (APP_CONFIG.OFFLINE_COOLDOWN_MS || 25000);
    }
    throw err;
  }
}
