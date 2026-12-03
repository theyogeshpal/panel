import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Platform,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../../constants/theme';
import { fetchRetirements } from '../../services/dashboardService';
import { exportListToCSV } from '../../utils/csvGenerator';

const CADRE_TABS = [
  { id: 'all', label: 'All Cadres', icon: 'people-outline' },
  { id: 'Teaching', label: 'Teaching', icon: 'school-outline' },
  { id: 'Non-Teaching', label: 'Non-Teaching', icon: 'briefcase-outline' },
  { id: 'due_2026', label: 'Due in 2026-27', icon: 'hourglass-outline' },
];

export default function RetirementsTabScreen() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [activeCadre, setActiveCadre] = useState('all');
  const [search, setSearch] = useState('');
  const [toastMessage, setToastMessage] = useState(null);
  const [detailsModal, setDetailsModal] = useState({ visible: false, item: null });

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadData = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const res = await fetchRetirements(manual);
      setItems(res.items || []);
      setIsLive(res.isLive);
      if (manual && res.isLive) {
        showToast('✓ Connected to live superannuation records');
      }
    } catch (e) {
      console.log('Error loading retirements:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return items.filter((rec) => {
      if (activeCadre === 'Teaching' && rec.cadre !== 'Teaching') return false;
      if (activeCadre === 'Non-Teaching' && rec.cadre !== 'Non-Teaching') return false;
      if (activeCadre === 'due_2026') {
        const d = String(rec.superannuationDate || rec.retire_date || '');
        if (!d.includes('2026') && !d.includes('2027')) return false;
      }
      if (!q) return true;
      return (
        (rec.name || '').toLowerCase().includes(q) ||
        (rec.staffId || '').toLowerCase().includes(q) ||
        (rec.designation || '').toLowerCase().includes(q) ||
        (rec.department || '').toLowerCase().includes(q) ||
        (rec.college || '').toLowerCase().includes(q)
      );
    });
  }, [items, activeCadre, search]);

  const handleExportCSV = async () => {
    await exportListToCSV(filtered, 'uuhf_superannuation_roster');
    showToast('✓ Superannuation roster exported to CSV.');
  };

  const handleViewDossier = (record) => {
    const empId = record.staffId || String(record.id || '').replace(/^ret-/, '') || '791';
    router.push(`/staff/employees/${empId}`);
  };

  const teachingCount = items.filter((x) => x.cadre === 'Teaching').length;
  const nonTeachingCount = items.filter((x) => x.cadre === 'Non-Teaching').length;

  return (
    <SafeAreaView style={styles.safeArea}>
      {toastMessage && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerTitleBox}>
            <Text style={styles.headerTitle}>Retire Due & Superannuation</Text>
            <Text style={styles.headerSubtitle}>
              Institutional Retirement Schedules & Pension Proceedings
            </Text>
          </View>
          <View style={[styles.liveBadge, { backgroundColor: isLive ? '#DCFCE7' : '#FEF3C7' }]}>
            <View style={[styles.liveDot, { backgroundColor: isLive ? '#15803D' : '#D97706' }]} />
            <Text style={[styles.liveText, { color: isLive ? '#15803D' : '#B45309' }]}>
              {isLive ? 'Live Server' : 'Cached Schema'}
            </Text>
          </View>
        </View>

        {/* Stats Summary */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{items.length}</Text>
            <Text style={styles.statLabel}>Total Due</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: '#4F46E5' }]}>{teachingCount}</Text>
            <Text style={styles.statLabel}>Teaching</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: '#059669' }]}>{nonTeachingCount}</Text>
            <Text style={styles.statLabel}>Non-Teaching</Text>
          </View>
          <View style={styles.statDivider} />
          <TouchableOpacity style={styles.exportBtn} onPress={handleExportCSV}>
            <Ionicons name="download-outline" size={14} color="#FFFFFF" />
            <Text style={styles.exportBtnText}>CSV</Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={16} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search staff ID, name, designation, college..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={16} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* Cadre Filter Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterTabsRow}>
          {CADRE_TABS.map((tab) => {
            const active = activeCadre === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setActiveCadre(tab.id)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={tab.icon}
                  size={14}
                  color={active ? '#FFFFFF' : '#64748B'}
                />
                <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor="#4F46E5"
            colors={['#4F46E5']}
          />
        }
      >
        {filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="hourglass-outline" size={42} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>No Retirement Records Found</Text>
            <Text style={styles.emptySub}>
              {search ? 'Try adjusting your search filters.' : 'No superannuation records scheduled.'}
            </Text>
          </View>
        ) : (
          filtered.map((record, idx) => {
            const isTeaching = record.cadre === 'Teaching';
            return (
              <View key={record.id || idx} style={styles.card}>
                {/* Top Row: Serial & Cadre Badge */}
                <View style={styles.cardTop}>
                  <View style={styles.serialBadge}>
                    <Text style={styles.serialText}>#{record.serialNo || idx + 1}</Text>
                  </View>
                  <View style={styles.badgesRow}>
                    <View
                      style={[
                        styles.cadreBadge,
                        { backgroundColor: isTeaching ? '#EEF2FF' : '#ECFDF5' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.cadreBadgeText,
                          { color: isTeaching ? '#4338CA' : '#047857' },
                        ]}
                      >
                        {record.cadre || 'Staff'}
                      </Text>
                    </View>
                    <View style={styles.retireBadge}>
                      <Ionicons name="time" size={12} color="#D97706" />
                      <Text style={styles.retireBadgeText}>Superannuation</Text>
                    </View>
                  </View>
                </View>

                {/* Name & Title */}
                <Text style={styles.cardTitle}>{record.name}</Text>
                <Text style={styles.cardSub}>
                  {record.designation} • ID: {record.staffId || record.staff_id || '—'}
                </Text>

                {/* Details Grid */}
                <View style={styles.detailsBox}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>College / Campus</Text>
                    <Text style={styles.detailValue}>{record.college || 'VCSG UUHF Campus'}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Department</Text>
                    <Text style={styles.detailValue}>{record.department || 'All Departments'}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Superannuation Date</Text>
                    <Text style={[styles.detailValue, { color: '#DC2626', fontWeight: '700' }]}>
                      {record.superannuationDate || record.retire_date || '31 March 2027'}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Pension Proceedings</Text>
                    <Text style={[styles.detailValue, { color: '#059669' }]}>
                      {record.pensionStatus || 'File Under Process'}
                    </Text>
                  </View>
                </View>

                {/* Action Buttons */}
                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={styles.actionBtnPrimary}
                    onPress={() => handleViewDossier(record)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="folder-open" size={14} color="#FFFFFF" />
                    <Text style={styles.actionBtnPrimaryText}>Service Dossier</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionBtnSecondary}
                    onPress={() => setDetailsModal({ visible: true, item: record })}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="document-text-outline" size={14} color="#4F46E5" />
                    <Text style={styles.actionBtnSecondaryText}>Pension Proceedings</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Pension Proceedings Modal */}
      <Modal visible={detailsModal.visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Superannuation & Pension Proceedings</Text>
              <TouchableOpacity onPress={() => setDetailsModal({ visible: false, item: null })}>
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.modalEmpName}>{detailsModal.item?.name}</Text>
              <Text style={styles.modalEmpSub}>
                {detailsModal.item?.designation} • {detailsModal.item?.college}
              </Text>

              <View style={styles.modalTimeline}>
                <View style={styles.timelineRow}>
                  <Ionicons name="checkmark-circle" size={18} color="#10B981" />
                  <View style={styles.timelineContent}>
                    <Text style={styles.timelineTitle}>Service Book Audit Completed</Text>
                    <Text style={styles.timelineDesc}>Service records verified against University Statutes.</Text>
                  </View>
                </View>

                <View style={styles.timelineRow}>
                  <Ionicons name="time" size={18} color="#F59E0B" />
                  <View style={styles.timelineContent}>
                    <Text style={styles.timelineTitle}>No Dues Certificate (NDC)</Text>
                    <Text style={styles.timelineDesc}>Central Store, Library & Finance clearance in progress.</Text>
                  </View>
                </View>

                <View style={styles.timelineRow}>
                  <Ionicons name="ellipse-outline" size={18} color="#94A3B8" />
                  <View style={styles.timelineContent}>
                    <Text style={styles.timelineTitle}>Pension Payment Order (PPO)</Text>
                    <Text style={styles.timelineDesc}>Scheduled for issuance upon final superannuation.</Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={styles.modalDossierBtn}
                onPress={() => {
                  const emp = detailsModal.item;
                  setDetailsModal({ visible: false, item: null });
                  handleViewDossier(emp);
                }}
              >
                <Ionicons name="open-outline" size={16} color="#FFFFFF" />
                <Text style={styles.modalDossierBtnText}>Open Full Service Dossier</Text>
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
    top: 50,
    left: 20,
    right: 20,
    zIndex: 999,
    backgroundColor: '#0F172A',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
    ...THEME.shadows.md,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  header: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 12 : 20,
    paddingBottom: 14,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTitleBox: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveText: {
    fontSize: 10,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  statBox: {
    alignItems: 'center',
  },
  statNum: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#059669',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  exportBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    padding: 0,
  },
  filterTabsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  filterPillActive: {
    backgroundColor: '#4F46E5',
  },
  filterPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 16,
    paddingBottom: 115,
    gap: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    ...THEME.shadows.sm,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  serialBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  serialText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 6,
  },
  cadreBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  cadreBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  retireBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  retireBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B45309',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  cardSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 10,
  },
  detailsBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    gap: 6,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 12,
    color: '#64748B',
  },
  detailValue: {
    fontSize: 12,
    color: '#1E293B',
    fontWeight: '500',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  actionBtnPrimaryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  actionBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF2FF',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  actionBtnSecondaryText: {
    color: '#4338CA',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 12,
  },
  emptySub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    ...THEME.shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0F172A',
    padding: 14,
  },
  modalTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalBody: {
    padding: 16,
  },
  modalEmpName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalEmpSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 14,
  },
  modalTimeline: {
    gap: 12,
    marginBottom: 16,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  timelineContent: {
    flex: 1,
  },
  timelineTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  timelineDesc: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  modalDossierBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  modalDossierBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
