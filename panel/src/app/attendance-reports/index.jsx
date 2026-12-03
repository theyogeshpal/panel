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
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { enterpriseModulesService } from '../../services/enterpriseModulesService';
import { authService } from '../../services/authService';
import { exportListToCSV } from '../../utils/csvGenerator';
import PaginationBar from '../../components/PaginationBar';

// 3 Official Sub-Pages from Web Portal
const SUB_TABS = [
  { id: 'daily', label: 'Daily Attendances', icon: 'time-outline' },
  { id: 'date_wise', label: 'Date wise Attendances', icon: 'calendar-outline' },
  { id: 'monthly', label: 'Monthly Attendances', icon: 'stats-chart-outline' },
];

const COLLEGES_LIST = [
  'Select Institute/College/University...',
  'College of Forestry',
  'College of Hill Agriculture',
  'College of Horticulture',
  'Institute of Medicinal and Aromatic Plant',
  'Institute of Food Science and Technology',
  'VCSG UUHF Bharsar (Main Campus)',
];

const DEPARTMENTS_LIST = [
  'Select Department...',
  'Basic and Social Sciences',
  'Basic and Social Sciences, Computer Section',
  'Dean Office',
  'Plant Pathology',
  'Accounts Office',
  'Registrar Office',
  'Vegetable Science',
  'Fruit Science',
];

const EMPLOYEES_LIST = [
  'Select Employee...',
  'Dr. John Cena',
  'Dr. Gargi Goswami',
  'Mr. Dhan Singh Negi',
  'Prof. Ramesh Sharma',
  'Er. Saurabh Singh Rawat',
  'Mr. Arpan R Rao',
  'Dr. Vipin Kumar',
  'Dr. Manoj Kumar Riyal',
  'Dr. Rajesh Kumar prasad',
  'Mr. Vinod Kumar',
];

// Official Leave Symbols with Colors
const LEAVE_SYMBOLS = [
  { code: 'SV', label: 'Summer Vacation', bg: '#EA580C', color: '#FFFFFF' },
  { code: 'WV', label: 'Winter Vacation', bg: '#0891B2', color: '#FFFFFF' },
  { code: 'HL', label: 'Holiday Leave', bg: '#7C3AED', color: '#FFFFFF' },
  { code: 'SL', label: 'Special Leave', bg: '#DB2777', color: '#FFFFFF' },
  { code: 'PH', label: 'Public Holiday', bg: '#059669', color: '#FFFFFF' },
  { code: 'DL', label: 'Duty Leave', bg: '#2563EB', color: '#FFFFFF' },
  { code: 'WO', label: 'Week Off', bg: '#1D4ED8', color: '#FFFFFF' },
  { code: 'CO', label: 'Compensatory Off', bg: '#D97706', color: '#FFFFFF' },
  { code: 'H', label: 'Holiday', bg: '#F59E0B', color: '#FFFFFF' },
  { code: 'CL', label: 'Casual Leave', bg: '#0284C7', color: '#FFFFFF' },
  { code: 'EL', label: 'Earned Leave', bg: '#10B981', color: '#FFFFFF' },
  { code: 'ML', label: 'Medical Leave', bg: '#DC2626', color: '#FFFFFF' },
];

