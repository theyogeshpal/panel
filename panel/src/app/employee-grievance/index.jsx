import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { enterpriseModulesService } from '../../services/enterpriseModulesService';

const SUB_TABS = [
  { id: 'accused', label: 'Accused', icon: 'hammer-outline' },
  { id: 'victim', label: 'Victim', icon: 'alert-circle-outline' },
];

const COLLEGES = [
  'College of Forestry',
  'College of Horticulture',
  'College of Hill Agriculture',
  'Institute of Medicinal and Aromatic Plant',
  'Institute of Food Science and Technology',
  'VCSG UUHF Bharsar',
];

const DEPARTMENTS = [
  'Forest Resource Management',
  'Basic and Social Sciences',
  'Horticulture',
  'Agronomy',
  'Administration',
];

const GRIEVANCE_NAMES = [
  'Service Matter',
  'Pay & Allowances',
  'Seniority / Promotion',
  'Transfer / Posting',
  'Leave / Attendance',
  'Harassment / Misconduct',
  'Other',
];

const YES_NO = ['No', 'Yes'];

export default function EmployeeGrievanceScreen() {
  const params = useLocalSearchParams();
  const [activeTab, setActiveTab] = useState(params.tab === 'victim' ? 'victim' : 'accused');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [accusedList, setAccusedList] = useState([]);
  const [victimList, setVictimList] = useState([]);

  const [accusedForm, setAccusedForm] = useState({
    charge_sheet_date: '',
    decision_date: '',
    punishment: '',
    other_details: '',
  });

  const [victimForm, setVictimForm] = useState({
    college_name: '',
    department: '',
    employee_name: '',
    designation: '',
    gender: '',
    grievance_date: '',
    grievance_name: '',
    grievance_locality: '',
    grievance_address: '',
    details: '',
    pending_court: 'No',
    pending_commission: 'No',
    document: '',
  });

  const [picker, setPicker] = useState({ visible: false, field: '', title: '', options: [] });

  useEffect(() => {
    if (params.tab === 'accused' || params.tab === 'victim') {
      setActiveTab(params.tab);
    }
  }, [params.tab]);

  const loadData = async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);
    try {
      const [accRes, vicRes] = await Promise.all([
        enterpriseModulesService.getGrievanceAccused(manual),
        enterpriseModulesService.getGrievanceVictim(manual),
      ]);
      setAccusedList(Array.isArray(accRes.data) ? accRes.data : []);
      setVictimList(Array.isArray(vicRes.data) ? vicRes.data : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveAccused = async () => {
    if (!accusedForm.charge_sheet_date.trim() || !accusedForm.decision_date.trim() || !accusedForm.punishment.trim()) {
      Alert.alert('Validation', 'Please fill all required (*) fields');
      return;
    }
    setSubmitting(true);
    try {
      const res = await enterpriseModulesService.saveGrievanceAccused(accusedForm);
      if (res?.success !== false) {
        setAccusedForm({ charge_sheet_date: '', decision_date: '', punishment: '', other_details: '' });
        loadData(true);
      } else {
        Alert.alert('Error', res?.message || 'Failed to save');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveVictim = async () => {
    if (!victimForm.college_name || !victimForm.department || !victimForm.grievance_date.trim() || !victimForm.details.trim()) {
      Alert.alert('Validation', 'Please fill all required (*) fields');
      return;
    }
    setSubmitting(true);
    try {
      const res = await enterpriseModulesService.saveGrievanceVictim(victimForm);
      if (res?.success !== false) {
        setVictimForm({
          college_name: '',
          department: '',
          employee_name: '',
          designation: '',
          gender: '',
          grievance_date: '',
          grievance_name: '',
          grievance_locality: '',
          grievance_address: '',
          details: '',
          pending_court: 'No',
          pending_commission: 'No',
          document: '',
        });
        loadData(true);
      } else {
        Alert.alert('Error', res?.message || 'Failed to submit grievance');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handlePickDoc = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });
      if (!res.canceled && res.assets?.length > 0) {
        setVictimForm((p) => ({ ...p, document: res.assets[0].name }));
      }
    } catch (e) {
      // ignore
    }
  };

  const renderDropdown = (label, field, options) => (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity
        style={styles.purpleDropdown}
        onPress={() => setPicker({ visible: true, field, title: label, options })}
      >
        <Text style={styles.purpleDropdownText} numberOfLines={1}>
          {victimForm[field] || '--- Select ---'}
        </Text>
        <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" backgroundColor="#0F172A" />
      <View style={styles.topHeader}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.topTitle}>Employee Grievance</Text>
          <Text style={styles.topSub}>Employee Portal • Grievance</Text>
        </View>
        <TouchableOpacity onPress={() => loadData(true)} style={styles.backBtn}>
          <Ionicons name="refresh" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <View style={styles.subTabsRow}>
        {SUB_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.subTabPill, isActive && styles.subTabPillActive]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Ionicons name={tab.icon} size={15} color={isActive ? '#FFFFFF' : '#64748B'} />
              <Text style={[styles.subTabText, isActive && styles.subTabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} colors={['#6366F1']} />
        }
      >
        {activeTab === 'accused' ? (
          <>
            <View style={styles.banner}>
              <Text style={styles.bannerTitle}>ACP/AMCP Complaint (Accused)</Text>
              <Text style={styles.bannerSub}>Manage and view details for ACP/AMCP Complaint (Accused)</Text>
            </View>

            <View style={styles.formCard}>
              <Text style={styles.sectionHeading}>
                सम्पूर्ण सेवाकाल में विभागीय जांच चली तो उसका विवरण :-
              </Text>

              <Text style={styles.label}>आरोप पत्र जारी करने की तिथि *</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#94A3B8"
                value={accusedForm.charge_sheet_date}
                onChangeText={(v) => setAccusedForm((p) => ({ ...p, charge_sheet_date: v }))}
              />

              <Text style={styles.label}>निर्णय दिनांक *</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#94A3B8"
                value={accusedForm.decision_date}
                onChangeText={(v) => setAccusedForm((p) => ({ ...p, decision_date: v }))}
              />

              <Text style={styles.label}>दी गई शास्ति / दण्ड *</Text>
              <TextInput
                style={styles.input}
                placeholder="दी गई शास्ति / दण्ड भरें/दर्ज करें"
                placeholderTextColor="#94A3B8"
                value={accusedForm.punishment}
                onChangeText={(v) => setAccusedForm((p) => ({ ...p, punishment: v }))}
              />

              <Text style={styles.label}>अन्य विवरण</Text>
              <TextInput
                style={[styles.input, { height: 75, textAlignVertical: 'top' }]}
                placeholder="अन्य विवरण भरें/दर्ज करें"
                placeholderTextColor="#94A3B8"
                multiline
                value={accusedForm.other_details}
                onChangeText={(v) => setAccusedForm((p) => ({ ...p, other_details: v }))}
              />

              <View style={styles.btnRow}>
                <TouchableOpacity
                  style={styles.resetBtn}
                  onPress={() =>
                    setAccusedForm({ charge_sheet_date: '', decision_date: '', punishment: '', other_details: '' })
                  }
                >
                  <Text style={styles.resetText}>Reset</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveBtn} onPress={handleSaveAccused} disabled={submitting}>
                  <Text style={styles.saveText}>{submitting ? 'Saving...' : 'Save'}</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.listHeader}>
              <Text style={styles.listHeaderText}>List of ACP/AMCP Complaint (Accused)</Text>
            </View>

            {loading ? (
              <ActivityIndicator size="large" color="#6366F1" style={{ marginTop: 20 }} />
            ) : accusedList.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No records found</Text>
              </View>
            ) : (
              accusedList.map((item, idx) => (
                <View key={item.id || idx} style={styles.card}>
                  <View style={styles.cardTop}>
                    <Text style={styles.cardTitle}>#{idx + 1} • {item.punishment || 'Complaint'}</Text>
                    <TouchableOpacity
                      onPress={async () => {
                        await enterpriseModulesService.deleteGrievanceAccused(item.id);
                        loadData(true);
                      }}
                    >
                      <Ionicons name="trash-outline" size={18} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.metaText}>आरोप पत्र तिथि: {item.charge_sheet_date || '—'}</Text>
                  <Text style={styles.metaText}>निर्णय दिनांक: {item.decision_date || '—'}</Text>
                  {item.other_details ? <Text style={styles.metaText}>{item.other_details}</Text> : null}
                </View>
              ))
            )}
          </>
        ) : (
          <>
            <View style={styles.banner}>
              <Text style={styles.bannerTitle}>Details of Employee Grievance Respondent</Text>
              <Text style={styles.bannerSub}>Manage and view details for Employee Grievance</Text>
            </View>

            <View style={styles.formCard}>
              {renderDropdown('College/Institute/University *', 'college_name', COLLEGES)}
              {renderDropdown('Department *', 'department', DEPARTMENTS)}

              <View style={styles.fieldWrap}>
                <Text style={styles.label}>Employee *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Employee Name"
                  placeholderTextColor="#94A3B8"
                  value={victimForm.employee_name}
                  onChangeText={(v) => setVictimForm((p) => ({ ...p, employee_name: v }))}
                />
              </View>

              <View style={styles.fieldWrap}>
                <Text style={styles.label}>Designation *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Designation"
                  placeholderTextColor="#94A3B8"
                  value={victimForm.designation}
                  onChangeText={(v) => setVictimForm((p) => ({ ...p, designation: v }))}
                />
              </View>

              <View style={styles.fieldWrap}>
                <Text style={styles.label}>Gender *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Male / Female / Other"
                  placeholderTextColor="#94A3B8"
                  value={victimForm.gender}
                  onChangeText={(v) => setVictimForm((p) => ({ ...p, gender: v }))}
                />
              </View>

              <View style={styles.fieldWrap}>
                <Text style={styles.label}>Date of Grievance *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#94A3B8"
                  value={victimForm.grievance_date}
                  onChangeText={(v) => setVictimForm((p) => ({ ...p, grievance_date: v }))}
                />
              </View>

              {renderDropdown('Grievance Name *', 'grievance_name', GRIEVANCE_NAMES)}

              <View style={styles.fieldWrap}>
                <Text style={styles.label}>Grievance Locality *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Locality"
                  placeholderTextColor="#94A3B8"
                  value={victimForm.grievance_locality}
                  onChangeText={(v) => setVictimForm((p) => ({ ...p, grievance_locality: v }))}
                />
              </View>

              <View style={styles.fieldWrap}>
                <Text style={styles.label}>Grievance Address *</Text>
                <TextInput
                  style={[styles.input, { height: 65, textAlignVertical: 'top' }]}
                  placeholder="Enter Address..."
                  placeholderTextColor="#94A3B8"
                  multiline
                  value={victimForm.grievance_address}
                  onChangeText={(v) => setVictimForm((p) => ({ ...p, grievance_address: v }))}
                />
              </View>

              <View style={styles.fieldWrap}>
                <Text style={styles.label}>Details of Grievance *</Text>
                <TextInput
                  style={[styles.input, { height: 75, textAlignVertical: 'top' }]}
                  placeholder="Enter Details..."
                  placeholderTextColor="#94A3B8"
                  multiline
                  value={victimForm.details}
                  onChangeText={(v) => setVictimForm((p) => ({ ...p, details: v }))}
                />
              </View>

              {renderDropdown('Is your case pending before any court ? *', 'pending_court', YES_NO)}
              {renderDropdown('Is your case pending before any State Commission for Grievance ? *', 'pending_commission', YES_NO)}

              <TouchableOpacity style={styles.fileBtn} onPress={handlePickDoc}>
                <Ionicons name="attach-outline" size={18} color="#4F46E5" />
                <Text style={styles.fileText}>
                  {victimForm.document ? victimForm.document : 'Documents Upload (Choose File)'}
                </Text>
              </TouchableOpacity>

              <View style={styles.btnRow}>
                <TouchableOpacity
                  style={styles.resetBtn}
                  onPress={() =>
                    setVictimForm({
                      college_name: '',
                      department: '',
                      employee_name: '',
                      designation: '',
                      gender: '',
                      grievance_date: '',
                      grievance_name: '',
                      grievance_locality: '',
                      grievance_address: '',
                      details: '',
                      pending_court: 'No',
                      pending_commission: 'No',
                      document: '',
                    })
                  }
                >
                  <Text style={styles.resetText}>Reset</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveBtn} onPress={handleSaveVictim} disabled={submitting}>
                  <Text style={styles.saveText}>{submitting ? 'Saving...' : 'Save'}</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.listHeader}>
              <Text style={styles.listHeaderText}>Details of Employee Grievance Respondent List</Text>
            </View>

            {loading ? (
              <ActivityIndicator size="large" color="#6366F1" style={{ marginTop: 20 }} />
            ) : victimList.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No Record Found</Text>
              </View>
            ) : (
              victimList.map((item, idx) => (
                <View key={item.id || idx} style={styles.card}>
                  <View style={styles.cardTop}>
                    <Text style={styles.cardTitle}>#{idx + 1} • {item.grievance_name || 'Grievance'}</Text>
                    <TouchableOpacity
                      onPress={async () => {
                        await enterpriseModulesService.deleteGrievanceVictim(item.id);
                        loadData(true);
                      }}
                    >
                      <Ionicons name="trash-outline" size={18} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.metaText}>{item.college_name} • {item.department}</Text>
                  <Text style={styles.metaText}>Date: {item.grievance_date || '—'}</Text>
                  {item.details ? <Text style={styles.metaText}>{item.details}</Text> : null}
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>

      <Modal visible={picker.visible} transparent animationType="fade" onRequestClose={() => setPicker({ ...picker, visible: false })}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{picker.title}</Text>
              <TouchableOpacity onPress={() => setPicker({ ...picker, visible: false })}>
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 320 }}>
              {picker.options.map((opt) => (
                <TouchableOpacity
                  key={opt}
                  style={styles.optRow}
                  onPress={() => {
                    setVictimForm((p) => ({ ...p, [picker.field]: opt }));
                    setPicker({ ...picker, visible: false });
                  }}
                >
                  <Text style={styles.optText}>{opt}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0F172A' },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#0F172A',
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  topSub: { fontSize: 11, color: '#94A3B8' },
  subTabsRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  subTabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  subTabPillActive: { backgroundColor: '#6366F1' },
  subTabText: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  subTabTextActive: { color: '#FFFFFF' },
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  banner: { backgroundColor: '#6366F1', borderRadius: 12, padding: 14 },
  bannerTitle: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  bannerSub: { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 10,
  },
  sectionHeading: { fontSize: 13, fontWeight: '700', color: '#1E293B', marginBottom: 4 },
  fieldWrap: { gap: 4 },
  label: { fontSize: 12, fontWeight: '600', color: '#1E293B' },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  purpleDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#7C3AED',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  purpleDropdownText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF', flex: 1 },
  fileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#6366F1',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#EEF2FF',
  },
  fileText: { fontSize: 12, fontWeight: '600', color: '#4F46E5', flex: 1 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  resetBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  resetText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  saveBtn: { paddingHorizontal: 22, paddingVertical: 10, borderRadius: 8, backgroundColor: '#6366F1' },
  saveText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  listHeader: { backgroundColor: '#6366F1', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 },
  listHeaderText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 24,
    alignItems: 'center',
  },
  emptyText: { fontSize: 13, color: '#64748B' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 4,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A', flex: 1 },
  metaText: { fontSize: 12, color: '#475569' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: 16 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 14, overflow: 'hidden' },
  modalHeader: {
    backgroundColor: '#6366F1',
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: { fontSize: 14, fontWeight: '700', color: '#FFFFFF', flex: 1 },
  optRow: { paddingHorizontal: 16, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  optText: { fontSize: 13, color: '#0F172A' },
});
