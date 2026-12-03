import { apiFetch } from './apiClient';
import { AWARD_DETAILS_MOCK, AWARD_LOOKUPS_MOCK } from '../constants/mockData';

export const awardService = {
  getAwards: async ({ status = 'all', level = 'all', search = '' } = {}) => {
    try {
      const params = new URLSearchParams();
      if (status && status !== 'all') params.append('status', status);
      if (level && level !== 'all') params.append('level', level);
      if (search) params.append('search', search);
      const q = params.toString() ? `?${params.toString()}` : '';
      const res = await apiFetch(`/awards${q}`);
      if (res && (res.success || res.status === 'success')) {
        return { isLive: true, data: res.data || [] };
      }
      throw new Error('Invalid response');
    } catch (e) {
      let items = [...AWARD_DETAILS_MOCK];
      if (status !== 'all') {
        items = items.filter((a) => String(a.status) === String(status));
      }
      if (level !== 'all') {
        items = items.filter(
          (a) => (a.level_of_award || '').toLowerCase() === level.toLowerCase()
        );
      }
      if (search.trim()) {
        const term = search.toLowerCase().trim();
        items = items.filter(
          (a) =>
            a.name_of_the_award?.toLowerCase().includes(term) ||
            a.employee_name?.toLowerCase().includes(term) ||
            a.awarding_body_organization?.toLowerCase().includes(term) ||
            a.category_field_of_award?.toLowerCase().includes(term)
        );
      }
      return { isLive: false, data: items };
    }
  },

  createAward: async (payload) => {
    try {
      const res = await apiFetch('/awards', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return { success: true, isLive: true, data: res.data, message: res.message };
    } catch (e) {
      return {
        success: true,
        isLive: false,
        data: { id: `aw-${Date.now()}`, status: '2', ...payload },
        message: 'Award submission recorded (offline mode).',
      };
    }
  },

  actionAward: async (id, statusCode, comment) => {
    try {
      const res = await apiFetch(`/awards/${id}/action`, {
        method: 'POST',
        body: JSON.stringify({ status: statusCode, comment }),
      });
      return { success: true, isLive: true, message: res.message };
    } catch (e) {
      return {
        success: true,
        isLive: false,
        message: `Award ${String(statusCode) === '1' ? 'approved' : 'rejected'} (offline mode).`,
      };
    }
  },

  deleteAward: async (id) => {
    try {
      await apiFetch(`/awards/${id}`, { method: 'DELETE' });
      return { success: true, isLive: true };
    } catch (e) {
      return { success: true, isLive: false };
    }
  },

  getLookups: async () => {
    try {
      const res = await apiFetch('/awards/lookups');
      if (res && (res.success || res.status === 'success') && res.data) {
        return { isLive: true, data: { ...AWARD_LOOKUPS_MOCK, ...res.data } };
      }
      throw new Error('Invalid response');
    } catch (e) {
      return { isLive: false, data: AWARD_LOOKUPS_MOCK };
    }
  },

  addLookup: async (category, payload) => {
    try {
      const res = await apiFetch(`/awards/lookups/${category}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return { success: true, isLive: true, data: res.data };
    } catch (e) {
      return { success: true, isLive: false, data: { id: String(Date.now()), ...payload } };
    }
  },

  updateLookup: async (category, id, payload) => {
    try {
      const res = await apiFetch(`/awards/lookups/${category}/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      return { success: true, isLive: true, data: res.data, message: res.message };
    } catch (e) {
      return { success: true, isLive: false, data: { id: String(id), ...payload }, message: 'Updated (offline mode).' };
    }
  },
};
