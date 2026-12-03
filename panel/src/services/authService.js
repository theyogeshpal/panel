import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';
import { APP_CONFIG } from '../constants/config';

// In-memory fallback & cache
let currentSession = {
  token: null,
  user: null,
  isInitialized: false,
};

const subscribers = new Set();
const MEMORY_STORAGE = new Map();
const STORAGE_KEY = 'uuhf_hrms_jwt_session_v3';

function notifySubscribers() {
  subscribers.forEach((callback) => {
    try {
      callback(currentSession);
    } catch (e) {
      console.warn('Auth subscriber error:', e);
    }
  });
}

// Universal Multi-Engine Safe Storage
// Safely supports:
// 1. AsyncStorage (wrapped to prevent "Native module is null" crashes in unlinked environments)
// 2. Web LocalStorage (for web browser usage)
// 3. Expo FileSystem Legacy & Modern (persists JSON file to device filesystem on iOS/Android)
// 4. In-Memory fallback (runtime RAM cache)
const SafeStorage = {
  async getItem(key) {
    // 1. AsyncStorage
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      if (AsyncStorage && typeof AsyncStorage.getItem === 'function') {
        const val = await AsyncStorage.getItem(key);
        if (val) return val;
      }
    } catch (_) {}

    // 2. Web LocalStorage
    try {
      if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
        const val = globalThis.localStorage.getItem(key);
        if (val) return val;
      }
    } catch (_) {}

    // 3. Expo FileSystem
    try {
      let docDir = null;
      let readFn = null;
      let infoFn = null;

      try {
        const LegacyFS = require('expo-file-system/legacy');
        docDir = LegacyFS.documentDirectory;
        readFn = LegacyFS.readAsStringAsync;
        infoFn = LegacyFS.getInfoAsync;
      } catch (_) {
        try {
          const ModernFS = require('expo-file-system');
          docDir = ModernFS.documentDirectory;
          readFn = ModernFS.readAsStringAsync;
          infoFn = ModernFS.getInfoAsync;
        } catch (_) {}
      }

      if (docDir && readFn && infoFn) {
        const fileUri = `${docDir}${key}.json`;
        const info = await infoFn(fileUri);
        if (info && info.exists) {
          const content = await readFn(fileUri);
          if (content) return content;
        }
      }
    } catch (_) {}

    // 4. In-memory fallback
    return MEMORY_STORAGE.get(key) || null;
  },

  async setItem(key, value) {
    MEMORY_STORAGE.set(key, value);

    // 1. AsyncStorage
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      if (AsyncStorage && typeof AsyncStorage.setItem === 'function') {
        await AsyncStorage.setItem(key, value);
      }
    } catch (_) {}

    // 2. Web LocalStorage
    try {
      if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
        globalThis.localStorage.setItem(key, value);
      }
    } catch (_) {}

    // 3. Expo FileSystem
    try {
      let docDir = null;
      let writeFn = null;

      try {
        const LegacyFS = require('expo-file-system/legacy');
        docDir = LegacyFS.documentDirectory;
        writeFn = LegacyFS.writeAsStringAsync;
      } catch (_) {
        try {
          const ModernFS = require('expo-file-system');
          docDir = ModernFS.documentDirectory;
          writeFn = ModernFS.writeAsStringAsync;
        } catch (_) {}
      }

      if (docDir && writeFn) {
        const fileUri = `${docDir}${key}.json`;
        await writeFn(fileUri, value);
      }
    } catch (_) {}
  },

  async removeItem(key) {
    MEMORY_STORAGE.delete(key);

    // 1. AsyncStorage
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      if (AsyncStorage && typeof AsyncStorage.removeItem === 'function') {
        await AsyncStorage.removeItem(key);
      }
    } catch (_) {}

    // 2. Web LocalStorage
    try {
      if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
        globalThis.localStorage.removeItem(key);
      }
    } catch (_) {}

    // 3. Expo FileSystem
    try {
      let docDir = null;
      let deleteFn = null;
      let infoFn = null;

      try {
        const LegacyFS = require('expo-file-system/legacy');
        docDir = LegacyFS.documentDirectory;
        deleteFn = LegacyFS.deleteAsync;
        infoFn = LegacyFS.getInfoAsync;
      } catch (_) {
        try {
          const ModernFS = require('expo-file-system');
          docDir = ModernFS.documentDirectory;
          deleteFn = ModernFS.deleteAsync;
          infoFn = ModernFS.getInfoAsync;
        } catch (_) {}
      }

      if (docDir && deleteFn && infoFn) {
        const fileUri = `${docDir}${key}.json`;
        const info = await infoFn(fileUri);
        if (info && info.exists) {
          await deleteFn(fileUri, { idempotent: true });
        }
      }
    } catch (_) {}
  },
};

