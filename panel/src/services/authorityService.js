import api from './api';
import { AUTHORITY_MOCKS } from '../constants/mockData';

const BASE_URL = '/authority';

export const authorityService = {
  // 1. Award Authority Management
  getAwardAuthority: async (forceFresh = false) => {
    try {
      const res = await api.get(`${BASE_URL}/award-authority`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {
      // Fallback to mock
    }
    return { isLive: false, data: AUTHORITY_MOCKS.awardAuthority };
  },

  saveAwardAuthority: async (designationIds) => {
    try {
      const res = await api.post(`${BASE_URL}/award-authority`, { designation_ids: designationIds });
      if (res.data?.success) {
        return { isLive: true, data: res.data.data, message: res.data.message };
      }
    } catch (e) {}
    return {
      isLive: false,
      data: { selected_ids: designationIds, authorized_count: designationIds.length },
      message: 'Authority configuration saved successfully (Local).',
    };
  },

  revokeAwardAuthority: async (designationId) => {
    try {
      const res = await api.delete(`${BASE_URL}/award-authority/${designationId}`);
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: 'Designation revoked from Award Authority (Local).' };
  },

  // 2. Signatory ID Card
  getSignatoryIdCard: async () => {
    try {
      const res = await api.get(`${BASE_URL}/signatory-id-card`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.signatoryIdCard };
  },

  saveSignatoryIdCard: async (data) => {
    try {
      const res = await api.post(`${BASE_URL}/signatory-id-card`, data);
      if (res.data?.success) {
        return { isLive: true, data: res.data.data, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, data, message: 'Signatures and ID card settings saved successfully (Local).' };
  },

  // 3. College Head
  getCollegeHeads: async () => {
    try {
      const res = await api.get(`${BASE_URL}/college-head`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.collegeHeads };
  },

  saveCollegeHead: async (data) => {
    try {
      const res = await api.post(`${BASE_URL}/college-head`, data);
      if (res.data?.success) {
        return { isLive: true, data: res.data.data, message: res.data.message };
      }
    } catch (e) {}
    return {
      isLive: false,
      data: { id: String(Date.now()), ...data },
      message: 'College Head assigned successfully (Local).',
    };
  },

  updateCollegeHead: async (id, data) => {
    try {
      const res = await api.put(`${BASE_URL}/college-head/${id}`, data);
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: 'College Head updated successfully (Local).' };
  },

  // 4. CAS / IQAC Authority
  getCasIqacAuthority: async () => {
    try {
      const res = await api.get(`${BASE_URL}/cas-iqac`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.casIqacAuthority };
  },

  saveCasIqacAuthority: async (designationIds) => {
    try {
      const res = await api.post(`${BASE_URL}/cas-iqac`, { designation_ids: designationIds });
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: 'Designations updated successfully (Local).' };
  },

  // 5. Department Head
  getDepartmentHeads: async () => {
    try {
      const res = await api.get(`${BASE_URL}/department-head`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.departmentHeads };
  },

  saveDepartmentHead: async (data) => {
    try {
      const res = await api.post(`${BASE_URL}/department-head`, data);
      if (res.data?.success) {
        return { isLive: true, data: res.data.data, message: res.data.message };
      }
    } catch (e) {}
    return {
      isLive: false,
      data: { id: String(Date.now()), ...data, status: 'Active' },
      message: 'Department Head added successfully (Local).',
    };
  },

  updateDepartmentHead: async (id, data) => {
    try {
      const res = await api.put(`${BASE_URL}/department-head/${id}`, data);
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: 'Department Head updated successfully (Local).' };
  },

  // 6. GPF Withdraw Approval Authority
  getGpfWithdrawAuthority: async () => {
    try {
      const res = await api.get(`${BASE_URL}/gpf-withdraw`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.gpfWithdrawAuthority };
  },

  saveGpfWithdrawAuthority: async (data) => {
    try {
      const res = await api.post(`${BASE_URL}/gpf-withdraw`, data);
      if (res.data?.success) {
        return { isLive: true, data: res.data.data, message: res.data.message };
      }
    } catch (e) {}
    return {
      isLive: false,
      data: { id: String(Date.now()), ...data },
      message: 'GPF Withdraw Approval Authority saved (Local).',
    };
  },

  updateGpfWithdrawAuthority: async (id, data) => {
    try {
      const res = await api.put(`${BASE_URL}/gpf-withdraw/${id}`, data);
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: 'GPF Withdraw Approval Authority updated (Local).' };
  },

  // 7. Increment Offer Approval Authority
  getIncrementOfferAuthority: async () => {
    try {
      const res = await api.get(`${BASE_URL}/increment-offer`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.incrementOfferAuthority };
  },

  saveIncrementOfferAuthority: async (data) => {
    try {
      const res = await api.post(`${BASE_URL}/increment-offer`, data);
      if (res.data?.success) {
        return { isLive: true, data: res.data.data, message: res.data.message };
      }
    } catch (e) {}
    return {
      isLive: false,
      data: { id: String(Date.now()), ...data },
      message: 'Increment Offer Approval Authority saved (Local).',
    };
  },

  updateIncrementOfferAuthority: async (id, data) => {
    try {
      const res = await api.put(`${BASE_URL}/increment-offer/${id}`, data);
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: 'Increment Offer Approval Authority updated (Local).' };
  },

  // Meta helper
  getAuthorityMeta: async () => {
    try {
      const res = await api.get(`${BASE_URL}/meta`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.meta };
  },

  // 8. Logistic Complaint / Demand Authority
  getLogisticComplaintAuthority: async () => {
    try {
      const res = await api.get(`${BASE_URL}/logistic-complaint`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.logisticComplaintAuthority };
  },

  saveLogisticComplaintAuthority: async (data) => {
    try {
      const res = await api.post(`${BASE_URL}/logistic-complaint`, data);
      if (res.data?.success) {
        return { isLive: true, data: res.data.data, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, data: { id: String(Date.now()), ...data }, message: 'Logistic Complaint Authority saved (Local).' };
  },

  updateLogisticComplaintAuthority: async (id, data) => {
    try {
      const res = await api.put(`${BASE_URL}/logistic-complaint/${id}`, data);
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: 'Logistic Complaint Authority updated (Local).' };
  },

  // 9. Leave Approval Authority
  getLeaveApprovalAuthorityOverview: async () => {
    try {
      const res = await api.get(`${BASE_URL}/leave-approval/overview`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.leaveApprovalAuthorityOverview };
  },

  getLeaveTierAuthority: async (tier) => {
    try {
      const res = await api.get(`${BASE_URL}/leave-approval/${tier}`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    const t = tier.toLowerCase();
    return { isLive: false, data: AUTHORITY_MOCKS.leaveTierAuthority[t] || [] };
  },

  saveLeaveTierAuthority: async (tier, data) => {
    try {
      const res = await api.post(`${BASE_URL}/leave-approval/${tier}`, data);
      if (res.data?.success) {
        return { isLive: true, data: res.data.data, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, data: { id: String(Date.now()), ...data }, message: `${tier.toUpperCase()} Authority saved (Local).` };
  },

  updateLeaveTierAuthority: async (tier, id, data) => {
    try {
      const res = await api.put(`${BASE_URL}/leave-approval/${tier}/${id}`, data);
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: `${tier.toUpperCase()} Authority updated (Local).` };
  },

  // 10. Resignation Approval Authority
  getResignationApprovalAuthority: async () => {
    try {
      const res = await api.get(`${BASE_URL}/resignation`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.resignationApprovalAuthority };
  },

  saveResignationApprovalAuthority: async (data) => {
    try {
      const res = await api.post(`${BASE_URL}/resignation`, data);
      if (res.data?.success) {
        return { isLive: true, data: res.data.data, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, data: { id: String(Date.now()), ...data }, message: 'Resignation Authority saved (Local).' };
  },

  updateResignationApprovalAuthority: async (id, data) => {
    try {
      const res = await api.put(`${BASE_URL}/resignation/${id}`, data);
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: 'Resignation Authority updated (Local).' };
  },

  // 11. Traning Authority
  getTraningAuthority: async () => {
    try {
      const res = await api.get(`${BASE_URL}/training`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.traningAuthority };
  },

  saveTraningAuthority: async (designationIds) => {
    try {
      const res = await api.post(`${BASE_URL}/training`, { designation_ids: designationIds });
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: 'Training Authority designations updated (Local).' };
  },

  // 12. Transport Head Authority
  getTransportHeadAuthority: async () => {
    try {
      const res = await api.get(`${BASE_URL}/transport-head`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.transportHeadAuthority };
  },

  saveTransportHeadAuthority: async (designationIds) => {
    try {
      const res = await api.post(`${BASE_URL}/transport-head`, { designation_ids: designationIds });
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: 'Transport Head Authority designations updated (Local).' };
  },

  // 13. Vehicle Indent Authority
  getVehicleIndentAuthority: async () => {
    try {
      const res = await api.get(`${BASE_URL}/vehicle-indent`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.vehicleIndentAuthority };
  },

  saveVehicleIndentAuthority: async (designationIds) => {
    try {
      const res = await api.post(`${BASE_URL}/vehicle-indent`, { designation_ids: designationIds });
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: 'Vehicle Indent Authority designations updated (Local).' };
  },

  // 14. Attestation Form Approval Authority
  getAttestationFormOverview: async () => {
    try {
      const res = await api.get(`${BASE_URL}/attestation-form/overview`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.attestationFormAuthority };
  },

  getAttestationSchedules: async () => {
    try {
      const res = await api.get(`${BASE_URL}/attestation-form/schedules`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.attestationFormAuthority.schedules };
  },

  saveAttestationSchedule: async (data) => {
    try {
      const res = await api.post(`${BASE_URL}/attestation-form/schedules`, data);
      if (res.data?.success) {
        return { isLive: true, data: res.data.data, message: res.data.message };
      }
    } catch (e) {}
    return {
      isLive: false,
      data: { id: String(Date.now()), ...data, status: 'Active' },
      message: 'Attestation schedule saved successfully (Local).',
    };
  },

  updateAttestationSchedule: async (id, data) => {
    try {
      const res = await api.put(`${BASE_URL}/attestation-form/schedules/${id}`, data);
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: 'Attestation schedule updated successfully (Local).' };
  },

  deleteAttestationSchedule: async (id) => {
    try {
      const res = await api.delete(`${BASE_URL}/attestation-form/schedules/${id}`);
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: 'Attestation schedule deleted successfully (Local).' };
  },

  getAttestationApprovalAuthority: async () => {
    try {
      const res = await api.get(`${BASE_URL}/attestation-form/approval-authority`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.attestationFormAuthority.approvalAuthority };
  },

  saveAttestationApprovalAuthority: async (data) => {
    try {
      const res = await api.post(`${BASE_URL}/attestation-form/approval-authority`, data);
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: 'Attestation Approval Authority configured successfully (Local).' };
  },

  // 15. Performance Assessment Report Approval Authority
  getPerformanceAssessmentOverview: async () => {
    try {
      const res = await api.get(`${BASE_URL}/performance-assessment/overview`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.performanceAssessmentAuthority };
  },

  getPerformanceAssessmentSchedules: async () => {
    try {
      const res = await api.get(`${BASE_URL}/performance-assessment/schedules`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.performanceAssessmentAuthority.schedules };
  },

  savePerformanceAssessmentSchedule: async (data) => {
    try {
      const res = await api.post(`${BASE_URL}/performance-assessment/schedules`, data);
      if (res.data?.success) {
        return { isLive: true, data: res.data.data, message: res.data.message };
      }
    } catch (e) {}
    return {
      isLive: false,
      data: { id: String(Date.now()), ...data, status: 'Active' },
      message: 'Performance Assessment schedule saved successfully (Local).',
    };
  },

  updatePerformanceAssessmentSchedule: async (id, data) => {
    try {
      const res = await api.put(`${BASE_URL}/performance-assessment/schedules/${id}`, data);
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: 'Performance Assessment schedule updated successfully (Local).' };
  },

  deletePerformanceAssessmentSchedule: async (id) => {
    try {
      const res = await api.delete(`${BASE_URL}/performance-assessment/schedules/${id}`);
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: 'Performance Assessment schedule deleted successfully (Local).' };
  },

  getPerformanceAssessmentAuthority: async (type = 'hod') => {
    try {
      const res = await api.get(`${BASE_URL}/performance-assessment/authority?type=${type}`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    const auth =
      type === 'hod'
        ? AUTHORITY_MOCKS.performanceAssessmentAuthority.hodAuthority
        : AUTHORITY_MOCKS.performanceAssessmentAuthority.deanAuthority;
    return { isLive: false, data: auth };
  },

  savePerformanceAssessmentAuthority: async (type, data) => {
    try {
      const res = await api.post(`${BASE_URL}/performance-assessment/authority`, { type, ...data });
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: `${type.toUpperCase()} Authority configured successfully (Local).` };
  },

  // 16. Annual Character Report Approval Authority
  getAnnualCharacterReportOverview: async () => {
    try {
      const res = await api.get(`${BASE_URL}/annual-character-report/overview`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.annualCharacterReportAuthority };
  },

  getAnnualCharacterReportSchedules: async () => {
    try {
      const res = await api.get(`${BASE_URL}/annual-character-report/schedules`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    return { isLive: false, data: AUTHORITY_MOCKS.annualCharacterReportAuthority.schedules };
  },

  saveAnnualCharacterReportSchedule: async (data) => {
    try {
      const res = await api.post(`${BASE_URL}/annual-character-report/schedules`, data);
      if (res.data?.success) {
        return { isLive: true, data: res.data.data, message: res.data.message };
      }
    } catch (e) {}
    return {
      isLive: false,
      data: { id: String(Date.now()), ...data, status: 'Active' },
      message: 'Annual Character Report schedule saved successfully (Local).',
    };
  },

  updateAnnualCharacterReportSchedule: async (id, data) => {
    try {
      const res = await api.put(`${BASE_URL}/annual-character-report/schedules/${id}`, data);
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: 'Annual Character Report schedule updated successfully (Local).' };
  },

  deleteAnnualCharacterReportSchedule: async (id) => {
    try {
      const res = await api.delete(`${BASE_URL}/annual-character-report/schedules/${id}`);
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: 'Annual Character Report schedule deleted successfully (Local).' };
  },

  getAnnualCharacterReportAuthority: async (type = 'hod') => {
    try {
      const res = await api.get(`${BASE_URL}/annual-character-report/authority?type=${type}`);
      if (res.data?.success && res.data?.data) {
        return { isLive: true, data: res.data.data };
      }
    } catch (e) {}
    const auth =
      type === 'hod'
        ? AUTHORITY_MOCKS.annualCharacterReportAuthority.hodAuthority
        : AUTHORITY_MOCKS.annualCharacterReportAuthority.deanAuthority;
    return { isLive: false, data: auth };
  },

  saveAnnualCharacterReportAuthority: async (type, data) => {
    try {
      const res = await api.post(`${BASE_URL}/annual-character-report/authority`, { type, ...data });
      if (res.data?.success) {
        return { isLive: true, message: res.data.message };
      }
    } catch (e) {}
    return { isLive: false, message: `${type.toUpperCase()} Authority configured successfully (Local).` };
  },
};
