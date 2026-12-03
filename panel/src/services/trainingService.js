import { apiFetch } from './apiClient';
import {
  TRAINING_PROGRAMS_MOCK,
  TRAINING_DETAILS_MOCK,
  TRAINING_LOOKUPS_MOCK,
} from '../constants/mockData';

export const trainingService = {
  // 1. Scheduled Training Programs (training_lists)
  getPrograms: async ({ search = '' } = {}) => {
    try {
      const q = search ? `?search=${encodeURIComponent(search)}` : '';
      const res = await apiFetch(`/training/programs${q}`);
      if (res && (res.success || res.status === 'success')) {
        return { isLive: true, data: res.data || [] };
      }
      throw new Error('Invalid response');
    } catch (e) {
      const term = search.toLowerCase().trim();
      const items = term
        ? TRAINING_PROGRAMS_MOCK.filter(
            (p) =>
              p.training_type?.toLowerCase().includes(term) ||
              p.trainer?.toLowerCase().includes(term) ||
              p.company?.toLowerCase().includes(term) ||
              p.description?.toLowerCase().includes(term)
          )
        : TRAINING_PROGRAMS_MOCK;
      return { isLive: false, data: items };
    }
  },

  createProgram: async (payload) => {
    try {
      const res = await apiFetch('/training/programs', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return { success: true, isLive: true, data: res.data, message: res.message };
    } catch (e) {
      return {
        success: true,
        isLive: false,
        data: { id: `tp-${Date.now()}`, ...payload },
        message: 'Training program scheduled (offline mode).',
      };
    }
  },

  deleteProgram: async (id) => {
    try {
      await apiFetch(`/training/programs/${id}`, { method: 'DELETE' });
      return { success: true, isLive: true };
    } catch (e) {
      return { success: true, isLive: false };
    }
  },

  // 2. Staff Training Nominations & Certificates (traning_details)
  getDetails: async ({ status = 'all', search = '' } = {}) => {
    try {
      const params = new URLSearchParams();
      if (status && status !== 'all') params.append('status', status);
      if (search) params.append('search', search);
      const q = params.toString() ? `?${params.toString()}` : '';
      const res = await apiFetch(`/training/details${q}`);
      if (res && (res.success || res.status === 'success')) {
        return { isLive: true, data: res.data || [] };
      }
      throw new Error('Invalid response');
    } catch (e) {
      let items = [...TRAINING_DETAILS_MOCK];
      if (status !== 'all') {
        items = items.filter((d) => String(d.status) === String(status));
      }
      if (search.trim()) {
        const term = search.toLowerCase().trim();
        items = items.filter(
          (d) =>
            d.name_of_the_traning_program?.toLowerCase().includes(term) ||
            d.employee_name?.toLowerCase().includes(term) ||
            d.organizing_institution_agency?.toLowerCase().includes(term)
        );
      }
      return { isLive: false, data: items };
    }
  },

  createDetail: async (payload) => {
    try {
      const res = await apiFetch('/training/details', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return { success: true, isLive: true, data: res.data, message: res.message };
    } catch (e) {
      return {
        success: true,
        isLive: false,
        data: { id: `td-${Date.now()}`, status: '2', ...payload },
        message: 'Training nomination submitted (offline mode).',
      };
    }
  },

  actionDetail: async (id, statusCode, comment) => {
    try {
      const res = await apiFetch(`/training/details/${id}/action`, {
        method: 'POST',
        body: JSON.stringify({ status: statusCode, comment }),
      });
      return { success: true, isLive: true, message: res.message };
    } catch (e) {
      return {
        success: true,
        isLive: false,
        message: `Training ${String(statusCode) === '1' ? 'approved' : 'rejected'} (offline mode).`,
      };
    }
  },

  deleteDetail: async (id) => {
    try {
      await apiFetch(`/training/details/${id}`, { method: 'DELETE' });
      return { success: true, isLive: true };
    } catch (e) {
      return { success: true, isLive: false };
    }
  },

  // 3. Lookups (Types, Modes, Agencies, Platforms, Trainers)
  getLookups: async () => {
    try {
      const res = await apiFetch('/training/lookups');
      if (res && (res.success || res.status === 'success') && res.data) {
        return { isLive: true, data: { ...TRAINING_LOOKUPS_MOCK, ...res.data } };
      }
      throw new Error('Invalid response');
    } catch (e) {
      return { isLive: false, data: TRAINING_LOOKUPS_MOCK };
    }
  },

  addLookup: async (category, payload) => {
    try {
      const res = await apiFetch(`/training/lookups/${category}`, {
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
      const res = await apiFetch(`/training/lookups/${category}/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      return { success: true, isLive: true, data: res.data, message: res.message };
    } catch (e) {
      return { success: true, isLive: false, data: { id: String(id), ...payload }, message: 'Updated (offline mode).' };
    }
  },
};
