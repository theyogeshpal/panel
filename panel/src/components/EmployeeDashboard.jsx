import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Share,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { fetchEmployeeDashboard } from '../services/dashboardService';
import { authService } from '../services/authService';

export default function EmployeeDashboard() {
  const router = useRouter();
  const currentUser = authService.getUser();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [serverMeta, setServerMeta] = useState({
    day: new Date().toLocaleDateString('en-US', { weekday: 'long' }),
    date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  });
  const [celebrationFilter, setCelebrationFilter] = useState('all');

  const loadData = useCallback(async (forceRefresh = false) => {
    try {
      const res = await fetchEmployeeDashboard(currentUser?.id, forceRefresh);
      if (res.isLive && res.data) {
        setDashboard(res.data);
        setServerMeta({
          day: res.serverDay || serverMeta.day,
          date: res.serverDate || serverMeta.date,
          time: res.serverTime || serverMeta.time,
        });
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [currentUser?.id]);

  useEffect(() => {
    loadData();
    const timer = setInterval(() => {
      setServerMeta((prev) => ({
        ...prev,
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      }));
    }, 1000);
    return () => clearInterval(timer);
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData(true);
  };

  const emp = dashboard?.employee || {
    id: currentUser?.id,
    name: currentUser?.name || 'Employee',
    designation: 'Faculty / Staff',
    department: 'University Department',
    college: 'VCSG UUHF',
    last_login: currentUser?.last_login || '',
  };

  const celebrations = Array.isArray(dashboard?.celebrations) ? dashboard.celebrations : [];
  const todayCelebrations = celebrations.filter((c) => c.is_today || c.days_remaining === 0);
  const visibleCelebrations = celebrationFilter === 'today' ? todayCelebrations : celebrations;

  const summary = dashboard?.summary || {
    payslip_count: 0,
    announcements_count: 0,
    upcoming_holidays_count: 0,
  };
  const activeComplaints = Array.isArray(dashboard?.active_complaints) ? dashboard.active_complaints : [];
  const announcements = Array.isArray(dashboard?.announcements) ? dashboard.announcements : [];

  const handleCopyWish = async (personName, type) => {
    const msg = `Warmest wishes to ${personName} on their ${type || 'special day'}!`;
    try {
      await Share.share({ message: msg });
    } catch {
      Alert.alert('Wish Copied', msg);
    }
  };

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text style={styles.loaderText}>Loading Employee Portal...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#4F46E5']} />}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Executive Gradient Welcome Hero */}
      <LinearGradient colors={['#1E1B4B', '#312E81', '#4F46E5']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View style={styles.avatarRing}>
            <Text style={styles.avatarText}>{(emp.name || 'E').charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.heroInfo}>
            <View style={styles.badgeRow}>
              <View style={styles.portalBadge}>
                <Text style={styles.portalBadgeText}>EMPLOYEE PORTAL</Text>
              </View>
              <View style={styles.activeBadge}>
                <View style={styles.activeDot} />
                <Text style={styles.activeBadgeText}>Active</Text>
              </View>
            </View>
            <Text style={styles.heroName} numberOfLines={1}>Welcome, {emp.name}</Text>
            <Text style={styles.heroSub} numberOfLines={1}>
              {emp.college} • {emp.department}
            </Text>
          </View>
        </View>

        <View style={styles.clockStrip}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Feather name="calendar" size={13} color="#C7D2FE" />
            <Text style={styles.clockDay}>{serverMeta.day}, {serverMeta.date}</Text>
          </View>
          <Text style={styles.clockTime}>{serverMeta.time}</Text>
        </View>

        <View style={styles.heroActionsRow}>
          <TouchableOpacity
            style={styles.heroPrimaryBtn}
            onPress={() => router.push(`/staff/employees/${emp.id || 1}`)}
          >
            <Feather name="user" size={14} color="#1E1B4B" />
            <Text style={styles.heroPrimaryBtnText}>My Profile</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.heroLogoutBtn}
            onPress={async () => {
              await authService.logout();
              router.replace('/login');
            }}
          >
            <Feather name="log-out" size={14} color="#FFFFFF" />
            <Text style={styles.heroLogoutBtnText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* 2. Department Celebrations */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>🎉 Department Celebrations</Text>
            <Text style={styles.sectionSub}>Today's & upcoming moments in {emp.department}</Text>
          </View>
        </View>

        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[styles.filterPill, celebrationFilter === 'all' && styles.filterPillActive]}
            onPress={() => setCelebrationFilter('all')}
          >
            <Text style={[styles.filterPillText, celebrationFilter === 'all' && styles.filterPillTextActive]}>
              All ({celebrations.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterPill, celebrationFilter === 'today' && styles.filterPillActive]}
            onPress={() => setCelebrationFilter('today')}
          >
            <Text style={[styles.filterPillText, celebrationFilter === 'today' && styles.filterPillTextActive]}>
              Today ({todayCelebrations.length})
            </Text>
          </TouchableOpacity>
        </View>

        {visibleCelebrations.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No celebrations found for this filter.</Text>
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
            {visibleCelebrations.slice(0, 8).map((item, idx) => (
              <LinearGradient key={item.id || idx} colors={['#FAF5FF', '#F3E8FF']} style={styles.celebrationCard}>
                <View style={styles.celebHeader}>
                  <View style={styles.celebTypeBadge}>
                    <Text style={styles.celebTypeText}>{item.type || 'Birthday'}</Text>
                  </View>
                  <Text style={styles.celebDate}>{item.date || item.formatted_date || 'Upcoming'}</Text>
                </View>
                <Text style={styles.celebName} numberOfLines={1}>{item.name || item.employee_name}</Text>
                <Text style={styles.celebDept} numberOfLines={1}>{item.department || emp.department}</Text>
                <Text style={styles.celebWish} numberOfLines={2}>
                  Wishing you good health and a wonderful year ahead!
                </Text>
                <TouchableOpacity
                  style={styles.copyWishBtn}
                  onPress={() => handleCopyWish(item.name || item.employee_name, item.type)}
                >
                  <Feather name="copy" size={12} color="#FFFFFF" />
                  <Text style={styles.copyWishText}>Copy Wish</Text>
                </TouchableOpacity>
              </LinearGradient>
            ))}
          </ScrollView>
        )}
      </View>

      {/* 3. Summary Cards */}
      <View style={styles.summaryGrid}>
        <TouchableOpacity style={styles.summaryCard} onPress={() => router.push('/payroll')}>
          <View style={styles.summaryTop}>
            <View style={[styles.iconCircle, { backgroundColor: '#EEF2FF' }]}>
              <Feather name="credit-card" size={18} color="#4F46E5" />
            </View>
            <View style={[styles.tagPill, { backgroundColor: '#EEF2FF' }]}>
              <Text style={[styles.tagText, { color: '#4F46E5' }]}>Verified</Text>
            </View>
          </View>
          <Text style={styles.summaryTitle}>Payslip</Text>
          <Text style={styles.summaryDesc}>Monthly salary & compensation ({summary.payslip_count})</Text>
          <Text style={styles.summaryLink}>View Details →</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.summaryCard} onPress={() => router.push('/announcements')}>
          <View style={styles.summaryTop}>
            <View style={[styles.iconCircle, { backgroundColor: '#ECFDF5' }]}>
              <Ionicons name="megaphone-outline" size={18} color="#059669" />
            </View>
            <View style={[styles.tagPill, { backgroundColor: '#ECFDF5' }]}>
              <Text style={[styles.tagText, { color: '#059669' }]}>Notice</Text>
            </View>
          </View>
          <Text style={styles.summaryTitle}>
            {summary.announcements_count} {summary.announcements_count === 1 ? 'Current Announcement' : 'Current Announcements'}
          </Text>
          <Text style={styles.summaryDesc}>Active institutional updates</Text>
          <Text style={[styles.summaryLink, { color: '#059669' }]}>View Details →</Text>
        </TouchableOpacity>

        <View style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <View style={[styles.iconCircle, { backgroundColor: '#E0F2FE' }]}>
              <Feather name="calendar" size={18} color="#0284C7" />
            </View>
            <View style={[styles.tagPill, { backgroundColor: '#E0F2FE' }]}>
              <Text style={[styles.tagText, { color: '#0284C7' }]}>Calendar</Text>
            </View>
          </View>
          <Text style={styles.summaryTitle}>{summary.upcoming_holidays_count} Upcoming Holidays</Text>
          <Text style={styles.summaryDesc}>Scheduled holiday calendar</Text>
          <Text style={styles.mutedLink}>
            {summary.upcoming_holidays_count === 0 ? 'No upcoming holidays' : 'View schedule'}
          </Text>
        </View>
      </View>

      {/* 4. Action Cards */}
      <View style={styles.actionGrid}>
        <View style={styles.actionCard}>
          <View style={styles.actionHeader}>
            <View style={[styles.iconCircle, { backgroundColor: '#EEF2FF' }]}>
              <MaterialCommunityIcons name="calendar-clock" size={18} color="#4F46E5" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.actionTitle}>Leave Management</Text>
              <Text style={styles.actionDesc}>View leave balance & submit new leave requests.</Text>
            </View>
          </View>
          <View style={styles.actionBtnRow}>
            <TouchableOpacity style={styles.primaryActionBtn} onPress={() => router.push('/leave-reports')}>
              <Text style={styles.primaryActionText}>View Leave Info</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.outlineActionBtn} onPress={() => router.push('/leave-approval')}>
              <Text style={styles.outlineActionText}>Request Leave</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.actionCard}>
          <View style={styles.actionHeader}>
            <View style={[styles.iconCircle, { backgroundColor: '#FFE4E6' }]}>
              <Feather name="alert-circle" size={18} color="#E11D48" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.actionTitle}>Logistic Complaint</Text>
              <Text style={styles.actionDesc}>Report facility, IT, or logistic maintenance issues.</Text>
            </View>
          </View>
          <View style={styles.actionBtnRow}>
            <TouchableOpacity style={styles.primaryActionBtn} onPress={() => router.push('/logistic-demand')}>
              <Text style={styles.primaryActionText}>Logistic Complaint Info</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.outlineActionBtn} onPress={() => router.push('/logistic-demand')}>
              <Text style={styles.outlineActionText}>Open Complaint</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* 5. Active Logistic Complaints */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Active Logistic Complaints ({activeComplaints.length})</Text>
          <TouchableOpacity onPress={() => router.push('/logistic-demand')}>
            <Text style={styles.viewAllLink}>View All</Text>
          </TouchableOpacity>
        </View>
        {activeComplaints.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>NO ACTIVE LOGISTIC COMPLAINTS FOUND.</Text>
          </View>
        ) : (
          activeComplaints.map((c) => (
            <View key={c.id} style={styles.listRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.listTitle}>{c.ticket_code} • {c.subject}</Text>
                <Text style={styles.listSub}>{c.created_at}</Text>
              </View>
              <View style={styles.statusPill}>
                <Text style={styles.statusPillText}>{c.status}</Text>
              </View>
            </View>
          ))
        )}
      </View>

      {/* 6. All Announcements */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>All Announcements</Text>
          <TouchableOpacity onPress={() => router.push('/announcements')}>
            <Text style={styles.viewAllLink}>View All →</Text>
          </TouchableOpacity>
        </View>
        {announcements.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No announcements available.</Text>
          </View>
        ) : (
          announcements.slice(0, 5).map((a, idx) => (
            <View key={a.id || idx} style={styles.listRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.listTitle}>{a.title}</Text>
                <Text style={styles.listSub}>{a.start_date || a.date || ''}</Text>
              </View>
              <Feather name="chevron-right" size={16} color="#94A3B8" />
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  content: { padding: 16, paddingBottom: 32, gap: 14 },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F1F5F9' },
  loaderText: { marginTop: 10, color: '#64748B', fontSize: 14, fontWeight: '600' },

  heroCard: {
    borderRadius: 20,
    padding: 18,
    gap: 14,
    shadowColor: '#312E81',
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarRing: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  heroInfo: { flex: 1 },
  badgeRow: { flexDirection: 'row', gap: 6, marginBottom: 4 },
  portalBadge: { backgroundColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  portalBadgeText: { color: '#E0E7FF', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  activeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(16,185,129,0.2)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  activeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#34D399' },
  activeBadgeText: { color: '#A7F3D0', fontSize: 10, fontWeight: '700' },
  heroName: { fontSize: 19, fontWeight: '800', color: '#FFFFFF' },
  heroSub: { fontSize: 12, color: '#C7D2FE', marginTop: 2 },

  clockStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
  },
  clockDay: { fontSize: 12, color: '#E0E7FF', fontWeight: '600' },
  clockTime: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },

  heroActionsRow: { flexDirection: 'row', gap: 10 },
  heroPrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    borderRadius: 12,
  },
  heroPrimaryBtnText: { color: '#1E1B4B', fontSize: 13, fontWeight: '800' },
  heroLogoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(239,68,68,0.88)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  heroLogoutBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },

  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A', flexShrink: 1 },
  sectionSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  viewAllLink: { fontSize: 12, fontWeight: '700', color: '#4F46E5', flexShrink: 0 },

  filterRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  filterPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: '#F1F5F9' },
  filterPillActive: { backgroundColor: '#4F46E5' },
  filterPillText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  filterPillTextActive: { color: '#FFFFFF' },

  celebrationCard: {
    width: 225,
    borderRadius: 14,
    padding: 13,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#E9D5FF',
  },
  celebHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  celebTypeBadge: { backgroundColor: '#7C3AED', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  celebTypeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  celebDate: { fontSize: 11, color: '#6B7280', fontWeight: '600' },
  celebName: { fontSize: 14, fontWeight: '800', color: '#1E1B4B' },
  celebDept: { fontSize: 11, color: '#64748B', marginTop: 2 },
  celebWish: { fontSize: 11, color: '#475569', marginTop: 6 },
  copyWishBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: '#4F46E5',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 10,
  },
  copyWishText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },

  summaryGrid: { gap: 10 },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  summaryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  iconCircle: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  tagPill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 8 },
  tagText: { fontSize: 10, fontWeight: '800' },
  summaryTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  summaryDesc: { fontSize: 12, color: '#64748B', marginTop: 2 },
  summaryLink: { fontSize: 12, fontWeight: '700', color: '#4F46E5', marginTop: 8 },
  mutedLink: { fontSize: 12, color: '#94A3B8', marginTop: 8 },

  actionGrid: { gap: 10 },
  actionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  actionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  actionTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  actionDesc: { fontSize: 12, color: '#64748B', marginTop: 2 },
  actionBtnRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  primaryActionBtn: { backgroundColor: '#4F46E5', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10 },
  primaryActionText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  outlineActionBtn: { borderWidth: 1, borderColor: '#4F46E5', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10 },
  outlineActionText: { color: '#4F46E5', fontSize: 12, fontWeight: '700' },

  emptyBox: { paddingVertical: 16, alignItems: 'center' },
  emptyText: { fontSize: 12, color: '#94A3B8', fontWeight: '600' },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  listTitle: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  listSub: { fontSize: 11, color: '#64748B', marginTop: 2 },
  statusPill: { backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusPillText: { fontSize: 10, fontWeight: '700', color: '#B45309', textTransform: 'uppercase' },
});
