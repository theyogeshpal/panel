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
import { exportListToCSV } from '../../utils/csvGenerator';
import { authService } from '../../services/authService';

const SUB_TABS = [
  { id: 'leave', label: 'Leave', icon: 'calendar-outline' },
  { id: 'leave_history', label: 'Leave History', icon: 'time-outline' },
  { id: 'remaining_leave', label: 'Remaining Leave', icon: 'hourglass-outline' },
  { id: 'remaining_leave_history', label: 'Remaining Leave History', icon: 'archive-outline' },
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
  'All Employees',
  'Mr. Dinesh Singh',
  'Dr. Savita Tantu',
  'Dr. Vipin Kumar',
  'Dr. Ajay Kumar Joshi',
  'Prof. Saraswati Prakash',
  'Mrs. Beena Negi',
];

const STATUS_LIST = ['All Status', 'Pending', 'Approved', 'Rejected', 'Cancelled'];
const YEARS_LIST = ['All Years', '2026-2027', '2025-2026', '2024-2025', '2023-2024'];

const getStatusStyle = (status) => {
  const s = (status || '').toLowerCase();
  if (s === 'approved') return { bg: '#DCFCE7', text: '#15803D', border: '#BBF7D0' };
  if (s === 'rejected' || s === 'cancelled') return { bg: '#FEE2E2', text: '#DC2626', border: '#FECACA' };
  return { bg: '#FEF3C7', text: '#D97706', border: '#FDE68A' };
};

