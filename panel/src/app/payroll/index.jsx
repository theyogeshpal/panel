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
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { enterpriseModulesService } from '../../services/enterpriseModulesService';
import { authService } from '../../services/authService';
import { exportListToCSV } from '../../utils/csvGenerator';
import PaginationBar from '../../components/PaginationBar';
import PayslipCertificateView from '../../components/PayslipCertificateView';

// 5 Sub-Modules / Tabs matching UUHF Web Portal Screenshots
const PAYROLL_TABS = [
  { id: 'generate', label: 'Generate Salary', icon: 'calculator-outline' },
  { id: 'generate-emp', label: 'Generate (Emp Wise)', icon: 'person-outline' },
  { id: 'close', label: 'Close Generated Salary', icon: 'lock-closed-outline' },
  { id: 'submit', label: 'Submit Closed Salary', icon: 'cloud-upload-outline' },
  { id: 'history', label: 'Payslip History', icon: 'receipt-outline' },
];

const COLLEGES_OPTIONS = [
  'Select Colleges',
  'All Institute/College/University',
  'College of Forestry',
  'College of Hill Agriculture',
  'Institute of Medicinal and Aromatic Plant',
  'Institute of Food Science and Technology',
  'College of Horticulture',
  'VCSG UUHF Bharsar (Main Campus)',
];

const EMP_CATEGORIES = [
  'Select Employee Category',
  'All',
  'Teaching',
  'Non Teaching',
  'Research',
];

const NATURE_OF_EMPLOYMENT = [
  'Select Nature Of Employment',
  'All',
  'Regular / Permanent',
  'Contractual',
  'Daily Wage',
];

const EMPLOYEES_LIST = [
  'Nothing selected',
  'Dr. Ajay Kumar Joshi (Dean)',
  'Prof. Ramesh Sharma (Dean Horticulture)',
  'Dr. John Cena (Lab Analyst)',
  'Dr. Sachin Kumar (Lab Assistant)',
  'Dr. Ajaya Paliwal (Professor)',
  'Er. Saurabh Singh Rawat (IT Officer)',
  'Mr. Arpan R Rao (Assistant Professor)',
];

// Sample Salary Rows for Table (Matching exact columns in Screenshots 1, 2, 3, 4)
const SAMPLE_SALARY_ROWS = [
  {
    id: 1,
    name: 'Dr. Ajay Kumar Joshi',
    designation: 'Dean',
    basic_salary: 224100,
    da: 69000,
    gis_recovery: 400,
    pension: 0,
    h_r_a: 18000,
    cca: 600,
    nps10: 29310,
    deputation_allowance: 0,
    wa: 0,
    personal_pay: 0,
    handicapped: 0,
    other_allowance: 0,
    special_allowance_bonus: 0,
    other_pay: 0,
    nps14: 41034,
    gims: 0,
    glic: 0,
    vehicle_charge: 0,
    income_tax: 25000,
    income_tax_deduction: 0,
    gpf: 0,
    nps10_ded: 29310,
    nps14_ded: 41034,
    hr: 0,
    nct: 0,
    wc: 0,
    total_deduction: 95744,
    net_amt: 215956,
  },
  {
    id: 2,
    name: 'Prof. Ramesh Sharma',
    designation: 'Dean Horticulture',
    basic_salary: 210000,
    da: 65000,
    gis_recovery: 400,
    pension: 0,
    h_r_a: 16800,
    cca: 600,
    nps10: 27500,
    deputation_allowance: 0,
    wa: 0,
    personal_pay: 0,
    handicapped: 0,
    other_allowance: 0,
    special_allowance_bonus: 0,
    other_pay: 0,
    nps14: 38500,
    gims: 0,
    glic: 0,
    vehicle_charge: 0,
    income_tax: 22000,
    income_tax_deduction: 0,
    gpf: 0,
    nps10_ded: 27500,
    nps14_ded: 38500,
    hr: 0,
    nct: 0,
    wc: 0,
    total_deduction: 88400,
    net_amt: 204000,
  },
  {
    id: 3,
    name: 'Dr. John Cena',
    designation: 'Lab Analyst',
    basic_salary: 56100,
    da: 19074,
    gis_recovery: 200,
    pension: 0,
    h_r_a: 4500,
    cca: 300,
    nps10: 7517,
    deputation_allowance: 0,
    wa: 0,
    personal_pay: 0,
    handicapped: 0,
    other_allowance: 0,
    special_allowance_bonus: 0,
    other_pay: 0,
    nps14: 10524,
    gims: 0,
    glic: 0,
    vehicle_charge: 0,
    income_tax: 4000,
    income_tax_deduction: 0,
    gpf: 0,
    nps10_ded: 7517,
    nps14_ded: 10524,
    hr: 0,
    nct: 0,
    wc: 0,
    total_deduction: 22241,
    net_amt: 57733,
  },
];

