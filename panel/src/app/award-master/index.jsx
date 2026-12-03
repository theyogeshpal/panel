import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Modal,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { THEME } from '../../constants/theme';
import { awardService } from '../../services/awardService';
import { AWARD_LOOKUPS_MOCK } from '../../constants/mockData';

const TABS_CONFIG = {
  organizations: {
    id: 'organizations',
    title: 'Awarding Body/Organization',
    pluralTitle: 'List of Awarding Body/Organization',
    inputPlaceholder: 'Enter Awarding Body/Organization Name',
    icon: 'trophy-outline',
    category: 'organizations',
    defaultData: AWARD_LOOKUPS_MOCK.organizations,
  },
  categories: {
    id: 'categories',
    title: 'Category Of Award',
    pluralTitle: 'List of Category Of Award',
    inputPlaceholder: 'Enter Category Of Award Name',
    icon: 'pricetag-outline',
    category: 'categories',
    defaultData: AWARD_LOOKUPS_MOCK.categories,
  },
  levels: {
    id: 'levels',
    title: 'Level Of Award',
    pluralTitle: 'List of Level Of Award',
    inputPlaceholder: 'Enter Level Of Award Name',
    icon: 'ribbon-outline',
    category: 'levels',
    defaultData: AWARD_LOOKUPS_MOCK.levels,
  },
};

const TAB_KEYS = ['organizations', 'categories', 'levels'];

