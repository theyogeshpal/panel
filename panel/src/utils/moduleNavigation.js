import { router } from 'expo-router';

export const ORG_SUB_TAB_MAP = {
  'org-additional-charge': 'additional-charge',
  'org-allowances': 'allowances',
  'org-announcement': 'announcement',
  'org-announcement-type': 'announcement-types',
  'org-college-donation': 'college-donation',
  'org-category': 'category',
  'org-department': 'department',
  'org-deduction': 'deduction',
  'org-designation': 'designation',
  'org-specialization': 'specialization',
  'org-da': 'da',
  'org-employee-category': 'employee-category',
  'org-family-relation': 'family-relation',
  'org-gpf-interest-rate': 'gpf-interest-rate',
  'org-grade-pays': 'grade-pays',
  'org-grievance-category': 'grievance-category',
  'org-grievance-name': 'grievance-name',
  'org-grievance-committee-member': 'grievance-committee-member',
  'org-colleges': 'colleges',
  'org-locations': 'locations',
  'org-leave-policy': 'leave-policy',
  'org-manage-holiday': 'manage-holiday',
  'org-office-shift': 'office-shift',
  'org-pay-commission': 'pay-commission',
  'org-recovery': 'recovery',
  'org-special-allowance': 'special-allowance',
  'org-special-deduction': 'special-deduction',
  'org-sub-category': 'sub-category',
  'org-sar-administrative-responsibilities': 'sar-administrative-responsibilities',
  'org-sar-exam-duties': 'sar-exam-duties',
  'org-tax-rebate-donation': 'tax-rebate-donation',
  'org-title': 'title',
  'org-financial-year': 'financial-year',
  'org-form-16': 'form-16',
  'org-form-16-standard-deduction': 'form-16-standard-deduction',
  'org-form-16-limit': 'form-16-limit',
  'org-form-16-new-tax-regime-slab': 'form-16-new-tax-regime-slab',
  'org-form-16-old-tax-regime-slab': 'form-16-old-tax-regime-slab',
};

const NOC_SUB_TAB_MAP = {
  'noc-pending': 'pending',
  'noc-issued': 'issued',
  'noc-all': 'all',
};

const SETTINGS_SUB_TAB_MAP = {
  'set-general': 'general',
  'set-mail': 'mail',
  'set-qualification': 'qualification',
  'set-variables': 'variables',
};

const TRAINING_SUB_TAB_MAP = {
  'mode-of-traning': 'modes',
  'organizing-institute-agency': 'agencies',
  'platform': 'platforms',
  'platforms': 'platforms',
  'type-of-traning': 'types',
};

const AWARD_SUB_TAB_MAP = {
  'awarding-body-organization': 'organizations',
  'category-of-award': 'categories',
  'level-of-award': 'levels',
  'award-list': 'organizations',
  'award-state': 'levels',
};

/**
 * Resolve a sidebar/module selection into an Expo Router navigation call.
 * Returns true if a screen route was matched and navigated, false otherwise.
 */
