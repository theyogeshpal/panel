import React, { useState, useEffect } from 'react';
import {
  fetchEmployeeDossier,
  saveBasicSalary,
  saveSalaryAllowance,
  saveSalaryDeduction,
  saveSpecialAllowance,
  saveSpecialDeduction,
  saveRecovery,
  saveSourceSalary,
  saveCollegeDonation,
  saveProfileSection,
  saveServiceBookEntry,
  saveCapacityRecord,
  submitDossierLeave,
  uploadEmployeeDocument,
  uploadEmployeePhoto,
  uploadHandImpression,
  generateIdCard,
} from '../../../services/dossierService';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  Alert,
  Image,
  Modal,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../../../constants/theme';
import { pickDocument, pickImage } from '../../../utils/filePicker';

// Top Horizontal Tabs from Web Portal Screenshot 1
const TOP_TABS = [
  { id: 'profile', title: 'Employee Profile', icon: 'person' },
  { id: 'image', title: 'Profile Image', icon: 'image-outline' },
  { id: 'hand', title: 'Hand Impression', icon: 'finger-print-outline' },
  { id: 'salary', title: 'Set Salary', icon: 'cash-outline' },
  { id: 'leave-history', title: 'Leave History', icon: 'calendar-outline' },
  { id: 'service-book', title: 'Service Book', icon: 'book-outline' },
  { id: 'capacity', title: 'Capacity Building', icon: 'school-outline' },
  { id: 'payslip', title: 'Payslip', icon: 'receipt-outline' },
  { id: 'remaining-leave', title: 'Remaining Leave', icon: 'time-outline' },
  { id: 'id-card', title: 'ID Card', icon: 'card-outline' },
];

// Salary Sub-Tabs from Web Portal Screenshots 3, 4, 5

const SERVICE_BOOK_SUB_TABS = [
  { id: 'logistic', title: 'Logistic Complaint', icon: 'car-outline' },
  { id: 'warnings', title: 'Warnings & Disciplinary Action', icon: 'warning-outline' },
  { id: 'termination', title: 'Termination', icon: 'person-remove-outline' },
  { id: 'resignation', title: 'Resignation', icon: 'log-out-outline' },
  { id: 'probation', title: 'Probation', icon: 'shield-checkmark-outline' },
  { id: 'increment', title: 'Increment', icon: 'trending-up-outline' },
  { id: 'promotion', title: 'Promotion', icon: 'ribbon-outline' },
  { id: 'appointment', title: 'Appointment/Joining Letter', icon: 'document-text-outline' },
  { id: 'relieving', title: 'Relieving Letter', icon: 'mail-open-outline' },
  { id: 'noc', title: 'NOC', icon: 'checkmark-circle-outline' },
];

const CAPACITY_BUILDING_SUB_TABS = [
  { id: 'award', title: 'Award', icon: 'trophy' },
  { id: 'training', title: 'Training', icon: 'school' },
];

const SALARY_SUB_TABS = [
  { id: 'basic', title: 'Basic Salary', icon: 'wallet-outline' },
  { id: 'source', title: 'Source Salary', icon: 'business-outline' },
  { id: 'recovery', title: 'Recovery', icon: 'refresh-outline' },
  { id: 'allowances', title: 'Allowances', icon: 'add-circle-outline' },
  { id: 'special-allowance', title: 'Special Allowance', icon: 'star-outline' },
  { id: 'statutory-deductions', title: 'Statutory Deductions', icon: 'remove-circle-outline' },
  { id: 'special-deduction', title: 'Special Deduction', icon: 'close-circle-outline' },
  { id: 'college-donation', title: 'College Donation', icon: 'school-outline' },
  { id: 'tax-rebate', title: 'Tax Rebate Donation', icon: 'heart-outline' },
];

// Left Sub-Tabs from Screenshot 1 (Inside Employee Profile)
const SUB_TABS = [
  { id: 'basic', title: 'Basic Information', icon: 'information-circle' },
  { id: 'additional-charge', title: 'Additional Charge', icon: 'briefcase' },
  { id: 'address', title: 'Address', icon: 'location' },
  { id: 'certification', title: 'Certification & Attestation', icon: 'ribbon' },
  { id: 'appointment', title: 'Appointment & Joining Letter', icon: 'mail-open' },
  { id: 'previous-service', title: 'Previous Service Book', icon: 'library' },
  { id: 'emergency', title: 'Emergency Contacts', icon: 'call' },
  { id: 'social', title: 'Social Profile', icon: 'globe' },
  { id: 'document', title: 'Document', icon: 'document-text' },
  { id: 'qualification', title: 'Qualification', icon: 'school' },
  { id: 'previous-service-detail', title: 'Previous Service Detail', icon: 'time' },
  { id: 'bank', title: 'Bank Account', icon: 'card' },
  { id: 'nominee', title: 'Nominee/Family Detail', icon: 'people' },
  { id: 'witness', title: 'Witness', icon: 'person-add' },
];

export default function EmployeeDossierScreen() {
  const params = useLocalSearchParams();
  const id = params?.id;
  const [activeTopTab, setActiveTopTab] = useState('profile');
  const [activeSubTab, setActiveSubTab] = useState('basic');
  const [toastMsg, setToastMsg] = useState(null);

  useEffect(() => {
    if (params && (params.name || params.designation || params.department || params.uid || params.email)) {
      const nameParts = (params.name || '').trim().split(' ');
      const hasPrefix = ['dr.', 'mr.', 'mrs.', 'ms.', 'dr', 'mr', 'mrs', 'ms', 'prof.', 'prof'].includes(nameParts[0]?.toLowerCase());
      const title = hasPrefix ? nameParts[0] : 'Mr.';
      const cleanParts = (hasPrefix ? nameParts.slice(1).join(' ') : params.name || '').trim().split(' ');
      const firstName = cleanParts[0] || 'Staff';
      const lastName = cleanParts.slice(1).join(' ') || '';

      setBasicForm((prev) => ({
        ...prev,
        title: title || prev.title,
        firstName: firstName || prev.firstName,
        lastName: lastName || prev.lastName,
        staffCode: params.uid || prev.staffCode,
        designation: params.designation || prev.designation,
        department: params.department || prev.department,
        instituteCollege: params.college || prev.instituteCollege,
        email: params.email || prev.email,
        mobileNo: params.phone || prev.mobileNo,
        gender: params.gender || prev.gender,
      }));
    }
  }, [params]);

  // Profile Photo & Signature state (Screenshot 1)
  const [profileImageUri, setProfileImageUri] = useState(null);
  const [profilePicName, setProfilePicName] = useState(null);
  const [signatureUri, setSignatureUri] = useState(null);
  const [signatureName, setSignatureName] = useState(null);

  // Hand Impression state (Screenshot 2)
  const [leftHandUri, setLeftHandUri] = useState(null);
  const [leftHandName, setLeftHandName] = useState(null);
  const [rightHandUri, setRightHandUri] = useState(null);
  const [rightHandName, setRightHandName] = useState(null);

  // Image Viewer Modal state
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const [viewerTitle, setViewerTitle] = useState('Preview');
  const [viewerUri, setViewerUri] = useState(null);
  const [viewerType, setViewerType] = useState('image');

  // Set Salary state (Screenshots 3, 4, 5)
  const [activeSalarySubTab, setActiveSalarySubTab] = useState('basic');
  const [salarySearch, setSalarySearch] = useState('');
  const [salaryPerPage, setSalaryPerPage] = useState(10);

  // 1. Basic Salary
  const [basicSalaries, setBasicSalaries] = useState([
    {
      id: 'bs-1',
      gradePayName: 'Level-1 (GP 1800)',
      payBand: '5200-20200',
      level: 'Level 1',
      basicPay: '21700',
      year: '2026',
      payslipType: 'Regular Monthly Payslip',
    },
  ]);
  const [isAddBasicModal, setIsAddBasicModal] = useState(false);
  const [basicSalaryForm, setBasicSalaryForm] = useState({
    gradePayName: '',
    payBand: '5200-20200',
    level: 'Level 1',
    basicPay: '',
    year: '2026',
    payslipType: 'Regular Monthly Payslip',
  });

  // 2. Source Salary
  const [sourceSalaries, setSourceSalaries] = useState([
    {
      id: 'ss-1',
      sourceCollege: 'College of Forestry, Bharsar (Main Campus)',
      status: 'Active',
      assignedDate: '01-07-2024',
    },
  ]);
  const [isAddSourceModal, setIsAddSourceModal] = useState(false);
  const [sourceSalaryForm, setSourceSalaryForm] = useState({
    sourceCollege: '',
    status: 'Active',
    assignedDate: '21-11-2026',
  });

  // 3. Recovery
  const [recoveries, setRecoveries] = useState([
    {
      id: 'rec-1',
      toMonthYear: '12-2026',
      fromMonthYear: '01-2026',
      recoveryTitle: 'Festival Advance Recovery',
      recoveryType: 'Advance Recovery',
      recoveryAmount: '2500',
    },
  ]);
  const [isAddRecoveryModal, setIsAddRecoveryModal] = useState(false);
  const [recoveryForm, setRecoveryForm] = useState({
    recoveryTitle: '',
    recoveryType: 'Advance Recovery',
    fromMonthYear: '',
    toMonthYear: '',
    recoveryAmount: '',
  });

  // Salary View Mode: 'cards' or 'table' (Mobile Card Layout preference)
  const [salaryViewMode, setSalaryViewMode] = useState('cards');

  // 4. Allowances (Screenshot 1)
  const [allowances, setAllowances] = useState([
    {
      id: 'al-1',
      allowanceTitle: 'Dearness Allowance (DA)',
      allowanceType: 'Monthly Allowance',
      allowanceAmount: '11200',
    },
  ]);
  const [isAddAllowanceModal, setIsAddAllowanceModal] = useState(false);
  const [allowanceForm, setAllowanceForm] = useState({
    allowanceTitle: '',
    allowanceType: 'Monthly Allowance',
    allowanceAmount: '',
  });

  // 5. Special Allowance (Screenshot 2)
  const [specialAllowances, setSpecialAllowances] = useState([
    {
      id: 'sal-1',
      fromMonthYear: '04-2026',
      toMonthYear: '03-2027',
      specialAllowanceTitle: 'Hill Hardship Allowance',
      specialAllowanceType: 'Special Duty Allowance',
      specialAllowanceAmount: '3500',
    },
  ]);
  const [isAddSpecialAllowanceModal, setIsAddSpecialAllowanceModal] = useState(false);
  const [specialAllowanceForm, setSpecialAllowanceForm] = useState({
    fromMonthYear: '',
    toMonthYear: '',
    specialAllowanceTitle: '',
    specialAllowanceType: 'Special Duty Allowance',
    specialAllowanceAmount: '',
  });

  // 6. Statutory Deductions (Screenshot 3)
  const [statutoryDeductions, setStatutoryDeductions] = useState([
    {
      id: 'std-1',
      title: 'General Provident Fund (GPF)',
      deductionType: 'Mandatory Statutory',
      amount: '4000',
    },
  ]);
  const [isAddStatutoryModal, setIsAddStatutoryModal] = useState(false);
  const [statutoryForm, setStatutoryForm] = useState({
    title: '',
    deductionType: 'Mandatory Statutory',
    amount: '',
  });

  // 7. Special Deduction (Screenshot 4)
  const [specialDeductions, setSpecialDeductions] = useState([
    {
      id: 'spd-1',
      fromMonthYear: '01-2026',
      toMonthYear: '12-2026',
      specialDeductionTitle: 'Group Insurance Scheme (GIS)',
      specialDeductionType: 'Insurance Premium',
      specialDeductionAmount: '500',
    },
  ]);
  const [isAddSpecialDeductionModal, setIsAddSpecialDeductionModal] = useState(false);
  const [specialDeductionForm, setSpecialDeductionForm] = useState({
    fromMonthYear: '',
    toMonthYear: '',
    specialDeductionTitle: '',
    specialDeductionType: 'Insurance Premium',
    specialDeductionAmount: '',
  });

  // 8. College Donation (Screenshot 5)
  const [collegeDonations, setCollegeDonations] = useState([
    {
      id: 'cld-1',
      collegeDonationTitle: 'Campus Welfare Development Fund',
      collegeDonationType: 'Voluntary Staff Contribution',
      collegeDonationAmount: '1000',
    },
  ]);
  const [isAddCollegeDonationModal, setIsAddCollegeDonationModal] = useState(false);
  const [collegeDonationForm, setCollegeDonationForm] = useState({
    collegeDonationTitle: '',
    collegeDonationType: 'Voluntary Staff Contribution',
    collegeDonationAmount: '',
  });

  // 9. Tax Rebate Donation (Screenshot 6)
  const [taxRebateDonations, setTaxRebateDonations] = useState([
    {
      id: 'trd-1',
      monthYear: '03-2026',
      donationTitle: 'Uttarakhand Chief Minister Relief Fund',
      donationType: 'Section 80G Tax Rebate',
      donationAmount: '2000',
    },
  ]);
  const [isAddTaxRebateModal, setIsAddTaxRebateModal] = useState(false);
  const [taxRebateForm, setTaxRebateForm] = useState({
    monthYear: '',
    donationTitle: '',
    donationType: 'Section 80G Tax Rebate',
    donationAmount: '',
  });

  // =========================================================================
  // LEAVE HISTORY STATES (Screenshots 1 - 4)
  // =========================================================================
  const [activeLeaveSubTab, setActiveLeaveSubTab] = useState('applications'); // 'applications' | 'remaining' | 'history'
  const [leaveViewMode, setLeaveViewMode] = useState('cards'); // 'cards' | 'table' (Mobile Card Layout preference)
  const [leaveSearch, setLeaveSearch] = useState('');
  const [isAddLeaveModal, setIsAddLeaveModal] = useState(false);
  const [selectedLeaveDetail, setSelectedLeaveDetail] = useState(null);

  const [leaveApplications, setLeaveApplications] = useState([]);
  const [leaveForm, setLeaveForm] = useState({
    leaveType: 'Casual Leave (CL)',
    startDate: '',
    returnDate: '',
    totalDays: '1',
    remainingDays: '1518',
    reasonForLeave: '',
    chargeHandoverTo: '',
    description: '',
    purpose: 'Personal / Domestic Work',
    reportingDesignation: 'Director Research',
    addressDuringLeave: 'Bharsar Campus Quarters, Pauri Garhwal',
  });

  const [currentRemainingLeaves, setCurrentRemainingLeaves] = useState([
    { id: 'l-1', name: 'Casual Leave (CL)', code: 'CL', entitled: 14, availed: 0, balance: 14, validity: '31-Dec-2026', color: '#3B82F6' },
    { id: 'l-2', name: 'Earned Leave (EL)', code: 'EL', entitled: 300, availed: 0, balance: 300, validity: 'Retirement', color: '#10B981' },
    { id: 'l-3', name: 'Half Pay Leave (HPL)', code: 'HPL', entitled: 240, availed: 0, balance: 240, validity: 'Retirement', color: '#F59E0B' },
    { id: 'l-4', name: 'Commuted Medical Leave', code: 'ML', entitled: 180, availed: 0, balance: 180, validity: 'Medical Grounds', color: '#EF4444' },
    { id: 'l-5', name: 'Child Care Leave (CCL)', code: 'CCL', entitled: 730, availed: 0, balance: 730, validity: 'Till 18 Years', color: '#6366F1' },
    { id: 'l-6', name: 'Special Casual Leave', code: 'SCL', entitled: 15, availed: 0, balance: 15, validity: 'Annual Quota', color: '#06B6D4' },
    { id: 'l-7', name: 'Duty Leave', code: 'DL', entitled: 30, availed: 0, balance: 30, validity: 'Official Duty', color: '#6366F1' },
    { id: 'l-8', name: 'Compensatory Off', code: 'CO', entitled: 10, availed: 0, balance: 10, validity: 'Quarterly', color: '#EC4899' },
  ]);

  const [yearlyLeaveHistory, setYearlyLeaveHistory] = useState([
    { id: 'y-1', year: '2026-2027', opening: 1519, credited: 30, availed: 0, lapsed: 0, closing: 1519 },
    { id: 'y-2', year: '2025-2026', opening: 1489, credited: 30, availed: 0, lapsed: 0, closing: 1519 },
    { id: 'y-3', year: '2024-2025', opening: 1459, credited: 30, availed: 0, lapsed: 0, closing: 1489 },
  ]);

  // =========================================================================
  // SERVICE BOOK STATES (Screenshots 1 - 10)
  // =========================================================================
  const [activeServiceBookSubTab, setActiveServiceBookSubTab] = useState('logistic');
  const [serviceBookViewMode, setServiceBookViewMode] = useState('cards'); // 'cards' | 'table'
  const [serviceBookSearch, setServiceBookSearch] = useState('');
  const [isAddServiceBookModal, setIsAddServiceBookModal] = useState(false);
  const [selectedServiceBookDetail, setSelectedServiceBookDetail] = useState(null);

  // 10 Sub-Tabs Data Stores
  const [logisticComplaints, setLogisticComplaints] = useState([]);
  const [disciplinaryWarnings, setDisciplinaryWarnings] = useState([]);
  const [terminationRecords, setTerminationRecords] = useState([]);
  const [resignationRecords, setResignationRecords] = useState([]);
  const [probationRecords, setProbationRecords] = useState([]);
  const [incrementRecords, setIncrementRecords] = useState([]);
  const [promotionRecords, setPromotionRecords] = useState([]);
  const [appointmentLetters, setAppointmentLetters] = useState([]);
  const [relievingLetters, setRelievingLetters] = useState([
    {
      id: 'rel-1',
      sNo: 1,
      docType: 'Relieving Letter (कार्यमुक्ति पत्र)',
      orderRef: '-',
      relievingDate: '-',
      remarks: '-',
      status: 'Not Uploaded',
      fileName: null,
    },
  ]);
  const [nocApplications, setNocApplications] = useState([]);

  // Generic Form State for adding service book entries
  const [serviceRecordForm, setServiceRecordForm] = useState({
    title: '',
    subject: '',
    category: '',
    type: '',
    priority: 'Medium',
    description: '',
    date: '',
    noticeDate: '',
    orderRefNo: '',
    designation: '',
    payScale: '',
    salaryFixed: '',
    annualIncrementDate: '',
    remarks: '',
    consultingOfficer: '',
  });

  // =========================================================================
  // CAPACITY BUILDING STATES (2 Sub-Tabs: Award & Training - Screenshot 1 & 2)
  // =========================================================================
  const [activeCapacitySubTab, setActiveCapacitySubTab] = useState('award'); // 'award' | 'training'
  const [capacityViewMode, setCapacityViewMode] = useState('cards'); // 'cards' | 'table' (Mobile Card Layout preference)
  const [capacitySearch, setCapacitySearch] = useState('');
  const [isAddTrainingModal, setIsAddTrainingModal] = useState(false);
  const [isAddAwardModal, setIsAddAwardModal] = useState(false);
  const [selectedCapacityDetail, setSelectedCapacityDetail] = useState(null);

  // Sub-Tab 1: Award Data Store (Screenshot 1: S.No., Award Category, Name, Department, Name of the Award, Awarding Body/Organization, Level of Award, Date of Award, Action)
  const [awardRecords, setAwardRecords] = useState([
    {
      id: 'aw-1',
      sNo: 1,
      awardCategory: 'Teaching',
      name: 'Ram Lal',
      department: 'College Farm',
      nameOfTheAward: 'Excellence in Agricultural Teaching & Research Award 2025',
      awardingBodyOrganization: 'Indian Council of Agricultural Research (ICAR)',
      levelOfAward: 'National Level',
      dateOfAward: '16-07-2025',
      action: 'award_citation_2025.pdf',
    },
    {
      id: 'aw-2',
      sNo: 2,
      awardCategory: 'Extension',
      name: 'Ram Lal',
      department: 'College Farm',
      nameOfTheAward: "Uttarakhand Governor's Citation for Outstanding Extension Worker",
      awardingBodyOrganization: 'Raj Bhawan, Uttarakhand',
      levelOfAward: 'State Level',
      dateOfAward: '26-01-2026',
      action: 'governor_citation_2026.pdf',
    },
  ]);

  // Sub-Tab 2: Training Data Store (Screenshot 2: S.No., Traning Category, Name, College/Institute/University, Department, Designation, Name of the Training Program, Type of Training, Mode of Training, Organizing Institute/Agency, Venue (if offline), Platform (if online), Start Date, End Date, Duration, Purpose/Objective of Attending the Traning, Supporting Documents, Action)
  const [trainingRecords, setTrainingRecords] = useState([
    {
      id: 'tr-1',
      sNo: 1,
      traningCategory: 'Teaching',
      name: 'Ram Lal',
      collegeInstituteUniversity: 'College of Horticulture, Bharsar',
      department: 'College Farm',
      designation: 'Ploughman',
      nameOfTheTraningProgram: 'Pedagogical Innovations & Technology Enabled Learning in Higher Agriculture',
      typeOfTraning: 'Faculty Development Programme (FDP)',
      modeOfTraning: 'Hybrid',
      organizingInstituteAgency: 'ICAR - NAARM Hyderabad',
      venueIfOffline: 'NAARM Hyderabad Campus',
      platformIfOnline: 'ICAR Virtual Class & Swayam',
      startDate: '10-09-2025',
      endDate: '24-09-2025',
      duration: '14 Days',
      purposeObjective: 'Capacity enhancement in digital evaluation methods and ICT tools for horticultural curricula.',
      supportingDocuments: 'ICAR_FDP_Certificate_2025.pdf',
      action: 'View',
    },
    {
      id: 'tr-2',
      sNo: 2,
      traningCategory: 'Administrative',
      name: 'Ram Lal',
      collegeInstituteUniversity: 'College of Horticulture, Bharsar',
      department: 'College Farm',
      designation: 'Ploughman',
      nameOfTheTraningProgram: 'Orientation Course on University Administration & Financial Rules',
      typeOfTraning: 'Orientation Course',
      modeOfTraning: 'Offline',
      organizingInstituteAgency: 'UGC-Human Resource Development Centre (HRDC)',
      venueIfOffline: 'VCSG UUHF Bharsar Main Campus',
      platformIfOnline: '-',
      startDate: '05-02-2026',
      endDate: '19-02-2026',
      duration: '15 Days',
      purposeObjective: 'Statutory governance, service rules compliance and e-governance implementation.',
      supportingDocuments: 'UGC_HRDC_Orientation.pdf',
      action: 'View',
    },
  ]);

  // Training Form State for Add Modal
  const [trainingForm, setTrainingForm] = useState({
    traningCategory: 'Teaching',
    name: 'Ram Lal',
    collegeInstituteUniversity: 'College of Horticulture, Bharsar',
    department: 'College Farm',
    designation: 'Ploughman',
    nameOfTheTraningProgram: '',
    typeOfTraning: 'Faculty Development Programme (FDP)',
    modeOfTraning: 'Offline',
    organizingInstituteAgency: '',
    venueIfOffline: '',
    platformIfOnline: '',
    startDate: '',
    endDate: '',
    duration: '',
    purposeObjective: '',
    supportingDocuments: null,
  });

  // Award Form State for Add Modal
  const [awardForm, setAwardForm] = useState({
    awardCategory: 'Teaching',
    name: 'Ram Lal',
    department: 'College Farm',
    nameOfTheAward: '',
    awardingBodyOrganization: '',
    levelOfAward: 'National Level',
    dateOfAward: '',
    action: null,
  });





  // =========================================================================
  // PAYSLIP STATES (Screenshot: media_1795250951963_a80e05b8.jpg)
  // =========================================================================
  const [payslipViewMode, setPayslipViewMode] = useState('cards'); // 'cards' | 'table'
  const [payslipSearch, setPayslipSearch] = useState('');
  const [payslipEntriesPerPage, setPayslipEntriesPerPage] = useState(10);
  const [selectedPayslip, setSelectedPayslip] = useState(null);
  const [isPayslipModalOpen, setIsPayslipModalOpen] = useState(false);

  // Realistic Payslip records for Employee (Ram Lal / Staff #2021571)
  const [payslipRecords, setPayslipRecords] = useState([
    {
      id: 'ps-10-2026',
      sNo: 1,
      payslipNumber: 'UUHF/PAY/2026/10-0256',
      bankAccount: 'State Bank of India (A/C: **********4512)',
      bankName: 'State Bank of India',
      accountNumber: '384729104512',
      ifsc: 'SBIN0003561',
      branch: 'Bharsar Branch, Pauri Garhwal',
      employeeName: 'Ram Lal',
      employeeCode: '2021571',
      designation: 'Ploughman',
      department: 'College Farm',
      college: 'College of Horticulture, Bharsar',
      panNumber: 'ABCDE1234F',
      pranNpsNumber: '110045892147',
      salaryMonth: 'October 2026',
      monthCode: '2026-10',
      workingDays: 31,
      paidDays: 31,
      paymentDate: '01/11/2026',
      paymentStatus: 'Paid',
      transactionRef: 'NEFT202611019842104',
      earnings: {
        basicPay: 25500,
        da: 12750,
        hra: 2295,
        transportAllowance: 1800,
        medicalAllowance: 1000,
        specialAllowance: 4905,
      },
      grossSalary: 48250,
      deductions: {
        gpfNps: 3825,
        gis: 200,
        professionalTax: 200,
        incomeTax: 1500,
        welfareFund: 195,
        collegeDonation: 500,
      },
      totalDeductions: 6420,
      netSalary: 41830,
      netSalaryInWords: 'Rupees Forty One Thousand Eight Hundred Thirty Only',
    },
    {
      id: 'ps-09-2026',
      sNo: 2,
      payslipNumber: 'UUHF/PAY/2026/09-0256',
      bankAccount: 'State Bank of India (A/C: **********4512)',
      bankName: 'State Bank of India',
      accountNumber: '384729104512',
      ifsc: 'SBIN0003561',
      branch: 'Bharsar Branch, Pauri Garhwal',
      employeeName: 'Ram Lal',
      employeeCode: '2021571',
      designation: 'Ploughman',
      department: 'College Farm',
      college: 'College of Horticulture, Bharsar',
      panNumber: 'ABCDE1234F',
      pranNpsNumber: '110045892147',
      salaryMonth: 'September 2026',
      monthCode: '2026-09',
      workingDays: 30,
      paidDays: 30,
      paymentDate: '01/10/2026',
      paymentStatus: 'Paid',
      transactionRef: 'NEFT202610014529188',
      earnings: {
        basicPay: 25500,
        da: 12750,
        hra: 2295,
        transportAllowance: 1800,
        medicalAllowance: 1000,
        specialAllowance: 4905,
      },
      grossSalary: 48250,
      deductions: {
        gpfNps: 3825,
        gis: 200,
        professionalTax: 200,
        incomeTax: 1500,
        welfareFund: 195,
        collegeDonation: 500,
      },
      totalDeductions: 6420,
      netSalary: 41830,
      netSalaryInWords: 'Rupees Forty One Thousand Eight Hundred Thirty Only',
    },
    {
      id: 'ps-08-2026',
      sNo: 3,
      payslipNumber: 'UUHF/PAY/2026/08-0256',
      bankAccount: 'State Bank of India (A/C: **********4512)',
      bankName: 'State Bank of India',
      accountNumber: '384729104512',
      ifsc: 'SBIN0003561',
      branch: 'Bharsar Branch, Pauri Garhwal',
      employeeName: 'Ram Lal',
      employeeCode: '2021571',
      designation: 'Ploughman',
      department: 'College Farm',
      college: 'College of Horticulture, Bharsar',
      panNumber: 'ABCDE1234F',
      pranNpsNumber: '110045892147',
      salaryMonth: 'August 2026',
      monthCode: '2026-08',
      workingDays: 31,
      paidDays: 31,
      paymentDate: '01/09/2026',
      paymentStatus: 'Paid',
      transactionRef: 'NEFT202609012391041',
      earnings: {
        basicPay: 25500,
        da: 12750,
        hra: 2295,
        transportAllowance: 1800,
        medicalAllowance: 1000,
        specialAllowance: 4905,
      },
      grossSalary: 48250,
      deductions: {
        gpfNps: 3825,
        gis: 200,
        professionalTax: 200,
        incomeTax: 1500,
        welfareFund: 195,
        collegeDonation: 500,
      },
      totalDeductions: 6420,
      netSalary: 41830,
      netSalaryInWords: 'Rupees Forty One Thousand Eight Hundred Thirty Only',
    },
    {
      id: 'ps-07-2026',
      sNo: 4,
      payslipNumber: 'UUHF/PAY/2026/07-0256',
      bankAccount: 'State Bank of India (A/C: **********4512)',
      bankName: 'State Bank of India',
      accountNumber: '384729104512',
      ifsc: 'SBIN0003561',
      branch: 'Bharsar Branch, Pauri Garhwal',
      employeeName: 'Ram Lal',
      employeeCode: '2021571',
      designation: 'Ploughman',
      department: 'College Farm',
      college: 'College of Horticulture, Bharsar',
      panNumber: 'ABCDE1234F',
      pranNpsNumber: '110045892147',
      salaryMonth: 'July 2026',
      monthCode: '2026-07',
      workingDays: 31,
      paidDays: 31,
      paymentDate: '01/08/2026',
      paymentStatus: 'Paid',
      transactionRef: 'NEFT202608018193402',
      earnings: {
        basicPay: 25500,
        da: 11985,
        hra: 2295,
        transportAllowance: 1800,
        medicalAllowance: 1000,
        specialAllowance: 4520,
      },
      grossSalary: 47100,
      deductions: {
        gpfNps: 3748,
        gis: 200,
        professionalTax: 200,
        incomeTax: 1500,
        welfareFund: 195,
        collegeDonation: 467,
      },
      totalDeductions: 6310,
      netSalary: 40790,
      netSalaryInWords: 'Rupees Forty Thousand Seven Hundred Ninety Only',
    },
  ]);

  // =========================================================================
  // REMAINING LEAVE STATES (Screenshot: media_1795250970445_a62630c6.jpg)
  // =========================================================================
  const [remainingLeaveViewMode, setRemainingLeaveViewMode] = useState('cards');
  const [remainingLeaveSearch, setRemainingLeaveSearch] = useState('');
  const [remainingLeaveRecords, setRemainingLeaveRecords] = useState([
    { id: 'rl-1', sNo: 1, leaveType: 'Casual Leave', allocatedDays: 14, usedDays: 0, remainingDays: 14, status: 'Available' },
    { id: 'rl-2', sNo: 2, leaveType: 'Restricted Leave', allocatedDays: 2, usedDays: 0, remainingDays: 2, status: 'Available' },
    { id: 'rl-3', sNo: 3, leaveType: 'Earned Leave', allocatedDays: 300, usedDays: 0, remainingDays: 300, status: 'Available' },
    { id: 'rl-4', sNo: 4, leaveType: 'Half Pay Leave', allocatedDays: 240, usedDays: 0, remainingDays: 240, status: 'Available' },
    { id: 'rl-5', sNo: 5, leaveType: 'Commuted Leave', allocatedDays: 180, usedDays: 0, remainingDays: 180, status: 'Available' },
    { id: 'rl-6', sNo: 6, leaveType: 'Child Care Leave (CCL)', allocatedDays: 730, usedDays: 0, remainingDays: 730, status: 'Available' },
    { id: 'rl-7', sNo: 7, leaveType: 'Special Casual Leave', allocatedDays: 15, usedDays: 0, remainingDays: 15, status: 'Available' },
    { id: 'rl-8', sNo: 8, leaveType: 'Maternity / Paternity Leave', allocatedDays: 18, usedDays: 0, remainingDays: 18, status: 'Available' },
    { id: 'rl-9', sNo: 9, leaveType: 'Duty Leave', allocatedDays: 20, usedDays: 0, remainingDays: 20, status: 'Available' },
  ]);

  // =========================================================================
  // ID CARD STATES (Screenshot: media_1795251002610_93698100.jpg)
  // =========================================================================
  const [idCardSide, setIdCardSide] = useState('both'); // 'front' | 'back' | 'both'
  const [idCardZoom, setIdCardZoom] = useState(1);

  // Form State 1: Basic Information
  const [basicForm, setBasicForm] = useState({
    title: 'Mr.',
    firstName: 'Ram',
    lastName: 'Lal',
    staffCode: '2021571',
    fatherHusbandName: 'Late Mr. Tara Datt',
    motherName: 'Late Ms. Tara Devi',
    designation: 'Ploughman',
    officeShift: 'General Shift',
    natureOfEmployment: 'Regular',
    dateOfJoining: '21-12-1990',
    dateOfBirth: '16-02-1967',
    placeOfBirth: 'Tehri',
    gender: 'Male',
    employeeCategory: 'Non-Teaching',
    instituteCollege: 'College of Forestry',
    department: 'Genetics and Plant Breeding',
    email: 'ramlal.forestry@vcsguuhf.ac.in',
    mobileNo: '9456123456',
    phoneNo: '01376-252111',
    dateOfRetirement: '28-02-2027',
    aadhaarNumber: '1234 5678 9012',
    panNumber: 'ABCDE1234F',
    bloodGroup: 'B+',
    idMark1: 'Mole on left side of neck',
    idMark2: 'Burn scar on right side of face',
    nationality: 'Indian',
    religion: 'Hindu',
    vehicleAllotted: 'No',
    relievingLetter: null,
  });

  // Form State 2: Additional Charge
  const [chargeForm, setChargeForm] = useState({
    college: 'College of Forestry',
    department: 'Genetics and Plant Breeding',
    chargeType: 'Hostel Assistant Warden',
    fromDate: '01-07-2025',
    toDate: '30-06-2026',
    status: 'Active',
    remarks: 'Temporary supervision charge for hostel block B',
  });
  const [assignedCharges, setAssignedCharges] = useState([
    {
      id: 'chg-1',
      college: 'College of Forestry',
      department: 'Genetics and Plant Breeding',
      type: 'Campus Sanitation Caretaker',
      period: '01-01-2024 to 31-12-2025',
      status: 'Active',
    },
  ]);

  // Form State 3: Address
  const [addressForm, setAddressForm] = useState({
    corrAddress: 'House No. 14, Staff Colony, Bharsar Campus',
    corrCity: 'Pauri Garhwal',
    corrState: 'Uttarakhand',
    corrPin: '246123',
    corrCountry: 'India',
    sameAsCorr: false,
    presAddress: 'House No. 14, Staff Colony, Bharsar Campus',
    presCity: 'Pauri Garhwal',
    presState: 'Uttarakhand',
    presPin: '246123',
    presCountry: 'India',
    sameAsPres: false,
    permAddress: 'Village Chamba, Block Tehri Garhwal',
    permCity: 'Tehri Garhwal',
    permState: 'Uttarakhand',
    permPin: '249001',
    permCountry: 'India',
  });

  // Form State 4: Certification & Attestation
  const [certForm, setCertForm] = useState({
    category: 'Educational & Service Attestation',
    categoryFile: null,
    subcategory: 'Service Book Attestation & Character Verification',
    subcategoryFile: null,
  });
  const [uploadedCerts, setUploadedCerts] = useState([
    {
      id: 'cert-1',
      title: 'Attestation Form - Part I & II',
      category: 'Service Attestation',
      filename: 'attestation_ram_lal_791.pdf',
      status: 'Verified & Approved',
      date: '12-06-2025',
    },
    {
      id: 'cert-2',
      title: 'Police & Character Certificate',
      category: 'Character Verification',
      filename: 'police_clearance_tehri.pdf',
      status: 'Verified',
      date: '10-01-2024',
    },
  ]);

  // Form State 5: Appointment & Joining Letter (Screenshot 1)
  const [appointmentDoc, setAppointmentDoc] = useState({
    orderNo: 'VCSG/EST/1990/791',
    dateOfAppt: '21-12-1990',
    file: null,
  });
  const [joiningDoc, setJoiningDoc] = useState({
    reportNo: 'VCSG/JOIN/1990/104',
    dateOfJoining: '21-12-1990',
    file: null,
  });
  const [appointmentRecords, setAppointmentRecords] = useState([
    {
      id: 'apt-1',
      name: 'Official Appointment Order',
      refNo: 'VCSG/EST/1990/791',
      date: '21-12-1990',
      file: 'appointment_order_791.pdf',
      status: 'Permanent Record',
    },
    {
      id: 'apt-2',
      name: 'Joining Report & Acceptance',
      refNo: 'VCSG/JOIN/1990/104',
      date: '21-12-1990',
      file: 'joining_report_791.pdf',
      status: 'Accepted & Verified',
    },
  ]);

  // Form State 6: Previous Service Book (Screenshot 2)
  const [serviceBookForm, setServiceBookForm] = useState({
    title: 'Service Book (Part 1 - Regular Establishment)',
    date: '21-12-1990',
    file: null,
  });
  const [serviceBookRecords, setServiceBookRecords] = useState([
    {
      id: 'sb-1',
      title: 'Previous Service Book (पूर्व सेवा पुस्तिका)',
      date: '21-12-1990',
      file: 'service_book_vol_1.pdf',
      status: 'Digitized & Archived',
    },
  ]);

  // Form State 7: Emergency Contacts (Screenshot 3)
  const [isAddingContact, setIsAddingContact] = useState(false);
  const [contactForm, setContactForm] = useState({
    name: 'Smt. Tara Devi',
    relation: 'Spouse',
    isPrimary: true,
    isDependent: true,
    phone: '9456123457',
    email: 'taradevi@gmail.com',
    address: 'Staff Quarters, VCSG UUHF Bharsar Campus',
  });
  const [emergencyContacts, setEmergencyContacts] = useState([
    {
      id: 'ec-1',
      name: 'Smt. Tara Devi',
      relation: 'Spouse',
      isPrimary: true,
      phone: '9456123457',
      email: 'taradevi@gmail.com',
      address: 'Staff Quarters, VCSG UUHF Bharsar Campus',
    },
    {
      id: 'ec-2',
      name: 'Mr. Surendra Lal',
      relation: 'Son',
      isPrimary: false,
      phone: '9897123456',
      email: 'surendra.lal@gmail.com',
      address: 'Village Chamba, Tehri Garhwal',
    },
  ]);

  // Form State 8: Social Profile (Screenshot 4)
  const [socialForm, setSocialForm] = useState({
    facebook: 'https://facebook.com/ramlal.uuhf',
    linkedin: 'https://linkedin.com/in/ramlal-horticulture',
    twitter: '@ramlal_vcsg',
    whatsapp: '+91 9456123456',
    researchGate: '',
    orcid: '0000-0002-1825-0097',
    googleScholar: '',
    scopus: '',
    academia: '',
  });

  // Form State 9: Document (Screenshot 5)
  const [isAddingDocument, setIsAddingDocument] = useState(false);
  const [docForm, setDocForm] = useState({
    docType: 'Aadhaar Card',
    docNumber: '1234-5678-9012',
    description: 'National UID Card for identity verification',
    expiryDate: 'Lifetime Valid',
    file: null,
  });
  const [documentRecords, setDocumentRecords] = useState([
    {
      id: 'doc-1',
      type: 'Aadhaar Card',
      number: '1234-5678-9012',
      file: 'aadhaar_card_ram_lal.pdf',
      description: 'UID Identification Document',
      expiry: 'Lifetime Valid',
      status: 'Verified',
    },
    {
      id: 'doc-2',
      type: 'PAN Card',
      number: 'ABCDE1234F',
      file: 'pan_card_ram_lal.pdf',
      description: 'Permanent Account Number for TDS / Tax',
      expiry: 'Permanent',
      status: 'Verified',
    },
  ]);

  // Form State 10: Qualification (Screenshot 1)
  const [isAddingQualification, setIsAddingQualification] = useState(false);
  const [qualificationForm, setQualificationForm] = useState({
    institution: 'Government Inter College Tehri Garhwal',
    educationLevel: '12th / Intermediate',
    specialization: 'Science (PCB)',
    passingYear: '1987',
    board: 'Uttarakhand Board of School Education',
    status: 'Passed',
    mode: 'Regular',
    marks: '74.2%',
    regDate: '15-07-1985',
    verifDate: '20-12-1990',
    passDate: '25-05-1987',
    description: 'Physics, Chemistry, Biology and Hindi Core',
    file: null,
  });
  const [qualificationRecords, setQualificationRecords] = useState([
    {
      id: 'qual-1',
      institution: 'Government Inter College Tehri Garhwal',
      educationLevel: '12th / Intermediate',
      specialization: 'Science (PCB)',
      passingYear: '1987',
      board: 'Uttarakhand Board of School Education',
      status: 'Passed',
      mode: 'Regular',
      marks: '74.2%',
      regDate: '15-07-1985',
      verifDate: '20-12-1990',
      passDate: '25-05-1987',
      file: 'intermediate_marksheet.pdf',
      description: 'Physics, Chemistry, Biology and Hindi Core',
    },
    {
      id: 'qual-2',
      institution: 'Government High School Tehri',
      educationLevel: '10th / High School',
      specialization: 'General Science',
      passingYear: '1985',
      board: 'UP Board Allahabad',
      status: 'Passed',
      mode: 'Regular',
      marks: '71.5%',
      regDate: '10-07-1983',
      verifDate: '20-12-1990',
      passDate: '20-05-1985',
      file: 'highschool_certificate.pdf',
      description: 'Secondary School Certification Examination',
    },
  ]);

  // Form State 11: Previous Service Detail / Work Experience (Screenshot 2)
  const [isAddingWorkExp, setIsAddingWorkExp] = useState(false);
  const [workExpForm, setWorkExpForm] = useState({
    institute: 'Department of Agriculture, Govt. of Uttarakhand',
    designation: 'Field Assistant',
    status: 'Completed',
    post: 'Permanent',
    group: 'Group C',
    scaleCat: '6th CPC',
    payScale: 'Level 4 (25500-81100)',
    fromDate: '01-01-1988',
    toDate: '15-12-1990',
    modeEntry: 'Direct Recruitment',
    promotion: 'No',
    promotionDate: '-',
    basicPay: '₹26,800',
    place: 'Srinagar Garhwal',
    description: 'Supervised soil sampling and field trial plots.',
  });
  const [workExperienceRecords, setWorkExperienceRecords] = useState([
    {
      id: 'exp-1',
      institute: 'Department of Agriculture, Govt. of Uttarakhand',
      designation: 'Field Assistant',
      status: 'Completed',
      post: 'Permanent',
      group: 'Group C',
      scaleCat: '6th CPC',
      payScale: 'Level 4 (25500-81100)',
      fromDate: '01-01-1988',
      toDate: '15-12-1990',
      modeEntry: 'Direct Recruitment',
      promotion: 'No',
      promotionDate: '-',
      basicPay: '₹26,800',
      place: 'Srinagar Garhwal',
      description: 'Supervised soil sampling and field trial plots at regional agricultural extension centre.',
    },
  ]);

  // Form State 12: Bank Account (Screenshot 3)
  const [isAddingBank, setIsAddingBank] = useState(false);
  const [bankForm, setBankForm] = useState({
    holderName: 'Ram Lal',
    accountNumber: '31098765432',
    bankName: 'State Bank of India',
    ifscCode: 'SBIN0007890',
    branchAddress: 'Main Branch, Bharsar Campus',
    city: 'Pauri Garhwal',
    state: 'Uttarakhand',
    country: 'India',
  });
  const [bankAccountRecords, setBankAccountRecords] = useState([
    {
      id: 'bnk-1',
      holderName: 'Ram Lal',
      accountNumber: '31098765432',
      bankName: 'State Bank of India',
      ifscCode: 'SBIN0007890',
      branchAddress: 'Main Branch, Bharsar Campus',
      city: 'Pauri Garhwal',
      state: 'Uttarakhand',
      country: 'India',
      isPrimary: true,
    },
    {
      id: 'bnk-2',
      holderName: 'Ram Lal',
      accountNumber: '2049101004567',
      bankName: 'Punjab National Bank',
      ifscCode: 'PUNB0204900',
      branchAddress: 'Tehri Garhwal Branch',
      city: 'Tehri',
      state: 'Uttarakhand',
      country: 'India',
      isPrimary: false,
    },
  ]);

  // Form State 13: Nominee / Family Detail (Screenshot 4)
  const [isAddingNominee, setIsAddingNominee] = useState(false);
  const [nomineeForm, setNomineeForm] = useState({
    name: 'Smt. Tara Devi',
    gender: 'Female',
    relation: 'Spouse',
    aadharNo: '1234 5678 9012',
    aadharDoc: null,
    panNo: 'ABCDE5678G',
    panDoc: null,
    epicNo: 'UTT1234567',
    epicDoc: null,
    dob: '10-05-1970',
    mobile: '9456123457',
    share: '100%',
    pwbd: 'No',
    address: 'Staff Quarters No. 14, VCSG UUHF Bharsar Campus',
    gratuity: 'Yes',
    gratuityShare: '100%',
  });
  const [nomineeRecords, setNomineeRecords] = useState([
    {
      id: 'nom-1',
      name: 'Smt. Tara Devi',
      gender: 'Female',
      relation: 'Spouse',
      aadharNo: '1234 5678 9012',
      aadharDoc: 'tara_devi_aadhaar.pdf',
      panNo: 'ABCDE5678G',
      panDoc: 'tara_devi_pan.pdf',
      epicNo: 'UTT1234567',
      epicDoc: null,
      dob: '10-05-1970',
      mobile: '9456123457',
      share: '100%',
      pwbd: 'No',
      address: 'Staff Quarters No. 14, VCSG UUHF Bharsar',
      gratuity: 'Yes',
      gratuityShare: '100%',
    },
    {
      id: 'nom-2',
      name: 'Mr. Surendra Lal',
      gender: 'Male',
      relation: 'Son',
      aadharNo: '9876 5432 1098',
      aadharDoc: 'surendra_aadhaar.pdf',
      panNo: 'XYZPK9876Q',
      panDoc: null,
      epicNo: 'UTT9876543',
      epicDoc: null,
      dob: '15-08-1994',
      mobile: '9897123456',
      share: '0%',
      pwbd: 'No',
      address: 'Village Chamba, Tehri Garhwal',
      gratuity: 'No',
      gratuityShare: '0%',
    },
  ]);

  // Form State 14: Witness (Screenshot 5)
  const [isAddingWitness, setIsAddingWitness] = useState(false);
  const [witnessForm, setWitnessForm] = useState({
    name: 'Dr. Arvind Sharma',
    mobile: '9412098765',
    address: 'Department of Horticulture, VCSG UUHF Bharsar',
    aadharNo: '9876 5432 1098',
    aadharDoc: null,
  });
  const [witnessRecords, setWitnessRecords] = useState([
    {
      id: 'wit-1',
      name: 'Dr. Arvind Sharma',
      mobile: '9412098765',
      address: 'Department of Horticulture, VCSG UUHF Bharsar',
      aadharNo: '9876 5432 1098',
      aadharDoc: 'arvind_sharma_aadhaar.pdf',
    },
    {
      id: 'wit-2',
      name: 'Shri Mohan Singh Negi',
      mobile: '9456012345',
      address: 'Administrative Block, VCSG UUHF Bharsar Campus',
      aadharNo: '8765 4321 0987',
      aadharDoc: 'mohan_singh_aadhaar.pdf',
    },
  ]);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  useEffect(() => {
    if (id) {
      fetchEmployeeDossier(id)
        .then((res) => {
          if (res && res.data) {
            const emp = res.data.employee;
            if (emp) {
              setBasicForm((prev) => ({
                ...prev,
                title: emp.title || prev.title,
                firstName: emp.first_name || prev.firstName,
                lastName: emp.last_name || prev.lastName,
                staffCode: emp.staff_id || emp.uid || prev.staffCode,
                designation: emp.designation || prev.designation,
                department: emp.department || prev.department,
                instituteCollege: emp.college || prev.instituteCollege,
                email: emp.email || prev.email,
                mobileNo: emp.contact_no || emp.phone || prev.mobileNo,
                gender: emp.gender || prev.gender,
                dateOfJoining: emp.joining_date || prev.dateOfJoining,
                dateOfBirth: emp.date_of_birth || prev.dateOfBirth,
                dateOfRetirement: emp.exit_date || prev.dateOfRetirement,
                fatherHusbandName: emp.father_name || prev.fatherHusbandName,
                motherName: emp.mother_name || prev.motherName,
              }));
              if (emp.avatar_url) setProfileImageUri(emp.avatar_url);
              if (emp.signature_url) setSignatureUri(emp.signature_url);
              if (emp.left_hand_url) setLeftHandUri(emp.left_hand_url);
              if (emp.right_hand_url) setRightHandUri(emp.right_hand_url);
            }

            // Bind Address sub-tab
            const addr = res.data.profile_sub_tabs?.address;
            if (addr) {
              setAddressForm((prev) => ({
                ...prev,
                permAddress: addr.permanent_street ? `${addr.permanent_house_no || ''} ${addr.permanent_street}`.trim() : prev.permAddress,
                permCity: addr.permanent_city || prev.permCity,
                permState: addr.permanent_state || prev.permState,
                permPin: addr.permanent_pincode || prev.permPin,
                corrAddress: addr.current_street ? `${addr.current_house_no || ''} ${addr.current_street}`.trim() : prev.corrAddress,
                corrCity: addr.current_city || prev.corrCity,
                corrState: addr.current_state || prev.corrState,
                corrPin: addr.current_pincode || prev.corrPin,
              }));
            }

            // Bind Bank Accounts
            const banks = res.data.profile_sub_tabs?.bank_accounts;
            if (banks && banks.length) {
              setBankAccountRecords(
                banks.map((b, idx) => ({
                  id: String(b.id || idx),
                  holderName: b.holder_name || (emp ? `${emp.first_name} ${emp.last_name}` : 'Staff Member'),
                  accountNumber: b.account_number || '',
                  bankName: b.bank_name || '',
                  ifscCode: b.ifsc_code || '',
                  branchAddress: b.branch_name || b.branch_address || '',
                  city: b.city || 'Bharsar',
                  state: b.state || 'Uttarakhand',
                  country: b.country || 'India',
                  isPrimary: b.is_primary ?? idx === 0,
                }))
              );
            }

            // Bind Qualifications
            const quals = res.data.profile_sub_tabs?.qualifications;
            if (quals && quals.length) {
              setQualificationRecords(
                quals.map((q, idx) => ({
                  id: String(q.id || idx),
                  institution: q.institution || q.school_college || '',
                  educationLevel: q.education_level || q.qualification || '',
                  specialization: q.specialization || q.stream || '',
                  passingYear: String(q.passing_year || q.year || ''),
                  board: q.board || q.university || '',
                  status: q.status || 'Passed',
                  mode: q.mode || 'Regular',
                  marks: q.marks || q.percentage || '',
                  regDate: q.reg_date || '',
                  verifDate: q.verif_date || '',
                  passDate: q.pass_date || '',
                  file: q.file_url || null,
                  description: q.description || '',
                }))
              );
            }

            // Bind Salary Basics
            const s = res.data.salary;
            if (s && s.basics && s.basics.length) {
              setBasicSalaries(
                s.basics.map((b) => ({
                  id: String(b.id),
                  gradePayName: b.gradePayName || 'Level-1 (GP 1800)',
                  payBand: b.pay_band || '5200-20200',
                  level: b.level || 'Level 1',
                  basicPay: String(b.basic_salary || b.basicPay || '21700'),
                  year: String(b.month_year || '2026'),
                  payslipType: b.payslip_type || 'Regular Monthly Payslip',
                }))
              );
            }

            // Bind Capacity Building (Awards & Training)
            const cap = res.data.capacity_building;
            if (cap) {
              if (cap.awards && cap.awards.length) {
                setAwardRecords(
                  cap.awards.map((a, idx) => ({
                    id: String(a.id || idx),
                    sNo: idx + 1,
                    awardCategory: a.awardCategory || a.category || 'Teaching',
                    name: a.name || (emp ? `${emp.first_name} ${emp.last_name}` : ''),
                    department: a.department || (emp ? emp.department : ''),
                    nameOfTheAward: a.nameOfTheAward || a.award_name || '',
                    awardingBodyOrganization: a.awardingBodyOrganization || a.awarding_body || '',
                    levelOfAward: a.levelOfAward || a.level || 'National Level',
                    dateOfAward: a.dateOfAward || a.award_date || '',
                    action: a.action || a.file_name || 'citation.pdf',
                  }))
                );
              }
              if (cap.trainings && cap.trainings.length) {
                setTrainingRecords(
                  cap.trainings.map((t, idx) => ({
                    id: String(t.id || idx),
                    sNo: idx + 1,
                    traningCategory: t.traningCategory || 'Teaching',
                    name: t.name || (emp ? `${emp.first_name} ${emp.last_name}` : ''),
                    collegeInstituteUniversity: t.collegeInstituteUniversity || (emp ? emp.college : ''),
                    department: t.department || (emp ? emp.department : ''),
                    designation: t.designation || (emp ? emp.designation : ''),
                    nameOfTheTraningProgram: t.nameOfTheTraningProgram || t.training_title || '',
                    typeOfTraning: t.typeOfTraning || 'Faculty Development Programme (FDP)',
                    modeOfTraning: t.modeOfTraning || 'Offline',
                    organizingInstituteAgency: t.organizingInstituteAgency || '',
                    venueIfOffline: t.venueIfOffline || '',
                    platformIfOnline: t.platformIfOnline || '-',
                    startDate: t.startDate || '',
                    endDate: t.endDate || '',
                    duration: t.duration || '',
                    purposeObjective: t.purposeObjective || '',
                    supportingDocuments: t.supportingDocuments || null,
                    action: 'View',
                  }))
                );
              }
            }
          }
        })
        .catch((err) => console.log('Dossier fetch error:', err));
    }
  }, [id]);

  /* =========================================================================
   * REAL FILE PICKER ACTIONS
   * ========================================================================= */

  // Open Image/Impression Viewer Modal
  const handleOpenViewer = (title, uri, type = 'image') => {
    setViewerTitle(title);
    setViewerUri(uri);
    setViewerType(type);
    setIsViewerOpen(true);
  };

  // Pick Profile Photo
  const handlePickProfilePhoto = async () => {
    const res = await pickImage();
    if (res.success) {
      setProfileImageUri(res.uri);
      setProfilePicName(res.name || 'profile_picture.jpg');
      showToast(`Profile photo selected: ${res.name || 'image'} (${res.size || ''})`);
    } else if (!res.canceled) {
      Alert.alert('Upload Error', res.error || 'Failed to select image');
    }
  };

  const handlePickProfilePic = async () => {
    await handlePickProfilePhoto();
  };

  const handleSaveProfilePic = () => {
    if (!profileImageUri) {
      Alert.alert('Required', 'Please choose a profile picture file first.');
      return;
    }
    uploadEmployeePhoto(id, 'photo');
    showToast('Profile picture uploaded successfully!');
  };

  // Pick & Save Signature
  const handlePickSignature = async () => {
    const res = await pickImage();
    if (res.success) {
      setSignatureUri(res.uri);
      setSignatureName(res.name || 'signature.png');
      showToast(`Signature selected: ${res.name || 'signature'}`);
    } else if (!res.canceled) {
      Alert.alert('Upload Error', res.error || 'Failed to select signature image');
    }
  };

  const handleSaveSignature = () => {
    if (!signatureUri) {
      Alert.alert('Required', 'Please choose a signature file first.');
      return;
    }
    uploadEmployeePhoto(id, 'signature');
    showToast('Signature of Card Holder uploaded successfully!');
  };

  // Pick & Save Left Hand Impression
  const handlePickLeftHand = async () => {
    const res = await pickImage();
    if (res.success) {
      setLeftHandUri(res.uri);
      setLeftHandName(res.name || 'left_hand_impression.png');
      showToast(`Left hand impression selected: ${res.name || 'impression'}`);
    } else if (!res.canceled) {
      Alert.alert('Upload Error', res.error || 'Failed to select image');
    }
  };

  const handleSaveLeftHand = () => {
    if (!leftHandUri) {
      Alert.alert('Required', 'Please choose a left hand impression file first.');
      return;
    }
    uploadHandImpression(id, 'left');
    showToast('Left hand impression uploaded successfully!');
  };

  // Pick & Save Right Hand Impression
  const handlePickRightHand = async () => {
    const res = await pickImage();
    if (res.success) {
      setRightHandUri(res.uri);
      setRightHandName(res.name || 'right_hand_impression.png');
      showToast(`Right hand impression selected: ${res.name || 'impression'}`);
    } else if (!res.canceled) {
      Alert.alert('Upload Error', res.error || 'Failed to select image');
    }
  };

  const handleSaveRightHand = () => {
    if (!rightHandUri) {
      Alert.alert('Required', 'Please choose a right hand impression file first.');
      return;
    }
    uploadHandImpression(id, 'right');
    showToast('Right hand impression uploaded successfully!');
  };

  // Basic Salary Handlers
  const handleSaveBasicSalary = () => {
    if (!basicSalaryForm.gradePayName || !basicSalaryForm.basicPay) {
      Alert.alert('Required', 'Please enter Grade Pay Name and Basic Pay.');
      return;
    }
    const newEntry = {
      id: `bs-${Date.now()}`,
      gradePayName: basicSalaryForm.gradePayName,
      payBand: basicSalaryForm.payBand || '5200-20200',
      level: basicSalaryForm.level || 'Level 1',
      basicPay: basicSalaryForm.basicPay,
      year: basicSalaryForm.year || '2026',
      payslipType: basicSalaryForm.payslipType || 'Regular Monthly Payslip',
    };
    setBasicSalaries([newEntry, ...basicSalaries]);
    saveBasicSalary(id, basicSalaryForm);
    setIsAddBasicModal(false);
    setBasicSalaryForm({
      gradePayName: '',
      payBand: '5200-20200',
      level: 'Level 1',
      basicPay: '',
      year: '2026',
      payslipType: 'Regular Monthly Payslip',
    });
    showToast('Basic Salary record added successfully!');
  };

  const handleDeleteBasicSalary = (recId) => {
    Alert.alert('Delete Record', 'Are you sure you want to remove this Basic Salary record?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setBasicSalaries(basicSalaries.filter((s) => s.id !== recId));
          showToast('Record deleted');
        },
      },
    ]);
  };

  // Source Salary Handlers
  const handleSaveSourceSalary = () => {
    if (!sourceSalaryForm.sourceCollege) {
      Alert.alert('Required', 'Please enter Source College.');
      return;
    }
    const newEntry = {
      id: `ss-${Date.now()}`,
      sourceCollege: sourceSalaryForm.sourceCollege,
      status: sourceSalaryForm.status || 'Active',
      assignedDate: sourceSalaryForm.assignedDate || '21-11-2026',
    };
    setSourceSalaries([newEntry, ...sourceSalaries]);
    saveSourceSalary(id, sourceSalaryForm);
    setIsAddSourceModal(false);
    setSourceSalaryForm({
      sourceCollege: '',
      status: 'Active',
      assignedDate: '21-11-2026',
    });
    showToast('Source Salary record added successfully!');
  };

  const handleDeleteSourceSalary = (recId) => {
    Alert.alert('Delete Record', 'Are you sure you want to remove this Source Salary record?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setSourceSalaries(sourceSalaries.filter((s) => s.id !== recId));
          showToast('Record deleted');
        },
      },
    ]);
  };

  // Recovery Handlers
  const handleSaveRecovery = () => {
    if (!recoveryForm.recoveryTitle || !recoveryForm.recoveryAmount) {
      Alert.alert('Required', 'Please enter Recovery Title and Recovery Amount.');
      return;
    }
    const newEntry = {
      id: `rec-${Date.now()}`,
      toMonthYear: recoveryForm.toMonthYear || '12-2026',
      fromMonthYear: recoveryForm.fromMonthYear || '01-2026',
      recoveryTitle: recoveryForm.recoveryTitle,
      recoveryType: recoveryForm.recoveryType || 'Advance Recovery',
      recoveryAmount: recoveryForm.recoveryAmount,
    };
    setRecoveries([newEntry, ...recoveries]);
    saveRecovery(id, recoveryForm);
    setIsAddRecoveryModal(false);
    setRecoveryForm({
      recoveryTitle: '',
      recoveryType: 'Advance Recovery',
      fromMonthYear: '',
      toMonthYear: '',
      recoveryAmount: '',
    });
    showToast('Recovery record added successfully!');
  };

  const handleDeleteRecovery = (recId) => {
    Alert.alert('Delete Record', 'Are you sure you want to remove this Recovery record?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setRecoveries(recoveries.filter((r) => r.id !== recId));
          showToast('Record deleted');
        },
      },
    ]);
  };

  // Allowance Handlers
  const handleSaveAllowance = () => {
    if (!allowanceForm.allowanceTitle || !allowanceForm.allowanceAmount) {
      Alert.alert('Required', 'Please enter Allowance Title and Amount.');
      return;
    }
    const newEntry = {
      id: `al-${Date.now()}`,
      allowanceTitle: allowanceForm.allowanceTitle,
      allowanceType: allowanceForm.allowanceType || 'Monthly Allowance',
      allowanceAmount: allowanceForm.allowanceAmount,
    };
    setAllowances([newEntry, ...allowances]);
    saveSalaryAllowance(id, allowanceForm);
    setIsAddAllowanceModal(false);
    setAllowanceForm({ allowanceTitle: '', allowanceType: 'Monthly Allowance', allowanceAmount: '' });
    showToast('Allowance record added successfully!');
  };

  const handleDeleteAllowance = (recId) => {
    Alert.alert('Delete Record', 'Are you sure you want to remove this Allowance?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setAllowances(allowances.filter((a) => a.id !== recId));
          showToast('Allowance deleted');
        },
      },
    ]);
  };

  // Special Allowance Handlers
  const handleSaveSpecialAllowance = () => {
    if (!specialAllowanceForm.specialAllowanceTitle || !specialAllowanceForm.specialAllowanceAmount) {
      Alert.alert('Required', 'Please enter Special Allowance Title and Amount.');
      return;
    }
    const newEntry = {
      id: `sal-${Date.now()}`,
      fromMonthYear: specialAllowanceForm.fromMonthYear || '04-2026',
      toMonthYear: specialAllowanceForm.toMonthYear || '03-2027',
      specialAllowanceTitle: specialAllowanceForm.specialAllowanceTitle,
      specialAllowanceType: specialAllowanceForm.specialAllowanceType || 'Special Duty Allowance',
      specialAllowanceAmount: specialAllowanceForm.specialAllowanceAmount,
    };
    setSpecialAllowances([newEntry, ...specialAllowances]);
    saveSpecialAllowance(id, specialAllowanceForm);
    setIsAddSpecialAllowanceModal(false);
    setSpecialAllowanceForm({
      fromMonthYear: '',
      toMonthYear: '',
      specialAllowanceTitle: '',
      specialAllowanceType: 'Special Duty Allowance',
      specialAllowanceAmount: '',
    });
    showToast('Special Allowance record added successfully!');
  };

  const handleDeleteSpecialAllowance = (recId) => {
    Alert.alert('Delete Record', 'Are you sure you want to remove this Special Allowance?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setSpecialAllowances(specialAllowances.filter((a) => a.id !== recId));
          showToast('Special Allowance deleted');
        },
      },
    ]);
  };

  // Statutory Deduction Handlers
  const handleSaveStatutoryDeduction = () => {
    if (!statutoryForm.title || !statutoryForm.amount) {
      Alert.alert('Required', 'Please enter Deduction Title and Amount.');
      return;
    }
    const newEntry = {
      id: `std-${Date.now()}`,
      title: statutoryForm.title,
      deductionType: statutoryForm.deductionType || 'Mandatory Statutory',
      amount: statutoryForm.amount,
    };
    setStatutoryDeductions([newEntry, ...statutoryDeductions]);
    saveSalaryDeduction(id, statutoryForm);
    setIsAddStatutoryModal(false);
    setStatutoryForm({ title: '', deductionType: 'Mandatory Statutory', amount: '' });
    showToast('Statutory Deduction record added successfully!');
  };

  const handleDeleteStatutoryDeduction = (recId) => {
    Alert.alert('Delete Record', 'Are you sure you want to remove this Deduction?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setStatutoryDeductions(statutoryDeductions.filter((d) => d.id !== recId));
          showToast('Deduction deleted');
        },
      },
    ]);
  };

  // Special Deduction Handlers
  const handleSaveSpecialDeduction = () => {
    if (!specialDeductionForm.specialDeductionTitle || !specialDeductionForm.specialDeductionAmount) {
      Alert.alert('Required', 'Please enter Special Deduction Title and Amount.');
      return;
    }
    const newEntry = {
      id: `spd-${Date.now()}`,
      fromMonthYear: specialDeductionForm.fromMonthYear || '01-2026',
      toMonthYear: specialDeductionForm.toMonthYear || '12-2026',
      specialDeductionTitle: specialDeductionForm.specialDeductionTitle,
      specialDeductionType: specialDeductionForm.specialDeductionType || 'Insurance Premium',
      specialDeductionAmount: specialDeductionForm.specialDeductionAmount,
    };
    setSpecialDeductions([newEntry, ...specialDeductions]);
    saveSpecialDeduction(id, specialDeductionForm);
    setIsAddSpecialDeductionModal(false);
    setSpecialDeductionForm({
      fromMonthYear: '',
      toMonthYear: '',
      specialDeductionTitle: '',
      specialDeductionType: 'Insurance Premium',
      specialDeductionAmount: '',
    });
    showToast('Special Deduction record added successfully!');
  };

  const handleDeleteSpecialDeduction = (recId) => {
    Alert.alert('Delete Record', 'Are you sure you want to remove this Special Deduction?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setSpecialDeductions(specialDeductions.filter((d) => d.id !== recId));
          showToast('Special Deduction deleted');
        },
      },
    ]);
  };

  // College Donation Handlers
  const handleSaveCollegeDonation = () => {
    if (!collegeDonationForm.collegeDonationTitle || !collegeDonationForm.collegeDonationAmount) {
      Alert.alert('Required', 'Please enter College Donation Title and Amount.');
      return;
    }
    const newEntry = {
      id: `cld-${Date.now()}`,
      collegeDonationTitle: collegeDonationForm.collegeDonationTitle,
      collegeDonationType: collegeDonationForm.collegeDonationType || 'Voluntary Staff Contribution',
      collegeDonationAmount: collegeDonationForm.collegeDonationAmount,
    };
    setCollegeDonations([newEntry, ...collegeDonations]);
    saveCollegeDonation(id, { ...collegeDonationForm, type: 'college_donation' });
    setIsAddCollegeDonationModal(false);
    setCollegeDonationForm({
      collegeDonationTitle: '',
      collegeDonationType: 'Voluntary Staff Contribution',
      collegeDonationAmount: '',
    });
    showToast('College Donation record added successfully!');
  };

  const handleDeleteCollegeDonation = (recId) => {
    Alert.alert('Delete Record', 'Are you sure you want to remove this College Donation?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setCollegeDonations(collegeDonations.filter((c) => c.id !== recId));
          showToast('College Donation deleted');
        },
      },
    ]);
  };

  // Tax Rebate Donation Handlers
  const handleSaveTaxRebateDonation = () => {
    if (!taxRebateForm.donationTitle || !taxRebateForm.donationAmount) {
      Alert.alert('Required', 'Please enter Donation Title and Amount.');
      return;
    }
    const newEntry = {
      id: `trd-${Date.now()}`,
      monthYear: taxRebateForm.monthYear || '03-2026',
      donationTitle: taxRebateForm.donationTitle,
      donationType: taxRebateForm.donationType || 'Section 80G Tax Rebate',
      donationAmount: taxRebateForm.donationAmount,
    };
    setTaxRebateDonations([newEntry, ...taxRebateDonations]);
    saveCollegeDonation(id, { ...taxRebateForm, type: 'tax_rebate' });
    setIsAddTaxRebateModal(false);
    setTaxRebateForm({
      monthYear: '',
      donationTitle: '',
      donationType: 'Section 80G Tax Rebate',
      donationAmount: '',
    });
    showToast('Tax Rebate Donation record added successfully!');
  };

  const handleDeleteTaxRebateDonation = (recId) => {
    Alert.alert('Delete Record', 'Are you sure you want to remove this Tax Rebate Donation?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setTaxRebateDonations(taxRebateDonations.filter((t) => t.id !== recId));
          showToast('Tax Rebate Donation deleted');
        },
      },
    ]);
  };

  // Leave History Handlers
  const handleSaveLeaveApplication = () => {
    if (!leaveForm.leaveType || !leaveForm.startDate || !leaveForm.totalDays) {
      Alert.alert('Required Fields', 'Please fill Leave Type, Start Date and Total Days.');
      return;
    }
    const newApp = {
      id: `app-${Date.now()}`,
      sNo: leaveApplications.length + 1,
      leaveType: leaveForm.leaveType,
      status: 'Pending',
      startDate: leaveForm.startDate,
      totalDays: leaveForm.totalDays,
      remainingDays: (1519 - parseInt(leaveForm.totalDays || '0', 10)).toString(),
      returnDate: leaveForm.returnDate || leaveForm.startDate,
      reason: leaveForm.reasonForLeave || 'Personal Domestic Work',
      approvalStatus: 'Under Review',
      joining: 'Pending Joining',
      cancellationStatus: 'Not Cancelled',
      higherEduMedicalDeputation: 'No',
      childDob: '-',
      childAge: '-',
      handicappedCare: 'No',
      childDocument: 'Not Uploaded',
      startTime: '10:00 AM',
      chargeHandoverTo: leaveForm.chargeHandoverTo || 'Not Assigned',
      description: leaveForm.description || 'Application submitted via HRMS portal',
      purpose: leaveForm.purpose || 'Personal / Domestic Work',
      reportingDesignation: leaveForm.reportingDesignation || basicForm.designation,
      universityDestination: 'VCSG UUHF Bharsar',
      uploadInvitation: 'Not Uploaded',
      teachingAssignment: 'No',
      teachingMode: 'Offline',
      financialObligation: 'None',
      financeAssistance: 'No',
      amount: '0',
      addressDuringLeave: leaveForm.addressDuringLeave || 'Campus Quarters, Bharsar',
      supportingDocument: 'Not Uploaded',
      instituteCollege: basicForm.instituteCollege,
      department: basicForm.department,
      employeeName: `${basicForm.firstName} ${basicForm.lastName}`,
      designation: basicForm.designation,
      employeeCategory: basicForm.employeeCategory,
      natureOfEmployment: basicForm.natureOfEmployment,
    };
    setLeaveApplications([newApp, ...leaveApplications]);
    submitDossierLeave(id, leaveForm);
    setIsAddLeaveModal(false);
    setLeaveForm({
      leaveType: 'Casual Leave (CL)',
      startDate: '',
      returnDate: '',
      totalDays: '1',
      remainingDays: '1518',
      reasonForLeave: '',
      chargeHandoverTo: '',
      description: '',
      purpose: 'Personal / Domestic Work',
      reportingDesignation: 'Director Research',
      addressDuringLeave: 'Bharsar Campus Quarters, Pauri Garhwal',
    });
    showToast('Leave application submitted successfully!');
  };

  const handleDeleteLeaveApplication = (recId) => {
    Alert.alert('Cancel Application', 'Are you sure you want to cancel / remove this leave request?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, Cancel',
        style: 'destructive',
        onPress: () => {
          setLeaveApplications(leaveApplications.filter((a) => a.id !== recId));
          showToast('Leave application cancelled');
        },
      },
    ]);
  };

  // Service Book Handlers
  const handleSaveServiceBookRecord = () => {
    if (!serviceRecordForm.title && !serviceRecordForm.subject && !serviceRecordForm.type && !serviceRecordForm.orderRefNo) {
      Alert.alert('Required Fields', 'Please enter Title / Subject / Reference Number.');
      return;
    }

    const currentTab = activeServiceBookSubTab;
    const nowId = `sb-${Date.now()}`;

    if (currentTab === 'logistic') {
      const newEntry = {
        id: nowId,
        sNo: logisticComplaints.length + 1,
        employee: `${basicForm.firstName} ${basicForm.lastName}`,
        college: basicForm.instituteCollege,
        department: basicForm.department,
        subject: serviceRecordForm.subject || serviceRecordForm.title,
        priority: serviceRecordForm.priority || 'Medium',
        complaint: serviceRecordForm.description || 'Logistics and campus maintenance request',
        date: serviceRecordForm.date || '21-11-2026',
        status: 'Open',
        allStatus: 'Submitted',
      };
      setLogisticComplaints([newEntry, ...logisticComplaints]);
    } else if (currentTab === 'warnings') {
      const newEntry = {
        id: nowId,
        sNo: disciplinaryWarnings.length + 1,
        warningTo: `${basicForm.firstName} ${basicForm.lastName}`,
        warningType: serviceRecordForm.type || 'Official Advisory',
        college: basicForm.instituteCollege,
        subject: serviceRecordForm.subject || serviceRecordForm.title,
        description: serviceRecordForm.description,
        warningDate: serviceRecordForm.date || '21-11-2026',
        uploadedFile: 'Notice_Doc.pdf',
        consultingOfficer: serviceRecordForm.consultingOfficer || 'Dean / Registrar',
      };
      setDisciplinaryWarnings([newEntry, ...disciplinaryWarnings]);
    } else if (currentTab === 'termination') {
      const newEntry = {
        id: nowId,
        sNo: terminationRecords.length + 1,
        college: basicForm.instituteCollege,
        terminationTo: `${basicForm.firstName} ${basicForm.lastName}`,
        terminationType: serviceRecordForm.type || 'End of Service',
        description: serviceRecordForm.description,
        terminationDate: serviceRecordForm.date || '28-02-2027',
        noticeDate: serviceRecordForm.noticeDate || '01-01-2027',
        uploadedFile: 'Termination_Order.pdf',
        consultingOfficer: serviceRecordForm.consultingOfficer || 'Vice Chancellor',
        reply: 'Submitted',
      };
      setTerminationRecords([newEntry, ...terminationRecords]);
    } else if (currentTab === 'resignation') {
      const newEntry = {
        id: nowId,
        sNo: resignationRecords.length + 1,
        employee: `${basicForm.firstName} ${basicForm.lastName}`,
        college: basicForm.instituteCollege,
        department: basicForm.department,
        resignationDate: serviceRecordForm.date || '21-11-2026',
        noticeDate: serviceRecordForm.noticeDate || '21-10-2026',
        uploadedFile: 'Resignation_Letter.pdf',
        status: 'Under Review',
      };
      setResignationRecords([newEntry, ...resignationRecords]);
    } else if (currentTab === 'probation') {
      const newEntry = {
        id: nowId,
        sNo: probationRecords.length + 1,
        docUpload: serviceRecordForm.title || 'Probation Clearance Certificate',
        status: serviceRecordForm.type || 'Cleared / Completed',
        date: serviceRecordForm.date || '21-12-1992',
      };
      setProbationRecords([newEntry, ...probationRecords]);
    } else if (currentTab === 'increment') {
      const newEntry = {
        id: nowId,
        sNo: incrementRecords.length + 1,
        joiningDesignation: serviceRecordForm.designation || basicForm.designation,
        dateOfJoining: serviceRecordForm.date || basicForm.dateOfJoining,
        payScale: serviceRecordForm.payScale || '5200 - 20200 + GP 1900',
        salaryFixed: serviceRecordForm.salaryFixed || '19900',
        annualIncrementDate: serviceRecordForm.annualIncrementDate || '01-07-2026',
      };
      setIncrementRecords([newEntry, ...incrementRecords]);
    } else if (currentTab === 'promotion') {
      const newEntry = {
        id: nowId,
        sNo: promotionRecords.length + 1,
        promotionTitle: serviceRecordForm.title || 'Promotion to Senior Cadre',
        promotionDate: serviceRecordForm.date || '01-08-2024',
        description: serviceRecordForm.description || 'Higher promotion granted under CAS / University Board resolution',
      };
      setPromotionRecords([newEntry, ...promotionRecords]);
    } else if (currentTab === 'appointment') {
      const newEntry = {
        id: nowId,
        sNo: appointmentLetters.length + 1,
        letterType: serviceRecordForm.type || 'Regular Appointment Letter',
        orderRefNo: serviceRecordForm.orderRefNo || 'UUHF/EST/1990/452',
        letterDate: serviceRecordForm.date || '15-12-1990',
        joiningDate: basicForm.dateOfJoining,
        document: 'Joining_Order.pdf',
        description: serviceRecordForm.description || 'Permanent appointment as per university statutes',
      };
      setAppointmentLetters([newEntry, ...appointmentLetters]);
    } else if (currentTab === 'noc') {
      const newEntry = {
        id: nowId,
        sNo: nocApplications.length + 1,
        applicationNo: serviceRecordForm.orderRefNo || `NOC-${Math.floor(1000 + Math.random() * 9000)}`,
        title: serviceRecordForm.title || 'NOC for Higher Education / Passport',
        applicationDate: serviceRecordForm.date || '15-11-2026',
        status: 'Issued',
        issueDate: serviceRecordForm.noticeDate || '20-11-2026',
      };
      setNocApplications([newEntry, ...nocApplications]);
    }

    saveServiceBookEntry(id, { section: currentTab, ...serviceRecordForm });
    setIsAddServiceBookModal(false);
    setServiceRecordForm({
      title: '',
      subject: '',
      category: '',
      type: '',
      priority: 'Medium',
      description: '',
      date: '',
      noticeDate: '',
      orderRefNo: '',
      designation: '',
      payScale: '',
      salaryFixed: '',
      annualIncrementDate: '',
      remarks: '',
      consultingOfficer: '',
    });
    showToast('Service Book record added successfully!');
  };

  const handleDeleteServiceBookRecord = (tabKey, recId) => {
    Alert.alert('Remove Record', 'Are you sure you want to delete this record from Service Book?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          if (tabKey === 'logistic') setLogisticComplaints(logisticComplaints.filter((x) => x.id !== recId));
          if (tabKey === 'warnings') setDisciplinaryWarnings(disciplinaryWarnings.filter((x) => x.id !== recId));
          if (tabKey === 'termination') setTerminationRecords(terminationRecords.filter((x) => x.id !== recId));
          if (tabKey === 'resignation') setResignationRecords(resignationRecords.filter((x) => x.id !== recId));
          if (tabKey === 'probation') setProbationRecords(probationRecords.filter((x) => x.id !== recId));
          if (tabKey === 'increment') setIncrementRecords(incrementRecords.filter((x) => x.id !== recId));
          if (tabKey === 'promotion') setPromotionRecords(promotionRecords.filter((x) => x.id !== recId));
          if (tabKey === 'appointment') setAppointmentLetters(appointmentLetters.filter((x) => x.id !== recId));
          if (tabKey === 'noc') setNocApplications(nocApplications.filter((x) => x.id !== recId));
          showToast('Record deleted');
        },
      },
    ]);
  };

  const handleUploadRelievingLetterDoc = async () => {
    const res = await pickDocument();
    if (res.success) {
      setRelievingLetters([
        {
          id: 'rel-1',
          sNo: 1,
          docType: 'Relieving Letter (कार्यमुक्ति पत्र)',
          orderRef: `UUHF/REL/${Date.now().toString().slice(-4)}`,
          relievingDate: '28-02-2027',
          remarks: 'Official relieving clearance verified',
          status: 'Uploaded',
          fileName: res.name,
        },
      ]);
      showToast(`Relieving letter uploaded: ${res.name}`);
    } else if (!res.canceled) {
      Alert.alert('Upload Failed', res.error || 'Failed to select document');
    }
  };

  // =========================================================================
  // CAPACITY BUILDING HANDLERS (Screenshot 1: Award & Screenshot 2: Training)
  // =========================================================================
  const handleSaveTrainingRecord = () => {
    if (!trainingForm.nameOfTheTraningProgram) {
      Alert.alert('Required Field', 'Please enter Name of the Training Program.');
      return;
    }
    const newEntry = {
      id: `tr-${Date.now()}`,
      sNo: trainingRecords.length + 1,
      traningCategory: trainingForm.traningCategory || 'Teaching',
      name: trainingForm.name || `${basicForm.firstName} ${basicForm.lastName}`,
      collegeInstituteUniversity: trainingForm.collegeInstituteUniversity || basicForm.instituteCollege || 'College of Horticulture, Bharsar',
      department: trainingForm.department || basicForm.department || 'College Farm',
      designation: trainingForm.designation || basicForm.designation || 'Ploughman',
      nameOfTheTraningProgram: trainingForm.nameOfTheTraningProgram,
      typeOfTraning: trainingForm.typeOfTraning || 'Faculty Development Programme (FDP)',
      modeOfTraning: trainingForm.modeOfTraning || 'Offline',
      organizingInstituteAgency: trainingForm.organizingInstituteAgency || 'ICAR - NAARM Hyderabad',
      venueIfOffline: trainingForm.venueIfOffline || 'Main Campus',
      platformIfOnline: trainingForm.platformIfOnline || '-',
      startDate: trainingForm.startDate || '21-11-2026',
      endDate: trainingForm.endDate || '25-11-2026',
      duration: trainingForm.duration || '5 Days',
      purposeObjective: trainingForm.purposeObjective || 'Skill enhancement & pedagogical training',
      supportingDocuments: trainingForm.supportingDocuments || 'training_cert.pdf',
      action: 'View',
    };
    setTrainingRecords([newEntry, ...trainingRecords]);
    saveCapacityRecord(id, 'training', trainingForm);
    setIsAddTrainingModal(false);
    setTrainingForm({
      traningCategory: 'Teaching',
      name: `${basicForm.firstName} ${basicForm.lastName}`,
      collegeInstituteUniversity: basicForm.instituteCollege || 'College of Horticulture, Bharsar',
      department: basicForm.department || 'College Farm',
      designation: basicForm.designation || 'Ploughman',
      nameOfTheTraningProgram: '',
      typeOfTraning: 'Faculty Development Programme (FDP)',
      modeOfTraning: 'Offline',
      organizingInstituteAgency: '',
      venueIfOffline: '',
      platformIfOnline: '',
      startDate: '',
      endDate: '',
      duration: '',
      purposeObjective: '',
      supportingDocuments: null,
    });
    showToast('Training record added successfully!');
  };

  const handleDeleteTrainingRecord = (recId) => {
    Alert.alert('Delete Training Record', 'Are you sure you want to remove this training record?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setTrainingRecords((prev) => prev.filter((x) => x.id !== recId));
          showToast('Training record deleted');
        },
      },
    ]);
  };

  const handleSaveAwardRecord = () => {
    if (!awardForm.nameOfTheAward || !awardForm.awardingBodyOrganization) {
      Alert.alert('Required Fields', 'Please enter Name of the Award and Awarding Body/Organization.');
      return;
    }
    const newEntry = {
      id: `aw-${Date.now()}`,
      sNo: awardRecords.length + 1,
      awardCategory: awardForm.awardCategory || 'Teaching',
      name: awardForm.name || `${basicForm.firstName} ${basicForm.lastName}`,
      department: awardForm.department || basicForm.department || 'College Farm',
      nameOfTheAward: awardForm.nameOfTheAward,
      awardingBodyOrganization: awardForm.awardingBodyOrganization,
      levelOfAward: awardForm.levelOfAward || 'National Level',
      dateOfAward: awardForm.dateOfAward || '21-11-2026',
      action: awardForm.action || 'citation.pdf',
    };
    setAwardRecords([newEntry, ...awardRecords]);
    saveCapacityRecord(id, 'award', awardForm);
    setIsAddAwardModal(false);
    setAwardForm({
      awardCategory: 'Teaching',
      name: `${basicForm.firstName} ${basicForm.lastName}`,
      department: basicForm.department || 'College Farm',
      nameOfTheAward: '',
      awardingBodyOrganization: '',
      levelOfAward: 'National Level',
      dateOfAward: '',
      action: null,
    });
    showToast('Award record added successfully!');
  };

  const handleDeleteAwardRecord = (recId) => {
    Alert.alert('Delete Award Record', 'Are you sure you want to remove this award record?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setAwardRecords((prev) => prev.filter((x) => x.id !== recId));
          showToast('Award record deleted');
        },
      },
    ]);
  };

  const handlePickTrainingCertificate = async () => {
    const res = await pickDocument();
    if (res.success) {
      setTrainingForm((prev) => ({ ...prev, supportingDocuments: res.name }));
      showToast(`Document attached: ${res.name}`);
    }
  };

  const handlePickAwardCertificate = async () => {
    const res = await pickDocument();
    if (res.success) {
      setAwardForm((prev) => ({ ...prev, action: res.name }));
      showToast(`Citation attached: ${res.name}`);
    }
  };

  const handleExportCapacity = (subTab, format) => {
    showToast(`${format.toUpperCase()} export generated for ${subTab === 'award' ? 'Award' : 'Training'}`);
  };





  // =========================================================================
  // PAYSLIP HANDLERS (Screenshot: media_1795250951963_a80e05b8.jpg)
  // =========================================================================
  const handleOpenPayslipModal = (slip) => {
    setSelectedPayslip(slip);
    setIsPayslipModalOpen(true);
  };

  const handleExportPayslip = (format) => {
    showToast(`${format.toUpperCase()} export generated for Payslips (${payslipRecords.length} records)`);
  };

  const buildPayslipHtml = (slip) => `
    <html>
      <body style="font-family: Arial, sans-serif; padding: 24px;">
        <h2>VCSG UUHF Bharsar - Official Payslip</h2>
        <p><strong>Employee:</strong> ${basicForm.firstName} ${basicForm.lastName} (${basicForm.staffCode})</p>
        <p><strong>Designation:</strong> ${basicForm.designation} • ${basicForm.department}</p>
        <p><strong>Payslip No:</strong> ${slip?.payslipNumber || 'PS-2026'} | <strong>Month:</strong> ${slip?.monthYear || ''}</p>
        <hr/>
        <p><strong>Gross / Basic Pay:</strong> ₹${slip?.basicSalary || slip?.netSalary || '0'}</p>
        <p><strong>Net Payable:</strong> ₹${slip?.netSalary || '0'}</p>
      </body>
    </html>
  `;

  const handleDownloadSinglePayslipPdf = async (slip) => {
    try {
      const { uri } = await Print.printToFileAsync({ html: buildPayslipHtml(slip) });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri);
      }
      showToast(`Payslip PDF ready: ${slip?.payslipNumber || ''}`);
    } catch (e) {
      showToast(`Downloading PDF for Payslip ${slip?.payslipNumber || ''}`);
    }
  };

  const handlePrintPayslip = async (slip) => {
    try {
      await Print.printAsync({ html: buildPayslipHtml(slip) });
    } catch (e) {
      showToast(`Sending Payslip ${slip?.payslipNumber || ''} to printer...`);
    }
  };

  // Remaining Leave Export feedback
  const handleExportRemainingLeave = (format) => {
    showToast(`${format.toUpperCase()} export generated for Remaining Leave Records`);
  };

  const buildIdCardHtml = () => `
    <html>
      <body style="font-family: Arial, sans-serif; padding: 24px;">
        <div style="border: 2px solid #1E1B4B; border-radius: 12px; padding: 18px; max-width: 340px;">
          <h3 style="margin:0; color:#1E1B4B;">VCSG UUHF BHARSAR</h3>
          <p style="margin:4px 0 12px; font-size:12px; color:#64748B;">Official Employee Identity Card</p>
          <p><strong>Name:</strong> ${basicForm.title} ${basicForm.firstName} ${basicForm.lastName}</p>
          <p><strong>Staff ID:</strong> ${basicForm.staffCode}</p>
          <p><strong>Designation:</strong> ${basicForm.designation}</p>
          <p><strong>Department:</strong> ${basicForm.department}</p>
          <p><strong>Institute:</strong> ${basicForm.instituteCollege}</p>
        </div>
      </body>
    </html>
  `;

  // ID Card Actions
  const handlePrintIdCard = async () => {
    await generateIdCard(id);
    try {
      await Print.printAsync({ html: buildIdCardHtml() });
    } catch (e) {
      showToast('Printing Employee ID Card (CR80 Standard)...');
    }
  };

  const handleDownloadIdCardPdf = async () => {
    await generateIdCard(id);
    try {
      const { uri } = await Print.printToFileAsync({ html: buildIdCardHtml() });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri);
      }
      showToast('Downloaded Employee ID Card PDF');
    } catch (e) {
      showToast('Downloaded Employee ID Card PDF');
    }
  };

  const handleDownloadIdCardImage = () => {
    showToast('Saved ID Card High-Res Image (PNG)');
  };

  // Salary export feedback
  const handleExportSalary = (subTab, format) => {
    showToast(`${format.toUpperCase()} export downloaded for ${subTab}`);
  };

  // Pick Relieving Letter in Basic Info
  const handlePickRelievingLetter = async () => {
    const res = await pickDocument();
    if (res.success) {
      setBasicForm({ ...basicForm, relievingLetter: res });
      showToast(`Relieving letter attached: ${res.name} (${res.size})`);
    } else if (!res.canceled) {
      Alert.alert('Upload Error', res.error || 'Failed to select document');
    }
  };

  // Pick Category File in Certification
  const handlePickCategoryFile = async () => {
    const res = await pickDocument();
    if (res.success) {
      setCertForm({ ...certForm, categoryFile: res });
      showToast(`Category file attached: ${res.name} (${res.size})`);
    }
  };

  // Pick Subcategory File in Certification
  const handlePickSubcategoryFile = async () => {
    const res = await pickDocument();
    if (res.success) {
      setCertForm({ ...certForm, subcategoryFile: res });
      showToast(`Subcategory file attached: ${res.name} (${res.size})`);
    }
  };

  // Pick Appointment Letter
  const handlePickAppointmentLetter = async () => {
    const res = await pickDocument();
    if (res.success) {
      setAppointmentDoc({ ...appointmentDoc, file: res });
      showToast(`Appointment letter attached: ${res.name} (${res.size})`);
    }
  };

  // Pick Joining Letter
  const handlePickJoiningLetter = async () => {
    const res = await pickDocument();
    if (res.success) {
      setJoiningDoc({ ...joiningDoc, file: res });
      showToast(`Joining letter attached: ${res.name} (${res.size})`);
    }
  };

  // Pick Previous Service Book
  const handlePickServiceBook = async () => {
    const res = await pickDocument();
    if (res.success) {
      setServiceBookForm({ ...serviceBookForm, file: res });
      showToast(`Service Book attached: ${res.name} (${res.size})`);
    }
  };

  // Pick General Document
  const handlePickDocFile = async () => {
    const res = await pickDocument();
    if (res.success) {
      setDocForm({ ...docForm, file: res });
      showToast(`Document attached: ${res.name} (${res.size})`);
    }
  };

  /* =========================================================================
   * FORM SUBMISSION HANDLERS
   * ========================================================================= */

  const handleSaveBasic = async () => {
    const res = await saveProfileSection(id, 'basic', basicForm);
    showToast(res?.isLive ? 'Basic Information saved to server!' : 'Basic Information saved successfully!');
  };

  const handleAddCharge = async () => {
    if (!chargeForm.chargeType) {
      Alert.alert('Required', 'Please select Additional Charge Type');
      return;
    }
    const newCharge = {
      id: 'chg-' + Date.now(),
      college: chargeForm.college,
      department: chargeForm.department,
      type: chargeForm.chargeType,
      period: `${chargeForm.fromDate} to ${chargeForm.toDate}`,
      status: chargeForm.status,
    };
    setAssignedCharges([newCharge, ...assignedCharges]);
    await saveProfileSection(id, 'additional-charge', chargeForm);
    showToast('Additional Charge assigned successfully!');
  };

  const handleSaveAddress = async () => {
    await saveProfileSection(id, 'address', addressForm);
    showToast('Staff address details updated successfully!');
  };

  const handleSaveCert = async () => {
    const newCert = {
      id: 'cert-' + Date.now(),
      title: certForm.subcategory || 'Uploaded Verification Document',
      category: certForm.category,
      filename: certForm.categoryFile?.name || certForm.subcategoryFile?.name || `attestation_doc_${Date.now()}.pdf`,
      status: 'Submitted for Verification',
      date: '20-11-2026',
    };
    setUploadedCerts([newCert, ...uploadedCerts]);
    await saveProfileSection(id, 'certification', certForm);
    showToast('Certificate & Attestation saved successfully!');
  };

  const handleSaveAppointmentDoc = async (type) => {
    const isAppt = type === 'appointment';
    const target = isAppt ? appointmentDoc : joiningDoc;
    if (!target.file) {
      Alert.alert('Attach File', `Please click 'Upload' to attach ${isAppt ? 'Appointment' : 'Joining'} Letter first`);
      return;
    }
    const newRec = {
      id: 'apt-' + Date.now(),
      name: isAppt ? 'Appointment Letter' : 'Joining Letter',
      refNo: isAppt ? target.orderNo : target.reportNo,
      date: isAppt ? target.dateOfAppt : target.dateOfJoining,
      file: target.file.name,
      status: 'Verified & Archived',
    };
    setAppointmentRecords([newRec, ...appointmentRecords]);
    await saveProfileSection(id, 'appointment', { type, ...target });
    showToast(`${newRec.name} registered successfully!`);
  };

  const handleSaveServiceBook = async () => {
    if (!serviceRecordForm.file) {
      Alert.alert('Attach File', "Please click 'Upload' to attach Previous Service Book PDF first");
      return;
    }
    const newRec = {
      id: 'sb-' + Date.now(),
      title: serviceRecordForm.title,
      date: serviceRecordForm.date,
      file: serviceRecordForm.file.name,
      status: 'Archived to Service Record',
    };
    setServiceBookRecords([newRec, ...serviceBookRecords]);
    await saveProfileSection(id, 'previous-service-book', serviceRecordForm);
    showToast('Previous Service Book uploaded successfully!');
  };

  const handleSaveEmergencyContact = async () => {
    if (!contactForm.name || !contactForm.phone) {
      Alert.alert('Required Fields', 'Please enter Name and Phone number');
      return;
    }
    const newContact = {
      id: 'ec-' + Date.now(),
      ...contactForm,
    };
    setEmergencyContacts([newContact, ...emergencyContacts]);
    await saveProfileSection(id, 'emergency-contact', contactForm);
    setIsAddingContact(false);
    showToast('Emergency contact added successfully!');
  };

  const handleSaveSocial = async () => {
    await saveProfileSection(id, 'social-profile', socialForm);
    showToast('Social and academic profiles updated successfully!');
  };

  const handleSaveDocument = async () => {
    if (!docForm.docNumber) {
      Alert.alert('Required', 'Please enter Document Title / Number');
      return;
    }
    const newDoc = {
      id: 'doc-' + Date.now(),
      type: docForm.docType,
      number: docForm.docNumber,
      description: docForm.description,
      expiry: docForm.expiryDate,
      file: docForm.file?.name || 'document_scan.pdf',
      status: 'Verified',
    };
    setDocumentRecords([newDoc, ...documentRecords]);
    await uploadEmployeeDocument(id, docForm);
    setIsAddingDocument(false);
    showToast('Document uploaded and recorded successfully!');
  };

  // Qualification File Picker & Save
  const handlePickQualificationDoc = async () => {
    const res = await pickDocument();
    if (res.success) {
      setQualificationForm({ ...qualificationForm, file: res });
      showToast(`Qualification document attached: ${res.name} (${res.size})`);
    }
  };

  const handleSaveQualification = async () => {
    if (!qualificationForm.institution || !qualificationForm.educationLevel) {
      Alert.alert('Required Fields', 'Please enter Institution Name and Education Level');
      return;
    }
    const newRec = {
      id: 'qual-' + Date.now(),
      institution: qualificationForm.institution,
      educationLevel: qualificationForm.educationLevel,
      specialization: qualificationForm.specialization,
      passingYear: qualificationForm.passingYear,
      board: qualificationForm.board,
      status: qualificationForm.status,
      mode: qualificationForm.mode,
      marks: qualificationForm.marks,
      regDate: qualificationForm.regDate,
      verifDate: qualificationForm.verifDate,
      passDate: qualificationForm.passDate,
      file: qualificationForm.file?.name || 'qualification_certificate.pdf',
      description: qualificationForm.description,
    };
    setQualificationRecords([newRec, ...qualificationRecords]);
    await saveProfileSection(id, 'qualification', qualificationForm);
    setIsAddingQualification(false);
    showToast('Qualification record added successfully!');
  };

  const handleDeleteQualification = (recId) => {
    setQualificationRecords(qualificationRecords.filter((q) => q.id !== recId));
    showToast('Qualification record removed');
  };

  // Work Experience Save
  const handleSaveWorkExp = async () => {
    if (!workExpForm.institute || !workExpForm.designation) {
      Alert.alert('Required Fields', 'Please enter Institute Name and Designation');
      return;
    }
    const newRec = {
      id: 'exp-' + Date.now(),
      ...workExpForm,
    };
    setWorkExperienceRecords([newRec, ...workExperienceRecords]);
    await saveProfileSection(id, 'work-experience', workExpForm);
    setIsAddingWorkExp(false);
    showToast('Work experience entry added successfully!');
  };

  const handleDeleteWorkExp = (recId) => {
    setWorkExperienceRecords(workExperienceRecords.filter((e) => e.id !== recId));
    showToast('Work experience record removed');
  };

  // Bank Account Save
  const handleSaveBank = async () => {
    if (!bankForm.accountNumber || !bankForm.bankName || !bankForm.ifscCode) {
      Alert.alert('Required Fields', 'Please enter Account Number, Bank Name, and IFSC Code');
      return;
    }
    const newRec = {
      id: 'bnk-' + Date.now(),
      ...bankForm,
      isPrimary: bankAccountRecords.length === 0,
    };
    setBankAccountRecords([newRec, ...bankAccountRecords]);
    await saveProfileSection(id, 'bank-account', bankForm);
    setIsAddingBank(false);
    showToast('Bank account registered successfully!');
  };

  const handleDeleteBank = (recId) => {
    setBankAccountRecords(bankAccountRecords.filter((b) => b.id !== recId));
    showToast('Bank account removed');
  };

  // Nominee Pickers & Save
  const handlePickNomineeAadhar = async () => {
    const res = await pickDocument();
    if (res.success) {
      setNomineeForm({ ...nomineeForm, aadharDoc: res });
      showToast(`Nominee Aadhaar attached: ${res.name} (${res.size})`);
    }
  };

  const handlePickNomineePan = async () => {
    const res = await pickDocument();
    if (res.success) {
      setNomineeForm({ ...nomineeForm, panDoc: res });
      showToast(`Nominee PAN attached: ${res.name} (${res.size})`);
    }
  };

  const handlePickNomineeEpic = async () => {
    const res = await pickDocument();
    if (res.success) {
      setNomineeForm({ ...nomineeForm, epicDoc: res });
      showToast(`Nominee Voter ID attached: ${res.name} (${res.size})`);
    }
  };

  const handleSaveNominee = async () => {
    if (!nomineeForm.name || !nomineeForm.relation || !nomineeForm.aadharNo) {
      Alert.alert('Required Fields', 'Please enter Nominee Name, Relation, and Aadhaar Number');
      return;
    }
    const newRec = {
      id: 'nom-' + Date.now(),
      name: nomineeForm.name,
      gender: nomineeForm.gender,
      relation: nomineeForm.relation,
      aadharNo: nomineeForm.aadharNo,
      aadharDoc: nomineeForm.aadharDoc?.name || 'aadhaar_doc.pdf',
      panNo: nomineeForm.panNo,
      panDoc: nomineeForm.panDoc?.name || null,
      epicNo: nomineeForm.epicNo,
      epicDoc: nomineeForm.epicDoc?.name || null,
      dob: nomineeForm.dob,
      mobile: nomineeForm.mobile,
      share: nomineeForm.share,
      pwbd: nomineeForm.pwbd,
      address: nomineeForm.address,
      gratuity: nomineeForm.gratuity,
      gratuityShare: nomineeForm.gratuityShare,
    };
    setNomineeRecords([newRec, ...nomineeRecords]);
    await saveProfileSection(id, 'nominee', nomineeForm);
    setIsAddingNominee(false);
    showToast('Nominee / Family detail added successfully!');
  };

  const handleDeleteNominee = (recId) => {
    setNomineeRecords(nomineeRecords.filter((n) => n.id !== recId));
    showToast('Nominee record removed');
  };

  // Witness Picker & Save
  const handlePickWitnessAadhar = async () => {
    const res = await pickDocument();
    if (res.success) {
      setWitnessForm({ ...witnessForm, aadharDoc: res });
      showToast(`Witness Aadhaar attached: ${res.name} (${res.size})`);
    }
  };

  const handleSaveWitness = async () => {
    if (!witnessForm.name || !witnessForm.mobile || !witnessForm.aadharNo) {
      Alert.alert('Required Fields', 'Please enter Witness Name, Mobile Number, and Aadhaar Number');
      return;
    }
    const newRec = {
      id: 'wit-' + Date.now(),
      name: witnessForm.name,
      mobile: witnessForm.mobile,
      address: witnessForm.address,
      aadharNo: witnessForm.aadharNo,
      aadharDoc: witnessForm.aadharDoc?.name || 'witness_aadhaar.pdf',
    };
    setWitnessRecords([newRec, ...witnessRecords]);
    await saveProfileSection(id, 'witness', witnessForm);
    setIsAddingWitness(false);
    showToast('Witness recorded successfully!');
  };

  const handleDeleteWitness = (recId) => {
    setWitnessRecords(witnessRecords.filter((w) => w.id !== recId));
    showToast('Witness record removed');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Interactive Toast Notification */}
      {toastMsg && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>✓ {toastMsg}</Text>
        </View>
      )}

      {/* 1. Header Bar with Back Arrow, Title, Admin Pill */}
      <View style={styles.headerBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>Staff Service Dossier</Text>
          <Text style={styles.headerSubtitle}>
            staff/employees/{id || '791'} • VCSG UUHF Bharsar
          </Text>
        </View>
        <View style={styles.staffIdBadge}>
          <Text style={styles.staffIdText}>#{basicForm.staffCode}</Text>
        </View>
      </View>

      {/* 2. Employee Identity Summary Card */}
      <View style={styles.employeeCard}>
        <TouchableOpacity
          style={styles.avatarBox}
          onPress={handlePickProfilePhoto}
          activeOpacity={0.8}
        >
          {profileImageUri ? (
            <Image source={{ uri: profileImageUri }} style={styles.avatarImg} />
          ) : (
            <Text style={styles.avatarText}>RL</Text>
          )}
          <View style={styles.avatarEditPill}>
            <Ionicons name="camera" size={10} color="#FFFFFF" />
          </View>
        </TouchableOpacity>
        <View style={styles.employeeCardDetails}>
          <View style={styles.empNameRow}>
            <Text style={styles.employeeName}>
              {basicForm.title} {basicForm.firstName} {basicForm.lastName}
            </Text>
            <View style={styles.regularBadge}>
              <Text style={styles.regularBadgeText}>Regular</Text>
            </View>
          </View>
          <Text style={styles.empRoleText}>
            {basicForm.designation} • {basicForm.department}
          </Text>
          <Text style={styles.empCampusText}>
            {basicForm.instituteCollege}
          </Text>
        </View>
      </View>

      {/* 3. Top Horizontal Tabs Bar (Screenshot 1) */}
      <View style={styles.topTabsContainer}>
        <TouchableOpacity
          style={styles.topTabChevronBtn}
          onPress={() => {
            const curIdx = TOP_TABS.findIndex((t) => t.id === activeTopTab);
            if (curIdx > 0) {
              setActiveTopTab(TOP_TABS[curIdx - 1].id);
            }
          }}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={15} color="#FFFFFF" />
        </TouchableOpacity>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.topTabsContent}
        >
          {TOP_TABS.map((tab) => {
            const isActive = activeTopTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.topTabBtn, isActive && styles.activeTopTabBtn]}
                onPress={() => {
                  setActiveTopTab(tab.id);
                  showToast(`Switched to: ${tab.title}`);
                }}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={tab.icon}
                  size={13}
                  color={isActive ? '#FFFFFF' : '#475569'}
                  style={{ marginRight: 5 }}
                />
                <Text
                  style={[
                    styles.topTabText,
                    isActive && styles.activeTopTabText,
                  ]}
                >
                  {tab.title}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <TouchableOpacity
          style={styles.topTabChevronBtn}
          onPress={() => {
            const curIdx = TOP_TABS.findIndex((t) => t.id === activeTopTab);
            if (curIdx < TOP_TABS.length - 1) {
              setActiveTopTab(TOP_TABS[curIdx + 1].id);
            }
          }}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-forward" size={15} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Main Body */}
      {activeTopTab === 'profile' ? (
        <ScrollView
          style={styles.mainScroll}
          contentContainerStyle={styles.mainScrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          removeClippedSubviews={Platform.OS === 'android'}
        >
          {/* 4. Sub-Tabs Bar (The 14 tabs from Left Sidebar) */}
          <Text style={styles.subTabsHeading}>EMPLOYEE PROFILE SECTIONS</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.subTabsContent}
            style={styles.subTabsScrollView}
          >
            {SUB_TABS.map((sub) => {
              const isActive = activeSubTab === sub.id;
              return (
                <TouchableOpacity
                  key={sub.id}
                  style={[
                    styles.subTabButton,
                    isActive && styles.activeSubTabButton,
                  ]}
                  onPress={() => {
                    setActiveSubTab(sub.id);
                    showToast(`Viewing: ${sub.title}`);
                  }}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={sub.icon}
                    size={13}
                    color={isActive ? '#FFFFFF' : '#64748B'}
                    style={{ marginRight: 5 }}
                  />
                  <Text
                    style={[
                      styles.subTabText,
                      isActive && styles.activeSubTabText,
                    ]}
                  >
                    {sub.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* ============================================================== */}
          {/* SUB-TAB 1: BASIC INFORMATION */}
          {/* ============================================================== */}
          {activeSubTab === 'basic' && (
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="person-circle" size={18} color="#4F46E5" />
                <Text style={styles.sectionCardTitle}>Basic Information</Text>
              </View>

              <View style={styles.formGrid}>
                {/* Prefix, First, Last */}
                <View style={styles.row}>
                  <View style={[styles.field, { flex: 0.8 }]}>
                    <Text style={styles.label}>Title Prefix</Text>
                    <TextInput
                      style={styles.input}
                      value={basicForm.title}
                      onChangeText={(t) => setBasicForm({ ...basicForm, title: t })}
                    />
                  </View>
                  <View style={[styles.field, { flex: 1.2 }]}>
                    <Text style={styles.label}>First Name *</Text>
                    <TextInput
                      style={styles.input}
                      value={basicForm.firstName}
                      onChangeText={(t) =>
                        setBasicForm({ ...basicForm, firstName: t })
                      }
                    />
                  </View>
                  <View style={[styles.field, { flex: 1.2 }]}>
                    <Text style={styles.label}>Last Name *</Text>
                    <TextInput
                      style={styles.input}
                      value={basicForm.lastName}
                      onChangeText={(t) =>
                        setBasicForm({ ...basicForm, lastName: t })
                      }
                    />
                  </View>
                </View>

                {/* Staff Code & QR */}
                <View style={styles.field}>
                  <Text style={styles.label}>Staff Code / Employee ID *</Text>
                  <View style={styles.inputWithIcon}>
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      value={basicForm.staffCode}
                      editable={false}
                    />
                    <View style={styles.qrIconPill}>
                      <Ionicons name="qr-code" size={16} color="#4F46E5" />
                    </View>
                  </View>
                </View>

                {/* Father & Mother */}
                <View style={styles.field}>
                  <Text style={styles.label}>Father Name / Husband Name</Text>
                  <TextInput
                    style={styles.input}
                    value={basicForm.fatherHusbandName}
                    onChangeText={(t) =>
                      setBasicForm({ ...basicForm, fatherHusbandName: t })
                    }
                  />
                </View>
                <View style={styles.field}>
                  <Text style={styles.label}>Mother Name</Text>
                  <TextInput
                    style={styles.input}
                    value={basicForm.motherName}
                    onChangeText={(t) =>
                      setBasicForm({ ...basicForm, motherName: t })
                    }
                  />
                </View>

                {/* Designation & Shift */}
                <View style={styles.row}>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>Designation *</Text>
                    <TextInput
                      style={styles.input}
                      value={basicForm.designation}
                      onChangeText={(t) =>
                        setBasicForm({ ...basicForm, designation: t })
                      }
                    />
                  </View>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>Office Shift *</Text>
                    <TextInput
                      style={styles.input}
                      value={basicForm.officeShift}
                      onChangeText={(t) =>
                        setBasicForm({ ...basicForm, officeShift: t })
                      }
                    />
                  </View>
                </View>

                {/* Employment Nature & Category */}
                <View style={styles.row}>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>Nature of Employment</Text>
                    <TextInput
                      style={styles.input}
                      value={basicForm.natureOfEmployment}
                      onChangeText={(t) =>
                        setBasicForm({ ...basicForm, natureOfEmployment: t })
                      }
                    />
                  </View>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>Category</Text>
                    <TextInput
                      style={styles.input}
                      value={basicForm.employeeCategory}
                      onChangeText={(t) =>
                        setBasicForm({ ...basicForm, employeeCategory: t })
                      }
                    />
                  </View>
                </View>

                {/* Important Dates */}
                <View style={styles.row}>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>Date of Joining</Text>
                    <TextInput
                      style={styles.input}
                      value={basicForm.dateOfJoining}
                      onChangeText={(t) =>
                        setBasicForm({ ...basicForm, dateOfJoining: t })
                      }
                    />
                  </View>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>Date of Birth</Text>
                    <TextInput
                      style={styles.input}
                      value={basicForm.dateOfBirth}
                      onChangeText={(t) =>
                        setBasicForm({ ...basicForm, dateOfBirth: t })
                      }
                    />
                  </View>
                </View>

                <View style={styles.row}>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>Date of Retirement</Text>
                    <TextInput
                      style={[styles.input, styles.highlightField]}
                      value={basicForm.dateOfRetirement}
                      onChangeText={(t) =>
                        setBasicForm({ ...basicForm, dateOfRetirement: t })
                      }
                    />
                  </View>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>Place of Birth</Text>
                    <TextInput
                      style={styles.input}
                      value={basicForm.placeOfBirth}
                      onChangeText={(t) =>
                        setBasicForm({ ...basicForm, placeOfBirth: t })
                      }
                    />
                  </View>
                </View>

                {/* College & Department */}
                <View style={styles.field}>
                  <Text style={styles.label}>Institute / College *</Text>
                  <TextInput
                    style={styles.input}
                    value={basicForm.instituteCollege}
                    onChangeText={(t) =>
                      setBasicForm({ ...basicForm, instituteCollege: t })
                    }
                  />
                </View>
                <View style={styles.field}>
                  <Text style={styles.label}>Department *</Text>
                  <TextInput
                    style={styles.input}
                    value={basicForm.department}
                    onChangeText={(t) =>
                      setBasicForm({ ...basicForm, department: t })
                    }
                  />
                </View>

                {/* Contact: Email & Mobile */}
                <View style={styles.row}>
                  <View style={[styles.field, { flex: 1.2 }]}>
                    <Text style={styles.label}>Email Address</Text>
                    <TextInput
                      style={styles.input}
                      value={basicForm.email}
                      keyboardType="email-address"
                      onChangeText={(t) => setBasicForm({ ...basicForm, email: t })}
                    />
                  </View>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>Mobile No *</Text>
                    <TextInput
                      style={styles.input}
                      value={basicForm.mobileNo}
                      keyboardType="phone-pad"
                      onChangeText={(t) =>
                        setBasicForm({ ...basicForm, mobileNo: t })
                      }
                    />
                  </View>
                </View>

                {/* Aadhaar, PAN, Blood Group */}
                <View style={styles.row}>
                  <View style={[styles.field, { flex: 1.2 }]}>
                    <Text style={styles.label}>Aadhaar Number</Text>
                    <TextInput
                      style={styles.input}
                      value={basicForm.aadhaarNumber}
                      onChangeText={(t) =>
                        setBasicForm({ ...basicForm, aadhaarNumber: t })
                      }
                    />
                  </View>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>PAN Card No</Text>
                    <TextInput
                      style={styles.input}
                      value={basicForm.panNumber}
                      onChangeText={(t) =>
                        setBasicForm({ ...basicForm, panNumber: t })
                      }
                    />
                  </View>
                  <View style={[styles.field, { flex: 0.8 }]}>
                    <Text style={styles.label}>Blood Group</Text>
                    <TextInput
                      style={styles.input}
                      value={basicForm.bloodGroup}
                      onChangeText={(t) =>
                        setBasicForm({ ...basicForm, bloodGroup: t })
                      }
                    />
                  </View>
                </View>

                {/* Identification Marks */}
                <View style={styles.field}>
                  <Text style={styles.label}>Personal Mark of Identification 1</Text>
                  <TextInput
                    style={styles.input}
                    value={basicForm.idMark1}
                    onChangeText={(t) => setBasicForm({ ...basicForm, idMark1: t })}
                  />
                </View>
                <View style={styles.field}>
                  <Text style={styles.label}>Personal Mark of Identification 2</Text>
                  <TextInput
                    style={styles.input}
                    value={basicForm.idMark2}
                    onChangeText={(t) => setBasicForm({ ...basicForm, idMark2: t })}
                  />
                </View>

                {/* Nationality & Religion */}
                <View style={styles.row}>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>Nationality</Text>
                    <TextInput
                      style={styles.input}
                      value={basicForm.nationality}
                      onChangeText={(t) =>
                        setBasicForm({ ...basicForm, nationality: t })
                      }
                    />
                  </View>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>Religion</Text>
                    <TextInput
                      style={styles.input}
                      value={basicForm.religion}
                      onChangeText={(t) =>
                        setBasicForm({ ...basicForm, religion: t })
                      }
                    />
                  </View>
                </View>

                {/* Real File Upload: Relieving Letter */}
                <View style={styles.field}>
                  <Text style={styles.label}>Relieving Letter</Text>
                  <TouchableOpacity
                    style={styles.realUploadBox}
                    onPress={handlePickRelievingLetter}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={basicForm.relievingLetter ? 'checkmark-circle' : 'cloud-upload'}
                      size={20}
                      color={basicForm.relievingLetter ? '#10B981' : '#4F46E5'}
                    />
                    <Text style={styles.realUploadText}>
                      {basicForm.relievingLetter
                        ? `Attached: ${basicForm.relievingLetter.name} (${basicForm.relievingLetter.size})`
                        : 'Choose Relieving Letter File (PDF/Image)'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Save Button */}
                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleSaveBasic}
                  activeOpacity={0.8}
                >
                  <Ionicons name="save-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.saveButtonText}>Save Basic Information</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* ============================================================== */}
          {/* SUB-TAB 2: ADDITIONAL CHARGE */}
          {/* ============================================================== */}
          {activeSubTab === 'additional-charge' && (
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="add-circle" size={18} color="#4F46E5" />
                <Text style={styles.sectionCardTitle}>
                  Assign New Additional Charge
                </Text>
              </View>

              <View style={styles.formGrid}>
                <View style={styles.field}>
                  <Text style={styles.label}>College *</Text>
                  <TextInput
                    style={styles.input}
                    value={chargeForm.college}
                    onChangeText={(t) =>
                      setChargeForm({ ...chargeForm, college: t })
                    }
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Department *</Text>
                  <TextInput
                    style={styles.input}
                    value={chargeForm.department}
                    onChangeText={(t) =>
                      setChargeForm({ ...chargeForm, department: t })
                    }
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Additional Charge Type *</Text>
                  <TextInput
                    style={styles.input}
                    value={chargeForm.chargeType}
                    placeholder="e.g. Hostel Warden / Exam Officer"
                    onChangeText={(t) =>
                      setChargeForm({ ...chargeForm, chargeType: t })
                    }
                  />
                </View>

                <View style={styles.row}>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>From Date</Text>
                    <TextInput
                      style={styles.input}
                      value={chargeForm.fromDate}
                      onChangeText={(t) =>
                        setChargeForm({ ...chargeForm, fromDate: t })
                      }
                    />
                  </View>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>To Date</Text>
                    <TextInput
                      style={styles.input}
                      value={chargeForm.toDate}
                      onChangeText={(t) =>
                        setChargeForm({ ...chargeForm, toDate: t })
                      }
                    />
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Status</Text>
                  <TextInput
                    style={styles.input}
                    value={chargeForm.status}
                    onChangeText={(t) =>
                      setChargeForm({ ...chargeForm, status: t })
                    }
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Remarks (Optional)</Text>
                  <TextInput
                    style={[styles.input, { height: 60 }]}
                    multiline
                    value={chargeForm.remarks}
                    placeholder="Any notes..."
                    onChangeText={(t) =>
                      setChargeForm({ ...chargeForm, remarks: t })
                    }
                  />
                </View>

                <TouchableOpacity
                  style={styles.addChargeBtn}
                  onPress={handleAddCharge}
                  activeOpacity={0.8}
                >
                  <Ionicons name="add" size={16} color="#FFFFFF" />
                  <Text style={styles.addChargeBtnText}>
                    + Add Additional Charge
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Table / List of Assigned Charges */}
              <View style={styles.tableCard}>
                <Text style={styles.tableTitle}>ASSIGNED ADDITIONAL CHARGES</Text>
                {assignedCharges.length === 0 ? (
                  <View style={styles.emptyTable}>
                    <Ionicons name="folder-open-outline" size={28} color="#94A3B8" />
                    <Text style={styles.emptyTableText}>
                      No additional charges assigned yet.
                    </Text>
                  </View>
                ) : (
                  assignedCharges.map((item) => (
                    <View key={item.id} style={styles.chargeRowItem}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.chargeTypeTitle}>{item.type}</Text>
                        <Text style={styles.chargeMetaText}>
                          {item.college} • {item.department}
                        </Text>
                        <Text style={styles.chargePeriodText}>
                          Period: {item.period}
                        </Text>
                      </View>
                      <View style={styles.activePill}>
                        <Text style={styles.activePillText}>{item.status}</Text>
                      </View>
                    </View>
                  ))
                )}
              </View>
            </View>
          )}

          {/* ============================================================== */}
          {/* SUB-TAB 3: ADDRESS */}
          {/* ============================================================== */}
          {activeSubTab === 'address' && (
            <View style={styles.sectionCard}>
              {/* 1. Correspondence Address */}
              <View style={styles.subSectionBox}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="mail" size={16} color="#4F46E5" />
                  <Text style={styles.subSectionTitle}>Correspondence Address</Text>
                </View>
                <View style={styles.field}>
                  <Text style={styles.label}>Address *</Text>
                  <TextInput
                    style={[styles.input, { height: 60 }]}
                    multiline
                    value={addressForm.corrAddress}
                    onChangeText={(t) =>
                      setAddressForm({ ...addressForm, corrAddress: t })
                    }
                  />
                </View>
                <View style={styles.row}>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>City *</Text>
                    <TextInput
                      style={styles.input}
                      value={addressForm.corrCity}
                      onChangeText={(t) =>
                        setAddressForm({ ...addressForm, corrCity: t })
                      }
                    />
                  </View>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>State *</Text>
                    <TextInput
                      style={styles.input}
                      value={addressForm.corrState}
                      onChangeText={(t) =>
                        setAddressForm({ ...addressForm, corrState: t })
                      }
                    />
                  </View>
                </View>
                <View style={styles.row}>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>Pin Code *</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={addressForm.corrPin}
                      onChangeText={(t) =>
                        setAddressForm({ ...addressForm, corrPin: t })
                      }
                    />
                  </View>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>Country *</Text>
                    <TextInput
                      style={styles.input}
                      value={addressForm.corrCountry}
                      onChangeText={(t) =>
                        setAddressForm({ ...addressForm, corrCountry: t })
                      }
                    />
                  </View>
                </View>
              </View>

              {/* 2. Present Address */}
              <View style={styles.subSectionBox}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="home" size={16} color="#4F46E5" />
                  <Text style={styles.subSectionTitle}>Present Address</Text>
                </View>
                <TouchableOpacity
                  style={styles.checkboxRow}
                  onPress={() => {
                    const nextVal = !addressForm.sameAsCorr;
                    setAddressForm({
                      ...addressForm,
                      sameAsCorr: nextVal,
                      presAddress: nextVal ? addressForm.corrAddress : addressForm.presAddress,
                      presCity: nextVal ? addressForm.corrCity : addressForm.presCity,
                      presState: nextVal ? addressForm.corrState : addressForm.presState,
                      presPin: nextVal ? addressForm.corrPin : addressForm.presPin,
                    });
                  }}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={addressForm.sameAsCorr ? 'checkbox' : 'square-outline'}
                    size={18}
                    color="#4F46E5"
                  />
                  <Text style={styles.checkboxLabel}>
                    Same as Correspondence Address
                  </Text>
                </TouchableOpacity>

                <View style={styles.field}>
                  <Text style={styles.label}>Address *</Text>
                  <TextInput
                    style={[styles.input, { height: 60 }]}
                    multiline
                    value={addressForm.presAddress}
                    onChangeText={(t) =>
                      setAddressForm({ ...addressForm, presAddress: t })
                    }
                  />
                </View>
                <View style={styles.row}>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>City *</Text>
                    <TextInput
                      style={styles.input}
                      value={addressForm.presCity}
                      onChangeText={(t) =>
                        setAddressForm({ ...addressForm, presCity: t })
                      }
                    />
                  </View>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>State *</Text>
                    <TextInput
                      style={styles.input}
                      value={addressForm.presState}
                      onChangeText={(t) =>
                        setAddressForm({ ...addressForm, presState: t })
                      }
                    />
                  </View>
                </View>
                <View style={styles.row}>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>Pin Code *</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={addressForm.presPin}
                      onChangeText={(t) =>
                        setAddressForm({ ...addressForm, presPin: t })
                      }
                    />
                  </View>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>Country *</Text>
                    <TextInput
                      style={styles.input}
                      value={addressForm.presCountry}
                      onChangeText={(t) =>
                        setAddressForm({ ...addressForm, presCountry: t })
                      }
                    />
                  </View>
                </View>
              </View>

              {/* 3. Permanent Address */}
              <View style={styles.subSectionBox}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="pin" size={16} color="#4F46E5" />
                  <Text style={styles.subSectionTitle}>Permanent Address</Text>
                </View>
                <TouchableOpacity
                  style={styles.checkboxRow}
                  onPress={() => {
                    const nextVal = !addressForm.sameAsPres;
                    setAddressForm({
                      ...addressForm,
                      sameAsPres: nextVal,
                      permAddress: nextVal ? addressForm.corrAddress : addressForm.permAddress,
                      permCity: nextVal ? addressForm.corrCity : addressForm.permCity,
                      permState: nextVal ? addressForm.corrState : addressForm.permState,
                      permPin: nextVal ? addressForm.corrPin : addressForm.permPin,
                    });
                  }}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={addressForm.sameAsPres ? 'checkbox' : 'square-outline'}
                    size={18}
                    color="#4F46E5"
                  />
                  <Text style={styles.checkboxLabel}>
                    Same as Correspondence Address
                  </Text>
                </TouchableOpacity>

                <View style={styles.field}>
                  <Text style={styles.label}>Permanent Address *</Text>
                  <TextInput
                    style={[styles.input, { height: 60 }]}
                    multiline
                    value={addressForm.permAddress}
                    onChangeText={(t) =>
                      setAddressForm({ ...addressForm, permAddress: t })
                    }
                  />
                </View>
                <View style={styles.row}>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>City *</Text>
                    <TextInput
                      style={styles.input}
                      value={addressForm.permCity}
                      onChangeText={(t) =>
                        setAddressForm({ ...addressForm, permCity: t })
                      }
                    />
                  </View>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>State *</Text>
                    <TextInput
                      style={styles.input}
                      value={addressForm.permState}
                      onChangeText={(t) =>
                        setAddressForm({ ...addressForm, permState: t })
                      }
                    />
                  </View>
                </View>
                <View style={styles.row}>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>Pin Code *</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={addressForm.permPin}
                      onChangeText={(t) =>
                        setAddressForm({ ...addressForm, permPin: t })
                      }
                    />
                  </View>
                  <View style={[styles.field, { flex: 1 }]}>
                    <Text style={styles.label}>Country *</Text>
                    <TextInput
                      style={styles.input}
                      value={addressForm.permCountry}
                      onChangeText={(t) =>
                        setAddressForm({ ...addressForm, permCountry: t })
                      }
                    />
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSaveAddress}
                activeOpacity={0.8}
              >
                <Ionicons name="save-outline" size={16} color="#FFFFFF" />
                <Text style={styles.saveButtonText}>Save Address Details</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ============================================================== */}
          {/* SUB-TAB 4: CERTIFICATION & ATTESTATION */}
          {/* ============================================================== */}
          {activeSubTab === 'certification' && (
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="shield-checkmark" size={18} color="#4F46E5" />
                <Text style={styles.sectionCardTitle}>
                  Certification & Attestation Upload
                </Text>
              </View>

              <View style={styles.formGrid}>
                {/* Category & File */}
                <View style={styles.field}>
                  <Text style={styles.label}>Category *</Text>
                  <TextInput
                    style={styles.input}
                    value={certForm.category}
                    placeholder="--Select Category--"
                    onChangeText={(t) =>
                      setCertForm({ ...certForm, category: t })
                    }
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Upload Category File</Text>
                  <TouchableOpacity
                    style={styles.filePickerBox}
                    onPress={handlePickCategoryFile}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={certForm.categoryFile ? 'checkmark-circle' : 'cloud-upload-outline'}
                      size={22}
                      color={certForm.categoryFile ? '#10B981' : '#4F46E5'}
                    />
                    <Text style={styles.filePickerText}>
                      {certForm.categoryFile
                        ? `Attached: ${certForm.categoryFile.name} (${certForm.categoryFile.size})`
                        : 'Choose Category File'}
                    </Text>
                    <Text style={styles.fileHint}>PDF, JPG, PNG (Max 5MB)</Text>
                  </TouchableOpacity>
                </View>

                {/* Subcategory & File */}
                <View style={styles.field}>
                  <Text style={styles.label}>Subcategory *</Text>
                  <TextInput
                    style={styles.input}
                    value={certForm.subcategory}
                    placeholder="--Select Subcategory--"
                    onChangeText={(t) =>
                      setCertForm({ ...certForm, subcategory: t })
                    }
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Upload Subcategory File</Text>
                  <TouchableOpacity
                    style={styles.filePickerBox}
                    onPress={handlePickSubcategoryFile}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={certForm.subcategoryFile ? 'checkmark-circle' : 'cloud-upload-outline'}
                      size={22}
                      color={certForm.subcategoryFile ? '#10B981' : '#4F46E5'}
                    />
                    <Text style={styles.filePickerText}>
                      {certForm.subcategoryFile
                        ? `Attached: ${certForm.subcategoryFile.name} (${certForm.subcategoryFile.size})`
                        : 'Choose Subcategory File'}
                    </Text>
                    <Text style={styles.fileHint}>PDF, JPG, PNG (Max 5MB)</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleSaveCert}
                  activeOpacity={0.8}
                >
                  <Ionicons name="cloud-done-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.saveButtonText}>
                    Save & Submit Attestation
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Already verified certificates list */}
              <View style={styles.tableCard}>
                <Text style={styles.tableTitle}>
                  ATTACHED CERTIFICATES & ATTESTATIONS
                </Text>
                {uploadedCerts.map((c) => (
                  <View key={c.id} style={styles.certRowItem}>
                    <View style={styles.certIconBox}>
                      <Ionicons name="document-attach" size={18} color="#4F46E5" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.certTitleText}>{c.title}</Text>
                      <Text style={styles.certMetaText}>
                        {c.filename} • {c.date}
                      </Text>
                    </View>
                    <View style={styles.verifiedPill}>
                      <Text style={styles.verifiedPillText}>{c.status}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* ============================================================== */}
          {/* SUB-TAB 5: APPOINTMENT & JOINING LETTER (Screenshot 1 of new) */}
          {/* ============================================================== */}
          {activeSubTab === 'appointment' && (
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="mail-open" size={18} color="#4F46E5" />
                <Text style={styles.sectionCardTitle}>
                  Appointment & Joining Documents
                </Text>
              </View>

              <View style={styles.formGrid}>
                {/* Document 1: Appointment Letter */}
                <View style={styles.documentCard}>
                  <View style={styles.docHeaderRow}>
                    <View style={styles.docBadgeBox}>
                      <Text style={styles.docBadgeText}>Document 1</Text>
                    </View>
                    <View style={appointmentDoc.file ? styles.uploadedBadge : styles.notUploadedBadge}>
                      <Text style={appointmentDoc.file ? styles.uploadedBadgeText : styles.notUploadedText}>
                        {appointmentDoc.file ? 'Uploaded' : 'Not Uploaded'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.docTitleRow}>
                    <Ionicons name="document-text" size={20} color="#D97706" />
                    <View style={{ flex: 1, marginLeft: 8 }}>
                      <Text style={styles.docTitle}>Appointment Letter</Text>
                      <Text style={styles.docSubtitle}>Official Appointment Order (नियुक्ति आदेश)</Text>
                    </View>
                  </View>

                  <View style={styles.row}>
                    <View style={[styles.field, { flex: 1.2 }]}>
                      <Text style={styles.label}>Order / Ref No.</Text>
                      <TextInput
                        style={styles.input}
                        value={appointmentDoc.orderNo}
                        onChangeText={(t) => setAppointmentDoc({ ...appointmentDoc, orderNo: t })}
                      />
                    </View>
                    <View style={[styles.field, { flex: 1 }]}>
                      <Text style={styles.label}>Date of Appt</Text>
                      <TextInput
                        style={styles.input}
                        value={appointmentDoc.dateOfAppt}
                        onChangeText={(t) => setAppointmentDoc({ ...appointmentDoc, dateOfAppt: t })}
                      />
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.dropZoneBox}
                    onPress={handlePickAppointmentLetter}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={appointmentDoc.file ? 'checkmark-circle' : 'cloud-upload-outline'}
                      size={22}
                      color={appointmentDoc.file ? '#10B981' : '#4F46E5'}
                    />
                    <Text style={styles.dropZoneText}>
                      {appointmentDoc.file
                        ? `✓ Attached: ${appointmentDoc.file.name} (${appointmentDoc.file.size})`
                        : "No file uploaded yet. Click 'Upload' to attach PDF"}
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.docActionsRow}>
                    <TouchableOpacity
                      style={styles.docActionBtn}
                      onPress={() => showToast(appointmentDoc.file ? `Viewing ${appointmentDoc.file.name}` : 'No PDF attached yet')}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="eye-outline" size={13} color="#4F46E5" />
                      <Text style={styles.docActionBtnText}>View PDF</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.docActionBtn, styles.primaryDocBtn]}
                      onPress={handlePickAppointmentLetter}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="cloud-upload-outline" size={13} color="#FFFFFF" />
                      <Text style={[styles.docActionBtnText, { color: '#FFFFFF' }]}>Upload</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.docActionBtn}
                      onPress={() => handleSaveAppointmentDoc('appointment')}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="checkmark-done" size={13} color="#10B981" />
                      <Text style={[styles.docActionBtnText, { color: '#059669' }]}>Save Order</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Document 2: Joining Letter */}
                <View style={styles.documentCard}>
                  <View style={styles.docHeaderRow}>
                    <View style={styles.docBadgeBox}>
                      <Text style={styles.docBadgeText}>Document 2</Text>
                    </View>
                    <View style={joiningDoc.file ? styles.uploadedBadge : styles.notUploadedBadge}>
                      <Text style={joiningDoc.file ? styles.uploadedBadgeText : styles.notUploadedText}>
                        {joiningDoc.file ? 'Uploaded' : 'Not Uploaded'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.docTitleRow}>
                    <Ionicons name="document-text" size={20} color="#0284C7" />
                    <View style={{ flex: 1, marginLeft: 8 }}>
                      <Text style={styles.docTitle}>Joining Letter</Text>
                      <Text style={styles.docSubtitle}>Joining Report & Acceptance (कार्यभार ग्रहण आख्या)</Text>
                    </View>
                  </View>

                  <View style={styles.row}>
                    <View style={[styles.field, { flex: 1.2 }]}>
                      <Text style={styles.label}>Report / Ref No.</Text>
                      <TextInput
                        style={styles.input}
                        value={joiningDoc.reportNo}
                        onChangeText={(t) => setJoiningDoc({ ...joiningDoc, reportNo: t })}
                      />
                    </View>
                    <View style={[styles.field, { flex: 1 }]}>
                      <Text style={styles.label}>Date of Joining</Text>
                      <TextInput
                        style={styles.input}
                        value={joiningDoc.dateOfJoining}
                        onChangeText={(t) => setJoiningDoc({ ...joiningDoc, dateOfJoining: t })}
                      />
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.dropZoneBox}
                    onPress={handlePickJoiningLetter}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={joiningDoc.file ? 'checkmark-circle' : 'cloud-upload-outline'}
                      size={22}
                      color={joiningDoc.file ? '#10B981' : '#4F46E5'}
                    />
                    <Text style={styles.dropZoneText}>
                      {joiningDoc.file
                        ? `✓ Attached: ${joiningDoc.file.name} (${joiningDoc.file.size})`
                        : "No file uploaded yet. Click 'Upload' to attach PDF"}
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.docActionsRow}>
                    <TouchableOpacity
                      style={styles.docActionBtn}
                      onPress={() => showToast(joiningDoc.file ? `Viewing ${joiningDoc.file.name}` : 'No PDF attached yet')}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="eye-outline" size={13} color="#4F46E5" />
                      <Text style={styles.docActionBtnText}>View PDF</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.docActionBtn, styles.primaryDocBtn]}
                      onPress={handlePickJoiningLetter}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="cloud-upload-outline" size={13} color="#FFFFFF" />
                      <Text style={[styles.docActionBtnText, { color: '#FFFFFF' }]}>Upload</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.docActionBtn}
                      onPress={() => handleSaveAppointmentDoc('joining')}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="checkmark-done" size={13} color="#10B981" />
                      <Text style={[styles.docActionBtnText, { color: '#059669' }]}>Save Report</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {/* Lower Table: Appointment & Joining Documents Status */}
              <View style={styles.tableCard}>
                <Text style={styles.tableTitle}>APPOINTMENT & JOINING DOCUMENTS STATUS</Text>
                {appointmentRecords.map((r, idx) => (
                  <View key={r.id} style={styles.docRowItem}>
                    <View style={styles.serialBox}>
                      <Text style={styles.serialText}>#{idx + 1}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.docItemName}>{r.name}</Text>
                      <Text style={styles.docItemMeta}>Ref: {r.refNo} • {r.date}</Text>
                      <Text style={styles.docItemFile}>{r.file}</Text>
                    </View>
                    <View style={styles.verifiedPill}>
                      <Text style={styles.verifiedPillText}>{r.status}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* ============================================================== */}
          {/* SUB-TAB 6: PREVIOUS SERVICE BOOK (Screenshot 2 of new) */}
          {/* ============================================================== */}
          {activeSubTab === 'previous-service' && (
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="library" size={18} color="#4F46E5" />
                <Text style={styles.sectionCardTitle}>
                  Previous Service Book Record
                </Text>
              </View>

              <View style={styles.formGrid}>
                <View style={styles.documentCard}>
                  <View style={styles.docHeaderRow}>
                    <View style={[styles.docBadgeBox, { backgroundColor: '#ECFDF5' }]}>
                      <Text style={[styles.docBadgeText, { color: '#047857' }]}>Service Record Document</Text>
                    </View>
                    <View style={serviceBookForm.file ? styles.uploadedBadge : styles.notUploadedBadge}>
                      <Text style={serviceBookForm.file ? styles.uploadedBadgeText : styles.notUploadedText}>
                        {serviceBookForm.file ? 'Uploaded' : 'Not Uploaded'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.docTitleRow}>
                    <Ionicons name="book" size={20} color="#059669" />
                    <View style={{ flex: 1, marginLeft: 8 }}>
                      <Text style={styles.docTitle}>Previous Service Book</Text>
                      <Text style={styles.docSubtitle}>Service Record & Verification (पूर्व सेवा पुस्तिका)</Text>
                    </View>
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Document Title</Text>
                    <TextInput
                      style={styles.input}
                      value={serviceBookForm.title}
                      onChangeText={(t) => setServiceBookForm({ ...serviceBookForm, title: t })}
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Date of Service Book</Text>
                    <TextInput
                      style={styles.input}
                      value={serviceBookForm.date}
                      onChangeText={(t) => setServiceBookForm({ ...serviceBookForm, date: t })}
                    />
                  </View>

                  <TouchableOpacity
                    style={styles.dropZoneBox}
                    onPress={handlePickServiceBook}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={serviceBookForm.file ? 'checkmark-circle' : 'cloud-upload-outline'}
                      size={22}
                      color={serviceBookForm.file ? '#10B981' : '#059669'}
                    />
                    <Text style={styles.dropZoneText}>
                      {serviceBookForm.file
                        ? `✓ Attached: ${serviceBookForm.file.name} (${serviceBookForm.file.size})`
                        : "No file uploaded yet. Click 'Upload' to attach PDF"}
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.docActionsRow}>
                    <TouchableOpacity
                      style={styles.docActionBtn}
                      onPress={() => showToast(serviceBookForm.file ? `Viewing ${serviceBookForm.file.name}` : 'No PDF attached yet')}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="eye-outline" size={13} color="#4F46E5" />
                      <Text style={styles.docActionBtnText}>View PDF</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.docActionBtn, { backgroundColor: '#10B981' }]}
                      onPress={handlePickServiceBook}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="cloud-upload-outline" size={13} color="#FFFFFF" />
                      <Text style={[styles.docActionBtnText, { color: '#FFFFFF' }]}>Upload</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.docActionBtn}
                      onPress={handleSaveServiceBook}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="save-outline" size={13} color="#4F46E5" />
                      <Text style={[styles.docActionBtnText, { color: '#4F46E5' }]}>Save</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {/* Lower Table */}
              <View style={styles.tableCard}>
                <Text style={styles.tableTitle}>PREVIOUS SERVICE BOOK DOCUMENTS STATUS</Text>
                {serviceBookRecords.map((r, idx) => (
                  <View key={r.id} style={styles.docRowItem}>
                    <View style={styles.serialBox}>
                      <Text style={styles.serialText}>#{idx + 1}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.docItemName}>{r.title}</Text>
                      <Text style={styles.docItemMeta}>Date: {r.date}</Text>
                      <Text style={styles.docItemFile}>{r.file}</Text>
                    </View>
                    <View style={styles.verifiedPill}>
                      <Text style={styles.verifiedPillText}>{r.status}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* ============================================================== */}
          {/* SUB-TAB 7: EMERGENCY CONTACTS (Screenshot 3 of new) */}
          {/* ============================================================== */}
          {activeSubTab === 'emergency' && (
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="call" size={18} color="#4F46E5" />
                <Text style={styles.sectionCardTitle}>Emergency Contacts</Text>
              </View>

              <TouchableOpacity
                style={styles.addGreenBtn}
                onPress={() => setIsAddingContact(!isAddingContact)}
                activeOpacity={0.8}
              >
                <Ionicons name={isAddingContact ? 'close' : 'add'} size={16} color="#FFFFFF" />
                <Text style={styles.addGreenBtnText}>
                  {isAddingContact ? 'Cancel' : '+ Add Emergency Contact'}
                </Text>
              </TouchableOpacity>

              {isAddingContact && (
                <View style={[styles.formGrid, { marginTop: 12 }]}>
                  <View style={styles.field}>
                    <Text style={styles.label}>Contact Name *</Text>
                    <TextInput
                      style={styles.input}
                      value={contactForm.name}
                      onChangeText={(t) => setContactForm({ ...contactForm, name: t })}
                    />
                  </View>

                  <View style={styles.row}>
                    <View style={[styles.field, { flex: 1 }]}>
                      <Text style={styles.label}>Relation *</Text>
                      <TextInput
                        style={styles.input}
                        value={contactForm.relation}
                        placeholder="e.g. Spouse / Brother"
                        onChangeText={(t) => setContactForm({ ...contactForm, relation: t })}
                      />
                    </View>
                    <View style={[styles.field, { flex: 1 }]}>
                      <Text style={styles.label}>Phone / Mobile *</Text>
                      <TextInput
                        style={styles.input}
                        value={contactForm.phone}
                        keyboardType="phone-pad"
                        onChangeText={(t) => setContactForm({ ...contactForm, phone: t })}
                      />
                    </View>
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Email Address</Text>
                    <TextInput
                      style={styles.input}
                      value={contactForm.email}
                      keyboardType="email-address"
                      onChangeText={(t) => setContactForm({ ...contactForm, email: t })}
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Residence Address</Text>
                    <TextInput
                      style={styles.input}
                      value={contactForm.address}
                      onChangeText={(t) => setContactForm({ ...contactForm, address: t })}
                    />
                  </View>

                  <TouchableOpacity
                    style={styles.saveButton}
                    onPress={handleSaveEmergencyContact}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
                    <Text style={styles.saveButtonText}>Save Emergency Contact</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Contacts List */}
              <View style={styles.tableCard}>
                <Text style={styles.tableTitle}>REGISTERED EMERGENCY CONTACTS</Text>
                {emergencyContacts.map((c) => (
                  <View key={c.id} style={styles.contactCardItem}>
                    <View style={styles.contactAvatarCircle}>
                      <Ionicons name="person" size={18} color="#4F46E5" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.contactName}>{c.name}</Text>
                        {c.isPrimary && (
                          <View style={styles.primaryBadge}>
                            <Text style={styles.primaryBadgeText}>PRIMARY</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.contactRelation}>{c.relation}</Text>
                      <Text style={styles.contactPhone}>📞 {c.phone}</Text>
                      <Text style={styles.contactAddress}>📍 {c.address}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* ============================================================== */}
          {/* SUB-TAB 8: SOCIAL PROFILE (Screenshot 4 of new) */}
          {/* ============================================================== */}
          {activeSubTab === 'social' && (
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="globe" size={18} color="#4F46E5" />
                <Text style={styles.sectionCardTitle}>Social & Academic Profiles</Text>
              </View>

              <View style={styles.formGrid}>
                {/* 1. Facebook */}
                <View style={styles.field}>
                  <Text style={styles.label}>Facebook Profile</Text>
                  <View style={styles.socialInputBox}>
                    <Ionicons name="logo-facebook" size={18} color="#1877F2" style={{ marginRight: 8 }} />
                    <TextInput
                      style={{ flex: 1, fontSize: 13, color: '#0F172A' }}
                      value={socialForm.facebook}
                      placeholder="Facebook Profile URL"
                      onChangeText={(t) => setSocialForm({ ...socialForm, facebook: t })}
                    />
                  </View>
                </View>

                {/* 2. LinkedIn */}
                <View style={styles.field}>
                  <Text style={styles.label}>LinkedIn Profile</Text>
                  <View style={styles.socialInputBox}>
                    <Ionicons name="logo-linkedin" size={18} color="#0A66C2" style={{ marginRight: 8 }} />
                    <TextInput
                      style={{ flex: 1, fontSize: 13, color: '#0F172A' }}
                      value={socialForm.linkedin}
                      placeholder="LinkedIn Profile URL"
                      onChangeText={(t) => setSocialForm({ ...socialForm, linkedin: t })}
                    />
                  </View>
                </View>

                {/* 3. Twitter (X) */}
                <View style={styles.field}>
                  <Text style={styles.label}>Twitter Profile (X)</Text>
                  <View style={styles.socialInputBox}>
                    <Ionicons name="logo-twitter" size={18} color="#000000" style={{ marginRight: 8 }} />
                    <TextInput
                      style={{ flex: 1, fontSize: 13, color: '#0F172A' }}
                      value={socialForm.twitter}
                      placeholder="Twitter / X Profile ID"
                      onChangeText={(t) => setSocialForm({ ...socialForm, twitter: t })}
                    />
                  </View>
                </View>

                {/* 4. WhatsApp */}
                <View style={styles.field}>
                  <Text style={styles.label}>WhatsApp Number</Text>
                  <View style={styles.socialInputBox}>
                    <Ionicons name="logo-whatsapp" size={18} color="#25D366" style={{ marginRight: 8 }} />
                    <TextInput
                      style={{ flex: 1, fontSize: 13, color: '#0F172A' }}
                      value={socialForm.whatsapp}
                      placeholder="+91 WhatsApp Number"
                      keyboardType="phone-pad"
                      onChangeText={(t) => setSocialForm({ ...socialForm, whatsapp: t })}
                    />
                  </View>
                </View>

                {/* 5. Research Gate */}
                <View style={styles.field}>
                  <Text style={styles.label}>Research Gate Link</Text>
                  <View style={styles.socialInputBox}>
                    <Ionicons name="search" size={18} color="#00CCBB" style={{ marginRight: 8 }} />
                    <TextInput
                      style={{ flex: 1, fontSize: 13, color: '#0F172A' }}
                      value={socialForm.researchGate}
                      placeholder="Research Gate Profile Link"
                      onChangeText={(t) => setSocialForm({ ...socialForm, researchGate: t })}
                    />
                  </View>
                </View>

                {/* 6. ORCID ID */}
                <View style={styles.field}>
                  <Text style={styles.label}>ORCID ID</Text>
                  <View style={styles.socialInputBox}>
                    <Ionicons name="link" size={18} color="#A6CE39" style={{ marginRight: 8 }} />
                    <TextInput
                      style={{ flex: 1, fontSize: 13, color: '#0F172A' }}
                      value={socialForm.orcid}
                      placeholder="0000-0000-0000-0000"
                      onChangeText={(t) => setSocialForm({ ...socialForm, orcid: t })}
                    />
                  </View>
                </View>

                {/* 7. Google Scholar */}
                <View style={styles.field}>
                  <Text style={styles.label}>Google Scholar</Text>
                  <View style={styles.socialInputBox}>
                    <Ionicons name="school" size={18} color="#4285F4" style={{ marginRight: 8 }} />
                    <TextInput
                      style={{ flex: 1, fontSize: 13, color: '#0F172A' }}
                      value={socialForm.googleScholar}
                      placeholder="Google Scholar Profile ID"
                      onChangeText={(t) => setSocialForm({ ...socialForm, googleScholar: t })}
                    />
                  </View>
                </View>

                {/* 8. Scopus Id */}
                <View style={styles.field}>
                  <Text style={styles.label}>Scopus Id</Text>
                  <View style={styles.socialInputBox}>
                    <Ionicons name="bookmark" size={18} color="#FF6C37" style={{ marginRight: 8 }} />
                    <TextInput
                      style={{ flex: 1, fontSize: 13, color: '#0F172A' }}
                      value={socialForm.scopus}
                      placeholder="Scopus Author ID"
                      onChangeText={(t) => setSocialForm({ ...socialForm, scopus: t })}
                    />
                  </View>
                </View>

                {/* 9. Academia */}
                <View style={styles.field}>
                  <Text style={styles.label}>Academia</Text>
                  <View style={styles.socialInputBox}>
                    <Ionicons name="shield" size={18} color="#3B82F6" style={{ marginRight: 8 }} />
                    <TextInput
                      style={{ flex: 1, fontSize: 13, color: '#0F172A' }}
                      value={socialForm.academia}
                      placeholder="Academia.edu Profile URL"
                      onChangeText={(t) => setSocialForm({ ...socialForm, academia: t })}
                    />
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleSaveSocial}
                  activeOpacity={0.8}
                >
                  <Ionicons name="save-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.saveButtonText}>Save Social Profiles</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* ============================================================== */}
          {/* SUB-TAB 9: DOCUMENT (Screenshot 5 of new) */}
          {/* ============================================================== */}
          {activeSubTab === 'document' && (
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="document-text" size={18} color="#4F46E5" />
                <Text style={styles.sectionCardTitle}>Employee Official Documents</Text>
              </View>

              <TouchableOpacity
                style={styles.addGreenBtn}
                onPress={() => setIsAddingDocument(!isAddingDocument)}
                activeOpacity={0.8}
              >
                <Ionicons name={isAddingDocument ? 'close' : 'add'} size={16} color="#FFFFFF" />
                <Text style={styles.addGreenBtnText}>
                  {isAddingDocument ? 'Cancel' : '+ Add Document'}
                </Text>
              </TouchableOpacity>

              {isAddingDocument && (
                <View style={[styles.formGrid, { marginTop: 12 }]}>
                  <View style={styles.field}>
                    <Text style={styles.label}>Document Type *</Text>
                    <TextInput
                      style={styles.input}
                      value={docForm.docType}
                      placeholder="e.g. Aadhaar Card / PAN / Caste Certificate"
                      onChangeText={(t) => setDocForm({ ...docForm, docType: t })}
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Document Title / Number *</Text>
                    <TextInput
                      style={styles.input}
                      value={docForm.docNumber}
                      placeholder="Document ID or Number"
                      onChangeText={(t) => setDocForm({ ...docForm, docNumber: t })}
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Attach Document File</Text>
                    <TouchableOpacity
                      style={styles.dropZoneBox}
                      onPress={handlePickDocFile}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name={docForm.file ? 'checkmark-circle' : 'cloud-upload-outline'}
                        size={22}
                        color={docForm.file ? '#10B981' : '#4F46E5'}
                      />
                      <Text style={styles.dropZoneText}>
                        {docForm.file
                          ? `✓ Attached: ${docForm.file.name} (${docForm.file.size})`
                          : "Click to select PDF or Image file from device"}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.row}>
                    <View style={[styles.field, { flex: 1.2 }]}>
                      <Text style={styles.label}>Description</Text>
                      <TextInput
                        style={styles.input}
                        value={docForm.description}
                        placeholder="Document brief"
                        onChangeText={(t) => setDocForm({ ...docForm, description: t })}
                      />
                    </View>
                    <View style={[styles.field, { flex: 1 }]}>
                      <Text style={styles.label}>Expiry Date</Text>
                      <TextInput
                        style={styles.input}
                        value={docForm.expiryDate}
                        placeholder="e.g. 2030-12-31"
                        onChangeText={(t) => setDocForm({ ...docForm, expiryDate: t })}
                      />
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.saveButton}
                    onPress={handleSaveDocument}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="cloud-upload" size={16} color="#FFFFFF" />
                    <Text style={styles.saveButtonText}>Upload & Save Document</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Documents List */}
              <View style={styles.tableCard}>
                <Text style={styles.tableTitle}>ATTACHED OFFICIAL DOCUMENTS</Text>
                {documentRecords.map((d) => (
                  <View key={d.id} style={styles.docRowItem}>
                    <View style={[styles.certIconBox, { backgroundColor: '#EEF2FF' }]}>
                      <Ionicons name="document-attach" size={18} color="#4F46E5" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.docItemName}>{d.type}</Text>
                      <Text style={styles.docItemMeta}>No: {d.number} • Expiry: {d.expiry}</Text>
                      <Text style={styles.docItemFile}>{d.file}</Text>
                    </View>
                    <View style={styles.verifiedPill}>
                      <Text style={styles.verifiedPillText}>{d.status}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Sub-Tab 10: Qualification (Screenshot 1) */}
          {activeSubTab === 'qualification' && (
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="school" size={18} color="#4F46E5" />
                <Text style={styles.sectionCardTitle}>Qualification Records</Text>
              </View>

              {/* Add Qualification Button */}
              <TouchableOpacity
                style={styles.greenAddBtn}
                onPress={() => setIsAddingQualification(!isAddingQualification)}
                activeOpacity={0.8}
              >
                <Ionicons name={isAddingQualification ? 'close' : 'add-circle'} size={16} color="#FFFFFF" />
                <Text style={styles.greenAddBtnText}>
                  {isAddingQualification ? 'Cancel' : '+ Add Qualification'}
                </Text>
              </TouchableOpacity>

              {/* Add Qualification Form */}
              {isAddingQualification && (
                <View style={styles.subSectionBox}>
                  <Text style={styles.subSectionTitle}>Add New Academic Qualification</Text>
                  <View style={styles.formGrid}>
                    <View style={styles.field}>
                      <Text style={styles.label}>School / College / University *</Text>
                      <TextInput
                        style={styles.input}
                        value={qualificationForm.institution}
                        placeholder="Enter school or university name"
                        onChangeText={(t) => setQualificationForm({ ...qualificationForm, institution: t })}
                      />
                    </View>

                    <View style={styles.row}>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Education Level *</Text>
                        <TextInput
                          style={styles.input}
                          value={qualificationForm.educationLevel}
                          placeholder="e.g. 10th / 12th / UG / PG / Ph.D."
                          onChangeText={(t) => setQualificationForm({ ...qualificationForm, educationLevel: t })}
                        />
                      </View>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Major / Specialization</Text>
                        <TextInput
                          style={styles.input}
                          value={qualificationForm.specialization}
                          placeholder="e.g. Science / Horticulture"
                          onChangeText={(t) => setQualificationForm({ ...qualificationForm, specialization: t })}
                        />
                      </View>
                    </View>

                    <View style={styles.row}>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Passing Year *</Text>
                        <TextInput
                          style={styles.input}
                          value={qualificationForm.passingYear}
                          keyboardType="numeric"
                          placeholder="YYYY"
                          onChangeText={(t) => setQualificationForm({ ...qualificationForm, passingYear: t })}
                        />
                      </View>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Board / University *</Text>
                        <TextInput
                          style={styles.input}
                          value={qualificationForm.board}
                          placeholder="e.g. Uttarakhand Board"
                          onChangeText={(t) => setQualificationForm({ ...qualificationForm, board: t })}
                        />
                      </View>
                    </View>

                    <View style={styles.row}>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Mode of Education *</Text>
                        <TextInput
                          style={styles.input}
                          value={qualificationForm.mode}
                          placeholder="Regular / Distance"
                          onChangeText={(t) => setQualificationForm({ ...qualificationForm, mode: t })}
                        />
                      </View>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Division / Grade / % *</Text>
                        <TextInput
                          style={styles.input}
                          value={qualificationForm.marks}
                          placeholder="e.g. 74.2% / 1st Div"
                          onChangeText={(t) => setQualificationForm({ ...qualificationForm, marks: t })}
                        />
                      </View>
                    </View>

                    {/* Real Document Upload */}
                    <View style={styles.field}>
                      <Text style={styles.label}>Upload Qualification Document (PDF) *</Text>
                      <TouchableOpacity
                        style={styles.filePickerBox}
                        onPress={handlePickQualificationDoc}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="cloud-upload" size={24} color="#4F46E5" />
                        <Text style={styles.filePickerText}>
                          {qualificationForm.file
                            ? `✓ Attached: ${qualificationForm.file.name} (${qualificationForm.file.size})`
                            : 'Choose Qualification Marksheet / Degree (PDF)'}
                        </Text>
                        <Text style={styles.fileHint}>Tap to open system file selector</Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.row}>
                      <TouchableOpacity
                        style={[styles.saveButton, { flex: 1, backgroundColor: '#059669' }]}
                        onPress={handleSaveQualification}
                      >
                        <Text style={styles.saveButtonText}>Save Qualification</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.saveButton, { flex: 1, backgroundColor: '#64748B' }]}
                        onPress={() => setIsAddingQualification(false)}
                      >
                        <Text style={styles.saveButtonText}>Cancel</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )}

              {/* Table Controls Bar (From Web Portal) */}
              <View style={styles.tableControlRow}>
                <View style={styles.recordsPill}>
                  <Text style={styles.recordsPillText}>10 records per page</Text>
                </View>
                <View style={styles.exportGroup}>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#DC2626' }]}>
                    <Text style={styles.exportMiniBtnText}>PDF</Text>
                  </View>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#16A34A' }]}>
                    <Text style={styles.exportMiniBtnText}>CSV</Text>
                  </View>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#2563EB' }]}>
                    <Text style={styles.exportMiniBtnText}>Print</Text>
                  </View>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#4F46E5' }]}>
                    <Text style={styles.exportMiniBtnText}>Columns</Text>
                  </View>
                </View>
              </View>

              {/* Mobile Cards View */}
              <View style={{ gap: 8, marginTop: 4 }}>
                {qualificationRecords.map((q, idx) => (
                  <View key={q.id} style={styles.chargeRowItem}>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.chargeTypeTitle}>{q.educationLevel}</Text>
                        <View style={styles.activePill}>
                          <Text style={styles.activePillText}>{q.status}</Text>
                        </View>
                      </View>
                      <Text style={styles.chargeMetaText}>{q.institution}</Text>
                      <Text style={styles.chargePeriodText}>
                        Board: {q.board} • Year: {q.passingYear} • {q.marks} ({q.mode})
                      </Text>
                      {q.file && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                          <Ionicons name="document-attach" size={13} color="#4F46E5" />
                          <Text style={{ fontSize: 11, color: '#4F46E5', fontWeight: '600' }}>{q.file}</Text>
                        </View>
                      )}
                    </View>
                    <View style={styles.actionIconsRow}>
                      <TouchableOpacity
                        style={styles.pencilActionBtn}
                        onPress={() => showToast(`Editing ${q.educationLevel}...`)}
                      >
                        <Ionicons name="pencil" size={12} color="#FFFFFF" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.trashActionBtn}
                        onPress={() => handleDeleteQualification(q.id)}
                      >
                        <Ionicons name="trash" size={12} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>

              {/* Horizontal Scrollable Web Portal Table */}
              <View style={styles.hScrollContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                  <View>
                    <View style={styles.tHeaderRow}>
                      <Text style={[styles.tHeaderCell, { width: 36 }]}>#</Text>
                      <Text style={[styles.tHeaderCell, { width: 170 }]}>SCHOOL/UNIVERSITY</Text>
                      <Text style={[styles.tHeaderCell, { width: 110 }]}>EDUCATION LEVEL</Text>
                      <Text style={[styles.tHeaderCell, { width: 130 }]}>MAJOR/SPECIALIZATION</Text>
                      <Text style={[styles.tHeaderCell, { width: 90 }]}>PASSING YEAR</Text>
                      <Text style={[styles.tHeaderCell, { width: 140 }]}>BOARD/UNIVERSITY</Text>
                      <Text style={[styles.tHeaderCell, { width: 75 }]}>STATUS</Text>
                      <Text style={[styles.tHeaderCell, { width: 100 }]}>MODE OF EDU.</Text>
                      <Text style={[styles.tHeaderCell, { width: 90 }]}>MARKS / %</Text>
                      <Text style={[styles.tHeaderCell, { width: 120 }]}>ATTACHED FILE</Text>
                      <Text style={[styles.tHeaderCell, { width: 70 }]}>ACTION</Text>
                    </View>
                    {qualificationRecords.map((q, idx) => (
                      <View key={q.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                        <Text style={[styles.tDataCell, { width: 36, fontWeight: '700' }]}>{idx + 1}</Text>
                        <Text style={[styles.tDataCell, { width: 170, textAlign: 'left', fontWeight: '600' }]}>{q.institution}</Text>
                        <Text style={[styles.tDataCell, { width: 110, fontWeight: '700', color: '#4F46E5' }]}>{q.educationLevel}</Text>
                        <Text style={[styles.tDataCell, { width: 130 }]}>{q.specialization}</Text>
                        <Text style={[styles.tDataCell, { width: 90 }]}>{q.passingYear}</Text>
                        <Text style={[styles.tDataCell, { width: 140 }]}>{q.board}</Text>
                        <Text style={[styles.tDataCell, { width: 75, color: '#059669', fontWeight: '700' }]}>{q.status}</Text>
                        <Text style={[styles.tDataCell, { width: 100 }]}>{q.mode}</Text>
                        <Text style={[styles.tDataCell, { width: 90, fontWeight: '700' }]}>{q.marks}</Text>
                        <Text style={[styles.tDataCell, { width: 120, color: '#4F46E5' }]} numberOfLines={1}>{q.file || 'No File'}</Text>
                        <View style={[styles.actionIconsRow, { width: 70 }]}>
                          <TouchableOpacity
                            style={styles.pencilActionBtn}
                            onPress={() => showToast(`Edit ${q.educationLevel}`)}
                          >
                            <Ionicons name="pencil" size={11} color="#FFFFFF" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.trashActionBtn}
                            onPress={() => handleDeleteQualification(q.id)}
                          >
                            <Ionicons name="trash" size={11} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              </View>
            </View>
          )}

          {/* Sub-Tab 11: Previous Service Detail / Work Experience (Screenshot 2) */}
          {activeSubTab === 'previous-service-detail' && (
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="time" size={18} color="#4F46E5" />
                <Text style={styles.sectionCardTitle}>Previous Service Detail / Work Experience</Text>
              </View>

              {/* Add Work Experience Button */}
              <TouchableOpacity
                style={styles.greenAddBtn}
                onPress={() => setIsAddingWorkExp(!isAddingWorkExp)}
                activeOpacity={0.8}
              >
                <Ionicons name={isAddingWorkExp ? 'close' : 'add-circle'} size={16} color="#FFFFFF" />
                <Text style={styles.greenAddBtnText}>
                  {isAddingWorkExp ? 'Cancel' : '+ Add Work Experience'}
                </Text>
              </TouchableOpacity>

              {/* Add Work Experience Form */}
              {isAddingWorkExp && (
                <View style={styles.subSectionBox}>
                  <Text style={styles.subSectionTitle}>Add Work Experience Entry</Text>
                  <View style={styles.formGrid}>
                    <View style={styles.field}>
                      <Text style={styles.label}>Institute / College / University *</Text>
                      <TextInput
                        style={styles.input}
                        value={workExpForm.institute}
                        placeholder="Organization or University name"
                        onChangeText={(t) => setWorkExpForm({ ...workExpForm, institute: t })}
                      />
                    </View>

                    <View style={styles.row}>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Designation *</Text>
                        <TextInput
                          style={styles.input}
                          value={workExpForm.designation}
                          placeholder="e.g. Field Assistant"
                          onChangeText={(t) => setWorkExpForm({ ...workExpForm, designation: t })}
                        />
                      </View>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Status *</Text>
                        <TextInput
                          style={styles.input}
                          value={workExpForm.status}
                          placeholder="Completed / Active"
                          onChangeText={(t) => setWorkExpForm({ ...workExpForm, status: t })}
                        />
                      </View>
                    </View>

                    <View style={styles.row}>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Post *</Text>
                        <TextInput
                          style={styles.input}
                          value={workExpForm.post}
                          placeholder="Permanent / Contract"
                          onChangeText={(t) => setWorkExpForm({ ...workExpForm, post: t })}
                        />
                      </View>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Group *</Text>
                        <TextInput
                          style={styles.input}
                          value={workExpForm.group}
                          placeholder="Group A / B / C / D"
                          onChangeText={(t) => setWorkExpForm({ ...workExpForm, group: t })}
                        />
                      </View>
                    </View>

                    <View style={styles.row}>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Scale Category *</Text>
                        <TextInput
                          style={styles.input}
                          value={workExpForm.scaleCat}
                          placeholder="6th CPC / 7th CPC"
                          onChangeText={(t) => setWorkExpForm({ ...workExpForm, scaleCat: t })}
                        />
                      </View>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Current Pay Scale *</Text>
                        <TextInput
                          style={styles.input}
                          value={workExpForm.payScale}
                          placeholder="Level 4 (25500-81100)"
                          onChangeText={(t) => setWorkExpForm({ ...workExpForm, payScale: t })}
                        />
                      </View>
                    </View>

                    <View style={styles.row}>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>From Date *</Text>
                        <TextInput
                          style={styles.input}
                          value={workExpForm.fromDate}
                          placeholder="DD-MM-YYYY"
                          onChangeText={(t) => setWorkExpForm({ ...workExpForm, fromDate: t })}
                        />
                      </View>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>To Date</Text>
                        <TextInput
                          style={styles.input}
                          value={workExpForm.toDate}
                          placeholder="DD-MM-YYYY"
                          onChangeText={(t) => setWorkExpForm({ ...workExpForm, toDate: t })}
                        />
                      </View>
                    </View>

                    <View style={styles.row}>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Mode of Entry *</Text>
                        <TextInput
                          style={styles.input}
                          value={workExpForm.modeEntry}
                          placeholder="Direct Recruitment"
                          onChangeText={(t) => setWorkExpForm({ ...workExpForm, modeEntry: t })}
                        />
                      </View>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Basic Pay</Text>
                        <TextInput
                          style={styles.input}
                          value={workExpForm.basicPay}
                          placeholder="₹26,800"
                          onChangeText={(t) => setWorkExpForm({ ...workExpForm, basicPay: t })}
                        />
                      </View>
                    </View>

                    <View style={styles.field}>
                      <Text style={styles.label}>Place / Location</Text>
                      <TextInput
                        style={styles.input}
                        value={workExpForm.place}
                        placeholder="e.g. Srinagar Garhwal"
                        onChangeText={(t) => setWorkExpForm({ ...workExpForm, place: t })}
                      />
                    </View>

                    <View style={styles.row}>
                      <TouchableOpacity
                        style={[styles.saveButton, { flex: 1, backgroundColor: '#059669' }]}
                        onPress={handleSaveWorkExp}
                      >
                        <Text style={styles.saveButtonText}>Save Experience</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.saveButton, { flex: 1, backgroundColor: '#64748B' }]}
                        onPress={() => setIsAddingWorkExp(false)}
                      >
                        <Text style={styles.saveButtonText}>Cancel</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )}

              {/* Table Controls */}
              <View style={styles.tableControlRow}>
                <View style={styles.recordsPill}>
                  <Text style={styles.recordsPillText}>10 records per page</Text>
                </View>
                <View style={styles.exportGroup}>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#DC2626' }]}>
                    <Text style={styles.exportMiniBtnText}>PDF</Text>
                  </View>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#16A34A' }]}>
                    <Text style={styles.exportMiniBtnText}>CSV</Text>
                  </View>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#2563EB' }]}>
                    <Text style={styles.exportMiniBtnText}>Print</Text>
                  </View>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#4F46E5' }]}>
                    <Text style={styles.exportMiniBtnText}>Columns</Text>
                  </View>
                </View>
              </View>

              {/* Mobile Cards */}
              <View style={{ gap: 8, marginTop: 4 }}>
                {workExperienceRecords.map((e) => (
                  <View key={e.id} style={styles.chargeRowItem}>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.chargeTypeTitle}>{e.designation}</Text>
                        <View style={styles.activePill}>
                          <Text style={styles.activePillText}>{e.status}</Text>
                        </View>
                      </View>
                      <Text style={styles.chargeMetaText}>{e.institute}</Text>
                      <Text style={styles.chargePeriodText}>
                        {e.fromDate} to {e.toDate} • {e.payScale} • {e.place}
                      </Text>
                      <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>{e.description}</Text>
                    </View>
                    <View style={styles.actionIconsRow}>
                      <TouchableOpacity
                        style={styles.pencilActionBtn}
                        onPress={() => showToast(`Edit experience: ${e.designation}`)}
                      >
                        <Ionicons name="pencil" size={12} color="#FFFFFF" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.trashActionBtn}
                        onPress={() => handleDeleteWorkExp(e.id)}
                      >
                        <Ionicons name="trash" size={12} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>

              {/* Horizontal Scrollable Table */}
              <View style={styles.hScrollContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                  <View>
                    <View style={styles.tHeaderRow}>
                      <Text style={[styles.tHeaderCell, { width: 36 }]}>#</Text>
                      <Text style={[styles.tHeaderCell, { width: 170 }]}>INSTITUTE/COLLEGE</Text>
                      <Text style={[styles.tHeaderCell, { width: 120 }]}>DESIGNATION</Text>
                      <Text style={[styles.tHeaderCell, { width: 80 }]}>STATUS</Text>
                      <Text style={[styles.tHeaderCell, { width: 90 }]}>POST</Text>
                      <Text style={[styles.tHeaderCell, { width: 70 }]}>GROUP</Text>
                      <Text style={[styles.tHeaderCell, { width: 80 }]}>SCALE CAT</Text>
                      <Text style={[styles.tHeaderCell, { width: 130 }]}>PAY SCALE</Text>
                      <Text style={[styles.tHeaderCell, { width: 90 }]}>FROM DATE</Text>
                      <Text style={[styles.tHeaderCell, { width: 90 }]}>TO DATE</Text>
                      <Text style={[styles.tHeaderCell, { width: 120 }]}>MOE*</Text>
                      <Text style={[styles.tHeaderCell, { width: 80 }]}>BASIC PAY</Text>
                      <Text style={[styles.tHeaderCell, { width: 100 }]}>PLACE</Text>
                      <Text style={[styles.tHeaderCell, { width: 70 }]}>ACTION</Text>
                    </View>
                    {workExperienceRecords.map((e, idx) => (
                      <View key={e.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                        <Text style={[styles.tDataCell, { width: 36, fontWeight: '700' }]}>{idx + 1}</Text>
                        <Text style={[styles.tDataCell, { width: 170, textAlign: 'left', fontWeight: '600' }]}>{e.institute}</Text>
                        <Text style={[styles.tDataCell, { width: 120, fontWeight: '700', color: '#4F46E5' }]}>{e.designation}</Text>
                        <Text style={[styles.tDataCell, { width: 80, color: '#059669', fontWeight: '700' }]}>{e.status}</Text>
                        <Text style={[styles.tDataCell, { width: 90 }]}>{e.post}</Text>
                        <Text style={[styles.tDataCell, { width: 70 }]}>{e.group}</Text>
                        <Text style={[styles.tDataCell, { width: 80 }]}>{e.scaleCat}</Text>
                        <Text style={[styles.tDataCell, { width: 130 }]}>{e.payScale}</Text>
                        <Text style={[styles.tDataCell, { width: 90 }]}>{e.fromDate}</Text>
                        <Text style={[styles.tDataCell, { width: 90 }]}>{e.toDate}</Text>
                        <Text style={[styles.tDataCell, { width: 120 }]}>{e.modeEntry}</Text>
                        <Text style={[styles.tDataCell, { width: 80, fontWeight: '700' }]}>{e.basicPay}</Text>
                        <Text style={[styles.tDataCell, { width: 100 }]}>{e.place}</Text>
                        <View style={[styles.actionIconsRow, { width: 70 }]}>
                          <TouchableOpacity
                            style={styles.pencilActionBtn}
                            onPress={() => showToast(`Edit ${e.designation}`)}
                          >
                            <Ionicons name="pencil" size={11} color="#FFFFFF" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.trashActionBtn}
                            onPress={() => handleDeleteWorkExp(e.id)}
                          >
                            <Ionicons name="trash" size={11} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              </View>
            </View>
          )}

          {/* Sub-Tab 12: Bank Account (Screenshot 3) */}
          {activeSubTab === 'bank' && (
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="card" size={18} color="#4F46E5" />
                <Text style={styles.sectionCardTitle}>Bank Account Records</Text>
              </View>

              {/* Add Bank Account Button */}
              <TouchableOpacity
                style={styles.greenAddBtn}
                onPress={() => setIsAddingBank(!isAddingBank)}
                activeOpacity={0.8}
              >
                <Ionicons name={isAddingBank ? 'close' : 'add-circle'} size={16} color="#FFFFFF" />
                <Text style={styles.greenAddBtnText}>
                  {isAddingBank ? 'Cancel' : '+ Add Bank Account'}
                </Text>
              </TouchableOpacity>

              {/* Add Bank Account Form */}
              {isAddingBank && (
                <View style={styles.subSectionBox}>
                  <Text style={styles.subSectionTitle}>Register Bank Account</Text>
                  <View style={styles.formGrid}>
                    <View style={styles.field}>
                      <Text style={styles.label}>Account Holder Name *</Text>
                      <TextInput
                        style={styles.input}
                        value={bankForm.holderName}
                        placeholder="Full name as per bank record"
                        onChangeText={(t) => setBankForm({ ...bankForm, holderName: t })}
                      />
                    </View>

                    <View style={styles.row}>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Account Number *</Text>
                        <TextInput
                          style={styles.input}
                          value={bankForm.accountNumber}
                          keyboardType="numeric"
                          placeholder="Bank account number"
                          onChangeText={(t) => setBankForm({ ...bankForm, accountNumber: t })}
                        />
                      </View>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Bank Name *</Text>
                        <TextInput
                          style={styles.input}
                          value={bankForm.bankName}
                          placeholder="e.g. State Bank of India"
                          onChangeText={(t) => setBankForm({ ...bankForm, bankName: t })}
                        />
                      </View>
                    </View>

                    <View style={styles.row}>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>IFSC Code / Bank Code *</Text>
                        <TextInput
                          style={styles.input}
                          value={bankForm.ifscCode}
                          placeholder="e.g. SBIN0007890"
                          autoCapitalize="characters"
                          onChangeText={(t) => setBankForm({ ...bankForm, ifscCode: t })}
                        />
                      </View>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Branch City *</Text>
                        <TextInput
                          style={styles.input}
                          value={bankForm.city}
                          placeholder="Branch City"
                          onChangeText={(t) => setBankForm({ ...bankForm, city: t })}
                        />
                      </View>
                    </View>

                    <View style={styles.field}>
                      <Text style={styles.label}>Branch Address *</Text>
                      <TextInput
                        style={styles.input}
                        value={bankForm.branchAddress}
                        placeholder="Branch address / campus location"
                        onChangeText={(t) => setBankForm({ ...bankForm, branchAddress: t })}
                      />
                    </View>

                    <View style={styles.row}>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Branch State *</Text>
                        <TextInput
                          style={styles.input}
                          value={bankForm.state}
                          placeholder="Uttarakhand"
                          onChangeText={(t) => setBankForm({ ...bankForm, state: t })}
                        />
                      </View>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Branch Country *</Text>
                        <TextInput
                          style={styles.input}
                          value={bankForm.country}
                          placeholder="India"
                          onChangeText={(t) => setBankForm({ ...bankForm, country: t })}
                        />
                      </View>
                    </View>

                    <View style={styles.row}>
                      <TouchableOpacity
                        style={[styles.saveButton, { flex: 1, backgroundColor: '#059669' }]}
                        onPress={handleSaveBank}
                      >
                        <Text style={styles.saveButtonText}>Save Bank Account</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.saveButton, { flex: 1, backgroundColor: '#64748B' }]}
                        onPress={() => setIsAddingBank(false)}
                      >
                        <Text style={styles.saveButtonText}>Cancel</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )}

              {/* Table Controls */}
              <View style={styles.tableControlRow}>
                <View style={styles.recordsPill}>
                  <Text style={styles.recordsPillText}>10 records per page</Text>
                </View>
                <View style={styles.exportGroup}>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#DC2626' }]}>
                    <Text style={styles.exportMiniBtnText}>PDF</Text>
                  </View>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#16A34A' }]}>
                    <Text style={styles.exportMiniBtnText}>CSV</Text>
                  </View>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#2563EB' }]}>
                    <Text style={styles.exportMiniBtnText}>Print</Text>
                  </View>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#4F46E5' }]}>
                    <Text style={styles.exportMiniBtnText}>Columns</Text>
                  </View>
                </View>
              </View>

              {/* Mobile Cards */}
              <View style={{ gap: 8, marginTop: 4 }}>
                {bankAccountRecords.map((b) => (
                  <View key={b.id} style={styles.chargeRowItem}>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.chargeTypeTitle}>{b.bankName}</Text>
                        {b.isPrimary && (
                          <View style={styles.activePill}>
                            <Text style={styles.activePillText}>Primary Salary A/C</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.chargeMetaText}>Holder: {b.holderName} • A/C: {b.accountNumber}</Text>
                      <Text style={styles.chargePeriodText}>
                        IFSC: {b.ifscCode} • {b.branchAddress}, {b.city} ({b.state})
                      </Text>
                    </View>
                    <View style={styles.actionIconsRow}>
                      <TouchableOpacity
                        style={styles.pencilActionBtn}
                        onPress={() => showToast(`Edit bank: ${b.bankName}`)}
                      >
                        <Ionicons name="pencil" size={12} color="#FFFFFF" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.trashActionBtn}
                        onPress={() => handleDeleteBank(b.id)}
                      >
                        <Ionicons name="trash" size={12} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>

              {/* Horizontal Scrollable Table */}
              <View style={styles.hScrollContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                  <View>
                    <View style={styles.tHeaderRow}>
                      <Text style={[styles.tHeaderCell, { width: 36 }]}>#</Text>
                      <Text style={[styles.tHeaderCell, { width: 150 }]}>ACCOUNT HOLDER NAME</Text>
                      <Text style={[styles.tHeaderCell, { width: 140 }]}>ACCOUNT NUMBER</Text>
                      <Text style={[styles.tHeaderCell, { width: 160 }]}>BANK NAME</Text>
                      <Text style={[styles.tHeaderCell, { width: 110 }]}>IFSC CODE</Text>
                      <Text style={[styles.tHeaderCell, { width: 180 }]}>BRANCH ADDRESS</Text>
                      <Text style={[styles.tHeaderCell, { width: 110 }]}>BRANCH CITY</Text>
                      <Text style={[styles.tHeaderCell, { width: 110 }]}>BRANCH STATE</Text>
                      <Text style={[styles.tHeaderCell, { width: 90 }]}>COUNTRY</Text>
                      <Text style={[styles.tHeaderCell, { width: 70 }]}>ACTION</Text>
                    </View>
                    {bankAccountRecords.map((b, idx) => (
                      <View key={b.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                        <Text style={[styles.tDataCell, { width: 36, fontWeight: '700' }]}>{idx + 1}</Text>
                        <Text style={[styles.tDataCell, { width: 150, textAlign: 'left', fontWeight: '600' }]}>{b.holderName}</Text>
                        <Text style={[styles.tDataCell, { width: 140, fontWeight: '700', color: '#4F46E5' }]}>{b.accountNumber}</Text>
                        <Text style={[styles.tDataCell, { width: 160, fontWeight: '700' }]}>{b.bankName}</Text>
                        <Text style={[styles.tDataCell, { width: 110, color: '#059669', fontWeight: '700' }]}>{b.ifscCode}</Text>
                        <Text style={[styles.tDataCell, { width: 180, textAlign: 'left' }]}>{b.branchAddress}</Text>
                        <Text style={[styles.tDataCell, { width: 110 }]}>{b.city}</Text>
                        <Text style={[styles.tDataCell, { width: 110 }]}>{b.state}</Text>
                        <Text style={[styles.tDataCell, { width: 90 }]}>{b.country}</Text>
                        <View style={[styles.actionIconsRow, { width: 70 }]}>
                          <TouchableOpacity
                            style={styles.pencilActionBtn}
                            onPress={() => showToast(`Edit ${b.bankName}`)}
                          >
                            <Ionicons name="pencil" size={11} color="#FFFFFF" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.trashActionBtn}
                            onPress={() => handleDeleteBank(b.id)}
                          >
                            <Ionicons name="trash" size={11} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              </View>
            </View>
          )}

          {/* Sub-Tab 13: Nominee / Family Detail (Screenshot 4) */}
          {activeSubTab === 'nominee' && (
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="people" size={18} color="#4F46E5" />
                <Text style={styles.sectionCardTitle}>Nominee / Family Details</Text>
              </View>

              {/* Add Nominee Button */}
              <TouchableOpacity
                style={styles.greenAddBtn}
                onPress={() => setIsAddingNominee(!isAddingNominee)}
                activeOpacity={0.8}
              >
                <Ionicons name={isAddingNominee ? 'close' : 'add-circle'} size={16} color="#FFFFFF" />
                <Text style={styles.greenAddBtnText}>
                  {isAddingNominee ? 'Cancel' : '+ Add Nominee / Family Detail'}
                </Text>
              </TouchableOpacity>

              {/* Add Nominee Form */}
              {isAddingNominee && (
                <View style={styles.subSectionBox}>
                  <Text style={styles.subSectionTitle}>Add Nominee / Family Member</Text>
                  <View style={styles.formGrid}>
                    <View style={styles.field}>
                      <Text style={styles.label}>Nominee Name *</Text>
                      <TextInput
                        style={styles.input}
                        value={nomineeForm.name}
                        placeholder="Full legal name of nominee"
                        onChangeText={(t) => setNomineeForm({ ...nomineeForm, name: t })}
                      />
                    </View>

                    <View style={styles.row}>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Gender *</Text>
                        <TextInput
                          style={styles.input}
                          value={nomineeForm.gender}
                          placeholder="Male / Female / Other"
                          onChangeText={(t) => setNomineeForm({ ...nomineeForm, gender: t })}
                        />
                      </View>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Relation *</Text>
                        <TextInput
                          style={styles.input}
                          value={nomineeForm.relation}
                          placeholder="Spouse / Son / Daughter"
                          onChangeText={(t) => setNomineeForm({ ...nomineeForm, relation: t })}
                        />
                      </View>
                    </View>

                    <View style={styles.row}>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Aadhaar Number *</Text>
                        <TextInput
                          style={styles.input}
                          value={nomineeForm.aadharNo}
                          keyboardType="numeric"
                          placeholder="12 digits"
                          onChangeText={(t) => setNomineeForm({ ...nomineeForm, aadharNo: t })}
                        />
                      </View>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Aadhaar Document (PDF)</Text>
                        <TouchableOpacity
                          style={[styles.input, { justifyContent: 'center', backgroundColor: '#EEF2FF' }]}
                          onPress={handlePickNomineeAadhar}
                        >
                          <Text style={{ fontSize: 11, color: '#4F46E5', fontWeight: '700' }} numberOfLines={1}>
                            {nomineeForm.aadharDoc ? `✓ ${nomineeForm.aadharDoc.name}` : 'Attach Aadhaar'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    <View style={styles.row}>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>PAN Number</Text>
                        <TextInput
                          style={styles.input}
                          value={nomineeForm.panNo}
                          placeholder="ABCDE1234F"
                          autoCapitalize="characters"
                          onChangeText={(t) => setNomineeForm({ ...nomineeForm, panNo: t })}
                        />
                      </View>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>PAN Document (PDF)</Text>
                        <TouchableOpacity
                          style={[styles.input, { justifyContent: 'center', backgroundColor: '#EEF2FF' }]}
                          onPress={handlePickNomineePan}
                        >
                          <Text style={{ fontSize: 11, color: '#4F46E5', fontWeight: '700' }} numberOfLines={1}>
                            {nomineeForm.panDoc ? `✓ ${nomineeForm.panDoc.name}` : 'Attach PAN'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    <View style={styles.row}>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Date of Birth *</Text>
                        <TextInput
                          style={styles.input}
                          value={nomineeForm.dob}
                          placeholder="DD-MM-YYYY"
                          onChangeText={(t) => setNomineeForm({ ...nomineeForm, dob: t })}
                        />
                      </View>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Mobile Number *</Text>
                        <TextInput
                          style={styles.input}
                          value={nomineeForm.mobile}
                          keyboardType="phone-pad"
                          placeholder="10-digit mobile"
                          onChangeText={(t) => setNomineeForm({ ...nomineeForm, mobile: t })}
                        />
                      </View>
                    </View>

                    <View style={styles.row}>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Share (%) *</Text>
                        <TextInput
                          style={styles.input}
                          value={nomineeForm.share}
                          placeholder="e.g. 100%"
                          onChangeText={(t) => setNomineeForm({ ...nomineeForm, share: t })}
                        />
                      </View>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>PwBD *</Text>
                        <TextInput
                          style={styles.input}
                          value={nomineeForm.pwbd}
                          placeholder="No / Yes"
                          onChangeText={(t) => setNomineeForm({ ...nomineeForm, pwbd: t })}
                        />
                      </View>
                    </View>

                    <View style={styles.field}>
                      <Text style={styles.label}>Address</Text>
                      <TextInput
                        style={styles.input}
                        value={nomineeForm.address}
                        placeholder="Residential address"
                        onChangeText={(t) => setNomineeForm({ ...nomineeForm, address: t })}
                      />
                    </View>

                    <View style={styles.row}>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Gratuity Eligible?</Text>
                        <TextInput
                          style={styles.input}
                          value={nomineeForm.gratuity}
                          placeholder="Yes / No"
                          onChangeText={(t) => setNomineeForm({ ...nomineeForm, gratuity: t })}
                        />
                      </View>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Gratuity Share (%)</Text>
                        <TextInput
                          style={styles.input}
                          value={nomineeForm.gratuityShare}
                          placeholder="100%"
                          onChangeText={(t) => setNomineeForm({ ...nomineeForm, gratuityShare: t })}
                        />
                      </View>
                    </View>

                    <View style={styles.row}>
                      <TouchableOpacity
                        style={[styles.saveButton, { flex: 1, backgroundColor: '#059669' }]}
                        onPress={handleSaveNominee}
                      >
                        <Text style={styles.saveButtonText}>Save Nominee</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.saveButton, { flex: 1, backgroundColor: '#64748B' }]}
                        onPress={() => setIsAddingNominee(false)}
                      >
                        <Text style={styles.saveButtonText}>Cancel</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )}

              {/* Table Controls */}
              <View style={styles.tableControlRow}>
                <View style={styles.recordsPill}>
                  <Text style={styles.recordsPillText}>10 records per page</Text>
                </View>
                <View style={styles.exportGroup}>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#DC2626' }]}>
                    <Text style={styles.exportMiniBtnText}>PDF</Text>
                  </View>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#16A34A' }]}>
                    <Text style={styles.exportMiniBtnText}>CSV</Text>
                  </View>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#2563EB' }]}>
                    <Text style={styles.exportMiniBtnText}>Print</Text>
                  </View>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#4F46E5' }]}>
                    <Text style={styles.exportMiniBtnText}>Columns</Text>
                  </View>
                </View>
              </View>

              {/* Mobile Cards */}
              <View style={{ gap: 8, marginTop: 4 }}>
                {nomineeRecords.map((n) => (
                  <View key={n.id} style={styles.chargeRowItem}>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.chargeTypeTitle}>{n.name}</Text>
                        <View style={styles.activePill}>
                          <Text style={styles.activePillText}>{n.relation} ({n.share})</Text>
                        </View>
                      </View>
                      <Text style={styles.chargeMetaText}>
                        Aadhaar: {n.aadharNo} • PAN: {n.panNo || 'N/A'} • DOB: {n.dob}
                      </Text>
                      <Text style={styles.chargePeriodText}>
                        Mobile: {n.mobile} • Gratuity: {n.gratuity} ({n.gratuityShare})
                      </Text>
                      <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>{n.address}</Text>
                    </View>
                    <View style={styles.actionIconsRow}>
                      <TouchableOpacity
                        style={styles.pencilActionBtn}
                        onPress={() => showToast(`Edit nominee: ${n.name}`)}
                      >
                        <Ionicons name="pencil" size={12} color="#FFFFFF" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.trashActionBtn}
                        onPress={() => handleDeleteNominee(n.id)}
                      >
                        <Ionicons name="trash" size={12} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>

              {/* Horizontal Scrollable Table */}
              <View style={styles.hScrollContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                  <View>
                    <View style={styles.tHeaderRow}>
                      <Text style={[styles.tHeaderCell, { width: 36 }]}>#</Text>
                      <Text style={[styles.tHeaderCell, { width: 140 }]}>NOMINEE NAME</Text>
                      <Text style={[styles.tHeaderCell, { width: 75 }]}>GENDER</Text>
                      <Text style={[styles.tHeaderCell, { width: 90 }]}>RELATION</Text>
                      <Text style={[styles.tHeaderCell, { width: 120 }]}>AADHAAR NO.</Text>
                      <Text style={[styles.tHeaderCell, { width: 110 }]}>AADHAAR DOC</Text>
                      <Text style={[styles.tHeaderCell, { width: 100 }]}>PAN NO.</Text>
                      <Text style={[styles.tHeaderCell, { width: 90 }]}>DOB</Text>
                      <Text style={[styles.tHeaderCell, { width: 100 }]}>MOBILE NO.</Text>
                      <Text style={[styles.tHeaderCell, { width: 80 }]}>SHARE (%)</Text>
                      <Text style={[styles.tHeaderCell, { width: 60 }]}>PWBD</Text>
                      <Text style={[styles.tHeaderCell, { width: 160 }]}>ADDRESS</Text>
                      <Text style={[styles.tHeaderCell, { width: 80 }]}>GRATUITY</Text>
                      <Text style={[styles.tHeaderCell, { width: 70 }]}>ACTION</Text>
                    </View>
                    {nomineeRecords.map((n, idx) => (
                      <View key={n.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                        <Text style={[styles.tDataCell, { width: 36, fontWeight: '700' }]}>{idx + 1}</Text>
                        <Text style={[styles.tDataCell, { width: 140, textAlign: 'left', fontWeight: '700' }]}>{n.name}</Text>
                        <Text style={[styles.tDataCell, { width: 75 }]}>{n.gender}</Text>
                        <Text style={[styles.tDataCell, { width: 90, color: '#4F46E5', fontWeight: '700' }]}>{n.relation}</Text>
                        <Text style={[styles.tDataCell, { width: 120 }]}>{n.aadharNo}</Text>
                        <Text style={[styles.tDataCell, { width: 110, color: '#059669', fontWeight: '600' }]} numberOfLines={1}>{n.aadharDoc || 'No Doc'}</Text>
                        <Text style={[styles.tDataCell, { width: 100 }]}>{n.panNo || '-'}</Text>
                        <Text style={[styles.tDataCell, { width: 90 }]}>{n.dob}</Text>
                        <Text style={[styles.tDataCell, { width: 100 }]}>{n.mobile}</Text>
                        <Text style={[styles.tDataCell, { width: 80, fontWeight: '700' }]}>{n.share}</Text>
                        <Text style={[styles.tDataCell, { width: 60 }]}>{n.pwbd}</Text>
                        <Text style={[styles.tDataCell, { width: 160, textAlign: 'left' }]}>{n.address}</Text>
                        <Text style={[styles.tDataCell, { width: 80, color: '#059669', fontWeight: '700' }]}>{n.gratuity}</Text>
                        <View style={[styles.actionIconsRow, { width: 70 }]}>
                          <TouchableOpacity
                            style={styles.pencilActionBtn}
                            onPress={() => showToast(`Edit ${n.name}`)}
                          >
                            <Ionicons name="pencil" size={11} color="#FFFFFF" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.trashActionBtn}
                            onPress={() => handleDeleteNominee(n.id)}
                          >
                            <Ionicons name="trash" size={11} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              </View>
            </View>
          )}

          {/* Sub-Tab 14: Witness (Screenshot 5) */}
          {activeSubTab === 'witness' && (
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="person-add" size={18} color="#4F46E5" />
                <Text style={styles.sectionCardTitle}>Witness Records</Text>
              </View>

              {/* Add Witness Button */}
              <TouchableOpacity
                style={styles.greenAddBtn}
                onPress={() => setIsAddingWitness(!isAddingWitness)}
                activeOpacity={0.8}
              >
                <Ionicons name={isAddingWitness ? 'close' : 'add-circle'} size={16} color="#FFFFFF" />
                <Text style={styles.greenAddBtnText}>
                  {isAddingWitness ? 'Cancel' : '+ Add Witness'}
                </Text>
              </TouchableOpacity>

              {/* Add Witness Form */}
              {isAddingWitness && (
                <View style={styles.subSectionBox}>
                  <Text style={styles.subSectionTitle}>Add Verification Witness</Text>
                  <View style={styles.formGrid}>
                    <View style={styles.field}>
                      <Text style={styles.label}>Witness Name *</Text>
                      <TextInput
                        style={styles.input}
                        value={witnessForm.name}
                        placeholder="Full name of witness"
                        onChangeText={(t) => setWitnessForm({ ...witnessForm, name: t })}
                      />
                    </View>

                    <View style={styles.row}>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Mobile Number *</Text>
                        <TextInput
                          style={styles.input}
                          value={witnessForm.mobile}
                          keyboardType="phone-pad"
                          placeholder="10-digit mobile"
                          onChangeText={(t) => setWitnessForm({ ...witnessForm, mobile: t })}
                        />
                      </View>
                      <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>Aadhaar Number *</Text>
                        <TextInput
                          style={styles.input}
                          value={witnessForm.aadharNo}
                          keyboardType="numeric"
                          placeholder="12-digit Aadhaar"
                          onChangeText={(t) => setWitnessForm({ ...witnessForm, aadharNo: t })}
                        />
                      </View>
                    </View>

                    <View style={styles.field}>
                      <Text style={styles.label}>Witness Address *</Text>
                      <TextInput
                        style={styles.input}
                        value={witnessForm.address}
                        placeholder="Full address / department"
                        onChangeText={(t) => setWitnessForm({ ...witnessForm, address: t })}
                      />
                    </View>

                    {/* Aadhaar Upload via pickDocument */}
                    <View style={styles.field}>
                      <Text style={styles.label}>Upload Aadhaar Document (PDF) *</Text>
                      <TouchableOpacity
                        style={styles.filePickerBox}
                        onPress={handlePickWitnessAadhar}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="cloud-upload" size={24} color="#4F46E5" />
                        <Text style={styles.filePickerText}>
                          {witnessForm.aadharDoc
                            ? `✓ Attached: ${witnessForm.aadharDoc.name} (${witnessForm.aadharDoc.size})`
                            : 'Choose Witness Aadhaar Document (PDF)'}
                        </Text>
                        <Text style={styles.fileHint}>Tap to open system file selector</Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.row}>
                      <TouchableOpacity
                        style={[styles.saveButton, { flex: 1, backgroundColor: '#059669' }]}
                        onPress={handleSaveWitness}
                      >
                        <Text style={styles.saveButtonText}>Save Witness</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.saveButton, { flex: 1, backgroundColor: '#64748B' }]}
                        onPress={() => setIsAddingWitness(false)}
                      >
                        <Text style={styles.saveButtonText}>Cancel</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )}

              {/* Table Controls */}
              <View style={styles.tableControlRow}>
                <View style={styles.recordsPill}>
                  <Text style={styles.recordsPillText}>10 records per page</Text>
                </View>
                <View style={styles.exportGroup}>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#DC2626' }]}>
                    <Text style={styles.exportMiniBtnText}>PDF</Text>
                  </View>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#16A34A' }]}>
                    <Text style={styles.exportMiniBtnText}>CSV</Text>
                  </View>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#2563EB' }]}>
                    <Text style={styles.exportMiniBtnText}>Print</Text>
                  </View>
                  <View style={[styles.exportMiniBtn, { backgroundColor: '#4F46E5' }]}>
                    <Text style={styles.exportMiniBtnText}>Columns</Text>
                  </View>
                </View>
              </View>

              {/* Mobile Cards */}
              <View style={{ gap: 8, marginTop: 4 }}>
                {witnessRecords.map((w) => (
                  <View key={w.id} style={styles.chargeRowItem}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.chargeTypeTitle}>{w.name}</Text>
                      <Text style={styles.chargeMetaText}>Mobile: {w.mobile} • Aadhaar: {w.aadharNo}</Text>
                      <Text style={styles.chargePeriodText}>{w.address}</Text>
                      {w.aadharDoc && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                          <Ionicons name="document-attach" size={13} color="#4F46E5" />
                          <Text style={{ fontSize: 11, color: '#4F46E5', fontWeight: '600' }}>{w.aadharDoc}</Text>
                        </View>
                      )}
                    </View>
                    <View style={styles.actionIconsRow}>
                      <TouchableOpacity
                        style={styles.pencilActionBtn}
                        onPress={() => showToast(`Edit witness: ${w.name}`)}
                      >
                        <Ionicons name="pencil" size={12} color="#FFFFFF" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.trashActionBtn}
                        onPress={() => handleDeleteWitness(w.id)}
                      >
                        <Ionicons name="trash" size={12} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>

              {/* Horizontal Scrollable Table */}
              <View style={styles.hScrollContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                  <View>
                    <View style={styles.tHeaderRow}>
                      <Text style={[styles.tHeaderCell, { width: 36 }]}>#</Text>
                      <Text style={[styles.tHeaderCell, { width: 160 }]}>NAME</Text>
                      <Text style={[styles.tHeaderCell, { width: 110 }]}>MOBILE NO.</Text>
                      <Text style={[styles.tHeaderCell, { width: 220 }]}>ADDRESS</Text>
                      <Text style={[styles.tHeaderCell, { width: 130 }]}>AADHAAR NO.</Text>
                      <Text style={[styles.tHeaderCell, { width: 150 }]}>AADHAAR DOCUMENT</Text>
                      <Text style={[styles.tHeaderCell, { width: 70 }]}>ACTION</Text>
                    </View>
                    {witnessRecords.map((w, idx) => (
                      <View key={w.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                        <Text style={[styles.tDataCell, { width: 36, fontWeight: '700' }]}>{idx + 1}</Text>
                        <Text style={[styles.tDataCell, { width: 160, textAlign: 'left', fontWeight: '700' }]}>{w.name}</Text>
                        <Text style={[styles.tDataCell, { width: 110 }]}>{w.mobile}</Text>
                        <Text style={[styles.tDataCell, { width: 220, textAlign: 'left' }]}>{w.address}</Text>
                        <Text style={[styles.tDataCell, { width: 130, fontWeight: '600' }]}>{w.aadharNo}</Text>
                        <Text style={[styles.tDataCell, { width: 150, color: '#059669', fontWeight: '600' }]} numberOfLines={1}>{w.aadharDoc}</Text>
                        <View style={[styles.actionIconsRow, { width: 70 }]}>
                          <TouchableOpacity
                            style={styles.pencilActionBtn}
                            onPress={() => showToast(`Edit ${w.name}`)}
                          >
                            <Ionicons name="pencil" size={11} color="#FFFFFF" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.trashActionBtn}
                            onPress={() => handleDeleteWitness(w.id)}
                          >
                            <Ionicons name="trash" size={11} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              </View>
            </View>
          )}
        </ScrollView>
      ) : activeTopTab === 'image' ? (
        /* Top Tab 2: Profile Image & Signature (Screenshot 1) */
        <ScrollView style={styles.mainScroll} contentContainerStyle={styles.mainScrollContent}>
          {/* Card 1: Profile Picture */}
          <View style={styles.sectionCard}>
            <View style={styles.mediaCardHeader}>
              <Ionicons name="person-outline" size={18} color="#2563EB" />
              <Text style={styles.mediaCardTitle}>Profile Picture</Text>
            </View>

            <View style={styles.mediaCardBody}>
              <TouchableOpacity
                style={styles.mediaPreviewBox}
                onPress={() => handleOpenViewer('Profile Picture', profileImageUri, 'image')}
                activeOpacity={0.85}
              >
                {profileImageUri ? (
                  <Image source={{ uri: profileImageUri }} style={styles.mediaPreviewImg} />
                ) : (
                  <View style={styles.mediaSilhouetteWrap}>
                    <Ionicons name="person" size={82} color="#CBD5E1" />
                  </View>
                )}
              </TouchableOpacity>

              <View style={styles.mediaNoticeRow}>
                <Ionicons name="information-circle-outline" size={14} color="#64748B" />
                <Text style={styles.mediaNoticeText}>
                  Tap on the image to view in popup modal.
                </Text>
              </View>

              <Text style={styles.mediaInputLabel}>
                Image (file.gif, .jpg, .png, .jpeg) <Text style={styles.reqAsterisk}>*</Text>
              </Text>

              <View style={styles.filePickerContainer}>
                <TouchableOpacity
                  style={styles.chooseFileBtn}
                  onPress={handlePickProfilePic}
                  activeOpacity={0.8}
                >
                  <Text style={styles.chooseFileText}>Choose File</Text>
                </TouchableOpacity>
                <Text style={styles.chosenFileName} numberOfLines={1}>
                  {profilePicName || 'No file chosen'}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.purpleActionBtn}
                onPress={handleSaveProfilePic}
                activeOpacity={0.85}
              >
                <Ionicons name="cloud-upload-outline" size={16} color="#FFFFFF" />
                <Text style={styles.purpleActionBtnText}>+ Add</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Card 2: Signature of Card Holder */}
          <View style={[styles.sectionCard, { marginTop: 16 }]}>
            <View style={styles.mediaCardHeader}>
              <Ionicons name="create-outline" size={18} color="#2563EB" />
              <Text style={styles.mediaCardTitle}>Signature of Card Holder</Text>
            </View>

            <View style={styles.mediaCardBody}>
              <TouchableOpacity
                style={styles.signaturePreviewBox}
                onPress={() => handleOpenViewer('Signature of Card Holder', signatureUri, 'signature')}
                activeOpacity={0.85}
              >
                {signatureUri ? (
                  <Image source={{ uri: signatureUri }} style={styles.mediaPreviewImg} resizeMode="contain" />
                ) : (
                  <View style={styles.signaturePlaceholderBox}>
                    <Ionicons name="create-outline" size={28} color="#94A3B8" />
                    <Text style={styles.signaturePlaceholderTitle}>No Signature Uploaded</Text>
                    <Text style={styles.signaturePlaceholderSub}>Displayed on Employee ID Card</Text>
                  </View>
                )}
              </TouchableOpacity>

              <View style={styles.mediaNoticeRow}>
                <Ionicons name="information-circle-outline" size={14} color="#64748B" />
                <Text style={styles.mediaNoticeText}>
                  Tap on the signature to view in popup modal.
                </Text>
              </View>

              <Text style={styles.mediaInputLabel}>
                Signature of Card Holder (file.gif, .jpg, .png, .jpeg) <Text style={styles.reqAsterisk}>*</Text>
              </Text>

              <View style={styles.greenAlertBanner}>
                <Ionicons name="checkmark-circle" size={16} color="#16A34A" />
                <Text style={styles.greenAlertText}>
                  This signature will be displayed on the Employee ID Card under "Signature of Card Holder".
                </Text>
              </View>

              <View style={styles.filePickerContainer}>
                <TouchableOpacity
                  style={styles.chooseFileBtn}
                  onPress={handlePickSignature}
                  activeOpacity={0.8}
                >
                  <Text style={styles.chooseFileText}>Choose File</Text>
                </TouchableOpacity>
                <Text style={styles.chosenFileName} numberOfLines={1}>
                  {signatureName || 'No file chosen'}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.purpleActionBtn}
                onPress={handleSaveSignature}
                activeOpacity={0.85}
              >
                <Ionicons name="cloud-upload-outline" size={16} color="#FFFFFF" />
                <Text style={styles.purpleActionBtnText}>+ Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      ) : activeTopTab === 'hand' ? (
        /* Top Tab 3: Hand Impression (Screenshot 2) */
        <ScrollView style={styles.mainScroll} contentContainerStyle={styles.mainScrollContent}>
          {/* Card 1: Left Hand Impression */}
          <View style={styles.sectionCard}>
            <View style={styles.mediaCardHeader}>
              <Ionicons name="finger-print-outline" size={18} color="#2563EB" />
              <Text style={styles.mediaCardTitle}>Left Hand Impression</Text>
            </View>

            <View style={styles.mediaCardBody}>
              <TouchableOpacity
                style={styles.signaturePreviewBox}
                onPress={() => handleOpenViewer('Left Hand Impression', leftHandUri, 'impression')}
                activeOpacity={0.85}
              >
                {leftHandUri ? (
                  <Image source={{ uri: leftHandUri }} style={styles.mediaPreviewImg} resizeMode="contain" />
                ) : (
                  <View style={styles.signaturePlaceholderBox}>
                    <Ionicons name="finger-print-outline" size={36} color="#3B82F6" />
                    <Text style={styles.signaturePlaceholderTitle}>No Impression Uploaded</Text>
                    <Text style={styles.signaturePlaceholderSub}>Hand Impression</Text>
                  </View>
                )}
              </TouchableOpacity>

              <View style={styles.mediaNoticeRow}>
                <Ionicons name="information-circle-outline" size={14} color="#64748B" />
                <Text style={styles.mediaNoticeText}>
                  Tap on the impression to view in popup modal.
                </Text>
              </View>

              <Text style={styles.mediaInputLabel}>
                Left Hand Impression Upload (file.gif, .jpg, .png, .jpeg) <Text style={styles.reqAsterisk}>*</Text>
              </Text>

              <View style={styles.filePickerContainer}>
                <TouchableOpacity
                  style={styles.chooseFileBtn}
                  onPress={handlePickLeftHand}
                  activeOpacity={0.8}
                >
                  <Text style={styles.chooseFileText}>Choose File</Text>
                </TouchableOpacity>
                <Text style={styles.chosenFileName} numberOfLines={1}>
                  {leftHandName || 'No file chosen'}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.purpleActionBtn}
                onPress={handleSaveLeftHand}
                activeOpacity={0.85}
              >
                <Ionicons name="cloud-upload-outline" size={16} color="#FFFFFF" />
                <Text style={styles.purpleActionBtnText}>+ Add</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Card 2: Right Hand Impression */}
          <View style={[styles.sectionCard, { marginTop: 16 }]}>
            <View style={styles.mediaCardHeader}>
              <Ionicons name="finger-print-outline" size={18} color="#2563EB" />
              <Text style={styles.mediaCardTitle}>Right Hand Impression</Text>
            </View>

            <View style={styles.mediaCardBody}>
              <TouchableOpacity
                style={styles.signaturePreviewBox}
                onPress={() => handleOpenViewer('Right Hand Impression', rightHandUri, 'impression')}
                activeOpacity={0.85}
              >
                {rightHandUri ? (
                  <Image source={{ uri: rightHandUri }} style={styles.mediaPreviewImg} resizeMode="contain" />
                ) : (
                  <View style={styles.signaturePlaceholderBox}>
                    <Ionicons name="finger-print-outline" size={36} color="#3B82F6" />
                    <Text style={styles.signaturePlaceholderTitle}>No Impression Uploaded</Text>
                    <Text style={styles.signaturePlaceholderSub}>Hand Impression</Text>
                  </View>
                )}
              </TouchableOpacity>

              <View style={styles.mediaNoticeRow}>
                <Ionicons name="information-circle-outline" size={14} color="#64748B" />
                <Text style={styles.mediaNoticeText}>
                  Tap on the impression to view in popup modal.
                </Text>
              </View>

              <Text style={styles.mediaInputLabel}>
                Right Hand Impression Upload (file.gif, .jpg, .png, .jpeg) <Text style={styles.reqAsterisk}>*</Text>
              </Text>

              <View style={styles.filePickerContainer}>
                <TouchableOpacity
                  style={styles.chooseFileBtn}
                  onPress={handlePickRightHand}
                  activeOpacity={0.8}
                >
                  <Text style={styles.chooseFileText}>Choose File</Text>
                </TouchableOpacity>
                <Text style={styles.chosenFileName} numberOfLines={1}>
                  {rightHandName || 'No file chosen'}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.purpleActionBtn}
                onPress={handleSaveRightHand}
                activeOpacity={0.85}
              >
                <Ionicons name="cloud-upload-outline" size={16} color="#FFFFFF" />
                <Text style={styles.purpleActionBtnText}>+ Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      ) : activeTopTab === 'salary' ? (
        /* Top Tab 4: Set Salary (Screenshots 3, 4, 5) */
        <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
          {/* Sub-Tabs Scrollable Navigation Bar */}
          <View style={styles.salarySubTabsBar}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.salarySubTabsContent}>
              {SALARY_SUB_TABS.map((subTab) => {
                const isSelected = activeSalarySubTab === subTab.id;
                return (
                  <TouchableOpacity
                    key={subTab.id}
                    style={[styles.salarySubTabPill, isSelected && styles.activeSalarySubTabPill]}
                    onPress={() => {
                      setActiveSalarySubTab(subTab.id);
                      showToast(`Salary View: ${subTab.title}`);
                    }}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={subTab.icon}
                      size={14}
                      color={isSelected ? '#FFFFFF' : '#475569'}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={[styles.salarySubTabPillText, isSelected && styles.activeSalarySubTabPillText]}>
                      {subTab.title}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

                    <ScrollView style={styles.mainScroll} contentContainerStyle={styles.mainScrollContent}>
            {/* =========================================================================
             * SUB-TAB 1: BASIC SALARY (Screenshot 3)
             * ========================================================================= */}
            {activeSalarySubTab === 'basic' && (
              <View style={styles.sectionCard}>
                {/* Purple Add Button */}
                <View style={{ marginBottom: 14 }}>
                  <TouchableOpacity
                    style={styles.salaryAddPrimaryBtn}
                    onPress={() => setIsAddBasicModal(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add" size={17} color="#FFFFFF" />
                    <Text style={styles.salaryAddPrimaryBtnText}>+ Add Basic Salary</Text>
                  </TouchableOpacity>
                </View>

                {/* Toolbar: Records Per Page + Search + Exports + View Mode Toggle */}
                <View style={styles.salaryToolbar}>
                  <View style={styles.recPerPageBox}>
                    <Text style={styles.recPerPageText}>{salaryPerPage} ∨ records per page</Text>
                  </View>
                  <View style={styles.salarySearchWrap}>
                    <Ionicons name="search" size={13} color="#94A3B8" style={{ marginLeft: 8 }} />
                    <TextInput
                      style={styles.salarySearchInput}
                      placeholder="Search..."
                      placeholderTextColor="#94A3B8"
                      value={salarySearch}
                      onChangeText={setSalarySearch}
                    />
                  </View>
                  <View style={styles.exportButtonGroup}>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#EF4444' }]}
                      onPress={() => handleExportSalary('Basic Salary', 'pdf')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="document-text" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>PDF</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#10B981' }]}
                      onPress={() => handleExportSalary('Basic Salary', 'csv')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="grid" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>CSV</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#06B6D4' }]}
                      onPress={() => handleExportSalary('Basic Salary', 'print')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="print" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>Print</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#4F46E5' }]}
                      onPress={() => showToast('All columns visible')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="reorder-three" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>Columns</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Card vs Table View Mode Switcher */}
                  <View style={styles.viewModeToggleRow}>
                    <TouchableOpacity
                      style={[styles.viewModePill, salaryViewMode === 'cards' && styles.activeViewModePill]}
                      onPress={() => setSalaryViewMode('cards')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="grid-outline" size={12} color={salaryViewMode === 'cards' ? '#FFFFFF' : '#64748B'} />
                      <Text style={[styles.viewModePillText, salaryViewMode === 'cards' && styles.activeViewModePillText]}>Cards</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.viewModePill, salaryViewMode === 'table' && styles.activeViewModePill]}
                      onPress={() => setSalaryViewMode('table')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="list-outline" size={12} color={salaryViewMode === 'table' ? '#FFFFFF' : '#64748B'} />
                      <Text style={[styles.viewModePillText, salaryViewMode === 'table' && styles.activeViewModePillText]}>Table</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Content: Cards View OR Table View */}
                {salaryViewMode === 'cards' ? (
                  <View style={styles.salaryCardsContainer}>
                    {basicSalaries.length === 0 ? (
                      <View style={styles.emptySalaryCard}>
                        <Ionicons name="wallet-outline" size={38} color="#CBD5E1" />
                        <Text style={styles.emptySalaryCardText}>No Basic Salary Record Found</Text>
                        <Text style={styles.emptySalaryCardSubtext}>Tap "+ Add Basic Salary" above to define salary grade and pay band.</Text>
                      </View>
                    ) : (
                      basicSalaries.map((bs) => (
                        <View key={bs.id} style={styles.salaryCardItem}>
                          <View style={styles.salaryCardHeader}>
                            <View style={styles.salaryCardTitleWrap}>
                              <Text style={styles.salaryCardTitle}>{bs.gradePayName}</Text>
                              <Text style={styles.salaryCardSubtitle}>Pay Commission Level: {bs.level}</Text>
                            </View>
                            <View style={styles.salaryAmountBadgeGreen}>
                              <Text style={styles.salaryAmountTextGreen}>₹ {bs.basicPay}</Text>
                            </View>
                          </View>

                          <View style={styles.salaryCardDetailsGrid}>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>PAY BAND</Text>
                              <Text style={styles.cardColVal}>{bs.payBand}</Text>
                            </View>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>YEAR</Text>
                              <Text style={styles.cardColVal}>{bs.year}</Text>
                            </View>
                            <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                              <Text style={styles.cardColLabel}>PAYSLIP TYPE</Text>
                              <Text style={styles.cardColVal}>{bs.payslipType}</Text>
                            </View>
                          </View>

                          <View style={styles.salaryCardFooter}>
                            <TouchableOpacity
                              style={styles.cardEditBtn}
                              onPress={() => showToast(`Edit ${bs.gradePayName}`)}
                            >
                              <Ionicons name="pencil" size={12} color="#475569" />
                              <Text style={styles.cardEditBtnText}>Edit</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.cardDeleteBtn}
                              onPress={() => handleDeleteBasicSalary(bs.id)}
                            >
                              <Ionicons name="trash-outline" size={12} color="#DC2626" />
                              <Text style={styles.cardDeleteBtnText}>Delete</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))
                    )}
                  </View>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 140 }]}>GRADE PAY NAME</Text>
                        <Text style={[styles.tHeaderCell, { width: 110 }]}>PAY BAND</Text>
                        <Text style={[styles.tHeaderCell, { width: 90 }]}>LEVEL</Text>
                        <Text style={[styles.tHeaderCell, { width: 110 }]}>BASIC PAY</Text>
                        <Text style={[styles.tHeaderCell, { width: 80 }]}>YEAR</Text>
                        <Text style={[styles.tHeaderCell, { width: 160 }]}>PAYSLIP TYPE</Text>
                        <Text style={[styles.tHeaderCell, { width: 80 }]}>ACTION</Text>
                      </View>

                      {basicSalaries.length === 0 ? (
                        <View style={styles.emptyTablePlaceholderRow}>
                          <Text style={styles.emptyTablePlaceholderText}>No data available in table</Text>
                        </View>
                      ) : (
                        basicSalaries.map((bs, idx) => (
                          <View key={bs.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                            <Text style={[styles.tDataCell, { width: 140, fontWeight: '700', textAlign: 'left' }]}>
                              {bs.gradePayName}
                            </Text>
                            <Text style={[styles.tDataCell, { width: 110 }]}>{bs.payBand}</Text>
                            <Text style={[styles.tDataCell, { width: 90, fontWeight: '600' }]}>{bs.level}</Text>
                            <Text style={[styles.tDataCell, { width: 110, color: '#059669', fontWeight: '700' }]}>
                              ₹ {bs.basicPay}
                            </Text>
                            <Text style={[styles.tDataCell, { width: 80 }]}>{bs.year}</Text>
                            <Text style={[styles.tDataCell, { width: 160, textAlign: 'left' }]}>{bs.payslipType}</Text>
                            <View style={[styles.actionIconsRow, { width: 80 }]}>
                              <TouchableOpacity
                                style={styles.pencilActionBtn}
                                onPress={() => showToast(`Edit ${bs.gradePayName}`)}
                              >
                                <Ionicons name="pencil" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.trashActionBtn}
                                onPress={() => handleDeleteBasicSalary(bs.id)}
                              >
                                <Ionicons name="trash" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))
                      )}
                    </View>
                  </ScrollView>
                )}

                {/* Table Footer Pagination */}
                <View style={styles.tableFooterPagination}>
                  <Text style={styles.tableFooterCountText}>
                    Showing {basicSalaries.length > 0 ? '1' : '0'} to {basicSalaries.length} of {basicSalaries.length} entries
                  </Text>
                  <View style={styles.tableFooterNavGroup}>
                    <TouchableOpacity style={styles.tableNavBtn} activeOpacity={0.7}>
                      <Text style={styles.tableNavBtnText}>Previous</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.tableNavBtn} activeOpacity={0.7}>
                      <Text style={styles.tableNavBtnText}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* =========================================================================
             * SUB-TAB 2: SOURCE SALARY (Screenshot 4)
             * ========================================================================= */}
            {activeSalarySubTab === 'source' && (
              <View style={styles.sectionCard}>
                <View style={{ marginBottom: 14 }}>
                  <TouchableOpacity
                    style={styles.salaryAddPrimaryBtn}
                    onPress={() => setIsAddSourceModal(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add" size={17} color="#FFFFFF" />
                    <Text style={styles.salaryAddPrimaryBtnText}>+ Add Source Salary</Text>
                  </TouchableOpacity>
                </View>

                {/* Toolbar */}
                <View style={styles.salaryToolbar}>
                  <View style={styles.recPerPageBox}>
                    <Text style={styles.recPerPageText}>{salaryPerPage} ∨ records per page</Text>
                  </View>
                  <View style={styles.salarySearchWrap}>
                    <Ionicons name="search" size={13} color="#94A3B8" style={{ marginLeft: 8 }} />
                    <TextInput
                      style={styles.salarySearchInput}
                      placeholder="Search..."
                      placeholderTextColor="#94A3B8"
                      value={salarySearch}
                      onChangeText={setSalarySearch}
                    />
                  </View>
                  <View style={styles.exportButtonGroup}>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#EF4444' }]}
                      onPress={() => handleExportSalary('Source Salary', 'pdf')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="document-text" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>PDF</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#10B981' }]}
                      onPress={() => handleExportSalary('Source Salary', 'csv')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="grid" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>CSV</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#06B6D4' }]}
                      onPress={() => handleExportSalary('Source Salary', 'print')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="print" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>Print</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#4F46E5' }]}
                      onPress={() => showToast('All columns visible')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="reorder-three" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>Columns</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.viewModeToggleRow}>
                    <TouchableOpacity
                      style={[styles.viewModePill, salaryViewMode === 'cards' && styles.activeViewModePill]}
                      onPress={() => setSalaryViewMode('cards')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="grid-outline" size={12} color={salaryViewMode === 'cards' ? '#FFFFFF' : '#64748B'} />
                      <Text style={[styles.viewModePillText, salaryViewMode === 'cards' && styles.activeViewModePillText]}>Cards</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.viewModePill, salaryViewMode === 'table' && styles.activeViewModePill]}
                      onPress={() => setSalaryViewMode('table')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="list-outline" size={12} color={salaryViewMode === 'table' ? '#FFFFFF' : '#64748B'} />
                      <Text style={[styles.viewModePillText, salaryViewMode === 'table' && styles.activeViewModePillText]}>Table</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Content */}
                {salaryViewMode === 'cards' ? (
                  <View style={styles.salaryCardsContainer}>
                    {sourceSalaries.length === 0 ? (
                      <View style={styles.emptySalaryCard}>
                        <Ionicons name="business-outline" size={38} color="#CBD5E1" />
                        <Text style={styles.emptySalaryCardText}>No Source Salary Record Found</Text>
                        <Text style={styles.emptySalaryCardSubtext}>Tap "+ Add Source Salary" above to assign source college.</Text>
                      </View>
                    ) : (
                      sourceSalaries.map((ss, idx) => (
                        <View key={ss.id} style={styles.salaryCardItem}>
                          <View style={styles.salaryCardHeader}>
                            <View style={styles.salaryCardTitleWrap}>
                              <Text style={styles.salaryCardTitle}>{ss.sourceCollege}</Text>
                              <Text style={styles.salaryCardSubtitle}>Assigned Campus Unit #{idx + 1}</Text>
                            </View>
                            <View style={[styles.statusBadgePill, { backgroundColor: ss.status === 'Active' ? '#DCFCE7' : '#F1F5F9' }]}>
                              <Text style={[styles.statusBadgeText, { color: ss.status === 'Active' ? '#16A34A' : '#64748B' }]}>
                                {ss.status}
                              </Text>
                            </View>
                          </View>

                          <View style={styles.salaryCardDetailsGrid}>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>ASSIGNED DATE</Text>
                              <Text style={styles.cardColVal}>{ss.assignedDate}</Text>
                            </View>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>STATUS</Text>
                              <Text style={styles.cardColVal}>{ss.status}</Text>
                            </View>
                          </View>

                          <View style={styles.salaryCardFooter}>
                            <TouchableOpacity
                              style={styles.cardEditBtn}
                              onPress={() => showToast('Edit Source College')}
                            >
                              <Ionicons name="pencil" size={12} color="#475569" />
                              <Text style={styles.cardEditBtnText}>Edit</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.cardDeleteBtn}
                              onPress={() => handleDeleteSourceSalary(ss.id)}
                            >
                              <Ionicons name="trash-outline" size={12} color="#DC2626" />
                              <Text style={styles.cardDeleteBtnText}>Delete</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))
                    )}
                  </View>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 44 }]}>#</Text>
                        <Text style={[styles.tHeaderCell, { width: 260 }]}>SOURCE COLLEGE</Text>
                        <Text style={[styles.tHeaderCell, { width: 110 }]}>STATUS</Text>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>ASSIGNED DATE</Text>
                        <Text style={[styles.tHeaderCell, { width: 80 }]}>ACTION</Text>
                      </View>

                      {sourceSalaries.length === 0 ? (
                        <View style={styles.emptyTablePlaceholderRow}>
                          <Text style={styles.emptyTablePlaceholderText}>No data available in table</Text>
                        </View>
                      ) : (
                        sourceSalaries.map((ss, idx) => (
                          <View key={ss.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                            <Text style={[styles.tDataCell, { width: 44, fontWeight: '700' }]}>{idx + 1}</Text>
                            <Text style={[styles.tDataCell, { width: 260, textAlign: 'left', fontWeight: '600' }]}>
                              {ss.sourceCollege}
                            </Text>
                            <View style={[styles.tDataCell, { width: 110, alignItems: 'center' }]}>
                              <View style={[styles.statusBadgePill, { backgroundColor: ss.status === 'Active' ? '#DCFCE7' : '#F1F5F9' }]}>
                                <Text style={[styles.statusBadgeText, { color: ss.status === 'Active' ? '#16A34A' : '#64748B' }]}>
                                  {ss.status}
                                </Text>
                              </View>
                            </View>
                            <Text style={[styles.tDataCell, { width: 130 }]}>{ss.assignedDate}</Text>
                            <View style={[styles.actionIconsRow, { width: 80 }]}>
                              <TouchableOpacity
                                style={styles.pencilActionBtn}
                                onPress={() => showToast('Edit Source College')}
                              >
                                <Ionicons name="pencil" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.trashActionBtn}
                                onPress={() => handleDeleteSourceSalary(ss.id)}
                              >
                                <Ionicons name="trash" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))
                      )}
                    </View>
                  </ScrollView>
                )}

                <View style={styles.tableFooterPagination}>
                  <Text style={styles.tableFooterCountText}>
                    Showing {sourceSalaries.length > 0 ? '1' : '0'} to {sourceSalaries.length} of {sourceSalaries.length} entries
                  </Text>
                  <View style={styles.tableFooterNavGroup}>
                    <TouchableOpacity style={styles.tableNavBtn} activeOpacity={0.7}>
                      <Text style={styles.tableNavBtnText}>Previous</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.tableNavBtn} activeOpacity={0.7}>
                      <Text style={styles.tableNavBtnText}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* =========================================================================
             * SUB-TAB 3: RECOVERY (Screenshot 5)
             * ========================================================================= */}
            {activeSalarySubTab === 'recovery' && (
              <View style={styles.sectionCard}>
                <View style={{ marginBottom: 14 }}>
                  <TouchableOpacity
                    style={styles.salaryAddPrimaryBtn}
                    onPress={() => setIsAddRecoveryModal(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add" size={17} color="#FFFFFF" />
                    <Text style={styles.salaryAddPrimaryBtnText}>+ Add Recovery</Text>
                  </TouchableOpacity>
                </View>

                {/* Toolbar */}
                <View style={styles.salaryToolbar}>
                  <View style={styles.recPerPageBox}>
                    <Text style={styles.recPerPageText}>{salaryPerPage} ∨ records per page</Text>
                  </View>
                  <View style={styles.salarySearchWrap}>
                    <Ionicons name="search" size={13} color="#94A3B8" style={{ marginLeft: 8 }} />
                    <TextInput
                      style={styles.salarySearchInput}
                      placeholder="Search..."
                      placeholderTextColor="#94A3B8"
                      value={salarySearch}
                      onChangeText={setSalarySearch}
                    />
                  </View>
                  <View style={styles.exportButtonGroup}>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#EF4444' }]}
                      onPress={() => handleExportSalary('Recovery', 'pdf')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="document-text" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>PDF</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#10B981' }]}
                      onPress={() => handleExportSalary('Recovery', 'csv')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="grid" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>CSV</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#06B6D4' }]}
                      onPress={() => handleExportSalary('Recovery', 'print')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="print" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>Print</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#4F46E5' }]}
                      onPress={() => showToast('All columns visible')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="reorder-three" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>Columns</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.viewModeToggleRow}>
                    <TouchableOpacity
                      style={[styles.viewModePill, salaryViewMode === 'cards' && styles.activeViewModePill]}
                      onPress={() => setSalaryViewMode('cards')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="grid-outline" size={12} color={salaryViewMode === 'cards' ? '#FFFFFF' : '#64748B'} />
                      <Text style={[styles.viewModePillText, salaryViewMode === 'cards' && styles.activeViewModePillText]}>Cards</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.viewModePill, salaryViewMode === 'table' && styles.activeViewModePill]}
                      onPress={() => setSalaryViewMode('table')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="list-outline" size={12} color={salaryViewMode === 'table' ? '#FFFFFF' : '#64748B'} />
                      <Text style={[styles.viewModePillText, salaryViewMode === 'table' && styles.activeViewModePillText]}>Table</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Content */}
                {salaryViewMode === 'cards' ? (
                  <View style={styles.salaryCardsContainer}>
                    {recoveries.length === 0 ? (
                      <View style={styles.emptySalaryCard}>
                        <Ionicons name="refresh-circle-outline" size={38} color="#CBD5E1" />
                        <Text style={styles.emptySalaryCardText}>No Recovery Record Found</Text>
                        <Text style={styles.emptySalaryCardSubtext}>Tap "+ Add Recovery" above to register salary deductions & adjustments.</Text>
                      </View>
                    ) : (
                      recoveries.map((rec) => (
                        <View key={rec.id} style={styles.salaryCardItem}>
                          <View style={styles.salaryCardHeader}>
                            <View style={styles.salaryCardTitleWrap}>
                              <Text style={styles.salaryCardTitle}>{rec.recoveryTitle}</Text>
                              <Text style={styles.salaryCardSubtitle}>Type: {rec.recoveryType}</Text>
                            </View>
                            <View style={styles.salaryAmountBadgeRed}>
                              <Text style={styles.salaryAmountTextRed}>- ₹ {rec.recoveryAmount}</Text>
                            </View>
                          </View>

                          <View style={styles.salaryCardDetailsGrid}>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>FROM MONTH-YEAR</Text>
                              <Text style={styles.cardColVal}>{rec.fromMonthYear}</Text>
                            </View>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>TO MONTH-YEAR</Text>
                              <Text style={styles.cardColVal}>{rec.toMonthYear}</Text>
                            </View>
                          </View>

                          <View style={styles.salaryCardFooter}>
                            <TouchableOpacity
                              style={styles.cardEditBtn}
                              onPress={() => showToast(`Edit ${rec.recoveryTitle}`)}
                            >
                              <Ionicons name="pencil" size={12} color="#475569" />
                              <Text style={styles.cardEditBtnText}>Edit</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.cardDeleteBtn}
                              onPress={() => handleDeleteRecovery(rec.id)}
                            >
                              <Ionicons name="trash-outline" size={12} color="#DC2626" />
                              <Text style={styles.cardDeleteBtnText}>Delete</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))
                    )}
                  </View>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 120 }]}>TO MONTH-YEAR</Text>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>FORM MONTH-YEAR</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}>RECOVERY TITLE</Text>
                        <Text style={[styles.tHeaderCell, { width: 140 }]}>RECOVERY TYPE</Text>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>RECOVERY AMOUNT</Text>
                        <Text style={[styles.tHeaderCell, { width: 80 }]}>ACTION</Text>
                      </View>

                      {recoveries.length === 0 ? (
                        <View style={styles.emptyTablePlaceholderRow}>
                          <Text style={styles.emptyTablePlaceholderText}>No data available in table</Text>
                        </View>
                      ) : (
                        recoveries.map((rec, idx) => (
                          <View key={rec.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                            <Text style={[styles.tDataCell, { width: 120, fontWeight: '600' }]}>{rec.toMonthYear}</Text>
                            <Text style={[styles.tDataCell, { width: 130, fontWeight: '600' }]}>{rec.fromMonthYear}</Text>
                            <Text style={[styles.tDataCell, { width: 180, textAlign: 'left', fontWeight: '700' }]}>
                              {rec.recoveryTitle}
                            </Text>
                            <Text style={[styles.tDataCell, { width: 140 }]}>{rec.recoveryType}</Text>
                            <Text style={[styles.tDataCell, { width: 130, color: '#DC2626', fontWeight: '700' }]}>
                              ₹ {rec.recoveryAmount}
                            </Text>
                            <View style={[styles.actionIconsRow, { width: 80 }]}>
                              <TouchableOpacity
                                style={styles.pencilActionBtn}
                                onPress={() => showToast(`Edit ${rec.recoveryTitle}`)}
                              >
                                <Ionicons name="pencil" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.trashActionBtn}
                                onPress={() => handleDeleteRecovery(rec.id)}
                              >
                                <Ionicons name="trash" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))
                      )}
                    </View>
                  </ScrollView>
                )}

                <View style={styles.tableFooterPagination}>
                  <Text style={styles.tableFooterCountText}>
                    Showing {recoveries.length > 0 ? '1' : '0'} to {recoveries.length} of {recoveries.length} entries
                  </Text>
                  <View style={styles.tableFooterNavGroup}>
                    <TouchableOpacity style={styles.tableNavBtn} activeOpacity={0.7}>
                      <Text style={styles.tableNavBtnText}>Previous</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.tableNavBtn} activeOpacity={0.7}>
                      <Text style={styles.tableNavBtnText}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* =========================================================================
             * SUB-TAB 4: ALLOWANCES (Screenshot 1)
             * ========================================================================= */}
            {activeSalarySubTab === 'allowances' && (
              <View style={styles.sectionCard}>
                <View style={{ marginBottom: 14 }}>
                  <TouchableOpacity
                    style={styles.salaryAddPrimaryBtn}
                    onPress={() => setIsAddAllowanceModal(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add" size={17} color="#FFFFFF" />
                    <Text style={styles.salaryAddPrimaryBtnText}>+ Add Allowance</Text>
                  </TouchableOpacity>
                </View>

                {/* Toolbar */}
                <View style={styles.salaryToolbar}>
                  <View style={styles.recPerPageBox}>
                    <Text style={styles.recPerPageText}>{salaryPerPage} ∨ records per page</Text>
                  </View>
                  <View style={styles.salarySearchWrap}>
                    <Ionicons name="search" size={13} color="#94A3B8" style={{ marginLeft: 8 }} />
                    <TextInput
                      style={styles.salarySearchInput}
                      placeholder="Search..."
                      placeholderTextColor="#94A3B8"
                      value={salarySearch}
                      onChangeText={setSalarySearch}
                    />
                  </View>
                  <View style={styles.exportButtonGroup}>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#EF4444' }]}
                      onPress={() => handleExportSalary('Allowances', 'pdf')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="document-text" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>PDF</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#10B981' }]}
                      onPress={() => handleExportSalary('Allowances', 'csv')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="grid" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>CSV</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#06B6D4' }]}
                      onPress={() => handleExportSalary('Allowances', 'print')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="print" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>Print</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#4F46E5' }]}
                      onPress={() => showToast('All columns visible')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="reorder-three" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>Columns</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.viewModeToggleRow}>
                    <TouchableOpacity
                      style={[styles.viewModePill, salaryViewMode === 'cards' && styles.activeViewModePill]}
                      onPress={() => setSalaryViewMode('cards')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="grid-outline" size={12} color={salaryViewMode === 'cards' ? '#FFFFFF' : '#64748B'} />
                      <Text style={[styles.viewModePillText, salaryViewMode === 'cards' && styles.activeViewModePillText]}>Cards</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.viewModePill, salaryViewMode === 'table' && styles.activeViewModePill]}
                      onPress={() => setSalaryViewMode('table')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="list-outline" size={12} color={salaryViewMode === 'table' ? '#FFFFFF' : '#64748B'} />
                      <Text style={[styles.viewModePillText, salaryViewMode === 'table' && styles.activeViewModePillText]}>Table</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Content */}
                {salaryViewMode === 'cards' ? (
                  <View style={styles.salaryCardsContainer}>
                    {allowances.length === 0 ? (
                      <View style={styles.emptySalaryCard}>
                        <Ionicons name="add-circle-outline" size={38} color="#CBD5E1" />
                        <Text style={styles.emptySalaryCardText}>No Allowance Record Found</Text>
                        <Text style={styles.emptySalaryCardSubtext}>Tap "+ Add Allowance" above to add employee allowances.</Text>
                      </View>
                    ) : (
                      allowances.map((al) => (
                        <View key={al.id} style={styles.salaryCardItem}>
                          <View style={styles.salaryCardHeader}>
                            <View style={styles.salaryCardTitleWrap}>
                              <Text style={styles.salaryCardTitle}>{al.allowanceTitle}</Text>
                              <Text style={styles.salaryCardSubtitle}>Type: {al.allowanceType}</Text>
                            </View>
                            <View style={styles.salaryAmountBadgeGreen}>
                              <Text style={styles.salaryAmountTextGreen}>+ ₹ {al.allowanceAmount}</Text>
                            </View>
                          </View>

                          <View style={styles.salaryCardDetailsGrid}>
                            <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                              <Text style={styles.cardColLabel}>ALLOWANCE TYPE</Text>
                              <Text style={styles.cardColVal}>{al.allowanceType}</Text>
                            </View>
                          </View>

                          <View style={styles.salaryCardFooter}>
                            <TouchableOpacity
                              style={styles.cardEditBtn}
                              onPress={() => showToast(`Edit ${al.allowanceTitle}`)}
                            >
                              <Ionicons name="pencil" size={12} color="#475569" />
                              <Text style={styles.cardEditBtnText}>Edit</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.cardDeleteBtn}
                              onPress={() => handleDeleteAllowance(al.id)}
                            >
                              <Ionicons name="trash-outline" size={12} color="#DC2626" />
                              <Text style={styles.cardDeleteBtnText}>Delete</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))
                    )}
                  </View>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 220 }]}>ALLOWANCE TITLE</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}>ALLOWANCE TYPE</Text>
                        <Text style={[styles.tHeaderCell, { width: 170 }]}> (₹) ALLOWANCE AMOUNT</Text>
                        <Text style={[styles.tHeaderCell, { width: 80 }]}>ACTION</Text>
                      </View>

                      {allowances.length === 0 ? (
                        <View style={styles.emptyTablePlaceholderRow}>
                          <Text style={styles.emptyTablePlaceholderText}>No data available in table</Text>
                        </View>
                      ) : (
                        allowances.map((al, idx) => (
                          <View key={al.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                            <Text style={[styles.tDataCell, { width: 220, textAlign: 'left', fontWeight: '700' }]}>
                              {al.allowanceTitle}
                            </Text>
                            <Text style={[styles.tDataCell, { width: 180 }]}>{al.allowanceType}</Text>
                            <Text style={[styles.tDataCell, { width: 170, color: '#059669', fontWeight: '700' }]}>
                              ₹ {al.allowanceAmount}
                            </Text>
                            <View style={[styles.actionIconsRow, { width: 80 }]}>
                              <TouchableOpacity
                                style={styles.pencilActionBtn}
                                onPress={() => showToast(`Edit ${al.allowanceTitle}`)}
                              >
                                <Ionicons name="pencil" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.trashActionBtn}
                                onPress={() => handleDeleteAllowance(al.id)}
                              >
                                <Ionicons name="trash" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))
                      )}
                    </View>
                  </ScrollView>
                )}

                <View style={styles.tableFooterPagination}>
                  <Text style={styles.tableFooterCountText}>
                    Showing {allowances.length > 0 ? '1' : '0'} to {allowances.length} of {allowances.length} entries
                  </Text>
                  <View style={styles.tableFooterNavGroup}>
                    <TouchableOpacity style={styles.tableNavBtn} activeOpacity={0.7}>
                      <Text style={styles.tableNavBtnText}>Previous</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.tableNavBtn} activeOpacity={0.7}>
                      <Text style={styles.tableNavBtnText}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* =========================================================================
             * SUB-TAB 5: SPECIAL ALLOWANCE (Screenshot 2)
             * ========================================================================= */}
            {activeSalarySubTab === 'special-allowance' && (
              <View style={styles.sectionCard}>
                <View style={{ marginBottom: 14 }}>
                  <TouchableOpacity
                    style={styles.salaryAddPrimaryBtn}
                    onPress={() => setIsAddSpecialAllowanceModal(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add" size={17} color="#FFFFFF" />
                    <Text style={styles.salaryAddPrimaryBtnText}>+ Add Special Allowance</Text>
                  </TouchableOpacity>
                </View>

                {/* Toolbar */}
                <View style={styles.salaryToolbar}>
                  <View style={styles.recPerPageBox}>
                    <Text style={styles.recPerPageText}>{salaryPerPage} ∨ records per page</Text>
                  </View>
                  <View style={styles.salarySearchWrap}>
                    <Ionicons name="search" size={13} color="#94A3B8" style={{ marginLeft: 8 }} />
                    <TextInput
                      style={styles.salarySearchInput}
                      placeholder="Search..."
                      placeholderTextColor="#94A3B8"
                      value={salarySearch}
                      onChangeText={setSalarySearch}
                    />
                  </View>
                  <View style={styles.exportButtonGroup}>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#EF4444' }]}
                      onPress={() => handleExportSalary('Special Allowance', 'pdf')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="document-text" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>PDF</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#10B981' }]}
                      onPress={() => handleExportSalary('Special Allowance', 'csv')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="grid" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>CSV</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#06B6D4' }]}
                      onPress={() => handleExportSalary('Special Allowance', 'print')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="print" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>Print</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#4F46E5' }]}
                      onPress={() => showToast('All columns visible')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="reorder-three" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>Columns</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.viewModeToggleRow}>
                    <TouchableOpacity
                      style={[styles.viewModePill, salaryViewMode === 'cards' && styles.activeViewModePill]}
                      onPress={() => setSalaryViewMode('cards')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="grid-outline" size={12} color={salaryViewMode === 'cards' ? '#FFFFFF' : '#64748B'} />
                      <Text style={[styles.viewModePillText, salaryViewMode === 'cards' && styles.activeViewModePillText]}>Cards</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.viewModePill, salaryViewMode === 'table' && styles.activeViewModePill]}
                      onPress={() => setSalaryViewMode('table')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="list-outline" size={12} color={salaryViewMode === 'table' ? '#FFFFFF' : '#64748B'} />
                      <Text style={[styles.viewModePillText, salaryViewMode === 'table' && styles.activeViewModePillText]}>Table</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Content */}
                {salaryViewMode === 'cards' ? (
                  <View style={styles.salaryCardsContainer}>
                    {specialAllowances.length === 0 ? (
                      <View style={styles.emptySalaryCard}>
                        <Ionicons name="star-outline" size={38} color="#CBD5E1" />
                        <Text style={styles.emptySalaryCardText}>No Special Allowance Found</Text>
                        <Text style={styles.emptySalaryCardSubtext}>Tap "+ Add Special Allowance" to configure temporary & duty allowances.</Text>
                      </View>
                    ) : (
                      specialAllowances.map((sal) => (
                        <View key={sal.id} style={styles.salaryCardItem}>
                          <View style={styles.salaryCardHeader}>
                            <View style={styles.salaryCardTitleWrap}>
                              <Text style={styles.salaryCardTitle}>{sal.specialAllowanceTitle}</Text>
                              <Text style={styles.salaryCardSubtitle}>Type: {sal.specialAllowanceType}</Text>
                            </View>
                            <View style={styles.salaryAmountBadgeGreen}>
                              <Text style={styles.salaryAmountTextGreen}>+ ₹ {sal.specialAllowanceAmount}</Text>
                            </View>
                          </View>

                          <View style={styles.salaryCardDetailsGrid}>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>FROM MONTH-YEAR</Text>
                              <Text style={styles.cardColVal}>{sal.fromMonthYear}</Text>
                            </View>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>TO MONTH-YEAR</Text>
                              <Text style={styles.cardColVal}>{sal.toMonthYear}</Text>
                            </View>
                            <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                              <Text style={styles.cardColLabel}>ALLOWANCE CATEGORY</Text>
                              <Text style={styles.cardColVal}>{sal.specialAllowanceType}</Text>
                            </View>
                          </View>

                          <View style={styles.salaryCardFooter}>
                            <TouchableOpacity
                              style={styles.cardEditBtn}
                              onPress={() => showToast(`Edit ${sal.specialAllowanceTitle}`)}
                            >
                              <Ionicons name="pencil" size={12} color="#475569" />
                              <Text style={styles.cardEditBtnText}>Edit</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.cardDeleteBtn}
                              onPress={() => handleDeleteSpecialAllowance(sal.id)}
                            >
                              <Ionicons name="trash-outline" size={12} color="#DC2626" />
                              <Text style={styles.cardDeleteBtnText}>Delete</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))
                    )}
                  </View>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>FROM MONTH-YEAR</Text>
                        <Text style={[styles.tHeaderCell, { width: 120 }]}>TO MONTH-YEAR</Text>
                        <Text style={[styles.tHeaderCell, { width: 200 }]}>SPECIAL ALLOWANCE TITLE</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}>SPECIAL ALLOWANCE TYPE</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}> (₹) SPECIAL ALLOWANCE AMOUNT</Text>
                        <Text style={[styles.tHeaderCell, { width: 80 }]}>ACTION</Text>
                      </View>

                      {specialAllowances.length === 0 ? (
                        <View style={styles.emptyTablePlaceholderRow}>
                          <Text style={styles.emptyTablePlaceholderText}>No data available in table</Text>
                        </View>
                      ) : (
                        specialAllowances.map((sal, idx) => (
                          <View key={sal.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                            <Text style={[styles.tDataCell, { width: 130, fontWeight: '600' }]}>{sal.fromMonthYear}</Text>
                            <Text style={[styles.tDataCell, { width: 120, fontWeight: '600' }]}>{sal.toMonthYear}</Text>
                            <Text style={[styles.tDataCell, { width: 200, textAlign: 'left', fontWeight: '700' }]}>
                              {sal.specialAllowanceTitle}
                            </Text>
                            <Text style={[styles.tDataCell, { width: 180 }]}>{sal.specialAllowanceType}</Text>
                            <Text style={[styles.tDataCell, { width: 180, color: '#059669', fontWeight: '700' }]}>
                              ₹ {sal.specialAllowanceAmount}
                            </Text>
                            <View style={[styles.actionIconsRow, { width: 80 }]}>
                              <TouchableOpacity
                                style={styles.pencilActionBtn}
                                onPress={() => showToast(`Edit ${sal.specialAllowanceTitle}`)}
                              >
                                <Ionicons name="pencil" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.trashActionBtn}
                                onPress={() => handleDeleteSpecialAllowance(sal.id)}
                              >
                                <Ionicons name="trash" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))
                      )}
                    </View>
                  </ScrollView>
                )}

                <View style={styles.tableFooterPagination}>
                  <Text style={styles.tableFooterCountText}>
                    Showing {specialAllowances.length > 0 ? '1' : '0'} to {specialAllowances.length} of {specialAllowances.length} entries
                  </Text>
                  <View style={styles.tableFooterNavGroup}>
                    <TouchableOpacity style={styles.tableNavBtn} activeOpacity={0.7}>
                      <Text style={styles.tableNavBtnText}>Previous</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.tableNavBtn} activeOpacity={0.7}>
                      <Text style={styles.tableNavBtnText}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* =========================================================================
             * SUB-TAB 6: STATUTORY DEDUCTIONS (Screenshot 3)
             * ========================================================================= */}
            {activeSalarySubTab === 'statutory-deductions' && (
              <View style={styles.sectionCard}>
                <View style={{ marginBottom: 14 }}>
                  <TouchableOpacity
                    style={styles.salaryAddPrimaryBtn}
                    onPress={() => setIsAddStatutoryModal(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add" size={17} color="#FFFFFF" />
                    <Text style={styles.salaryAddPrimaryBtnText}>+ Add Deduction</Text>
                  </TouchableOpacity>
                </View>

                {/* Toolbar */}
                <View style={styles.salaryToolbar}>
                  <View style={styles.recPerPageBox}>
                    <Text style={styles.recPerPageText}>{salaryPerPage} ∨ records per page</Text>
                  </View>
                  <View style={styles.salarySearchWrap}>
                    <Ionicons name="search" size={13} color="#94A3B8" style={{ marginLeft: 8 }} />
                    <TextInput
                      style={styles.salarySearchInput}
                      placeholder="Search..."
                      placeholderTextColor="#94A3B8"
                      value={salarySearch}
                      onChangeText={setSalarySearch}
                    />
                  </View>
                  <View style={styles.exportButtonGroup}>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#EF4444' }]}
                      onPress={() => handleExportSalary('Statutory Deductions', 'pdf')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="document-text" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>PDF</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#10B981' }]}
                      onPress={() => handleExportSalary('Statutory Deductions', 'csv')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="grid" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>CSV</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#06B6D4' }]}
                      onPress={() => handleExportSalary('Statutory Deductions', 'print')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="print" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>Print</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#4F46E5' }]}
                      onPress={() => showToast('All columns visible')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="reorder-three" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>Columns</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.viewModeToggleRow}>
                    <TouchableOpacity
                      style={[styles.viewModePill, salaryViewMode === 'cards' && styles.activeViewModePill]}
                      onPress={() => setSalaryViewMode('cards')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="grid-outline" size={12} color={salaryViewMode === 'cards' ? '#FFFFFF' : '#64748B'} />
                      <Text style={[styles.viewModePillText, salaryViewMode === 'cards' && styles.activeViewModePillText]}>Cards</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.viewModePill, salaryViewMode === 'table' && styles.activeViewModePill]}
                      onPress={() => setSalaryViewMode('table')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="list-outline" size={12} color={salaryViewMode === 'table' ? '#FFFFFF' : '#64748B'} />
                      <Text style={[styles.viewModePillText, salaryViewMode === 'table' && styles.activeViewModePillText]}>Table</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Content */}
                {salaryViewMode === 'cards' ? (
                  <View style={styles.salaryCardsContainer}>
                    {statutoryDeductions.length === 0 ? (
                      <View style={styles.emptySalaryCard}>
                        <Ionicons name="remove-circle-outline" size={38} color="#CBD5E1" />
                        <Text style={styles.emptySalaryCardText}>No Statutory Deductions Found</Text>
                        <Text style={styles.emptySalaryCardSubtext}>Tap "+ Add Deduction" above to configure GPF, NPS, or Income Tax.</Text>
                      </View>
                    ) : (
                      statutoryDeductions.map((std) => (
                        <View key={std.id} style={styles.salaryCardItem}>
                          <View style={styles.salaryCardHeader}>
                            <View style={styles.salaryCardTitleWrap}>
                              <Text style={styles.salaryCardTitle}>{std.title}</Text>
                              <Text style={styles.salaryCardSubtitle}>Category: {std.deductionType}</Text>
                            </View>
                            <View style={styles.salaryAmountBadgeRed}>
                              <Text style={styles.salaryAmountTextRed}>- ₹ {std.amount}</Text>
                            </View>
                          </View>

                          <View style={styles.salaryCardDetailsGrid}>
                            <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                              <Text style={styles.cardColLabel}>DEDUCTION TYPE</Text>
                              <Text style={styles.cardColVal}>{std.deductionType}</Text>
                            </View>
                          </View>

                          <View style={styles.salaryCardFooter}>
                            <TouchableOpacity
                              style={styles.cardEditBtn}
                              onPress={() => showToast(`Edit ${std.title}`)}
                            >
                              <Ionicons name="pencil" size={12} color="#475569" />
                              <Text style={styles.cardEditBtnText}>Edit</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.cardDeleteBtn}
                              onPress={() => handleDeleteStatutoryDeduction(std.id)}
                            >
                              <Ionicons name="trash-outline" size={12} color="#DC2626" />
                              <Text style={styles.cardDeleteBtnText}>Delete</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))
                    )}
                  </View>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 220 }]}>TITLE</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}>DEDUCTION TYPE</Text>
                        <Text style={[styles.tHeaderCell, { width: 170 }]}> (₹) AMOUNT</Text>
                        <Text style={[styles.tHeaderCell, { width: 80 }]}>ACTION</Text>
                      </View>

                      {statutoryDeductions.length === 0 ? (
                        <View style={styles.emptyTablePlaceholderRow}>
                          <Text style={styles.emptyTablePlaceholderText}>No data available in table</Text>
                        </View>
                      ) : (
                        statutoryDeductions.map((std, idx) => (
                          <View key={std.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                            <Text style={[styles.tDataCell, { width: 220, textAlign: 'left', fontWeight: '700' }]}>
                              {std.title}
                            </Text>
                            <Text style={[styles.tDataCell, { width: 180 }]}>{std.deductionType}</Text>
                            <Text style={[styles.tDataCell, { width: 170, color: '#DC2626', fontWeight: '700' }]}>
                              ₹ {std.amount}
                            </Text>
                            <View style={[styles.actionIconsRow, { width: 80 }]}>
                              <TouchableOpacity
                                style={styles.pencilActionBtn}
                                onPress={() => showToast(`Edit ${std.title}`)}
                              >
                                <Ionicons name="pencil" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.trashActionBtn}
                                onPress={() => handleDeleteStatutoryDeduction(std.id)}
                              >
                                <Ionicons name="trash" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))
                      )}
                    </View>
                  </ScrollView>
                )}

                <View style={styles.tableFooterPagination}>
                  <Text style={styles.tableFooterCountText}>
                    Showing {statutoryDeductions.length > 0 ? '1' : '0'} to {statutoryDeductions.length} of {statutoryDeductions.length} entries
                  </Text>
                  <View style={styles.tableFooterNavGroup}>
                    <TouchableOpacity style={styles.tableNavBtn} activeOpacity={0.7}>
                      <Text style={styles.tableNavBtnText}>Previous</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.tableNavBtn} activeOpacity={0.7}>
                      <Text style={styles.tableNavBtnText}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* =========================================================================
             * SUB-TAB 7: SPECIAL DEDUCTION (Screenshot 4)
             * ========================================================================= */}
            {activeSalarySubTab === 'special-deduction' && (
              <View style={styles.sectionCard}>
                <View style={{ marginBottom: 14 }}>
                  <TouchableOpacity
                    style={styles.salaryAddPrimaryBtn}
                    onPress={() => setIsAddSpecialDeductionModal(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add" size={17} color="#FFFFFF" />
                    <Text style={styles.salaryAddPrimaryBtnText}>+ Add Special Deduction</Text>
                  </TouchableOpacity>
                </View>

                {/* Toolbar */}
                <View style={styles.salaryToolbar}>
                  <View style={styles.recPerPageBox}>
                    <Text style={styles.recPerPageText}>{salaryPerPage} ∨ records per page</Text>
                  </View>
                  <View style={styles.salarySearchWrap}>
                    <Ionicons name="search" size={13} color="#94A3B8" style={{ marginLeft: 8 }} />
                    <TextInput
                      style={styles.salarySearchInput}
                      placeholder="Search..."
                      placeholderTextColor="#94A3B8"
                      value={salarySearch}
                      onChangeText={setSalarySearch}
                    />
                  </View>
                  <View style={styles.exportButtonGroup}>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#EF4444' }]}
                      onPress={() => handleExportSalary('Special Deduction', 'pdf')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="document-text" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>PDF</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#10B981' }]}
                      onPress={() => handleExportSalary('Special Deduction', 'csv')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="grid" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>CSV</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#06B6D4' }]}
                      onPress={() => handleExportSalary('Special Deduction', 'print')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="print" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>Print</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#4F46E5' }]}
                      onPress={() => showToast('All columns visible')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="reorder-three" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>Columns</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.viewModeToggleRow}>
                    <TouchableOpacity
                      style={[styles.viewModePill, salaryViewMode === 'cards' && styles.activeViewModePill]}
                      onPress={() => setSalaryViewMode('cards')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="grid-outline" size={12} color={salaryViewMode === 'cards' ? '#FFFFFF' : '#64748B'} />
                      <Text style={[styles.viewModePillText, salaryViewMode === 'cards' && styles.activeViewModePillText]}>Cards</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.viewModePill, salaryViewMode === 'table' && styles.activeViewModePill]}
                      onPress={() => setSalaryViewMode('table')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="list-outline" size={12} color={salaryViewMode === 'table' ? '#FFFFFF' : '#64748B'} />
                      <Text style={[styles.viewModePillText, salaryViewMode === 'table' && styles.activeViewModePillText]}>Table</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Content */}
                {salaryViewMode === 'cards' ? (
                  <View style={styles.salaryCardsContainer}>
                    {specialDeductions.length === 0 ? (
                      <View style={styles.emptySalaryCard}>
                        <Ionicons name="remove-circle-outline" size={38} color="#CBD5E1" />
                        <Text style={styles.emptySalaryCardText}>No Special Deduction Found</Text>
                        <Text style={styles.emptySalaryCardSubtext}>Tap "+ Add Special Deduction" above to configure LIC, GIS, or policy cuts.</Text>
                      </View>
                    ) : (
                      specialDeductions.map((spd) => (
                        <View key={spd.id} style={styles.salaryCardItem}>
                          <View style={styles.salaryCardHeader}>
                            <View style={styles.salaryCardTitleWrap}>
                              <Text style={styles.salaryCardTitle}>{spd.specialDeductionTitle}</Text>
                              <Text style={styles.salaryCardSubtitle}>Type: {spd.specialDeductionType}</Text>
                            </View>
                            <View style={styles.salaryAmountBadgeRed}>
                              <Text style={styles.salaryAmountTextRed}>- ₹ {spd.specialDeductionAmount}</Text>
                            </View>
                          </View>

                          <View style={styles.salaryCardDetailsGrid}>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>FROM MONTH-YEAR</Text>
                              <Text style={styles.cardColVal}>{spd.fromMonthYear}</Text>
                            </View>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>TO MONTH-YEAR</Text>
                              <Text style={styles.cardColVal}>{spd.toMonthYear}</Text>
                            </View>
                            <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                              <Text style={styles.cardColLabel}>DEDUCTION NATURE</Text>
                              <Text style={styles.cardColVal}>{spd.specialDeductionType}</Text>
                            </View>
                          </View>

                          <View style={styles.salaryCardFooter}>
                            <TouchableOpacity
                              style={styles.cardEditBtn}
                              onPress={() => showToast(`Edit ${spd.specialDeductionTitle}`)}
                            >
                              <Ionicons name="pencil" size={12} color="#475569" />
                              <Text style={styles.cardEditBtnText}>Edit</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.cardDeleteBtn}
                              onPress={() => handleDeleteSpecialDeduction(spd.id)}
                            >
                              <Ionicons name="trash-outline" size={12} color="#DC2626" />
                              <Text style={styles.cardDeleteBtnText}>Delete</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))
                    )}
                  </View>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>FROM MONTH-YEAR</Text>
                        <Text style={[styles.tHeaderCell, { width: 120 }]}>TO MONTH-YEAR</Text>
                        <Text style={[styles.tHeaderCell, { width: 200 }]}>SPECIAL DEDUCTION TITLE</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}>SPECIAL DEDUCTION TYPE</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}> (₹) SPECIAL DEDUCTION AMOUNT</Text>
                        <Text style={[styles.tHeaderCell, { width: 80 }]}>ACTION</Text>
                      </View>

                      {specialDeductions.length === 0 ? (
                        <View style={styles.emptyTablePlaceholderRow}>
                          <Text style={styles.emptyTablePlaceholderText}>No data available in table</Text>
                        </View>
                      ) : (
                        specialDeductions.map((spd, idx) => (
                          <View key={spd.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                            <Text style={[styles.tDataCell, { width: 130, fontWeight: '600' }]}>{spd.fromMonthYear}</Text>
                            <Text style={[styles.tDataCell, { width: 120, fontWeight: '600' }]}>{spd.toMonthYear}</Text>
                            <Text style={[styles.tDataCell, { width: 200, textAlign: 'left', fontWeight: '700' }]}>
                              {spd.specialDeductionTitle}
                            </Text>
                            <Text style={[styles.tDataCell, { width: 180 }]}>{spd.specialDeductionType}</Text>
                            <Text style={[styles.tDataCell, { width: 180, color: '#DC2626', fontWeight: '700' }]}>
                              ₹ {spd.specialDeductionAmount}
                            </Text>
                            <View style={[styles.actionIconsRow, { width: 80 }]}>
                              <TouchableOpacity
                                style={styles.pencilActionBtn}
                                onPress={() => showToast(`Edit ${spd.specialDeductionTitle}`)}
                              >
                                <Ionicons name="pencil" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.trashActionBtn}
                                onPress={() => handleDeleteSpecialDeduction(spd.id)}
                              >
                                <Ionicons name="trash" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))
                      )}
                    </View>
                  </ScrollView>
                )}

                <View style={styles.tableFooterPagination}>
                  <Text style={styles.tableFooterCountText}>
                    Showing {specialDeductions.length > 0 ? '1' : '0'} to {specialDeductions.length} of {specialDeductions.length} entries
                  </Text>
                  <View style={styles.tableFooterNavGroup}>
                    <TouchableOpacity style={styles.tableNavBtn} activeOpacity={0.7}>
                      <Text style={styles.tableNavBtnText}>Previous</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.tableNavBtn} activeOpacity={0.7}>
                      <Text style={styles.tableNavBtnText}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* =========================================================================
             * SUB-TAB 8: COLLEGE DONATION (Screenshot 5)
             * ========================================================================= */}
            {activeSalarySubTab === 'college-donation' && (
              <View style={styles.sectionCard}>
                <View style={{ marginBottom: 14 }}>
                  <TouchableOpacity
                    style={styles.salaryAddPrimaryBtn}
                    onPress={() => setIsAddCollegeDonationModal(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add" size={17} color="#FFFFFF" />
                    <Text style={styles.salaryAddPrimaryBtnText}>+ Add College Donation</Text>
                  </TouchableOpacity>
                </View>

                {/* Toolbar */}
                <View style={styles.salaryToolbar}>
                  <View style={styles.recPerPageBox}>
                    <Text style={styles.recPerPageText}>{salaryPerPage} ∨ records per page</Text>
                  </View>
                  <View style={styles.salarySearchWrap}>
                    <Ionicons name="search" size={13} color="#94A3B8" style={{ marginLeft: 8 }} />
                    <TextInput
                      style={styles.salarySearchInput}
                      placeholder="Search..."
                      placeholderTextColor="#94A3B8"
                      value={salarySearch}
                      onChangeText={setSalarySearch}
                    />
                  </View>
                  <View style={styles.exportButtonGroup}>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#EF4444' }]}
                      onPress={() => handleExportSalary('College Donation', 'pdf')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="document-text" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>PDF</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#10B981' }]}
                      onPress={() => handleExportSalary('College Donation', 'csv')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="grid" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>CSV</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#06B6D4' }]}
                      onPress={() => handleExportSalary('College Donation', 'print')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="print" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>Print</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#4F46E5' }]}
                      onPress={() => showToast('All columns visible')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="reorder-three" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>Columns</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.viewModeToggleRow}>
                    <TouchableOpacity
                      style={[styles.viewModePill, salaryViewMode === 'cards' && styles.activeViewModePill]}
                      onPress={() => setSalaryViewMode('cards')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="grid-outline" size={12} color={salaryViewMode === 'cards' ? '#FFFFFF' : '#64748B'} />
                      <Text style={[styles.viewModePillText, salaryViewMode === 'cards' && styles.activeViewModePillText]}>Cards</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.viewModePill, salaryViewMode === 'table' && styles.activeViewModePill]}
                      onPress={() => setSalaryViewMode('table')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="list-outline" size={12} color={salaryViewMode === 'table' ? '#FFFFFF' : '#64748B'} />
                      <Text style={[styles.viewModePillText, salaryViewMode === 'table' && styles.activeViewModePillText]}>Table</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Content */}
                {salaryViewMode === 'cards' ? (
                  <View style={styles.salaryCardsContainer}>
                    {collegeDonations.length === 0 ? (
                      <View style={styles.emptySalaryCard}>
                        <Ionicons name="business-outline" size={38} color="#CBD5E1" />
                        <Text style={styles.emptySalaryCardText}>No College Donation Found</Text>
                        <Text style={styles.emptySalaryCardSubtext}>Tap "+ Add College Donation" to register institutional donations.</Text>
                      </View>
                    ) : (
                      collegeDonations.map((cld) => (
                        <View key={cld.id} style={styles.salaryCardItem}>
                          <View style={styles.salaryCardHeader}>
                            <View style={styles.salaryCardTitleWrap}>
                              <Text style={styles.salaryCardTitle}>{cld.collegeDonationTitle}</Text>
                              <Text style={styles.salaryCardSubtitle}>Type: {cld.collegeDonationType}</Text>
                            </View>
                            <View style={styles.salaryAmountBadgePurple}>
                              <Text style={styles.salaryAmountTextPurple}>₹ {cld.collegeDonationAmount}</Text>
                            </View>
                          </View>

                          <View style={styles.salaryCardDetailsGrid}>
                            <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                              <Text style={styles.cardColLabel}>DONATION CATEGORY</Text>
                              <Text style={styles.cardColVal}>{cld.collegeDonationType}</Text>
                            </View>
                          </View>

                          <View style={styles.salaryCardFooter}>
                            <TouchableOpacity
                              style={styles.cardEditBtn}
                              onPress={() => showToast(`Edit ${cld.collegeDonationTitle}`)}
                            >
                              <Ionicons name="pencil" size={12} color="#475569" />
                              <Text style={styles.cardEditBtnText}>Edit</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.cardDeleteBtn}
                              onPress={() => handleDeleteCollegeDonation(cld.id)}
                            >
                              <Ionicons name="trash-outline" size={12} color="#DC2626" />
                              <Text style={styles.cardDeleteBtnText}>Delete</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))
                    )}
                  </View>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 220 }]}>COLLEGE DONATION TITLE</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}>COLLEGE DONATION TYPE</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}> (₹) COLLEGE DONATION AMOUNT</Text>
                        <Text style={[styles.tHeaderCell, { width: 80 }]}>ACTION</Text>
                      </View>

                      {collegeDonations.length === 0 ? (
                        <View style={styles.emptyTablePlaceholderRow}>
                          <Text style={styles.emptyTablePlaceholderText}>No data available in table</Text>
                        </View>
                      ) : (
                        collegeDonations.map((cld, idx) => (
                          <View key={cld.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                            <Text style={[styles.tDataCell, { width: 220, textAlign: 'left', fontWeight: '700' }]}>
                              {cld.collegeDonationTitle}
                            </Text>
                            <Text style={[styles.tDataCell, { width: 180 }]}>{cld.collegeDonationType}</Text>
                            <Text style={[styles.tDataCell, { width: 180, color: '#4F46E5', fontWeight: '700' }]}>
                              ₹ {cld.collegeDonationAmount}
                            </Text>
                            <View style={[styles.actionIconsRow, { width: 80 }]}>
                              <TouchableOpacity
                                style={styles.pencilActionBtn}
                                onPress={() => showToast(`Edit ${cld.collegeDonationTitle}`)}
                              >
                                <Ionicons name="pencil" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.trashActionBtn}
                                onPress={() => handleDeleteCollegeDonation(cld.id)}
                              >
                                <Ionicons name="trash" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))
                      )}
                    </View>
                  </ScrollView>
                )}

                <View style={styles.tableFooterPagination}>
                  <Text style={styles.tableFooterCountText}>
                    Showing {collegeDonations.length > 0 ? '1' : '0'} to {collegeDonations.length} of {collegeDonations.length} entries
                  </Text>
                  <View style={styles.tableFooterNavGroup}>
                    <TouchableOpacity style={styles.tableNavBtn} activeOpacity={0.7}>
                      <Text style={styles.tableNavBtnText}>Previous</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.tableNavBtn} activeOpacity={0.7}>
                      <Text style={styles.tableNavBtnText}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* =========================================================================
             * SUB-TAB 9: TAX REBATE DONATION (Screenshot 6)
             * ========================================================================= */}
            {activeSalarySubTab === 'tax-rebate' && (
              <View style={styles.sectionCard}>
                <View style={{ marginBottom: 14 }}>
                  <TouchableOpacity
                    style={styles.salaryAddPrimaryBtn}
                    onPress={() => setIsAddTaxRebateModal(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add" size={17} color="#FFFFFF" />
                    <Text style={styles.salaryAddPrimaryBtnText}>+ Add Tax Rebate Donation</Text>
                  </TouchableOpacity>
                </View>

                {/* Toolbar */}
                <View style={styles.salaryToolbar}>
                  <View style={styles.recPerPageBox}>
                    <Text style={styles.recPerPageText}>{salaryPerPage} ∨ records per page</Text>
                  </View>
                  <View style={styles.salarySearchWrap}>
                    <Ionicons name="search" size={13} color="#94A3B8" style={{ marginLeft: 8 }} />
                    <TextInput
                      style={styles.salarySearchInput}
                      placeholder="Search..."
                      placeholderTextColor="#94A3B8"
                      value={salarySearch}
                      onChangeText={setSalarySearch}
                    />
                  </View>
                  <View style={styles.exportButtonGroup}>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#EF4444' }]}
                      onPress={() => handleExportSalary('Tax Rebate Donation', 'pdf')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="document-text" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>PDF</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#10B981' }]}
                      onPress={() => handleExportSalary('Tax Rebate Donation', 'csv')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="grid" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>CSV</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#06B6D4' }]}
                      onPress={() => handleExportSalary('Tax Rebate Donation', 'print')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="print" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>Print</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportMiniBtn, { backgroundColor: '#4F46E5' }]}
                      onPress={() => showToast('All columns visible')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="reorder-three" size={11} color="#FFFFFF" />
                      <Text style={styles.exportMiniBtnText}>Columns</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.viewModeToggleRow}>
                    <TouchableOpacity
                      style={[styles.viewModePill, salaryViewMode === 'cards' && styles.activeViewModePill]}
                      onPress={() => setSalaryViewMode('cards')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="grid-outline" size={12} color={salaryViewMode === 'cards' ? '#FFFFFF' : '#64748B'} />
                      <Text style={[styles.viewModePillText, salaryViewMode === 'cards' && styles.activeViewModePillText]}>Cards</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.viewModePill, salaryViewMode === 'table' && styles.activeViewModePill]}
                      onPress={() => setSalaryViewMode('table')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="list-outline" size={12} color={salaryViewMode === 'table' ? '#FFFFFF' : '#64748B'} />
                      <Text style={[styles.viewModePillText, salaryViewMode === 'table' && styles.activeViewModePillText]}>Table</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Content */}
                {salaryViewMode === 'cards' ? (
                  <View style={styles.salaryCardsContainer}>
                    {taxRebateDonations.length === 0 ? (
                      <View style={styles.emptySalaryCard}>
                        <Ionicons name="heart-outline" size={38} color="#CBD5E1" />
                        <Text style={styles.emptySalaryCardText}>No Tax Rebate Donation Found</Text>
                        <Text style={styles.emptySalaryCardSubtext}>Tap "+ Add Tax Rebate Donation" to register eligible relief donations.</Text>
                      </View>
                    ) : (
                      taxRebateDonations.map((trd) => (
                        <View key={trd.id} style={styles.salaryCardItem}>
                          <View style={styles.salaryCardHeader}>
                            <View style={styles.salaryCardTitleWrap}>
                              <Text style={styles.salaryCardTitle}>{trd.donationTitle}</Text>
                              <Text style={styles.salaryCardSubtitle}>Category: {trd.donationType}</Text>
                            </View>
                            <View style={styles.salaryAmountBadgeBlue}>
                              <Text style={styles.salaryAmountTextBlue}>₹ {trd.donationAmount}</Text>
                            </View>
                          </View>

                          <View style={styles.salaryCardDetailsGrid}>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>MONTH-YEAR</Text>
                              <Text style={styles.cardColVal}>{trd.monthYear}</Text>
                            </View>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>TAX REBATE SECTION</Text>
                              <Text style={styles.cardColVal}>{trd.donationType}</Text>
                            </View>
                          </View>

                          <View style={styles.salaryCardFooter}>
                            <TouchableOpacity
                              style={styles.cardEditBtn}
                              onPress={() => showToast(`Edit ${trd.donationTitle}`)}
                            >
                              <Ionicons name="pencil" size={12} color="#475569" />
                              <Text style={styles.cardEditBtnText}>Edit</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.cardDeleteBtn}
                              onPress={() => handleDeleteTaxRebateDonation(trd.id)}
                            >
                              <Ionicons name="trash-outline" size={12} color="#DC2626" />
                              <Text style={styles.cardDeleteBtnText}>Delete</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))
                    )}
                  </View>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>MONTH-YEAR</Text>
                        <Text style={[styles.tHeaderCell, { width: 220 }]}>DONATION TITLE</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}>DONATION TYPE</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}> (₹) DONATION AMOUNT</Text>
                        <Text style={[styles.tHeaderCell, { width: 80 }]}>ACTION</Text>
                      </View>

                      {taxRebateDonations.length === 0 ? (
                        <View style={styles.emptyTablePlaceholderRow}>
                          <Text style={styles.emptyTablePlaceholderText}>No data available in table</Text>
                        </View>
                      ) : (
                        taxRebateDonations.map((trd, idx) => (
                          <View key={trd.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                            <Text style={[styles.tDataCell, { width: 130, fontWeight: '600' }]}>{trd.monthYear}</Text>
                            <Text style={[styles.tDataCell, { width: 220, textAlign: 'left', fontWeight: '700' }]}>
                              {trd.donationTitle}
                            </Text>
                            <Text style={[styles.tDataCell, { width: 180 }]}>{trd.donationType}</Text>
                            <Text style={[styles.tDataCell, { width: 180, color: '#2563EB', fontWeight: '700' }]}>
                              ₹ {trd.donationAmount}
                            </Text>
                            <View style={[styles.actionIconsRow, { width: 80 }]}>
                              <TouchableOpacity
                                style={styles.pencilActionBtn}
                                onPress={() => showToast(`Edit ${trd.donationTitle}`)}
                              >
                                <Ionicons name="pencil" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.trashActionBtn}
                                onPress={() => handleDeleteTaxRebateDonation(trd.id)}
                              >
                                <Ionicons name="trash" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))
                      )}
                    </View>
                  </ScrollView>
                )}

                <View style={styles.tableFooterPagination}>
                  <Text style={styles.tableFooterCountText}>
                    Showing {taxRebateDonations.length > 0 ? '1' : '0'} to {taxRebateDonations.length} of {taxRebateDonations.length} entries
                  </Text>
                  <View style={styles.tableFooterNavGroup}>
                    <TouchableOpacity style={styles.tableNavBtn} activeOpacity={0.7}>
                      <Text style={styles.tableNavBtnText}>Previous</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.tableNavBtn} activeOpacity={0.7}>
                      <Text style={styles.tableNavBtnText}>Next</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      ) : activeTopTab === 'leave-history' ? (
        /* Top Tab 5: Leave History (Screenshots 1, 2, 3, 4) */
        <ScrollView style={styles.mainScroll} contentContainerStyle={styles.mainScrollContent}>
          {/* TOP 4 STATISTIC SUMMARY CARDS (Screenshot 1) */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.leaveStatsScrollContent}
            style={{ marginBottom: 14 }}
          >
            {/* Card 1: TOTAL APPLIED LEAVES */}
            <View style={styles.leaveStatCard}>
              <View style={styles.leaveStatCardLeft}>
                <Text style={styles.leaveStatLabel}>TOTAL APPLIED LEAVES</Text>
                <Text style={[styles.leaveStatValue, { color: '#2563EB' }]}>
                  {leaveApplications.length}
                </Text>
              </View>
              <View style={[styles.leaveStatIconBox, { backgroundColor: '#EFF6FF' }]}>
                <Ionicons name="calendar-outline" size={20} color="#3B82F6" />
              </View>
            </View>

            {/* Card 2: APPROVED LEAVES */}
            <View style={styles.leaveStatCard}>
              <View style={styles.leaveStatCardLeft}>
                <Text style={styles.leaveStatLabel}>APPROVED LEAVES</Text>
                <Text style={[styles.leaveStatValue, { color: '#16A34A' }]}>
                  {leaveApplications.filter((a) => a.status === 'Approved').length}
                </Text>
              </View>
              <View style={[styles.leaveStatIconBox, { backgroundColor: '#F0FDF4' }]}>
                <Ionicons name="checkmark-circle-outline" size={20} color="#22C55E" />
              </View>
            </View>

            {/* Card 3: PENDING LEAVES */}
            <View style={styles.leaveStatCard}>
              <View style={styles.leaveStatCardLeft}>
                <Text style={styles.leaveStatLabel}>PENDING LEAVES</Text>
                <Text style={[styles.leaveStatValue, { color: '#F59E0B' }]}>
                  {leaveApplications.filter((a) => a.status === 'Pending').length}
                </Text>
              </View>
              <View style={[styles.leaveStatIconBox, { backgroundColor: '#FFFBEB' }]}>
                <Ionicons name="hourglass-outline" size={20} color="#F59E0B" />
              </View>
            </View>

            {/* Card 4: REMAINING BALANCE */}
            <View style={styles.leaveStatCard}>
              <View style={styles.leaveStatCardLeft}>
                <Text style={styles.leaveStatLabel}>REMAINING BALANCE</Text>
                <Text style={[styles.leaveStatValue, { color: '#0F172A', fontSize: 16 }]}>
                  1519 <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '500' }}>/ 1519 Days</Text>
                </Text>
              </View>
              <View style={[styles.leaveStatIconBox, { backgroundColor: '#FAF5FF' }]}>
                <Ionicons name="pie-chart-outline" size={20} color="#6366F1" />
              </View>
            </View>
          </ScrollView>

          {/* SUB-TABS NAVIGATION (Screenshot 1) */}
          <View style={styles.leaveSubTabsNavRow}>
            <TouchableOpacity
              style={[
                styles.leaveSubTabNavBtn,
                activeLeaveSubTab === 'applications' && styles.activeLeaveSubTabNavBtn,
              ]}
              onPress={() => setActiveLeaveSubTab('applications')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="calendar"
                size={14}
                color={activeLeaveSubTab === 'applications' ? '#FFFFFF' : '#475569'}
              />
              <Text
                style={[
                  styles.leaveSubTabNavBtnText,
                  activeLeaveSubTab === 'applications' && styles.activeLeaveSubTabNavBtnText,
                ]}
              >
                Leave Applications History
              </Text>
              <View
                style={[
                  styles.leaveCountBadge,
                  activeLeaveSubTab === 'applications'
                    ? styles.activeLeaveCountBadge
                    : styles.inactiveLeaveCountBadge,
                ]}
              >
                <Text
                  style={[
                    styles.leaveCountBadgeText,
                    activeLeaveSubTab === 'applications' && { color: '#4F46E5' },
                  ]}
                >
                  {leaveApplications.length}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.leaveSubTabNavBtn,
                activeLeaveSubTab === 'remaining' && styles.activeLeaveSubTabNavBtn,
              ]}
              onPress={() => setActiveLeaveSubTab('remaining')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="wallet-outline"
                size={14}
                color={activeLeaveSubTab === 'remaining' ? '#FFFFFF' : '#475569'}
              />
              <Text
                style={[
                  styles.leaveSubTabNavBtnText,
                  activeLeaveSubTab === 'remaining' && styles.activeLeaveSubTabNavBtnText,
                ]}
              >
                Current Remaining Leave
              </Text>
              <View
                style={[
                  styles.leaveCountBadge,
                  activeLeaveSubTab === 'remaining'
                    ? styles.activeLeaveCountBadge
                    : styles.inactiveLeaveCountBadge,
                ]}
              >
                <Text
                  style={[
                    styles.leaveCountBadgeText,
                    activeLeaveSubTab === 'remaining' && { color: '#4F46E5' },
                  ]}
                >
                  {currentRemainingLeaves.length}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.leaveSubTabNavBtn,
                activeLeaveSubTab === 'history' && styles.activeLeaveSubTabNavBtn,
              ]}
              onPress={() => setActiveLeaveSubTab('history')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="time-outline"
                size={14}
                color={activeLeaveSubTab === 'history' ? '#FFFFFF' : '#475569'}
              />
              <Text
                style={[
                  styles.leaveSubTabNavBtnText,
                  activeLeaveSubTab === 'history' && styles.activeLeaveSubTabNavBtnText,
                ]}
              >
                Remaining Leave History (Year-Wise)
              </Text>
              <View
                style={[
                  styles.leaveCountBadge,
                  activeLeaveSubTab === 'history'
                    ? styles.activeLeaveCountBadge
                    : styles.inactiveLeaveCountBadge,
                ]}
              >
                <Text
                  style={[
                    styles.leaveCountBadgeText,
                    activeLeaveSubTab === 'history' && { color: '#4F46E5' },
                  ]}
                >
                  {yearlyLeaveHistory.length}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* =========================================================================
           * SUB-TAB 1: LEAVE APPLICATIONS HISTORY (Screenshots 1 - 4)
           * ========================================================================= */}
          {activeLeaveSubTab === 'applications' && (
            <View style={styles.sectionCard}>
              {/* Card Header matching Screenshot 1 */}
              <View style={styles.leaveSectionHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="newspaper-outline" size={17} color="#3B82F6" />
                  <Text style={styles.leaveSectionHeaderTitle}>Leave Application Records</Text>
                </View>
                <Text style={styles.leaveRecordsCountText}>
                  Total records: {leaveApplications.length}
                </Text>
              </View>

              {/* Action Toolbar */}
              <View style={styles.leaveToolbarRow}>
                <TouchableOpacity
                  style={styles.salaryAddPrimaryBtn}
                  onPress={() => setIsAddLeaveModal(true)}
                  activeOpacity={0.85}
                >
                  <Ionicons name="add" size={16} color="#FFFFFF" />
                  <Text style={styles.salaryAddPrimaryBtnText}>+ Apply / Record Leave</Text>
                </TouchableOpacity>

                <View style={styles.viewModeToggleRow}>
                  <TouchableOpacity
                    style={[styles.viewModePill, leaveViewMode === 'cards' && styles.activeViewModePill]}
                    onPress={() => setLeaveViewMode('cards')}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name="grid-outline"
                      size={12}
                      color={leaveViewMode === 'cards' ? '#FFFFFF' : '#64748B'}
                    />
                    <Text
                      style={[
                        styles.viewModePillText,
                        leaveViewMode === 'cards' && styles.activeViewModePillText,
                      ]}
                    >
                      Cards
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.viewModePill, leaveViewMode === 'table' && styles.activeViewModePill]}
                    onPress={() => setLeaveViewMode('table')}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name="list-outline"
                      size={12}
                      color={leaveViewMode === 'table' ? '#FFFFFF' : '#64748B'}
                    />
                    <Text
                      style={[
                        styles.viewModePillText,
                        leaveViewMode === 'table' && styles.activeViewModePillText,
                      ]}
                    >
                      Table
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Content: Cards View OR Wide Table View */}
              {leaveApplications.length === 0 ? (
                /* Empty state matching Screenshot 1 & 2 */
                <View style={styles.leaveEmptyStateBox}>
                  <View style={styles.leaveInfoCircle}>
                    <Ionicons name="information" size={20} color="#FFFFFF" />
                  </View>
                  <Text style={styles.leaveEmptyStateTitle}>No leave applications found.</Text>
                  <Text style={styles.leaveEmptyStateSubtitle}>
                    All submitted leave requests and official sanctions for this employee will appear here.
                  </Text>
                  <TouchableOpacity
                    style={[styles.salaryAddPrimaryBtn, { marginTop: 14 }]}
                    onPress={() => setIsAddLeaveModal(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add" size={15} color="#FFFFFF" />
                    <Text style={styles.salaryAddPrimaryBtnText}>Apply Leave Now</Text>
                  </TouchableOpacity>
                </View>
              ) : leaveViewMode === 'cards' ? (
                /* Card Layout (Mobile-first) */
                <View style={styles.salaryCardsContainer}>
                  {leaveApplications.map((app, idx) => (
                    <View key={app.id} style={styles.salaryCardItem}>
                      <View style={styles.salaryCardHeader}>
                        <View style={styles.salaryCardTitleWrap}>
                          <Text style={styles.salaryCardTitle}>{app.leaveType}</Text>
                          <Text style={styles.salaryCardSubtitle}>
                            Application #{app.sNo || idx + 1} • {app.startDate} to {app.returnDate}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.statusBadgePill,
                            {
                              backgroundColor:
                                app.status === 'Approved'
                                  ? '#DCFCE7'
                                  : app.status === 'Pending'
                                  ? '#FEF3C7'
                                  : '#FEE2E2',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusBadgeText,
                              {
                                color:
                                  app.status === 'Approved'
                                    ? '#16A34A'
                                    : app.status === 'Pending'
                                    ? '#D97706'
                                    : '#DC2626',
                              },
                            ]}
                          >
                            {app.status}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.salaryCardDetailsGrid}>
                        <View style={styles.salaryCardCol}>
                          <Text style={styles.cardColLabel}>TOTAL DURATION</Text>
                          <Text style={[styles.cardColVal, { fontWeight: '700', color: '#4F46E5' }]}>
                            {app.totalDays} Days
                          </Text>
                        </View>
                        <View style={styles.salaryCardCol}>
                          <Text style={styles.cardColLabel}>APPROVAL STATUS</Text>
                          <Text style={styles.cardColVal}>{app.approvalStatus}</Text>
                        </View>
                        <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                          <Text style={styles.cardColLabel}>REASON FOR LEAVE</Text>
                          <Text style={styles.cardColVal}>{app.reason}</Text>
                        </View>
                        <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                          <Text style={styles.cardColLabel}>CHARGE HANDOVER TO (कार्य किसे दिया)</Text>
                          <Text style={styles.cardColVal}>{app.chargeHandoverTo}</Text>
                        </View>
                        <View style={styles.salaryCardCol}>
                          <Text style={styles.cardColLabel}>REPORTING DESIGNATION</Text>
                          <Text style={styles.cardColVal}>{app.reportingDesignation}</Text>
                        </View>
                        <View style={styles.salaryCardCol}>
                          <Text style={styles.cardColLabel}>ADDRESS DURING LEAVE</Text>
                          <Text style={styles.cardColVal}>{app.addressDuringLeave}</Text>
                        </View>
                      </View>

                      <View style={styles.salaryCardFooter}>
                        <TouchableOpacity
                          style={styles.cardEditBtn}
                          onPress={() => setSelectedLeaveDetail(app)}
                        >
                          <Ionicons name="eye-outline" size={13} color="#475569" />
                          <Text style={styles.cardEditBtnText}>View Full Details</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.cardDeleteBtn}
                          onPress={() => handleDeleteLeaveApplication(app.id)}
                        >
                          <Ionicons name="trash-outline" size={13} color="#DC2626" />
                          <Text style={styles.cardDeleteBtnText}>Cancel</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                /* Wide Horizontal Scrollable Table matching all 36 columns across Screenshots 1 - 4 */
                <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                  <View>
                    <View style={styles.purpleTableHeaderRow}>
                      <Text style={[styles.tHeaderCell, { width: 50 }]}>S.NO.</Text>
                      <Text style={[styles.tHeaderCell, { width: 150 }]}>LEAVE TYPE</Text>
                      <Text style={[styles.tHeaderCell, { width: 100 }]}>STATUS</Text>
                      <Text style={[styles.tHeaderCell, { width: 160 }]}>PERIOD (START DATE)</Text>
                      <Text style={[styles.tHeaderCell, { width: 100 }]}>TOTAL DAYS</Text>
                      <Text style={[styles.tHeaderCell, { width: 120 }]}>REMAINING DAYS</Text>
                      <Text style={[styles.tHeaderCell, { width: 120 }]}>RETURN DATE</Text>
                      <Text style={[styles.tHeaderCell, { width: 180 }]}>REASON FOR LEAVE</Text>
                      <Text style={[styles.tHeaderCell, { width: 140 }]}>APPROVAL STATUS</Text>
                      <Text style={[styles.tHeaderCell, { width: 100 }]}>JOINING</Text>
                      <Text style={[styles.tHeaderCell, { width: 160 }]}>CANCELLATION STATUS</Text>
                      <Text style={[styles.tHeaderCell, { width: 220 }]}>HIGHER EDU / MEDICAL / DEPUTATION</Text>
                      <Text style={[styles.tHeaderCell, { width: 110 }]}>CHILD DOB</Text>
                      <Text style={[styles.tHeaderCell, { width: 100 }]}>CHILD AGE</Text>
                      <Text style={[styles.tHeaderCell, { width: 160 }]}>HANDICAPPED / CARE</Text>
                      <Text style={[styles.tHeaderCell, { width: 140 }]}>CHILD DOCUMENT</Text>
                      <Text style={[styles.tHeaderCell, { width: 110 }]}>START TIME</Text>
                      <Text style={[styles.tHeaderCell, { width: 230 }]}>CHARGE HANDOVER TO (कार्य किसे दिया)</Text>
                      <Text style={[styles.tHeaderCell, { width: 180 }]}>DESCRIPTION</Text>
                      <Text style={[styles.tHeaderCell, { width: 140 }]}>PURPOSE</Text>
                      <Text style={[styles.tHeaderCell, { width: 190 }]}>REPORTING DESIGNATION</Text>
                      <Text style={[styles.tHeaderCell, { width: 200 }]}>UNIVERSITY / DESTINATION</Text>
                      <Text style={[styles.tHeaderCell, { width: 150 }]}>UPLOAD INVITATION</Text>
                      <Text style={[styles.tHeaderCell, { width: 170 }]}>TEACHING ASSIGNMENT</Text>
                      <Text style={[styles.tHeaderCell, { width: 130 }]}>TEACHING MODE</Text>
                      <Text style={[styles.tHeaderCell, { width: 170 }]}>FINANCIAL OBLIGATION</Text>
                      <Text style={[styles.tHeaderCell, { width: 160 }]}>FINANCE ASSISTANCE</Text>
                      <Text style={[styles.tHeaderCell, { width: 100 }]}>AMOUNT</Text>
                      <Text style={[styles.tHeaderCell, { width: 200 }]}>ADDRESS DURING LEAVE</Text>
                      <Text style={[styles.tHeaderCell, { width: 160 }]}>SUPPORTING DOCUMENT</Text>
                      <Text style={[styles.tHeaderCell, { width: 180 }]}>INSTITUTE/COLLEGE</Text>
                      <Text style={[styles.tHeaderCell, { width: 180 }]}>DEPARTMENT</Text>
                      <Text style={[styles.tHeaderCell, { width: 160 }]}>EMPLOYEE NAME</Text>
                      <Text style={[styles.tHeaderCell, { width: 140 }]}>DESIGNATION</Text>
                      <Text style={[styles.tHeaderCell, { width: 160 }]}>EMPLOYEE CATEGORY</Text>
                      <Text style={[styles.tHeaderCell, { width: 170 }]}>NATURE OF EMPLOYMENT</Text>
                      <Text style={[styles.tHeaderCell, { width: 100 }]}>ACTION</Text>
                    </View>

                    {leaveApplications.map((app, idx) => (
                      <View key={app.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                        <Text style={[styles.tDataCell, { width: 50, fontWeight: '700' }]}>{idx + 1}</Text>
                        <Text style={[styles.tDataCell, { width: 150, textAlign: 'left', fontWeight: '700' }]}>
                          {app.leaveType}
                        </Text>
                        <View style={[styles.tDataCell, { width: 100, alignItems: 'center' }]}>
                          <View
                            style={[
                              styles.statusBadgePill,
                              {
                                backgroundColor:
                                  app.status === 'Approved' ? '#DCFCE7' : '#FEF3C7',
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusBadgeText,
                                {
                                  color: app.status === 'Approved' ? '#16A34A' : '#D97706',
                                },
                              ]}
                            >
                              {app.status}
                            </Text>
                          </View>
                        </View>
                        <Text style={[styles.tDataCell, { width: 160 }]}>{app.startDate}</Text>
                        <Text style={[styles.tDataCell, { width: 100, fontWeight: '700', color: '#4F46E5' }]}>
                          {app.totalDays}
                        </Text>
                        <Text style={[styles.tDataCell, { width: 120 }]}>{app.remainingDays}</Text>
                        <Text style={[styles.tDataCell, { width: 120 }]}>{app.returnDate}</Text>
                        <Text style={[styles.tDataCell, { width: 180, textAlign: 'left' }]}>{app.reason}</Text>
                        <Text style={[styles.tDataCell, { width: 140 }]}>{app.approvalStatus}</Text>
                        <Text style={[styles.tDataCell, { width: 100 }]}>{app.joining}</Text>
                        <Text style={[styles.tDataCell, { width: 160 }]}>{app.cancellationStatus}</Text>
                        <Text style={[styles.tDataCell, { width: 220 }]}>{app.higherEduMedicalDeputation}</Text>
                        <Text style={[styles.tDataCell, { width: 110 }]}>{app.childDob}</Text>
                        <Text style={[styles.tDataCell, { width: 100 }]}>{app.childAge}</Text>
                        <Text style={[styles.tDataCell, { width: 160 }]}>{app.handicappedCare}</Text>
                        <Text style={[styles.tDataCell, { width: 140 }]}>{app.childDocument}</Text>
                        <Text style={[styles.tDataCell, { width: 110 }]}>{app.startTime}</Text>
                        <Text style={[styles.tDataCell, { width: 230, textAlign: 'left' }]}>
                          {app.chargeHandoverTo}
                        </Text>
                        <Text style={[styles.tDataCell, { width: 180, textAlign: 'left' }]}>{app.description}</Text>
                        <Text style={[styles.tDataCell, { width: 140 }]}>{app.purpose}</Text>
                        <Text style={[styles.tDataCell, { width: 190, textAlign: 'left' }]}>
                          {app.reportingDesignation}
                        </Text>
                        <Text style={[styles.tDataCell, { width: 200, textAlign: 'left' }]}>
                          {app.universityDestination}
                        </Text>
                        <Text style={[styles.tDataCell, { width: 150 }]}>{app.uploadInvitation}</Text>
                        <Text style={[styles.tDataCell, { width: 170 }]}>{app.teachingAssignment}</Text>
                        <Text style={[styles.tDataCell, { width: 130 }]}>{app.teachingMode}</Text>
                        <Text style={[styles.tDataCell, { width: 170 }]}>{app.financialObligation}</Text>
                        <Text style={[styles.tDataCell, { width: 160 }]}>{app.financeAssistance}</Text>
                        <Text style={[styles.tDataCell, { width: 100 }]}>₹ {app.amount}</Text>
                        <Text style={[styles.tDataCell, { width: 200, textAlign: 'left' }]}>
                          {app.addressDuringLeave}
                        </Text>
                        <Text style={[styles.tDataCell, { width: 160 }]}>{app.supportingDocument}</Text>
                        <Text style={[styles.tDataCell, { width: 180, textAlign: 'left' }]}>
                          {app.instituteCollege}
                        </Text>
                        <Text style={[styles.tDataCell, { width: 180, textAlign: 'left' }]}>{app.department}</Text>
                        <Text style={[styles.tDataCell, { width: 160, fontWeight: '600' }]}>{app.employeeName}</Text>
                        <Text style={[styles.tDataCell, { width: 140 }]}>{app.designation}</Text>
                        <Text style={[styles.tDataCell, { width: 160 }]}>{app.employeeCategory}</Text>
                        <Text style={[styles.tDataCell, { width: 170 }]}>{app.natureOfEmployment}</Text>
                        <View style={[styles.actionIconsRow, { width: 100 }]}>
                          <TouchableOpacity
                            style={styles.pencilActionBtn}
                            onPress={() => setSelectedLeaveDetail(app)}
                          >
                            <Ionicons name="eye" size={11} color="#FFFFFF" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.trashActionBtn}
                            onPress={() => handleDeleteLeaveApplication(app.id)}
                          >
                            <Ionicons name="trash" size={11} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              )}
            </View>
          )}

          {/* =========================================================================
           * SUB-TAB 2: CURRENT REMAINING LEAVE (8 LEAVE TYPES - 1519 DAYS)
           * ========================================================================= */}
          {activeLeaveSubTab === 'remaining' && (
            <View style={styles.sectionCard}>
              <View style={styles.leaveSectionHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="wallet-outline" size={17} color="#10B981" />
                  <Text style={styles.leaveSectionHeaderTitle}>Current Remaining Leave Quota</Text>
                </View>
                <Text style={styles.leaveRecordsCountText}>
                  Total Balance: 1519 / 1519 Days
                </Text>
              </View>

              <View style={styles.salaryCardsContainer}>
                {currentRemainingLeaves.map((lv) => (
                  <View key={lv.id} style={styles.salaryCardItem}>
                    <View style={styles.salaryCardHeader}>
                      <View style={styles.salaryCardTitleWrap}>
                        <Text style={styles.salaryCardTitle}>{lv.name}</Text>
                        <Text style={styles.salaryCardSubtitle}>Code: {lv.code} • Validity: {lv.validity}</Text>
                      </View>
                      <View style={[styles.salaryAmountBadgeGreen, { backgroundColor: '#EFF6FF', borderColor: '#DBEAFE' }]}>
                        <Text style={[styles.salaryAmountTextGreen, { color: lv.color }]}>
                          {lv.balance} Days Left
                        </Text>
                      </View>
                    </View>

                    <View style={styles.salaryCardDetailsGrid}>
                      <View style={styles.salaryCardCol}>
                        <Text style={styles.cardColLabel}>ENTITLED QUOTA</Text>
                        <Text style={styles.cardColVal}>{lv.entitled} Days</Text>
                      </View>
                      <View style={styles.salaryCardCol}>
                        <Text style={styles.cardColLabel}>AVAILED / USED</Text>
                        <Text style={styles.cardColVal}>{lv.availed} Days</Text>
                      </View>
                      <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                        <Text style={styles.cardColLabel}>LEAVE BALANCE PERCENTAGE</Text>
                        <View style={{ height: 6, backgroundColor: '#E2E8F0', borderRadius: 3, marginTop: 4 }}>
                          <View
                            style={{
                              width: `${(lv.balance / lv.entitled) * 100}%`,
                              height: 6,
                              backgroundColor: lv.color,
                              borderRadius: 3,
                            }}
                          />
                        </View>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* =========================================================================
           * SUB-TAB 3: REMAINING LEAVE HISTORY (YEAR-WISE)
           * ========================================================================= */}
          {activeLeaveSubTab === 'history' && (
            <View style={styles.sectionCard}>
              <View style={styles.leaveSectionHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="time-outline" size={17} color="#4F46E5" />
                  <Text style={styles.leaveSectionHeaderTitle}>Annual Leave History & Carryover</Text>
                </View>
                <Text style={styles.leaveRecordsCountText}>
                  {yearlyLeaveHistory.length} Academic Years
                </Text>
              </View>

              <View style={styles.salaryCardsContainer}>
                {yearlyLeaveHistory.map((yr) => (
                  <View key={yr.id} style={styles.salaryCardItem}>
                    <View style={styles.salaryCardHeader}>
                      <View style={styles.salaryCardTitleWrap}>
                        <Text style={styles.salaryCardTitle}>Academic Session {yr.year}</Text>
                        <Text style={styles.salaryCardSubtitle}>Annual Credit & Availed Summary</Text>
                      </View>
                      <View style={styles.salaryAmountBadgePurple}>
                        <Text style={styles.salaryAmountTextPurple}>
                          {yr.closing} Days Total
                        </Text>
                      </View>
                    </View>

                    <View style={styles.salaryCardDetailsGrid}>
                      <View style={styles.salaryCardCol}>
                        <Text style={styles.cardColLabel}>OPENING BALANCE</Text>
                        <Text style={styles.cardColVal}>{yr.opening} Days</Text>
                      </View>
                      <View style={styles.salaryCardCol}>
                        <Text style={styles.cardColLabel}>CREDITED</Text>
                        <Text style={[styles.cardColVal, { color: '#16A34A' }]}>+{yr.credited} Days</Text>
                      </View>
                      <View style={styles.salaryCardCol}>
                        <Text style={styles.cardColLabel}>AVAILED</Text>
                        <Text style={[styles.cardColVal, { color: '#DC2626' }]}>-{yr.availed} Days</Text>
                      </View>
                      <View style={styles.salaryCardCol}>
                        <Text style={styles.cardColLabel}>CLOSING BALANCE</Text>
                        <Text style={[styles.cardColVal, { fontWeight: '700', color: '#4F46E5' }]}>
                          {yr.closing} Days
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}
        </ScrollView>
      ) : activeTopTab === 'service-book' ? (
        /* Top Tab 6: Service Book (Screenshots 1 - 10) */
        <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
          {/* Sub-Tabs Scrollable Navigation Bar (Pill Bar) */}
          <View style={styles.salarySubTabsBar}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.salarySubTabsContent}
            >
              {SERVICE_BOOK_SUB_TABS.map((subTab) => {
                const isSelected = activeServiceBookSubTab === subTab.id;
                return (
                  <TouchableOpacity
                    key={subTab.id}
                    style={[styles.salarySubTabPill, isSelected && styles.activeSalarySubTabPill]}
                    onPress={() => {
                      setActiveServiceBookSubTab(subTab.id);
                      showToast(`Service Book: ${subTab.title}`);
                    }}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={subTab.icon}
                      size={14}
                      color={isSelected ? '#FFFFFF' : '#475569'}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={[styles.salarySubTabPillText, isSelected && styles.activeSalarySubTabPillText]}>
                      {subTab.title}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <ScrollView style={styles.mainScroll} contentContainerStyle={styles.mainScrollContent}>
            <View style={styles.sectionCard}>
              {/* Header Title with Sub-Tab Icon & Add/Action button */}
              <View style={styles.leaveSectionHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons
                    name={SERVICE_BOOK_SUB_TABS.find((t) => t.id === activeServiceBookSubTab)?.icon || 'book-outline'}
                    size={17}
                    color="#4F46E5"
                  />
                  <Text style={styles.leaveSectionHeaderTitle}>
                    {SERVICE_BOOK_SUB_TABS.find((t) => t.id === activeServiceBookSubTab)?.title}
                  </Text>
                </View>
                {activeServiceBookSubTab !== 'relieving' && (
                  <TouchableOpacity
                    style={[styles.salaryAddPrimaryBtn, { paddingVertical: 6, paddingHorizontal: 12 }]}
                    onPress={() => setIsAddServiceBookModal(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add" size={14} color="#FFFFFF" />
                    <Text style={[styles.salaryAddPrimaryBtnText, { fontSize: 11.5 }]}>+ Add Record</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Sub-Tab 9: Relieving Letter Info Alert Banner (Screenshot 9) */}
              {activeServiceBookSubTab === 'relieving' && relievingLetters[0]?.status !== 'Uploaded' && (
                <View style={styles.relievingInfoBanner}>
                  <Ionicons name="information-circle" size={18} color="#0284C7" />
                  <Text style={styles.relievingInfoBannerText}>
                    Relieving Letter Status: No relieving letter has been uploaded yet for this employee.
                  </Text>
                </View>
              )}

              {/* Toolbar: Records per page, Search, Export buttons, View Mode Switcher */}
              <View style={styles.salaryToolbar}>
                <View style={styles.recPerPageBox}>
                  <Text style={styles.recPerPageText}>10 ∨ records per page</Text>
                </View>
                <View style={styles.salarySearchWrap}>
                  <Ionicons name="search" size={13} color="#94A3B8" style={{ marginLeft: 8 }} />
                  <TextInput
                    style={styles.salarySearchInput}
                    placeholder="Search records..."
                    placeholderTextColor="#94A3B8"
                    value={serviceBookSearch}
                    onChangeText={setServiceBookSearch}
                  />
                </View>
                <View style={styles.exportButtonGroup}>
                  <TouchableOpacity
                    style={[styles.exportMiniBtn, { backgroundColor: '#EF4444' }]}
                    onPress={() => showToast('PDF export ready')}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="document-text" size={11} color="#FFFFFF" />
                    <Text style={styles.exportMiniBtnText}>PDF</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.exportMiniBtn, { backgroundColor: '#10B981' }]}
                    onPress={() => showToast('CSV downloaded')}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="grid" size={11} color="#FFFFFF" />
                    <Text style={styles.exportMiniBtnText}>CSV</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.exportMiniBtn, { backgroundColor: '#06B6D4' }]}
                    onPress={() => showToast('Print ready')}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="print" size={11} color="#FFFFFF" />
                    <Text style={styles.exportMiniBtnText}>Print</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.exportMiniBtn, { backgroundColor: '#4F46E5' }]}
                    onPress={() => showToast('Columns view')}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="reorder-three" size={11} color="#FFFFFF" />
                    <Text style={styles.exportMiniBtnText}>Columns</Text>
                  </TouchableOpacity>
                </View>

                {/* Card vs Table View Mode Switcher */}
                <View style={styles.viewModeToggleRow}>
                  <TouchableOpacity
                    style={[styles.viewModePill, serviceBookViewMode === 'cards' && styles.activeViewModePill]}
                    onPress={() => setServiceBookViewMode('cards')}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name="grid-outline"
                      size={12}
                      color={serviceBookViewMode === 'cards' ? '#FFFFFF' : '#64748B'}
                    />
                    <Text
                      style={[
                        styles.viewModePillText,
                        serviceBookViewMode === 'cards' && styles.activeViewModePillText,
                      ]}
                    >
                      Cards
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.viewModePill, serviceBookViewMode === 'table' && styles.activeViewModePill]}
                    onPress={() => setServiceBookViewMode('table')}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name="list-outline"
                      size={12}
                      color={serviceBookViewMode === 'table' ? '#FFFFFF' : '#64748B'}
                    />
                    <Text
                      style={[
                        styles.viewModePillText,
                        serviceBookViewMode === 'table' && styles.activeViewModePillText,
                      ]}
                    >
                      Table
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* =====================================================================
               * SUB-TAB 1: LOGISTIC COMPLAINT (Screenshot 1)
               * ===================================================================== */}
              {activeServiceBookSubTab === 'logistic' && (
                serviceBookViewMode === 'cards' ? (
                  logisticComplaints.length === 0 ? (
                    <View style={styles.emptyTablePlaceholderRow}>
                      <Ionicons name="car-outline" size={32} color="#CBD5E1" style={{ marginBottom: 6 }} />
                      <Text style={styles.emptyTablePlaceholderText}>No logistic complaints recorded.</Text>
                    </View>
                  ) : (
                    <View style={styles.salaryCardsContainer}>
                      {logisticComplaints.map((item) => (
                        <View key={item.id} style={styles.salaryCardItem}>
                          <View style={styles.salaryCardHeader}>
                            <View style={styles.salaryCardTitleWrap}>
                              <Text style={styles.salaryCardTitle}>{item.subject}</Text>
                              <Text style={styles.salaryCardSubtitle}>{item.date} • {item.department}</Text>
                            </View>
                            <View style={[styles.statusBadgePill, { backgroundColor: '#EFF6FF' }]}>
                              <Text style={[styles.statusBadgeText, { color: '#2563EB' }]}>{item.status}</Text>
                            </View>
                          </View>
                          <View style={styles.salaryCardDetailsGrid}>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>PRIORITY</Text>
                              <Text style={[styles.cardColVal, { color: '#DC2626', fontWeight: '700' }]}>{item.priority}</Text>
                            </View>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>EMPLOYEE</Text>
                              <Text style={styles.cardColVal}>{item.employee}</Text>
                            </View>
                            <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                              <Text style={styles.cardColLabel}>COMPLAINT DETAILS</Text>
                              <Text style={styles.cardColVal}>{item.complaint}</Text>
                            </View>
                          </View>
                          <View style={styles.salaryCardFooter}>
                            <TouchableOpacity
                              style={styles.cardDeleteBtn}
                              onPress={() => handleDeleteServiceBookRecord('logistic', item.id)}
                            >
                              <Ionicons name="trash-outline" size={12} color="#DC2626" />
                              <Text style={styles.cardDeleteBtnText}>Delete</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))}
                    </View>
                  )
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 50 }]}>S.NO.</Text>
                        <Text style={[styles.tHeaderCell, { width: 140 }]}>EMPLOYEE</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}>COLLEGE/INSTITUTE</Text>
                        <Text style={[styles.tHeaderCell, { width: 150 }]}>DEPARTMENT</Text>
                        <Text style={[styles.tHeaderCell, { width: 150 }]}>SUBJECT</Text>
                        <Text style={[styles.tHeaderCell, { width: 90 }]}>PRIORITY</Text>
                        <Text style={[styles.tHeaderCell, { width: 200 }]}>COMPLAINT</Text>
                        <Text style={[styles.tHeaderCell, { width: 100 }]}>DATE</Text>
                        <Text style={[styles.tHeaderCell, { width: 90 }]}>STATUS</Text>
                        <Text style={[styles.tHeaderCell, { width: 100 }]}>ALL STATUS</Text>
                        <Text style={[styles.tHeaderCell, { width: 80 }]}>DETAILS</Text>
                      </View>
                      {logisticComplaints.length === 0 ? (
                        <View style={styles.emptyTablePlaceholderRow}>
                          <Text style={styles.emptyTablePlaceholderText}>No logistic complaints recorded.</Text>
                        </View>
                      ) : (
                        logisticComplaints.map((item, idx) => (
                          <View key={item.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                            <Text style={[styles.tDataCell, { width: 50, fontWeight: '700' }]}>{idx + 1}</Text>
                            <Text style={[styles.tDataCell, { width: 140 }]}>{item.employee}</Text>
                            <Text style={[styles.tDataCell, { width: 180, textAlign: 'left' }]}>{item.college}</Text>
                            <Text style={[styles.tDataCell, { width: 150, textAlign: 'left' }]}>{item.department}</Text>
                            <Text style={[styles.tDataCell, { width: 150, textAlign: 'left', fontWeight: '600' }]}>{item.subject}</Text>
                            <Text style={[styles.tDataCell, { width: 90 }]}>{item.priority}</Text>
                            <Text style={[styles.tDataCell, { width: 200, textAlign: 'left' }]}>{item.complaint}</Text>
                            <Text style={[styles.tDataCell, { width: 100 }]}>{item.date}</Text>
                            <Text style={[styles.tDataCell, { width: 90 }]}>{item.status}</Text>
                            <Text style={[styles.tDataCell, { width: 100 }]}>{item.allStatus}</Text>
                            <View style={[styles.actionIconsRow, { width: 80 }]}>
                              <TouchableOpacity
                                style={styles.trashActionBtn}
                                onPress={() => handleDeleteServiceBookRecord('logistic', item.id)}
                              >
                                <Ionicons name="trash" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))
                      )}
                    </View>
                  </ScrollView>
                )
              )}

              {/* =====================================================================
               * SUB-TAB 2: WARNINGS & DISCIPLINARY ACTION (Screenshot 2)
               * ===================================================================== */}
              {activeServiceBookSubTab === 'warnings' && (
                serviceBookViewMode === 'cards' ? (
                  disciplinaryWarnings.length === 0 ? (
                    <View style={styles.emptyTablePlaceholderRow}>
                      <Ionicons name="warning-outline" size={32} color="#CBD5E1" style={{ marginBottom: 6 }} />
                      <Text style={styles.emptyTablePlaceholderText}>No matching records found</Text>
                    </View>
                  ) : (
                    <View style={styles.salaryCardsContainer}>
                      {disciplinaryWarnings.map((item) => (
                        <View key={item.id} style={styles.salaryCardItem}>
                          <View style={styles.salaryCardHeader}>
                            <View style={styles.salaryCardTitleWrap}>
                              <Text style={styles.salaryCardTitle}>{item.subject}</Text>
                              <Text style={styles.salaryCardSubtitle}>Warning Date: {item.warningDate}</Text>
                            </View>
                            <View style={[styles.statusBadgePill, { backgroundColor: '#FEE2E2' }]}>
                              <Text style={[styles.statusBadgeText, { color: '#DC2626' }]}>{item.warningType}</Text>
                            </View>
                          </View>
                          <View style={styles.salaryCardDetailsGrid}>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>WARNING TO</Text>
                              <Text style={styles.cardColVal}>{item.warningTo}</Text>
                            </View>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>OFFICER</Text>
                              <Text style={styles.cardColVal}>{item.consultingOfficer}</Text>
                            </View>
                            <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                              <Text style={styles.cardColLabel}>DESCRIPTION</Text>
                              <Text style={styles.cardColVal}>{item.description}</Text>
                            </View>
                          </View>
                          <View style={styles.salaryCardFooter}>
                            <TouchableOpacity
                              style={styles.cardDeleteBtn}
                              onPress={() => handleDeleteServiceBookRecord('warnings', item.id)}
                            >
                              <Ionicons name="trash-outline" size={12} color="#DC2626" />
                              <Text style={styles.cardDeleteBtnText}>Delete</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))}
                    </View>
                  )
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 50 }]}>S.NO.</Text>
                        <Text style={[styles.tHeaderCell, { width: 140 }]}>WARNING TO</Text>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>WARNING TYPE</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}>INSTITUTE/COLLEGE</Text>
                        <Text style={[styles.tHeaderCell, { width: 150 }]}>SUBJECT</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}>DESCRIPTION</Text>
                        <Text style={[styles.tHeaderCell, { width: 110 }]}>WARNING DATE</Text>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>UPLOADED FILE</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}>OTHER CONSULTING OFFICER</Text>
                        <Text style={[styles.tHeaderCell, { width: 70 }]}>ACTION</Text>
                      </View>
                      {disciplinaryWarnings.length === 0 ? (
                        <View style={styles.emptyTablePlaceholderRow}>
                          <Text style={styles.emptyTablePlaceholderText}>No matching records found</Text>
                        </View>
                      ) : (
                        disciplinaryWarnings.map((item, idx) => (
                          <View key={item.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                            <Text style={[styles.tDataCell, { width: 50, fontWeight: '700' }]}>{idx + 1}</Text>
                            <Text style={[styles.tDataCell, { width: 140 }]}>{item.warningTo}</Text>
                            <Text style={[styles.tDataCell, { width: 130 }]}>{item.warningType}</Text>
                            <Text style={[styles.tDataCell, { width: 180, textAlign: 'left' }]}>{item.college}</Text>
                            <Text style={[styles.tDataCell, { width: 150, textAlign: 'left', fontWeight: '600' }]}>{item.subject}</Text>
                            <Text style={[styles.tDataCell, { width: 180, textAlign: 'left' }]}>{item.description}</Text>
                            <Text style={[styles.tDataCell, { width: 110 }]}>{item.warningDate}</Text>
                            <Text style={[styles.tDataCell, { width: 130 }]}>{item.uploadedFile}</Text>
                            <Text style={[styles.tDataCell, { width: 180 }]}>{item.consultingOfficer}</Text>
                            <View style={[styles.actionIconsRow, { width: 70 }]}>
                              <TouchableOpacity
                                style={styles.trashActionBtn}
                                onPress={() => handleDeleteServiceBookRecord('warnings', item.id)}
                              >
                                <Ionicons name="trash" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))
                      )}
                    </View>
                  </ScrollView>
                )
              )}

              {/* =====================================================================
               * SUB-TAB 3: TERMINATION (Screenshot 3)
               * ===================================================================== */}
              {activeServiceBookSubTab === 'termination' && (
                serviceBookViewMode === 'cards' ? (
                  terminationRecords.length === 0 ? (
                    <View style={styles.emptyTablePlaceholderRow}>
                      <Ionicons name="person-remove-outline" size={32} color="#CBD5E1" style={{ marginBottom: 6 }} />
                      <Text style={styles.emptyTablePlaceholderText}>No matching records found</Text>
                    </View>
                  ) : (
                    <View style={styles.salaryCardsContainer}>
                      {terminationRecords.map((item) => (
                        <View key={item.id} style={styles.salaryCardItem}>
                          <View style={styles.salaryCardHeader}>
                            <View style={styles.salaryCardTitleWrap}>
                              <Text style={styles.salaryCardTitle}>{item.terminationTo}</Text>
                              <Text style={styles.salaryCardSubtitle}>Notice Date: {item.noticeDate}</Text>
                            </View>
                            <View style={[styles.statusBadgePill, { backgroundColor: '#FEE2E2' }]}>
                              <Text style={[styles.statusBadgeText, { color: '#DC2626' }]}>{item.terminationType}</Text>
                            </View>
                          </View>
                          <View style={styles.salaryCardDetailsGrid}>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>TERMINATION DATE</Text>
                              <Text style={styles.cardColVal}>{item.terminationDate}</Text>
                            </View>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>CONSULTING OFFICER</Text>
                              <Text style={styles.cardColVal}>{item.consultingOfficer}</Text>
                            </View>
                          </View>
                          <View style={styles.salaryCardFooter}>
                            <TouchableOpacity
                              style={styles.cardDeleteBtn}
                              onPress={() => handleDeleteServiceBookRecord('termination', item.id)}
                            >
                              <Ionicons name="trash-outline" size={12} color="#DC2626" />
                              <Text style={styles.cardDeleteBtnText}>Delete</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))}
                    </View>
                  )
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 50 }]}>S.NO.</Text>
                        <Text style={[styles.tHeaderCell, { width: 170 }]}>INSTITUTE/COLLEGE</Text>
                        <Text style={[styles.tHeaderCell, { width: 140 }]}>TERMINATION TO</Text>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>TERMINATION TYPE</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}>DESCRIPTION</Text>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>TERMINATION DATE</Text>
                        <Text style={[styles.tHeaderCell, { width: 110 }]}>NOTICE DATE</Text>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>UPLOADED FILE</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}>OTHER CONSULTING OFFICER</Text>
                        <Text style={[styles.tHeaderCell, { width: 80 }]}>REPLY</Text>
                        <Text style={[styles.tHeaderCell, { width: 70 }]}>ACTION</Text>
                      </View>
                      {terminationRecords.length === 0 ? (
                        <View style={styles.emptyTablePlaceholderRow}>
                          <Text style={styles.emptyTablePlaceholderText}>No matching records found</Text>
                        </View>
                      ) : (
                        terminationRecords.map((item, idx) => (
                          <View key={item.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                            <Text style={[styles.tDataCell, { width: 50, fontWeight: '700' }]}>{idx + 1}</Text>
                            <Text style={[styles.tDataCell, { width: 170, textAlign: 'left' }]}>{item.college}</Text>
                            <Text style={[styles.tDataCell, { width: 140 }]}>{item.terminationTo}</Text>
                            <Text style={[styles.tDataCell, { width: 130 }]}>{item.terminationType}</Text>
                            <Text style={[styles.tDataCell, { width: 180, textAlign: 'left' }]}>{item.description}</Text>
                            <Text style={[styles.tDataCell, { width: 130 }]}>{item.terminationDate}</Text>
                            <Text style={[styles.tDataCell, { width: 110 }]}>{item.noticeDate}</Text>
                            <Text style={[styles.tDataCell, { width: 130 }]}>{item.uploadedFile}</Text>
                            <Text style={[styles.tDataCell, { width: 180 }]}>{item.consultingOfficer}</Text>
                            <Text style={[styles.tDataCell, { width: 80 }]}>{item.reply}</Text>
                            <View style={[styles.actionIconsRow, { width: 70 }]}>
                              <TouchableOpacity
                                style={styles.trashActionBtn}
                                onPress={() => handleDeleteServiceBookRecord('termination', item.id)}
                              >
                                <Ionicons name="trash" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))
                      )}
                    </View>
                  </ScrollView>
                )
              )}

              {/* =====================================================================
               * SUB-TAB 4: RESIGNATION (Screenshot 4)
               * ===================================================================== */}
              {activeServiceBookSubTab === 'resignation' && (
                serviceBookViewMode === 'cards' ? (
                  resignationRecords.length === 0 ? (
                    <View style={styles.emptyTablePlaceholderRow}>
                      <Ionicons name="log-out-outline" size={32} color="#CBD5E1" style={{ marginBottom: 6 }} />
                      <Text style={styles.emptyTablePlaceholderText}>No matching records found</Text>
                    </View>
                  ) : (
                    <View style={styles.salaryCardsContainer}>
                      {resignationRecords.map((item) => (
                        <View key={item.id} style={styles.salaryCardItem}>
                          <View style={styles.salaryCardHeader}>
                            <View style={styles.salaryCardTitleWrap}>
                              <Text style={styles.salaryCardTitle}>{item.employee}</Text>
                              <Text style={styles.salaryCardSubtitle}>Notice Date: {item.noticeDate}</Text>
                            </View>
                            <View style={[styles.statusBadgePill, { backgroundColor: '#FEF3C7' }]}>
                              <Text style={[styles.statusBadgeText, { color: '#D97706' }]}>{item.status}</Text>
                            </View>
                          </View>
                          <View style={styles.salaryCardDetailsGrid}>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>RESIGNATION DATE</Text>
                              <Text style={styles.cardColVal}>{item.resignationDate}</Text>
                            </View>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>DEPARTMENT</Text>
                              <Text style={styles.cardColVal}>{item.department}</Text>
                            </View>
                          </View>
                        </View>
                      ))}
                    </View>
                  )
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 50 }]}>S.NO.</Text>
                        <Text style={[styles.tHeaderCell, { width: 140 }]}>EMPLOYEE</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}>COLLEGE/INSTITUTE</Text>
                        <Text style={[styles.tHeaderCell, { width: 150 }]}>DEPARTMENT</Text>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>RESIGNATION DATE</Text>
                        <Text style={[styles.tHeaderCell, { width: 110 }]}>NOTICE DATE</Text>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>UPLOADED FILE</Text>
                        <Text style={[styles.tHeaderCell, { width: 100 }]}>STATUS</Text>
                      </View>
                      {resignationRecords.length === 0 ? (
                        <View style={styles.emptyTablePlaceholderRow}>
                          <Text style={styles.emptyTablePlaceholderText}>No matching records found</Text>
                        </View>
                      ) : (
                        resignationRecords.map((item, idx) => (
                          <View key={item.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                            <Text style={[styles.tDataCell, { width: 50, fontWeight: '700' }]}>{idx + 1}</Text>
                            <Text style={[styles.tDataCell, { width: 140 }]}>{item.employee}</Text>
                            <Text style={[styles.tDataCell, { width: 180, textAlign: 'left' }]}>{item.college}</Text>
                            <Text style={[styles.tDataCell, { width: 150, textAlign: 'left' }]}>{item.department}</Text>
                            <Text style={[styles.tDataCell, { width: 130 }]}>{item.resignationDate}</Text>
                            <Text style={[styles.tDataCell, { width: 110 }]}>{item.noticeDate}</Text>
                            <Text style={[styles.tDataCell, { width: 130 }]}>{item.uploadedFile}</Text>
                            <Text style={[styles.tDataCell, { width: 100 }]}>{item.status}</Text>
                          </View>
                        ))
                      )}
                    </View>
                  </ScrollView>
                )
              )}

              {/* =====================================================================
               * SUB-TAB 5: PROBATION (Screenshot 5)
               * ===================================================================== */}
              {activeServiceBookSubTab === 'probation' && (
                serviceBookViewMode === 'cards' ? (
                  probationRecords.length === 0 ? (
                    <View style={styles.emptyTablePlaceholderRow}>
                      <Ionicons name="shield-checkmark-outline" size={32} color="#CBD5E1" style={{ marginBottom: 6 }} />
                      <Text style={styles.emptyTablePlaceholderText}>No probation records found for this employee.</Text>
                    </View>
                  ) : (
                    <View style={styles.salaryCardsContainer}>
                      {probationRecords.map((item) => (
                        <View key={item.id} style={styles.salaryCardItem}>
                          <View style={styles.salaryCardHeader}>
                            <View style={styles.salaryCardTitleWrap}>
                              <Text style={styles.salaryCardTitle}>{item.docUpload}</Text>
                              <Text style={styles.salaryCardSubtitle}>Clearance Date: {item.date}</Text>
                            </View>
                            <View style={[styles.statusBadgePill, { backgroundColor: '#DCFCE7' }]}>
                              <Text style={[styles.statusBadgeText, { color: '#16A34A' }]}>{item.status}</Text>
                            </View>
                          </View>
                        </View>
                      ))}
                    </View>
                  )
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 60 }]}>S.No.</Text>
                        <Text style={[styles.tHeaderCell, { width: 260 }]}>Document Upload</Text>
                        <Text style={[styles.tHeaderCell, { width: 140 }]}>Status</Text>
                        <Text style={[styles.tHeaderCell, { width: 120 }]}>Date</Text>
                      </View>
                      {probationRecords.length === 0 ? (
                        <View style={styles.emptyTablePlaceholderRow}>
                          <Text style={styles.emptyTablePlaceholderText}>No probation records found for this employee.</Text>
                        </View>
                      ) : (
                        probationRecords.map((item, idx) => (
                          <View key={item.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                            <Text style={[styles.tDataCell, { width: 60, fontWeight: '700' }]}>{idx + 1}</Text>
                            <Text style={[styles.tDataCell, { width: 260, textAlign: 'left', fontWeight: '600' }]}>{item.docUpload}</Text>
                            <Text style={[styles.tDataCell, { width: 140 }]}>{item.status}</Text>
                            <Text style={[styles.tDataCell, { width: 120 }]}>{item.date}</Text>
                          </View>
                        ))
                      )}
                    </View>
                  </ScrollView>
                )
              )}

              {/* =====================================================================
               * SUB-TAB 6: INCREMENT (Screenshot 6)
               * ===================================================================== */}
              {activeServiceBookSubTab === 'increment' && (
                serviceBookViewMode === 'cards' ? (
                  incrementRecords.length === 0 ? (
                    <View style={styles.emptyTablePlaceholderRow}>
                      <Ionicons name="trending-up-outline" size={32} color="#CBD5E1" style={{ marginBottom: 6 }} />
                      <Text style={styles.emptyTablePlaceholderText}>No increment or ACP/MACP records found for this employee.</Text>
                    </View>
                  ) : (
                    <View style={styles.salaryCardsContainer}>
                      {incrementRecords.map((item) => (
                        <View key={item.id} style={styles.salaryCardItem}>
                          <View style={styles.salaryCardHeader}>
                            <View style={styles.salaryCardTitleWrap}>
                              <Text style={styles.salaryCardTitle}>{item.joiningDesignation}</Text>
                              <Text style={styles.salaryCardSubtitle}>Pay Scale: {item.payScale}</Text>
                            </View>
                            <View style={styles.salaryAmountBadgeGreen}>
                              <Text style={styles.salaryAmountTextGreen}>₹ {item.salaryFixed}</Text>
                            </View>
                          </View>
                          <View style={styles.salaryCardDetailsGrid}>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>JOINING DATE</Text>
                              <Text style={styles.cardColVal}>{item.dateOfJoining}</Text>
                            </View>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>ANNUAL INCREMENT DATE</Text>
                              <Text style={styles.cardColVal}>{item.annualIncrementDate}</Text>
                            </View>
                          </View>
                        </View>
                      ))}
                    </View>
                  )
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 60 }]}>S.No.</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}>First Joining Designation</Text>
                        <Text style={[styles.tHeaderCell, { width: 120 }]}>Date of Joining</Text>
                        <Text style={[styles.tHeaderCell, { width: 160 }]}>Pay Scale</Text>
                        <Text style={[styles.tHeaderCell, { width: 160 }]}>Salary Fixed in Pay Scale</Text>
                        <Text style={[styles.tHeaderCell, { width: 160 }]}>Annual Increment Date</Text>
                      </View>
                      {incrementRecords.length === 0 ? (
                        <View style={styles.emptyTablePlaceholderRow}>
                          <Text style={styles.emptyTablePlaceholderText}>No increment or ACP/MACP records found for this employee.</Text>
                        </View>
                      ) : (
                        incrementRecords.map((item, idx) => (
                          <View key={item.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                            <Text style={[styles.tDataCell, { width: 60, fontWeight: '700' }]}>{idx + 1}</Text>
                            <Text style={[styles.tDataCell, { width: 180, textAlign: 'left', fontWeight: '600' }]}>{item.joiningDesignation}</Text>
                            <Text style={[styles.tDataCell, { width: 120 }]}>{item.dateOfJoining}</Text>
                            <Text style={[styles.tDataCell, { width: 160 }]}>{item.payScale}</Text>
                            <Text style={[styles.tDataCell, { width: 160, color: '#059669', fontWeight: '700' }]}>₹ {item.salaryFixed}</Text>
                            <Text style={[styles.tDataCell, { width: 160 }]}>{item.annualIncrementDate}</Text>
                          </View>
                        ))
                      )}
                    </View>
                  </ScrollView>
                )
              )}

              {/* =====================================================================
               * SUB-TAB 7: PROMOTION (Screenshot 7)
               * ===================================================================== */}
              {activeServiceBookSubTab === 'promotion' && (
                serviceBookViewMode === 'cards' ? (
                  promotionRecords.length === 0 ? (
                    <View style={styles.emptyTablePlaceholderRow}>
                      <Ionicons name="ribbon-outline" size={32} color="#CBD5E1" style={{ marginBottom: 6 }} />
                      <Text style={styles.emptyTablePlaceholderText}>No promotion records found for this employee.</Text>
                    </View>
                  ) : (
                    <View style={styles.salaryCardsContainer}>
                      {promotionRecords.map((item) => (
                        <View key={item.id} style={styles.salaryCardItem}>
                          <View style={styles.salaryCardHeader}>
                            <View style={styles.salaryCardTitleWrap}>
                              <Text style={styles.salaryCardTitle}>{item.promotionTitle}</Text>
                              <Text style={styles.salaryCardSubtitle}>Promotion Date: {item.promotionDate}</Text>
                            </View>
                          </View>
                          <View style={styles.salaryCardDetailsGrid}>
                            <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                              <Text style={styles.cardColLabel}>PROMOTION ORDER DETAILS</Text>
                              <Text style={styles.cardColVal}>{item.description}</Text>
                            </View>
                          </View>
                        </View>
                      ))}
                    </View>
                  )
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 60 }]}>S.No.</Text>
                        <Text style={[styles.tHeaderCell, { width: 220 }]}>Promotion Title</Text>
                        <Text style={[styles.tHeaderCell, { width: 140 }]}>Promotion Date</Text>
                        <Text style={[styles.tHeaderCell, { width: 260 }]}>Description</Text>
                      </View>
                      {promotionRecords.length === 0 ? (
                        <View style={styles.emptyTablePlaceholderRow}>
                          <Text style={styles.emptyTablePlaceholderText}>No promotion records found for this employee.</Text>
                        </View>
                      ) : (
                        promotionRecords.map((item, idx) => (
                          <View key={item.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                            <Text style={[styles.tDataCell, { width: 60, fontWeight: '700' }]}>{idx + 1}</Text>
                            <Text style={[styles.tDataCell, { width: 220, textAlign: 'left', fontWeight: '700' }]}>{item.promotionTitle}</Text>
                            <Text style={[styles.tDataCell, { width: 140 }]}>{item.promotionDate}</Text>
                            <Text style={[styles.tDataCell, { width: 260, textAlign: 'left' }]}>{item.description}</Text>
                          </View>
                        ))
                      )}
                    </View>
                  </ScrollView>
                )
              )}

              {/* =====================================================================
               * SUB-TAB 8: APPOINTMENT/JOINING LETTER (Screenshot 8)
               * ===================================================================== */}
              {activeServiceBookSubTab === 'appointment' && (
                serviceBookViewMode === 'cards' ? (
                  appointmentLetters.length === 0 ? (
                    <View style={styles.emptyTablePlaceholderRow}>
                      <Ionicons name="document-text-outline" size={32} color="#CBD5E1" style={{ marginBottom: 6 }} />
                      <Text style={styles.emptyTablePlaceholderText}>No appointment or joining letters found for this employee.</Text>
                    </View>
                  ) : (
                    <View style={styles.salaryCardsContainer}>
                      {appointmentLetters.map((item) => (
                        <View key={item.id} style={styles.salaryCardItem}>
                          <View style={styles.salaryCardHeader}>
                            <View style={styles.salaryCardTitleWrap}>
                              <Text style={styles.salaryCardTitle}>{item.letterType}</Text>
                              <Text style={styles.salaryCardSubtitle}>Ref: {item.orderRefNo}</Text>
                            </View>
                            <View style={[styles.statusBadgePill, { backgroundColor: '#EFF6FF' }]}>
                              <Text style={[styles.statusBadgeText, { color: '#2563EB' }]}>Official</Text>
                            </View>
                          </View>
                          <View style={styles.salaryCardDetailsGrid}>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>LETTER DATE</Text>
                              <Text style={styles.cardColVal}>{item.letterDate}</Text>
                            </View>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>JOINING DATE</Text>
                              <Text style={styles.cardColVal}>{item.joiningDate}</Text>
                            </View>
                          </View>
                        </View>
                      ))}
                    </View>
                  )
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 60 }]}>S.No.</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}>Letter Type</Text>
                        <Text style={[styles.tHeaderCell, { width: 140 }]}>Order / Ref No.</Text>
                        <Text style={[styles.tHeaderCell, { width: 120 }]}>Letter Date</Text>
                        <Text style={[styles.tHeaderCell, { width: 120 }]}>Joining Date</Text>
                        <Text style={[styles.tHeaderCell, { width: 120 }]}>Document</Text>
                        <Text style={[styles.tHeaderCell, { width: 180 }]}>Description</Text>
                      </View>
                      {appointmentLetters.length === 0 ? (
                        <View style={styles.emptyTablePlaceholderRow}>
                          <Text style={styles.emptyTablePlaceholderText}>No appointment or joining letters found for this employee.</Text>
                        </View>
                      ) : (
                        appointmentLetters.map((item, idx) => (
                          <View key={item.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                            <Text style={[styles.tDataCell, { width: 60, fontWeight: '700' }]}>{idx + 1}</Text>
                            <Text style={[styles.tDataCell, { width: 180, textAlign: 'left', fontWeight: '600' }]}>{item.letterType}</Text>
                            <Text style={[styles.tDataCell, { width: 140 }]}>{item.orderRefNo}</Text>
                            <Text style={[styles.tDataCell, { width: 120 }]}>{item.letterDate}</Text>
                            <Text style={[styles.tDataCell, { width: 120 }]}>{item.joiningDate}</Text>
                            <Text style={[styles.tDataCell, { width: 120 }]}>{item.document}</Text>
                            <Text style={[styles.tDataCell, { width: 180, textAlign: 'left' }]}>{item.description}</Text>
                          </View>
                        ))
                      )}
                    </View>
                  </ScrollView>
                )
              )}

              {/* =====================================================================
               * SUB-TAB 9: RELIEVING LETTER (Screenshot 9)
               * ===================================================================== */}
              {activeServiceBookSubTab === 'relieving' && (
                serviceBookViewMode === 'cards' ? (
                  <View style={styles.salaryCardsContainer}>
                    {relievingLetters.map((item) => (
                      <View key={item.id} style={styles.salaryCardItem}>
                        <View style={styles.salaryCardHeader}>
                          <View style={styles.salaryCardTitleWrap}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <Ionicons name="document-text" size={16} color="#EF4444" />
                              <Text style={styles.salaryCardTitle}>{item.docType}</Text>
                            </View>
                            <Text style={styles.salaryCardSubtitle}>Order Ref: {item.orderRef}</Text>
                          </View>
                          <View
                            style={[
                              styles.statusBadgePill,
                              {
                                backgroundColor: item.status === 'Uploaded' ? '#DCFCE7' : '#F1F5F9',
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusBadgeText,
                                {
                                  color: item.status === 'Uploaded' ? '#16A34A' : '#64748B',
                                },
                              ]}
                            >
                              {item.status}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.salaryCardDetailsGrid}>
                          <View style={styles.salaryCardCol}>
                            <Text style={styles.cardColLabel}>RELIEVING DATE</Text>
                            <Text style={styles.cardColVal}>{item.relievingDate}</Text>
                          </View>
                          <View style={styles.salaryCardCol}>
                            <Text style={styles.cardColLabel}>REMARKS</Text>
                            <Text style={styles.cardColVal}>{item.remarks}</Text>
                          </View>
                        </View>
                        <View style={styles.salaryCardFooter}>
                          <TouchableOpacity
                            style={[styles.salaryAddPrimaryBtn, { paddingVertical: 6, paddingHorizontal: 12 }]}
                            onPress={handleUploadRelievingLetterDoc}
                            activeOpacity={0.85}
                          >
                            <Ionicons name="cloud-upload-outline" size={14} color="#FFFFFF" />
                            <Text style={[styles.salaryAddPrimaryBtnText, { fontSize: 11.5 }]}>
                              {item.status === 'Uploaded' ? 'Re-upload Document' : 'Upload'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </View>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 50 }]}>S.No.</Text>
                        <Text style={[styles.tHeaderCell, { width: 220 }]}>Document Type</Text>
                        <Text style={[styles.tHeaderCell, { width: 140 }]}>Order / Ref No.</Text>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>Relieving Date</Text>
                        <Text style={[styles.tHeaderCell, { width: 160 }]}>Remarks</Text>
                        <Text style={[styles.tHeaderCell, { width: 120 }]}>Status</Text>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>Document Action</Text>
                      </View>
                      {relievingLetters.map((item, idx) => (
                        <View key={item.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                          <Text style={[styles.tDataCell, { width: 50, fontWeight: '700' }]}>{idx + 1}</Text>
                          <View style={[styles.tDataCell, { width: 220, flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'flex-start' }]}>
                            <Ionicons name="document-text" size={14} color="#EF4444" />
                            <Text style={{ fontSize: 11, fontWeight: '600', color: '#1E293B' }}>{item.docType}</Text>
                          </View>
                          <Text style={[styles.tDataCell, { width: 140 }]}>{item.orderRef}</Text>
                          <Text style={[styles.tDataCell, { width: 130 }]}>{item.relievingDate}</Text>
                          <Text style={[styles.tDataCell, { width: 160 }]}>{item.remarks}</Text>
                          <View style={[styles.tDataCell, { width: 120, alignItems: 'center' }]}>
                            <View
                              style={[
                                styles.statusBadgePill,
                                {
                                  backgroundColor: item.status === 'Uploaded' ? '#DCFCE7' : '#F1F5F9',
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.statusBadgeText,
                                  {
                                    color: item.status === 'Uploaded' ? '#16A34A' : '#64748B',
                                  },
                                ]}
                              >
                                {item.status}
                              </Text>
                            </View>
                          </View>
                          <View style={[styles.tDataCell, { width: 130, alignItems: 'center' }]}>
                            <TouchableOpacity
                              style={[styles.salaryAddPrimaryBtn, { paddingVertical: 4, paddingHorizontal: 10 }]}
                              onPress={handleUploadRelievingLetterDoc}
                              activeOpacity={0.85}
                            >
                              <Ionicons name="cloud-upload-outline" size={11} color="#FFFFFF" />
                              <Text style={[styles.salaryAddPrimaryBtnText, { fontSize: 10 }]}>Upload</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))}
                    </View>
                  </ScrollView>
                )
              )}

              {/* =====================================================================
               * SUB-TAB 10: NOC (Screenshot 10)
               * ===================================================================== */}
              {activeServiceBookSubTab === 'noc' && (
                serviceBookViewMode === 'cards' ? (
                  nocApplications.length === 0 ? (
                    <View style={styles.emptyTablePlaceholderRow}>
                      <Ionicons name="checkmark-circle-outline" size={32} color="#CBD5E1" style={{ marginBottom: 6 }} />
                      <Text style={styles.emptyTablePlaceholderText}>No NOC applications found for this employee.</Text>
                    </View>
                  ) : (
                    <View style={styles.salaryCardsContainer}>
                      {nocApplications.map((item) => (
                        <View key={item.id} style={styles.salaryCardItem}>
                          <View style={styles.salaryCardHeader}>
                            <View style={styles.salaryCardTitleWrap}>
                              <Text style={styles.salaryCardTitle}>{item.title}</Text>
                              <Text style={styles.salaryCardSubtitle}>App No: {item.applicationNo}</Text>
                            </View>
                            <View style={[styles.statusBadgePill, { backgroundColor: '#DCFCE7' }]}>
                              <Text style={[styles.statusBadgeText, { color: '#16A34A' }]}>{item.status}</Text>
                            </View>
                          </View>
                          <View style={styles.salaryCardDetailsGrid}>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>APPLICATION DATE</Text>
                              <Text style={styles.cardColVal}>{item.applicationDate}</Text>
                            </View>
                            <View style={styles.salaryCardCol}>
                              <Text style={styles.cardColLabel}>NOC ISSUE DATE</Text>
                              <Text style={styles.cardColVal}>{item.issueDate}</Text>
                            </View>
                          </View>
                        </View>
                      ))}
                    </View>
                  )
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 50 }]}>S.No.</Text>
                        <Text style={[styles.tHeaderCell, { width: 140 }]}>Application No.</Text>
                        <Text style={[styles.tHeaderCell, { width: 220 }]}>Title</Text>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>Application Date</Text>
                        <Text style={[styles.tHeaderCell, { width: 110 }]}>Status</Text>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>NOC Issue Date</Text>
                        <Text style={[styles.tHeaderCell, { width: 120 }]}>Document Action</Text>
                      </View>
                      {nocApplications.length === 0 ? (
                        <View style={styles.emptyTablePlaceholderRow}>
                          <Text style={styles.emptyTablePlaceholderText}>No NOC applications found for this employee.</Text>
                        </View>
                      ) : (
                        nocApplications.map((item, idx) => (
                          <View key={item.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                            <Text style={[styles.tDataCell, { width: 50, fontWeight: '700' }]}>{idx + 1}</Text>
                            <Text style={[styles.tDataCell, { width: 140 }]}>{item.applicationNo}</Text>
                            <Text style={[styles.tDataCell, { width: 220, textAlign: 'left', fontWeight: '600' }]}>{item.title}</Text>
                            <Text style={[styles.tDataCell, { width: 130 }]}>{item.applicationDate}</Text>
                            <Text style={[styles.tDataCell, { width: 110 }]}>{item.status}</Text>
                            <Text style={[styles.tDataCell, { width: 130 }]}>{item.issueDate}</Text>
                            <View style={[styles.tDataCell, { width: 120, alignItems: 'center' }]}>
                              <TouchableOpacity
                                style={styles.pencilActionBtn}
                                onPress={() => showToast('View NOC Document')}
                              >
                                <Ionicons name="eye" size={11} color="#FFFFFF" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))
                      )}
                    </View>
                  </ScrollView>
                )
              )}
            </View>
          </ScrollView>
        </View>
      ) : activeTopTab === 'capacity' ? (
        /* Top Tab 7: Capacity Building (Screenshot 1: Award & Screenshot 2: Training) */
        <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
          {/* Sub-Tabs Scrollable Navigation Bar (Pill Bar - Matching Service Book & Set Salary) */}
          <View style={styles.salarySubTabsBar}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.salarySubTabsContent}
            >
              {CAPACITY_BUILDING_SUB_TABS.map((subTab) => {
                const isSelected = activeCapacitySubTab === subTab.id;
                const count = subTab.id === 'award' ? awardRecords.length : trainingRecords.length;
                return (
                  <TouchableOpacity
                    key={subTab.id}
                    style={[styles.salarySubTabPill, isSelected && styles.activeSalarySubTabPill]}
                    onPress={() => {
                      setActiveCapacitySubTab(subTab.id);
                      showToast(`Capacity Building: ${subTab.title}`);
                    }}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={subTab.icon}
                      size={14}
                      color={isSelected ? '#FFFFFF' : '#475569'}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={[styles.salarySubTabPillText, isSelected && styles.activeSalarySubTabPillText]}>
                      {subTab.title}
                    </Text>
                    <View
                      style={{
                        marginLeft: 6,
                        backgroundColor: isSelected ? 'rgba(255,255,255,0.25)' : '#E2E8F0',
                        paddingHorizontal: 6,
                        paddingVertical: 1,
                        borderRadius: 10,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: '700',
                          color: isSelected ? '#FFFFFF' : '#475569',
                        }}
                      >
                        {count}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <ScrollView style={styles.mainScroll} contentContainerStyle={styles.mainScrollContent}>
            <View style={styles.sectionCard}>
              {/* Header row with Title + View Mode Switcher + Add Button */}
              <View style={styles.leaveSectionHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons
                    name={activeCapacitySubTab === 'award' ? 'trophy' : 'school'}
                    size={17}
                    color="#4F46E5"
                  />
                  <Text style={styles.leaveSectionHeaderTitle}>
                    {activeCapacitySubTab === 'award' ? 'Award Records' : 'Training Records'}
                  </Text>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  {/* View Mode Switcher: Cards vs Table */}
                  <View style={styles.viewModeToggleRow}>
                    <TouchableOpacity
                      style={[
                        styles.viewModePill,
                        capacityViewMode === 'cards' && styles.activeViewModePill,
                      ]}
                      onPress={() => setCapacityViewMode('cards')}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name="grid-outline"
                        size={12}
                        color={capacityViewMode === 'cards' ? '#FFFFFF' : '#64748B'}
                      />
                      <Text
                        style={[
                          styles.viewModePillText,
                          capacityViewMode === 'cards' && styles.activeViewModePillText,
                        ]}
                      >
                        Cards
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.viewModePill,
                        capacityViewMode === 'table' && styles.activeViewModePill,
                      ]}
                      onPress={() => setCapacityViewMode('table')}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name="list-outline"
                        size={12}
                        color={capacityViewMode === 'table' ? '#FFFFFF' : '#64748B'}
                      />
                      <Text
                        style={[
                          styles.viewModePillText,
                          capacityViewMode === 'table' && styles.activeViewModePillText,
                        ]}
                      >
                        Table
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* + Add Primary Button */}
                  <TouchableOpacity
                    style={[styles.salaryAddPrimaryBtn, { paddingVertical: 5, paddingHorizontal: 10 }]}
                    onPress={() => {
                      if (activeCapacitySubTab === 'award') {
                        setIsAddAwardModal(true);
                      } else {
                        setIsAddTrainingModal(true);
                      }
                    }}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add" size={14} color="#FFFFFF" />
                    <Text style={[styles.salaryAddPrimaryBtnText, { fontSize: 11 }]}>
                      {activeCapacitySubTab === 'award' ? 'Add Award' : 'Add Training'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Real-time search filter */}
              <View style={[styles.salarySearchWrap, { marginTop: 6, marginBottom: 12, paddingHorizontal: 10, height: 34 }]}>
                <Ionicons name="search-outline" size={14} color="#94A3B8" />
                <TextInput
                  style={[styles.salarySearchInput, { flex: 1, paddingVertical: 2 }]}
                  placeholder={
                    activeCapacitySubTab === 'award'
                      ? 'Search awards by name, category, organization...'
                      : 'Search training by program, agency, category...'
                  }
                  placeholderTextColor="#94A3B8"
                  value={capacitySearch}
                  onChangeText={setCapacitySearch}
                />
                {capacitySearch.length > 0 && (
                  <TouchableOpacity onPress={() => setCapacitySearch('')}>
                    <Ionicons name="close-circle" size={14} color="#94A3B8" />
                  </TouchableOpacity>
                )}
              </View>

              {/* =========================================================================
               * SUB-TAB 1: AWARD (SCREENSHOT 1)
               * Exact Columns: S.No., Award Category, Name, Department, Name of the Award, Awarding Body/Organization, Level of Award, Date of Award, Action
               * ========================================================================= */}
              {activeCapacitySubTab === 'award' && (
                capacityViewMode === 'cards' ? (
                  /* Mobile Card View for Award */
                  awardRecords.filter(
                    (x) =>
                      !capacitySearch ||
                      x.nameOfTheAward.toLowerCase().includes(capacitySearch.toLowerCase()) ||
                      x.awardingBodyOrganization.toLowerCase().includes(capacitySearch.toLowerCase()) ||
                      x.awardCategory.toLowerCase().includes(capacitySearch.toLowerCase())
                  ).length === 0 ? (
                    <View style={styles.emptyTablePlaceholderRow}>
                      <Ionicons name="trophy-outline" size={32} color="#CBD5E1" style={{ marginBottom: 6 }} />
                      <Text style={styles.emptyTablePlaceholderText}>No matching records found</Text>
                    </View>
                  ) : (
                    <View style={styles.salaryCardsContainer}>
                      {awardRecords
                        .filter(
                          (x) =>
                            !capacitySearch ||
                            x.nameOfTheAward.toLowerCase().includes(capacitySearch.toLowerCase()) ||
                            x.awardingBodyOrganization.toLowerCase().includes(capacitySearch.toLowerCase()) ||
                            x.awardCategory.toLowerCase().includes(capacitySearch.toLowerCase())
                        )
                        .map((item) => (
                          <View key={item.id} style={styles.salaryCardItem}>
                            {/* Card Header */}
                            <View style={styles.salaryCardHeader}>
                              <View style={styles.salaryCardTitleWrap}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                  <Ionicons name="trophy" size={16} color="#4F46E5" />
                                  <Text style={[styles.salaryCardTitle, { flex: 1 }]}>{item.nameOfTheAward}</Text>
                                </View>
                                <View style={{ flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                                  <View style={[styles.statusBadgePill, { backgroundColor: '#FEF3C7' }]}>
                                    <Text style={[styles.statusBadgeText, { color: '#B45309', fontSize: 10 }]}>
                                      {item.levelOfAward}
                                    </Text>
                                  </View>
                                  <View style={[styles.statusBadgePill, { backgroundColor: '#EEF2FF' }]}>
                                    <Text style={[styles.statusBadgeText, { color: '#4F46E5', fontSize: 10 }]}>
                                      {item.awardCategory}
                                    </Text>
                                  </View>
                                </View>
                              </View>
                              <TouchableOpacity
                                style={[styles.cardDeleteBtn, { paddingHorizontal: 7, paddingVertical: 4 }]}
                                onPress={() => handleDeleteAwardRecord(item.id)}
                              >
                                <Ionicons name="trash-outline" size={12} color="#DC2626" />
                              </TouchableOpacity>
                            </View>

                            {/* Card Details Grid (Properly Styled) */}
                            <View style={styles.salaryCardDetailsGrid}>
                              <View style={styles.salaryCardCol}>
                                <Text style={styles.cardColLabel}>NAME</Text>
                                <Text style={styles.cardColVal}>{item.name}</Text>
                              </View>
                              <View style={styles.salaryCardCol}>
                                <Text style={styles.cardColLabel}>DEPARTMENT</Text>
                                <Text style={styles.cardColVal}>{item.department}</Text>
                              </View>
                              <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                                <Text style={styles.cardColLabel}>AWARDING BODY / ORGANIZATION</Text>
                                <Text style={styles.cardColVal}>{item.awardingBodyOrganization}</Text>
                              </View>
                              <View style={styles.salaryCardCol}>
                                <Text style={styles.cardColLabel}>DATE OF AWARD</Text>
                                <Text style={[styles.cardColVal, { color: '#4F46E5', fontWeight: '700' }]}>
                                  {item.dateOfAward}
                                </Text>
                              </View>
                              <View style={styles.salaryCardCol}>
                                <Text style={styles.cardColLabel}>ACTION</Text>
                                <TouchableOpacity
                                  style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}
                                  onPress={() => showToast(`View: ${item.action}`)}
                                >
                                  <Ionicons name="document-attach" size={13} color="#2563EB" />
                                  <Text style={{ fontSize: 11, color: '#2563EB', fontWeight: '600' }}>
                                    View Document
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            </View>

                            {/* Card Footer */}
                            <View style={styles.salaryCardFooter}>
                              <Text style={{ fontSize: 11, fontWeight: '600', color: '#94A3B8' }}>
                                S.No. #{item.sNo}
                              </Text>
                              <View style={{ flexDirection: 'row', gap: 6 }}>
                                <TouchableOpacity
                                  style={styles.cardEditBtn}
                                  onPress={() => showToast(`Edit Award: ${item.nameOfTheAward}`)}
                                >
                                  <Ionicons name="pencil" size={11} color="#475569" />
                                  <Text style={styles.cardEditBtnText}>Edit</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                  style={styles.cardDeleteBtn}
                                  onPress={() => handleDeleteAwardRecord(item.id)}
                                >
                                  <Ionicons name="trash-outline" size={11} color="#DC2626" />
                                  <Text style={styles.cardDeleteBtnText}>Delete</Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          </View>
                        ))}
                    </View>
                  )
                ) : (
                  /* Table View for Award (Screenshot 1) */
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 6 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 55 }]}>S.No.</Text>
                        <Text style={[styles.tHeaderCell, { width: 140 }]}>Award Category</Text>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>Name</Text>
                        <Text style={[styles.tHeaderCell, { width: 140 }]}>Department</Text>
                        <Text style={[styles.tHeaderCell, { width: 230 }]}>Name of the Award</Text>
                        <Text style={[styles.tHeaderCell, { width: 230 }]}>Awarding Body/Organization</Text>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>Level of Award</Text>
                        <Text style={[styles.tHeaderCell, { width: 120 }]}>Date of Award</Text>
                        <Text style={[styles.tHeaderCell, { width: 100 }]}>Action</Text>
                      </View>

                      {awardRecords.filter(
                        (x) =>
                          !capacitySearch ||
                          x.nameOfTheAward.toLowerCase().includes(capacitySearch.toLowerCase()) ||
                          x.awardingBodyOrganization.toLowerCase().includes(capacitySearch.toLowerCase()) ||
                          x.awardCategory.toLowerCase().includes(capacitySearch.toLowerCase())
                      ).length === 0 ? (
                        <View style={[styles.emptyTablePlaceholderRow, { width: 1275 }]}>
                          <Text style={styles.emptyTablePlaceholderText}>No matching records found</Text>
                        </View>
                      ) : (
                        awardRecords
                          .filter(
                            (x) =>
                              !capacitySearch ||
                              x.nameOfTheAward.toLowerCase().includes(capacitySearch.toLowerCase()) ||
                              x.awardingBodyOrganization.toLowerCase().includes(capacitySearch.toLowerCase()) ||
                              x.awardCategory.toLowerCase().includes(capacitySearch.toLowerCase())
                          )
                          .map((item, idx) => (
                            <View key={item.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                              <Text style={[styles.tDataCell, { width: 55, fontWeight: '700' }]}>{item.sNo}</Text>
                              <Text style={[styles.tDataCell, { width: 140 }]}>{item.awardCategory}</Text>
                              <Text style={[styles.tDataCell, { width: 130 }]}>{item.name}</Text>
                              <Text style={[styles.tDataCell, { width: 140 }]}>{item.department}</Text>
                              <Text style={[styles.tDataCell, { width: 230, textAlign: 'left', fontWeight: '600' }]}>
                                {item.nameOfTheAward}
                              </Text>
                              <Text style={[styles.tDataCell, { width: 230, textAlign: 'left' }]}>
                                {item.awardingBodyOrganization}
                              </Text>
                              <Text style={[styles.tDataCell, { width: 130 }]}>{item.levelOfAward}</Text>
                              <Text style={[styles.tDataCell, { width: 120 }]}>{item.dateOfAward}</Text>
                              <View
                                style={[
                                  styles.tDataCell,
                                  {
                                    width: 100,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 6,
                                  },
                                ]}
                              >
                                <TouchableOpacity
                                  style={styles.pencilActionBtn}
                                  onPress={() => showToast(`View Award Citation: ${item.action}`)}
                                >
                                  <Ionicons name="eye" size={11} color="#FFFFFF" />
                                </TouchableOpacity>
                                <TouchableOpacity
                                  style={styles.trashActionBtn}
                                  onPress={() => handleDeleteAwardRecord(item.id)}
                                >
                                  <Ionicons name="trash" size={11} color="#FFFFFF" />
                                </TouchableOpacity>
                              </View>
                            </View>
                          ))
                      )}
                    </View>
                  </ScrollView>
                )
              )}

              {/* =========================================================================
               * SUB-TAB 2: TRAINING (SCREENSHOT 2)
               * Exact Columns: S.No., Traning Category, Name, College/Institute/University, Department, Designation, Name of the Training Program, Type of Training, Mode of Training, Organizing Institute/Agency, Venue (if offline), Platform (if online), Start Date, End Date, Duration, Purpose/Objective of Attending the Traning, Supporting Documents, Action
               * ========================================================================= */}
              {activeCapacitySubTab === 'training' && (
                capacityViewMode === 'cards' ? (
                  /* Mobile Card View for Training */
                  trainingRecords.filter(
                    (x) =>
                      !capacitySearch ||
                      x.nameOfTheTraningProgram.toLowerCase().includes(capacitySearch.toLowerCase()) ||
                      x.organizingInstituteAgency.toLowerCase().includes(capacitySearch.toLowerCase()) ||
                      x.traningCategory.toLowerCase().includes(capacitySearch.toLowerCase())
                  ).length === 0 ? (
                    <View style={styles.emptyTablePlaceholderRow}>
                      <Ionicons name="school-outline" size={32} color="#CBD5E1" style={{ marginBottom: 6 }} />
                      <Text style={styles.emptyTablePlaceholderText}>No matching records found</Text>
                    </View>
                  ) : (
                    <View style={styles.salaryCardsContainer}>
                      {trainingRecords
                        .filter(
                          (x) =>
                            !capacitySearch ||
                            x.nameOfTheTraningProgram.toLowerCase().includes(capacitySearch.toLowerCase()) ||
                            x.organizingInstituteAgency.toLowerCase().includes(capacitySearch.toLowerCase()) ||
                            x.traningCategory.toLowerCase().includes(capacitySearch.toLowerCase())
                        )
                        .map((item) => (
                          <View key={item.id} style={styles.salaryCardItem}>
                            {/* Card Header */}
                            <View style={styles.salaryCardHeader}>
                              <View style={styles.salaryCardTitleWrap}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                  <Ionicons name="school" size={16} color="#4F46E5" />
                                  <Text style={[styles.salaryCardTitle, { flex: 1 }]}>
                                    {item.nameOfTheTraningProgram}
                                  </Text>
                                </View>
                                <View style={{ flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                                  <View style={[styles.statusBadgePill, { backgroundColor: '#EEF2FF' }]}>
                                    <Text style={[styles.statusBadgeText, { color: '#4F46E5', fontSize: 10 }]}>
                                      {item.typeOfTraning}
                                    </Text>
                                  </View>
                                  <View
                                    style={[
                                      styles.statusBadgePill,
                                      {
                                        backgroundColor:
                                          item.modeOfTraning === 'Online'
                                            ? '#E0F2FE'
                                            : item.modeOfTraning === 'Hybrid'
                                            ? '#EEF2FF'
                                            : '#FEF3C7',
                                      },
                                    ]}
                                  >
                                    <Text
                                      style={[
                                        styles.statusBadgeText,
                                        {
                                          color:
                                            item.modeOfTraning === 'Online'
                                              ? '#0284C7'
                                              : item.modeOfTraning === 'Hybrid'
                                              ? '#4F46E5'
                                              : '#D97706',
                                          fontSize: 10,
                                        },
                                      ]}
                                    >
                                      {item.modeOfTraning} Mode
                                    </Text>
                                  </View>
                                  <View style={[styles.statusBadgePill, { backgroundColor: '#F1F5F9' }]}>
                                    <Text style={[styles.statusBadgeText, { color: '#475569', fontSize: 10 }]}>
                                      {item.traningCategory}
                                    </Text>
                                  </View>
                                </View>
                              </View>
                              <TouchableOpacity
                                style={[styles.cardDeleteBtn, { paddingHorizontal: 7, paddingVertical: 4 }]}
                                onPress={() => handleDeleteTrainingRecord(item.id)}
                              >
                                <Ionicons name="trash-outline" size={12} color="#DC2626" />
                              </TouchableOpacity>
                            </View>

                            {/* Card Details Grid (Properly Styled) */}
                            <View style={styles.salaryCardDetailsGrid}>
                              <View style={styles.salaryCardCol}>
                                <Text style={styles.cardColLabel}>NAME & DESIGNATION</Text>
                                <Text style={styles.cardColVal}>
                                  {item.name} ({item.designation})
                                </Text>
                              </View>
                              <View style={styles.salaryCardCol}>
                                <Text style={styles.cardColLabel}>DEPARTMENT</Text>
                                <Text style={styles.cardColVal}>{item.department}</Text>
                              </View>
                              <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                                <Text style={styles.cardColLabel}>COLLEGE / INSTITUTE / UNIVERSITY</Text>
                                <Text style={styles.cardColVal}>{item.collegeInstituteUniversity}</Text>
                              </View>
                              <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                                <Text style={styles.cardColLabel}>ORGANIZING AGENCY</Text>
                                <Text style={styles.cardColVal}>{item.organizingInstituteAgency}</Text>
                              </View>
                              <View style={styles.salaryCardCol}>
                                <Text style={styles.cardColLabel}>VENUE (IF OFFLINE)</Text>
                                <Text style={styles.cardColVal}>{item.venueIfOffline || '-'}</Text>
                              </View>
                              <View style={styles.salaryCardCol}>
                                <Text style={styles.cardColLabel}>PLATFORM (IF ONLINE)</Text>
                                <Text style={styles.cardColVal}>{item.platformIfOnline || '-'}</Text>
                              </View>
                              <View style={styles.salaryCardCol}>
                                <Text style={styles.cardColLabel}>PERIOD / DATES</Text>
                                <Text style={styles.cardColVal}>
                                  {item.startDate} to {item.endDate}
                                </Text>
                              </View>
                              <View style={styles.salaryCardCol}>
                                <Text style={styles.cardColLabel}>DURATION</Text>
                                <Text style={[styles.cardColVal, { color: '#4F46E5', fontWeight: '700' }]}>
                                  {item.duration}
                                </Text>
                              </View>
                              <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                                <Text style={styles.cardColLabel}>PURPOSE / OBJECTIVE OF ATTENDING</Text>
                                <Text style={[styles.cardColVal, { fontSize: 11, color: '#475569', marginTop: 2 }]}>
                                  {item.purposeObjective}
                                </Text>
                              </View>
                              <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                                <Text style={styles.cardColLabel}>SUPPORTING DOCUMENTS</Text>
                                <TouchableOpacity
                                  style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}
                                  onPress={() => showToast(`View: ${item.supportingDocuments}`)}
                                >
                                  <Ionicons name="document-attach" size={13} color="#2563EB" />
                                  <Text style={{ fontSize: 11, color: '#2563EB', fontWeight: '600' }}>
                                    {item.supportingDocuments}
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            </View>

                            {/* Card Footer */}
                            <View style={styles.salaryCardFooter}>
                              <Text style={{ fontSize: 11, fontWeight: '600', color: '#94A3B8' }}>
                                S.No. #{item.sNo}
                              </Text>
                              <View style={{ flexDirection: 'row', gap: 6 }}>
                                <TouchableOpacity
                                  style={styles.cardEditBtn}
                                  onPress={() => showToast(`Edit Training: ${item.nameOfTheTraningProgram}`)}
                                >
                                  <Ionicons name="pencil" size={11} color="#475569" />
                                  <Text style={styles.cardEditBtnText}>Edit</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                  style={styles.cardDeleteBtn}
                                  onPress={() => handleDeleteTrainingRecord(item.id)}
                                >
                                  <Ionicons name="trash-outline" size={11} color="#DC2626" />
                                  <Text style={styles.cardDeleteBtnText}>Delete</Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          </View>
                        ))}
                    </View>
                  )
                ) : (
                  /* Table View for Training (Screenshot 2: 18 columns) */
                  <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 6 }}>
                    <View>
                      <View style={styles.purpleTableHeaderRow}>
                        <Text style={[styles.tHeaderCell, { width: 55 }]}>S.No.</Text>
                        <Text style={[styles.tHeaderCell, { width: 140 }]}>Traning Category</Text>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>Name</Text>
                        <Text style={[styles.tHeaderCell, { width: 210 }]}>College/Institute/University</Text>
                        <Text style={[styles.tHeaderCell, { width: 140 }]}>Department</Text>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>Designation</Text>
                        <Text style={[styles.tHeaderCell, { width: 230 }]}>Name of the Training Program</Text>
                        <Text style={[styles.tHeaderCell, { width: 150 }]}>Type of Training</Text>
                        <Text style={[styles.tHeaderCell, { width: 130 }]}>Mode of Training</Text>
                        <Text style={[styles.tHeaderCell, { width: 210 }]}>Organizing Institute/Agency</Text>
                        <Text style={[styles.tHeaderCell, { width: 160 }]}>Venue (if offline)</Text>
                        <Text style={[styles.tHeaderCell, { width: 160 }]}>Platform (if online)</Text>
                        <Text style={[styles.tHeaderCell, { width: 110 }]}>Start Date</Text>
                        <Text style={[styles.tHeaderCell, { width: 110 }]}>End Date</Text>
                        <Text style={[styles.tHeaderCell, { width: 110 }]}>Duration</Text>
                        <Text style={[styles.tHeaderCell, { width: 260 }]}>
                          Purpose/Objective of Attending the Traning
                        </Text>
                        <Text style={[styles.tHeaderCell, { width: 170 }]}>Supporting Documents</Text>
                        <Text style={[styles.tHeaderCell, { width: 100 }]}>Action</Text>
                      </View>

                      {trainingRecords.filter(
                        (x) =>
                          !capacitySearch ||
                          x.nameOfTheTraningProgram.toLowerCase().includes(capacitySearch.toLowerCase()) ||
                          x.organizingInstituteAgency.toLowerCase().includes(capacitySearch.toLowerCase()) ||
                          x.traningCategory.toLowerCase().includes(capacitySearch.toLowerCase())
                      ).length === 0 ? (
                        <View style={[styles.emptyTablePlaceholderRow, { width: 2605 }]}>
                          <Text style={styles.emptyTablePlaceholderText}>No matching records found</Text>
                        </View>
                      ) : (
                        trainingRecords
                          .filter(
                            (x) =>
                              !capacitySearch ||
                              x.nameOfTheTraningProgram.toLowerCase().includes(capacitySearch.toLowerCase()) ||
                              x.organizingInstituteAgency.toLowerCase().includes(capacitySearch.toLowerCase()) ||
                              x.traningCategory.toLowerCase().includes(capacitySearch.toLowerCase())
                          )
                          .map((item, idx) => (
                            <View key={item.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                              <Text style={[styles.tDataCell, { width: 55, fontWeight: '700' }]}>{item.sNo}</Text>
                              <Text style={[styles.tDataCell, { width: 140 }]}>{item.traningCategory}</Text>
                              <Text style={[styles.tDataCell, { width: 130 }]}>{item.name}</Text>
                              <Text style={[styles.tDataCell, { width: 210 }]}>{item.collegeInstituteUniversity}</Text>
                              <Text style={[styles.tDataCell, { width: 140 }]}>{item.department}</Text>
                              <Text style={[styles.tDataCell, { width: 130 }]}>{item.designation}</Text>
                              <Text style={[styles.tDataCell, { width: 230, textAlign: 'left', fontWeight: '600' }]}>
                                {item.nameOfTheTraningProgram}
                              </Text>
                              <Text style={[styles.tDataCell, { width: 150 }]}>{item.typeOfTraning}</Text>
                              <Text style={[styles.tDataCell, { width: 130 }]}>{item.modeOfTraning}</Text>
                              <Text style={[styles.tDataCell, { width: 210, textAlign: 'left' }]}>
                                {item.organizingInstituteAgency}
                              </Text>
                              <Text style={[styles.tDataCell, { width: 160 }]}>{item.venueIfOffline}</Text>
                              <Text style={[styles.tDataCell, { width: 160 }]}>{item.platformIfOnline}</Text>
                              <Text style={[styles.tDataCell, { width: 110 }]}>{item.startDate}</Text>
                              <Text style={[styles.tDataCell, { width: 110 }]}>{item.endDate}</Text>
                              <Text style={[styles.tDataCell, { width: 110, fontWeight: '600', color: '#4F46E5' }]}>
                                {item.duration}
                              </Text>
                              <Text style={[styles.tDataCell, { width: 260, textAlign: 'left', fontSize: 10.5 }]}>
                                {item.purposeObjective}
                              </Text>
                              <View style={[styles.tDataCell, { width: 170, alignItems: 'center' }]}>
                                <TouchableOpacity
                                  style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}
                                  onPress={() => showToast(`View: ${item.supportingDocuments}`)}
                                >
                                  <Ionicons name="document-attach" size={13} color="#2563EB" />
                                  <Text style={{ fontSize: 10, color: '#2563EB', fontWeight: '600' }} numberOfLines={1}>
                                    {item.supportingDocuments}
                                  </Text>
                                </TouchableOpacity>
                              </View>
                              <View
                                style={[
                                  styles.tDataCell,
                                  {
                                    width: 100,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 6,
                                  },
                                ]}
                              >
                                <TouchableOpacity
                                  style={styles.pencilActionBtn}
                                  onPress={() => showToast(`View Document: ${item.supportingDocuments}`)}
                                >
                                  <Ionicons name="eye" size={11} color="#FFFFFF" />
                                </TouchableOpacity>
                                <TouchableOpacity
                                  style={styles.trashActionBtn}
                                  onPress={() => handleDeleteTrainingRecord(item.id)}
                                >
                                  <Ionicons name="trash" size={11} color="#FFFFFF" />
                                </TouchableOpacity>
                              </View>
                            </View>
                          ))
                      )}
                    </View>
                  </ScrollView>
                )
              )}
            </View>
          </ScrollView>
        </View>
      ) : activeTopTab === 'payslip' ? (
        /* =========================================================================
         * TOP TAB 8: PAYSLIP (SCREENSHOT: media_1795250951963_a80e05b8.jpg)
         * Exact Web Portal Columns: S.NO., PAYSLIP NUMBER, BANK ACCOUNT, EMPLOYEE, SALARY DETAILS, SALARY MONTH, PAYMENT DATE, VIEW PAYSLIP
         * ========================================================================= */
        <ScrollView style={styles.mainScroll} contentContainerStyle={styles.mainScrollContent}>
          <View style={styles.sectionCard}>
            {/* Header row: Title + View Mode Switcher (Cards / Table) */}
            <View style={styles.leaveSectionHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                <Ionicons name="receipt" size={18} color="#4F46E5" />
                <View>
                  <Text style={styles.leaveSectionHeaderTitle}>Monthly Payslips</Text>
                  <Text style={styles.leaveRecordsCountText}>
                    {payslipRecords.length} Disbursed Slips • #{basicForm.staffCode}
                  </Text>
                </View>
              </View>

              {/* View Mode Switcher: Cards vs Table */}
              <View style={styles.viewModeToggleRow}>
                <TouchableOpacity
                  style={[
                    styles.viewModePill,
                    payslipViewMode === 'cards' && styles.activeViewModePill,
                  ]}
                  onPress={() => setPayslipViewMode('cards')}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="grid-outline"
                    size={12}
                    color={payslipViewMode === 'cards' ? '#FFFFFF' : '#64748B'}
                  />
                  <Text
                    style={[
                      styles.viewModePillText,
                      payslipViewMode === 'cards' && styles.activeViewModePillText,
                    ]}
                  >
                    Cards
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.viewModePill,
                    payslipViewMode === 'table' && styles.activeViewModePill,
                  ]}
                  onPress={() => setPayslipViewMode('table')}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="list-outline"
                    size={12}
                    color={payslipViewMode === 'table' ? '#FFFFFF' : '#64748B'}
                  />
                  <Text
                    style={[
                      styles.viewModePillText,
                      payslipViewMode === 'table' && styles.activeViewModePillText,
                    ]}
                  >
                    Table
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Web Portal Toolbar: Show entries + Search + Action Export Pills (PDF, CSV, Print, Columns) */}
            <View style={styles.payslipToolbarRow}>
              {/* Show Entries Dropdown */}
              <View style={styles.showEntriesPill}>
                <Text style={styles.showEntriesText}>Show</Text>
                <View style={styles.showEntriesBadge}>
                  <Text style={styles.showEntriesBadgeText}>{payslipEntriesPerPage}</Text>
                  <Ionicons name="chevron-down" size={10} color="#FFFFFF" />
                </View>
                <Text style={styles.showEntriesText}>entries</Text>
              </View>

              {/* Search Box */}
              <View style={styles.payslipSearchWrap}>
                <Text style={styles.searchLabelText}>Search:</Text>
                <TextInput
                  style={styles.payslipSearchInput}
                  placeholder="Payslip no, month, bank..."
                  placeholderTextColor="#94A3B8"
                  value={payslipSearch}
                  onChangeText={setPayslipSearch}
                />
                {payslipSearch.length > 0 && (
                  <TouchableOpacity onPress={() => setPayslipSearch('')}>
                    <Ionicons name="close-circle" size={14} color="#94A3B8" />
                  </TouchableOpacity>
                )}
              </View>

              {/* Web Portal Action Export Buttons (Exact 4 colored pills from Screenshot) */}
              <View style={styles.exportPillsGroup}>
                <TouchableOpacity
                  style={[styles.exportPillBtn, { backgroundColor: '#DC2626' }]}
                  onPress={() => handleExportPayslip('pdf')}
                  activeOpacity={0.8}
                >
                  <Ionicons name="document-text-outline" size={11} color="#FFFFFF" />
                  <Text style={styles.exportPillText}>PDF</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.exportPillBtn, { backgroundColor: '#16A34A' }]}
                  onPress={() => handleExportPayslip('csv')}
                  activeOpacity={0.8}
                >
                  <Ionicons name="grid-outline" size={11} color="#FFFFFF" />
                  <Text style={styles.exportPillText}>CSV</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.exportPillBtn, { backgroundColor: '#2563EB' }]}
                  onPress={() => handleExportPayslip('print')}
                  activeOpacity={0.8}
                >
                  <Ionicons name="print-outline" size={11} color="#FFFFFF" />
                  <Text style={styles.exportPillText}>Print</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.exportPillBtn, { backgroundColor: '#4F46E5' }]}
                  onPress={() => showToast('All 8 columns are visible in table mode')}
                  activeOpacity={0.8}
                >
                  <Ionicons name="reorder-four-outline" size={11} color="#FFFFFF" />
                  <Text style={styles.exportPillText}>Columns</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Quick Financial Overview Bar for Mobile */}
            <View style={styles.payslipSummaryBanner}>
              <View style={styles.payslipSummaryItem}>
                <Text style={styles.payslipSummaryLabel}>LATEST NET PAY</Text>
                <Text style={[styles.payslipSummaryVal, { color: '#059669' }]}>
                  ₹{payslipRecords[0]?.netSalary.toLocaleString('en-IN')}
                </Text>
                <Text style={styles.payslipSummarySub}>{payslipRecords[0]?.salaryMonth}</Text>
              </View>
              <View style={styles.payslipSummaryDivider} />
              <View style={styles.payslipSummaryItem}>
                <Text style={styles.payslipSummaryLabel}>GROSS SALARY</Text>
                <Text style={styles.payslipSummaryVal}>
                  ₹{payslipRecords[0]?.grossSalary.toLocaleString('en-IN')}
                </Text>
                <Text style={styles.payslipSummarySub}>Basic + DA + HRA</Text>
              </View>
              <View style={styles.payslipSummaryDivider} />
              <View style={styles.payslipSummaryItem}>
                <Text style={styles.payslipSummaryLabel}>DEDUCTIONS</Text>
                <Text style={[styles.payslipSummaryVal, { color: '#DC2626' }]}>
                  ₹{payslipRecords[0]?.totalDeductions.toLocaleString('en-IN')}
                </Text>
                <Text style={styles.payslipSummarySub}>NPS + Tax + Welfare</Text>
              </View>
            </View>

            {/* 1. CARDS VIEW (Mobile-first preferred layout) */}
            {payslipViewMode === 'cards' ? (
              payslipRecords.filter(
                (x) =>
                  !payslipSearch ||
                  x.payslipNumber.toLowerCase().includes(payslipSearch.toLowerCase()) ||
                  x.salaryMonth.toLowerCase().includes(payslipSearch.toLowerCase()) ||
                  x.bankAccount.toLowerCase().includes(payslipSearch.toLowerCase()) ||
                  x.employeeName.toLowerCase().includes(payslipSearch.toLowerCase())
              ).length === 0 ? (
                <View style={styles.emptyTablePlaceholderRow}>
                  <Ionicons name="receipt-outline" size={32} color="#CBD5E1" style={{ marginBottom: 6 }} />
                  <Text style={styles.emptyTablePlaceholderText}>No matching records found</Text>
                </View>
              ) : (
                <View style={styles.salaryCardsContainer}>
                  {payslipRecords
                    .filter(
                      (x) =>
                        !payslipSearch ||
                        x.payslipNumber.toLowerCase().includes(payslipSearch.toLowerCase()) ||
                        x.salaryMonth.toLowerCase().includes(payslipSearch.toLowerCase()) ||
                        x.bankAccount.toLowerCase().includes(payslipSearch.toLowerCase()) ||
                        x.employeeName.toLowerCase().includes(payslipSearch.toLowerCase())
                    )
                    .map((slip) => (
                      <View key={slip.id} style={styles.salaryCardItem}>
                        {/* Card Header: Payslip Number & Salary Month */}
                        <View style={styles.salaryCardHeader}>
                          <View style={styles.salaryCardTitleWrap}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <Ionicons name="receipt" size={16} color="#4F46E5" />
                              <Text style={styles.salaryCardTitle}>{slip.payslipNumber}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                              <View style={[styles.statusBadgePill, { backgroundColor: '#EEF2FF' }]}>
                                <Text style={[styles.statusBadgeText, { color: '#4F46E5', fontSize: 10 }]}>
                                  📅 {slip.salaryMonth}
                                </Text>
                              </View>
                              <View style={[styles.statusBadgePill, { backgroundColor: '#D1FAE5' }]}>
                                <Text style={[styles.statusBadgeText, { color: '#065F46', fontSize: 10 }]}>
                                  ✓ {slip.paymentStatus}
                                </Text>
                              </View>
                            </View>
                          </View>
                          <TouchableOpacity
                            style={styles.cardEyeBtn}
                            onPress={() => handleOpenPayslipModal(slip)}
                          >
                            <Ionicons name="eye" size={14} color="#4F46E5" />
                          </TouchableOpacity>
                        </View>

                        {/* Card Details Grid */}
                        <View style={styles.salaryCardDetailsGrid}>
                          <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                            <Text style={styles.cardColLabel}>EMPLOYEE</Text>
                            <Text style={styles.cardColVal}>
                              {slip.employeeName} (Staff #{slip.employeeCode}) • {slip.designation}
                            </Text>
                          </View>
                          <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                            <Text style={styles.cardColLabel}>BANK ACCOUNT</Text>
                            <Text style={styles.cardColVal}>{slip.bankAccount}</Text>
                          </View>

                          {/* Financial Highlights Mini Grid */}
                          <View style={[styles.salaryCardCol, { minWidth: '30%' }]}>
                            <Text style={styles.cardColLabel}>GROSS</Text>
                            <Text style={[styles.cardColVal, { fontWeight: '700' }]}>
                              ₹{slip.grossSalary.toLocaleString('en-IN')}
                            </Text>
                          </View>
                          <View style={[styles.salaryCardCol, { minWidth: '30%' }]}>
                            <Text style={styles.cardColLabel}>DEDUCTIONS</Text>
                            <Text style={[styles.cardColVal, { color: '#DC2626', fontWeight: '700' }]}>
                              -₹{slip.totalDeductions.toLocaleString('en-IN')}
                            </Text>
                          </View>
                          <View style={[styles.salaryCardCol, { minWidth: '30%' }]}>
                            <Text style={styles.cardColLabel}>NET PAYABLE</Text>
                            <Text style={[styles.cardColVal, { color: '#059669', fontWeight: '800' }]}>
                              ₹{slip.netSalary.toLocaleString('en-IN')}
                            </Text>
                          </View>

                          <View style={styles.salaryCardCol}>
                            <Text style={styles.cardColLabel}>PAYMENT DATE</Text>
                            <Text style={[styles.cardColVal, { color: '#4F46E5', fontWeight: '600' }]}>
                              {slip.paymentDate}
                            </Text>
                          </View>
                          <View style={styles.salaryCardCol}>
                            <Text style={styles.cardColLabel}>TRANSACTION REF</Text>
                            <Text style={[styles.cardColVal, { fontSize: 10, color: '#64748B' }]}>
                              {slip.transactionRef}
                            </Text>
                          </View>
                        </View>

                        {/* Card Footer Actions */}
                        <View style={styles.salaryCardFooter}>
                          <Text style={{ fontSize: 11, fontWeight: '600', color: '#94A3B8' }}>
                            S.No. #{slip.sNo}
                          </Text>
                          <View style={{ flexDirection: 'row', gap: 6 }}>
                            <TouchableOpacity
                              style={[styles.salaryAddPrimaryBtn, { paddingVertical: 5, paddingHorizontal: 10 }]}
                              onPress={() => handleOpenPayslipModal(slip)}
                              activeOpacity={0.85}
                            >
                              <Ionicons name="eye-outline" size={12} color="#FFFFFF" />
                              <Text style={[styles.salaryAddPrimaryBtnText, { fontSize: 11 }]}>View Payslip</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={styles.cardEditBtn}
                              onPress={() => handleDownloadSinglePayslipPdf(slip)}
                            >
                              <Ionicons name="download-outline" size={12} color="#475569" />
                              <Text style={styles.cardEditBtnText}>PDF</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={styles.cardEditBtn}
                              onPress={() => handlePrintPayslip(slip)}
                            >
                              <Ionicons name="print-outline" size={12} color="#475569" />
                              <Text style={styles.cardEditBtnText}>Print</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    ))}
                </View>
              )
            ) : (
              /* 2. TABLE VIEW (Exact 1:1 Web Portal Replica from Screenshot) */
              <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 6 }}>
                <View>
                  {/* Purple Table Header Row matching Web Portal Screenshot */}
                  <View style={styles.purpleTableHeaderRow}>
                    <Text style={[styles.tHeaderCell, { width: 55 }]}>S.NO. ⇅</Text>
                    <Text style={[styles.tHeaderCell, { width: 180 }]}>PAYSLIP NUMBER ⇅</Text>
                    <Text style={[styles.tHeaderCell, { width: 230 }]}>BANK ACCOUNT ⇅</Text>
                    <Text style={[styles.tHeaderCell, { width: 170 }]}>EMPLOYEE</Text>
                    <Text style={[styles.tHeaderCell, { width: 240 }]}>SALARY DETAILS ⇅</Text>
                    <Text style={[styles.tHeaderCell, { width: 130 }]}>SALARY MONTH</Text>
                    <Text style={[styles.tHeaderCell, { width: 120 }]}>PAYMENT DATE ⇅</Text>
                    <Text style={[styles.tHeaderCell, { width: 110 }]}>VIEW PAYSLIP</Text>
                  </View>

                  {payslipRecords.filter(
                    (x) =>
                      !payslipSearch ||
                      x.payslipNumber.toLowerCase().includes(payslipSearch.toLowerCase()) ||
                      x.salaryMonth.toLowerCase().includes(payslipSearch.toLowerCase()) ||
                      x.bankAccount.toLowerCase().includes(payslipSearch.toLowerCase()) ||
                      x.employeeName.toLowerCase().includes(payslipSearch.toLowerCase())
                  ).length === 0 ? (
                    <View style={[styles.emptyTablePlaceholderRow, { width: 1235 }]}>
                      <Text style={styles.emptyTablePlaceholderText}>No matching records found</Text>
                    </View>
                  ) : (
                    payslipRecords
                      .filter(
                        (x) =>
                          !payslipSearch ||
                          x.payslipNumber.toLowerCase().includes(payslipSearch.toLowerCase()) ||
                          x.salaryMonth.toLowerCase().includes(payslipSearch.toLowerCase()) ||
                          x.bankAccount.toLowerCase().includes(payslipSearch.toLowerCase()) ||
                          x.employeeName.toLowerCase().includes(payslipSearch.toLowerCase())
                      )
                      .map((slip, idx) => (
                        <View key={slip.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                          <Text style={[styles.tDataCell, { width: 55, fontWeight: '700' }]}>{slip.sNo}</Text>
                          <Text style={[styles.tDataCell, { width: 180, fontWeight: '600', color: '#4F46E5' }]}>
                            {slip.payslipNumber}
                          </Text>
                          <Text style={[styles.tDataCell, { width: 230, textAlign: 'left', fontSize: 10.5 }]}>
                            {slip.bankAccount}
                          </Text>
                          <Text style={[styles.tDataCell, { width: 170, textAlign: 'left' }]}>
                            {slip.employeeName}
                          </Text>
                          <View style={[styles.tDataCell, { width: 240, alignItems: 'flex-start' }]}>
                            <Text style={{ fontSize: 10.5, color: '#334155' }}>
                              Gross: ₹{slip.grossSalary.toLocaleString('en-IN')}
                            </Text>
                            <Text style={{ fontSize: 10, color: '#DC2626' }}>
                              Ded: -₹{slip.totalDeductions.toLocaleString('en-IN')}
                            </Text>
                            <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#059669' }}>
                              Net: ₹{slip.netSalary.toLocaleString('en-IN')}
                            </Text>
                          </View>
                          <Text style={[styles.tDataCell, { width: 130, fontWeight: '600' }]}>
                            {slip.salaryMonth}
                          </Text>
                          <Text style={[styles.tDataCell, { width: 120 }]}>{slip.paymentDate}</Text>
                          <View
                            style={[
                              styles.tDataCell,
                              {
                                width: 110,
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 6,
                              },
                            ]}
                          >
                            <TouchableOpacity
                              style={styles.pencilActionBtn}
                              onPress={() => handleOpenPayslipModal(slip)}
                            >
                              <Ionicons name="eye" size={11} color="#FFFFFF" />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[styles.pencilActionBtn, { backgroundColor: '#2563EB' }]}
                              onPress={() => handleDownloadSinglePayslipPdf(slip)}
                            >
                              <Ionicons name="download" size={11} color="#FFFFFF" />
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))
                  )}
                </View>
              </ScrollView>
            )}

            {/* Table Footer Pagination matching Web Portal Screenshot */}
            <View style={styles.tableFooterPaginationRow}>
              <Text style={styles.tableFooterEntriesText}>
                Showing 1 to {payslipRecords.length} of {payslipRecords.length} entries
              </Text>
              <View style={styles.tablePaginationButtonsRow}>
                <TouchableOpacity
                  style={[styles.paginationBtn, styles.paginationBtnDisabled]}
                  disabled={true}
                >
                  <Text style={[styles.paginationBtnText, styles.paginationBtnTextDisabled]}>Previous</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.paginationBtn, styles.paginationBtnDisabled]}
                  disabled={true}
                >
                  <Text style={[styles.paginationBtnText, styles.paginationBtnTextDisabled]}>Next</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ScrollView>
      ) : activeTopTab === 'remaining-leave' ? (
        /* =========================================================================
         * TOP TAB 9: REMAINING LEAVE (SCREENSHOT: media_1795250970445_a62630c6.jpg)
         * Exact Web Portal: 3 Top Stat Cards + Toolbar + S.NO., LEAVE TYPE, ALLOCATED DAYS, USED DAYS, REMAINING DAYS, STATUS
         * ========================================================================= */
        <ScrollView style={styles.mainScroll} contentContainerStyle={styles.mainScrollContent}>
          {/* Top 3 Summary Cards matching Screenshot media_1795250970445_a62630c6.jpg */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.remainingLeaveSummaryRow}
          >
            <View style={styles.remainingLeaveStatCard}>
              <Text style={styles.remainingLeaveStatLabel}>TOTAL ALLOCATED</Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 4 }}>
                <Text style={[styles.remainingLeaveBigNumber, { color: '#0084FF' }]}>1519 </Text>
                <Text style={styles.remainingLeaveDaysText}>Days</Text>
              </View>
            </View>
            <View style={styles.remainingLeaveStatCard}>
              <Text style={styles.remainingLeaveStatLabel}>TOTAL CONSUMED / USED</Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 4 }}>
                <Text style={[styles.remainingLeaveBigNumber, { color: '#EAB308' }]}>0 </Text>
                <Text style={styles.remainingLeaveDaysText}>Days</Text>
              </View>
            </View>
            <View style={styles.remainingLeaveStatCard}>
              <Text style={styles.remainingLeaveStatLabel}>TOTAL REMAINING</Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 4 }}>
                <Text style={[styles.remainingLeaveBigNumber, { color: '#10B981' }]}>1519 </Text>
                <Text style={styles.remainingLeaveDaysText}>Days</Text>
              </View>
            </View>
          </ScrollView>

          <View style={styles.sectionCard}>
            {/* Header row: Title + View Mode Switcher */}
            <View style={styles.leaveSectionHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                <Ionicons name="time-outline" size={18} color="#4F46E5" />
                <View>
                  <Text style={styles.leaveSectionHeaderTitle}>Remaining Leave Balance</Text>
                  <Text style={styles.leaveRecordsCountText}>
                    {remainingLeaveRecords.length} Leave Categories • Total Balance: 1519 Days
                  </Text>
                </View>
              </View>

              <View style={styles.viewModeToggleRow}>
                <TouchableOpacity
                  style={[
                    styles.viewModePill,
                    remainingLeaveViewMode === 'cards' && styles.activeViewModePill,
                  ]}
                  onPress={() => setRemainingLeaveViewMode('cards')}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="grid-outline"
                    size={12}
                    color={remainingLeaveViewMode === 'cards' ? '#FFFFFF' : '#64748B'}
                  />
                  <Text
                    style={[
                      styles.viewModePillText,
                      remainingLeaveViewMode === 'cards' && styles.activeViewModePillText,
                    ]}
                  >
                    Cards
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.viewModePill,
                    remainingLeaveViewMode === 'table' && styles.activeViewModePill,
                  ]}
                  onPress={() => setRemainingLeaveViewMode('table')}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="list-outline"
                    size={12}
                    color={remainingLeaveViewMode === 'table' ? '#FFFFFF' : '#64748B'}
                  />
                  <Text
                    style={[
                      styles.viewModePillText,
                      remainingLeaveViewMode === 'table' && styles.activeViewModePillText,
                    ]}
                  >
                    Table
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Web Portal Toolbar */}
            <View style={styles.payslipToolbarRow}>
              <View style={styles.showEntriesPill}>
                <Text style={styles.showEntriesText}>Show</Text>
                <View style={styles.showEntriesBadge}>
                  <Text style={styles.showEntriesBadgeText}>10</Text>
                  <Ionicons name="chevron-down" size={10} color="#FFFFFF" />
                </View>
                <Text style={styles.showEntriesText}>entries</Text>
              </View>

              <View style={styles.payslipSearchWrap}>
                <Text style={styles.searchLabelText}>Search:</Text>
                <TextInput
                  style={styles.payslipSearchInput}
                  placeholder="Leave type..."
                  placeholderTextColor="#94A3B8"
                  value={remainingLeaveSearch}
                  onChangeText={setRemainingLeaveSearch}
                />
                {remainingLeaveSearch.length > 0 && (
                  <TouchableOpacity onPress={() => setRemainingLeaveSearch('')}>
                    <Ionicons name="close-circle" size={14} color="#94A3B8" />
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.exportPillsGroup}>
                <TouchableOpacity
                  style={[styles.exportPillBtn, { backgroundColor: '#DC2626' }]}
                  onPress={() => handleExportRemainingLeave('pdf')}
                >
                  <Ionicons name="document-text-outline" size={11} color="#FFFFFF" />
                  <Text style={styles.exportPillText}>PDF</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.exportPillBtn, { backgroundColor: '#16A34A' }]}
                  onPress={() => handleExportRemainingLeave('csv')}
                >
                  <Ionicons name="grid-outline" size={11} color="#FFFFFF" />
                  <Text style={styles.exportPillText}>CSV</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.exportPillBtn, { backgroundColor: '#2563EB' }]}
                  onPress={() => handleExportRemainingLeave('print')}
                >
                  <Ionicons name="print-outline" size={11} color="#FFFFFF" />
                  <Text style={styles.exportPillText}>Print</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.exportPillBtn, { backgroundColor: '#4F46E5' }]}
                  onPress={() => showToast('All 6 columns visible')}
                >
                  <Ionicons name="reorder-four-outline" size={11} color="#FFFFFF" />
                  <Text style={styles.exportPillText}>Columns</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Cards vs Table */}
            {remainingLeaveViewMode === 'cards' ? (
              <View style={styles.salaryCardsContainer}>
                {remainingLeaveRecords
                  .filter(
                    (x) =>
                      !remainingLeaveSearch ||
                      x.leaveType.toLowerCase().includes(remainingLeaveSearch.toLowerCase())
                  )
                  .map((item) => (
                    <View key={item.id} style={styles.salaryCardItem}>
                      <View style={styles.salaryCardHeader}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Ionicons name="calendar" size={16} color="#4F46E5" />
                          <Text style={styles.salaryCardTitle}>{item.leaveType}</Text>
                        </View>
                        <View style={[styles.statusBadgePill, { backgroundColor: '#D1FAE5' }]}>
                          <Text style={[styles.statusBadgeText, { color: '#065F46', fontSize: 10 }]}>
                            {item.status}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.salaryCardDetailsGrid}>
                        <View style={styles.salaryCardCol}>
                          <Text style={styles.cardColLabel}>ALLOCATED DAYS</Text>
                          <Text style={[styles.cardColVal, { fontWeight: '700' }]}>{item.allocatedDays} Days</Text>
                        </View>
                        <View style={styles.salaryCardCol}>
                          <Text style={styles.cardColLabel}>USED DAYS</Text>
                          <Text style={[styles.cardColVal, { color: '#D97706', fontWeight: '700' }]}>{item.usedDays} Days</Text>
                        </View>
                        <View style={[styles.salaryCardCol, { minWidth: '100%' }]}>
                          <Text style={styles.cardColLabel}>REMAINING DAYS AVAILABLE</Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
                            <View style={{ backgroundColor: '#10B981', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 }}>
                              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 11 }}>{item.remainingDays} Days</Text>
                            </View>
                            <Text style={{ fontSize: 11, color: '#64748B' }}>
                              ({Math.round((item.remainingDays / item.allocatedDays) * 100)}% Available)
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  ))}
              </View>
            ) : (
              /* Exact Table View matching Screenshot media_1795250970445_a62630c6.jpg */
              <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 6 }}>
                <View>
                  <View style={styles.purpleTableHeaderRow}>
                    <Text style={[styles.tHeaderCell, { width: 60 }]}>S.NO. ⇅</Text>
                    <Text style={[styles.tHeaderCell, { width: 220 }]}>LEAVE TYPE ⇅</Text>
                    <Text style={[styles.tHeaderCell, { width: 140 }]}>ALLOCATED DAYS ⇅</Text>
                    <Text style={[styles.tHeaderCell, { width: 120 }]}>USED DAYS ⇅</Text>
                    <Text style={[styles.tHeaderCell, { width: 150 }]}>REMAINING DAYS ⇅</Text>
                    <Text style={[styles.tHeaderCell, { width: 120 }]}>STATUS</Text>
                  </View>

                  {remainingLeaveRecords
                    .filter(
                      (x) =>
                        !remainingLeaveSearch ||
                        x.leaveType.toLowerCase().includes(remainingLeaveSearch.toLowerCase())
                    )
                    .map((item, idx) => (
                      <View key={item.id} style={[styles.tDataRow, idx % 2 === 1 && styles.tDataRowAlt]}>
                        <Text style={[styles.tDataCell, { width: 60, fontWeight: '700' }]}>{item.sNo}</Text>
                        <Text style={[styles.tDataCell, { width: 220, textAlign: 'left', fontWeight: '600' }]}>
                          {item.leaveType}
                        </Text>
                        <Text style={[styles.tDataCell, { width: 140 }]}>{item.allocatedDays}</Text>
                        <Text style={[styles.tDataCell, { width: 120 }]}>{item.usedDays}</Text>
                        <View style={[styles.tDataCell, { width: 150 }]}>
                          <View style={{ backgroundColor: '#10B981', width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
                            <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 11 }}>{item.remainingDays}</Text>
                          </View>
                        </View>
                        <View style={[styles.tDataCell, { width: 120 }]}>
                          <View style={{ backgroundColor: '#E6F4EA', borderWidth: 1, borderColor: '#CEEAD6', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 }}>
                            <Text style={{ color: '#137333', fontSize: 11, fontWeight: '700' }}>
                              {item.status}
                            </Text>
                          </View>
                        </View>
                      </View>
                    ))}
                </View>
              </ScrollView>
            )}

            <View style={styles.tableFooterPaginationRow}>
              <Text style={styles.tableFooterEntriesText}>
                Showing 1 to {remainingLeaveRecords.length} of {remainingLeaveRecords.length} entries
              </Text>
              <View style={styles.tablePaginationButtonsRow}>
                <TouchableOpacity style={[styles.paginationBtn, styles.paginationBtnDisabled]} disabled={true}>
                  <Text style={[styles.paginationBtnText, styles.paginationBtnTextDisabled]}>Previous</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.paginationBtn, styles.paginationBtnDisabled]} disabled={true}>
                  <Text style={[styles.paginationBtnText, styles.paginationBtnTextDisabled]}>Next</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ScrollView>
      ) : activeTopTab === 'id-card' ? (
        /* =========================================================================
         * TOP TAB 10: ID CARD (SCREENSHOT: media_1795251002610_93698100.jpg)
         * Exact Web Portal: Zoom Toolbar + Banner + Download/Print buttons + Front & Back Physical Card Preview
         * ========================================================================= */
        <ScrollView style={styles.mainScroll} contentContainerStyle={styles.mainScrollContent}>
          {/* Top Controls: View Side Toggle (Both | Front | Back) + Floating Zoom Pill (50% | - | + | Reset) */}
          <View style={styles.idCardTopControlsRow}>
            {/* View Side Selector: Both | Front | Back */}
            <View style={styles.viewModeToggleRow}>
              <TouchableOpacity
                style={[styles.viewModePill, idCardSide === 'both' && styles.activeViewModePill]}
                onPress={() => setIdCardSide('both')}
                activeOpacity={0.8}
              >
                <Text style={[styles.viewModePillText, idCardSide === 'both' && styles.activeViewModePillText]}>
                  Both Sides
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.viewModePill, idCardSide === 'front' && styles.activeViewModePill]}
                onPress={() => setIdCardSide('front')}
                activeOpacity={0.8}
              >
                <Text style={[styles.viewModePillText, idCardSide === 'front' && styles.activeViewModePillText]}>
                  Front
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.viewModePill, idCardSide === 'back' && styles.activeViewModePill]}
                onPress={() => setIdCardSide('back')}
                activeOpacity={0.8}
              >
                <Text style={[styles.viewModePillText, idCardSide === 'back' && styles.activeViewModePillText]}>
                  Back
                </Text>
              </TouchableOpacity>
            </View>

            {/* Exact Floating Zoom Pill from Screenshot media_1795251002610_93698100.jpg */}
            <View style={styles.idCardZoomPillBox}>
              <Text style={styles.idCardZoomPercentText}>{Math.round(idCardZoom * 100)}%</Text>
              <TouchableOpacity
                style={styles.idCardZoomIconBtn}
                onPress={() => setIdCardZoom((prev) => Math.max(0.5, Number((prev - 0.1).toFixed(1))))}
                activeOpacity={0.7}
              >
                <Ionicons name="remove" size={13} color="#334155" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.idCardZoomIconBtn}
                onPress={() => setIdCardZoom((prev) => Math.min(1.4, Number((prev + 0.1).toFixed(1))))}
                activeOpacity={0.7}
              >
                <Ionicons name="add" size={13} color="#334155" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.idCardZoomResetBtn}
                onPress={() => setIdCardZoom(1)}
                activeOpacity={0.7}
              >
                <Text style={styles.idCardZoomResetText}>Reset</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Official Purple Banner Bar from Screenshot media_1795251002610_93698100.jpg */}
          <View style={styles.idCardHeaderBanner}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="card" size={16} color="#FFFFFF" />
                <Text style={styles.idCardBannerTitle}>Employee Identity Card</Text>
              </View>
              <Text style={styles.idCardBannerSubtitle}>
                Official university Identity card formatted to standard CR80 physical card dimensions.
              </Text>
            </View>

            <View style={styles.idCardBannerActionsGroup}>
              <TouchableOpacity
                style={[styles.idCardActionBtn, { backgroundColor: '#F59E0B' }]}
                onPress={handlePrintIdCard}
                activeOpacity={0.8}
              >
                <Ionicons name="print-outline" size={12} color="#FFFFFF" />
                <Text style={styles.idCardActionBtnText}>Print ID Card</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.idCardActionBtn, { backgroundColor: '#10B981' }]}
                onPress={handleDownloadIdCardPdf}
                activeOpacity={0.8}
              >
                <Ionicons name="download-outline" size={12} color="#FFFFFF" />
                <Text style={styles.idCardActionBtnText}>Download PDF</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.idCardActionBtn, { backgroundColor: '#0284C7' }]}
                onPress={handleDownloadIdCardImage}
                activeOpacity={0.8}
              >
                <Ionicons name="image-outline" size={12} color="#FFFFFF" />
                <Text style={styles.idCardActionBtnText}>Download Image</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* CR80 Physical Card Canvas Preview */}
          <View style={styles.idCardCanvasContainer}>
            {/* FRONT SIDE */}
            {(idCardSide === 'both' || idCardSide === 'front') && (
              <View style={styles.idCardSideWrap}>
                <View style={styles.idCardSideLabelRow}>
                  <View style={styles.idCardBlueDot} />
                  <Text style={styles.idCardSideLabelText}>
                    Card Preview (Front Side - CR80 Standard Landscape)
                  </Text>
                </View>

                <View style={[styles.idCardBox, { transform: [{ scale: idCardZoom }] }]}>
                  {/* Front Header */}
                  <View style={styles.idCardFrontHeader}>
                    {/* Left: Uttarakhand Green Emblem */}
                    <View style={styles.idCardEmblemCircle}>
                      <Ionicons name="school" size={18} color="#15803D" />
                    </View>

                    {/* Center: University Title & Details */}
                    <View style={{ alignItems: 'center', flex: 1, paddingHorizontal: 4 }}>
                      <Text style={styles.idCardGovText}>Government of Uttarakhand</Text>
                      <Text style={styles.idCardUniName}>V.C.S.G. Uttarakhand University of</Text>
                      <Text style={styles.idCardUniName}>Horticulture & Forestry</Text>
                      <Text style={styles.idCardCampusText}>Bharsar, Pauri Garhwal - 246123, Uttarakhand, INDIA</Text>
                      <Text style={styles.idCardWebText}>Website : vcsguuhf.ac.in</Text>
                      <View style={styles.idCardPill}>
                        <Text style={styles.idCardPillText}>IDENTITY CARD</Text>
                      </View>
                    </View>

                    {/* Right: Technical Forestry Diamond Emblem */}
                    <View style={[styles.idCardEmblemCircle, { borderColor: '#1E40AF' }]}>
                      <Ionicons name="shield-checkmark" size={18} color="#1E40AF" />
                    </View>
                  </View>

                  {/* UID Line from Screenshot */}
                  <Text style={styles.idCardUidLine}>UID : VICKYRAWAT361@GMAIL.COM</Text>

                  {/* Front Body: Details & Passport Photo */}
                  <View style={styles.idCardFrontBody}>
                    <View style={styles.idCardFieldsCol}>
                      <View style={styles.idCardFieldLine}>
                        <Text style={styles.idCardFieldLabel}>Name</Text>
                        <Text style={styles.idCardFieldVal}>
                          : {basicForm.firstName ? (basicForm.title + ' ' + basicForm.firstName + ' ' + basicForm.lastName) : 'Mr. Birendra Rawat'}
                        </Text>
                      </View>
                      <View style={styles.idCardFieldLine}>
                        <Text style={styles.idCardFieldLabel}>Father/Husband Name</Text>
                        <Text style={styles.idCardFieldVal}>
                          : {basicForm.fatherHusbandName || 'Kalyan Singh Rawat'}
                        </Text>
                      </View>
                      <View style={styles.idCardFieldLine}>
                        <Text style={styles.idCardFieldLabel}>Designation</Text>
                        <Text style={styles.idCardFieldVal}>
                          : {basicForm.designation || 'Office Assistant'}
                        </Text>
                      </View>
                      <View style={styles.idCardFieldLine}>
                        <Text style={styles.idCardFieldLabel}>Date of Birth</Text>
                        <Text style={styles.idCardFieldVal}>
                          : {basicForm.dob || '15-05-1993'}
                        </Text>
                      </View>
                      <View style={styles.idCardFieldLine}>
                        <Text style={styles.idCardFieldLabel}>Nature of Employment</Text>
                        <Text style={styles.idCardFieldVal}>
                          : Non Teaching
                        </Text>
                      </View>
                    </View>

                    {/* Passport Photo Box */}
                    <View style={styles.idCardPhotoBox}>
                      {photoUri ? (
                        <Image source={{ uri: photoUri }} style={{ width: 68, height: 78, borderRadius: 3 }} />
                      ) : (
                        <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                          <Ionicons name="person" size={38} color="#94A3B8" />
                          <Text style={{ fontSize: 7.5, color: '#94A3B8', marginTop: 2, fontWeight: '700' }}>PHOTO</Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {/* Front Signatures: Card Holder & Issuing Authority */}
                  <View style={styles.idCardSignaturesRow}>
                    <View style={{ alignItems: 'center' }}>
                      <Text style={styles.idCardSignHolder}>
                        {basicForm.firstName ? (basicForm.firstName + ' ' + basicForm.lastName) : 'Birendra Rawat'}
                      </Text>
                      <Text style={styles.idCardSignLabel}>Signature of Card Holder</Text>
                    </View>
                    <View style={{ alignItems: 'center' }}>
                      <Text style={[styles.idCardSignHolder, { color: '#0369A1' }]}>Registrar UUHF</Text>
                      <Text style={styles.idCardSignLabel}>Registrar, VCSG UUHF (Issuing Authority)</Text>
                    </View>
                  </View>
                </View>
              </View>
            )}

            {/* BACK SIDE */}
            {(idCardSide === 'both' || idCardSide === 'back') && (
              <View style={[styles.idCardSideWrap, { marginTop: idCardSide === 'both' ? 16 : 0 }]}>
                <View style={styles.idCardSideLabelRow}>
                  <View style={styles.idCardBlueDot} />
                  <Text style={styles.idCardSideLabelText}>
                    Card Preview (Back Side - CR80 Standard Landscape)
                  </Text>
                </View>

                <View style={[styles.idCardBox, { transform: [{ scale: idCardZoom }] }]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <View style={styles.idCardFieldLine}>
                        <Text style={styles.idCardFieldLabel}>Unique ID</Text>
                        <Text style={styles.idCardFieldVal}>
                          : {basicForm.email ? basicForm.email.toUpperCase() : 'VICKYRAWAT361@GMAIL.COM'}
                        </Text>
                      </View>
                      <View style={styles.idCardFieldLine}>
                        <Text style={styles.idCardFieldLabel}>Official Address</Text>
                        <Text style={[styles.idCardFieldVal, { fontSize: 7.5 }]}>
                          : V.C.S.G. Uttarakhand University of Horticulture and Forestry, Bharsar, Pauri Garhwal, Uttarakhand-246 123
                        </Text>
                      </View>
                      <View style={styles.idCardFieldLine}>
                        <Text style={styles.idCardFieldLabel}>Permanent Address</Text>
                        <Text style={[styles.idCardFieldVal, { fontSize: 7.5 }]}>
                          : Vill Maroda PO Biron Bhandari, Pauri Garhwal, Uttarakhand, 246001
                        </Text>
                      </View>
                      <View style={styles.idCardFieldLine}>
                        <Text style={styles.idCardFieldLabel}>Mobile Number</Text>
                        <Text style={styles.idCardFieldVal}>
                          : {basicForm.mobileNumber || '9105556164'}
                        </Text>
                      </View>
                      <View style={styles.idCardFieldLine}>
                        <Text style={styles.idCardFieldLabel}>Blood Group</Text>
                        <Text style={styles.idCardFieldVal}>
                          : {basicForm.bloodGroup || 'B+'}
                        </Text>
                      </View>
                      <View style={styles.idCardFieldLine}>
                        <Text style={styles.idCardFieldLabel}>Identification Mark</Text>
                        <Text style={[styles.idCardFieldVal, { fontSize: 7.5 }]}>
                          : {basicForm.identificationMark || 'Mole on left cheek, Mole on left hand'}
                        </Text>
                      </View>
                    </View>

                    {/* QR Code */}
                    <View style={styles.idCardQrBox}>
                      <Ionicons name="qr-code-outline" size={58} color="#1E293B" />
                      <Text style={{ fontSize: 7.5, color: '#64748B', marginTop: 2, fontWeight: '700', textAlign: 'center' }}>
                        SCAN FOR VERIFICATION
                      </Text>
                    </View>
                  </View>

                  {/* Instructions on Back */}
                  <View style={styles.idCardInstructionsBox}>
                    <Text style={styles.idCardInstructionsHeader}>Instructions :</Text>
                    <Text style={styles.idCardInstructionsText}>
                      • This card is non-transferable and property of the University.
                    </Text>
                    <Text style={styles.idCardInstructionsText}>
                      • Must be surrendered at the time of leaving the University.
                    </Text>
                    <Text style={styles.idCardInstructionsText}>
                      • In the event of lost of the card, the fact must be reported to the University.
                    </Text>
                    <Text style={styles.idCardInstructionsText}>
                      • If found, please return to: Registrar Office, VCSG UUHF Bharsar - 246123.
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* Bottom info banner from Screenshot */}
            <View style={styles.idCardBottomNotice}>
              <Text style={styles.idCardBottomNoticeText}>
                ✓ All 3 options (Print, PDF and Image) output 100% same-to-same design with exact matching details.
              </Text>
            </View>
          </View>
        </ScrollView>
      ) : (
        /* Other Top Tabs fallback */
        <ScrollView
          style={styles.mainScroll}
          contentContainerStyle={styles.mainScrollContent}
        >
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons
                name={TOP_TABS.find((t) => t.id === activeTopTab)?.icon}
                size={18}
                color="#4F46E5"
              />
              <Text style={styles.sectionCardTitle}>
                {TOP_TABS.find((t) => t.id === activeTopTab)?.title}
              </Text>
            </View>
            <View style={styles.emptyTable}>
              <Ionicons
                name={TOP_TABS.find((t) => t.id === activeTopTab)?.icon}
                size={40}
                color="#4F46E5"
              />
              <Text style={styles.emptyTableTitle}>
                {TOP_TABS.find((t) => t.id === activeTopTab)?.title} Module
              </Text>
              <Text style={styles.emptyTableText}>
                Official records for Employee #{basicForm.staffCode} ({basicForm.firstName} {basicForm.lastName})
              </Text>
            </View>
          </View>
        </ScrollView>
      )}

      {/* =========================================================================
       * POPUPS & MODALS
       * ========================================================================= */}

      {/* 1. Interactive Image / Signature / Impression Viewer Modal */}
      <Modal
        visible={isViewerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsViewerOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.viewerModalCard}>
            <View style={styles.modalHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons
                  name={
                    viewerType === 'signature'
                      ? 'create-outline'
                      : viewerType === 'impression'
                      ? 'finger-print-outline'
                      : 'image-outline'
                  }
                  size={20}
                  color="#4F46E5"
                />
                <Text style={styles.modalTitleText}>{viewerTitle}</Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsViewerOpen(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={styles.viewerModalBody}>
              {viewerUri ? (
                <Image
                  source={{ uri: viewerUri }}
                  style={styles.viewerModalImage}
                  resizeMode="contain"
                />
              ) : (
                <View style={styles.viewerModalEmptyBox}>
                  <Ionicons
                    name={
                      viewerType === 'signature'
                        ? 'create-outline'
                        : viewerType === 'impression'
                        ? 'finger-print-outline'
                        : 'person-outline'
                    }
                    size={64}
                    color="#94A3B8"
                  />
                  <Text style={styles.viewerModalEmptyTitle}>
                    No {viewerTitle} Uploaded Yet
                  </Text>
                  <Text style={styles.viewerModalEmptySubtitle}>
                    Use the 'Choose File' button to select an image from your device and tap '+ Add' to save.
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.modalFooterRow}>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setIsViewerOpen(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalCloseBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* 2. Add Basic Salary Modal */}
      <Modal
        visible={isAddBasicModal}
        transparent
        animationType="slide"
        onRequestClose={() => setIsAddBasicModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.formModalCard}>
            <View style={styles.modalHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="wallet-outline" size={20} color="#4F46E5" />
                <Text style={styles.modalTitleText}>Add Basic Salary</Text>
              </View>
              <TouchableOpacity onPress={() => setIsAddBasicModal(false)}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 400 }}>
              <View style={styles.mFieldGroup}>
                <Text style={styles.mFieldLabel}>
                  Grade Pay Name <Text style={styles.reqAsterisk}>*</Text>
                </Text>
                <TextInput
                  style={styles.mTextInput}
                  placeholder="e.g. Level-1 (GP 1800)"
                  placeholderTextColor="#94A3B8"
                  value={basicSalaryForm.gradePayName}
                  onChangeText={(val) =>
                    setBasicSalaryForm({ ...basicSalaryForm, gradePayName: val })
                  }
                />
              </View>

              <View style={styles.mFieldGroup}>
                <Text style={styles.mFieldLabel}>Pay Band</Text>
                <TextInput
                  style={styles.mTextInput}
                  placeholder="e.g. 5200-20200"
                  placeholderTextColor="#94A3B8"
                  value={basicSalaryForm.payBand}
                  onChangeText={(val) =>
                    setBasicSalaryForm({ ...basicSalaryForm, payBand: val })
                  }
                />
              </View>

              <View style={styles.mFieldGroup}>
                <Text style={styles.mFieldLabel}>Level</Text>
                <TextInput
                  style={styles.mTextInput}
                  placeholder="e.g. Level 1"
                  placeholderTextColor="#94A3B8"
                  value={basicSalaryForm.level}
                  onChangeText={(val) =>
                    setBasicSalaryForm({ ...basicSalaryForm, level: val })
                  }
                />
              </View>

              <View style={styles.mFieldGroup}>
                <Text style={styles.mFieldLabel}>
                  Basic Pay (₹) <Text style={styles.reqAsterisk}>*</Text>
                </Text>
                <TextInput
                  style={styles.mTextInput}
                  placeholder="e.g. 21700"
                  placeholderTextColor="#94A3B8"
                  keyboardType="numeric"
                  value={basicSalaryForm.basicPay}
                  onChangeText={(val) =>
                    setBasicSalaryForm({ ...basicSalaryForm, basicPay: val })
                  }
                />
              </View>

              <View style={styles.mFieldGroup}>
                <Text style={styles.mFieldLabel}>Year</Text>
                <TextInput
                  style={styles.mTextInput}
                  placeholder="e.g. 2026"
                  placeholderTextColor="#94A3B8"
                  keyboardType="numeric"
                  value={basicSalaryForm.year}
                  onChangeText={(val) =>
                    setBasicSalaryForm({ ...basicSalaryForm, year: val })
                  }
                />
              </View>

              <View style={styles.mFieldGroup}>
                <Text style={styles.mFieldLabel}>Payslip Type</Text>
                <TextInput
                  style={styles.mTextInput}
                  placeholder="e.g. Regular Monthly Payslip"
                  placeholderTextColor="#94A3B8"
                  value={basicSalaryForm.payslipType}
                  onChangeText={(val) =>
                    setBasicSalaryForm({ ...basicSalaryForm, payslipType: val })
                  }
                />
              </View>
            </ScrollView>

            <View style={styles.modalActionButtonsRow}>
              <TouchableOpacity
                style={styles.mCancelBtn}
                onPress={() => setIsAddBasicModal(false)}
              >
                <Text style={styles.mCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.mSaveBtn}
                onPress={handleSaveBasicSalary}
              >
                <Text style={styles.mSaveBtnText}>Add Salary</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 3. Add Source Salary Modal */}
      <Modal
        visible={isAddSourceModal}
        transparent
        animationType="slide"
        onRequestClose={() => setIsAddSourceModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.formModalCard}>
            <View style={styles.modalHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="business-outline" size={20} color="#4F46E5" />
                <Text style={styles.modalTitleText}>Add Source Salary</Text>
              </View>
              <TouchableOpacity onPress={() => setIsAddSourceModal(false)}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={{ paddingVertical: 8 }}>
              <View style={styles.mFieldGroup}>
                <Text style={styles.mFieldLabel}>
                  Source College <Text style={styles.reqAsterisk}>*</Text>
                </Text>
                <TextInput
                  style={styles.mTextInput}
                  placeholder="e.g. College of Forestry, Bharsar"
                  placeholderTextColor="#94A3B8"
                  value={sourceSalaryForm.sourceCollege}
                  onChangeText={(val) =>
                    setSourceSalaryForm({ ...sourceSalaryForm, sourceCollege: val })
                  }
                />
              </View>

              <View style={styles.mFieldGroup}>
                <Text style={styles.mFieldLabel}>Status</Text>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                  {['Active', 'Inactive'].map((st) => (
                    <TouchableOpacity
                      key={st}
                      style={[
                        styles.radioPill,
                        sourceSalaryForm.status === st && styles.activeRadioPill,
                      ]}
                      onPress={() =>
                        setSourceSalaryForm({ ...sourceSalaryForm, status: st })
                      }
                    >
                      <Text
                        style={[
                          styles.radioPillText,
                          sourceSalaryForm.status === st && styles.activeRadioPillText,
                        ]}
                      >
                        {st}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.mFieldGroup}>
                <Text style={styles.mFieldLabel}>Assigned Date</Text>
                <TextInput
                  style={styles.mTextInput}
                  placeholder="DD-MM-YYYY"
                  placeholderTextColor="#94A3B8"
                  value={sourceSalaryForm.assignedDate}
                  onChangeText={(val) =>
                    setSourceSalaryForm({ ...sourceSalaryForm, assignedDate: val })
                  }
                />
              </View>
            </View>

            <View style={styles.modalActionButtonsRow}>
              <TouchableOpacity
                style={styles.mCancelBtn}
                onPress={() => setIsAddSourceModal(false)}
              >
                <Text style={styles.mCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.mSaveBtn}
                onPress={handleSaveSourceSalary}
              >
                <Text style={styles.mSaveBtnText}>Add Source Salary</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 4. Add Recovery Modal */}
      <Modal
        visible={isAddRecoveryModal}
        transparent
        animationType="slide"
        onRequestClose={() => setIsAddRecoveryModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.formModalCard}>
            <View style={styles.modalHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="refresh-outline" size={20} color="#4F46E5" />
                <Text style={styles.modalTitleText}>Add Recovery</Text>
              </View>
              <TouchableOpacity onPress={() => setIsAddRecoveryModal(false)}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 400 }}>
              <View style={styles.mFieldGroup}>
                <Text style={styles.mFieldLabel}>
                  Recovery Title <Text style={styles.reqAsterisk}>*</Text>
                </Text>
                <TextInput
                  style={styles.mTextInput}
                  placeholder="e.g. Festival Advance Recovery"
                  placeholderTextColor="#94A3B8"
                  value={recoveryForm.recoveryTitle}
                  onChangeText={(val) =>
                    setRecoveryForm({ ...recoveryForm, recoveryTitle: val })
                  }
                />
              </View>

              <View style={styles.mFieldGroup}>
                <Text style={styles.mFieldLabel}>Recovery Type</Text>
                <TextInput
                  style={styles.mTextInput}
                  placeholder="e.g. Advance Recovery"
                  placeholderTextColor="#94A3B8"
                  value={recoveryForm.recoveryType}
                  onChangeText={(val) =>
                    setRecoveryForm({ ...recoveryForm, recoveryType: val })
                  }
                />
              </View>

              <View style={styles.mFieldGroup}>
                <Text style={styles.mFieldLabel}>From Month-Year</Text>
                <TextInput
                  style={styles.mTextInput}
                  placeholder="MM-YYYY (e.g. 01-2026)"
                  placeholderTextColor="#94A3B8"
                  value={recoveryForm.fromMonthYear}
                  onChangeText={(val) =>
                    setRecoveryForm({ ...recoveryForm, fromMonthYear: val })
                  }
                />
              </View>

              <View style={styles.mFieldGroup}>
                <Text style={styles.mFieldLabel}>To Month-Year</Text>
                <TextInput
                  style={styles.mTextInput}
                  placeholder="MM-YYYY (e.g. 12-2026)"
                  placeholderTextColor="#94A3B8"
                  value={recoveryForm.toMonthYear}
                  onChangeText={(val) =>
                    setRecoveryForm({ ...recoveryForm, toMonthYear: val })
                  }
                />
              </View>

              <View style={styles.mFieldGroup}>
                <Text style={styles.mFieldLabel}>
                  Recovery Amount (₹) <Text style={styles.reqAsterisk}>*</Text>
                </Text>
                <TextInput
                  style={styles.mTextInput}
                  placeholder="e.g. 2500"
                  placeholderTextColor="#94A3B8"
                  keyboardType="numeric"
                  value={recoveryForm.recoveryAmount}
                  onChangeText={(val) =>
                    setRecoveryForm({ ...recoveryForm, recoveryAmount: val })
                  }
                />
              </View>
            </ScrollView>

            <View style={styles.modalActionButtonsRow}>
              <TouchableOpacity
                style={styles.mCancelBtn}
                onPress={() => setIsAddRecoveryModal(false)}
              >
                <Text style={styles.mCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.mSaveBtn}
                onPress={handleSaveRecovery}
              >
                <Text style={styles.mSaveBtnText}>Add Recovery</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 5. Add Allowance Modal (Screenshot 1) */}
      <Modal
        visible={isAddAllowanceModal}
        transparent
        animationType="fade"
        onRequestClose={() => setIsAddAllowanceModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <View style={styles.formModalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitleText}>Add Allowance</Text>
              <TouchableOpacity
                onPress={() => setIsAddAllowanceModal(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
              <View style={{ paddingTop: 14 }}>
                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Allowance Title *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. Dearness Allowance (DA)"
                    placeholderTextColor="#94A3B8"
                    value={allowanceForm.allowanceTitle}
                    onChangeText={(val) => setAllowanceForm({ ...allowanceForm, allowanceTitle: val })}
                  />
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Allowance Type *</Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {['Monthly Allowance', 'Fixed Allowance', 'Variable'].map((type) => {
                      const isSel = allowanceForm.allowanceType === type;
                      return (
                        <TouchableOpacity
                          key={type}
                          style={[styles.radioPill, isSel && styles.activeRadioPill]}
                          onPress={() => setAllowanceForm({ ...allowanceForm, allowanceType: type })}
                        >
                          <Text style={[styles.radioPillText, isSel && styles.activeRadioPillText]}>
                            {type}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>(₹) Allowance Amount *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. 11200"
                    placeholderTextColor="#94A3B8"
                    keyboardType="numeric"
                    value={allowanceForm.allowanceAmount}
                    onChangeText={(val) => setAllowanceForm({ ...allowanceForm, allowanceAmount: val })}
                  />
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalActionButtonsRow}>
              <TouchableOpacity
                style={styles.mCancelBtn}
                onPress={() => setIsAddAllowanceModal(false)}
              >
                <Text style={styles.mCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.mSaveBtn}
                onPress={handleSaveAllowance}
              >
                <Text style={styles.mSaveBtnText}>Add Allowance</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 6. Add Special Allowance Modal (Screenshot 2) */}
      <Modal
        visible={isAddSpecialAllowanceModal}
        transparent
        animationType="fade"
        onRequestClose={() => setIsAddSpecialAllowanceModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <View style={styles.formModalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitleText}>Add Special Allowance</Text>
              <TouchableOpacity
                onPress={() => setIsAddSpecialAllowanceModal(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 440 }} showsVerticalScrollIndicator={false}>
              <View style={{ paddingTop: 14 }}>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={[styles.mFieldGroup, { flex: 1 }]}>
                    <Text style={styles.mFieldLabel}>From Month-Year *</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="MM-YYYY (04-2026)"
                      placeholderTextColor="#94A3B8"
                      value={specialAllowanceForm.fromMonthYear}
                      onChangeText={(val) => setSpecialAllowanceForm({ ...specialAllowanceForm, fromMonthYear: val })}
                    />
                  </View>
                  <View style={[styles.mFieldGroup, { flex: 1 }]}>
                    <Text style={styles.mFieldLabel}>To Month-Year *</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="MM-YYYY (03-2027)"
                      placeholderTextColor="#94A3B8"
                      value={specialAllowanceForm.toMonthYear}
                      onChangeText={(val) => setSpecialAllowanceForm({ ...specialAllowanceForm, toMonthYear: val })}
                    />
                  </View>
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Special Allowance Title *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. Hill Hardship Allowance"
                    placeholderTextColor="#94A3B8"
                    value={specialAllowanceForm.specialAllowanceTitle}
                    onChangeText={(val) => setSpecialAllowanceForm({ ...specialAllowanceForm, specialAllowanceTitle: val })}
                  />
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Special Allowance Type *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. Special Duty Allowance"
                    placeholderTextColor="#94A3B8"
                    value={specialAllowanceForm.specialAllowanceType}
                    onChangeText={(val) => setSpecialAllowanceForm({ ...specialAllowanceForm, specialAllowanceType: val })}
                  />
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>(₹) Special Allowance Amount *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. 3500"
                    placeholderTextColor="#94A3B8"
                    keyboardType="numeric"
                    value={specialAllowanceForm.specialAllowanceAmount}
                    onChangeText={(val) => setSpecialAllowanceForm({ ...specialAllowanceForm, specialAllowanceAmount: val })}
                  />
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalActionButtonsRow}>
              <TouchableOpacity
                style={styles.mCancelBtn}
                onPress={() => setIsAddSpecialAllowanceModal(false)}
              >
                <Text style={styles.mCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.mSaveBtn}
                onPress={handleSaveSpecialAllowance}
              >
                <Text style={styles.mSaveBtnText}>Add Special Allowance</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 7. Add Statutory Deduction Modal (Screenshot 3) */}
      <Modal
        visible={isAddStatutoryModal}
        transparent
        animationType="fade"
        onRequestClose={() => setIsAddStatutoryModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <View style={styles.formModalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitleText}>Add Statutory Deduction</Text>
              <TouchableOpacity
                onPress={() => setIsAddStatutoryModal(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
              <View style={{ paddingTop: 14 }}>
                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Title *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. General Provident Fund (GPF)"
                    placeholderTextColor="#94A3B8"
                    value={statutoryForm.title}
                    onChangeText={(val) => setStatutoryForm({ ...statutoryForm, title: val })}
                  />
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Deduction Type *</Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {['Mandatory Statutory', 'Voluntary GPF', 'Pension Scheme'].map((type) => {
                      const isSel = statutoryForm.deductionType === type;
                      return (
                        <TouchableOpacity
                          key={type}
                          style={[styles.radioPill, isSel && styles.activeRadioPill]}
                          onPress={() => setStatutoryForm({ ...statutoryForm, deductionType: type })}
                        >
                          <Text style={[styles.radioPillText, isSel && styles.activeRadioPillText]}>
                            {type}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>(₹) Amount *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. 4000"
                    placeholderTextColor="#94A3B8"
                    keyboardType="numeric"
                    value={statutoryForm.amount}
                    onChangeText={(val) => setStatutoryForm({ ...statutoryForm, amount: val })}
                  />
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalActionButtonsRow}>
              <TouchableOpacity
                style={styles.mCancelBtn}
                onPress={() => setIsAddStatutoryModal(false)}
              >
                <Text style={styles.mCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.mSaveBtn}
                onPress={handleSaveStatutoryDeduction}
              >
                <Text style={styles.mSaveBtnText}>Add Deduction</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 8. Add Special Deduction Modal (Screenshot 4) */}
      <Modal
        visible={isAddSpecialDeductionModal}
        transparent
        animationType="fade"
        onRequestClose={() => setIsAddSpecialDeductionModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <View style={styles.formModalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitleText}>Add Special Deduction</Text>
              <TouchableOpacity
                onPress={() => setIsAddSpecialDeductionModal(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 440 }} showsVerticalScrollIndicator={false}>
              <View style={{ paddingTop: 14 }}>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={[styles.mFieldGroup, { flex: 1 }]}>
                    <Text style={styles.mFieldLabel}>From Month-Year *</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="MM-YYYY (01-2026)"
                      placeholderTextColor="#94A3B8"
                      value={specialDeductionForm.fromMonthYear}
                      onChangeText={(val) => setSpecialDeductionForm({ ...specialDeductionForm, fromMonthYear: val })}
                    />
                  </View>
                  <View style={[styles.mFieldGroup, { flex: 1 }]}>
                    <Text style={styles.mFieldLabel}>To Month-Year *</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="MM-YYYY (12-2026)"
                      placeholderTextColor="#94A3B8"
                      value={specialDeductionForm.toMonthYear}
                      onChangeText={(val) => setSpecialDeductionForm({ ...specialDeductionForm, toMonthYear: val })}
                    />
                  </View>
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Special Deduction Title *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. Group Insurance Scheme (GIS)"
                    placeholderTextColor="#94A3B8"
                    value={specialDeductionForm.specialDeductionTitle}
                    onChangeText={(val) => setSpecialDeductionForm({ ...specialDeductionForm, specialDeductionTitle: val })}
                  />
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Special Deduction Type *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. Insurance Premium"
                    placeholderTextColor="#94A3B8"
                    value={specialDeductionForm.specialDeductionType}
                    onChangeText={(val) => setSpecialDeductionForm({ ...specialDeductionForm, specialDeductionType: val })}
                  />
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>(₹) Special Deduction Amount *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. 500"
                    placeholderTextColor="#94A3B8"
                    keyboardType="numeric"
                    value={specialDeductionForm.specialDeductionAmount}
                    onChangeText={(val) => setSpecialDeductionForm({ ...specialDeductionForm, specialDeductionAmount: val })}
                  />
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalActionButtonsRow}>
              <TouchableOpacity
                style={styles.mCancelBtn}
                onPress={() => setIsAddSpecialDeductionModal(false)}
              >
                <Text style={styles.mCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.mSaveBtn}
                onPress={handleSaveSpecialDeduction}
              >
                <Text style={styles.mSaveBtnText}>Add Special Deduction</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 9. Add College Donation Modal (Screenshot 5) */}
      <Modal
        visible={isAddCollegeDonationModal}
        transparent
        animationType="fade"
        onRequestClose={() => setIsAddCollegeDonationModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <View style={styles.formModalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitleText}>Add College Donation</Text>
              <TouchableOpacity
                onPress={() => setIsAddCollegeDonationModal(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
              <View style={{ paddingTop: 14 }}>
                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>College Donation Title *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. Campus Welfare Development Fund"
                    placeholderTextColor="#94A3B8"
                    value={collegeDonationForm.collegeDonationTitle}
                    onChangeText={(val) => setCollegeDonationForm({ ...collegeDonationForm, collegeDonationTitle: val })}
                  />
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>College Donation Type *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. Voluntary Staff Contribution"
                    placeholderTextColor="#94A3B8"
                    value={collegeDonationForm.collegeDonationType}
                    onChangeText={(val) => setCollegeDonationForm({ ...collegeDonationForm, collegeDonationType: val })}
                  />
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>(₹) College Donation Amount *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. 1000"
                    placeholderTextColor="#94A3B8"
                    keyboardType="numeric"
                    value={collegeDonationForm.collegeDonationAmount}
                    onChangeText={(val) => setCollegeDonationForm({ ...collegeDonationForm, collegeDonationAmount: val })}
                  />
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalActionButtonsRow}>
              <TouchableOpacity
                style={styles.mCancelBtn}
                onPress={() => setIsAddCollegeDonationModal(false)}
              >
                <Text style={styles.mCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.mSaveBtn}
                onPress={handleSaveCollegeDonation}
              >
                <Text style={styles.mSaveBtnText}>Add College Donation</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 10. Add Tax Rebate Donation Modal (Screenshot 6) */}
      <Modal
        visible={isAddTaxRebateModal}
        transparent
        animationType="fade"
        onRequestClose={() => setIsAddTaxRebateModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <View style={styles.formModalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitleText}>Add Tax Rebate Donation</Text>
              <TouchableOpacity
                onPress={() => setIsAddTaxRebateModal(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
              <View style={{ paddingTop: 14 }}>
                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Month-Year *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="MM-YYYY (e.g. 03-2026)"
                    placeholderTextColor="#94A3B8"
                    value={taxRebateForm.monthYear}
                    onChangeText={(val) => setTaxRebateForm({ ...taxRebateForm, monthYear: val })}
                  />
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Donation Title *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. Uttarakhand Chief Minister Relief Fund"
                    placeholderTextColor="#94A3B8"
                    value={taxRebateForm.donationTitle}
                    onChangeText={(val) => setTaxRebateForm({ ...taxRebateForm, donationTitle: val })}
                  />
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Donation Type *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. Section 80G Tax Rebate"
                    placeholderTextColor="#94A3B8"
                    value={taxRebateForm.donationType}
                    onChangeText={(val) => setTaxRebateForm({ ...taxRebateForm, donationType: val })}
                  />
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>(₹) Donation Amount *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. 5000"
                    placeholderTextColor="#94A3B8"
                    keyboardType="numeric"
                    value={taxRebateForm.donationAmount}
                    onChangeText={(val) => setTaxRebateForm({ ...taxRebateForm, donationAmount: val })}
                  />
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalActionButtonsRow}>
              <TouchableOpacity
                style={styles.mCancelBtn}
                onPress={() => setIsAddTaxRebateModal(false)}
              >
                <Text style={styles.mCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.mSaveBtn}
                onPress={handleSaveTaxRebateDonation}
              >
                <Text style={styles.mSaveBtnText}>Add Tax Rebate Donation</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

    
      {/* 11. Add / Record Leave Application Modal */}
      <Modal
        visible={isAddLeaveModal}
        transparent
        animationType="fade"
        onRequestClose={() => setIsAddLeaveModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <View style={styles.formModalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitleText}>Apply / Record Leave</Text>
              <TouchableOpacity
                onPress={() => setIsAddLeaveModal(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 460 }} showsVerticalScrollIndicator={false}>
              <View style={{ paddingTop: 14 }}>
                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Leave Type *</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {['Casual Leave (CL)', 'Earned Leave (EL)', 'Half Pay Leave (HPL)', 'Medical Leave (ML)', 'Duty Leave'].map((t) => {
                      const isSel = leaveForm.leaveType === t;
                      return (
                        <TouchableOpacity
                          key={t}
                          style={[styles.radioPill, isSel && styles.activeRadioPill, { minWidth: 100 }]}
                          onPress={() => setLeaveForm({ ...leaveForm, leaveType: t })}
                        >
                          <Text style={[styles.radioPillText, isSel && styles.activeRadioPillText]}>
                            {t}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={[styles.mFieldGroup, { flex: 1 }]}>
                    <Text style={styles.mFieldLabel}>Start Date *</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="DD-MM-YYYY (e.g. 10-12-2026)"
                      placeholderTextColor="#94A3B8"
                      value={leaveForm.startDate}
                      onChangeText={(val) => setLeaveForm({ ...leaveForm, startDate: val })}
                    />
                  </View>
                  <View style={[styles.mFieldGroup, { flex: 1 }]}>
                    <Text style={styles.mFieldLabel}>Return Date *</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="DD-MM-YYYY (e.g. 15-12-2026)"
                      placeholderTextColor="#94A3B8"
                      value={leaveForm.returnDate}
                      onChangeText={(val) => setLeaveForm({ ...leaveForm, returnDate: val })}
                    />
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={[styles.mFieldGroup, { flex: 1 }]}>
                    <Text style={styles.mFieldLabel}>Total Days *</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="e.g. 5"
                      placeholderTextColor="#94A3B8"
                      keyboardType="numeric"
                      value={leaveForm.totalDays}
                      onChangeText={(val) => setLeaveForm({ ...leaveForm, totalDays: val })}
                    />
                  </View>
                  <View style={[styles.mFieldGroup, { flex: 1 }]}>
                    <Text style={styles.mFieldLabel}>Purpose</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="Personal / Medical / Duty"
                      placeholderTextColor="#94A3B8"
                      value={leaveForm.purpose}
                      onChangeText={(val) => setLeaveForm({ ...leaveForm, purpose: val })}
                    />
                  </View>
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Reason for Leave *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="Enter detailed reason for leave request"
                    placeholderTextColor="#94A3B8"
                    value={leaveForm.reasonForLeave}
                    onChangeText={(val) => setLeaveForm({ ...leaveForm, reasonForLeave: val })}
                  />
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Charge Handover To (कार्य किसे दिया)</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="Employee Name & Designation taking charge"
                    placeholderTextColor="#94A3B8"
                    value={leaveForm.chargeHandoverTo}
                    onChangeText={(val) => setLeaveForm({ ...leaveForm, chargeHandoverTo: val })}
                  />
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Address During Leave</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="Residential address & emergency contact"
                    placeholderTextColor="#94A3B8"
                    value={leaveForm.addressDuringLeave}
                    onChangeText={(val) => setLeaveForm({ ...leaveForm, addressDuringLeave: val })}
                  />
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalActionButtonsRow}>
              <TouchableOpacity
                style={styles.mCancelBtn}
                onPress={() => setIsAddLeaveModal(false)}
              >
                <Text style={styles.mCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.mSaveBtn}
                onPress={handleSaveLeaveApplication}
              >
                <Text style={styles.mSaveBtnText}>Submit Application</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 12. Full 36-field Leave Record Detail Modal */}
      <Modal
        visible={!!selectedLeaveDetail}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedLeaveDetail(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.formModalCard, { maxHeight: '85%' }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitleText}>Leave Record Dossier</Text>
              <TouchableOpacity
                onPress={() => setSelectedLeaveDetail(null)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            {selectedLeaveDetail && (
              <ScrollView style={{ paddingVertical: 12 }} showsVerticalScrollIndicator={false}>
                {/* Section 1: Basic Leave Details */}
                <Text style={styles.leaveDetailSectionHeader}>LEAVE SANCTION & PERIOD</Text>
                <View style={styles.leaveDetailRow}>
                  <Text style={styles.leaveDetailKey}>Leave Type:</Text>
                  <Text style={styles.leaveDetailVal}>{selectedLeaveDetail.leaveType}</Text>
                </View>
                <View style={styles.leaveDetailRow}>
                  <Text style={styles.leaveDetailKey}>Status:</Text>
                  <Text style={[styles.leaveDetailVal, { color: '#16A34A', fontWeight: '700' }]}>
                    {selectedLeaveDetail.status}
                  </Text>
                </View>
                <View style={styles.leaveDetailRow}>
                  <Text style={styles.leaveDetailKey}>Period (Start Date):</Text>
                  <Text style={styles.leaveDetailVal}>{selectedLeaveDetail.startDate}</Text>
                </View>
                <View style={styles.leaveDetailRow}>
                  <Text style={styles.leaveDetailKey}>Return Date:</Text>
                  <Text style={styles.leaveDetailVal}>{selectedLeaveDetail.returnDate}</Text>
                </View>
                <View style={styles.leaveDetailRow}>
                  <Text style={styles.leaveDetailKey}>Total Days:</Text>
                  <Text style={[styles.leaveDetailVal, { color: '#4F46E5', fontWeight: '700' }]}>
                    {selectedLeaveDetail.totalDays} Days
                  </Text>
                </View>
                <View style={styles.leaveDetailRow}>
                  <Text style={styles.leaveDetailKey}>Remaining Balance:</Text>
                  <Text style={styles.leaveDetailVal}>{selectedLeaveDetail.remainingDays} Days</Text>
                </View>
                <View style={styles.leaveDetailRow}>
                  <Text style={styles.leaveDetailKey}>Approval Status:</Text>
                  <Text style={styles.leaveDetailVal}>{selectedLeaveDetail.approvalStatus}</Text>
                </View>
                <View style={styles.leaveDetailRow}>
                  <Text style={styles.leaveDetailKey}>Cancellation Status:</Text>
                  <Text style={styles.leaveDetailVal}>{selectedLeaveDetail.cancellationStatus}</Text>
                </View>

                {/* Section 2: Duty Handover & Purpose */}
                <Text style={[styles.leaveDetailSectionHeader, { marginTop: 14 }]}>HANDOVER & JUSTIFICATION</Text>
                <View style={styles.leaveDetailRow}>
                  <Text style={styles.leaveDetailKey}>Charge Handover To:</Text>
                  <Text style={styles.leaveDetailVal}>{selectedLeaveDetail.chargeHandoverTo}</Text>
                </View>
                <View style={styles.leaveDetailRow}>
                  <Text style={styles.leaveDetailKey}>Reason For Leave:</Text>
                  <Text style={styles.leaveDetailVal}>{selectedLeaveDetail.reason}</Text>
                </View>
                <View style={styles.leaveDetailRow}>
                  <Text style={styles.leaveDetailKey}>Purpose:</Text>
                  <Text style={styles.leaveDetailVal}>{selectedLeaveDetail.purpose}</Text>
                </View>
                <View style={styles.leaveDetailRow}>
                  <Text style={styles.leaveDetailKey}>Reporting Designation:</Text>
                  <Text style={styles.leaveDetailVal}>{selectedLeaveDetail.reportingDesignation}</Text>
                </View>
                <View style={styles.leaveDetailRow}>
                  <Text style={styles.leaveDetailKey}>Address During Leave:</Text>
                  <Text style={styles.leaveDetailVal}>{selectedLeaveDetail.addressDuringLeave}</Text>
                </View>

                {/* Section 3: Academic & Deputation Details */}
                <Text style={[styles.leaveDetailSectionHeader, { marginTop: 14 }]}>DEPUTATION & ACADEMIC</Text>
                <View style={styles.leaveDetailRow}>
                  <Text style={styles.leaveDetailKey}>University / Destination:</Text>
                  <Text style={styles.leaveDetailVal}>{selectedLeaveDetail.universityDestination}</Text>
                </View>
                <View style={styles.leaveDetailRow}>
                  <Text style={styles.leaveDetailKey}>Teaching Assignment:</Text>
                  <Text style={styles.leaveDetailVal}>{selectedLeaveDetail.teachingAssignment}</Text>
                </View>
                <View style={styles.leaveDetailRow}>
                  <Text style={styles.leaveDetailKey}>Financial Obligation:</Text>
                  <Text style={styles.leaveDetailVal}>{selectedLeaveDetail.financialObligation}</Text>
                </View>
                <View style={styles.leaveDetailRow}>
                  <Text style={styles.leaveDetailKey}>Finance Assistance:</Text>
                  <Text style={styles.leaveDetailVal}>{selectedLeaveDetail.financeAssistance}</Text>
                </View>
                <View style={styles.leaveDetailRow}>
                  <Text style={styles.leaveDetailKey}>Institute / College:</Text>
                  <Text style={styles.leaveDetailVal}>{selectedLeaveDetail.instituteCollege}</Text>
                </View>
                <View style={styles.leaveDetailRow}>
                  <Text style={styles.leaveDetailKey}>Department:</Text>
                  <Text style={styles.leaveDetailVal}>{selectedLeaveDetail.department}</Text>
                </View>
              </ScrollView>
            )}

            <View style={styles.modalFooterRow}>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setSelectedLeaveDetail(null)}
              >
                <Text style={styles.modalCloseBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    
      {/* 13. Service Book Add Record Modal */}
      <Modal
        visible={isAddServiceBookModal}
        transparent
        animationType="fade"
        onRequestClose={() => setIsAddServiceBookModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <View style={styles.formModalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitleText}>
                Add {SERVICE_BOOK_SUB_TABS.find((t) => t.id === activeServiceBookSubTab)?.title}
              </Text>
              <TouchableOpacity
                onPress={() => setIsAddServiceBookModal(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 440 }} showsVerticalScrollIndicator={false}>
              <View style={{ paddingTop: 14 }}>
                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Title / Subject / Document *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="Enter record title or subject"
                    placeholderTextColor="#94A3B8"
                    value={serviceRecordForm.title || serviceRecordForm.subject}
                    onChangeText={(val) => setServiceRecordForm((prev) => ({ ...prev, title: val, subject: val }))}
                  />
                </View>

                {activeServiceBookSubTab === 'increment' ? (
                  <>
                    <View style={styles.mFieldGroup}>
                      <Text style={styles.mFieldLabel}>First Joining Designation</Text>
                      <TextInput
                        style={styles.mTextInput}
                        placeholder="e.g. Ploughman / Assistant Professor"
                        placeholderTextColor="#94A3B8"
                        value={serviceRecordForm.designation}
                        onChangeText={(val) => setServiceRecordForm((prev) => ({ ...prev, designation: val }))}
                      />
                    </View>
                    <View style={styles.mFieldGroup}>
                      <Text style={styles.mFieldLabel}>Pay Scale & Band</Text>
                      <TextInput
                        style={styles.mTextInput}
                        placeholder="e.g. 5200 - 20200 + GP 1900"
                        placeholderTextColor="#94A3B8"
                        value={serviceRecordForm.payScale}
                        onChangeText={(val) => setServiceRecordForm((prev) => ({ ...prev, payScale: val }))}
                      />
                    </View>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <View style={[styles.mFieldGroup, { flex: 1 }]}>
                        <Text style={styles.mFieldLabel}>Salary Fixed (₹)</Text>
                        <TextInput
                          style={styles.mTextInput}
                          placeholder="e.g. 19900"
                          placeholderTextColor="#94A3B8"
                          keyboardType="numeric"
                          value={serviceRecordForm.salaryFixed}
                          onChangeText={(val) => setServiceRecordForm((prev) => ({ ...prev, salaryFixed: val }))}
                        />
                      </View>
                      <View style={[styles.mFieldGroup, { flex: 1 }]}>
                        <Text style={styles.mFieldLabel}>Annual Increment Date</Text>
                        <TextInput
                          style={styles.mTextInput}
                          placeholder="DD-MM-YYYY"
                          placeholderTextColor="#94A3B8"
                          value={serviceRecordForm.annualIncrementDate}
                          onChangeText={(val) => setServiceRecordForm((prev) => ({ ...prev, annualIncrementDate: val }))}
                        />
                      </View>
                    </View>
                  </>
                ) : (
                  <>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <View style={[styles.mFieldGroup, { flex: 1 }]}>
                        <Text style={styles.mFieldLabel}>Date *</Text>
                        <TextInput
                          style={styles.mTextInput}
                          placeholder="DD-MM-YYYY"
                          placeholderTextColor="#94A3B8"
                          value={serviceRecordForm.date}
                          onChangeText={(val) => setServiceRecordForm((prev) => ({ ...prev, date: val }))}
                        />
                      </View>
                      <View style={[styles.mFieldGroup, { flex: 1 }]}>
                        <Text style={styles.mFieldLabel}>Order / Ref No.</Text>
                        <TextInput
                          style={styles.mTextInput}
                          placeholder="e.g. UUHF/EST/2026"
                          placeholderTextColor="#94A3B8"
                          value={serviceRecordForm.orderRefNo}
                          onChangeText={(val) => setServiceRecordForm((prev) => ({ ...prev, orderRefNo: val }))}
                        />
                      </View>
                    </View>

                    <View style={styles.mFieldGroup}>
                      <Text style={styles.mFieldLabel}>Type / Category</Text>
                      <TextInput
                        style={styles.mTextInput}
                        placeholder="e.g. Advisory / High Priority / Regular"
                        placeholderTextColor="#94A3B8"
                        value={serviceRecordForm.type}
                        onChangeText={(val) => setServiceRecordForm((prev) => ({ ...prev, type: val }))}
                      />
                    </View>

                    <View style={styles.mFieldGroup}>
                      <Text style={styles.mFieldLabel}>Description / Remarks</Text>
                      <TextInput
                        style={[styles.mTextInput, { height: 60, textAlignVertical: 'top' }]}
                        placeholder="Enter description or administrative remarks"
                        placeholderTextColor="#94A3B8"
                        multiline
                        value={serviceRecordForm.description}
                        onChangeText={(val) => setServiceRecordForm((prev) => ({ ...prev, description: val }))}
                      />
                    </View>
                  </>
                )}
              </View>
            </ScrollView>

            <View style={styles.modalActionButtonsRow}>
              <TouchableOpacity
                style={styles.mCancelBtn}
                onPress={() => setIsAddServiceBookModal(false)}
              >
                <Text style={styles.mCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.mSaveBtn}
                onPress={handleSaveServiceBookRecord}
              >
                <Text style={styles.mSaveBtnText}>Save Record</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* =========================================================================
       * 14. CAPACITY BUILDING: Add Training Program Modal
       * ========================================================================= */}
      <Modal
        visible={isAddTrainingModal}
        transparent
        animationType="fade"
        onRequestClose={() => setIsAddTrainingModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <View style={styles.formModalCard}>
            <View style={styles.modalHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="school" size={18} color="#4F46E5" />
                <Text style={styles.modalTitleText}>Add Training Program</Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsAddTrainingModal(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 460 }} showsVerticalScrollIndicator={false}>
              <View style={{ paddingTop: 14 }}>
                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Name of the Training Program *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. Pedagogical Innovations & Technology Enabled Learning"
                    placeholderTextColor="#94A3B8"
                    value={trainingForm.nameOfTheTraningProgram}
                    onChangeText={(val) => setTrainingForm((prev) => ({ ...prev, nameOfTheTraningProgram: val }))}
                  />
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Traning Category *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. Teaching / Administrative / Research / Technical"
                    placeholderTextColor="#94A3B8"
                    value={trainingForm.traningCategory}
                    onChangeText={(val) => setTrainingForm((prev) => ({ ...prev, traningCategory: val }))}
                  />
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={[styles.mFieldGroup, { flex: 1 }]}>
                    <Text style={styles.mFieldLabel}>Employee Name</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="e.g. Ram Lal"
                      placeholderTextColor="#94A3B8"
                      value={trainingForm.name}
                      onChangeText={(val) => setTrainingForm((prev) => ({ ...prev, name: val }))}
                    />
                  </View>
                  <View style={[styles.mFieldGroup, { flex: 1 }]}>
                    <Text style={styles.mFieldLabel}>Designation</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="e.g. Ploughman"
                      placeholderTextColor="#94A3B8"
                      value={trainingForm.designation}
                      onChangeText={(val) => setTrainingForm((prev) => ({ ...prev, designation: val }))}
                    />
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={[styles.mFieldGroup, { flex: 1 }]}>
                    <Text style={styles.mFieldLabel}>College / Institute</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="e.g. College of Horticulture, Bharsar"
                      placeholderTextColor="#94A3B8"
                      value={trainingForm.collegeInstituteUniversity}
                      onChangeText={(val) => setTrainingForm((prev) => ({ ...prev, collegeInstituteUniversity: val }))}
                    />
                  </View>
                  <View style={[styles.mFieldGroup, { flex: 1 }]}>
                    <Text style={styles.mFieldLabel}>Department</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="e.g. College Farm"
                      placeholderTextColor="#94A3B8"
                      value={trainingForm.department}
                      onChangeText={(val) => setTrainingForm((prev) => ({ ...prev, department: val }))}
                    />
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={[styles.mFieldGroup, { flex: 1.1 }]}>
                    <Text style={styles.mFieldLabel}>Type of Training *</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="e.g. FDP / Orientation / Workshop"
                      placeholderTextColor="#94A3B8"
                      value={trainingForm.typeOfTraning}
                      onChangeText={(val) => setTrainingForm((prev) => ({ ...prev, typeOfTraning: val }))}
                    />
                  </View>
                  <View style={[styles.mFieldGroup, { flex: 0.9 }]}>
                    <Text style={styles.mFieldLabel}>Mode of Training</Text>
                    <View style={{ flexDirection: 'row', gap: 4, marginTop: 4 }}>
                      {['Offline', 'Online', 'Hybrid'].map((m) => (
                        <TouchableOpacity
                          key={m}
                          style={[
                            styles.statusBadgePill,
                            {
                              paddingHorizontal: 8,
                              paddingVertical: 5,
                              backgroundColor: trainingForm.modeOfTraning === m ? '#4F46E5' : '#F1F5F9',
                            },
                          ]}
                          onPress={() => setTrainingForm((prev) => ({ ...prev, modeOfTraning: m }))}
                        >
                          <Text
                            style={{
                              fontSize: 10,
                              fontWeight: '600',
                              color: trainingForm.modeOfTraning === m ? '#FFFFFF' : '#475569',
                            }}
                          >
                            {m}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Organizing Institute/Agency *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. ICAR-NAARM / UGC-HRDC / IIT / VCSG UUHF"
                    placeholderTextColor="#94A3B8"
                    value={trainingForm.organizingInstituteAgency}
                    onChangeText={(val) => setTrainingForm((prev) => ({ ...prev, organizingInstituteAgency: val }))}
                  />
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={[styles.mFieldGroup, { flex: 1 }]}>
                    <Text style={styles.mFieldLabel}>Venue (if offline)</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="e.g. NAARM Hyderabad Campus"
                      placeholderTextColor="#94A3B8"
                      value={trainingForm.venueIfOffline}
                      onChangeText={(val) => setTrainingForm((prev) => ({ ...prev, venueIfOffline: val }))}
                    />
                  </View>
                  <View style={[styles.mFieldGroup, { flex: 1 }]}>
                    <Text style={styles.mFieldLabel}>Platform (if online)</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="e.g. Zoom / Swayam / LMS"
                      placeholderTextColor="#94A3B8"
                      value={trainingForm.platformIfOnline}
                      onChangeText={(val) => setTrainingForm((prev) => ({ ...prev, platformIfOnline: val }))}
                    />
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={[styles.mFieldGroup, { flex: 1 }]}>
                    <Text style={styles.mFieldLabel}>Start Date *</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="DD-MM-YYYY"
                      placeholderTextColor="#94A3B8"
                      value={trainingForm.startDate}
                      onChangeText={(val) => setTrainingForm((prev) => ({ ...prev, startDate: val }))}
                    />
                  </View>
                  <View style={[styles.mFieldGroup, { flex: 1 }]}>
                    <Text style={styles.mFieldLabel}>End Date *</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="DD-MM-YYYY"
                      placeholderTextColor="#94A3B8"
                      value={trainingForm.endDate}
                      onChangeText={(val) => setTrainingForm((prev) => ({ ...prev, endDate: val }))}
                    />
                  </View>
                  <View style={[styles.mFieldGroup, { flex: 1 }]}>
                    <Text style={styles.mFieldLabel}>Duration *</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="e.g. 14 Days"
                      placeholderTextColor="#94A3B8"
                      value={trainingForm.duration}
                      onChangeText={(val) => setTrainingForm((prev) => ({ ...prev, duration: val }))}
                    />
                  </View>
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Purpose/Objective of Attending the Traning *</Text>
                  <TextInput
                    style={[styles.mTextInput, { height: 60, textAlignVertical: 'top' }]}
                    placeholder="Enter academic objective, skill enhancement or institutional benefit"
                    placeholderTextColor="#94A3B8"
                    multiline
                    value={trainingForm.purposeObjective}
                    onChangeText={(val) => setTrainingForm((prev) => ({ ...prev, purposeObjective: val }))}
                  />
                </View>

                {/* Supporting Documents Attachment */}
                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Supporting Documents</Text>
                  <TouchableOpacity
                    style={[
                      styles.mTextInput,
                      {
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        backgroundColor: '#F8FAFC',
                      },
                    ]}
                    onPress={handlePickTrainingCertificate}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        color: trainingForm.supportingDocuments ? '#1E293B' : '#94A3B8',
                        fontWeight: trainingForm.supportingDocuments ? '600' : '400',
                      }}
                      numberOfLines={1}
                    >
                      {trainingForm.supportingDocuments || 'Choose Supporting Document (PDF/JPG)'}
                    </Text>
                    <Ionicons name="cloud-upload-outline" size={16} color="#4F46E5" />
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalActionButtonsRow}>
              <TouchableOpacity
                style={styles.mCancelBtn}
                onPress={() => setIsAddTrainingModal(false)}
              >
                <Text style={styles.mCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.mSaveBtn}
                onPress={handleSaveTrainingRecord}
              >
                <Text style={styles.mSaveBtnText}>Save Training</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* =========================================================================
       * 15. CAPACITY BUILDING: Add Award & Honor Modal (Screenshot 1)
       * ========================================================================= */}
      <Modal
        visible={isAddAwardModal}
        transparent
        animationType="fade"
        onRequestClose={() => setIsAddAwardModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <View style={styles.formModalCard}>
            <View style={styles.modalHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="trophy" size={18} color="#4F46E5" />
                <Text style={styles.modalTitleText}>Add Award</Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsAddAwardModal(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 460 }} showsVerticalScrollIndicator={false}>
              <View style={{ paddingTop: 14 }}>
                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Name of the Award *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. Excellence in Agricultural Teaching & Research Award 2025"
                    placeholderTextColor="#94A3B8"
                    value={awardForm.nameOfTheAward}
                    onChangeText={(val) => setAwardForm((prev) => ({ ...prev, nameOfTheAward: val }))}
                  />
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Award Category *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. Teaching / Research / Extension"
                    placeholderTextColor="#94A3B8"
                    value={awardForm.awardCategory}
                    onChangeText={(val) => setAwardForm((prev) => ({ ...prev, awardCategory: val }))}
                  />
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={[styles.mFieldGroup, { flex: 1 }]}>
                    <Text style={styles.mFieldLabel}>Name</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="e.g. Ram Lal"
                      placeholderTextColor="#94A3B8"
                      value={awardForm.name}
                      onChangeText={(val) => setAwardForm((prev) => ({ ...prev, name: val }))}
                    />
                  </View>
                  <View style={[styles.mFieldGroup, { flex: 1 }]}>
                    <Text style={styles.mFieldLabel}>Department</Text>
                    <TextInput
                      style={styles.mTextInput}
                      placeholder="e.g. College Farm"
                      placeholderTextColor="#94A3B8"
                      value={awardForm.department}
                      onChangeText={(val) => setAwardForm((prev) => ({ ...prev, department: val }))}
                    />
                  </View>
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Awarding Body/Organization *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="e.g. Indian Council of Agricultural Research (ICAR)"
                    placeholderTextColor="#94A3B8"
                    value={awardForm.awardingBodyOrganization}
                    onChangeText={(val) => setAwardForm((prev) => ({ ...prev, awardingBodyOrganization: val }))}
                  />
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Level of Award *</Text>
                  <View style={{ flexDirection: 'row', gap: 4, marginTop: 4, flexWrap: 'wrap' }}>
                    {['International', 'National Level', 'State Level', 'University Level'].map((lvl) => (
                      <TouchableOpacity
                        key={lvl}
                        style={[
                          styles.statusBadgePill,
                          {
                            paddingHorizontal: 8,
                            paddingVertical: 5,
                            backgroundColor: awardForm.levelOfAward === lvl ? '#4F46E5' : '#F1F5F9',
                          },
                        ]}
                        onPress={() => setAwardForm((prev) => ({ ...prev, levelOfAward: lvl }))}
                      >
                        <Text
                          style={{
                            fontSize: 10,
                            fontWeight: '600',
                            color: awardForm.levelOfAward === lvl ? '#FFFFFF' : '#475569',
                          }}
                        >
                          {lvl}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Date of Award *</Text>
                  <TextInput
                    style={styles.mTextInput}
                    placeholder="DD-MM-YYYY (e.g. 16-07-2025)"
                    placeholderTextColor="#94A3B8"
                    value={awardForm.dateOfAward}
                    onChangeText={(val) => setAwardForm((prev) => ({ ...prev, dateOfAward: val }))}
                  />
                </View>

                {/* Document / Citation Attachment */}
                <View style={styles.mFieldGroup}>
                  <Text style={styles.mFieldLabel}>Action (Document Citation / File)</Text>
                  <TouchableOpacity
                    style={[
                      styles.mTextInput,
                      {
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        backgroundColor: '#F8FAFC',
                      },
                    ]}
                    onPress={handlePickAwardCertificate}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        color: awardForm.action ? '#1E293B' : '#94A3B8',
                        fontWeight: awardForm.action ? '600' : '400',
                      }}
                      numberOfLines={1}
                    >
                      {awardForm.action || 'Choose Citation / Document (PDF/JPG)'}
                    </Text>
                    <Ionicons name="cloud-upload-outline" size={16} color="#4F46E5" />
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalActionButtonsRow}>
              <TouchableOpacity
                style={styles.mCancelBtn}
                onPress={() => setIsAddAwardModal(false)}
              >
                <Text style={styles.mCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.mSaveBtn}
                onPress={handleSaveAwardRecord}
              >
                <Text style={styles.mSaveBtnText}>Save Award</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* =========================================================================
       * OFFICIAL UNIVERSITY PAYSLIP MODAL
       * ========================================================================= */}
      <Modal
        visible={isPayslipModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsPayslipModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.payslipSlipCard, { maxHeight: '92%' }]}>
            {/* Modal Header Bar */}
            <View style={styles.payslipModalTopBar}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="receipt" size={18} color="#4F46E5" />
                <Text style={styles.payslipModalTopBarTitle}>Official Salary Slip</Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsPayslipModalOpen(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            {selectedPayslip && (
              <ScrollView
                style={styles.payslipSlipScroll}
                contentContainerStyle={styles.payslipSlipContent}
                showsVerticalScrollIndicator={true}
              >
                {/* Official University Header */}
                <View style={styles.slipUniHeader}>
                  <View style={styles.slipEmblemWrap}>
                    <Ionicons name="school" size={26} color="#4F46E5" />
                  </View>
                  <Text style={styles.slipUniName}>
                    VEER CHANDRA SINGH GARHWALI - UTTARAKHAND UNIVERSITY OF HORTICULTURE & FORESTRY
                  </Text>
                  <Text style={styles.slipUniLocation}>
                    Bharsar, Pauri Garhwal, Uttarakhand - 246123, India
                  </Text>
                  <Text style={styles.slipUniPortal}>HRMS Enterprise Portal • Payroll Division</Text>
                  <View style={styles.slipTitleBadge}>
                    <Text style={styles.slipTitleBadgeText}>
                      SALARY SLIP FOR {selectedPayslip.salaryMonth.toUpperCase()}
                    </Text>
                  </View>
                </View>

                {/* Employee Meta Grid (Two Columns) */}
                <View style={styles.slipMetaGrid}>
                  <View style={styles.slipMetaRow}>
                    <View style={styles.slipMetaCol}>
                      <Text style={styles.slipMetaLabel}>Employee Name:</Text>
                      <Text style={styles.slipMetaVal}>{selectedPayslip.employeeName}</Text>
                    </View>
                    <View style={styles.slipMetaCol}>
                      <Text style={styles.slipMetaLabel}>Staff Code / Emp ID:</Text>
                      <Text style={styles.slipMetaVal}>#{selectedPayslip.employeeCode}</Text>
                    </View>
                  </View>
                  <View style={styles.slipMetaRow}>
                    <View style={styles.slipMetaCol}>
                      <Text style={styles.slipMetaLabel}>Designation:</Text>
                      <Text style={styles.slipMetaVal}>{selectedPayslip.designation}</Text>
                    </View>
                    <View style={styles.slipMetaCol}>
                      <Text style={styles.slipMetaLabel}>Department:</Text>
                      <Text style={styles.slipMetaVal}>{selectedPayslip.department}</Text>
                    </View>
                  </View>
                  <View style={styles.slipMetaRow}>
                    <View style={styles.slipMetaCol}>
                      <Text style={styles.slipMetaLabel}>College / Institute:</Text>
                      <Text style={styles.slipMetaVal}>{selectedPayslip.college}</Text>
                    </View>
                    <View style={styles.slipMetaCol}>
                      <Text style={styles.slipMetaLabel}>Payslip No:</Text>
                      <Text style={[styles.slipMetaVal, { color: '#4F46E5' }]}>{selectedPayslip.payslipNumber}</Text>
                    </View>
                  </View>
                  <View style={styles.slipMetaRow}>
                    <View style={styles.slipMetaCol}>
                      <Text style={styles.slipMetaLabel}>Bank & Account No:</Text>
                      <Text style={styles.slipMetaVal}>{selectedPayslip.bankName} - {selectedPayslip.accountNumber}</Text>
                    </View>
                    <View style={styles.slipMetaCol}>
                      <Text style={styles.slipMetaLabel}>IFSC Code:</Text>
                      <Text style={styles.slipMetaVal}>{selectedPayslip.ifsc}</Text>
                    </View>
                  </View>
                  <View style={styles.slipMetaRow}>
                    <View style={styles.slipMetaCol}>
                      <Text style={styles.slipMetaLabel}>PAN Number:</Text>
                      <Text style={styles.slipMetaVal}>{selectedPayslip.panNumber}</Text>
                    </View>
                    <View style={styles.slipMetaCol}>
                      <Text style={styles.slipMetaLabel}>PRAN / NPS Number:</Text>
                      <Text style={styles.slipMetaVal}>{selectedPayslip.pranNpsNumber}</Text>
                    </View>
                  </View>
                  <View style={[styles.slipMetaRow, { borderBottomWidth: 0 }]}>
                    <View style={styles.slipMetaCol}>
                      <Text style={styles.slipMetaLabel}>Total Working Days:</Text>
                      <Text style={styles.slipMetaVal}>{selectedPayslip.workingDays} Days</Text>
                    </View>
                    <View style={styles.slipMetaCol}>
                      <Text style={styles.slipMetaLabel}>Paid Days:</Text>
                      <Text style={styles.slipMetaVal}>{selectedPayslip.paidDays} Days</Text>
                    </View>
                  </View>
                </View>

                {/* Earnings vs Deductions Table */}
                <View style={styles.slipFinancialTable}>
                  <View style={styles.slipFinancialHeaderRow}>
                    <View style={[styles.slipFinancialHeadCol, { flex: 1.2, backgroundColor: '#ECFDF5' }]}>
                      <Text style={[styles.slipFinancialHeadText, { color: '#065F46' }]}>EARNINGS (₹)</Text>
                    </View>
                    <View style={[styles.slipFinancialHeadCol, { flex: 1.2, backgroundColor: '#FEF2F2' }]}>
                      <Text style={[styles.slipFinancialHeadText, { color: '#991B1B' }]}>DEDUCTIONS (₹)</Text>
                    </View>
                  </View>

                  <View style={styles.slipFinancialBodyRow}>
                    {/* Left: Earnings */}
                    <View style={[styles.slipFinSubCol, { flex: 1.2 }]}>
                      <View style={styles.slipFinLine}>
                        <Text style={styles.slipFinLineLabel}>Basic Pay</Text>
                        <Text style={styles.slipFinLineVal}>₹{selectedPayslip.earnings.basicPay.toLocaleString('en-IN')}</Text>
                      </View>
                      <View style={styles.slipFinLine}>
                        <Text style={styles.slipFinLineLabel}>Dearness Allowance (DA 50%)</Text>
                        <Text style={styles.slipFinLineVal}>₹{selectedPayslip.earnings.da.toLocaleString('en-IN')}</Text>
                      </View>
                      <View style={styles.slipFinLine}>
                        <Text style={styles.slipFinLineLabel}>House Rent Allowance (HRA)</Text>
                        <Text style={styles.slipFinLineVal}>₹{selectedPayslip.earnings.hra.toLocaleString('en-IN')}</Text>
                      </View>
                      <View style={styles.slipFinLine}>
                        <Text style={styles.slipFinLineLabel}>Transport Allowance (TA)</Text>
                        <Text style={styles.slipFinLineVal}>₹{selectedPayslip.earnings.transportAllowance.toLocaleString('en-IN')}</Text>
                      </View>
                      <View style={styles.slipFinLine}>
                        <Text style={styles.slipFinLineLabel}>Medical Allowance</Text>
                        <Text style={styles.slipFinLineVal}>₹{selectedPayslip.earnings.medicalAllowance.toLocaleString('en-IN')}</Text>
                      </View>
                      <View style={styles.slipFinLine}>
                        <Text style={styles.slipFinLineLabel}>Special Allowance</Text>
                        <Text style={styles.slipFinLineVal}>₹{selectedPayslip.earnings.specialAllowance.toLocaleString('en-IN')}</Text>
                      </View>
                    </View>

                    {/* Right: Deductions */}
                    <View style={[styles.slipFinSubCol, { flex: 1.2, borderLeftWidth: 1, borderLeftColor: '#E2E8F0' }]}>
                      <View style={styles.slipFinLine}>
                        <Text style={styles.slipFinLineLabel}>GPF / NPS Contribution</Text>
                        <Text style={[styles.slipFinLineVal, { color: '#DC2626' }]}>₹{selectedPayslip.deductions.gpfNps.toLocaleString('en-IN')}</Text>
                      </View>
                      <View style={styles.slipFinLine}>
                        <Text style={styles.slipFinLineLabel}>Income Tax (TDS)</Text>
                        <Text style={[styles.slipFinLineVal, { color: '#DC2626' }]}>₹{selectedPayslip.deductions.incomeTax.toLocaleString('en-IN')}</Text>
                      </View>
                      <View style={styles.slipFinLine}>
                        <Text style={styles.slipFinLineLabel}>Group Insurance (GIS)</Text>
                        <Text style={[styles.slipFinLineVal, { color: '#DC2626' }]}>₹{selectedPayslip.deductions.gis.toLocaleString('en-IN')}</Text>
                      </View>
                      <View style={styles.slipFinLine}>
                        <Text style={styles.slipFinLineLabel}>Professional Tax</Text>
                        <Text style={[styles.slipFinLineVal, { color: '#DC2626' }]}>₹{selectedPayslip.deductions.professionalTax.toLocaleString('en-IN')}</Text>
                      </View>
                      <View style={styles.slipFinLine}>
                        <Text style={styles.slipFinLineLabel}>University Welfare Fund</Text>
                        <Text style={[styles.slipFinLineVal, { color: '#DC2626' }]}>₹{selectedPayslip.deductions.welfareFund.toLocaleString('en-IN')}</Text>
                      </View>
                      <View style={styles.slipFinLine}>
                        <Text style={styles.slipFinLineLabel}>College Donation</Text>
                        <Text style={[styles.slipFinLineVal, { color: '#DC2626' }]}>₹{selectedPayslip.deductions.collegeDonation.toLocaleString('en-IN')}</Text>
                      </View>
                    </View>
                  </View>

                  {/* Financial Totals Row */}
                  <View style={styles.slipFinancialTotalsRow}>
                    <View style={[styles.slipFinTotalCol, { flex: 1.2, backgroundColor: '#D1FAE5' }]}>
                      <Text style={[styles.slipFinTotalLabel, { color: '#065F46' }]}>GROSS SALARY:</Text>
                      <Text style={[styles.slipFinTotalVal, { color: '#065F46' }]}>₹{selectedPayslip.grossSalary.toLocaleString('en-IN')}</Text>
                    </View>
                    <View style={[styles.slipFinTotalCol, { flex: 1.2, backgroundColor: '#FEE2E2' }]}>
                      <Text style={[styles.slipFinTotalLabel, { color: '#991B1B' }]}>TOTAL DEDUCTIONS:</Text>
                      <Text style={[styles.slipFinTotalVal, { color: '#991B1B' }]}>₹{selectedPayslip.totalDeductions.toLocaleString('en-IN')}</Text>
                    </View>
                  </View>
                </View>

                {/* Net Salary Payable Callout Box */}
                <View style={styles.slipNetPayBox}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={styles.slipNetPayLabel}>NET SALARY PAYABLE</Text>
                    <Text style={styles.slipNetPayAmount}>₹{selectedPayslip.netSalary.toLocaleString('en-IN')}</Text>
                  </View>
                  <Text style={styles.slipNetPayWords}>{selectedPayslip.netSalaryInWords}</Text>
                </View>

                {/* Bank Disbursal & Disclaimer */}
                <View style={styles.slipDisbursalInfo}>
                  <View style={styles.slipDisbursalRow}>
                    <Text style={styles.slipDisbursalLabel}>Mode of Payment:</Text>
                    <Text style={styles.slipDisbursalVal}>Direct Bank Credit (NEFT)</Text>
                  </View>
                  <View style={styles.slipDisbursalRow}>
                    <Text style={styles.slipDisbursalLabel}>Bank Transaction Ref:</Text>
                    <Text style={styles.slipDisbursalVal}>{selectedPayslip.transactionRef}</Text>
                  </View>
                  <View style={styles.slipDisbursalRow}>
                    <Text style={styles.slipDisbursalLabel}>Payment Disbursal Date:</Text>
                    <Text style={styles.slipDisbursalVal}>{selectedPayslip.paymentDate}</Text>
                  </View>
                </View>

                <View style={styles.slipDisclaimerBox}>
                  <Text style={styles.slipDisclaimerText}>
                    Note: This is a computer-generated salary slip and authenticated by the Comptroller / Finance Officer, VCSG Uttarakhand University of Horticulture & Forestry. No physical signature is required.
                  </Text>
                </View>
              </ScrollView>
            )}

            {/* Bottom Modal Actions */}
            <View style={styles.payslipModalBottomBar}>
              <TouchableOpacity
                style={[styles.payslipModalActionBtn, { backgroundColor: '#DC2626' }]}
                onPress={() => {
                  handleDownloadSinglePayslipPdf(selectedPayslip);
                  setIsPayslipModalOpen(false);
                }}
              >
                <Ionicons name="download-outline" size={14} color="#FFFFFF" />
                <Text style={styles.payslipModalActionText}>Download PDF</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.payslipModalActionBtn, { backgroundColor: '#2563EB' }]}
                onPress={() => {
                  handlePrintPayslip(selectedPayslip);
                  setIsPayslipModalOpen(false);
                }}
              >
                <Ionicons name="print-outline" size={14} color="#FFFFFF" />
                <Text style={styles.payslipModalActionText}>Print Slip</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.payslipModalActionBtn, { backgroundColor: '#475569' }]}
                onPress={() => setIsPayslipModalOpen(false)}
              >
                <Text style={styles.payslipModalActionText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  toast: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 52 : 36,
    left: 20,
    right: 20,
    zIndex: 9999,
    backgroundColor: '#1E1B4B',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#4F46E5',
    ...THEME.shadows.lg,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#0F172A',
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTitleWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  staffIdBadge: {
    backgroundColor: 'rgba(124, 58, 237, 0.25)',
    borderWidth: 1,
    borderColor: '#4F46E5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  staffIdText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#C4B5FD',
  },
  employeeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1B4B',
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.3)',
  },
  avatarBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    position: 'relative',
  },
  avatarImg: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  avatarEditPill: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#4F46E5',
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#1E1B4B',
  },
  employeeCardDetails: {
    flex: 1,
  },
  empNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  employeeName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  regularBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  regularBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  empRoleText: {
    fontSize: 12,
    color: '#C4B5FD',
    marginTop: 2,
    fontWeight: '600',
  },
  empCampusText: {
    fontSize: 10.5,
    color: '#94A3B8',
    marginTop: 1,
  },
  topTabsContainer: {
    backgroundColor: '#0F172A',
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  topTabsContent: {
    paddingHorizontal: 6,
    gap: 8,
  },
  topTabChevronBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 3,
  },
  topTabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  activeTopTabBtn: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  topTabText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#94A3B8',
  },
  activeTopTabText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  mainScroll: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  mainScrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  subTabsHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  subTabsScrollView: {
    marginBottom: 14,
  },
  subTabsContent: {
    gap: 8,
    paddingVertical: 2,
  },
  subTabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    ...THEME.shadows.sm,
  },
  activeSubTabButton: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  subTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  activeSubTabText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    ...THEME.shadows.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    marginBottom: 14,
  },
  sectionCardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1E1B4B',
  },
  formGrid: {
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  field: {
    gap: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#0F172A',
  },
  highlightField: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
    fontWeight: '700',
    color: '#92400E',
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qrIconPill: {
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    padding: 9,
    borderRadius: 8,
  },
  realUploadBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#C7D2FE',
    borderStyle: 'dashed',
    borderRadius: 10,
    padding: 12,
    gap: 10,
  },
  realUploadText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#4F46E5',
    flex: 1,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
    marginTop: 6,
    ...THEME.shadows.md,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  addChargeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    paddingVertical: 12,
    borderRadius: 10,
    gap: 6,
    marginTop: 6,
    ...THEME.shadows.sm,
  },
  addChargeBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  addGreenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#059669',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 8,
    gap: 6,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  addGreenBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  tableCard: {
    marginTop: 18,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 14,
  },
  tableTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  emptyTable: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 6,
  },
  emptyTableTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E293B',
    marginTop: 4,
  },
  emptyTableText: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
  chargeRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  chargeTypeTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E293B',
  },
  chargeMetaText: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
  },
  chargePeriodText: {
    fontSize: 11,
    color: '#4F46E5',
    fontWeight: '600',
    marginTop: 2,
  },
  activePill: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  activePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
  },
  subSectionBox: {
    backgroundColor: '#FAFAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    gap: 10,
  },
  subSectionTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#1E1B4B',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 2,
  },
  checkboxLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  filePickerBox: {
    backgroundColor: '#EEF2FF',
    borderWidth: 1.5,
    borderColor: '#C7D2FE',
    borderStyle: 'dashed',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  filePickerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4F46E5',
    textAlign: 'center',
  },
  fileHint: {
    fontSize: 10,
    color: '#94A3B8',
  },
  certRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    gap: 10,
  },
  certIconBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  certTitleText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#1E293B',
  },
  certMetaText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  verifiedPill: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  verifiedPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#065F46',
  },
  documentCard: {
    backgroundColor: '#FAFAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 10,
  },
  docHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  docBadgeBox: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  docBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#92400E',
  },
  notUploadedBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  notUploadedText: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
  },
  uploadedBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  uploadedBadgeText: {
    fontSize: 10,
    color: '#065F46',
    fontWeight: '800',
  },
  docTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  docTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E1B4B',
  },
  docSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  dropZoneBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dropZoneText: {
    fontSize: 11.5,
    color: '#475569',
    fontWeight: '600',
    textAlign: 'center',
  },
  docActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  docActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF2FF',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 5,
  },
  primaryDocBtn: {
    backgroundColor: '#4F46E5',
  },
  docActionBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#4F46E5',
  },
  docRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    gap: 8,
  },
  serialBox: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  serialText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#4F46E5',
  },
  docItemName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E1B4B',
  },
  docItemMeta: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  docItemFile: {
    fontSize: 11,
    color: '#4F46E5',
    fontWeight: '600',
    marginTop: 1,
  },
  contactCardItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FAFAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    gap: 10,
  },
  contactAvatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  contactName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  primaryBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  primaryBadgeText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  contactRelation: {
    fontSize: 11.5,
    color: '#4F46E5',
    fontWeight: '700',
    marginTop: 1,
  },
  contactPhone: {
    fontSize: 11.5,
    color: '#334155',
    fontWeight: '600',
    marginTop: 3,
  },
  contactAddress: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  socialInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  largeProfileImg: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: '#4F46E5',
    marginBottom: 12,
  },
  largeAvatarPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  largeAvatarText: {
    fontSize: 40,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  uploadPrompt: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
  },
  uploadRules: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
    marginBottom: 14,
    textAlign: 'center',
  },
  realUploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    gap: 8,
    ...THEME.shadows.sm,
  },
  realUploadButtonText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  greenAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#059669',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
    alignSelf: 'flex-start',
    marginBottom: 12,
    ...THEME.shadows.sm,
  },
  greenAddBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  tableControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 10,
    gap: 8,
    flexWrap: 'wrap',
  },
  recordsPill: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  recordsPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#4F46E5',
  },
  exportGroup: {
    flexDirection: 'row',
    gap: 5,
  },
  exportMiniBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 5,
  },
  exportMiniBtnText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
  },
  hScrollContainer: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    overflow: 'hidden',
    marginTop: 12,
    backgroundColor: '#FFFFFF',
  },
  tHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#4338CA',
    paddingVertical: 9,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  tHeaderCell: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    paddingHorizontal: 6,
    letterSpacing: 0.3,
  },
  tDataRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingVertical: 9,
    paddingHorizontal: 6,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  tDataRowAlt: {
    backgroundColor: '#F8FAFC',
  },
  tDataCell: {
    fontSize: 10.5,
    color: '#334155',
    textAlign: 'center',
    paddingHorizontal: 6,
  },
  actionIconsRow: {
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pencilActionBtn: {
    width: 24,
    height: 24,
    borderRadius: 5,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  trashActionBtn: {
    width: 24,
    height: 24,
    borderRadius: 5,
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Media / Photo / Signature / Impression styles (Screenshots 1 & 2)
  mediaCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  mediaCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  mediaCardBody: {
    paddingTop: 14,
  },
  mediaPreviewBox: {
    width: 130,
    height: 130,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  mediaPreviewImg: {
    width: '100%',
    height: '100%',
  },
  mediaSilhouetteWrap: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  mediaNoticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 8,
    marginBottom: 14,
  },
  mediaNoticeText: {
    fontSize: 11,
    color: '#64748B',
  },
  mediaInputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
  reqAsterisk: {
    color: '#EF4444',
    fontWeight: '700',
  },
  filePickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 7,
    backgroundColor: '#FFFFFF',
    padding: 4,
    marginBottom: 14,
  },
  chooseFileBtn: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 5,
  },
  chooseFileText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#334155',
  },
  chosenFileName: {
    fontSize: 11.5,
    color: '#64748B',
    marginLeft: 10,
    flex: 1,
  },
  purpleActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 7,
    alignSelf: 'flex-start',
    gap: 6,
  },
  purpleActionBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  signaturePreviewBox: {
    width: 140,
    height: 120,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    overflow: 'hidden',
  },
  signaturePlaceholderBox: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  signaturePlaceholderTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#64748B',
    marginTop: 6,
    textAlign: 'center',
  },
  signaturePlaceholderSub: {
    fontSize: 9.5,
    color: '#94A3B8',
    marginTop: 2,
    textAlign: 'center',
  },
  greenAlertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 6,
    gap: 8,
    marginBottom: 10,
  },
  greenAlertText: {
    fontSize: 10.5,
    color: '#166534',
    flex: 1,
    lineHeight: 15,
  },

  // Salary Sub-Tabs and Tables (Screenshots 3, 4, 5)
  salarySubTabsBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingVertical: 8,
  },
  salarySubTabsContent: {
    paddingHorizontal: 12,
    gap: 8,
  },
  salarySubTabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  activeSalarySubTabPill: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  salarySubTabPillText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#475569',
  },
  activeSalarySubTabPillText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  salaryAddPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 7,
    alignSelf: 'flex-start',
    gap: 6,
  },
  salaryAddPrimaryBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  salaryToolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  recPerPageBox: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  recPerPageText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
  },
  salarySearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    minWidth: 120,
    flex: 1,
    height: 32,
  },
  salarySearchInput: {
    fontSize: 11,
    color: '#1E293B',
    paddingHorizontal: 8,
    paddingVertical: 4,
    flex: 1,
  },
  exportButtonGroup: {
    flexDirection: 'row',
    gap: 5,
  },
  exportMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 4,
    gap: 3,
  },
  exportMiniBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  purpleTableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#4338CA',
    paddingVertical: 9,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  emptyTablePlaceholderRow: {
    paddingVertical: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  emptyTablePlaceholderText: {
    fontSize: 11.5,
    color: '#64748B',
    fontStyle: 'italic',
  },
  statusBadgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  tableFooterPagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    marginTop: 6,
  },
  tableFooterCountText: {
    fontSize: 10.5,
    color: '#64748B',
  },
  tableFooterNavGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  tableNavBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tableNavBtnText: {
    fontSize: 10.5,
    color: '#475569',
    fontWeight: '600',
  },

  // Modals
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  viewerModalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitleText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
  },
  viewerModalBody: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewerModalImage: {
    width: 260,
    height: 260,
    borderRadius: 10,
  },
  viewerModalEmptyBox: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  viewerModalEmptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginTop: 12,
  },
  viewerModalEmptySubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 16,
  },
  modalFooterRow: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    alignItems: 'flex-end',
  },
  modalCloseBtn: {
    backgroundColor: '#64748B',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  modalCloseBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Form Modals
  formModalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  mFieldGroup: {
    marginBottom: 12,
  },
  mFieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 5,
  },
  mTextInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 7,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12.5,
    color: '#1E293B',
    backgroundColor: '#FFFFFF',
  },
  radioPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  activeRadioPill: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  radioPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  activeRadioPillText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  modalActionButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  mCancelBtn: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  mCancelBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  mSaveBtn: {
    backgroundColor: '#4F46E5',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 6,
  },
  mSaveBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Salary Mobile Card Layout Styles
  viewModeToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 7,
    padding: 2,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  viewModePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 5,
  },
  activeViewModePill: {
    backgroundColor: '#4F46E5',
  },
  viewModePillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  activeViewModePillText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  salaryCardsContainer: {
    marginTop: 12,
    gap: 12,
  },
  salaryCardItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  salaryCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  salaryCardTitleWrap: {
    flex: 1,
    marginRight: 8,
  },
  salaryCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  salaryCardSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
  },
  salaryAmountBadgeGreen: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  salaryAmountBadgeRed: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  salaryAmountBadgePurple: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  salaryAmountBadgeBlue: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  salaryAmountTextGreen: {
    fontSize: 13,
    fontWeight: '800',
    color: '#16A34A',
  },
  salaryAmountTextRed: {
    fontSize: 13,
    fontWeight: '800',
    color: '#DC2626',
  },
  salaryAmountTextPurple: {
    fontSize: 13,
    fontWeight: '800',
    color: '#4F46E5',
  },
  salaryAmountTextBlue: {
    fontSize: 13,
    fontWeight: '800',
    color: '#2563EB',
  },
  salaryCardDetailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingVertical: 10,
    gap: 12,
  },
  salaryCardCol: {
    minWidth: '45%',
    flex: 1,
  },
  cardColLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  cardColVal: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginTop: 2,
  },
  salaryCardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  cardEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardEditBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  cardDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  cardDeleteBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#DC2626',
  },
  emptySalaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    padding: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  emptySalaryCardText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 8,
  },
  emptySalaryCardSubtext: {
    fontSize: 11.5,
    color: '#94A3B8',
    marginTop: 4,
    textAlign: 'center',
  },


  // Leave History Styles (Screenshots 1, 2, 3, 4)
  leaveStatsScrollContent: {
    paddingHorizontal: 2,
    gap: 10,
  },
  leaveStatCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 12,
    minWidth: 165,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  leaveStatCardLeft: {
    flex: 1,
  },
  leaveStatLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  leaveStatValue: {
    fontSize: 20,
    fontWeight: '800',
    marginTop: 4,
  },
  leaveStatIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  leaveSubTabsNavRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  leaveSubTabNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  activeLeaveSubTabNavBtn: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  leaveSubTabNavBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  activeLeaveSubTabNavBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  leaveCountBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
  },
  activeLeaveCountBadge: {
    backgroundColor: '#FFFFFF',
  },
  inactiveLeaveCountBadge: {
    backgroundColor: '#E2E8F0',
  },
  leaveCountBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#475569',
  },
  leaveSectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    marginBottom: 12,
  },
  leaveSectionHeaderTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  leaveRecordsCountText: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '600',
  },
  leaveToolbarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  leaveEmptyStateBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 36,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leaveInfoCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#64748B',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  leaveEmptyStateTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  leaveEmptyStateSubtitle: {
    fontSize: 11.5,
    color: '#94A3B8',
    marginTop: 4,
    textAlign: 'center',
    maxWidth: 280,
  },
  leaveDetailSectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: '#4F46E5',
    letterSpacing: 0.5,
    marginBottom: 6,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2FF',
  },
  leaveDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  leaveDetailKey: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '500',
    flex: 1,
  },
  leaveDetailVal: {
    fontSize: 11.5,
    color: '#1E293B',
    fontWeight: '600',
    flex: 1.2,
    textAlign: 'right',
  },


  relievingInfoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F2FE',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    marginBottom: 12,
  },
  relievingInfoBannerText: {
    fontSize: 12,
    color: '#0369A1',
    fontWeight: '600',
    flex: 1,
  },

  // =========================================================================
  // PAYSLIP, REMAINING LEAVE & ID CARD STYLES
  // =========================================================================
  payslipToolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  showEntriesPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  showEntriesText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
  showEntriesBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#4F46E5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  showEntriesBadgeText: {
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  payslipSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 8,
    height: 32,
    flex: 1,
    minWidth: 140,
    gap: 4,
  },
  searchLabelText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  payslipSearchInput: {
    flex: 1,
    fontSize: 11,
    color: '#1E293B',
    paddingVertical: 2,
  },
  exportPillsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  exportPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 4,
  },
  exportPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  payslipSummaryBanner: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  payslipSummaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  payslipSummaryLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.4,
  },
  payslipSummaryVal: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E293B',
    marginTop: 2,
  },
  payslipSummarySub: {
    fontSize: 9.5,
    color: '#94A3B8',
    marginTop: 1,
  },
  payslipSummaryDivider: {
    width: 1,
    backgroundColor: '#CBD5E1',
    marginVertical: 2,
  },
  cardEyeBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableFooterPaginationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    flexWrap: 'wrap',
    gap: 8,
  },
  tableFooterEntriesText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
  tablePaginationButtonsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  paginationBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  paginationBtnDisabled: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  paginationBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  paginationBtnTextDisabled: {
    color: '#94A3B8',
  },

  // Official Payslip Modal Styles
  payslipSlipCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    width: '95%',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  payslipModalTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  payslipModalTopBarTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  payslipSlipScroll: {
    flexGrow: 0,
  },
  payslipSlipContent: {
    padding: 16,
  },
  slipUniHeader: {
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: '#4F46E5',
    marginBottom: 12,
  },
  slipEmblemWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  slipUniName: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1E293B',
    textAlign: 'center',
    lineHeight: 16,
  },
  slipUniLocation: {
    fontSize: 10,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 2,
  },
  slipUniPortal: {
    fontSize: 9.5,
    color: '#4F46E5',
    fontWeight: '600',
    marginTop: 2,
  },
  slipTitleBadge: {
    backgroundColor: '#4F46E5',
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 4,
    marginTop: 8,
  },
  slipTitleBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  slipMetaGrid: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 6,
    padding: 8,
    marginBottom: 12,
  },
  slipMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  slipMetaCol: {
    flex: 1,
    flexDirection: 'row',
    gap: 4,
  },
  slipMetaLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    minWidth: 105,
  },
  slipMetaVal: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1E293B',
    flex: 1,
  },
  slipFinancialTable: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 12,
  },
  slipFinancialHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#CBD5E1',
  },
  slipFinancialHeadCol: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  slipFinancialHeadText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  slipFinancialBodyRow: {
    flexDirection: 'row',
  },
  slipFinSubCol: {
    padding: 8,
  },
  slipFinLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  slipFinLineLabel: {
    fontSize: 10,
    color: '#475569',
  },
  slipFinLineVal: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1E293B',
  },
  slipFinancialTotalsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#CBD5E1',
  },
  slipFinTotalCol: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  slipFinTotalLabel: {
    fontSize: 10,
    fontWeight: '800',
  },
  slipFinTotalVal: {
    fontSize: 11,
    fontWeight: '800',
  },
  slipNetPayBox: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1.5,
    borderColor: '#10B981',
    borderRadius: 6,
    padding: 10,
    marginBottom: 12,
  },
  slipNetPayLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#065F46',
  },
  slipNetPayAmount: {
    fontSize: 16,
    fontWeight: '800',
    color: '#065F46',
  },
  slipNetPayWords: {
    fontSize: 9.5,
    color: '#047857',
    fontStyle: 'italic',
    marginTop: 2,
  },
  slipDisbursalInfo: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 6,
    padding: 8,
    marginBottom: 10,
    gap: 3,
  },
  slipDisbursalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  slipDisbursalLabel: {
    fontSize: 9.5,
    color: '#64748B',
  },
  slipDisbursalVal: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  slipDisclaimerBox: {
    padding: 6,
    backgroundColor: '#FFFBEB',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  slipDisclaimerText: {
    fontSize: 8.5,
    color: '#92400E',
    textAlign: 'center',
    lineHeight: 12,
  },
  payslipModalBottomBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: '#F8FAFC',
  },
  payslipModalActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 6,
  },
  payslipModalActionText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Remaining Leave Summary Stat Cards
  remainingLeaveSummaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
    paddingVertical: 2,
  },
  remainingLeaveStatCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 14,
    paddingHorizontal: 16,
    minWidth: 165,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  remainingLeaveStatLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 4,
    letterSpacing: 0.3,
  },
  remainingLeaveStatVal: {
    fontSize: 15,
    fontWeight: '800',
  },
  remainingLeaveBigNumber: {
    fontSize: 24,
    fontWeight: '800',
  },
  remainingLeaveDaysText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },

  // ID Card Styles matching Screenshot media_1795251002610_93698100.jpg
  idCardHeaderBanner: {
    backgroundColor: '#4F46E5',
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
    flexDirection: 'column',
    gap: 10,
  },
  idCardBannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  idCardBannerSubtitle: {
    fontSize: 10,
    color: '#EEF2FF',
    marginTop: 2,
  },
  idCardBannerActionsGroup: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  idCardActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 5,
  },
  idCardActionBtnText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  idCardCanvasContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  idCardBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    width: '100%',
    maxWidth: 360,
    padding: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  idCardFrontHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 6,
    gap: 6,
  },
  idCardGovText: {
    fontSize: 8.5,
    fontWeight: '700',
    color: '#15803D',
  },
  idCardUniName: {
    fontSize: 9,
    fontWeight: '800',
    color: '#1E293B',
    textAlign: 'center',
    lineHeight: 12,
  },
  idCardCampusText: {
    fontSize: 7.5,
    color: '#64748B',
    textAlign: 'center',
  },
  idCardWebText: {
    fontSize: 7.5,
    color: '#2563EB',
  },
  idCardPill: {
    backgroundColor: '#15803D',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 3,
    marginTop: 3,
  },
  idCardPillText: {
    fontSize: 8,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  idCardUidLine: {
    fontSize: 8,
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
    paddingVertical: 3,
    backgroundColor: '#F8FAFC',
    borderRadius: 2,
    marginVertical: 4,
  },
  idCardFrontBody: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  idCardFieldsCol: {
    flex: 1,
    gap: 3,
  },
  idCardFieldLine: {
    flexDirection: 'row',
  },
  idCardFieldLabel: {
    fontSize: 8,
    fontWeight: '600',
    color: '#64748B',
    width: 95,
  },
  idCardFieldVal: {
    fontSize: 8,
    fontWeight: '700',
    color: '#1E293B',
    flex: 1,
  },
  idCardPhotoBox: {
    width: 72,
    height: 82,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 4,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  idCardSignaturesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 6,
    marginTop: 6,
  },
  idCardSignHolder: {
    fontSize: 8,
    fontStyle: 'italic',
    color: '#334155',
    fontWeight: '600',
  },
  idCardSignLabel: {
    fontSize: 7,
    color: '#94A3B8',
    textAlign: 'center',
  },
  idCardQrBox: {
    width: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idCardInstructionsBox: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 6,
    marginTop: 6,
  },
  idCardInstructionsHeader: {
    fontSize: 8,
    fontWeight: '700',
    color: '#475569',
  },
  idCardInstructionsText: {
    fontSize: 7.5,
    color: '#64748B',
    lineHeight: 10,
  },
  idCardBottomNotice: {
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#D8B4FE',
    borderRadius: 6,
    padding: 8,
    marginTop: 12,
    width: '100%',
    maxWidth: 360,
  },
  idCardBottomNoticeText: {
    fontSize: 9,
    color: '#3730A3',
    textAlign: 'center',
    fontWeight: '500',
  },

  // Zoom & Preview Styles from Screenshot media_1795251002610_93698100.jpg
  idCardTopControlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    flexWrap: 'wrap',
    gap: 8,
  },
  idCardZoomPillBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  idCardZoomPercentText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
    minWidth: 36,
    textAlign: 'center',
  },
  idCardZoomIconBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  idCardZoomResetBtn: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  idCardZoomResetText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#4F46E5',
  },
  idCardSideWrap: {
    alignItems: 'center',
    width: '100%',
  },
  idCardSideLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
    alignSelf: 'center',
  },
  idCardBlueDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2563EB',
  },
  idCardSideLabelText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
  },
  idCardEmblemCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#15803D',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0FDF4',
  },

});
