import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../constants/theme';
import { CELEBRATIONS } from '../constants/mockData';

export const CelebrationsSection = ({ data = CELEBRATIONS, onSendEmail, onCopyWish }) => {
  const [activeFilter, setActiveFilter] = useState('all');

  const filteredCelebrations = (data || CELEBRATIONS).filter((item) => {
    if (activeFilter === 'today') return item.daysLeft === 0;
    if (activeFilter === 'upcoming') return item.daysLeft > 0;
    return true;
  });

  return (
    <View style={styles.container}>
      {/* Header with Badges */}
      <View style={styles.sectionHeader}>
        <View style={styles.badgeRow}>
          <View style={styles.uuhfTag}>
            <Ionicons name="sparkles" size={11} color="#FFFFFF" />
            <Text style={styles.uuhfTagText}>UUHF HRMS</Text>
          </View>
          <View style={styles.dateTag}>
            <Ionicons name="calendar" size={11} color="#EF4444" />
            <Text style={styles.dateTagText}>20 Nov 2026</Text>
          </View>
          <View style={styles.upcomingTag}>
            <Ionicons name="gift" size={11} color="#3B82F6" />
            <Text style={styles.upcomingTagText}>3 Upcoming</Text>
          </View>
        </View>

        <Text style={styles.mainTitle}>
          Today's & Upcoming Celebrations & Milestones
        </Text>
        <Text style={styles.descriptionText}>
          Live list of staff members celebrating Birthdays, Wedding Anniversaries, and Work Milestones today and upcoming across the university.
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
              All (3)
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

      {/* Horizontal Carousel */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.cardScrollContainer}
      >
        {filteredCelebrations.map((person) => (
          <View key={person.id} style={styles.celebrationCard}>
            {/* Top pill for Birthday & Countdown */}
            <View style={styles.cardTopRow}>
              <View style={styles.typeBadge}>
                <Ionicons name="gift-outline" size={13} color="#4F46E5" />
                <Text style={styles.typeBadgeText}>Birthday</Text>
              </View>

              <View style={styles.countdownBadge}>
                <Ionicons name="time-outline" size={11} color="#64748B" />
                <Text style={styles.countdownText}>
                  In {person.daysLeft} days • {person.dateStr}
                </Text>
              </View>
            </View>

            {/* Profile Avatar & Details */}
            <View style={styles.profileRow}>
              <Image
                source={{ uri: person.avatarUrl }}
                style={styles.avatar}
              />
              <View style={styles.nameContainer}>
                <Text style={styles.personName}>{person.name}</Text>
                <Text style={styles.personDesignation}>{person.designation}</Text>
                <View style={styles.deptRow}>
                  <Ionicons name="business-outline" size={12} color="#94A3B8" />
                  <Text style={styles.deptText} numberOfLines={1}>
                    {person.department}
                  </Text>
                </View>
              </View>
            </View>

            {/* Birthday wish note */}
            <View style={styles.wishNoteBox}>
              <Text style={styles.wishNoteText}>
                Upcoming {person.age}th Birthday on {person.dateStr}. Wishing joyous years ahead!
              </Text>
            </View>

            {/* Action Buttons */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.emailButton}
                activeOpacity={0.7}
                onPress={() => onSendEmail && onSendEmail(person)}
              >
                <Ionicons name="mail" size={14} color="#4F46E5" />
                <Text style={styles.emailButtonText}>Send Email</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.copyButton}
                activeOpacity={0.7}
                onPress={() => onCopyWish && onCopyWish(person)}
              >
                <Ionicons name="copy-outline" size={14} color="#6366F1" />
                <Text style={styles.copyButtonText}>Copy Wish</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  sectionHeader: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  uuhfTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6366F1',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 4,
  },
  uuhfTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  dateTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 4,
  },
  dateTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#DC2626',
  },
  upcomingTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 4,
  },
  upcomingTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2563EB',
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
  cardScrollContainer: {
    paddingLeft: 16,
    paddingRight: 6,
    gap: 12,
    paddingBottom: 4,
  },
  celebrationCard: {
    width: 285,
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.borderRadius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...THEME.shadows.md,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 4,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#4F46E5',
  },
  countdownBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  countdownText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#818CF8',
  },
  nameContainer: {
    flex: 1,
  },
  personName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  personDesignation: {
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
  deptText: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '500',
  },
  wishNoteBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 8,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#6366F1',
  },
  wishNoteText: {
    fontSize: 10,
    color: '#475569',
    lineHeight: 14,
    fontStyle: 'italic',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  emailButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF2FF',
    paddingVertical: 7,
    borderRadius: 8,
    gap: 5,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  emailButtonText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4F46E5',
  },
  copyButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    paddingVertical: 7,
    borderRadius: 8,
    gap: 5,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  copyButtonText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
});
