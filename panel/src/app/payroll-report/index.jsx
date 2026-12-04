import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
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
import { authService } from '../../services/authService';
import { exportListToCSV } from '../../utils/csvGenerator';

const SUB_TABS = [
  { id: 'gpf_details', label: 'GPF Details', icon: 'wallet-outline' },
  { id: 'gis_deduction', label: 'GIS Deduction', icon: 'shield-checkmark-outline' },
  { id: 'gpf_monthly', label: 'GPF Monthly', icon: 'calendar-outline' },
  { id: 'gpf_broad_sheet', label: 'GPF Broad Sheet', icon: 'grid-outline' },
  { id: 'gpf_individual', label: 'GPF Individual', icon: 'person-outline' },
  { id: 'income_tax', label: 'Income Tax Scroll', icon: 'cash-outline' },
  { id: 'nps_deduction', label: 'NPS Deduction', icon: 'briefcase-outline' },
  { id: 'salary_statement', label: 'Salary Statement', icon: 'receipt-outline' },
  { id: 'form16_new', label: 'Form 16 New Regime', icon: 'document-text-outline' },
  { id: 'form16_old', label: 'Form 16 Old Regime', icon: 'document-outline' },
  { id: 'payslip', label: 'Payslip', icon: 'card-outline' },
  { id: 'pension', label: 'Pension Report', icon: 'accessibility-outline' },
  { id: 'revenue', label: 'Revenue Report', icon: 'trending-up-outline' },
  { id: 'sunrise_public', label: 'Sun Rise Public', icon: 'sunny-outline' },
];

const COLLEGES_LIST = [
  'All',
  'VCSG UUHF',
  'College of Horticulture',
  'College of Forestry',
  'College of Hill Agriculture',
  'Institute of Medicinal and Aromatic Plant',
  'Institute of Food Science and Technology',
  'KVK Ranichauri',
];

const EMPLOYEES_LIST = [
  'All',
  'Dr. Ajay Kumar Joshi',
  'Dr. Vipin Kumar',
  'Er. Saurabh Singh Rawat',
  'Mr. Dhan Singh Negi',
  'Prof. Ramesh Sharma',
];

const YEARS_LIST = ['2026-2027', '2025-2026', '2024-2025', '2023-2024'];
const EMP_CATEGORIES = ['All', 'Teaching', 'Non-Teaching', 'Technical', 'Ministerial'];
const EMP_NATURES = ['All', 'Permanent', 'Contractual', 'Ad-hoc'];

