import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../constants/theme';
import { EXECUTIVE_STATS } from '../constants/mockData';

export const MetricCards = ({ data = EXECUTIVE_STATS, onCardPress }) => {
  const getBadgeColors = (type) => {
    switch (type) {
      case 'success':
        return {
          bg: '#ECFDF5',
          text: '#059669',
          border: '#A7F3D0',
        };
      case 'info':
        return {
          bg: '#EFF6FF',
          text: '#2563EB',
          border: '#BFDBFE',
        };
      case 'danger':
        return {
          bg: '#FEF2F2',
          text: '#DC2626',
          border: '#FECACA',
        };
      case 'warning':
      default:
        return {
          bg: '#FFFBEB',
          text: '#D97706',
          border: '#FDE68A',
        };
    }
  };

  return (
    <View style={styles.gridContainer}>
      {data.map((item) => {
        const badgeColors = getBadgeColors(item.badgeType);

        return (
          <TouchableOpacity
            key={item.id}
            style={styles.card}
            activeOpacity={0.8}
            onPress={() => onCardPress && onCardPress(item)}
          >
            {/* Top Row: Icon & Status Badge */}
            <View style={styles.topRow}>
              <View
                style={[
                  styles.iconContainer,
                  { backgroundColor: item.iconBg },
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={20}
                  color={item.iconColor}
                />
              </View>

              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor: badgeColors.bg,
                    borderColor: badgeColors.border,
                  },
                ]}
              >
                <Text style={[styles.badgeText, { color: badgeColors.text }]}>
                  {item.badgeText}
                </Text>
              </View>
            </View>

            {/* Main Value & Title */}
            <View style={styles.valueContainer}>
              <Text style={styles.statValue}>{item.value}</Text>
              <Text style={styles.statTitle}>{item.title}</Text>
            </View>

            {/* Bottom Subtext Link */}
            <View style={styles.footerRow}>
              <Text style={styles.subtext} numberOfLines={1}>
                {item.subtext}
              </Text>
              <Ionicons name="chevron-forward" size={13} color="#94A3B8" />
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  gridContainer: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  card: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.borderRadius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...THEME.shadows.sm,
    justifyContent: 'space-between',
    minHeight: 145,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  iconContainer: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  valueContainer: {
    marginVertical: 4,
  },
  statValue: {
    fontSize: 26,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  statTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 2,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  subtext: {
    fontSize: 10,
    fontWeight: '500',
    color: '#64748B',
    flex: 1,
  },
});
