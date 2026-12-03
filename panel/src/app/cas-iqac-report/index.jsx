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

const SUB_TABS = [
  { id: 'award', label: 'Award Report', listTitle: 'List of Award Details', icon: 'trophy-outline' },
  { id: 'documents', label: 'Documents Report', listTitle: 'CAS / IQAC Documents Report', icon: 'folder-open-outline' },
  { id: 'examination', label: 'Examination Report', listTitle: 'List of Examination Details', icon: 'document-text-outline' },
  { id: 'examination_duties', label: 'Exam Duties Report', listTitle: 'Lists Of Examination Duties', icon: 'clipboard-outline' },
  { id: 'knowledge', label: 'Knowledge Report', listTitle: 'Research Publication', icon: 'bulb-outline' },
  { id: 'lectures', label: 'Lectures Report', listTitle: 'Lists Of Lectures', icon: 'easel-outline' },
  { id: 'profile', label: 'Profile Report', listTitle: 'Employee Info', icon: 'person-outline' },
  { id: 'previous_service', label: 'Previous Service', listTitle: 'Previous Service Details', icon: 'briefcase-outline' },
  { id: 'present_position', label: 'Present Position', listTitle: 'Present Position Info', icon: 'ribbon-outline' },
  { id: 'professional_development', label: 'Prof. Development', listTitle: 'Lists Of Professional Development Activities', icon: 'trending-up-outline' },
  { id: 'publications', label: 'Publications Report', listTitle: 'Lists Of Publications', icon: 'book-outline' },
  { id: 'patent', label: 'Patent Report', listTitle: 'Lists Of Patent', icon: 'shield-outline' },
  { id: 'professional_societies', label: 'Prof. Societies', listTitle: 'Lists Of Professional Societies', icon: 'people-circle-outline' },
  { id: 'qualifications', label: 'Qualifications Report', listTitle: 'Educational Qualifications', icon: 'school-outline' },
  { id: 'research', label: 'Research Report', listTitle: 'Research Projects', icon: 'flask-outline' },
  { id: 'services', label: 'Services Report', listTitle: 'Employment Info', icon: 'construct-outline' },
  { id: 'sar', label: 'SAR Report', listTitle: 'Teaching Experience', icon: 'analytics-outline' },
  { id: 'training', label: 'Training Report', listTitle: 'List of Training Details', icon: 'laptop-outline' },
  { id: 'main_report', label: 'Main Report', listTitle: 'List of Employees (Main Report)', icon: 'star-outline' },
];

const INNER_SUB_TABS = {
  documents: ['Certification & Attestation', 'Documents', 'Qualification', 'Nominee/Family Details'],
  knowledge: ['Research Publication', 'Publications (Other than Research)', 'Research Projects', 'Research Guidance'],
  profile: ['Biographical Details', 'Contacts', 'Social Links', 'Family Details'],
  present_position: ['Present Position', 'Teaching Experience', 'Specialization'],
  research: ['Research Projects', 'Research Guidance', 'Fellowship Details', 'Foreign Translation', 'Honour And Awards', 'Other Research Activities', 'Financial Support', 'Seed Money For Research', 'Consultancy Details'],
  services: ['Employment Info', 'Payroll', 'Income Tax'],
  sar: ['Teaching Experience', 'Administrative Experience', 'Duties', 'MoUs Undertaken', 'Collaborations', 'Mentorship', 'Association With Professional Bodies', 'Library Experience'],
};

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

