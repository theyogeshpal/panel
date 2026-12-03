import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Platform,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../../constants/theme';
import { apiFetch } from '../../services/apiClient';
import { enterpriseModulesService } from '../../services/enterpriseModulesService';
import { createAnnouncement } from '../../services/announcementService';
import { exportListToCSV } from '../../utils/csvGenerator';

export default function QuickActionScreen() {
  const [healthStatus, setHealthStatus] = useState({ status: 'checking', service: 'UUHF HRMS', latency: '—' });
  const [toastMessage, setToastMessage] = useState(null);
  const [annModalOpen, setAnnModalOpen] = useState(false);
  const [annForm, setAnnForm] = useState({ title: '', summary: '', description: '', category: 'General Announcement' });
  const [isSubmittingAnn, setIsSubmittingAnn] = useState(false);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const checkHealth = async () => {
    const start = Date.now();
    try {
      const res = await apiFetch('/health');
      const latency = `${Date.now() - start}ms`;
      setHealthStatus({ status: 'online', service: res.service || 'UUHF HRMS Mobile Suite', latency });
    } catch (e) {
      setHealthStatus({ status: 'offline', service: 'VCSG UUHF (Offline Fallback)', latency: 'Timeout' });
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const handlePublishCircular = async () => {
    if (!annForm.title.trim()) {
      Alert.alert('Required', 'Please enter a circular title.');
      return;
    }
    setIsSubmittingAnn(true);
    const res = await createAnnouncement({
      title: annForm.title.trim(),
      summary: annForm.summary.trim() || annForm.title.trim(),
      description: annForm.description.trim() || annForm.summary.trim(),
      category: annForm.category,
      start_date: new Date().toISOString().split('T')[0],
    });
    setIsSubmittingAnn(false);
    setAnnModalOpen(false);
    setAnnForm({ title: '', summary: '', description: '', category: 'General Announcement' });
    showToast(`✓ ${res.message || 'Circular published successfully'}`);
  };

  const handleExportSeniority = async () => {
    showToast('Fetching university seniority roster...');
    const res = await enterpriseModulesService.getSeniority();
    await exportListToCSV(res.data || [], 'uuhf_seniority_roster');
    showToast('✓ University Seniority CSV exported successfully.');
  };

  const handleExportAttendance = async () => {
    showToast('Fetching attendance summary...');
    const res = await enterpriseModulesService.getAttendanceReport();
    await exportListToCSV(res.data || [], 'uuhf_attendance_summary');
    showToast('✓ Attendance report CSV exported successfully.');
  };

  const handleProcessPayroll = () => {
    Alert.alert(
      'Process Monthly Payroll Cycle',
      'Are you sure you want to trigger institutional payroll lock & disbursement processing?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Process Now',
          onPress: async () => {
            const res = await enterpriseModulesService.processPayrollMonth();
            showToast(res.message);
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {toastMessage && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.titleContainer}>
            <Text style={styles.headerTitle}>Admin Quick Actions Hub</Text>
            <Text style={styles.headerSubtitle}>
              Direct Operational Shortcuts • VCSG UUHF Enterprise
            </Text>
          </View>
          <TouchableOpacity style={styles.modulesNavBtn} onPress={() => router.push('/(tabs)/modules')}>
            <Ionicons name="grid-outline" size={16} color="#FFFFFF" />
            <Text style={styles.modulesNavBtnText}>25 Modules</Text>
          </TouchableOpacity>
        </View>

        {/* Live Server Health Card */}
        <View style={styles.healthCard}>
          <View style={styles.healthLeft}>
            <View
              style={[
                styles.healthDot,
                { backgroundColor: healthStatus.status === 'online' ? '#10B981' : '#F59E0B' },
              ]}
            />
            <View>
              <Text style={styles.healthTitle}>{healthStatus.service}</Text>
              <Text style={styles.healthSub}>
                Status: {healthStatus.status.toUpperCase()} • Ping: {healthStatus.latency}
              </Text>
            </View>
          </View>
          <TouchableOpacity style={styles.healthCheckBtn} onPress={checkHealth}>
            <Ionicons name="refresh" size={14} color="#94A3B8" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Section 1: Core Institutional Actions */}
        <Text style={styles.sectionHeading}>Priority Workflows</Text>
        <View style={styles.actionGrid}>
          {/* 1. Add Employee */}
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/staff/employees')}
            activeOpacity={0.7}
          >
            <View style={[styles.iconCircle, { backgroundColor: '#EEF2FF' }]}>
              <Ionicons name="person-add" size={22} color="#4F46E5" />
            </View>
            <Text style={styles.actionTitle}>Add Employee</Text>
            <Text style={styles.actionSub}>Create staff record & service book</Text>
          </TouchableOpacity>

          {/* 2. Publish Circular */}
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => setAnnModalOpen(true)}
            activeOpacity={0.7}
          >
            <View style={[styles.iconCircle, { backgroundColor: '#FEF3C7' }]}>
              <Ionicons name="megaphone" size={22} color="#D97706" />
            </View>
            <Text style={styles.actionTitle}>Publish Circular</Text>
            <Text style={styles.actionSub}>Broadcast university notice</Text>
          </TouchableOpacity>

          {/* 3. Leave Approvals */}
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/leave-approval')}
            activeOpacity={0.7}
          >
            <View style={[styles.iconCircle, { backgroundColor: '#ECFDF5' }]}>
              <Ionicons name="checkbox" size={22} color="#059669" />
            </View>
            <Text style={styles.actionTitle}>Leave Queue</Text>
            <Text style={styles.actionSub}>Approve pending applications</Text>
          </TouchableOpacity>

          {/* 4. Admin NOC */}
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push({ pathname: '/admin-noc', params: { tab: 'pending' } })}
            activeOpacity={0.7}
          >
            <View style={[styles.iconCircle, { backgroundColor: '#F0F9FF' }]}>
              <Ionicons name="document-text" size={22} color="#0284C7" />
            </View>
            <Text style={styles.actionTitle}>Issue NOC</Text>
            <Text style={styles.actionSub}>Passport, visa & exam clearance</Text>
          </TouchableOpacity>

          {/* 5. Biometric Regularization */}
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push({ pathname: '/attendance', params: { tab: 'regularize' } })}
            activeOpacity={0.7}
          >
            <View style={[styles.iconCircle, { backgroundColor: '#FDF2F8' }]}>
              <Ionicons name="finger-print" size={22} color="#DB2777" />
            </View>
            <Text style={styles.actionTitle}>Regularize Punch</Text>
            <Text style={styles.actionSub}>Resolve missed biometric logs</Text>
          </TouchableOpacity>

          {/* 6. Process Payroll */}
          <TouchableOpacity
            style={styles.actionCard}
            onPress={handleProcessPayroll}
            activeOpacity={0.7}
          >
            <View style={[styles.iconCircle, { backgroundColor: '#F3E8FF' }]}>
              <Ionicons name="cash" size={22} color="#9333EA" />
            </View>
            <Text style={styles.actionTitle}>Run Payroll</Text>
            <Text style={styles.actionSub}>Lock & disburse monthly cycle</Text>
          </TouchableOpacity>
        </View>

        {/* Section 2: Data Exports & Roster Generation */}
        <Text style={styles.sectionHeading}>One-Click Reports & CSV Exports</Text>
        <View style={styles.exportsContainer}>
          <TouchableOpacity style={styles.exportRow} onPress={handleExportSeniority} activeOpacity={0.7}>
            <View style={styles.exportRowLeft}>
              <Ionicons name="bar-chart-outline" size={20} color="#4F46E5" />
              <View>
                <Text style={styles.exportRowTitle}>University Seniority Roster</Text>
                <Text style={styles.exportRowSub}>Cadre-wise seniority ordered by appointment</Text>
              </View>
            </View>
            <View style={styles.csvPill}>
              <Ionicons name="cloud-download-outline" size={14} color="#059669" />
              <Text style={styles.csvPillText}>CSV</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.exportRow} onPress={handleExportAttendance} activeOpacity={0.7}>
            <View style={styles.exportRowLeft}>
              <Ionicons name="calendar-outline" size={20} color="#059669" />
              <View>
                <Text style={styles.exportRowTitle}>Daily Biometric Attendance Register</Text>
                <Text style={styles.exportRowSub}>Present, absent, and weekoff tallies</Text>
              </View>
            </View>
            <View style={styles.csvPill}>
              <Ionicons name="cloud-download-outline" size={14} color="#059669" />
              <Text style={styles.csvPillText}>CSV</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.exportRow}
            onPress={() => router.push('/payroll-report')}
            activeOpacity={0.7}
          >
            <View style={styles.exportRowLeft}>
              <Ionicons name="receipt-outline" size={20} color="#D97706" />
              <View>
                <Text style={styles.exportRowTitle}>Payroll Ledger & Deductions</Text>
                <Text style={styles.exportRowSub}>College-wise disbursement & statutory NPS</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
          </TouchableOpacity>
        </View>

        {/* Section 3: Governance & Security Quick Links */}
        <Text style={styles.sectionHeading}>Governance & Security</Text>
        <View style={styles.govRow}>
          <TouchableOpacity
            style={styles.govBtn}
            onPress={() => router.push('/authority')}
            activeOpacity={0.7}
          >
            <Ionicons name="key-outline" size={18} color="#4F46E5" />
            <Text style={styles.govBtnText}>Signing Authorities</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.govBtn}
            onPress={() => router.push('/protection')}
            activeOpacity={0.7}
          >
            <Ionicons name="shield-checkmark-outline" size={18} color="#059669" />
            <Text style={styles.govBtnText}>IP Whitelisting</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.govBtn}
            onPress={() => router.push('/customize-setting')}
            activeOpacity={0.7}
          >
            <Ionicons name="settings-outline" size={18} color="#D97706" />
            <Text style={styles.govBtnText}>Settings</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Publish Circular Modal */}
      <Modal visible={annModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderTitle}>Publish University Circular</Text>
              <TouchableOpacity onPress={() => setAnnModalOpen(false)}>
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.inputLabel}>Circular Title *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Schedule of Annual Convocation 2026"
                value={annForm.title}
                onChangeText={(v) => setAnnForm({ ...annForm, title: v })}
              />

              <Text style={styles.inputLabel}>Notification Summary</Text>
              <TextInput
                style={styles.input}
                placeholder="Brief summary for mobile notifications"
                value={annForm.summary}
                onChangeText={(v) => setAnnForm({ ...annForm, summary: v })}
              />

              <Text style={styles.inputLabel}>Circular Body / Notice Content</Text>
              <TextInput
                style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
                multiline
                placeholder="Full text of the order or circular..."
                value={annForm.description}
                onChangeText={(v) => setAnnForm({ ...annForm, description: v })}
              />

              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handlePublishCircular}
                disabled={isSubmittingAnn}
              >
                {isSubmittingAnn ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="paper-plane" size={16} color="#FFFFFF" />
                    <Text style={styles.submitBtnText}>Broadcast Notice</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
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
    backgroundColor: '#0F172A',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 12 : 20,
    paddingBottom: 16,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  titleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  modulesNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  modulesNavBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  healthCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  healthLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  healthDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  healthTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  healthSub: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 1,
  },
  healthCheckBtn: {
    padding: 6,
  },
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 16,
    paddingBottom: 115,
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
    marginTop: 6,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  actionCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...THEME.shadows.sm,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  actionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  actionSub: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 3,
    lineHeight: 14,
  },
  exportsContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 20,
    ...THEME.shadows.sm,
  },
  exportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  exportRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  exportRowTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  exportRowSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  csvPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  csvPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
  },
  govRow: {
    flexDirection: 'row',
    gap: 8,
  },
  govBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
    ...THEME.shadows.sm,
  },
  govBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E293B',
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
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    ...THEME.shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0F172A',
    padding: 14,
  },
  modalHeaderTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalBody: {
    padding: 16,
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
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
    marginTop: 16,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
