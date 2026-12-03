import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  RefreshControl,
  Text,
  Platform,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Header } from '../../components/Header';
import { AnnouncementBanner } from '../../components/AnnouncementBanner';
import { AnnouncementsSection } from '../../components/AnnouncementsSection';
import { RecentSubmissionsSection } from '../../components/RecentSubmissionsSection';
import { MetricCards } from '../../components/MetricCards';
import { CelebrationsSection } from '../../components/CelebrationsSection';
import { RetirementsSection } from '../../components/RetirementsSection';
import { AnalyticsSection } from '../../components/AnalyticsSection';
import { THEME } from '../../constants/theme';
import { INSTITUTION_INFO } from '../../constants/mockData';
import {
  fetchDashboardSummary,
  FALLBACK_DASHBOARD_DATA,
} from '../../services/dashboardService';
import { navigateToPortalModule } from '../../utils/moduleNavigation';
import { authService } from '../../services/authService';
import EmployeeDashboard from '../../components/EmployeeDashboard';

export default function DashboardScreen() {
  const [currentUser, setCurrentUser] = useState(() => authService.getUser());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [dashboardData, setDashboardData] = useState(FALLBACK_DASHBOARD_DATA);

  useEffect(() => {
    setCurrentUser(authService.getUser());
    const unsub = authService.subscribe?.((session) => {
      setCurrentUser(session?.user || null);
    });
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  const loadData = async (isManual = false) => {
    if (isManual) setIsRefreshing(true);
    const result = await fetchDashboardSummary(isManual);
    setDashboardData(result);

    if (result.isLive) {
      showToast('✓ Connected to Live VCSG UUHF Server');
    } else if (isManual) {
      showToast('⚠️ API Unreachable: Using Cached Institutional Schema');
    }
    setIsRefreshing(false);
  };

  useEffect(() => {
    if (currentUser?.role_id !== 2) {
      loadData(false);
    }
  }, [currentUser?.role_id]);

  if (currentUser?.role_id === 2) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FAFC' }} edges={['top']}>
        <StatusBar style="dark" backgroundColor="#F8FAFC" />
        <EmployeeDashboard />
      </SafeAreaView>
    );
  }

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const handleRefresh = () => {
    loadData(true);
  };

  const handleCardPress = (metric) => {
    if (metric.id === 'personnel') {
      showToast('Opening Employees List...');
      router.push('/staff/employees');
      return;
    }
    if (metric.id === 'departments') {
      showToast('Opening Departments...');
      router.push({ pathname: '/organization', params: { tab: 'department' } });
      return;
    }
    if (metric.id === 'designations') {
      showToast('Opening Designation Roles...');
      router.push({ pathname: '/organization', params: { tab: 'designation' } });
      return;
    }
    showToast(`${metric.title}: ${metric.value} (${metric.badgeText})`);
  };

  const handleLogout = () => {
    const doLogout = async () => {
      await authService.logout();
      router.replace('/login');
    };

    if (Platform.OS === 'web') {
      const confirmed = typeof window !== 'undefined' ? window.confirm('Are you sure you want to log out of the Admin Console?') : true;
      if (confirmed) {
        doLogout();
      }
    } else {
      Alert.alert(
        'Admin Logout',
        'Are you sure you want to sign out of the Admin Console?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign Out', style: 'destructive', onPress: doLogout },
        ]
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Interactive Toast Notification */}
      {toastMessage && (
        <View style={styles.toastContainer}>
          <Text style={styles.toastText}>✓ {toastMessage}</Text>
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#4F46E5"
            colors={['#4F46E5']}
          />
        }
      >
        {/* 1. Header: Logo, Admin Profile, System Administration Dashboard, Live Date/Time, Refresh & Manage Staff */}
        <Header
          onRefresh={handleRefresh}
          onManageStaff={() => router.push('/staff/employees')}
          onNotificationsPress={() => router.push('/announcements')}
          onLogout={handleLogout}
          liveDate={dashboardData.serverDate}
        />

        {/* 2. Active Announcement Banner (from Screenshot 1) */}
        <AnnouncementBanner
          announcement={dashboardData.announcements?.[0]}
          totalCount={dashboardData.announcements?.length}
          onViewAll={() => router.push({ pathname: '/organization', params: { tab: 'announcement' } })}
        />

        {/* 3. 4 Executive Metric Cards (Live API or Fallback) */}
        <MetricCards
          data={dashboardData.metrics}
          onCardPress={handleCardPress}
        />

        {/* 3.1 Admin Quick Modules Hub */}
        <View style={styles.quickHubContainer}>
          <View style={styles.quickHubHeader}>
            <View style={styles.quickHubTitleRow}>
              <MaterialCommunityIcons name="view-grid-plus" size={18} color="#4F46E5" />
              <Text style={styles.quickHubTitle}>Admin Enterprise Quick Hub</Text>
            </View>
            <TouchableOpacity
              onPress={() => router.push('/organization')}
              activeOpacity={0.7}
            >
              <Text style={styles.quickHubViewAll}>All 38 Masters →</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.quickHubGrid}>
            <TouchableOpacity
              style={styles.quickHubCard}
              onPress={() => router.push('/organization')}
              activeOpacity={0.8}
            >
              <View style={[styles.quickHubIconBox, { backgroundColor: 'rgba(99, 102, 241, 0.12)' }]}>
                <Ionicons name="business" size={20} color="#6366F1" />
              </View>
              <Text style={styles.quickHubCardTitle}>Organization</Text>
              <Text style={styles.quickHubCardSub}>38 Submodules</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickHubCard}
              onPress={() => router.push('/staff/employees')}
              activeOpacity={0.8}
            >
              <View style={[styles.quickHubIconBox, { backgroundColor: 'rgba(16, 185, 129, 0.12)' }]}>
                <Ionicons name="people" size={20} color="#10B981" />
              </View>
              <Text style={styles.quickHubCardTitle}>Staff Directory</Text>
              <Text style={styles.quickHubCardSub}>Employees & Dossier</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickHubCard}
              onPress={() => router.push('/staff/profile-approvals')}
              activeOpacity={0.8}
            >
              <View style={[styles.quickHubIconBox, { backgroundColor: 'rgba(245, 158, 11, 0.12)' }]}>
                <Ionicons name="checkmark-done-circle" size={20} color="#F59E0B" />
              </View>
              <Text style={styles.quickHubCardTitle}>Approvals</Text>
              <Text style={styles.quickHubCardSub}>Profile Requests</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickHubCard}
              onPress={() => router.push('/admin-noc')}
              activeOpacity={0.8}
            >
              <View style={[styles.quickHubIconBox, { backgroundColor: 'rgba(14, 165, 233, 0.12)' }]}>
                <Ionicons name="document-text" size={20} color="#0EA5E9" />
              </View>
              <Text style={styles.quickHubCardTitle}>Admin NOC</Text>
              <Text style={styles.quickHubCardSub}>NOC Applications</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 4. Full Institutional Announcements Section (matching Web Portal Screenshot) */}
        <AnnouncementsSection
          data={dashboardData.announcements}
          categories={dashboardData.announcementCategories}
          onViewAll={() => router.push({ pathname: '/organization', params: { tab: 'announcement' } })}
          onSelectAnnouncement={(item) =>
            router.push('/announcements')
          }
        />

        {/* 5. Recent Submissions & Applications Section (Leave, NOC & Attestations) */}
        <RecentSubmissionsSection
          data={dashboardData.submissions}
          onViewSubmission={(sub) => {
            if (sub.categoryType === 'noc') {
              router.push({ pathname: '/admin-noc', params: { tab: 'all' } });
              return;
            }
            const empId = String(sub.employeeId || '').replace(/^EMP-/, '');
            if (empId) {
              router.push(`/staff/employees/${empId}`);
              return;
            }
            showToast(`Application: ${sub.applicationNo} (${sub.employeeName})`);
          }}
          onViewAllSubmissions={() =>
            router.push({ pathname: '/admin-noc', params: { tab: 'all' } })
          }
        />

        {/* 6. Today's & Upcoming Celebrations & Milestones (Birthdays & Milestones) */}
        <CelebrationsSection
          data={dashboardData.celebrations}
          onSendEmail={(person) =>
            showToast(`Drafting birthday email to ${person.name}...`)
          }
          onCopyWish={(person) =>
            showToast(`Wish copied to clipboard for ${person.name}!`)
          }
        />

        {/* 7. Today's & Upcoming Retirements */}
        <RetirementsSection
          data={dashboardData.retirements}
          onViewRecord={(record) => {
            const empId = record?.staffId || String(record?.id || '').replace(/^ret-/, '') || '791';
            showToast(`Opening Staff Service Dossier: ${record.name}...`);
            router.push(`/staff/employees/${empId}`);
          }}
        />

        {/* 8. Employee Department & Employee Designation Distribution (Donut & Analytics) */}
        <AnalyticsSection
          departments={dashboardData.departments}
          designations={dashboardData.designations}
          metrics={dashboardData.metrics}
        />

        {/* 7. Official University Footer */}
        <View style={styles.footerContainer}>
          <Text style={styles.footerBrand}>
            © {INSTITUTION_INFO.name}
          </Text>
          <Text style={styles.footerDevelopedBy}>
            Developed by {INSTITUTION_INFO.shortCampus}
          </Text>
          <Text style={styles.footerDomain}>{INSTITUTION_INFO.portalDomain}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    paddingBottom: 115,
  },
  quickHubContainer: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...THEME.shadows.sm,
  },
  quickHubHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  quickHubTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quickHubTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  quickHubViewAll: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4F46E5',
  },
  quickHubGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
  },
  quickHubCard: {
    width: '48%',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  quickHubIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  quickHubCardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  quickHubCardSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  toastContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 52 : 36,
    left: 20,
    right: 20,
    zIndex: 9999,
    backgroundColor: '#1E1B4B',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#4F46E5',
    ...THEME.shadows.lg,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  footerContainer: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    marginBottom: 10,
  },
  footerBrand: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  footerDevelopedBy: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  footerDomain: {
    fontSize: 10,
    color: '#4F46E5',
    fontWeight: '600',
    marginTop: 4,
  },
});
