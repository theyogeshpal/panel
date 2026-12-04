import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { THEME } from '../../constants/theme';
import { SIDEBAR_MODULES } from '../../constants/mockData';
import { navigateToPortalModule } from '../../utils/moduleNavigation';
import { authService } from '../../services/authService';

const EMPLOYEE_SIDEBAR_ORDER = [
  'employee',
  'noc-management',
  'organization',
  'leave-approval',
  'leave-reports',
  'cas-iqac',
  'service-records',
  'seniority',
  'notice-circular',
  'payroll',
  'logistic-demand',
  'indent-book',
  'employee-grievance',
  'attendance-reports',
  'payroll-report',
  'cas-iqac-report',
  'increment-approved',
  'probation',
];

const EMPLOYEE_ALLOWED_MODULE_IDS = new Set(EMPLOYEE_SIDEBAR_ORDER);

export default function ModulesScreen() {
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [currentUser, setCurrentUser] = useState(() => authService.getUser());

  useEffect(() => {
    setCurrentUser(authService.getUser());
    const unsub = authService.subscribe?.((session) => {
      setCurrentUser(session?.user || null);
    });
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  const isEmployee = currentUser?.role_id === 2;

  const toggleExpand = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const handleModulePress = (item) => {
    if (isEmployee && item.id === 'employee') {
      router.push('/staff/university-directory');
      return;
    }
    if (isEmployee && item.id === 'noc-management') {
      router.push('/my-noc');
      return;
    }
    if (isEmployee && item.id === 'cas-iqac') {
      router.push('/cas-iqac');
      return;
    }
    if (isEmployee && item.id === 'payroll') {
      router.push({ pathname: '/payroll', params: { tab: 'history' } });
      return;
    }
    if (isEmployee && item.id === 'increment-approved') {
      router.push('/increment-approved');
      return;
    }
    const hasSub = item.subItems && item.subItems.length > 0;
    if (hasSub) {
      toggleExpand(item.id);
      return;
    }
    navigateToPortalModule(item.id);
  };

  const handleSubItemPress = (parentId, subId) => {
    navigateToPortalModule(parentId, subId);
  };

  const EMPLOYEE_EXTRA_MODULES = {
    'cas-iqac': { id: 'cas-iqac', title: 'CAS/IQAC', icon: 'trending-up-outline', subItems: [] },
    'indent-book': { id: 'indent-book', title: 'Indent Book', icon: 'book-outline', subItems: [] },
    'employee-grievance': { id: 'employee-grievance', title: 'Employee Grievance', icon: 'chatbox-ellipses-outline', subItems: [] },
    'increment-approved': { id: 'increment-approved', title: 'Increment Approved', icon: 'trending-up-outline', subItems: [] },
  };

  const roleModules = isEmployee
    ? EMPLOYEE_SIDEBAR_ORDER.map((id) => {
        const base = SIDEBAR_MODULES.find((m) => m.id === id) || EMPLOYEE_EXTRA_MODULES[id];
        if (!base) return null;
        if (id === 'employee') {
          return { ...base, title: 'Employee', subItems: [] };
        }
        if (id === 'noc-management') {
          return { ...base, title: 'My NOC Applications', subItems: [] };
        }
        if (id === 'organization') {
          return {
            ...base,
            title: 'Organization',
            subItems: [
              { id: 'org-additional-charge', title: 'Additional Charge Type' },
              { id: 'org-announcement', title: 'Announcement' },
              { id: 'org-manage-holiday', title: 'Manage Holiday' },
              { id: 'org-hobbies', title: 'Hobbies' },
              { id: 'org-form16-life-insurance', title: 'Form 16 Life Insurance' },
            ],
          };
        }
        if (id === 'leave-approval') {
          return { ...base, title: 'Manage Leaves', subItems: [] };
        }
        if (id === 'leave-reports') {
          return { ...base, title: 'Leave History', subItems: [] };
        }
        if (id === 'service-records') {
          return {
            ...base,
            title: 'Service Records',
            subItems: [
              { id: 'resignations', title: 'Resignations' },
              { id: 'terminations', title: 'Terminations' },
              { id: 'warnings', title: 'Warnings' },
            ],
          };
        }
        if (id === 'cas-iqac-report') {
          return { ...base, title: 'CAS/IQAC Report', subItems: [] };
        }
        if (id === 'payroll') {
          return { ...base, title: 'Payroll', subItems: [] };
        }
        if (id === 'indent-book') {
          return {
            ...base,
            title: 'Indent Book',
            subItems: [
              { id: 'indent-approved', title: 'Approved List' },
              { id: 'indent-pending', title: 'Pending/Create' },
              { id: 'indent-rejected', title: 'Rejected List' },
            ],
          };
        }
        if (id === 'employee-grievance') {
          return {
            ...base,
            title: 'Employee Grievance',
            subItems: [
              { id: 'grievance-accused', title: 'Accused' },
              { id: 'grievance-victim', title: 'Victim' },
            ],
          };
        }
        if (id === 'payroll-report') {
          return {
            ...base,
            title: 'Payroll Report',
            subItems: [
              { id: 'pr-income-tax', title: 'Income Tax Scroll' },
              { id: 'pr-salary-statement', title: 'Salary Statement' },
              { id: 'pr-form16-new', title: 'Form 16 New Regime' },
              { id: 'pr-form16-old', title: 'Form 16 Old Regime' },
            ],
          };
        }
        return base;
      }).filter(Boolean)
    : SIDEBAR_MODULES;

  const filtered = roleModules.filter((m) => {
    const q = search.toLowerCase();
    const titleMatch = m.title.toLowerCase().includes(q);
    const subMatch = m.subItems?.some((s) => s.title.toLowerCase().includes(q));
    return titleMatch || subMatch;
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {isEmployee ? 'Employee Portal Modules' : 'Portal Modules Directory'}
        </Text>
        <Text style={styles.headerSubtitle}>
          {isEmployee
            ? `${roleModules.length} Employee Modules • UUHF HRMS`
            : 'Complete 25 Modules • UUHF HRMS Enterprise'}
        </Text>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={18} color="#94A3B8" />
        <TextInput
          style={styles.searchInput}
          placeholder="Filter 25 modules, sub-functions, records..."
          placeholderTextColor="#94A3B8"
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color="#94A3B8" />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {filtered.map((item) => {
          const isExpanded = expandedId === item.id;
          const hasSub = item.subItems && item.subItems.length > 0;

          return (
            <View key={item.id} style={styles.card}>
              <TouchableOpacity
                style={styles.cardHeader}
                activeOpacity={0.7}
                onPress={() => handleModulePress(item)}
              >
                <View style={styles.cardLeft}>
                  <View style={styles.iconCircle}>
                    <Ionicons name={item.icon} size={20} color="#4F46E5" />
                  </View>
                  <View style={styles.titleCol}>
                    <Text style={styles.itemTitle}>{item.title}</Text>
                    {hasSub && (
                      <Text style={styles.subCountText}>
                        {item.subItems.length} Sub-functions
                      </Text>
                    )}
                  </View>
                </View>

                <View style={styles.cardRight}>
                  {item.badge && (
                    <View style={styles.badgePill}>
                      <Text style={styles.badgeText}>{item.badge}</Text>
                    </View>
                  )}
                  {hasSub && (
                    <Ionicons
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color="#94A3B8"
                    />
                  )}
                </View>
              </TouchableOpacity>

              {hasSub && isExpanded && (
                <View style={styles.subItemsList}>
                  {item.subItems.map((sub) => (
                    <TouchableOpacity
                      key={sub.id}
                      style={styles.subRow}
                      activeOpacity={0.7}
                      onPress={() => handleSubItemPress(item.id, sub.id)}
                    >
                      <View style={styles.bullet} />
                      <Text style={styles.subTitle}>{sub.title}</Text>
                      {sub.badge && (
                        <View style={styles.subBadge}>
                          <Text style={styles.subBadgeText}>{sub.badge}</Text>
                        </View>
                      )}
                      <Ionicons
                        name="chevron-forward"
                        size={14}
                        color="#CBD5E1"
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  header: {
    backgroundColor: '#0F172A',
    paddingTop: Platform.OS === 'ios' ? 44 : 20,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginVertical: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    gap: 8,
    ...THEME.shadows.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
  },
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 16,
    paddingBottom: 115,
    gap: 8,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    ...THEME.shadows.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCol: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  subCountText: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
  },
  cardRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badgePill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#B45309',
  },
  subItemsList: {
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingVertical: 4,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#818CF8',
    marginRight: 10,
  },
  subTitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#334155',
    flex: 1,
  },
  subBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginRight: 6,
  },
  subBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#2563EB',
  },
});
