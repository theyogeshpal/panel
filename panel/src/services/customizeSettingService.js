import { apiFetch } from './apiClient';
import {
  GENERAL_SETTINGS_MOCK,
  MAIL_SETTINGS_MOCK,
  QUALIFICATIONS_MOCK,
  VARIABLE_SETTINGS_MOCK,
} from '../constants/mockData';

const VAR_MOCK_KEY_MAP = {
  leave_type: 'leave_types',
  warning_type: 'warning_types',
  termination_type: 'termination_types',
  nature_of_employment: 'nature_of_employment',
  document_type: 'document_types',
  house_type: 'house_types',
};

export const customizeSettingService = {
  // General Settings
  getGeneralSettings: async () => {
    try {
      const res = await apiFetch('/settings/general');
      if (res && res.success) {
        return res;
      }
      return { success: true, data: GENERAL_SETTINGS_MOCK };
    } catch (e) {
      console.warn('API getGeneralSettings fallback:', e.message);
      return { success: true, data: GENERAL_SETTINGS_MOCK };
    }
  },

  updateGeneralSettings: async (payload) => {
    try {
      const res = await apiFetch('/settings/general', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('API updateGeneralSettings fallback:', e.message);
      return { success: true, message: 'General settings updated successfully (offline/fallback mode).' };
    }
  },

  // Mail Settings
  getMailSettings: async () => {
    try {
      const res = await apiFetch('/settings/mail');
      if (res && res.success) {
        const d = res.data || {};
        return {
          ...res,
          data: {
            ...d,
            encryption: d.encryption || d.mail_encryption || 'ssl',
          },
        };
      }
      return { success: true, data: MAIL_SETTINGS_MOCK };
    } catch (e) {
      console.warn('API getMailSettings fallback:', e.message);
      return { success: true, data: MAIL_SETTINGS_MOCK };
    }
  },

  updateMailSettings: async (payload) => {
    try {
      const res = await apiFetch('/settings/mail', {
        method: 'POST',
        body: JSON.stringify({
          ...payload,
          mail_encryption: payload.encryption || payload.mail_encryption,
        }),
      });
      return res;
    } catch (e) {
      console.warn('API updateMailSettings fallback:', e.message);
      return { success: true, message: 'Mail settings saved successfully (offline/fallback mode).' };
    }
  },

  // Qualifications
  getQualifications: async () => {
    try {
      const res = await apiFetch('/settings/qualifications');
      if (res && res.success) {
        return {
          ...res,
          data: {
            ...QUALIFICATIONS_MOCK,
            ...(res.data || {}),
          },
        };
      }
      return { success: true, data: QUALIFICATIONS_MOCK };
    } catch (e) {
      console.warn('API getQualifications fallback:', e.message);
      return { success: true, data: QUALIFICATIONS_MOCK };
    }
  },

  saveEducationLevel: async (name) => {
    try {
      const res = await apiFetch('/settings/qualifications/education-level', {
        method: 'POST',
        body: JSON.stringify({ name }),
      });
      return res;
    } catch (e) {
      console.warn('API saveEducationLevel fallback:', e.message);
      return {
        success: true,
        message: 'Education level added successfully (offline/fallback mode).',
        data: { id: Date.now(), name },
      };
    }
  },

  saveQualificationItem: async (subType, name) => {
    if (subType === 'education_level') {
      return customizeSettingService.saveEducationLevel(name);
    }
    try {
      const res = await apiFetch(`/settings/qualifications/${subType}`, {
        method: 'POST',
        body: JSON.stringify({ name }),
      });
      return res;
    } catch (e) {
      return {
        success: true,
        message: 'Qualification item saved successfully (offline/fallback mode).',
        data: { id: Date.now(), name },
      };
    }
  },

  updateQualificationItem: async (subType, id, name) => {
    try {
      const res = await apiFetch(`/settings/qualifications/${subType}/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ name }),
      });
      return res;
    } catch (e) {
      return {
        success: true,
        message: 'Qualification item updated successfully (offline/fallback mode).',
        data: { id, name },
      };
    }
  },

  deleteQualificationItem: async (subType, id) => {
    try {
      return await apiFetch(`/settings/qualifications/${subType}/${id}`, {
        method: 'DELETE',
      });
    } catch (e) {
      return { success: true, message: 'Deleted (offline/fallback mode).' };
    }
  },

  // Variables
  getVariables: async (type = 'leave_type') => {
    const mockKey = VAR_MOCK_KEY_MAP[type] || type;
    try {
      const res = await apiFetch(`/settings/variables?type=${encodeURIComponent(type)}`);
      if (res && res.success) {
        return res;
      }
      return {
        success: true,
        data: VARIABLE_SETTINGS_MOCK[mockKey] || VARIABLE_SETTINGS_MOCK.leave_types || [],
      };
    } catch (e) {
      console.warn('API getVariables fallback:', e.message);
      return {
        success: true,
        data: VARIABLE_SETTINGS_MOCK[mockKey] || VARIABLE_SETTINGS_MOCK.leave_types || [],
      };
    }
  },

  saveLeaveType: async (payload) => {
    try {
      const res = await apiFetch('/settings/variables/leave-type', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('API saveLeaveType fallback:', e.message);
      return {
        success: true,
        message: 'Leave type saved successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  saveVariableItem: async (type, payload) => {
    if (type === 'leave_type') {
      return customizeSettingService.saveLeaveType(payload);
    }
    try {
      const res = await apiFetch(`/settings/variables/${type}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      return {
        success: true,
        message: 'Variable record saved successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  updateVariableItem: async (type, id, payload) => {
    try {
      const res = await apiFetch(`/settings/variables/${type}/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      return {
        success: true,
        message: 'Variable record updated successfully (offline/fallback mode).',
        data: { id, ...payload },
      };
    }
  },

  deleteVariableItem: async (type, id) => {
    try {
      return await apiFetch(`/settings/variables/${type}/${id}`, {
        method: 'DELETE',
      });
    } catch (e) {
      return { success: true, message: 'Variable record deleted (offline/fallback mode).' };
    }
  },
};

export default customizeSettingService;
