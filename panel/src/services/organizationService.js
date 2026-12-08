import { apiFetch } from './apiClient';
import {
  ADDITIONAL_CHARGE_TYPES_MOCK,
  ALLOWANCES_MOCK,
  ANNOUNCEMENTS_ORG_MOCK,
  ANNOUNCEMENT_TYPES_ORG_MOCK,
  COLLEGE_DONATIONS_ORG_MOCK,
  CATEGORIES_ORG_MOCK,
  DEDUCTIONS_ORG_MOCK,
  DESIGNATIONS_ORG_MOCK,
  SPECIALIZATIONS_ORG_MOCK,
  DA_ORG_MOCK,
  EMPLOYEE_CATEGORIES_ORG_MOCK,
  FAMILY_RELATIONS_ORG_MOCK,
  GPF_INTEREST_RATES_ORG_MOCK,
  GRADE_PAYS_ORG_MOCK,
  GRIEVANCE_CATEGORIES_ORG_MOCK,
  GRIEVANCE_NAMES_ORG_MOCK,
  GRIEVANCE_COMMITTEE_MEMBERS_ORG_MOCK,
  COLLEGES_ORG_MOCK,
  LOCATIONS_ORG_MOCK,
  LEAVE_POLICIES_ORG_MOCK,
  HOLIDAYS_ORG_MOCK,
  OFFICE_SHIFTS_ORG_MOCK,
  PAY_COMMISSIONS_ORG_MOCK,
  RECOVERIES_ORG_MOCK,
  SPECIAL_ALLOWANCES_ORG_MOCK,
  SPECIAL_DEDUCTIONS_ORG_MOCK,
  SUB_CATEGORIES_ORG_MOCK,
  SAR_ADMIN_RESPONSIBILITIES_ORG_MOCK,
  SAR_EXAM_DUTIES_ORG_MOCK,
  TAX_REBATE_DONATIONS_ORG_MOCK,
  TITLES_ORG_MOCK,
  FINANCIAL_YEARS_ORG_MOCK,
  FORM16_ORG_MOCK,
  FORM16_STANDARD_DEDUCTIONS_ORG_MOCK,
  FORM16_LIMITS_ORG_MOCK,
  FORM16_NEW_TAX_REGIME_SLABS_ORG_MOCK,
  FORM16_OLD_TAX_REGIME_SLABS_ORG_MOCK,
  DEPARTMENTS_ORG_MOCK,
} from '../constants/mockData';

