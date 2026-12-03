import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../constants/theme';
import {
  ANNOUNCEMENT_CATEGORIES,
  PORTAL_ANNOUNCEMENTS,
} from '../constants/mockData';

export function AnnouncementsSection({
  data = PORTAL_ANNOUNCEMENTS,
  categories = ANNOUNCEMENT_CATEGORIES,
  onViewAll,
  onSelectAnnouncement,
}) {
  const [activeTab, setActiveTab] = useState('all');

  const filteredAnnouncements = (data || PORTAL_ANNOUNCEMENTS).filter((item) => {
    if (activeTab === 'all') return true;
    return item.typeId === activeTab;
  });

  const displayCategories = categories || ANNOUNCEMENT_CATEGORIES;

  return (
    <View style={styles.container}>
      {/* 1. Category Filter Tabs matching web screenshot */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsScrollContent}
        style={styles.tabsScrollView}
      >
        {displayCategories.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tabButton, isActive && styles.activeTabButton]}
              onPress={() => setActiveTab(tab.id)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={
                  tab.id === 'all'
                    ? 'grid-outline'
                    : tab.id === 'general'
                    ? 'megaphone-outline'
                    : 'notifications-outline'
                }
                size={14}
                color={isActive ? '#FFFFFF' : '#64748B'}
                style={styles.tabIcon}
              />
              <Text style={[styles.tabText, isActive && styles.activeTabText]}>
                {tab.title}
              </Text>
              <View
                style={[
                  styles.tabBadge,
                  isActive ? styles.activeTabBadge : styles.inactiveTabBadge,
                ]}
              >
                <Text
                  style={[
                    styles.tabBadgeText,
                    isActive
                      ? styles.activeTabBadgeText
                      : styles.inactiveTabBadgeText,
                  ]}
                >
                  {tab.count}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* 2. Main Announcement Section Card */}
      <View style={styles.cardContainer}>
        {/* Header with Horn Icon, Title & View Full Page Button */}
        <View style={styles.cardHeader}>
          <View style={styles.titleWrapper}>
            <View style={styles.iconCircle}>
              <Ionicons name="megaphone" size={16} color="#4F46E5" />
            </View>
            <View style={styles.headerTexts}>
              <Text style={styles.sectionTitle}>
                {activeTab === 'all'
                  ? 'All Announcements'
                  : activeTab === 'general'
                  ? 'General Announcement'
                  : 'Academic / Examination Notice'}
              </Text>
              <Text style={styles.sectionSubtitle}>
                Latest announcements, academic notices, and circulars for institutions
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.viewFullPageBtn}
            onPress={onViewAll}
            activeOpacity={0.8}
          >
            <Ionicons name="open-outline" size={13} color="#4F46E5" />
            <Text style={styles.viewFullPageText}>
              View Full Announcements Page
            </Text>
          </TouchableOpacity>
        </View>

        {/* 3. Announcement Items List */}
        <View style={styles.announcementsList}>
          {filteredAnnouncements.map((item) => (
            <View key={item.id} style={styles.announcementCard}>
              {/* Row Top: Serial & Title & Status */}
              <View style={styles.cardTopRow}>
                <View style={styles.serialBox}>
                  <Text style={styles.serialText}>#{item.serialNo}</Text>
                </View>

                <View style={styles.annTitleContainer}>
                  <Text style={styles.annTitle}>{item.title}</Text>
                  <Text style={styles.annSubtitle} numberOfLines={2}>
                    {item.subtitle}
                  </Text>
                </View>

                <View style={styles.statusBadge}>
                  <View style={styles.statusDot} />
                  <Text style={styles.statusText}>{item.status}</Text>
                </View>
              </View>

              {/* Badges & Meta Grid */}
              <View style={styles.metaContainer}>
                {/* Type Badge */}
                <View
                  style={[
                    styles.typeBadge,
                    { backgroundColor: item.typeBadgeColor || '#4F46E5' },
                  ]}
                >
                  <Ionicons name="pricetag" size={10} color="#FFFFFF" />
                  <Text style={styles.typeBadgeText}>{item.type}</Text>
                </View>

                {/* Institute & Published For */}
                <View style={styles.metaRow}>
                  <Ionicons name="school-outline" size={12} color="#64748B" />
                  <Text style={styles.metaLabel}>Institute: </Text>
                  <Text style={styles.metaValue}>{item.institute}</Text>
                </View>

                <View style={styles.metaRow}>
                  <Ionicons name="business-outline" size={12} color="#64748B" />
                  <Text style={styles.metaLabel}>Published For: </Text>
                  <Text style={styles.metaValue}>{item.publishedFor}</Text>
                </View>

                {/* Date Span */}
                <View style={styles.metaRow}>
                  <Ionicons name="calendar-outline" size={12} color="#4F46E5" />
                  <Text style={styles.dateLabel}>Period: </Text>
                  <Text style={styles.dateValue}>
                    {item.startDate} &nbsp;➔&nbsp; {item.endDate}
                  </Text>
                </View>
              </View>

              {/* Bottom Action Bar */}
              <View style={styles.cardFooter}>
                <Text style={styles.institutionCode}>VCSG UUHF Bharsar</Text>
                <TouchableOpacity
                  style={styles.detailBtn}
                  onPress={() => onSelectAnnouncement && onSelectAnnouncement(item)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="eye-outline" size={14} color="#4F46E5" />
                  <Text style={styles.detailBtnText}>View Notice</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
    paddingHorizontal: 16,
  },
  tabsScrollView: {
    marginBottom: 10,
  },
  tabsScrollContent: {
    paddingVertical: 2,
    gap: 8,
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    ...THEME.shadows.sm,
  },
  activeTabButton: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
    ...THEME.shadows.md,
  },
  tabIcon: {
    marginRight: 6,
  },
  tabText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#334155',
  },
  activeTabText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  tabBadge: {
    marginLeft: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  activeTabBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  inactiveTabBadge: {
    backgroundColor: '#F1F5F9',
  },
  tabBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  activeTabBadgeText: {
    color: '#FFFFFF',
  },
  inactiveTabBadgeText: {
    color: '#64748B',
  },
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.15)',
    padding: 16,
    ...THEME.shadows.sm,
  },
  cardHeader: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 14,
    marginBottom: 14,
  },
  titleWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(124, 58, 237, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    marginTop: 2,
  },
  headerTexts: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1E1B4B',
  },
  sectionSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 16,
  },
  viewFullPageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: 'rgba(79, 70, 229, 0.2)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 6,
  },
  viewFullPageText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#4F46E5',
  },
  announcementsList: {
    gap: 12,
  },
  announcementCard: {
    backgroundColor: '#FAFAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  serialBox: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    marginRight: 8,
    marginTop: 2,
  },
  serialText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#4F46E5',
  },
  annTitleContainer: {
    flex: 1,
    marginRight: 8,
  },
  annTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 18,
  },
  annSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 3,
    lineHeight: 16,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    gap: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
  },
  metaContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    gap: 6,
    marginBottom: 10,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 5,
    marginBottom: 4,
  },
  typeBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  metaLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
    marginLeft: 4,
  },
  metaValue: {
    fontSize: 11.5,
    color: '#1E293B',
    fontWeight: '700',
  },
  dateLabel: {
    fontSize: 11,
    color: '#4F46E5',
    fontWeight: '600',
    marginLeft: 4,
  },
  dateValue: {
    fontSize: 11.5,
    color: '#4F46E5',
    fontWeight: '700',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 4,
  },
  institutionCode: {
    fontSize: 10.5,
    color: '#94A3B8',
    fontWeight: '600',
  },
  detailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    gap: 4,
  },
  detailBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#4F46E5',
  },
});
