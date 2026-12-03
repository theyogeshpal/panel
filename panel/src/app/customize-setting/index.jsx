import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Modal,
  Switch,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { customizeSettingService } from '../../services/customizeSettingService';
import PaginationBar from '../../components/PaginationBar';

const TABS = [
  { id: 'general', label: 'General Settings', icon: 'settings-sharp' },
  { id: 'mail', label: 'Mail Setting', icon: 'mail-sharp' },
  { id: 'qualification', label: 'Qualification', icon: 'school-sharp' },
  { id: 'variables', label: 'Variable Type', icon: 'options-sharp' },
];

const VARIABLE_SUBTABS = [
  { id: 'leave_type', label: 'Leave Type', icon: 'calendar-outline' },
  { id: 'warning_type', label: 'Warning Type', icon: 'warning-outline' },
  { id: 'termination_type', label: 'Termination Type', icon: 'person-remove-outline' },
  { id: 'nature_of_employment', label: 'Nature of Employment', icon: 'briefcase-outline' },
  { id: 'document_type', label: 'Document Type', icon: 'document-text-outline' },
  { id: 'house_type', label: 'House Type', icon: 'home-outline' },
];

export default function CustomizeSettingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const initialTab = params.tab || 'general';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // General Settings state
  const [generalForm, setGeneralForm] = useState({
    site_title: 'UUHF HRMS',
    site_logo: '',
    time_zone: 'UTC/GMT +05:30 - Asia/Kolkata',
    date_format: 'dd-mm-yyyy(23-05-2020)',
    currency: '₹',
    currency_format: 'prefix',
    default_payment_bank: 'State Bank of India (Main Campus)',
    enable_clockin_clockout: true,
    enable_early_clockin: false,
    rtl_layout: false,
    attendance_device_date_format: 'd/m/Y',
    footer: 'VCSG UUHF Bharsar',
    footer_link: '#',
  });

  // Mail Setting state
  const [mailForm, setMailForm] = useState({
    mail_host: 'mail.vcsguuhf.ac.in',
    mail_port: '465',
    mail_address: 'no-reply@vcsguuhf.ac.in',
    mail_password: '••••••••••••',
    mail_from_name: 'UUHF HRMS',
    encryption: 'ssl',
  });

  // Qualification state
  const [qualSubTab, setQualSubTab] = useState('education_level');
  const [educationLevels, setEducationLevels] = useState([]);
  const [specializations, setSpecializations] = useState([]);
  const [languages, setLanguages] = useState([]);
  const [skills, setSkills] = useState([]);
  const [newQualItem, setNewQualItem] = useState('');
  const [editingQualItem, setEditingQualItem] = useState(null);

  // Variable Types state
  const [activeVarSubTab, setActiveVarSubTab] = useState('leave_type');
  const [variablesData, setVariablesData] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [varPage, setVarPage] = useState(1);
  const [varPageSize, setVarPageSize] = useState(10);
  const [editingVarId, setEditingVarId] = useState(null);
  const [simpleVarName, setSimpleVarName] = useState('');
  const [simpleVarExtra, setSimpleVarExtra] = useState('');

  // Shared Picker Modal State
  const [pickerModal, setPickerModal] = useState({
    visible: false,
    title: '',
    options: [],
    selectedValue: '',
    onSelect: null,
  });

  const openPicker = (title, options, selectedValue, onSelect) => {
    setPickerModal({
      visible: true,
      title,
      options,
      selectedValue,
      onSelect,
    });
  };

  // Leave Type Form state (from screenshot 4)
  const [leaveForm, setLeaveForm] = useState({
    leave_type: '',
    short_name: '',
    employee_category: 'Teaching',
    gender: 'All',
    days: '14',
    leaves: 'Yearly',
    paid: 'No',
    holiday_deduction: 'Yes',
    weekoff_deduction: 'Yes',
    applicable_for_pwd: 'No',
    rejoin_required: 'Yes',
    joining_document: 'No',
  });

  useEffect(() => {
    if (params.tab && params.tab !== activeTab) {
      setActiveTab(params.tab);
    }
  }, [params.tab]);

  const loadedTabsRef = React.useRef({});

  useEffect(() => {
    loadData();
  }, [activeTab, activeVarSubTab]);

  const loadData = async () => {
    const tabKey = activeTab === 'variables' ? `variables:${activeVarSubTab}` : activeTab;
    if (!loadedTabsRef.current[tabKey]) {
      setLoading(true);
    }
    try {
      if (activeTab === 'general') {
        const res = await customizeSettingService.getGeneralSettings();
        if (res.data) setGeneralForm((prev) => ({ ...prev, ...res.data }));
      } else if (activeTab === 'mail') {
        const res = await customizeSettingService.getMailSettings();
        if (res.data) setMailForm((prev) => ({ ...prev, ...res.data }));
      } else if (activeTab === 'qualification') {
        const res = await customizeSettingService.getQualifications();
        if (res.data) {
          setEducationLevels(res.data.education_levels || []);
          setSpecializations(res.data.specializations || []);
          setLanguages(res.data.languages || []);
          setSkills(res.data.skills || []);
        }
      } else if (activeTab === 'variables') {
        const res = await customizeSettingService.getVariables(activeVarSubTab);
        if (res.data) setVariablesData(res.data);
      }
    } catch (err) {
      console.warn('Error loading customize settings data:', err);
    } finally {
      const tabKey = activeTab === 'variables' ? `variables:${activeVarSubTab}` : activeTab;
      loadedTabsRef.current[tabKey] = true;
      setLoading(false);
    }
  };

  const handlePickLogo = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*'],
        copyToCacheDirectory: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setGeneralForm({ ...generalForm, site_logo: result.assets[0].name });
        Alert.alert('Logo Selected', `Selected file: ${result.assets[0].name}`);
      }
    } catch (e) {
      Alert.alert('File Pick Error', e.message);
    }
  };

  const handleSaveGeneral = async () => {
    setSaving(true);
    try {
      const res = await customizeSettingService.updateGeneralSettings(generalForm);
      Alert.alert('Success', res.message || 'General settings saved successfully.');
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to save general settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMail = async () => {
    setSaving(true);
    try {
      const res = await customizeSettingService.updateMailSettings(mailForm);
      Alert.alert('Success', res.message || 'Mail settings saved successfully.');
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to save mail settings.');
    } finally {
      setSaving(false);
    }
  };

  const qualListMap = {
    education_level: { list: educationLevels, setter: setEducationLevels, label: 'Education Level' },
    specialization: { list: specializations, setter: setSpecializations, label: 'Specialization' },
    language: { list: languages, setter: setLanguages, label: 'Language' },
    skill: { list: skills, setter: setSkills, label: 'General Skill' },
  };
  const activeQualList = qualListMap[qualSubTab]?.list || [];
  const activeQualLabel = qualListMap[qualSubTab]?.label || 'Education Level';

  const handleSaveQualItem = async () => {
    const trimmed = newQualItem.trim();
    if (!trimmed) {
      Alert.alert('Validation Error', `Please enter ${activeQualLabel} title.`);
      return;
    }
    const targetSetter = qualListMap[qualSubTab]?.setter;
    setSaving(true);
    try {
      if (editingQualItem) {
        const res = await customizeSettingService.updateQualificationItem(
          qualSubTab,
          editingQualItem.id,
          trimmed
        );
        targetSetter?.((prev) =>
          prev.map((x) => (x.id === editingQualItem.id ? { ...x, name: trimmed } : x))
        );
        setEditingQualItem(null);
        setNewQualItem('');
        Alert.alert('Success', res.message || `${activeQualLabel} updated successfully.`);
      } else {
        const res = await customizeSettingService.saveQualificationItem(qualSubTab, trimmed);
        targetSetter?.((prev) => [
          ...prev,
          res.data || { id: String(Date.now()), name: trimmed },
        ]);
        setNewQualItem('');
        Alert.alert('Success', res.message || `${activeQualLabel} added successfully.`);
      }
    } catch (e) {
      Alert.alert('Error', e.message || `Failed to save ${activeQualLabel}.`);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteQualItem = (item) => {
    const targetSetter = qualListMap[qualSubTab]?.setter;
    Alert.alert('Delete', `Are you sure you want to delete ${item.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await customizeSettingService.deleteQualificationItem(qualSubTab, item.id);
          targetSetter?.((prev) => prev.filter((i) => i.id !== item.id));
        },
      },
    ]);
  };

  const resetLeaveForm = () => {
    setEditingVarId(null);
    setLeaveForm({
      leave_type: '',
      short_name: '',
      employee_category: 'Teaching',
      gender: 'All',
      days: '14',
      leaves: 'Yearly',
      paid: 'No',
      holiday_deduction: 'Yes',
      weekoff_deduction: 'Yes',
      applicable_for_pwd: 'No',
      rejoin_required: 'Yes',
      joining_document: 'No',
    });
  };

  const handleSaveLeaveType = async () => {
    if (!leaveForm.leave_type.trim() || !leaveForm.short_name.trim()) {
      Alert.alert('Required Fields', 'Leave Type and Short Name are required.');
      return;
    }
    setSaving(true);
    try {
      if (editingVarId) {
        const res = await customizeSettingService.updateVariableItem('leave_type', editingVarId, leaveForm);
        setVariablesData((prev) =>
          prev.map((item) => (item.id === editingVarId ? { ...item, ...leaveForm } : item))
        );
        Alert.alert('Success', res.message || 'Leave Type updated successfully.');
      } else {
        const res = await customizeSettingService.saveLeaveType(leaveForm);
        setVariablesData((prev) => [
          res.data || { id: String(Date.now()), ...leaveForm },
          ...prev,
        ]);
        Alert.alert('Success', res.message || 'Leave Type added successfully.');
      }
      resetLeaveForm();
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to save leave type.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSimpleVariable = async () => {
    if (!simpleVarName.trim()) {
      Alert.alert('Required Field', 'Please enter title / name.');
      return;
    }
    setSaving(true);
    const payload =
      activeVarSubTab === 'house_type'
        ? { type: simpleVarName.trim(), name: simpleVarName.trim(), units: Number(simpleVarExtra) || 0 }
        : activeVarSubTab === 'warning_type'
          ? { name: simpleVarName.trim(), severity: simpleVarExtra.trim() || 'Medium' }
          : activeVarSubTab === 'termination_type'
            ? { name: simpleVarName.trim(), notice_days: Number(simpleVarExtra) || 30 }
            : activeVarSubTab === 'nature_of_employment'
              ? { name: simpleVarName.trim(), code: simpleVarExtra.trim() || 'REG' }
              : { name: simpleVarName.trim(), required: simpleVarExtra.toLowerCase() !== 'no' };

    try {
      if (editingVarId) {
        const res = await customizeSettingService.updateVariableItem(activeVarSubTab, editingVarId, payload);
        setVariablesData((prev) =>
          prev.map((item) => (item.id === editingVarId ? { ...item, ...payload } : item))
        );
        Alert.alert('Success', res.message || 'Variable updated successfully.');
      } else {
        const res = await customizeSettingService.saveVariableItem(activeVarSubTab, payload);
        setVariablesData((prev) => [
          res.data || { id: String(Date.now()), ...payload },
          ...prev,
        ]);
        Alert.alert('Success', res.message || 'Variable added successfully.');
      }
      setEditingVarId(null);
      setSimpleVarName('');
      setSimpleVarExtra('');
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to save variable.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportVariables = async (format) => {
    try {
      const rows = filteredVariables;
      if (format === 'csv') {
        const header = 'ID,Title,ShortName,Details\n';
        const body = rows
          .map((r, i) => `"${r.id || i + 1}","${r.leave_type || r.name || r.type || ''}","${r.short_name || ''}","${r.days ? `${r.days} days (${r.leaves})` : ''}"`)
          .join('\n');
        const uri = `${FileSystem.documentDirectory}uuhf_variables_${activeVarSubTab}.csv`;
        await FileSystem.writeAsStringAsync(uri, header + body);
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri);
        } else {
          Alert.alert('CSV Exported', `Saved to ${uri}`);
        }
        return;
      }
      const htmlRows = rows
        .map(
          (r, i) =>
            `<tr><td>${i + 1}</td><td>${r.leave_type || r.name || r.type || ''}</td><td>${r.short_name || '-'}</td><td>${r.days || '-'}</td></tr>`
        )
        .join('');
      const html = `<html><body><h2>UUHF HRMS - ${activeVarSubTab.replace(/_/g, ' ').toUpperCase()}</h2><table border="1" cellspacing="0" cellpadding="6" width="100%"><tr><th>#</th><th>Name</th><th>Short</th><th>Days</th></tr>${htmlRows}</table></body></html>`;
      if (format === 'print') {
        await Print.printAsync({ html });
      } else {
        const { uri } = await Print.printToFileAsync({ html });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri);
        } else {
          Alert.alert('PDF Saved', `Saved to ${uri}`);
        }
      }
    } catch (err) {
      Alert.alert('Export Error', err.message || 'Failed to export records');
    }
  };

  const filteredVariables = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return variablesData.filter((item) => {
      return (
        (item.leave_type && item.leave_type.toLowerCase().includes(q)) ||
        (item.short_name && item.short_name.toLowerCase().includes(q)) ||
        (item.name && item.name.toLowerCase().includes(q)) ||
        (item.type && item.type.toLowerCase().includes(q))
      );
    });
  }, [variablesData, searchQuery]);

  const totalVarRecords = filteredVariables.length;
  const totalVarPages = Math.ceil(totalVarRecords / varPageSize) || 1;
  const paginatedVariables = useMemo(() => {
    const start = (varPage - 1) * varPageSize;
    return filteredVariables.slice(start, start + varPageSize);
  }, [filteredVariables, varPage, varPageSize]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar style="light" backgroundColor="#1E1B4B" translucent={false} />
      {/* Top App Header */}
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.iconButton}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>Customize Setting</Text>
          <Text style={styles.headerSubtitle}>VCSG UUHF Enterprise Portal</Text>
        </View>
        <TouchableOpacity
          onPress={loadData}
          style={styles.iconButton}
          activeOpacity={0.7}
        >
          <Ionicons name="refresh" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Main Switcher Tabs (4 items) */}
      <View style={styles.tabsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tabButton, isActive && styles.tabButtonActive]}
                onPress={() => setActiveTab(tab.id)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={tab.icon}
                  size={16}
                  color={isActive ? '#FFFFFF' : '#6B7280'}
                  style={{ marginRight: 6 }}
                />
                <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Tab Content */}
      <ScrollView
        style={styles.contentScroll}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews={Platform.OS === 'android'}
      >
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#4F46E5" />
            <Text style={styles.loadingText}>Loading configuration...</Text>
          </View>
        ) : (
          <>
            {/* TAB 1: GENERAL SETTINGS */}
            {activeTab === 'general' && (
              <View style={styles.sectionCard}>
                {/* Hero Header Banner */}
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="settings" size={24} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>General Setting</Text>
                    <Text style={styles.bannerSubtitle}>Manage and view details for General Setting</Text>
                  </View>
                </View>

                <Text style={styles.mandatoryNotice}>
                  The field labels marked with * are required input fields.
                </Text>

                {/* Form Fields */}
                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    Site Title <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={styles.input}
                    value={generalForm.site_title}
                    onChangeText={(txt) => setGeneralForm({ ...generalForm, site_title: txt })}
                    placeholder="Enter site title"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>Site Logo</Text>
                  <View style={styles.filePickerRow}>
                    <TouchableOpacity
                      style={styles.chooseFileBtn}
                      onPress={handlePickLogo}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="cloud-upload-outline" size={16} color="#374151" style={{ marginRight: 6 }} />
                      <Text style={styles.chooseFileText}>Choose file</Text>
                    </TouchableOpacity>
                    <Text style={styles.fileNameText} numberOfLines={1}>
                      {generalForm.site_logo || 'No file chosen'}
                    </Text>
                  </View>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>Time Zone</Text>
                  <TouchableOpacity
                    style={styles.selectBox}
                    onPress={() =>
                      openPicker(
                        'Select Time Zone',
                        [
                          'UTC/GMT +05:30 - Asia/Kolkata',
                          'UTC/GMT +00:00 - UTC',
                          'UTC/GMT +04:00 - Asia/Dubai',
                          'UTC/GMT +05:45 - Asia/Kathmandu',
                        ],
                        generalForm.time_zone,
                        (val) => setGeneralForm({ ...generalForm, time_zone: val })
                      )
                    }
                  >
                    <Text style={styles.selectValueText}>{generalForm.time_zone}</Text>
                    <Ionicons name="chevron-down" size={16} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    Date Format <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TouchableOpacity
                    style={styles.selectBox}
                    onPress={() =>
                      openPicker(
                        'Select Date Format',
                        [
                          'dd-mm-yyyy(23-05-2020)',
                          'd-m-Y(23-05-2020)',
                          'Y-m-d(2020-05-23)',
                          'm/d/Y(05/23/2020)',
                        ],
                        generalForm.date_format,
                        (val) => setGeneralForm({ ...generalForm, date_format: val })
                      )
                    }
                  >
                    <Text style={styles.selectValueText}>{generalForm.date_format}</Text>
                    <Ionicons name="chevron-down" size={16} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <View style={styles.formRow}>
                  <View style={styles.formCol}>
                    <Text style={styles.fieldLabel}>Currency</Text>
                    <TextInput
                      style={styles.input}
                      value={generalForm.currency}
                      onChangeText={(txt) => setGeneralForm({ ...generalForm, currency: txt })}
                      placeholder="₹"
                      placeholderTextColor="#9CA3AF"
                    />
                  </View>
                  <View style={styles.formCol}>
                    <Text style={styles.fieldLabel}>Currency Format</Text>
                    <TouchableOpacity
                      style={styles.selectBox}
                      onPress={() =>
                        openPicker(
                          'Currency Format',
                          ['prefix', 'suffix'],
                          generalForm.currency_format,
                          (val) => setGeneralForm({ ...generalForm, currency_format: val })
                        )
                      }
                    >
                      <Text style={styles.selectValueText}>{generalForm.currency_format}</Text>
                      <Ionicons name="chevron-down" size={16} color="#6B7280" />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>Default Payment Bank</Text>
                  <TouchableOpacity
                    style={styles.selectBox}
                    onPress={() =>
                      openPicker(
                        'Default Payment Bank',
                        [
                          'State Bank of India (Main Campus)',
                          'Punjab National Bank (Bharsar)',
                          'Union Bank of India (Treasury)',
                        ],
                        generalForm.default_payment_bank,
                        (val) => setGeneralForm({ ...generalForm, default_payment_bank: val })
                      )
                    }
                  >
                    <Text style={styles.selectValueText}>{generalForm.default_payment_bank}</Text>
                    <Ionicons name="chevron-down" size={16} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>Attendance Device Date Format</Text>
                  <TouchableOpacity
                    style={styles.selectBox}
                    onPress={() =>
                      openPicker(
                        'Attendance Device Date Format',
                        ['d/m/Y', 'm/d/Y', 'Y-m-d', 'd-m-Y'],
                        generalForm.attendance_device_date_format,
                        (val) =>
                          setGeneralForm({ ...generalForm, attendance_device_date_format: val })
                      )
                    }
                  >
                    <Text style={styles.selectValueText}>
                      {generalForm.attendance_device_date_format}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>Enable Clock-In / Clock-Out</Text>
                  <Switch
                    value={Boolean(generalForm.enable_clockin_clockout)}
                    onValueChange={(v) =>
                      setGeneralForm({ ...generalForm, enable_clockin_clockout: v })
                    }
                    trackColor={{ false: '#CBD5E1', true: '#4F46E5' }}
                  />
                </View>

                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>Enable Early Clock-In</Text>
                  <Switch
                    value={Boolean(generalForm.enable_early_clockin)}
                    onValueChange={(v) =>
                      setGeneralForm({ ...generalForm, enable_early_clockin: v })
                    }
                    trackColor={{ false: '#CBD5E1', true: '#4F46E5' }}
                  />
                </View>

                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>RTL Layout</Text>
                  <Switch
                    value={Boolean(generalForm.rtl_layout)}
                    onValueChange={(v) => setGeneralForm({ ...generalForm, rtl_layout: v })}
                    trackColor={{ false: '#CBD5E1', true: '#4F46E5' }}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>Footer</Text>
                  <TextInput
                    style={styles.input}
                    value={generalForm.footer}
                    onChangeText={(txt) => setGeneralForm({ ...generalForm, footer: txt })}
                    placeholder="Enter footer text"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>Footer Link</Text>
                  <TextInput
                    style={styles.input}
                    value={generalForm.footer_link}
                    onChangeText={(txt) => setGeneralForm({ ...generalForm, footer_link: txt })}
                    placeholder="Enter footer link URL"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>

                <TouchableOpacity
                  style={[styles.submitButton, saving && styles.buttonDisabled]}
                  onPress={handleSaveGeneral}
                  disabled={saving}
                  activeOpacity={0.85}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitButtonText}>Submit</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* TAB 2: MAIL SETTINGS */}
            {activeTab === 'mail' && (
              <View style={styles.sectionCard}>
                {/* Hero Header Banner */}
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="mail" size={24} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Mail Setting</Text>
                    <Text style={styles.bannerSubtitle}>Manage and view details for Mail Setting</Text>
                  </View>
                </View>

                <Text style={styles.mandatoryNotice}>
                  The field labels marked with * are required input fields.
                </Text>

                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    Mail Host <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={styles.input}
                    value={mailForm.mail_host}
                    onChangeText={(txt) => setMailForm({ ...mailForm, mail_host: txt })}
                    placeholder="mail.vcsguuhf.ac.in"
                    placeholderTextColor="#9CA3AF"
                    autoCapitalize="none"
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    Mail Port <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={styles.input}
                    value={mailForm.mail_port}
                    onChangeText={(txt) => setMailForm({ ...mailForm, mail_port: txt })}
                    placeholder="465"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="numeric"
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    Mail Address <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={styles.input}
                    value={mailForm.mail_address}
                    onChangeText={(txt) => setMailForm({ ...mailForm, mail_address: txt })}
                    placeholder="no-reply@vcsguuhf.ac.in"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    Password <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={styles.input}
                    value={mailForm.mail_password}
                    onChangeText={(txt) => setMailForm({ ...mailForm, mail_password: txt })}
                    placeholder="Enter password"
                    placeholderTextColor="#9CA3AF"
                    secureTextEntry
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    Mail From Name <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={styles.input}
                    value={mailForm.mail_from_name}
                    onChangeText={(txt) => setMailForm({ ...mailForm, mail_from_name: txt })}
                    placeholder="UUHF HRMS"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>
                    Encryption <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TouchableOpacity
                    style={styles.selectBox}
                    onPress={() =>
                      openPicker(
                        'Mail Encryption',
                        ['ssl', 'tls', 'none'],
                        mailForm.encryption,
                        (val) => setMailForm({ ...mailForm, encryption: val })
                      )
                    }
                  >
                    <Text style={styles.selectValueText}>{mailForm.encryption.toUpperCase()}</Text>
                    <Ionicons name="chevron-down" size={16} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[styles.submitButton, saving && styles.buttonDisabled]}
                  onPress={handleSaveMail}
                  disabled={saving}
                  activeOpacity={0.85}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitButtonText}>Submit</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* TAB 3: QUALIFICATION (Screenshot 3) */}
            {activeTab === 'qualification' && (
              <View style={styles.sectionCard}>
                {/* Horizontal Navigation Header like Screenshot 3 */}
                <View style={styles.qualificationNavRow}>
                  <TouchableOpacity
                    style={styles.navArrowCircle}
                    activeOpacity={0.7}
                    onPress={() => setActiveTab('mail')}
                  >
                    <Ionicons name="chevron-back" size={18} color="#FFFFFF" />
                  </TouchableOpacity>
                  <View style={styles.navActivePill}>
                    <Text style={styles.navActivePillText}>Qualification</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.navArrowCircle}
                    activeOpacity={0.7}
                    onPress={() => setActiveTab('variables')}
                  >
                    <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                {/* Sub Tab Switcher matching Laravel Qualification Settings */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginBottom: 12 }}
                  contentContainerStyle={{ gap: 8 }}
                >
                  {[
                    { id: 'education_level', label: 'Education Level' },
                    { id: 'specialization', label: 'Specialization' },
                    { id: 'language', label: 'Language' },
                    { id: 'skill', label: 'General Skill' },
                  ].map((qTab) => (
                    <TouchableOpacity
                      key={qTab.id}
                      style={[
                        styles.qualSubTabBtn,
                        { flex: undefined, paddingHorizontal: 14 },
                        qualSubTab === qTab.id && styles.qualSubTabBtnActive,
                      ]}
                      onPress={() => {
                        setQualSubTab(qTab.id);
                        setEditingQualItem(null);
                        setNewQualItem('');
                      }}
                    >
                      <Text
                        style={[
                          styles.qualSubTabText,
                          qualSubTab === qTab.id && styles.qualSubTabTextActive,
                        ]}
                      >
                        {qTab.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                {/* Add / Edit Form Banner */}
                <View style={styles.formHeaderPurple}>
                  <Text style={styles.formHeaderPurpleText}>
                    {editingQualItem ? `Edit ${activeQualLabel}` : `Add ${activeQualLabel}`}
                  </Text>
                </View>

                <View style={styles.qualInputRow}>
                  <TextInput
                    style={styles.qualInput}
                    placeholder={activeQualLabel}
                    placeholderTextColor="#9CA3AF"
                    value={newQualItem}
                    onChangeText={setNewQualItem}
                  />
                  <TouchableOpacity
                    style={[styles.navySaveBtn, saving && styles.buttonDisabled]}
                    onPress={handleSaveQualItem}
                    disabled={saving}
                    activeOpacity={0.85}
                  >
                    {saving ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.navySaveBtnText}>
                        {editingQualItem ? 'Update' : 'Save'}
                      </Text>
                    )}
                  </TouchableOpacity>
                  {editingQualItem && (
                    <TouchableOpacity
                      style={[styles.navySaveBtn, { backgroundColor: '#6B7280' }]}
                      onPress={() => {
                        setEditingQualItem(null);
                        setNewQualItem('');
                      }}
                    >
                      <Text style={styles.navySaveBtnText}>Cancel</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* Table Header */}
                <View style={styles.purpleTableHeader}>
                  <Text style={[styles.purpleTableHeaderText, { flex: 1 }]}>
                    {activeQualLabel}
                  </Text>
                  <Text style={[styles.purpleTableHeaderText, { width: 60, textAlign: 'right' }]}>action</Text>
                </View>

                {/* Table Rows */}
                {activeQualList.length === 0 ? (
                  <View style={styles.emptyTableBox}>
                    <Text style={styles.emptyTableText}>No records found.</Text>
                  </View>
                ) : (
                  activeQualList.map((item, idx) => (
                    <View key={item.id || idx} style={styles.tableRow}>
                      <Text style={styles.tableCellName} numberOfLines={2}>
                        {item.name}
                      </Text>
                      <View style={styles.tableActionGroup}>
                        <TouchableOpacity
                          style={styles.tableActionBtn}
                          onPress={() => {
                            setEditingQualItem(item);
                            setNewQualItem(item.name || '');
                          }}
                        >
                          <Ionicons name="pencil" size={16} color="#4F46E5" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.tableActionBtn}
                          onPress={() => handleDeleteQualItem(item)}
                        >
                          <Ionicons name="trash" size={16} color="#EF4444" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                )}
              </View>
            )}

            {/* TAB 4: VARIABLE TYPE (Screenshot 4) */}
            {activeTab === 'variables' && (
              <View style={styles.sectionCard}>
                {/* Hero Header Banner */}
                <View style={styles.heroBanner}>
                  <View style={styles.bannerIconBox}>
                    <Ionicons name="options" size={24} color="#4F46E5" />
                  </View>
                  <View style={styles.bannerTextWrap}>
                    <Text style={styles.bannerTitle}>Variable Type Settings</Text>
                    <Text style={styles.bannerSubtitle}>
                      Manage leave types, warning types, termination types, nature of employment, document types, and house types
                    </Text>
                  </View>
                </View>

                {/* Horizontal Variable Types Switcher Carousel */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.varSubTabsScroll}
                >
                  {VARIABLE_SUBTABS.map((subTab) => {
                    const isSelected = activeVarSubTab === subTab.id;
                    return (
                      <TouchableOpacity
                        key={subTab.id}
                        style={[
                          styles.varSubTabBtn,
                          isSelected && styles.varSubTabBtnActive,
                        ]}
                        onPress={() => {
                          setActiveVarSubTab(subTab.id);
                          setEditingVarId(null);
                          setSimpleVarName('');
                          setSimpleVarExtra('');
                        }}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name={subTab.icon}
                          size={14}
                          color={isSelected ? '#FFFFFF' : '#4B5563'}
                          style={{ marginRight: 5 }}
                        />
                        <Text
                          style={[
                            styles.varSubTabText,
                            isSelected && styles.varSubTabTextActive,
                          ]}
                        >
                          {subTab.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {/* Leave Type Form (Screenshot 4) */}
                {activeVarSubTab === 'leave_type' && (
                  <View style={styles.leaveFormCard}>
                    <View style={styles.leaveFormHeader}>
                      <Ionicons name="calendar-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                      <Text style={styles.leaveFormHeaderText}>Leave Type</Text>
                    </View>

                    <View style={styles.leaveFormBody}>
                      <View style={styles.formRow}>
                        <View style={styles.formCol}>
                          <Text style={styles.fieldLabel}>
                            Leave Type <Text style={styles.requiredStar}>*</Text>
                          </Text>
                          <TextInput
                            style={styles.input}
                            placeholder="Leave Type *"
                            placeholderTextColor="#9CA3AF"
                            value={leaveForm.leave_type}
                            onChangeText={(t) => setLeaveForm({ ...leaveForm, leave_type: t })}
                          />
                        </View>
                        <View style={styles.formCol}>
                          <Text style={styles.fieldLabel}>
                            Short Name <Text style={styles.requiredStar}>*</Text>
                          </Text>
                          <TextInput
                            style={styles.input}
                            placeholder="Short Name *"
                            placeholderTextColor="#9CA3AF"
                            value={leaveForm.short_name}
                            onChangeText={(t) => setLeaveForm({ ...leaveForm, short_name: t })}
                          />
                        </View>
                      </View>

                      <View style={styles.formRow}>
                        <View style={styles.formCol}>
                          <Text style={styles.fieldLabel}>Employee Category *</Text>
                          <TouchableOpacity
                            style={styles.selectBox}
                            onPress={() =>
                              openPicker(
                                'Employee Category',
                                ['Teaching', 'Non-Teaching', 'All Categories'],
                                leaveForm.employee_category,
                                (val) => setLeaveForm({ ...leaveForm, employee_category: val })
                              )
                            }
                          >
                            <Text style={styles.selectValueText}>{leaveForm.employee_category}</Text>
                            <Ionicons name="chevron-down" size={14} color="#6B7280" />
                          </TouchableOpacity>
                        </View>
                        <View style={styles.formCol}>
                          <Text style={styles.fieldLabel}>Gender *</Text>
                          <TouchableOpacity
                            style={styles.selectBox}
                            onPress={() =>
                              openPicker(
                                'Gender',
                                ['All', 'Male', 'Female'],
                                leaveForm.gender,
                                (val) => setLeaveForm({ ...leaveForm, gender: val })
                              )
                            }
                          >
                            <Text style={styles.selectValueText}>{leaveForm.gender}</Text>
                            <Ionicons name="chevron-down" size={14} color="#6B7280" />
                          </TouchableOpacity>
                        </View>
                      </View>

                      <View style={styles.formRow}>
                        <View style={styles.formCol}>
                          <Text style={styles.fieldLabel}>Days</Text>
                          <TextInput
                            style={styles.input}
                            placeholder="Days"
                            placeholderTextColor="#9CA3AF"
                            value={leaveForm.days}
                            onChangeText={(t) => setLeaveForm({ ...leaveForm, days: t })}
                            keyboardType="numeric"
                          />
                        </View>
                        <View style={styles.formCol}>
                          <Text style={styles.fieldLabel}>Leaves *</Text>
                          <TouchableOpacity
                            style={styles.selectBox}
                            onPress={() =>
                              openPicker(
                                'Leave Period',
                                ['Yearly', 'Monthly', 'Specific Term'],
                                leaveForm.leaves,
                                (val) => setLeaveForm({ ...leaveForm, leaves: val })
                              )
                            }
                          >
                            <Text style={styles.selectValueText}>{leaveForm.leaves}</Text>
                            <Ionicons name="chevron-down" size={14} color="#6B7280" />
                          </TouchableOpacity>
                        </View>
                      </View>

                      <View style={styles.formRow}>
                        <View style={styles.formCol}>
                          <Text style={styles.fieldLabel}>Paid *</Text>
                          <TouchableOpacity
                            style={styles.selectBox}
                            onPress={() =>
                              openPicker('Paid Leave', ['Yes', 'No'], leaveForm.paid, (val) =>
                                setLeaveForm({ ...leaveForm, paid: val })
                              )
                            }
                          >
                            <Text style={styles.selectValueText}>{leaveForm.paid}</Text>
                            <Ionicons name="chevron-down" size={14} color="#6B7280" />
                          </TouchableOpacity>
                        </View>
                        <View style={styles.formCol}>
                          <Text style={styles.fieldLabel}>Holiday Deduction *</Text>
                          <TouchableOpacity
                            style={styles.selectBox}
                            onPress={() =>
                              openPicker(
                                'Holiday Deduction',
                                ['Yes', 'No'],
                                leaveForm.holiday_deduction,
                                (val) => setLeaveForm({ ...leaveForm, holiday_deduction: val })
                              )
                            }
                          >
                            <Text style={styles.selectValueText}>{leaveForm.holiday_deduction}</Text>
                            <Ionicons name="chevron-down" size={14} color="#6B7280" />
                          </TouchableOpacity>
                        </View>
                      </View>

                      <View style={styles.formRow}>
                        <View style={styles.formCol}>
                          <Text style={styles.fieldLabel}>Weekoff Deduction *</Text>
                          <TouchableOpacity
                            style={styles.selectBox}
                            onPress={() =>
                              openPicker(
                                'Weekoff Deduction',
                                ['Yes', 'No'],
                                leaveForm.weekoff_deduction,
                                (val) => setLeaveForm({ ...leaveForm, weekoff_deduction: val })
                              )
                            }
                          >
                            <Text style={styles.selectValueText}>{leaveForm.weekoff_deduction}</Text>
                            <Ionicons name="chevron-down" size={14} color="#6B7280" />
                          </TouchableOpacity>
                        </View>
                        <View style={styles.formCol}>
                          <Text style={styles.fieldLabel}>Applicable For Pwd *</Text>
                          <TouchableOpacity
                            style={styles.selectBox}
                            onPress={() =>
                              openPicker(
                                'Applicable For PWD',
                                ['Yes', 'No'],
                                leaveForm.applicable_for_pwd,
                                (val) => setLeaveForm({ ...leaveForm, applicable_for_pwd: val })
                              )
                            }
                          >
                            <Text style={styles.selectValueText}>{leaveForm.applicable_for_pwd}</Text>
                            <Ionicons name="chevron-down" size={14} color="#6B7280" />
                          </TouchableOpacity>
                        </View>
                      </View>

                      <View style={styles.formRow}>
                        <View style={styles.formCol}>
                          <Text style={styles.fieldLabel}>Rejoin Required *</Text>
                          <TouchableOpacity
                            style={styles.selectBox}
                            onPress={() =>
                              openPicker(
                                'Rejoin Required',
                                ['Yes', 'No'],
                                leaveForm.rejoin_required,
                                (val) => setLeaveForm({ ...leaveForm, rejoin_required: val })
                              )
                            }
                          >
                            <Text style={styles.selectValueText}>{leaveForm.rejoin_required}</Text>
                            <Ionicons name="chevron-down" size={14} color="#6B7280" />
                          </TouchableOpacity>
                        </View>
                        <View style={styles.formCol}>
                          <Text style={styles.fieldLabel}>Joining Document *</Text>
                          <TouchableOpacity
                            style={styles.selectBox}
                            onPress={() =>
                              openPicker(
                                'Joining Document',
                                ['Yes', 'No'],
                                leaveForm.joining_document,
                                (val) => setLeaveForm({ ...leaveForm, joining_document: val })
                              )
                            }
                          >
                            <Text style={styles.selectValueText}>{leaveForm.joining_document}</Text>
                            <Ionicons name="chevron-down" size={14} color="#6B7280" />
                          </TouchableOpacity>
                        </View>
                      </View>

                      <View style={styles.leaveActionRow}>
                        <TouchableOpacity
                          style={[styles.purpleSaveBtn, saving && styles.buttonDisabled]}
                          onPress={handleSaveLeaveType}
                          disabled={saving}
                          activeOpacity={0.85}
                        >
                          {saving ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                          ) : (
                            <Text style={styles.purpleSaveBtnText}>
                              {editingVarId ? 'Update' : 'Save'}
                            </Text>
                          )}
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.resetBtn}
                          onPress={resetLeaveForm}
                          activeOpacity={0.85}
                        >
                          <Text style={styles.resetBtnText}>Reset</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                )}

                {/* Form for Non-Leave Variable SubTabs */}
                {activeVarSubTab !== 'leave_type' && (
                  <View style={styles.leaveFormCard}>
                    <View style={styles.leaveFormHeader}>
                      <Ionicons name="options-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                      <Text style={styles.leaveFormHeaderText}>
                        {editingVarId ? 'Edit ' : 'Add '}
                        {VARIABLE_SUBTABS.find((t) => t.id === activeVarSubTab)?.label || 'Variable'}
                      </Text>
                    </View>
                    <View style={styles.leaveFormBody}>
                      <View style={styles.formGroup}>
                        <Text style={styles.fieldLabel}>
                          Title / Name <Text style={styles.requiredStar}>*</Text>
                        </Text>
                        <TextInput
                          style={styles.input}
                          placeholder="Enter title"
                          placeholderTextColor="#9CA3AF"
                          value={simpleVarName}
                          onChangeText={setSimpleVarName}
                        />
                      </View>
                      <View style={styles.formGroup}>
                        <Text style={styles.fieldLabel}>
                          {activeVarSubTab === 'house_type'
                            ? 'Units / Cost'
                            : activeVarSubTab === 'warning_type'
                              ? 'Severity (Low / Medium / High)'
                              : activeVarSubTab === 'termination_type'
                                ? 'Notice Days'
                                : activeVarSubTab === 'nature_of_employment'
                                  ? 'Code (e.g. REG)'
                                  : 'Required (Yes / No)'}
                        </Text>
                        <TextInput
                          style={styles.input}
                          placeholder="Optional detail"
                          placeholderTextColor="#9CA3AF"
                          value={simpleVarExtra}
                          onChangeText={setSimpleVarExtra}
                        />
                      </View>
                      <View style={styles.leaveActionRow}>
                        <TouchableOpacity
                          style={[styles.purpleSaveBtn, saving && styles.buttonDisabled]}
                          onPress={handleSaveSimpleVariable}
                          disabled={saving}
                        >
                          {saving ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                          ) : (
                            <Text style={styles.purpleSaveBtnText}>
                              {editingVarId ? 'Update' : 'Save'}
                            </Text>
                          )}
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.resetBtn}
                          onPress={() => {
                            setEditingVarId(null);
                            setSimpleVarName('');
                            setSimpleVarExtra('');
                          }}
                        >
                          <Text style={styles.resetBtnText}>Reset</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                )}

                {/* Filter and Export Action Bar (Screenshot 4) */}
                <View style={styles.toolbarCard}>
                  <View style={styles.recordsPerPageBox}>
                    <Text style={styles.toolbarText}>10 records per page</Text>
                  </View>
                  <View style={styles.searchBarBox}>
                    <Ionicons name="search" size={16} color="#9CA3AF" style={{ marginRight: 6 }} />
                    <TextInput
                      style={styles.toolbarSearchInput}
                      placeholder="Search..."
                      placeholderTextColor="#9CA3AF"
                      value={searchQuery}
                      onChangeText={(text) => {
                        setSearchQuery(text);
                        setVarPage(1);
                      }}
                    />
                  </View>
                  <View style={styles.exportPillsRow}>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#EF4444' }]}
                      onPress={() => handleExportVariables('pdf')}
                    >
                      <Ionicons name="document-text-outline" size={12} color="#FFFFFF" style={{ marginRight: 4 }} />
                      <Text style={styles.exportPillText}>PDF</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#10B981' }]}
                      onPress={() => handleExportVariables('csv')}
                    >
                      <Ionicons name="grid-outline" size={12} color="#FFFFFF" style={{ marginRight: 4 }} />
                      <Text style={styles.exportPillText}>CSV</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.exportPill, { backgroundColor: '#0284C7' }]}
                      onPress={() => handleExportVariables('print')}
                    >
                      <Ionicons name="print-outline" size={12} color="#FFFFFF" style={{ marginRight: 4 }} />
                      <Text style={styles.exportPillText}>Print</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Records Card View (Mobile-Optimized Cards) */}
                <View style={styles.varCardsContainer}>
                  {filteredVariables.length === 0 ? (
                    <View style={styles.varEmptyCard}>
                      <Ionicons name="documents-outline" size={36} color="#9CA3AF" />
                      <Text style={styles.emptyTableText}>No variable records found.</Text>
                    </View>
                  ) : (
                    paginatedVariables.map((row, index) => {
                      const serial = (varPage - 1) * varPageSize + index + 1;
                      return (
                        <View key={row.id || index} style={styles.variableCard}>
                          {/* Header: Title, Badges & Action Buttons */}
                          <View style={styles.varCardHeader}>
                            <View style={styles.varCardHeaderLeft}>
                              <View style={styles.varSerialBadge}>
                                <Text style={styles.varSerialBadgeText}>#{serial}</Text>
                              </View>
                            <View style={styles.varTitleContainer}>
                              <Text style={styles.varCardTitle}>
                                {row.leave_type || row.name || row.type || 'Variable Item'}
                              </Text>
                              {activeVarSubTab === 'leave_type' && (
                                <View style={styles.varBadgesRow}>
                                  <View style={styles.varShortNamePill}>
                                    <Text style={styles.varShortNamePillText}>{row.short_name || 'CL'}</Text>
                                  </View>
                                  <View style={styles.varCategoryPill}>
                                    <Text style={styles.varCategoryPillText}>{row.employee_category || 'Teaching'}</Text>
                                  </View>
                                  <View style={styles.varGenderPill}>
                                    <Text style={styles.varGenderPillText}>Gender: {row.gender || 'All'}</Text>
                                  </View>
                                </View>
                              )}
                            </View>
                          </View>

                          <View style={styles.varCardActions}>
                            <TouchableOpacity
                              style={styles.cardActionCircle}
                              onPress={() => {
                                setEditingVarId(row.id);
                                if (activeVarSubTab === 'leave_type') {
                                  setLeaveForm({
                                    leave_type: row.leave_type || '',
                                    short_name: row.short_name || '',
                                    employee_category: row.employee_category || 'Teaching',
                                    gender: row.gender || 'All',
                                    days: String(row.days || '14'),
                                    leaves: row.leaves || 'Yearly',
                                    paid: row.paid || 'No',
                                    holiday_deduction: row.holiday_deduction || 'Yes',
                                    weekoff_deduction: row.weekoff_deduction || 'Yes',
                                    applicable_for_pwd: row.applicable_for_pwd || 'No',
                                    rejoin_required: row.rejoin_required || 'Yes',
                                    joining_document: row.joining_document || 'No',
                                  });
                                } else {
                                  setSimpleVarName(row.name || row.type || '');
                                  setSimpleVarExtra(
                                    String(
                                      row.severity ??
                                        row.notice_days ??
                                        row.code ??
                                        row.units ??
                                        (row.required === false ? 'No' : row.required ? 'Yes' : '')
                                    )
                                  );
                                }
                              }}
                            >
                              <Ionicons name="pencil" size={15} color="#4F46E5" />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[styles.cardActionCircle, { backgroundColor: '#FEE2E2' }]}
                              onPress={() =>
                                Alert.alert(
                                  'Delete Record',
                                  `Are you sure you want to delete ${row.leave_type || row.name || row.type || 'this record'}?`,
                                  [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                      text: 'Delete',
                                      style: 'destructive',
                                      onPress: async () => {
                                        await customizeSettingService.deleteVariableItem(
                                          activeVarSubTab,
                                          row.id
                                        );
                                        setVariablesData((prev) =>
                                          prev.filter((item) => item.id !== row.id)
                                        );
                                      },
                                    },
                                  ]
                                )
                              }
                            >
                              <Ionicons name="trash-outline" size={15} color="#EF4444" />
                            </TouchableOpacity>
                          </View>
                        </View>

                        {/* Divider */}
                        <View style={styles.varCardDivider} />

                        {/* Details Grid */}
                        {activeVarSubTab === 'leave_type' ? (
                        <View style={styles.varCardGrid}>
                          <View style={styles.varGridCol}>
                            <Text style={styles.varGridLabel}>Days / Period</Text>
                            <Text style={styles.varGridValue}>
                              {row.days || '14'} Days ({row.leaves || 'Yearly'})
                            </Text>
                          </View>

                          <View style={styles.varGridCol}>
                            <Text style={styles.varGridLabel}>Paid Leave</Text>
                            <View
                              style={[
                                styles.statusBadge,
                                (row.paid || 'No').toLowerCase() === 'yes'
                                  ? styles.statusBadgeSuccess
                                  : styles.statusBadgeNeutral,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.statusBadgeText,
                                  (row.paid || 'No').toLowerCase() === 'yes'
                                    ? styles.statusBadgeSuccessText
                                    : styles.statusBadgeNeutralText,
                                ]}
                              >
                                {row.paid || 'No'}
                              </Text>
                            </View>
                          </View>

                          <View style={styles.varGridCol}>
                            <Text style={styles.varGridLabel}>Holiday Deduction</Text>
                            <View
                              style={[
                                styles.statusBadge,
                                (row.holiday_deduction || 'Yes').toLowerCase() === 'yes'
                                  ? styles.statusBadgeInfo
                                  : styles.statusBadgeNeutral,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.statusBadgeText,
                                  (row.holiday_deduction || 'Yes').toLowerCase() === 'yes'
                                    ? styles.statusBadgeInfoText
                                    : styles.statusBadgeNeutralText,
                                ]}
                              >
                                {row.holiday_deduction || 'Yes'}
                              </Text>
                            </View>
                          </View>

                          <View style={styles.varGridCol}>
                            <Text style={styles.varGridLabel}>Weekoff Deduction</Text>
                            <View
                              style={[
                                styles.statusBadge,
                                (row.weekoff_deduction || 'Yes').toLowerCase() === 'yes'
                                  ? styles.statusBadgeInfo
                                  : styles.statusBadgeNeutral,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.statusBadgeText,
                                  (row.weekoff_deduction || 'Yes').toLowerCase() === 'yes'
                                    ? styles.statusBadgeInfoText
                                    : styles.statusBadgeNeutralText,
                                ]}
                              >
                                {row.weekoff_deduction || 'Yes'}
                              </Text>
                            </View>
                          </View>

                          <View style={styles.varGridCol}>
                            <Text style={styles.varGridLabel}>Applicable For PWD</Text>
                            <Text style={styles.varGridValue}>
                              {row.applicable_for_pwd || 'No'}
                            </Text>
                          </View>

                          <View style={styles.varGridCol}>
                            <Text style={styles.varGridLabel}>Rejoin Required</Text>
                            <Text style={styles.varGridValue}>
                              {row.rejoin_required || 'Yes'}
                            </Text>
                          </View>

                          <View style={styles.varGridCol}>
                            <Text style={styles.varGridLabel}>Joining Document</Text>
                            <Text style={styles.varGridValue}>
                              {row.joining_document || 'No'}
                            </Text>
                          </View>
                        </View>
                        ) : (
                          <View style={styles.varCardGrid}>
                            <View style={styles.varGridCol}>
                              <Text style={styles.varGridLabel}>Type</Text>
                              <Text style={styles.varGridValue}>
                                {activeVarSubTab.replace(/_/g, ' ').toUpperCase()}
                              </Text>
                            </View>
                            <View style={styles.varGridCol}>
                              <Text style={styles.varGridLabel}>Details</Text>
                              <Text style={styles.varGridValue}>
                                {row.severity ||
                                  (row.notice_days !== undefined ? `${row.notice_days} Days Notice` : null) ||
                                  row.code ||
                                  (row.units !== undefined ? `${row.units} Units` : null) ||
                                  (row.required !== undefined ? (row.required ? 'Required' : 'Optional') : 'Active')}
                              </Text>
                            </View>
                          </View>
                        )}
                      </View>
                    );
                  })
                )}
                </View>

                {totalVarRecords > 0 && (
                  <PaginationBar
                    currentPage={varPage}
                    totalPages={totalVarPages}
                    totalRecords={totalVarRecords}
                    pageSize={varPageSize}
                    onPageChange={(page) => setVarPage(page)}
                    onPageSizeChange={(size) => {
                      setVarPageSize(size);
                      setVarPage(1);
                    }}
                  />
                )}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Shared Picker Modal */}
      <Modal
        visible={pickerModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerModal((p) => ({ ...p, visible: false }))}
      >
        <View style={styles.pickerOverlay}>
          <View style={styles.pickerCard}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>{pickerModal.title}</Text>
              <TouchableOpacity onPress={() => setPickerModal((p) => ({ ...p, visible: false }))}>
                <Ionicons name="close" size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 280 }}>
              {pickerModal.options.map((opt) => {
                const selected = pickerModal.selectedValue === opt;
                return (
                  <TouchableOpacity
                    key={opt}
                    style={[styles.pickerOption, selected && styles.pickerOptionActive]}
                    onPress={() => {
                      pickerModal.onSelect?.(opt);
                      setPickerModal((p) => ({ ...p, visible: false }));
                    }}
                  >
                    <Text style={[styles.pickerOptionText, selected && styles.pickerOptionTextActive]}>
                      {opt}
                    </Text>
                    {selected && <Ionicons name="checkmark" size={18} color="#4F46E5" />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1B4B',
  },
  topBar: {
    backgroundColor: '#1E1B4B',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
  },
  iconButton: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  headerTitleWrap: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  headerSubtitle: {
    color: '#C7D2FE',
    fontSize: 11,
    marginTop: 1,
  },
  tabsContainer: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tabsScroll: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
  },
  tabButtonActive: {
    backgroundColor: '#4F46E5',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4B5563',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  contentScroll: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  contentContainer: {
    padding: 14,
    paddingBottom: 40,
  },
  loadingBox: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
  },
  heroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  bannerIconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  bannerTextWrap: {
    flex: 1,
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  bannerSubtitle: {
    color: '#C7D2FE',
    fontSize: 12,
    marginTop: 2,
  },
  mandatoryNotice: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
    marginBottom: 14,
  },
  formGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  requiredStar: {
    color: '#EF4444',
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
  },
  filePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
    padding: 6,
  },
  chooseFileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E5E7EB',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    marginRight: 10,
  },
  chooseFileText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  fileNameText: {
    flex: 1,
    fontSize: 12,
    color: '#6B7280',
  },
  selectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  selectValueText: {
    fontSize: 14,
    color: '#111827',
  },
  submitButton: {
    backgroundColor: '#4F46E5',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
    elevation: 2,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    textTransform: 'lowercase',
  },
  buttonDisabled: {
    opacity: 0.6,
  },

  // Qualification View Styles
  qualificationNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
    marginBottom: 16,
  },
  navArrowCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navActivePill: {
    backgroundColor: '#4F46E5',
    paddingVertical: 6,
    paddingHorizontal: 18,
    borderRadius: 8,
  },
  navActivePillText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  qualSubTabContainer: {
    flexDirection: 'row',
    backgroundColor: '#EEF2FF',
    borderRadius: 8,
    padding: 4,
    marginBottom: 16,
    width: '100%',
  },
  qualSubTabBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
  },
  qualSubTabBtnActive: {
    backgroundColor: '#4F46E5',
  },
  qualSubTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4338CA',
    textAlign: 'center',
  },
  qualSubTabTextActive: {
    color: '#FFFFFF',
  },
  formHeaderPurple: {
    backgroundColor: '#4F46E5',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    marginBottom: 12,
  },
  formHeaderPurpleText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  qualInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    width: '100%',
  },
  qualInput: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#111827',
    marginRight: 8,
  },
  navySaveBtn: {
    backgroundColor: '#1E1B4B',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  navySaveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  purpleTableHeader: {
    backgroundColor: '#1E1B4B',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 6,
    width: '100%',
  },
  purpleTableHeaderText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'lowercase',
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
    width: '100%',
  },
  tableCellName: {
    flex: 1,
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '500',
    marginRight: 10,
    flexWrap: 'wrap',
  },
  tableActionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 0,
  },
  tableActionBtn: {
    padding: 4,
  },
  emptyTableBox: {
    padding: 24,
    alignItems: 'center',
  },
  emptyTableText: {
    color: '#9CA3AF',
    fontSize: 13,
  },

  // Variable Types Styles
  varSubTabsScroll: {
    gap: 8,
    marginBottom: 16,
  },
  varSubTabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  varSubTabBtnActive: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  varSubTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  varSubTabTextActive: {
    color: '#FFFFFF',
  },
  leaveFormCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 16,
  },
  leaveFormHeader: {
    backgroundColor: '#4F46E5',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  leaveFormHeaderText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  leaveFormBody: {
    padding: 14,
  },
  formRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  formCol: {
    flex: 1,
  },
  leaveActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  purpleSaveBtn: {
    backgroundColor: '#4F46E5',
    paddingVertical: 9,
    paddingHorizontal: 22,
    borderRadius: 6,
  },
  purpleSaveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  resetBtn: {
    backgroundColor: '#E5E7EB',
    paddingVertical: 9,
    paddingHorizontal: 20,
    borderRadius: 6,
  },
  resetBtnText: {
    color: '#374151',
    fontSize: 14,
    fontWeight: '600',
  },
  toolbarCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 8,
  },
  recordsPerPageBox: {
    paddingVertical: 4,
  },
  toolbarText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  searchBarBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  toolbarSearchInput: {
    flex: 1,
    fontSize: 13,
    color: '#111827',
  },
  exportPillsRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  exportPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  exportPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  // Variable Types Card View Styles
  varCardsContainer: {
    gap: 12,
    marginTop: 4,
  },
  varEmptyCard: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  variableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
  },
  varCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  varCardHeaderLeft: {
    flexDirection: 'row',
    flex: 1,
    marginRight: 8,
  },
  varSerialBadge: {
    backgroundColor: '#1E1B4B',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    marginRight: 8,
    alignSelf: 'flex-start',
  },
  varSerialBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  varTitleContainer: {
    flex: 1,
  },
  varCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E1B4B',
    marginBottom: 4,
  },
  varBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  varShortNamePill: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  varShortNamePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4338CA',
  },
  varCategoryPill: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  varCategoryPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#2563EB',
  },
  varGenderPill: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  varGenderPillText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#4B5563',
  },
  varCardActions: {
    flexDirection: 'row',
    gap: 8,
  },
  cardActionCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  varCardDivider: {
    height: 1,
    backgroundColor: '#F8FAFC',
    marginVertical: 10,
  },
  varCardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 10,
  },
  varGridCol: {
    width: '50%',
    paddingRight: 8,
  },
  varGridLabel: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
    marginBottom: 3,
  },
  varGridValue: {
    fontSize: 13,
    color: '#1F2937',
    fontWeight: '600',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusBadgeSuccess: {
    backgroundColor: '#D1FAE5',
  },
  statusBadgeSuccessText: {
    color: '#065F46',
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadgeInfo: {
    backgroundColor: '#DBEAFE',
  },
  statusBadgeInfoText: {
    color: '#1E40AF',
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadgeNeutral: {
    backgroundColor: '#F8FAFC',
  },
  statusBadgeNeutralText: {
    color: '#4B5563',
    fontSize: 11,
    fontWeight: '600',
  },
  tableActionIconBtn: {
    padding: 4,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
    marginBottom: 8,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  pickerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    marginBottom: 8,
  },
  pickerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  pickerOptionActive: {
    backgroundColor: '#EEF2FF',
  },
  pickerOptionText: {
    fontSize: 14,
    color: '#374151',
  },
  pickerOptionTextActive: {
    fontWeight: '700',
    color: '#4F46E5',
  },
});
