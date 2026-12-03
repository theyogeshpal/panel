import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { authorityService } from '../../services/authorityService';
import { AUTHORITY_MOCKS } from '../../constants/mockData';

export default function AttestationApprovalScreen() {
  // currentView: 'overview' (Image 1) | 'schedule' (Image 2) | 'authority'
  const [currentView, setCurrentView] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Datasets
  const [schedules, setSchedules] = useState(
    AUTHORITY_MOCKS.attestationFormAuthority?.schedules || [
      { id: '1', schedule_type: 'Registrar', start_date: '2026-07-23', end_date: '2026-08-23', status: 'Active' },
      { id: '2', schedule_type: 'Employee', start_date: '2026-07-23', end_date: '2026-09-23', status: 'Active' },
    ]
  );
  const [approvalAuthority, setApprovalAuthority] = useState(
    AUTHORITY_MOCKS.attestationFormAuthority?.approvalAuthority || {
      id: '1',
      college_name: 'College of Forestry, VCSG UUHF',
      employee_name: 'Dr. Virendra Kumar',
      designation: 'Joint Director / Registrar Representative',
      status: 'Active',
    }
  );

  // Schedule Form State (Matching Image 2)
  const [scheduleForm, setScheduleForm] = useState({
    schedule_type: 'Registrar',
    start_date: '23-07-2026',
    end_date: '23-08-2026',
  });
  const [editingScheduleId, setEditingScheduleId] = useState(null);

  // Authority Form State
  const [authorityForm, setAuthorityForm] = useState({
    college_name: 'College of Forestry, VCSG UUHF',
    employee_name: 'Dr. Virendra Kumar',
    designation: 'Joint Director / Registrar Representative',
  });

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadData = async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);

    try {
      const [schedRes, authRes] = await Promise.all([
        authorityService.getAttestationSchedules(),
        authorityService.getAttestationApprovalAuthority(),
      ]);

      if (schedRes.data && schedRes.data.length > 0) {
        setSchedules(schedRes.data);
      }
      if (authRes.data) {
        setApprovalAuthority(authRes.data);
      }
      setIsLive(schedRes.isLive || authRes.isLive);
    } catch (e) {
      // fallback in place
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData(false);
  }, []);

  // Format date helper: converts YYYY-MM-DD or DD-MM-YYYY to DD-MM-YYYY
  const formatDateDisplay = (d) => {
    if (!d) return '-';
    if (d.includes('-') && d.split('-')[0].length === 4) {
      const [y, m, day] = d.split('-');
      return `${day}-${m}-${y}`;
    }
    return d;
  };

  const handleSaveSchedule = async () => {
    if (!scheduleForm.start_date || !scheduleForm.end_date) {
      Alert.alert('Required Fields', 'Please select both Start Date and End Date.');
      return;
    }
    setSubmitting(true);
    try {
      if (editingScheduleId) {
        const res = await authorityService.updateAttestationSchedule(editingScheduleId, scheduleForm);
        setSchedules((prev) =>
          prev.map((s) => (s.id === editingScheduleId ? { ...s, ...scheduleForm } : s))
        );
        showToast(res.message || 'Attestation Schedule updated successfully.');
        setEditingScheduleId(null);
      } else {
        const res = await authorityService.saveAttestationSchedule(scheduleForm);
        const newSched = {
          id: String(Date.now()),
          ...scheduleForm,
          status: 'Active',
        };
        setSchedules((prev) => [...prev, newSched]);
        showToast(res.message || 'Attestation Schedule created successfully.');
      }
      setScheduleForm({
        schedule_type: 'Registrar',
        start_date: '23-07-2026',
        end_date: '23-08-2026',
      });
    } catch (e) {
      Alert.alert('Error', 'Failed to save attestation schedule.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSchedule = (item) => {
    setEditingScheduleId(item.id);
    setScheduleForm({
      schedule_type: item.schedule_type || 'Registrar',
      start_date: formatDateDisplay(item.start_date),
      end_date: formatDateDisplay(item.end_date),
    });
  };

  const handleDeleteSchedule = (id) => {
    Alert.alert('Delete Schedule', 'Are you sure you want to remove this schedule?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await authorityService.deleteAttestationSchedule(id);
          setSchedules((prev) => prev.filter((s) => s.id !== id));
          showToast('Schedule deleted successfully.');
        },
      },
    ]);
  };

  const handleSaveAuthority = async () => {
    setSubmitting(true);
    try {
      const res = await authorityService.saveAttestationApprovalAuthority(authorityForm);
      setApprovalAuthority({
        id: '1',
        ...authorityForm,
        status: 'Active',
      });
      showToast(res.message || 'Attestation Approval Authority configured successfully.');
    } catch (e) {
      Alert.alert('Error', 'Failed to save Attestation Authority.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Top Header Bar */}
      <View style={styles.topHeader}>
        <TouchableOpacity
          onPress={() => {
            if (currentView !== 'overview') {
              setCurrentView('overview');
            } else {
              router.back();
            }
          }}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={22} color="#1E293B" />
        </TouchableOpacity>

        <View style={styles.topHeaderTitleBox}>
          <Text style={styles.topHeaderTitle}>
            {currentView === 'overview'
              ? 'Attestation Form Approval'
              : currentView === 'schedule'
              ? 'Attestation Schedule'
              : 'Attestation Authority'}
          </Text>
          <Text style={styles.topHeaderSubtitle}>HRMS Enterprise Portal</Text>
        </View>

        <View style={styles.topHeaderRight}>
          {isLive && (
            <View style={styles.liveIndicator}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>Live</Text>
            </View>
          )}
          <TouchableOpacity
            onPress={() => loadData(true)}
            style={styles.refreshBtn}
            activeOpacity={0.7}
          >
            <Ionicons name="refresh" size={18} color="#4F46E5" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Toast Notification */}
      {toastMessage && (
        <View style={styles.toastCard}>
          <Ionicons name="checkmark-circle" size={18} color="#10B981" />
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Loading Attestation Approval details...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollContent}
          contentContainerStyle={styles.scrollInner}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} colors={['#6366F1']} />}
          showsVerticalScrollIndicator={false}
        >
          {/* =========================================================================
              VIEW 1: ATTESTATION FORM APPROVAL OVERVIEW (EXACTLY MATCHING IMAGE 1)
              ========================================================================= */}
          {currentView === 'overview' && (
            <View style={{ gap: 18 }}>
              {/* Purple Header Banner (Matching Image 1) */}
              <View style={styles.purpleBanner}>
                <View style={styles.bannerRow}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="lock-closed" size={24} color="#6366F1" />
                  </View>
                  <View style={styles.bannerTextBox}>
                    <Text style={styles.bannerTitle}>Attestation Form Approval</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Attestation Form Approval
                    </Text>
                  </View>
                </View>
              </View>

              {/* Two Large Cards (Exact Layout & Visuals of Image 1) */}
              <View style={styles.twoCardsGrid}>
                {/* CARD 1: Attestation Schedule */}
                <View style={styles.overviewCard}>
                  {/* Top: Circle (1) + Title */}
                  <View style={styles.overviewCardTop}>
                    <View style={styles.overviewCircle}>
                      <Text style={styles.overviewCircleText}>1</Text>
                    </View>
                    <Text style={styles.overviewCardTitle}>Attestation Schedule</Text>
                  </View>

                  {/* Divider */}
                  <View style={styles.overviewDivider} />

                  {/* Big Count Number (Image 1 has '2') */}
                  <View style={styles.overviewCountBox}>
                    <Text style={styles.overviewCountText}>{schedules.length}</Text>
                  </View>

                  {/* Divider */}
                  <View style={styles.overviewDivider} />

                  {/* Button: Click Here (Image 1) */}
                  <TouchableOpacity
                    style={styles.clickHereBtn}
                    onPress={() => setCurrentView('schedule')}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.clickHereBtnText}>Click Here</Text>
                  </TouchableOpacity>
                </View>

                {/* CARD 2: Attestation Approval Authority */}
                <View style={styles.overviewCard}>
                  {/* Top: Circle (2) + Title */}
                  <View style={styles.overviewCardTop}>
                    <View style={styles.overviewCircle}>
                      <Text style={styles.overviewCircleText}>2</Text>
                    </View>
                    <Text style={styles.overviewCardTitle}>Attestation Approval Authority</Text>
                  </View>

                  {/* Divider */}
                  <View style={styles.overviewDivider} />

                  {/* Big Count Number (Image 1 has '1') */}
                  <View style={styles.overviewCountBox}>
                    <Text style={styles.overviewCountText}>{approvalAuthority ? 1 : 0}</Text>
                  </View>

                  {/* Divider */}
                  <View style={styles.overviewDivider} />

                  {/* Button: Click Here (Image 1) */}
                  <TouchableOpacity
                    style={styles.clickHereBtn}
                    onPress={() => setCurrentView('authority')}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.clickHereBtnText}>Click Here</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}

          {/* =========================================================================
              VIEW 2: ATTESTATION SCHEDULE FORM & LIST (EXACTLY MATCHING IMAGE 2)
              ========================================================================= */}
          {currentView === 'schedule' && (
            <View style={{ gap: 18 }}>
              {/* Back Navigation Bar */}
              <TouchableOpacity
                style={styles.backNavRow}
                onPress={() => setCurrentView('overview')}
                activeOpacity={0.7}
              >
                <Ionicons name="arrow-back" size={16} color="#6366F1" />
                <Text style={styles.backNavText}>Back to Attestation Form Approval</Text>
              </TouchableOpacity>

              {/* Purple Header Banner (Matching Image 2) */}
              <View style={styles.purpleBanner}>
                <View style={styles.bannerRow}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="lock-closed" size={24} color="#6366F1" />
                  </View>
                  <View style={styles.bannerTextBox}>
                    <Text style={styles.bannerTitle}>Attestation Schedule</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Attestation Schedule
                    </Text>
                  </View>
                </View>
              </View>

              {/* Form Card (Matching Image 2 Form Fields) */}
              <View style={styles.formCard}>
                <View style={styles.formCardHeader}>
                  <Text style={styles.formCardTitle}>
                    {editingScheduleId ? 'Edit Attestation Schedule' : 'Schedule Configuration'}
                  </Text>
                  {editingScheduleId && (
                    <TouchableOpacity
                      onPress={() => {
                        setEditingScheduleId(null);
                        setScheduleForm({
                          schedule_type: 'Registrar',
                          start_date: '23-07-2026',
                          end_date: '23-08-2026',
                        });
                      }}
                    >
                      <Text style={styles.cancelEditText}>Cancel Edit</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* Schedule Type * (Radio Options: Registrar / Employee) */}
                <Text style={styles.fieldLabel}>Schedule Type *</Text>
                <View style={styles.radioRow}>
                  {['Registrar', 'Employee'].map((type) => {
                    const isSelected = scheduleForm.schedule_type === type;
                    return (
                      <TouchableOpacity
                        key={type}
                        style={styles.radioItem}
                        onPress={() => setScheduleForm((p) => ({ ...p, schedule_type: type }))}
                        activeOpacity={0.7}
                      >
                        <View style={[styles.radioOuter, isSelected && styles.radioOuterSelected]}>
                          {isSelected && <View style={styles.radioInner} />}
                        </View>
                        <Text style={[styles.radioLabel, isSelected && styles.radioLabelSelected]}>
                          {type}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Dates Row */}
                <View style={styles.dateInputsRow}>
                  <View style={styles.dateInputCol}>
                    <Text style={styles.fieldLabel}>Start Date *</Text>
                    <View style={styles.dateInputWrapper}>
                      <TextInput
                        style={styles.dateTextInput}
                        value={scheduleForm.start_date}
                        onChangeText={(t) => setScheduleForm((p) => ({ ...p, start_date: t }))}
                        placeholder="DD-MM-YYYY"
                        placeholderTextColor="#94A3B8"
                      />
                      <Ionicons name="calendar-outline" size={18} color="#6366F1" />
                    </View>
                  </View>

                  <View style={styles.dateInputCol}>
                    <Text style={styles.fieldLabel}>End Date *</Text>
                    <View style={styles.dateInputWrapper}>
                      <TextInput
                        style={styles.dateTextInput}
                        value={scheduleForm.end_date}
                        onChangeText={(t) => setScheduleForm((p) => ({ ...p, end_date: t }))}
                        placeholder="DD-MM-YYYY"
                        placeholderTextColor="#94A3B8"
                      />
                      <Ionicons name="calendar-outline" size={18} color="#6366F1" />
                    </View>
                  </View>
                </View>

                {/* Action Buttons: Reset & Save (Image 2) */}
                <View style={styles.formBtnRow}>
                  <TouchableOpacity
                    style={styles.resetBtn}
                    onPress={() => {
                      setEditingScheduleId(null);
                      setScheduleForm({
                        schedule_type: 'Registrar',
                        start_date: '23-07-2026',
                        end_date: '23-08-2026',
                      });
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.resetBtnText}>Reset</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.saveBtn}
                    onPress={handleSaveSchedule}
                    disabled={submitting}
                    activeOpacity={0.85}
                  >
                    {submitting ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.saveBtnText}>
                        {editingScheduleId ? 'Update' : 'Save'}
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {/* Table Card: List of Attestation Schedule (Matching Image 2 Table) */}
              <View style={styles.tableCard}>
                {/* Purple Bar Header (Matching Image 2) */}
                <View style={styles.tableHeaderPurple}>
                  <Text style={styles.tableHeaderTitle}>List of Attestation Schedule</Text>
                </View>

                {/* Table Content */}
                {schedules.length === 0 ? (
                  <View style={styles.emptyTableBox}>
                    <Ionicons name="calendar-outline" size={36} color="#94A3B8" />
                    <Text style={styles.emptyTableText}>No attestation schedules configured.</Text>
                  </View>
                ) : (
                  <View style={styles.scheduleItemsList}>
                    {schedules.map((row, idx) => (
                      <View key={row.id || idx} style={styles.scheduleRowCard}>
                        <View style={styles.scheduleRowTop}>
                          <View style={styles.sNoBadge}>
                            <Text style={styles.sNoText}>#{idx + 1}</Text>
                          </View>
                          <View style={{ flex: 1, marginLeft: 10 }}>
                            <Text style={styles.scheduleTypeName}>{row.schedule_type || row.schedule}</Text>
                            <View style={styles.datesPillRow}>
                              <Ionicons name="time-outline" size={13} color="#6366F1" />
                              <Text style={styles.scheduleDatesText}>
                                {formatDateDisplay(row.start_date)} to {formatDateDisplay(row.end_date)}
                              </Text>
                            </View>
                          </View>

                          {/* Edit Pencil Action (Matching Image 2) */}
                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            <TouchableOpacity
                              style={styles.pencilActionBox}
                              onPress={() => handleEditSchedule(row)}
                              activeOpacity={0.7}
                            >
                              <Ionicons name="create-outline" size={16} color="#6366F1" />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.deleteActionBox}
                              onPress={() => handleDeleteSchedule(row.id)}
                              activeOpacity={0.7}
                            >
                              <Ionicons name="trash-outline" size={16} color="#EF4444" />
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </View>
          )}

          {/* =========================================================================
              VIEW 3: ATTESTATION APPROVAL AUTHORITY CONFIGURATION
              ========================================================================= */}
          {currentView === 'authority' && (
            <View style={{ gap: 18 }}>
              {/* Back Navigation Bar */}
              <TouchableOpacity
                style={styles.backNavRow}
                onPress={() => setCurrentView('overview')}
                activeOpacity={0.7}
              >
                <Ionicons name="arrow-back" size={16} color="#6366F1" />
                <Text style={styles.backNavText}>Back to Attestation Form Approval</Text>
              </TouchableOpacity>

              {/* Purple Header Banner */}
              <View style={styles.purpleBanner}>
                <View style={styles.bannerRow}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="shield-checkmark" size={24} color="#6366F1" />
                  </View>
                  <View style={styles.bannerTextBox}>
                    <Text style={styles.bannerTitle}>Attestation Approval Authority</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage and view details for Attestation Approval Authority
                    </Text>
                  </View>
                </View>
              </View>

              {/* Active Authority Details Card */}
              {approvalAuthority && (
                <View style={styles.activeAuthCard}>
                  <View style={styles.activeAuthCardTop}>
                    <View style={styles.activeAuthIconCircle}>
                      <Ionicons name="person" size={20} color="#4F46E5" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.activeAuthName}>{approvalAuthority.employee_name}</Text>
                      <Text style={styles.activeAuthDesig}>{approvalAuthority.designation}</Text>
                    </View>
                    <View style={styles.activeStatusPill}>
                      <View style={styles.activeDot} />
                      <Text style={styles.activeStatusText}>Active</Text>
                    </View>
                  </View>
                  <View style={styles.activeAuthDivider} />
                  <View style={styles.activeAuthDetailRow}>
                    <Ionicons name="business-outline" size={14} color="#64748B" />
                    <Text style={styles.activeAuthCollege}>{approvalAuthority.college_name}</Text>
                  </View>
                </View>
              )}

              {/* Form to update Attestation Authority */}
              <View style={styles.formCard}>
                <Text style={styles.formCardTitle}>Update Attestation Authority</Text>

                <Text style={styles.fieldLabel}>College Name *</Text>
                <TextInput
                  style={styles.formTextInput}
                  value={authorityForm.college_name}
                  onChangeText={(t) => setAuthorityForm((p) => ({ ...p, college_name: t }))}
                  placeholder="Select / Enter College"
                />

                <Text style={styles.fieldLabel}>Officer / Employee Name *</Text>
                <TextInput
                  style={styles.formTextInput}
                  value={authorityForm.employee_name}
                  onChangeText={(t) => setAuthorityForm((p) => ({ ...p, employee_name: t }))}
                  placeholder="Enter Officer Name"
                />

                <Text style={styles.fieldLabel}>Designation / Authority Role *</Text>
                <TextInput
                  style={styles.formTextInput}
                  value={authorityForm.designation}
                  onChangeText={(t) => setAuthorityForm((p) => ({ ...p, designation: t }))}
                  placeholder="Enter Authority Designation"
                />

                <TouchableOpacity
                  style={[styles.saveBtn, { marginTop: 16 }]}
                  onPress={handleSaveAuthority}
                  disabled={submitting}
                  activeOpacity={0.85}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.saveBtnText}>Save Attestation Authority</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backButton: {
    padding: 6,
    marginRight: 8,
  },
  topHeaderTitleBox: {
    flex: 1,
  },
  topHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  topHeaderSubtitle: {
    fontSize: 12,
    color: '#64748B',
  },
  topHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A',
  },
  liveText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },
  refreshBtn: {
    padding: 6,
  },
  toastCard: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 90 : 60,
    left: 20,
    right: 20,
    backgroundColor: '#1E293B',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    zIndex: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  loadingText: {
    marginTop: 12,
    color: '#64748B',
    fontSize: 14,
  },
  scrollContent: {
    flex: 1,
  },
  scrollInner: {
    padding: 16,
  },

  // Purple Banner Matching Image 1 & Image 2
  purpleBanner: {
    backgroundColor: '#6366F1',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bannerIconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerTextBox: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  bannerSubtitle: {
    fontSize: 12,
    color: '#E0E7FF',
    marginTop: 2,
  },

  // Back Navigation Pill
  backNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  backNavText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4F46E5',
  },

  // TWO CARDS GRID (EXACTLY MATCHING IMAGE 1)
  twoCardsGrid: {
    gap: 16,
  },
  overviewCard: {
    backgroundColor: '#1E3A8A', // Deep rich navy blue matching Image 1
    borderRadius: 12,
    padding: 20,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  overviewCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  overviewCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  overviewCircleText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E3A8A',
  },
  overviewCardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    flex: 1,
  },
  overviewDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    marginVertical: 14,
  },
  overviewCountBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  overviewCountText: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  clickHereBtn: {
    backgroundColor: '#6366F1', // Vibrant purple pill matching Image 1
    borderRadius: 22,
    paddingVertical: 10,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    minWidth: 140,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  clickHereBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // FORM CARD (IMAGE 2)
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  formCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  formCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
  },
  cancelEditText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#EF4444',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
    marginTop: 8,
  },
  radioRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 10,
  },
  radioItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#94A3B8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioOuterSelected: {
    borderColor: '#6366F1',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#6366F1',
  },
  radioLabel: {
    fontSize: 14,
    color: '#475569',
  },
  radioLabelSelected: {
    color: '#0F172A',
    fontWeight: '600',
  },
  dateInputsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  dateInputCol: {
    flex: 1,
  },
  dateInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
    height: 42,
  },
  dateTextInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    paddingVertical: 0,
  },
  formBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 10,
    marginTop: 18,
  },
  resetBtn: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  resetBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563EB',
  },
  saveBtn: {
    backgroundColor: '#6366F1',
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  formTextInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },

  // TABLE CARD (IMAGE 2)
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  tableHeaderPurple: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  tableHeaderTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  emptyTableBox: {
    padding: 30,
    alignItems: 'center',
  },
  emptyTableText: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 8,
  },
  scheduleItemsList: {
    padding: 12,
    gap: 10,
  },
  scheduleRowCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  scheduleRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sNoBadge: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: '#E0E7FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sNoText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4F46E5',
  },
  scheduleTypeName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  datesPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  scheduleDatesText: {
    fontSize: 12,
    color: '#64748B',
  },
  pencilActionBox: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteActionBox: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Authority Card
  activeAuthCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  activeAuthCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  activeAuthIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeAuthName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  activeAuthDesig: {
    fontSize: 13,
    color: '#6366F1',
    fontWeight: '500',
  },
  activeStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A',
  },
  activeStatusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },
  activeAuthDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  activeAuthDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  activeAuthCollege: {
    fontSize: 12,
    color: '#64748B',
  },
});
