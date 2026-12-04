import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { enterpriseModulesService } from '../../services/enterpriseModulesService';
import PaginationBar from '../../components/PaginationBar';

export default function IncrementApprovedScreen() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const loadData = async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await enterpriseModulesService.getIncrementApproved(manual);
      setItems(Array.isArray(res.data) ? res.data : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const q = search.toLowerCase();
  const filtered = items.filter(
    (it) =>
      !q ||
      (it.employee_name || '').toLowerCase().includes(q) ||
      (it.college_name || '').toLowerCase().includes(q) ||
      (it.department || '').toLowerCase().includes(q) ||
      (it.designation || '').toLowerCase().includes(q)
  );
  const startIdx = (page - 1) * pageSize;
  const paged = filtered.slice(startIdx, startIdx + pageSize);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" backgroundColor="#0F172A" />
      <View style={styles.topHeader}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.topTitle}>Increment Approved</Text>
          <Text style={styles.topSub}>Employee Portal • Increment Approved</Text>
        </View>
        <TouchableOpacity onPress={() => loadData(true)} style={styles.backBtn}>
          <Ionicons name="refresh" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} colors={['#6366F1']} />
        }
      >
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>Increment Approved List</Text>
          <Text style={styles.bannerSub}>View approved increment details</Text>
        </View>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={16} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by employee, college, department..."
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
            <Ionicons name="trending-up-outline" size={32} color="#94A3B8" />
            <Text style={styles.emptyText}>No Increment Approved records found</Text>
          </View>
        ) : (
          <>
            {paged.map((item, idx) => (
              <View key={item.id || idx} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle}>
                    #{startIdx + idx + 1} • {item.employee_name || 'Employee'}
                  </Text>
                  <View style={styles.statusBadge}>
                    <Text style={styles.statusText}>{item.status || 'Approved'}</Text>
                  </View>
                </View>
                <Text style={styles.metaText}>{item.college_name || 'VCSG UUHF'}</Text>
                <Text style={styles.metaText}>
                  {item.department || '—'} • {item.designation || '—'}
                </Text>
                <Text style={styles.dateText}>Increment Date: {item.increment_date || '—'}</Text>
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
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  banner: { backgroundColor: '#6366F1', borderRadius: 12, padding: 14 },
  bannerTitle: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  bannerSub: { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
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
    gap: 4,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A', flex: 1 },
  statusBadge: { backgroundColor: '#DCFCE7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  statusText: { fontSize: 11, fontWeight: '700', color: '#15803D' },
  metaText: { fontSize: 12, color: '#475569' },
  dateText: { fontSize: 12, color: '#334155', fontWeight: '600', marginTop: 4 },
});
