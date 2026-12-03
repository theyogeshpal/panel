import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Platform,
  RefreshControl,
  ActivityIndicator,
  TextInput,
  Modal,
  Share,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../constants/theme';
import {
  fetchAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
} from '../services/announcementService';

export default function AnnouncementsScreen() {
  const [notices, setNotices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [readModal, setReadModal] = useState({ visible: false, item: null });
  const [createModal, setCreateModal] = useState(false);
  const [form, setForm] = useState({
    title: '',
    summary: '',
    description: '',
    category: 'General Announcement',
    start_date: new Date().toISOString().split('T')[0],
    end_date: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadData = useCallback(async () => {
    try {
      const res = await fetchAnnouncements();
      setNotices(res.items || []);
      setCategories(res.categories || []);
      setIsLive(res.isLive);
    } catch (e) {
      console.log('Error loading announcements:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const filteredNotices = useMemo(() => {
    const q = search.toLowerCase().trim();
    return notices.filter((n) => {
      if (selectedCategory !== 'all') {
        const catStr = (n.category || '').toLowerCase();
        if (!catStr.includes(selectedCategory.toLowerCase())) return false;
      }
      if (!q) return true;
      return (
        (n.title || '').toLowerCase().includes(q) ||
        (n.desc || '').toLowerCase().includes(q) ||
        (n.category || '').toLowerCase().includes(q)
      );
    });
  }, [notices, selectedCategory, search]);

  const handleShare = async (item) => {
    try {
      await Share.share({
        title: item.title,
        message: `📢 VCSG UUHF Official Circular:\n\n*${item.title}*\nCategory: ${item.category}\nDate: ${item.date}\n\n${item.desc}\n\nVeer Chandra Singh Garhwali Uttarakhand University of Horticulture and Forestry`,
      });
      showToast('Circular link shared.');
    } catch (e) {
      // Ignored or dismissed
    }
  };

  const handleCreate = async () => {
    if (!form.title.trim()) {
      Alert.alert('Required', 'Please enter a circular title.');
      return;
    }
    setIsSubmitting(true);
    const res = await createAnnouncement({
      title: form.title.trim(),
      summary: form.summary.trim() || form.title.trim(),
      description: form.description.trim() || form.summary.trim(),
      category: form.category,
      start_date: form.start_date,
      end_date: form.end_date,
    });
    setIsSubmitting(false);
    setCreateModal(false);
    setForm({
      title: '',
      summary: '',
      description: '',
      category: 'General Announcement',
      start_date: new Date().toISOString().split('T')[0],
      end_date: '',
    });
    if (res.data) {
      setNotices((prev) => [res.data, ...prev]);
    }
    showToast(`✓ ${res.message || 'Notice published'}`);
  };

  const handleDelete = (item) => {
    Alert.alert('Remove Notice', `Are you sure you want to remove this circular?\n\n"${item.title}"`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteAnnouncement(item.id);
          setNotices((prev) => prev.filter((x) => x.id !== item.id));
          showToast('Circular removed.');
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {toastMessage && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {/* Screen Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerTitleCol}>
            <Text style={styles.headerTitle}>University Circulars</Text>
            <Text style={styles.liveBadgeText}>
              {isLive ? '● Live Server Connected' : '● Institutional Records'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.createBtn}
            onPress={() => setCreateModal(true)}
            activeOpacity={0.7}
          >
            <Ionicons name="add" size={16} color="#FFFFFF" />
            <Text style={styles.createBtnText}>Post Notice</Text>
          </TouchableOpacity>
        </View>

        {/* Search Input */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={16} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search notifications, exams, circulars..."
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

        {/* Category Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catScroll}
        >
          {['all', 'General', 'Academic', 'Administration', 'Examination'].map((cat) => {
            const active = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.catPill, active && styles.catPillActive]}
                onPress={() => setSelectedCategory(cat)}
                activeOpacity={0.7}
              >
                <Text style={[styles.catPillText, active && styles.catPillTextActive]}>
                  {cat === 'all' ? 'All Notices' : cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.loadingText}>Fetching University Circulars...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4F46E5" />
          }
        >
          {filteredNotices.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="megaphone-outline" size={42} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No Circulars Found</Text>
              <Text style={styles.emptySub}>
                {search ? 'Try adjusting your search criteria.' : 'No notices in this category.'}
              </Text>
            </View>
          ) : (
            filteredNotices.map((n) => (
              <View key={n.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.catBadge}>
                    <Text style={styles.catText}>{n.category}</Text>
                  </View>
                  <Text style={styles.dateText}>{n.date}</Text>
                </View>

                <View style={styles.titleRow}>
                  <Text style={styles.cardTitle}>{n.title}</Text>
                  {n.isNew && (
                    <View style={styles.newBadge}>
                      <Text style={styles.newBadgeText}>Active Notice</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.cardDesc} numberOfLines={3}>
                  {n.desc}
                </Text>

                <View style={styles.cardBottom}>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    activeOpacity={0.7}
                    onPress={() => setReadModal({ visible: true, item: n })}
                  >
                    <Ionicons name="document-text-outline" size={14} color="#4F46E5" />
                    <Text style={styles.actionBtnText}>Read Circular</Text>
                  </TouchableOpacity>

                  <View style={styles.cardBottomRight}>
                    <TouchableOpacity
                      style={styles.shareBtn}
                      activeOpacity={0.7}
                      onPress={() => handleShare(n)}
                    >
                      <Ionicons name="share-social-outline" size={16} color="#64748B" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.deleteBtn}
                      activeOpacity={0.7}
                      onPress={() => handleDelete(n)}
                    >
                      <Ionicons name="trash-outline" size={16} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}

      {/* Read Circular Modal */}
      <Modal visible={readModal.visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTop}>
                <View style={styles.uuhfModalTag}>
                  <Text style={styles.uuhfModalTagText}>VCSG UUHF CIRCULAR</Text>
                </View>
                <TouchableOpacity onPress={() => setReadModal({ visible: false, item: null })}>
                  <Ionicons name="close" size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
              <Text style={styles.modalTitle}>{readModal.item?.title}</Text>
              <Text style={styles.modalMeta}>
                Category: {readModal.item?.category} • Validity: {readModal.item?.date}
              </Text>
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={styles.modalBodyText}>
                {readModal.item?.desc || 'No further description attached to this notice.'}
              </Text>

              <View style={styles.modalAuthorityBox}>
                <Ionicons name="shield-checkmark" size={16} color="#4F46E5" />
                <View>
                  <Text style={styles.modalAuthTitle}>Official University Dispatch</Text>
                  <Text style={styles.modalAuthSub}>
                    Issued by Office of Registrar / Dean Academics, VCSG UUHF
                  </Text>
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalShareBtn}
                onPress={() => {
                  const it = readModal.item;
                  setReadModal({ visible: false, item: null });
                  if (it) handleShare(it);
                }}
              >
                <Ionicons name="share-social-outline" size={16} color="#4F46E5" />
                <Text style={styles.modalShareBtnText}>Share Notice</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setReadModal({ visible: false, item: null })}
              >
                <Text style={styles.modalCloseBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Post Notice Modal */}
      <Modal visible={createModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTop}>
                <Text style={styles.modalTitle}>Publish University Circular</Text>
                <TouchableOpacity onPress={() => setCreateModal(false)}>
                  <Ionicons name="close" size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={styles.inputLabel}>Notice Title *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Winter Break Schedule 2026"
                value={form.title}
                onChangeText={(v) => setForm({ ...form, title: v })}
              />

              <Text style={styles.inputLabel}>Category</Text>
              <TextInput
                style={styles.input}
                placeholder="General / Academic / Examination / Admin"
                value={form.category}
                onChangeText={(v) => setForm({ ...form, category: v })}
              />

              <Text style={styles.inputLabel}>Notice Summary</Text>
              <TextInput
                style={styles.input}
                placeholder="Short headline"
                value={form.summary}
                onChangeText={(v) => setForm({ ...form, summary: v })}
              />

              <Text style={styles.inputLabel}>Full Circular Text</Text>
              <TextInput
                style={[styles.input, { minHeight: 90, textAlignVertical: 'top' }]}
                multiline
                placeholder="Detailed text of notification..."
                value={form.description}
                onChangeText={(v) => setForm({ ...form, description: v })}
              />

              <TouchableOpacity
                style={styles.modalSubmitBtn}
                onPress={handleCreate}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="paper-plane" size={16} color="#FFFFFF" />
                    <Text style={styles.modalSubmitBtnText}>Publish Circular</Text>
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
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
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 12 : 20,
    paddingBottom: 14,
    backgroundColor: '#0F172A',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleCol: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  liveBadgeText: {
    fontSize: 10,
    color: '#10B981',
    fontWeight: '600',
    marginTop: 2,
  },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    gap: 4,
  },
  createBtnText: {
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
  catScroll: {
    gap: 8,
  },
  catPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  catPillActive: {
    backgroundColor: '#4F46E5',
  },
  catPillText: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '600',
  },
  catPillTextActive: {
    color: '#FFFFFF',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    color: '#64748B',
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
  catBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  catText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4338CA',
  },
  dateText: {
    fontSize: 11,
    color: '#64748B',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  cardTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  newBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 6,
  },
  newBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#B45309',
  },
  cardDesc: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
    marginBottom: 12,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4F46E5',
  },
  cardBottomRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  shareBtn: {
    padding: 4,
  },
  deleteBtn: {
    padding: 4,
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
    maxWidth: 440,
    maxHeight: '85%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    ...THEME.shadows.lg,
  },
  modalHeader: {
    backgroundColor: '#0F172A',
    padding: 16,
  },
  modalHeaderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  uuhfModalTag: {
    backgroundColor: '#4F46E5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  uuhfModalTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 22,
  },
  modalMeta: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 4,
  },
  modalBody: {
    padding: 16,
  },
  modalBodyText: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 20,
    marginBottom: 16,
  },
  modalAuthorityBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 8,
  },
  modalAuthTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  modalAuthSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 8,
  },
  modalShareBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF2FF',
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  modalShareBtnText: {
    color: '#4338CA',
    fontSize: 12,
    fontWeight: '700',
  },
  modalCloseBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F172A',
    paddingVertical: 10,
    borderRadius: 8,
  },
  modalCloseBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 4,
    marginTop: 8,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#0F172A',
  },
  modalSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
    marginTop: 16,
    marginBottom: 8,
  },
  modalSubmitBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
