import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../constants/theme';
import { ACTIVE_ANNOUNCEMENT } from '../constants/mockData';

export const AnnouncementBanner = ({ onViewAll, announcement, totalCount }) => {
  const title = announcement?.title || ACTIVE_ANNOUNCEMENT.title;
  const count = totalCount ?? ACTIVE_ANNOUNCEMENT.count;

  return (
    <View style={styles.cardContainer}>
      <View style={styles.iconContainer}>
        <Ionicons name="megaphone" size={18} color="#D97706" />
      </View>

      <View style={styles.contentContainer}>
        <Text style={styles.announcementText}>
          <Text style={styles.boldPrefix}>Active Announcement: </Text>
          {title}
        </Text>
      </View>

      <TouchableOpacity
        style={styles.actionButton}
        onPress={onViewAll}
        activeOpacity={0.7}
      >
        <Text style={styles.actionButtonText}>View All ({count})</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    marginHorizontal: 16,
    marginTop: -12,
    marginBottom: 16,
    backgroundColor: '#FEF3C7',
    borderRadius: THEME.borderRadius.md,
    borderWidth: 1,
    borderColor: '#FDE68A',
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...THEME.shadows.md,
  },
  iconContainer: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentContainer: {
    flex: 1,
  },
  announcementText: {
    fontSize: 12,
    color: '#78350F',
    fontWeight: '500',
  },
  boldPrefix: {
    fontWeight: '800',
    color: '#92400E',
  },
  actionButton: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  actionButtonText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400E',
  },
});
