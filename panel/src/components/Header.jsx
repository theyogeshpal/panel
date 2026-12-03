import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../constants/theme';
import { CURRENT_USER, INSTITUTION_INFO } from '../constants/mockData';
import { authService } from '../services/authService';
import { router } from 'expo-router';

const formatCurrentTime = () => {
  const now = new Date();
  let hours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${String(hours).padStart(2, '0')}:${minutes}:${seconds} ${ampm}`;
};

export const Header = ({
  onRefresh,
  onManageStaff,
  onNotificationsPress,
  onLogout,
  liveTime,
  liveDate,
}) => {
  const [clockTime, setClockTime] = useState(() => liveTime || formatCurrentTime());
  const currentUser = authService.getUser() || CURRENT_USER;
  const adminDisplayName = currentUser.name || currentUser.username || 'Admin';
  const adminRoleTitle = currentUser.role_title || currentUser.role || 'Super Admin';

  useEffect(() => {
    if (liveTime) {
      setClockTime(liveTime);
      return;
    }
    setClockTime(formatCurrentTime());
    const interval = setInterval(() => {
      setClockTime(formatCurrentTime());
    }, 1000);
    return () => clearInterval(interval);
  }, [liveTime]);

  const formattedDate =
    liveDate ||
    new Date().toLocaleDateString('en-IN', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  return (
    <LinearGradient
      colors={[THEME.colors.gradientStart, THEME.colors.gradientMid, THEME.colors.gradientEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.headerContainer}
    >
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.leftBrandGroup}>
          {/* <TouchableOpacity
            style={styles.menuButton}
            onPress={onOpenDrawer}
            activeOpacity={0.7}
          >
            <Ionicons name="menu-outline" size={24} color="#FFFFFF" />
          </TouchableOpacity> */}

          <View style={styles.universityBadgeContainer}>
            <View style={styles.logoContainer}>
              <Image
                source={require('../../assets/logo.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
            <View>
              <Text style={styles.brandTitle}>{INSTITUTION_INFO.name}</Text>
              <Text style={styles.brandSubtitle}>{INSTITUTION_INFO.portalSubtitle}</Text>
            </View>
          </View>
        </View>

        {/* Right Action: Clean Logout Pill Button */}
        <View style={styles.rightActionGroup}>
          {onLogout && (
            <TouchableOpacity
              style={styles.logoutPill}
              onPress={onLogout}
              activeOpacity={0.75}
            >
              <Ionicons name="log-out-outline" size={15} color="#FDA4AF" />
              <Text style={styles.logoutPillText}>Logout</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Title & Greeting Banner */}
      <View style={styles.executiveHeader}>
        <View style={styles.tagPill}>
          <Ionicons name="shield-checkmark" size={13} color="#818CF8" />
          <Text style={styles.tagPillText}>EXECUTIVE OVERVIEW</Text>
        </View>

        <Text style={styles.dashboardHeading}>System Administration Dashboard</Text>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="calendar-outline" size={13} color="#94A3B8" />
            <Text style={styles.metaText}>{formattedDate}</Text>
          </View>
          <Text style={styles.metaDot}>•</Text>
          <View style={styles.metaItem}>
            <Ionicons name="time-outline" size={13} color="#94A3B8" />
            <Text style={styles.metaText}>{clockTime}</Text>
          </View>
        </View>

        <Text style={styles.subSubtitle}>
          Real-time Institutional Monitoring & Analytics • VCSG UUHF Bharsar
        </Text>

        {/* Quick action buttons row */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.refreshButton}
            onPress={onRefresh}
            activeOpacity={0.7}
          >
            <Ionicons name="refresh-outline" size={15} color="#FFFFFF" />
            <Text style={styles.refreshButtonText}>Refresh</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.orgButton}
            onPress={() => router.push('/organization')}
            activeOpacity={0.8}
          >
            <Ionicons name="business-outline" size={15} color="#FFFFFF" />
            <Text style={styles.orgButtonText}>🏢 Organization</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.manageStaffButton}
            onPress={onManageStaff}
            activeOpacity={0.8}
          >
            <Ionicons name="person-add-outline" size={15} color="#FFFFFF" />
            <Text style={styles.manageStaffButtonText}>+ Staff</Text>
          </TouchableOpacity>
        </View>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    paddingTop: Platform.OS === 'ios' ? 48 : 40,
    paddingHorizontal: 16,
    paddingBottom: 24,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  leftBrandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  menuButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  universityBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 3,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  brandTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  brandSubtitle: {
    fontSize: 9,
    fontWeight: '600',
    color: '#818CF8',
    letterSpacing: 0.8,
  },
  rightActionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badgeNotification: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#EF4444',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeNotificationText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
  },
  logoutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 18,
  },
  logoutPillText: {
    color: '#FECDD3',
    fontSize: 12,
    fontWeight: '700',
  },
  orgButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(99, 102, 241, 0.35)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    gap: 5,
    borderWidth: 1,
    borderColor: 'rgba(129, 140, 248, 0.4)',
  },
  orgButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  executiveHeader: {
    marginTop: 4,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(129, 140, 248, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 5,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(129, 140, 248, 0.35)',
  },
  tagPillText: {
    color: '#A5B4FC',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  dashboardHeading: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '500',
  },
  metaDot: {
    color: '#64748B',
    fontSize: 12,
  },
  subSubtitle: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '400',
    marginBottom: 14,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  refreshButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  manageStaffButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
    gap: 6,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  manageStaffButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