export default function PayrollReportsScreen() {
  const { tab: initialTabParam } = useLocalSearchParams();
  const isEmployee = authService.getUser()?.role_id === 2;
  const EMPLOYEE_TAB_IDS = new Set(['income_tax', 'salary_statement', 'form16_new', 'form16_old']);
  const visibleTabs = useMemo(
    () => (isEmployee ? SUB_TABS.filter((t) => EMPLOYEE_TAB_IDS.has(t.id)) : SUB_TABS),
    [isEmployee]
  );
  const validTabIds = useMemo(() => new Set(visibleTabs.map((t) => t.id)), [visibleTabs]);
  const [activeTab, setActiveTab] = useState(
    initialTabParam && validTabIds.has(String(initialTabParam))
      ? String(initialTabParam)
      : isEmployee
      ? 'income_tax'
      : 'gpf_details'
  );
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (initialTabParam && validTabIds.has(String(initialTabParam))) {
      setActiveTab(String(initialTabParam));
    }
  }, [initialTabParam, validTabIds]);

  // Shared filters
  const [college, setCollege] = useState('All');
  const [employee, setEmployee] = useState('All');
  const [monthYear, setMonthYear] = useState('December 2026');
  const [year, setYear] = useState('2026-2027');
  const [empCategory, setEmpCategory] = useState('All');
  const [empNature, setEmpNature] = useState('All');

  // Data state
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [perPage, setPerPage] = useState(10);

  // Form 16 state
  const [f16PanDeductor, setF16PanDeductor] = useState('AAAUV1234K');
  const [f16TanDeductor, setF16TanDeductor] = useState('MRTV01234A');
  const [f16Address, setF16Address] = useState('VCSG UUHF Bharsar, Pauri Garhwal, Uttarakhand');
  const [f16Q1, setF16Q1] = useState('');
  const [f16Q2, setF16Q2] = useState('');
  const [f16Q3, setF16Q3] = useState('');
  const [f16Q4, setF16Q4] = useState('');
  const [f16HraExempt, setF16HraExempt] = useState('');
  const [f16HouseLoan, setF16HouseLoan] = useState('');
  const [f16OtherInc, setF16OtherInc] = useState('');
  const [f16Sec80C, setF16Sec80C] = useState('');
  const [f16Sec80D, setF16Sec80D] = useState('');
  const [f16Challan, setF16Challan] = useState({});
  const [f16Generating, setF16Generating] = useState(false);

  // Modals
  const [pickerModal, setPickerModal] = useState({ visible: false, type: '', title: '', options: [] });
  const [perPageModal, setPerPageModal] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const loadTabData = async (manual = false) => {
    if (activeTab === 'form16_new' || activeTab === 'form16_old') return;
    setLoading(true);
    try {
      let res = { data: [] };
      const base = { college, employee, month_year: monthYear };
      if (activeTab === 'gpf_details') res = await enterpriseModulesService.getGpfDetailsReport(base, manual);
      else if (activeTab === 'gis_deduction') res = await enterpriseModulesService.getGisDeductionReport(base, manual);
      else if (activeTab === 'gpf_monthly') res = await enterpriseModulesService.getGpfMonthlyReport({ month_year: monthYear }, manual);
      else if (activeTab === 'gpf_broad_sheet') res = await enterpriseModulesService.getGpfBroadSheetReport({ year }, manual);
      else if (activeTab === 'gpf_individual') res = await enterpriseModulesService.getGpfIndividualSheetReport({ year }, manual);
      else if (activeTab === 'income_tax') res = await enterpriseModulesService.getIncomeTaxReport(base, manual);
      else if (activeTab === 'nps_deduction') res = await enterpriseModulesService.getNpsDeductionReport(base, manual);
      else if (activeTab === 'salary_statement') res = await enterpriseModulesService.getSalaryStatementReport({ college, category: empCategory, nature: empNature }, manual);
      else if (activeTab === 'payslip') res = await enterpriseModulesService.getPayslipReport({ college, employee }, manual);
      else if (activeTab === 'pension') res = await enterpriseModulesService.getPensionReport(base, manual);
      else if (activeTab === 'revenue') res = await enterpriseModulesService.getRevenueReport(base, manual);
      else if (activeTab === 'sunrise_public') res = await enterpriseModulesService.getSunrisePublicReport(base, manual);
      setRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading payroll report:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSearchQuery('');
    loadTabData(false);
  }, [activeTab]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return records
      .filter((r) => {
        if (!q) return true;
        return Object.values(r).some((v) => String(v || '').toLowerCase().includes(q));
      })
      .slice(0, perPage);
  }, [records, searchQuery, perPage]);

  const handleExportCSV = (title) => {
    if (!filteredRecords.length) {
      Alert.alert('Export', 'No records available to export.');
      return;
    }
    exportListToCSV(filteredRecords, title.replace(/\s+/g, '_'));
    showToast(`Exported ${title} to CSV`);
  };

  const handlePrintPDF = async (title) => {
    if (!filteredRecords.length) {
      Alert.alert('Print', 'No records to print.');
      return;
    }
    try {
      const keys = Object.keys(filteredRecords[0]).filter((k) => k !== 'id').slice(0, 6);
      const headers = keys.map((k) => `<th style="padding:8px;border:1px solid #CBD5E1;background:#6366F1;color:#FFF;">${k.toUpperCase()}</th>`).join('');
      const body = filteredRecords
        .map(
          (r, idx) =>
            `<tr style="background:${idx % 2 === 0 ? '#FFF' : '#F8FAFC'};">${keys
              .map((k) => `<td style="padding:8px;border:1px solid #E2E8F0;font-size:11px;">${r[k] ?? '—'}</td>`)
              .join('')}</tr>`
        )
        .join('');
      const html = `<html><head><style>body{font-family:sans-serif;padding:20px;}h1{color:#1E3A8A;font-size:18px;margin-bottom:4px;}p{color:#64748B;font-size:12px;margin-top:0;}table{width:100%;border-collapse:collapse;margin-top:15px;}</style></head><body><h1>VCSG Uttarakhand University of Horticulture & Forestry</h1><p>${title} - ${new Date().toLocaleDateString('en-IN')}</p><table><thead><tr>${headers}</tr></thead><tbody>${body}</tbody></table></body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (e) {
      console.warn('Print error:', e);
    }
  };

  const handleGenerateForm16 = async (regime) => {
    setF16Generating(true);
    try {
      await enterpriseModulesService.generateForm16Report({
        regime,
        college,
        employee,
        financial_year: year,
        pan_deductor: f16PanDeductor,
        tan_deductor: f16TanDeductor,
        address: f16Address,
        q1: f16Q1,
        q2: f16Q2,
        q3: f16Q3,
        q4: f16Q4,
        hra_exempt: f16HraExempt,
        house_loan_interest: f16HouseLoan,
        other_income: f16OtherInc,
        sec_80c: f16Sec80C,
        sec_80d: f16Sec80D,
      });
      Alert.alert('Form 16 Generated', `Form 16 (${regime} Regime) generated for ${employee} (${year}).`);
    } finally {
      setF16Generating(false);
    }
  };

  const activeTabMeta = SUB_TABS.find((t) => t.id === activeTab) || SUB_TABS[0];
  const isForm16 = activeTab === 'form16_new' || activeTab === 'form16_old';
  const isYearTab = activeTab === 'gpf_broad_sheet' || activeTab === 'gpf_individual';
  const isMonthOnlyTab = activeTab === 'gpf_monthly';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="light" backgroundColor="#0F172A" />

      {/* Top Header */}
      <View style={styles.topHeader}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitleText}>Payroll Reports</Text>
          <Text style={styles.headerSubtitleText}>VCSG UUHF Enterprise Portal • 14 Modules</Text>
        </View>
        <TouchableOpacity
          style={styles.headerActionBtn}
          onPress={() => {
            loadTabData(true);
            showToast('Refreshed data');
          }}
        >
          <Ionicons name="refresh" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Sub-Tabs */}
      <View style={styles.tabsBarWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScrollContent}>
          {visibleTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tabPill, isActive && styles.tabPillActive]}
                onPress={() => setActiveTab(tab.id)}
              >
                <Ionicons name={tab.icon} size={15} color={isActive ? '#FFFFFF' : '#94A3B8'} style={{ marginRight: 6 }} />
                <Text style={[styles.tabPillText, isActive && styles.tabPillTextActive]}>{tab.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {toast && (
        <View style={styles.toastWrap}>
          <Ionicons name="checkmark-circle" size={16} color="#10B981" />
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}

      <ScrollView style={styles.mainScrollView} contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={styles.tabContainer}>
          {isForm16 ? (
            /* FORM 16 NEW / OLD REGIME */
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <Text style={styles.bannerTitleText}>
                  {activeTab === 'form16_new' ? 'Form 16 New Regime Report' : 'Form 16 Old Regime Report'}
                </Text>
                <Text style={styles.bannerSubtitleText}>Basic Information, TDS Summary, Salary Details & Challan</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.sectionHeading}>Basic Information</Text>
                <Text style={styles.fieldLabel}>Institute/College/University *</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() => setPickerModal({ visible: true, type: 'college', title: 'Select College', options: COLLEGES_LIST })}
                >
                  <Text style={styles.dropdownBtnText}>{college}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Employee Name *</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() => setPickerModal({ visible: true, type: 'employee', title: 'Select Employee', options: EMPLOYEES_LIST })}
                >
                  <Text style={styles.dropdownBtnText}>{employee}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Financial Year *</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() => setPickerModal({ visible: true, type: 'year', title: 'Select Financial Year', options: YEARS_LIST })}
                >
                  <Text style={styles.dropdownBtnText}>{year}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>PAN No. of the Deductor *</Text>
                <TextInput style={styles.inputBox} value={f16PanDeductor} onChangeText={setF16PanDeductor} />

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>TAN No. of the Deductor *</Text>
                <TextInput style={styles.inputBox} value={f16TanDeductor} onChangeText={setF16TanDeductor} />

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Address (TDS) *</Text>
                <TextInput style={styles.inputBox} value={f16Address} onChangeText={setF16Address} multiline />

                <Text style={[styles.sectionHeading, { marginTop: 16 }]}>Summary of Tax Deducted at Source (Quarters 1–4)</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput style={[styles.inputBox, { flex: 1 }]} placeholder="Q1 Amount" value={f16Q1} onChangeText={setF16Q1} keyboardType="numeric" />
                  <TextInput style={[styles.inputBox, { flex: 1 }]} placeholder="Q2 Amount" value={f16Q2} onChangeText={setF16Q2} keyboardType="numeric" />
                </View>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                  <TextInput style={[styles.inputBox, { flex: 1 }]} placeholder="Q3 Amount" value={f16Q3} onChangeText={setF16Q3} keyboardType="numeric" />
                  <TextInput style={[styles.inputBox, { flex: 1 }]} placeholder="Q4 Amount" value={f16Q4} onChangeText={setF16Q4} keyboardType="numeric" />
                </View>

                <Text style={[styles.sectionHeading, { marginTop: 16 }]}>Details of Salary Paid & Deductions</Text>
                <TextInput style={styles.inputBox} placeholder="Interest Paid on House Loan u/s 24(b)" value={f16HouseLoan} onChangeText={setF16HouseLoan} keyboardType="numeric" />
                <TextInput style={[styles.inputBox, { marginTop: 8 }]} placeholder="House Rent Allow. Exempt u/s 10(13A)" value={f16HraExempt} onChangeText={setF16HraExempt} keyboardType="numeric" />
                <TextInput style={[styles.inputBox, { marginTop: 8 }]} placeholder="Add: Other Income (Remuneration / Bank Int.)" value={f16OtherInc} onChangeText={setF16OtherInc} keyboardType="numeric" />
                <TextInput style={[styles.inputBox, { marginTop: 8 }]} placeholder="u/s 80C + 80CCD(2) (Max 1.5 Lakh)" value={f16Sec80C} onChangeText={setF16Sec80C} keyboardType="numeric" />
                <TextInput style={[styles.inputBox, { marginTop: 8 }]} placeholder="80D Medical Insurance (Max 25,000)" value={f16Sec80D} onChangeText={setF16Sec80D} keyboardType="numeric" />

                <Text style={[styles.sectionHeading, { marginTop: 16 }]}>
                  Details of Tax Deducted and Deposited into Central Government Account Through Challan
                </Text>
                <Text style={{ fontSize: 11, color: '#64748B', marginBottom: 8 }}>
                  (The Employer to provide payment wise details of tax deducted and deposited with respect to the employee)
                </Text>
                {['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'].map((m) => (
                  <View key={m} style={{ borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, padding: 10, marginBottom: 8, backgroundColor: '#F8FAFC', gap: 6 }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#4F46E5' }}>{m}</Text>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <TextInput
                        style={[styles.inputBox, { flex: 1 }]}
                        placeholder={`Tax Deposited (${m})`}
                        keyboardType="numeric"
                        value={f16Challan[m]?.tax || ''}
                        onChangeText={(v) => setF16Challan((p) => ({ ...p, [m]: { ...p[m], tax: v } }))}
                      />
                      <TextInput
                        style={[styles.inputBox, { flex: 1 }]}
                        placeholder={`BSR Code (${m})`}
                        value={f16Challan[m]?.bsr || ''}
                        onChangeText={(v) => setF16Challan((p) => ({ ...p, [m]: { ...p[m], bsr: v } }))}
                      />
                    </View>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <TextInput
                        style={[styles.inputBox, { flex: 1 }]}
                        placeholder="Date (dd/mm/yyyy)"
                        value={f16Challan[m]?.date || ''}
                        onChangeText={(v) => setF16Challan((p) => ({ ...p, [m]: { ...p[m], date: v } }))}
                      />
                      <TextInput
                        style={[styles.inputBox, { flex: 1 }]}
                        placeholder="Challan Serial No."
                        value={f16Challan[m]?.serial || ''}
                        onChangeText={(v) => setF16Challan((p) => ({ ...p, [m]: { ...p[m], serial: v } }))}
                      />
                    </View>
                  </View>
                ))}

                <TouchableOpacity
                  style={[styles.purpleSearchBtn, { marginTop: 16 }]}
                  disabled={f16Generating}
                  onPress={() => handleGenerateForm16(activeTab === 'form16_new' ? 'New' : 'Old')}
                >
                  <Ionicons name="document-text" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.purpleSearchBtnText}>{f16Generating ? 'Generating...' : 'Generate Form 16'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            /* STANDARD 12 REPORT TABS */
            <>
              <View style={styles.cardContainer}>
                <View style={styles.purpleBanner}>
                  <Text style={styles.bannerTitleText}>{activeTabMeta.label}</Text>
                  <Text style={styles.bannerSubtitleText}>Filter and view {activeTabMeta.label} records</Text>
                </View>
                <View style={styles.cardBody}>
                  {isEmployee && activeTab === 'income_tax' ? (
                    <>
                      <Text style={styles.fieldLabel}>Month Year</Text>
                      <TextInput style={styles.inputBox} value={monthYear} onChangeText={setMonthYear} placeholder="e.g. December 2026" />
                    </>
                  ) : isEmployee && activeTab === 'salary_statement' ? (
                    <>
                      <Text style={styles.fieldLabel}>Select Month From</Text>
                      <TextInput style={styles.inputBox} value={monthYear} onChangeText={setMonthYear} placeholder="e.g. December 2026" />
                      <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Select Month To</Text>
                      <TextInput style={styles.inputBox} value={monthYear} onChangeText={setMonthYear} placeholder="e.g. December 2026" />
                    </>
                  ) : isYearTab ? (
                    <>
                      <Text style={styles.fieldLabel}>Select Financial Year *</Text>
                      <TouchableOpacity
                        style={styles.dropdownBtn}
                        onPress={() => setPickerModal({ visible: true, type: 'year', title: 'Select Year', options: YEARS_LIST })}
                      >
                        <Text style={styles.dropdownBtnText}>{year}</Text>
                        <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                      </TouchableOpacity>
                    </>
                  ) : isMonthOnlyTab ? (
                    <>
                      <Text style={styles.fieldLabel}>Select Month *</Text>
                      <TextInput style={styles.inputBox} value={monthYear} onChangeText={setMonthYear} placeholder="e.g. December 2026" />
                    </>
                  ) : (
                    <>
                      <Text style={styles.fieldLabel}>Institute/College/University</Text>
                      <TouchableOpacity
                        style={styles.dropdownBtn}
                        onPress={() => setPickerModal({ visible: true, type: 'college', title: 'Select College', options: COLLEGES_LIST })}
                      >
                        <Text style={styles.dropdownBtnText}>{college}</Text>
                        <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                      </TouchableOpacity>

                      {activeTab === 'salary_statement' ? (
                        <>
                          <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Employee Category</Text>
                          <TouchableOpacity
                            style={styles.dropdownBtn}
                            onPress={() => setPickerModal({ visible: true, type: 'category', title: 'Select Category', options: EMP_CATEGORIES })}
                          >
                            <Text style={styles.dropdownBtnText}>{empCategory}</Text>
                            <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                          </TouchableOpacity>

                          <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Nature of Employment</Text>
                          <TouchableOpacity
                            style={styles.dropdownBtn}
                            onPress={() => setPickerModal({ visible: true, type: 'nature', title: 'Select Nature', options: EMP_NATURES })}
                          >
                            <Text style={styles.dropdownBtnText}>{empNature}</Text>
                            <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                          </TouchableOpacity>
                        </>
                      ) : (
                        <>
                          <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Employee</Text>
                          <TouchableOpacity
                            style={styles.dropdownBtn}
                            onPress={() => setPickerModal({ visible: true, type: 'employee', title: 'Select Employee', options: EMPLOYEES_LIST })}
                          >
                            <Text style={styles.dropdownBtnText}>{employee}</Text>
                            <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                          </TouchableOpacity>
                        </>
                      )}

                      <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Month Year</Text>
                      <TextInput style={styles.inputBox} value={monthYear} onChangeText={setMonthYear} placeholder="December 2026" />
                    </>
                  )}

                  <TouchableOpacity style={[styles.purpleSearchBtn, { marginTop: 14 }]} onPress={() => loadTabData(true)}>
                    <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.purpleSearchBtnText}>Search</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.navyBanner}>
                <Text style={styles.bannerTitleText}>{activeTabMeta.label} Info</Text>
              </View>

              {/* Controls Bar (NO EYE BUTTON) */}
              <View style={styles.controlsBar}>
                <TouchableOpacity style={styles.perPagePill} onPress={() => setPerPageModal(true)}>
                  <Text style={styles.perPagePillText}>{perPage}</Text>
                  <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
                </TouchableOpacity>
                <Text style={styles.perPageLabel}>records per page</Text>
                <View style={{ flex: 1 }} />
                <View style={styles.actionIconsRow}>
                  <TouchableOpacity style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]} onPress={() => handlePrintPDF(activeTabMeta.label)}>
                    <Ionicons name="document-text" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]} onPress={() => handleExportCSV(activeTabMeta.label)}>
                    <Ionicons name="grid" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]} onPress={() => handlePrintPDF(activeTabMeta.label)}>
                    <Ionicons name="print" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.tableSearchWrap}>
                <Ionicons name="search" size={15} color="#94A3B8" style={{ marginRight: 6 }} />
                <TextInput
                  style={styles.tableSearchInput}
                  placeholder="Search records..."
                  placeholderTextColor="#94A3B8"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>

              {loading ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="large" color="#6366F1" />
                  <Text style={styles.loadingText}>Loading {activeTabMeta.label}...</Text>
                </View>
              ) : filteredRecords.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyText}>No data available in table</Text>
                </View>
              ) : (
                <View style={styles.cardsContainer}>
                  {filteredRecords.map((row, idx) => (
                    <View key={row.id || idx} style={styles.recordCard}>
                      <View style={styles.cardTopRow}>
                        <View style={styles.indexBadge}>
                          <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                        </View>
                        <View style={{ flex: 1, marginHorizontal: 8 }}>
                          <Text style={styles.cardTitle}>{row.employee_name || row.payslip_number || 'Record'}</Text>
                          <Text style={styles.cardSubtitle}>{row.designation || row.college_name || row.salary_month || '—'}</Text>
                        </View>
                        {row.total !== undefined || row.net_salary !== undefined || row.amount !== undefined ? (
                          <View style={styles.amountPill}>
                            <Text style={styles.amountPillText}>
                              ₹{row.total ?? row.net_salary ?? row.amount ?? 0}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <View style={styles.cardDetailsBox}>
                        {Object.entries(row)
                          .filter(([k]) => !['id', 'employee_name'].includes(k))
                          .slice(0, 6)
                          .map(([k, v]) => (
                            <View key={k} style={styles.cardDetailRow}>
                              <Text style={styles.cardDetailKey}>{k.replace(/_/g, ' ')}:</Text>
                              <Text style={styles.cardDetailVal}>{String(v ?? '—')}</Text>
                            </View>
                          ))}
                      </View>
                      {activeTab === 'payslip' && (
                        <TouchableOpacity
                          style={styles.viewPayslipBtn}
                          onPress={() => router.push(`/payroll/payslip/${row.id || 1}`)}
                        >
                          <Ionicons name="eye-outline" size={15} color="#0D9488" style={{ marginRight: 6 }} />
                          <Text style={styles.viewPayslipBtnText}>View Payslip Certificate</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>

      {/* Picker Modal */}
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
                    if (pickerModal.type === 'college') setCollege(opt);
                    else if (pickerModal.type === 'employee') setEmployee(opt);
                    else if (pickerModal.type === 'year') setYear(opt);
                    else if (pickerModal.type === 'category') setEmpCategory(opt);
                    else if (pickerModal.type === 'nature') setEmpNature(opt);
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
      <Modal visible={perPageModal} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setPerPageModal(false)}>
          <View style={styles.pickerModalCard}>
            <Text style={styles.pickerTitle}>Records Per Page</Text>
            {[5, 10, 25, 50].map((n) => (
              <TouchableOpacity
                key={n}
                style={styles.pickerItem}
                onPress={() => {
                  setPerPage(n);
                  setPerPageModal(false);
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
  safeArea: { flex: 1, backgroundColor: '#0F172A' },
  topHeader: {
    backgroundColor: '#0F172A',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  backBtn: { padding: 6, borderRadius: 8, backgroundColor: '#1E293B', marginRight: 12 },
  headerTitleWrap: { flex: 1 },
  headerTitleText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  headerSubtitleText: { fontSize: 11, color: '#94A3B8', marginTop: 1 },
  headerActionBtn: { padding: 6, borderRadius: 8, backgroundColor: '#1E293B' },
  tabsBarWrapper: { backgroundColor: '#0F172A', borderBottomWidth: 1, borderBottomColor: '#1E293B' },
  tabsScrollContent: { paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  tabPill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, backgroundColor: '#1E293B' },
  tabPillActive: { backgroundColor: '#6366F1' },
  tabPillText: { fontSize: 12, fontWeight: '600', color: '#94A3B8' },
  tabPillTextActive: { color: '#FFFFFF', fontWeight: '700' },
  toastWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', paddingHorizontal: 14, paddingVertical: 8, gap: 6 },
  toastText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  mainScrollView: { flex: 1, backgroundColor: '#F8FAFC' },
  tabContainer: { padding: 12 },
  cardContainer: { backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', overflow: 'hidden', elevation: 2, marginBottom: 12 },
  purpleBanner: { backgroundColor: '#6366F1', paddingHorizontal: 16, paddingVertical: 12 },
  navyBanner: { backgroundColor: '#1E3A8A', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 10, marginBottom: 12 },
  bannerTitleText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  bannerSubtitleText: { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  cardBody: { padding: 14 },
  sectionHeading: { fontSize: 13, fontWeight: '700', color: '#1E3A8A', marginBottom: 8 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: '#1E293B', marginBottom: 6 },
  dropdownBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#7C3AED', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8 },
  dropdownBtnText: { fontSize: 13, color: '#FFFFFF', fontWeight: '600', flex: 1, marginRight: 8 },
  inputBox: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, fontSize: 13, color: '#1E293B' },
  purpleSearchBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#6366F1', paddingVertical: 10, borderRadius: 8 },
  purpleSearchBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  controlsBar: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, paddingHorizontal: 2 },
  perPagePill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#7C3AED', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, gap: 4 },
  perPagePillText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  perPageLabel: { fontSize: 12, color: '#334155', marginLeft: 6, fontWeight: '500' },
  actionIconsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionCircleBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', elevation: 2 },
  tableSearchWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, marginBottom: 12 },
  tableSearchInput: { flex: 1, fontSize: 12, color: '#1E293B', padding: 0 },
  cardsContainer: { gap: 10 },
  recordCard: { backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', padding: 14, elevation: 2 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  indexBadge: { backgroundColor: '#EEF2FF', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  indexBadgeText: { fontSize: 12, fontWeight: '800', color: '#4F46E5' },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  cardSubtitle: { fontSize: 12, color: '#64748B', marginTop: 1 },
  amountPill: { backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#A7F3D0', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  amountPillText: { fontSize: 11, fontWeight: '700', color: '#059669' },
  cardDetailsBox: { backgroundColor: '#F8FAFC', borderRadius: 8, padding: 10, gap: 6 },
  cardDetailRow: { flexDirection: 'row', alignItems: 'flex-start' },
  cardDetailKey: { fontSize: 12, color: '#64748B', fontWeight: '600', width: 110, textTransform: 'capitalize' },
  cardDetailVal: { fontSize: 12, color: '#1E293B', fontWeight: '500', flex: 1 },
  viewPayslipBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#CCFBF1', borderWidth: 1, borderColor: '#99F6E4', borderRadius: 8, paddingVertical: 8, marginTop: 10 },
  viewPayslipBtnText: { fontSize: 12, fontWeight: '700', color: '#0D9488' },
  loadingBox: { alignItems: 'center', padding: 30, gap: 8 },
  loadingText: { fontSize: 12, color: '#64748B' },
  emptyBox: { backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', padding: 24, alignItems: 'center' },
  emptyText: { fontSize: 13, color: '#64748B', fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'center', padding: 24 },
  pickerModalCard: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, maxHeight: '70%' },
  pickerTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 10 },
  pickerList: { maxHeight: 320 },
  pickerItem: { paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  pickerItemText: { fontSize: 13, color: '#1E293B', fontWeight: '500' },
});
