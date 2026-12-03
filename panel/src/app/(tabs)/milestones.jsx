import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Platform,
  Alert,
  TouchableOpacity,
  TextInput,
  Image,
  RefreshControl,
  Linking,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../../constants/theme';
import { fetchCelebrations } from '../../services/dashboardService';

const FILTER_TABS = [
  { id: 'all', label: 'All Celebrations', icon: 'gift-outline' },
  { id: 'today', label: 'Today', icon: 'sparkles-outline' },
  { id: 'upcoming', label: 'Upcoming', icon: 'calendar-outline' },
];

export default function MilestonesTabScreen() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadData = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const res = await fetchCelebrations(manual);
      setItems(res.items || []);
      setIsLive(res.isLive);
      if (manual && res.isLive) {
        showToast('✓ Connected to live university milestones');
      }
    } catch (e) {
      console.log('Error loading milestones:', e);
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
    return items.filter((person) => {
      if (activeFilter === 'today' && Number(person.daysLeft) !== 0) return false;
      if (activeFilter === 'upcoming' && Number(person.daysLeft) <= 0) return false;
      if (!q) return true;
      return (
        (person.name || '').toLowerCase().includes(q) ||
        (person.designation || '').toLowerCase().includes(q) ||
        (person.department || '').toLowerCase().includes(q)
      );
    });
  }, [items, activeFilter, search]);

  const handleSendEmail = (person) => {
    const email = person.email || `${(person.name || 'colleague').toLowerCase().replace(/\s+/g, '.')}@uuhf.ac.in`;
    const subject = encodeURIComponent(`Warm Greetings on your Special Day! - VCSG UUHF`);
    const body = encodeURIComponent(
      `Dear ${person.name},\n\nOn behalf of Veer Chandra Singh Garhwali Uttarakhand University of Horticulture and Forestry, we extend our heartiest congratulations and warmest wishes on your birthday/milestone!\n\nMay this year bring you good health, happiness, and continued success in all your institutional and personal endeavors.\n\nWarm regards,\nHR & Administration\nVCSG UUHF, Bharsar`
    );
    const mailUrl = `mailto:${email}?subject=${subject}&body=${body}`;

    Linking.canOpenURL(mailUrl)
      .then((supported) => {
        if (supported) {
          Linking.openURL(mailUrl);
          showToast(`Opening email draft for ${person.name}...`);
        } else {
          Alert.alert('Send Greetings', `Draft greetings to: ${email}`);
        }
      })
      .catch(() => {
        Alert.alert('Send Greetings', `Draft greetings to: ${email}`);
      });
  };

  const handleCopyWish = async (person) => {
    const wish = `Warmest wishes to ${person.name} (${person.designation}, ${person.department}) on your milestone! Wishing you great health, joy, and prosperity ahead. - VCSG UUHF`;

    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(wish);
        showToast(`✓ Birthday wish for ${person.name} copied to clipboard!`);
        return;
      } catch (err) {
        // Fallback
      }
    }

    // Try Share sheet as convenient mobile native alternative
    try {
      await Share.share({
        message: wish,
        title: `Greetings for ${person.name}`,
      });
      showToast(`✓ Wish shared for ${person.name}`);
    } catch (e) {
      Alert.alert('Greetings Wish', wish);
    }
  };

  const handleViewDossier = (person) => {
    const empId = person.staffId || String(person.id || '').replace(/^cel-/, '') || '791';
    router.push(`/staff/employees/${empId}`);
  };

  const todayCount = items.filter((x) => Number(x.daysLeft) === 0).length;
  const upcomingCount = items.filter((x) => Number(x.daysLeft) > 0).length;

  return (
    <SafeAreaView style={styles.safeArea}>
      {toastMessage && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {/* Screen Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerTitleBox}>
            <Text style={styles.headerTitle}>Staff Celebrations & Milestones</Text>
            <Text style={styles.headerSubtitle}>
              Live Birthdays, Superannuation & Work Milestones
            </Text>
          </View>
          <View style={[styles.liveBadge, { backgroundColor: isLive ? '#DCFCE7' : '#FEF3C7' }]}>
            <View style={[styles.liveDot, { backgroundColor: isLive ? '#15803D' : '#D97706' }]} />
            <Text style={[styles.liveText, { color: isLive ? '#15803D' : '#B45309' }]}>
              {isLive ? 'Live Server' : 'Cached Schema'}
            </Text>
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{items.length}</Text>
            <Text style={styles.statLabel}>Total Staff</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: '#EF4444' }]}>{todayCount}</Text>
            <Text style={styles.statLabel}>Today</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: '#4F46E5' }]}>{upcomingCount}</Text>
            <Text style={styles.statLabel}>Upcoming</Text>
          </View>
        </View>

        {/* Search Input */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={16} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search staff name, designation, department..."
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

        {/* Filter Pills */}
        <View style={styles.filterTabsRow}>
          {FILTER_TABS.map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setActiveFilter(tab.id)}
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
        </View>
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
            <Ionicons name="gift-outline" size={42} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>No Milestones Found</Text>
            <Text style={styles.emptySub}>
              {search ? 'Try adjusting your search criteria.' : 'No celebrations scheduled for this filter.'}
            </Text>
          </View>
        ) : (
          filtered.map((person, idx) => {
            const isToday = Number(person.daysLeft) === 0;
            return (
              <View key={person.id || idx} style={styles.card}>
                {/* Top Badge Row */}
                <View style={styles.cardTop}>
                  <View style={styles.eventBadge}>
                    <Ionicons name="sparkles" size={12} color="#4F46E5" />
                    <Text style={styles.eventBadgeText}>Birthday Milestone</Text>
                  </View>
                  <View
                    style={[
                      styles.countdownBadge,
                      { backgroundColor: isToday ? '#FEE2E2' : '#EEF2FF' },
                    ]}
                  >
                    <Ionicons
                      name="time-outline"
                      size={12}
                      color={isToday ? '#DC2626' : '#4338CA'}
                    />
                    <Text
                      style={[
                        styles.countdownText,
                        { color: isToday ? '#DC2626' : '#4338CA' },
                      ]}
                    >
                      {isToday ? 'Today! 🎉' : `In ${person.daysLeft} days • ${person.dateStr || ''}`}
                    </Text>
                  </View>
                </View>

                {/* Profile Details */}
                <View style={styles.profileRow}>
                  <Image
                    source={{
                      uri: person.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
                    }}
                    style={styles.avatar}
                  />
                  <View style={styles.profileInfo}>
                    <Text style={styles.personName}>{person.name}</Text>
                    <Text style={styles.personRole}>{person.designation}</Text>
                    <View style={styles.deptRow}>
                      <Ionicons name="business-outline" size={12} color="#64748B" />
                      <Text style={styles.deptText} numberOfLines={1}>
                        {person.department}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Wish Highlight Box */}
                <View style={styles.wishBox}>
                  <Ionicons name="ribbon-outline" size={14} color="#6366F1" style={{ marginTop: 2 }} />
                  <Text style={styles.wishText}>
                    Upcoming {person.age || '—'}th Birthday on {person.dateStr || 'the calendar'}. Institutional wishes for an inspiring year ahead!
                  </Text>
                </View>

                {/* Actions */}
                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={styles.actionBtnPrimary}
                    onPress={() => handleSendEmail(person)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="mail" size={14} color="#FFFFFF" />
                    <Text style={styles.actionBtnPrimaryText}>Send Greetings</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionBtnSecondary}
                    onPress={() => handleCopyWish(person)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="share-social-outline" size={14} color="#4F46E5" />
                    <Text style={styles.actionBtnSecondaryText}>Share Wish</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionBtnOutline}
                    onPress={() => handleViewDossier(person)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="person-outline" size={14} color="#475569" />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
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
    marginBottom: 12,
  },
  eventBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  eventBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4338CA',
  },
  countdownBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  countdownText: {
    fontSize: 11,
    fontWeight: '700',
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E2E8F0',
  },
  profileInfo: {
    flex: 1,
  },
  personName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  personRole: {
    fontSize: 12,
    color: '#4F46E5',
    fontWeight: '500',
    marginTop: 2,
  },
  deptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  deptText: {
    fontSize: 11,
    color: '#64748B',
  },
  wishBox: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    gap: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  wishText: {
    flex: 1,
    fontSize: 12,
    color: '#475569',
    lineHeight: 17,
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
  actionBtnOutline: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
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
});
