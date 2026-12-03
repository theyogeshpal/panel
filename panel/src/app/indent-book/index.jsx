import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { enterpriseModulesService } from '../../services/enterpriseModulesService';
import PaginationBar from '../../components/PaginationBar';

const SUB_TABS = [
  { id: 'approved', label: 'Approved List', icon: 'checkmark-circle-outline' },
  { id: 'pending', label: 'Pending/Create', icon: 'time-outline' },
  { id: 'rejected', label: 'Rejected List', icon: 'close-circle-outline' },
];

export default function IndentBookScreen() {
  const params = useLocalSearchParams();
  const initialTab =
    params.tab === 'pending' || params.tab === 'rejected' ? params.tab : 'approved';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ store_name: 'FRM', book_no: '15', date: '' });
  const [assetRows, setAssetRows] = useState([
    { asset_name: '', category: '', sub_category: '', unit: '', qty_required: '' },
  ]);
  const [assetPickerIdx, setAssetPickerIdx] = useState(null);

  const ASSET_OPTIONS = [
    { name: 'Desktop Computer', category: 'IT Equipment', sub_category: 'Hardware', unit: 'Nos' },
    { name: 'Office Chair', category: 'Furniture', sub_category: 'Seating', unit: 'Nos' },
    { name: 'A4 Paper Rim', category: 'Stationery', sub_category: 'Paper', unit: 'Pkt' },
    { name: 'Printer Toner', category: 'IT Equipment', sub_category: 'Consumables', unit: 'Nos' },
  ];

  useEffect(() => {
    if (params.tab === 'approved' || params.tab === 'pending' || params.tab === 'rejected') {
      setActiveTab(params.tab);
    }
  }, [params.tab]);

  const loadData = async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);
    try {
      const statusMap = {
        approved: 'Approved',
        pending: 'Pending',
        rejected: 'Rejected',
      };
      const res = await enterpriseModulesService.getIndentBooks(statusMap[activeTab], manual);
      setItems(Array.isArray(res.data) ? res.data : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const handleCreateIndent = async () => {
    if (!form.store_name.trim() || !form.book_no.trim() || !form.date.trim()) {
      Alert.alert('Validation', 'Please enter Store Name, Book No., and Date (YYYY-MM-DD)');
      return;
    }
    setSubmitting(true);
    try {
      const res = await enterpriseModulesService.createIndentBook({
        store_name: form.store_name.trim(),
        book_no: form.book_no.trim(),
        date: form.date.trim(),
        assets: assetRows,
      });
      if (res?.success !== false) {
        setForm({ store_name: 'FRM', book_no: '', date: '' });
        setAssetRows([{ asset_name: '', category: '', sub_category: '', unit: '', qty_required: '' }]);
        Alert.alert('Success', 'Indent book submitted successfully');
        loadData(true);
      } else {
        Alert.alert('Error', res?.message || 'Failed to create indent');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const q = search.toLowerCase();
  const filtered = items.filter(
    (it) =>
      !q ||
      (it.store_name || '').toLowerCase().includes(q) ||
      (it.book_no || '').toLowerCase().includes(q) ||
      (it.status || '').toLowerCase().includes(q)
  );
  const startIdx = (page - 1) * pageSize;
  const paged = filtered.slice(startIdx, startIdx + pageSize);

  const bannerTitle =
    activeTab === 'approved'
      ? 'List of Indent Book Approved'
      : activeTab === 'pending'
      ? 'Pending / Create Indent Book'
      : 'List of Indent Book Rejected';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" backgroundColor="#0F172A" />
      <View style={styles.topHeader}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.topTitle}>Indent Book</Text>
          <Text style={styles.topSub}>Employee Portal • Indent Book</Text>
        </View>
        <TouchableOpacity onPress={() => loadData(true)} style={styles.backBtn}>
          <Ionicons name="refresh" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <View style={styles.subTabsRow}>
        {SUB_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.subTabPill, isActive && styles.subTabPillActive]}
              onPress={() => {
                setActiveTab(tab.id);
                setPage(1);
                setSearch('');
              }}
            >
              <Ionicons
                name={tab.icon}
                size={14}
                color={isActive ? '#FFFFFF' : '#64748B'}
              />
              <Text style={[styles.subTabText, isActive && styles.subTabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} colors={['#6366F1']} />
        }
      >
        <View style={styles.banner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>
              {activeTab === 'pending' ? 'Indent Book' : bannerTitle}
            </Text>
            <Text style={styles.bannerSub}>
              {activeTab === 'pending'
                ? 'Manage and view details for Indent Book'
                : `Manage and view details for ${bannerTitle}`}
            </Text>
          </View>
        </View>

        {activeTab === 'pending' && (
          <View style={styles.card}>
            <Text style={styles.inputLabel}>Store Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. FRM"
              placeholderTextColor="#94A3B8"
              value={form.store_name}
              onChangeText={(v) => setForm((p) => ({ ...p, store_name: v }))}
            />

            <Text style={styles.inputLabel}>Book No. *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 15"
              placeholderTextColor="#94A3B8"
              value={form.book_no}
              onChangeText={(v) => setForm((p) => ({ ...p, book_no: v }))}
            />

            <Text style={styles.inputLabel}>Date *</Text>
            <TextInput
              style={styles.input}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#94A3B8"
              value={form.date}
              onChangeText={(v) => setForm((p) => ({ ...p, date: v }))}
            />

            <View style={{ backgroundColor: '#6366F1', borderRadius: 8, padding: 10, marginTop: 6 }}>
              <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>Asset Details</Text>
            </View>

            {assetRows.map((row, idx) => (
              <View key={idx} style={{ borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 10, gap: 8, backgroundColor: '#F8FAFC' }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#1E293B' }}>S.No. {idx + 1}</Text>
                  {assetRows.length > 1 && (
                    <TouchableOpacity onPress={() => setAssetRows((prev) => prev.filter((_, i) => i !== idx))}>
                      <Ionicons name="trash-outline" size={18} color="#EF4444" />
                    </TouchableOpacity>
                  )}
                </View>

                <Text style={styles.inputLabel}>Asset Name</Text>
                <TouchableOpacity
                  style={{ backgroundColor: '#7C3AED', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
                  onPress={() => setAssetPickerIdx(idx)}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '600' }}>
                    {row.asset_name || '--- Select ---'}
                  </Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Category</Text>
                    <TextInput style={styles.input} value={row.category} placeholder="Category" placeholderTextColor="#94A3B8" onChangeText={(v) => setAssetRows((p) => p.map((r, i) => (i === idx ? { ...r, category: v } : r)))} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Sub Category</Text>
                    <TextInput style={styles.input} value={row.sub_category} placeholder="Sub Category" placeholderTextColor="#94A3B8" onChangeText={(v) => setAssetRows((p) => p.map((r, i) => (i === idx ? { ...r, sub_category: v } : r)))} />
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Unit</Text>
                    <TextInput style={styles.input} value={row.unit} placeholder="Unit" placeholderTextColor="#94A3B8" onChangeText={(v) => setAssetRows((p) => p.map((r, i) => (i === idx ? { ...r, unit: v } : r)))} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Quantity Required</Text>
                    <TextInput style={styles.input} keyboardType="numeric" value={row.qty_required} placeholder="Enter" placeholderTextColor="#94A3B8" onChangeText={(v) => setAssetRows((p) => p.map((r, i) => (i === idx ? { ...r, qty_required: v } : r)))} />
                  </View>
                </View>
              </View>
            ))}

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
              <TouchableOpacity
                style={{ backgroundColor: '#7C3AED', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 }}
                onPress={() => setAssetRows((p) => [...p, { asset_name: '', category: '', sub_category: '', unit: '', qty_required: '' }])}
              >
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>ADD MORE</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleCreateIndent}
                disabled={submitting}
              >
                <Text style={styles.saveText}>{submitting ? 'Submitting...' : 'Submit'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={styles.searchBox}>
          <Ionicons name="search" size={16} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by Store Name, Book No..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={(t) => {
              setSearch(t);
              setPage(1);
            }}
          />
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#6366F1" style={{ marginTop: 30 }} />
        ) : paged.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="book-outline" size={32} color="#94A3B8" />
            <Text style={styles.emptyText}>No Indent Book records found</Text>
          </View>
        ) : (
          <>
            {paged.map((item, idx) => (
              <View key={item.id || idx} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle}>
                    #{startIdx + idx + 1} • {item.store_name || 'Main Store'}
                  </Text>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor:
                          item.status === 'Approved'
                            ? '#DCFCE7'
                            : item.status === 'Rejected'
                            ? '#FEE2E2'
                            : '#FEF3C7',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        {
                          color:
                            item.status === 'Approved'
                              ? '#15803D'
                              : item.status === 'Rejected'
                              ? '#DC2626'
                              : '#D97706',
                        },
                      ]}
                    >
                      {item.status || 'Pending'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.metaText}>Book No: {item.book_no || '—'}</Text>
                <View style={styles.datesRow}>
                  <Text style={styles.dateText}>Date: {item.date || '—'}</Text>
                  <Text style={styles.dateText}>
                    {activeTab === 'rejected'
                      ? `Rejected: ${item.rejected_date || '—'}`
                      : `Approve Date: ${item.approved_date || '—'}`}
                  </Text>
                </View>
              </View>
            ))}
            <PaginationBar
              currentPage={page}
              totalPages={Math.max(1, Math.ceil(filtered.length / pageSize))}
              totalRecords={filtered.length}
              pageSize={pageSize}
              onPageChange={(p) => setPage(p)}
              onPageSizeChange={(s) => {
                setPageSize(s);
                setPage(1);
              }}
            />
          </>
        )}
      </ScrollView>

      <Modal visible={assetPickerIdx !== null} transparent animationType="fade" onRequestClose={() => setAssetPickerIdx(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Asset Name</Text>
              <TouchableOpacity onPress={() => setAssetPickerIdx(null)}>
                <Ionicons name="close" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              {ASSET_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt.name}
                  style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}
                  onPress={() => {
                    setAssetRows((prev) =>
                      prev.map((r, i) =>
                        i === assetPickerIdx
                          ? { ...r, asset_name: opt.name, category: opt.category, sub_category: opt.sub_category, unit: opt.unit }
                          : r
                      )
                    );
                    setAssetPickerIdx(null);
                  }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '600', color: '#0F172A' }}>{opt.name}</Text>
                  <Text style={{ fontSize: 11, color: '#64748B' }}>{opt.category} • {opt.sub_category} ({opt.unit})</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0F172A' },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  topSub: { fontSize: 11, color: '#94A3B8' },
  subTabsRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  subTabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  subTabPillActive: { backgroundColor: '#6366F1' },
  subTabText: { fontSize: 11, fontWeight: '700', color: '#64748B' },
  subTabTextActive: { color: '#FFFFFF' },
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  banner: {
    backgroundColor: '#6366F1',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bannerTitle: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  bannerSub: { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  createBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, color: '#0F172A' },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 32,
    alignItems: 'center',
    gap: 8,
  },
  emptyText: { fontSize: 13, color: '#64748B', fontWeight: '500' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 6,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A', flex: 1 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  statusText: { fontSize: 11, fontWeight: '700' },
  metaText: { fontSize: 12, color: '#475569' },
  datesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  dateText: { fontSize: 12, color: '#334155', fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: 16 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 14, overflow: 'hidden' },
  modalHeader: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  modalBody: { padding: 16, gap: 10 },
  inputLabel: { fontSize: 12, fontWeight: '600', color: '#1E293B' },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#0F172A',
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  cancelBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 8, backgroundColor: '#F1F5F9' },
  cancelText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  saveBtn: { paddingHorizontal: 18, paddingVertical: 9, borderRadius: 8, backgroundColor: '#6366F1' },
  saveText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
});