export default function LeaveReportsScreen() {
  const { tab: initialTabParam } = useLocalSearchParams();
  const isEmployee = authService.getUser()?.role_id === 2;
  const visibleSubTabs = useMemo(
    () => (isEmployee ? SUB_TABS.filter((t) => t.id !== 'leave') : SUB_TABS),
    [isEmployee]
  );
  const validTabIds = useMemo(() => new Set(visibleSubTabs.map((t) => t.id)), [visibleSubTabs]);
  const [activeTab, setActiveTab] = useState(
    initialTabParam && validTabIds.has(String(initialTabParam))
      ? String(initialTabParam)
      : isEmployee
      ? 'leave_history'
      : 'leave'
  );
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (initialTabParam && validTabIds.has(String(initialTabParam))) {
      setActiveTab(String(initialTabParam));
    }
  }, [initialTabParam, validTabIds]);

  // 1. Leave Report
  const [leaveCollege, setLeaveCollege] = useState('All');
  const [leaveRecords, setLeaveRecords] = useState([]);
  const [leaveLoading, setLeaveLoading] = useState(false);
  const [leaveSearch, setLeaveSearch] = useState('');
  const [leavePerPage, setLeavePerPage] = useState(10);

  // 2. Leave History
  const [histCollege, setHistCollege] = useState('All');
  const [histEmployee, setHistEmployee] = useState('All Employees');
  const [histFromDate, setHistFromDate] = useState('');
  const [histToDate, setHistToDate] = useState('');
  const [histStatus, setHistStatus] = useState('All Status');
  const [histRecords, setHistRecords] = useState([]);
  const [histLoading, setHistLoading] = useState(false);
  const [histSearch, setHistSearch] = useState('');
  const [histPerPage, setHistPerPage] = useState(10);

  // 3. Remaining Leave
  const [remCollege, setRemCollege] = useState('All');
  const [remEmployee, setRemEmployee] = useState('All Employees');
  const [remRecords, setRemRecords] = useState([]);
  const [remLoading, setRemLoading] = useState(false);
  const [remSearch, setRemSearch] = useState('');
  const [remPerPage, setRemPerPage] = useState(10);

  // 4. Remaining Leave History
  const [remHistCollege, setRemHistCollege] = useState('All');
  const [remHistEmployee, setRemHistEmployee] = useState('All Employees');
  const [remHistYear, setRemHistYear] = useState('All Years');
  const [remHistRecords, setRemHistRecords] = useState([]);
  const [remHistLoading, setRemHistLoading] = useState(false);
  const [remHistSearch, setRemHistSearch] = useState('');
  const [remHistPerPage, setRemHistPerPage] = useState(10);

  // Modals
  const [pickerModal, setPickerModal] = useState({ visible: false, type: '', title: '', options: [] });
  const [perPageModal, setPerPageModal] = useState({ visible: false, target: '' });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const loadLeaveReport = async (manual = false) => {
    setLeaveLoading(true);
    try {
      const res = await enterpriseModulesService.getLeaveReport({ college: leaveCollege }, manual);
      setLeaveRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading leave report:', e);
    } finally {
      setLeaveLoading(false);
    }
  };

  const loadLeaveHistory = async (manual = false) => {
    setHistLoading(true);
    try {
      const res = await enterpriseModulesService.getLeaveHistoryReport(
        {
          college: histCollege,
          employee: histEmployee,
          from_date: histFromDate,
          to_date: histToDate,
          status: histStatus,
        },
        manual
      );
      setHistRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading leave history:', e);
    } finally {
      setHistLoading(false);
    }
  };

  const loadRemainingLeave = async (manual = false) => {
    setRemLoading(true);
    try {
      const res = await enterpriseModulesService.getRemainingLeaveReport(
        { college: remCollege, employee: remEmployee },
        manual
      );
      setRemRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading remaining leave:', e);
    } finally {
      setRemLoading(false);
    }
  };

  const loadRemainingLeaveHistory = async (manual = false) => {
    setRemHistLoading(true);
    try {
      const res = await enterpriseModulesService.getRemainingLeaveHistoryReport(
        { college: remHistCollege, employee: remHistEmployee, year: remHistYear },
        manual
      );
      setRemHistRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading remaining leave history:', e);
    } finally {
      setRemHistLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'leave') loadLeaveReport();
    else if (activeTab === 'leave_history') loadLeaveHistory();
    else if (activeTab === 'remaining_leave') loadRemainingLeave();
    else if (activeTab === 'remaining_leave_history') loadRemainingLeaveHistory();
  }, [activeTab]);

  const handleRefreshCurrent = () => {
    if (activeTab === 'leave') loadLeaveReport(true);
    else if (activeTab === 'leave_history') loadLeaveHistory(true);
    else if (activeTab === 'remaining_leave') loadRemainingLeave(true);
    else if (activeTab === 'remaining_leave_history') loadRemainingLeaveHistory(true);
    showToast('Refreshed data');
  };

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
      const headers = cols
        .map((c) => `<th style="padding:8px;border:1px solid #CBD5E1;background:#6366F1;color:#FFF;">${c.label}</th>`)
        .join('');
      const body = rows
        .map(
          (r, idx) =>
            `<tr style="background:${idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC'};">${cols
              .map((c) => `<td style="padding:8px;border:1px solid #E2E8F0;font-size:11px;">${r[c.key] ?? '—'}</td>`)
              .join('')}</tr>`
        )
        .join('');
      const html = `<html><head><style>body{font-family:sans-serif;padding:20px;}h1{color:#1E3A8A;font-size:18px;margin-bottom:4px;}p{color:#64748B;font-size:12px;margin-top:0;}table{width:100%;border-collapse:collapse;margin-top:15px;}</style></head><body><h1>VCSG Uttarakhand University of Horticulture & Forestry</h1><p>${title} - Generated on ${new Date().toLocaleDateString('en-IN')}</p><table><thead><tr>${headers}</tr></thead><tbody>${body}</tbody></table></body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (e) {
      console.warn('Print error:', e);
    }
  };

  const filteredLeave = useMemo(() => {
    const q = leaveSearch.toLowerCase().trim();
    return leaveRecords
      .filter(
        (r) =>
          !q ||
          (r.employee_name || '').toLowerCase().includes(q) ||
          (r.department || '').toLowerCase().includes(q) ||
          (r.leave_type || '').toLowerCase().includes(q)
      )
      .slice(0, leavePerPage);
  }, [leaveRecords, leaveSearch, leavePerPage]);

  const filteredHist = useMemo(() => {
    const q = histSearch.toLowerCase().trim();
    return histRecords
      .filter(
        (r) =>
          !q ||
          (r.employee_name || '').toLowerCase().includes(q) ||
          (r.department || '').toLowerCase().includes(q) ||
          (r.leave_type || '').toLowerCase().includes(q) ||
          (r.charge_handover_to || '').toLowerCase().includes(q)
      )
      .slice(0, histPerPage);
  }, [histRecords, histSearch, histPerPage]);

  const filteredRem = useMemo(() => {
    const q = remSearch.toLowerCase().trim();
    return remRecords
      .filter(
        (r) =>
          !q ||
          (r.employee_name || '').toLowerCase().includes(q) ||
          (r.department || '').toLowerCase().includes(q) ||
          (r.leave_type || '').toLowerCase().includes(q)
      )
      .slice(0, remPerPage);
  }, [remRecords, remSearch, remPerPage]);

  const filteredRemHist = useMemo(() => {
    const q = remHistSearch.toLowerCase().trim();
    return remHistRecords
      .filter(
        (r) =>
          !q ||
          (r.employee_name || '').toLowerCase().includes(q) ||
          (r.department || '').toLowerCase().includes(q) ||
          (r.leave_type || '').toLowerCase().includes(q) ||
          String(r.year || '').includes(q)
      )
      .slice(0, remHistPerPage);
  }, [remHistRecords, remHistSearch, remHistPerPage]);

  const renderControlsBar = (perPageVal, targetKey, searchVal, onSearchChange, data, title, cols) => (
    <>
      <View style={styles.controlsBar}>
        <TouchableOpacity
          style={styles.perPagePill}
          onPress={() => setPerPageModal({ visible: true, target: targetKey })}
        >
          <Text style={styles.perPagePillText}>{perPageVal}</Text>
          <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.perPageLabel}>records per page</Text>
        <View style={{ flex: 1 }} />
        <View style={styles.actionIconsRow}>
          <TouchableOpacity
            style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
            onPress={() => handlePrintPDF(title, data, cols)}
          >
            <Ionicons name="document-text" size={15} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
            onPress={() => handleExportCSV(data, title.replace(/\s+/g, '_'))}
          >
            <Ionicons name="grid" size={15} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
            onPress={() => handlePrintPDF(title, data, cols)}
          >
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
          value={searchVal}
          onChangeText={onSearchChange}
        />
      </View>
    </>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="light" backgroundColor="#0F172A" />

      {/* Top Header */}
      <View style={styles.topHeader}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitleText}>Leave Reports</Text>
          <Text style={styles.headerSubtitleText}>VCSG UUHF Enterprise Portal</Text>
        </View>
        <TouchableOpacity style={styles.headerActionBtn} onPress={handleRefreshCurrent} activeOpacity={0.8}>
          <Ionicons name="refresh" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Sub-Tabs */}
      <View style={styles.tabsBarWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScrollContent}>
          {visibleSubTabs.map((tab) => {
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
                  color={isActive ? '#FFFFFF' : '#94A3B8'}
                  style={{ marginRight: 6 }}
                />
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
        {/* TAB 1: LEAVE REPORT */}
        {activeTab === 'leave' && (
          <View style={styles.tabContainer}>
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <Text style={styles.bannerTitleText}>Leave Report</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>College/Institute/University *</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({
                      visible: true,
                      type: 'leave_college',
                      title: 'Select College/Institute/University',
                      options: COLLEGES_LIST,
                    })
                  }
                >
                  <Text style={styles.dropdownBtnText} numberOfLines={1}>{leaveCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.purpleSearchBtn, { marginTop: 14 }]}
                  onPress={() => loadLeaveReport(true)}
                >
                  <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.purpleSearchBtnText}>Search</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.navyBanner}>
              <Text style={styles.bannerTitleText}>List of Leaves</Text>
              <Text style={styles.bannerSubtitleText}>Manage and view details for List of Leaves</Text>
            </View>

            {renderControlsBar(
              leavePerPage,
              'leave',
              leaveSearch,
              setLeaveSearch,
              filteredLeave,
              'Leave Report',
              [
                { label: 'Employee', key: 'employee_name' },
                { label: 'College', key: 'college_name' },
                { label: 'Department', key: 'department' },
                { label: 'Leave Type', key: 'leave_type' },
                { label: 'Start Date', key: 'start_date' },
                { label: 'End Date', key: 'end_date' },
                { label: 'Days', key: 'total_days' },
                { label: 'Status', key: 'status' },
              ]
            )}

            {leaveLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color="#6366F1" />
                <Text style={styles.loadingText}>Loading Leave Report...</Text>
              </View>
            ) : filteredLeave.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No leaves found</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredLeave.map((row, idx) => {
                  const st = getStatusStyle(row.status);
                  return (
                    <View key={row.id || idx} style={styles.recordCard}>
                      <View style={styles.cardTopRow}>
                        <View style={styles.indexBadge}>
                          <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                        </View>
                        <View style={{ flex: 1, marginHorizontal: 8 }}>
                          <Text style={styles.cardTitle}>{row.employee_name || '—'}</Text>
                          <Text style={styles.cardSubtitle}>{row.designation || row.leave_type || '—'}</Text>
                        </View>
                        <View style={[styles.statusBadge, { backgroundColor: st.bg, borderColor: st.border }]}>
                          <Text style={[styles.statusBadgeText, { color: st.text }]}>{row.status || 'Pending'}</Text>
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
                          <Text style={styles.cardDetailKey}>Leave Type:</Text>
                          <Text style={styles.cardDetailVal}>{row.leave_type || '—'}</Text>
                        </View>
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Period:</Text>
                          <Text style={styles.cardDetailVal}>{row.start_date || '—'} to {row.end_date || '—'} ({row.total_days || '0'} days)</Text>
                        </View>
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Reason:</Text>
                          <Text style={styles.cardDetailVal}>{row.leave_reason || row.remarks || '—'}</Text>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* TAB 2: LEAVE HISTORY */}
        {activeTab === 'leave_history' && (
          <View style={styles.tabContainer}>
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <Text style={styles.bannerTitleText}>Leave History</Text>
                <Text style={styles.bannerSubtitleText}>View complete leave applications and charge handover history</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>College/Institute/University</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({ visible: true, type: 'hist_college', title: 'Select College', options: COLLEGES_LIST })
                  }
                >
                  <Text style={styles.dropdownBtnText} numberOfLines={1}>{histCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Employee</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({ visible: true, type: 'hist_emp', title: 'Select Employee', options: EMPLOYEES_LIST })
                  }
                >
                  <Text style={styles.dropdownBtnText} numberOfLines={1}>{histEmployee}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Status</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({ visible: true, type: 'hist_status', title: 'Select Status', options: STATUS_LIST })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{histStatus}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                  <TouchableOpacity
                    style={[styles.resetBtn, { flex: 1 }]}
                    onPress={() => {
                      setHistCollege('All');
                      setHistEmployee('All Employees');
                      setHistFromDate('');
                      setHistToDate('');
                      setHistStatus('All Status');
                      loadLeaveHistory(true);
                    }}
                  >
                    <Text style={styles.resetBtnText}>Reset</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.purpleSearchBtn, { flex: 2 }]}
                    onPress={() => loadLeaveHistory(true)}
                  >
                    <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.purpleSearchBtnText}>Search</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View style={styles.navyBanner}>
              <Text style={styles.bannerTitleText}>Leave Application Records</Text>
            </View>

            {renderControlsBar(
              histPerPage,
              'hist',
              histSearch,
              setHistSearch,
              filteredHist,
              'Leave History Report',
              [
                { label: 'Employee', key: 'employee_name' },
                { label: 'College', key: 'college_name' },
                { label: 'Department', key: 'department' },
                { label: 'Leave Type', key: 'leave_type' },
                { label: 'Handover To', key: 'charge_handover_to' },
                { label: 'From', key: 'from_date' },
                { label: 'To', key: 'to_date' },
                { label: 'Days', key: 'days' },
                { label: 'Status', key: 'status' },
              ]
            )}

            {histLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color="#6366F1" />
                <Text style={styles.loadingText}>Loading Leave History...</Text>
              </View>
            ) : filteredHist.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No data available in table</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredHist.map((row, idx) => {
                  const st = getStatusStyle(row.status);
                  return (
                    <View key={row.id || idx} style={styles.recordCard}>
                      <View style={styles.cardTopRow}>
                        <View style={styles.indexBadge}>
                          <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                        </View>
                        <View style={{ flex: 1, marginHorizontal: 8 }}>
                          <Text style={styles.cardTitle}>{row.employee_name || '—'}</Text>
                          <Text style={styles.cardSubtitle}>{row.leave_type || '—'}</Text>
                        </View>
                        <View style={[styles.statusBadge, { backgroundColor: st.bg, borderColor: st.border }]}>
                          <Text style={[styles.statusBadgeText, { color: st.text }]}>{row.status || 'Pending'}</Text>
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
                          <Text style={styles.cardDetailKey}>Handover To:</Text>
                          <Text style={[styles.cardDetailVal, { color: '#4F46E5', fontWeight: '600' }]}>
                            {row.charge_handover_to || '—'}
                          </Text>
                        </View>
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Period:</Text>
                          <Text style={styles.cardDetailVal}>{row.from_date || '—'} to {row.to_date || '—'} ({row.days || '0'} days)</Text>
                        </View>
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Reason:</Text>
                          <Text style={styles.cardDetailVal}>{row.reason || '—'}</Text>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* TAB 3: REMAINING LEAVE */}
        {activeTab === 'remaining_leave' && (
          <View style={styles.tabContainer}>
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <Text style={styles.bannerTitleText}>Remaining Leave</Text>
                <Text style={styles.bannerSubtitleText}>Current session leave quotas, deductions and remaining balances</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>College/Institute/University</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({ visible: true, type: 'rem_college', title: 'Select College', options: COLLEGES_LIST })
                  }
                >
                  <Text style={styles.dropdownBtnText} numberOfLines={1}>{remCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Employee</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({ visible: true, type: 'rem_emp', title: 'Select Employee', options: EMPLOYEES_LIST })
                  }
                >
                  <Text style={styles.dropdownBtnText} numberOfLines={1}>{remEmployee}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.purpleSearchBtn, { marginTop: 14 }]}
                  onPress={() => loadRemainingLeave(true)}
                >
                  <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.purpleSearchBtnText}>Search</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.formulaBox}>
              <Text style={styles.formulaTitle}>Leave Balance Calculation (Session: 1st June to 31st May)</Text>
              <Text style={styles.formulaText}>Base Quota + Carry Forward - Taken / Approved = Remaining Balance</Text>
            </View>

            {renderControlsBar(
              remPerPage,
              'rem',
              remSearch,
              setRemSearch,
              filteredRem,
              'Remaining Leave Report',
              [
                { label: 'Employee', key: 'employee_name' },
                { label: 'College', key: 'college_name' },
                { label: 'Department', key: 'department' },
                { label: 'Leave Type', key: 'leave_type' },
                { label: 'Base Quota', key: 'base_quota' },
                { label: 'Carry Forward', key: 'carry_forward' },
                { label: 'Total Allocated', key: 'total_allocated' },
                { label: 'Taken', key: 'taken_approved' },
                { label: 'Remaining', key: 'remaining_balance' },
              ]
            )}

            {remLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color="#6366F1" />
                <Text style={styles.loadingText}>Loading Remaining Leave...</Text>
              </View>
            ) : filteredRem.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No data available in table</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredRem.map((row, idx) => (
                  <View key={row.id || idx} style={styles.recordCard}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.indexBadge}>
                        <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.cardTitle}>{row.employee_name || '—'}</Text>
                        <Text style={styles.cardSubtitle}>{row.leave_type || '—'}</Text>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: '#EEF2FF', borderColor: '#C7D2FE' }]}>
                        <Text style={[styles.statusBadgeText, { color: '#4F46E5' }]}>
                          Bal: {row.remaining_balance ?? 0}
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
                        <Text style={styles.cardDetailKey}>Quota / CF:</Text>
                        <Text style={styles.cardDetailVal}>
                          Base: {row.base_quota ?? 0} | Carry Fwd: +{row.carry_forward ?? 0} | Total: {row.total_allocated ?? 0}
                        </Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Taken:</Text>
                        <Text style={[styles.cardDetailVal, { color: '#D97706', fontWeight: '700' }]}>
                          {row.taken_approved ?? 0} days
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* TAB 4: REMAINING LEAVE HISTORY */}
        {activeTab === 'remaining_leave_history' && (
          <View style={styles.tabContainer}>
            <View style={styles.cardContainer}>
              <View style={styles.purpleBanner}>
                <Text style={styles.bannerTitleText}>Remaining Leave History</Text>
                <Text style={styles.bannerSubtitleText}>Year-wise archive of remaining and allocated leaves</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.fieldLabel}>College/Institute/University</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({ visible: true, type: 'remhist_college', title: 'Select College', options: COLLEGES_LIST })
                  }
                >
                  <Text style={styles.dropdownBtnText} numberOfLines={1}>{remHistCollege}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Employee</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({ visible: true, type: 'remhist_emp', title: 'Select Employee', options: EMPLOYEES_LIST })
                  }
                >
                  <Text style={styles.dropdownBtnText} numberOfLines={1}>{remHistEmployee}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Year</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() =>
                    setPickerModal({ visible: true, type: 'remhist_year', title: 'Select Year', options: YEARS_LIST })
                  }
                >
                  <Text style={styles.dropdownBtnText}>{remHistYear}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.purpleSearchBtn, { marginTop: 14 }]}
                  onPress={() => loadRemainingLeaveHistory(true)}
                >
                  <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.purpleSearchBtnText}>Search</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.navyBanner}>
              <Text style={styles.bannerTitleText}>Employee Remaining Leave History (Year-Wise Records)</Text>
            </View>

            {renderControlsBar(
              remHistPerPage,
              'remhist',
              remHistSearch,
              setRemHistSearch,
              filteredRemHist,
              'Remaining Leave History',
              [
                { label: 'Year', key: 'year' },
                { label: 'Employee', key: 'employee_name' },
                { label: 'College', key: 'college_name' },
                { label: 'Department', key: 'department' },
                { label: 'Leave Type', key: 'leave_type' },
                { label: 'Allocated Day', key: 'allocated_day' },
                { label: 'Remaining Day', key: 'remaining_allocated_day' },
              ]
            )}

            {remHistLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color="#6366F1" />
                <Text style={styles.loadingText}>Loading Remaining Leave History...</Text>
              </View>
            ) : filteredRemHist.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No data available in table</Text>
              </View>
            ) : (
              <View style={styles.cardsContainer}>
                {filteredRemHist.map((row, idx) => (
                  <View key={row.id || idx} style={styles.recordCard}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.indexBadge}>
                        <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.cardTitle}>{row.employee_name || '—'}</Text>
                        <Text style={styles.cardSubtitle}>{row.leave_type || '—'}</Text>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: '#EEF2FF', borderColor: '#C7D2FE' }]}>
                        <Text style={[styles.statusBadgeText, { color: '#4F46E5' }]}>{row.year || '—'}</Text>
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
                        <Text style={styles.cardDetailKey}>Allocated:</Text>
                        <Text style={styles.cardDetailVal}>{row.allocated_day ?? 0} days</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Remaining:</Text>
                        <Text style={[styles.cardDetailVal, { color: '#10B981', fontWeight: '700' }]}>
                          {row.remaining_allocated_day ?? 0} days
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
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
                    const t = pickerModal.type;
                    if (t === 'leave_college') setLeaveCollege(opt);
                    else if (t === 'hist_college') setHistCollege(opt);
                    else if (t === 'hist_emp') setHistEmployee(opt);
                    else if (t === 'hist_status') setHistStatus(opt);
                    else if (t === 'rem_college') setRemCollege(opt);
                    else if (t === 'rem_emp') setRemEmployee(opt);
                    else if (t === 'remhist_college') setRemHistCollege(opt);
                    else if (t === 'remhist_emp') setRemHistEmployee(opt);
                    else if (t === 'remhist_year') setRemHistYear(opt);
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
                  if (tgt === 'leave') setLeavePerPage(n);
                  else if (tgt === 'hist') setHistPerPage(n);
                  else if (tgt === 'rem') setRemPerPage(n);
                  else if (tgt === 'remhist') setRemHistPerPage(n);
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
  fieldLabel: { fontSize: 12, fontWeight: '600', color: '#1E293B', marginBottom: 6 },
  dropdownBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#7C3AED', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8 },
  dropdownBtnText: { fontSize: 13, color: '#FFFFFF', fontWeight: '600', flex: 1, marginRight: 8 },
  purpleSearchBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#6366F1', paddingVertical: 10, borderRadius: 8 },
  purpleSearchBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  resetBtn: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#EEF2FF', borderWidth: 1, borderColor: '#C7D2FE', paddingVertical: 10, borderRadius: 8 },
  resetBtnText: { color: '#4F46E5', fontSize: 13, fontWeight: '700' },
  formulaBox: { backgroundColor: '#EEF2FF', borderWidth: 1, borderColor: '#C7D2FE', borderRadius: 10, padding: 12, marginBottom: 12 },
  formulaTitle: { fontSize: 12, fontWeight: '700', color: '#1E3A8A', marginBottom: 4 },
  formulaText: { fontSize: 11, color: '#4F46E5', fontWeight: '600' },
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
  statusBadge: { borderWidth: 1, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  statusBadgeText: { fontSize: 11, fontWeight: '700' },
  cardDetailsBox: { backgroundColor: '#F8FAFC', borderRadius: 8, padding: 10, gap: 6 },
  cardDetailRow: { flexDirection: 'row', alignItems: 'flex-start' },
  cardDetailKey: { fontSize: 12, color: '#64748B', fontWeight: '600', width: 95 },
  cardDetailVal: { fontSize: 12, color: '#1E293B', fontWeight: '500', flex: 1 },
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
