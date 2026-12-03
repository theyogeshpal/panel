import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, usePathname } from 'expo-router';
import { THEME } from '../constants/theme';

const TAB_PATH_MAP = {
  index: '/(tabs)',
  milestones: '/(tabs)/milestones',
  retirements: '/(tabs)/retirements',
  modules: '/(tabs)/modules',
};

export const CustomTabBar = (props) => {
  const { state } = props || {};
  const insets = useSafeAreaInsets();
  const pathname = usePathname() || '';

  // Dynamic bottom clearance that automatically adapts to system navigation
  const dynamicBottomInset = Math.max(
    insets.bottom > 0 ? insets.bottom + 6 : (Platform.OS === 'ios' ? 24 : 14),
    Platform.OS === 'ios' ? 24 : 14
  );

  const getTabConfig = (routeName, isFocused) => {
    switch (routeName) {
      case 'index':
        return {
          label: 'Dashboard',
          iconName: isFocused ? 'speedometer' : 'speedometer-outline',
        };
      case 'milestones':
        return {
          label: 'Milestones',
          iconName: isFocused ? 'gift' : 'gift-outline',
        };
      case 'retirements':
        return {
          label: 'Retire Due',
          iconName: isFocused ? 'hourglass' : 'hourglass-outline',
        };
      case 'modules':
        return {
          label: 'Modules',
          iconName: isFocused ? 'grid' : 'grid-outline',
        };
      default:
        return {
          label: routeName,
          iconName: 'apps-outline',
        };
    }
  };

  // Static tab list configuration
  const leftTabs = [
    { key: 'tab_index', name: 'index' },
    { key: 'tab_milestones', name: 'milestones' },
  ];

  const rightTabs = [
    { key: 'tab_retirements', name: 'retirements' },
    { key: 'tab_modules', name: 'modules' },
  ];

  const checkIsFocused = (tabName) => {
    // 1. Check from props.state if available
    if (state?.routes && state?.index !== undefined) {
      const activeRouteName = state.routes[state.index]?.name;
      if (activeRouteName) {
        return activeRouteName === tabName;
      }
    }
    // 2. Check from current pathname
    if (tabName === 'index') {
      return pathname === '/' || pathname === '/(tabs)' || pathname === '' || pathname === '/(tabs)/index';
    }
    return pathname.includes(tabName);
  };

  const renderTabItem = (tab) => {
    const isFocused = checkIsFocused(tab.name);
    const { label, iconName } = getTabConfig(tab.name, isFocused);

    const onPress = () => {
      const targetPath = TAB_PATH_MAP[tab.name] || `/(tabs)/${tab.name}`;
      router.navigate(targetPath);
    };

    return (
      <TouchableOpacity
        key={tab.key}
        onPress={onPress}
        activeOpacity={0.7}
        style={styles.tabItem}
      >
        <View
          style={[
            styles.iconWrapper,
            isFocused && styles.iconWrapperActive,
          ]}
        >
          <Ionicons
            name={iconName}
            size={22}
            color={isFocused ? '#4F46E5' : '#94A3B8'}
          />
        </View>

        <Text
          style={[
            styles.tabLabel,
            isFocused && styles.tabLabelActive,
          ]}
        >
          {label}
        </Text>

        {isFocused && <View style={styles.activeDot} />}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingBottom: dynamicBottomInset }]}>
      <View style={styles.dockBar}>
        {/* Left Two Tabs: Dashboard & Milestones */}
        <View style={styles.tabsHalf}>
          {leftTabs.map(renderTabItem)}
        </View>

        {/* Center Quick Action FAB: Navigates to Quick Actions */}
        <View style={styles.centerFabAnchor}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => {
              router.navigate('/(tabs)/quick-action');
            }}
            style={styles.fabTouch}
          >
            <View style={styles.fabOuterHalo}>
              <LinearGradient
                colors={['#1E1B4B', '#312E81', '#4F46E5']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.fabGradient}
              >
                <Ionicons name="flash" size={24} color="#FFFFFF" />
              </LinearGradient>
            </View>
          </TouchableOpacity>
        </View>

        {/* Right Two Tabs: Retire Due & Modules */}
        <View style={styles.tabsHalf}>
          {rightTabs.map(renderTabItem)}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === 'ios' ? 24 : 14,
    backgroundColor: 'transparent',
    pointerEvents: 'box-none',
  },
  dockBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    width: '100%',
    maxWidth: 420,
    height: 68,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: '#EDF2F7',
    ...THEME.shadows.lg,
    shadowColor: '#1E1B4B',
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 12,
  },
  tabsHalf: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    minWidth: 54,
  },
  iconWrapper: {
    width: 38,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapperActive: {
    backgroundColor: '#EEF2FF',
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94A3B8',
    marginTop: 2,
  },
  tabLabelActive: {
    color: '#4F46E5',
    fontWeight: '800',
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#4F46E5',
    marginTop: 2,
  },
  centerFabAnchor: {
    width: 64,
    alignItems: 'center',
    justifyContent: 'center',
    top: -16,
  },
  fabTouch: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabOuterHalo: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...THEME.shadows.glow,
    shadowColor: '#312E81',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  fabGradient: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