export default function AwardMasterScreen() {
  const params = useLocalSearchParams();
  const initialTab =
    params.tab && TABS_CONFIG[params.tab] ? params.tab : 'organizations';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [lookups, setLookups] = useState(AWARD_LOOKUPS_MOCK);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [search, setSearch] = useState('');
  const [toastMessage, setToastMessage] = useState(null);

  // Inline Form state
  const [inlineName, setInlineName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Edit Modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editName, setEditName] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const currentTabConfig = TABS_CONFIG[activeTab] || TABS_CONFIG.organizations;

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadData = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const res = await awardService.getLookups();
      if (res && res.data) {
        setLookups({
          organizations: res.data.organizations?.length ? res.data.organizations : AWARD_LOOKUPS_MOCK.organizations,
          categories: res.data.categories?.length ? res.data.categories : AWARD_LOOKUPS_MOCK.categories,
          levels: res.data.levels?.length ? res.data.levels : AWARD_LOOKUPS_MOCK.levels,
        });
      }
      setIsLive(res.isLive || false);
      if (manual && res.isLive) {
        showToast('✓ Connected to live Award Master database');
      }
    } catch (e) {
      console.log('Error loading award lookups:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  // Sync tab from router local search params if changed
  useEffect(() => {
    if (params.tab && TABS_CONFIG[params.tab]) {
      setActiveTab(params.tab);
    }
  }, [params.tab]);

  const currentList = useMemo(() => {
    const list = lookups[activeTab] || [];
    const q = search.toLowerCase().trim();
    if (!q) return list;
    return list.filter((item) => (item.name || '').toLowerCase().includes(q));
  }, [lookups, activeTab, search]);

  const handleInlineSave = async () => {
    const trimmed = inlineName.trim();
    if (!trimmed) {
      Alert.alert('Required', 'Please enter a name.');
      return;
    }

    setIsSaving(true);
    try {
      const res = await awardService.addLookup(activeTab, { name: trimmed });
      const newItem = res?.data || { id: String(Date.now()), name: trimmed };
      setLookups((prev) => ({
        ...prev,
        [activeTab]: [newItem, ...(prev[activeTab] || [])],
      }));
      setInlineName('');
      showToast(`✓ ${res?.message || 'Added successfully.'}`);
    } catch (e) {
      Alert.alert('Error', 'Failed to save record.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleInlineReset = () => {
    setInlineName('');
    showToast('Form reset.');
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setEditName(item.name || '');
    setEditModalOpen(true);
  };

  const handleUpdate = async () => {
    const trimmed = editName.trim();
    if (!trimmed) {
      Alert.alert('Required', 'Please enter a name.');
      return;
    }

    setIsUpdating(true);
    try {
      const res = await awardService.updateLookup(activeTab, editingItem.id, { name: trimmed });
      setLookups((prev) => ({
        ...prev,
        [activeTab]: (prev[activeTab] || []).map((it) =>
          it.id === editingItem.id ? { ...it, name: trimmed } : it
        ),
      }));
      setEditModalOpen(false);
      setEditingItem(null);
      setEditName('');
      showToast(`✓ ${res?.message || 'Updated successfully.'}`);
    } catch (e) {
      Alert.alert('Error', 'Failed to update record.');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {toastMessage && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {/* Top Header */}
      <View style={styles.topHeader}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerMainTitle}>Award Master</Text>
            <Text style={styles.headerSub}>UUHF HRMS ENTERPRISE PORTAL</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <View style={[styles.livePill, { backgroundColor: isLive ? '#DCFCE7' : '#FEF3C7' }]}>
            <View style={[styles.liveDot, { backgroundColor: isLive ? '#15803D' : '#D97706' }]} />
            <Text style={[styles.liveText, { color: isLive ? '#15803D' : '#B45309' }]}>
              {isLive ? 'Live' : 'Cached'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.refreshIconBtn}
            onPress={() => loadData(true)}
            activeOpacity={0.7}
          >
            <Ionicons name="refresh" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Sub-module Horizontal Tabs (Matching Web Sidebar in Screenshots) */}
      <View style={styles.tabsNavContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsNavScroll}
        >
          {TAB_KEYS.map((key) => {
            const tab = TABS_CONFIG[key];
            const active = activeTab === key;
            return (
              <TouchableOpacity
                key={key}
                style={[styles.subTabPill, active && styles.subTabPillActive]}
                onPress={() => {
                  setActiveTab(key);
                  setSearch('');
                  setInlineName('');
                }}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={tab.icon}
                  size={15}
                  color={active ? '#FFFFFF' : '#94A3B8'}
                />
                <Text style={[styles.subTabPillText, active && styles.subTabPillTextActive]}>
                  {tab.title}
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
            tintColor="#6366F1"
            colors={['#6366F1']}
          />
        }
      >
        {/* Purple Hero Banner (Matches Screenshot 1, 2, 3) */}
        <View style={styles.purpleBanner}>
          <View style={styles.bannerIconBox}>
            <Ionicons name={currentTabConfig.icon} size={22} color="#6366F1" />
          </View>
          <View style={styles.bannerTextBox}>
            <Text style={styles.bannerTitle}>{currentTabConfig.title}</Text>
            <Text style={styles.bannerSubtitle}>
              Manage and view details for {currentTabConfig.title}
            </Text>
          </View>
        </View>

        {/* Inline Create Form (Matches Screenshots 1, 2, 3) */}
        <View style={styles.inlineFormCard}>
          <Text style={styles.formLabel}>
            Name<Text style={{ color: '#EF4444' }}>*</Text>
          </Text>
          <View style={styles.formRow}>
            <TextInput
              style={styles.inlineInput}
              placeholder={currentTabConfig.inputPlaceholder}
              placeholderTextColor="#94A3B8"
              value={inlineName}
              onChangeText={setInlineName}
            />

            <View style={styles.formButtonsRow}>
              <TouchableOpacity
                style={styles.resetBtn}
                onPress={handleInlineReset}
                activeOpacity={0.7}
                disabled={isSaving}
              >
                <Text style={styles.resetBtnText}>Reset</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleInlineSave}
                activeOpacity={0.8}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveBtnText}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={16} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder={`Search in ${currentTabConfig.title}...`}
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

        {/* Table Card (Matches Screenshots 1, 2, 3) */}
        <View style={styles.tableCard}>
          {/* Card Purple Header */}
          <View style={styles.tableCardHeader}>
            <Text style={styles.tableCardHeaderText}>
              {currentTabConfig.pluralTitle}
            </Text>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{currentList.length} items</Text>
            </View>
          </View>

          {/* Table Header Row */}
          <View style={styles.tableHeadRow}>
            <Text style={[styles.thText, styles.colSerial]}>S.No.</Text>
            <Text style={[styles.thText, styles.colName]}>Name</Text>
            <Text style={[styles.thText, styles.colAction]}>Action</Text>
          </View>

          {/* Table Body Rows */}
          {loading ? (
            <View style={styles.loaderBox}>
              <ActivityIndicator size="small" color="#6366F1" />
              <Text style={styles.loaderText}>Loading records...</Text>
            </View>
          ) : currentList.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="folder-open-outline" size={32} color="#CBD5E1" />
              <Text style={styles.emptyText}>No records found.</Text>
            </View>
          ) : (
            currentList.map((item, idx) => (
              <View
                key={item.id || idx}
                style={[
                  styles.tableBodyRow,
                  idx % 2 === 1 && styles.tableBodyRowAlt,
                  idx === currentList.length - 1 && styles.tableBodyRowLast,
                ]}
              >
                {/* S.No. Column */}
                <Text style={[styles.tdText, styles.colSerial]}>{idx + 1}</Text>

                {/* Name Column */}
                <Text style={[styles.tdNameText, styles.colName]}>
                  {item.name}
                </Text>

                {/* Action Column: EDIT BUTTON ONLY (NO DELETE BUTTON) */}
                <View style={styles.colAction}>
                  <TouchableOpacity
                    style={styles.editBtn}
                    onPress={() => handleOpenEdit(item)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="create-outline" size={16} color="#6366F1" />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Edit Modal */}
      <Modal visible={editModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderTitle}>
                Edit {currentTabConfig.title}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setEditModalOpen(false);
                  setEditingItem(null);
                  setEditName('');
                }}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Text style={styles.inputLabel}>
                Name<Text style={{ color: '#EF4444' }}>*</Text>
              </Text>
              <TextInput
                style={styles.modalInput}
                placeholder={`Enter ${currentTabConfig.title} name`}
                placeholderTextColor="#94A3B8"
                value={editName}
                onChangeText={setEditName}
                autoFocus
              />

              <View style={styles.modalActionsRow}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => {
                    setEditModalOpen(false);
                    setEditingItem(null);
                    setEditName('');
                  }}
                  disabled={isUpdating}
                >
                  <Text style={styles.modalCancelBtnText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalUpdateBtn}
                  onPress={handleUpdate}
                  disabled={isUpdating}
                >
                  {isUpdating ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                      <Text style={styles.modalUpdateBtnText}>Update</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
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
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 10 : 16,
    paddingBottom: 12,
    backgroundColor: '#0F172A',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerMainTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  headerSub: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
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
  refreshIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsNavContainer: {
    backgroundColor: '#1E293B',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  tabsNavScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  subTabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    gap: 6,
  },
  subTabPillActive: {
    backgroundColor: '#6366F1',
  },
  subTabPillText: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '600',
  },
  subTabPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  content: {
    padding: 16,
    paddingBottom: 115,
  },
  purpleBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6366F1',
    borderRadius: 14,
    padding: 14,
    gap: 12,
    marginBottom: 12,
    ...THEME.shadows.md,
  },
  bannerIconBox: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTextBox: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  bannerSubtitle: {
    fontSize: 11,
    color: '#E0E7FF',
    marginTop: 2,
  },
  inlineFormCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 14,
    marginBottom: 12,
    ...THEME.shadows.sm,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 6,
  },
  formRow: {
    gap: 10,
  },
  inlineInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#111827',
  },
  formButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 8,
  },
  resetBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  resetBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  saveBtn: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#6366F1',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 70,
  },
  saveBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#1F2937',
    padding: 0,
  },
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
    ...THEME.shadows.sm,
  },
  tableCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#6366F1',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  tableCardHeaderText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  countBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  countBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  tableHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4338CA',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  thText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  colSerial: {
    width: 60,
  },
  colName: {
    flex: 1,
    paddingRight: 8,
  },
  colAction: {
    width: 60,
    alignItems: 'center',
  },
  tableBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  tableBodyRowAlt: {
    backgroundColor: '#F9FAFB',
  },
  tableBodyRowLast: {
    borderBottomWidth: 0,
  },
  tdText: {
    fontSize: 13,
    color: '#4B5563',
    fontWeight: '500',
  },
  tdNameText: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '600',
  },
  editBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  loaderBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 8,
  },
  loaderText: {
    fontSize: 12,
    color: '#6B7280',
  },
  emptyBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    overflow: 'hidden',
    ...THEME.shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#6366F1',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  modalHeaderTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalBody: {
    padding: 16,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#111827',
    marginBottom: 16,
  },
  modalActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  modalCancelBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  modalUpdateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6366F1',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
    gap: 6,
  },
  modalUpdateBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
