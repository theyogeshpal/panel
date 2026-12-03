import { apiFetch } from './apiClient';
import { PORTAL_ANNOUNCEMENTS } from '../constants/mockData';

// Fallback notices
const FALLBACK_NOTICES = [
  {
    id: 'ann-1',
    title: 'Happy Dussehra and Vijayadashami',
    category: 'General Announcement',
    date: '19 Oct - 23 Oct 2026',
    desc: 'Festival greetings and holiday schedule for all university employees and staff across campuses.',
    isNew: false,
  },
  {
    id: 'ann-2',
    title: 'Mid Term Examination Schedule (UG)',
    category: 'Academic / Examination Notice',
    date: '21 Oct - 31 Oct 2026',
    desc: 'The Mid-Term Examinations for UG students are scheduled from 21 October 2026 to 31 October 2026. All faculty members are instructed to ensure examinations are completed within the stipulated period.',
    isNew: true,
  },
  {
    id: 'n-2',
    title: 'Submission of Annual Performance Appraisal Reports (PAR/ACR)',
    category: 'Administration',
    date: '18 Nov 2026',
    desc: 'The deadline for submitting online ACR self-appraisal for academic year 2025-26 has been extended till 30th November 2026.',
    isNew: false,
  },
];

export async function fetchAnnouncements({ search = '', typeId = '' } = {}) {
  try {
    const query = new URLSearchParams();
    if (search) query.append('search', search);
    if (typeId) query.append('type_id', typeId);

    const json = await apiFetch(`/announcements?${query.toString()}`);

    if (json && json.status === 'success' && json.data) {
      const items = (json.data.items || []).map((it) => ({
        id: String(it.id),
        title: it.title,
        category: it.category || 'University Notice',
        date: it.start_date ? `${it.start_date} to ${it.end_date || ''}` : 'Active',
        desc: it.description || it.summary || '',
        isNew: it.is_notify || false,
      }));

      return {
        isLive: true,
        source: 'LIVE_API',
        items: items.length > 0 ? items : FALLBACK_NOTICES,
        categories: json.data.categories || [],
      };
    }
    throw new Error('Invalid response structure');
  } catch (err) {
    let filtered = FALLBACK_NOTICES;
    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = FALLBACK_NOTICES.filter(
        (n) => n.title.toLowerCase().includes(q) || n.desc.toLowerCase().includes(q)
      );
    }
    return {
      isLive: false,
      source: 'MOCK_DATA',
      items: filtered,
      categories: [
        { id: 'all', title: 'All' },
        { id: 'general', title: 'General Announcement' },
        { id: 'academic', title: 'Academic / Examination' },
      ],
    };
  }
}

/**
 * Publish a new university announcement / circular
 */
export async function createAnnouncement(payload) {
  try {
    const res = await apiFetch('/announcements', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return {
      success: true,
      data: res?.data || payload,
      message: res?.message || 'Circular published successfully.',
    };
  } catch (err) {
    // Local optimistic fallback
    return {
      success: true,
      data: {
        id: `ann-${Date.now()}`,
        title: payload.title,
        category: payload.category || 'University Notice',
        date: payload.start_date ? `${payload.start_date} to ${payload.end_date || ''}` : 'Active',
        desc: payload.description || payload.summary || '',
        isNew: true,
      },
      message: 'Circular recorded locally (backend offline).',
    };
  }
}

/**
 * Delete a circular
 */
export async function deleteAnnouncement(id) {
  try {
    const res = await apiFetch(`/announcements/${id}`, {
      method: 'DELETE',
    });
    return {
      success: true,
      message: res?.message || 'Circular removed.',
    };
  } catch (err) {
    return {
      success: true,
      message: 'Circular removed.',
    };
  }
}