/**
 * Safely decodes standard JWT payload to check claims & expiration
 * @param {string} token
 * @returns {object|null}
 */
export function decodeJwt(token) {
  if (!token || typeof token !== 'string') return null;

  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');

    let jsonString = '';
    if (typeof globalThis !== 'undefined' && typeof globalThis.atob === 'function') {
      jsonString = decodeURIComponent(
        globalThis.atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
    } else {
      // Fallback for native runtime environments without atob
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
      let str = base64.replace(/=+$/, '');
      let output = '';
      for (let bc = 0, bs = 0, buffer, i = 0; (buffer = str.charAt(i++)); ~buffer && ((bs = bc % 4 ? bs * 64 + buffer : buffer), bc++ % 4) ? (output += String.fromCharCode(255 & (bs >> ((-2 * bc) & 6)))) : 0) {
        buffer = chars.indexOf(buffer);
      }
      jsonString = output;
    }

    return JSON.parse(jsonString);
  } catch (err) {
    return null;
  }
}

/**
 * Checks if a JWT token has expired
 * @param {string} token
 * @returns {boolean} true if expired, false if valid
 */
export function isTokenExpired(token) {
  const decoded = decodeJwt(token);
  if (!decoded || !decoded.exp) return false;
  const currentTime = Math.floor(Date.now() / 1000);
  return decoded.exp < currentTime;
}

/**
 * Creates client-side mock JWT for development/offline mode
 */