export default function AttendanceReportsScreen() {
  const currentUser = authService.getUser();
  const isEmployee = currentUser?.role_id === 2;
  const [activeTab, setActiveTab] = useState('daily');
  const [toast, setToast] = useState(null);

  // Daily Attendances State (Screenshot 1)
  const [dailyDate, setDailyDate] = useState('28-11-2026');
  const [dailyRecords, setDailyRecords] = useState([]);
  const [dailyLoading, setDailyLoading] = useState(true);
  const [dailySearch, setDailySearch] = useState('');
  const [dailyPerPage, setDailyPerPage] = useState(10);
  const [dailyPage, setDailyPage] = useState(1);

  // Date Wise Attendances State (Screenshot 2)
  const [dwCollege, setDwCollege] = useState('Select Institute/College/University...');
  const [dwDept, setDwDept] = useState('Select Department...');
  const [dwEmployee, setDwEmployee] = useState('Select Employee...');
  const [dwStartDate, setDwStartDate] = useState('01-11-2026');
  const [dwEndDate, setDwEndDate] = useState('30-11-2026');
  const [dwRecords, setDwRecords] = useState([]);
  const [dwLoading, setDwLoading] = useState(false);
  const [dwSearched, setDwSearched] = useState(false);
  const [dwSearch, setDwSearch] = useState('');
  const [dwPerPage, setDwPerPage] = useState(10);
  const [dwPage, setDwPage] = useState(1);

  // Monthly Attendances State (Screenshot 3)
  const [monthlyMonth, setMonthlyMonth] = useState('November-2026');
  const [monthlyCollege, setMonthlyCollege] = useState('Select Institute/College/University...');
  const [monthlyEmployee, setMonthlyEmployee] = useState('Select Employee...');
  const [monthlyLoading, setMonthlyLoading] = useState(false);
  const [monthlySearched, setMonthlySearched] = useState(false);
  const [monthlySearch, setMonthlySearch] = useState('');
  const [showFullFormModal, setShowFullFormModal] = useState(false);

  // Dropdown Pickers Modal
  const [pickerModal, setPickerModal] = useState({ visible: false, type: '', title: '', options: [] });
  const [perPageModal, setPerPageModal] = useState({ visible: false, target: '' });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  // Load Daily records
  const loadDailyData = async (manual = false) => {
    setDailyLoading(true);
    try {
      const res = await enterpriseModulesService.getDailyAttendances({ date: dailyDate }, manual);
      setDailyRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading daily attendances:', e);
    } finally {
      setDailyLoading(false);
    }
  };

  useEffect(() => {
    loadDailyData(false);
  }, [dailyDate]);

  // Handle Date Wise Search
  const handleSearchDateWise = async () => {
    setDwLoading(true);
    setDwSearched(true);
    try {
      const res = await enterpriseModulesService.getDateWiseAttendances({
        college: dwCollege !== 'Select Institute/College/University...' ? dwCollege : '',
        department: dwDept !== 'Select Department...' ? dwDept : '',
        employee: dwEmployee !== 'Select Employee...' ? dwEmployee : '',
        start_date: dwStartDate,
        end_date: dwEndDate,
      });
      setDwRecords(res.data || []);
      showToast('Date wise attendance loaded.');
    } catch (e) {
      console.warn('Error fetching date wise:', e);
    } finally {
      setDwLoading(false);
    }
  };

  // Handle Monthly Get
  const handleGetMonthly = () => {
    setMonthlyLoading(true);
    setMonthlySearched(true);
    setTimeout(() => {
      setMonthlyLoading(false);
      showToast('Monthly attendance grid loaded for ' + monthlyMonth);
    }, 400);
  };

  // Filtered Daily Records
  const filteredDaily = useMemo(() => {
    const q = dailySearch.toLowerCase().trim();
    if (!q) return dailyRecords;
    return dailyRecords.filter(
      (r) =>
        (r.employee_name || '').toLowerCase().includes(q) ||
        (r.college_name || '').toLowerCase().includes(q) ||
        (r.status || '').toLowerCase().includes(q)
    );
  }, [dailyRecords, dailySearch]);

  const totalDailyPages = Math.ceil(filteredDaily.length / dailyPerPage) || 1;
  const paginatedDaily = useMemo(() => {
    const start = (dailyPage - 1) * dailyPerPage;
    return filteredDaily.slice(start, start + dailyPerPage);
  }, [filteredDaily, dailyPage, dailyPerPage]);

  // Filtered Date Wise Records
  const filteredDw = useMemo(() => {
    const q = dwSearch.toLowerCase().trim();
    if (!q) return dwRecords;
    return dwRecords.filter(
      (r) =>
        (r.employee_name || '').toLowerCase().includes(q) ||
        (r.college_name || '').toLowerCase().includes(q) ||
        (r.date || '').toLowerCase().includes(q)
    );
  }, [dwRecords, dwSearch]);

  const totalDwPages = Math.ceil(filteredDw.length / dwPerPage) || 1;
  const paginatedDw = useMemo(() => {
    const start = (dwPage - 1) * dwPerPage;
    return filteredDw.slice(start, start + dwPerPage);
  }, [filteredDw, dwPage, dwPerPage]);

  // Export CSV Handlers
  const handleExportCSV = async (dataset, filename) => {
    if (!dataset || dataset.length === 0) {
      showToast('No records available to export.');
      return;
    }
    await exportListToCSV(dataset, filename);
    showToast('Exported CSV file successfully.');
  };

  // Print PDF Handler
  const handlePrintPdf = async (title, dataset, columns) => {
    if (!dataset || dataset.length === 0) {
      showToast('No data available to print.');
      return;
    }
    try {
      const headersHtml = columns.map((c) => `<th>${c.label}</th>`).join('');
      const rowsHtml = dataset
        .map(
          (r, idx) => `
        <tr>
          ${columns.map((c) => `<td>${r[c.key] || '—'}</td>`).join('')}
        </tr>`
        )
        .join('');

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>${title}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; padding: 20px; color: #1e293b; }
            .header { text-align: center; border-bottom: 2px solid #6366f1; padding-bottom: 12px; margin-bottom: 16px; }
            .title { font-size: 20px; font-weight: 700; color: #4338ca; }
            .subtitle { font-size: 13px; color: #64748b; margin-top: 4px; }
            table { width: 100%; border-collapse: collapse; margin-top: 14px; font-size: 11px; }
            th { background-color: #6366f1; color: #ffffff; padding: 8px 6px; text-align: left; }
            td { border-bottom: 1px solid #e2e8f0; padding: 7px 6px; }
            tr:nth-child(even) { background-color: #f8fafc; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="title">UUHF HRMS - ${title}</div>
            <div class="subtitle">Veer Chandra Singh Garhwali Uttarakhand University of Horticulture & Forestry</div>
            <div class="subtitle">Generated: ${new Date().toLocaleString('en-IN')} | Total Records: ${dataset.length}</div>
          </div>
          <table>
            <thead><tr>${headersHtml}</tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: title, UTI: 'com.adobe.pdf' });
      } else {
        await Print.printAsync({ uri });
      }
    } catch (err) {
      console.error('Print PDF error:', err);
      Alert.alert('Print Error', 'Could not generate report.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="light" backgroundColor="#0F172A" />

      {/* Top App Header */}
      <View style={styles.topHeader}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={styles.topHeaderTitleBox}>
          <Text style={styles.topHeaderTitle}>Attendance Reports</Text>
          <Text style={styles.topHeaderSubtitle}>HRMS Enterprise Portal • Registers & Analytics</Text>
        </View>
      </View>

      {/* Toast Notification */}
      {toast && (
        <View style={styles.toastWrap}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}

      {/* Sub-Pages Tab Bar */}
      <View style={styles.subTabBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subTabScroll}>
          {SUB_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.subTabBtn, isActive && styles.subTabBtnActive]}
                activeOpacity={0.8}
                onPress={() => setActiveTab(tab.id)}
              >
                <Ionicons
                  name={tab.icon}
                  size={15}
                  color={isActive ? '#FFFFFF' : '#94A3B8'}
                  style={{ marginRight: 6 }}
                />
                <Text style={[styles.subTabText, isActive && styles.subTabTextActive]}>{tab.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* =========================================================================
            TAB 1: DAILY ATTENDANCES (Mobile Card View)
           ========================================================================= */}
        {activeTab === 'daily' && (
          <View>
            {/* Top Blue Banner */}
            <View style={styles.dailyBanner}>
              <Text style={styles.dailyBannerTitle}>Daily Attendances</Text>
            </View>

            {/* Date Filter Box */}
            <View style={styles.dailyFilterCard}>
              <Text style={styles.filterFieldLabel}>Select Date</Text>
              <View style={styles.datePickerInputWrap}>
                <TextInput
                  style={styles.datePickerInput}
                  value={dailyDate}
                  onChangeText={setDailyDate}
                  placeholder="Select Date"
                  placeholderTextColor="#94A3B8"
                />
                <Ionicons name="calendar-outline" size={17} color="#6366F1" />
              </View>

              <TouchableOpacity
                style={styles.dailySearchBtn}
                activeOpacity={0.85}
                onPress={() => loadDailyData(true)}
              >
                <Ionicons name="search" size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.dailySearchBtnText}>Search</Text>
              </TouchableOpacity>
            </View>

            {/* Controls Bar */}
            <View style={styles.tableControlsRow}>
              <View style={styles.recordsPerPageWrap}>
                <TouchableOpacity
                  style={styles.perPagePill}
                  activeOpacity={0.8}
                  onPress={() => setPerPageModal({ visible: true, target: 'daily' })}
                >
                  <Text style={styles.perPagePillText}>{dailyPerPage}</Text>
                  <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
                </TouchableOpacity>
                <Text style={styles.recordsPerPageLabel}>records per page</Text>
              </View>

              <View style={styles.tableActionsRight}>
                <View style={styles.searchBoxWrap}>
                  <Text style={styles.searchLabel}>Search</Text>
                  <TextInput
                    style={styles.tableSearchInput}
                    value={dailySearch}
                    onChangeText={(t) => {
                      setDailySearch(t);
                      setDailyPage(1);
                    }}
                    placeholder=""
                    placeholderTextColor="#94A3B8"
                  />
                </View>

                <View style={styles.iconButtonsGroup}>
                  <TouchableOpacity
                    style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                    onPress={() =>
                      handlePrintPdf('Daily Attendances', filteredDaily, [
                        { key: 'employee_name', label: 'EMPLOYEE' },
                        { key: 'college_name', label: 'COLLEGE/INSTITUTE/UNIVERSITY' },
                        { key: 'date', label: 'DATE' },
                        { key: 'status', label: 'STATUS' },
                        { key: 'clock_in', label: 'CLOCK IN' },
                        { key: 'clock_out', label: 'CLOCK OUT' },
                        { key: 'early_in', label: 'EARLY IN' },
                        { key: 'late_in', label: 'LATE IN' },
                        { key: 'early_leaving', label: 'EARLY LEAVING' },
                      ])
                    }
                  >
                    <Ionicons name="document-text" size={15} color="#FFFFFF" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                    onPress={() => handleExportCSV(filteredDaily, 'Daily_Attendances')}
                  >
                    <Ionicons name="grid" size={15} color="#FFFFFF" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                    onPress={() =>
                      handlePrintPdf('Daily Attendances', filteredDaily, [
                        { key: 'employee_name', label: 'EMPLOYEE' },
                        { key: 'college_name', label: 'COLLEGE' },
                        { key: 'date', label: 'DATE' },
                        { key: 'status', label: 'STATUS' },
                        { key: 'clock_in', label: 'CLOCK IN' },
                        { key: 'clock_out', label: 'CLOCK OUT' },
                      ])
                    }
                  >
                    <Ionicons name="print" size={15} color="#FFFFFF" />
                  </TouchableOpacity>


                </View>
              </View>
            </View>

            {/* DAILY ATTENDANCE CARDS LIST (Mobile Card View) */}
            {dailyLoading ? (
              <View style={styles.cardsLoadingWrap}>
                <ActivityIndicator size="small" color="#6366F1" />
                <Text style={styles.cardsLoadingText}>Loading daily attendances...</Text>
              </View>
            ) : paginatedDaily.length === 0 ? (
              <View style={styles.cardEmptyBox}>
                <Ionicons name="time-outline" size={36} color="#CBD5E1" style={{ marginBottom: 8 }} />
                <Text style={styles.cardEmptyText}>No daily attendance records found</Text>
              </View>
            ) : (
              paginatedDaily.map((row, idx) => {
                const sNo = (dailyPage - 1) * dailyPerPage + idx + 1;
                const isPresent = row.status === 'P';
                const isAbsent = row.status === 'A';
                const isLeave = row.status === 'CL' || row.status === 'ML' || row.status === 'EL';

                return (
                  <View key={row.id || idx} style={styles.recordCard}>
                    {/* Top Row: S.No + Employee Name + Status Badge */}
                    <View style={styles.cardTopRow}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}>
                        <View style={styles.cardSnoBadge}>
                          <Text style={styles.cardSnoText}>#{sNo}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cardMainTitle} numberOfLines={1}>
                            {row.employee_name}
                          </Text>
                          <Text style={styles.cardSubText}>{row.college_name || 'VCSG UUHF'}</Text>
                        </View>
                      </View>

                      <View
                        style={[
                          styles.statusBadge,
                          isPresent && styles.statusBadgePresent,
                          isAbsent && styles.statusBadgeAbsent,
                          isLeave && styles.statusBadgeLeave,
                          !isPresent && !isAbsent && !isLeave && styles.statusBadgeNeutral,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeText,
                            isPresent && styles.statusBadgeTextPresent,
                            isAbsent && styles.statusBadgeTextAbsent,
                            isLeave && styles.statusBadgeTextLeave,
                            !isPresent && !isAbsent && !isLeave && styles.statusBadgeTextNeutral,
                          ]}
                        >
                          {isPresent
                            ? 'Present'
                            : isAbsent
                            ? 'Absent'
                            : row.status === '---'
                            ? 'Not Marked'
                            : row.status}
                        </Text>
                      </View>
                    </View>

                    {/* Middle Details Box */}
                    <View style={styles.cardDetailsBox}>
                      <View style={styles.cardDetailsGrid}>
                        <View style={styles.cardGridCol}>
                          <Text style={styles.cardDetailLabel}>Date</Text>
                          <Text style={styles.cardDetailValueDate}>{row.date || dailyDate}</Text>
                        </View>

                        <View style={styles.cardGridCol}>
                          <Text style={styles.cardDetailLabel}>Clock In</Text>
                          <Text style={[styles.cardDetailValueBold, isPresent && { color: '#059669' }]}>
                            {row.clock_in || '---'}
                          </Text>
                        </View>

                        <View style={styles.cardGridCol}>
                          <Text style={styles.cardDetailLabel}>Clock Out</Text>
                          <Text style={[styles.cardDetailValueBold, isPresent && { color: '#0284C7' }]}>
                            {row.clock_out || '---'}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.cardDetailDivider} />

                      <View style={styles.cardDetailsGrid}>
                        <View style={styles.cardGridCol}>
                          <Text style={styles.cardDetailLabel}>Early In</Text>
                          <Text style={styles.cardDetailValue}>{row.early_in || '---'}</Text>
                        </View>

                        <View style={styles.cardGridCol}>
                          <Text style={styles.cardDetailLabel}>Late In</Text>
                          <Text style={[styles.cardDetailValue, row.late_in !== '---' && { color: '#DC2626' }]}>
                            {row.late_in || '---'}
                          </Text>
                        </View>

                        <View style={styles.cardGridCol}>
                          <Text style={styles.cardDetailLabel}>Early Leaving</Text>
                          <Text style={styles.cardDetailValue}>{row.early_leaving || '---'}</Text>
                        </View>
                      </View>
                    </View>
                  </View>
                );
              })
            )}

            {/* Pagination Controls */}
            <View style={styles.paginationRow}>
              <Text style={styles.paginationInfoText}>
                Showing {filteredDaily.length === 0 ? 0 : (dailyPage - 1) * dailyPerPage + 1} to{' '}
                {Math.min(dailyPage * dailyPerPage, filteredDaily.length)} of {filteredDaily.length} entries
              </Text>

              <PaginationBar
                currentPage={dailyPage}
                totalPages={totalDailyPages}
                totalRecords={filteredDaily.length}
                onPageChange={setDailyPage}
              />
            </View>
          </View>
        )}

        {/* =========================================================================
            TAB 2: DATE WISE ATTENDANCE (Mobile Card View)
           ========================================================================= */}
        {activeTab === 'date_wise' && (
          <View>
            {/* Top Purple Banner */}
            <View style={styles.purpleBanner}>
              <View style={styles.bannerIconBox}>
                <Ionicons name="time-outline" size={20} color="#FFFFFF" />
              </View>
              <View>
                <Text style={styles.bannerTitle}>Date Wise Attendance</Text>
                <Text style={styles.bannerSubtitle}>Manage and view details for Date Wise Attendance</Text>
              </View>
            </View>

            {/* Filter Form Card */}
            <View style={styles.filterCard}>
              {!isEmployee && (
              <View style={styles.formRow}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Institute/College/University *</Text>
                  <TouchableOpacity
                    style={styles.purpleDropdownBtn}
                    activeOpacity={0.8}
                    onPress={() =>
                      setPickerModal({
                        visible: true,
                        type: 'dwCollege',
                        title: 'Select Institute/College/University',
                        options: COLLEGES_LIST,
                      })
                    }
                  >
                    <Text style={styles.purpleDropdownBtnText} numberOfLines={1}>
                      {dwCollege}
                    </Text>
                    <Ionicons name="chevron-down" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Department *</Text>
                  <TouchableOpacity
                    style={styles.purpleDropdownBtn}
                    activeOpacity={0.8}
                    onPress={() =>
                      setPickerModal({
                        visible: true,
                        type: 'dwDept',
                        title: 'Select Department',
                        options: DEPARTMENTS_LIST,
                      })
                    }
                  >
                    <Text style={styles.purpleDropdownBtnText} numberOfLines={1}>
                      {dwDept}
                    </Text>
                    <Ionicons name="chevron-down" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Employee *</Text>
                  <TouchableOpacity
                    style={styles.purpleDropdownBtn}
                    activeOpacity={0.8}
                    onPress={() =>
                      setPickerModal({
                        visible: true,
                        type: 'dwEmployee',
                        title: 'Select Employee',
                        options: EMPLOYEES_LIST,
                      })
                    }
                  >
                    <Text style={styles.purpleDropdownBtnText} numberOfLines={1}>
                      {dwEmployee}
                    </Text>
                    <Ionicons name="chevron-down" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>

              )}
              {/* Row 2: Dates */}
              <View style={styles.formRow}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Start Date *</Text>
                  <View style={styles.datePickerInputWrap}>
                    <TextInput
                      style={styles.datePickerInput}
                      value={dwStartDate}
                      onChangeText={setDwStartDate}
                      placeholder="Select Date"
                      placeholderTextColor="#94A3B8"
                    />
                    <Ionicons name="calendar-outline" size={17} color="#6366F1" />
                  </View>
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>End Date *</Text>
                  <View style={styles.datePickerInputWrap}>
                    <TextInput
                      style={styles.datePickerInput}
                      value={dwEndDate}
                      onChangeText={setDwEndDate}
                      placeholder="Select Date"
                      placeholderTextColor="#94A3B8"
                    />
                    <Ionicons name="calendar-outline" size={17} color="#6366F1" />
                  </View>
                </View>
              </View>

              {/* Search Button */}
              <TouchableOpacity
                style={styles.searchSubmitBtn}
                activeOpacity={0.85}
                onPress={handleSearchDateWise}
              >
                <Ionicons name="search" size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.searchSubmitBtnText}>Search</Text>
              </TouchableOpacity>
            </View>

            {/* Controls Bar */}
            <View style={styles.tableControlsRow}>
              <View style={styles.recordsPerPageWrap}>
                <TouchableOpacity
                  style={styles.perPagePill}
                  activeOpacity={0.8}
                  onPress={() => setPerPageModal({ visible: true, target: 'dw' })}
                >
                  <Text style={styles.perPagePillText}>{dwPerPage}</Text>
                  <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
                </TouchableOpacity>
                <Text style={styles.recordsPerPageLabel}>records per page</Text>
              </View>

              <View style={styles.tableActionsRight}>
                <View style={styles.searchBoxWrap}>
                  <Text style={styles.searchLabel}>Search</Text>
                  <TextInput
                    style={styles.tableSearchInput}
                    value={dwSearch}
                    onChangeText={(t) => {
                      setDwSearch(t);
                      setDwPage(1);
                    }}
                    placeholder=""
                    placeholderTextColor="#94A3B8"
                  />
                </View>

                <View style={styles.iconButtonsGroup}>
                  <TouchableOpacity
                    style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                    onPress={() => handleExportCSV(filteredDw, 'Date_Wise_Attendance')}
                  >
                    <Ionicons name="document-text" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                    onPress={() => handleExportCSV(filteredDw, 'Date_Wise_Attendance')}
                  >
                    <Ionicons name="grid" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                    onPress={() => handleExportCSV(filteredDw, 'Date_Wise_Attendance')}
                  >
                    <Ionicons name="print" size={15} color="#FFFFFF" />
                  </TouchableOpacity>

                </View>
              </View>
            </View>

            {/* DATE WISE ATTENDANCE CARDS LIST (Mobile Card View) */}
            {dwLoading ? (
              <View style={styles.cardsLoadingWrap}>
                <ActivityIndicator size="small" color="#6366F1" />
                <Text style={styles.cardsLoadingText}>Loading date wise attendances...</Text>
              </View>
            ) : paginatedDw.length === 0 ? (
              <View style={styles.cardEmptyBox}>
                <Ionicons name="calendar-outline" size={36} color="#CBD5E1" style={{ marginBottom: 8 }} />
                <Text style={styles.cardEmptyText}>No data available in table</Text>
              </View>
            ) : (
              paginatedDw.map((row, idx) => {
                const sNo = (dwPage - 1) * dwPerPage + idx + 1;
                const isPresent = row.status === 'P';

                return (
                  <View key={row.id || idx} style={styles.recordCard}>
                    <View style={styles.cardTopRow}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}>
                        <View style={styles.cardSnoBadge}>
                          <Text style={styles.cardSnoText}>#{sNo}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cardMainTitle} numberOfLines={1}>
                            {row.employee_name}
                          </Text>
                          <Text style={styles.cardSubText}>{row.college_name}</Text>
                        </View>
                      </View>

                      <View style={[styles.statusBadge, isPresent ? styles.statusBadgePresent : styles.statusBadgeNeutral]}>
                        <Text style={[styles.statusBadgeText, isPresent ? styles.statusBadgeTextPresent : styles.statusBadgeTextNeutral]}>
                          {row.status}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardDetailsBox}>
                      <View style={styles.cardDetailsGrid}>
                        <View style={styles.cardGridCol}>
                          <Text style={styles.cardDetailLabel}>Date</Text>
                          <Text style={styles.cardDetailValueDate}>{row.date}</Text>
                        </View>
                        <View style={styles.cardGridCol}>
                          <Text style={styles.cardDetailLabel}>Clock In</Text>
                          <Text style={styles.cardDetailValueBold}>{row.clock_in}</Text>
                        </View>
                        <View style={styles.cardGridCol}>
                          <Text style={styles.cardDetailLabel}>Clock Out</Text>
                          <Text style={styles.cardDetailValueBold}>{row.clock_out}</Text>
                        </View>
                      </View>

                      <View style={styles.cardDetailDivider} />

                      <View style={styles.cardDetailsGrid}>
                        <View style={styles.cardGridCol}>
                          <Text style={styles.cardDetailLabel}>Early In</Text>
                          <Text style={styles.cardDetailValue}>{row.early_in}</Text>
                        </View>
                        <View style={styles.cardGridCol}>
                          <Text style={styles.cardDetailLabel}>Late In</Text>
                          <Text style={styles.cardDetailValue}>{row.late_in}</Text>
                        </View>
                        <View style={styles.cardGridCol}>
                          <Text style={styles.cardDetailLabel}>Early Leaving</Text>
                          <Text style={styles.cardDetailValue}>{row.early_leaving}</Text>
                        </View>
                      </View>
                    </View>
                  </View>
                );
              })
            )}

            {/* Pagination Controls */}
            <View style={styles.paginationRow}>
              <Text style={styles.paginationInfoText}>
                Showing {filteredDw.length === 0 ? 0 : (dwPage - 1) * dwPerPage + 1} to{' '}
                {Math.min(dwPage * dwPerPage, filteredDw.length)} of {filteredDw.length} entries
              </Text>

              <PaginationBar
                currentPage={dwPage}
                totalPages={totalDwPages}
                totalRecords={filteredDw.length}
                onPageChange={setDwPage}
              />
            </View>
          </View>
        )}

        {/* =========================================================================
            TAB 3: MONTHLY ATTENDANCE INFO (Mobile Card View)
           ========================================================================= */}
        {activeTab === 'monthly' && (
          <View>
            {/* Top Purple Banner */}
            <View style={styles.purpleBanner}>
              <View style={styles.bannerIconBox}>
                <Ionicons name="time-outline" size={20} color="#FFFFFF" />
              </View>
              <View>
                <Text style={styles.bannerTitle}>Monthly Attendance Info</Text>
                <Text style={styles.bannerSubtitle}>Manage and view details for Monthly Attendance Info</Text>
              </View>
            </View>

            {/* Filter Section Card */}
            <View style={styles.filterCard}>
              <View style={styles.monthlyHeaderBar}>
                <Text style={styles.monthlyHeaderBarText}>{monthlyMonth}</Text>
              </View>

              <View style={{ padding: 12 }}>
                <View style={styles.formRow}>
                  <View style={[styles.formCol, { minWidth: 160 }]}>
                    <View style={styles.datePickerInputWrap}>
                      <Ionicons name="calendar-outline" size={17} color="#6366F1" style={{ marginRight: 6 }} />
                      <TextInput
                        style={[styles.datePickerInput, { borderWidth: 0, paddingHorizontal: 0 }]}
                        value={monthlyMonth}
                        onChangeText={setMonthlyMonth}
                        placeholder="Month-Year"
                        placeholderTextColor="#94A3B8"
                      />
                    </View>
                  </View>

                  <View style={styles.formCol}>
                    <TouchableOpacity
                      style={styles.purpleDropdownBtn}
                      activeOpacity={0.8}
                      onPress={() =>
                        setPickerModal({
                          visible: true,
                          type: 'monthlyCollege',
                          title: 'Select College/Institute/University',
                          options: COLLEGES_LIST,
                        })
                      }
                    >
                      <Text style={styles.purpleDropdownBtnText} numberOfLines={1}>
                        {monthlyCollege}
                      </Text>
                      <Ionicons name="chevron-down" size={15} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.formCol}>
                    <TouchableOpacity
                      style={styles.purpleDropdownBtn}
                      activeOpacity={0.8}
                      onPress={() =>
                        setPickerModal({
                          visible: true,
                          type: 'monthlyEmployee',
                          title: 'Select Employee',
                          options: EMPLOYEES_LIST,
                        })
                      }
                    >
                      <Text style={styles.purpleDropdownBtnText} numberOfLines={1}>
                        {monthlyEmployee}
                      </Text>
                      <Ionicons name="chevron-down" size={15} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Buttons Row */}
                <View style={styles.monthlyButtonsRow}>
                  <TouchableOpacity style={styles.monthlyGetBtn} activeOpacity={0.85} onPress={handleGetMonthly}>
                    <Ionicons name="checkmark-done" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.monthlyGetBtnText}>Get</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.leaveSymbolsBtn}
                    activeOpacity={0.8}
                    onPress={() => setShowFullFormModal(true)}
                  >
                    <Ionicons name="information-circle-outline" size={16} color="#6366F1" style={{ marginRight: 6 }} />
                    <Text style={styles.leaveSymbolsBtnText}>Leave Symbols & Full Form</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Leave Symbols Guide (Legend Pills) */}
            <View style={styles.symbolsGuideCard}>
              <View style={styles.symbolsGuideHeader}>
                <Ionicons name="pricetag" size={14} color="#EA580C" style={{ marginRight: 6 }} />
                <Text style={styles.symbolsGuideTitle}>Leave Symbols Guide:</Text>
              </View>

              <View style={styles.symbolsPillsWrap}>
                {LEAVE_SYMBOLS.map((sym, idx) => (
                  <View key={idx} style={[styles.symbolPill, { backgroundColor: sym.bg }]}>
                    <Text style={styles.symbolPillText}>
                      {sym.code} : {sym.label}
                    </Text>
                  </View>
                ))}
              </View>

              <TouchableOpacity
                style={styles.viewFullFormBtn}
                activeOpacity={0.85}
                onPress={() => setShowFullFormModal(true)}
              >
                <Ionicons name="grid-outline" size={14} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.viewFullFormBtnText}>View Full Form Table</Text>
              </TouchableOpacity>
            </View>

            {/* Monthly Register Card View */}
            {!monthlySearched ? (
              <View style={styles.cardEmptyBox}>
                <Ionicons name="calendar" size={36} color="#CBD5E1" style={{ marginBottom: 8 }} />
                <Text style={styles.cardEmptyText}>
                  Please select College/Employee and Month, then click Get
                </Text>
              </View>
            ) : monthlyLoading ? (
              <View style={styles.cardsLoadingWrap}>
                <ActivityIndicator size="small" color="#6366F1" />
                <Text style={styles.cardsLoadingText}>Loading monthly attendance summary...</Text>
              </View>
            ) : (
              <View style={styles.recordCard}>
                <View style={styles.cardTopRow}>
                  <View>
                    <Text style={styles.cardMainTitle}>
                      {monthlyEmployee !== 'Select Employee...' ? monthlyEmployee : 'Mr. Arpan R Rao'}
                    </Text>
                    <Text style={styles.cardSubText}>{monthlyMonth} • Attendance Register</Text>
                  </View>
                  <View style={[styles.statusBadge, styles.statusBadgePresent]}>
                    <Text style={[styles.statusBadgeText, styles.statusBadgeTextPresent]}>22 Days Present</Text>
                  </View>
                </View>

                {/* Monthly Stats Summary Bar */}
                <View style={styles.monthlyStatsBar}>
                  <View style={styles.monthlyStatItem}>
                    <Text style={styles.monthlyStatNum}>22</Text>
                    <Text style={styles.monthlyStatLabel}>Present (P)</Text>
                  </View>
                  <View style={styles.monthlyStatItem}>
                    <Text style={[styles.monthlyStatNum, { color: '#2563EB' }]}>8</Text>
                    <Text style={styles.monthlyStatLabel}>Week-Off (WO)</Text>
                  </View>
                  <View style={styles.monthlyStatItem}>
                    <Text style={[styles.monthlyStatNum, { color: '#EA580C' }]}>1</Text>
                    <Text style={styles.monthlyStatLabel}>Leave (CL)</Text>
                  </View>
                  <View style={styles.monthlyStatItem}>
                    <Text style={[styles.monthlyStatNum, { color: '#DC2626' }]}>0</Text>
                    <Text style={styles.monthlyStatLabel}>Absent (A)</Text>
                  </View>
                </View>

                {/* Day-by-day status chips */}
                <Text style={[styles.cardDetailLabel, { marginTop: 10, marginBottom: 8 }]}>Daily Breakdown:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {Array.from({ length: 30 }, (_, i) => {
                      const day = i + 1;
                      const isSunday = day % 7 === 1;
                      const isSat = day % 7 === 0;
                      const code = isSunday || isSat ? 'WO' : day === 12 ? 'CL' : 'P';
                      const bg = code === 'P' ? '#DCFCE7' : code === 'WO' ? '#DBEAFE' : '#FFEDD5';
                      const color = code === 'P' ? '#15803D' : code === 'WO' ? '#1D4ED8' : '#C2410C';

                      return (
                        <View key={i} style={[styles.dayChip, { backgroundColor: bg }]}>
                          <Text style={styles.dayChipNum}>{day}</Text>
                          <Text style={[styles.dayChipCode, { color }]}>{code}</Text>
                        </View>
                      );
                    })}
                  </View>
                </ScrollView>
              </View>
            )}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Full Form Modal */}
      <Modal visible={showFullFormModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.legendModalCard}>
            <View style={styles.legendModalHeader}>
              <Text style={styles.legendModalTitle}>Leave Symbols & Attendance Codes</Text>
              <TouchableOpacity onPress={() => setShowFullFormModal(false)}>
                <Ionicons name="close" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ padding: 16, maxHeight: 420 }} showsVerticalScrollIndicator={false}>
              {LEAVE_SYMBOLS.map((sym, i) => (
                <View key={i} style={styles.legendTableRow}>
                  <View style={[styles.legendCodeBadge, { backgroundColor: sym.bg }]}>
                    <Text style={styles.legendCodeBadgeText}>{sym.code}</Text>
                  </View>
                  <Text style={styles.legendFullFormText}>{sym.label}</Text>
                </View>
              ))}
              <View style={styles.legendTableRow}>
                <View style={[styles.legendCodeBadge, { backgroundColor: '#16A34A' }]}>
                  <Text style={styles.legendCodeBadgeText}>P</Text>
                </View>
                <Text style={styles.legendFullFormText}>Present</Text>
              </View>
              <View style={styles.legendTableRow}>
                <View style={[styles.legendCodeBadge, { backgroundColor: '#DC2626' }]}>
                  <Text style={styles.legendCodeBadgeText}>A</Text>
                </View>
                <Text style={styles.legendFullFormText}>Absent</Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Picker Modal */}
      <Modal visible={pickerModal.visible} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setPickerModal({ visible: false, type: '', title: '', options: [] })}
        >
          <View style={styles.pickerModalCard}>
            <Text style={styles.pickerTitle}>{pickerModal.title}</Text>
            <ScrollView style={styles.pickerList} keyboardShouldPersistTaps="handled">
              {pickerModal.options.map((opt, i) => {
                let isSelected = false;
                if (pickerModal.type === 'dwCollege') isSelected = dwCollege === opt;
                if (pickerModal.type === 'dwDept') isSelected = dwDept === opt;
                if (pickerModal.type === 'dwEmployee') isSelected = dwEmployee === opt;
                if (pickerModal.type === 'monthlyCollege') isSelected = monthlyCollege === opt;
                if (pickerModal.type === 'monthlyEmployee') isSelected = monthlyEmployee === opt;

                return (
                  <TouchableOpacity
                    key={i}
                    style={[styles.pickerItem, isSelected && styles.pickerItemSelected]}
                    onPress={() => {
                      if (pickerModal.type === 'dwCollege') setDwCollege(opt);
                      if (pickerModal.type === 'dwDept') setDwDept(opt);
                      if (pickerModal.type === 'dwEmployee') setDwEmployee(opt);
                      if (pickerModal.type === 'monthlyCollege') setMonthlyCollege(opt);
                      if (pickerModal.type === 'monthlyEmployee') setMonthlyEmployee(opt);
                      setPickerModal({ visible: false, type: '', title: '', options: [] });
                    }}
                  >
                    <Text style={[styles.pickerItemText, isSelected && styles.pickerItemTextSelected]}>
                      {opt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Records Per Page Modal */}
      <Modal visible={perPageModal.visible} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setPerPageModal({ visible: false, target: '' })}
        >
          <View style={[styles.pickerModalCard, { width: 140 }]}>
            {[10, 25, 50, 100].map((num) => (
              <TouchableOpacity
                key={num}
                style={styles.pickerItem}
                onPress={() => {
                  if (perPageModal.target === 'daily') {
                    setDailyPerPage(num);
                    setDailyPage(1);
                  } else {
                    setDwPerPage(num);
                    setDwPage(1);
                  }
                  setPerPageModal({ visible: false, target: '' });
                }}
              >
                <Text style={[styles.pickerItemText, { textAlign: 'center' }]}>{num}</Text>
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
  subTabBar: {
    backgroundColor: '#1E293B',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  subTabScroll: {
    flexDirection: 'row',
    gap: 8,
  },
  subTabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#0F172A',
  },
  subTabBtnActive: {
    backgroundColor: '#6366F1',
  },
  subTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  subTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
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

  /* Banners */
  dailyBanner: {
    backgroundColor: '#1E3A8A',
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  dailyBannerTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  purpleBanner: {
    backgroundColor: '#6366F1',
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  bannerIconBox: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  bannerSubtitle: {
    color: '#E0E7FF',
    fontSize: 11,
    marginTop: 2,
  },

  /* Filter Cards */
  dailyFilterCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginBottom: 14,
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  filterCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 14,
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  filterFieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 8,
  },
  datePickerInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    width: '100%',
    maxWidth: 320,
    marginBottom: 10,
  },
  datePickerInput: {
    flex: 1,
    fontSize: 13,
    color: '#1E293B',
    padding: 0,
  },
  dailySearchBtn: {
    backgroundColor: '#6366F1',
    paddingVertical: 8,
    paddingHorizontal: 24,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dailySearchBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  formRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
    marginBottom: 6,
  },
  formCol: {
    flex: 1,
    minWidth: 220,
    paddingHorizontal: 6,
    marginBottom: 8,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 6,
  },
  purpleDropdownBtn: {
    backgroundColor: '#7C3AED',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  purpleDropdownBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
    marginRight: 6,
  },
  searchSubmitBtn: {
    backgroundColor: '#6366F1',
    paddingVertical: 8,
    paddingHorizontal: 22,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    marginTop: 6,
  },
  searchSubmitBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  /* Controls Row */
  tableControlsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 12,
  },
  recordsPerPageWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  perPagePill: {
    backgroundColor: '#7C3AED',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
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
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  tableActionsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  searchBoxWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchLabel: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
    marginRight: 6,
  },
  tableSearchInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 4,
    width: 140,
    height: 32,
    fontSize: 13,
    color: '#1E293B',
    backgroundColor: '#FFFFFF',
  },
  iconButtonsGroup: {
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
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },

  /* MOBILE CARD VIEW STYLES */
  cardsLoadingWrap: {
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardsLoadingText: {
    marginTop: 8,
    color: '#64748B',
    fontSize: 13,
  },
  cardEmptyBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 36,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  cardEmptyText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '600',
    textAlign: 'center',
  },
  recordCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 12,
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  cardSnoBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginRight: 8,
  },
  cardSnoText: {
    color: '#4F46E5',
    fontSize: 12,
    fontWeight: '700',
  },
  cardMainTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  cardSubText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },

  /* Status Badges */
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusBadgePresent: {
    backgroundColor: '#DCFCE7',
  },
  statusBadgeTextPresent: {
    color: '#15803D',
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadgeAbsent: {
    backgroundColor: '#FEE2E2',
  },
  statusBadgeTextAbsent: {
    color: '#DC2626',
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadgeLeave: {
    backgroundColor: '#E0F2FE',
  },
  statusBadgeTextLeave: {
    color: '#0284C7',
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadgeNeutral: {
    backgroundColor: '#F1F5F9',
  },
  statusBadgeTextNeutral: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '600',
  },

  /* Details Grid */
  cardDetailsBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  cardDetailsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardGridCol: {
    flex: 1,
    alignItems: 'center',
  },
  cardDetailDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 8,
  },
  cardDetailLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  cardDetailValue: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '500',
  },
  cardDetailValueBold: {
    fontSize: 12,
    color: '#1E293B',
    fontWeight: '700',
  },
  cardDetailValueDate: {
    fontSize: 12,
    color: '#1E293B',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontWeight: '600',
  },

  /* Monthly Tab */
  monthlyHeaderBar: {
    backgroundColor: '#1E3A8A',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 6,
    marginBottom: 8,
  },
  monthlyHeaderBarText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  monthlyButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
  },
  monthlyGetBtn: {
    backgroundColor: '#6366F1',
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  monthlyGetBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  leaveSymbolsBtn: {
    backgroundColor: '#EDE9FE',
    borderWidth: 1,
    borderColor: '#DDD6FE',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  leaveSymbolsBtnText: {
    color: '#6366F1',
    fontSize: 13,
    fontWeight: '600',
  },

  /* Symbols Guide Legend */
  symbolsGuideCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 14,
    marginBottom: 14,
  },
  symbolsGuideHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  symbolsGuideTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  symbolsPillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  symbolPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  symbolPillText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  viewFullFormBtn: {
    backgroundColor: '#7C3AED',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  viewFullFormBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  /* Monthly Stats Bar */
  monthlyStatsBar: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 8,
    justifyContent: 'space-around',
    marginTop: 8,
  },
  monthlyStatItem: {
    alignItems: 'center',
  },
  monthlyStatNum: {
    fontSize: 16,
    fontWeight: '800',
    color: '#15803D',
  },
  monthlyStatLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 2,
  },
  dayChip: {
    width: 38,
    height: 48,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  dayChipNum: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },
  dayChipCode: {
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },

  /* Pagination */
  paginationRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    gap: 8,
  },
  paginationInfoText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },

  /* Full Form Legend Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  legendModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    width: '90%',
    maxWidth: 420,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6,
  },
  legendModalHeader: {
    backgroundColor: '#6366F1',
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  legendModalTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  legendTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  legendCodeBadge: {
    width: 32,
    height: 24,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  legendCodeBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  legendFullFormText: {
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '500',
  },

  /* Picker Modal */
  pickerModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    width: '85%',
    maxWidth: 320,
    maxHeight: 380,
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
    maxHeight: 280,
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
});
