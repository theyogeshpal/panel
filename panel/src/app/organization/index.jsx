import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { organizationService } from '../../services/organizationService';
import { authService } from '../../services/authService';
import {
  UUHF_UNIVERSITIES_COLLEGES_LIST,
  COLLEGE_LOCATIONS_LIST,
  COLLEGES_ORG_MOCK,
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
} from '../../constants/mockData';

const ORG_TABS = [
  { id: 'announcement', label: 'Announcement', icon: 'megaphone-outline' },
  { id: 'announcement-types', label: 'Announcement Type', icon: 'pricetag-outline' },
  { id: 'college-donation', label: 'College Donation', icon: 'business-outline' },
  { id: 'category', label: 'Category', icon: 'pricetags-outline' },
  { id: 'department', label: 'Department', icon: 'business-outline' },
  { id: 'deduction', label: 'Deduction', icon: 'remove-circle-outline' },
  { id: 'designation', label: 'Designation', icon: 'id-card-outline' },
  { id: 'specialization', label: 'Specialization/Subject Expert', icon: 'star-outline' },
  { id: 'da', label: 'DA', icon: 'calculator-outline' },
  { id: 'employee-category', label: 'Employee Category', icon: 'people-outline' },
  { id: 'family-relation', label: 'Family Relation', icon: 'heart-outline' },
  { id: 'gpf-interest-rate', label: 'GPF Interest Rate', icon: 'trending-up-outline' },
  { id: 'grade-pays', label: 'Grade Pays', icon: 'cash-outline' },
  { id: 'grievance-category', label: 'Grievance Category', icon: 'pricetag-outline' },
  { id: 'grievance-name', label: 'Grievance Name', icon: 'hammer-outline' },
  { id: 'grievance-committee-member', label: 'Grievance Committee Member', icon: 'people-outline' },
  { id: 'colleges', label: 'Institute/College/University', icon: 'school-outline' },
  { id: 'locations', label: 'Location', icon: 'location-outline' },
  { id: 'leave-policy', label: 'Leave Policy', icon: 'calendar-outline' },
  { id: 'manage-holiday', label: 'Manage Holiday', icon: 'sunny-outline' },
  { id: 'office-shift', label: 'Office Shift', icon: 'time-outline' },
  { id: 'additional-charge', label: 'Additional Charge Type', icon: 'id-card-outline' },
  { id: 'allowances', label: 'Allowances', icon: 'cash-outline' },
  { id: 'pay-commission', label: 'Pay Commission', icon: 'scale-outline' },
  { id: 'recovery', label: 'Recovery', icon: 'refresh-outline' },
  { id: 'special-allowance', label: 'Special Allowance', icon: 'add-circle-outline' },
  { id: 'special-deduction', label: 'Special Deduction', icon: 'remove-circle-outline' },
  { id: 'sub-category', label: 'Sub Category', icon: 'pricetag-outline' },
  { id: 'sar-administrative-responsibilities', label: 'SAR Administrative Responsibilities', icon: 'shield-checkmark-outline' },
  { id: 'sar-exam-duties', label: 'SAR Exam Duties', icon: 'school-outline' },
  { id: 'tax-rebate-donation', label: 'Tax Rebate Donation', icon: 'gift-outline' },
  { id: 'title', label: 'Title', icon: 'text-outline' },
  { id: 'financial-year', label: 'Financial Year', icon: 'calendar-outline' },
  { id: 'form-16', label: 'Form 16', icon: 'document-text-outline' },
  { id: 'form-16-standard-deduction', label: 'Form 16 Standard Deduction', icon: 'document-text-outline' },
  { id: 'form-16-limit', label: 'Form 16 Limit', icon: 'document-text-outline' },
  { id: 'form-16-new-tax-regime-slab', label: 'Form 16 New Tax Regime Slab', icon: 'receipt-outline' },
  { id: 'form-16-old-tax-regime-slab', label: 'Form 16 Old Tax Regime Slab', icon: 'receipt-outline' },
  { id: 'hobbies', label: 'Hobbies', icon: 'happy-outline' },
  { id: 'form-16-life-insurance', label: 'Form 16 Life Insurance', icon: 'shield-checkmark-outline' },
];