function createMockJwt(userId, username, roleId) {
  const header = { typ: 'JWT', alg: 'HS256' };
  const payload = {
    iss: 'UUHF_HRMS_OFFLINE',
    sub: userId,
    username,
    role_id: roleId,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (30 * 24 * 60 * 60), // 30 days
  };

  const toB64 = (obj) => {
    const str = JSON.stringify(obj);
    if (typeof globalThis !== 'undefined' && typeof globalThis.btoa === 'function') {
      return globalThis.btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    return Buffer.from(str).toString('base64url');
  };

  return `${toB64(header)}.${toB64(payload)}.mock_offline_signature_${Date.now()}`;
}

export const authService = {
  /**
   * Subscribe to auth state changes
   * @param {Function} callback (session) => void
   * @returns {Function} unsubscribe function
   */
  subscribe(callback) {
    subscribers.add(callback);
    return () => subscribers.delete(callback);
  },

  /**
   * Initialize session from SafeStorage on app launch
   */
  async init() {
    if (currentSession.isInitialized) return currentSession;

    try {
      const stored = await SafeStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.token && parsed?.user) {
          // Verify JWT has not expired
          if (isTokenExpired(parsed.token)) {
            console.log('Stored JWT has expired. Clearing session.');
            await SafeStorage.removeItem(STORAGE_KEY);
          } else {
            currentSession = {
              token: parsed.token,
              user: parsed.user,
              isInitialized: true,
            };
            notifySubscribers();
            return currentSession;
          }
        }
      }
    } catch (e) {
      console.warn('Failed to restore auth session:', e);
    }

    currentSession.isInitialized = true;
    notifySubscribers();
    return currentSession;
  },

  /**
   * Login user with credentials and store JWT in SafeStorage
   */
  async login(username, password) {
    const cleanUser = String(username || '').trim();
    const cleanPass = String(password || '').trim();

    if (!cleanUser || !cleanPass) {
      return { success: false, message: 'Please enter both username and password.' };
    }

    // 1. Instant Dummy / Dev Admin Credentials (bypasses network/404/native module issues)
    const isDummyUser =
      cleanUser.toLowerCase() === 'admin' ||
      cleanUser.toLowerCase() === 'admin@uuhf.ac.in';
    const isDummyPass =
      cleanPass === 'admin' ||
      cleanPass === 'Uuhf@2026' ||
      cleanPass === '123456' ||
      cleanPass === 'admin123';

    if (isDummyUser && isDummyPass) {
      const mockAdminUser = {
        id: 1,
        username: 'admin',
        name: 'System Administrator',
        email: 'admin@uuhf.ac.in',
        role_id: 1,
        role_title: 'Super Admin',
        college_id: null,
        profile_photo: null,
        last_login: new Date().toISOString(),
      };

      const mockJwtToken = createMockJwt(mockAdminUser.id, mockAdminUser.username, mockAdminUser.role_id);

      const sessionData = {
        token: mockJwtToken,
        user: mockAdminUser,
        savedAt: Date.now(),
      };

      currentSession = {
        ...sessionData,
        isInitialized: true,
      };

      // Persist to SafeStorage so login stays
      await SafeStorage.setItem(STORAGE_KEY, JSON.stringify(sessionData));
      notifySubscribers();

      return {
        success: true,
        user: mockAdminUser,
        token: sessionData.token,
        isDummy: true,
      };
    }

    // 1b. Instant Dummy / Dev Employee Credentials (triggers OTP step with 123456)
    const isDummyEmpUser =
      cleanUser.toLowerCase() === 'employee' ||
      cleanUser.toLowerCase() === 'employee@uuhf.ac.in';
    const isDummyEmpPass =
      cleanPass === 'Emp@2026' ||
      cleanPass === 'employee' ||
      cleanPass === '123456';

    if (isDummyEmpUser && isDummyEmpPass) {
      return {
        success: true,
        requiresOtp: true,
        userId: 126,
        maskedEmail: 'em***@uuhf.ac.in',
        message: 'Dummy OTP sent to your email. Use 123456 to verify.',
      };
    }

    // 2. Attempt remote / local backend API
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), APP_CONFIG.REQUEST_TIMEOUT_MS * 2);

      const response = await fetch(`${APP_CONFIG.API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username: cleanUser, password: cleanPass }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const json = await response.json();

      if (response.ok && json.success) {
        if (json.requires_otp) {
          return {
            success: true,
            requiresOtp: true,
            userId: json.user_id,
            maskedEmail: json.masked_email,
            message: json.message || 'Verification code sent to your email.',
          };
        }

        const sessionData = {
          token: json.token,
          user: json.user,
          savedAt: Date.now(),
        };

        currentSession = {
          ...sessionData,
          isInitialized: true,
        };

        // Persist securely to SafeStorage
        await SafeStorage.setItem(STORAGE_KEY, JSON.stringify(sessionData));
        notifySubscribers();

        return { success: true, user: json.user, token: json.token };
      } else {
        return {
          success: false,
          message: json.message || 'Login failed. Please verify your credentials.',
        };
      }
    } catch (err) {
      // 3. Fallback when network or remote API is unreachable
      if (cleanUser.toLowerCase() === 'admin') {
        if (cleanPass === 'Uuhf@2026' || cleanPass === 'admin') {
          const mockAdminUser = {
            id: 1,
            username: 'admin',
            name: 'System Administrator',
            email: 'admin@uuhf.ac.in',
            role_id: 1,
            role_title: 'Super Admin',
            college_id: null,
            profile_photo: null,
            last_login: new Date().toISOString(),
          };

          const mockJwtToken = createMockJwt(mockAdminUser.id, mockAdminUser.username, mockAdminUser.role_id);

          const sessionData = {
            token: mockJwtToken,
            user: mockAdminUser,
            savedAt: Date.now(),
          };

          currentSession = {
            ...sessionData,
            isInitialized: true,
          };

          await SafeStorage.setItem(STORAGE_KEY, JSON.stringify(sessionData));
          notifySubscribers();

          return {
            success: true,
            user: mockAdminUser,
            token: sessionData.token,
            isOfflineFallback: true,
          };
        } else {
          return {
            success: false,
            message: 'Invalid password. Please check your admin credentials.',
          };
        }
      }

      return {
        success: false,
        message: 'Could not connect to server. Check your network or credentials.',
      };
    }
  },

  /**
   * Verify 6-digit Employee OTP and persist JWT session
   */
  async verifyOtp(userId, otp) {
    const cleanOtp = String(otp || '').trim();
    if (Number(userId) === 126 && cleanOtp === '123456') {
      const mockEmpUser = {
        id: 126,
        username: 'employee',
        name: 'Dr. Test Employee',
        email: 'employee@uuhf.ac.in',
        role_id: 2,
        role_title: 'Employee',
        college_id: 1,
        profile_photo: null,
        last_login: new Date().toISOString(),
      };
      const mockJwtToken = createMockJwt(mockEmpUser.id, mockEmpUser.username, mockEmpUser.role_id);
      const sessionData = { token: mockJwtToken, user: mockEmpUser, savedAt: Date.now() };
      currentSession = { ...sessionData, isInitialized: true };
      await SafeStorage.setItem(STORAGE_KEY, JSON.stringify(sessionData));
      notifySubscribers();
      return { success: true, user: mockEmpUser, token: mockJwtToken, isDummy: true };
    }

    try {
      const response = await fetch(`${APP_CONFIG.API_BASE_URL}/auth/verify-otp`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ user_id: userId, otp: String(otp || '').trim() }),
      });

      const json = await response.json();
      if (response.ok && json.success) {
        const sessionData = {
          token: json.token,
          user: json.user,
          savedAt: Date.now(),
        };

        currentSession = {
          ...sessionData,
          isInitialized: true,
        };

        await SafeStorage.setItem(STORAGE_KEY, JSON.stringify(sessionData));
        notifySubscribers();

        return { success: true, user: json.user, token: json.token };
      }

      return {
        success: false,
        message: json.message || 'Invalid verification code.',
      };
    } catch (err) {
      return {
        success: false,
        message: 'Could not connect to server to verify OTP.',
      };
    }
  },

  /**
   * Resend 6-digit Employee OTP
   */
  async resendOtp(userId) {
    try {
      const response = await fetch(`${APP_CONFIG.API_BASE_URL}/auth/resend-otp`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ user_id: userId }),
      });

      const json = await response.json();
      return {
        success: Boolean(response.ok && json.success),
        maskedEmail: json.masked_email,
        message: json.message || (response.ok ? 'OTP resent.' : 'Failed to resend OTP.'),
      };
    } catch (err) {
      return {
        success: false,
        message: 'Could not connect to server to resend OTP.',
      };
    }
  },

  /**
   * Logout current admin user and remove JWT from SafeStorage
   */
  async logout() {
    try {
      if (currentSession.token) {
        fetch(`${APP_CONFIG.API_BASE_URL}/auth/logout`, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            Authorization: `Bearer ${currentSession.token}`,
          },
        }).catch(() => {});
      }
    } catch (_) {}

    currentSession = {
      token: null,
      user: null,
      isInitialized: true,
    };

    // Remove from SafeStorage
    try {
      await SafeStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.warn('Error removing SafeStorage session:', e);
    }

    notifySubscribers();
    return { success: true };
  },

  /**
   * Get current auth token
   */
  getToken() {
    return currentSession.token;
  },

  /**
   * Get current user
   */
  getUser() {
    return currentSession.user;
  },

  /**
   * Check if authenticated
   */
  isAuthenticated() {
    if (!currentSession.token || !currentSession.user) return false;
    return !isTokenExpired(currentSession.token);
  },

  /**
   * Check if admin
   */
  isAdmin() {
    const roleId = Number(currentSession.user?.role_id);
    return roleId === 1 || roleId === 3;
  },

  /**
   * Get current session snapshot
   */
  getSession() {
    return currentSession;
  },
};

export default authService;
