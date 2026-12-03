import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { enterpriseModulesService } from '../../services/enterpriseModulesService';
import { exportListToCSV } from '../../utils/csvGenerator';
import PaginationBar from '../../components/PaginationBar';

// 8 Official Sub-Pages from Web Portal
const SUB_TABS = [
  { id: 'award', label: 'Award', icon: 'trophy-outline' },
  { id: 'acp_macp', label: 'ACP/MACP', icon: 'ribbon-outline' },
  { id: 'category_wise', label: 'category Wise', icon: 'pricetag-outline' },
  { id: 'employee_wise', label: 'Employee Wise', icon: 'people-outline' },
  { id: 'employee_details', label: 'Employee Details', icon: 'id-card-outline' },
  { id: 'employee_hod', label: 'Employee HOD', icon: 'git-network-outline' },
  { id: 'bank_details', label: 'Bank Details', icon: 'card-outline' },
  { id: 'nominee_details', label: 'Nominee Details', icon: 'person-add-outline' },
  { id: 'celebration', label: 'Celebration Report', icon: 'gift-outline' },
  { id: 'document', label: 'Document Report', icon: 'document-attach-outline' },
  { id: 'qualification', label: 'Qualification Report', icon: 'school-outline' },
  { id: 'gender_wise', label: 'Gender Wise', icon: 'male-female-outline' },
  { id: 'resignation', label: 'Resignation', icon: 'log-out-outline' },
  { id: 'service_book', label: 'Service Book', icon: 'book-outline' },
  { id: 'sub_category_wise', label: 'Sub Category Wise', icon: 'layers-outline' },
  { id: 'training', label: 'Training', icon: 'school-outline' },
  { id: 'termination', label: 'Termination', icon: 'person-remove-outline' },
  { id: 'warning', label: 'Warning', icon: 'warning-outline' },
];

const DOCUMENT_TYPES_LIST = [
  'All',
  'Aadhar Card',
  'PAN Card',
  'Passport',
  'Voter ID',
  'Appointment Letter',
  'Joining Report',
  'Experience Certificate',
  'Character Certificate',
  'Degree Certificate',
];

const GENDERS_LIST = ['--- Select ---', 'All', 'Male', 'Female', 'Other'];

const SUB_CATEGORIES_LIST = [
  '--- Select ---',
  'All',
  'Physically Handicapped',
  'Ex-Servicemen',
  'Freedom Fighter Dependent',
  'Sports Person',
  'Women Reservation',
  'None',
];

const COLLEGES_LIST = [
  'All',
  'College of Forestry',
  'College of Hill Agriculture',
  'College of Horticulture',
  'Institute of Medicinal and Aromatic Plant',
  'Institute of Food Science and Technology',
  'KVK Ranichauri',
  'VCSG UUHF Bharsar (Main Campus)',
];

const DEPARTMENTS_LIST = [
  '--- Select ---',
  'All Departments',
  'Basic and Social Sciences',
  'Basic and Social Sciences, Computer Section',
  'Dean Office',
  'ADSW',
  'Krishi Vigyan Kendra Tehri Garhwal',
  'Natural Resource Management',
  'Accounts Office',
  'Plant Pathology',
  'Registrar Office',
  'Director Research Office',
  'Fruit Science',
  'Vegetable Science',
];

const DESIGNATIONS_LIST = [
  '--- Select ---',
  'Assistant Professor',
  'Associate Professor',
  'Professor',
  'Dean',
  'Assistant Dean Student Welfare',
  'Subject Matter Specialist',
  'Senior Assistant',
  'Lab Assistant',
  'Field Technician',
  'Director Research',
  'Computer Programmer',
];

const CATEGORIES_LIST = [
  '--- Select ---',
  'General',
  'OBC',
  'SC',
  'ST',
  'EWS',
  'Physically Handicapped',
];

const NATURE_OF_EMPLOYMENT = [
  'Select Nature of Employment',
  'Permanent',
  'Contractual',
  'Ad-hoc',
  'Daily Wages',
];

const CELEBRATION_EVENTS = [
  'All Events (DOB, Joining, Marriage)',
  'Birthday (DOB)',
  'Work Anniversary (Joining Date)',
  'Marriage Anniversary',
];

const TIME_PERIODS = [
  'All Time / Entire Year',
  'Today',
  'This Week',
  'This Month (November)',
  'Next Month (December)',
];

const EMPLOYEE_STATUSES = [
  'Active Employees',
  'On Leave',
  'Retired',
  'All Statuses',
];

const EMPLOYEES_LIST = [
  '--- Select ---',
  'Dr. AALOK YEWALE',
  'Dr. Ajaya Paliwal',
  'Dr. Ajay Kumar Joshi',
  'Dr. Gargi Goswami',
  'Dr. Vipin Kumar',
  'Dr. Manoj Kumar Riyal',
  'Prof. Ramesh Sharma',
  'Mr. Dhan Singh Negi',
  'Mr. Vinod Kumar',
  'Mr. Arpan R Rao',
  'Er. Saurabh Singh Rawat',
  'Prof. Tara Singh Mehra',
  'Dr. John Cena',
];

