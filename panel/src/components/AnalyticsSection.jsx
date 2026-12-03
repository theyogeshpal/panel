import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../constants/theme';
import { DEPARTMENT_STATS, DESIGNATION_STATS } from '../constants/mockData';

export const AnalyticsSection = ({
  departments = DEPARTMENT_STATS,
  designations = DESIGNATION_STATS,
  metrics = [],
}) => {
  const [activeTab, setActiveTab] = useState('departments');

  const stats = activeTab === 'departments'
    ? (departments || DEPARTMENT_STATS)
    : (designations || DESIGNATION_STATS);
  const personnelMetric = metrics?.find?.((m) => m.id === 'personnel');
  const deptMetric = metrics?.find?.((m) => m.id === 'departments');
  const desigMetric = metrics?.find?.((m) => m.id === 'designations');
  const totalCount = personnelMetric?.value || 516;
  const deptCount = deptMetric?.value || 128;
  const desigCount = desigMetric?.value || 129;

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <View style={styles.badgeRow}>
              <View style={styles.statTag}>
                <Ionicons
                  name={activeTab === 'departments' ? 'business' : 'ribbon'}
                  size={12}
                  color="#4F46E5"
                />
                <Text style={styles.statTagText}>
                  {activeTab === 'departments'
                    ? `${deptCount} Active Departments`
                    : `${desigCount} Designation Roles`}
                </Text>
              </View>
              <View style={styles.totalPill}>
                <Text style={styles.totalPillText}>{totalCount} Total Staff</Text>
              </View>
            </View>

            <Text style={styles.mainTitle}>
              {activeTab === 'departments'
                ? 'Department Staff Distribution'
                : 'Designation & Cadre Strength'}
            </Text>
            <Text style={styles.subtitle}>
              Institutional allocation across faculties, labs, and administrative wings.
            </Text>
          </View>
        </View>

        {/* Tab switchers */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'departments' && styles.tabBtnActive]}
            onPress={() => setActiveTab('departments')}
          >
            <Ionicons
              name="business"
              size={13}
              color={activeTab === 'departments' ? '#FFFFFF' : '#64748B'}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === 'departments' && styles.tabTextActive,
              ]}
            >
              Departments ({deptCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'designations' && styles.tabBtnActive]}
            onPress={() => setActiveTab('designations')}
          >
            <Ionicons
              name="people"
              size={13}
              color={activeTab === 'designations' ? '#FFFFFF' : '#64748B'}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === 'designations' && styles.tabTextActive,
              ]}
            >
              Designations ({desigCount})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Composite Segment Bar */}
        <View style={styles.compositeBar}>
          {stats.map((item, idx) => (
            <View
              key={idx}
              style={{
                flex: item.percentage,
                height: 10,
                backgroundColor: item.color,
                borderTopLeftRadius: idx === 0 ? 5 : 0,
                borderBottomLeftRadius: idx === 0 ? 5 : 0,
                borderTopRightRadius: idx === stats.length - 1 ? 5 : 0,
                borderBottomRightRadius: idx === stats.length - 1 ? 5 : 0,
                marginRight: idx < stats.length - 1 ? 2 : 0,
              }}
            />
          ))}
        </View>

        {/* Breakdown Items List */}
        <View style={styles.breakdownList}>
          {stats.map((item, index) => (
            <View key={index} style={styles.statRow}>
              <View style={styles.leftCol}>
                <View
                  style={[styles.colorIndicator, { backgroundColor: item.color }]}
                />
                <Text style={styles.unitName} numberOfLines={1}>
                  {item.name}
                </Text>
              </View>

              <View style={styles.rightCol}>
                <Text style={styles.unitCount}>{item.count}</Text>
                <Text style={styles.unitPercentage}>{item.percentage}%</Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.borderRadius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...THEME.shadows.md,
  },
  headerRow: {
    marginBottom: 12,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  statTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 5,
  },
  statTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#4F46E5',
  },
  totalPill: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  totalPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#059669',
  },
  mainTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 3,
    marginBottom: 14,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: 8,
    gap: 6,
  },
  tabBtnActive: {
    backgroundColor: '#4F46E5',
    ...THEME.shadows.sm,
  },
  tabText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  compositeBar: {
    flexDirection: 'row',
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 14,
  },
  breakdownList: {
    gap: 8,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  leftCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  colorIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  unitName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  rightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  unitCount: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
  },
  unitPercentage: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    minWidth: 42,
    textAlign: 'right',
  },
});