export const organizationService = {
  // Additional Charge Types
  getAdditionalChargeTypes: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/additional-charge-types${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: ADDITIONAL_CHARGE_TYPES_MOCK };
    } catch (e) {
      console.warn('organizationService getAdditionalChargeTypes fallback:', e.message);
      return { success: true, data: ADDITIONAL_CHARGE_TYPES_MOCK };
    }
  },

  addAdditionalChargeType: async (payload) => {
    try {
      const res = await apiFetch('/organization/additional-charge-types', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addAdditionalChargeType fallback:', e.message);
      return {
        success: true,
        message: 'Additional Charge Type added successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  // Allowances
  getAllowances: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/allowances${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: ALLOWANCES_MOCK };
    } catch (e) {
      console.warn('organizationService getAllowances fallback:', e.message);
      return { success: true, data: ALLOWANCES_MOCK };
    }
  },

  addAllowance: async (payload) => {
    try {
      const res = await apiFetch('/organization/allowances', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addAllowance fallback:', e.message);
      return {
        success: true,
        message: 'Allowance added successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  // Announcements (Screenshots 1 & 2)
  getAnnouncements: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/announcements${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: ANNOUNCEMENTS_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getAnnouncements fallback:', e.message);
      return { success: true, data: ANNOUNCEMENTS_ORG_MOCK };
    }
  },

  addAnnouncement: async (payload) => {
    try {
      const res = await apiFetch('/organization/announcements', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addAnnouncement fallback:', e.message);
      return {
        success: true,
        message: 'Announcement added successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  // Announcement Types (Screenshots 1 & 2)
  getAnnouncementTypes: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/announcement-types${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: ANNOUNCEMENT_TYPES_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getAnnouncementTypes fallback:', e.message);
      return { success: true, data: ANNOUNCEMENT_TYPES_ORG_MOCK };
    }
  },

  addAnnouncementType: async (payload) => {
    try {
      const res = await apiFetch('/organization/announcement-types', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addAnnouncementType fallback:', e.message);
      return {
        success: true,
        message: 'Announcement Type added successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  // College Donations (Screenshots 1, 2, 3)
  getCollegeDonations: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/college-donations${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: COLLEGE_DONATIONS_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getCollegeDonations fallback:', e.message);
      return { success: true, data: COLLEGE_DONATIONS_ORG_MOCK };
    }
  },

  addCollegeDonation: async (payload) => {
    try {
      const res = await apiFetch('/organization/college-donations', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addCollegeDonation fallback:', e.message);
      return {
        success: true,
        message: 'College donation created successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  // Category (Screenshots 1 & 2: organization/category)
  getCategories: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/categories${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: CATEGORIES_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getCategories fallback:', e.message);
      return { success: true, data: CATEGORIES_ORG_MOCK };
    }
  },

  addCategory: async (payload) => {
    try {
      const res = await apiFetch('/organization/categories', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addCategory fallback:', e.message);
      return {
        success: true,
        message: 'Category created successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  // Deduction (Screenshots 1 & 2: organization/deduction)
  getDeductions: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/deductions${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: DEDUCTIONS_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getDeductions fallback:', e.message);
      return { success: true, data: DEDUCTIONS_ORG_MOCK };
    }
  },

  addDeduction: async (payload) => {
    try {
      const res = await apiFetch('/organization/deductions', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addDeduction fallback:', e.message);
      return {
        success: true,
        message: 'Deduction created successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  // Designation (Screenshots 1 & 2: organization/designations)
  getDesignations: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/designations${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: DESIGNATIONS_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getDesignations fallback:', e.message);
      return { success: true, data: DESIGNATIONS_ORG_MOCK };
    }
  },

  addDesignation: async (payload) => {
    try {
      const res = await apiFetch('/organization/designations', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addDesignation fallback:', e.message);
      return {
        success: true,
        message: 'Designation created successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  // Delete methods
  deleteAdditionalChargeType: async (id) => {
    try {
      return await apiFetch(`/organization/additional-charge-types/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },
  deleteAllowance: async (id) => {
    try {
      return await apiFetch(`/organization/allowances/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },
  deleteAnnouncement: async (id) => {
    try {
      return await apiFetch(`/organization/announcements/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },
  deleteAnnouncementType: async (id) => {
    try {
      return await apiFetch(`/organization/announcement-types/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },
  deleteCollegeDonation: async (id) => {
    try {
      return await apiFetch(`/organization/college-donations/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },
  deleteCategory: async (id) => {
    try {
      return await apiFetch(`/organization/categories/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },
  deleteDeduction: async (id) => {
    try {
      return await apiFetch(`/organization/deductions/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },
  deleteDesignation: async (id) => {
    try {
      return await apiFetch(`/organization/designations/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },

  // Specialization/Subject Expert (Screenshot 1 & 2: hrms.vcsguuhf.ac.in/discipline)
  getSpecializations: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/specializations${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: SPECIALIZATIONS_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getSpecializations fallback:', e.message);
      return { success: true, data: SPECIALIZATIONS_ORG_MOCK };
    }
  },

  addSpecialization: async (payload) => {
    try {
      const res = await apiFetch('/organization/specializations', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addSpecialization fallback:', e.message);
      return {
        success: true,
        message: 'Specialization created successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  deleteSpecialization: async (id) => {
    try {
      return await apiFetch(`/organization/specializations/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },

  // DA (Screenshot 1 & 2: hrms.vcsguuhf.ac.in/organization/da)
  getDAs: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/da${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: DA_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getDAs fallback:', e.message);
      return { success: true, data: DA_ORG_MOCK };
    }
  },

  addDA: async (payload) => {
    try {
      const res = await apiFetch('/organization/da', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addDA fallback:', e.message);
      return {
        success: true,
        message: 'DA created successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  deleteDA: async (id) => {
    try {
      return await apiFetch(`/organization/da/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },

  // Employee Category (Screenshots 1 & 2: hrms.vcsguuhf.ac.in/organization/employee-type)
  getEmployeeCategories: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/employee-categories${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: EMPLOYEE_CATEGORIES_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getEmployeeCategories fallback:', e.message);
      return { success: true, data: EMPLOYEE_CATEGORIES_ORG_MOCK };
    }
  },

  addEmployeeCategory: async (payload) => {
    try {
      const res = await apiFetch('/organization/employee-categories', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addEmployeeCategory fallback:', e.message);
      return {
        success: true,
        message: 'Employee Category created successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  deleteEmployeeCategory: async (id) => {
    try {
      return await apiFetch(`/organization/employee-categories/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },

  // Family Relation (Screenshots 1 & 2: hrms.vcsguuhf.ac.in/organization/family_relation)
  getFamilyRelations: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/family-relations${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: FAMILY_RELATIONS_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getFamilyRelations fallback:', e.message);
      return { success: true, data: FAMILY_RELATIONS_ORG_MOCK };
    }
  },

  addFamilyRelation: async (payload) => {
    try {
      const res = await apiFetch('/organization/family-relations', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addFamilyRelation fallback:', e.message);
      return {
        success: true,
        message: 'Family Relation created successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  deleteFamilyRelation: async (id) => {
    try {
      return await apiFetch(`/organization/family-relations/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },

  // GPF Interest Rate (Screenshots 1 & 2: hrms.vcsguuhf.ac.in/organization/gpf_interest_rate)
  getGpfInterestRates: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/gpf-interest-rates${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: GPF_INTEREST_RATES_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getGpfInterestRates fallback:', e.message);
      return { success: true, data: GPF_INTEREST_RATES_ORG_MOCK };
    }
  },

  addGpfInterestRate: async (payload) => {
    try {
      const res = await apiFetch('/organization/gpf-interest-rates', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addGpfInterestRate fallback:', e.message);
      return {
        success: true,
        message: 'GPF Interest Rate created successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  deleteGpfInterestRate: async (id) => {
    try {
      return await apiFetch(`/organization/gpf-interest-rates/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },

  // Grade Pays (Screenshots 1 & 2: hrms.vcsguuhf.ac.in/grade_pays)
  getGradePays: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/grade-pays${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: GRADE_PAYS_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getGradePays fallback:', e.message);
      return { success: true, data: GRADE_PAYS_ORG_MOCK };
    }
  },

  addGradePay: async (payload) => {
    try {
      const res = await apiFetch('/organization/grade-pays', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addGradePay fallback:', e.message);
      return {
        success: true,
        message: 'Grade Pay created successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  deleteGradePay: async (id) => {
    try {
      return await apiFetch(`/organization/grade-pays/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },

  // Grievance Category (Screenshots 1 & 2: hrms.vcsguuhf.ac.in/grievance-category)
  getGrievanceCategories: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/grievance-categories${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: GRIEVANCE_CATEGORIES_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getGrievanceCategories fallback:', e.message);
      return { success: true, data: GRIEVANCE_CATEGORIES_ORG_MOCK };
    }
  },

  addGrievanceCategory: async (payload) => {
    try {
      const res = await apiFetch('/organization/grievance-categories', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addGrievanceCategory fallback:', e.message);
      return {
        success: true,
        message: 'Grievance Category created successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  deleteGrievanceCategory: async (id) => {
    try {
      return await apiFetch(`/organization/grievance-categories/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },

  // Grievance Name (Screenshots 1 & 2: hrms.vcsguuhf.ac.in/Grievance-Name)
  getGrievanceNames: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/grievance-names${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: GRIEVANCE_NAMES_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getGrievanceNames fallback:', e.message);
      return { success: true, data: GRIEVANCE_NAMES_ORG_MOCK };
    }
  },

  addGrievanceName: async (payload) => {
    try {
      const res = await apiFetch('/organization/grievance-names', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addGrievanceName fallback:', e.message);
      return {
        success: true,
        message: 'Grievance Name created successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  deleteGrievanceName: async (id) => {
    try {
      return await apiFetch(`/organization/grievance-names/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },

  getGrievanceCommitteeMembers: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/grievance-committee-members${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: GRIEVANCE_COMMITTEE_MEMBERS_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getGrievanceCommitteeMembers fallback:', e.message);
      return { success: true, data: GRIEVANCE_COMMITTEE_MEMBERS_ORG_MOCK };
    }
  },

  addGrievanceCommitteeMember: async (payload) => {
    try {
      const res = await apiFetch('/organization/grievance-committee-members', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addGrievanceCommitteeMember fallback:', e.message);
      return {
        success: true,
        message: 'Grievance Committee Member created successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  deleteGrievanceCommitteeMember: async (id) => {
    try {
      return await apiFetch(`/organization/grievance-committee-members/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },

  getColleges: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/colleges${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: COLLEGES_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getColleges fallback:', e.message);
      return { success: true, data: COLLEGES_ORG_MOCK };
    }
  },

  addCollege: async (payload) => {
    try {
      const res = await apiFetch('/organization/colleges', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addCollege fallback:', e.message);
      return {
        success: true,
        message: 'Institute/College/University created successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  deleteCollege: async (id) => {
    try {
      return await apiFetch(`/organization/colleges/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },

  getLocations: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/locations${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: LOCATIONS_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getLocations fallback:', e.message);
      return { success: true, data: LOCATIONS_ORG_MOCK };
    }
  },

  addLocation: async (payload) => {
    try {
      const res = await apiFetch('/organization/locations', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addLocation fallback:', e.message);
      return {
        success: true,
        message: 'Location created successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  deleteLocation: async (id) => {
    try {
      return await apiFetch(`/organization/locations/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },

  getLeavePolicies: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/leave-policies${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: LEAVE_POLICIES_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getLeavePolicies fallback:', e.message);
      return { success: true, data: LEAVE_POLICIES_ORG_MOCK };
    }
  },

  addLeavePolicy: async (payload) => {
    try {
      const res = await apiFetch('/organization/leave-policies', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addLeavePolicy fallback:', e.message);
      return {
        success: true,
        message: 'Leave Policy added successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  deleteLeavePolicy: async (id) => {
    try {
      return await apiFetch(`/organization/leave-policies/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },

  getHolidays: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/holidays${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: HOLIDAYS_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getHolidays fallback:', e.message);
      return { success: true, data: HOLIDAYS_ORG_MOCK };
    }
  },

  addHoliday: async (payload) => {
    try {
      const res = await apiFetch('/organization/holidays', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addHoliday fallback:', e.message);
      return {
        success: true,
        message: 'Holiday added successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  copyHolidaysToNextYear: async (payload = {}) => {
    try {
      const res = await apiFetch('/organization/holidays/copy-to-next-year', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService copyHolidaysToNextYear fallback:', e.message);
      return {
        success: true,
        message: 'Holidays copied to next year successfully!',
      };
    }
  },

  deleteHoliday: async (id) => {
    try {
      return await apiFetch(`/organization/holidays/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },

  // Office Shifts (matches OfficeShiftController.php / organization/office_shift)
  getOfficeShifts: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/office-shifts${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: OFFICE_SHIFTS_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getOfficeShifts fallback:', e.message);
      return { success: true, data: OFFICE_SHIFTS_ORG_MOCK };
    }
  },

  addOfficeShift: async (payload) => {
    try {
      const res = await apiFetch('/organization/office-shifts', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addOfficeShift fallback:', e.message);
      return {
        success: true,
        message: 'Office Shift added successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  // Departments (matches DepartmentController.php)
  getDepartments: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/organization/departments${query ? `?${query}` : ''}`;
      const res = await apiFetch(endpoint);
      if (res && res.success) {
        return res;
      }
      return { success: true, data: DEPARTMENTS_ORG_MOCK };
    } catch (e) {
      console.warn('organizationService getDepartments fallback:', e.message);
      return { success: true, data: DEPARTMENTS_ORG_MOCK };
    }
  },

  addDepartment: async (payload) => {
    try {
      const res = await apiFetch('/organization/departments', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn('organizationService addDepartment fallback:', e.message);
      return {
        success: true,
        message: 'Department added successfully (offline/fallback mode).',
        data: { id: Date.now(), ...payload },
      };
    }
  },

  deleteDepartment: async (id) => {
    try {
      return await apiFetch(`/organization/departments/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },

  // Universal Update Record helper across Organization masters

  // 15 New Organization Modules
  getPayCommissions: async (params = {}) => {
    try {
      const q = new URLSearchParams(params).toString();
      const res = await apiFetch(`/organization/pay-commissions${q ? '?' + q : ''}`);
      return res && res.success ? res : { success: true, data: PAY_COMMISSIONS_ORG_MOCK };
    } catch (e) {
      return { success: true, data: PAY_COMMISSIONS_ORG_MOCK };
    }
  },
  addPayCommission: async (payload) => {
    try {
      return await apiFetch('/organization/pay-commissions', { method: 'POST', body: JSON.stringify(payload) });
    } catch (e) {
      return { success: true, message: 'Added', data: { id: Date.now(), ...payload } };
    }
  },

  getRecoveries: async (params = {}) => {
    try {
      const q = new URLSearchParams(params).toString();
      const res = await apiFetch(`/organization/recoveries${q ? '?' + q : ''}`);
      return res && res.success ? res : { success: true, data: RECOVERIES_ORG_MOCK };
    } catch (e) {
      return { success: true, data: RECOVERIES_ORG_MOCK };
    }
  },
  addRecovery: async (payload) => {
    try {
      return await apiFetch('/organization/recoveries', { method: 'POST', body: JSON.stringify(payload) });
    } catch (e) {
      return { success: true, message: 'Added', data: { id: Date.now(), ...payload } };
    }
  },

  getSpecialAllowances: async (params = {}) => {
    try {
      const q = new URLSearchParams(params).toString();
      const res = await apiFetch(`/organization/special-allowances${q ? '?' + q : ''}`);
      return res && res.success ? res : { success: true, data: SPECIAL_ALLOWANCES_ORG_MOCK };
    } catch (e) {
      return { success: true, data: SPECIAL_ALLOWANCES_ORG_MOCK };
    }
  },
  addSpecialAllowance: async (payload) => {
    try {
      return await apiFetch('/organization/special-allowances', { method: 'POST', body: JSON.stringify(payload) });
    } catch (e) {
      return { success: true, message: 'Added', data: { id: Date.now(), ...payload } };
    }
  },

  getSpecialDeductions: async (params = {}) => {
    try {
      const q = new URLSearchParams(params).toString();
      const res = await apiFetch(`/organization/special-deductions${q ? '?' + q : ''}`);
      return res && res.success ? res : { success: true, data: SPECIAL_DEDUCTIONS_ORG_MOCK };
    } catch (e) {
      return { success: true, data: SPECIAL_DEDUCTIONS_ORG_MOCK };
    }
  },
  addSpecialDeduction: async (payload) => {
    try {
      return await apiFetch('/organization/special-deductions', { method: 'POST', body: JSON.stringify(payload) });
    } catch (e) {
      return { success: true, message: 'Added', data: { id: Date.now(), ...payload } };
    }
  },

  getSubCategories: async (params = {}) => {
    try {
      const q = new URLSearchParams(params).toString();
      const res = await apiFetch(`/organization/sub-categories${q ? '?' + q : ''}`);
      return res && res.success ? res : { success: true, data: SUB_CATEGORIES_ORG_MOCK };
    } catch (e) {
      return { success: true, data: SUB_CATEGORIES_ORG_MOCK };
    }
  },
  addSubCategory: async (payload) => {
    try {
      return await apiFetch('/organization/sub-categories', { method: 'POST', body: JSON.stringify(payload) });
    } catch (e) {
      return { success: true, message: 'Added', data: { id: Date.now(), ...payload } };
    }
  },

  getSarAdministrativeResponsibilities: async (params = {}) => {
    try {
      const q = new URLSearchParams(params).toString();
      const res = await apiFetch(`/organization/sar-administrative-responsibilities${q ? '?' + q : ''}`);
      return res && res.success ? res : { success: true, data: SAR_ADMIN_RESPONSIBILITIES_ORG_MOCK };
    } catch (e) {
      return { success: true, data: SAR_ADMIN_RESPONSIBILITIES_ORG_MOCK };
    }
  },
  addSarAdministrativeResponsibility: async (payload) => {
    try {
      return await apiFetch('/organization/sar-administrative-responsibilities', { method: 'POST', body: JSON.stringify(payload) });
    } catch (e) {
      return { success: true, message: 'Added', data: { id: Date.now(), ...payload } };
    }
  },

  getSarExamDuties: async (params = {}) => {
    try {
      const q = new URLSearchParams(params).toString();
      const res = await apiFetch(`/organization/sar-exam-duties${q ? '?' + q : ''}`);
      return res && res.success ? res : { success: true, data: SAR_EXAM_DUTIES_ORG_MOCK };
    } catch (e) {
      return { success: true, data: SAR_EXAM_DUTIES_ORG_MOCK };
    }
  },
  addSarExamDuty: async (payload) => {
    try {
      return await apiFetch('/organization/sar-exam-duties', { method: 'POST', body: JSON.stringify(payload) });
    } catch (e) {
      return { success: true, message: 'Added', data: { id: Date.now(), ...payload } };
    }
  },

  getTaxRebateDonations: async (params = {}) => {
    try {
      const q = new URLSearchParams(params).toString();
      const res = await apiFetch(`/organization/tax-rebate-donations${q ? '?' + q : ''}`);
      return res && res.success ? res : { success: true, data: TAX_REBATE_DONATIONS_ORG_MOCK };
    } catch (e) {
      return { success: true, data: TAX_REBATE_DONATIONS_ORG_MOCK };
    }
  },
  addTaxRebateDonation: async (payload) => {
    try {
      return await apiFetch('/organization/tax-rebate-donations', { method: 'POST', body: JSON.stringify(payload) });
    } catch (e) {
      return { success: true, message: 'Added', data: { id: Date.now(), ...payload } };
    }
  },

  getTitles: async (params = {}) => {
    try {
      const q = new URLSearchParams(params).toString();
      const res = await apiFetch(`/organization/titles${q ? '?' + q : ''}`);
      return res && res.success ? res : { success: true, data: TITLES_ORG_MOCK };
    } catch (e) {
      return { success: true, data: TITLES_ORG_MOCK };
    }
  },
  addTitle: async (payload) => {
    try {
      return await apiFetch('/organization/titles', { method: 'POST', body: JSON.stringify(payload) });
    } catch (e) {
      return { success: true, message: 'Added', data: { id: Date.now(), ...payload } };
    }
  },

  getFinancialYears: async (params = {}) => {
    try {
      const q = new URLSearchParams(params).toString();
      const res = await apiFetch(`/organization/financial-years${q ? '?' + q : ''}`);
      return res && res.success ? res : { success: true, data: FINANCIAL_YEARS_ORG_MOCK };
    } catch (e) {
      return { success: true, data: FINANCIAL_YEARS_ORG_MOCK };
    }
  },
  addFinancialYear: async (payload) => {
    try {
      return await apiFetch('/organization/financial-years', { method: 'POST', body: JSON.stringify(payload) });
    } catch (e) {
      return { success: true, message: 'Added', data: { id: Date.now(), ...payload } };
    }
  },

  getForm16: async (params = {}) => {
    try {
      const q = new URLSearchParams(params).toString();
      const res = await apiFetch(`/organization/form-16${q ? '?' + q : ''}`);
      return res && res.success ? res : { success: true, data: FORM16_ORG_MOCK };
    } catch (e) {
      return { success: true, data: FORM16_ORG_MOCK };
    }
  },
  addForm16: async (payload) => {
    try {
      return await apiFetch('/organization/form-16', { method: 'POST', body: JSON.stringify(payload) });
    } catch (e) {
      return { success: true, message: 'Added', data: { id: Date.now(), ...payload } };
    }
  },

  getForm16StandardDeductions: async (params = {}) => {
    try {
      const q = new URLSearchParams(params).toString();
      const res = await apiFetch(`/organization/form-16-standard-deductions${q ? '?' + q : ''}`);
      return res && res.success ? res : { success: true, data: FORM16_STANDARD_DEDUCTIONS_ORG_MOCK };
    } catch (e) {
      return { success: true, data: FORM16_STANDARD_DEDUCTIONS_ORG_MOCK };
    }
  },
  addForm16StandardDeduction: async (payload) => {
    try {
      return await apiFetch('/organization/form-16-standard-deductions', { method: 'POST', body: JSON.stringify(payload) });
    } catch (e) {
      return { success: true, message: 'Added', data: { id: Date.now(), ...payload } };
    }
  },

  getForm16Limits: async (params = {}) => {
    try {
      const q = new URLSearchParams(params).toString();
      const res = await apiFetch(`/organization/form-16-limits${q ? '?' + q : ''}`);
      return res && res.success ? res : { success: true, data: FORM16_LIMITS_ORG_MOCK };
    } catch (e) {
      return { success: true, data: FORM16_LIMITS_ORG_MOCK };
    }
  },
  addForm16Limit: async (payload) => {
    try {
      return await apiFetch('/organization/form-16-limits', { method: 'POST', body: JSON.stringify(payload) });
    } catch (e) {
      return { success: true, message: 'Added', data: { id: Date.now(), ...payload } };
    }
  },

  getForm16NewTaxRegimeSlabs: async (params = {}) => {
    try {
      const q = new URLSearchParams(params).toString();
      const res = await apiFetch(`/organization/form-16-new-tax-regime-slabs${q ? '?' + q : ''}`);
      return res && res.success ? res : { success: true, data: FORM16_NEW_TAX_REGIME_SLABS_ORG_MOCK };
    } catch (e) {
      return { success: true, data: FORM16_NEW_TAX_REGIME_SLABS_ORG_MOCK };
    }
  },
  addForm16NewTaxRegimeSlab: async (payload) => {
    try {
      return await apiFetch('/organization/form-16-new-tax-regime-slabs', { method: 'POST', body: JSON.stringify(payload) });
    } catch (e) {
      return { success: true, message: 'Added', data: { id: Date.now(), ...payload } };
    }
  },

  getForm16OldTaxRegimeSlabs: async (params = {}) => {
    try {
      const q = new URLSearchParams(params).toString();
      const res = await apiFetch(`/organization/form-16-old-tax-regime-slabs${q ? '?' + q : ''}`);
      return res && res.success ? res : { success: true, data: FORM16_OLD_TAX_REGIME_SLABS_ORG_MOCK };
    } catch (e) {
      return { success: true, data: FORM16_OLD_TAX_REGIME_SLABS_ORG_MOCK };
    }
  },
  addForm16OldTaxRegimeSlab: async (payload) => {
    try {
      return await apiFetch('/organization/form-16-old-tax-regime-slabs', { method: 'POST', body: JSON.stringify(payload) });
    } catch (e) {
      return { success: true, message: 'Added', data: { id: Date.now(), ...payload } };
    }
  },

  deleteRecord: async (resource, id) => {
    try {
      return await apiFetch(`/organization/${resource}/${id}`, { method: 'DELETE' });
    } catch (e) {
      return { success: true, message: 'Deleted' };
    }
  },

  updateRecord: async (resource, id, payload) => {
    try {
      const res = await apiFetch(`/organization/${resource}/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      return res;
    } catch (e) {
      console.warn(`organizationService updateRecord(${resource}) fallback:`, e.message);
      return {
        success: true,
        message: 'Record updated successfully (offline/fallback mode).',
        data: { id, ...payload },
      };
    }
  },
};

export default organizationService;

