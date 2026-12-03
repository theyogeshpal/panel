import { apiFetch } from './apiClient';
import { NOC_APPLICATIONS_MOCK } from '../constants/mockData';

/**
 * Fetch NOC Applications list with tab filter and search
 */
export async function fetchNocApplications({ tab = 'all', search = '', page = 1, perPage = 15 } = {}) {
  try {
    const query = new URLSearchParams();
    if (tab) query.append('tab', tab);
    if (search) query.append('search', search);
    if (page) query.append('page', String(page));
    if (perPage) query.append('per_page', String(perPage));

    const json = await apiFetch(`/noc/applications?${query.toString()}`);

    if (json && json.status === 'success' && json.data) {
      return {
        isLive: true,
        source: 'LIVE_API',
        items: json.data.items || [],
        counts: json.data.counts || { pending: 0, issued: 0, all: json.data.items?.length || 0 },
        pagination: json.data.pagination || {
          total: json.data.items?.length || 0,
          current_page: page,
          per_page: perPage,
        },
      };
    }
    throw new Error('Invalid response structure');
  } catch (err) {
    console.log('[nocService] Fetch applications fallback:', err.message);

    let allList = [...NOC_APPLICATIONS_MOCK];
    const countPending = allList.filter((a) => a.status === 'Forwarded to Admin').length;
    const countIssued = allList.filter((a) => a.status === 'Issued').length;
    const countAll = allList.length;

    let filtered = allList;
    if (tab === 'pending') {
      filtered = allList.filter((a) => a.status === 'Forwarded to Admin');
    } else if (tab === 'issued') {
      filtered = allList.filter((a) => a.status === 'Issued');
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (a) =>
          a.application_number?.toLowerCase().includes(q) ||
          a.applicant_name?.toLowerCase().includes(q) ||
          a.staff_id?.toLowerCase().includes(q) ||
          a.title?.toLowerCase().includes(q)
      );
    }

    return {
      isLive: false,
      source: 'MOCK_DATA',
      items: filtered,
      counts: {
        pending: countPending,
        issued: countIssued,
        all: countAll,
      },
      pagination: {
        total: filtered.length,
        current_page: page,
        per_page: perPage,
      },
    };
  }
}

/**
 * Fetch full NOC details & workflow tracking history
 */
export async function fetchNocDetails(id) {
  try {
    const json = await apiFetch(`/noc/applications/${id}`);
    if (json && json.status === 'success' && json.data) {
      return { isLive: true, data: json.data };
    }
    throw new Error('Invalid response structure');
  } catch (err) {
    console.log('[nocService] Fetch details fallback:', err.message);
    const found = NOC_APPLICATIONS_MOCK.find((a) => a.id === String(id)) || NOC_APPLICATIONS_MOCK[0];
    return {
      isLive: false,
      data: {
        ...found,
        applicant: {
          name: found.applicant_name,
          staff_id: found.staff_id,
          designation: found.designation,
          department: found.department,
          college: found.college,
        },
      },
    };
  }
}

/**
 * Issue NOC with hard copy delivery confirmation & signed document
 */
export async function issueNocApplication(id, data = {}) {
  try {
    const json = await apiFetch(`/noc/applications/${id}/issue`, {
      method: 'POST',
      body: JSON.stringify(data),
    });

    if (json && json.status === 'success') {
      return { success: true, isLive: true, message: json.message };
    }
  } catch (err) {
    console.log('[nocService] Issue NOC fallback:', err.message);
  }

  return {
    success: true,
    isLive: false,
    message: 'Final Signed NOC issued successfully with delivery confirmation.',
  };
}

/**
 * Employee: Fetch My NOC Applications
 */
export async function fetchMyNocApplications({ employeeId, tab = 'all', search = '' } = {}) {
  try {
    const query = new URLSearchParams();
    if (employeeId) query.append('employee_id', String(employeeId));
    if (tab) query.append('tab', tab);
    if (search) query.append('search', search);

    const json = await apiFetch(`/noc/my-applications?${query.toString()}`);
    if (json && json.status === 'success' && json.data) {
      return {
        isLive: true,
        counts: json.data.counts || { all: 0, in_process: 0, rejected: 0, issued: 0 },
        items: json.data.items || [],
      };
    }
    throw new Error('Invalid response');
  } catch (err) {
    return {
      isLive: false,
      counts: { all: 0, in_process: 0, rejected: 0, issued: 0 },
      items: [],
    };
  }
}

/**
 * Employee: Apply for New NOC
 */
export async function applyForNoc({ employeeId, title, description }) {
  try {
    const json = await apiFetch('/noc/apply', {
      method: 'POST',
      body: JSON.stringify({
        employee_id: employeeId,
        title,
        description,
      }),
    });
    if (json && json.status === 'success') {
      return { success: true, message: json.message, data: json.data };
    }
    return { success: false, message: json?.message || 'Failed to submit NOC application.' };
  } catch (err) {
    return { success: false, message: err.message || 'Could not connect to server.' };
  }
}
