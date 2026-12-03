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
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { enterpriseModulesService } from '../../services/enterpriseModulesService';
import { exportListToCSV } from '../../utils/csvGenerator';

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

const DEPARTMENTS_LIST = [
  'All',
  'Dean Office',
  'Basic and Social Sciences',
  'Basic and Social Sciences, Computer Section',
  'Plant Pathology',
  'Vegetable Science',
  'Fruit Science',
  'Accounts Office',
  'Registrar Office',
];

const EMPLOYEES_LIST = [
  'All',
  'Dr. Ajay Kumar Joshi',
  'Dr. Vipin Kumar',
  'Er. Saurabh Singh Rawat',
  'Mr. Dhan Singh Negi',
  'Prof. Ramesh Sharma',
];

const getProbationStyle = (probation) => {
  const s = (probation || '').toLowerCase();
  if (s.includes('completed') || s.includes('confirmed')) {
    return { bg: '#DCFCE7', text: '#15803D', border: '#BBF7D0' };
  }
  return { bg: '#FEF3C7', text: '#D97706', border: '#FDE68A' };
};

export default function ProbationScreen() {
  const [college, setCollege] = useState('All');
  const [department, setDepartment] = useState('All');
  const [employee, setEmployee] = useState('All');
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [perPage, setPerPage] = useState(10);
  const [pickerModal, setPickerModal] = useState({ visible: false, type: '', title: '', options: [] });
  const [perPageModal, setPerPageModal] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const loadData = async (manual = false) => {
    setLoading(true);
    try {
      const res = await enterpriseModulesService.getProbationReport({ college, department, employee }, manual);
      setRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading probation report:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(false);
  }, []);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return records
      .filter((r) => {
        if (!q) return true;
        return (
          (r.employee_name || '').toLowerCase().includes(q) ||
          (r.college_name || '').toLowerCase().includes(q) ||
          (r.department || '').toLowerCase().includes(q) ||
          (r.designation || '').toLowerCase().includes(q) ||
          (r.probation || '').toLowerCase().includes(q)
        );
      })
      .slice(0, perPage);
  }, [records, searchQuery, perPage]);

  const handleExportCSV = () => {
    if (!filteredRecords.length) {
      Alert.alert('Export', 'No records available to export.');
      return;
    }
    exportListToCSV(filteredRecords, 'Probation_Report');
    showToast('Exported Probation Report to CSV');
  };

  const handlePrintPDF = async () => {
    if (!filteredRecords.length) {
      Alert.alert('Print', 'No records to print.');
      return;
    }
    try {
      const cols = [
        { label: 'Employee Name', key: 'employee_name' },
        { label: 'College/Institute', key: 'college_name' },
        { label: 'Department', key: 'department' },
        { label: 'Designation', key: 'designation' },
        { label: 'Probation', key: 'probation' },
      ];
      const headers = cols.map((c) => `<th style="padding:8px;border:1px solid #CBD5E1;background:#6366F1;color:#FFF;">${c.label}</th>`).join('');
      const body = filteredRecords
        .map(
          (r, idx) =>
            `<tr style="background:${idx % 2 === 0 ? '#FFF' : '#F8FAFC'};">${cols
              .map((c) => `<td style="padding:8px;border:1px solid #E2E8F0;font-size:11px;">${r[c.key] ?? '—'}</td>`)
              .join('')}</tr>`
        )
        .join('');
      const html = `<html><head><style>body{font-family:sans-serif;padding:20px;}h1{color:#1E3A8A;font-size:18px;margin-bottom:4px;}p{color:#64748B;font-size:12px;margin-top:0;}table{width:100%;border-collapse:collapse;margin-top:15px;}</style></head><body><h1>VCSG Uttarakhand University of Horticulture & Forestry</h1><p>Probation Report - ${new Date().toLocaleDateString('en-IN')}</p><table><thead><tr>${headers}</tr></thead><tbody>${body}</tbody></table></body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (e) {
      console.warn('Print error:', e);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="light" backgroundColor="#0F172A" />

      {/* Top Header */}
      <View style={styles.topHeader}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitleText}>Probation</Text>
          <Text style={styles.headerSubtitleText}>VCSG UUHF Enterprise Portal</Text>
        </View>
        <TouchableOpacity
          style={styles.headerActionBtn}
          onPress={() => {
            loadData(true);
            showToast('Refreshed data');
          }}
        >
          <Ionicons name="refresh" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {toast && (
        <View style={styles.toastWrap}>
          <Ionicons name="checkmark-circle" size={16} color="#10B981" />
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}

      <ScrollView style={styles.mainScrollView} contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={styles.tabContainer}>
          {/* Filter Probation Report Card */}
          <View style={styles.cardContainer}>
            <View style={styles.purpleBanner}>
              <Text style={styles.bannerTitleText}>Filter Probation Report</Text>
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.fieldLabel}>College/Institute/University</Text>
              <TouchableOpacity
                style={styles.dropdownBtn}
                onPress={() => setPickerModal({ visible: true, type: 'college', title: 'Select College', options: COLLEGES_LIST })}
              >
                <Text style={styles.dropdownBtnText}>{college}</Text>
                <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
              </TouchableOpacity>

              <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Department</Text>
              <TouchableOpacity
                style={styles.dropdownBtn}
                onPress={() => setPickerModal({ visible: true, type: 'department', title: 'Select Department', options: DEPARTMENTS_LIST })}
              >
                <Text style={styles.dropdownBtnText}>{department}</Text>
                <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
              </TouchableOpacity>

              <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Employee</Text>
              <TouchableOpacity
                style={styles.dropdownBtn}
                onPress={() => setPickerModal({ visible: true, type: 'employee', title: 'Select Employee', options: EMPLOYEES_LIST })}
              >
                <Text style={styles.dropdownBtnText}>{employee}</Text>
                <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
              </TouchableOpacity>

              <TouchableOpacity style={[styles.purpleSearchBtn, { marginTop: 14 }]} onPress={() => loadData(true)}>
                <Ionicons name="search" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.purpleSearchBtnText}>Search</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* List of Employees Banner */}
          <View style={styles.navyBanner}>
            <Text style={styles.bannerTitleText}>List of Employees</Text>
            <Text style={styles.bannerSubtitleText}>Manage and view details for List of Employees</Text>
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
              <TouchableOpacity style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]} onPress={handlePrintPDF}>
                <Ionicons name="document-text" size={15} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]} onPress={handleExportCSV}>
                <Ionicons name="grid" size={15} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]} onPress={handlePrintPDF}>
                <Ionicons name="print" size={15} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.tableSearchWrap}>
            <Ionicons name="search" size={15} color="#94A3B8" style={{ marginRight: 6 }} />
            <TextInput
              style={styles.tableSearchInput}
              placeholder="Search employee, college, department..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color="#6366F1" />
              <Text style={styles.loadingText}>Loading Probation Report...</Text>
            </View>
          ) : filteredRecords.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No data available in table</Text>
            </View>
          ) : (
            <View style={styles.cardsContainer}>
              {filteredRecords.map((row, idx) => {
                const st = getProbationStyle(row.probation);
                return (
                  <View key={row.id || idx} style={styles.recordCard}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.indexBadge}>
                        <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.cardTitle}>{row.employee_name || '—'}</Text>
                        <Text style={styles.cardSubtitle}>{row.designation || '—'}</Text>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: st.bg, borderColor: st.border }]}>
                        <Text style={[styles.statusBadgeText, { color: st.text }]}>{row.probation || 'On Probation'}</Text>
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
                    </View>
                  </View>
                );
              })}
            </View>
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
                    else if (pickerModal.type === 'department') setDepartment(opt);
                    else if (pickerModal.type === 'employee') setEmployee(opt);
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
