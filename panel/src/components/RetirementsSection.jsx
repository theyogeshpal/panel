import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../constants/theme';
import { RETIREMENTS } from '../constants/mockData';

export const RetirementsSection = ({ data = RETIREMENTS, onViewRecord }) => {
  const [activeFilter, setActiveFilter] = useState('all');

  const displayList = data || RETIREMENTS;

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <View style={styles.badgeRow}>
          <View style={styles.retireTag}>
            <Ionicons name="hourglass" size={11} color="#FFFFFF" />
            <Text style={styles.retireTagText}>RETIRE DUE</Text>
          </View>
          <View style={styles.dateTag}>
            <Text style={styles.dateTagText}>Superannuation Records</Text>
          </View>
        </View>

        <Text style={styles.mainTitle}>Today's & Upcoming Retirements</Text>
        <Text style={styles.descriptionText}>
          Track official institutional retirement schedules, pension paperwork, and handover proceedings.
        </Text>

        {/* Filter Pills */}
        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[
              styles.filterPill,
              activeFilter === 'all' && styles.filterPillActive,
            ]}
            onPress={() => setActiveFilter('all')}
          >
            <Text
              style={[
                styles.filterText,
                activeFilter === 'all' && styles.filterTextActive,
              ]}
            >
              All Retirements (3)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterPill,
              activeFilter === 'today' && styles.filterPillActive,
            ]}
            onPress={() => setActiveFilter('today')}
          >
            <Text
              style={[
                styles.filterText,
                activeFilter === 'today' && styles.filterTextActive,
              ]}
            >
              Today (0)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterPill,
              activeFilter === 'upcoming' && styles.filterPillActive,
            ]}
            onPress={() => setActiveFilter('upcoming')}
          >
            <Text
              style={[
                styles.filterText,
                activeFilter === 'upcoming' && styles.filterTextActive,
              ]}
            >
              Upcoming (3)
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* List items */}
      <View style={styles.listContainer}>
        {displayList.map((item) => (
          <View key={item.id} style={styles.retirementCard}>
            <View style={styles.topBar}>
              <View style={styles.serialBadge}>
                <Text style={styles.serialText}>#{item.serialNo}</Text>
              </View>

              <View
                style={[
                  styles.employmentBadge,
                  item.employmentType === 'Regular'
                    ? styles.regularBadge
                    : styles.workChargeBadge,
                ]}
              >
                <Text
                  style={[
                    styles.employmentText,
                    item.employmentType === 'Regular'
                      ? styles.regularText
                      : styles.workChargeText,
                  ]}
                >
                  {item.employmentType}
                </Text>
              </View>

              <View style={styles.dueCountdownPill}>
                <Ionicons name="time" size={11} color="#D97706" />
                <Text style={styles.dueCountdownText}>In {item.daysLeft} days</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Image source={{ uri: item.avatarUrl }} style={styles.avatar} />

              <View style={styles.detailsCol}>
                <Text style={styles.employeeName}>{item.name}</Text>
                <Text style={styles.designationText}>{item.designation}</Text>
                <View style={styles.deptRow}>
                  <Ionicons name="business" size={11} color="#94A3B8" />
                  <Text style={styles.deptName} numberOfLines={1}>
                    {item.department}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.bottomCardRow}>
              <View style={styles.dateBlock}>
                <Text style={styles.dateLabel}>Superannuation Date</Text>
                <Text style={styles.dateVal}>{item.retirementDate}</Text>
              </View>

              <TouchableOpacity
                style={styles.viewRecordBtn}
                activeOpacity={0.7}
                onPress={() => onViewRecord && onViewRecord(item)}
              >
                <Ionicons name="eye-outline" size={13} color="#4F46E5" />
                <Text style={styles.viewRecordBtnText}>View File</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  retireTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 4,
  },
  retireTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  dateTag: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  dateTagText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#475569',
  },
  mainTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  descriptionText: {
    fontSize: 11,
    color: '#64748B',
    lineHeight: 16,
    marginBottom: 12,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  filterPillActive: {
    backgroundColor: '#4F46E5',
  },
  filterText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  listContainer: {
    gap: 12,
  },
  retirementCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.borderRadius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...THEME.shadows.sm,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  serialBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  serialText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#4F46E5',
  },
  employmentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  regularBadge: {
    backgroundColor: '#FEF3C7',
  },
  workChargeBadge: {
    backgroundColor: '#E0E7FF',
  },
  employmentText: {
    fontSize: 10,
    fontWeight: '700',
  },
  regularText: {
    color: '#B45309',
  },
  workChargeText: {
    color: '#4338CA',
  },
  dueCountdownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  dueCountdownText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#D97706',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
  },
  detailsCol: {
    flex: 1,
  },
  employeeName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  designationText: {
    fontSize: 11,
    color: '#4F46E5',
    fontWeight: '600',
    marginTop: 1,
  },
  deptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  deptName: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '500',
  },
  bottomCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  dateBlock: {
    gap: 1,
  },
  dateLabel: {
    fontSize: 9,
    color: '#94A3B8',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  dateVal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  viewRecordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  viewRecordBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4F46E5',
  },
});
