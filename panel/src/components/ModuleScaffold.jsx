import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { THEME } from '../constants/theme';

/**
 * Shared Dashboard-themed layout scaffold for enterprise HRMS modules.
 */
export function ModuleScaffold({
  title,
  subtitle,
  icon = 'grid-outline',
  isLive = false,
  loading = false,
  refreshing = false,
  onRefresh,
  tabs = [],
  activeTab,
  onTabChange,
  searchQuery = '',
  onSearchChange,
  searchPlaceholder = 'Search records...',
  addLabel,
  onAddPress,
  headerRight,
  stats = [],
  toastMessage,
  children,
}) {
  return (
    <SafeAreaView style={styles.safeArea}>
      {toastMessage ? (
        <View style={styles.toastBox}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      ) : null}

      {/* Top Navigation Bar matching Dashboard Slate/Indigo */}
      <View style={styles.navbar}>
        <TouchableOpacity style={styles.navBtn} onPress={() => router.back()} activeOpacity={0.75}>
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.navCenter}>
          <Text style={styles.navTitle} numberOfLines={1}>
            {title}
          </Text>
          <View style={styles.liveRow}>
            <View
              style={[
                styles.liveDot,
                { backgroundColor: isLive ? '#10B981' : '#818CF8' },
              ]}
            />
            <Text style={styles.navSub}>
              {isLive ? 'Live API Connected' : 'Institutional Offline Sync'}
            </Text>
          </View>
        </View>
        <View style={styles.navRight}>
          {headerRight}
          {onRefresh ? (
            <TouchableOpacity style={styles.navBtn} onPress={onRefresh} activeOpacity={0.75}>
              <Ionicons name="refresh" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Optional Horizontal Tabs */}
      {tabs.length > 0 ? (
        <View style={styles.tabsBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabsScroll}
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  style={[styles.tabPill, active && styles.tabPillActive]}
                  onPress={() => onTabChange?.(tab.id)}
                  activeOpacity={0.8}
                >
                  {tab.icon ? (
                    <Ionicons
                      name={tab.icon}
                      size={14}
                      color={active ? '#FFFFFF' : '#64748B'}
                    />
                  ) : null}
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews={Platform.OS === 'android'}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#4F46E5"
              colors={['#4F46E5']}
            />
          ) : undefined
        }
      >
        {/* Hero Banner */}
        <View style={styles.heroCard}>
          <View style={styles.heroIcon}>
            <Ionicons name={icon} size={22} color="#4F46E5" />
          </View>
          <View style={styles.heroTextWrap}>
            <Text style={styles.heroTitle}>{title}</Text>
            {subtitle ? <Text style={styles.heroSub}>{subtitle}</Text> : null}
          </View>
          {addLabel && onAddPress ? (
            <TouchableOpacity style={styles.heroAddBtn} onPress={onAddPress} activeOpacity={0.85}>
              <Ionicons name="add-circle" size={16} color="#FFFFFF" />
              <Text style={styles.heroAddText}>{addLabel}</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Stats Row */}
        {stats.length > 0 ? (
          <View style={styles.statsRow}>
            {stats.map((st, idx) => (
              <View key={idx} style={styles.statCard}>
                <Text style={[styles.statValue, st.color ? { color: st.color } : null]}>
                  {st.value}
                </Text>
                <Text style={styles.statLabel} numberOfLines={1}>
                  {st.label}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Search Input */}
        {onSearchChange ? (
          <View style={styles.searchBox}>
            <Ionicons name="search" size={16} color="#64748B" />
            <TextInput
              style={styles.searchInput}
              placeholder={searchPlaceholder}
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={onSearchChange}
            />
            {searchQuery ? (
              <TouchableOpacity onPress={() => onSearchChange('')}>
                <Ionicons name="close-circle" size={16} color="#94A3B8" />
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        {/* Content */}
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color="#4F46E5" />
            <Text style={styles.loadingText}>Loading records...</Text>
          </View>
        ) : (
          children
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export const moduleCardStyles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...THEME.shadows.sm,
    gap: 8,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  serialBadge: {
    backgroundColor: '#1E1B4B',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  serialText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  cardTitle: { flex: 1, fontSize: 14.5, fontWeight: '800', color: '#0F172A' },
  cardSub: { fontSize: 12, fontWeight: '600', color: '#4338CA' },
  detailsBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    gap: 5,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  detailRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  detailLabel: { fontSize: 11.5, fontWeight: '600', color: '#64748B' },
  detailValue: { fontSize: 12, fontWeight: '700', color: '#1E293B', flexShrink: 1, textAlign: 'right' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  badgeText: { fontSize: 10.5, fontWeight: '700' },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 8,
  },
  btnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#4F46E5',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  btnSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#059669',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  btnDanger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EF4444',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  btnText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' },
  emptyBox: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  emptyText: { fontSize: 13, color: '#64748B', fontWeight: '600' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 16, overflow: 'hidden', maxHeight: '85%' },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1E1B4B',
    padding: 14,
  },
  modalTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  modalBody: { padding: 16 },
  label: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4, marginTop: 10 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  saveBtn: {
    backgroundColor: '#4F46E5',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
});

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0F172A' },
  toastBox: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 54 : 24,
    left: 20,
    right: 20,
    zIndex: 999,
    backgroundColor: '#1E1B4B',
    borderWidth: 1,
    borderColor: '#4F46E5',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    ...THEME.shadows.md,
  },
  toastText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', textAlign: 'center' },
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#0F172A',
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navCenter: { flex: 1, alignItems: 'center', paddingHorizontal: 8 },
  navTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  liveDot: { width: 7, height: 7, borderRadius: 4 },
  navSub: { color: '#C7D2FE', fontSize: 10, fontWeight: '600' },
  navRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tabsBar: { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  tabsScroll: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  tabPillActive: { backgroundColor: '#4F46E5' },
  tabText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  tabTextActive: { color: '#FFFFFF', fontWeight: '700' },
  body: { flex: 1, backgroundColor: '#F8FAFC' },
  bodyContent: { padding: 14, gap: 12, paddingBottom: 40 },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    backgroundColor: '#4F46E5',
    borderRadius: 14,
    padding: 14,
    ...THEME.shadows.md,
  },
  heroIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTextWrap: { flex: 1, minWidth: 150 },
  heroTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  heroSub: { color: '#C7D2FE', fontSize: 11, marginTop: 2 },
  heroAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#1E1B4B',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  heroAddText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 8 },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    ...THEME.shadows.sm,
  },
  statValue: { fontSize: 17, fontWeight: '800', color: '#1E1B4B' },
  statLabel: { fontSize: 10, fontWeight: '600', color: '#64748B', marginTop: 2 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  searchInput: { flex: 1, paddingVertical: 9, fontSize: 13, color: '#0F172A' },
  loadingWrap: { paddingVertical: 40, alignItems: 'center', gap: 8 },
  loadingText: { fontSize: 12, color: '#64748B', fontWeight: '600' },
});