export function navigateToPortalModule(moduleId, subId) {
  if (moduleId === 'dashboard') {
    router.push('/(tabs)');
    return true;
  }

  if (subId === 'emp-request-approval' || subId === 'emp-profile-approval') {
    router.push('/staff/profile-approvals');
    return true;
  }
  if (subId === 'emp-directory') {
    router.push('/staff/university-directory');
    return true;
  }
  if (moduleId === 'employee' || moduleId === 'employees' || subId === 'emp-list' || subId === 'emp-all') {
    router.push('/staff/employees');
    return true;
  }

  if (moduleId === 'college-admin' || subId === 'col-admin-main') {
    router.push('/staff/college-admin');
    return true;
  }

  if (subId === 'retired-emp-list') {
    router.push('/staff/addon-employees/retired');
    return true;
  }
  if (subId === 'import-addon-emp') {
    router.push('/staff/addon-employees/import');
    return true;
  }
  if (moduleId === 'addon-employees' || subId === 'addon-emp-list') {
    router.push('/staff/addon-employees');
    return true;
  }

  if (moduleId === 'noc-management' || (subId && subId.startsWith('noc-'))) {
    const tab = NOC_SUB_TAB_MAP[subId] || 'all';
    router.push({ pathname: '/admin-noc', params: { tab } });
    return true;
  }

  if (moduleId === 'customize-setting' || (subId && subId.startsWith('set-'))) {
    const tab = SETTINGS_SUB_TAB_MAP[subId] || 'general';
    router.push({ pathname: '/customize-setting', params: { tab } });
    return true;
  }

  if (moduleId === 'organization' || (subId && subId.startsWith('org-'))) {
    const tab = ORG_SUB_TAB_MAP[subId] || 'announcement';
    router.push({ pathname: '/organization', params: { tab } });
    return true;
  }

  const AUTHORITY_SUB_MAP = {
    'award-authority': 'award-authority',
    'signatory-id-card': 'signatory-id-card',
    'college-head': 'college-head',
    'cas-iqac-authority': 'cas-iqac-authority',
    'department-head': 'department-head',
    'gpf-withdraw-approval-authority': 'gpf-withdraw-approval-authority',
    'increment-approval-authority': 'increment-approval-authority',
    'logistic-complaint-authority': 'logistic-complaint-authority',
    'leave-approval-authority': 'leave-approval-authority',
    'resignation-approval-authority': 'resignation-approval-authority',
    'traning-authority': 'traning-authority',
    'transport-head-authority': 'transport-head-authority',
    'vehicle-indent-authority': 'vehicle-indent-authority',
    'attestation-form-authority': 'attestation-form-authority',
    'attestation-schedule': 'attestation-form-authority',
    'attestation-approval-authority': 'attestation-form-authority',
    'auth-levels': 'award-authority',
    'auth-matrix': 'gpf-withdraw-approval-authority',
  };

  // 0. Attestation Form Approval - Always opens the 2 Overview Cards first (Image 1)
  if (
    moduleId === 'attestation-form-authority' ||
    moduleId === 'attestation-approval' ||
    subId === 'attestation-form-authority' ||
    subId === 'attestation-schedule' ||
    subId === 'attestation-approval-authority'
  ) {
    router.push('/attestation-approval');
    return true;
  }

  // Performance Assesment Report Approval - Always opens the 3 Overview Cards first (Image 3)
  if (
    moduleId === 'performance-assessment-approval' ||
    moduleId === 'performance-assesment-report-authority' ||
    moduleId === 'appraisal-report' ||
    subId === 'performance-assessment-approval' ||
    subId === 'performance-assesment-report-authority' ||
    (subId && subId.startsWith('acr-') && !subId.startsWith('acr-char-'))
  ) {
    router.push('/appraisal-report');
    return true;
  }

  // Annual Character Report Approval - Always opens the 3 Overview Cards first (Image 5)
  if (
    moduleId === 'annual-character-report-approval' ||
    moduleId === 'annual-character-report-authority' ||
    moduleId === 'character-certificate' ||
    subId === 'annual-character-report-approval' ||
    subId === 'annual-character-report-authority' ||
    (subId && subId.startsWith('acr-char-'))
  ) {
    router.push('/character-certificate');
    return true;
  }

  // 1. Authority Group must be evaluated BEFORE award-master to prevent subId 'award-authority' from being hijacked
  if (moduleId === 'authority' || (subId && (subId.startsWith('auth-') || AUTHORITY_SUB_MAP[subId]))) {
    const tab = (subId && AUTHORITY_SUB_MAP[subId]) || subId || 'award-authority';
    const params = { tab, _ts: Date.now().toString() };
    router.push({ pathname: '/authority', params });
    return true;
  }

  // 2. Training Master
  if (moduleId === 'training-master' || (subId && subId.startsWith('train-')) || (subId && TRAINING_SUB_TAB_MAP[subId])) {
    const tab = (subId && TRAINING_SUB_TAB_MAP[subId]) || 'modes';
    router.push({ pathname: '/training-master', params: { tab, _ts: Date.now().toString() } });
    return true;
  }

  // 3. Award Master (strictly for award master tabs, never award-authority)
  if (moduleId === 'award-master' || (subId && AWARD_SUB_TAB_MAP[subId])) {
    const tab = (subId && AWARD_SUB_TAB_MAP[subId]) || 'organizations';
    router.push({ pathname: '/award-master', params: { tab, _ts: Date.now().toString() } });
    return true;
  }

  if (moduleId === 'attestation-approval') {
    router.push('/attestation-approval');
    return true;
  }

  if (
    moduleId === 'performance-assessment-approval' ||
    moduleId === 'performance-assesment-report-authority' ||
    moduleId === 'appraisal-report' ||
    (subId && subId.startsWith('acr-'))
  ) {
    router.push('/appraisal-report');
    return true;
  }

  if (
    moduleId === 'annual-character-report-approval' ||
    moduleId === 'annual-character-report-authority' ||
    moduleId === 'character-certificate' ||
    (subId && subId.startsWith('acr-char-'))
  ) {
    router.push('/character-certificate');
    return true;
  }

  if (moduleId === 'increment-approved') {
    router.push('/increment-approved');
    return true;
  }

  if (moduleId === 'employee-grievance' || subId === 'grievance-accused' || subId === 'grievance-victim') {
    const tab = subId === 'grievance-victim' ? 'victim' : 'accused';
    router.push({ pathname: '/employee-grievance', params: { tab } });
    return true;
  }

  if (moduleId === 'indent-book' || subId === 'indent-approved' || subId === 'indent-pending' || subId === 'indent-rejected') {
    let tab = 'approved';
    if (subId === 'indent-pending') tab = 'pending';
    else if (subId === 'indent-rejected') tab = 'rejected';
    router.push({ pathname: '/indent-book', params: { tab } });
    return true;
  }

  if (moduleId === 'service-records' || subId === 'service-resignations' || subId === 'resignations' || subId === 'service-terminations' || subId === 'terminations' || subId === 'service-warnings' || subId === 'warnings') {
    let tab = 'terminations';
    if (subId === 'resignations' || subId === 'service-resignations') {
      tab = 'resignations';
    } else if (subId === 'warnings' || subId === 'service-warnings') {
      tab = 'warnings';
    }
    router.push({ pathname: '/service-records', params: { tab } });
    return true;
  }

  if (moduleId === 'attendance' || moduleId === 'attendance-close' || moduleId === 'attendance-import' || (subId && subId.startsWith('att-'))) {
    const map = { 'att-add': 'add', 'att-close': 'close', 'att-import': 'import' };
    const defaultTab = moduleId === 'attendance-close' ? 'close' : moduleId === 'attendance-import' ? 'import' : 'add';
    router.push({ pathname: '/attendance', params: { tab: map[subId] || defaultTab } });
    return true;
  }

  if (moduleId === 'seniority') {
    router.push('/seniority');
    return true;
  }

  if (moduleId === 'notice-circular' || moduleId === 'notice' || subId === 'notice-list') {
    router.push('/notice-circular');
    return true;
  }

  if (moduleId === 'retire-due') {
    router.push('/staff/addon-employees/retired');
    return true;
  }

  if (moduleId === 'payroll' || (subId && subId.startsWith('pay-'))) {
    const map = {
      'pay-generate': 'generate',
      'pay-generate-emp': 'generate-emp',
      'pay-close': 'close',
      'pay-submit': 'submit',
      'pay-history': 'history',
      'pay-process': 'generate',
      'pay-slips': 'history',
      'pay-deductions': 'close',
    };
    router.push({ pathname: '/payroll', params: { tab: map[subId] || 'generate' } });
    return true;
  }

  if (moduleId === 'logistic-demand' || moduleId === 'logistic' || moduleId === 'tickets') {
    router.push('/logistic-demand');
    return true;
  }

  if (
    moduleId === 'attendance-reports' ||
    moduleId === 'attendance_report' ||
    subId === 'rep-daily' ||
    subId === 'rep-date-wise' ||
    subId === 'rep-monthly'
  ) {
    router.push('/attendance-reports');
    return true;
  }

  if (
    moduleId === 'establishment-reports' ||
    moduleId === 'establishment_report' ||
    (subId && subId.startsWith('est-'))
  ) {
    const EST_TAB_MAP = {
      'est-award': 'award',
      'est-acp-macp': 'acp_macp',
      'est-category-wise': 'category_wise',
      'est-employee-wise': 'employee_wise',
      'est-employee-details': 'employee_details',
      'est-employee-hod': 'employee_hod',
      'est-bank-details': 'bank_details',
      'est-nominee-details': 'nominee_details',
      'est-celebration': 'celebration',
      'est-document': 'document',
      'est-qualification': 'qualification',
      'est-gender-wise': 'gender_wise',
      'est-resignation': 'resignation',
      'est-service-book': 'service_book',
      'est-sub-category-wise': 'sub_category_wise',
      'est-training': 'training',
      'est-termination': 'termination',
      'est-warning': 'warning',
    };
    const tab = (subId && EST_TAB_MAP[subId]) || 'award';
    router.push({ pathname: '/establishment-reports', params: { tab } });
    return true;
  }

  if (
    moduleId === 'leave-reports' ||
    moduleId === 'leave_report' ||
    (subId && subId.startsWith('lr-'))
  ) {
    const LR_TAB_MAP = {
      'lr-leave': 'leave',
      'lr-history': 'leave_history',
      'lr-remaining': 'remaining_leave',
      'lr-remaining-history': 'remaining_leave_history',
    };
    const tab = (subId && LR_TAB_MAP[subId]) || 'leave';
    router.push({ pathname: '/leave-reports', params: { tab } });
    return true;
  }

  if (moduleId === 'view-records') {
    router.push('/view-records');
    return true;
  }

  if (moduleId === 'payroll-report' || (subId && subId.startsWith('pr-'))) {
    const PR_TAB_MAP = {
      'pr-gpf-details': 'gpf_details',
      'pr-gis-deduction': 'gis_deduction',
      'pr-gpf-monthly': 'gpf_monthly',
      'pr-gpf-broad-sheet': 'gpf_broad_sheet',
      'pr-gpf-individual': 'gpf_individual',
      'pr-income-tax': 'income_tax',
      'pr-nps-deduction': 'nps_deduction',
      'pr-salary-statement': 'salary_statement',
      'pr-form16-new': 'form16_new',
      'pr-form16-old': 'form16_old',
      'pr-payslip': 'payslip',
      'pr-pension': 'pension',
      'pr-revenue': 'revenue',
      'pr-sunrise-public': 'sunrise_public',
    };
    const tab = (subId && PR_TAB_MAP[subId]) || 'gpf_details';
    router.push({ pathname: '/payroll-report', params: { tab } });
    return true;
  }

  if (moduleId === 'cas-iqac-report' || (subId && subId.startsWith('cas-'))) {
    const CAS_TAB_MAP = {
      'cas-award': 'award',
      'cas-documents': 'documents',
      'cas-examination': 'examination',
      'cas-examination-duties': 'examination_duties',
      'cas-knowledge': 'knowledge',
      'cas-lectures': 'lectures',
      'cas-profile': 'profile',
      'cas-previous-service': 'previous_service',
      'cas-present-position': 'present_position',
      'cas-prof-dev': 'professional_development',
      'cas-publications': 'publications',
      'cas-patent': 'patent',
      'cas-prof-societies': 'professional_societies',
      'cas-qualifications': 'qualifications',
      'cas-research': 'research',
      'cas-services': 'services',
      'cas-sar': 'sar',
      'cas-training': 'training',
      'cas-main-report': 'main_report',
    };
    const tab = (subId && CAS_TAB_MAP[subId]) || 'award';
    router.push({ pathname: '/cas-iqac-report', params: { tab } });
    return true;
  }

  if (moduleId === 'job-extension' || (subId && subId.startsWith('je-'))) {
    const JE_TAB_MAP = {
      'je-approved': 'approved',
      'je-pending': 'pending',
      'je-rejected': 'rejected',
    };
    const tab = (subId && JE_TAB_MAP[subId]) || 'pending';
    router.push({ pathname: '/job-extension', params: { tab } });
    return true;
  }

  if (moduleId === 'probation') {
    router.push('/probation');
    return true;
  }

  if (moduleId === 'leave-approval') {
    router.push('/leave-approval');
    return true;
  }

  if (moduleId === 'protection') {
    router.push('/protection');
    return true;
  }

  return false;
}
