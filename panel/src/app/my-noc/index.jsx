import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { authService } from '../../services/authService';
import { fetchMyNocApplications, applyForNoc } from '../../services/nocService';
import { pickDocument } from '../../utils/filePicker';

export default function MyNocApplicationsScreen() {
  const router = useRouter();
  const currentUser = authService.getUser();

  const [tab, setTab] = useState('all'); // 'all' | 'in_process' | 'rejected'
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [counts, setCounts] = useState({ all: 0, in_process: 0, rejected: 0, issued: 0 });
  const [items, setItems] = useState([]);

  // Apply Modal
  const [applyModalVisible, setApplyModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [pdfFile, setPdfFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await fetchMyNocApplications({
        employeeId: currentUser?.id,
        tab,
        search,
      });
      setCounts(res.counts);
      setItems(res.items);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [currentUser?.id, tab, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleApplySubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Validation', 'Please enter NOC Title & Purpose.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await applyForNoc({
        employeeId: currentUser?.id,
        title: title.trim(),
        description: description.trim(),
      });
      if (res.success) {
        setApplyModalVisible(false);
        setTitle('');
        setDescription('');
        Alert.alert('Success', res.message || 'NOC Application submitted.');
        loadData();
      } else {
        Alert.alert('Error', res.message || 'Could not submit NOC.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const tabTitles = {
    all: 'My NOC Applications — All Applications',
    in_process: 'My NOC Applications — In Process',
    rejected: 'My NOC Applications — Rejected',
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={20} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>My NOC Applications</Text>
        <TouchableOpacity style={styles.applyTopBtn} onPress={() => setApplyModalVisible(true)}>
          <Feather name="plus" size={14} color="#FFFFFF" />
          <Text style={styles.applyTopBtnText}>Apply for NOC</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#4F46E5']} />}
      >
        {/* Purple Header Banner */}
        <LinearGradient colors={['#4F46E5', '#7C3AED']} style={styles.banner}>
          <Text style={styles.bannerTitle}>{tabTitles[tab]}</Text>
          <Text style={styles.bannerSub}>
            Track your No Objection Certificate requests through the approval hierarchy (Registrar → Vice Chancellor → Admin)
          </Text>
        </LinearGradient>

        {/* 4 Summary Cards */}
        <View style={styles.summaryGrid}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNum}>{counts.all}</Text>
            <Text style={styles.summaryLabel}>ALL APPLICATIONS</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={[styles.summaryNum, { color: '#D97706' }]}>{counts.in_process}</Text>
            <Text style={styles.summaryLabel}>IN PROCESS</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={[styles.summaryNum, { color: '#DC2626' }]}>{counts.rejected}</Text>
            <Text style={styles.summaryLabel}>REJECTED</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={[styles.summaryNum, { color: '#059669' }]}>{counts.issued}</Text>
            <Text style={styles.summaryLabel}>ISSUED NOCS</Text>
          </View>
        </View>

        {/* 3 Filter Tabs */}
        <View style={styles.tabsRow}>
          <TouchableOpacity
            style={[styles.tabPill, tab === 'all' && styles.tabPillActive]}
            onPress={() => setTab('all')}
          >
            <Text style={[styles.tabText, tab === 'all' && styles.tabTextActive]}>
              All Applications ({counts.all})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabPill, tab === 'in_process' && styles.tabPillActive]}
            onPress={() => setTab('in_process')}
          >
            <Text style={[styles.tabText, tab === 'in_process' && styles.tabTextActive]}>
              In Process ({counts.in_process})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabPill, tab === 'rejected' && styles.tabPillActive]}
            onPress={() => setTab('rejected')}
          >
            <Text style={[styles.tabText, tab === 'rejected' && styles.tabTextActive]}>
              Reject ({counts.rejected})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search Input */}
        <View style={styles.searchBox}>
          <Feather name="search" size={16} color="#64748B" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by Application No, Title..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {/* Applications List */}
        {loading ? (
          <ActivityIndicator size="large" color="#4F46E5" style={{ marginTop: 30 }} />
        ) : items.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="folder-open-outline" size={40} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>
              {tab === 'in_process'
                ? 'No In-Process Applications'
                : tab === 'rejected'
                ? 'No Rejected Applications'
                : 'No Applications Found'}
            </Text>
            <Text style={styles.emptySub}>
              {tab === 'all'
                ? 'You have not submitted any NOC applications yet.'
                : 'You currently have no applications in this category.'}
            </Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => setApplyModalVisible(true)}>
              <Feather name="plus-circle" size={15} color="#FFFFFF" />
              <Text style={styles.emptyBtnText}>Apply for New NOC</Text>
            </TouchableOpacity>
          </View>
        ) : (
          items.map((item) => (
            <View key={item.id} style={styles.itemCard}>
              <View style={styles.itemTop}>
                <Text style={styles.appNo}>{item.application_number}</Text>
                <View style={styles.statusBadge}>
                  <Text style={styles.statusText}>{item.status}</Text>
                </View>
              </View>
              <Text style={styles.itemTitle}>{item.title}</Text>
              {!!item.description && <Text style={styles.itemDesc}>{item.description}</Text>}
              <Text style={styles.itemDate}>Applied Date: {item.applied_date}</Text>
              {tab === 'rejected' && !!item.rejection_reason && (
                <Text style={styles.rejectReason}>Reason: {item.rejection_reason}</Text>
              )}
            </View>
          ))
        )}
      </ScrollView>

      {/* Apply for NOC Modal */}
      <Modal visible={applyModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Apply for NOC (No Objection Certificate)</Text>
              <Text style={{ fontSize: 11, color: '#64748B' }}>
                Applicant: <Text style={{ fontWeight: '700', color: '#0F172A' }}>{currentUser?.name || 'Employee'}</Text> • Date: {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
              </Text>

              <Text style={styles.fieldLabel}>NOC Title / Purpose *</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g., NOC for Passport, Higher Studies, Job Application..."
                placeholderTextColor="#94A3B8"
                value={title}
                onChangeText={setTitle}
              />

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={styles.fieldLabel}>Brief Description</Text>
                <Text style={{ fontSize: 11, color: '#64748B' }}>{description.length} / 500 characters</Text>
              </View>
              <TextInput
                style={[styles.modalInput, { height: 90, textAlignVertical: 'top' }]}
                placeholder="Provide a brief description of your request (maximum 500 characters)..."
                placeholderTextColor="#94A3B8"
                multiline
                maxLength={500}
                value={description}
                onChangeText={setDescription}
              />

              <Text style={styles.fieldLabel}>Application Letter / Required Format Document (PDF) *</Text>
              <TouchableOpacity
                style={styles.pdfPickerBox}
                onPress={async () => {
                  const picked = await pickDocument({ type: 'application/pdf' });
                  if (picked) setPdfFile(picked);
                }}
              >
                <Feather name="upload-cloud" size={22} color="#4F46E5" />
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A', marginTop: 4 }}>
                  {pdfFile ? pdfFile.name : 'Tap to choose PDF file (Max 10 MB)'}
                </Text>
              </TouchableOpacity>

              <View style={styles.noteBox}>
                <Text style={{ fontSize: 11, color: '#4338CA' }}>
                  Approval Flow Note: Upon submission, a unique application number will be generated and status set to 'Pending at Registrar'.
                </Text>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => setApplyModalVisible(false)}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.submitBtn} onPress={handleApplySubmit} disabled={submitting}>
                  <Text style={styles.submitBtnText}>{submitting ? 'Submitting...' : 'Submit Application'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backBtn: { padding: 4 },
  topBarTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  applyTopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#10B981',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  applyTopBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  container: { flex: 1 },
  content: { padding: 16, gap: 12, paddingBottom: 32 },

  banner: { borderRadius: 14, padding: 16 },
  bannerTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  bannerSub: { color: '#E0E7FF', fontSize: 12, marginTop: 4 },

  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  summaryCard: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  summaryNum: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  summaryLabel: { fontSize: 10, fontWeight: '700', color: '#64748B', marginTop: 2 },

  tabsRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  tabPill: { backgroundColor: '#FFFFFF', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  tabPillActive: { backgroundColor: '#4F46E5', borderColor: '#4F46E5' },
  tabText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  tabTextActive: { color: '#FFFFFF' },

  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    height: 44,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, color: '#0F172A' },

  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A', marginTop: 10 },
  emptySub: { fontSize: 12, color: '#64748B', textAlign: 'center', marginTop: 4 },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#10B981',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 14,
  },
  emptyBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },

  itemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 4,
  },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  appNo: { fontSize: 12, fontWeight: '800', color: '#4F46E5' },
  statusBadge: { backgroundColor: '#EEF2FF', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusText: { fontSize: 10, fontWeight: '700', color: '#4F46E5' },
  itemTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A', marginTop: 2 },
  itemDesc: { fontSize: 12, color: '#475569' },
  itemDate: { fontSize: 11, color: '#64748B', marginTop: 4 },
  rejectReason: { fontSize: 12, color: '#DC2626', fontWeight: '600', marginTop: 4 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 18, gap: 12 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: '#334155' },
  pdfPickerBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  noteBox: {
    backgroundColor: '#EEF2FF',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#0F172A',
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 },
  cancelBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8, backgroundColor: '#F1F5F9' },
  cancelBtnText: { color: '#475569', fontWeight: '700', fontSize: 13 },
  submitBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, backgroundColor: '#4F46E5' },
  submitBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
});
