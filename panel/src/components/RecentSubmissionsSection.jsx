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
import { RECENT_SUBMISSIONS } from '../constants/mockData';

const SUBMISSION_TABS = [
  { id: 'all', title: 'All Submissions', count: 5 },
  { id: 'leave', title: 'Leave Requests', count: 2 },
  { id: 'noc', title: 'NOC Requests', count: 1 },
  { id: 'attestation', title: 'Attestation Forms', count: 2 },
];

export function RecentSubmissionsSection({
  data = RECENT_SUBMISSIONS,
  onViewSubmission,
  onViewAllSubmissions,
}) {
  const [activeTab, setActiveTab] = useState('all');

  const filteredSubmissions = (data || RECENT_SUBMISSIONS).filter((sub) => {
    if (activeTab === 'all') return true;
    return sub.categoryType === activeTab;
  });

  const getStatusColor = (variant) => {
    switch (variant) {
      case 'success':
        return { bg: '#ECFDF5', border: '#A7F3D0', text: '#065F46', dot: '#10B981' };
      case 'warning':
        return { bg: '#FFFBEB', border: '#FDE68A', text: '#92400E', dot: '#F59E0B' };
      case 'info':
        return { bg: '#EFF6FF', border: '#BFDBFE', text: '#1E40AF', dot: '#3B82F6' };
      default:
        return { bg: '#F1F5F9', border: '#CBD5E1', text: '#334155', dot: '#64748B' };
    }
  };

  const getCategoryBadge = (categoryType) => {
    switch (categoryType) {
      case 'noc':
        return { bg: '#FEF3C7', text: '#B45309', icon: 'shield-checkmark-outline' };
      case 'leave':
        return { bg: '#E0E7FF', text: '#4338CA', icon: 'calendar-outline' };
      case 'attestation':
        return { bg: '#EEF2FF', text: '#4F46E5', icon: 'document-text-outline' };
      default:
        return { bg: '#F1F5F9', text: '#475569', icon: 'folder-outline' };
    }
  };

  return (
    <View style={styles.container}>
      {/* 1. Header with Icon, Title and Subtitle */}
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="document-attach" size={17} color="#4F46E5" />
        </View>
        <View style={styles.headerTexts}>
          <Text style={styles.sectionTitle}>
            Recent Submissions & Applications
          </Text>
          <Text style={styles.sectionSubtitle}>
            Live institutional tracking of Leave, NOC & Attestation filings
          </Text>
        </View>
      </View>

      {/* 2. Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsScrollContent}
        style={styles.tabsScrollView}
      >
        {SUBMISSION_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tabButton, isActive && styles.activeTabButton]}
              onPress={() => setActiveTab(tab.id)}
              activeOpacity={0.8}
            >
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

      {/* 3. Submissions Cards List */}
      <View style={styles.cardsList}>
        {filteredSubmissions.map((sub) => {
          const statusStyle = getStatusColor(sub.statusVariant);
          const categoryBadge = getCategoryBadge(sub.categoryType);

          return (
            <View key={sub.id} style={styles.submissionCard}>
              {/* Top Bar: App No + Category + Status */}
              <View style={styles.cardHeader}>
                <View style={styles.appNoBadge}>
                  <Text style={styles.appNoText}>{sub.applicationNo}</Text>
                </View>

                <View
                  style={[
                    styles.categoryPill,
                    { backgroundColor: categoryBadge.bg },
                  ]}
                >
                  <Ionicons
                    name={categoryBadge.icon}
                    size={11}
                    color={categoryBadge.text}
                  />
                  <Text
                    style={[
                      styles.categoryPillText,
                      { color: categoryBadge.text },
                    ]}
                  >
                    {sub.category}
                  </Text>
                </View>

                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: statusStyle.bg,
                      borderColor: statusStyle.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: statusStyle.dot },
                    ]}
                  />
                  <Text
                    style={[styles.statusPillText, { color: statusStyle.text }]}
                  >
                    {sub.status}
                  </Text>
                </View>
              </View>

              {/* Applicant Name & Designation */}
              <View style={styles.applicantRow}>
                <View style={styles.avatarCircle}>
                  <Text style={styles.avatarInitial}>
                    {sub.employeeName.charAt(sub.employeeName.indexOf(' ') + 1) || 'E'}
                  </Text>
                </View>
                <View style={styles.applicantInfo}>
                  <View style={styles.nameRow}>
                    <Text style={styles.applicantName}>{sub.employeeName}</Text>
                    <Text style={styles.empIdTag}>({sub.employeeId})</Text>
                  </View>
                  <Text style={styles.applicantDesignation}>
                    {sub.designation} • {sub.department}
                  </Text>
                  <Text style={styles.applicantCollege}>{sub.college}</Text>
                </View>
              </View>

              {/* Subject / Title of Request */}
              <View style={styles.subjectBox}>
                <Text style={styles.subjectLabel}>Subject / Purpose:</Text>
                <Text style={styles.subjectText}>{sub.title}</Text>
                {sub.leavePeriod && (
                  <View style={styles.periodRow}>
                    <Ionicons name="time-outline" size={12} color="#4F46E5" />
                    <Text style={styles.periodText}>{sub.leavePeriod}</Text>
                  </View>
                )}
              </View>

              {/* Bottom Footer: Submission Date & Action */}
              <View style={styles.cardFooter}>
                <View style={styles.dateContainer}>
                  <Ionicons name="calendar-outline" size={12} color="#64748B" />
                  <Text style={styles.dateLabel}>Submitted: </Text>
                  <Text style={styles.dateValue}>{sub.submissionDate}</Text>
                </View>

                <TouchableOpacity
                  style={styles.reviewButton}
                  onPress={() => onViewSubmission && onViewSubmission(sub)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="checkmark-done-circle-outline" size={14} color="#FFFFFF" />
                  <Text style={styles.reviewButtonText}>View Application</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
    paddingHorizontal: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(79, 70, 229, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  headerTexts: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E1B4B',
  },
  sectionSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
  },
  tabsScrollView: {
    marginBottom: 12,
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
    paddingVertical: 7,
    paddingHorizontal: 13,
    borderRadius: 12,
    ...THEME.shadows.sm,
  },
  activeTabButton: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
    ...THEME.shadows.md,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  activeTabText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  tabBadge: {
    marginLeft: 7,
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
    fontSize: 10.5,
    fontWeight: '700',
  },
  activeTabBadgeText: {
    color: '#FFFFFF',
  },
  inactiveTabBadgeText: {
    color: '#64748B',
  },
  cardsList: {
    gap: 12,
  },
  submissionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 15,
    ...THEME.shadows.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  appNoBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  appNoText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#4F46E5',
    letterSpacing: 0.3,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  categoryPillText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 'auto',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusPillText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  applicantRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#4338CA',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    marginTop: 1,
  },
  avatarInitial: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  applicantInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  applicantName: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  empIdTag: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  applicantDesignation: {
    fontSize: 11.5,
    color: '#475569',
    marginTop: 2,
    fontWeight: '500',
  },
  applicantCollege: {
    fontSize: 10.5,
    color: '#94A3B8',
    marginTop: 1,
    fontWeight: '500',
  },
  subjectBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 12,
  },
  subjectLabel: {
    fontSize: 10.5,
    color: '#64748B',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  subjectText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 3,
    lineHeight: 17,
  },
  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: 4,
  },
  periodText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#4F46E5',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
  dateValue: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
  },
  reviewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 5,
    ...THEME.shadows.sm,
  },
  reviewButtonText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