export default function PayrollSuiteScreen() {
  const params = useLocalSearchParams();
  const isEmployee = authService.getUser()?.role_id === 2;
  const visibleTabs = isEmployee
    ? PAYROLL_TABS.filter((t) => t.id === 'history')
    : PAYROLL_TABS;
  const validTabs = isEmployee
    ? ['history']
    : ['generate', 'generate-emp', 'close', 'submit', 'history'];
  const initialTab = validTabs.includes(params.tab) ? params.tab : isEmployee ? 'history' : 'generate';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // Filters State
  const [selectedCollege, setSelectedCollege] = useState('Select Colleges');
  const [selectedCategory, setSelectedCategory] = useState('Select Employee Category');
  const [selectedNature, setSelectedNature] = useState('Select Nature Of Employment');
  const [selectedEmployee, setSelectedEmployee] = useState('Nothing selected');
  const [monthYear, setMonthYear] = useState('November-2026');
  const [historyFromMonth, setHistoryFromMonth] = useState('January-2026');
  const [historyToMonth, setHistoryToMonth] = useState('December-2026');

  // Table Data & Search
  const [salaryRows, setSalaryRows] = useState(SAMPLE_SALARY_ROWS);
  const [historyRows, setHistoryRows] = useState([]);
  const [selectedRowIds, setSelectedRowIds] = useState([]);
  const [expandedSalaryRowIds, setExpandedSalaryRowIds] = useState([]);
  const [tableSearch, setTableSearch] = useState('');
  const [recordsPerPage, setRecordsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const toggleExpandSalaryRow = (id) => {
    setExpandedSalaryRowIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Universal Dropdown Modal
  const [pickerModal, setPickerModal] = useState({ visible: false, type: '', title: '' });
  const [pickerSearch, setPickerSearch] = useState('');
  const [viewingPayslip, setViewingPayslip] = useState(null);

  const formatPayslipForView = (row) => {
    const isAjay = !row || row.payslip_number === '8876671485' || (row.employee_name && row.employee_name.includes('Ajay'));
    if (isAjay) {
      return {
        payslip_number: '8876671485',
        date: '05/08/2026',
        employee_name: 'Dr. Ajay Kumar Joshi',
        pay_scale: '67000-79000',
        designation: 'Dean',
        college: 'College of Horticulture',
        department: 'Dean Office',
        working_days: '3 / 31',
        aadhar_no: '764266784071',
        nps_no: '—',
        pan_no: 'ABLPJ4897N',
        bank_name: 'SBI',
        bank_account: '30378343514',
        employee_type: 'Teaching',
        salary_month: 'May 2026',
        payments: [
          { head: 'Basic Salary', amount: 224100 },
          { head: 'H.D.A.', amount: 540 },
          { head: 'DA', amount: 69000 },
          { head: 'Pension', amount: -109100 },
        ],
        gross_pay: '₹184540',
        deductions: [
          { head: 'Income tax', amount: 50000 },
          { head: 'Vehicle Charge', amount: 2000 },
        ],
        total_deduction: '₹52000',
        net_pay: '₹132540',
        net_pay_words: '₹ One Lakh Thirty Two Thousand Five Hundred Forty Rupees only',
        asst_section: 'Asstt. Estt. Section',
        officer_title: 'Account Officer',
        officer_college: 'College of Horticulture',
      };
    }

    const cleanName = (row.employee_name || 'Staff Member').replace(/\s*\(.*?\)/, '');
    const basicNum = row.salary_details?.basic ? parseInt(row.salary_details.basic.replace(/[^0-9]/g, '')) : 120000;
    const daNum = row.salary_details?.da ? parseInt(row.salary_details.da.replace(/[^0-9]/g, '')) : 40000;
    const grossNum = row.salary_details?.gross ? parseInt(row.salary_details.gross.replace(/[^0-9]/g, '')) : (basicNum + daNum);
    const dedNum = row.salary_details?.deductions ? parseInt(row.salary_details.deductions.replace(/[^0-9]/g, '')) : 25000;
    const netNum = row.salary_details?.net ? parseInt(row.salary_details.net.replace(/[^0-9]/g, '')) : (grossNum - dedNum);

    return {
      payslip_number: row.payslip_number || '8876671485',
      date: row.payment_date || '05/08/2026',
      employee_name: cleanName,
      pay_scale: '57700-182400',
      designation: row.employee_name?.match(/\((.*?)\)/)?.[1] || 'Assistant Professor',
      college: 'College of Forestry',
      department: 'Dean Office',
      working_days: '30 / 31',
      aadhar_no: '874599201478',
      nps_no: '—',
      pan_no: 'CPMPK7841N',
      bank_name: row.bank_account?.split(' - ')[1]?.split(' ')[0] || 'SBI',
      bank_account: row.bank_account?.split(' - ')[0] || '10293847561',
      employee_type: 'Regular',
      salary_month: row.salary_month || 'May 2026',
      payments: [
        { head: 'Basic Salary', amount: basicNum },
        { head: 'DA', amount: daNum },
        { head: 'Special Allowance', amount: Math.max(0, grossNum - basicNum - daNum) },
      ],
      gross_pay: `₹${grossNum.toLocaleString('en-IN')}`,
      deductions: [
        { head: 'Income Tax', amount: Math.round(dedNum * 0.7) },
        { head: 'Vehicle / Misc', amount: Math.round(dedNum * 0.3) },
      ],
      total_deduction: `₹${dedNum.toLocaleString('en-IN')}`,
      net_pay: `₹${netNum.toLocaleString('en-IN')}`,
      net_pay_words: `₹ ${netNum.toLocaleString('en-IN')} Rupees only`,
      asst_section: 'Asstt. Estt. Section',
      officer_title: 'Account Officer',
      officer_college: 'VCSG UUHF Bharsar',
    };
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (params.tab && validTabs.includes(params.tab)) {
      setActiveTab(params.tab);
    }
  }, [params.tab]);

  // Load Payment History if on 'history' tab
  const loadPaymentHistory = async () => {
    setLoading(true);
    try {
      const res = await enterpriseModulesService.getPaymentHistory({
        college: selectedCollege,
        employee: selectedEmployee,
        from_month: historyFromMonth,
        to_month: historyToMonth,
      });
      setHistoryRows(res.data || []);
    } catch (e) {
      console.warn('Error loading history:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'history') {
      loadPaymentHistory();
    }
  }, [activeTab]);

  // Handlers for Buttons in Screenshots
  const handleGenerateSalary = async () => {
    setLoading(true);
    try {
      await enterpriseModulesService.generateSalary({
        college: selectedCollege,
        category: selectedCategory,
        nature: selectedNature,
        month_year: monthYear,
        employee_id: activeTab === 'generate-emp' ? selectedEmployee : null,
      });
      showToast(`Salary generated successfully for ${monthYear}`);
    } catch (e) {
      Alert.alert('Error', 'Failed to generate salary.');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseSelectedPayslips = async () => {
    if (selectedRowIds.length === 0) {
      Alert.alert('Selection Required', 'Please select at least one employee row to close.');
      return;
    }
    setLoading(true);
    try {
      await enterpriseModulesService.closeGeneratedSalary(selectedRowIds);
      showToast(`Closed ${selectedRowIds.length} payslips successfully.`);
      setSelectedRowIds([]);
    } catch (e) {
      Alert.alert('Error', 'Failed to close payslips.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitSelectedPayslips = async () => {
    if (selectedRowIds.length === 0) {
      Alert.alert('Selection Required', 'Please select payslips to submit to bank.');
      return;
    }
    setLoading(true);
    try {
      await enterpriseModulesService.submitClosedSalary(selectedRowIds);
      showToast(`Submitted ${selectedRowIds.length} payslips to bank successfully.`);
      setSelectedRowIds([]);
    } catch (e) {
      Alert.alert('Error', 'Failed to submit payslips.');
    } finally {
      setLoading(false);
    }
  };

  // Toggle selection
  const toggleSelectAll = () => {
    if (selectedRowIds.length === salaryRows.length) {
      setSelectedRowIds([]);
    } else {
      setSelectedRowIds(salaryRows.map((r) => r.id));
    }
  };

  const toggleSelectRow = (id) => {
    setSelectedRowIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Filtered rows for current table
  const filteredSalaryRows = useMemo(() => {
    const q = tableSearch.toLowerCase().trim();
    if (!q) return salaryRows;
    return salaryRows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.designation.toLowerCase().includes(q)
    );
  }, [salaryRows, tableSearch]);

  const filteredHistoryRows = useMemo(() => {
    const q = tableSearch.toLowerCase().trim();
    if (!q) return historyRows;
    return historyRows.filter(
      (r) =>
        r.employee_name.toLowerCase().includes(q) ||
        r.payslip_number.toLowerCase().includes(q) ||
        r.bank_account.toLowerCase().includes(q)
    );
  }, [historyRows, tableSearch]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="light" backgroundColor="#0F172A" />

      {/* Top App Header */}
      <View style={styles.topHeader}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={styles.topHeaderTitleBox}>
          <Text style={styles.topHeaderTitle}>Payroll & Allowances</Text>
          <Text style={styles.topHeaderSubtitle}>HRMS Enterprise Portal • Payroll System</Text>
        </View>
      </View>

      {/* Toast Notification */}
      {toast && (
        <View style={styles.toastWrap}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}

      {/* Top Sub-Module Navigation Pills (Hidden when only 1 tab for Employee) */}
      {visibleTabs.length > 1 && (
        <View style={styles.tabBarScrollWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabBarContent}>
          {visibleTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.navTabPill, isActive && styles.navTabPillActive]}
                activeOpacity={0.8}
                onPress={() => {
                  setActiveTab(tab.id);
                  setCurrentPage(1);
                  setSelectedRowIds([]);
                }}
              >
                <Ionicons
                  name={tab.icon}
                  size={14}
                  color={isActive ? '#FFFFFF' : '#475569'}
                  style={{ marginRight: 6 }}
                />
                <Text style={[styles.navTabPillText, isActive && styles.navTabPillTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
      )}

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ============================================================== */}
        {/* TABS 1 to 4: Salary Operations (Generate / Close / Submit)     */}
        {/* ============================================================== */}
        {activeTab !== 'history' && (
          <View>
            {/* Top Section Card: Filter & Actions */}
            <View style={styles.cardContainer}>
              {/* Purple Header Banner */}
              <View style={styles.bannerHeader}>
                <View style={styles.bannerIconWrap}>
                  <Ionicons name="cash-outline" size={18} color="#7C3AED" />
                </View>
                <View style={{ marginLeft: 10 }}>
                  <Text style={styles.bannerTitle}>
                    {activeTab === 'generate' && 'Generate Payslip'}
                    {activeTab === 'generate-emp' && 'Generate Payslip (Employee Wise)'}
                    {activeTab === 'close' && 'Close Generated Salary'}
                    {activeTab === 'submit' && 'Submit Closed Generated Salary'}
                  </Text>
                  <Text style={styles.bannerSubtitle}>
                    {activeTab === 'generate' && 'Manage and view details for Generate Payslip'}
                    {activeTab === 'generate-emp' && 'Manage and view details for Generate Payslip (Employee Wise)'}
                    {activeTab === 'close' && 'Manage and view details for Close Generated Salary'}
                    {activeTab === 'submit' && 'Manage and view details for Submit Closed Generated Salary'}
                  </Text>
                </View>
              </View>

              <View style={styles.cardBody}>
                {/* Row 1: College, Category, Nature */}
                <View style={styles.filterRow}>
                  {/* Select Colleges */}
                  <View style={styles.inputCol}>
                    <TouchableOpacity
                      style={styles.purpleDropdownBtn}
                      activeOpacity={0.8}
                      onPress={() => {
                        setPickerSearch('');
                        setPickerModal({ visible: true, type: 'colleges', title: 'Select Colleges' });
                      }}
                    >
                      <Text style={styles.purpleDropdownText} numberOfLines={1}>
                        {selectedCollege}
                      </Text>
                      <Ionicons name="chevron-down" size={15} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>

                  {/* Select Employee Category */}
                  <View style={styles.inputCol}>
                    <TouchableOpacity
                      style={styles.purpleDropdownBtn}
                      activeOpacity={0.8}
                      onPress={() => {
                        setPickerSearch('');
                        setPickerModal({ visible: true, type: 'category', title: 'Select Employee Category' });
                      }}
                    >
                      <Text style={styles.purpleDropdownText} numberOfLines={1}>
                        {selectedCategory}
                      </Text>
                      <Ionicons name="chevron-down" size={15} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>

                  {/* Select Nature of Employment */}
                  <View style={styles.inputCol}>
                    <TouchableOpacity
                      style={styles.purpleDropdownBtn}
                      activeOpacity={0.8}
                      onPress={() => {
                        setPickerSearch('');
                        setPickerModal({ visible: true, type: 'nature', title: 'Select Nature of Employment' });
                      }}
                    >
                      <Text style={styles.purpleDropdownText} numberOfLines={1}>
                        {selectedNature}
                      </Text>
                      <Ionicons name="chevron-down" size={15} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Row 2: (For Employee Wise: Select Employee) & Month Year */}
                <View style={styles.filterRow}>
                  {activeTab === 'generate-emp' && (
                    <View style={styles.inputCol}>
                      <TouchableOpacity
                        style={styles.purpleDropdownBtn}
                        activeOpacity={0.8}
                        onPress={() => {
                          setPickerSearch('');
                          setPickerModal({ visible: true, type: 'employee', title: 'Select Employee' });
                        }}
                      >
                        <Text style={styles.purpleDropdownText} numberOfLines={1}>
                          {selectedEmployee}
                        </Text>
                        <Ionicons name="chevron-down" size={15} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  )}

                  {/* Month Year Input Picker */}
                  <View style={styles.inputCol}>
                    <View style={styles.dateInputWrap}>
                      <TextInput
                        style={styles.dateTextInput}
                        value={monthYear}
                        onChangeText={setMonthYear}
                        placeholder="Month Year (e.g. November-2026)"
                      />
                      <Ionicons name="calendar-outline" size={16} color="#64748B" />
                    </View>
                  </View>
                </View>

                {/* Row 3: Action Buttons (Search & Generate) */}
                <View style={styles.actionsCenterRow}>
                  <TouchableOpacity
                    style={styles.searchPillBtn}
                    activeOpacity={0.85}
                    onPress={() => showToast('Applied search filter')}
                  >
                    <Ionicons name="search" size={14} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.searchPillBtnText}>SEARCH</Text>
                  </TouchableOpacity>

                  {(activeTab === 'generate' || activeTab === 'generate-emp') && (
                    <TouchableOpacity
                      style={styles.generateSalaryBtn}
                      activeOpacity={0.85}
                      onPress={handleGenerateSalary}
                      disabled={loading}
                    >
                      <Ionicons name="checkmark-done" size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
                      <Text style={styles.generateSalaryBtnText}>GENERATE SALARY</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>

            {/* Bottom Section Card: Payslip Table */}
            <View style={{ marginTop: 16 }}>
              {/* Navy Blue Table Title */}
              <View style={styles.navyTableHeader}>
                <Text style={styles.navyTableHeaderText}>
                  {activeTab === 'generate' && 'Payslip Info'}
                  {activeTab === 'generate-emp' && 'Payslip (Employee-wise) Info'}
                  {activeTab === 'close' && 'Generated Salary List'}
                  {activeTab === 'submit' && 'Submit Closed Generated Salary Info'}
                </Text>

                {activeTab === 'submit' && (
                  <TouchableOpacity
                    style={styles.exportExcelBtn}
                    onPress={() => exportListToCSV(filteredSalaryRows, 'Closed_Salary_Report')}
                  >
                    <Ionicons name="document-text-outline" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.exportExcelBtnText}>Export to Excel</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.cardBody}>
                {/* Modern Employee Salary Cards instead of horizontal table */}
                <View style={styles.cardListContainer}>
                  {filteredSalaryRows.map((row, idx) => {
                    const isSelected = selectedRowIds.includes(row.id);
                    const isExpanded = expandedSalaryRowIds.includes(row.id);

                    return (
                      <View key={row.id} style={styles.salaryEmployeeCard}>
                        {/* Top: Checkbox, Name, Designation */}
                        <View style={styles.salaryCardTop}>
                          <TouchableOpacity
                            style={styles.checkboxTouchable}
                            onPress={() => toggleSelectRow(row.id)}
                            activeOpacity={0.7}
                          >
                            <Ionicons
                              name={isSelected ? 'checkbox' : 'square-outline'}
                              size={20}
                              color={isSelected ? '#7C3AED' : '#94A3B8'}
                            />
                          </TouchableOpacity>

                          <View style={{ flex: 1, marginHorizontal: 8 }}>
                            <Text style={styles.salaryEmpName}>{row.name}</Text>
                            <Text style={styles.salaryEmpDesig}>{row.designation}</Text>
                          </View>

                          <View style={styles.cardIndexBadge}>
                            <Text style={styles.cardIndexText}>#{idx + 1}</Text>
                          </View>
                        </View>

                        {/* Quick Totals Box */}
                        <View style={styles.salaryQuickTotalsBox}>
                          <View style={styles.salaryQuickCol}>
                            <Text style={styles.salaryQuickLabel}>Basic</Text>
                            <Text style={styles.salaryQuickVal}>₹{row.basic_salary.toLocaleString('en-IN')}</Text>
                          </View>
                          <View style={styles.salaryQuickCol}>
                            <Text style={styles.salaryQuickLabel}>DA</Text>
                            <Text style={styles.salaryQuickVal}>₹{row.da.toLocaleString('en-IN')}</Text>
                          </View>
                          <View style={styles.salaryQuickCol}>
                            <Text style={styles.salaryQuickLabel}>Total Ded.</Text>
                            <Text style={[styles.salaryQuickVal, { color: '#EF4444' }]}>
                              ₹{row.total_deduction.toLocaleString('en-IN')}
                            </Text>
                          </View>
                          <View style={styles.salaryQuickCol}>
                            <Text style={styles.salaryQuickLabel}>Net Pay</Text>
                            <Text style={[styles.salaryQuickVal, { color: '#10B981', fontWeight: '800' }]}>
                              ₹{row.net_amt.toLocaleString('en-IN')}
                            </Text>
                          </View>
                        </View>

                        {/* Expandable Breakdown Accordion */}
                        <TouchableOpacity
                          style={styles.accordionToggleBtn}
                          activeOpacity={0.8}
                          onPress={() => toggleExpandSalaryRow(row.id)}
                        >
                          <Text style={styles.accordionToggleText}>
                            {isExpanded ? 'Hide Allowances & Deductions' : 'View Full Allowances & Deductions'}
                          </Text>
                          <Ionicons
                            name={isExpanded ? 'chevron-up' : 'chevron-down'}
                            size={16}
                            color="#7C3AED"
                          />
                        </TouchableOpacity>

                        {isExpanded && (
                          <View style={styles.expandedBreakdownBox}>
                            <Text style={styles.breakdownSectionTitle}>Allowances / Additions</Text>
                            <View style={styles.breakdownGrid}>
                              <View style={styles.breakdownItem}>
                                <Text style={styles.breakdownItemLabel}>H.R.A.</Text>
                                <Text style={styles.breakdownItemVal}>₹{row.h_r_a.toLocaleString('en-IN')}</Text>
                              </View>
                              <View style={styles.breakdownItem}>
                                <Text style={styles.breakdownItemLabel}>CCA</Text>
                                <Text style={styles.breakdownItemVal}>₹{row.cca}</Text>
                              </View>
                              <View style={styles.breakdownItem}>
                                <Text style={styles.breakdownItemLabel}>NPS 10% (Gross)</Text>
                                <Text style={styles.breakdownItemVal}>₹{row.nps10.toLocaleString('en-IN')}</Text>
                              </View>
                              <View style={styles.breakdownItem}>
                                <Text style={styles.breakdownItemLabel}>NPS 14% (Gross)</Text>
                                <Text style={styles.breakdownItemVal}>₹{row.nps14.toLocaleString('en-IN')}</Text>
                              </View>
                              <View style={styles.breakdownItem}>
                                <Text style={styles.breakdownItemLabel}>Deputation</Text>
                                <Text style={styles.breakdownItemVal}>₹{row.deputation_allowance}</Text>
                              </View>
                              <View style={styles.breakdownItem}>
                                <Text style={styles.breakdownItemLabel}>W.A. / Personal Pay</Text>
                                <Text style={styles.breakdownItemVal}>₹{row.wa + row.personal_pay}</Text>
                              </View>
                              <View style={styles.breakdownItem}>
                                <Text style={styles.breakdownItemLabel}>Special Allowance</Text>
                                <Text style={styles.breakdownItemVal}>₹{row.special_allowance_bonus}</Text>
                              </View>
                              <View style={styles.breakdownItem}>
                                <Text style={styles.breakdownItemLabel}>Other Allowances</Text>
                                <Text style={styles.breakdownItemVal}>₹{row.other_allowance + row.other_pay}</Text>
                              </View>
                            </View>

                            <Text style={[styles.breakdownSectionTitle, { marginTop: 10, color: '#DC2626' }]}>
                              Deductions
                            </Text>
                            <View style={styles.breakdownGrid}>
                              <View style={styles.breakdownItem}>
                                <Text style={styles.breakdownItemLabel}>GIS Recovery</Text>
                                <Text style={styles.breakdownItemVal}>₹{row.gis_recovery}</Text>
                              </View>
                              <View style={styles.breakdownItem}>
                                <Text style={styles.breakdownItemLabel}>Income Tax</Text>
                                <Text style={styles.breakdownItemVal}>₹{row.income_tax.toLocaleString('en-IN')}</Text>
                              </View>
                              <View style={styles.breakdownItem}>
                                <Text style={styles.breakdownItemLabel}>NPS 10% Ded.</Text>
                                <Text style={styles.breakdownItemVal}>₹{row.nps10_ded.toLocaleString('en-IN')}</Text>
                              </View>
                              <View style={styles.breakdownItem}>
                                <Text style={styles.breakdownItemLabel}>NPS 14% Ded.</Text>
                                <Text style={styles.breakdownItemVal}>₹{row.nps14_ded.toLocaleString('en-IN')}</Text>
                              </View>
                              <View style={styles.breakdownItem}>
                                <Text style={styles.breakdownItemLabel}>Vehicle Charge</Text>
                                <Text style={styles.breakdownItemVal}>₹{row.vehicle_charge}</Text>
                              </View>
                              <View style={styles.breakdownItem}>
                                <Text style={styles.breakdownItemLabel}>HR / NCT / WC</Text>
                                <Text style={styles.breakdownItemVal}>₹{row.hr + row.nct + row.wc}</Text>
                              </View>
                            </View>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>

                {/* Bottom Action for Close / Submit */}
                {activeTab === 'close' && (
                  <View style={styles.tableFooterActionWrap}>
                    <TouchableOpacity
                      style={styles.bottomPurpleActionBtn}
                      activeOpacity={0.85}
                      onPress={handleCloseSelectedPayslips}
                    >
                      <Text style={styles.bottomPurpleActionBtnText}>Close Selected Payslips</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {activeTab === 'submit' && (
                  <View style={styles.tableFooterActionWrap}>
                    <TouchableOpacity
                      style={styles.bottomPurpleActionBtn}
                      activeOpacity={0.85}
                      onPress={handleSubmitSelectedPayslips}
                    >
                      <Text style={styles.bottomPurpleActionBtnText}>Submit Selected Payslips</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          </View>
        )}

        {/* ============================================================== */}
        {/* TAB 5: Payslip History (Matching Screenshot 5)                 */}
        {/* ============================================================== */}
        {activeTab === 'history' && (
          <View>
            {/* Top Card: Filter Payslip History */}
            <View style={styles.cardContainer}>
              <View style={styles.bannerHeader}>
                <View style={styles.bannerIconWrap}>
                  <Ionicons name="time-outline" size={18} color="#7C3AED" />
                </View>
                <View style={{ marginLeft: 10 }}>
                  <Text style={styles.bannerTitle}>Payslip History</Text>
                  <View style={styles.historyRangeBadge}>
                    <Text style={styles.historyRangeBadgeText}>January-2026 to December-2026</Text>
                  </View>
                </View>
              </View>

              <View style={styles.cardBody}>
                {/* Row 1: Institute & Employee (Admin only) + Select Month From */}
                <View style={styles.filterRow}>
                  {!isEmployee && (
                    <>
                      <View style={styles.inputCol}>
                        <Text style={styles.fieldLabel}>Institute/College/University</Text>
                        <TouchableOpacity
                          style={styles.purpleDropdownBtn}
                          activeOpacity={0.8}
                          onPress={() => {
                            setPickerSearch('');
                            setPickerModal({ visible: true, type: 'colleges', title: 'Institute/College/University' });
                          }}
                        >
                          <Text style={styles.purpleDropdownText} numberOfLines={1}>
                            {selectedCollege}
                          </Text>
                          <Ionicons name="chevron-down" size={15} color="#FFFFFF" />
                        </TouchableOpacity>
                      </View>

                      <View style={styles.inputCol}>
                        <Text style={styles.fieldLabel}>Employee</Text>
                        <TouchableOpacity
                          style={styles.purpleDropdownBtn}
                          activeOpacity={0.8}
                          onPress={() => {
                            setPickerSearch('');
                            setPickerModal({ visible: true, type: 'employee', title: 'Select Employee' });
                          }}
                        >
                          <Text style={styles.purpleDropdownText} numberOfLines={1}>
                            {selectedEmployee}
                          </Text>
                          <Ionicons name="chevron-down" size={15} color="#FFFFFF" />
                        </TouchableOpacity>
                      </View>
                    </>
                  )}

                  <View style={styles.inputCol}>
                    <Text style={styles.fieldLabel}>Select Month From</Text>
                    <View style={styles.dateInputWrap}>
                      <TextInput
                        style={styles.dateTextInput}
                        value={historyFromMonth}
                        onChangeText={setHistoryFromMonth}
                      />
                      <Ionicons name="calendar-outline" size={16} color="#64748B" />
                    </View>
                  </View>

                  <View style={styles.inputCol}>
                    <Text style={styles.fieldLabel}>Select Month To</Text>
                    <View style={styles.dateInputWrap}>
                      <TextInput
                        style={styles.dateTextInput}
                        value={historyToMonth}
                        onChangeText={setHistoryToMonth}
                      />
                      <Ionicons name="calendar-outline" size={16} color="#64748B" />
                    </View>
                  </View>
                </View>

                {/* Row 2: Search Button (Full visibility, never clipped) */}
                <View style={{ marginTop: 10, flexDirection: 'row' }}>
                  <TouchableOpacity
                    style={[styles.historySearchBtn, { paddingHorizontal: 20 }]}
                    activeOpacity={0.85}
                    onPress={loadPaymentHistory}
                  >
                    <Ionicons name="search" size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.historySearchBtnText}>Search</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Bottom Card: Payslip History Table */}
            <View style={{ marginTop: 16 }}>
              {/* Controls bar: records per page & export buttons */}
              <View style={styles.historyTableControlsRow}>
                <View style={styles.recordsPerPageWrap}>
                  <TouchableOpacity
                    style={styles.perPagePill}
                    activeOpacity={0.8}
                    onPress={() => {
                      setPickerSearch('');
                      setPickerModal({ visible: true, type: 'perpage', title: 'Records Per Page' });
                    }}
                  >
                    <Text style={styles.perPagePillText}>{recordsPerPage}</Text>
                    <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
                  </TouchableOpacity>
                  <Text style={styles.recordsPerPageLabel}>records per page</Text>
                </View>

                {/* Action Pills: PDF, CSV, Print, Column Visibility */}
                <View style={styles.exportPillsGroup}>
                  <TouchableOpacity
                    style={[styles.exportPill, { backgroundColor: '#EF4444' }]}
                    onPress={() => showToast('Exporting PDF...')}
                  >
                    <Text style={styles.exportPillText}>PDF</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.exportPill, { backgroundColor: '#10B981' }]}
                    onPress={() => exportListToCSV(filteredHistoryRows, 'Payslip_History')}
                  >
                    <Text style={styles.exportPillText}>CSV</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.exportPill, { backgroundColor: '#0284C7' }]}
                    onPress={() => showToast('Printing Payslip history...')}
                  >
                    <Text style={styles.exportPillText}>Print</Text>
                  </TouchableOpacity>

                </View>
              </View>

              {/* Modern Payslip History Cards */}
              <View style={styles.cardListContainer}>
                {filteredHistoryRows.length === 0 ? (
                  <View style={styles.tableEmptyWrap}>
                    <Text style={styles.tableEmptyText}>No payslip history records found</Text>
                  </View>
                ) : (
                  filteredHistoryRows.map((row) => (
                    <View key={row.id} style={styles.recordCard}>
                      {/* Top Row: Payslip No badge, Employee Name, Status & Month */}
                      <View style={styles.recordCardTop}>
                        <View style={styles.cardIndexBadge}>
                          <Text style={styles.cardIndexText}>{row.payslip_number}</Text>
                        </View>
                        <View style={{ flex: 1, marginHorizontal: 8 }}>
                          <Text style={styles.recordCardTitle}>{row.employee_name}</Text>
                          <Text style={styles.recordCardSub}>{row.bank_account}</Text>
                        </View>
                        <View style={{ alignItems: 'flex-end', gap: 4 }}>
                          <View
                            style={[
                              styles.statusBadgeSmall,
                              row.status === 'Closed' ? styles.statusBadgeClosed : styles.statusBadgeGenerated,
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusBadgeSmallText,
                                row.status === 'Closed' ? { color: '#059669' } : { color: '#D97706' },
                              ]}
                            >
                              {row.status}
                            </Text>
                          </View>
                          <Text style={styles.monthBadgeText}>{row.salary_month}</Text>
                        </View>
                      </View>

                      {/* Salary Breakdown Grid */}
                      <View style={styles.recordCardBody}>
                        <View style={styles.salaryGrid2Col}>
                          <View style={styles.salColItem}>
                            <Text style={styles.salMiniLabel}>Basic Salary</Text>
                            <Text style={styles.salMiniVal}>{row.salary_details?.basic}</Text>
                          </View>
                          <View style={styles.salColItem}>
                            <Text style={styles.salMiniLabel}>DA</Text>
                            <Text style={styles.salMiniVal}>{row.salary_details?.da}</Text>
                          </View>
                          <View style={styles.salColItem}>
                            <Text style={styles.salMiniLabel}>Gross Pay</Text>
                            <Text style={styles.salMiniVal}>{row.salary_details?.gross}</Text>
                          </View>
                          <View style={styles.salColItem}>
                            <Text style={styles.salMiniLabel}>Deductions</Text>
                            <Text style={[styles.salMiniVal, { color: '#EF4444' }]}>
                              {row.salary_details?.deductions}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.netPayBanner}>
                          <View>
                            <Text style={styles.netPayLabel}>Net Payable</Text>
                            <Text style={styles.netPayValue}>{row.salary_details?.net}</Text>
                          </View>
                          <View style={{ alignItems: 'flex-end' }}>
                            <Text style={styles.paymentDateLabel}>Payment Date</Text>
                            <Text style={styles.paymentDateValue}>{row.payment_date}</Text>
                          </View>
                        </View>
                      </View>

                      {/* Action: View Payslip */}
                      <View style={styles.recordCardFooter}>
                        <TouchableOpacity
                          style={styles.viewPayslipFullBtn}
                          onPress={() => setViewingPayslip(formatPayslipForView(row))}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="eye-outline" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                          <Text style={styles.viewPayslipFullBtnText}>View Payslip Certificate</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                )}
              </View>
            </View>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Universal Selection Picker Modal */}
      <Modal visible={pickerModal.visible} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setPickerModal({ visible: false, type: '', title: '' })}
        >
          <View style={styles.pickerModalCard}>
            <Text style={styles.pickerTitle}>{pickerModal.title}</Text>

            <View style={styles.pickerSearchBox}>
              <Ionicons name="search" size={15} color="#8B5CF6" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.pickerSearchInput}
                placeholder="Search..."
                placeholderTextColor="#94A3B8"
                value={pickerSearch}
                onChangeText={setPickerSearch}
                autoFocus={true}
              />
            </View>

            <ScrollView style={styles.pickerList} keyboardShouldPersistTaps="handled">
              {pickerModal.type === 'colleges' &&
                COLLEGES_OPTIONS.filter((c) =>
                  c.toLowerCase().includes(pickerSearch.toLowerCase().trim())
                ).map((col, i) => (
                  <TouchableOpacity
                    key={i}
                    style={[styles.pickerItem, selectedCollege === col && styles.pickerItemSelected]}
                    onPress={() => {
                      setSelectedCollege(col);
                      setPickerModal({ visible: false, type: '', title: '' });
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        selectedCollege === col && styles.pickerItemTextSelected,
                      ]}
                    >
                      {col}
                    </Text>
                  </TouchableOpacity>
                ))}

              {pickerModal.type === 'category' &&
                EMP_CATEGORIES.filter((c) =>
                  c.toLowerCase().includes(pickerSearch.toLowerCase().trim())
                ).map((cat, i) => (
                  <TouchableOpacity
                    key={i}
                    style={[styles.pickerItem, selectedCategory === cat && styles.pickerItemSelected]}
                    onPress={() => {
                      setSelectedCategory(cat);
                      setPickerModal({ visible: false, type: '', title: '' });
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        selectedCategory === cat && styles.pickerItemTextSelected,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}

              {pickerModal.type === 'nature' &&
                NATURE_OF_EMPLOYMENT.filter((n) =>
                  n.toLowerCase().includes(pickerSearch.toLowerCase().trim())
                ).map((nat, i) => (
                  <TouchableOpacity
                    key={i}
                    style={[styles.pickerItem, selectedNature === nat && styles.pickerItemSelected]}
                    onPress={() => {
                      setSelectedNature(nat);
                      setPickerModal({ visible: false, type: '', title: '' });
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        selectedNature === nat && styles.pickerItemTextSelected,
                      ]}
                    >
                      {nat}
                    </Text>
                  </TouchableOpacity>
                ))}

              {pickerModal.type === 'employee' &&
                EMPLOYEES_LIST.filter((e) =>
                  e.toLowerCase().includes(pickerSearch.toLowerCase().trim())
                ).map((emp, i) => (
                  <TouchableOpacity
                    key={i}
                    style={[styles.pickerItem, selectedEmployee === emp && styles.pickerItemSelected]}
                    onPress={() => {
                      setSelectedEmployee(emp);
                      setPickerModal({ visible: false, type: '', title: '' });
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        selectedEmployee === emp && styles.pickerItemTextSelected,
                      ]}
                    >
                      {emp}
                    </Text>
                  </TouchableOpacity>
                ))}

              {pickerModal.type === 'perpage' &&
                [10, 25, 50, 100].map((num) => (
                  <TouchableOpacity
                    key={num}
                    style={[styles.pickerItem, recordsPerPage === num && styles.pickerItemSelected]}
                    onPress={() => {
                      setRecordsPerPage(num);
                      setCurrentPage(1);
                      setPickerModal({ visible: false, type: '', title: '' });
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        recordsPerPage === num && styles.pickerItemTextSelected,
                        { textAlign: 'center' },
                      ]}
                    >
                      {num}
                    </Text>
                  </TouchableOpacity>
                ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Official Payslip Full View Modal matching media_1795843811676_0a0ff262.png */}
      <Modal visible={!!viewingPayslip} animationType="slide" transparent={false}>
        {viewingPayslip && (
          <PayslipCertificateView
            slip={viewingPayslip}
            onClose={() => setViewingPayslip(null)}
          />
        )}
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
    borderRadius: 8,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  topHeaderTitleBox: {
    flex: 1,
  },
  topHeaderTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  topHeaderSubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 1,
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    padding: 16,
  },
  toastWrap: {
    position: 'absolute',
    top: 50,
    alignSelf: 'center',
    backgroundColor: '#1E293B',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    zIndex: 999,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },

  /* Top Navigation Tabs */
  tabBarScrollWrap: {
    backgroundColor: '#1E293B',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
    paddingVertical: 8,
  },
  tabBarContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  navTabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#0F172A',
  },
  navTabPillActive: {
    backgroundColor: '#6366F1',
  },
  navTabPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  navTabPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  /* Card Layouts */
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  bannerHeader: {
    backgroundColor: '#6366F1', // Lavender/Purple Banner matching screenshots
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  bannerIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  bannerSubtitle: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 11,
    marginTop: 2,
  },
  historyRangeBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 3,
    alignSelf: 'flex-start',
  },
  historyRangeBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  cardBody: {
    padding: 16,
  },

  /* Filters */
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
    marginBottom: 10,
  },
  inputCol: {
    flex: 1,
    minWidth: 240,
    paddingHorizontal: 6,
    marginBottom: 8,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 6,
  },
  purpleDropdownBtn: {
    backgroundColor: '#7C3AED', // Purple selector matching screenshot
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  purpleDropdownText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
    marginRight: 6,
  },
  dateInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    height: 40,
  },
  dateTextInput: {
    flex: 1,
    fontSize: 12,
    color: '#1E293B',
  },

  /* Action Buttons */
  actionsCenterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    gap: 12,
  },
  searchPillBtn: {
    backgroundColor: '#6366F1',
    borderRadius: 6,
    paddingVertical: 9,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchPillBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  generateSalaryBtn: {
    backgroundColor: '#10B981', // Emerald green button matching screenshot
    borderRadius: 6,
    paddingVertical: 9,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  generateSalaryBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  historySearchBtn: {
    backgroundColor: '#6366F1',
    borderRadius: 6,
    paddingVertical: 10,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  historySearchBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  /* Navy Blue Table Section Header */
  navyTableHeader: {
    backgroundColor: '#1E3A8A', // Deep Navy Blue matching screenshot
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navyTableHeaderText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  exportExcelBtn: {
    backgroundColor: '#10B981',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  exportExcelBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  /* Table Horizontal Scroll */
  tableScrollHorizontal: {
    marginBottom: 12,
  },
  fullSalaryTable: {
    minWidth: 3200, // accommodate 31 salary columns
  },
  fullSalaryTableHeaderRow: {
    backgroundColor: '#6366F1',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: 6,
  },
  fullSalaryTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  rowSelected: {
    backgroundColor: '#F5F3FF',
  },
  thCell: {
    paddingHorizontal: 8,
    justifyContent: 'center',
  },
  thText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  tdCell: {
    paddingHorizontal: 8,
    justifyContent: 'center',
  },
  tdTextBold: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  tdText: {
    fontSize: 11,
    color: '#334155',
  },

  tableFooterActionWrap: {
    alignItems: 'center',
    marginTop: 14,
  },
  bottomPurpleActionBtn: {
    backgroundColor: '#6366F1',
    paddingVertical: 9,
    paddingHorizontal: 28,
    borderRadius: 6,
  },
  bottomPurpleActionBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  /* History Controls & Table */
  historyTableControlsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    gap: 12,
  },
  recordsPerPageWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  perPagePill: {
    backgroundColor: '#7C3AED',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  perPagePillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    marginRight: 4,
  },
  recordsPerPageLabel: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '500',
  },
  exportPillsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  exportPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
  },
  exportPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  historyTableContainer: {
    minWidth: 1090,
  },
  historyTableHeaderRow: {
    backgroundColor: '#6366F1',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 6,
  },
  historyTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  salDetailText: {
    fontSize: 11,
    color: '#334155',
    lineHeight: 16,
  },
  statusBadgeSmall: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  statusBadgeClosed: {
    backgroundColor: '#ECFDF5',
  },
  statusBadgeGenerated: {
    backgroundColor: '#FEF3C7',
  },
  statusBadgeSmallText: {
    fontSize: 10,
    fontWeight: '700',
  },
  viewSlipBtn: {
    backgroundColor: '#CCFBF1',
    borderWidth: 1,
    borderColor: '#99F6E4',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Modals */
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
    width: '90%',
    maxWidth: 380,
    maxHeight: 450,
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
  pickerSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#7C3AED',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 10,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13,
    color: '#1E293B',
    padding: 0,
  },
  pickerList: {
    maxHeight: 300,
  },
  pickerItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  pickerItemSelected: {
    backgroundColor: '#F3E8FF',
  },
  pickerItemText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  pickerItemTextSelected: {
    color: '#7C3AED',
    fontWeight: '700',
  },

  /* Card View Styles */
  cardListContainer: {
    paddingHorizontal: 8,
    paddingTop: 8,
    gap: 12,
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
    marginBottom: 8,
  },
  recordCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardIndexBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  cardIndexText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#4F46E5',
  },
  recordCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  recordCardSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  monthBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  recordCardBody: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 10,
    gap: 8,
    marginBottom: 10,
  },
  salaryGrid2Col: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  salColItem: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    padding: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  salMiniLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
  salMiniVal: {
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '700',
    marginTop: 2,
  },
  netPayBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 4,
  },
  netPayLabel: {
    fontSize: 11,
    color: '#047857',
    fontWeight: '600',
  },
  netPayValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#059669',
  },
  paymentDateLabel: {
    fontSize: 10,
    color: '#64748B',
  },
  paymentDateValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  recordCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewPayslipFullBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0D9488',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  viewPayslipFullBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  /* Generate Salary Employee Card Styles */
  salaryEmployeeCard: {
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
    marginBottom: 8,
  },
  salaryCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  checkboxTouchable: {
    padding: 4,
  },
  salaryEmpName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  salaryEmpDesig: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  salaryQuickTotalsBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 8,
  },
  salaryQuickCol: {
    alignItems: 'center',
  },
  salaryQuickLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  salaryQuickVal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 2,
  },
  accordionToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3E8FF',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 6,
  },
  accordionToggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7C3AED',
  },
  expandedBreakdownBox: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#FAFAFA',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  breakdownSectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4F46E5',
    textTransform: 'uppercase',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  breakdownGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  breakdownItem: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    padding: 6,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  breakdownItemLabel: {
    fontSize: 10,
    color: '#6B7280',
  },
  breakdownItemVal: {
    fontSize: 11,
    fontWeight: '700',
    color: '#111827',
    marginTop: 1,
  },
});