export default function EstablishmentReportsScreen() {
  const { tab: initialTabParam } = useLocalSearchParams();
  const validTabIds = useMemo(() => new Set(SUB_TABS.map((t) => t.id)), []);
  const [activeTab, setActiveTab] = useState(
    initialTabParam && validTabIds.has(String(initialTabParam)) ? String(initialTabParam) : 'award'
  );
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (initialTabParam && validTabIds.has(String(initialTabParam))) {
      setActiveTab(String(initialTabParam));
    }
  }, [initialTabParam, validTabIds]);

  // 1. Award Report State
  const [awardCollege, setAwardCollege] = useState('All');
  const [awardDate, setAwardDate] = useState('');
  const [awardRecords, setAwardRecords] = useState([]);
  const [awardLoading, setAwardLoading] = useState(false);
  const [awardSearch, setAwardSearch] = useState('');
  const [awardPerPage, setAwardPerPage] = useState(10);
  const [awardPage, setAwardPage] = useState(1);

  // 2. ACP/MACP State
  const [acpCollege, setAcpCollege] = useState('All');
  const [acpDept, setAcpDept] = useState('--- Select ---');
  const [acpEmployee, setAcpEmployee] = useState('--- Select ---');
  const [acpRecords, setAcpRecords] = useState([]);
  const [acpLoading, setAcpLoading] = useState(false);
  const [acpSearch, setAcpSearch] = useState('');
  const [acpPerPage, setAcpPerPage] = useState(10);
  const [acpPage, setAcpPage] = useState(1);

  // 3. Category Wise State
  const [catCollege, setCatCollege] = useState('All');
  const [catCategory, setCatCategory] = useState('--- Select ---');
  const [catRecords, setCatRecords] = useState([]);
  const [catLoading, setCatLoading] = useState(false);
  const [catSearch, setCatSearch] = useState('');
  const [catPerPage, setCatPerPage] = useState(10);
  const [catPage, setCatPage] = useState(1);

  // 4. Employee Wise State
  const [empWiseCollege, setEmpWiseCollege] = useState('All');
  const [empWiseCategory, setEmpWiseCategory] = useState('--- Select ---');
  const [empWiseNature, setEmpWiseNature] = useState('Select Nature of Employment');
  const [empWiseStartDate, setEmpWiseStartDate] = useState('November 2026');
  const [empWiseEndDate, setEmpWiseEndDate] = useState('November 2026');
  const [empWiseRecords, setEmpWiseRecords] = useState([]);
  const [empWiseLoading, setEmpWiseLoading] = useState(false);
  const [empWiseSearch, setEmpWiseSearch] = useState('');
  const [empWisePerPage, setEmpWisePerPage] = useState(10);
  const [empWisePage, setEmpWisePage] = useState(1);

  // 5. Employee Details State
  const [empDetCollege, setEmpDetCollege] = useState('All');
  const [empDetDept, setEmpDetDept] = useState('--- Select ---');
  const [empDetDesig, setEmpDetDesig] = useState('--- Select ---');
  const [empDetRecords, setEmpDetRecords] = useState([]);
  const [empDetLoading, setEmpDetLoading] = useState(false);
  const [empDetSearch, setEmpDetSearch] = useState('');
  const [empDetPerPage, setEmpDetPerPage] = useState(10);
  const [empDetPage, setEmpDetPage] = useState(1);

  // 6. Employee HOD State
  const [hodCollege, setHodCollege] = useState('All');
  const [hodDept, setHodDept] = useState('All Departments');
  const [hodEmployee, setHodEmployee] = useState('--- Select ---');
  const [hodRecords, setHodRecords] = useState([]);
  const [hodLoading, setHodLoading] = useState(false);
  const [hodSearch, setHodSearch] = useState('');
  const [hodPerPage, setHodPerPage] = useState(10);
  const [hodPage, setHodPage] = useState(1);

  // 7. Bank Details State
  const [bankCollege, setBankCollege] = useState('All');
  const [bankDept, setBankDept] = useState('--- Select ---');
  const [bankEmployee, setBankEmployee] = useState('--- Select ---');
  const [bankRecords, setBankRecords] = useState([]);
  const [bankLoading, setBankLoading] = useState(false);
  const [bankSearch, setBankSearch] = useState('');
  const [bankPerPage, setBankPerPage] = useState(10);
  const [bankPage, setBankPage] = useState(1);

  // 9. Celebration & Milestone State (Screenshot)
  const [celebEvent, setCelebEvent] = useState('All Events (DOB, Joining, Marriage)');
  const [celebPeriod, setCelebPeriod] = useState('All Time / Entire Year');
  const [celebCollege, setCelebCollege] = useState('All');
  const [celebDept, setCelebDept] = useState('All Departments');
  const [celebDesig, setCelebDesig] = useState('--- Select ---');
  const [celebStatus, setCelebStatus] = useState('Active Employees');
  const [celebRecords, setCelebRecords] = useState([]);
  const [celebLoading, setCelebLoading] = useState(false);
  const [celebSearch, setCelebSearch] = useState('');
  const [celebPerPage, setCelebPerPage] = useState(10);
  const [celebPage, setCelebPage] = useState(1);

  // 10. Document Report State (Screenshot 1)
  const [docCollege, setDocCollege] = useState('All');
  const [docDept, setDocDept] = useState('All');
  const [docDesig, setDocDesig] = useState('All');
  const [docType, setDocType] = useState('All');
  const [docRecords, setDocRecords] = useState([]);
  const [docLoading, setDocLoading] = useState(false);
  const [docSearch, setDocSearch] = useState('');
  const [docPerPage, setDocPerPage] = useState(10);
  const [docPage, setDocPage] = useState(1);

  // 11. Qualification Report State (Screenshot 2)
  const [qualCollege, setQualCollege] = useState('All');
  const [qualDept, setQualDept] = useState('All');
  const [qualDesig, setQualDesig] = useState('All');
  const [qualRecords, setQualRecords] = useState([]);
  const [qualLoading, setQualLoading] = useState(false);
  const [qualSearch, setQualSearch] = useState('');
  const [qualPerPage, setQualPerPage] = useState(10);
  const [qualPage, setQualPage] = useState(1);

  // 12. Gender Wise Report State (Screenshot 3)
  const [genderCollege, setGenderCollege] = useState('All');
  const [genderVal, setGenderVal] = useState('--- Select ---');
  const [genderRecords, setGenderRecords] = useState([]);
  const [genderLoading, setGenderLoading] = useState(false);
  const [genderSearch, setGenderSearch] = useState('');
  const [genderPerPage, setGenderPerPage] = useState(10);
  const [genderPage, setGenderPage] = useState(1);

  // 13. Resignation Report State (Screenshot 4)
  const [resigCollege, setResigCollege] = useState('Select College/Institute/University...');
  const [resigDate, setResigDate] = useState('');
  const [resigRecords, setResigRecords] = useState([]);
  const [resigLoading, setResigLoading] = useState(false);
  const [resigSearch, setResigSearch] = useState('');
  const [resigPerPage, setResigPerPage] = useState(10);
  const [resigPage, setResigPage] = useState(1);

  // 14. Service Book Report State (Screenshot 5)
  const [sbCollege, setSbCollege] = useState('All');
  const [sbDept, setSbDept] = useState('All');
  const [sbDesig, setSbDesig] = useState('All');
  const [sbRecords, setSbRecords] = useState([]);
  const [sbLoading, setSbLoading] = useState(false);
  const [sbSearch, setSbSearch] = useState('');
  const [sbPerPage, setSbPerPage] = useState(10);
  const [sbPage, setSbPage] = useState(1);

  // 15. Sub Category Wise Report State (Screenshot 6)
  const [subCatCollege, setSubCatCollege] = useState('All');
  const [subCatVal, setSubCatVal] = useState('--- Select ---');
  const [subCatRecords, setSubCatRecords] = useState([]);
  const [subCatLoading, setSubCatLoading] = useState(false);
  const [subCatSearch, setSubCatSearch] = useState('');
  const [subCatPerPage, setSubCatPerPage] = useState(10);
  const [subCatPage, setSubCatPage] = useState(1);

  // 16. Training Report State (User Screenshot 1)
  const [trainingCollege, setTrainingCollege] = useState('Select College/Institute/University...');
  const [trainingStartDate, setTrainingStartDate] = useState('');
  const [trainingEndDate, setTrainingEndDate] = useState('');
  const [trainingRecords, setTrainingRecords] = useState([]);
  const [trainingLoading, setTrainingLoading] = useState(false);
  const [trainingSearch, setTrainingSearch] = useState('');
  const [trainingPerPage, setTrainingPerPage] = useState(10);
  const [trainingPage, setTrainingPage] = useState(1);

  // 17. Termination Report State (User Screenshot 2)
  const [termCollege, setTermCollege] = useState('Select College/Institute/University...');
  const [termDate, setTermDate] = useState('');
  const [termRecords, setTermRecords] = useState([]);
  const [termLoading, setTermLoading] = useState(false);
  const [termSearch, setTermSearch] = useState('');
  const [termPerPage, setTermPerPage] = useState(10);
  const [termPage, setTermPage] = useState(1);

  // 18. Warning Report State (User Screenshot 3)
  const [warnCollege, setWarnCollege] = useState('Select College/Institute/University...');
  const [warnDate, setWarnDate] = useState('');
  const [warnRecords, setWarnRecords] = useState([]);
  const [warnLoading, setWarnLoading] = useState(false);
  const [warnSearch, setWarnSearch] = useState('');
  const [warnPerPage, setWarnPerPage] = useState(10);
  const [warnPage, setWarnPage] = useState(1);

  const loadCelebrationData = async (manual = false) => {
    setCelebLoading(true);
    try {
      const res = await enterpriseModulesService.getCelebrationReport(
        {
          event: celebEvent,
          period: celebPeriod,
          college: celebCollege,
          department: celebDept,
          designation: celebDesig,
        },
        manual
      );
      setCelebRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading celebration report:', e);
    } finally {
      setCelebLoading(false);
    }
  };

    // 8. Nominee Details State
  const [nomCollege, setNomCollege] = useState('College of Horticulture');
  const [nomDept, setNomDept] = useState('Dean Office');
  const [nomDesig, setNomDesig] = useState('Dean');
  const [nomEmployee, setNomEmployee] = useState('Dr. Ajay Kumar Joshi');
  const [nomRecords, setNomRecords] = useState([]);
  const [nomLoading, setNomLoading] = useState(false);

  // Pickers Modal
  const [pickerModal, setPickerModal] = useState({ visible: false, type: '', title: '', options: [] });
  const [perPageModal, setPerPageModal] = useState({ visible: false, target: '' });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const copyToClipboard = (text, label) => {
    showToast(`Copied ${label}: ${text}`);
  };

  // Loaders for each tab
  const loadAwardData = async (manual = false) => {
    setAwardLoading(true);
    try {
      const res = await enterpriseModulesService.getAwardReport(
        { college: awardCollege, date: awardDate },
        manual
      );
      setAwardRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading award report:', e);
    } finally {
      setAwardLoading(false);
    }
  };

  const loadAcpData = async (manual = false) => {
    setAcpLoading(true);
    try {
      const res = await enterpriseModulesService.getAcpMacpReport(
        { college: acpCollege, department: acpDept, employee: acpEmployee },
        manual
      );
      setAcpRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading ACP/MACP report:', e);
    } finally {
      setAcpLoading(false);
    }
  };

  const loadCatData = async (manual = false) => {
    setCatLoading(true);
    try {
      const res = await enterpriseModulesService.getCategoryWiseReport(
        { college: catCollege, category: catCategory },
        manual
      );
      setCatRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading category wise report:', e);
    } finally {
      setCatLoading(false);
    }
  };

  const loadEmpWiseData = async (manual = false) => {
    setEmpWiseLoading(true);
    try {
      const res = await enterpriseModulesService.getEmployeeWiseReport(
        { college: empWiseCollege, category: empWiseCategory, nature: empWiseNature },
        manual
      );
      setEmpWiseRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading employee wise report:', e);
    } finally {
      setEmpWiseLoading(false);
    }
  };

  const loadEmpDetData = async (manual = false) => {
    setEmpDetLoading(true);
    try {
      const res = await enterpriseModulesService.getEmployeeDetailsReport(
        { college: empDetCollege, department: empDetDept, designation: empDetDesig },
        manual
      );
      setEmpDetRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading employee details report:', e);
    } finally {
      setEmpDetLoading(false);
    }
  };

  const loadHodData = async (manual = false) => {
    setHodLoading(true);
    try {
      const res = await enterpriseModulesService.getEmployeeHodReport(
        { college: hodCollege, department: hodDept, employee: hodEmployee },
        manual
      );
      setHodRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading HOD report:', e);
    } finally {
      setHodLoading(false);
    }
  };

  const loadBankData = async (manual = false) => {
    setBankLoading(true);
    try {
      const res = await enterpriseModulesService.getBankDetailsReport(
        { college: bankCollege, department: bankDept, employee: bankEmployee },
        manual
      );
      setBankRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading bank details report:', e);
    } finally {
      setBankLoading(false);
    }
  };

  const loadNomData = async (manual = false) => {
    setNomLoading(true);
    try {
      const res = await enterpriseModulesService.getNomineeDetailsReport(
        { college: nomCollege, department: nomDept, designation: nomDesig, employee: nomEmployee },
        manual
      );
      setNomRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading nominee details report:', e);
    } finally {
      setNomLoading(false);
    }
  };

  const loadDocData = async (manual = false) => {
    setDocLoading(true);
    try {
      const res = await enterpriseModulesService.getDocumentReports(
        { college: docCollege, department: docDept, designation: docDesig, document_type: docType },
        manual
      );
      setDocRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading document report:', e);
    } finally {
      setDocLoading(false);
    }
  };

  const loadQualData = async (manual = false) => {
    setQualLoading(true);
    try {
      const res = await enterpriseModulesService.getQualificationReports(
        { college: qualCollege, department: qualDept, designation: qualDesig },
        manual
      );
      setQualRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading qualification report:', e);
    } finally {
      setQualLoading(false);
    }
  };

  const loadGenderData = async (manual = false) => {
    setGenderLoading(true);
    try {
      const res = await enterpriseModulesService.getGenderWiseReports(
        { college: genderCollege, gender: genderVal },
        manual
      );
      setGenderRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading gender wise report:', e);
    } finally {
      setGenderLoading(false);
    }
  };

  const loadResigData = async (manual = false) => {
    setResigLoading(true);
    try {
      const res = await enterpriseModulesService.getResignationReports(
        { college: resigCollege, resignation_date: resigDate },
        manual
      );
      setResigRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading resignation report:', e);
    } finally {
      setResigLoading(false);
    }
  };

  const loadSbData = async (manual = false) => {
    setSbLoading(true);
    try {
      const res = await enterpriseModulesService.getServiceBookReports(
        { college: sbCollege, department: sbDept, designation: sbDesig },
        manual
      );
      setSbRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading service book report:', e);
    } finally {
      setSbLoading(false);
    }
  };

  const loadSubCatData = async (manual = false) => {
    setSubCatLoading(true);
    try {
      const res = await enterpriseModulesService.getSubCategoryWiseReports(
        { college: subCatCollege, sub_category: subCatVal },
        manual
      );
      setSubCatRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading sub category report:', e);
    } finally {
      setSubCatLoading(false);
    }
  };

  const loadTrainingData = async (manual = false) => {
    setTrainingLoading(true);
    try {
      const res = await enterpriseModulesService.getTrainingReports(
        { college: trainingCollege, start_date: trainingStartDate, end_date: trainingEndDate },
        manual
      );
      setTrainingRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading training report:', e);
    } finally {
      setTrainingLoading(false);
    }
  };

  const loadTerminationData = async (manual = false) => {
    setTermLoading(true);
    try {
      const res = await enterpriseModulesService.getTerminationReports(
        { college: termCollege, termination_date: termDate },
        manual
      );
      setTermRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading termination report:', e);
    } finally {
      setTermLoading(false);
    }
  };

  const loadWarningData = async (manual = false) => {
    setWarnLoading(true);
    try {
      const res = await enterpriseModulesService.getWarningReports(
        { college: warnCollege, warning_date: warnDate },
        manual
      );
      setWarnRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading warning report:', e);
    } finally {
      setWarnLoading(false);
    }
  };

  // Initial tab loading
  useEffect(() => {
    if (activeTab === 'award') loadAwardData();
    else if (activeTab === 'acp_macp') loadAcpData();
    else if (activeTab === 'category_wise') loadCatData();
    else if (activeTab === 'employee_wise') loadEmpWiseData();
    else if (activeTab === 'employee_details') loadEmpDetData();
    else if (activeTab === 'employee_hod') loadHodData();
    else if (activeTab === 'bank_details') loadBankData();
    else if (activeTab === 'nominee_details') loadNomData();
    else if (activeTab === 'celebration') loadCelebrationData();
    else if (activeTab === 'document') loadDocData();
    else if (activeTab === 'qualification') loadQualData();
    else if (activeTab === 'gender_wise') loadGenderData();
    else if (activeTab === 'resignation') loadResigData();
    else if (activeTab === 'service_book') loadSbData();
    else if (activeTab === 'sub_category_wise') loadSubCatData();
    else if (activeTab === 'training') loadTrainingData();
    else if (activeTab === 'termination') loadTerminationData();
    else if (activeTab === 'warning') loadWarningData();
  }, [activeTab]);

  // Export handlers
  const handleExportCSV = (data, title) => {
    if (!data || data.length === 0) {
      Alert.alert('Export', 'No records available to export.');
      return;
    }
    exportListToCSV(data, title);
    showToast(`Exported ${title} to CSV`);
  };

  const handlePrintPDF = async (title, rows, cols) => {
    if (!rows || rows.length === 0) {
      Alert.alert('Print', 'No records to print.');
      return;
    }
    try {
      const tableHeaders = cols.map((c) => `<th style="padding: 8px; border: 1px solid #CBD5E1; background: #6366F1; color: #FFFFFF;">${c.label}</th>`).join('');
      const tableRows = rows
        .map(
          (r, idx) => `
          <tr style="background: ${idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC'};">
            ${cols.map((c) => `<td style="padding: 8px; border: 1px solid #E2E8F0; font-size: 11px;">${r[c.key] || '—'}</td>`).join('')}
          </tr>
        `
        )
        .join('');

      const html = `
        <html>
          <head>
            <style>
              body { font-family: sans-serif; padding: 20px; }
              h1 { color: #1E3A8A; font-size: 18px; margin-bottom: 4px; }
              p { color: #64748B; font-size: 12px; margin-top: 0; }
              table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            </style>
          </head>
          <body>
            <h1>VCSG Uttarakhand University of Horticulture & Forestry</h1>
            <p>${title} - Generated on ${new Date().toLocaleDateString('en-IN')}</p>
            <table>
              <thead><tr>${tableHeaders}</tr></thead>
              <tbody>${tableRows}</tbody>
            </table>
          </body>
        </html>
      `;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (e) {
      console.warn('Print error:', e);
    }
  };

  // Filtered lists
  const filteredAward = useMemo(() => {
    const q = awardSearch.toLowerCase().trim();
    return awardRecords.filter(
      (r) =>
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.name_of_the_award || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q)
    );
  }, [awardRecords, awardSearch]);

  const filteredAcp = useMemo(() => {
    const q = acpSearch.toLowerCase().trim();
    return acpRecords.filter(
      (r) =>
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q) ||
        (r.designation || '').toLowerCase().includes(q)
    );
  }, [acpRecords, acpSearch]);

  const filteredCat = useMemo(() => {
    const q = catSearch.toLowerCase().trim();
    return catRecords.filter(
      (r) =>
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.category_name || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q)
    );
  }, [catRecords, catSearch]);

  const filteredEmpWise = useMemo(() => {
    const q = empWiseSearch.toLowerCase().trim();
    return empWiseRecords.filter(
      (r) =>
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q) ||
        (r.designation || '').toLowerCase().includes(q)
    );
  }, [empWiseRecords, empWiseSearch]);

  const filteredEmpDet = useMemo(() => {
    const q = empDetSearch.toLowerCase().trim();
    return empDetRecords.filter(
      (r) =>
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.staff_id || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q)
    );
  }, [empDetRecords, empDetSearch]);

  const filteredHod = useMemo(() => {
    const q = hodSearch.toLowerCase().trim();
    return hodRecords.filter(
      (r) =>
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.staff_id || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q) ||
        (r.hod_name || '').toLowerCase().includes(q)
    );
  }, [hodRecords, hodSearch]);

  const filteredBank = useMemo(() => {
    const q = bankSearch.toLowerCase().trim();
    return bankRecords.filter(
      (r) =>
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.account_number || '').includes(q) ||
        (r.bank_name || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q)
    );
  }, [bankRecords, bankSearch]);

  const filteredCeleb = useMemo(() => {
    const q = celebSearch.toLowerCase().trim();
    return celebRecords.filter(
      (r) =>
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.staff_id || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q) ||
        (r.dob || '').toLowerCase().includes(q) ||
        (r.joining_date || '').toLowerCase().includes(q)
    );
  }, [celebRecords, celebSearch]);

  const filteredDoc = useMemo(() => {
    const q = docSearch.toLowerCase().trim();
    return docRecords.filter(
      (r) =>
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.staff_id || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q) ||
        (r.document_type || '').toLowerCase().includes(q) ||
        (r.document_title || '').toLowerCase().includes(q)
    );
  }, [docRecords, docSearch]);

  const filteredQual = useMemo(() => {
    const q = qualSearch.toLowerCase().trim();
    return qualRecords.filter(
      (r) =>
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.staff_id || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q) ||
        (r.degree || '').toLowerCase().includes(q) ||
        (r.institute_board || '').toLowerCase().includes(q)
    );
  }, [qualRecords, qualSearch]);

  const filteredGender = useMemo(() => {
    const q = genderSearch.toLowerCase().trim();
    return genderRecords.filter(
      (r) =>
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.username || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q) ||
        (r.gender || '').toLowerCase().includes(q)
    );
  }, [genderRecords, genderSearch]);

  const filteredResig = useMemo(() => {
    const q = resigSearch.toLowerCase().trim();
    return resigRecords.filter(
      (r) =>
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.employee_name || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q) ||
        (r.status || '').toLowerCase().includes(q) ||
        (r.resignation_date || '').toLowerCase().includes(q)
    );
  }, [resigRecords, resigSearch]);

  const filteredSb = useMemo(() => {
    const q = sbSearch.toLowerCase().trim();
    return sbRecords.filter(
      (r) =>
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.staff_id || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q) ||
        (r.designation || '').toLowerCase().includes(q)
    );
  }, [sbRecords, sbSearch]);

  const filteredSubCat = useMemo(() => {
    const q = subCatSearch.toLowerCase().trim();
    return subCatRecords.filter(
      (r) =>
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.username || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q) ||
        (r.sub_category_name || '').toLowerCase().includes(q)
    );
  }, [subCatRecords, subCatSearch]);

  const filteredTraining = useMemo(() => {
    const q = trainingSearch.toLowerCase().trim();
    return trainingRecords.filter(
      (r) =>
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.employee_name || '').toLowerCase().includes(q) ||
        (r.name_of_the_traning_program || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q) ||
        (r.organizing_institution_agency || '').toLowerCase().includes(q)
    );
  }, [trainingRecords, trainingSearch]);

  const filteredTerm = useMemo(() => {
    const q = termSearch.toLowerCase().trim();
    return termRecords.filter(
      (r) =>
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.employee_name || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q) ||
        (r.termination_type || '').toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q)
    );
  }, [termRecords, termSearch]);

  const filteredWarn = useMemo(() => {
    const q = warnSearch.toLowerCase().trim();
    return warnRecords.filter(
      (r) =>
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.employee_name || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q) ||
        (r.warning_type || '').toLowerCase().includes(q) ||
        (r.subject || '').toLowerCase().includes(q)
    );
  }, [warnRecords, warnSearch]);

  const handleOpenEmployeeProfile = (row) => {
    showToast(`Opening Profile: ${row.name}...`);
    router.push({
      pathname: `/staff/employees/${row.id}`,
      params: {
        id: String(row.id),
        name: row.name || '',
        designation: row.designation || '',
        department: row.department || '',
        college: row.college_name || '',
        uid: row.staff_id || '',
        phone: row.phone || '',
        email: row.email || '',
        status: 'Active',
      },
    });
  };

    // Selected nominee record
  const selectedNomineeObj = useMemo(() => {
    if (!nomEmployee || nomEmployee === '--- Select ---') return null;
    return nomRecords.find((r) => r.employee_name === nomEmployee) || nomRecords[0] || null;
  }, [nomRecords, nomEmployee]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="light" backgroundColor="#0F172A" />

      {/* Top Header matching official guidelines */}
      <View style={styles.topHeader}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitleText}>Establishment Reports</Text>
          <Text style={styles.headerSubtitleText}>VCSG UUHF Enterprise Portal</Text>
        </View>
        <TouchableOpacity
          style={styles.headerActionBtn}
          onPress={() => {
            if (activeTab === 'award') loadAwardData(true);
            else if (activeTab === 'acp_macp') loadAcpData(true);
            else if (activeTab === 'category_wise') loadCatData(true);
            else if (activeTab === 'employee_wise') loadEmpWiseData(true);
            else if (activeTab === 'employee_details') loadEmpDetData(true);
            else if (activeTab === 'employee_hod') loadHodData(true);
            else if (activeTab === 'bank_details') loadBankData(true);
            else if (activeTab === 'nominee_details') loadNomData(true);
            else if (activeTab === 'celebration') loadCelebrationData(true);
            else if (activeTab === 'document') loadDocData(true);
            else if (activeTab === 'qualification') loadQualData(true);
            else if (activeTab === 'gender_wise') loadGenderData(true);
            else if (activeTab === 'resignation') loadResigData(true);
            else if (activeTab === 'service_book') loadSbData(true);
            else if (activeTab === 'sub_category_wise') loadSubCatData(true);
            else if (activeTab === 'training') loadTrainingData(true);
            else if (activeTab === 'termination') loadTerminationData(true);
            else if (activeTab === 'warning') loadWarningData(true);
            showToast('Refreshed data');
          }}
          activeOpacity={0.8}
        >
          <Ionicons name="refresh" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Sub-Tabs Scroll Bar */}
      <View style={styles.tabsBarWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScrollContent}>
          {SUB_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tabPill, isActive && styles.tabPillActive]}
                activeOpacity={0.8}
                onPress={() => setActiveTab(tab.id)}
              >
                <Ionicons
                  name={tab.icon}
                  size={15}
                  color={isActive ? '#FFFFFF' : '#64748B'}
                  style={{ marginRight: 6 }}
                />
                <Text style={[styles.tabPillText, isActive && styles.tabPillTextActive]}>{tab.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Toast Alert */}
      {toast && (
        <View style={styles.toastWrap}>
          <Ionicons name="checkmark-circle" size={16} color="#10B981" />
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}

      {/* Main Content ScrollView */}
      <ScrollView style={styles.mainScrollView} contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* ============================================================== */}
        {/* TAB 1: AWARD REPORT */}
        {/* ============================================================== */}
        {activeTab === 'award' && (
          <View style={styles.tabContainer}>
            {/* Filter Card */}
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <Text style={styles.bannerTitleText}>Award Report</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>College/Institute/University *</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  activeOpacity={0.85}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'award_college',
                      title: 'Select College/Institute/University',
                      options: COLLEGES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText} numberOfLines={1}>{awardCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.purpleSearchBtn, { marginTop: 14 }]}
                  activeOpacity={0.85}
                  onPress={() => loadAwardData(true)}
                >
                  <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.purpleSearchBtnText}>Search</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* List Header & Controls (ONLY 3 ACTIONS: PDF, CSV, PRINT) */}
            <View style={styles.controlsBar}>
              <TouchableOpacity
                style={styles.perPagePill}
                onPress={() => setPerPageModal({ visible: true, target: 'award' })}
              >
                <Text style={styles.perPagePillText}>{awardPerPage}</Text>
                <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.perPageLabel}>records per page</Text>
              <View style={{ flex: 1 }} />

              <View style={styles.actionIconsRow}>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                  onPress={() =>
                    handlePrintPDF('Award Report', filteredAward, [
                      { key: 'name', label: 'NAME' },
                      { key: 'award_category', label: 'CATEGORY' },
                      { key: 'name_of_the_award', label: 'AWARD NAME' },
                      { key: 'awarding_body', label: 'AWARDING BODY' },
                    ])
                  }
                >
                  <Ionicons name="document-text" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                  onPress={() => handleExportCSV(filteredAward, 'Award_Report')}
                >
                  <Ionicons name="grid" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                  onPress={() =>
                    handlePrintPDF('Award Report', filteredAward, [
                      { key: 'name', label: 'NAME' },
                      { key: 'award_category', label: 'CATEGORY' },
                      { key: 'name_of_the_award', label: 'AWARD NAME' },
                      { key: 'awarding_body', label: 'AWARDING BODY' },
                    ])
                  }
                >
                  <Ionicons name="print" size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Input */}
            <View style={styles.tableSearchWrap}>
              <Ionicons name="search" size={14} color="#94A3B8" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.tableSearchInput}
                placeholder="Search award records..."
                placeholderTextColor="#94A3B8"
                value={awardSearch}
                onChangeText={setAwardSearch}
              />
            </View>

            {/* Award Cards List */}
            {awardLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="small" color="#6366F1" />
                <Text style={styles.loadingText}>Loading award records...</Text>
              </View>
            ) : filteredAward.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No award records found</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredAward.map((row, idx) => (
                  <View key={row.id || idx} style={styles.recordCard}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.indexBadge}>
                        <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.cardTitle}>{row.name}</Text>
                        <Text style={styles.cardSubtitle}>{row.designation}</Text>
                      </View>
                      <View style={styles.purplePill}>
                        <Text style={styles.purplePillText}>{row.award_category}</Text>
                      </View>
                    </View>
                    <View style={styles.cardDetailsBox}>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Award Name:</Text>
                        <Text style={[styles.cardDetailVal, { fontWeight: '700', color: '#4F46E5' }]}>
                          {row.name_of_the_award}
                        </Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Awarding Body:</Text>
                        <Text style={styles.cardDetailVal}>{row.awarding_body}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>College / Dept:</Text>
                        <Text style={styles.cardDetailVal}>{row.college_name} - {row.department}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Date:</Text>
                        <Text style={styles.cardDetailVal}>{row.date_of_award}</Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* ============================================================== */}
        {/* TAB 2: ACP/MACP REPORT */}
        {/* ============================================================== */}
        {activeTab === 'acp_macp' && (
          <View style={styles.tabContainer}>
            {/* Filter Card */}
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <Text style={styles.bannerTitleText}>Filter Employee ACP/MACP</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>College/Institute/University</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'acp_college',
                      title: 'Select College',
                      options: COLLEGES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{acpCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Department</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'acp_dept',
                      title: 'Select Department',
                      options: DEPARTMENTS_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{acpDept}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.purpleSearchBtn, { marginTop: 14 }]}
                  activeOpacity={0.85}
                  onPress={() => loadAcpData(true)}
                >
                  <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.purpleSearchBtnText}>Search</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Results Banner */}
            <View style={styles.navyBanner}>
              <Text style={styles.bannerTitleText}>Employee ACP/MACP Info</Text>
            </View>

            {/* Action Bar (NO EYE BUTTON) */}
            <View style={styles.controlsBar}>
              <TouchableOpacity
                style={styles.perPagePill}
                onPress={() => setPerPageModal({ visible: true, target: 'acp' })}
              >
                <Text style={styles.perPagePillText}>{acpPerPage}</Text>
                <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.perPageLabel}>records per page</Text>
              <View style={{ flex: 1 }} />

              <View style={styles.actionIconsRow}>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                  onPress={() => handlePrintPDF('ACP MACP Report', filteredAcp, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="document-text" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                  onPress={() => handleExportCSV(filteredAcp, 'ACP_MACP_Report')}
                >
                  <Ionicons name="grid" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                  onPress={() => handlePrintPDF('ACP MACP Report', filteredAcp, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="print" size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Input */}
            <View style={styles.tableSearchWrap}>
              <Ionicons name="search" size={14} color="#94A3B8" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.tableSearchInput}
                placeholder="Search ACP/MACP records..."
                placeholderTextColor="#94A3B8"
                value={acpSearch}
                onChangeText={setAcpSearch}
              />
            </View>

            {/* Cards List */}
            {acpLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="small" color="#6366F1" />
                <Text style={styles.loadingText}>Loading ACP/MACP records...</Text>
              </View>
            ) : filteredAcp.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No data available in report</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredAcp.map((row, idx) => (
                  <View key={row.id || idx} style={styles.recordCard}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.indexBadge}>
                        <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.cardTitle}>{row.name}</Text>
                        <Text style={styles.cardSubtitle}>{row.designation}</Text>
                      </View>
                      <View style={styles.cadrePill}>
                        <Text style={styles.cadrePillText}>{row.college_name}</Text>
                      </View>
                    </View>
                    <View style={styles.cardDetailsBox}>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Department:</Text>
                        <Text style={styles.cardDetailVal}>{row.department}</Text>
                      </View>
                    </View>
                    <View style={styles.cardActionsRow}>
                      <TouchableOpacity
                        style={[styles.miniActionBtn, { backgroundColor: '#EEF2FF', borderColor: '#C7D2FE' }]}
                        onPress={() => Alert.alert('Application Form', `File: ${row.application_form}`)}
                      >
                        <Ionicons name="document-text-outline" size={13} color="#4F46E5" />
                        <Text style={[styles.miniActionText, { color: '#4F46E5' }]}>Application Form</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.miniActionBtn, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}
                        onPress={() => Alert.alert('Certificate', `File: ${row.establishment_certificate}`)}
                      >
                        <Ionicons name="checkmark-done-circle-outline" size={13} color="#059669" />
                        <Text style={[styles.miniActionText, { color: '#059669' }]}>Estt. Certificate</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* ============================================================== */}
        {/* TAB 3: CATEGORY WISE EMPLOYEES (Screenshot 1) */}
        {/* ============================================================== */}
        {activeTab === 'category_wise' && (
          <View style={styles.tabContainer}>
            {/* Filter Card */}
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <Text style={styles.bannerTitleText}>Filter Category Wise Employees</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>College/Institute/University</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'cat_college',
                      title: 'Select College',
                      options: COLLEGES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{catCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Category *</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'cat_category',
                      title: 'Select Category',
                      options: CATEGORIES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{catCategory}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.purpleSearchBtn, { marginTop: 14 }]}
                  activeOpacity={0.85}
                  onPress={() => loadCatData(true)}
                >
                  <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.purpleSearchBtnText}>Search</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Results Navy Banner */}
            <View style={styles.navyBanner}>
              <Text style={styles.bannerTitleText}>Category Wise Employees Info</Text>
            </View>

            {/* Action Bar (NO EYE BUTTON) */}
            <View style={styles.controlsBar}>
              <TouchableOpacity
                style={styles.perPagePill}
                onPress={() => setPerPageModal({ visible: true, target: 'cat' })}
              >
                <Text style={styles.perPagePillText}>{catPerPage}</Text>
                <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.perPageLabel}>records per page</Text>
              <View style={{ flex: 1 }} />

              <View style={styles.actionIconsRow}>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                  onPress={() => handlePrintPDF('Category Wise Employees', filteredCat, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="document-text" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                  onPress={() => handleExportCSV(filteredCat, 'Category_Wise_Employees')}
                >
                  <Ionicons name="grid" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                  onPress={() => handlePrintPDF('Category Wise Employees', filteredCat, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="print" size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Input */}
            <View style={styles.tableSearchWrap}>
              <Ionicons name="search" size={14} color="#94A3B8" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.tableSearchInput}
                placeholder="Search category employees..."
                placeholderTextColor="#94A3B8"
                value={catSearch}
                onChangeText={setCatSearch}
              />
            </View>

            {/* Cards List */}
            {catLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="small" color="#6366F1" />
                <Text style={styles.loadingText}>Loading category records...</Text>
              </View>
            ) : filteredCat.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No data available in table</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredCat.map((row, idx) => (
                  <View key={row.id || idx} style={styles.recordCard}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.indexBadge}>
                        <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.cardTitle}>{row.name}</Text>
                        <Text style={styles.cardSubtitle}>Username: {row.username}</Text>
                      </View>
                      <View style={[styles.purplePill, { backgroundColor: '#EDE9FE', borderColor: '#C4B5FD' }]}>
                        <Text style={[styles.purplePillText, { color: '#6D28D9' }]}>{row.category_name}</Text>
                      </View>
                    </View>
                    <View style={styles.cardDetailsBox}>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>College:</Text>
                        <Text style={styles.cardDetailVal}>{row.college_name}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Department:</Text>
                        <Text style={styles.cardDetailVal}>{row.department}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Designation:</Text>
                        <Text style={styles.cardDetailVal}>{row.designation}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Email:</Text>
                        <Text style={[styles.cardDetailVal, { color: '#4F46E5' }]}>{row.email}</Text>
                      </View>
                    </View>
                    <View style={styles.cardActionsRow}>
                      <TouchableOpacity
                        style={[styles.miniActionBtn, { backgroundColor: '#F3E8FF', borderColor: '#D8B4FE', flex: 1 }]}
                        onPress={() => Alert.alert('Category Certificate', `File: ${row.category_file}`)}
                      >
                        <Ionicons name="document-attach-outline" size={14} color="#7C3AED" />
                        <Text style={[styles.miniActionText, { color: '#7C3AED' }]}>View Category File</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* ============================================================== */}
        {/* TAB 4: EMPLOYEE WISE REPORT (Screenshot 2) */}
        {/* ============================================================== */}
        {activeTab === 'employee_wise' && (
          <View style={styles.tabContainer}>
            {/* Filter Card */}
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <Text style={styles.bannerTitleText}>Filter Employee Wise Report</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>Select Colleges</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'empwise_college',
                      title: 'Select Colleges',
                      options: COLLEGES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{empWiseCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Select Employee Category</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'empwise_cat',
                      title: 'Select Employee Category',
                      options: ['All', 'Teaching', 'Non Teaching', 'Research / Addon'],
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{empWiseCategory}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Select Nature of Employment</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'empwise_nature',
                      title: 'Select Nature of Employment',
                      options: NATURE_OF_EMPLOYMENT,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{empWiseNature}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.purpleSearchBtn, { marginTop: 14 }]}
                  activeOpacity={0.85}
                  onPress={() => loadEmpWiseData(true)}
                >
                  <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.purpleSearchBtnText}>Search</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Results Navy Banner */}
            <View style={styles.navyBanner}>
              <Text style={styles.bannerTitleText}>Employee Wise Report</Text>
            </View>

            {/* Action Bar (NO EYE BUTTON) */}
            <View style={styles.controlsBar}>
              <TouchableOpacity
                style={styles.perPagePill}
                onPress={() => setPerPageModal({ visible: true, target: 'empwise' })}
              >
                <Text style={styles.perPagePillText}>{empWisePerPage}</Text>
                <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.perPageLabel}>records per page</Text>
              <View style={{ flex: 1 }} />

              <View style={styles.actionIconsRow}>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                  onPress={() => handlePrintPDF('Employee Wise Report', filteredEmpWise, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="document-text" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                  onPress={() => handleExportCSV(filteredEmpWise, 'Employee_Wise_Report')}
                >
                  <Ionicons name="grid" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                  onPress={() => handlePrintPDF('Employee Wise Report', filteredEmpWise, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="print" size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Input */}
            <View style={styles.tableSearchWrap}>
              <Ionicons name="search" size={14} color="#94A3B8" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.tableSearchInput}
                placeholder="Search employee report..."
                placeholderTextColor="#94A3B8"
                value={empWiseSearch}
                onChangeText={setEmpWiseSearch}
              />
            </View>

            {/* Cards List */}
            {empWiseLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="small" color="#6366F1" />
                <Text style={styles.loadingText}>Loading employee wise report...</Text>
              </View>
            ) : filteredEmpWise.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No data available in table</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredEmpWise.map((row, idx) => (
                  <View key={row.id || idx} style={styles.recordCard}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.indexBadge}>
                        <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.cardTitle}>{row.name}</Text>
                        <Text style={styles.cardSubtitle}>{row.designation}</Text>
                      </View>
                      <View style={styles.genderBadge}>
                        <Text style={styles.genderBadgeText}>{row.gender}</Text>
                      </View>
                    </View>
                    <View style={styles.cardDetailsBox}>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Username:</Text>
                        <Text style={styles.cardDetailVal}>{row.username}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>College / Dept:</Text>
                        <Text style={styles.cardDetailVal}>{row.college_name} - {row.department}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Email:</Text>
                        <Text style={[styles.cardDetailVal, { color: '#4F46E5' }]}>{row.email}</Text>
                      </View>
                      <View style={[styles.cardDetailRow, { marginTop: 4 }]}>
                        <View style={styles.statChip}>
                          <Text style={styles.statChipLabel}>Working Days</Text>
                          <Text style={styles.statChipVal}>{row.total_working_days}</Text>
                        </View>
                        <View style={[styles.statChip, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
                          <Text style={[styles.statChipLabel, { color: '#DC2626' }]}>Total Leaves</Text>
                          <Text style={[styles.statChipVal, { color: '#EF4444' }]}>{row.total_leaves}</Text>
                        </View>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* ============================================================== */}
        {/* TAB 5: EMPLOYEE DETAILS REPORT (Screenshot 3) */}
        {/* ============================================================== */}
        {activeTab === 'employee_details' && (
          <View style={styles.tabContainer}>
            {/* Filter Card */}
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <Text style={styles.bannerTitleText}>Filter Employee Detail Report</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>College/Institute/University</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'empdet_college',
                      title: 'Select College',
                      options: COLLEGES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{empDetCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Department</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'empdet_dept',
                      title: 'Select Department',
                      options: DEPARTMENTS_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{empDetDept}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Designation</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'empdet_desig',
                      title: 'Select Designation',
                      options: DESIGNATIONS_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{empDetDesig}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                  <TouchableOpacity
                    style={[styles.purpleSearchBtn, { flex: 1 }]}
                    activeOpacity={0.85}
                    onPress={() => loadEmpDetData(true)}
                  >
                    <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.purpleSearchBtnText}>Search</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.purpleSearchBtn, { flex: 1, backgroundColor: '#0284C7' }]}
                    activeOpacity={0.85}
                    onPress={() => {
                      setEmpDetCollege('All');
                      setEmpDetDept('--- Select ---');
                      setEmpDetDesig('--- Select ---');
                      loadEmpDetData(true);
                    }}
                  >
                    <Ionicons name="refresh" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.purpleSearchBtnText}>Reset</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Results Navy Banner */}
            <View style={styles.navyBanner}>
              <Text style={styles.bannerTitleText}>Employee Detail Report</Text>
            </View>

            {/* Action Bar (NO EYE BUTTON) */}
            <View style={styles.controlsBar}>
              <TouchableOpacity
                style={styles.perPagePill}
                onPress={() => setPerPageModal({ visible: true, target: 'empdet' })}
              >
                <Text style={styles.perPagePillText}>{empDetPerPage}</Text>
                <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.perPageLabel}>records per page</Text>
              <View style={{ flex: 1 }} />

              <View style={styles.actionIconsRow}>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                  onPress={() => handlePrintPDF('Employee Details Report', filteredEmpDet, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="document-text" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                  onPress={() => handleExportCSV(filteredEmpDet, 'Employee_Details_Report')}
                >
                  <Ionicons name="grid" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                  onPress={() => handlePrintPDF('Employee Details Report', filteredEmpDet, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="print" size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Input */}
            <View style={styles.tableSearchWrap}>
              <Ionicons name="search" size={14} color="#94A3B8" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.tableSearchInput}
                placeholder="Search staff ID, name..."
                placeholderTextColor="#94A3B8"
                value={empDetSearch}
                onChangeText={setEmpDetSearch}
              />
            </View>

            {/* Cards List */}
            {empDetLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="small" color="#6366F1" />
                <Text style={styles.loadingText}>Loading employee details...</Text>
              </View>
            ) : filteredEmpDet.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No data available</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredEmpDet.map((row, idx) => (
                  <View key={row.id || idx} style={styles.recordCard}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.avatarCircle}>
                        <Ionicons name="person" size={20} color="#6366F1" />
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.cardTitle}>{row.name}</Text>
                        <Text style={styles.cardSubtitle}>Staff ID: {row.staff_id}</Text>
                      </View>
                      <View style={styles.statusPillActive}>
                        <Text style={styles.statusPillActiveText}>{row.status}</Text>
                      </View>
                    </View>
                    <View style={styles.cardDetailsBox}>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Father/Husband:</Text>
                        <Text style={styles.cardDetailVal}>{row.father_name}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>College / Dept:</Text>
                        <Text style={styles.cardDetailVal}>{row.college_name} - {row.department}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Designation / Cadre:</Text>
                        <Text style={styles.cardDetailVal}>{row.designation} ({row.cadre})</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>DOB / Joining:</Text>
                        <Text style={styles.cardDetailVal}>{row.dob} | {row.joining_date}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Contact / Email:</Text>
                        <Text style={styles.cardDetailVal}>{row.contact} | {row.email}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Aadhar / PAN:</Text>
                        <Text style={styles.cardDetailVal}>{row.aadhar} | {row.pan}</Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* ============================================================== */}
        {/* TAB 6: EMPLOYEE HOD REPORT (Screenshot 4) */}
        {/* ============================================================== */}
        {activeTab === 'employee_hod' && (
          <View style={styles.tabContainer}>
            {/* Top Banner with Icon matching screenshot */}
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={styles.bannerIconSquare}>
                    <Ionicons name="git-network-outline" size={18} color="#6366F1" />
                  </View>
                  <View style={{ marginLeft: 10 }}>
                    <Text style={styles.bannerTitleText}>Employee HOD Report</Text>
                    <Text style={styles.bannerSubtitleText}>Manage and view details for Employee HOD Report</Text>
                  </View>
                </View>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>COLLEGE / INSTITUTE</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'hod_college',
                      title: 'Select College/Institute',
                      options: COLLEGES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{hodCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>DEPARTMENT</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'hod_dept',
                      title: 'Select Department',
                      options: DEPARTMENTS_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{hodDept}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>EMPLOYEE</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'hod_emp',
                      title: 'Select Employee',
                      options: EMPLOYEES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{hodEmployee}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                  <TouchableOpacity
                    style={[styles.purpleSearchBtn, { flex: 1 }]}
                    activeOpacity={0.85}
                    onPress={() => loadHodData(true)}
                  >
                    <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.purpleSearchBtnText}>Search</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.refreshCircleBtn}
                    onPress={() => loadHodData(true)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="refresh" size={18} color="#6366F1" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Action Bar (Copy, CSV, PDF, Print - NO EYE BUTTON) */}
            <View style={styles.controlsBar}>
              <TouchableOpacity
                style={styles.perPagePill}
                onPress={() => setPerPageModal({ visible: true, target: 'hod' })}
              >
                <Text style={styles.perPagePillText}>{hodPerPage}</Text>
                <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.perPageLabel}>records per page</Text>
              <View style={{ flex: 1 }} />

              <View style={styles.actionIconsRow}>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#4F46E5' }]}
                  onPress={() => showToast('Copied HOD records')}
                >
                  <Ionicons name="copy-outline" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                  onPress={() => handleExportCSV(filteredHod, 'Employee_HOD_Report')}
                >
                  <Ionicons name="grid" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                  onPress={() => handlePrintPDF('Employee HOD Report', filteredHod, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="document-text" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                  onPress={() => handlePrintPDF('Employee HOD Report', filteredHod, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="print" size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Input */}
            <View style={styles.tableSearchWrap}>
              <Ionicons name="search" size={14} color="#94A3B8" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.tableSearchInput}
                placeholder="Search staff ID, employee, HOD..."
                placeholderTextColor="#94A3B8"
                value={hodSearch}
                onChangeText={setHodSearch}
              />
            </View>

            {/* Cards List */}
            {hodLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="small" color="#6366F1" />
                <Text style={styles.loadingText}>Loading HOD report...</Text>
              </View>
            ) : filteredHod.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No data available in table</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredHod.map((row, idx) => {
                  const isAssigned = row.hod_status === 'Assigned';
                  return (
                    <View key={row.id || idx} style={styles.recordCard}>
                      <View style={styles.cardTopRow}>
                        <View style={styles.staffIdBadge}>
                          <Text style={styles.staffIdBadgeText}>{row.staff_id}</Text>
                        </View>
                        <View style={{ flex: 1, marginHorizontal: 8 }}>
                          <Text style={styles.cardTitle}>{row.name}</Text>
                          <Text style={styles.cardSubtitle}>{row.designation}</Text>
                        </View>
                      </View>
                      <View style={styles.cardDetailsBox}>
                        <View style={styles.cardDetailRow}>
                          <Ionicons name="business-outline" size={14} color="#6366F1" style={{ marginRight: 6 }} />
                          <Text style={styles.cardDetailVal}>{row.department} ({row.college_name})</Text>
                        </View>
                        <View style={[styles.cardDetailRow, { marginTop: 6, alignItems: 'center' }]}>
                          <Text style={styles.cardDetailKey}>HOD Status:</Text>
                          {isAssigned ? (
                            <View style={styles.hodAssignedBox}>
                              <Ionicons name="person-circle" size={16} color="#059669" />
                              <Text style={styles.hodAssignedName}>{row.hod_name}</Text>
                              <View style={styles.hodTagPill}>
                                <Text style={styles.hodTagPillText}>HOD</Text>
                              </View>
                            </View>
                          ) : (
                            <View style={styles.notAssignedPill}>
                              <Ionicons name="close-circle" size={13} color="#DC2626" />
                              <Text style={styles.notAssignedText}>Not Assigned</Text>
                            </View>
                          )}
                        </View>
                        {isAssigned && (
                          <View style={{ marginLeft: 85, marginTop: 4 }}>
                            <Text style={styles.hodContactText}>📞 {row.hod_phone}</Text>
                            <Text style={styles.hodContactText}>✉️ {row.hod_email}</Text>
                          </View>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* ============================================================== */}
        {/* TAB 7: BANK DETAILS REPORT (Screenshot 5) */}
        {/* ============================================================== */}
        {activeTab === 'bank_details' && (
          <View style={styles.tabContainer}>
            {/* Top Banner with Icon & Filter toggle */}
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <View style={styles.bannerIconSquare}>
                      <Ionicons name="card-outline" size={18} color="#6366F1" />
                    </View>
                    <View style={{ marginLeft: 10, flex: 1 }}>
                      <Text style={styles.bannerTitleText}>Bank Details Report</Text>
                      <Text style={styles.bannerSubtitleText} numberOfLines={1}>
                        View, filter, and export employee bank account details, IFSC codes, and branch information
                      </Text>
                    </View>
                  </View>
                  <View style={styles.filterTagPill}>
                    <Ionicons name="filter" size={11} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.filterTagPillText}>Filter Bank Details</Text>
                  </View>
                </View>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>COLLEGE/INSTITUTE/UNIVERSITY</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'bank_college',
                      title: 'Select College',
                      options: COLLEGES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{bankCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>DEPARTMENT</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'bank_dept',
                      title: 'Select Department',
                      options: DEPARTMENTS_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{bankDept}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>EMPLOYEE</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'bank_emp',
                      title: 'Select Employee',
                      options: EMPLOYEES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{bankEmployee}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                  <TouchableOpacity
                    style={[styles.purpleSearchBtn, { flex: 1 }]}
                    activeOpacity={0.85}
                    onPress={() => loadBankData(true)}
                  >
                    <Ionicons name="filter" size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.purpleSearchBtnText}>Filter</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.refreshCircleBtn}
                    onPress={() => loadBankData(true)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="refresh" size={18} color="#6366F1" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Action Bar (NO COLUMNS / EYE BUTTON) */}
            <View style={styles.controlsBar}>
              <TouchableOpacity
                style={styles.perPagePill}
                onPress={() => setPerPageModal({ visible: true, target: 'bank' })}
              >
                <Text style={styles.perPagePillText}>{bankPerPage}</Text>
                <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.perPageLabel}>records per page</Text>
              <View style={{ flex: 1 }} />

              <View style={styles.actionIconsRow}>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                  onPress={() => handlePrintPDF('Bank Details Report', filteredBank, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="document-text" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                  onPress={() => handleExportCSV(filteredBank, 'Bank_Details_Report')}
                >
                  <Ionicons name="grid" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                  onPress={() => handlePrintPDF('Bank Details Report', filteredBank, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="print" size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Input */}
            <View style={styles.tableSearchWrap}>
              <Ionicons name="search" size={14} color="#94A3B8" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.tableSearchInput}
                placeholder="Search account, bank, employee..."
                placeholderTextColor="#94A3B8"
                value={bankSearch}
                onChangeText={setBankSearch}
              />
            </View>

            {/* Cards List */}
            {bankLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="small" color="#6366F1" />
                <Text style={styles.loadingText}>Loading bank details...</Text>
              </View>
            ) : filteredBank.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No data available</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredBank.map((row, idx) => (
                  <View key={row.id || idx} style={styles.recordCard}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.avatarCircle}>
                        <Ionicons name="business" size={18} color="#6366F1" />
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.cardTitle}>{row.name}</Text>
                        <Text style={styles.cardSubtitle}>
                          {row.staff_id} • {row.phone}
                        </Text>
                      </View>
                      <View style={styles.bankNamePill}>
                        <Ionicons name="wallet-outline" size={12} color="#0284C7" style={{ marginRight: 4 }} />
                        <Text style={styles.bankNamePillText}>{row.bank_name}</Text>
                      </View>
                    </View>
                    <View style={styles.cardDetailsBox}>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>College / Dept:</Text>
                        <Text style={styles.cardDetailVal}>{row.college_name} - {row.department}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Account Holder:</Text>
                        <Text style={[styles.cardDetailVal, { fontWeight: '700' }]}>{row.account_holder}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>A/C Number:</Text>
                        <TouchableOpacity
                          style={styles.copyPillBtn}
                          onPress={() => copyToClipboard(row.account_number, 'A/C Number')}
                        >
                          <Text style={styles.copyPillText}>{row.account_number}</Text>
                          <Ionicons name="copy-outline" size={12} color="#4F46E5" />
                        </TouchableOpacity>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>IFSC Code:</Text>
                        <TouchableOpacity
                          style={styles.copyPillBtn}
                          onPress={() => copyToClipboard(row.ifsc_code, 'IFSC Code')}
                        >
                          <Text style={styles.copyPillText}>{row.ifsc_code}</Text>
                          <Ionicons name="copy-outline" size={12} color="#4F46E5" />
                        </TouchableOpacity>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Branch Details:</Text>
                        <Text style={styles.cardDetailVal}>{row.branch_details}</Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* ============================================================== */}
        {/* TAB 8: NOMINEE DETAILS REPORT (Screenshot 6) */}
        {/* ============================================================== */}
        {activeTab === 'nominee_details' && (
          <View style={styles.tabContainer}>
            {/* Top Banner with ID Card icon */}
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <View style={styles.bannerIconSquare}>
                      <Ionicons name="id-card-outline" size={18} color="#6366F1" />
                    </View>
                    <View style={{ marginLeft: 10, flex: 1 }}>
                      <Text style={styles.bannerTitleText}>Nominee Details Report</Text>
                      <Text style={styles.bannerSubtitleText} numberOfLines={1}>
                        Select College, Department, Designation and Employee to view and track their nominee records
                      </Text>
                    </View>
                  </View>
                  <View style={styles.filterTagPill}>
                    <Ionicons name="filter" size={11} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.filterTagPillText}>Filter Selection</Text>
                  </View>
                </View>
              </View>

              {/* 4-Step Stepper Inputs */}
              <View style={styles.cardBody}>
                <Text style={styles.stepFieldLabel}>1. COLLEGE/INSTITUTE/UNIVERSITY</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'nom_college',
                      title: 'Select College',
                      options: COLLEGES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{nomCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.stepFieldLabel, { marginTop: 10 }]}>2. DEPARTMENT</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'nom_dept',
                      title: 'Select Department',
                      options: DEPARTMENTS_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{nomDept}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.stepFieldLabel, { marginTop: 10 }]}>3. DESIGNATION</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'nom_desig',
                      title: 'Select Designation',
                      options: DESIGNATIONS_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{nomDesig}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.stepFieldLabel, { marginTop: 10 }]}>4. EMPLOYEE</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'nom_emp',
                      title: 'Select Employee',
                      options: EMPLOYEES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{nomEmployee}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Nominee Results or Empty State matching screenshot 6 */}
            {!selectedNomineeObj ? (
              <View style={styles.nomineeEmptyContainer}>
                <Ionicons name="id-card-outline" size={60} color="#CBD5E1" style={{ marginBottom: 12 }} />
                <Text style={styles.nomineeEmptyTitle}>No Employee Selected</Text>
                <Text style={styles.nomineeEmptySubtitle}>
                  Please select College, Department, Designation, and Employee from the filters above to view nominee details.
                </Text>
              </View>
            ) : (
              <View style={{ marginTop: 14 }}>
                {/* Selected Employee Summary Card */}
                <View style={styles.nomineeEmployeeHeaderCard}>
                  <View style={styles.cardTopRow}>
                    <View style={styles.avatarCircle}>
                      <Ionicons name="person" size={20} color="#6366F1" />
                    </View>
                    <View style={{ flex: 1, marginHorizontal: 8 }}>
                      <Text style={styles.cardTitle}>{selectedNomineeObj.employee_name}</Text>
                      <Text style={styles.cardSubtitle}>
                        {selectedNomineeObj.staff_id} • {selectedNomineeObj.designation}
                      </Text>
                    </View>
                    <View style={styles.purplePill}>
                      <Text style={styles.purplePillText}>{selectedNomineeObj.department}</Text>
                    </View>
                  </View>
                </View>

                {/* Nominees List */}
                <Text style={styles.sectionHeaderTitle}>Registered Nominees</Text>
                <View style={styles.cardsContainer}>
                  {selectedNomineeObj.nominees.map((nom, idx) => (
                    <View key={nom.id || idx} style={styles.recordCard}>
                      <View style={styles.cardTopRow}>
                        <View style={styles.indexBadge}>
                          <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                        </View>
                        <View style={{ flex: 1, marginHorizontal: 8 }}>
                          <Text style={styles.cardTitle}>{nom.name}</Text>
                          <Text style={styles.cardSubtitle}>Relation: {nom.relation}</Text>
                        </View>
                        <View style={styles.sharePercentBadge}>
                          <Text style={styles.sharePercentText}>Share: {nom.share_percent}</Text>
                        </View>
                      </View>
                      <View style={styles.cardDetailsBox}>
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Date of Birth:</Text>
                          <Text style={styles.cardDetailVal}>{nom.dob} (Age: {nom.age} yrs)</Text>
                        </View>
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Is Minor:</Text>
                          <Text style={styles.cardDetailVal}>{nom.is_minor}</Text>
                        </View>
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Guardian:</Text>
                          <Text style={styles.cardDetailVal}>{nom.guardian_name}</Text>
                        </View>
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Address:</Text>
                          <Text style={styles.cardDetailVal}>{nom.address}</Text>
                        </View>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>
        )}

        {/* ============================================================== */}
        {/* TAB 9: CELEBRATION & MILESTONE REPORT (Screenshot) */}
        {/* ============================================================== */}
        {activeTab === 'celebration' && (
          <View style={styles.tabContainer}>
            {/* Top Header Card matching screenshot */}
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <View style={styles.bannerIconSquare}>
                      <Ionicons name="gift-outline" size={18} color="#6366F1" />
                    </View>
                    <View style={{ marginLeft: 10, flex: 1 }}>
                      <Text style={styles.bannerTitleText}>Celebration & Milestone Report</Text>
                      <Text style={styles.bannerSubtitleText} numberOfLines={1}>
                        Track employee Birthdays, Work Anniversaries (Joining Dates), and Marriage Anniversaries
                      </Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <TouchableOpacity
                      style={styles.filterTagPill}
                      onPress={() => showToast('Filters are open below')}
                    >
                      <Ionicons name="filter" size={11} color="#FFFFFF" style={{ marginRight: 4 }} />
                      <Text style={styles.filterTagPillText}>Filter Selection</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.filterTagPill, { backgroundColor: '#10B981' }]}
                      onPress={() => handleExportCSV(filteredCeleb, 'Celebration_Milestones_Report')}
                    >
                      <Ionicons name="document-text" size={11} color="#FFFFFF" style={{ marginRight: 4 }} />
                      <Text style={styles.filterTagPillText}>Export Excel</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {/* 5 Milestone Stat Cards Bar matching screenshot */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.statCardsRow}
              >
                {/* 1. Total Staff */}
                <View style={styles.statSummaryCard}>
                  <View style={[styles.statIconBadge, { backgroundColor: '#F3E8FF' }]}>
                    <Ionicons name="people" size={18} color="#7C3AED" />
                  </View>
                  <Text style={styles.statNumber}>522</Text>
                  <Text style={styles.statTitle}>TOTAL STAFF</Text>
                  <Text style={styles.statSub}>All monitored employees</Text>
                </View>

                {/* 2. Today's Events */}
                <View style={[styles.statSummaryCard, { borderColor: '#FCD34D', backgroundColor: '#FEF9C3' }]}>
                  <View style={[styles.statIconBadge, { backgroundColor: '#FEF08A' }]}>
                    <Ionicons name="gift" size={18} color="#D97706" />
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Text style={[styles.statNumber, { color: '#B45309' }]}>1</Text>
                    <View style={styles.todayPillBadge}>
                      <Text style={styles.todayPillBadgeText}>TODAY</Text>
                    </View>
                  </View>
                  <Text style={[styles.statTitle, { color: '#92400E' }]}>TODAY'S EVENTS</Text>
                  <Text style={styles.statSub}>28 Nov 2026</Text>
                </View>

                {/* 3. Birthdays */}
                <View style={[styles.statSummaryCard, { borderColor: '#E9D5FF', backgroundColor: '#FAF5FF' }]}>
                  <View style={[styles.statIconBadge, { backgroundColor: '#F3E8FF' }]}>
                    <Ionicons name="balloon" size={18} color="#9333EA" />
                  </View>
                  <Text style={[styles.statNumber, { color: '#7E22CE' }]}>15</Text>
                  <Text style={[styles.statTitle, { color: '#6B21A8' }]}>BIRTHDAYS</Text>
                  <Text style={styles.statSub}>November Celebrants</Text>
                </View>

                {/* 4. Work Milestones */}
                <View style={[styles.statSummaryCard, { borderColor: '#FED7AA', backgroundColor: '#FFF7ED' }]}>
                  <View style={[styles.statIconBadge, { backgroundColor: '#FFEDD5' }]}>
                    <Ionicons name="star" size={18} color="#EA580C" />
                  </View>
                  <Text style={[styles.statNumber, { color: '#C2410C' }]}>329</Text>
                  <Text style={[styles.statTitle, { color: '#9A3412' }]}>WORK MILESTONES</Text>
                  <Text style={styles.statSub}>November Joining</Text>
                </View>

                {/* 5. Wedding Anniv */}
                <View style={[styles.statSummaryCard, { borderColor: '#FECDD3', backgroundColor: '#FFF1F2' }]}>
                  <View style={[styles.statIconBadge, { backgroundColor: '#FFE4E6' }]}>
                    <Ionicons name="heart" size={18} color="#E11D48" />
                  </View>
                  <Text style={[styles.statNumber, { color: '#BE123C' }]}>2</Text>
                  <Text style={[styles.statTitle, { color: '#9F1239' }]}>WEDDING ANNIV.</Text>
                  <Text style={styles.statSub}>November Couples</Text>
                </View>
              </ScrollView>

              {/* 6 Filter Dropdowns Box */}
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>CELEBRATION EVENT</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'celeb_event',
                      title: 'Select Celebration Event',
                      options: CELEBRATION_EVENTS,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{celebEvent}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>TIME PERIOD</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'celeb_period',
                      title: 'Select Time Period',
                      options: TIME_PERIODS,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{celebPeriod}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>COLLEGE/INSTITUTE</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'celeb_college',
                      title: 'Select College/Campus',
                      options: COLLEGES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{celebCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>DEPARTMENT</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'celeb_dept',
                      title: 'Select Department',
                      options: DEPARTMENTS_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{celebDept}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>DESIGNATION</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'celeb_desig',
                      title: 'Select Designation',
                      options: DESIGNATIONS_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{celebDesig}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>EMPLOYEE STATUS</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'celeb_status',
                      title: 'Select Employee Status',
                      options: EMPLOYEE_STATUSES,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{celebStatus}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                  <TouchableOpacity
                    style={[styles.purpleSearchBtn, { flex: 1, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1' }]}
                    activeOpacity={0.85}
                    onPress={() => {
                      setCelebEvent('All Events (DOB, Joining, Marriage)');
                      setCelebPeriod('All Time / Entire Year');
                      setCelebCollege('All');
                      setCelebDept('All Departments');
                      setCelebDesig('--- Select ---');
                      loadCelebrationData(true);
                      showToast('Reset Celebration filter');
                    }}
                  >
                    <Ionicons name="refresh" size={15} color="#475569" style={{ marginRight: 6 }} />
                    <Text style={[styles.purpleSearchBtnText, { color: '#334155' }]}>Reset</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.purpleSearchBtn, { flex: 1.5 }]}
                    activeOpacity={0.85}
                    onPress={() => loadCelebrationData(true)}
                  >
                    <Ionicons name="filter" size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.purpleSearchBtnText}>Apply Filter</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Controls Bar (NO COLUMN VISIBILITY / EYE BUTTON!) */}
            <View style={styles.controlsBar}>
              <TouchableOpacity
                style={styles.perPagePill}
                onPress={() => setPerPageModal({ visible: true, target: 'celebration' })}
              >
                <Text style={styles.perPagePillText}>{celebPerPage}</Text>
                <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.perPageLabel}>records per page</Text>
              <View style={{ flex: 1 }} />

              <View style={styles.actionIconsRow}>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                  onPress={() => handlePrintPDF('Celebration Report', filteredCeleb, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="document-text" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                  onPress={() => handleExportCSV(filteredCeleb, 'Celebration_Report')}
                >
                  <Ionicons name="grid" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                  onPress={() => handlePrintPDF('Celebration Report', filteredCeleb, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="print" size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Input */}
            <View style={styles.tableSearchWrap}>
              <Ionicons name="search" size={14} color="#94A3B8" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.tableSearchInput}
                placeholder="Search by Name, Staff ID, Date..."
                placeholderTextColor="#94A3B8"
                value={celebSearch}
                onChangeText={setCelebSearch}
              />
            </View>

            {/* Celebration Cards List (Mobile Card View) */}
            {celebLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="small" color="#6366F1" />
                <Text style={styles.loadingText}>Loading celebration & milestone records...</Text>
              </View>
            ) : filteredCeleb.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No celebration records found</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredCeleb.map((row, idx) => (
                  <View key={row.id || idx} style={styles.recordCard}>
                    {/* Top Row: Avatar, Name, Staff ID, Celebration Indicator */}
                    <View style={styles.cardTopRow}>
                      <View style={styles.avatarCircle}>
                        <Ionicons name="person" size={20} color="#6366F1" />
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.cardTitle}>{row.name}</Text>
                        <Text style={styles.cardSubtitle}>
                          {row.staff_id} • {row.phone}
                        </Text>
                      </View>
                      {row.is_this_month && (
                        <View style={styles.thisMonthPill}>
                          <Text style={styles.thisMonthPillText}>THIS MONTH</Text>
                        </View>
                      )}
                    </View>

                    {/* Milestone Details Box */}
                    <View style={styles.cardDetailsBox}>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Campus & Desig:</Text>
                        <Text style={styles.cardDetailVal}>
                          {row.college_name} - {row.department} • {row.designation}
                        </Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Birthday (DOB):</Text>
                        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text style={styles.cardDetailVal}>{row.dob}</Text>
                          <View style={styles.milestoneBadgePurple}>
                            <Text style={styles.milestoneBadgePurpleText}>{row.dob_badge}</Text>
                          </View>
                        </View>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Work Anniv.:</Text>
                        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text style={styles.cardDetailVal}>{row.joining_date}</Text>
                          <View style={styles.milestoneBadgeOrange}>
                            <Text style={styles.milestoneBadgeOrangeText}>{row.joining_badge}</Text>
                          </View>
                        </View>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Marriage Anniv:</Text>
                        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text style={styles.cardDetailVal}>{row.marriage_date}</Text>
                          <View style={styles.milestoneBadgeRose}>
                            <Text style={styles.milestoneBadgeRoseText}>{row.marriage_badge}</Text>
                          </View>
                        </View>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Celebration:</Text>
                        <Text style={[styles.cardDetailVal, { color: '#059669', fontWeight: '700' }]}>
                          {row.celebration_status || '—'}
                        </Text>
                      </View>
                    </View>

                    {/* Action Bar: View Employee Profile (Navigates to full employee dossier as requested!) */}
                    <View style={styles.cardActionsRow}>
                      <TouchableOpacity
                        style={styles.viewProfileFullBtn}
                        activeOpacity={0.8}
                        onPress={() => handleOpenEmployeeProfile(row)}
                      >
                        <Ionicons name="eye-outline" size={16} color="#0284C7" style={{ marginRight: 6 }} />
                        <Text style={styles.viewProfileFullBtnText}>View Employee Profile</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* ============================================================== */}
        {/* TAB 10: DOCUMENT REPORT (Screenshot 1) */}
        {/* ============================================================== */}
        {activeTab === 'document' && (
          <View style={styles.tabContainer}>
            {/* Header Banner */}
            <View style={styles.purpleBanner}>
              <View style={{ flex: 1 }}>
                <Text style={styles.bannerTitleText}>Document Report</Text>
                <Text style={styles.bannerSubtitleText}>
                  View, filter, and track employee submitted documents across institutions and departments
                </Text>
              </View>
              <TouchableOpacity
                style={styles.filterToggleBtn}
                onPress={() => loadDocData(true)}
              >
                <Ionicons name="filter" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                <Text style={styles.filterToggleBtnText}>Filter Documents</Text>
              </TouchableOpacity>
            </View>

            {/* Filter Card */}
            <View style={styles.cardContainer}>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>COLLEGE/INSTITUTE/UNIVERSITY</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'doc_college',
                      title: 'Select College',
                      options: COLLEGES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{docCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>DEPARTMENT</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'doc_dept',
                      title: 'Select Department',
                      options: DEPARTMENTS_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{docDept}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>DESIGNATION</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'doc_desig',
                      title: 'Select Designation',
                      options: DESIGNATIONS_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{docDesig}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>DOCUMENT TYPE</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'doc_type',
                      title: 'Select Document Type',
                      options: DOCUMENT_TYPES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{docType}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                  <TouchableOpacity
                    style={[styles.purpleSearchBtn, { flex: 1 }]}
                    activeOpacity={0.85}
                    onPress={() => loadDocData(true)}
                  >
                    <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.purpleSearchBtnText}>Filter</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.purpleSearchBtn, { backgroundColor: '#64748B', width: 44, paddingHorizontal: 0 }]}
                    activeOpacity={0.85}
                    onPress={() => {
                      setDocCollege('All');
                      setDocDept('All');
                      setDocDesig('All');
                      setDocType('All');
                      loadDocData(true);
                    }}
                  >
                    <Ionicons name="refresh" size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Action Bar (NO EYE BUTTON) */}
            <View style={styles.controlsBar}>
              <TouchableOpacity
                style={styles.perPagePill}
                onPress={() => setPerPageModal({ visible: true, target: 'doc' })}
              >
                <Text style={styles.perPagePillText}>{docPerPage}</Text>
                <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.perPageLabel}>records per page</Text>
              <View style={{ flex: 1 }} />

              <View style={styles.actionIconsRow}>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                  onPress={() => handlePrintPDF('Document Report', filteredDoc, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="document-text" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                  onPress={() => handleExportCSV(filteredDoc, 'Document_Report')}
                >
                  <Ionicons name="grid" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                  onPress={() => handlePrintPDF('Document Report', filteredDoc, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="print" size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Input */}
            <View style={styles.tableSearchWrap}>
              <Ionicons name="search" size={14} color="#94A3B8" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.tableSearchInput}
                placeholder="Search documents by employee, title, ID..."
                placeholderTextColor="#94A3B8"
                value={docSearch}
                onChangeText={setDocSearch}
              />
              {docSearch ? (
                <TouchableOpacity onPress={() => setDocSearch('')}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Content Cards */}
            {docLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color="#6366F1" />
                <Text style={styles.loadingText}>Loading Document Reports...</Text>
              </View>
            ) : filteredDoc.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No documents available</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredDoc.map((row, idx) => (
                  <View key={row.id || idx} style={styles.recordCard}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.indexBadge}>
                        <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.cardTitle}>{row.name}</Text>
                        <Text style={styles.cardSubtitle}>UID: {row.staff_id || '—'} • {row.gender || '—'}</Text>
                      </View>
                      <View style={[styles.purplePill, { backgroundColor: '#EDE9FE', borderColor: '#C4B5FD' }]}>
                        <Text style={[styles.purplePillText, { color: '#6D28D9' }]}>{row.document_type || 'Document'}</Text>
                      </View>
                    </View>

                    <View style={styles.cardDetailsBox}>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Campus:</Text>
                        <Text style={styles.cardDetailVal}>{row.college_name || '—'}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Dept & Desig:</Text>
                        <Text style={styles.cardDetailVal}>{row.department || '—'} • {row.designation || '—'}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Contact:</Text>
                        <Text style={[styles.cardDetailVal, { color: '#4F46E5' }]}>{row.email || '—'} / {row.phone || '—'}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Document Title:</Text>
                        <Text style={[styles.cardDetailVal, { fontWeight: '700', color: '#0F172A' }]}>
                          {row.document_title || '—'}
                        </Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Expiry Date:</Text>
                        <Text style={[styles.cardDetailVal, { color: '#059669', fontWeight: '700' }]}>
                          {row.expiry_date || 'N/A'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardActionsRow}>
                      {row.document_file ? (
                        <TouchableOpacity
                          style={[styles.miniActionBtn, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0', flex: 1 }]}
                          onPress={() => Alert.alert('Document View', `File: ${row.document_file}\nTitle: ${row.document_title}`)}
                        >
                          <Ionicons name="document-attach-outline" size={14} color="#059669" />
                          <Text style={[styles.miniActionText, { color: '#059669' }]}>View Document</Text>
                        </TouchableOpacity>
                      ) : (
                        <View style={[styles.miniActionBtn, { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0', flex: 1 }]}>
                          <Text style={[styles.miniActionText, { color: '#94A3B8' }]}>No File</Text>
                        </View>
                      )}
                      <TouchableOpacity
                        style={[styles.miniActionBtn, { backgroundColor: '#F0F9FF', borderColor: '#BAE6FD', flex: 1 }]}
                        onPress={() => handleOpenEmployeeProfile(row)}
                      >
                        <Ionicons name="person-outline" size={14} color="#0284C7" />
                        <Text style={[styles.miniActionText, { color: '#0284C7' }]}>View Profile</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* ============================================================== */}
        {/* TAB 11: QUALIFICATION REPORT (Screenshot 2) */}
        {/* ============================================================== */}
        {activeTab === 'qualification' && (
          <View style={styles.tabContainer}>
            {/* Header Banner */}
            <View style={styles.purpleBanner}>
              <View style={{ flex: 1 }}>
                <Text style={styles.bannerTitleText}>Qualification Report</Text>
                <Text style={styles.bannerSubtitleText}>
                  View, filter, and track educational qualifications, degrees, and certificates of employees
                </Text>
              </View>
              <TouchableOpacity
                style={styles.filterToggleBtn}
                onPress={() => loadQualData(true)}
              >
                <Ionicons name="filter" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                <Text style={styles.filterToggleBtnText}>Filter Qualifications</Text>
              </TouchableOpacity>
            </View>

            {/* Filter Card */}
            <View style={styles.cardContainer}>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>COLLEGE/INSTITUTE/UNIVERSITY</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'qual_college',
                      title: 'Select College',
                      options: COLLEGES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{qualCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>DEPARTMENT</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'qual_dept',
                      title: 'Select Department',
                      options: DEPARTMENTS_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{qualDept}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>DESIGNATION</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'qual_desig',
                      title: 'Select Designation',
                      options: DESIGNATIONS_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{qualDesig}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                  <TouchableOpacity
                    style={[styles.purpleSearchBtn, { flex: 1 }]}
                    activeOpacity={0.85}
                    onPress={() => loadQualData(true)}
                  >
                    <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.purpleSearchBtnText}>Filter</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.purpleSearchBtn, { backgroundColor: '#64748B', width: 44, paddingHorizontal: 0 }]}
                    activeOpacity={0.85}
                    onPress={() => {
                      setQualCollege('All');
                      setQualDept('All');
                      setQualDesig('All');
                      loadQualData(true);
                    }}
                  >
                    <Ionicons name="refresh" size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Action Bar (NO EYE BUTTON) */}
            <View style={styles.controlsBar}>
              <TouchableOpacity
                style={styles.perPagePill}
                onPress={() => setPerPageModal({ visible: true, target: 'qual' })}
              >
                <Text style={styles.perPagePillText}>{qualPerPage}</Text>
                <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.perPageLabel}>records per page</Text>
              <View style={{ flex: 1 }} />

              <View style={styles.actionIconsRow}>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                  onPress={() => handlePrintPDF('Qualification Report', filteredQual, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="document-text" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                  onPress={() => handleExportCSV(filteredQual, 'Qualification_Report')}
                >
                  <Ionicons name="grid" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                  onPress={() => handlePrintPDF('Qualification Report', filteredQual, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="print" size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Input */}
            <View style={styles.tableSearchWrap}>
              <Ionicons name="search" size={14} color="#94A3B8" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.tableSearchInput}
                placeholder="Search qualifications by employee, degree, board..."
                placeholderTextColor="#94A3B8"
                value={qualSearch}
                onChangeText={setQualSearch}
              />
              {qualSearch ? (
                <TouchableOpacity onPress={() => setQualSearch('')}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Content Cards */}
            {qualLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color="#6366F1" />
                <Text style={styles.loadingText}>Loading Qualification Reports...</Text>
              </View>
            ) : filteredQual.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No qualifications available</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredQual.map((row, idx) => (
                  <View key={row.id || idx} style={styles.recordCard}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.indexBadge}>
                        <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.cardTitle}>{row.name}</Text>
                        <Text style={styles.cardSubtitle}>UID: {row.staff_id || '—'} • {row.gender || '—'}</Text>
                      </View>
                      <View style={[styles.purplePill, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}>
                        <Text style={[styles.purplePillText, { color: '#059669' }]}>
                          {row.degree || 'Degree'} {row.mode ? `(${row.mode})` : ''}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardDetailsBox}>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Campus:</Text>
                        <Text style={styles.cardDetailVal}>{row.college_name || '—'}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Dept & Desig:</Text>
                        <Text style={styles.cardDetailVal}>{row.department || '—'} • {row.designation || '—'}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Institute / Board:</Text>
                        <Text style={[styles.cardDetailVal, { fontWeight: '700', color: '#0F172A' }]}>
                          {row.institute_board || '—'}
                        </Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Passing & Marks:</Text>
                        <Text style={styles.cardDetailVal}>
                          Year: {row.passing_year || '—'} • Marks: {row.marks_percentage ? `${row.marks_percentage}%` : '—'}
                        </Text>
                      </View>
                      {row.certificate_no ? (
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Cert No:</Text>
                          <Text style={[styles.cardDetailVal, { color: '#6366F1' }]}>{row.certificate_no}</Text>
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.cardActionsRow}>
                      <TouchableOpacity
                        style={[styles.miniActionBtn, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0', flex: 1 }]}
                        onPress={() => Alert.alert('Certificate Document', `Certificate: ${row.certificate_file || 'Attached in record'}\nDegree: ${row.degree}`)}
                      >
                        <Ionicons name="document-attach-outline" size={14} color="#059669" />
                        <Text style={[styles.miniActionText, { color: '#059669' }]}>View Certificate</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.miniActionBtn, { backgroundColor: '#F0F9FF', borderColor: '#BAE6FD', flex: 1 }]}
                        onPress={() => handleOpenEmployeeProfile(row)}
                      >
                        <Ionicons name="person-outline" size={14} color="#0284C7" />
                        <Text style={[styles.miniActionText, { color: '#0284C7' }]}>View Profile</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* ============================================================== */}
        {/* TAB 12: GENDER WISE EMPLOYEES (Screenshot 3) */}
        {/* ============================================================== */}
        {activeTab === 'gender_wise' && (
          <View style={styles.tabContainer}>
            {/* Filter Card */}
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <Text style={styles.bannerTitleText}>Filter Gender Wise Employees</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>College/Institute/University</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'gender_college',
                      title: 'Select College',
                      options: COLLEGES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{genderCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Gender *</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'gender_val',
                      title: 'Select Gender',
                      options: GENDERS_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{genderVal}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.purpleSearchBtn, { marginTop: 14 }]}
                  activeOpacity={0.85}
                  onPress={() => loadGenderData(true)}
                >
                  <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.purpleSearchBtnText}>Search</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Results Navy Banner */}
            <View style={styles.navyBanner}>
              <Text style={styles.bannerTitleText}>Gender Wise Employees Info</Text>
            </View>

            {/* Action Bar (NO EYE BUTTON) */}
            <View style={styles.controlsBar}>
              <TouchableOpacity
                style={styles.perPagePill}
                onPress={() => setPerPageModal({ visible: true, target: 'gender' })}
              >
                <Text style={styles.perPagePillText}>{genderPerPage}</Text>
                <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.perPageLabel}>records per page</Text>
              <View style={{ flex: 1 }} />

              <View style={styles.actionIconsRow}>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                  onPress={() => handlePrintPDF('Gender Wise Employees', filteredGender, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="document-text" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                  onPress={() => handleExportCSV(filteredGender, 'Gender_Wise_Employees')}
                >
                  <Ionicons name="grid" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                  onPress={() => handlePrintPDF('Gender Wise Employees', filteredGender, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="print" size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Input */}
            <View style={styles.tableSearchWrap}>
              <Ionicons name="search" size={14} color="#94A3B8" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.tableSearchInput}
                placeholder="Search gender employees by name, username..."
                placeholderTextColor="#94A3B8"
                value={genderSearch}
                onChangeText={setGenderSearch}
              />
              {genderSearch ? (
                <TouchableOpacity onPress={() => setGenderSearch('')}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Content Cards */}
            {genderLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color="#6366F1" />
                <Text style={styles.loadingText}>Loading Gender Wise Employees...</Text>
              </View>
            ) : filteredGender.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No data available in table</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredGender.map((row, idx) => {
                  const isMale = (row.gender || '').toLowerCase() === 'male';
                  const badgeBg = isMale ? '#EFF6FF' : '#FDF2F8';
                  const badgeBorder = isMale ? '#BFDBFE' : '#FBCFE8';
                  const badgeColor = isMale ? '#1D4ED8' : '#DB2777';
                  return (
                    <View key={row.id || idx} style={styles.recordCard}>
                      <View style={styles.cardTopRow}>
                        <View style={styles.indexBadge}>
                          <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                        </View>
                        <View style={{ flex: 1, marginHorizontal: 8 }}>
                          <Text style={styles.cardTitle}>{row.name}</Text>
                          <Text style={styles.cardSubtitle}>Username: {row.username || '—'}</Text>
                        </View>
                        <View style={[styles.purplePill, { backgroundColor: badgeBg, borderColor: badgeBorder }]}>
                          <Text style={[styles.purplePillText, { color: badgeColor, fontWeight: '700' }]}>
                            {row.gender || '—'}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.cardDetailsBox}>
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>College:</Text>
                          <Text style={styles.cardDetailVal}>{row.college_name || '—'}</Text>
                        </View>
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Department:</Text>
                          <Text style={styles.cardDetailVal}>{row.department || '—'}</Text>
                        </View>
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Designation:</Text>
                          <Text style={styles.cardDetailVal}>{row.designation || '—'}</Text>
                        </View>
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Email:</Text>
                          <Text style={[styles.cardDetailVal, { color: '#4F46E5' }]}>{row.email || '—'}</Text>
                        </View>
                      </View>

                      <View style={styles.cardActionsRow}>
                        <TouchableOpacity
                          style={styles.viewProfileFullBtn}
                          onPress={() => handleOpenEmployeeProfile(row)}
                        >
                          <Ionicons name="eye-outline" size={15} color="#0284C7" style={{ marginRight: 6 }} />
                          <Text style={styles.viewProfileFullBtnText}>View Employee Profile</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* ============================================================== */}
        {/* TAB 13: RESIGNATION REPORT (Screenshot 4) */}
        {/* ============================================================== */}
        {activeTab === 'resignation' && (
          <View style={styles.tabContainer}>
            {/* Filter Card */}
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <Text style={styles.bannerTitleText}>Resignation Report</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>College/Institute/University *</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'resig_college',
                      title: 'Select College',
                      options: COLLEGES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{resigCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Resignation Date</Text>
                <TextInput
                  style={[styles.dropdownBtn, { color: '#FFFFFF', paddingHorizontal: 12 }]}
                  placeholder="Select Date (e.g. 2026-11-28)"
                  placeholderTextColor="#DDD6FE"
                  value={resigDate}
                  onChangeText={setResigDate}
                />

                <TouchableOpacity
                  style={[styles.purpleSearchBtn, { marginTop: 14 }]}
                  activeOpacity={0.85}
                  onPress={() => loadResigData(true)}
                >
                  <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.purpleSearchBtnText}>Search</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Action Bar (NO EYE BUTTON) */}
            <View style={styles.controlsBar}>
              <TouchableOpacity
                style={styles.perPagePill}
                onPress={() => setPerPageModal({ visible: true, target: 'resig' })}
              >
                <Text style={styles.perPagePillText}>{resigPerPage}</Text>
                <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.perPageLabel}>records per page</Text>
              <View style={{ flex: 1 }} />

              <View style={styles.actionIconsRow}>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                  onPress={() => handlePrintPDF('Resignation Report', filteredResig, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="document-text" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                  onPress={() => handleExportCSV(filteredResig, 'Resignation_Report')}
                >
                  <Ionicons name="grid" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                  onPress={() => handlePrintPDF('Resignation Report', filteredResig, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="print" size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Input */}
            <View style={styles.tableSearchWrap}>
              <Ionicons name="search" size={14} color="#94A3B8" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.tableSearchInput}
                placeholder="Search resignation records..."
                placeholderTextColor="#94A3B8"
                value={resigSearch}
                onChangeText={setResigSearch}
              />
              {resigSearch ? (
                <TouchableOpacity onPress={() => setResigSearch('')}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Content Cards */}
            {resigLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color="#6366F1" />
                <Text style={styles.loadingText}>Loading Resignation Reports...</Text>
              </View>
            ) : filteredResig.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No data available in table</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredResig.map((row, idx) => {
                  const isApproved = (row.status || '').toLowerCase() === 'approved';
                  return (
                    <View key={row.id || idx} style={styles.recordCard}>
                      <View style={styles.cardTopRow}>
                        <View style={styles.indexBadge}>
                          <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                        </View>
                        <View style={{ flex: 1, marginHorizontal: 8 }}>
                          <Text style={styles.cardTitle}>{row.name || row.employee_name}</Text>
                          <Text style={styles.cardSubtitle}>Dept: {row.department || '—'}</Text>
                        </View>
                        <View
                          style={[
                            styles.purplePill,
                            {
                              backgroundColor: isApproved ? '#ECFDF5' : '#FFFBEB',
                              borderColor: isApproved ? '#A7F3D0' : '#FDE68A',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.purplePillText,
                              { color: isApproved ? '#059669' : '#D97706', fontWeight: '700' },
                            ]}
                          >
                            {row.status || 'Pending'}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.cardDetailsBox}>
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Campus:</Text>
                          <Text style={styles.cardDetailVal}>{row.college_name || '—'}</Text>
                        </View>
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Resignation Date:</Text>
                          <Text style={[styles.cardDetailVal, { fontWeight: '700', color: '#EF4444' }]}>
                            {row.resignation_date || '—'}
                          </Text>
                        </View>
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Notice Date:</Text>
                          <Text style={styles.cardDetailVal}>{row.notice_date || '—'}</Text>
                        </View>
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>HOD Status:</Text>
                          <Text
                            style={[
                              styles.cardDetailVal,
                              {
                                fontWeight: '700',
                                color: (row.hod_status || '').toLowerCase() === 'approved' ? '#059669' : '#D97706',
                              },
                            ]}
                          >
                            {row.hod_status || 'Pending'} {row.hod_approved_date ? `(${row.hod_approved_date})` : ''}
                          </Text>
                        </View>
                        {row.hod_comment ? (
                          <View style={styles.cardDetailRow}>
                            <Text style={styles.cardDetailKey}>HOD Comment:</Text>
                            <Text style={[styles.cardDetailVal, { fontStyle: 'italic' }]}>{row.hod_comment}</Text>
                          </View>
                        ) : null}
                      </View>

                      <View style={styles.cardActionsRow}>
                        <TouchableOpacity
                          style={[styles.miniActionBtn, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0', flex: 1 }]}
                          onPress={() => Alert.alert('Resignation Letter', `File: ${row.uploaded_file || 'Attached in dossier'}`)}
                        >
                          <Ionicons name="document-text-outline" size={14} color="#059669" />
                          <Text style={[styles.miniActionText, { color: '#059669' }]}>View Letter</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.miniActionBtn, { backgroundColor: '#F0F9FF', borderColor: '#BAE6FD', flex: 1 }]}
                          onPress={() => handleOpenEmployeeProfile(row)}
                        >
                          <Ionicons name="person-outline" size={14} color="#0284C7" />
                          <Text style={[styles.miniActionText, { color: '#0284C7' }]}>View Profile</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* ============================================================== */}
        {/* TAB 14: EMPLOYEE SERVICE BOOK (Screenshot 5) */}
        {/* ============================================================== */}
        {activeTab === 'service_book' && (
          <View style={styles.tabContainer}>
            {/* Filter Card */}
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <Text style={styles.bannerTitleText}>Filter Employee Service Book</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>COLLEGE/INSTITUTE/UNIVERSITY</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'sb_college',
                      title: 'Select College',
                      options: COLLEGES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{sbCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>DEPARTMENT</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'sb_dept',
                      title: 'Select Department',
                      options: DEPARTMENTS_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{sbDept}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>DESIGNATION</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'sb_desig',
                      title: 'Select Designation',
                      options: DESIGNATIONS_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{sbDesig}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.purpleSearchBtn, { marginTop: 14 }]}
                  activeOpacity={0.85}
                  onPress={() => loadSbData(true)}
                >
                  <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.purpleSearchBtnText}>Search</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Results Navy Banner */}
            <View style={styles.navyBanner}>
              <Text style={styles.bannerTitleText}>Employee Service Book Info</Text>
            </View>

            {/* Action Bar (NO EYE BUTTON) */}
            <View style={styles.controlsBar}>
              <TouchableOpacity
                style={styles.perPagePill}
                onPress={() => setPerPageModal({ visible: true, target: 'sb' })}
              >
                <Text style={styles.perPagePillText}>{sbPerPage}</Text>
                <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.perPageLabel}>records per page</Text>
              <View style={{ flex: 1 }} />

              <View style={styles.actionIconsRow}>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                  onPress={() => handlePrintPDF('Employee Service Book', filteredSb, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="document-text" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                  onPress={() => handleExportCSV(filteredSb, 'Employee_Service_Book')}
                >
                  <Ionicons name="grid" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                  onPress={() => handlePrintPDF('Employee Service Book', filteredSb, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="print" size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Input */}
            <View style={styles.tableSearchWrap}>
              <Ionicons name="search" size={14} color="#94A3B8" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.tableSearchInput}
                placeholder="Search service books by name, staff code..."
                placeholderTextColor="#94A3B8"
                value={sbSearch}
                onChangeText={setSbSearch}
              />
              {sbSearch ? (
                <TouchableOpacity onPress={() => setSbSearch('')}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Content Cards */}
            {sbLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color="#6366F1" />
                <Text style={styles.loadingText}>Loading Employee Service Books...</Text>
              </View>
            ) : filteredSb.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No service book records found</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredSb.map((row, idx) => (
                  <View key={row.id || idx} style={styles.recordCard}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.indexBadge}>
                        <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.cardTitle}>{row.name}</Text>
                        <Text style={styles.cardSubtitle}>Staff Code: {row.staff_id || '—'}</Text>
                      </View>
                      <View style={[styles.purplePill, { backgroundColor: '#EDE9FE', borderColor: '#C4B5FD' }]}>
                        <Text style={[styles.purplePillText, { color: '#6D28D9' }]}>{row.designation || 'Staff'}</Text>
                      </View>
                    </View>

                    <View style={styles.cardDetailsBox}>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Campus:</Text>
                        <Text style={styles.cardDetailVal}>{row.college_name || '—'}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Department:</Text>
                        <Text style={styles.cardDetailVal}>{row.department || '—'}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Service Status:</Text>
                        <Text style={[styles.cardDetailVal, { color: '#059669', fontWeight: '700' }]}>
                          {row.service_status || 'In Active Service'}
                        </Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Total Service:</Text>
                        <Text style={[styles.cardDetailVal, { fontWeight: '700' }]}>{row.total_service || '12 Yrs 6 Mos'}</Text>
                      </View>
                    </View>

                    {/* Quick Dossier Documents Pills */}
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                      <TouchableOpacity
                        style={[styles.miniActionBtn, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}
                        onPress={() => Alert.alert('Service Book - Bio Data', `Employee: ${row.name}\nUID: ${row.staff_id}`)}
                      >
                        <Ionicons name="document-text-outline" size={13} color="#2563EB" />
                        <Text style={[styles.miniActionText, { color: '#2563EB', fontSize: 11 }]}>Bio Data</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.miniActionBtn, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}
                        onPress={() => Alert.alert('Service Book - Family Details', `Family records of ${row.name}`)}
                      >
                        <Ionicons name="people-outline" size={13} color="#059669" />
                        <Text style={[styles.miniActionText, { color: '#059669', fontSize: 11 }]}>Family</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.miniActionBtn, { backgroundColor: '#FAF5FF', borderColor: '#E9D5FF' }]}
                        onPress={() => Alert.alert('Service Book - Nominee Details', `Nominee dossier of ${row.name}`)}
                      >
                        <Ionicons name="shield-checkmark-outline" size={13} color="#7C3AED" />
                        <Text style={[styles.miniActionText, { color: '#7C3AED', fontSize: 11 }]}>Nominee</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.miniActionBtn, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}
                        onPress={() => Alert.alert('Service Book - DCRG Form', `DCRG Gratuity records of ${row.name}`)}
                      >
                        <Ionicons name="newspaper-outline" size={13} color="#D97706" />
                        <Text style={[styles.miniActionText, { color: '#D97706', fontSize: 11 }]}>DCRG Form</Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.cardActionsRow}>
                      <TouchableOpacity
                        style={styles.viewProfileFullBtn}
                        onPress={() => handleOpenEmployeeProfile(row)}
                      >
                        <Ionicons name="book-outline" size={15} color="#0284C7" style={{ marginRight: 6 }} />
                        <Text style={styles.viewProfileFullBtnText}>Open Full Service Book</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* ============================================================== */}
        {/* TAB 15: SUB CATEGORY WISE EMPLOYEES (Screenshot 6) */}
        {/* ============================================================== */}
        {activeTab === 'sub_category_wise' && (
          <View style={styles.tabContainer}>
            {/* Filter Card */}
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <Text style={styles.bannerTitleText}>Filter Sub Category Wise Employees</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>College/Institute/University</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'subcat_college',
                      title: 'Select College',
                      options: COLLEGES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{subCatCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Sub Category *</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'subcat_val',
                      title: 'Select Sub Category',
                      options: SUB_CATEGORIES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{subCatVal}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.purpleSearchBtn, { marginTop: 14 }]}
                  activeOpacity={0.85}
                  onPress={() => loadSubCatData(true)}
                >
                  <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.purpleSearchBtnText}>Search</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Results Navy Banner */}
            <View style={styles.navyBanner}>
              <Text style={styles.bannerTitleText}>Sub Category Wise Employees Info</Text>
            </View>

            {/* Action Bar (NO EYE BUTTON) */}
            <View style={styles.controlsBar}>
              <TouchableOpacity
                style={styles.perPagePill}
                onPress={() => setPerPageModal({ visible: true, target: 'subcat' })}
              >
                <Text style={styles.perPagePillText}>{subCatPerPage}</Text>
                <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.perPageLabel}>records per page</Text>
              <View style={{ flex: 1 }} />

              <View style={styles.actionIconsRow}>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                  onPress={() => handlePrintPDF('Sub Category Wise Employees', filteredSubCat, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="document-text" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                  onPress={() => handleExportCSV(filteredSubCat, 'Sub_Category_Wise_Employees')}
                >
                  <Ionicons name="grid" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                  onPress={() => handlePrintPDF('Sub Category Wise Employees', filteredSubCat, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="print" size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Input */}
            <View style={styles.tableSearchWrap}>
              <Ionicons name="search" size={14} color="#94A3B8" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.tableSearchInput}
                placeholder="Search sub category employees..."
                placeholderTextColor="#94A3B8"
                value={subCatSearch}
                onChangeText={setSubCatSearch}
              />
              {subCatSearch ? (
                <TouchableOpacity onPress={() => setSubCatSearch('')}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Content Cards */}
            {subCatLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color="#6366F1" />
                <Text style={styles.loadingText}>Loading Sub Category Wise Employees...</Text>
              </View>
            ) : filteredSubCat.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No data available in table</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredSubCat.map((row, idx) => (
                  <View key={row.id || idx} style={styles.recordCard}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.indexBadge}>
                        <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.cardTitle}>{row.name}</Text>
                        <Text style={styles.cardSubtitle}>Username: {row.username || '—'}</Text>
                      </View>
                      <View style={[styles.purplePill, { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }]}>
                        <Text style={[styles.purplePillText, { color: '#B45309', fontWeight: '700' }]}>
                          {row.sub_category_name || 'Sub Category'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardDetailsBox}>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Campus:</Text>
                        <Text style={styles.cardDetailVal}>{row.college_name || '—'}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Department:</Text>
                        <Text style={styles.cardDetailVal}>{row.department || '—'}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Designation:</Text>
                        <Text style={styles.cardDetailVal}>{row.designation || '—'}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Email:</Text>
                        <Text style={[styles.cardDetailVal, { color: '#4F46E5' }]}>{row.email || '—'}</Text>
                      </View>
                    </View>

                    <View style={styles.cardActionsRow}>
                      {row.sub_category_file ? (
                        <TouchableOpacity
                          style={[styles.miniActionBtn, { backgroundColor: '#F3E8FF', borderColor: '#D8B4FE', flex: 1 }]}
                          onPress={() => Alert.alert('Sub Category File', `File: ${row.sub_category_file}\nCategory: ${row.sub_category_name}`)}
                        >
                          <Ionicons name="document-attach-outline" size={14} color="#7C3AED" />
                          <Text style={[styles.miniActionText, { color: '#7C3AED' }]}>View Document</Text>
                        </TouchableOpacity>
                      ) : null}
                      <TouchableOpacity
                        style={styles.viewProfileFullBtn}
                        onPress={() => handleOpenEmployeeProfile(row)}
                      >
                        <Ionicons name="eye-outline" size={15} color="#0284C7" style={{ marginRight: 6 }} />
                        <Text style={styles.viewProfileFullBtnText}>View Employee Profile</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

          {/* ============================================================== */}
        {/* TAB 16: TRAINING REPORT (Screenshot 1) */}
        {/* ============================================================== */}
        {activeTab === 'training' && (
          <View style={styles.tabContainer}>
            {/* Filter Card */}
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <Text style={styles.bannerTitleText}>Training Report</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>College/Institute/University *</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'training_college',
                      title: 'Select College',
                      options: COLLEGES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{trainingCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Start Date</Text>
                <TextInput
                  style={[styles.dropdownBtn, { color: '#FFFFFF', paddingHorizontal: 12 }]}
                  placeholder="Select Date (e.g. 2026-08-10)"
                  placeholderTextColor="#DDD6FE"
                  value={trainingStartDate}
                  onChangeText={setTrainingStartDate}
                />

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>End Date</Text>
                <TextInput
                  style={[styles.dropdownBtn, { color: '#FFFFFF', paddingHorizontal: 12 }]}
                  placeholder="Select Date (e.g. 2026-08-24)"
                  placeholderTextColor="#DDD6FE"
                  value={trainingEndDate}
                  onChangeText={setTrainingEndDate}
                />

                <TouchableOpacity
                  style={[styles.purpleSearchBtn, { marginTop: 14 }]}
                  activeOpacity={0.85}
                  onPress={() => loadTrainingData(true)}
                >
                  <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.purpleSearchBtnText}>Search</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Action Bar (NO EYE BUTTON) */}
            <View style={styles.controlsBar}>
              <TouchableOpacity
                style={styles.perPagePill}
                onPress={() => setPerPageModal({ visible: true, target: 'training' })}
              >
                <Text style={styles.perPagePillText}>{trainingPerPage}</Text>
                <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.perPageLabel}>records per page</Text>
              <View style={{ flex: 1 }} />

              <View style={styles.actionIconsRow}>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                  onPress={() => handlePrintPDF('Training Report', filteredTraining, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="document-text" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                  onPress={() => handleExportCSV(filteredTraining, 'Training_Report')}
                >
                  <Ionicons name="grid" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                  onPress={() => handlePrintPDF('Training Report', filteredTraining, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="print" size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Input */}
            <View style={styles.tableSearchWrap}>
              <Ionicons name="search" size={14} color="#94A3B8" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.tableSearchInput}
                placeholder="Search training programs, employee, agency..."
                placeholderTextColor="#94A3B8"
                value={trainingSearch}
                onChangeText={setTrainingSearch}
              />
              {trainingSearch ? (
                <TouchableOpacity onPress={() => setTrainingSearch('')}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Content Cards */}
            {trainingLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color="#6366F1" />
                <Text style={styles.loadingText}>Loading Training Reports...</Text>
              </View>
            ) : filteredTraining.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No training records available</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredTraining.map((row, idx) => (
                  <View key={row.id || idx} style={styles.recordCard}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.indexBadge}>
                        <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.cardTitle}>{row.name || row.employee_name}</Text>
                        <Text style={styles.cardSubtitle}>Dept: {row.department || '—'}</Text>
                      </View>
                      <View style={[styles.purplePill, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}>
                        <Text style={[styles.purplePillText, { color: '#1D4ED8', fontWeight: '700' }]}>
                          {row.type_of_training || 'Training'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardDetailsBox}>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Campus:</Text>
                        <Text style={styles.cardDetailVal}>{row.college_name || '—'}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Designation:</Text>
                        <Text style={styles.cardDetailVal}>{row.designation || '—'}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Program:</Text>
                        <Text style={[styles.cardDetailVal, { fontWeight: '700', color: '#0F172A' }]}>
                          {row.name_of_the_traning_program || '—'}
                        </Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Mode & Venue:</Text>
                        <Text style={styles.cardDetailVal}>
                          {row.mode_of_traning || 'Offline'} • {row.venue_if_offline || 'Campus'}
                        </Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Organizing Agency:</Text>
                        <Text style={[styles.cardDetailVal, { color: '#4F46E5', fontWeight: '600' }]}>
                          {row.organizing_institution_agency || '—'}
                        </Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Duration:</Text>
                        <Text style={[styles.cardDetailVal, { color: '#059669', fontWeight: '700' }]}>
                          {row.start_date || '—'} to {row.end_date || '—'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardActionsRow}>
                      {row.certificate_file ? (
                        <TouchableOpacity
                          style={[styles.miniActionBtn, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0', flex: 1 }]}
                          onPress={() => Alert.alert('Training Certificate', `Program: ${row.name_of_the_traning_program}\nCertificate File: ${row.certificate_file}`)}
                        >
                          <Ionicons name="ribbon-outline" size={14} color="#059669" />
                          <Text style={[styles.miniActionText, { color: '#059669' }]}>View Certificate</Text>
                        </TouchableOpacity>
                      ) : null}
                      <TouchableOpacity
                        style={styles.viewProfileFullBtn}
                        onPress={() => handleOpenEmployeeProfile(row)}
                      >
                        <Ionicons name="eye-outline" size={15} color="#0284C7" style={{ marginRight: 6 }} />
                        <Text style={styles.viewProfileFullBtnText}>View Employee Profile</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* ============================================================== */}
        {/* TAB 17: TERMINATION REPORT (Screenshot 2) */}
        {/* ============================================================== */}
        {activeTab === 'termination' && (
          <View style={styles.tabContainer}>
            {/* Filter Card */}
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <Text style={styles.bannerTitleText}>Termination Report</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>College/Institute/University *</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'term_college',
                      title: 'Select College',
                      options: COLLEGES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{termCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Termination Date</Text>
                <TextInput
                  style={[styles.dropdownBtn, { color: '#FFFFFF', paddingHorizontal: 12 }]}
                  placeholder="Select Date (e.g. 2026-10-31)"
                  placeholderTextColor="#DDD6FE"
                  value={termDate}
                  onChangeText={setTermDate}
                />

                <TouchableOpacity
                  style={[styles.purpleSearchBtn, { marginTop: 14 }]}
                  activeOpacity={0.85}
                  onPress={() => loadTerminationData(true)}
                >
                  <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.purpleSearchBtnText}>Search</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Action Bar (NO EYE BUTTON) */}
            <View style={styles.controlsBar}>
              <TouchableOpacity
                style={styles.perPagePill}
                onPress={() => setPerPageModal({ visible: true, target: 'term' })}
              >
                <Text style={styles.perPagePillText}>{termPerPage}</Text>
                <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.perPageLabel}>records per page</Text>
              <View style={{ flex: 1 }} />

              <View style={styles.actionIconsRow}>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                  onPress={() => handlePrintPDF('Termination Report', filteredTerm, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="document-text" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                  onPress={() => handleExportCSV(filteredTerm, 'Termination_Report')}
                >
                  <Ionicons name="grid" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                  onPress={() => handlePrintPDF('Termination Report', filteredTerm, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="print" size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Input */}
            <View style={styles.tableSearchWrap}>
              <Ionicons name="search" size={14} color="#94A3B8" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.tableSearchInput}
                placeholder="Search termination records..."
                placeholderTextColor="#94A3B8"
                value={termSearch}
                onChangeText={setTermSearch}
              />
              {termSearch ? (
                <TouchableOpacity onPress={() => setTermSearch('')}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Content Cards */}
            {termLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color="#6366F1" />
                <Text style={styles.loadingText}>Loading Termination Reports...</Text>
              </View>
            ) : filteredTerm.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No data available in table</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredTerm.map((row, idx) => (
                  <View key={row.id || idx} style={styles.recordCard}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.indexBadge}>
                        <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.cardTitle}>{row.name || row.employee_name}</Text>
                        <Text style={styles.cardSubtitle}>Dept: {row.department || '—'}</Text>
                      </View>
                      <View style={[styles.purplePill, { backgroundColor: '#FEE2E2', borderColor: '#FECACA' }]}>
                        <Text style={[styles.purplePillText, { color: '#DC2626', fontWeight: '700' }]}>
                          {row.termination_type || 'Termination'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardDetailsBox}>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Campus:</Text>
                        <Text style={styles.cardDetailVal}>{row.college_name || '—'}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Termination Date:</Text>
                        <Text style={[styles.cardDetailVal, { fontWeight: '700', color: '#DC2626' }]}>
                          {row.termination_date || '—'}
                        </Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Notice Date:</Text>
                        <Text style={styles.cardDetailVal}>{row.notice_date || '—'}</Text>
                      </View>
                      {row.other_consulting_officer ? (
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Consulting Officer:</Text>
                          <Text style={[styles.cardDetailVal, { color: '#4F46E5' }]}>{row.other_consulting_officer}</Text>
                        </View>
                      ) : null}
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Description:</Text>
                        <Text style={[styles.cardDetailVal, { color: '#0F172A' }]}>{row.description || '—'}</Text>
                      </View>
                      {row.reply ? (
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Reply / Clearance:</Text>
                          <Text style={[styles.cardDetailVal, { color: '#059669', fontStyle: 'italic' }]}>{row.reply}</Text>
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.cardActionsRow}>
                      {row.uploaded_file ? (
                        <TouchableOpacity
                          style={[styles.miniActionBtn, { backgroundColor: '#FEF2F2', borderColor: '#FECACA', flex: 1 }]}
                          onPress={() => Alert.alert('Termination Order File', `File: ${row.uploaded_file}`)}
                        >
                          <Ionicons name="document-text-outline" size={14} color="#DC2626" />
                          <Text style={[styles.miniActionText, { color: '#DC2626' }]}>View Order</Text>
                        </TouchableOpacity>
                      ) : null}
                      <TouchableOpacity
                        style={styles.viewProfileFullBtn}
                        onPress={() => handleOpenEmployeeProfile(row)}
                      >
                        <Ionicons name="eye-outline" size={15} color="#0284C7" style={{ marginRight: 6 }} />
                        <Text style={styles.viewProfileFullBtnText}>View Employee Profile</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* ============================================================== */}
        {/* TAB 18: WARNING REPORT (Screenshot 3) */}
        {/* ============================================================== */}
        {activeTab === 'warning' && (
          <View style={styles.tabContainer}>
            {/* Filter Card */}
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <Text style={styles.bannerTitleText}>Warning Report</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>College/Institute/University *</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'warn_college',
                      title: 'Select College',
                      options: COLLEGES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{warnCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Warning Date</Text>
                <TextInput
                  style={[styles.dropdownBtn, { color: '#FFFFFF', paddingHorizontal: 12 }]}
                  placeholder="Select Date (e.g. 2026-10-15)"
                  placeholderTextColor="#DDD6FE"
                  value={warnDate}
                  onChangeText={setWarnDate}
                />

                <TouchableOpacity
                  style={[styles.purpleSearchBtn, { marginTop: 14 }]}
                  activeOpacity={0.85}
                  onPress={() => loadWarningData(true)}
                >
                  <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.purpleSearchBtnText}>Search</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Action Bar (NO EYE BUTTON) */}
            <View style={styles.controlsBar}>
              <TouchableOpacity
                style={styles.perPagePill}
                onPress={() => setPerPageModal({ visible: true, target: 'warn' })}
              >
                <Text style={styles.perPagePillText}>{warnPerPage}</Text>
                <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.perPageLabel}>records per page</Text>
              <View style={{ flex: 1 }} />

              <View style={styles.actionIconsRow}>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                  onPress={() => handlePrintPDF('Warning Report', filteredWarn, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="document-text" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                  onPress={() => handleExportCSV(filteredWarn, 'Warning_Report')}
                >
                  <Ionicons name="grid" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                  onPress={() => handlePrintPDF('Warning Report', filteredWarn, [{ label: 'Name', key: 'name' }, { label: 'College', key: 'college_name' }, { label: 'Department', key: 'department' }, { label: 'Designation', key: 'designation' }])}
                >
                  <Ionicons name="print" size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Input */}
            <View style={styles.tableSearchWrap}>
              <Ionicons name="search" size={14} color="#94A3B8" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.tableSearchInput}
                placeholder="Search warning records, subjects..."
                placeholderTextColor="#94A3B8"
                value={warnSearch}
                onChangeText={setWarnSearch}
              />
              {warnSearch ? (
                <TouchableOpacity onPress={() => setWarnSearch('')}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Content Cards */}
            {warnLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color="#6366F1" />
                <Text style={styles.loadingText}>Loading Warning Reports...</Text>
              </View>
            ) : filteredWarn.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No data available in table</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredWarn.map((row, idx) => (
                  <View key={row.id || idx} style={styles.recordCard}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.indexBadge}>
                        <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.cardTitle}>{row.name || row.employee_name}</Text>
                        <Text style={styles.cardSubtitle}>Dept: {row.department || '—'}</Text>
                      </View>
                      <View style={[styles.purplePill, { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }]}>
                        <Text style={[styles.purplePillText, { color: '#B45309', fontWeight: '700' }]}>
                          {row.warning_type || 'Warning'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardDetailsBox}>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Campus:</Text>
                        <Text style={styles.cardDetailVal}>{row.college_name || '—'}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Subject:</Text>
                        <Text style={[styles.cardDetailVal, { fontWeight: '700', color: '#0F172A' }]}>
                          {row.subject || '—'}
                        </Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Warning Date:</Text>
                        <Text style={[styles.cardDetailVal, { fontWeight: '700', color: '#D97706' }]}>
                          {row.warning_date || '—'}
                        </Text>
                      </View>
                      {row.other_consulting_officer ? (
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Consulting Officer:</Text>
                          <Text style={[styles.cardDetailVal, { color: '#4F46E5' }]}>{row.other_consulting_officer}</Text>
                        </View>
                      ) : null}
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Description:</Text>
                        <Text style={[styles.cardDetailVal, { color: '#475569' }]}>{row.description || '—'}</Text>
                      </View>
                      {row.reply ? (
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Reply / Status:</Text>
                          <Text style={[styles.cardDetailVal, { color: '#059669', fontStyle: 'italic' }]}>{row.reply}</Text>
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.cardActionsRow}>
                      {row.uploaded_file ? (
                        <TouchableOpacity
                          style={[styles.miniActionBtn, { backgroundColor: '#FEF3C7', borderColor: '#FDE68A', flex: 1 }]}
                          onPress={() => Alert.alert('Warning Notice File', `File: ${row.uploaded_file}\nSubject: ${row.subject}`)}
                        >
                          <Ionicons name="warning-outline" size={14} color="#D97706" />
                          <Text style={[styles.miniActionText, { color: '#D97706' }]}>View Memo</Text>
                        </TouchableOpacity>
                      ) : null}
                      <TouchableOpacity
                        style={styles.viewProfileFullBtn}
                        onPress={() => handleOpenEmployeeProfile(row)}
                      >
                        <Ionicons name="eye-outline" size={15} color="#0284C7" style={{ marginRight: 6 }} />
                        <Text style={styles.viewProfileFullBtnText}>View Employee Profile</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Universal Selection Picker Modal */}
      <Modal visible={pickerModal.visible} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setPickerModal({ visible: false, type: '', title: '', options: [] })}
        >
          <View style={styles.pickerModalCard}>
            <Text style={styles.pickerTitle}>{pickerModal.title}</Text>
            <ScrollView style={styles.pickerList}>
              {pickerModal.options.map((opt, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.pickerItem}
                  onPress={() => {
                    const t = pickerModal.type;
                    if (t === 'award_college') setAwardCollege(opt);
                    else if (t === 'acp_college') setAcpCollege(opt);
                    else if (t === 'acp_dept') setAcpDept(opt);
                    else if (t === 'cat_college') setCatCollege(opt);
                    else if (t === 'cat_category') setCatCategory(opt);
                    else if (t === 'empwise_college') setEmpWiseCollege(opt);
                    else if (t === 'empwise_cat') setEmpWiseCategory(opt);
                    else if (t === 'empwise_nature') setEmpWiseNature(opt);
                    else if (t === 'empdet_college') setEmpDetCollege(opt);
                    else if (t === 'empdet_dept') setEmpDetDept(opt);
                    else if (t === 'empdet_desig') setEmpDetDesig(opt);
                    else if (t === 'hod_college') setHodCollege(opt);
                    else if (t === 'hod_dept') setHodDept(opt);
                    else if (t === 'hod_emp') setHodEmployee(opt);
                    else if (t === 'bank_college') setBankCollege(opt);
                    else if (t === 'bank_dept') setBankDept(opt);
                    else if (t === 'bank_emp') setBankEmployee(opt);
                    else if (t === 'nom_college') setNomCollege(opt);
                    else if (t === 'nom_dept') setNomDept(opt);
                    else if (t === 'nom_desig') setNomDesig(opt);
                    else if (t === 'nom_emp') setNomEmployee(opt);
                    else if (t === 'celeb_event') setCelebEvent(opt);
                    else if (t === 'celeb_period') setCelebPeriod(opt);
                    else if (t === 'celeb_college') setCelebCollege(opt);
                    else if (t === 'celeb_dept') setCelebDept(opt);
                    else if (t === 'celeb_desig') setCelebDesig(opt);
                    else if (t === 'celeb_status') setCelebStatus(opt);
                    else if (t === 'doc_college') setDocCollege(opt);
                    else if (t === 'doc_dept') setDocDept(opt);
                    else if (t === 'doc_desig') setDocDesig(opt);
                    else if (t === 'doc_type') setDocType(opt);
                    else if (t === 'qual_college') setQualCollege(opt);
                    else if (t === 'qual_dept') setQualDept(opt);
                    else if (t === 'qual_desig') setQualDesig(opt);
                    else if (t === 'gender_college') setGenderCollege(opt);
                    else if (t === 'gender_val') setGenderVal(opt);
                    else if (t === 'resig_college') setResigCollege(opt);
                    else if (t === 'sb_college') setSbCollege(opt);
                    else if (t === 'sb_dept') setSbDept(opt);
                    else if (t === 'sb_desig') setSbDesig(opt);
                    else if (t === 'subcat_college') setSubCatCollege(opt);
                    else if (t === 'subcat_val') setSubCatVal(opt);
                    else if (t === 'training_college') setTrainingCollege(opt);
                    else if (t === 'term_college') setTermCollege(opt);
                    else if (t === 'warn_college') setWarnCollege(opt);
                    setPickerModal({ visible: false, type: '', title: '', options: [] });
                  }}
                >
                  <Text style={styles.pickerItemText}>{opt}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Per Page Modal */}
      <Modal visible={perPageModal.visible} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setPerPageModal({ visible: false, target: '' })}
        >
          <View style={styles.pickerModalCard}>
            <Text style={styles.pickerTitle}>Records Per Page</Text>
            {[5, 10, 25, 50].map((n) => (
              <TouchableOpacity
                key={n}
                style={styles.pickerItem}
                onPress={() => {
                  const tgt = perPageModal.target;
                  if (tgt === 'award') setAwardPerPage(n);
                  else if (tgt === 'acp') setAcpPerPage(n);
                  else if (tgt === 'cat') setCatPerPage(n);
                  else if (tgt === 'empwise') setEmpWisePerPage(n);
                  else if (tgt === 'empdet') setEmpDetPerPage(n);
                  else if (tgt === 'hod') setHodPerPage(n);
                  else if (tgt === 'bank') setBankPerPage(n);
                  else if (tgt === 'celebration') setCelebPerPage(n);
                  else if (tgt === 'doc') setDocPerPage(n);
                  else if (tgt === 'qual') setQualPerPage(n);
                  else if (tgt === 'gender') setGenderPerPage(n);
                  else if (tgt === 'resig') setResigPerPage(n);
                  else if (tgt === 'sb') setSbPerPage(n);
                  else if (tgt === 'subcat') setSubCatPerPage(n);
                  else if (tgt === 'training') setTrainingPerPage(n);
                  else if (tgt === 'term') setTermPerPage(n);
                  else if (tgt === 'warn') setWarnPerPage(n);
                  setPerPageModal({ visible: false, target: '' });
                }}
              >
                <Text style={styles.pickerItemText}>{n} records per page</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  topHeader: {
    backgroundColor: '#0F172A',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  backBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#1E293B',
    marginRight: 12,
  },
  headerTitleWrap: {
    flex: 1,
  },
  headerTitleText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  headerSubtitleText: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 1,
  },
  headerActionBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#1E293B',
  },

  /* Tabs Bar */
  tabsBarWrapper: {
    backgroundColor: '#0F172A',
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  tabsScrollContent: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#1E293B',
  },
  tabPillActive: {
    backgroundColor: '#6366F1',
  },
  tabPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  tabPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  /* Main Container */
  mainScrollView: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  tabContainer: {
    padding: 12,
  },
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 12,
  },
  purpleBanner: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  navyBanner: {
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  bannerTitleText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bannerSubtitleText: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 2,
  },
  bannerIconSquare: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0284C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  filterTagPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cardBody: {
    padding: 14,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 6,
  },
  stepFieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6366F1',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  dropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#7C3AED',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
  },
  dropdownBtnText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  purpleSearchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6366F1',
    paddingVertical: 10,
    borderRadius: 8,
  },
  purpleSearchBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  refreshCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Controls Bar & Actions */
  controlsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  perPagePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#7C3AED',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    gap: 4,
  },
  perPagePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  perPageLabel: {
    fontSize: 12,
    color: '#334155',
    marginLeft: 6,
    fontWeight: '500',
  },
  actionIconsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionCircleBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  tableSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 12,
  },
  tableSearchInput: {
    flex: 1,
    fontSize: 12,
    color: '#1E293B',
    padding: 0,
  },

  /* Record Cards & Components */
  cardsContainer: {
    gap: 10,
  },
  recordCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  indexBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  indexBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#4F46E5',
  },
  staffIdBadge: {
    backgroundColor: '#EDE9FE',
    borderWidth: 1,
    borderColor: '#C4B5FD',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  staffIdBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6D28D9',
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  cardSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  purplePill: {
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  purplePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4F46E5',
  },
  cadrePill: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  cadrePillText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#475569',
  },
  genderBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  genderBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  statusPillActive: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusPillActiveText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },
  bankNamePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F2FE',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  bankNamePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0369A1',
  },
  cardDetailsBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 10,
    gap: 6,
  },
  cardDetailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  cardDetailKey: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    width: 95,
  },
  cardDetailVal: {
    fontSize: 12,
    color: '#1E293B',
    fontWeight: '500',
    flex: 1,
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginRight: 8,
    gap: 4,
  },
  statChipLabel: {
    fontSize: 10,
    color: '#1D4ED8',
    fontWeight: '600',
  },
  statChipVal: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1E40AF',
  },
  copyPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  copyPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4F46E5',
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  miniActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 5,
  },
  miniActionText: {
    fontSize: 12,
    fontWeight: '600',
  },

  /* HOD Specific */
  hodAssignedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  hodAssignedName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
  },
  hodTagPill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  hodTagPillText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#15803D',
  },
  notAssignedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    gap: 4,
  },
  notAssignedText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#DC2626',
  },
  hodContactText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },

  /* Nominee Specific */
  nomineeEmptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 10,
  },
  nomineeEmptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 6,
  },
  nomineeEmptySubtitle: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 280,
  },
  nomineeEmployeeHeaderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 10,
  },
  sectionHeaderTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
    marginTop: 4,
  },
  sharePercentBadge: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  sharePercentText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#059669',
  },

  /* Modals & Picker */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  pickerModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    width: '85%',
    maxWidth: 320,
    maxHeight: 400,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6,
  },
  pickerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 10,
  },
  pickerList: {
    maxHeight: 300,
  },
  pickerItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  pickerItemText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },

  /* Empty / Loading States */
  loadingBox: {
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    color: '#64748B',
  },
  emptyBox: {
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  toastWrap: {
    position: 'absolute',
    top: 100,
    alignSelf: 'center',
    backgroundColor: '#0F172A',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    zIndex: 999,
  },
  /* Celebration Report Specific Styles */
  statCardsRow: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 10,
  },
  statSummaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    width: 140,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 2,
  },
  statIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  statTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#475569',
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  statSub: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
    textAlign: 'center',
  },
  todayPillBadge: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  todayPillBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  thisMonthPill: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  thisMonthPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#D97706',
  },
  milestoneBadgePurple: {
    backgroundColor: '#FAF5FF',
    borderWidth: 1,
    borderColor: '#E9D5FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  milestoneBadgePurpleText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9333EA',
  },
  milestoneBadgeOrange: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FFEDD5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  milestoneBadgeOrangeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#EA580C',
  },
  milestoneBadgeRose: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FFE4E6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  milestoneBadgeRoseText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#E11D48',
  },
  viewProfileFullBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  viewProfileFullBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0284C7',
  },

  toastText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});