export default function CasIqacReportScreen() {
  const { tab: initialTabParam } = useLocalSearchParams();
  const validTabIds = useMemo(() => new Set(SUB_TABS.map((t) => t.id)), []);
  const [activeTab, setActiveTab] = useState(
    initialTabParam && validTabIds.has(String(initialTabParam)) ? String(initialTabParam) : 'award'
  );
  const [innerTab, setInnerTab] = useState('');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (initialTabParam && validTabIds.has(String(initialTabParam))) {
      setActiveTab(String(initialTabParam));
    }
  }, [initialTabParam, validTabIds]);

  useEffect(() => {
    const subs = INNER_SUB_TABS[activeTab];
    setInnerTab(subs ? subs[0] : '');
  }, [activeTab]);

  // Shared Filter State
  const [college, setCollege] = useState('All');
  const [department, setDepartment] = useState('All');
  const [employee, setEmployee] = useState('All');

  // Data State
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [perPage, setPerPage] = useState(10);

  // Modals
  const [pickerModal, setPickerModal] = useState({ visible: false, type: '', title: '', options: [] });
  const [perPageModal, setPerPageModal] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const loadData = async (manual = false) => {
    setLoading(true);
    try {
      const res = await enterpriseModulesService.getCasIqacReport(
        activeTab,
        { college, department, employee },
        manual
      );
      setRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading CAS/IQAC report:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSearchQuery('');
    loadData(false);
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
      const html = `<html><head><style>body{font-family:sans-serif;padding:20px;}h1{color:#1E3A8A;font-size:18px;margin-bottom:4px;}p{color:#64748B;font-size:12px;margin-top:0;}table{width:100%;border-collapse:collapse;margin-top:15px;}</style></head><body><h1>VCSG Uttarakhand University of Horticulture & Forestry</h1><p>CAS/IQAC - ${title} (${new Date().toLocaleDateString('en-IN')})</p><table><thead><tr>${headers}</tr></thead><tbody>${body}</tbody></table></body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (e) {
      console.warn('Print error:', e);
    }
  };

  const activeMeta = SUB_TABS.find((t) => t.id === activeTab) || SUB_TABS[0];
  const innerTabs = INNER_SUB_TABS[activeTab] || [];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="light" backgroundColor="#0F172A" />

      {/* Top Header */}
      <View style={styles.topHeader}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitleText}>CAS / IQAC Report</Text>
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

      {/* Sub-Tabs */}
      <View style={styles.tabsBarWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScrollContent}>
          {SUB_TABS.map((tab) => {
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
          {/* Filter Report Card */}
          <View style={styles.cardContainer}>
            <View style={styles.purpleBanner}>
              <Text style={styles.bannerTitleText}>Filter Report</Text>
              <Text style={styles.bannerSubtitleText}>{activeMeta.label}</Text>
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

          {/* Inner Sub-Tabs for Documents / Knowledge / Profile / Present Position */}
          {innerTabs.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.innerTabsRow}>
              {innerTabs.map((sub) => {
                const active = innerTab === sub;
                return (
                  <TouchableOpacity
                    key={sub}
                    style={[styles.innerTabPill, active && styles.innerTabPillActive]}
                    onPress={() => setInnerTab(sub)}
                  >
                    <Text style={[styles.innerTabText, active && styles.innerTabTextActive]}>{sub}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          <View style={styles.navyBanner}>
            <Text style={styles.bannerTitleText}>{innerTab || activeMeta.listTitle}</Text>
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
              <TouchableOpacity style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]} onPress={() => handlePrintPDF(activeMeta.label)}>
                <Ionicons name="document-text" size={15} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]} onPress={() => handleExportCSV(activeMeta.label)}>
                <Ionicons name="grid" size={15} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]} onPress={() => handlePrintPDF(activeMeta.label)}>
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
              <Text style={styles.loadingText}>Loading {activeMeta.label}...</Text>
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
                      <Text style={styles.cardTitle}>{row.employee_name || row.name || 'Employee Record'}</Text>
                      <Text style={styles.cardSubtitle}>{row.designation || row.college_name || '—'}</Text>
                    </View>
                  </View>
                  <View style={styles.cardDetailsBox}>
                    {Object.entries(row)
                      .filter(([k]) => !['id', 'employee_name', 'name'].includes(k))
                      .slice(0, 6)
                      .map(([k, v]) => (
                        <View key={k} style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>{k.replace(/_/g, ' ')}:</Text>
                          <Text style={styles.cardDetailVal}>{String(v ?? '—')}</Text>
                        </View>
                      ))}
                  </View>
                </View>
              ))}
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
  innerTabsRow: { gap: 8, marginBottom: 12 },
  innerTabPill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0' },
  innerTabPillActive: { backgroundColor: '#6366F1', borderColor: '#6366F1' },
  innerTabText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  innerTabTextActive: { color: '#FFFFFF', fontWeight: '700' },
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
  cardDetailsBox: { backgroundColor: '#F8FAFC', borderRadius: 8, padding: 10, gap: 6 },
  cardDetailRow: { flexDirection: 'row', alignItems: 'flex-start' },
  cardDetailKey: { fontSize: 12, color: '#64748B', fontWeight: '600', width: 110, textTransform: 'capitalize' },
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
