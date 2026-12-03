import { apiFetch } from './apiClient';
import {
  COLLEGE_ADMINS_LIST,
  CONSTITUENT_COLLEGES,
} from '../constants/mockData';

/**
 * 1. Fetch College Admins List (Live API with Mock Fallback)
 */
export async function fetchCollegeAdmins({ search = '', page = 1, perPage = 10, status = '' } = {}) {
  try {
    const query = new URLSearchParams();
    if (search) query.append('search', search);
    if (page) query.append('page', String(page));
    if (perPage) query.append('per_page', String(perPage));
    if (status) query.append('status', status);

    const json = await apiFetch(`/college-admins?${query.toString()}`);

    if (json && json.status === 'success' && json.data) {
      return {
        isLive: true,
        source: 'LIVE_API',
        items: json.data.items || [],
        pagination: json.data.pagination || {
          total: json.data.items?.length || 0,
          current_page: page,
          per_page: perPage,
        },
      };
    }
    throw new Error('Invalid response structure');
  } catch (err) {
    console.log('[collegeAdminService] Live API unavailable, falling back to mock dataset:', err.message);

    let filtered = [...COLLEGE_ADMINS_LIST];
    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (it) =>
          it.name?.toLowerCase().includes(q) ||
          it.email?.toLowerCase().includes(q) ||
          it.username?.toLowerCase().includes(q) ||
          it.mobile?.includes(q) ||
          it.college?.toLowerCase().includes(q)
      );
    }

    if (status) {
      filtered = filtered.filter((it) => it.status.toLowerCase() === status.toLowerCase());
    }

    const total = filtered.length;
    const startIndex = (page - 1) * perPage;
    const paginated = filtered.slice(startIndex, startIndex + perPage);

    return {
      isLive: false,
      source: 'MOCK_DATA',
      items: paginated,
      pagination: {
        total,
        current_page: page,
        per_page: perPage,
        last_page: Math.ceil(total / perPage) || 1,
      },
    };
  }
}

/**
 * 2. Fetch Constituent Colleges for Selection Dropdown
 */
export async function fetchConstituentColleges() {
  try {
    const json = await apiFetch('/college-admins/colleges');
    if (json && json.status === 'success' && Array.isArray(json.data) && json.data.length > 0) {
      return {
        isLive: true,
        colleges: json.data,
      };
    }
  } catch (err) {
    console.log('[collegeAdminService] Colleges API unavailable, using offline list:', err.message);
  }

  return {
    isLive: false,
    colleges: CONSTITUENT_COLLEGES,
  };
}

/**
 * 3. Fetch Single College Admin Details
 */
export async function fetchCollegeAdminDetails(id) {
  try {
    const json = await apiFetch(`/college-admins/${id}`);
    if (json && json.status === 'success' && json.data) {
      return { isLive: true, admin: json.data };
    }
  } catch (err) {
    console.log('[collegeAdminService] Details API unavailable, using mock:', err.message);
  }

  const found = COLLEGE_ADMINS_LIST.find((a) => String(a.id) === String(id)) || COLLEGE_ADMINS_LIST[0];
  return { isLive: false, admin: found };
}

/**
 * 4. Create New College Admin
 */
export async function createCollegeAdmin(formData) {
  try {
    const json = await apiFetch('/college-admins', {
      method: 'POST',
      body: JSON.stringify(formData),
    });

    if (json && (json.status === 'success' || json.data)) {
      return { success: true, isLive: true, data: json.data, message: json.message };
    }
    return { success: false, errors: json.errors || [json.message || 'Creation failed'] };
  } catch (err) {
    console.log('[collegeAdminService] Create API offline fallback:', err.message);

    // Mock successful creation
    const newId = Date.now();
    const initials = (formData.firstName?.charAt(0) || 'A') + (formData.lastName?.charAt(0) || '');

    const newAdmin = {
      id: newId,
      serialNo: COLLEGE_ADMINS_LIST.length + 1,
      name: `${formData.firstName} ${formData.lastName || ''}`.trim(),
      firstName: formData.firstName,
      lastName: formData.lastName || '',
      uid: formData.uid || formData.username,
      username: formData.uid || formData.username,
      email: formData.email,
      status: formData.status || 'Active',
      college: formData.collegeName || 'REC Jakhinda',
      collegeId: formData.college_id,
      collegeIds: Array.isArray(formData.college_id) ? formData.college_id : [formData.college_id],
      mobile: formData.contact_no || formData.mobile,
      contactNo: formData.contact_no || formData.mobile,
      role: formData.role || 'College Admin',
      roleUsersId: 3,
      initials: initials.toUpperCase() || 'CA',
      avatarColor: '#4F46E5',
      registeredOn: new Date().toLocaleDateString('en-GB').replace(/\//g, '.'),
      createdAt: new Date().toISOString(),
    };

    return {
      success: true,
      isLive: false,
      data: newAdmin,
      message: 'College admin added successfully (local session).',
    };
  }
}

/**
 * 5. Update College Admin
 */
export async function updateCollegeAdmin(id, formData) {
  try {
    const json = await apiFetch(`/college-admins/${id}`, {
      method: 'PUT',
      body: JSON.stringify(formData),
    });

    if (json && json.status === 'success') {
      return { success: true, isLive: true, message: json.message };
    }
    return { success: false, errors: json.errors || [json.message || 'Update failed'] };
  } catch (err) {
    console.log('[collegeAdminService] Update API offline fallback:', err.message);

    return {
      success: true,
      isLive: false,
      message: 'College admin updated successfully (local session).',
    };
  }
}

/**
 * 6. Delete College Admin
 */
export async function deleteCollegeAdmin(id) {
  try {
    const json = await apiFetch(`/college-admins/${id}`, {
      method: 'DELETE',
    });

    if (json && json.status === 'success') {
      return { success: true, isLive: true, message: json.message };
    }
    return { success: false, message: json.message || 'Deletion failed' };
  } catch (err) {
    console.log('[collegeAdminService] Delete API offline fallback:', err.message);
    return {
      success: true,
      isLive: false,
      message: 'College admin removed (local session).',
    };
  }
}