export default function OrganizationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const isEmployee = authService.getUser()?.role_id === 2;
  const EMPLOYEE_ORG_TAB_IDS = new Set([
    'additional-charge',
    'announcement',
    'manage-holiday',
    'hobbies',
    'form-16-life-insurance',
  ]);
  const visibleOrgTabs = isEmployee
    ? ORG_TABS.filter((t) => EMPLOYEE_ORG_TAB_IDS.has(t.id))
    : ORG_TABS;
  const initialTab = params.tab || (isEmployee ? 'additional-charge' : 'announcement');

  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Announcement category filter (All Announcements, General Announcement, Academic / Examination Notice)
  const [announcementFilter, setAnnouncementFilter] = useState('All');

  // Datasets
  const [announcementsList, setAnnouncementsList] = useState([]);
  const [announcementTypesList, setAnnouncementTypesList] = useState([]);
  const [collegeDonationsList, setCollegeDonationsList] = useState([]);
  const [categoriesList, setCategoriesList] = useState([]);
  const [departmentsList, setDepartmentsList] = useState([]);
  const [chargesList, setChargesList] = useState([]);
  const [allowancesList, setAllowancesList] = useState([]);

  // Modal State for Add Department (matches DepartmentController.php)
  const [isDepartmentModalOpen, setIsDepartmentModalOpen] = useState(false);
  const [deptName, setDeptName] = useState('');
  const [deptCollege, setDeptCollege] = useState('VCSG UUHF');
  const [deptHead, setDeptHead] = useState('');
  const [deptStatus, setDeptStatus] = useState('Active');
  const [isDeptCollegeDropdownOpen, setIsDeptCollegeDropdownOpen] = useState(false);

  // Universal Edit Record Modal State
  const [editModal, setEditModal] = useState({
    visible: false,
    tab: '',
    title: '',
    resource: '',
    item: null,
    primaryLabel: 'Name',
    primaryKey: 'name',
    primaryValue: '',
    secondaryLabel: '',
    secondaryKey: '',
    secondaryValue: '',
    statusValue: 'Active',
  });

  // Modal State for Add Category (Screenshots 1 & 2)
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [categoryStatus, setCategoryStatus] = useState('Active');
  const [isCategoryStatusDropdownOpen, setIsCategoryStatusDropdownOpen] = useState(false);

  // Modal State for Add Deduction (Screenshots 1 & 2: organization/deduction)
  const [deductionsList, setDeductionsList] = useState([]);
  const [isDeductionModalOpen, setIsDeductionModalOpen] = useState(false);
  const [deductionName, setDeductionName] = useState('');
  const [deductionStatus, setDeductionStatus] = useState('Active');
  const [isDeductionStatusDropdownOpen, setIsDeductionStatusDropdownOpen] = useState(false);

  // Modal State for Add Designation (Screenshots 1 & 2: organization/designations)
  const [designationsList, setDesignationsList] = useState([]);
  const [isDesignationModalOpen, setIsDesignationModalOpen] = useState(false);
  const [designationName, setDesignationName] = useState('');
  const [designationStatus, setDesignationStatus] = useState('Active');
  const [isDesignationStatusDropdownOpen, setIsDesignationStatusDropdownOpen] = useState(false);

  // Modal State for Add Specialization/Subject Expert (Screenshots 1 & 2: hrms.vcsguuhf.ac.in/discipline)
  const [specializationsList, setSpecializationsList] = useState([]);
  const [isSpecializationModalOpen, setIsSpecializationModalOpen] = useState(false);
  const [specializationName, setSpecializationName] = useState('');
  const [specializationStatus, setSpecializationStatus] = useState('Active');
  const [isSpecializationStatusDropdownOpen, setIsSpecializationStatusDropdownOpen] = useState(false);

  // Modal State for Add DA (Screenshots 1 & 2: organization/da)
  const [dasList, setDasList] = useState([]);
  const [isDAModalOpen, setIsDAModalOpen] = useState(false);
  const [daName, setDaName] = useState('');
  const [daType, setDaType] = useState('Percentage');
  const [isDaTypeDropdownOpen, setIsDaTypeDropdownOpen] = useState(false);
  const [daStatus, setDaStatus] = useState('Active');
  const [isDaStatusDropdownOpen, setIsDaStatusDropdownOpen] = useState(false);

  // Modal State for Add Employee Category (Screenshots 1 & 2: organization/employee-type)
  const [employeeCategoriesList, setEmployeeCategoriesList] = useState([]);
  const [isEmpCatModalOpen, setIsEmpCatModalOpen] = useState(false);
  const [empCatName, setEmpCatName] = useState('');
  const [empCatStatus, setEmpCatStatus] = useState('Active');
  const [isEmpCatStatusDropdownOpen, setIsEmpCatStatusDropdownOpen] = useState(false);

  // Modal State for Add Family Relation (Screenshots 1 & 2: organization/family_relation)
  const [familyRelationsList, setFamilyRelationsList] = useState([]);
  const [isFamilyRelationModalOpen, setIsFamilyRelationModalOpen] = useState(false);
  const [familyRelationName, setFamilyRelationName] = useState('');
  const [familyRelationStatus, setFamilyRelationStatus] = useState('Active');
  const [isFamilyRelationStatusDropdownOpen, setIsFamilyRelationStatusDropdownOpen] = useState(false);

  // Modal State for Add GPF Interest Rate (Screenshots 1 & 2: organization/gpf_interest_rate)
  const [gpfInterestRatesList, setGpfInterestRatesList] = useState([]);
  const [isGpfModalOpen, setIsGpfModalOpen] = useState(false);
  const [gpfRate, setGpfRate] = useState('');
  const [gpfStatus, setGpfStatus] = useState('Active');
  const [isGpfStatusDropdownOpen, setIsGpfStatusDropdownOpen] = useState(false);

  // Modal State for Add Grade Pay (Screenshots 1 & 2: grade_pays)
  const [gradePaysList, setGradePaysList] = useState([]);
  const [isGradePayModalOpen, setIsGradePayModalOpen] = useState(false);
  const [gradePayVal, setGradePayVal] = useState('');
  const [gradePayBand, setGradePayBand] = useState('');
  const [gradePayLevel, setGradePayLevel] = useState('');
  const [gradePayStatus, setGradePayStatus] = useState('Active');
  const [isGradePayStatusDropdownOpen, setIsGradePayStatusDropdownOpen] = useState(false);

  // Modal State for Add Grievance Category (Screenshots 1 & 2: grievance-category)
  const [grievanceCategoriesList, setGrievanceCategoriesList] = useState([]);
  const [isGrievanceCategoryModalOpen, setIsGrievanceCategoryModalOpen] = useState(false);
  const [grievanceCategoryName, setGrievanceCategoryName] = useState('');

  // Modal State for Add Grievance Name (Screenshots 1 & 2: grievance-name)
  const [grievanceNamesList, setGrievanceNamesList] = useState([]);
  const [isGrievanceNameModalOpen, setIsGrievanceNameModalOpen] = useState(false);
  const [grievanceNameVal, setGrievanceNameVal] = useState('');
  const [grievanceNameCategory, setGrievanceNameCategory] = useState('SC-ST Grievance');
  const [isGrievanceNameCategoryDropdownOpen, setIsGrievanceNameCategoryDropdownOpen] = useState(false);

  // Modal State for Add / Edit Grievance Committee Member (grievance-committee-members)
  const [grievanceMembersList, setGrievanceMembersList] = useState([]);
  const [isGrievanceMemberModalOpen, setIsGrievanceMemberModalOpen] = useState(false);
  const [editingGcmId, setEditingGcmId] = useState(null);
  const [gcmCollege, setGcmCollege] = useState('Institute of Medicinal and Aromatic Plant');
  const [isGcmCollegeDropdownOpen, setIsGcmCollegeDropdownOpen] = useState(false);
  const [gcmCategory, setGcmCategory] = useState('SC-ST Grievance');
  const [isGcmCategoryDropdownOpen, setIsGcmCategoryDropdownOpen] = useState(false);
  const [gcmEmployee, setGcmEmployee] = useState('Dr. John Cena');
  const [isGcmEmployeeDropdownOpen, setIsGcmEmployeeDropdownOpen] = useState(false);
  const [gcmMemberType, setGcmMemberType] = useState('Member');
  const [isGcmMemberTypeDropdownOpen, setIsGcmMemberTypeDropdownOpen] = useState(false);
  const [gcmDepartment, setGcmDepartment] = useState('Accounts Office');
  const [gcmDesignation, setGcmDesignation] = useState('Director Research');
  const [gcmCollegeSearch, setGcmCollegeSearch] = useState('');

  // Modal State for Add / Edit Institute/College/University (organization/colleges)
  const [collegesList, setCollegesList] = useState(COLLEGES_ORG_MOCK || []);
  const [isCollegeModalOpen, setIsCollegeModalOpen] = useState(false);
  const [editingCollegeId, setEditingCollegeId] = useState(null);
  const [collegeNameInput, setCollegeNameInput] = useState('');
  const [collegeLocationInput, setCollegeLocationInput] = useState('Bharsar');
  const [collegeCountryInput, setCollegeCountryInput] = useState('India');
  const [isCollegeLocationDropdownOpen, setIsCollegeLocationDropdownOpen] = useState(false);
  const [collegeStatusInput, setCollegeStatusInput] = useState('Active');
  const [isCollegeStatusDropdownOpen, setIsCollegeStatusDropdownOpen] = useState(false);

  // Modal State for Add / Edit Location (organization/locations)
  const [locationsList, setLocationsList] = useState([]);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [editingLocationId, setEditingLocationId] = useState(null);
  const [locName, setLocName] = useState('');
  const [locAddress1, setLocAddress1] = useState('');
  const [locAddress2, setLocAddress2] = useState('');
  const [locCity, setLocCity] = useState('');
  const [locState, setLocState] = useState('');
  const [locCountry, setLocCountry] = useState('');
  const [isLocCountryDropdownOpen, setIsLocCountryDropdownOpen] = useState(false);
  const [locZip, setLocZip] = useState('');
  const [locStatus, setLocStatus] = useState('');
  const [isLocStatusDropdownOpen, setIsLocStatusDropdownOpen] = useState(false);

  // Leave Policy State (Screenshots: organization/leave-policy)
  const [leavePoliciesList, setLeavePoliciesList] = useState([]);
  const [leaveTypesList, setLeaveTypesList] = useState([
    'Earned Leave',
    'Maternity Leave',
    'Half Pay Leave',
    'Casual Leave',
    'Medical Leave',
    'Special Casual Leave',
  ]);
  const [isLeavePolicyModalOpen, setIsLeavePolicyModalOpen] = useState(false);
  const [editingLeavePolicyId, setEditingLeavePolicyId] = useState(null);
  const [lpLeaveType, setLpLeaveType] = useState('');
  const [isLpLeaveTypeDropdownOpen, setIsLpLeaveTypeDropdownOpen] = useState(false);
  const [lpTotalDays, setLpTotalDays] = useState('15');
  const [lpCarryForward, setLpCarryForward] = useState('0');
  const [lpCarryForwardLimit, setLpCarryForwardLimit] = useState('0');
  const [lpRemarks, setLpRemarks] = useState('0');
  const [lpStatus, setLpStatus] = useState('Active');
  const [isLpStatusDropdownOpen, setIsLpStatusDropdownOpen] = useState(false);

  // Holiday State (Screenshots: organization/holidays)
  const [holidaysList, setHolidaysList] = useState([]);
  const [holidayCollegesList, setHolidayCollegesList] = useState([
    { id: 1, name: 'VCSG UUHF' },
    { id: 2, name: 'College of Horticulture' },
    { id: 3, name: 'College of Forestry' },
    { id: 4, name: 'Institute of Medicinal and Aromatic Plant' },
  ]);
  const [holidaySelectedYear, setHolidaySelectedYear] = useState('All');
  const [holidayAvailableYears, setHolidayAvailableYears] = useState(['2026', '2025']);
  const [isHolidayModalOpen, setIsHolidayModalOpen] = useState(false);
  const [editingHolidayId, setEditingHolidayId] = useState(null);
  const [isViewHolidayModalOpen, setIsViewHolidayModalOpen] = useState(false);
  const [viewingHoliday, setViewingHoliday] = useState(null);
  const [holEventName, setHolEventName] = useState('');
  const [holCollegeId, setHolCollegeId] = useState(null);
  const [holCollegeName, setHolCollegeName] = useState('');
  const [isHolCollegeDropdownOpen, setIsHolCollegeDropdownOpen] = useState(false);
  const [holDescription, setHolDescription] = useState('');
  const [holStartDate, setHolStartDate] = useState('');
  const [holEndDate, setHolEndDate] = useState('');
  const [holStatus, setHolStatus] = useState('Active');
  const [isHolStatusDropdownOpen, setIsHolStatusDropdownOpen] = useState(false);

  // Office Shift State (Screenshots: organization/office_shift)
  const [officeShiftsList, setOfficeShiftsList] = useState(OFFICE_SHIFTS_ORG_MOCK || []);
  const [isOfficeShiftModalOpen, setIsOfficeShiftModalOpen] = useState(false);
  const [editingOfficeShiftId, setEditingOfficeShiftId] = useState(null);
  const [osShiftName, setOsShiftName] = useState('');
  const [osShiftIn, setOsShiftIn] = useState('');
  const [osShiftOut, setOsShiftOut] = useState('');
  const [osRelaxationPeriod, setOsRelaxationPeriod] = useState('');

  // 15 New Organization Modules State (Preloaded with mocks, synced via API)
  const [payCommissionsList, setPayCommissionsList] = useState(PAY_COMMISSIONS_ORG_MOCK || []);
  const [recoveriesList, setRecoveriesList] = useState(RECOVERIES_ORG_MOCK || []);
  const [specialAllowancesList, setSpecialAllowancesList] = useState(SPECIAL_ALLOWANCES_ORG_MOCK || []);
  const [specialDeductionsList, setSpecialDeductionsList] = useState(SPECIAL_DEDUCTIONS_ORG_MOCK || []);
  const [subCategoriesList, setSubCategoriesList] = useState(SUB_CATEGORIES_ORG_MOCK || []);
  const [sarAdminResponsibilitiesList, setSarAdminResponsibilitiesList] = useState(SAR_ADMIN_RESPONSIBILITIES_ORG_MOCK || []);
  const [sarExamDutiesList, setSarExamDutiesList] = useState(SAR_EXAM_DUTIES_ORG_MOCK || []);
  const [taxRebateDonationsList, setTaxRebateDonationsList] = useState(TAX_REBATE_DONATIONS_ORG_MOCK || []);
  const [titlesList, setTitlesList] = useState(TITLES_ORG_MOCK || []);
  const [financialYearsList, setFinancialYearsList] = useState(FINANCIAL_YEARS_ORG_MOCK || []);
  const [form16List, setForm16List] = useState(FORM16_ORG_MOCK || []);
  const [form16StandardDeductionsList, setForm16StandardDeductionsList] = useState(FORM16_STANDARD_DEDUCTIONS_ORG_MOCK || []);
  const [form16LimitsList, setForm16LimitsList] = useState(FORM16_LIMITS_ORG_MOCK || []);
  const [form16NewTaxRegimeSlabsList, setForm16NewTaxRegimeSlabsList] = useState(FORM16_NEW_TAX_REGIME_SLABS_ORG_MOCK || []);
  const [form16OldTaxRegimeSlabsList, setForm16OldTaxRegimeSlabsList] = useState(FORM16_OLD_TAX_REGIME_SLABS_ORG_MOCK || []);

  // Universal Add Master Modal State
  const [addMasterModal, setAddMasterModal] = useState({
    visible: false,
    tab: '',
    title: '',
    primaryLabel: '',
    primaryValue: '',
    primaryPlaceholder: '',
    secondaryLabel: '',
    secondaryValue: '',
    secondaryPlaceholder: '',
    tertiaryLabel: '',
    tertiaryValue: '',
    tertiaryPlaceholder: '',
    hasStatus: false,
    hasCollege: false,
    hasFinancialYear: false,
    selectedCollegeId: null,
    selectedCollegeName: '',
    selectedFyId: 1,
    selectedFyName: '2026-27',
    statusValue: 'Active',
    isStatusDropdownOpen: false,
    isCollegeDropdownOpen: false,
    isFyDropdownOpen: false,
  });

  // Modal State for Add College Donation (Screenshots 2 & 3)
  const [isDonationModalOpen, setIsDonationModalOpen] = useState(false);
  const [donationTitle, setDonationTitle] = useState('');
  const [donationCollege, setDonationCollege] = useState('VCSG UUHF');
  const [isDonationCollegeDropdownOpen, setIsDonationCollegeDropdownOpen] = useState(false);
  const [collegeSearchQuery, setCollegeSearchQuery] = useState('');

  // Modal State for Add Announcement Type (Screenshot 2: announcement-types)
  const [isAnnTypeModalOpen, setIsAnnTypeModalOpen] = useState(false);
  const [annTypeName, setAnnTypeName] = useState('');
  const [annTypeStatus, setAnnTypeStatus] = useState('Active');

  // Modal State for Add Additional Charge Type (Screenshot 2)
  const [isChargeModalOpen, setIsChargeModalOpen] = useState(false);
  const [chargeName, setChargeName] = useState('');
  const [chargeStatus, setChargeStatus] = useState('Active');

  // Modal State for Add Allowance (Screenshot 4)
  const [isAllowanceModalOpen, setIsAllowanceModalOpen] = useState(false);
  const [allowanceName, setAllowanceName] = useState('');
  const [allowanceStatus, setAllowanceStatus] = useState('Active');

  // Modal State for Add Announcement (Screenshot 2 in latest request)
  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);
  const [annForm, setAnnForm] = useState({
    title: '',
    summary: '',
    startDate: '21-10-2026',
    endDate: '31-10-2026',
    description: '',
    institute: 'College of Horticulture',
    department: 'Basic and Social Sciences',
    notify: true,
    status: 'Active',
    announcementType: 'Academic / Examination Notice',
  });

  useEffect(() => {
    if (params.tab && params.tab !== activeTab) {
      setActiveTab(params.tab);
    }
  }, [params.tab]);

  const loadedTabsRef = React.useRef({});

  useEffect(() => {
    organizationService.getColleges({}).then((res) => {
      if (res && res.data && res.data.length > 0) {
        setCollegesList(res.data);
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    if (!loadedTabsRef.current[activeTab]) {
      setLoading(true);
    }
    try {
      if (activeTab === 'announcement') {
        const res = await organizationService.getAnnouncements({
          search: searchQuery,
          category: announcementFilter,
        });
        if (res.data) setAnnouncementsList(res.data);
      } else if (activeTab === 'announcement-types') {
        const res = await organizationService.getAnnouncementTypes({ search: searchQuery });
        if (res.data) setAnnouncementTypesList(res.data);
      } else if (activeTab === 'college-donation') {
        const res = await organizationService.getCollegeDonations({ search: searchQuery });
        if (res.data) setCollegeDonationsList(res.data);
      } else if (activeTab === 'category') {
        const res = await organizationService.getCategories({ search: searchQuery });
        if (res.data) setCategoriesList(res.data);
      } else if (activeTab === 'department') {
        const res = await organizationService.getDepartments({ search: searchQuery });
        if (res.data) setDepartmentsList(res.data);
      } else if (activeTab === 'deduction') {
        const res = await organizationService.getDeductions({ search: searchQuery });
        if (res.data) setDeductionsList(res.data);
      } else if (activeTab === 'designation') {
        const res = await organizationService.getDesignations({ search: searchQuery });
        if (res.data) setDesignationsList(res.data);
      } else if (activeTab === 'specialization') {
        const res = await organizationService.getSpecializations({ search: searchQuery });
        if (res.data) setSpecializationsList(res.data);
      } else if (activeTab === 'da') {
        const res = await organizationService.getDAs({ search: searchQuery });
        if (res.data) setDasList(res.data);
      } else if (activeTab === 'employee-category') {
        const res = await organizationService.getEmployeeCategories({ search: searchQuery });
        if (res.data) setEmployeeCategoriesList(res.data);
      } else if (activeTab === 'family-relation') {
        const res = await organizationService.getFamilyRelations({ search: searchQuery });
        if (res.data) setFamilyRelationsList(res.data);
      } else if (activeTab === 'gpf-interest-rate') {
        const res = await organizationService.getGpfInterestRates({ search: searchQuery });
        if (res.data) setGpfInterestRatesList(res.data);
      } else if (activeTab === 'grade-pays') {
        const res = await organizationService.getGradePays({ search: searchQuery });
        if (res.data) setGradePaysList(res.data);
      } else if (activeTab === 'grievance-category') {
        const res = await organizationService.getGrievanceCategories({ search: searchQuery });
        if (res.data) setGrievanceCategoriesList(res.data);
      } else if (activeTab === 'grievance-name') {
        const res = await organizationService.getGrievanceNames({ search: searchQuery });
        if (res.data) setGrievanceNamesList(res.data);
      } else if (activeTab === 'grievance-committee-member') {
        const res = await organizationService.getGrievanceCommitteeMembers({ search: searchQuery });
        if (res.data) setGrievanceMembersList(res.data);
      } else if (activeTab === 'colleges') {
        const res = await organizationService.getColleges({ search: searchQuery });
        if (res.data) setCollegesList(res.data);
      } else if (activeTab === 'locations') {
        const res = await organizationService.getLocations({ search: searchQuery });
        if (res.data) setLocationsList(res.data);
      } else if (activeTab === 'leave-policy') {
        const res = await organizationService.getLeavePolicies({ search: searchQuery });
        if (res.data) setLeavePoliciesList(res.data);
        if (res.meta?.leave_types) setLeaveTypesList(res.meta.leave_types);
      } else if (activeTab === 'manage-holiday') {
        const res = await organizationService.getHolidays({ search: searchQuery, year: holidaySelectedYear });
        if (res.data) setHolidaysList(res.data);
        if (res.meta?.colleges) setHolidayCollegesList(res.meta.colleges);
        if (res.meta?.years) setHolidayAvailableYears(res.meta.years);
      } else if (activeTab === 'office-shift') {
        const res = await organizationService.getOfficeShifts({ search: searchQuery });
        if (res.data) setOfficeShiftsList(res.data);
      } else if (activeTab === 'additional-charge') {
        const res = await organizationService.getAdditionalChargeTypes({ search: searchQuery });
        if (res.data) setChargesList(res.data);
      } else if (activeTab === 'allowances') {
        const res = await organizationService.getAllowances({ search: searchQuery });
        if (res.data) setAllowancesList(res.data);
      } else if (activeTab === 'pay-commission') {
        const res = await organizationService.getPayCommissions({ search: searchQuery });
        if (res.data) setPayCommissionsList(res.data);
      } else if (activeTab === 'recovery') {
        const res = await organizationService.getRecoveries({ search: searchQuery });
        if (res.data) setRecoveriesList(res.data);
      } else if (activeTab === 'special-allowance') {
        const res = await organizationService.getSpecialAllowances({ search: searchQuery });
        if (res.data) setSpecialAllowancesList(res.data);
      } else if (activeTab === 'special-deduction') {
        const res = await organizationService.getSpecialDeductions({ search: searchQuery });
        if (res.data) setSpecialDeductionsList(res.data);
      } else if (activeTab === 'sub-category') {
        const res = await organizationService.getSubCategories({ search: searchQuery });
        if (res.data) setSubCategoriesList(res.data);
      } else if (activeTab === 'sar-administrative-responsibilities') {
        const res = await organizationService.getSarAdministrativeResponsibilities({ search: searchQuery });
        if (res.data) setSarAdminResponsibilitiesList(res.data);
      } else if (activeTab === 'sar-exam-duties') {
        const res = await organizationService.getSarExamDuties({ search: searchQuery });
        if (res.data) setSarExamDutiesList(res.data);
      } else if (activeTab === 'tax-rebate-donation') {
        const res = await organizationService.getTaxRebateDonations({ search: searchQuery });
        if (res.data) setTaxRebateDonationsList(res.data);
      } else if (activeTab === 'title') {
        const res = await organizationService.getTitles({ search: searchQuery });
        if (res.data) setTitlesList(res.data);
      } else if (activeTab === 'financial-year') {
        const res = await organizationService.getFinancialYears({ search: searchQuery });
        if (res.data) setFinancialYearsList(res.data);
      } else if (activeTab === 'form-16') {
        const res = await organizationService.getForm16({ search: searchQuery });
        if (res.data) setForm16List(res.data);
      } else if (activeTab === 'form-16-standard-deduction') {
        const res = await organizationService.getForm16StandardDeductions({ search: searchQuery });
        if (res.data) setForm16StandardDeductionsList(res.data);
      } else if (activeTab === 'form-16-limit') {
        const res = await organizationService.getForm16Limits({ search: searchQuery });
        if (res.data) setForm16LimitsList(res.data);
      } else if (activeTab === 'form-16-new-tax-regime-slab') {
        const res = await organizationService.getForm16NewTaxRegimeSlabs({ search: searchQuery });
        if (res.data) setForm16NewTaxRegimeSlabsList(res.data);
      } else if (activeTab === 'form-16-old-tax-regime-slab') {
        const res = await organizationService.getForm16OldTaxRegimeSlabs({ search: searchQuery });
        if (res.data) setForm16OldTaxRegimeSlabsList(res.data);
      }
    } catch (err) {
      console.warn('Error loading organization data:', err);
    } finally {
      loadedTabsRef.current[activeTab] = true;
      setLoading(false);
    }
  };

  const handleAddChargeType = async () => {
    if (!chargeName.trim()) {
      Alert.alert('Required Field', 'Please enter Additional Charge Type name.');
      return;
    }
    setSaving(true);
    try {
      const res = await organizationService.addAdditionalChargeType({
        charge_type_name: chargeName.trim(),
        status: chargeStatus,
      });
      Alert.alert('Success', res.message || 'Additional Charge Type added successfully.');
      setIsChargeModalOpen(false);
      setChargeName('');
      setChargeStatus('Active');
      loadData();
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to add charge type.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddAllowance = async () => {
    if (!allowanceName.trim()) {
      Alert.alert('Required Field', 'Please enter Allowance name.');
      return;
    }
    if (!/^[a-zA-Z\s\.\(\)\-]+$/.test(allowanceName.trim())) {
      Alert.alert(
        'Validation Error',
        'Enter only alphabetic characters. No numbers or special characters.'
      );
      return;
    }
    setSaving(true);
    try {
      const res = await organizationService.addAllowance({
        name: allowanceName.trim(),
        status: allowanceStatus,
      });
      Alert.alert('Success', res.message || 'Allowance added successfully.');
      setIsAllowanceModalOpen(false);
      setAllowanceName('');
      setAllowanceStatus('Active');
      loadData();
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to add allowance.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddAnnouncement = async () => {
    if (!annForm.title.trim()) {
      Alert.alert('Required Field', 'Please enter Announcement Title.');
      return;
    }
    setSaving(true);
    try {
      const res = await organizationService.addAnnouncement({
        title: annForm.title.trim(),
        summary: annForm.summary.trim(),
        start_date: annForm.startDate,
        end_date: annForm.endDate,
        description: annForm.description.trim(),
        institute: annForm.institute,
        department: annForm.department,
        is_notify: annForm.notify ? 1 : 0,
        status: annForm.status,
        announcement_type: annForm.announcementType,
      });
      Alert.alert('Success', res.message || 'Announcement added successfully.');
      setIsAnnouncementModalOpen(false);
      setAnnForm({
        title: '',
        summary: '',
        startDate: '21-10-2026',
        endDate: '31-10-2026',
        description: '',
        institute: 'College of Horticulture',
        department: 'Basic and Social Sciences',
        notify: true,
        status: 'Active',
        announcementType: 'Academic / Examination Notice',
      });
      loadData();
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to add announcement.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddAnnouncementType = async () => {
    if (!annTypeName.trim()) {
      Alert.alert('Required Field', 'Please enter Announcement Type name.');
      return;
    }
    setSaving(true);
    try {
      const res = await organizationService.addAnnouncementType({
        name: annTypeName.trim(),
        status: annTypeStatus,
      });
      Alert.alert('Success', res.message || 'Announcement Type added successfully.');
      setIsAnnTypeModalOpen(false);
      setAnnTypeName('');
      setAnnTypeStatus('Active');
      loadData();
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to add announcement type.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCollegeDonation = async () => {
    if (!donationTitle.trim()) {
      Alert.alert('Required Field', 'Please enter Donation Tittle.');
      return;
    }
    if (!/^[a-zA-Z\s\.\(\)\-]+$/.test(donationTitle.trim())) {
      Alert.alert(
        'Validation Error',
        'Enter only alphabetic characters. No numbers or special characters.'
      );
      return;
    }
    setSaving(true);
    try {
      const res = await organizationService.addCollegeDonation({
        title: donationTitle.trim(),
        college: donationCollege,
      });
      Alert.alert('Success', res.message || 'College Donation added successfully.');
      setIsDonationModalOpen(false);
      setDonationTitle('');
      setDonationCollege('VCSG UUHF');
      loadData();
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to add college donation.');
    } finally {
      setSaving(false);
    }
  };

  const filteredAnnouncements = announcementsList.filter((item) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      (item.title && item.title.toLowerCase().includes(q)) ||
      (item.summary && item.summary.toLowerCase().includes(q)) ||
      (item.published_for && item.published_for.toLowerCase().includes(q));
    const matchesFilter =
      announcementFilter === 'All' ||
      (item.announcement_type &&
        item.announcement_type.toLowerCase().includes(announcementFilter.toLowerCase()));
    return matchesSearch && matchesFilter;
  });

  const filteredCharges = chargesList.filter((item) => {
    const q = searchQuery.toLowerCase();
    return item.charge_type_name && item.charge_type_name.toLowerCase().includes(q);
  });

  const filteredAllowances = allowancesList.filter((item) => {
    const q = searchQuery.toLowerCase();
    return item.name && item.name.toLowerCase().includes(q);
  });

  const handleAddCategory = async () => {
    if (!categoryName.trim()) {
      Alert.alert('Required Field', 'Please enter Category name.');
      return;
    }
    setSaving(true);
    try {
      const res = await organizationService.addCategory({
        name: categoryName.trim(),
        status: categoryStatus,
      });
      Alert.alert('Success', res.message || 'Category created successfully.');
      setIsCategoryModalOpen(false);
      setCategoryName('');
      setCategoryStatus('Active');
      loadData();
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to add Category.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddDeduction = async () => {
    if (!deductionName.trim()) {
      Alert.alert('Required Field', 'Please enter Deduction name.');
      return;
    }
    if (!/^[a-zA-Z\s\.\(\)\-]+$/.test(deductionName.trim())) {
      Alert.alert(
        'Validation Error',
        'Enter only alphabetic characters. No numbers or special characters.'
      );
      return;
    }
    setSaving(true);
    try {
      const res = await organizationService.addDeduction({
        name: deductionName.trim(),
        status: deductionStatus,
      });
      Alert.alert('Success', res.message || 'Deduction created successfully.');
      setIsDeductionModalOpen(false);
      setDeductionName('');
      setDeductionStatus('Active');
      loadData();
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to add Deduction.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddDesignation = async () => {
    if (!designationName.trim()) {
      Alert.alert('Required Field', 'Please enter Designation name.');
      return;
    }
    setSaving(true);
    try {
      const res = await organizationService.addDesignation({
        name: designationName.trim(),
        designation: designationName.trim(),
        status: designationStatus,
      });
      Alert.alert('Success', res.message || 'Designation created successfully.');
      setIsDesignationModalOpen(false);
      setDesignationName('');
      setDesignationStatus('Active');
      loadData();
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to add Designation.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSpecialization = async () => {
    if (!specializationName.trim()) {
      Alert.alert('Required Field', 'Please enter Specialization name.');
      return;
    }
    setSaving(true);
    try {
      const res = await organizationService.addSpecialization({
        name: specializationName.trim(),
        discipline_name: specializationName.trim(),
        status: specializationStatus,
      });
      Alert.alert('Success', res.message || 'Specialization created successfully.');
      setIsSpecializationModalOpen(false);
      setSpecializationName('');
      setSpecializationStatus('Active');
      loadData();
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to add Specialization.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddDA = async () => {
    if (!daName.trim()) {
      Alert.alert('Required Field', 'Please enter DA value.');
      return;
    }
    setSaving(true);
    try {
      const res = await organizationService.addDA({
        name: daName.trim(),
        da: daName.trim(),
        da_type: daType,
        status: daStatus,
      });
      Alert.alert('Success', res.message || 'New DA added successfully.');
      setIsDAModalOpen(false);
      setDaName('');
      setDaType('Percentage');
      setDaStatus('Active');
      loadData();
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to add DA.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddEmployeeCategory = async () => {
    if (!empCatName.trim()) {
      Alert.alert('Required Field', 'Please enter Employee Category name.');
      return;
    }
    setSaving(true);
    try {
      const res = await organizationService.addEmployeeCategory({
        name: empCatName.trim(),
        status: empCatStatus,
      });
      Alert.alert('Success', res.message || 'Employee Category created successfully.');
      setIsEmpCatModalOpen(false);
      setEmpCatName('');
      setEmpCatStatus('Active');
      loadData();
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to add Employee Category.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddFamilyRelation = async () => {
    if (!familyRelationName.trim()) {
      Alert.alert('Required Field', 'Please enter Family Relation name.');
      return;
    }
    setSaving(true);
    try {
      const res = await organizationService.addFamilyRelation({
        name: familyRelationName.trim(),
        relation: familyRelationName.trim(),
        status: familyRelationStatus,
      });
      Alert.alert('Success', res.message || 'Family Relation created successfully.');
      setIsFamilyRelationModalOpen(false);
      setFamilyRelationName('');
      setFamilyRelationStatus('Active');
      loadData();
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to add Family Relation.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddGpfInterestRate = async () => {
    if (!gpfRate.trim()) {
      Alert.alert('Required Field', 'Please enter GPF Interest Rate value.');
      return;
    }
    setSaving(true);
    try {
      const res = await organizationService.addGpfInterestRate({
        name: gpfRate.trim(),
        rate: gpfRate.trim(),
        status: gpfStatus,
      });
      Alert.alert('Success', res.message || 'GPF Interest Rate added successfully.');
      setIsGpfModalOpen(false);
      setGpfRate('');
      setGpfStatus('Active');
      loadData();
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to add GPF Interest Rate.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddGradePay = async () => {
    if (!gradePayVal.trim()) {
      Alert.alert('Validation Error', 'Grade Pay is required.');
      return;
    }
    if (!gradePayBand.trim()) {
      Alert.alert('Validation Error', 'Pay Band is required.');
      return;
    }
    if (!gradePayLevel.trim()) {
      Alert.alert('Validation Error', 'Level is required.');
      return;
    }
    try {
      setSaving(true);
      const res = await organizationService.addGradePay({
        grade_pay: gradePayVal.trim(),
        pay_band: gradePayBand.trim(),
        level: gradePayLevel.trim(),
        status: gradePayStatus,
      });
      Alert.alert('Success', res.message || 'Grade Pay added successfully.');
      setIsGradePayModalOpen(false);
      setGradePayVal('');
      setGradePayBand('');
      setGradePayLevel('');
      setGradePayStatus('Active');
      loadData();
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to add Grade Pay.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddGrievanceCategory = async () => {
    if (!grievanceCategoryName.trim()) {
      Alert.alert('Validation Error', 'Grievance Category Name is required.');
      return;
    }
    try {
      setSaving(true);
      const res = await organizationService.addGrievanceCategory({
        name: grievanceCategoryName.trim(),
      });
      Alert.alert('Success', res.message || 'Grievance Category added successfully.');
      setIsGrievanceCategoryModalOpen(false);
      setGrievanceCategoryName('');
      loadData();
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to add Grievance Category.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddGrievanceName = async () => {
    if (!grievanceNameVal.trim()) {
      Alert.alert('Validation Error', 'Grievance Name is required.');
      return;
    }
    if (!grievanceNameCategory.trim()) {
      Alert.alert('Validation Error', 'Grievance Category is required.');
      return;
    }
    try {
      setSaving(true);
      const res = await organizationService.addGrievanceName({
        name: grievanceNameVal.trim(),
        grievance_category_name: grievanceNameCategory,
        category_name: grievanceNameCategory,
      });
      Alert.alert('Success', res.message || 'Grievance Name added successfully.');
      setIsGrievanceNameModalOpen(false);
      setGrievanceNameVal('');
      setGrievanceNameCategory('SC-ST Grievance');
      loadData();
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to add Grievance Name.');
    } finally {
      setSaving(false);
    }
  };

  const filteredAnnTypes = announcementTypesList.filter((item) => {
    const q = searchQuery.toLowerCase();
    return item.name && item.name.toLowerCase().includes(q);
  });

  const filteredDonations = collegeDonationsList.filter((item) => {
    const q = searchQuery.toLowerCase();
    return item.name && item.name.toLowerCase().includes(q);
  });

    const filteredDepartments = departmentsList.filter((item) => {
    const q = searchQuery.toLowerCase();
    return (
      (item.department_name && item.department_name.toLowerCase().includes(q)) ||
      (item.college_name && item.college_name.toLowerCase().includes(q)) ||
      (item.department_head_name && item.department_head_name.toLowerCase().includes(q))
    );
  });

  const handleAddDepartment = async () => {
    if (!deptName.trim()) {
      Alert.alert('Required Field', 'Please enter Department Name.');
      return;
    }
    setSaving(true);
    try {
      const res = await organizationService.addDepartment({
        department_name: deptName.trim(),
        college_name: deptCollege,
        department_head_name: deptHead.trim() || 'Not Assigned',
        status: deptStatus,
      });
      Alert.alert('Success', res.message || 'Department added successfully.');
      setIsDepartmentModalOpen(false);
      setDeptName('');
      setDeptHead('');
      setDeptStatus('Active');
      if (res.data) {
        setDepartmentsList((prev) => [res.data, ...prev]);
      } else {
        loadData();
      }
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to add department.');
    } finally {
      setSaving(false);
    }
  };

  const EDIT_CONFIG_MAP = {
    announcement: { title: 'Edit Announcement', resource: 'announcements', primaryLabel: 'Title', primaryKey: 'title', secondaryLabel: 'Summary', secondaryKey: 'summary' },
    'announcement-types': { title: 'Edit Announcement Type', resource: 'announcement-types', primaryLabel: 'Announcement Type', primaryKey: 'name' },
    'college-donation': { title: 'Edit College Donation', resource: 'college-donations', primaryLabel: 'Donation Title', primaryKey: 'donation_tittle', secondaryLabel: 'College', secondaryKey: 'college_name' },
    category: { title: 'Edit Category', resource: 'categories', primaryLabel: 'Category Name', primaryKey: 'name' },
    department: { title: 'Edit Department', resource: 'departments', primaryLabel: 'Department Name', primaryKey: 'department_name', secondaryLabel: 'Department Head', secondaryKey: 'department_head_name' },
    deduction: { title: 'Edit Deduction', resource: 'deductions', primaryLabel: 'Deduction Name', primaryKey: 'name' },
    designation: { title: 'Edit Designation', resource: 'designations', primaryLabel: 'Designation Name', primaryKey: 'designation_name' },
    specialization: { title: 'Edit Specialization', resource: 'specializations', primaryLabel: 'Specialization / Discipline', primaryKey: 'discipline_name' },
    da: { title: 'Edit DA Rate', resource: 'da', primaryLabel: 'DA Percentage (%)', primaryKey: 'name', secondaryLabel: 'DA Type', secondaryKey: 'type' },
    'employee-category': { title: 'Edit Employee Category', resource: 'employee-categories', primaryLabel: 'Employee Category', primaryKey: 'name' },
    'family-relation': { title: 'Edit Family Relation', resource: 'family-relations', primaryLabel: 'Family Relation', primaryKey: 'name' },
    'gpf-interest-rate': { title: 'Edit GPF Interest Rate', resource: 'gpf-interest-rates', primaryLabel: 'Interest Rate (%)', primaryKey: 'name' },
    'grade-pays': { title: 'Edit Grade Pay', resource: 'grade-pays', primaryLabel: 'Grade Pay', primaryKey: 'grade_pay_name', secondaryLabel: 'Pay Band', secondaryKey: 'pay_band' },
    'grievance-category': { title: 'Edit Grievance Category', resource: 'grievance-categories', primaryLabel: 'Grievance Category', primaryKey: 'name' },
    'grievance-name': { title: 'Edit Grievance Name', resource: 'grievance-names', primaryLabel: 'Grievance Name', primaryKey: 'name' },
    'additional-charge': { title: 'Edit Additional Charge Type', resource: 'additional-charge-types', primaryLabel: 'Charge Type Name', primaryKey: 'charge_type_name' },
    allowances: { title: 'Edit Allowance', resource: 'allowances', primaryLabel: 'Allowance Name', primaryKey: 'name' },
    'pay-commission': { title: 'Edit Pay Commission', resource: 'pay-commissions', primaryLabel: 'Pay Commission Name', primaryKey: 'paycommission_name' },
    recovery: { title: 'Edit Recovery', resource: 'recoveries', primaryLabel: 'Recovery Name', primaryKey: 'name' },
    'special-allowance': { title: 'Edit Special Allowance', resource: 'special-allowances', primaryLabel: 'Special Allowance Name', primaryKey: 'name' },
    'special-deduction': { title: 'Edit Special Deduction', resource: 'special-deductions', primaryLabel: 'Special Deduction Name', primaryKey: 'name' },
    'sub-category': { title: 'Edit Sub Category', resource: 'sub-categories', primaryLabel: 'Sub Category Name', primaryKey: 'name' },
    'sar-administrative-responsibilities': { title: 'Edit SAR Administrative Responsibility', resource: 'sar-administrative-responsibilities', primaryLabel: 'Nature of Activity', primaryKey: 'nature_of_activity', secondaryLabel: 'Level', secondaryKey: 'level' },
    'sar-exam-duties': { title: 'Edit SAR Exam Duty', resource: 'sar-exam-duties', primaryLabel: 'Duty Name', primaryKey: 'duty_name', secondaryLabel: 'Level', secondaryKey: 'level' },
    'tax-rebate-donation': { title: 'Edit Donation', resource: 'tax-rebate-donations', primaryLabel: 'Donation Name', primaryKey: 'name' },
    'title': { title: 'Edit Title', resource: 'titles', primaryLabel: 'Title / Prefix', primaryKey: 'prefix_name' },
    'financial-year': { title: 'Edit Financial Year', resource: 'financial-years', primaryLabel: 'Financial Year', primaryKey: 'name' },
    'form-16': { title: 'Edit Form 16', resource: 'form-16', primaryLabel: 'PAN No.', primaryKey: 'pan_no', secondaryLabel: 'TAN No.', secondaryKey: 'tan_no' },
    'form-16-standard-deduction': { title: 'Edit Form 16 Standard Deduction', resource: 'form-16-standard-deductions', primaryLabel: 'Standard Deduction Amount', primaryKey: 'standard_deduction', secondaryLabel: 'UDA Exempt', secondaryKey: 'uda_exempt' },
    'form-16-limit': { title: 'Edit Form 16 Limit', resource: 'form-16-limits', primaryLabel: 'Limit Type', primaryKey: 'type', secondaryLabel: 'Max Limit (₹)', secondaryKey: 'max' },
    'form-16-new-tax-regime-slab': { title: 'Edit Form 16 New Tax Regime Slab', resource: 'form-16-new-tax-regime-slabs', primaryLabel: 'Tax Slab', primaryKey: 'type', secondaryLabel: 'Tax Rate (%)', secondaryKey: 'percentage' },
    'form-16-old-tax-regime-slab': { title: 'Edit Form 16 Old Tax Regime Slab', resource: 'form-16-old-tax-regime-slabs', primaryLabel: 'Tax Slab', primaryKey: 'type', secondaryLabel: 'Tax Rate (%)', secondaryKey: 'percentage' },
  };

  const openEditModal = (tab, item) => {
    const cfg = EDIT_CONFIG_MAP[tab];
    if (!cfg || !item) return;
    const primaryVal = item[cfg.primaryKey] ?? item.name ?? item.title ?? item.grade_pay ?? '';
    const secondaryVal = cfg.secondaryKey ? (item[cfg.secondaryKey] ?? '') : '';
    setEditModal({
      visible: true,
      tab,
      title: cfg.title,
      resource: cfg.resource,
      item,
      primaryLabel: cfg.primaryLabel,
      primaryKey: cfg.primaryKey,
      primaryValue: String(primaryVal),
      secondaryLabel: cfg.secondaryLabel || '',
      secondaryKey: cfg.secondaryKey || '',
      secondaryValue: String(secondaryVal),
      statusValue: item.status || 'Active',
    });
  };

  const handleSaveEdit = async () => {
    if (!editModal.primaryValue.trim()) {
      Alert.alert('Required Field', `Please enter ${editModal.primaryLabel}.`);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        [editModal.primaryKey]: editModal.primaryValue.trim(),
        status: editModal.statusValue,
      };
      if (editModal.primaryKey !== 'name' && !editModal.secondaryKey) {
        payload.name = editModal.primaryValue.trim();
      }
      if (editModal.tab === 'designation' || editModal.tab === 'specialization') {
        payload.name = editModal.primaryValue.trim();
      }
      if (editModal.tab === 'grade-pays') {
        payload.grade_pay = editModal.primaryValue.trim();
        payload.grade_pay_band = editModal.secondaryValue.trim();
      }
      if (editModal.secondaryKey) {
        payload[editModal.secondaryKey] = editModal.secondaryValue.trim();
      }

      const res = await organizationService.updateRecord(
        editModal.resource,
        editModal.item.id,
        payload
      );

      const updater = (list) =>
        list.map((row) => (row.id === editModal.item.id ? { ...row, ...payload } : row));

      if (editModal.tab === 'pay-commission') {
        payload.paycommission_name = editModal.primaryValue.trim();
      }
      if (editModal.tab === 'title') {
        payload.prefix_name = editModal.primaryValue.trim();
      }
      if (editModal.tab === 'sar-administrative-responsibilities') {
        payload.nature_of_activity = editModal.primaryValue.trim();
        payload.level = editModal.secondaryValue.trim();
      }
      if (editModal.tab === 'sar-exam-duties') {
        payload.duty_name = editModal.primaryValue.trim();
        payload.level = editModal.secondaryValue.trim();
      }
      if (editModal.tab === 'form-16') {
        payload.pan_no = editModal.primaryValue.trim();
        payload.tan_no = editModal.secondaryValue.trim();
        if (editModal.item?.college_id) payload.college_id = editModal.item.college_id;
        if (editModal.item?.college_name) payload.college_name = editModal.item.college_name;
      }
      if (editModal.tab === 'form-16-standard-deduction') {
        payload.standard_deduction = editModal.primaryValue.trim();
        payload.uda_exempt = editModal.secondaryValue.trim();
        if (editModal.item?.financial_year_id) payload.financial_year_id = editModal.item.financial_year_id;
        if (editModal.item?.financial_year) payload.financial_year = editModal.item.financial_year;
      }
      if (editModal.tab === 'form-16-limit') {
        payload.type = editModal.primaryValue.trim();
        payload.max = editModal.secondaryValue.trim();
      }
      if (editModal.tab.includes('tax-regime-slab')) {
        payload.type = editModal.primaryValue.trim();
        payload.percentage = editModal.secondaryValue.trim();
      }

      const setters = {
        announcement: setAnnouncementsList,
        'announcement-types': setAnnouncementTypesList,
        'college-donation': setCollegeDonationsList,
        category: setCategoriesList,
        department: setDepartmentsList,
        deduction: setDeductionsList,
        designation: setDesignationsList,
        specialization: setSpecializationsList,
        da: setDasList,
        'employee-category': setEmployeeCategoriesList,
        'family-relation': setFamilyRelationsList,
        'gpf-interest-rate': setGpfInterestRatesList,
        'grade-pays': setGradePaysList,
        'grievance-category': setGrievanceCategoriesList,
        'grievance-name': setGrievanceNamesList,
        'additional-charge': setChargesList,
        allowances: setAllowancesList,
        'pay-commission': setPayCommissionsList,
        recovery: setRecoveriesList,
        'special-allowance': setSpecialAllowancesList,
        'special-deduction': setSpecialDeductionsList,
        'sub-category': setSubCategoriesList,
        'sar-administrative-responsibilities': setSarAdminResponsibilitiesList,
        'sar-exam-duties': setSarExamDutiesList,
        'tax-rebate-donation': setTaxRebateDonationsList,
        title: setTitlesList,
        'financial-year': setFinancialYearsList,
        'form-16': setForm16List,
        'form-16-standard-deduction': setForm16StandardDeductionsList,
        'form-16-limit': setForm16LimitsList,
        'form-16-new-tax-regime-slab': setForm16NewTaxRegimeSlabsList,
        'form-16-old-tax-regime-slab': setForm16OldTaxRegimeSlabsList,
      };
      setters[editModal.tab]?.(updater);
      setEditModal((prev) => ({ ...prev, visible: false }));
      Alert.alert('Updated', res?.message || 'Record updated successfully.');
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to update record.');
    } finally {
      setSaving(false);
    }
  };

  const filteredDeductions = deductionsList.filter((item) => {
    const q = searchQuery.toLowerCase();
    return item.name && item.name.toLowerCase().includes(q);
  });

  const filteredDesignations = designationsList.filter((item) => {
    const q = searchQuery.toLowerCase();
    const name = item.name || item.designation_name || '';
    return name.toLowerCase().includes(q);
  });

  const filteredSpecializations = specializationsList.filter((item) => {
    const q = searchQuery.toLowerCase();
    const name = item.name || item.discipline_name || '';
    return name.toLowerCase().includes(q);
  });

  const filteredDAs = dasList.filter((item) => {
    const q = searchQuery.toLowerCase();
    const name = item.name || '';
    const type = item.da_type || '';
    return name.toLowerCase().includes(q) || type.toLowerCase().includes(q);
  });

  const filteredEmployeeCategories = employeeCategoriesList.filter((item) => {
    const q = searchQuery.toLowerCase();
    const name = item.name || '';
    return name.toLowerCase().includes(q);
  });

  const filteredFamilyRelations = familyRelationsList.filter((item) => {
    const q = searchQuery.toLowerCase();
    const name = item.name || '';
    return name.toLowerCase().includes(q);
  });

  const filteredGpfInterestRates = gpfInterestRatesList.filter((item) => {
    const q = searchQuery.toLowerCase();
    const name = item.name || '';
    return name.toLowerCase().includes(q);
  });

  const filteredGradePays = gradePaysList.filter((item) => {
    const q = searchQuery.toLowerCase();
    const gp = (item.grade_pay || item.grade_pay_name || '').toString().toLowerCase();
    const pb = (item.pay_band || item.grade_pay_band || '').toString().toLowerCase();
    const lvl = (item.level || item.grade_pay_level || '').toString().toLowerCase();
    return gp.includes(q) || pb.includes(q) || lvl.includes(q);
  });

  const filteredGrievanceCategories = grievanceCategoriesList.filter((item) => {
    const q = searchQuery.toLowerCase();
    const name = item.name || '';
    return name.toLowerCase().includes(q);
  });

  const filteredGrievanceNames = grievanceNamesList.filter((item) => {
    const q = searchQuery.toLowerCase();
    const name = item.name || '';
    const cat = item.grievance_category_name || item.category_name || '';
    return name.toLowerCase().includes(q) || cat.toLowerCase().includes(q);
  });

  const openAddGcmModal = () => {
    setEditingGcmId(null);
    setGcmCollege('College of Horticulture');
    setGcmCategory('SC-ST Grievance');
    setGcmEmployee('Dr. John Cena');
    setGcmMemberType('Member');
    setGcmDepartment('Accounts Office');
    setGcmDesignation('Director Research');
    setIsGcmCollegeDropdownOpen(false);
    setIsGcmCategoryDropdownOpen(false);
    setIsGcmEmployeeDropdownOpen(false);
    setIsGcmMemberTypeDropdownOpen(false);
    setIsGrievanceMemberModalOpen(true);
  };

  const openEditGcmModal = (item) => {
    setEditingGcmId(item.id);
    setGcmCollege(item.college_name || 'College of Horticulture');
    setGcmCategory(item.grievance_category_name || item.category_name || 'SC-ST Grievance');
    setGcmEmployee(item.employee_name || item.employee_full_name || '');
    setGcmMemberType(item.member_type || 'Member');
    setGcmDepartment(item.department_name || '');
    setGcmDesignation(item.designation_name || '');
    setIsGcmCollegeDropdownOpen(false);
    setIsGcmCategoryDropdownOpen(false);
    setIsGcmEmployeeDropdownOpen(false);
    setIsGcmMemberTypeDropdownOpen(false);
    setIsGrievanceMemberModalOpen(true);
  };

  const handleSaveGrievanceMember = async () => {
    if (!gcmCollege.trim()) {
      Alert.alert('Validation Error', 'College/Institute/University is required.');
      return;
    }
    if (!gcmCategory.trim()) {
      Alert.alert('Validation Error', 'Grievance Category is required.');
      return;
    }
    if (!gcmEmployee.trim()) {
      Alert.alert('Validation Error', 'Employee is required.');
      return;
    }
    if (!gcmMemberType.trim()) {
      Alert.alert('Validation Error', 'Member Type is required.');
      return;
    }
    try {
      setSaving(true);
      const payload = {
        college_name: gcmCollege.trim(),
        grievance_category_name: gcmCategory.trim(),
        category_name: gcmCategory.trim(),
        employee_name: gcmEmployee.trim(),
        employee_full_name: gcmEmployee.trim(),
        member_type: gcmMemberType.trim(),
        department_name: gcmDepartment.trim() || 'Accounts Office',
        designation_name: gcmDesignation.trim() || 'Director Research',
      };

      if (editingGcmId !== null) {
        const res = await organizationService.updateRecord(
          'grievance-committee-members',
          editingGcmId,
          payload
        );
        setGrievanceMembersList((prev) =>
          prev.map((row) => (row.id === editingGcmId ? { ...row, ...payload } : row))
        );
        setIsGrievanceMemberModalOpen(false);
        setEditingGcmId(null);
        Alert.alert('Updated', res?.message || 'Grievance Committee Member updated successfully.');
      } else {
        const res = await organizationService.addGrievanceCommitteeMember(payload);
        const createdItem =
          res?.data && res.data.id ? { ...payload, ...res.data } : { id: Date.now(), ...payload };
        setGrievanceMembersList((prev) => [createdItem, ...prev]);
        setIsGrievanceMemberModalOpen(false);
        Alert.alert('Success', res?.message || 'Grievance Committee Member added successfully.');
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to save Grievance Committee Member.');
    } finally {
      setSaving(false);
    }
  };

  const filteredGrievanceMembers = grievanceMembersList.filter((item) => {
    const q = searchQuery.toLowerCase();
    return (
      (item.employee_name && item.employee_name.toLowerCase().includes(q)) ||
      (item.college_name && item.college_name.toLowerCase().includes(q)) ||
      (item.department_name && item.department_name.toLowerCase().includes(q)) ||
      (item.designation_name && item.designation_name.toLowerCase().includes(q)) ||
      (item.member_type && item.member_type.toLowerCase().includes(q)) ||
      (item.grievance_category_name && item.grievance_category_name.toLowerCase().includes(q))
    );
  });

  const openAddCollegeModal = () => {
    setEditingCollegeId(null);
    setCollegeNameInput('');
    setCollegeLocationInput('Bharsar');
    setCollegeCountryInput('India');
    setCollegeStatusInput('Active');
    setIsCollegeLocationDropdownOpen(false);
    setIsCollegeStatusDropdownOpen(false);
    setIsCollegeModalOpen(true);
  };

  const openEditCollegeModal = (item) => {
    setEditingCollegeId(item.id);
    setCollegeNameInput(item.name || '');
    setCollegeLocationInput(item.city || item.location || '');
    setCollegeCountryInput(item.country ?? '');
    setCollegeStatusInput(item.status || 'Active');
    setIsCollegeLocationDropdownOpen(false);
    setIsCollegeStatusDropdownOpen(false);
    setIsCollegeModalOpen(true);
  };

  const handleSaveCollege = async () => {
    if (!collegeNameInput.trim()) {
      Alert.alert('Validation Error', 'The Institute/College/University name field is required.');
      return;
    }
    try {
      setSaving(true);
      const cleanLocation = collegeLocationInput.trim();
      const payload = {
        name: collegeNameInput.trim(),
        location: cleanLocation,
        city: cleanLocation,
        country: collegeCountryInput.trim(),
        status: collegeStatusInput,
      };

      if (editingCollegeId !== null) {
        const res = await organizationService.updateRecord('colleges', editingCollegeId, payload);
        setCollegesList((prev) =>
          prev.map((row) => (row.id === editingCollegeId ? { ...row, ...payload } : row))
        );
        setIsCollegeModalOpen(false);
        setEditingCollegeId(null);
        Alert.alert('Updated', res?.message || 'Institute/College/University updated successfully.');
      } else {
        const res = await organizationService.addCollege(payload);
        const createdItem = res?.data && res.data.id ? { ...payload, ...res.data } : { id: Date.now(), ...payload };
        setCollegesList((prev) => [...prev, createdItem]);
        setIsCollegeModalOpen(false);
        setCollegeNameInput('');
        setCollegeLocationInput('Bharsar');
        setCollegeCountryInput('India');
        setCollegeStatusInput('Active');
        Alert.alert('Success', res?.message || 'Institute/College/University added successfully.');
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to save Institute/College/University.');
    } finally {
      setSaving(false);
    }
  };

  const filteredColleges = collegesList.filter((item) => {
    const q = searchQuery.toLowerCase();
    return (
      (item.name && item.name.toLowerCase().includes(q)) ||
      (item.city && item.city.toLowerCase().includes(q)) ||
      (item.location && item.location.toLowerCase().includes(q)) ||
      (item.country && item.country.toLowerCase().includes(q)) ||
      (item.status && item.status.toLowerCase().includes(q))
    );
  });

  const openAddLocationModal = () => {
    setEditingLocationId(null);
    setLocName('');
    setLocAddress1('');
    setLocAddress2('');
    setLocCity('');
    setLocState('');
    setLocCountry('');
    setLocZip('');
    setLocStatus('');
    setIsLocCountryDropdownOpen(false);
    setIsLocStatusDropdownOpen(false);
    setIsLocationModalOpen(true);
  };

  const openEditLocationModal = (item) => {
    setEditingLocationId(item.id);
    setLocName(item.location_name || '');
    setLocAddress1(item.address1 || '');
    setLocAddress2(item.address2 || '');
    setLocCity(item.city || '');
    setLocState(item.state || '');
    setLocCountry(item.country || 'India');
    setLocZip(item.zip !== undefined && item.zip !== null ? String(item.zip) : '0');
    setLocStatus(item.status || 'Active');
    setIsLocCountryDropdownOpen(false);
    setIsLocStatusDropdownOpen(false);
    setIsLocationModalOpen(true);
  };

  const handleSaveLocation = async () => {
    if (!locName.trim()) {
      Alert.alert('Validation Error', 'The Location(City) field is required.');
      return;
    }
    if (!locCountry) {
      Alert.alert('Validation Error', 'Please select a Country.');
      return;
    }
    if (!locStatus) {
      Alert.alert('Validation Error', 'Please select a Status.');
      return;
    }
    try {
      setSaving(true);
      const payload = {
        location_name: locName.trim(),
        address1: locAddress1.trim(),
        address2: locAddress2.trim(),
        city: locCity.trim(),
        state: locState.trim(),
        country: locCountry,
        zip: locZip.trim() || '0',
        status: locStatus,
      };

      if (editingLocationId !== null) {
        const res = await organizationService.updateRecord('locations', editingLocationId, payload);
        setLocationsList((prev) =>
          prev.map((row) => (row.id === editingLocationId ? { ...row, ...payload } : row))
        );
        setIsLocationModalOpen(false);
        setEditingLocationId(null);
        Alert.alert('Updated', res?.message || 'Location updated successfully.');
      } else {
        const res = await organizationService.addLocation(payload);
        const createdItem =
          res?.data && res.data.id ? { ...payload, ...res.data } : { id: Date.now(), ...payload };
        setLocationsList((prev) => [createdItem, ...prev]);
        setIsLocationModalOpen(false);
        Alert.alert('Success', res?.message || 'Location added successfully.');
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to save Location.');
    } finally {
      setSaving(false);
    }
  };

  const filteredLocations = locationsList.filter((item) => {
    const q = searchQuery.toLowerCase();
    return (
      (item.location_name && item.location_name.toLowerCase().includes(q)) ||
      (item.city && item.city.toLowerCase().includes(q)) ||
      (item.state && item.state.toLowerCase().includes(q)) ||
      (item.country && item.country.toLowerCase().includes(q)) ||
      (item.address1 && item.address1.toLowerCase().includes(q)) ||
      (item.zip && item.zip.toLowerCase().includes(q)) ||
      (item.status && item.status.toLowerCase().includes(q))
    );
  });

  const openAddLeavePolicyModal = () => {
    setEditingLeavePolicyId(null);
    setLpLeaveType('');
    setLpTotalDays('15');
    setLpCarryForward('0');
    setLpCarryForwardLimit('0');
    setLpRemarks('0');
    setLpStatus('Active');
    setIsLpLeaveTypeDropdownOpen(false);
    setIsLpStatusDropdownOpen(false);
    setIsLeavePolicyModalOpen(true);
  };

  const openEditLeavePolicyModal = (item) => {
    setEditingLeavePolicyId(item.id);
    setLpLeaveType(item.leave_type || item.leave_type_name || '');
    setLpTotalDays(
      item.total_days !== undefined && item.total_days !== null ? String(item.total_days) : '0'
    );
    setLpCarryForward(
      item.carry_forward !== undefined && item.carry_forward !== null
        ? String(item.carry_forward)
        : '0'
    );
    setLpCarryForwardLimit(
      item.carry_forward_limit !== undefined && item.carry_forward_limit !== null
        ? String(item.carry_forward_limit)
        : '0'
    );
    setLpRemarks(
      item.remarks !== undefined && item.remarks !== null && item.remarks !== ''
        ? String(item.remarks)
        : '0'
    );
    setLpStatus(item.status || 'Active');
    setIsLpLeaveTypeDropdownOpen(false);
    setIsLpStatusDropdownOpen(false);
    setIsLeavePolicyModalOpen(true);
  };

  const handleSaveLeavePolicy = async () => {
    if (editingLeavePolicyId === null && !lpLeaveType) {
      Alert.alert('Required', 'Please select a Leave Type.');
      return;
    }
    if (lpTotalDays.trim() === '' || isNaN(Number(lpTotalDays))) {
      Alert.alert('Required', 'Please enter valid Total Days (number).');
      return;
    }
    if (lpCarryForward.trim() === '' || isNaN(Number(lpCarryForward))) {
      Alert.alert('Required', 'Please enter valid Carry forward (number).');
      return;
    }
    if (lpCarryForwardLimit.trim() === '' || isNaN(Number(lpCarryForwardLimit))) {
      Alert.alert('Required', 'Please enter valid Carry forward limit (number).');
      return;
    }
    if (lpRemarks.trim() === '') {
      Alert.alert('Required', 'The Remarks field is required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        leave_type: lpLeaveType || '',
        leave_type_name: lpLeaveType || '',
        total_days: Number(lpTotalDays),
        carry_forward: Number(lpCarryForward) || 0,
        carry_forward_limit: Number(lpCarryForwardLimit) || 0,
        remarks: lpRemarks.trim() || '0',
        status: lpStatus || 'Active',
      };

      if (editingLeavePolicyId !== null) {
        const res = await organizationService.updateRecord(
          'leave-policies',
          editingLeavePolicyId,
          payload
        );
        setLeavePoliciesList((prev) =>
          prev.map((row) => (row.id === editingLeavePolicyId ? { ...row, ...payload } : row))
        );
        setIsLeavePolicyModalOpen(false);
        setEditingLeavePolicyId(null);
        Alert.alert('Updated', res?.message || 'Leave Policy updated successfully!');
      } else {
        const res = await organizationService.addLeavePolicy(payload);
        const createdItem =
          res?.data && res.data.id ? { ...payload, ...res.data } : { id: Date.now(), ...payload };
        setLeavePoliciesList((prev) => [...prev, createdItem]);
        setIsLeavePolicyModalOpen(false);
        Alert.alert('Success', res?.message || 'Leave Policy added successfully!');
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to save Leave Policy.');
    } finally {
      setSaving(false);
    }
  };

  const filteredLeavePolicies = leavePoliciesList.filter((item) => {
    const q = searchQuery.toLowerCase();
    return (
      (item.leave_type && item.leave_type.toLowerCase().includes(q)) ||
      (item.leave_type_name && item.leave_type_name.toLowerCase().includes(q)) ||
      (item.total_days && String(item.total_days).includes(q)) ||
      (item.remarks && String(item.remarks).toLowerCase().includes(q)) ||
      (item.status && item.status.toLowerCase().includes(q))
    );
  });

  const formatHolidayDisplayDate = (dateStr) => {
    if (!dateStr) return '';
    const clean = String(dateStr).trim().slice(0, 10);
    const parts = clean.split('-');
    if (parts.length === 3 && parts[0].length === 4) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    return clean;
  };

  const openAddHolidayModal = () => {
    setEditingHolidayId(null);
    setHolEventName('');
    setHolCollegeId(null);
    setHolCollegeName('');
    setHolDescription('');
    setHolStartDate('');
    setHolEndDate('');
    setHolStatus('Active');
    setIsHolCollegeDropdownOpen(false);
    setIsHolStatusDropdownOpen(false);
    setIsHolidayModalOpen(true);
  };

  const openEditHolidayModal = (item) => {
    setEditingHolidayId(item.id);
    setHolEventName(item.event_name || '');
    setHolCollegeId(item.college_id ?? null);
    setHolCollegeName(item.college_name || 'All Colleges / Institutes');
    setHolDescription(item.description || '');
    setHolStartDate(item.start_date ? String(item.start_date).slice(0, 10) : '');
    setHolEndDate(
      item.end_date
        ? String(item.end_date).slice(0, 10)
        : item.start_date
        ? String(item.start_date).slice(0, 10)
        : ''
    );
    setHolStatus(item.status || 'Active');
    setIsHolCollegeDropdownOpen(false);
    setIsHolStatusDropdownOpen(false);
    setIsHolidayModalOpen(true);
  };

  const handleSaveHoliday = async () => {
    if (!holEventName.trim()) {
      Alert.alert('Required', 'Please enter Event Name.');
      return;
    }
    const startVal = holStartDate.trim() || new Date().toISOString().split('T')[0];
    const endVal = holEndDate.trim() || startVal;
    const yearVal = startVal.slice(0, 4);
    const normalizedCollegeName =
      holCollegeName === 'All Colleges / Institutes' ? '' : holCollegeName;

    setSaving(true);
    try {
      const payload = {
        event_name: holEventName.trim(),
        college_id: holCollegeId,
        college_name: normalizedCollegeName,
        description: holDescription.trim(),
        start_date: startVal,
        end_date: endVal,
        start_date_formatted: formatHolidayDisplayDate(startVal),
        end_date_formatted: formatHolidayDisplayDate(endVal),
        year: yearVal,
        status: holStatus || 'Active',
      };

      if (editingHolidayId !== null) {
        const res = await organizationService.updateRecord('holidays', editingHolidayId, payload);
        setHolidaysList((prev) =>
          prev.map((row) => (row.id === editingHolidayId ? { ...row, ...payload } : row))
        );
        if (yearVal && !holidayAvailableYears.includes(yearVal)) {
          setHolidayAvailableYears((prev) => [yearVal, ...prev]);
        }
        setIsHolidayModalOpen(false);
        setEditingHolidayId(null);
        Alert.alert('Updated', res?.message || 'Holiday updated successfully!');
      } else {
        const res = await organizationService.addHoliday(payload);
        const createdItem =
          res?.data && res.data.id ? { ...payload, ...res.data } : { id: Date.now(), ...payload };
        setHolidaysList((prev) => [createdItem, ...prev]);
        if (yearVal && !holidayAvailableYears.includes(yearVal)) {
          setHolidayAvailableYears((prev) => [yearVal, ...prev]);
        }
        setIsHolidayModalOpen(false);
        Alert.alert('Success', res?.message || 'Holiday added successfully!');
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to save Holiday.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyHolidayToNextYear = () => {
    const curYear = new Date().getFullYear();
    const targetYear = curYear + 1;
    Alert.alert(
      'Copy to Next Year',
      `Are you sure you want to duplicate all active holidays from ${curYear} to ${targetYear}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Copy Holidays',
          onPress: async () => {
            setSaving(true);
            try {
              const res = await organizationService.copyHolidaysToNextYear({ year: curYear });
              Alert.alert('Success', res.message || `Holidays duplicated to ${targetYear} successfully!`);
              loadData();
            } catch (e) {
              Alert.alert('Error', e.message || 'Failed to copy holidays.');
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  };

  const filteredHolidays = holidaysList.filter((item) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      (item.event_name && item.event_name.toLowerCase().includes(q)) ||
      (item.college_name && item.college_name.toLowerCase().includes(q)) ||
      (item.start_date_formatted && item.start_date_formatted.includes(q)) ||
      (item.end_date_formatted && item.end_date_formatted.includes(q)) ||
      (item.year && item.year.includes(q)) ||
      (item.status && item.status.toLowerCase().includes(q));

    const matchesYear =
      holidaySelectedYear === 'All' ||
      String(item.year) === String(holidaySelectedYear);

    return matchesSearch && matchesYear;
  });

  const holidaysByYear = filteredHolidays.reduce((acc, item) => {
    const y = item.year || (item.start_date ? String(item.start_date).slice(0, 4) : '2026');
    if (!acc[y]) acc[y] = [];
    acc[y].push(item);
    return acc;
  }, {});

  const openAddOfficeShiftModal = () => {
    setEditingOfficeShiftId(null);
    setOsShiftName('');
    setOsShiftIn('');
    setOsShiftOut('');
    setOsRelaxationPeriod('');
    setIsOfficeShiftModalOpen(true);
  };

  const openEditOfficeShiftModal = (item) => {
    setEditingOfficeShiftId(item.id);
    setOsShiftName(item.shift_name || '');
    setOsShiftIn(item.shift_in || '');
    setOsShiftOut(item.shift_out || '');
    setOsRelaxationPeriod(
      item.relaxation_period !== undefined && item.relaxation_period !== null
        ? String(item.relaxation_period)
        : ''
    );
    setIsOfficeShiftModalOpen(true);
  };

  const handleSaveOfficeShift = async () => {
    if (!osShiftName.trim()) {
      Alert.alert('Required', 'Please enter Shift Name.');
      return;
    }
    if (!osShiftIn.trim()) {
      Alert.alert('Required', 'Please enter Shift In.');
      return;
    }
    if (!osShiftOut.trim()) {
      Alert.alert('Required', 'Please enter Shift Out.');
      return;
    }
    const relaxVal = osRelaxationPeriod.trim();
    if (relaxVal !== '' && isNaN(Number(relaxVal))) {
      Alert.alert('Validation Error', 'Relaxation Period (in Minute) must be a number.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        shift_name: osShiftName.trim(),
        shift_in: osShiftIn.trim(),
        shift_out: osShiftOut.trim(),
        relaxation_period: relaxVal !== '' ? relaxVal : '0',
      };

      if (editingOfficeShiftId !== null) {
        const res = await organizationService.updateRecord(
          'office-shifts',
          editingOfficeShiftId,
          payload
        );
        setOfficeShiftsList((prev) =>
          prev.map((row) => (row.id === editingOfficeShiftId ? { ...row, ...payload } : row))
        );
        setIsOfficeShiftModalOpen(false);
        setEditingOfficeShiftId(null);
        Alert.alert('Updated', res?.message || 'Office Shift updated successfully!');
      } else {
        const res = await organizationService.addOfficeShift(payload);
        const createdItem =
          res?.data && res.data.id ? { ...payload, ...res.data } : { id: Date.now(), ...payload };
        setOfficeShiftsList((prev) => [...prev, createdItem]);
        setIsOfficeShiftModalOpen(false);
        Alert.alert('Success', res?.message || 'Office Shift added successfully!');
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to save Office Shift.');
    } finally {
      setSaving(false);
    }
  };

  const filteredOfficeShifts = officeShiftsList.filter((item) => {
    const q = searchQuery.toLowerCase();
    return (
      (item.shift_name && item.shift_name.toLowerCase().includes(q)) ||
      (item.shift_in && item.shift_in.toLowerCase().includes(q)) ||
      (item.shift_out && item.shift_out.toLowerCase().includes(q)) ||
      (item.relaxation_period !== undefined &&
        String(item.relaxation_period).toLowerCase().includes(q))
    );
  });

// =========================================================================
  // 15 NEW ORGANIZATION MODULES: CONFIGURATIONS, HANDLERS & MASTER RENDERER
  // =========================================================================
  const ADD_CONFIG_MAP = {
    'pay-commission': {
      title: 'Pay Commission',
      primaryLabel: 'Pay Commission Name',
      primaryPlaceholder: 'e.g. 7th Pay Commission',
      primaryKey: 'paycommission_name',
      apiFn: (p) => organizationService.addPayCommission(p),
      listSetter: setPayCommissionsList,
      hasStatus: true,
    },
    recovery: {
      title: 'Recovery',
      primaryLabel: 'Recovery Name',
      primaryPlaceholder: 'e.g. OD Recovery',
      primaryKey: 'name',
      apiFn: (p) => organizationService.addRecovery(p),
      listSetter: setRecoveriesList,
      hasStatus: true,
    },
    'special-allowance': {
      title: 'Special Allowance',
      primaryLabel: 'Special Allowance Name',
      primaryPlaceholder: 'e.g. Special Allowance/Bonus',
      primaryKey: 'name',
      apiFn: (p) => organizationService.addSpecialAllowance(p),
      listSetter: setSpecialAllowancesList,
      hasStatus: true,
    },
    'special-deduction': {
      title: 'Special Deduction',
      primaryLabel: 'Special Deduction Name',
      primaryPlaceholder: 'e.g. Vehicle Charge',
      primaryKey: 'name',
      apiFn: (p) => organizationService.addSpecialDeduction(p),
      listSetter: setSpecialDeductionsList,
      hasStatus: true,
    },
    'sub-category': {
      title: 'Sub Category',
      primaryLabel: 'Sub Category Name',
      primaryPlaceholder: 'e.g. Single Girl Child',
      primaryKey: 'name',
      apiFn: (p) => organizationService.addSubCategory(p),
      listSetter: setSubCategoriesList,
      hasStatus: true,
    },
    'sar-administrative-responsibilities': {
      title: 'SAR Administrative Responsibility',
      primaryLabel: 'Nature of Activity',
      primaryPlaceholder: 'e.g. Student Related Co-Curricular',
      primaryKey: 'nature_of_activity',
      secondaryLabel: 'Level',
      secondaryPlaceholder: 'e.g. College / University',
      secondaryKey: 'level',
      tertiaryLabel: 'Administrative Responsibilities',
      tertiaryPlaceholder: 'e.g. Coordinator / Incharge',
      tertiaryKey: 'administrative_responsibilities',
      apiFn: (p) => organizationService.addSarAdministrativeResponsibility(p),
      listSetter: setSarAdminResponsibilitiesList,
      hasStatus: false,
    },
    'sar-exam-duties': {
      title: 'SAR Exam Duty',
      primaryLabel: 'Duty Name',
      primaryPlaceholder: 'e.g. Flying Squad / Invigilator',
      primaryKey: 'duty_name',
      secondaryLabel: 'Level',
      secondaryPlaceholder: 'e.g. State / District / University',
      secondaryKey: 'level',
      apiFn: (p) => organizationService.addSarExamDuty(p),
      listSetter: setSarExamDutiesList,
      hasStatus: false,
    },
    'tax-rebate-donation': {
      title: 'Tax Rebate Donation',
      primaryLabel: 'Donation Name',
      primaryPlaceholder: 'e.g. Income Tax Deduction',
      primaryKey: 'name',
      apiFn: (p) => organizationService.addTaxRebateDonation(p),
      listSetter: setTaxRebateDonationsList,
      hasStatus: true,
    },
    title: {
      title: 'Title',
      primaryLabel: 'Title Prefix',
      primaryPlaceholder: 'e.g. Dr., Prof., Er., Mr., Ms.',
      primaryKey: 'prefix_name',
      apiFn: (p) => organizationService.addTitle(p),
      listSetter: setTitlesList,
      hasStatus: true,
    },
    'financial-year': {
      title: 'Financial Year',
      primaryLabel: 'Financial Year Name',
      primaryPlaceholder: 'e.g. 2026-27',
      primaryKey: 'name',
      apiFn: (p) => organizationService.addFinancialYear(p),
      listSetter: setFinancialYearsList,
      hasStatus: true,
    },
    'form-16': {
      title: 'Form 16 Master',
      primaryLabel: 'PAN No',
      primaryPlaceholder: 'e.g. MRTCO0620E',
      primaryKey: 'pan_no',
      secondaryLabel: 'TAN No',
      secondaryPlaceholder: 'e.g. NQXPK8744L',
      secondaryKey: 'tan_no',
      hasCollege: true,
      apiFn: (p) => organizationService.addForm16(p),
      listSetter: setForm16List,
      hasStatus: false,
    },
    'form-16-standard-deduction': {
      title: 'Form 16 Standard Deduction',
      primaryLabel: 'Standard Deduction (₹)',
      primaryPlaceholder: 'e.g. 75000',
      primaryKey: 'standard_deduction',
      secondaryLabel: 'UDA Exempt (₹)',
      secondaryPlaceholder: 'e.g. 300',
      secondaryKey: 'uda_exempt',
      hasFinancialYear: true,
      apiFn: (p) => organizationService.addForm16StandardDeduction(p),
      listSetter: setForm16StandardDeductionsList,
      hasStatus: false,
    },
    'form-16-limit': {
      title: 'Form 16 Limit',
      primaryLabel: 'Limit Type',
      primaryPlaceholder: 'e.g. 80_c, 80_d, 80_u',
      primaryKey: 'type',
      secondaryLabel: 'Maximum Limit (₹)',
      secondaryPlaceholder: 'e.g. 150000',
      secondaryKey: 'max',
      hasStatus: true,
      apiFn: (p) => organizationService.addForm16Limit(p),
      listSetter: setForm16LimitsList,
    },
    'form-16-new-tax-regime-slab': {
      title: 'Form 16 New Tax Regime Slab',
      primaryLabel: 'Slab Range',
      primaryPlaceholder: 'e.g. 0_4, 4_8, 8_12, 12_16, 16_20, 20_24, 24_above',
      primaryKey: 'type',
      secondaryLabel: 'Tax Percentage (%)',
      secondaryPlaceholder: 'e.g. 5, 10, 15, 20, 25, 30',
      secondaryKey: 'percentage',
      hasFinancialYear: true,
      hasStatus: true,
      apiFn: (p) => organizationService.addForm16NewTaxRegimeSlab(p),
      listSetter: setForm16NewTaxRegimeSlabsList,
    },
    'form-16-old-tax-regime-slab': {
      title: 'Form 16 Old Tax Regime Slab',
      primaryLabel: 'Slab Range',
      primaryPlaceholder: 'e.g. 0_2.5, 2.5_5, 5_10, 10_above',
      primaryKey: 'type',
      secondaryLabel: 'Tax Percentage (%)',
      secondaryPlaceholder: 'e.g. 5, 20, 30',
      secondaryKey: 'percentage',
      tertiaryLabel: 'Age Group',
      tertiaryPlaceholder: 'e.g. 0_60, 60_80, 80_above',
      tertiaryKey: 'age',
      hasFinancialYear: true,
      hasStatus: true,
      apiFn: (p) => organizationService.addForm16OldTaxRegimeSlab(p),
      listSetter: setForm16OldTaxRegimeSlabsList,
    },
  };

  const openAddMasterModal = (tab) => {
    const cfg = ADD_CONFIG_MAP[tab];
    if (!cfg) return;
    const allCols = (collegesList && collegesList.length > 0) ? collegesList : (COLLEGES_ORG_MOCK || []);
    const defaultCol = allCols.length > 0 ? allCols[0] : { id: 1, name: 'VCSG UUHF' };
    setAddMasterModal({
      visible: true,
      tab,
      title: `Add ${cfg.title}`,
      primaryLabel: cfg.primaryLabel,
      primaryPlaceholder: cfg.primaryPlaceholder || '',
      primaryValue: '',
      secondaryLabel: cfg.secondaryLabel || '',
      secondaryPlaceholder: cfg.secondaryPlaceholder || '',
      secondaryValue: '',
      tertiaryLabel: cfg.tertiaryLabel || '',
      tertiaryPlaceholder: cfg.tertiaryPlaceholder || '',
      tertiaryValue: '',
      hasStatus: Boolean(cfg.hasStatus),
      hasCollege: Boolean(cfg.hasCollege),
      hasFinancialYear: Boolean(cfg.hasFinancialYear),
      selectedCollegeId: defaultCol.id,
      selectedCollegeName: defaultCol.name || defaultCol.college_name || 'VCSG UUHF',
      selectedFyId: 1,
      selectedFyName: '2026-27',
      statusValue: 'Active',
      isStatusDropdownOpen: false,
      isCollegeDropdownOpen: false,
      isFyDropdownOpen: false,
    });
  };

  const handleSaveAddMaster = async () => {
    const cfg = ADD_CONFIG_MAP[addMasterModal.tab];
    if (!cfg) return;
    if (!addMasterModal.primaryValue.trim()) {
      Alert.alert('Required Field', `Please enter ${addMasterModal.primaryLabel}.`);
      return;
    }
    if (cfg.secondaryKey && !addMasterModal.secondaryValue.trim()) {
      Alert.alert('Required Field', `Please enter ${addMasterModal.secondaryLabel}.`);
      return;
    }
    if (cfg.tertiaryKey && !addMasterModal.tertiaryValue.trim()) {
      Alert.alert('Required Field', `Please enter ${addMasterModal.tertiaryLabel}.`);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        [cfg.primaryKey]: addMasterModal.primaryValue.trim(),
      };
      if (cfg.secondaryKey) {
        payload[cfg.secondaryKey] = addMasterModal.secondaryValue.trim();
      }
      if (cfg.tertiaryKey) {
        payload[cfg.tertiaryKey] = addMasterModal.tertiaryValue.trim();
      }
      if (cfg.hasStatus) {
        payload.status = addMasterModal.statusValue;
      }
      if (cfg.hasCollege) {
        payload.college_id = addMasterModal.selectedCollegeId;
        payload.college_name = addMasterModal.selectedCollegeName;
      }
      if (cfg.hasFinancialYear) {
        payload.financial_year_id = addMasterModal.selectedFyId;
        payload.financial_year = addMasterModal.selectedFyName;
      }

      const res = await cfg.apiFn(payload);
      const createdItem = (res && res.data) ? res.data : { id: Date.now(), ...payload };
      if (cfg.listSetter) {
        cfg.listSetter((prev) => [createdItem, ...(Array.isArray(prev) ? prev : [])]);
      }
      setAddMasterModal((prev) => ({ ...prev, visible: false }));
      Alert.alert('Success', `${cfg.title} added successfully.`);
    } catch (err) {
      console.error('Error adding master record:', err);
      Alert.alert('Error', 'Failed to add record. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const renderMasterModuleView = ({
    tabId,
    title,
    subtitle,
    iconName,
    dataList,
    emptyIcon = 'folder-open-outline',
    addBtnText,
    renderCardContent,
  }) => {
    if (activeTab !== tabId) return null;
    const filteredList = (dataList || []).filter((item) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return Object.values(item).some((v) => String(v).toLowerCase().includes(q));
    });

    return (
      <View style={styles.sectionCard}>
        {/* Unified Slate/Indigo Hero Banner with #4F46E5 & #1E1B4B Add Button */}
        <View style={styles.heroBanner}>
          <View style={styles.bannerIconBox}>
            <Ionicons name={iconName} size={22} color="#4F46E5" />
          </View>
          <View style={styles.bannerTextWrap}>
            <Text style={styles.bannerTitle}>{title}</Text>
            <Text style={styles.bannerSubtitle}>{subtitle}</Text>
          </View>
          <TouchableOpacity
            style={styles.bannerAddBtn}
            onPress={() => openAddMasterModal(tabId)}
            activeOpacity={0.85}
          >
            <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
            <Text style={styles.bannerAddBtnText}>{addBtnText || `Add ${title}`}</Text>
          </TouchableOpacity>
        </View>

        {/* Toolbar Row */}
        <View style={styles.toolbarRow}>
          <View style={styles.recordsPill}>
            <Text style={styles.toolbarText}>10 records per page</Text>
          </View>
          <View style={styles.searchBarBox}>
            <Ionicons name="search" size={15} color="#9CA3AF" style={{ marginRight: 6 }} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search..."
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          <View style={styles.exportPills}>
            <TouchableOpacity
              style={[styles.exportPill, { backgroundColor: '#EF4444' }]}
              onPress={() => Alert.alert('Export', 'Exporting PDF...')}
            >
              <Ionicons name="document-text" size={12} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.exportPill, { backgroundColor: '#10B981' }]}
              onPress={() => Alert.alert('Export', 'Exporting CSV...')}
            >
              <Ionicons name="grid" size={12} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.exportPill, { backgroundColor: '#0284C7' }]}
              onPress={() => Alert.alert('Print', 'Sending to print...')}
            >
              <Ionicons name="print" size={12} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Records Container */}
        <View style={styles.cardsContainer}>
          {filteredList.length === 0 ? (
            <View style={styles.emptyCardBox}>
              <Ionicons name={emptyIcon} size={36} color="#9CA3AF" />
              <Text style={styles.emptyCardText}>No {title.toLowerCase()} records found.</Text>
            </View>
          ) : (
            filteredList.map((item, idx) => (
              <View key={item.id || idx} style={styles.recordCard}>
                <View style={styles.recordCardHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                    <View style={styles.cardSerialBadge}>
                      <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                    </View>
                    {renderCardContent(item, idx)}
                  </View>
                  {item.status ? (
                    <View style={item.status === 'Active' ? styles.statusActiveBadge : styles.statusInactiveBadge}>
                      <Text style={item.status === 'Active' ? styles.statusActiveBadgeText : styles.statusInactiveBadgeText}>
                        • {item.status}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.recordCardBottomRow}>
                  <Text style={{ fontSize: 12, color: '#64748B' }}>{title} Record</Text>
                  <TouchableOpacity
                    style={styles.rowEditBtn}
                    onPress={() => openEditModal(tabId, item)}
                  >
                    <Ionicons name="pencil" size={14} color="#4F46E5" />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Pagination Footer */}
        <View style={styles.paginationFooter}>
          <Text style={styles.paginationText}>
            Showing 1 - {filteredList.length} ({filteredList.length})
          </Text>
          <View style={styles.paginationButtons}>
            <TouchableOpacity style={styles.pageBtnDisabled} disabled>
              <Text style={styles.pageBtnTextDisabled}>Previous</Text>
            </TouchableOpacity>
            <View style={styles.pageBtnActive}>
              <Text style={styles.pageBtnTextActive}>1</Text>
            </View>
            <TouchableOpacity style={styles.pageBtnDisabled} disabled>
              <Text style={styles.pageBtnTextDisabled}>Next</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };



  const filteredCategories = categoriesList.filter((item) => {
    const q = searchQuery.toLowerCase();
    return item.name && item.name.toLowerCase().includes(q);
  });

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar style="light" backgroundColor="#1E1B4B" translucent={false} />
      {/* Top App Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.iconButton}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>Organization</Text>
          <Text style={styles.headerSubtitle}>VCSG UUHF Enterprise Portal</Text>
        </View>
        <TouchableOpacity
          onPress={loadData}
          style={styles.iconButton}
          activeOpacity={0.7}
        >
          <Ionicons name="refresh" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Main Tabs Switcher */}
      <View style={styles.tabsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
          {visibleOrgTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tabButton, isActive && styles.tabButtonActive]}
                onPress={() => setActiveTab(tab.id)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={tab.icon}
                  size={16}
                  color={isActive ? '#FFFFFF' : '#6B7280'}
                  style={{ marginRight: 6 }}
                />
                <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Main Content Area */}
      <ScrollView
        style={styles.contentScroll}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews={Platform.OS === 'android'}
      >
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#4F46E5" />
            <Text style={styles.loadingText}>Loading records...</Text>
          </View>
        ) : (
          <>
            {/* VIEW 0: ANNOUNCEMENTS (Screenshot 1 & 2) */}
            {activeTab === 'announcement' && (
              <View style={styles.sectionCard}>
                {/* Top Category Filter Pills (All Announcements, General, Academic) */}
                <View style={styles.annCategoryPillsRow}>
                  <TouchableOpacity
                    style={[
                      styles.annCategoryPill,
                      announcementFilter === 'All' && styles.annCategoryPillActive,
                    ]}
                    onPress={() => setAnnouncementFilter('All')}
                  >
                    <Ionicons
                      name="grid-outline"
                      size={14}
                      color={announcementFilter === 'All' ? '#FFFFFF' : '#4B5563'}
                      style={{ marginRight: 4 }}
                    />
                    <Text
                      style={[
                        styles.annCategoryPillText,
                        announcementFilter === 'All' && styles.annCategoryPillTextActive,
                      ]}
                    >
                      All Announcements
                    </Text>
                    <View
                      style={[
                        styles.countCircle,
                        announcementFilter === 'All' && styles.countCircleActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.countText,
                          announcementFilter === 'All' && styles.countTextActive,
                        ]}
                      >
                        2
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.annCategoryPill,
                      announcementFilter === 'General' && styles.annCategoryPillActive,
                    ]}
                    onPress={() => setAnnouncementFilter('General')}
                  >
                    <Ionicons
                      name="megaphone-outline"
                      size={14}
                      color={announcementFilter === 'General' ? '#FFFFFF' : '#4B5563'}
                      style={{ marginRight: 4 }}
                    />
                    <Text
                      style={[
                        styles.annCategoryPillText,
                        announcementFilter === 'General' && styles.annCategoryPillTextActive,
                      ]}
                    >
                      General Announcement
                    </Text>
                    <View
                      style={[
                        styles.countCircle,
                        announcementFilter === 'General' && styles.countCircleActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.countText,
                          announcementFilter === 'General' && styles.countTextActive,
                        ]}
                      >
                        1
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.annCategoryPill,
                      announcementFilter === 'Academic' && styles.annCategoryPillActive,
                    ]}
                    onPress={() => setAnnouncementFilter('Academic')}
                  >
                    <Ionicons
                      name="notifications-outline"
                      size={14}
                      color={announcementFilter === 'Academic' ? '#FFFFFF' : '#4B5563'}
                      style={{ marginRight: 4 }}
                    />
                    <Text
                      style={[
                        styles.annCategoryPillText,
                        announcementFilter === 'Academic' && styles.annCategoryPillTextActive,
                      ]}
                    >
                      Academic / Notice
                    </Text>
                    <View
                      style={[
                        styles.countCircle,
                        announcementFilter === 'Academic' && styles.countCircleActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.countText,
                          announcementFilter === 'Academic' && styles.countTextActive,
                        ]}
                      >
                        1
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>

                {/* Hero Header Banner */}
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="megaphone" size={22} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Announcement</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Announcement
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={() => setIsAnnouncementModalOpen(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.bannerAddBtnText}>Add Announcement</Text>
                  </TouchableOpacity>
                </View>

                {/* Toolbar */}
                <View style={styles.toolbarRow}>
                  <View style={styles.recordsPill}>
                    <Text style={styles.toolbarText}>10 records per page</Text>
                  </View>
                  <View style={styles.searchBarBox}>
                    <Ionicons name="search" size={15} color="#9CA3AF" style={{ marginRight: 6 }} />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search..."
                      placeholderTextColor="#9CA3AF"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>
                  <View style={styles.exportPills}>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#EF4444' }]}
                      onPress={() => Alert.alert('Export', 'Exporting PDF...')}
                    >
                      <Ionicons name="document-text" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#10B981' }]}
                      onPress={() => Alert.alert('Export', 'Exporting CSV...')}
                    >
                      <Ionicons name="grid" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#0284C7' }]}
                      onPress={() => Alert.alert('Print', 'Sending to print...')}
                    >
                      <Ionicons name="print" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Mobile-Optimized Announcement Cards */}
                <View style={styles.cardsContainer}>
                  {filteredAnnouncements.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="megaphone-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No announcements found.</Text>
                    </View>
                  ) : (
                    filteredAnnouncements.map((item, idx) => (
                      <View key={item.id || idx} style={styles.recordCard}>
                        {/* Header: Serial + Type Badge + Status */}
                        <View style={styles.recordCardHeader}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, flex: 1 }}>
                            <View style={styles.cardSerialBadge}>
                              <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                            </View>
                            <View style={styles.annTypeBadge}>
                              <Ionicons name="pricetag" size={10} color="#FFFFFF" style={{ marginRight: 4 }} />
                              <Text style={styles.annTypeBadgeText} numberOfLines={1}>
                                {item.announcement_type}
                              </Text>
                            </View>
                          </View>
                          <View style={styles.statusActiveBadge}>
                            <Text style={styles.statusActiveBadgeText}>• {item.status || 'Active'}</Text>
                          </View>
                        </View>

                        {/* Title */}
                        <Text style={styles.recordCardTitle}>{item.title}</Text>

                        {/* Details Grid */}
                        <View style={styles.recordDetailsBox}>
                          <View style={styles.detailRow}>
                            <Ionicons name="business-outline" size={13} color="#6366F1" style={{ marginRight: 6 }} />
                            <Text style={styles.detailLabel}>College: </Text>
                            <Text style={styles.detailValue} numberOfLines={1}>{item.institute || 'All Colleges'}</Text>
                          </View>
                          <View style={styles.detailRow}>
                            <Ionicons name="people-outline" size={13} color="#0EA5E9" style={{ marginRight: 6 }} />
                            <Text style={styles.detailLabel}>Published For: </Text>
                            <Text style={styles.detailValue} numberOfLines={1}>{item.published_for || 'All Departments'}</Text>
                          </View>
                          <View style={styles.detailRow}>
                            <Ionicons name="calendar-outline" size={13} color="#F59E0B" style={{ marginRight: 6 }} />
                            <Text style={styles.detailLabel}>Period: </Text>
                            <Text style={styles.detailValue}>{item.start_date} to {item.end_date}</Text>
                          </View>
                        </View>

                        {/* Card Actions Footer */}
                        <View style={styles.recordCardFooter}>
                          <TouchableOpacity
                            style={[styles.cardActionBtn, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}
                            onPress={() =>
                              Alert.alert(
                                item.title,
                                `${item.summary}\n\n${item.description || ''}\n\nPeriod: ${item.start_date} to ${item.end_date}`
                              )
                            }
                          >
                            <Ionicons name="eye" size={14} color="#2563EB" />
                            <Text style={[styles.cardActionBtnText, { color: '#2563EB' }]}>View</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[styles.cardActionBtn, { backgroundColor: '#EEF2FF', borderColor: '#C7D2FE' }]}
                            onPress={() => openEditModal('announcement', item)}
                          >
                            <Ionicons name="pencil" size={14} color="#4F46E5" />
                            <Text style={[styles.cardActionBtnText, { color: '#4F46E5' }]}>Edit</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[styles.cardActionBtn, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}
                            onPress={() =>
                              Alert.alert('Delete', `Delete ${item.title}?`, [
                                { text: 'Cancel', style: 'cancel' },
                                {
                                  text: 'Delete',
                                  style: 'destructive',
                                  onPress: async () => {
                                    try {
                                      await organizationService.deleteAnnouncement(item.id);
                                    } catch (e) {}
                                    setAnnouncementsList((p) => p.filter((x) => x.id !== item.id));
                                  },
                                },
                              ])
                            }
                          >
                            <Ionicons name="trash" size={14} color="#EF4444" />
                            <Text style={[styles.cardActionBtnText, { color: '#EF4444' }]}>Delete</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))
                  )}
                </View>

                {/* Footer Pagination */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing 1 - {filteredAnnouncements.length} ({filteredAnnouncements.length})
                  </Text>
                  <View style={styles.paginationButtons}>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </TouchableOpacity>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}




            {/* VIEW 0.5: ANNOUNCEMENT TYPE (Screenshots 1 & 2: announcement-types) */}
            {activeTab === 'announcement-types' && (
              <View style={styles.sectionCard}>
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="megaphone" size={22} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Announcement Type</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Announcement Type
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.bannerAddBtn, { backgroundColor: '#1E1B4B' }]}
                    onPress={() => setIsAnnTypeModalOpen(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.bannerAddBtnText}>Add Announcement Type</Text>
                  </TouchableOpacity>
                </View>

                {/* Toolbar */}
                <View style={styles.toolbarRow}>
                  <View style={styles.recordsPill}>
                    <Text style={styles.toolbarText}>10 records per page</Text>
                  </View>
                  <View style={styles.searchBarBox}>
                    <Ionicons name="search" size={15} color="#9CA3AF" style={{ marginRight: 6 }} />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search..."
                      placeholderTextColor="#9CA3AF"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>
                  <View style={styles.exportPills}>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#EF4444' }]}
                      onPress={() => Alert.alert('Export', 'Exporting PDF...')}
                    >
                      <Ionicons name="document-text" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#10B981' }]}
                      onPress={() => Alert.alert('Export', 'Exporting CSV...')}
                    >
                      <Ionicons name="grid" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#0284C7' }]}
                      onPress={() => Alert.alert('Print', 'Sending to print...')}
                    >
                      <Ionicons name="print" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Mobile-Optimized Announcement Types Cards */}
                <View style={styles.cardsContainer}>
                  {filteredAnnTypes.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="pricetag-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No announcement types found.</Text>
                    </View>
                  ) : (
                    filteredAnnTypes.map((item, idx) => (
                      <View key={item.id || idx} style={styles.recordCard}>
                        <View style={styles.recordCardHeader}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                            <View style={styles.cardSerialBadge}>
                              <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                            </View>
                            <Ionicons name="pricetag" size={15} color="#3B82F6" style={{ marginRight: 4 }} />
                            <Text style={styles.recordCardTitle} numberOfLines={1}>{item.name}</Text>
                          </View>
                          <View style={styles.statusActiveBadge}>
                            <Text style={styles.statusActiveBadgeText}>• {item.status || 'Active'}</Text>
                          </View>
                        </View>

                        <View style={styles.recordCardBottomRow}>
                          <View
                            style={[
                              styles.totalAnnBadge,
                              item.total_announcements > 0 && styles.totalAnnBadgeActive,
                            ]}
                          >
                            <Ionicons
                              name="megaphone-outline"
                              size={12}
                              color={item.total_announcements > 0 ? '#FFFFFF' : '#6B7280'}
                              style={{ marginRight: 4 }}
                            />
                            <Text
                              style={[
                                styles.totalAnnBadgeText,
                                item.total_announcements > 0 && styles.totalAnnBadgeTextActive,
                              ]}
                            >
                              {item.total_announcements}{' '}
                              {item.total_announcements === 1 ? 'Announcement' : 'Announcements'}
                            </Text>
                          </View>

                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            <TouchableOpacity
                              style={styles.rowEditBtn}
                              onPress={() => openEditModal('announcement-types', item)}
                            >
                              <Ionicons name="pencil" size={14} color="#4F46E5" />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.rowDeleteBtn}
                              onPress={() =>
                                Alert.alert('Delete', `Delete ${item.name}?`, [
                                  { text: 'Cancel', style: 'cancel' },
                                  {
                                    text: 'Delete',
                                    style: 'destructive',
                                    onPress: async () => {
                                      try {
                                        await organizationService.deleteAnnouncementType(item.id);
                                      } catch (e) {}
                                      setAnnouncementTypesList((p) => p.filter((x) => x.id !== item.id));
                                    },
                                  },
                                ])
                              }
                            >
                              <Ionicons name="trash" size={14} color="#EF4444" />
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    ))
                  )}
                </View>

                {/* Footer Pagination */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing 1 - {filteredAnnTypes.length} ({filteredAnnTypes.length})
                  </Text>
                  <View style={styles.paginationButtons}>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </TouchableOpacity>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}


            {/* VIEW 0.6: COLLEGE DONATION (Screenshots 1, 2, 3: college_donation) */}
            {activeTab === 'college-donation' && (
              <View style={styles.sectionCard}>
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="business" size={22} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>College Donation</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for College Donation
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={() => setIsDonationModalOpen(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.bannerAddBtnText}>Add College Donation</Text>
                  </TouchableOpacity>
                </View>

                {/* Toolbar */}
                <View style={styles.toolbarRow}>
                  <View style={styles.recordsPill}>
                    <Text style={styles.toolbarText}>10 records per page</Text>
                  </View>
                  <View style={styles.searchBarBox}>
                    <Ionicons name="search" size={15} color="#9CA3AF" style={{ marginRight: 6 }} />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search..."
                      placeholderTextColor="#9CA3AF"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>
                  <View style={styles.exportPills}>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#EF4444' }]}
                      onPress={() => Alert.alert('Export', 'Exporting PDF...')}
                    >
                      <Ionicons name="document-text" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#10B981' }]}
                      onPress={() => Alert.alert('Export', 'Exporting CSV...')}
                    >
                      <Ionicons name="grid" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#0284C7' }]}
                      onPress={() => Alert.alert('Print', 'Sending to print...')}
                    >
                      <Ionicons name="print" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Mobile-Optimized College Donation Cards */}
                <View style={styles.cardsContainer}>
                  {filteredDonations.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="business-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No donations found.</Text>
                    </View>
                  ) : (
                    filteredDonations.map((item, idx) => (
                      <View key={item.id || idx} style={styles.recordCard}>
                        <View style={styles.recordCardHeader}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                            <View style={styles.cardSerialBadge}>
                              <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                            </View>
                            <Text style={styles.recordCardTitle}>{item.donation_tittle}</Text>
                          </View>
                          <View style={styles.statusActiveBadge}>
                            <Text style={styles.statusActiveBadgeText}>• Active</Text>
                          </View>
                        </View>

                        <View style={styles.recordCardBottomRow}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                            <Ionicons name="school-outline" size={14} color="#6366F1" style={{ marginRight: 6 }} />
                            <Text style={styles.detailValue} numberOfLines={1}>{item.college}</Text>
                          </View>

                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            <TouchableOpacity
                              style={styles.rowEditBtn}
                              onPress={() => openEditModal('college-donation', item)}
                            >
                              <Ionicons name="pencil" size={14} color="#4F46E5" />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.rowDeleteBtn}
                              onPress={() =>
                                Alert.alert('Delete', `Delete ${item.donation_tittle}?`, [
                                  { text: 'Cancel', style: 'cancel' },
                                  {
                                    text: 'Delete',
                                    style: 'destructive',
                                    onPress: async () => {
                                      try {
                                        await organizationService.deleteCollegeDonation(item.id);
                                      } catch (e) {}
                                      setCollegeDonationsList((p) => p.filter((x) => x.id !== item.id));
                                    },
                                  },
                                ])
                              }
                            >
                              <Ionicons name="trash" size={14} color="#EF4444" />
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    ))
                  )}
                </View>

                {/* Footer Pagination */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing {filteredDonations.length > 0 ? 1 : 0} to {filteredDonations.length} of {filteredDonations.length} entries
                  </Text>
                  <View style={styles.paginationButtons}>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </TouchableOpacity>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}




            {/* TAB: CATEGORY (Screenshots 1 & 2: organization/category) */}
            {activeTab === 'category' && (
              <View style={styles.sectionCard}>
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="pricetag" size={22} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Category</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Category
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={() => setIsCategoryModalOpen(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.bannerAddBtnText}>Add Category</Text>
                  </TouchableOpacity>
                </View>

                {/* Toolbar (Screenshot 1) */}
                <View style={styles.toolbarRow}>
                  <View style={styles.recordsPill}>
                    <Text style={styles.toolbarText}>10 records per page</Text>
                  </View>
                  <View style={styles.searchBarBox}>
                    <Ionicons name="search" size={15} color="#9CA3AF" style={{ marginRight: 6 }} />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search..."
                      placeholderTextColor="#9CA3AF"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>
                  <View style={styles.exportPills}>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#EF4444' }]}
                      onPress={() => Alert.alert('Export', 'Exporting PDF...')}
                    >
                      <Ionicons name="document-text" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#10B981' }]}
                      onPress={() => Alert.alert('Export', 'Exporting CSV...')}
                    >
                      <Ionicons name="grid" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#0284C7' }]}
                      onPress={() => Alert.alert('Print', 'Sending to print...')}
                    >
                      <Ionicons name="print" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Mobile-Optimized Category Cards */}
                <View style={styles.cardsContainer}>
                  {filteredCategories.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="pricetags-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No categories found.</Text>
                    </View>
                  ) : (
                    filteredCategories.map((item, idx) => (
                      <View key={item.id || idx} style={styles.recordCard}>
                        <View style={styles.recordCardHeader}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                            <View style={styles.cardSerialBadge}>
                              <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                            </View>
                            <Ionicons name="pricetag-outline" size={15} color="#6366F1" style={{ marginRight: 4 }} />
                            <Text style={styles.recordCardTitle}>{item.name}</Text>
                          </View>
                          <View style={styles.statusActiveBadge}>
                            <Text style={styles.statusActiveBadgeText}>• {item.status || 'Active'}</Text>
                          </View>
                        </View>

                        <View style={styles.recordCardBottomRow}>
                          <Text style={{ fontSize: 12, color: '#64748B' }}>Category Master</Text>
                          <TouchableOpacity
                            style={styles.rowEditBtn}
                            onPress={() => openEditModal('category', item)}
                          >
                            <Ionicons name="pencil" size={14} color="#4F46E5" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))
                  )}
                </View>

                {/* Footer Pagination (Screenshot 1: Showing 1 - 5 (5)) */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing 1 - {filteredCategories.length} ({filteredCategories.length})
                  </Text>
                  <View style={styles.paginationButtons}>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </TouchableOpacity>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}




            {/* TAB: DEPARTMENT (matches DepartmentController.php) */}
            {activeTab === 'department' && (
              <View style={styles.sectionCard}>
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="business-outline" size={22} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Department</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage institutional departments, assigned colleges & HODs
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.bannerAddBtn, { backgroundColor: '#1E1B4B' }]}
                    onPress={() => setIsDepartmentModalOpen(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.bannerAddBtnText}>Add Department</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.toolbarRow}>
                  <View style={styles.recordsPill}>
                    <Text style={styles.toolbarText}>{filteredDepartments.length} departments</Text>
                  </View>
                  <View style={styles.searchBarBox}>
                    <Ionicons name="search" size={15} color="#9CA3AF" style={{ marginRight: 6 }} />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search department, college, HOD..."
                      placeholderTextColor="#9CA3AF"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>
                </View>

                <View style={styles.cardsContainer}>
                  {filteredDepartments.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="business-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No departments found.</Text>
                    </View>
                  ) : (
                    filteredDepartments.map((item, idx) => (
                      <View key={item.id || idx} style={styles.recordCard}>
                        <View style={styles.recordCardHeader}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                            <View style={styles.cardSerialBadge}>
                              <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                            </View>
                            <Ionicons name="business" size={15} color="#4F46E5" style={{ marginRight: 4 }} />
                            <Text style={styles.recordCardTitle} numberOfLines={1}>
                              {item.department_name}
                            </Text>
                          </View>
                          <View style={styles.statusActiveBadge}>
                            <Text style={styles.statusActiveBadgeText}>• {item.status || 'Active'}</Text>
                          </View>
                        </View>

                        <View style={{ paddingVertical: 6, gap: 3 }}>
                          <Text style={{ fontSize: 12, color: '#475569' }}>
                            College: <Text style={{ fontWeight: '600', color: '#0F172A' }}>{item.college_name || 'N/A'}</Text>
                          </Text>
                          <Text style={{ fontSize: 12, color: '#475569' }}>
                            Department Head: <Text style={{ fontWeight: '600', color: '#0F172A' }}>{item.department_head_name || 'Not Assigned'}</Text>
                          </Text>
                        </View>

                        <View style={styles.recordCardBottomRow}>
                          <Text style={{ fontSize: 12, color: '#64748B' }}>Department Master</Text>
                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            <TouchableOpacity
                              style={styles.rowEditBtn}
                              onPress={() => openEditModal('department', item)}
                            >
                              <Ionicons name="pencil" size={14} color="#4F46E5" />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.rowDeleteBtn}
                              onPress={() =>
                                Alert.alert('Delete', `Delete ${item.department_name}?`, [
                                  { text: 'Cancel', style: 'cancel' },
                                  {
                                    text: 'Delete',
                                    style: 'destructive',
                                    onPress: async () => {
                                      try {
                                        await organizationService.deleteDepartment(item.id);
                                      } catch (e) {}
                                      setDepartmentsList((p) => p.filter((x) => x.id !== item.id));
                                    },
                                  },
                                ])
                              }
                            >
                              <Ionicons name="trash" size={14} color="#EF4444" />
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    ))
                  )}
                </View>
              </View>
            )}

            {/* TAB: DEDUCTION (Screenshots 1 & 2: organization/deduction) */}
            {activeTab === 'deduction' && (
              <View style={styles.sectionCard}>
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="remove-circle-outline" size={22} color="#EF4444" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Deduction</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Deduction
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={() => setIsDeductionModalOpen(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.bannerAddBtnText}>Add Deduction</Text>
                  </TouchableOpacity>
                </View>

                {/* Toolbar */}
                <View style={styles.toolbarRow}>
                  <View style={styles.recordsPill}>
                    <Text style={styles.toolbarText}>10 records per page</Text>
                  </View>
                  <View style={styles.searchBarBox}>
                    <Ionicons name="search" size={15} color="#9CA3AF" style={{ marginRight: 6 }} />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search..."
                      placeholderTextColor="#9CA3AF"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>
                  <View style={styles.exportPills}>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#EF4444' }]}
                      onPress={() => Alert.alert('Export', 'Exporting PDF...')}
                    >
                      <Ionicons name="document-text" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#10B981' }]}
                      onPress={() => Alert.alert('Export', 'Exporting CSV...')}
                    >
                      <Ionicons name="grid" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#0284C7' }]}
                      onPress={() => Alert.alert('Print', 'Sending to print...')}
                    >
                      <Ionicons name="print" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Mobile-Optimized Deduction Cards */}
                <View style={styles.cardsContainer}>
                  {filteredDeductions.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="remove-circle-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No deductions found.</Text>
                    </View>
                  ) : (
                    filteredDeductions.map((item, idx) => (
                      <View key={item.id || idx} style={styles.recordCard}>
                        <View style={styles.recordCardHeader}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                            <View style={styles.cardSerialBadge}>
                              <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                            </View>
                            <Ionicons name="remove-circle-outline" size={15} color="#EF4444" style={{ marginRight: 4 }} />
                            <Text style={styles.recordCardTitle}>{item.name}</Text>
                          </View>
                          <View style={styles.statusActiveBadge}>
                            <Text style={styles.statusActiveBadgeText}>• {item.status || 'Active'}</Text>
                          </View>
                        </View>

                        <View style={styles.recordCardBottomRow}>
                          <Text style={{ fontSize: 12, color: '#64748B' }}>Deduction Master</Text>
                          <TouchableOpacity
                            style={styles.rowEditBtn}
                            onPress={() => openEditModal('deduction', item)}
                          >
                            <Ionicons name="pencil" size={14} color="#4F46E5" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))
                  )}
                </View>

                {/* Footer Pagination (Screenshot 1: Showing 1 - 1 (1)) */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing 1 - {filteredDeductions.length} ({filteredDeductions.length})
                  </Text>
                  <View style={styles.paginationButtons}>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </TouchableOpacity>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}


            {/* TAB: DESIGNATION (Screenshots 1 & 2: organization/designations) */}
            {activeTab === 'designation' && (
              <View style={styles.sectionCard}>
                {/* Hero Banner (Screenshot 1: organization/designations) */}
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="id-card-outline" size={22} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Designation</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Designation
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={() => setIsDesignationModalOpen(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.bannerAddBtnText}>Add Designation</Text>
                  </TouchableOpacity>
                </View>

                {/* Table Controls (Screenshot 1: records per page + search + export pills) */}
                <View style={styles.tableControls}>
                  <View style={styles.recordsDropdown}>
                    <Text style={styles.recordsText}>10</Text>
                    <Ionicons name="chevron-down" size={12} color="#475569" />
                  </View>
                  <Text style={styles.recordsLabel}>records per page</Text>

                  <View style={styles.tableSearchWrap}>
                    <Text style={styles.searchPrompt}>Search</Text>
                    <TextInput
                      style={styles.tableSearchInput}
                      placeholder=""
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>

                  <View style={styles.exportPills}>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#EF4444' }]}>
                      <Ionicons name="document-text" size={12} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#10B981' }]}>
                      <Ionicons name="grid" size={12} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#0EA5E9' }]}>
                      <Ionicons name="print" size={12} color="#FFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Mobile-Optimized Designation Cards */}
                <View style={styles.cardsContainer}>
                  {filteredDesignations.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="id-card-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No designations found.</Text>
                    </View>
                  ) : (
                    filteredDesignations.map((item, idx) => (
                      <View key={item.id || idx} style={styles.recordCard}>
                        <View style={styles.recordCardHeader}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                            <View style={styles.cardSerialBadge}>
                              <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                            </View>
                            <Ionicons name="id-card-outline" size={16} color="#4F46E5" style={{ marginRight: 4 }} />
                            <Text style={styles.recordCardTitle}>{item.name || item.designation_name}</Text>
                          </View>
                          <View style={styles.statusActiveBadge}>
                            <Text style={styles.statusActiveBadgeText}>• {item.status || 'Active'}</Text>
                          </View>
                        </View>

                        <View style={styles.recordCardBottomRow}>
                          <Text style={{ fontSize: 12, color: '#64748B' }}>Designation Master</Text>
                          <TouchableOpacity
                            style={styles.rowEditBtn}
                            onPress={() => openEditModal('designation', item)}
                          >
                            <Ionicons name="pencil" size={14} color="#4F46E5" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))
                  )}
                </View>

                {/* Footer Pagination (Screenshot 1: organization/designations) */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing 1 - {filteredDesignations.length} ({filteredDesignations.length})
                  </Text>
                  <View style={styles.paginationButtons}>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </TouchableOpacity>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}


            {/* TAB: SPECIALIZATION / SUBJECT EXPERT (Screenshots 1 & 2: discipline) */}
            {activeTab === 'specialization' && (
              <View style={styles.sectionCard}>
                {/* Hero Banner (Screenshot 1: discipline) */}
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="star" size={22} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Specialization/Subject Expert</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Specialization/Subject Expert
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={() => setIsSpecializationModalOpen(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.bannerAddBtnText}>Add Specialization/Subject Expert</Text>
                  </TouchableOpacity>
                </View>

                {/* Table Controls (No Purple Eye Button) */}
                <View style={styles.tableControls}>
                  <View style={styles.recordsDropdown}>
                    <Text style={styles.recordsText}>10</Text>
                    <Ionicons name="chevron-down" size={12} color="#475569" />
                  </View>
                  <Text style={styles.recordsLabel}>records per page</Text>

                  <View style={styles.tableSearchWrap}>
                    <Text style={styles.searchPrompt}>Search</Text>
                    <TextInput
                      style={styles.tableSearchInput}
                      placeholder=""
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>

                  <View style={styles.exportPills}>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#EF4444' }]}>
                      <Ionicons name="document-text" size={12} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#10B981' }]}>
                      <Ionicons name="grid" size={12} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#0EA5E9' }]}>
                      <Ionicons name="print" size={12} color="#FFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Cards View (Mobile Optimized) */}
                <View style={styles.cardsContainer}>
                  {filteredSpecializations.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="star-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No specializations found.</Text>
                    </View>
                  ) : (
                    filteredSpecializations.map((item, idx) => (
                      <View key={item.id || idx} style={styles.recordCard}>
                        <View style={styles.recordCardHeader}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                            <View style={styles.cardSerialBadge}>
                              <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                            </View>
                            <Ionicons name="star" size={15} color="#10B981" style={{ marginRight: 4 }} />
                            <Text style={styles.recordCardTitle}>{item.name || item.discipline_name}</Text>
                          </View>
                          <View style={styles.statusActiveBadge}>
                            <Text style={styles.statusActiveBadgeText}>• {item.status || 'Active'}</Text>
                          </View>
                        </View>

                        <View style={styles.recordCardBottomRow}>
                          <Text style={{ fontSize: 12, color: '#64748B' }}>Discipline Master</Text>
                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            <TouchableOpacity
                              style={styles.rowEditBtn}
                              onPress={() => openEditModal('specialization', item)}
                            >
                              <Ionicons name="pencil" size={14} color="#4F46E5" />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.rowDeleteBtn}
                              onPress={() =>
                                Alert.alert('Delete', `Delete ${item.name || item.discipline_name}?`, [
                                  { text: 'Cancel', style: 'cancel' },
                                  {
                                    text: 'Delete',
                                    style: 'destructive',
                                    onPress: async () => {
                                      try {
                                        await organizationService.deleteSpecialization(item.id);
                                      } catch (e) {}
                                      setSpecializationsList((p) => p.filter((x) => x.id !== item.id));
                                    },
                                  },
                                ])
                              }
                            >
                              <Ionicons name="trash" size={14} color="#EF4444" />
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    ))
                  )}
                </View>

                {/* Footer Pagination */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing 1 - {filteredSpecializations.length} ({filteredSpecializations.length})
                  </Text>
                  <View style={styles.paginationButtons}>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </TouchableOpacity>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* VIEW: DA (Screenshots 1 & 2: organization/da) */}
            {activeTab === 'da' && (
              <View style={styles.sectionCard}>
                {/* Hero Banner (Screenshot 1: organization/da) */}
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Text style={{ fontSize: 18, fontWeight: '700', color: '#4F46E5' }}>%</Text>
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>DA</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for DA
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={() => setIsDAModalOpen(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.bannerAddBtnText}>Add DA</Text>
                  </TouchableOpacity>
                </View>

                {/* Table Controls (No Purple Eye Button) */}
                <View style={styles.tableControls}>
                  <View style={styles.recordsDropdown}>
                    <Text style={styles.recordsText}>10</Text>
                    <Ionicons name="chevron-down" size={12} color="#475569" />
                  </View>
                  <Text style={styles.recordsLabel}>records per page</Text>

                  <View style={styles.tableSearchWrap}>
                    <Text style={styles.searchPrompt}>Search</Text>
                    <TextInput
                      style={styles.tableSearchInput}
                      placeholder=""
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>

                  <View style={styles.exportPills}>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#EF4444' }]}>
                      <Ionicons name="document-text" size={12} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#10B981' }]}>
                      <Ionicons name="grid" size={12} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#0EA5E9' }]}>
                      <Ionicons name="print" size={12} color="#FFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Cards View (Mobile Optimized) */}
                <View style={styles.cardsContainer}>
                  {filteredDAs.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="calculator-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No DA records found.</Text>
                    </View>
                  ) : (
                    filteredDAs.map((item, idx) => {
                      const isActive = (item.status || 'Active').toLowerCase() === 'active';
                      return (
                        <View key={item.id || idx} style={styles.recordCard}>
                          <View style={styles.recordCardHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                              <View style={styles.cardSerialBadge}>
                                <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                              </View>
                              <View style={{ backgroundColor: '#EEF2FF', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }}>
                                <Text style={{ fontSize: 16, fontWeight: '700', color: '#4F46E5' }}>
                                  {item.name}%
                                </Text>
                              </View>
                              <View style={{ backgroundColor: '#F1F5F9', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                                <Text style={{ fontSize: 11, fontWeight: '600', color: '#475569' }}>
                                  {item.da_type || 'Percentage'}
                                </Text>
                              </View>
                            </View>
                            <View style={isActive ? styles.statusActiveBadge : styles.statusInactiveBadge}>
                              <Text style={isActive ? styles.statusActiveBadgeText : styles.statusInactiveBadgeText}>
                                • {item.status || 'Active'}
                              </Text>
                            </View>
                          </View>

                          {(item.created_at || item.updated_at) && (
                            <View style={{ marginHorizontal: 4, marginTop: 6, paddingVertical: 6, borderTopWidth: 1, borderTopColor: '#F1F5F9', flexDirection: 'row', justifyContent: 'space-between' }}>
                              {item.created_at ? (
                                <Text style={{ fontSize: 11, color: '#64748B' }}>Created: {item.created_at}</Text>
                              ) : null}
                              {item.updated_at ? (
                                <Text style={{ fontSize: 11, color: '#64748B' }}>Updated: {item.updated_at}</Text>
                              ) : null}
                            </View>
                          )}

                          <View style={styles.recordCardBottomRow}>
                            <Text style={{ fontSize: 12, color: '#64748B' }}>Dearness Allowance</Text>
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                              <TouchableOpacity
                                style={styles.rowEditBtn}
                                onPress={() => openEditModal('da', item)}
                              >
                                <Ionicons name="pencil" size={14} color="#4F46E5" />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.rowDeleteBtn}
                                onPress={() =>
                                  Alert.alert('Delete', `Delete DA ${item.name}%?`, [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                      text: 'Delete',
                                      style: 'destructive',
                                      onPress: async () => {
                                        try {
                                          await organizationService.deleteDA(item.id);
                                        } catch (e) {}
                                        setDasList((p) => p.filter((x) => x.id !== item.id));
                                      },
                                    },
                                  ])
                                }
                              >
                                <Ionicons name="trash" size={14} color="#EF4444" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>

                {/* Footer Pagination */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing 1 - {filteredDAs.length} ({filteredDAs.length})
                  </Text>
                  <View style={styles.paginationButtons}>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </TouchableOpacity>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* VIEW: EMPLOYEE CATEGORY (Screenshots 1 & 2: organization/employee-type) */}
            {activeTab === 'employee-category' && (
              <View style={styles.sectionCard}>
                {/* Hero Banner (Screenshot 1: organization/employee-type) */}
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="people" size={22} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Employee Category</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Employee Category
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={() => setIsEmpCatModalOpen(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.bannerAddBtnText}>Add Employee Category</Text>
                  </TouchableOpacity>
                </View>

                {/* Table Controls (No Purple Eye Button) */}
                <View style={styles.tableControls}>
                  <View style={styles.recordsDropdown}>
                    <Text style={styles.recordsText}>10</Text>
                    <Ionicons name="chevron-down" size={12} color="#475569" />
                  </View>
                  <Text style={styles.recordsLabel}>records per page</Text>

                  <View style={styles.tableSearchWrap}>
                    <Text style={styles.searchPrompt}>Search</Text>
                    <TextInput
                      style={styles.tableSearchInput}
                      placeholder=""
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>

                  <View style={styles.exportPills}>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#EF4444' }]}>
                      <Ionicons name="document-text" size={12} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#10B981' }]}>
                      <Ionicons name="grid" size={12} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#0EA5E9' }]}>
                      <Ionicons name="print" size={12} color="#FFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Cards View (Mobile Optimized) */}
                <View style={styles.cardsContainer}>
                  {filteredEmployeeCategories.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="people-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No employee categories found.</Text>
                    </View>
                  ) : (
                    filteredEmployeeCategories.map((item, idx) => {
                      const isActive = (item.status || 'Active').toLowerCase() === 'active';
                      return (
                        <View key={item.id || idx} style={styles.recordCard}>
                          <View style={styles.recordCardHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                              <View style={styles.cardSerialBadge}>
                                <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                              </View>
                              <Ionicons name="people" size={16} color="#4F46E5" style={{ marginRight: 4 }} />
                              <Text style={styles.recordCardTitle}>{item.name}</Text>
                            </View>
                            <View style={isActive ? styles.statusActiveBadge : styles.statusInactiveBadge}>
                              <Text style={isActive ? styles.statusActiveBadgeText : styles.statusInactiveBadgeText}>
                                • {item.status || 'Active'}
                              </Text>
                            </View>
                          </View>

                          <View style={styles.recordCardBottomRow}>
                            <Text style={{ fontSize: 12, color: '#64748B' }}>Employee Type Master</Text>
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                              <TouchableOpacity
                                style={styles.rowEditBtn}
                                onPress={() => openEditModal('employee-category', item)}
                              >
                                <Ionicons name="pencil" size={14} color="#4F46E5" />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.rowDeleteBtn}
                                onPress={() =>
                                  Alert.alert('Delete', `Delete ${item.name}?`, [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                      text: 'Delete',
                                      style: 'destructive',
                                      onPress: async () => {
                                        try {
                                          await organizationService.deleteEmployeeCategory(item.id);
                                        } catch (e) {}
                                        setEmployeeCategoriesList((p) => p.filter((x) => x.id !== item.id));
                                      },
                                    },
                                  ])
                                }
                              >
                                <Ionicons name="trash" size={14} color="#EF4444" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>

                {/* Footer Pagination */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing 1 - {filteredEmployeeCategories.length} ({filteredEmployeeCategories.length})
                  </Text>
                  <View style={styles.paginationButtons}>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </TouchableOpacity>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* VIEW: FAMILY RELATION (Screenshots 1 & 2: organization/family_relation) */}
            {activeTab === 'family-relation' && (
              <View style={styles.sectionCard}>
                {/* Hero Banner (Screenshot 1: organization/family_relation) */}
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="heart" size={22} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Family Relation</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Family Relation
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={() => setIsFamilyRelationModalOpen(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.bannerAddBtnText}>Add Family Relation</Text>
                  </TouchableOpacity>
                </View>

                {/* Table Controls (No Purple Eye Button) */}
                <View style={styles.tableControls}>
                  <View style={styles.recordsDropdown}>
                    <Text style={styles.recordsText}>10</Text>
                    <Ionicons name="chevron-down" size={12} color="#475569" />
                  </View>
                  <Text style={styles.recordsLabel}>records per page</Text>

                  <View style={styles.tableSearchWrap}>
                    <Text style={styles.searchPrompt}>Search</Text>
                    <TextInput
                      style={styles.tableSearchInput}
                      placeholder=""
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>

                  <View style={styles.exportPills}>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#EF4444' }]}>
                      <Ionicons name="document-text" size={12} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#10B981' }]}>
                      <Ionicons name="grid" size={12} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#0EA5E9' }]}>
                      <Ionicons name="print" size={12} color="#FFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Cards View (Mobile Optimized, Strictly Card View) */}
                <View style={styles.cardsContainer}>
                  {filteredFamilyRelations.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="heart-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No family relations found.</Text>
                    </View>
                  ) : (
                    filteredFamilyRelations.map((item, idx) => {
                      const isActive = (item.status || 'Active').toLowerCase() === 'active';
                      return (
                        <View key={item.id || idx} style={styles.recordCard}>
                          <View style={styles.recordCardHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                              <View style={styles.cardSerialBadge}>
                                <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                              </View>
                              <Ionicons name="heart" size={16} color="#EF4444" style={{ marginRight: 4 }} />
                              <Text style={styles.recordCardTitle}>{item.name}</Text>
                            </View>
                            <View style={isActive ? styles.statusActiveBadge : styles.statusInactiveBadge}>
                              <Text style={isActive ? styles.statusActiveBadgeText : styles.statusInactiveBadgeText}>
                                • {item.status || 'Active'}
                              </Text>
                            </View>
                          </View>

                          <View style={styles.recordCardBottomRow}>
                            <Text style={{ fontSize: 12, color: '#64748B' }}>Relation Master</Text>
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                              <TouchableOpacity
                                style={styles.rowEditBtn}
                                onPress={() => openEditModal('family-relation', item)}
                              >
                                <Ionicons name="pencil" size={14} color="#4F46E5" />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.rowDeleteBtn}
                                onPress={() =>
                                  Alert.alert('Delete', `Delete ${item.name}?`, [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                      text: 'Delete',
                                      style: 'destructive',
                                      onPress: async () => {
                                        try {
                                          await organizationService.deleteFamilyRelation(item.id);
                                        } catch (e) {}
                                        setFamilyRelationsList((p) => p.filter((x) => x.id !== item.id));
                                      },
                                    },
                                  ])
                                }
                              >
                                <Ionicons name="trash" size={14} color="#EF4444" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>

                {/* Footer Pagination */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing 1 - {filteredFamilyRelations.length} ({filteredFamilyRelations.length})
                  </Text>
                  <View style={styles.paginationButtons}>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </TouchableOpacity>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* VIEW: GPF INTEREST RATE (Screenshots 1 & 2: organization/gpf_interest_rate) */}
            {activeTab === 'gpf-interest-rate' && (
              <View style={styles.sectionCard}>
                {/* Hero Banner (Screenshot 1: organization/gpf_interest_rate) */}
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Text style={{ fontSize: 18, fontWeight: '700', color: '#4F46E5' }}>%</Text>
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>GPF Interest Rate</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for GPF Interest Rate
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={() => setIsGpfModalOpen(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.bannerAddBtnText}>Add GPF Interest Rate</Text>
                  </TouchableOpacity>
                </View>

                {/* Table Controls (No Purple Eye Button) */}
                <View style={styles.tableControls}>
                  <View style={styles.recordsDropdown}>
                    <Text style={styles.recordsText}>10</Text>
                    <Ionicons name="chevron-down" size={12} color="#475569" />
                  </View>
                  <Text style={styles.recordsLabel}>records per page</Text>

                  <View style={styles.tableSearchWrap}>
                    <Text style={styles.searchPrompt}>Search</Text>
                    <TextInput
                      style={styles.tableSearchInput}
                      placeholder=""
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>

                  <View style={styles.exportPills}>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#EF4444' }]}>
                      <Ionicons name="document-text" size={12} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#10B981' }]}>
                      <Ionicons name="grid" size={12} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#0EA5E9' }]}>
                      <Ionicons name="print" size={12} color="#FFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Cards View (Mobile Optimized, Strictly Card View) */}
                <View style={styles.cardsContainer}>
                  {filteredGpfInterestRates.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="trending-up-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No GPF interest rate records found.</Text>
                    </View>
                  ) : (
                    filteredGpfInterestRates.map((item, idx) => {
                      const isActive = (item.status || 'Active').toLowerCase() === 'active';
                      return (
                        <View key={item.id || idx} style={styles.recordCard}>
                          <View style={styles.recordCardHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                              <View style={styles.cardSerialBadge}>
                                <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                              </View>
                              <View style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }}>
                                <Text style={{ fontSize: 16, fontWeight: '700', color: '#D97706' }}>
                                  {item.name}%
                                </Text>
                              </View>
                              <Text style={{ fontSize: 13, fontWeight: '600', color: '#475569' }}>
                                Annual Rate
                              </Text>
                            </View>
                            <View style={isActive ? styles.statusActiveBadge : styles.statusInactiveBadge}>
                              <Text style={isActive ? styles.statusActiveBadgeText : styles.statusInactiveBadgeText}>
                                • {item.status || 'Active'}
                              </Text>
                            </View>
                          </View>

                          <View style={styles.recordCardBottomRow}>
                            <Text style={{ fontSize: 12, color: '#64748B' }}>GPF Master</Text>
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                              <TouchableOpacity
                                style={styles.rowEditBtn}
                                onPress={() => openEditModal('gpf-interest-rate', item)}
                              >
                                <Ionicons name="pencil" size={14} color="#4F46E5" />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.rowDeleteBtn}
                                onPress={() =>
                                  Alert.alert('Delete', `Delete GPF Rate ${item.name}%?`, [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                      text: 'Delete',
                                      style: 'destructive',
                                      onPress: async () => {
                                        try {
                                          await organizationService.deleteGpfInterestRate(item.id);
                                        } catch (e) {}
                                        setGpfInterestRatesList((p) => p.filter((x) => x.id !== item.id));
                                      },
                                    },
                                  ])
                                }
                              >
                                <Ionicons name="trash" size={14} color="#EF4444" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>

                {/* Footer Pagination */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing 1 - {filteredGpfInterestRates.length} ({filteredGpfInterestRates.length})
                  </Text>
                  <View style={styles.paginationButtons}>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </TouchableOpacity>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* VIEW: GRADE PAYS (Web Portal Screenshots 1 & 2: grade_pays) */}
            {activeTab === 'grade-pays' && (
              <View style={styles.sectionCard}>
                {/* Hero Banner (Screenshot 1: grade_pays) */}
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Text style={{ fontSize: 18, fontWeight: '700', color: '#4F46E5' }}>₹</Text>
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Grade Pays</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Grade Pays
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={() => setIsGradePayModalOpen(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.bannerAddBtnText}>Add Grade Pay</Text>
                  </TouchableOpacity>
                </View>

                {/* Table Controls (No Purple Eye Button) */}
                <View style={styles.tableControls}>
                  <View style={styles.recordsDropdown}>
                    <Text style={styles.recordsText}>10</Text>
                    <Ionicons name="chevron-down" size={12} color="#475569" />
                  </View>
                  <Text style={styles.recordsLabel}>records per page</Text>

                  <View style={styles.tableSearchWrap}>
                    <Text style={styles.searchPrompt}>Search</Text>
                    <TextInput
                      style={styles.tableSearchInput}
                      placeholder=""
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>

                  <View style={styles.exportPills}>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#EF4444' }]}>
                      <Ionicons name="document-text" size={12} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#10B981' }]}>
                      <Ionicons name="grid" size={12} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#0EA5E9' }]}>
                      <Ionicons name="print" size={12} color="#FFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Cards View (Mobile Optimized, Strictly Card View) */}
                <View style={styles.cardsContainer}>
                  {filteredGradePays.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="cash-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No Grade Pay records found.</Text>
                    </View>
                  ) : (
                    filteredGradePays.map((item, idx) => {
                      const isActive = (item.status || 'Active').toLowerCase() === 'active';
                      return (
                        <View key={item.id || idx} style={styles.recordCard}>
                          {/* Card Header: Serial, Grade Pay Badge, Level Badge, Status */}
                          <View style={styles.recordCardHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', flex: 1 }}>
                              <View style={styles.cardSerialBadge}>
                                <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                              </View>
                              <View style={{ backgroundColor: '#ECFDF5', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1, borderColor: '#A7F3D0' }}>
                                <Text style={{ fontSize: 15, fontWeight: '700', color: '#059669' }}>
                                  ₹{item.grade_pay || item.grade_pay_name}
                                </Text>
                              </View>
                              <View style={{ backgroundColor: '#EEF2FF', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, borderWidth: 1, borderColor: '#C7D2FE' }}>
                                <Text style={{ fontSize: 12, fontWeight: '600', color: '#4338CA' }}>
                                  Level {item.level || item.grade_pay_level}
                                </Text>
                              </View>
                            </View>
                            <View style={isActive ? styles.statusActiveBadge : styles.statusInactiveBadge}>
                              <Text style={isActive ? styles.statusActiveBadgeText : styles.statusInactiveBadgeText}>
                                • {item.status || 'Active'}
                              </Text>
                            </View>
                          </View>

                          {/* Card Details: Pay Band */}
                          <View style={{ backgroundColor: '#F8FAFC', borderRadius: 8, padding: 10, marginVertical: 8 }}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                              <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '500' }}>Pay Band</Text>
                              <Text style={{ fontSize: 13, fontWeight: '700', color: '#1E293B' }}>
                                {item.pay_band || item.grade_pay_band || '-'}
                              </Text>
                            </View>
                          </View>

                          {/* Card Footer: Master info and Actions */}
                          <View style={styles.recordCardBottomRow}>
                            <Text style={{ fontSize: 12, color: '#64748B' }}>Pay Scale Master</Text>
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                              <TouchableOpacity
                                style={styles.rowEditBtn}
                                onPress={() => openEditModal('grade-pays', item)}
                              >
                                <Ionicons name="pencil" size={14} color="#4F46E5" />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.rowDeleteBtn}
                                onPress={() =>
                                  Alert.alert('Delete', `Delete Grade Pay ₹${item.grade_pay || item.grade_pay_name}?`, [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                      text: 'Delete',
                                      style: 'destructive',
                                      onPress: async () => {
                                        try {
                                          await organizationService.deleteGradePay(item.id);
                                        } catch (e) {}
                                        setGradePaysList((p) => p.filter((x) => x.id !== item.id));
                                      },
                                    },
                                  ])
                                }
                              >
                                <Ionicons name="trash" size={14} color="#EF4444" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>

                {/* Footer Pagination */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing 1 - {filteredGradePays.length} ({filteredGradePays.length})
                  </Text>
                  <View style={styles.paginationButtons}>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </TouchableOpacity>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* VIEW: GRIEVANCE CATEGORY (Web Portal Screenshots 1 & 2: grievance-category) */}
            {activeTab === 'grievance-category' && (
              <View style={styles.sectionCard}>
                {/* Hero Banner (Screenshot 1: grievance-category) */}
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="pricetag" size={20} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Grievance Category</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Grievance Category
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={() => setIsGrievanceCategoryModalOpen(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.bannerAddBtnText}>Add Grievance Category</Text>
                  </TouchableOpacity>
                </View>

                {/* Table Controls (No Purple Eye Button) */}
                <View style={styles.tableControls}>
                  <View style={styles.recordsDropdown}>
                    <Text style={styles.recordsText}>10</Text>
                    <Ionicons name="chevron-down" size={12} color="#475569" />
                  </View>
                  <Text style={styles.recordsLabel}>records per page</Text>

                  <View style={styles.tableSearchWrap}>
                    <Text style={styles.searchPrompt}>Search</Text>
                    <TextInput
                      style={styles.tableSearchInput}
                      placeholder=""
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>

                  <View style={styles.exportPills}>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#EF4444' }]}>
                      <Ionicons name="document-text" size={12} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#10B981' }]}>
                      <Ionicons name="grid" size={12} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#0EA5E9' }]}>
                      <Ionicons name="print" size={12} color="#FFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Cards View (Mobile Optimized, Strictly Card View) */}
                <View style={styles.cardsContainer}>
                  {filteredGrievanceCategories.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="pricetag-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No Grievance Category records found.</Text>
                    </View>
                  ) : (
                    filteredGrievanceCategories.map((item, idx) => {
                      const isActive = (item.status || 'Active').toLowerCase() === 'active';
                      return (
                        <View key={item.id || idx} style={styles.recordCard}>
                          {/* Card Header: Serial, Name, Status */}
                          <View style={styles.recordCardHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                              <View style={styles.cardSerialBadge}>
                                <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                              </View>
                              <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 15, fontWeight: '700', color: '#1E293B' }}>
                                  {item.name}
                                </Text>
                              </View>
                            </View>
                            <View style={isActive ? styles.statusActiveBadge : styles.statusInactiveBadge}>
                              <Text style={isActive ? styles.statusActiveBadgeText : styles.statusInactiveBadgeText}>
                                • {item.status || 'Active'}
                              </Text>
                            </View>
                          </View>

                          {/* Card Footer: Master info and Actions */}
                          <View style={styles.recordCardBottomRow}>
                            <Text style={{ fontSize: 12, color: '#64748B' }}>Grievance Redressal Category</Text>
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                              <TouchableOpacity
                                style={styles.rowEditBtn}
                                onPress={() => openEditModal('grievance-category', item)}
                              >
                                <Ionicons name="pencil" size={14} color="#4F46E5" />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.rowDeleteBtn}
                                onPress={() =>
                                  Alert.alert('Delete', `Delete Grievance Category "${item.name}"?`, [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                      text: 'Delete',
                                      style: 'destructive',
                                      onPress: async () => {
                                        try {
                                          await organizationService.deleteGrievanceCategory(item.id);
                                        } catch (e) {}
                                        setGrievanceCategoriesList((p) => p.filter((x) => x.id !== item.id));
                                      },
                                    },
                                  ])
                                }
                              >
                                <Ionicons name="trash" size={14} color="#EF4444" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>

                {/* Footer Pagination */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing 1 - {filteredGrievanceCategories.length} ({filteredGrievanceCategories.length})
                  </Text>
                  <View style={styles.paginationButtons}>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </TouchableOpacity>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* VIEW: GRIEVANCE NAME (Web Portal Screenshots 1 & 2: Grievance-Name) */}
            {activeTab === 'grievance-name' && (
              <View style={styles.sectionCard}>
                {/* Hero Banner (Screenshot 1: Grievance-Name) */}
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="hammer" size={20} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Grievance Name</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Grievance Name
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={() => setIsGrievanceNameModalOpen(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.bannerAddBtnText}>Add Grievance Name</Text>
                  </TouchableOpacity>
                </View>

                {/* Table Controls (No Purple Eye Button) */}
                <View style={styles.tableControls}>
                  <View style={styles.recordsDropdown}>
                    <Text style={styles.recordsText}>10</Text>
                    <Ionicons name="chevron-down" size={12} color="#475569" />
                  </View>
                  <Text style={styles.recordsLabel}>records per page</Text>

                  <View style={styles.tableSearchWrap}>
                    <Text style={styles.searchPrompt}>Search</Text>
                    <TextInput
                      style={styles.tableSearchInput}
                      placeholder=""
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>

                  <View style={styles.exportPills}>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#EF4444' }]}>
                      <Ionicons name="document-text" size={12} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#10B981' }]}>
                      <Ionicons name="grid" size={12} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportPill, { backgroundColor: '#0EA5E9' }]}>
                      <Ionicons name="print" size={12} color="#FFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Cards View (Mobile Optimized, Strictly Card View) */}
                <View style={styles.cardsContainer}>
                  {filteredGrievanceNames.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="hammer-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No Grievance Name records found.</Text>
                    </View>
                  ) : (
                    filteredGrievanceNames.map((item, idx) => {
                      const isActive = (item.status || 'Active').toLowerCase() === 'active';
                      return (
                        <View key={item.id || idx} style={styles.recordCard}>
                          {/* Card Header: Serial, Name, Status */}
                          <View style={styles.recordCardHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                              <View style={styles.cardSerialBadge}>
                                <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                              </View>
                              <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 15, fontWeight: '700', color: '#1E293B' }}>
                                  {item.name}
                                </Text>
                              </View>
                            </View>
                            <View style={isActive ? styles.statusActiveBadge : styles.statusInactiveBadge}>
                              <Text style={isActive ? styles.statusActiveBadgeText : styles.statusInactiveBadgeText}>
                                • {item.status || 'Active'}
                              </Text>
                            </View>
                          </View>

                          {/* Grievance Category Detail */}
                          <View style={{ backgroundColor: '#F8FAFC', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, marginVertical: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '500' }}>Grievance Category</Text>
                            <View style={{ backgroundColor: '#EEF2FF', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1, borderColor: '#C7D2FE' }}>
                              <Text style={{ fontSize: 12, fontWeight: '700', color: '#4338CA' }}>
                                {item.grievance_category_name || item.category_name || 'SC-ST Grievance'}
                              </Text>
                            </View>
                          </View>

                          {/* Card Footer: Master info and Actions */}
                          <View style={styles.recordCardBottomRow}>
                            <Text style={{ fontSize: 12, color: '#64748B' }}>Grievance Registry</Text>
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                              <TouchableOpacity
                                style={styles.rowEditBtn}
                                onPress={() => openEditModal('grievance-name', item)}
                              >
                                <Ionicons name="pencil" size={14} color="#4F46E5" />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.rowDeleteBtn}
                                onPress={() =>
                                  Alert.alert('Delete', `Delete Grievance Name "${item.name}"?`, [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                      text: 'Delete',
                                      style: 'destructive',
                                      onPress: async () => {
                                        try {
                                          await organizationService.deleteGrievanceName(item.id);
                                        } catch (e) {}
                                        setGrievanceNamesList((p) => p.filter((x) => x.id !== item.id));
                                      },
                                    },
                                  ])
                                }
                              >
                                <Ionicons name="trash" size={14} color="#EF4444" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>

                {/* Footer Pagination */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing 1 - {filteredGrievanceNames.length} ({filteredGrievanceNames.length})
                  </Text>
                  <View style={styles.paginationButtons}>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </TouchableOpacity>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* VIEW: GRIEVANCE COMMITTEE MEMBER (grievance-committee-members) */}
            {activeTab === 'grievance-committee-member' && (
              <View style={styles.sectionCard}>
                {/* Hero Banner */}
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="people" size={20} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Grievance Committee Member</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Grievance Committee Member
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={openAddGcmModal}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 5 }} />
                    <Text style={styles.bannerAddBtnText}>Add Committee Member</Text>
                  </TouchableOpacity>
                </View>

                {/* Search & Export Toolbar */}
                <View style={styles.toolbarRow}>
                  <View style={styles.recordsPill}>
                    <Text style={styles.toolbarText}>10 records per page</Text>
                  </View>

                  <View style={styles.searchBarBox}>
                    <Ionicons name="search" size={15} color="#9CA3AF" style={{ marginRight: 6 }} />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search member, college, dept..."
                      placeholderTextColor="#9CA3AF"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>

                  <View style={styles.exportPills}>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#EF4444' }]}
                      onPress={() => Alert.alert('Export', `PDF report ready for ${filteredGrievanceMembers.length} committee members.`)}
                    >
                      <Ionicons name="document-text" size={13} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#10B981' }]}
                      onPress={() => Alert.alert('Export', `Excel/CSV ready for ${filteredGrievanceMembers.length} committee members.`)}
                    >
                      <Ionicons name="grid" size={13} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#0EA5E9' }]}
                      onPress={() => Alert.alert('Print', `Preparing print layout for ${filteredGrievanceMembers.length} committee members.`)}
                    >
                      <Ionicons name="print" size={13} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Cards List */}
                <View style={styles.cardsContainer}>
                  {loading ? (
                    <View style={styles.loadingBox}>
                      <ActivityIndicator size="small" color="#4F46E5" />
                      <Text style={styles.loadingText}>Loading Committee Members...</Text>
                    </View>
                  ) : filteredGrievanceMembers.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="people-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No Grievance Committee Member records found.</Text>
                    </View>
                  ) : (
                    filteredGrievanceMembers.map((item, idx) => {
                      const isChair = (item.member_type || '').toLowerCase() === 'chairperson';
                      return (
                        <View key={item.id || idx} style={styles.recordCard}>
                          {/* Card Header */}
                          <View style={styles.recordCardHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                              <View style={styles.cardSerialBadge}>
                                <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                              </View>
                              <Text style={styles.recordCardTitle} numberOfLines={2}>
                                {item.employee_name || item.employee_full_name || 'Committee Member'}
                              </Text>
                            </View>
                            <View
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 4,
                                backgroundColor: isChair ? '#FEF3C7' : '#EEF2FF',
                                paddingHorizontal: 8,
                                paddingVertical: 3,
                                borderRadius: 12,
                              }}
                            >
                              <Ionicons
                                name={isChair ? 'shield-checkmark' : 'person'}
                                size={11}
                                color={isChair ? '#B45309' : '#4338CA'}
                              />
                              <Text
                                style={{
                                  fontSize: 11,
                                  fontWeight: '700',
                                  color: isChair ? '#B45309' : '#4338CA',
                                }}
                              >
                                {item.member_type || 'Member'}
                              </Text>
                            </View>
                          </View>

                          {/* Member Details */}
                          <View style={styles.recordDetailsBox}>
                            <View style={styles.detailRow}>
                              <Ionicons name="folder-outline" size={14} color="#64748B" style={{ marginRight: 6 }} />
                              <Text style={styles.detailLabel}>Category: </Text>
                              <Text style={[styles.detailValue, { color: '#4338CA' }]}>
                                {item.grievance_category_name || item.category_name || '—'}
                              </Text>
                            </View>
                            <View style={styles.detailRow}>
                              <Ionicons name="business-outline" size={14} color="#64748B" style={{ marginRight: 6 }} />
                              <Text style={styles.detailLabel}>College: </Text>
                              <Text style={styles.detailValue}>{item.college_name || '—'}</Text>
                            </View>
                            <View style={styles.detailRow}>
                              <Ionicons name="briefcase-outline" size={14} color="#64748B" style={{ marginRight: 6 }} />
                              <Text style={styles.detailLabel}>Department: </Text>
                              <Text style={styles.detailValue}>{item.department_name || '—'}</Text>
                            </View>
                            <View style={styles.detailRow}>
                              <Ionicons name="ribbon-outline" size={14} color="#64748B" style={{ marginRight: 6 }} />
                              <Text style={styles.detailLabel}>Designation: </Text>
                              <Text style={styles.detailValue}>{item.designation_name || '—'}</Text>
                            </View>
                          </View>

                          {/* Card Footer */}
                          <View style={styles.recordCardBottomRow}>
                            <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '500' }}>
                              Actions
                            </Text>
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                              <TouchableOpacity
                                style={styles.rowEditBtn}
                                onPress={() => openEditGcmModal(item)}
                                activeOpacity={0.75}
                              >
                                <Ionicons name="pencil" size={14} color="#4F46E5" />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.rowDeleteBtn}
                                onPress={() =>
                                  Alert.alert('Delete Member', 'Are you sure you want to remove this committee member?', [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                      text: 'Delete',
                                      style: 'destructive',
                                      onPress: async () => {
                                        try {
                                          await organizationService.deleteGrievanceCommitteeMember(item.id);
                                        } catch (e) {}
                                        setGrievanceMembersList((p) => p.filter((x) => x.id !== item.id));
                                      },
                                    },
                                  ])
                                }
                              >
                                <Ionicons name="trash" size={14} color="#EF4444" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>

                {/* Footer Pagination */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing 1 - {filteredGrievanceMembers.length} ({filteredGrievanceMembers.length})
                  </Text>
                  <View style={styles.paginationButtons}>
                    <View style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </View>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <View style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </View>
                  </View>
                </View>
              </View>
            )}

            {/* VIEW: INSTITUTE / COLLEGE / UNIVERSITY (organization/colleges) */}
            {activeTab === 'colleges' && (
              <View style={styles.sectionCard}>
                {/* Hero Banner */}
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="school" size={20} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>College</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for College
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={openAddCollegeModal}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 5 }} />
                    <Text style={styles.bannerAddBtnText}>Add Institute/College/University</Text>
                  </TouchableOpacity>
                </View>

                {/* Search & Export Toolbar */}
                <View style={styles.toolbarRow}>
                  <View style={styles.recordsPill}>
                    <Text style={styles.toolbarText}>10 records per page</Text>
                  </View>

                  <View style={styles.searchBarBox}>
                    <Ionicons name="search" size={15} color="#9CA3AF" style={{ marginRight: 6 }} />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search..."
                      placeholderTextColor="#9CA3AF"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>

                  <View style={styles.exportPills}>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#EF4444' }]}
                      onPress={() => Alert.alert('Export', `PDF report ready for ${filteredColleges.length} colleges.`)}
                    >
                      <Ionicons name="document-text" size={13} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#10B981' }]}
                      onPress={() => Alert.alert('Export', `Excel/CSV ready for ${filteredColleges.length} colleges.`)}
                    >
                      <Ionicons name="grid" size={13} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#0EA5E9' }]}
                      onPress={() => Alert.alert('Print', `Preparing print layout for ${filteredColleges.length} colleges.`)}
                    >
                      <Ionicons name="print" size={13} color="#FFFFFF" />
                    </TouchableOpacity>

                  </View>
                </View>

                {/* Cards List */}
                <View style={styles.cardsContainer}>
                  {loading ? (
                    <View style={styles.loadingBox}>
                      <ActivityIndicator size="small" color="#4F46E5" />
                      <Text style={styles.loadingText}>Loading Colleges...</Text>
                    </View>
                  ) : filteredColleges.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="school-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No Institute/College/University records found.</Text>
                    </View>
                  ) : (
                    filteredColleges.map((item, idx) => {
                      const isActive = (item.status || 'Active').toLowerCase() === 'active';
                      return (
                        <View key={item.id || idx} style={styles.recordCard}>
                          <View style={styles.recordCardHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                              <View style={styles.cardSerialBadge}>
                                <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                              </View>
                              <Text style={styles.recordCardTitle} numberOfLines={2}>
                                {item.name || 'Institute Name'}
                              </Text>
                            </View>
                            <View
                              style={isActive ? styles.statusActiveBadge : styles.statusInactiveBadge}
                            >
                              <Text
                                style={isActive ? styles.statusActiveBadgeText : styles.statusInactiveBadgeText}
                              >
                                {item.status || 'Active'}
                              </Text>
                            </View>
                          </View>

                          <View style={styles.recordDetailsBox}>
                            <View style={styles.detailRow}>
                              <Ionicons name="location-outline" size={14} color="#64748B" style={{ marginRight: 6 }} />
                              <Text style={styles.detailLabel}>City: </Text>
                              <Text style={styles.detailValue}>{item.city || item.location || '—'}</Text>
                            </View>
                            <View style={styles.detailRow}>
                              <Ionicons name="globe-outline" size={14} color="#64748B" style={{ marginRight: 6 }} />
                              <Text style={styles.detailLabel}>Country: </Text>
                              <Text style={styles.detailValue}>{item.country || '—'}</Text>
                            </View>
                          </View>

                          <View style={styles.recordCardBottomRow}>
                            <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '500' }}>
                              Action
                            </Text>
                            <TouchableOpacity
                              style={styles.rowEditBtn}
                              onPress={() => openEditCollegeModal(item)}
                              activeOpacity={0.75}
                            >
                              <Ionicons name="pencil" size={14} color="#4F46E5" />
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>

                {/* Footer Pagination */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing 1 - {filteredColleges.length} ({filteredColleges.length})
                  </Text>
                  <View style={styles.paginationButtons}>
                    <View style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </View>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <View style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </View>
                  </View>
                </View>
              </View>
            )}

            {/* VIEW: LOCATION (organization/locations) */}
            {activeTab === 'locations' && (
              <View style={styles.sectionCard}>
                {/* Hero Banner */}
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="location" size={20} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Location</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Location
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={openAddLocationModal}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 5 }} />
                    <Text style={styles.bannerAddBtnText}>Add Location</Text>
                  </TouchableOpacity>
                </View>

                {/* Search & Export Toolbar */}
                <View style={styles.toolbarRow}>
                  <View style={styles.recordsPill}>
                    <Text style={styles.toolbarText}>10 records per page</Text>
                  </View>

                  <View style={styles.searchBarBox}>
                    <Ionicons name="search" size={15} color="#9CA3AF" style={{ marginRight: 6 }} />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search..."
                      placeholderTextColor="#9CA3AF"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>

                  <View style={styles.exportPills}>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#EF4444' }]}
                      onPress={() => Alert.alert('Export', `PDF report ready for ${filteredLocations.length} locations.`)}
                    >
                      <Ionicons name="document-text" size={13} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#10B981' }]}
                      onPress={() => Alert.alert('Export', `Excel/CSV ready for ${filteredLocations.length} locations.`)}
                    >
                      <Ionicons name="grid" size={13} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#0EA5E9' }]}
                      onPress={() => Alert.alert('Print', `Preparing print layout for ${filteredLocations.length} locations.`)}
                    >
                      <Ionicons name="print" size={13} color="#FFFFFF" />
                    </TouchableOpacity>

                  </View>
                </View>

                {/* Cards List */}
                <View style={styles.cardsContainer}>
                  {loading ? (
                    <View style={styles.loadingBox}>
                      <ActivityIndicator size="small" color="#4F46E5" />
                      <Text style={styles.loadingText}>Loading Locations...</Text>
                    </View>
                  ) : filteredLocations.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="location-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No Location records found.</Text>
                    </View>
                  ) : (
                    filteredLocations.map((item, idx) => {
                      const isActive = (item.status || 'Active').toLowerCase() === 'active';
                      return (
                        <View key={item.id || idx} style={styles.recordCard}>
                          <View style={styles.recordCardHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                              <View style={styles.cardSerialBadge}>
                                <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                              </View>
                              <Text style={styles.recordCardTitle} numberOfLines={2}>
                                {item.location_name || 'Location Name'}
                              </Text>
                            </View>
                            <View style={isActive ? styles.statusActiveBadge : styles.statusInactiveBadge}>
                              <Text style={isActive ? styles.statusActiveBadgeText : styles.statusInactiveBadgeText}>
                                {item.status || 'Active'}
                              </Text>
                            </View>
                          </View>

                          <View style={styles.recordDetailsBox}>
                            <View style={styles.detailRow}>
                              <Text style={styles.detailLabel}>Address Line 1: </Text>
                              <Text style={styles.detailValue}>{item.address1 || '—'}</Text>
                            </View>
                            <View style={styles.detailRow}>
                              <Text style={styles.detailLabel}>Address Line 2: </Text>
                              <Text style={styles.detailValue}>{item.address2 || '—'}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', gap: 12 }}>
                              <View style={[styles.detailRow, { flex: 1 }]}>
                                <Text style={styles.detailLabel}>City: </Text>
                                <Text style={styles.detailValue}>{item.city || '—'}</Text>
                              </View>
                              <View style={[styles.detailRow, { flex: 1 }]}>
                                <Text style={styles.detailLabel}>State: </Text>
                                <Text style={styles.detailValue}>{item.state || '—'}</Text>
                              </View>
                            </View>
                            <View style={{ flexDirection: 'row', gap: 12 }}>
                              <View style={[styles.detailRow, { flex: 1 }]}>
                                <Text style={styles.detailLabel}>Country: </Text>
                                <Text style={styles.detailValue}>{item.country || '—'}</Text>
                              </View>
                              <View style={[styles.detailRow, { flex: 1 }]}>
                                <Text style={styles.detailLabel}>ZIP: </Text>
                                <Text style={styles.detailValue}>
                                  {item.zip !== undefined && item.zip !== null && item.zip !== '' ? String(item.zip) : '0'}
                                </Text>
                              </View>
                            </View>
                          </View>

                          <View style={styles.recordCardBottomRow}>
                            <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '500' }}>
                              Action
                            </Text>
                            <TouchableOpacity
                              style={styles.rowEditBtn}
                              onPress={() => openEditLocationModal(item)}
                              activeOpacity={0.75}
                            >
                              <Ionicons name="pencil" size={14} color="#4F46E5" />
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>

                {/* Footer Pagination */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing 1 - {filteredLocations.length} ({filteredLocations.length})
                  </Text>
                  <View style={styles.paginationButtons}>
                    <View style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </View>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <View style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </View>
                  </View>
                </View>
              </View>
            )}

            {/* VIEW: LEAVE POLICY (Screenshot 1: Leave Policy) */}
            {activeTab === 'leave-policy' && (
              <View style={styles.sectionCard}>
                {/* Hero Banner */}
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="calendar" size={20} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Leave Policy</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Leave Policy
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={openAddLeavePolicyModal}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.bannerAddBtnText}>Add Leave Policy</Text>
                  </TouchableOpacity>
                </View>

                {/* Search & Export Toolbar */}
                <View style={styles.toolbarRow}>
                  <View style={styles.recordsPill}>
                    <Text style={styles.toolbarText}>10 records per page</Text>
                  </View>

                  <View style={styles.searchBarBox}>
                    <Ionicons name="search" size={15} color="#9CA3AF" style={{ marginRight: 6 }} />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search..."
                      placeholderTextColor="#9CA3AF"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>

                  <View style={styles.exportPills}>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#EF4444' }]}
                      onPress={() =>
                        Alert.alert(
                          'Export',
                          `PDF report ready for ${filteredLeavePolicies.length} leave policies.`
                        )
                      }
                    >
                      <Ionicons name="document-text" size={13} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#10B981' }]}
                      onPress={() =>
                        Alert.alert(
                          'Export',
                          `Excel/CSV ready for ${filteredLeavePolicies.length} leave policies.`
                        )
                      }
                    >
                      <Ionicons name="grid" size={13} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#0EA5E9' }]}
                      onPress={() =>
                        Alert.alert(
                          'Print',
                          `Preparing print layout for ${filteredLeavePolicies.length} leave policies.`
                        )
                      }
                    >
                      <Ionicons name="print" size={13} color="#FFFFFF" />
                    </TouchableOpacity>

                  </View>
                </View>

                {/* Cards List */}
                <View style={styles.cardsContainer}>
                  {loading ? (
                    <View style={styles.loadingBox}>
                      <ActivityIndicator size="small" color="#4F46E5" />
                      <Text style={styles.loadingText}>Loading Leave Policies...</Text>
                    </View>
                  ) : filteredLeavePolicies.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="calendar-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No Leave Policy records found.</Text>
                    </View>
                  ) : (
                    filteredLeavePolicies.map((item, idx) => {
                      const isActive = (item.status || 'Active').toLowerCase() === 'active';
                      const leaveTypeLabel =
                        (item.leave_type && item.leave_type.trim()) ||
                        (item.leave_type_name && item.leave_type_name.trim()) ||
                        '—';

                      return (
                        <View key={item.id || idx} style={styles.recordCard}>
                          <View style={styles.recordCardHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                              <View style={styles.cardSerialBadge}>
                                <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                              </View>
                              <Text style={styles.recordCardTitle} numberOfLines={2}>
                                {leaveTypeLabel}
                              </Text>
                            </View>
                            <View style={isActive ? styles.statusActiveBadge : styles.statusInactiveBadge}>
                              <Text
                                style={
                                  isActive
                                    ? styles.statusActiveBadgeText
                                    : styles.statusInactiveBadgeText
                                }
                              >
                                {item.status || 'Active'}
                              </Text>
                            </View>
                          </View>

                          <View style={styles.recordDetailsBox}>
                            <View style={{ flexDirection: 'row', gap: 12 }}>
                              <View style={[styles.detailRow, { flex: 1 }]}>
                                <Text style={styles.detailLabel}>Total Days: </Text>
                                <Text style={styles.detailValue}>{item.total_days ?? 0}</Text>
                              </View>
                              <View style={[styles.detailRow, { flex: 1 }]}>
                                <Text style={styles.detailLabel}>Carry Forward: </Text>
                                <Text style={styles.detailValue}>{item.carry_forward ?? 0}</Text>
                              </View>
                            </View>
                            <View style={{ flexDirection: 'row', gap: 12 }}>
                              <View style={[styles.detailRow, { flex: 1 }]}>
                                <Text style={styles.detailLabel}>Carry Forward Limit: </Text>
                                <Text style={styles.detailValue}>
                                  {item.carry_forward_limit ?? 0}
                                </Text>
                              </View>
                              <View style={[styles.detailRow, { flex: 1 }]}>
                                <Text style={styles.detailLabel}>Remarks: </Text>
                                <Text style={styles.detailValue}>
                                  {item.remarks !== undefined && item.remarks !== null && item.remarks !== ''
                                    ? String(item.remarks)
                                    : '0'}
                                </Text>
                              </View>
                            </View>
                          </View>

                          <View style={styles.recordCardBottomRow}>
                            <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '500' }}>
                              Action
                            </Text>
                            <TouchableOpacity
                              style={styles.rowEditBtn}
                              onPress={() => openEditLeavePolicyModal(item)}
                              activeOpacity={0.75}
                            >
                              <Ionicons name="pencil" size={14} color="#4F46E5" />
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>

                {/* Footer Pagination */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing 1 - {filteredLeavePolicies.length} ({filteredLeavePolicies.length})
                  </Text>
                  <View style={styles.paginationButtons}>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </TouchableOpacity>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* VIEW: MANAGE HOLIDAY (Screenshots 1 & 2: Manage Holiday) */}
            {activeTab === 'manage-holiday' && (
              <View style={styles.sectionCard}>
                {/* Hero Banner with Add Holiday and Copy to Next Year */}
                <View style={[styles.heroBanner, { flexWrap: 'wrap', gap: 10 }]}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="sunny" size={20} color="#4F46E5" />
                  </View>
                  <View style={[styles.bannerTextWrap, { minWidth: 160 }]}>
                    <Text style={styles.bannerTitle}>Manage Holiday</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Holiday
                    </Text>
                  </View>

                  {!isEmployee && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <TouchableOpacity
                        style={styles.bannerAddBtn}
                        onPress={openAddHolidayModal}
                        activeOpacity={0.85}
                      >
                        <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                        <Text style={styles.bannerAddBtnText}>Add Holiday</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.bannerAddBtn,
                          { backgroundColor: '#312E81', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
                        ]}
                        onPress={handleCopyHolidayToNextYear}
                        activeOpacity={0.85}
                      >
                        <Ionicons name="copy-outline" size={15} color="#FFFFFF" style={{ marginRight: 4 }} />
                        <Text style={styles.bannerAddBtnText}>Copy to Next Year</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>

                {/* Year Filter Chips */}
                <View style={{ paddingHorizontal: 14, paddingTop: 12, paddingBottom: 4 }}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 8 }}
                  >
                    <TouchableOpacity
                      style={[
                        styles.holidayYearChip,
                        holidaySelectedYear === 'All' && styles.holidayYearChipActive,
                      ]}
                      onPress={() => setHolidaySelectedYear('All')}
                    >
                      <Text
                        style={[
                          styles.holidayYearChipText,
                          holidaySelectedYear === 'All' && styles.holidayYearChipTextActive,
                        ]}
                      >
                        All Years
                      </Text>
                    </TouchableOpacity>
                    {holidayAvailableYears.map((yr) => (
                      <TouchableOpacity
                        key={yr}
                        style={[
                          styles.holidayYearChip,
                          holidaySelectedYear === String(yr) && styles.holidayYearChipActive,
                        ]}
                        onPress={() => setHolidaySelectedYear(String(yr))}
                      >
                        <Text
                          style={[
                            styles.holidayYearChipText,
                            holidaySelectedYear === String(yr) && styles.holidayYearChipTextActive,
                          ]}
                        >
                          Year: {yr}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                {/* Search & Export Toolbar */}
                <View style={styles.toolbarRow}>
                  <View style={styles.recordsPill}>
                    <Text style={styles.toolbarText}>10 records per page</Text>
                  </View>

                  <View style={styles.searchBarBox}>
                    <Ionicons name="search" size={15} color="#9CA3AF" style={{ marginRight: 6 }} />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search holiday, college..."
                      placeholderTextColor="#9CA3AF"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>

                  <View style={styles.exportPills}>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#EF4444' }]}
                      onPress={() =>
                        Alert.alert(
                          'Export',
                          `PDF report ready for ${filteredHolidays.length} holidays.`
                        )
                      }
                    >
                      <Ionicons name="document-text" size={13} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#10B981' }]}
                      onPress={() =>
                        Alert.alert(
                          'Export',
                          `Excel/CSV ready for ${filteredHolidays.length} holidays.`
                        )
                      }
                    >
                      <Ionicons name="grid" size={13} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#0EA5E9' }]}
                      onPress={() =>
                        Alert.alert(
                          'Print',
                          `Preparing print layout for ${filteredHolidays.length} holidays.`
                        )
                      }
                    >
                      <Ionicons name="print" size={13} color="#FFFFFF" />
                    </TouchableOpacity>

                  </View>
                </View>

                {/* Holiday Cards Container with Year Headings */}
                <View style={styles.cardsContainer}>
                  {loading ? (
                    <View style={styles.loadingBox}>
                      <ActivityIndicator size="small" color="#4F46E5" />
                      <Text style={styles.loadingText}>Loading Holidays...</Text>
                    </View>
                  ) : filteredHolidays.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="sunny-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No Holiday records found.</Text>
                    </View>
                  ) : (
                    Object.keys(holidaysByYear)
                      .sort((a, b) => Number(b) - Number(a))
                      .map((yearGroup) => (
                        <View key={yearGroup} style={{ marginBottom: 14 }}>
                          {/* Year Divider Banner */}
                          <View
                            style={{
                              backgroundColor: '#EEF2FF',
                              paddingVertical: 7,
                              paddingHorizontal: 12,
                              borderRadius: 10,
                              marginBottom: 10,
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              borderWidth: 1,
                              borderColor: '#C7D2FE',
                            }}
                          >
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <Ionicons name="calendar" size={15} color="#4F46E5" />
                              <Text style={{ fontSize: 13, fontWeight: '700', color: '#4338CA' }}>
                                Year: {yearGroup}
                              </Text>
                            </View>
                            <Text style={{ fontSize: 11, fontWeight: '600', color: '#4F46E5' }}>
                              {holidaysByYear[yearGroup].length} Holidays
                            </Text>
                          </View>

                          {holidaysByYear[yearGroup].map((item, idx) => {
                            const isActive = (item.status || 'Active').toLowerCase() === 'active';

                            return (
                              <View key={item.id || idx} style={styles.recordCard}>
                                <View style={styles.recordCardHeader}>
                                  <View
                                    style={{
                                      flexDirection: 'row',
                                      alignItems: 'center',
                                      gap: 8,
                                      flex: 1,
                                    }}
                                  >
                                    <View style={styles.cardSerialBadge}>
                                      <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                                    </View>
                                    <Text style={styles.recordCardTitle} numberOfLines={2}>
                                      {item.event_name || 'Holiday'}
                                    </Text>
                                  </View>

                                  <View
                                    style={
                                      isActive
                                        ? styles.statusActiveBadge
                                        : styles.statusInactiveBadge
                                    }
                                  >
                                    <Text
                                      style={
                                        isActive
                                          ? styles.statusActiveBadgeText
                                          : styles.statusInactiveBadgeText
                                      }
                                    >
                                      {item.status || 'Active'}
                                    </Text>
                                  </View>
                                </View>

                                <View style={styles.recordDetailsBox}>
                                  <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Institution: </Text>
                                    <Text style={styles.detailValue}>
                                      {item.college_name || 'All Colleges / Institutes'}
                                    </Text>
                                  </View>

                                  <View style={{ flexDirection: 'row', gap: 12 }}>
                                    <View style={[styles.detailRow, { flex: 1 }]}>
                                      <Text style={styles.detailLabel}>Start: </Text>
                                      <Text style={styles.detailValue}>
                                        {item.start_date_formatted || item.start_date || '—'}
                                      </Text>
                                    </View>
                                    <View style={[styles.detailRow, { flex: 1 }]}>
                                      <Text style={styles.detailLabel}>End: </Text>
                                      <Text style={styles.detailValue}>
                                        {item.end_date_formatted || item.end_date || '—'}
                                      </Text>
                                    </View>
                                  </View>

                                  {item.description ? (
                                    <View style={styles.detailRow}>
                                      <Text style={styles.detailLabel}>Description: </Text>
                                      <Text style={styles.detailValue} numberOfLines={2}>
                                        {item.description}
                                      </Text>
                                    </View>
                                  ) : null}
                                </View>

                                <View style={styles.recordCardBottomRow}>
                                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                    <Ionicons name="sunny" size={13} color="#F59E0B" />
                                    <Text
                                      style={{
                                        fontSize: 12,
                                        color: '#475569',
                                        fontWeight: '500',
                                      }}
                                    >
                                      Holiday ({item.year || yearGroup})
                                    </Text>
                                  </View>

                                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                    <TouchableOpacity
                                      style={[styles.rowEditBtn, { backgroundColor: '#E0F2FE' }]}
                                      onPress={() => {
                                        setViewingHoliday(item);
                                        setIsViewHolidayModalOpen(true);
                                      }}
                                      activeOpacity={0.75}
                                    >
                                      <Ionicons name="eye-outline" size={14} color="#0284C7" />
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                      style={styles.rowEditBtn}
                                      onPress={() => openEditHolidayModal(item)}
                                      activeOpacity={0.75}
                                    >
                                      <Ionicons name="pencil" size={14} color="#4F46E5" />
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                      style={styles.rowDeleteBtn}
                                      onPress={() =>
                                        Alert.alert(
                                          'Delete Holiday',
                                          `Are you sure you want to remove ${item.event_name}?`,
                                          [
                                            { text: 'Cancel', style: 'cancel' },
                                            {
                                              text: 'Delete',
                                              style: 'destructive',
                                              onPress: async () => {
                                                try {
                                                  await organizationService.deleteHoliday(item.id);
                                                } catch (e) {}
                                                setHolidaysList((p) =>
                                                  p.filter((x) => x.id !== item.id)
                                                );
                                              },
                                            },
                                          ]
                                        )
                                      }
                                      activeOpacity={0.75}
                                    >
                                      <Ionicons name="trash-outline" size={14} color="#EF4444" />
                                    </TouchableOpacity>
                                  </View>
                                </View>
                              </View>
                            );
                          })}
                        </View>
                      ))
                  )}
                </View>

                {/* Footer Pagination */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing 1 - {filteredHolidays.length} ({filteredHolidays.length})
                  </Text>
                  <View style={styles.paginationButtons}>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </TouchableOpacity>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* VIEW: OFFICE SHIFT (Screenshots: organization/office_shift) */}
            {activeTab === 'office-shift' && (
              <View style={styles.sectionCard}>
                {/* Hero Banner */}
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="time" size={20} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Office Shift</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Office Shift
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={openAddOfficeShiftModal}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.bannerAddBtnText}>Add Office Shift</Text>
                  </TouchableOpacity>
                </View>

                {/* Search & Export Toolbar */}
                <View style={styles.toolbarRow}>
                  <View style={styles.recordsPill}>
                    <Text style={styles.toolbarText}>10 records per page</Text>
                  </View>

                  <View style={styles.searchBarBox}>
                    <Ionicons name="search" size={15} color="#9CA3AF" style={{ marginRight: 6 }} />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search shift..."
                      placeholderTextColor="#9CA3AF"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>

                  <View style={styles.exportPills}>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#EF4444' }]}
                      onPress={() =>
                        Alert.alert(
                          'Export',
                          `PDF report ready for ${filteredOfficeShifts.length} office shifts.`
                        )
                      }
                    >
                      <Ionicons name="document-text" size={13} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#10B981' }]}
                      onPress={() =>
                        Alert.alert(
                          'Export',
                          `Excel/CSV ready for ${filteredOfficeShifts.length} office shifts.`
                        )
                      }
                    >
                      <Ionicons name="grid" size={13} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#0EA5E9' }]}
                      onPress={() =>
                        Alert.alert(
                          'Print',
                          `Preparing print layout for ${filteredOfficeShifts.length} office shifts.`
                        )
                      }
                    >
                      <Ionicons name="print" size={13} color="#FFFFFF" />
                    </TouchableOpacity>

                  </View>
                </View>

                {/* Cards List */}
                <View style={styles.cardsContainer}>
                  {loading ? (
                    <View style={styles.loadingBox}>
                      <ActivityIndicator size="small" color="#4F46E5" />
                      <Text style={styles.loadingText}>Loading Office Shifts...</Text>
                    </View>
                  ) : filteredOfficeShifts.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="time-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No Office Shift records found.</Text>
                    </View>
                  ) : (
                    filteredOfficeShifts.map((item, idx) => (
                      <View key={item.id || idx} style={styles.recordCard}>
                        <View style={styles.recordCardHeader}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                            <View style={styles.cardSerialBadge}>
                              <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                            </View>
                            <Text style={styles.recordCardTitle} numberOfLines={2}>
                              {item.shift_name || 'Shift'}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.recordDetailsBox}>
                          <View style={{ flexDirection: 'row', gap: 12 }}>
                            <View style={[styles.detailRow, { flex: 1 }]}>
                              <Text style={styles.detailLabel}>Shift In: </Text>
                              <Text style={styles.detailValue}>{item.shift_in || '—'}</Text>
                            </View>
                            <View style={[styles.detailRow, { flex: 1 }]}>
                              <Text style={styles.detailLabel}>Shift Out: </Text>
                              <Text style={styles.detailValue}>{item.shift_out || '—'}</Text>
                            </View>
                          </View>
                          <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Relaxation Period (in Minute): </Text>
                            <Text style={styles.detailValue}>
                              {item.relaxation_period !== undefined && item.relaxation_period !== null
                                ? String(item.relaxation_period)
                                : '0'}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.recordCardBottomRow}>
                          <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '500' }}>
                            Action
                          </Text>
                          <TouchableOpacity
                            style={styles.rowEditBtn}
                            onPress={() => openEditOfficeShiftModal(item)}
                            activeOpacity={0.75}
                          >
                            <Ionicons name="pencil" size={14} color="#4F46E5" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))
                  )}
                </View>

                {/* Footer Pagination */}
                <View style={styles.paginationFooter}>
                  <Text style={styles.paginationText}>
                    Showing 1 - {filteredOfficeShifts.length} ({filteredOfficeShifts.length})
                  </Text>
                  <View style={styles.paginationButtons}>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Previous</Text>
                    </TouchableOpacity>
                    <View style={styles.pageBtnActive}>
                      <Text style={styles.pageBtnTextActive}>1</Text>
                    </View>
                    <TouchableOpacity style={styles.pageBtnDisabled}>
                      <Text style={styles.pageBtnTextDisabled}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* VIEW 1: ADDITIONAL CHARGE TYPE (Screenshot 1) */}
            {activeTab === 'additional-charge' && (
              <View style={styles.sectionCard}>
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="list" size={22} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Additional Charge Type</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Additional Charge Type
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={() => setIsChargeModalOpen(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.bannerAddBtnText}>Add Additional Charge Type</Text>
                  </TouchableOpacity>
                </View>

                {/* Toolbar */}
                <View style={styles.toolbarRow}>
                  <View style={styles.recordsPill}>
                    <Text style={styles.toolbarText}>10 records per page</Text>
                  </View>
                  <View style={styles.searchBarBox}>
                    <Ionicons name="search" size={15} color="#9CA3AF" style={{ marginRight: 6 }} />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search..."
                      placeholderTextColor="#9CA3AF"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>
                  <View style={styles.exportPills}>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#EF4444' }]}
                      onPress={() => Alert.alert('Export', 'Exporting PDF...')}
                    >
                      <Ionicons name="document-text" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#10B981' }]}
                      onPress={() => Alert.alert('Export', 'Exporting CSV...')}
                    >
                      <Ionicons name="grid" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#0284C7' }]}
                      onPress={() => Alert.alert('Print', 'Sending to print...')}
                    >
                      <Ionicons name="print" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Mobile-Optimized Additional Charge Cards */}
                <View style={styles.cardsContainer}>
                  {filteredCharges.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="person-circle-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No additional charge types found.</Text>
                    </View>
                  ) : (
                    filteredCharges.map((item, idx) => (
                      <View key={item.id || idx} style={styles.recordCard}>
                        <View style={styles.recordCardHeader}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                            <View style={styles.cardSerialBadge}>
                              <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                            </View>
                            <Ionicons name="person-circle-outline" size={16} color="#0284C7" style={{ marginRight: 4 }} />
                            <Text style={styles.recordCardTitle}>{item.charge_type_name}</Text>
                          </View>
                          <View style={styles.statusActiveBadge}>
                            <Text style={styles.statusActiveBadgeText}>• {item.status || 'Active'}</Text>
                          </View>
                        </View>

                        <View style={styles.recordCardBottomRow}>
                          <Text style={{ fontSize: 12, color: '#64748B' }}>Additional Charge Master</Text>
                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            <TouchableOpacity
                              style={styles.rowEditBtn}
                              onPress={() => openEditModal('additional-charge', item)}
                            >
                              <Ionicons name="pencil" size={14} color="#4F46E5" />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.rowDeleteBtn}
                              onPress={() =>
                                Alert.alert('Delete', `Delete ${item.charge_type_name}?`, [
                                  { text: 'Cancel', style: 'cancel' },
                                  {
                                    text: 'Delete',
                                    style: 'destructive',
                                    onPress: async () => {
                                      try {
                                        await organizationService.deleteAdditionalChargeType(item.id);
                                      } catch (e) {}
                                      setChargesList((p) => p.filter((x) => x.id !== item.id));
                                    },
                                  },
                                ])
                              }
                            >
                              <Ionicons name="trash" size={14} color="#EF4444" />
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    ))
                  )}
                </View>
              </View>
            )}

            {/* VIEW 2: ALLOWANCES (Screenshot 3) */}
            {activeTab === 'allowances' && (
              <View style={styles.sectionCard}>
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="cash" size={22} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Allowance</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Allowance
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bannerAddBtn}
                    onPress={() => setIsAllowanceModalOpen(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.bannerAddBtnText}>Add Allowance</Text>
                  </TouchableOpacity>
                </View>

                {/* Toolbar */}
                <View style={styles.toolbarRow}>
                  <View style={styles.recordsPill}>
                    <Text style={styles.toolbarText}>10 records per page</Text>
                  </View>
                  <View style={styles.searchBarBox}>
                    <Ionicons name="search" size={15} color="#9CA3AF" style={{ marginRight: 6 }} />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search..."
                      placeholderTextColor="#9CA3AF"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>
                  <View style={styles.exportPills}>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#EF4444' }]}
                      onPress={() => Alert.alert('Export', 'Exporting PDF...')}
                    >
                      <Ionicons name="document-text" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#10B981' }]}
                      onPress={() => Alert.alert('Export', 'Exporting CSV...')}
                    >
                      <Ionicons name="grid" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#0284C7' }]}
                      onPress={() => Alert.alert('Print', 'Sending to print...')}
                    >
                      <Ionicons name="print" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Mobile-Optimized Allowance Cards */}
                <View style={styles.cardsContainer}>
                  {filteredAllowances.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="cash-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyCardText}>No allowances found.</Text>
                    </View>
                  ) : (
                    filteredAllowances.map((item, idx) => (
                      <View key={item.id || idx} style={styles.recordCard}>
                        <View style={styles.recordCardHeader}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                            <View style={styles.cardSerialBadge}>
                              <Text style={styles.cardSerialBadgeText}>#{idx + 1}</Text>
                            </View>
                            <Ionicons name="cash-outline" size={16} color="#10B981" style={{ marginRight: 4 }} />
                            <Text style={styles.recordCardTitle}>{item.name}</Text>
                          </View>
                          <View style={styles.statusActiveBadge}>
                            <Text style={styles.statusActiveBadgeText}>• {item.status || 'Active'}</Text>
                          </View>
                        </View>

                        <View style={styles.recordCardBottomRow}>
                          <Text style={{ fontSize: 12, color: '#64748B' }}>Allowance Master</Text>
                          <TouchableOpacity
                            style={styles.rowEditBtn}
                            onPress={() => openEditModal('allowances', item)}
                          >
                            <Ionicons name="pencil" size={14} color="#4F46E5" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))
                  )}
                </View>
              </View>
            )}

            {/* 15 NEW ORGANIZATION MODULE TAB VIEWS */}
            {renderMasterModuleView({
              tabId: 'pay-commission',
              title: 'Pay Commission',
              subtitle: 'Manage and view details for Pay Commission',
              iconName: 'scale',
              dataList: payCommissionsList,
              emptyIcon: 'scale-outline',
              renderCardContent: (item) => (
                <View style={{ flex: 1 }}>
                  <Text style={styles.recordCardTitle}>{item.paycommission_name}</Text>
                </View>
              ),
            })}

            {renderMasterModuleView({
              tabId: 'recovery',
              title: 'Recovery',
              subtitle: 'Manage and view details for Recovery',
              iconName: 'refresh-circle',
              dataList: recoveriesList,
              emptyIcon: 'refresh-outline',
              renderCardContent: (item) => (
                <View style={{ flex: 1 }}>
                  <Text style={styles.recordCardTitle}>{item.name}</Text>
                </View>
              ),
            })}

            {renderMasterModuleView({
              tabId: 'special-allowance',
              title: 'Special Allowance',
              subtitle: 'Manage and view details for Special Allowance',
              iconName: 'add-circle',
              dataList: specialAllowancesList,
              emptyIcon: 'add-circle-outline',
              renderCardContent: (item) => (
                <View style={{ flex: 1 }}>
                  <Text style={styles.recordCardTitle}>{item.name}</Text>
                </View>
              ),
            })}

            {renderMasterModuleView({
              tabId: 'special-deduction',
              title: 'Special Deduction',
              subtitle: 'Manage and view details for Special Deduction',
              iconName: 'remove-circle',
              dataList: specialDeductionsList,
              emptyIcon: 'remove-circle-outline',
              renderCardContent: (item) => (
                <View style={{ flex: 1 }}>
                  <Text style={styles.recordCardTitle}>{item.name}</Text>
                </View>
              ),
            })}

            {renderMasterModuleView({
              tabId: 'sub-category',
              title: 'Sub Category',
              subtitle: 'Manage and view details for Sub Category',
              iconName: 'pricetag',
              dataList: subCategoriesList,
              emptyIcon: 'pricetag-outline',
              renderCardContent: (item) => (
                <View style={{ flex: 1 }}>
                  <Text style={styles.recordCardTitle}>{item.name}</Text>
                </View>
              ),
            })}

            {renderMasterModuleView({
              tabId: 'sar-administrative-responsibilities',
              title: 'SAR Administrative Responsibilities',
              subtitle: 'Manage and view details for SAR Administrative Responsibilities',
              iconName: 'shield-checkmark',
              dataList: sarAdminResponsibilitiesList,
              emptyIcon: 'shield-checkmark-outline',
              renderCardContent: (item) => (
                <View style={{ flex: 1 }}>
                  <Text style={styles.recordCardTitle}>{item.nature_of_activity}</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                    <Text style={{ fontSize: 12, color: '#4F46E5', fontWeight: '600' }}>Level: {item.level}</Text>
                    <Text style={{ fontSize: 12, color: '#64748B' }}>• {item.administrative_responsibilities}</Text>
                  </View>
                </View>
              ),
            })}

            {renderMasterModuleView({
              tabId: 'sar-exam-duties',
              title: 'SAR Exam Duties',
              subtitle: 'Manage and view details for SAR Exam Duties',
              iconName: 'school',
              dataList: sarExamDutiesList,
              emptyIcon: 'school-outline',
              renderCardContent: (item) => (
                <View style={{ flex: 1 }}>
                  <Text style={styles.recordCardTitle}>{item.duty_name}</Text>
                  <Text style={{ fontSize: 12, color: '#4F46E5', fontWeight: '600', marginTop: 2 }}>Level: {item.level}</Text>
                </View>
              ),
            })}

            {renderMasterModuleView({
              tabId: 'tax-rebate-donation',
              title: 'Donation',
              subtitle: 'Manage and view details for Donation',
              addBtnText: 'Add Tax Rebate Donation',
              iconName: 'gift',
              dataList: taxRebateDonationsList,
              emptyIcon: 'gift-outline',
              renderCardContent: (item) => (
                <View style={{ flex: 1 }}>
                  <Text style={styles.recordCardTitle}>{item.name}</Text>
                </View>
              ),
            })}

            {renderMasterModuleView({
              tabId: 'title',
              title: 'Title',
              subtitle: 'Manage and view details for Title',
              iconName: 'text',
              dataList: titlesList,
              emptyIcon: 'text-outline',
              renderCardContent: (item) => (
                <View style={{ flex: 1 }}>
                  <Text style={styles.recordCardTitle}>{item.prefix_name}</Text>
                </View>
              ),
            })}

            {renderMasterModuleView({
              tabId: 'financial-year',
              title: 'Financial Year',
              subtitle: 'Manage and view details for Financial Year',
              iconName: 'calendar',
              dataList: financialYearsList,
              emptyIcon: 'calendar-outline',
              renderCardContent: (item) => (
                <View style={{ flex: 1 }}>
                  <Text style={styles.recordCardTitle}>{item.name}</Text>
                </View>
              ),
            })}

            {renderMasterModuleView({
              tabId: 'form-16',
              title: 'Form 16',
              subtitle: 'Manage and view details for Form 16',
              iconName: 'document-text',
              dataList: form16List,
              emptyIcon: 'document-text-outline',
              renderCardContent: (item) => {
                const colName = item.college_name || (collegesList?.find(c => String(c.id) === String(item.college_id))?.name) || `College #${item.college_id}`;
                return (
                  <View style={{ flex: 1 }}>
                    <Text style={styles.recordCardTitle}>{colName}</Text>
                    <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
                      <Text style={{ fontSize: 12, color: '#334155' }}><Text style={{ fontWeight: '600' }}>PAN:</Text> {item.pan_no}</Text>
                      <Text style={{ fontSize: 12, color: '#334155' }}><Text style={{ fontWeight: '600' }}>TAN:</Text> {item.tan_no}</Text>
                    </View>
                  </View>
                );
              },
            })}

            {renderMasterModuleView({
              tabId: 'form-16-standard-deduction',
              title: 'Form 16 Standard Deduction',
              subtitle: 'Manage and view details for Standard Deduction',
              iconName: 'document-text',
              dataList: form16StandardDeductionsList,
              emptyIcon: 'document-text-outline',
              renderCardContent: (item) => {
                const fyLabel =
                  item.financial_year && isNaN(Number(item.financial_year))
                    ? item.financial_year
                    : item.financial_year_name ||
                      financialYearsList?.find((f) => String(f.id) === String(item.financial_year_id || item.financial_year))?.name ||
                      '2026-27';
                return (
                  <View style={{ flex: 1 }}>
                    <Text style={styles.recordCardTitle}>FY: {fyLabel}</Text>
                    <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
                      <Text style={{ fontSize: 12, color: '#334155' }}><Text style={{ fontWeight: '600' }}>Standard Deduction:</Text> ₹{item.standard_deduction}</Text>
                      <Text style={{ fontSize: 12, color: '#334155' }}><Text style={{ fontWeight: '600' }}>UDA Exempt:</Text> ₹{item.uda_exempt}</Text>
                    </View>
                  </View>
                );
              },
            })}

            {renderMasterModuleView({
              tabId: 'form-16-limit',
              title: 'Form 16 Limit',
              subtitle: 'Manage and view details for Form 16 Limit',
              iconName: 'document-text',
              dataList: form16LimitsList,
              emptyIcon: 'document-text-outline',
              renderCardContent: (item) => (
                <View style={{ flex: 1 }}>
                  <Text style={styles.recordCardTitle}>{item.type}</Text>
                  <Text style={{ fontSize: 12, color: '#4F46E5', fontWeight: '600', marginTop: 2 }}>Max Limit: ₹{item.max}</Text>
                </View>
              ),
            })}

            {renderMasterModuleView({
              tabId: 'form-16-new-tax-regime-slab',
              title: 'Form 16 New Tax Regime Slab',
              subtitle: 'Manage and view details for New Tax Regime Slab',
              iconName: 'receipt',
              dataList: form16NewTaxRegimeSlabsList,
              emptyIcon: 'receipt-outline',
              renderCardContent: (item) => {
                const fyLabel =
                  item.financial_year && isNaN(Number(item.financial_year))
                    ? item.financial_year
                    : item.financial_year_name ||
                      financialYearsList?.find((f) => String(f.id) === String(item.financial_year_id || item.financial_year))?.name ||
                      '2026-27';
                return (
                  <View style={{ flex: 1 }}>
                    <Text style={styles.recordCardTitle}>Slab: {item.type} Lakhs</Text>
                    <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
                      <Text style={{ fontSize: 12, color: '#64748B' }}>FY: {fyLabel}</Text>
                      <Text style={{ fontSize: 12, color: '#10B981', fontWeight: '700' }}>Tax Rate: {item.percentage}%</Text>
                    </View>
                  </View>
                );
              },
            })}

            {renderMasterModuleView({
              tabId: 'form-16-old-tax-regime-slab',
              title: 'Form 16 Old Tax Regime Slab',
              subtitle: 'Manage and view details for Old Tax Regime Slab',
              iconName: 'receipt',
              dataList: form16OldTaxRegimeSlabsList,
              emptyIcon: 'receipt-outline',
              renderCardContent: (item) => (
                <View style={{ flex: 1 }}>
                  <Text style={styles.recordCardTitle}>Slab: {item.type} Lakhs</Text>
                  <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
                    <Text style={{ fontSize: 12, color: '#64748B' }}>Age: {item.age}</Text>
                    <Text style={{ fontSize: 12, color: '#10B981', fontWeight: '700' }}>Tax Rate: {item.percentage}%</Text>
                  </View>
                </View>
              ),
            })}

          </>
        )}
      </ScrollView>

      {/* MODAL 0: ADD ANNOUNCEMENT (Screenshot 2) */}
      <Modal
        visible={isAnnouncementModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsAnnouncementModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={[styles.modalCard, { maxWidth: 500 }]}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add Announcement</Text>
              <TouchableOpacity
                onPress={() => setIsAnnouncementModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              {/* Row 1: Title & Summary */}
              <View style={styles.modalGridRow}>
                <View style={styles.modalGridCol}>
                  <Text style={styles.fieldLabel}>
                    Title <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={styles.input}
                    placeholder="should be unique"
                    placeholderTextColor="#9CA3AF"
                    value={annForm.title}
                    onChangeText={(t) => setAnnForm({ ...annForm, title: t })}
                  />
                </View>
                <View style={styles.modalGridCol}>
                  <Text style={styles.fieldLabel}>Summary</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Summary"
                    placeholderTextColor="#9CA3AF"
                    value={annForm.summary}
                    onChangeText={(t) => setAnnForm({ ...annForm, summary: t })}
                  />
                </View>
              </View>

              {/* Row 2: Start Date & End Date */}
              <View style={styles.modalGridRow}>
                <View style={styles.modalGridCol}>
                  <Text style={styles.fieldLabel}>Start Date</Text>
                  <View style={styles.datePickerInput}>
                    <TextInput
                      style={styles.dateText}
                      value={annForm.startDate}
                      onChangeText={(t) => setAnnForm({ ...annForm, startDate: t })}
                    />
                    <Ionicons name="calendar-outline" size={16} color="#4F46E5" />
                  </View>
                </View>
                <View style={styles.modalGridCol}>
                  <Text style={styles.fieldLabel}>End Date</Text>
                  <View style={styles.datePickerInput}>
                    <TextInput
                      style={styles.dateText}
                      value={annForm.endDate}
                      onChangeText={(t) => setAnnForm({ ...annForm, endDate: t })}
                    />
                    <Ionicons name="calendar-outline" size={16} color="#4F46E5" />
                  </View>
                </View>
              </View>

              {/* Row 3: Description & Institute */}
              <View style={styles.modalGridRow}>
                <View style={styles.modalGridCol}>
                  <Text style={styles.fieldLabel}>Description</Text>
                  <TextInput
                    style={[styles.input, { height: 70, textAlignVertical: 'top' }]}
                    placeholder="Description"
                    placeholderTextColor="#9CA3AF"
                    multiline
                    value={annForm.description}
                    onChangeText={(t) => setAnnForm({ ...annForm, description: t })}
                  />
                </View>
                <View style={styles.modalGridCol}>
                  <Text style={styles.fieldLabel}>Institute/College/University</Text>
                  <View style={styles.purpleDropdownSelect}>
                    <Text style={styles.purpleDropdownText} numberOfLines={1}>
                      {annForm.institute}
                    </Text>
                    <Ionicons name="chevron-down" size={14} color="#FFFFFF" />
                  </View>

                  <View style={{ marginTop: 12 }}>
                    <TouchableOpacity
                      style={styles.notifyCheckboxRow}
                      onPress={() => setAnnForm({ ...annForm, notify: !annForm.notify })}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name={annForm.notify ? 'checkbox' : 'square-outline'}
                        size={18}
                        color={annForm.notify ? '#4F46E5' : '#9CA3AF'}
                      />
                      <Text style={styles.notifyCheckboxLabel}>Notify</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {/* Row 4: Department & Announcement Type */}
              <View style={styles.modalGridRow}>
                <View style={styles.modalGridCol}>
                  <Text style={styles.fieldLabel}>Department</Text>
                  <View style={styles.purpleDropdownSelect}>
                    <Text style={styles.purpleDropdownText} numberOfLines={1}>
                      {annForm.department}
                    </Text>
                    <Ionicons name="chevron-down" size={14} color="#FFFFFF" />
                  </View>
                </View>
                <View style={styles.modalGridCol}>
                  <Text style={styles.fieldLabel}>
                    Announcement Type <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <View style={styles.purpleDropdownSelect}>
                    <Text style={styles.purpleDropdownText} numberOfLines={1}>
                      {annForm.announcementType}
                    </Text>
                    <Ionicons name="chevron-down" size={14} color="#FFFFFF" />
                  </View>
                </View>
              </View>

              {/* Row 5: Status */}
              <View style={[styles.modalGridRow, { marginBottom: 16 }]}>
                <View style={styles.modalGridCol}>
                  <Text style={styles.fieldLabel}>
                    Status <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <View style={styles.purpleDropdownSelect}>
                    <Text style={styles.purpleDropdownText}>{annForm.status}</Text>
                    <Ionicons name="chevron-down" size={14} color="#FFFFFF" />
                  </View>
                </View>
                <View style={styles.modalGridCol} />
              </View>

              {/* Action Buttons: Add (Purple) & Cancel */}
              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleAddAnnouncement}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>Add</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setIsAnnouncementModalOpen(false)}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL 0.5: ADD ANNOUNCEMENT TYPE (Screenshot 2: announcement-types) */}
      <Modal
        visible={isAnnTypeModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsAnnTypeModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add Announcement Type</Text>
              <TouchableOpacity
                onPress={() => setIsAnnTypeModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Announcement Type <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. General Announcement, Circular, Urgent Alert"
                  placeholderTextColor="#9CA3AF"
                  value={annTypeName}
                  onChangeText={setAnnTypeName}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Status <Text style={styles.requiredStar}>*</Text>
                </Text>
                <View style={styles.purpleDropdownSelect}>
                  <Text style={styles.purpleDropdownText}>{annTypeStatus}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </View>
              </View>

              {/* Action Buttons: Cancel + Purple Add button (Screenshot 2) */}
              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setIsAnnTypeModalOpen(false)}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleAddAnnouncementType}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>Add</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL 0.6: ADD COLLEGE DONATION (Screenshots 2 & 3: college_donation) */}
      <Modal
        visible={isDonationModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsDonationModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={[styles.modalCard, { maxWidth: 520 }]}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add New College Donation</Text>
              <TouchableOpacity
                onPress={() => setIsDonationModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              <View style={styles.modalGridRow}>
                <View style={styles.modalGridCol}>
                  <Text style={styles.fieldLabel}>
                    Tittle <Text style={styles.requiredStar}>*</Text>{' '}
                    <Text style={styles.subHintText}>
                      (Enter only alphabetic characters. No numbers or special characters.)
                    </Text>
                  </Text>
                  <TextInput
                    style={styles.input}
                    placeholder="should be unique"
                    placeholderTextColor="#9CA3AF"
                    value={donationTitle}
                    onChangeText={setDonationTitle}
                  />
                </View>

                <View style={styles.modalGridCol}>
                  <Text style={styles.fieldLabel}>
                    College Type <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TouchableOpacity
                    style={styles.purpleDropdownSelect}
                    onPress={() => setIsDonationCollegeDropdownOpen(!isDonationCollegeDropdownOpen)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.purpleDropdownText} numberOfLines={1}>
                      {donationCollege || 'Select status...'}
                    </Text>
                    <Ionicons
                      name={isDonationCollegeDropdownOpen ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color="#FFFFFF"
                    />
                  </TouchableOpacity>

                  {/* Searchable Dropdown List matching Screenshots 2 & 3 */}
                  {isDonationCollegeDropdownOpen && (
                    <View style={styles.dropdownListBox}>
                      <View style={styles.dropdownSearchRow}>
                        <Ionicons name="search" size={13} color="#9CA3AF" style={{ marginRight: 6 }} />
                        <TextInput
                          style={styles.dropdownSearchInput}
                          placeholder="Search..."
                          placeholderTextColor="#9CA3AF"
                          value={collegeSearchQuery}
                          onChangeText={setCollegeSearchQuery}
                        />
                      </View>
                      <ScrollView style={{ maxHeight: 150 }} nestedScrollEnabled>
                        {[
                          'VCSG UUHF',
                          'College of Horticulture',
                          'College of Forestry',
                          'College of Hill Agriculture',
                          'Institute of Medicinal and Aromatic Plant',
                          'Institute of Food Science and Technology',
                          'REC Selaqui',
                          'REC Kanatal',
                          'REC Gaja',
                          'Mali Training Center Pratap Nagar',
                          'REC Jakhinda',
                          'Krishi Vigyan Kendra Pauri Garhwal',
                          'Krishi Vigyan Kendra Tehri Garhwal',
                        ]
                          .filter((c) =>
                            c.toLowerCase().includes(collegeSearchQuery.toLowerCase())
                          )
                          .map((colName, cIdx) => (
                            <TouchableOpacity
                              key={cIdx}
                              style={[
                                styles.dropdownItemRow,
                                donationCollege === colName && styles.dropdownItemRowActive,
                              ]}
                              onPress={() => {
                                setDonationCollege(colName);
                                setIsDonationCollegeDropdownOpen(false);
                              }}
                            >
                              <Text
                                style={[
                                  styles.dropdownItemText,
                                  donationCollege === colName && styles.dropdownItemTextActive,
                                ]}
                              >
                                {colName}
                              </Text>
                            </TouchableOpacity>
                          ))}
                      </ScrollView>
                    </View>
                  )}
                </View>
              </View>

              {/* Action Buttons: Add (Purple) */}
              <View style={[styles.modalActionRow, { marginBottom: 16 }]}>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleAddCollegeDonation}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>Add</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL: ADD NEW CATEGORY (Screenshot 2: organization/category) */}
      <Modal
        visible={isCategoryModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsCategoryModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add New Category</Text>
              <TouchableOpacity
                onPress={() => setIsCategoryModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Category <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="should be unique"
                  placeholderTextColor="#9CA3AF"
                  value={categoryName}
                  onChangeText={setCategoryName}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Status <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => setIsCategoryStatusDropdownOpen(!isCategoryStatusDropdownOpen)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.purpleDropdownText}>{categoryStatus || 'Select status...'}</Text>
                  <Ionicons
                    name={isCategoryStatusDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isCategoryStatusDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    {['Active', 'Inactive'].map((st) => (
                      <TouchableOpacity
                        key={st}
                        style={[
                          styles.dropdownItemRow,
                          categoryStatus === st && styles.dropdownItemRowActive,
                        ]}
                        onPress={() => {
                          setCategoryStatus(st);
                          setIsCategoryStatusDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            categoryStatus === st && styles.dropdownItemTextActive,
                          ]}
                        >
                          {st}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Action Buttons: Add (Purple) & Cancel (Screenshot 2) */}
              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleAddCategory}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>Add</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setIsCategoryModalOpen(false)}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL: ADD NEW DEDUCTION (Screenshot 2: organization/deduction) */}
      <Modal
        visible={isDeductionModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsDeductionModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add New Deduction</Text>
              <TouchableOpacity
                onPress={() => setIsDeductionModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
                  <Text style={styles.fieldLabel}>
                    Deduction <Text style={styles.requiredStar}>*</Text>{' '}
                  </Text>
                  <Text style={{ fontSize: 10, color: '#DC2626', fontWeight: '500' }}>
                    (Enter only alphabetic characters. No numbers or special characters.)
                  </Text>
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="should be unique"
                  placeholderTextColor="#9CA3AF"
                  value={deductionName}
                  onChangeText={setDeductionName}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Status <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => setIsDeductionStatusDropdownOpen(!isDeductionStatusDropdownOpen)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.purpleDropdownText}>{deductionStatus || 'Select status...'}</Text>
                  <Ionicons
                    name={isDeductionStatusDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isDeductionStatusDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    {['Active', 'Inactive'].map((st) => (
                      <TouchableOpacity
                        key={st}
                        style={[
                          styles.dropdownItemRow,
                          deductionStatus === st && styles.dropdownItemRowActive,
                        ]}
                        onPress={() => {
                          setDeductionStatus(st);
                          setIsDeductionStatusDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            deductionStatus === st && styles.dropdownItemTextActive,
                          ]}
                        >
                          {st}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Action Buttons: Add (Purple) & Cancel (Screenshot 2) */}
              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleAddDeduction}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>Add</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setIsDeductionModalOpen(false)}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL: ADD NEW DESIGNATION (Screenshot 2: organization/designations) */}
      <Modal
        visible={isDesignationModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsDesignationModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add New designation</Text>
              <TouchableOpacity
                onPress={() => setIsDesignationModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Designation <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="should be unique"
                  placeholderTextColor="#9CA3AF"
                  value={designationName}
                  onChangeText={setDesignationName}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Status <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => setIsDesignationStatusDropdownOpen(!isDesignationStatusDropdownOpen)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.purpleDropdownText}>{designationStatus || 'Select status...'}</Text>
                  <Ionicons
                    name={isDesignationStatusDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isDesignationStatusDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    {['Active', 'Inactive'].map((st) => (
                      <TouchableOpacity
                        key={st}
                        style={[
                          styles.dropdownItemRow,
                          designationStatus === st && styles.dropdownItemRowActive,
                        ]}
                        onPress={() => {
                          setDesignationStatus(st);
                          setIsDesignationStatusDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            designationStatus === st && styles.dropdownItemTextActive,
                          ]}
                        >
                          {st}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Action Buttons: Add (Purple) & Cancel (Screenshot 2) */}
              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleAddDesignation}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>Add</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setIsDesignationModalOpen(false)}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL: ADD NEW SPECIALIZATION / SUBJECT EXPERT (Screenshot 2: discipline) */}
      <Modal
        visible={isSpecializationModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsSpecializationModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add New Specialization/Subject Expert</Text>
              <TouchableOpacity
                onPress={() => setIsSpecializationModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Specialization/Subject Expert <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="should be unique"
                  placeholderTextColor="#9CA3AF"
                  value={specializationName}
                  onChangeText={setSpecializationName}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Status <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => setIsSpecializationStatusDropdownOpen(!isSpecializationStatusDropdownOpen)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.purpleDropdownText}>{specializationStatus || 'Select status...'}</Text>
                  <Ionicons
                    name={isSpecializationStatusDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isSpecializationStatusDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    {['Active', 'Inactive'].map((st) => (
                      <TouchableOpacity
                        key={st}
                        style={[
                          styles.dropdownItemRow,
                          specializationStatus === st && styles.dropdownItemRowActive,
                        ]}
                        onPress={() => {
                          setSpecializationStatus(st);
                          setIsSpecializationStatusDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            specializationStatus === st && styles.dropdownItemTextActive,
                          ]}
                        >
                          {st}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Action Buttons: Add (Purple) & Cancel (Screenshot 2) */}
              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleAddSpecialization}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>Add</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setIsSpecializationModalOpen(false)}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      {/* MODAL: ADD DA RECORD (Screenshot 2: Add New DA Record) */}
      <Modal
        visible={isDAModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsDAModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add New DA Record</Text>
              <TouchableOpacity
                onPress={() => setIsDAModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  DA <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="should be unique"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="numeric"
                  value={daName}
                  onChangeText={setDaName}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  DA Type <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => setIsDaTypeDropdownOpen(!isDaTypeDropdownOpen)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.purpleDropdownText}>{daType || 'Select DA Type...'}</Text>
                  <Ionicons
                    name={isDaTypeDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isDaTypeDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    {['Percentage', 'Fixed'].map((dt) => (
                      <TouchableOpacity
                        key={dt}
                        style={[
                          styles.dropdownItemRow,
                          daType === dt && styles.dropdownItemRowActive,
                        ]}
                        onPress={() => {
                          setDaType(dt);
                          setIsDaTypeDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            daType === dt && styles.dropdownItemTextActive,
                          ]}
                        >
                          {dt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Status <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => setIsDaStatusDropdownOpen(!isDaStatusDropdownOpen)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.purpleDropdownText}>{daStatus || 'Select status...'}</Text>
                  <Ionicons
                    name={isDaStatusDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isDaStatusDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    {['Active', 'Inactive'].map((st) => (
                      <TouchableOpacity
                        key={st}
                        style={[
                          styles.dropdownItemRow,
                          daStatus === st && styles.dropdownItemRowActive,
                        ]}
                        onPress={() => {
                          setDaStatus(st);
                          setIsDaStatusDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            daStatus === st && styles.dropdownItemTextActive,
                          ]}
                        >
                          {st}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Action Buttons: Add (Purple) & Cancel (Screenshot 2) */}
              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleAddDA}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>Add</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setIsDAModalOpen(false)}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      {/* MODAL: ADD EMPLOYEE CATEGORY (Screenshot 2: Add New Employee Category) */}
      <Modal
        visible={isEmpCatModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsEmpCatModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add New Employee Category</Text>
              <TouchableOpacity
                onPress={() => setIsEmpCatModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Employee Category <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="should be unique"
                  placeholderTextColor="#9CA3AF"
                  value={empCatName}
                  onChangeText={setEmpCatName}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Status <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => setIsEmpCatStatusDropdownOpen(!isEmpCatStatusDropdownOpen)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.purpleDropdownText}>{empCatStatus || 'Select status...'}</Text>
                  <Ionicons
                    name={isEmpCatStatusDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isEmpCatStatusDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    {['Active', 'Inactive'].map((st) => (
                      <TouchableOpacity
                        key={st}
                        style={[
                          styles.dropdownItemRow,
                          empCatStatus === st && styles.dropdownItemRowActive,
                        ]}
                        onPress={() => {
                          setEmpCatStatus(st);
                          setIsEmpCatStatusDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            empCatStatus === st && styles.dropdownItemTextActive,
                          ]}
                        >
                          {st}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Action Buttons: Add (Purple) & Cancel (Screenshot 2) */}
              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleAddEmployeeCategory}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>Add</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setIsEmpCatModalOpen(false)}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      {/* MODAL: ADD FAMILY RELATION (Screenshot 2: Add New Family Relation) */}
      <Modal
        visible={isFamilyRelationModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsFamilyRelationModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add New Family Relation</Text>
              <TouchableOpacity
                onPress={() => setIsFamilyRelationModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Family Relation <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="should be unique"
                  placeholderTextColor="#9CA3AF"
                  value={familyRelationName}
                  onChangeText={setFamilyRelationName}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Status <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => setIsFamilyRelationStatusDropdownOpen(!isFamilyRelationStatusDropdownOpen)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.purpleDropdownText}>{familyRelationStatus || 'Select status...'}</Text>
                  <Ionicons
                    name={isFamilyRelationStatusDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isFamilyRelationStatusDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    {['Active', 'Inactive'].map((st) => (
                      <TouchableOpacity
                        key={st}
                        style={[
                          styles.dropdownItemRow,
                          familyRelationStatus === st && styles.dropdownItemRowActive,
                        ]}
                        onPress={() => {
                          setFamilyRelationStatus(st);
                          setIsFamilyRelationStatusDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            familyRelationStatus === st && styles.dropdownItemTextActive,
                          ]}
                        >
                          {st}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Action Buttons: Add (Purple) & Cancel (Screenshot 2) */}
              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleAddFamilyRelation}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>Add</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setIsFamilyRelationModalOpen(false)}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      {/* MODAL: ADD GPF INTEREST RECORD (Screenshot 2: Add New GPF Interest Record) */}
      <Modal
        visible={isGpfModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsGpfModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add New GPF Interest Record</Text>
              <TouchableOpacity
                onPress={() => setIsGpfModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  GPF Interest Rate <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="should be unique"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="numeric"
                  value={gpfRate}
                  onChangeText={setGpfRate}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Status <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => setIsGpfStatusDropdownOpen(!isGpfStatusDropdownOpen)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.purpleDropdownText}>{gpfStatus || 'Select status...'}</Text>
                  <Ionicons
                    name={isGpfStatusDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isGpfStatusDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    {['Active', 'Inactive'].map((st) => (
                      <TouchableOpacity
                        key={st}
                        style={[
                          styles.dropdownItemRow,
                          gpfStatus === st && styles.dropdownItemRowActive,
                        ]}
                        onPress={() => {
                          setGpfStatus(st);
                          setIsGpfStatusDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            gpfStatus === st && styles.dropdownItemTextActive,
                          ]}
                        >
                          {st}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Action Buttons: Add (Purple) & Cancel (Screenshot 2) */}
              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleAddGpfInterestRate}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>Add</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setIsGpfModalOpen(false)}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL: ADD GRADE PAY (Web Portal Screenshot 2: Add Grade Pay) */}
      <Modal
        visible={isGradePayModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsGradePayModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add Grade Pay</Text>
              <TouchableOpacity
                onPress={() => setIsGradePayModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 380 }}>
                {/* Field 1: Grade Pay */}
                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    Grade Pay <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="e.g. 1800, 4200"
                    placeholderTextColor="#94A3B8"
                    value={gradePayVal}
                    onChangeText={setGradePayVal}
                    keyboardType="numeric"
                  />
                </View>

                {/* Field 2: Pay Band */}
                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    Pay Band <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="e.g. 5200-20200"
                    placeholderTextColor="#94A3B8"
                    value={gradePayBand}
                    onChangeText={setGradePayBand}
                  />
                </View>

                {/* Field 3: Level */}
                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    Level <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="e.g. 1, 6"
                    placeholderTextColor="#94A3B8"
                    value={gradePayLevel}
                    onChangeText={setGradePayLevel}
                  />
                </View>

                {/* Field 4: Status */}
                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    Status <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TouchableOpacity
                    style={styles.dropdownSelector}
                    onPress={() => setIsGradePayStatusDropdownOpen(!isGradePayStatusDropdownOpen)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.dropdownSelectorText}>{gradePayStatus}</Text>
                    <Ionicons
                      name={isGradePayStatusDropdownOpen ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color="#FFFFFF"
                    />
                  </TouchableOpacity>
                  {isGradePayStatusDropdownOpen && (
                    <View style={styles.dropdownMenu}>
                      {['Active', 'Inactive'].map((st) => (
                        <TouchableOpacity
                          key={st}
                          style={[
                            styles.dropdownMenuItem,
                            gradePayStatus === st && styles.dropdownMenuItemActive,
                          ]}
                          onPress={() => {
                            setGradePayStatus(st);
                            setIsGradePayStatusDropdownOpen(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.dropdownMenuItemText,
                              gradePayStatus === st && styles.dropdownMenuItemTextActive,
                            ]}
                          >
                            {st}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              </ScrollView>

              {/* Action Buttons: Add (Purple) & Cancel (Screenshot 2) */}
              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleAddGradePay}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>Add</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setIsGradePayModalOpen(false)}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL: ADD GRIEVANCE CATEGORY (Web Portal Screenshot 2: Add Grievance Category) */}
      <Modal
        visible={isGrievanceCategoryModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsGrievanceCategoryModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add Grievance Category</Text>
              <TouchableOpacity
                onPress={() => setIsGrievanceCategoryModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Name <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Enter Grievance Category Name"
                  value={grievanceCategoryName}
                  onChangeText={setGrievanceCategoryName}
                />
              </View>

              {/* Action Buttons: Close, Reset, Save (Screenshot 2) */}
              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setIsGrievanceCategoryModalOpen(false)}
                >
                  <Text style={styles.cancelActionBtnText}>Close</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.cancelActionBtn, { borderColor: '#CBD5E1' }]}
                  onPress={() => setGrievanceCategoryName('')}
                >
                  <Text style={styles.cancelActionBtnText}>Reset</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleAddGrievanceCategory}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>Save</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL: ADD GRIEVANCE NAME (Web Portal Screenshot 2: Add Grievance Name) */}
      <Modal
        visible={isGrievanceNameModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsGrievanceNameModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add Grievance Name</Text>
              <TouchableOpacity
                onPress={() => setIsGrievanceNameModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              {/* Field 1: Name */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Name <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Enter Grievance Name"
                  placeholderTextColor="#94A3B8"
                  value={grievanceNameVal}
                  onChangeText={setGrievanceNameVal}
                />
              </View>

              {/* Field 2: Grievance Category */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Grievance Category <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.dropdownSelector}
                  onPress={() => setIsGrievanceNameCategoryDropdownOpen(!isGrievanceNameCategoryDropdownOpen)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.dropdownSelectorText}>
                    {grievanceNameCategory || 'Select Grievance Category...'}
                  </Text>
                  <Ionicons
                    name={isGrievanceNameCategoryDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>
                {isGrievanceNameCategoryDropdownOpen && (
                  <View style={styles.dropdownMenu}>
                    {['SC-ST Grievance', 'Employee Grievance', 'Women Grievance'].map((cat) => (
                      <TouchableOpacity
                        key={cat}
                        style={[
                          styles.dropdownMenuItem,
                          grievanceNameCategory === cat && styles.dropdownMenuItemActive,
                        ]}
                        onPress={() => {
                          setGrievanceNameCategory(cat);
                          setIsGrievanceNameCategoryDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownMenuItemText,
                            grievanceNameCategory === cat && styles.dropdownMenuItemTextActive,
                          ]}
                        >
                          {cat}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Action Buttons: Close, Reset, Save (Screenshot 2) */}
              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setIsGrievanceNameModalOpen(false)}
                >
                  <Text style={styles.cancelActionBtnText}>Close</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.cancelActionBtn, { borderColor: '#CBD5E1' }]}
                  onPress={() => {
                    setGrievanceNameVal('');
                    setGrievanceNameCategory('SC-ST Grievance');
                  }}
                >
                  <Text style={styles.cancelActionBtnText}>Reset</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleAddGrievanceName}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>Save</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL: ADD GRIEVANCE COMMITTEE MEMBER (Web Portal Screenshot 2: Add Grievance Committee Member) */}
      <Modal
        visible={isGrievanceMemberModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsGrievanceMemberModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={[styles.modalCard, { maxHeight: '85%' }]}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>
                {editingGcmId !== null
                  ? 'Edit Grievance Committee Member'
                  : 'Add Grievance Committee Member'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setIsGrievanceMemberModalOpen(false);
                  setEditingGcmId(null);
                }}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              {/* Field 1: College/Institute/University * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  College/Institute/University <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => {
                    setIsGcmCollegeDropdownOpen(!isGcmCollegeDropdownOpen);
                    setIsGcmCategoryDropdownOpen(false);
                    setIsGcmEmployeeDropdownOpen(false);
                    setIsGcmMemberTypeDropdownOpen(false);
                  }}
                >
                  <Text style={styles.purpleDropdownText} numberOfLines={1}>
                    {gcmCollege || '--- Select ---'}
                  </Text>
                  <Ionicons
                    name={isGcmCollegeDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isGcmCollegeDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled={true}>
                      {UUHF_UNIVERSITIES_COLLEGES_LIST.map((college, idx) => (
                        <TouchableOpacity
                          key={idx}
                          style={[
                            styles.dropdownMenuItem,
                            gcmCollege === college && styles.dropdownMenuItemActive,
                          ]}
                          onPress={() => {
                            setGcmCollege(college);
                            setIsGcmCollegeDropdownOpen(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.dropdownMenuItemText,
                              gcmCollege === college && styles.dropdownMenuItemTextActive,
                            ]}
                          >
                            {college}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>

              {/* Field 2: Grievance Category * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Grievance Category <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => {
                    setIsGcmCategoryDropdownOpen(!isGcmCategoryDropdownOpen);
                    setIsGcmCollegeDropdownOpen(false);
                    setIsGcmEmployeeDropdownOpen(false);
                    setIsGcmMemberTypeDropdownOpen(false);
                  }}
                >
                  <Text style={styles.purpleDropdownText}>
                    {gcmCategory || 'Select Grievance Category...'}
                  </Text>
                  <Ionicons
                    name={isGcmCategoryDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isGcmCategoryDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    {['SC-ST Grievance', 'Employee Grievance', 'Women Grievance'].map(
                      (cat, idx) => (
                        <TouchableOpacity
                          key={idx}
                          style={[
                            styles.dropdownMenuItem,
                            gcmCategory === cat && styles.dropdownMenuItemActive,
                          ]}
                          onPress={() => {
                            setGcmCategory(cat);
                            setIsGcmCategoryDropdownOpen(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.dropdownMenuItemText,
                              gcmCategory === cat && styles.dropdownMenuItemTextActive,
                            ]}
                          >
                            {cat}
                          </Text>
                        </TouchableOpacity>
                      )
                    )}
                  </View>
                )}
              </View>

              {/* Field 3: Employee * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Employee <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => {
                    setIsGcmEmployeeDropdownOpen(!isGcmEmployeeDropdownOpen);
                    setIsGcmCollegeDropdownOpen(false);
                    setIsGcmCategoryDropdownOpen(false);
                    setIsGcmMemberTypeDropdownOpen(false);
                  }}
                >
                  <Text style={styles.purpleDropdownText}>
                    {gcmEmployee || '--- Select ---'}
                  </Text>
                  <Ionicons
                    name={isGcmEmployeeDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isGcmEmployeeDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    {[
                      'Dr. John Cena',
                      'Dr. Ajaya Paliwal',
                      'Dr. Aman Dabral',
                      'Prof. Ramesh Sharma',
                      'Dr. Sunita Negi',
                    ].map((emp, idx) => (
                      <TouchableOpacity
                        key={idx}
                        style={[
                          styles.dropdownMenuItem,
                          gcmEmployee === emp && styles.dropdownMenuItemActive,
                        ]}
                        onPress={() => {
                          setGcmEmployee(emp);
                          setIsGcmEmployeeDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownMenuItemText,
                            gcmEmployee === emp && styles.dropdownMenuItemTextActive,
                          ]}
                        >
                          {emp}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Field 4: Member Type * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Member Type <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => {
                    setIsGcmMemberTypeDropdownOpen(!isGcmMemberTypeDropdownOpen);
                    setIsGcmCollegeDropdownOpen(false);
                    setIsGcmCategoryDropdownOpen(false);
                    setIsGcmEmployeeDropdownOpen(false);
                  }}
                >
                  <Text style={styles.purpleDropdownText}>
                    {gcmMemberType || '--- Select ---'}
                  </Text>
                  <Ionicons
                    name={isGcmMemberTypeDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isGcmMemberTypeDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    {['Chairperson', 'Member', 'Secretary', 'Convenor'].map((type, idx) => (
                      <TouchableOpacity
                        key={idx}
                        style={[
                          styles.dropdownMenuItem,
                          gcmMemberType === type && styles.dropdownMenuItemActive,
                        ]}
                        onPress={() => {
                          setGcmMemberType(type);
                          setIsGcmMemberTypeDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownMenuItemText,
                            gcmMemberType === type && styles.dropdownMenuItemTextActive,
                          ]}
                        >
                          {type}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Field 5: Department * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Department <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="Department name"
                  placeholderTextColor="#9CA3AF"
                  value={gcmDepartment}
                  onChangeText={setGcmDepartment}
                />
              </View>

              {/* Field 6: Designation * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Designation <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="Designation name"
                  placeholderTextColor="#9CA3AF"
                  value={gcmDesignation}
                  onChangeText={setGcmDesignation}
                />
              </View>

              {/* Modal Bottom Actions */}
              <View style={[styles.modalActionRow, { marginBottom: 24 }]}>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => {
                    setIsGrievanceMemberModalOpen(false);
                    setEditingGcmId(null);
                  }}
                >
                  <Text style={styles.cancelActionBtnText}>Close</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => {
                    setGcmCollege('College of Horticulture');
                    setGcmCategory('SC-ST Grievance');
                    setGcmEmployee('Dr. John Cena');
                    setGcmMemberType('Member');
                    setGcmDepartment('Accounts Office');
                    setGcmDesignation('Director Research');
                  }}
                >
                  <Text style={styles.cancelActionBtnText}>Reset</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleSaveGrievanceMember}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>
                      {editingGcmId !== null ? 'Update' : 'Save'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL: ADD INSTITUTE / COLLEGE / UNIVERSITY (Web Portal Screenshot 2: Add New Institute/College/University) */}
      <Modal
        visible={isCollegeModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsCollegeModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>
                {editingCollegeId !== null
                  ? 'Edit Institute/College/University'
                  : 'Add New Institute/College/University'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setIsCollegeModalOpen(false);
                  setEditingCollegeId(null);
                }}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              {/* Field 1: Institute/College/University * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Institute/College/University <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="should be unique"
                  placeholderTextColor="#9CA3AF"
                  value={collegeNameInput}
                  onChangeText={setCollegeNameInput}
                />
              </View>

              {/* Field 2: City / Location */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  City / Location <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => {
                    setIsCollegeLocationDropdownOpen(!isCollegeLocationDropdownOpen);
                    setIsCollegeStatusDropdownOpen(false);
                  }}
                >
                  <Text style={styles.purpleDropdownText}>
                    {collegeLocationInput || 'Select Location / None'}
                  </Text>
                  <Ionicons
                    name={isCollegeLocationDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isCollegeLocationDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled={true}>
                      {['', ...COLLEGE_LOCATIONS_LIST].map((loc, idx) => (
                        <TouchableOpacity
                          key={idx}
                          style={[
                            styles.dropdownMenuItem,
                            collegeLocationInput === loc && styles.dropdownMenuItemActive,
                          ]}
                          onPress={() => {
                            setCollegeLocationInput(loc);
                            setIsCollegeLocationDropdownOpen(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.dropdownMenuItemText,
                              collegeLocationInput === loc && styles.dropdownMenuItemTextActive,
                            ]}
                          >
                            {loc || '— (Blank)'}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>

              {/* Field 3: Country */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Country</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. India"
                  placeholderTextColor="#9CA3AF"
                  value={collegeCountryInput}
                  onChangeText={setCollegeCountryInput}
                />
              </View>

              {/* Field 4: Status * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Status <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => {
                    setIsCollegeStatusDropdownOpen(!isCollegeStatusDropdownOpen);
                    setIsCollegeLocationDropdownOpen(false);
                  }}
                >
                  <Text style={styles.purpleDropdownText}>
                    {collegeStatusInput || 'Select status...'}
                  </Text>
                  <Ionicons
                    name={isCollegeStatusDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isCollegeStatusDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    {['Active', 'Inactive'].map((statusOpt, idx) => (
                      <TouchableOpacity
                        key={idx}
                        style={[
                          styles.dropdownMenuItem,
                          collegeStatusInput === statusOpt && styles.dropdownMenuItemActive,
                        ]}
                        onPress={() => {
                          setCollegeStatusInput(statusOpt);
                          setIsCollegeStatusDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownMenuItemText,
                            collegeStatusInput === statusOpt && styles.dropdownMenuItemTextActive,
                          ]}
                        >
                          {statusOpt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Modal Bottom Actions */}
              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => {
                    setIsCollegeModalOpen(false);
                    setEditingCollegeId(null);
                  }}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleSaveCollege}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>
                      {editingCollegeId !== null ? 'Update' : 'Add'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL: ADD LOCATION (Web Portal Screenshot 2: Add Location) */}
      <Modal
        visible={isLocationModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsLocationModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={[styles.modalCard, { maxHeight: '88%' }]}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>
                {editingLocationId !== null ? 'Edit' : 'Add Location'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setIsLocationModalOpen(false);
                  setEditingLocationId(null);
                }}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              {/* Field 1: Location(City) * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Location(City) <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="Unique Value"
                  placeholderTextColor="#9CA3AF"
                  value={locName}
                  onChangeText={setLocName}
                />
              </View>

              {/* Field 2: Address Line 1 */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Address Line 1</Text>
                <TextInput
                  style={styles.input}
                  placeholder="full address"
                  placeholderTextColor="#9CA3AF"
                  value={locAddress1}
                  onChangeText={setLocAddress1}
                />
              </View>

              {/* Field 3: Address Line 2 */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Address Line 2</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Optional"
                  placeholderTextColor="#9CA3AF"
                  value={locAddress2}
                  onChangeText={setLocAddress2}
                />
              </View>

              {/* Field 4: City */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>City</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Optional"
                  placeholderTextColor="#9CA3AF"
                  value={locCity}
                  onChangeText={setLocCity}
                />
              </View>

              {/* Field 5: State */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>State</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Optional"
                  placeholderTextColor="#9CA3AF"
                  value={locState}
                  onChangeText={setLocState}
                />
              </View>

              {/* Field 6: Country * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Country <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => {
                    setIsLocCountryDropdownOpen(!isLocCountryDropdownOpen);
                    setIsLocStatusDropdownOpen(false);
                  }}
                >
                  <Text style={styles.purpleDropdownText}>
                    {locCountry || 'Select Country...'}
                  </Text>
                  <Ionicons
                    name={isLocCountryDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isLocCountryDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    {['India', 'United States', 'United Kingdom', 'Canada', 'Australia', 'Nepal'].map(
                      (c, idx) => (
                        <TouchableOpacity
                          key={idx}
                          style={[
                            styles.dropdownMenuItem,
                            locCountry === c && styles.dropdownMenuItemActive,
                          ]}
                          onPress={() => {
                            setLocCountry(c);
                            setIsLocCountryDropdownOpen(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.dropdownMenuItemText,
                              locCountry === c && styles.dropdownMenuItemTextActive,
                            ]}
                          >
                            {c}
                          </Text>
                        </TouchableOpacity>
                      )
                    )}
                  </View>
                )}
              </View>

              {/* Field 7: ZIP */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>ZIP</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Optional"
                  placeholderTextColor="#9CA3AF"
                  value={locZip}
                  onChangeText={setLocZip}
                  keyboardType="numeric"
                />
              </View>

              {/* Field 8: Status * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Status <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => {
                    setIsLocStatusDropdownOpen(!isLocStatusDropdownOpen);
                    setIsLocCountryDropdownOpen(false);
                  }}
                >
                  <Text style={styles.purpleDropdownText}>
                    {locStatus || 'Select status...'}
                  </Text>
                  <Ionicons
                    name={isLocStatusDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isLocStatusDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    {['Active', 'Inactive'].map((statusOpt, idx) => (
                      <TouchableOpacity
                        key={idx}
                        style={[
                          styles.dropdownMenuItem,
                          locStatus === statusOpt && styles.dropdownMenuItemActive,
                        ]}
                        onPress={() => {
                          setLocStatus(statusOpt);
                          setIsLocStatusDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownMenuItemText,
                            locStatus === statusOpt && styles.dropdownMenuItemTextActive,
                          ]}
                        >
                          {statusOpt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Modal Bottom Actions */}
              <View style={[styles.modalActionRow, { marginBottom: 14 }]}>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleSaveLocation}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>
                      {editingLocationId !== null ? 'Edit' : 'Add'}
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => {
                    setIsLocationModalOpen(false);
                    setEditingLocationId(null);
                  }}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 20. ADD / EDIT LEAVE POLICY MODAL (Screenshots 2 & 3: Add New Leave Policy / Edit) */}
      <Modal
        visible={isLeavePolicyModalOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {
          setIsLeavePolicyModalOpen(false);
          setEditingLeavePolicyId(null);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            {/* Modal Header */}
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>
                {editingLeavePolicyId !== null ? 'Edit' : 'Add New Leave Policy'}
              </Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => {
                  setIsLeavePolicyModalOpen(false);
                  setEditingLeavePolicyId(null);
                }}
              >
                <Ionicons name="close" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Modal Form Body */}
            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              {/* Field 1: Leave Type * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Leave Type <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => {
                    setIsLpLeaveTypeDropdownOpen(!isLpLeaveTypeDropdownOpen);
                    setIsLpStatusDropdownOpen(false);
                  }}
                >
                  <Text style={styles.purpleDropdownText}>
                    {lpLeaveType || 'Select Leave Type'}
                  </Text>
                  <Ionicons
                    name={isLpLeaveTypeDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isLpLeaveTypeDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    {leaveTypesList.map((lt, idx) => (
                      <TouchableOpacity
                        key={idx}
                        style={[
                          styles.dropdownMenuItem,
                          lpLeaveType === lt && styles.dropdownMenuItemActive,
                        ]}
                        onPress={() => {
                          setLpLeaveType(lt);
                          setIsLpLeaveTypeDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownMenuItemText,
                            lpLeaveType === lt && styles.dropdownMenuItemTextActive,
                          ]}
                        >
                          {lt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Field 2: Total Days * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Total Days <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="15"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="numeric"
                  value={lpTotalDays}
                  onChangeText={setLpTotalDays}
                />
              </View>

              {/* Field 3: Carry forward * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Carry forward <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="numeric"
                  value={lpCarryForward}
                  onChangeText={setLpCarryForward}
                />
              </View>

              {/* Field 4: Carry forward limit * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Carry forward limit <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="numeric"
                  value={lpCarryForwardLimit}
                  onChangeText={setLpCarryForwardLimit}
                />
              </View>

              {/* Field 5: Remarks * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Remarks <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  placeholderTextColor="#9CA3AF"
                  value={lpRemarks}
                  onChangeText={setLpRemarks}
                />
              </View>

              {/* Field 6: Status */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Status</Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => {
                    setIsLpStatusDropdownOpen(!isLpStatusDropdownOpen);
                    setIsLpLeaveTypeDropdownOpen(false);
                  }}
                >
                  <Text style={styles.purpleDropdownText}>{lpStatus || 'Active'}</Text>
                  <Ionicons
                    name={isLpStatusDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isLpStatusDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    {['Active', 'Inactive'].map((statusOpt, idx) => (
                      <TouchableOpacity
                        key={idx}
                        style={[
                          styles.dropdownMenuItem,
                          lpStatus === statusOpt && styles.dropdownMenuItemActive,
                        ]}
                        onPress={() => {
                          setLpStatus(statusOpt);
                          setIsLpStatusDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownMenuItemText,
                            lpStatus === statusOpt && styles.dropdownMenuItemTextActive,
                          ]}
                        >
                          {statusOpt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Modal Bottom Actions: Add/Edit + Cancel */}
              <View style={[styles.modalActionRow, { marginBottom: 14 }]}>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleSaveLeavePolicy}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>
                      {editingLeavePolicyId !== null ? 'Edit' : 'Add'}
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => {
                    setIsLeavePolicyModalOpen(false);
                    setEditingLeavePolicyId(null);
                  }}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 21. ADD / EDIT HOLIDAY MODAL (Screenshot 2: Add Holiday / Edit Holiday) */}
      <Modal
        visible={isHolidayModalOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {
          setIsHolidayModalOpen(false);
          setEditingHolidayId(null);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            {/* Modal Header */}
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>
                {editingHolidayId !== null ? 'Edit Holiday' : 'Add Holiday'}
              </Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => {
                  setIsHolidayModalOpen(false);
                  setEditingHolidayId(null);
                }}
              >
                <Ionicons name="close" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Modal Form Body */}
            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              {/* Field 1: Event Name * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Event Name <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="Event Name"
                  placeholderTextColor="#9CA3AF"
                  value={holEventName}
                  onChangeText={setHolEventName}
                />
              </View>

              {/* Field 2: College/Institute/University */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>College/Institute/University</Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => {
                    setIsHolCollegeDropdownOpen(!isHolCollegeDropdownOpen);
                    setIsHolStatusDropdownOpen(false);
                  }}
                >
                  <Text style={styles.purpleDropdownText}>
                    {holCollegeName || 'Select College/Institute/University...'}
                  </Text>
                  <Ionicons
                    name={isHolCollegeDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isHolCollegeDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    <TouchableOpacity
                      style={[
                        styles.dropdownMenuItem,
                        !holCollegeId && styles.dropdownMenuItemActive,
                      ]}
                      onPress={() => {
                        setHolCollegeId(null);
                        setHolCollegeName('All Colleges / Institutes');
                        setIsHolCollegeDropdownOpen(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.dropdownMenuItemText,
                          !holCollegeId && styles.dropdownMenuItemTextActive,
                        ]}
                      >
                        All Colleges / Institutes
                      </Text>
                    </TouchableOpacity>

                    {holidayCollegesList.map((col, idx) => (
                      <TouchableOpacity
                        key={idx}
                        style={[
                          styles.dropdownMenuItem,
                          holCollegeId === col.id && styles.dropdownMenuItemActive,
                        ]}
                        onPress={() => {
                          setHolCollegeId(col.id);
                          setHolCollegeName(col.name);
                          setIsHolCollegeDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownMenuItemText,
                            holCollegeId === col.id && styles.dropdownMenuItemTextActive,
                          ]}
                        >
                          {col.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Field 3: Description */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Description</Text>
                <TextInput
                  style={[styles.input, { height: 75, textAlignVertical: 'top', paddingTop: 10 }]}
                  placeholder="Optional holiday description..."
                  placeholderTextColor="#9CA3AF"
                  multiline={true}
                  numberOfLines={3}
                  value={holDescription}
                  onChangeText={setHolDescription}
                />
              </View>

              {/* Field 4: Start Date */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Start Date</Text>
                <View style={{ position: 'relative', justifyContent: 'center' }}>
                  <TextInput
                    style={[styles.input, { paddingRight: 40 }]}
                    placeholder="YYYY-MM-DD (e.g. 2026-01-26)"
                    placeholderTextColor="#9CA3AF"
                    value={holStartDate}
                    onChangeText={setHolStartDate}
                  />
                  <Ionicons
                    name="calendar-outline"
                    size={18}
                    color="#4F46E5"
                    style={{ position: 'absolute', right: 12 }}
                  />
                </View>
              </View>

              {/* Field 5: End Date */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>End Date</Text>
                <View style={{ position: 'relative', justifyContent: 'center' }}>
                  <TextInput
                    style={[styles.input, { paddingRight: 40 }]}
                    placeholder="YYYY-MM-DD (e.g. 2026-01-26)"
                    placeholderTextColor="#9CA3AF"
                    value={holEndDate}
                    onChangeText={setHolEndDate}
                  />
                  <Ionicons
                    name="calendar-outline"
                    size={18}
                    color="#4F46E5"
                    style={{ position: 'absolute', right: 12 }}
                  />
                </View>
              </View>

              {/* Field 6: Status */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Status</Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => {
                    setIsHolStatusDropdownOpen(!isHolStatusDropdownOpen);
                    setIsHolCollegeDropdownOpen(false);
                  }}
                >
                  <Text style={styles.purpleDropdownText}>{holStatus || 'Active'}</Text>
                  <Ionicons
                    name={isHolStatusDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isHolStatusDropdownOpen && (
                  <View style={styles.dropdownListBox}>
                    {['Active', 'Inactive'].map((statusOpt, idx) => (
                      <TouchableOpacity
                        key={idx}
                        style={[
                          styles.dropdownMenuItem,
                          holStatus === statusOpt && styles.dropdownMenuItemActive,
                        ]}
                        onPress={() => {
                          setHolStatus(statusOpt);
                          setIsHolStatusDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownMenuItemText,
                            holStatus === statusOpt && styles.dropdownMenuItemTextActive,
                          ]}
                        >
                          {statusOpt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Modal Bottom Actions */}
              <View style={[styles.modalActionRow, { marginBottom: 14 }]}>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleSaveHoliday}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>
                      {editingHolidayId !== null ? 'Edit' : 'Add'}
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => {
                    setIsHolidayModalOpen(false);
                    setEditingHolidayId(null);
                  }}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 22. VIEW HOLIDAY DETAILS MODAL */}
      <Modal
        visible={isViewHolidayModalOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsViewHolidayModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '75%' }]}>
            <View style={styles.modalHeaderPurple}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="sunny" size={18} color="#FDE047" />
                <Text style={styles.modalHeaderTitle}>Holiday Details</Text>
              </View>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setIsViewHolidayModalOpen(false)}
              >
                <Ionicons name="close" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              {viewingHoliday && (
                <View style={{ gap: 12, paddingBottom: 12 }}>
                  <View style={styles.recordDetailsBox}>
                    <Text style={{ fontSize: 17, fontWeight: '700', color: '#1E1B4B', marginBottom: 6 }}>
                      {viewingHoliday.event_name}
                    </Text>

                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Institution: </Text>
                      <Text style={styles.detailValue}>
                        {viewingHoliday.college_name || 'All Colleges / Institutes'}
                      </Text>
                    </View>

                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Year: </Text>
                      <Text style={styles.detailValue}>{viewingHoliday.year || '2026'}</Text>
                    </View>

                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Start Date: </Text>
                      <Text style={styles.detailValue}>
                        {viewingHoliday.start_date_formatted || viewingHoliday.start_date}
                      </Text>
                    </View>

                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>End Date: </Text>
                      <Text style={styles.detailValue}>
                        {viewingHoliday.end_date_formatted || viewingHoliday.end_date}
                      </Text>
                    </View>

                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Status: </Text>
                      <Text
                        style={[
                          styles.detailValue,
                          {
                            color:
                              String(viewingHoliday.status).toLowerCase() === 'active'
                                ? '#15803D'
                                : '#C2410C',
                          },
                        ]}
                      >
                        {viewingHoliday.status || 'Active'}
                      </Text>
                    </View>

                    {viewingHoliday.description ? (
                      <View
                        style={{
                          marginTop: 8,
                          paddingTop: 8,
                          borderTopWidth: 1,
                          borderTopColor: '#E2E8F0',
                        }}
                      >
                        <Text style={styles.detailLabel}>Description:</Text>
                        <Text style={[styles.detailValue, { marginTop: 4, fontStyle: 'italic' }]}>
                          {viewingHoliday.description}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              )}

              <View style={[styles.modalActionRow, { marginBottom: 14 }]}>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, { flex: 1, alignItems: 'center' }]}
                  onPress={() => setIsViewHolidayModalOpen(false)}
                >
                  <Text style={styles.purpleAddBtnText}>Close</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 23. ADD / EDIT OFFICE SHIFT MODAL (Screenshots 2 & 3: Add Office Shift / Edit Office Shift) */}
      <Modal
        visible={isOfficeShiftModalOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {
          setIsOfficeShiftModalOpen(false);
          setEditingOfficeShiftId(null);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            {/* Modal Header */}
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>
                {editingOfficeShiftId !== null ? 'Edit Office Shift' : 'Add Office Shift'}
              </Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => {
                  setIsOfficeShiftModalOpen(false);
                  setEditingOfficeShiftId(null);
                }}
              >
                <Ionicons name="close" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Modal Form Body */}
            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              <Text style={{ fontSize: 12, color: '#64748B', marginBottom: 14 }}>
                The field labels marked with <Text style={styles.requiredStar}>*</Text> are required
                input fields.
              </Text>

              {/* Field 1: Shift Name * / Shift * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  {editingOfficeShiftId !== null ? 'Shift' : 'Shift Name'}{' '}
                  <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="Shift name"
                  placeholderTextColor="#9CA3AF"
                  value={osShiftName}
                  onChangeText={setOsShiftName}
                />
              </View>

              {/* Field 2: Shift In * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Shift In <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="Shift In (e.g. 09:00AM)"
                  placeholderTextColor="#9CA3AF"
                  value={osShiftIn}
                  onChangeText={setOsShiftIn}
                />
              </View>

              {/* Field 3: Shift Out * */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Shift Out <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="Shift Out (e.g. 05:00PM)"
                  placeholderTextColor="#9CA3AF"
                  value={osShiftOut}
                  onChangeText={setOsShiftOut}
                />
              </View>

              {/* Field 4: Relaxation Period (in Minute) */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Relaxation Period (in Minute)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Relaxation Period (in Minute)"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="numeric"
                  value={osRelaxationPeriod}
                  onChangeText={setOsRelaxationPeriod}
                />
              </View>

              {/* Modal Bottom Actions */}
              <View style={[styles.modalActionRow, { marginBottom: 14 }]}>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleSaveOfficeShift}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>
                      {editingOfficeShiftId !== null ? 'Update' : 'Add'}
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => {
                    setIsOfficeShiftModalOpen(false);
                    setEditingOfficeShiftId(null);
                  }}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL 1: ADD ADDITIONAL CHARGE TYPE (Screenshot 2) */}
      <Modal
        visible={isChargeModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsChargeModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add Additional Charge Type</Text>
              <TouchableOpacity
                onPress={() => setIsChargeModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Additional Charge Type <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Dean, HOD, Proctor, Coordinator"
                  placeholderTextColor="#9CA3AF"
                  value={chargeName}
                  onChangeText={setChargeName}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Status <Text style={styles.requiredStar}>*</Text>
                </Text>
                <View style={styles.purpleDropdownSelect}>
                  <Text style={styles.purpleDropdownText}>{chargeStatus}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </View>
              </View>

              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setIsChargeModalOpen(false)}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleAddChargeType}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>Add</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL 2: ADD NEW ALLOWANCE (Screenshot 4) */}
      <Modal
        visible={isAllowanceModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsAllowanceModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add New Allowance</Text>
              <TouchableOpacity
                onPress={() => setIsAllowanceModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Allowance <Text style={styles.requiredStar}>*</Text>{' '}
                  <Text style={styles.subHintText}>
                    (Enter only alphabetic characters. No numbers or special characters.)
                  </Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="should be unique"
                  placeholderTextColor="#9CA3AF"
                  value={allowanceName}
                  onChangeText={setAllowanceName}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Status <Text style={styles.requiredStar}>*</Text>
                </Text>
                <View style={styles.purpleDropdownSelect}>
                  <Text style={styles.purpleDropdownText}>{allowanceStatus}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </View>
              </View>

              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleAddAllowance}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>Add</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setIsAllowanceModalOpen(false)}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      {/* MODAL: ADD DEPARTMENT */}
      <Modal
        visible={isDepartmentModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsDepartmentModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add Department</Text>
              <TouchableOpacity
                onPress={() => setIsDepartmentModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBodyScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  Department Name <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter department name"
                  placeholderTextColor="#9CA3AF"
                  value={deptName}
                  onChangeText={setDeptName}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  College / Institute <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.purpleDropdownSelect}
                  onPress={() => setIsDeptCollegeDropdownOpen((prev) => !prev)}
                >
                  <Text style={styles.purpleDropdownText} numberOfLines={1}>
                    {deptCollege}
                  </Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>
                {isDeptCollegeDropdownOpen && (
                  <View style={{ marginTop: 6, backgroundColor: '#F8FAFC', borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0', maxHeight: 150 }}>
                    <ScrollView nestedScrollEnabled>
                      {(UUHF_UNIVERSITIES_COLLEGES_LIST || []).map((col, i) => (
                        <TouchableOpacity
                          key={i}
                          style={{ paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' }}
                          onPress={() => {
                            setDeptCollege(col);
                            setIsDeptCollegeDropdownOpen(false);
                          }}
                        >
                          <Text style={{ fontSize: 13, color: '#0F172A' }}>{col}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Department Head (HOD)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Dr. R. K. Joshi"
                  placeholderTextColor="#9CA3AF"
                  value={deptHead}
                  onChangeText={setDeptHead}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Status</Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {['Active', 'Inactive'].map((st) => (
                    <TouchableOpacity
                      key={st}
                      style={[
                        styles.annCategoryPill,
                        deptStatus === st && styles.annCategoryPillActive,
                      ]}
                      onPress={() => setDeptStatus(st)}
                    >
                      <Text
                        style={[
                          styles.annCategoryPillText,
                          deptStatus === st && styles.annCategoryPillTextActive,
                        ]}
                      >
                        {st}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setIsDepartmentModalOpen(false)}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleAddDepartment}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>Add</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* UNIVERSAL EDIT MODAL */}
      <Modal
        visible={editModal.visible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setEditModal((prev) => ({ ...prev, visible: false }))}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>{editModal.title}</Text>
              <TouchableOpacity
                onPress={() => setEditModal((prev) => ({ ...prev, visible: false }))}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={[styles.modalBodyScroll, { maxHeight: 520 }]}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  {editModal.primaryLabel} <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder={`Enter ${editModal.primaryLabel}`}
                  placeholderTextColor="#9CA3AF"
                  value={editModal.primaryValue}
                  onChangeText={(txt) =>
                    setEditModal((prev) => ({ ...prev, primaryValue: txt }))
                  }
                />
              </View>

              {Boolean(editModal.secondaryLabel) && (
                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>{editModal.secondaryLabel}</Text>
                  <TextInput
                    style={styles.input}
                    placeholder={`Enter ${editModal.secondaryLabel}`}
                    placeholderTextColor="#9CA3AF"
                    value={editModal.secondaryValue}
                    onChangeText={(txt) =>
                      setEditModal((prev) => ({ ...prev, secondaryValue: txt }))
                    }
                  />
                </View>
              )}

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Status</Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {['Active', 'Inactive'].map((st) => (
                    <TouchableOpacity
                      key={st}
                      style={[
                        styles.annCategoryPill,
                        editModal.statusValue === st && styles.annCategoryPillActive,
                      ]}
                      onPress={() =>
                        setEditModal((prev) => ({ ...prev, statusValue: st }))
                      }
                    >
                      <Text
                        style={[
                          styles.annCategoryPillText,
                          editModal.statusValue === st && styles.annCategoryPillTextActive,
                        ]}
                      >
                        {st}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={[styles.modalActionRow, { marginBottom: 16 }]}>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setEditModal((prev) => ({ ...prev, visible: false }))}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleSaveEdit}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>Update</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* UNIVERSAL ADD MASTER MODAL (15 Modules) */}
      <Modal
        visible={addMasterModal.visible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setAddMasterModal((prev) => ({ ...prev, visible: false }))}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={[styles.modalCard, { maxWidth: 500 }]}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>{addMasterModal.title}</Text>
              <TouchableOpacity
                onPress={() => setAddMasterModal((prev) => ({ ...prev, visible: false }))}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={[styles.modalBodyScroll, { maxHeight: 520 }]} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              {/* College Dropdown for Form 16 (All constituent colleges added on College page) */}
              {addMasterModal.hasCollege && (
                <View style={[styles.formGroup, { zIndex: 100 }]}>
                  <Text style={styles.fieldLabel}>
                    Select College <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TouchableOpacity
                    style={styles.purpleDropdownSelect}
                    onPress={() =>
                      setAddMasterModal((prev) => ({
                        ...prev,
                        isCollegeDropdownOpen: !prev.isCollegeDropdownOpen,
                      }))
                    }
                    activeOpacity={0.8}
                  >
                    <Text style={styles.purpleDropdownText} numberOfLines={1}>
                      {addMasterModal.selectedCollegeName || 'Select College...'}
                    </Text>
                    <Ionicons
                      name={addMasterModal.isCollegeDropdownOpen ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color="#FFFFFF"
                    />
                  </TouchableOpacity>

                  {/* Dropdown Options List: Shows ALL added colleges from College page */}
                  {addMasterModal.isCollegeDropdownOpen && (
                    <View style={[styles.dropdownListBox, { marginTop: 4, maxHeight: 200 }]}>
                      <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled={true}>
                        {((collegesList && collegesList.length > 0) ? collegesList : COLLEGES_ORG_MOCK).map((col) => {
                          const colName = col.name || col.college_name || `College #${col.id}`;
                          const isSelected = String(addMasterModal.selectedCollegeId) === String(col.id);
                          return (
                            <TouchableOpacity
                              key={col.id || colName}
                              style={[
                                styles.dropdownItemRow,
                                isSelected && styles.dropdownItemRowActive,
                              ]}
                              onPress={() => {
                                setAddMasterModal((prev) => ({
                                  ...prev,
                                  selectedCollegeId: col.id,
                                  selectedCollegeName: colName,
                                  isCollegeDropdownOpen: false,
                                }));
                              }}
                            >
                              <Text
                                style={[
                                  styles.dropdownItemText,
                                  isSelected && styles.dropdownItemTextActive,
                                ]}
                              >
                                {colName}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>
                    </View>
                  )}
                </View>
              )}

              {/* Financial Year if required */}
              {addMasterModal.hasFinancialYear && (
                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>Financial Year <Text style={styles.requiredStar}>*</Text></Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                    {((financialYearsList && financialYearsList.length > 0)
                      ? financialYearsList.map((f) => f.name || f)
                      : ['2026-27', '2025-26', '2024-25']
                    ).map((fy, idx) => {
                      const matchedFy = financialYearsList?.find((f) => f.name === fy);
                      const fyId = matchedFy ? matchedFy.id : idx + 1;
                      return (
                        <TouchableOpacity
                          key={fy}
                          style={[
                            styles.annCategoryPill,
                            addMasterModal.selectedFyName === fy && styles.annCategoryPillActive,
                          ]}
                          onPress={() =>
                            setAddMasterModal((prev) => ({
                              ...prev,
                              selectedFyId: fyId,
                              selectedFyName: fy,
                            }))
                          }
                        >
                          <Text
                            style={[
                              styles.annCategoryPillText,
                              addMasterModal.selectedFyName === fy && styles.annCategoryPillTextActive,
                            ]}
                          >
                            {fy}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Primary Field */}
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  {addMasterModal.primaryLabel} <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder={addMasterModal.primaryPlaceholder || `Enter ${addMasterModal.primaryLabel}`}
                  placeholderTextColor="#9CA3AF"
                  value={addMasterModal.primaryValue}
                  onChangeText={(txt) =>
                    setAddMasterModal((prev) => ({ ...prev, primaryValue: txt }))
                  }
                />
              </View>

              {/* Secondary Field */}
              {Boolean(addMasterModal.secondaryLabel) && (
                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    {addMasterModal.secondaryLabel} <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={styles.input}
                    placeholder={addMasterModal.secondaryPlaceholder || `Enter ${addMasterModal.secondaryLabel}`}
                    placeholderTextColor="#9CA3AF"
                    value={addMasterModal.secondaryValue}
                    onChangeText={(txt) =>
                      setAddMasterModal((prev) => ({ ...prev, secondaryValue: txt }))
                    }
                  />
                </View>
              )}

              {/* Tertiary Field */}
              {Boolean(addMasterModal.tertiaryLabel) && (
                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    {addMasterModal.tertiaryLabel} <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={styles.input}
                    placeholder={addMasterModal.tertiaryPlaceholder || `Enter ${addMasterModal.tertiaryLabel}`}
                    placeholderTextColor="#9CA3AF"
                    value={addMasterModal.tertiaryValue}
                    onChangeText={(txt) =>
                      setAddMasterModal((prev) => ({ ...prev, tertiaryValue: txt }))
                    }
                  />
                </View>
              )}

              {/* Status if required */}
              {addMasterModal.hasStatus && (
                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>Status</Text>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    {['Active', 'Inactive'].map((st) => (
                      <TouchableOpacity
                        key={st}
                        style={[
                          styles.annCategoryPill,
                          addMasterModal.statusValue === st && styles.annCategoryPillActive,
                        ]}
                        onPress={() =>
                          setAddMasterModal((prev) => ({ ...prev, statusValue: st }))
                        }
                      >
                        <Text
                          style={[
                            styles.annCategoryPillText,
                            addMasterModal.statusValue === st && styles.annCategoryPillTextActive,
                          ]}
                        >
                          {st}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {/* Action Buttons inside scrollable modal */}
              <View style={[styles.modalActionRow, { marginBottom: 20 }]}>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setAddMasterModal((prev) => ({ ...prev, visible: false }))}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.purpleAddBtn, saving && styles.buttonDisabled]}
                  onPress={handleSaveAddMaster}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.purpleAddBtnText}>Add Record</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1B4B',
  },
  topBar: {
    backgroundColor: '#1E1B4B',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    elevation: 4,
  },
  iconButton: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  headerTitleWrap: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  headerSubtitle: {
    color: '#C7D2FE',
    fontSize: 11,
    marginTop: 1,
  },
  tabsContainer: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tabsScroll: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
  },
  tabButtonActive: {
    backgroundColor: '#4F46E5',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4B5563',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  contentScroll: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  contentContainer: {
    padding: 14,
    paddingBottom: 40,
  },
  loadingBox: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
  },

  // Announcement category pills
  annCategoryPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
    flexWrap: 'wrap',
  },
  annCategoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  annCategoryPillActive: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  annCategoryPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  annCategoryPillTextActive: {
    color: '#FFFFFF',
  },
  countCircle: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 1,
    marginLeft: 6,
  },
  countCircleActive: {
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  countText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B5563',
  },
  countTextActive: {
    color: '#FFFFFF',
  },

  heroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    flexWrap: 'wrap',
    gap: 10,
  },
  bannerIconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTextWrap: {
    flex: 1,
    minWidth: 160,
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  bannerSubtitle: {
    color: '#C7D2FE',
    fontSize: 11,
    marginTop: 2,
  },
  bannerAddBtn: {
    backgroundColor: '#1E1B4B',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  bannerAddBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 8,
    flexWrap: 'wrap',
  },
  recordsPill: {
    paddingVertical: 4,
  },
  toolbarText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  searchBarBox: {
    flex: 1,
    minWidth: 140,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: '#111827',
  },
  exportPills: {
    flexDirection: 'row',
    gap: 5,
  },
  exportPill: {
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableScroll: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
  },
  annTableHeaderRow: {
    backgroundColor: '#1E1B4B',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  annTableHeaderCell: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 4,
  },
  annTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  annTableCell: {
    fontSize: 12,
    color: '#374151',
    paddingHorizontal: 4,
  },
  annTypeBadge: {
    backgroundColor: '#4F46E5',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  annTypeBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  activeStatusBadge: {
    backgroundColor: '#DCFCE7',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  activeStatusText: {
    color: '#15803D',
    fontSize: 11,
    fontWeight: '700',
  },
  actionEyeBtn: {
    backgroundColor: '#E0F2FE',
    padding: 6,
    borderRadius: 6,
  },
  rowEditBtn: {
    backgroundColor: '#EEF2FF',
    padding: 6,
    borderRadius: 6,
  },
  rowDeleteBtn: {
    backgroundColor: '#FEE2E2',
    padding: 6,
    borderRadius: 6,
  },
  totalAnnBadge: {
    backgroundColor: '#F8FAFC',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  totalAnnBadgeActive: {
    backgroundColor: '#4F46E5',
  },
  totalAnnBadgeText: {
    color: '#6B7280',
    fontSize: 11,
    fontWeight: '600',
  },
  totalAnnBadgeTextActive: {
    color: '#FFFFFF',
  },
  paginationFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  paginationText: {
    fontSize: 12,
    color: '#6B7280',
  },
  paginationButtons: {
    flexDirection: 'row',
    gap: 6,
  },
  pageBtnDisabled: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  pageBtnTextDisabled: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  pageBtnActive: {
    backgroundColor: '#4F46E5',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  pageBtnTextActive: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '700',
  },

  tableHeaderRow: {
    backgroundColor: '#1E1B4B',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  tableHeaderCell: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  tableCell: {
    fontSize: 13,
    color: '#374151',
  },
  emptyTableBox: {
    padding: 30,
    alignItems: 'center',
  },
  emptyTableText: {
    color: '#9CA3AF',
    fontSize: 13,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '88%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 12,
    shadowColor: '#1E1B4B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  modalHeaderPurple: {
    backgroundColor: '#4338CA',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.15)',
  },
  modalHeaderTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBody: {
    padding: 20,
    backgroundColor: '#FFFFFF',
  },
  modalBodyScroll: {
    paddingHorizontal: 20,
    paddingTop: 16,
    maxHeight: 520,
  },
  modalScrollContent: {
    paddingBottom: 48,
    flexGrow: 1,
  },
  modalGridRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  modalGridCol: {
    flex: 1,
  },
  datePickerInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dateText: {
    fontSize: 13,
    color: '#111827',
    flex: 1,
  },
  notifyCheckboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  notifyCheckboxLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  formGroup: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 7,
    letterSpacing: 0.2,
  },
  subHintText: {
    fontSize: 11,
    fontWeight: '400',
    color: '#D97706',
  },
  requiredStar: {
    color: '#EF4444',
    fontWeight: '700',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '500',
  },
  formInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '500',
  },
  purpleDropdownSelect: {
    backgroundColor: '#4F46E5',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#4338CA',
    elevation: 2,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  purpleDropdownText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  dropdownSelector: {
    backgroundColor: '#4F46E5',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#4338CA',
    elevation: 2,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  dropdownSelectorText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  modalActionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    marginTop: 18,
    marginBottom: 12,
    paddingTop: 14,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  cancelActionBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    paddingVertical: 11,
    paddingHorizontal: 22,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelActionBtnText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  greenAddBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 11,
    paddingHorizontal: 26,
    borderRadius: 10,
    elevation: 3,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greenAddBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  purpleAddBtn: {
    backgroundColor: '#4F46E5',
    paddingVertical: 11,
    paddingHorizontal: 28,
    borderRadius: 10,
    elevation: 3,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  purpleAddBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  dropdownListBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    marginTop: 6,
    padding: 6,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
  dropdownMenu: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    marginTop: 6,
    padding: 6,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
  dropdownSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: 6,
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 12,
    color: '#111827',
  },
  dropdownItemRow: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 2,
  },
  dropdownItemRowActive: {
    backgroundColor: '#EEF2FF',
  },
  dropdownMenuItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 2,
  },
  dropdownMenuItemActive: {
    backgroundColor: '#EEF2FF',
  },
  dropdownItemText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  dropdownItemTextActive: {
    color: '#4F46E5',
    fontWeight: '700',
  },
  dropdownMenuItemText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  dropdownMenuItemTextActive: {
    color: '#4F46E5',
    fontWeight: '700',
  },

  // Mobile Card View Styles
  cardsContainer: {
    gap: 12,
    marginTop: 10,
    marginBottom: 8,
  },
  recordCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  recordCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cardSerialBadge: {
    backgroundColor: '#1E1B4B',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  cardSerialBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  recordCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E1B4B',
    flex: 1,
  },
  recordDetailsBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    marginTop: 8,
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
    flex: 1,
  },
  recordCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  cardActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
  },
  cardActionBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  recordCardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  emptyCardBox: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginVertical: 10,
  },
  emptyCardText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 8,
    fontWeight: '500',
  },
  statusActiveBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusActiveBadgeText: {
    color: '#15803D',
    fontSize: 11,
    fontWeight: '700',
  },
  statusInactiveBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusInactiveBadgeText: {
    color: '#B45309',
    fontSize: 11,
    fontWeight: '700',
  },
  holidayYearChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  holidayYearChipActive: {
    backgroundColor: '#4F46E5',
    borderColor: '#4338CA',
  },
  holidayYearChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  holidayYearChipTextActive: {
    color: '#FFFFFF',
  },

});
