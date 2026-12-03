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
  { id: 'approved', label: 'Approved List', title: 'List of Approved Job Extention', icon: 'checkmark-circle-outline' },
  { id: 'pending', label: 'Pending List', title: 'List of Pending Job Extentions', icon: 'time-outline' },
  { id: 'rejected', label: 'Rejected List', title: 'List of Rejected Job Extention', icon: 'close-circle-outline' },
];

const getStatusStyle = (status) => {
  const s = (status || '').toLowerCase();
  if (s === 'approved') return { bg: '#DCFCE7', text: '#15803D', border: '#BBF7D0' };
  if (s === 'rejected') return { bg: '#FEE2E2', text: '#DC2626', border: '#FECACA' };
  return { bg: '#FEF3C7', text: '#D97706', border: '#FDE68A' };
};

export default function JobExtensionScreen() {
  const { tab: initialTabParam } = useLocalSearchParams();
  const validTabIds = useMemo(() => new Set(SUB_TABS.map((t) => t.id)), []);
  const [activeTab, setActiveTab] = useState(
    initialTabParam && validTabIds.has(String(initialTabParam)) ? String(initialTabParam) : 'pending'
  );
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [perPage, setPerPage] = useState(10);
  const [perPageModal, setPerPageModal] = useState(false);
  const [toast, setToast] = useState(null);

  // Action modal for Pending List
  const [actionModal, setActionModal] = useState({ visible: false, row: null, action: 'approve', remarks: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialTabParam && validTabIds.has(String(initialTabParam))) {
      setActiveTab(String(initialTabParam));
    }
  }, [initialTabParam, validTabIds]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const loadData = async (manual = false) => {
    setLoading(true);
    try {
      const res = await enterpriseModulesService.getJobExtensions(activeTab, manual);
      setRecords(res.data || []);
    } catch (e) {
      console.warn('Error loading job extensions:', e);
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
      const cols = [
        { label: 'Employee', key: 'employee_name' },
        { label: 'College', key: 'college_name' },
        { label: 'Department', key: 'department_name' },
        { label: 'Designation', key: 'designation_name' },
        { label: 'Extension Date', key: 'extention_date' },
        { label: 'Status', key: 'status' },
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
      const html = `<html><head><style>body{font-family:sans-serif;padding:20px;}h1{color:#1E3A8A;font-size:18px;margin-bottom:4px;}p{color:#64748B;font-size:12px;margin-top:0;}table{width:100%;border-collapse:collapse;margin-top:15px;}</style></head><body><h1>VCSG Uttarakhand University of Horticulture & Forestry</h1><p>${title} - ${new Date().toLocaleDateString('en-IN')}</p><table><thead><tr>${headers}</tr></thead><tbody>${body}</tbody></table></body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (e) {
      console.warn('Print error:', e);
    }
  };

  const handleSubmitAction = async () => {
    if (!actionModal.row) return;
    setSubmitting(true);
    try {
      await enterpriseModulesService.actionJobExtension(
        actionModal.row.id,
        actionModal.action,
        actionModal.remarks
      );
      setRecords((prev) => prev.filter((r) => r.id !== actionModal.row.id));
      showToast(`Job extension ${actionModal.action === 'approve' ? 'Approved' : 'Rejected'}`);
      setActionModal({ visible: false, row: null, action: 'approve', remarks: '' });
    } finally {
      setSubmitting(false);
    }
  };

  const activeMeta = SUB_TABS.find((t) => t.id === activeTab) || SUB_TABS[1];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="light" backgroundColor="#0F172A" />

      {/* Top Header */}
      <View style={styles.topHeader}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitleText}>Job Extention Approval</Text>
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
          <View style={styles.purpleBannerCard}>
            <Text style={styles.bannerTitleText}>{activeMeta.title}</Text>
            <Text style={styles.bannerSubtitleText}>Manage and view details for {activeMeta.title}</Text>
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
              <TouchableOpacity style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]} onPress={() => handlePrintPDF(activeMeta.title)}>
                <Ionicons name="document-text" size={15} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]} onPress={() => handleExportCSV(activeMeta.title)}>
                <Ionicons name="grid" size={15} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]} onPress={() => handlePrintPDF(activeMeta.title)}>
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
              <Text style={styles.loadingText}>Loading {activeMeta.label}...</Text>
            </View>
          ) : filteredRecords.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No data available in table</Text>
            </View>
          ) : (
            <View style={styles.cardsContainer}>
              {filteredRecords.map((row, idx) => {
                const st = getStatusStyle(row.status);
                return (
                  <View key={row.id || idx} style={styles.recordCard}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.indexBadge}>
                        <Text style={styles.indexBadgeText}>#{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.cardTitle}>{row.employee_name || '—'}</Text>
                        <Text style={styles.cardSubtitle}>{row.designation_name || '—'}</Text>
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
                        <Text style={styles.cardDetailVal}>{row.department_name || '—'}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Extention Date:</Text>
                        <Text style={[styles.cardDetailVal, { color: '#4F46E5', fontWeight: '700' }]}>{row.extention_date || '—'}</Text>
                      </View>
                      <View style={styles.cardDetailRow}>
                        <Text style={styles.cardDetailKey}>Remarks:</Text>
                        <Text style={styles.cardDetailVal}>{row.remarks || '—'}</Text>
                      </View>
                      {activeTab !== 'pending' && (
                        <>
                          <View style={styles.cardDetailRow}>
                            <Text style={styles.cardDetailKey}>Approval Date:</Text>
                            <Text style={styles.cardDetailVal}>{row.approval_date || '—'}</Text>
                          </View>
                          <View style={styles.cardDetailRow}>
                            <Text style={styles.cardDetailKey}>Approval Note:</Text>
                            <Text style={styles.cardDetailVal}>{row.approval_remarks || '—'}</Text>
                          </View>
                        </>
                      )}
                      {activeTab === 'approved' && row.previous_retirement_date ? (
                        <View style={styles.cardDetailRow}>
                          <Text style={styles.cardDetailKey}>Prev. Retire:</Text>
                          <Text style={styles.cardDetailVal}>{row.previous_retirement_date}</Text>
                        </View>
                      ) : null}
                    </View>

                    {activeTab === 'pending' && (
                      <View style={styles.cardActionsRow}>
                        <TouchableOpacity
                          style={[styles.actionBtn, { backgroundColor: '#ECFDF5', borderColor: '#10B981' }]}
                          onPress={() => setActionModal({ visible: true, row, action: 'approve', remarks: '' })}
                        >
                          <Ionicons name="checkmark-circle-outline" size={15} color="#10B981" />
                          <Text style={[styles.actionBtnText, { color: '#10B981' }]}>Approve</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.actionBtn, { backgroundColor: '#FEF2F2', borderColor: '#EF4444' }]}
                          onPress={() => setActionModal({ visible: true, row, action: 'reject', remarks: '' })}
                        >
                          <Ionicons name="close-circle-outline" size={15} color="#EF4444" />
                          <Text style={[styles.actionBtnText, { color: '#EF4444' }]}>Reject</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Approve / Reject Modal */}
      <Modal visible={actionModal.visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModalCard}>
            <Text style={styles.pickerTitle}>
              {actionModal.action === 'approve' ? 'Approve Job Extension' : 'Reject Job Extension'}
            </Text>
            <Text style={styles.modalSub}>{actionModal.row?.employee_name}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter approval/rejection remarks..."
              placeholderTextColor="#94A3B8"
              value={actionModal.remarks}
              onChangeText={(t) => setActionModal((prev) => ({ ...prev, remarks: t }))}
              multiline
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: '#F1F5F9' }]}
                onPress={() => setActionModal({ visible: false, row: null, action: 'approve', remarks: '' })}
              >
                <Text style={{ color: '#334155', fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: actionModal.action === 'approve' ? '#10B981' : '#EF4444' }]}
                disabled={submitting}
                onPress={handleSubmitAction}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>
                  {submitting ? 'Saving...' : actionModal.action === 'approve' ? 'Confirm Approve' : 'Confirm Reject'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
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
  purpleBannerCard: { backgroundColor: '#6366F1', paddingHorizontal: 16, paddingVertical: 14, borderRadius: 12, marginBottom: 12 },
  bannerTitleText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  bannerSubtitleText: { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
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
  cardDetailKey: { fontSize: 12, color: '#64748B', fontWeight: '600', width: 105 },
  cardDetailVal: { fontSize: 12, color: '#1E293B', fontWeight: '500', flex: 1 },
  cardActionsRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 8, paddingVertical: 8, gap: 5 },
  actionBtnText: { fontSize: 12, fontWeight: '700' },
  loadingBox: { alignItems: 'center', padding: 30, gap: 8 },
  loadingText: { fontSize: 12, color: '#64748B' },
  emptyBox: { backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', padding: 24, alignItems: 'center' },
  emptyText: { fontSize: 13, color: '#64748B', fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'center', padding: 24 },
  pickerModalCard: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16 },
  pickerTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 6 },
  modalSub: { fontSize: 12, color: '#64748B', marginBottom: 10 },
  modalInput: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, minHeight: 70, fontSize: 13, color: '#1E293B', textAlignVertical: 'top' },
  modalBtn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 8 },
  pickerItem: { paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  pickerItemText: { fontSize: 13, color: '#1E293B', fontWeight: '500' },
});
