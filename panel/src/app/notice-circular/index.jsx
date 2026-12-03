import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { enterpriseModulesService } from '../../services/enterpriseModulesService';
import { authService } from '../../services/authService';
import { exportListToCSV } from '../../utils/csvGenerator';
import PaginationBar from '../../components/PaginationBar';

// Colleges list from portal
const COLLEGES_LIST = [
  'Select Institute/College/University',
  'College of Forestry',
  'College of Hill Agriculture',
  'Institute of Medicinal and Aromatic Plant',
  'Institute of Food Science and Technology',
  'College of Horticulture',
  'VCSG UUHF Bharsar (Main Campus)',
];

// Departments list from portal
const DEPARTMENTS_LIST = [
  'Nothing selected',
  'Basic and Social Sciences',
  'Basic and Social Sciences, Computer Section',
  'Dean Office',
  'Registrar Office',
  'Director Research Office',
  'Director Extension Office',
  'Natural Resource Management',
  'Genetics and Plant Breeding',
  'Vegetable Science',
  'Fruit Science',
];

// Employees list for selection
const EMPLOYEES_OPTIONS = [
  'Er. Saurabh Singh Rawat',
  'Dr. Vipin Kumar',
  'Mr. Arpan R Rao',
  'Dr. Rajesh Kumar prasad',
  'Mr. Vinod Kumar',
  'Dr. Manoj Kumar Riyal',
  'Dr. John Cena',
  'Dr. Sachin Kumar',
  'Prof. Ramesh Sharma',
  'Dr. Ajaya Paliwal',
];

export default function NoticeCircularScreen() {
  const isEmployee = authService.getUser()?.role_id === 2;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tableSearch, setTableSearch] = useState('');
  const [recordsPerPage, setRecordsPerPage] = useState(10);
  const [perPageModalVisible, setPerPageModalVisible] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [toast, setToast] = useState(null);

  // Filter Drawer / Bar toggle
  const [showFilterBar, setShowFilterBar] = useState(false);
  const [filterCollege, setFilterCollege] = useState('');
  const [filterDept, setFilterDept] = useState('');

  // Add Notice Circular Modal
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [addForm, setAddForm] = useState({
    file_name: '',
    identification_number: '',
    external_link: '',
    college_name: 'Select Institute/College/University',
    department_name: 'Nothing selected',
    selected_employees: [],
    description: '',
    document_file: 'No file chosen',
  });

  // Pickers inside Add Modal
  const [pickerModal, setPickerModal] = useState({ visible: false, type: '', title: '' });
  const [pickerSearch, setPickerSearch] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);

    try {
      const params = {};
      if (filterCollege) params.college = filterCollege;
      if (filterDept) params.department = filterDept;

      const res = await enterpriseModulesService.getNotices(params, manual);
      setItems(res.data || []);
    } catch (e) {
      console.warn('Error loading notices:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData(false);
  }, []);

  const handlePickDocument = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*', 'application/msword'],
        copyToCacheDirectory: true,
      });
      if (!res.canceled && res.assets && res.assets.length > 0) {
        setAddForm((p) => ({ ...p, document_file: res.assets[0].name }));
      }
    } catch (e) {
      console.warn('Doc picker error:', e);
    }
  };

  const handleSaveNotice = async () => {
    if (!addForm.file_name.trim()) {
      Alert.alert('Required Field', 'Please enter File Name.');
      return;
    }
    if (
      !addForm.college_name ||
      addForm.college_name === 'Select Institute/College/University'
    ) {
      Alert.alert('Required Field', 'Please select Institute/College/University.');
      return;
    }
    if (!addForm.department_name || addForm.department_name === 'Nothing selected') {
      Alert.alert('Required Field', 'Please select Department.');
      return;
    }

    setSubmitting(true);
    try {
      const empNames =
        addForm.selected_employees.length > 0
          ? addForm.selected_employees.join(', ')
          : 'All Department Staff';

      const payload = {
        id: Date.now(),
        file_name: addForm.file_name.trim(),
        identification_number: addForm.identification_number.trim() || '—',
        external_link: addForm.external_link.trim(),
        college_name: addForm.college_name,
        department_name: addForm.department_name,
        employee_name: empNames,
        description: addForm.description.trim(),
        document_file:
          addForm.document_file && addForm.document_file !== 'No file chosen'
            ? addForm.document_file
            : 'notice_doc_' + Math.floor(100 + Math.random() * 900) + '.pdf',
      };

      await enterpriseModulesService.addNotice(payload);
      setItems((prev) => [payload, ...prev]);
      showToast('Notice Circular added successfully.');
      setAddModalVisible(false);
      setAddForm({
        file_name: '',
        identification_number: '',
        external_link: '',
        college_name: 'Select Institute/College/University',
        department_name: 'Nothing selected',
        selected_employees: [],
        description: '',
        document_file: 'No file chosen',
      });
    } catch (e) {
      Alert.alert('Error', 'Failed to save Notice Circular.');
    } finally {
      setSubmitting(false);
    }
  };

  // Filtered dataset
  const filteredData = useMemo(() => {
    const q = tableSearch.toLowerCase().trim();
    return items.filter((it) => {
      if (filterCollege && !(it.college_name || '').toLowerCase().includes(filterCollege.toLowerCase())) {
        return false;
      }
      if (filterDept && !(it.department_name || '').toLowerCase().includes(filterDept.toLowerCase())) {
        return false;
      }
      if (!q) return true;
      return (
        (it.file_name || '').toLowerCase().includes(q) ||
        (it.identification_number || '').toLowerCase().includes(q) ||
        (it.college_name || '').toLowerCase().includes(q) ||
        (it.department_name || '').toLowerCase().includes(q) ||
        (it.employee_name || '').toLowerCase().includes(q)
      );
    });
  }, [items, filterCollege, filterDept, tableSearch]);

  const totalPages = Math.ceil(filteredData.length / recordsPerPage) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * recordsPerPage;
    return filteredData.slice(start, start + recordsPerPage);
  }, [filteredData, currentPage, recordsPerPage]);

  // Export handlers
  const handleExportCSV = async () => {
    if (filteredData.length === 0) {
      showToast('No records available to export.');
      return;
    }
    await exportListToCSV(filteredData, 'Notice_Circular_List');
    showToast('Exported CSV file successfully.');
  };

  const handlePrintOrPdf = async () => {
    if (filteredData.length === 0) {
      showToast('No records available to print.');
      return;
    }
    try {
      const rowsHtml = filteredData
        .map(
          (r, idx) => `
          <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td style="font-weight:600;">${r.college_name || '—'}</td>
            <td>${r.department_name || '—'}</td>
            <td>${r.employee_name || '—'}</td>
            <td style="font-weight:600; color:#4338ca;">${r.file_name || '—'}</td>
            <td style="text-align:center;">${r.identification_number || '—'}</td>
          </tr>`
        )
        .join('');

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Notice Circular List</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; padding: 20px; color: #1e293b; }
            .header { text-align: center; border-bottom: 2px solid #6366f1; padding-bottom: 12px; margin-bottom: 16px; }
            .title { font-size: 20px; font-weight: 700; color: #4338ca; }
            .subtitle { font-size: 13px; color: #64748b; margin-top: 4px; }
            table { width: 100%; border-collapse: collapse; margin-top: 14px; font-size: 11px; }
            th { background-color: #6366f1; color: #ffffff; padding: 8px 6px; text-align: left; }
            td { border-bottom: 1px solid #e2e8f0; padding: 7px 6px; }
            tr:nth-child(even) { background-color: #f8fafc; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="title">UUHF HRMS - Notice Circular List</div>
            <div class="subtitle">Veer Chandra Singh Garhwali Uttarakhand University of Horticulture & Forestry</div>
            <div class="subtitle">Generated: ${new Date().toLocaleString('en-IN')} | Total Records: ${filteredData.length}</div>
          </div>
          <table>
            <thead>
              <tr>
                <th style="width: 40px; text-align:center;">#</th>
                <th>INSTITUTE/COLLEGE/UNIVERSITY</th>
                <th>DEPARTMENT</th>
                <th>EMPLOYEE NAME</th>
                <th>FILE NAME</th>
                <th style="text-align:center;">IDENTIFICATION</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Notice Circular List',
          UTI: 'com.adobe.pdf',
        });
      } else {
        await Print.printAsync({ uri });
      }
    } catch (err) {
      console.error('PDF error:', err);
      Alert.alert('Print Error', 'Could not generate report.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="light" backgroundColor="#0F172A" />

      {/* Top App Header */}
      <View style={styles.topHeader}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={styles.topHeaderTitleBox}>
          <Text style={styles.topHeaderTitle}>Notice Circular</Text>
          <Text style={styles.topHeaderSubtitle}>HRMS Enterprise Portal • Notice List</Text>
        </View>
      </View>

      {/* Toast Notification */}
      {toast && (
        <View style={styles.toastWrap}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Main Card Container */}
        <View style={{ gap: 4 }}>
          {/* Top Action Bar: + Add Notice Circular (Admin only) & Filter button */}
          <View style={styles.topActionsRow}>
            {/* + Add Notice Circular button */}
            {!isEmployee && (
              <TouchableOpacity
                style={styles.addNoticeBtn}
                activeOpacity={0.85}
                onPress={() => setAddModalVisible(true)}
              >
                <Ionicons name="add" size={18} color="#FFFFFF" style={{ marginRight: 4 }} />
                <Text style={styles.addNoticeBtnText}>Add Notice Circular</Text>
              </TouchableOpacity>
            )}

            {/* Filter Toggle Button */}
            <TouchableOpacity
              style={styles.filterToggleBtn}
              activeOpacity={0.85}
              onPress={() => setShowFilterBar(!showFilterBar)}
            >
              <Ionicons name="filter" size={14} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.filterToggleBtnText}>Filter</Text>
            </TouchableOpacity>
          </View>

          {/* Collapsible Filter Bar if toggled */}
          {showFilterBar && (
            <View style={styles.inlineFilterCard}>
              <View style={styles.filterFieldsRow}>
                <View style={styles.filterCol}>
                  <Text style={styles.filterColLabel}>Filter by College:</Text>
                  <TextInput
                    style={styles.filterInput}
                    placeholder="Search College..."
                    placeholderTextColor="#94A3B8"
                    value={filterCollege}
                    onChangeText={setFilterCollege}
                  />
                </View>
                <View style={styles.filterCol}>
                  <Text style={styles.filterColLabel}>Filter by Department:</Text>
                  <TextInput
                    style={styles.filterInput}
                    placeholder="Search Department..."
                    placeholderTextColor="#94A3B8"
                    value={filterDept}
                    onChangeText={setFilterDept}
                  />
                </View>
              </View>
              {(filterCollege || filterDept) && (
                <TouchableOpacity
                  style={styles.clearFilterBtn}
                  onPress={() => {
                    setFilterCollege('');
                    setFilterDept('');
                  }}
                >
                  <Text style={styles.clearFilterText}>Reset Filters</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Controls Bar: records per page, Search Box, Action Icons */}
          <View style={styles.tableControlsRow}>
            {/* Left: 10 records per page */}
            <View style={styles.recordsPerPageWrap}>
              <TouchableOpacity
                style={styles.perPagePill}
                activeOpacity={0.8}
                onPress={() => setPerPageModalVisible(true)}
              >
                <Text style={styles.perPagePillText}>{recordsPerPage}</Text>
                <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.recordsPerPageLabel}>records per page</Text>
            </View>

            {/* Right: Search + Action Buttons */}
            <View style={styles.tableActionsRight}>
              <View style={styles.searchBoxWrap}>
                <Text style={styles.searchLabel}>Search</Text>
                <TextInput
                  style={styles.tableSearchInput}
                  value={tableSearch}
                  onChangeText={(t) => {
                    setTableSearch(t);
                    setCurrentPage(1);
                  }}
                  placeholder=""
                  placeholderTextColor="#94A3B8"
                />
              </View>

              {/* Action Circle Buttons: Red PDF, Green CSV, Blue Print, Purple View */}
              <View style={styles.iconButtonsGroup}>
                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                  activeOpacity={0.8}
                  onPress={handlePrintOrPdf}
                >
                  <Ionicons name="document-text" size={15} color="#FFFFFF" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                  activeOpacity={0.8}
                  onPress={handleExportCSV}
                >
                  <Ionicons name="grid" size={15} color="#FFFFFF" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionCircleBtn, { backgroundColor: '#0284C7' }]}
                  activeOpacity={0.8}
                  onPress={handlePrintOrPdf}
                >
                  <Ionicons name="print" size={15} color="#FFFFFF" />
                </TouchableOpacity>


              </View>
            </View>
          </View>

          {/* Modern Card View List matching mobile theme */}
          {loading ? (
            <View style={styles.tableLoadingWrap}>
              <ActivityIndicator size="small" color="#6366F1" />
              <Text style={styles.tableLoadingText}>Loading notice records...</Text>
            </View>
          ) : paginatedData.length === 0 ? (
            <View style={styles.tableEmptyWrap}>
              <Text style={styles.tableEmptyText}>No notices or circulars available</Text>
            </View>
          ) : (
            <View style={styles.cardListContainer}>
              {paginatedData.map((row, idx) => {
                const sNo = (currentPage - 1) * recordsPerPage + idx + 1;
                const hasIdent =
                  row.identification_number &&
                  row.identification_number !== '—' &&
                  row.identification_number.trim() !== '';

                return (
                  <View key={row.id || idx} style={styles.recordCard}>
                    {/* Top Row: S.No badge, File Name, ID Pill */}
                    <View style={styles.recordCardTop}>
                      <View style={styles.cardIndexBadge}>
                        <Text style={styles.cardIndexText}>#{sNo}</Text>
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.recordCardTitle} numberOfLines={2}>
                          {row.file_name || 'Notice'}
                        </Text>
                      </View>
                      {hasIdent && (
                        <View style={styles.identPill}>
                          <Text style={styles.identPillText}>ID: {row.identification_number}</Text>
                        </View>
                      )}
                    </View>

                    {/* Details Box */}
                    <View style={styles.recordCardBody}>
                      <View style={styles.cardDetailRow}>
                        <Ionicons name="school-outline" size={14} color="#6366F1" style={styles.cardIcon} />
                        <Text style={styles.cardFieldLabel}>Institute:</Text>
                        <Text style={styles.cardFieldValue} numberOfLines={1}>{row.college_name || 'College of Forestry'}</Text>
                      </View>

                      <View style={styles.cardDetailRow}>
                        <Ionicons name="file-tray-full-outline" size={14} color="#6366F1" style={styles.cardIcon} />
                        <Text style={styles.cardFieldLabel}>Department:</Text>
                        <Text style={styles.cardFieldValue} numberOfLines={1}>{row.department_name || 'Basic and Social Sciences'}</Text>
                      </View>

                      <View style={styles.cardDetailRow}>
                        <Ionicons name="people-outline" size={14} color="#6366F1" style={styles.cardIcon} />
                        <Text style={styles.cardFieldLabel}>Employees:</Text>
                        <Text style={styles.cardFieldValue} numberOfLines={2}>{row.employee_name || 'All Faculty / Staff'}</Text>
                      </View>
                    </View>

                    {/* Actions Bar */}
                    <View style={styles.recordCardFooter}>
                      <TouchableOpacity
                        style={[styles.cardActionBtn, { borderColor: '#6366F1', backgroundColor: '#EEF2FF', flex: 1 }]}
                        activeOpacity={0.8}
                        onPress={() => {
                          Alert.alert(
                            row.file_name || 'Notice Document',
                            `Department: ${row.department_name}\nTarget: ${row.employee_name || 'All'}\nFile: ${row.document_file || 'Official Notice.pdf'}`
                          );
                        }}
                      >
                        <Ionicons name="document-text-outline" size={15} color="#6366F1" />
                        <Text style={[styles.cardActionText, { color: '#4F46E5' }]}>View Document</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.cardActionBtn, { borderColor: '#10B981', backgroundColor: '#ECFDF5', width: 90 }]}
                        activeOpacity={0.8}
                        onPress={() => handleExportPDF()}
                      >
                        <Ionicons name="print-outline" size={15} color="#10B981" />
                        <Text style={[styles.cardActionText, { color: '#047857' }]}>Print</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* Pagination Controls */}
          <View style={styles.paginationRow}>
            <Text style={styles.paginationInfoText}>
              Showing {filteredData.length === 0 ? 0 : (currentPage - 1) * recordsPerPage + 1} to{' '}
              {Math.min(currentPage * recordsPerPage, filteredData.length)} of {filteredData.length} entries
            </Text>

            <PaginationBar
              currentPage={currentPage}
              totalPages={totalPages}
              totalRecords={filteredData.length}
              onPageChange={setCurrentPage}
            />
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Modal: Add Notice Circular (matching screenshot 2) */}
      <Modal visible={addModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.addModalCard}>
            {/* Modal Header */}
            <View style={styles.addModalHeader}>
              <Text style={styles.addModalTitle}>Add Notice Circular</Text>
              <TouchableOpacity
                onPress={() => setAddModalVisible(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.addModalBody} showsVerticalScrollIndicator={false}>
              {/* Row 1: File Name & Identification Number */}
              <View style={styles.formRow}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>File Name</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="File Name"
                    placeholderTextColor="#94A3B8"
                    value={addForm.file_name}
                    onChangeText={(t) => setAddForm((p) => ({ ...p, file_name: t }))}
                  />
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Identification Number</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Identification Number"
                    placeholderTextColor="#94A3B8"
                    value={addForm.identification_number}
                    onChangeText={(t) => setAddForm((p) => ({ ...p, identification_number: t }))}
                  />
                </View>
              </View>

              {/* Row 2: External Link & Institute/College/University */}
              <View style={styles.formRow}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>External Link</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="External Link"
                    placeholderTextColor="#94A3B8"
                    value={addForm.external_link}
                    onChangeText={(t) => setAddForm((p) => ({ ...p, external_link: t }))}
                  />
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Institute/College/University *</Text>
                  <TouchableOpacity
                    style={styles.formDropdownBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      setPickerSearch('');
                      setPickerModal({ visible: true, type: 'college', title: 'Select Institute/College/University' });
                    }}
                  >
                    <Text
                      style={[
                        styles.formDropdownText,
                        addForm.college_name === 'Select Institute/College/University' && styles.formDropdownPlaceholder,
                      ]}
                      numberOfLines={1}
                    >
                      {addForm.college_name}
                    </Text>
                    <Ionicons name="chevron-down" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Row 3: Department & Employee */}
              <View style={styles.formRow}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Department *</Text>
                  <TouchableOpacity
                    style={styles.formDropdownBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      setPickerSearch('');
                      setPickerModal({ visible: true, type: 'department', title: 'Select Department' });
                    }}
                  >
                    <Text
                      style={[
                        styles.formDropdownText,
                        addForm.department_name === 'Nothing selected' && styles.formDropdownPlaceholder,
                      ]}
                      numberOfLines={1}
                    >
                      {addForm.department_name}
                    </Text>
                    <Ionicons name="chevron-down" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Employee *</Text>
                  <TouchableOpacity
                    style={styles.formDropdownBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      setPickerSearch('');
                      setPickerModal({ visible: true, type: 'employee', title: 'Select Employee(s)' });
                    }}
                  >
                    <Text
                      style={[
                        styles.formDropdownText,
                        addForm.selected_employees.length === 0 && styles.formDropdownPlaceholder,
                      ]}
                      numberOfLines={1}
                    >
                      {addForm.selected_employees.length > 0
                        ? `${addForm.selected_employees.length} Selected`
                        : 'Nothing selected'}
                    </Text>
                    <Ionicons name="chevron-down" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Row 4: Description & Document File (PDF) */}
              <View style={styles.formRow}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Description</Text>
                  <TextInput
                    style={[styles.formInput, styles.formTextArea]}
                    placeholder="Description"
                    placeholderTextColor="#94A3B8"
                    multiline={true}
                    numberOfLines={3}
                    value={addForm.description}
                    onChangeText={(t) => setAddForm((p) => ({ ...p, description: t }))}
                  />
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Document File (PDF) *</Text>
                  <View style={styles.fileChooserWrap}>
                    <TouchableOpacity
                      style={styles.chooseFileBtn}
                      activeOpacity={0.8}
                      onPress={handlePickDocument}
                    >
                      <Text style={styles.chooseFileText}>Choose File</Text>
                    </TouchableOpacity>
                    <Text style={styles.chosenFileName} numberOfLines={1}>
                      {addForm.document_file}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Modal Footer Buttons */}
              <View style={styles.modalFooterRow}>
                <TouchableOpacity
                  style={styles.modalAddBtn}
                  activeOpacity={0.85}
                  onPress={handleSaveNotice}
                  disabled={submitting}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.modalAddBtnText}>Add</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  activeOpacity={0.8}
                  onPress={() => setAddModalVisible(false)}
                >
                  <Text style={styles.modalCancelBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Picker Modal for College, Department, or Employee Selection */}
      <Modal visible={pickerModal.visible} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setPickerModal({ visible: false, type: '', title: '' })}
        >
          <View style={styles.pickerModalCard}>
            <Text style={styles.pickerTitle}>{pickerModal.title}</Text>

            <View style={styles.pickerSearchBox}>
              <Ionicons name="search" size={15} color="#8B5CF6" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.pickerSearchInput}
                placeholder="Search..."
                placeholderTextColor="#94A3B8"
                value={pickerSearch}
                onChangeText={setPickerSearch}
                autoFocus={true}
              />
            </View>

            <ScrollView style={styles.pickerList} keyboardShouldPersistTaps="handled">
              {pickerModal.type === 'college' &&
                COLLEGES_LIST.filter((c) =>
                  c.toLowerCase().includes(pickerSearch.toLowerCase().trim())
                ).map((col, i) => (
                  <TouchableOpacity
                    key={i}
                    style={[styles.pickerItem, addForm.college_name === col && styles.pickerItemSelected]}
                    onPress={() => {
                      setAddForm((p) => ({ ...p, college_name: col }));
                      setPickerModal({ visible: false, type: '', title: '' });
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        addForm.college_name === col && styles.pickerItemTextSelected,
                      ]}
                    >
                      {col}
                    </Text>
                  </TouchableOpacity>
                ))}

              {pickerModal.type === 'department' &&
                DEPARTMENTS_LIST.filter((d) =>
                  d.toLowerCase().includes(pickerSearch.toLowerCase().trim())
                ).map((dept, i) => (
                  <TouchableOpacity
                    key={i}
                    style={[
                      styles.pickerItem,
                      addForm.department_name === dept && styles.pickerItemSelected,
                    ]}
                    onPress={() => {
                      setAddForm((p) => ({ ...p, department_name: dept }));
                      setPickerModal({ visible: false, type: '', title: '' });
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        addForm.department_name === dept && styles.pickerItemTextSelected,
                      ]}
                    >
                      {dept}
                    </Text>
                  </TouchableOpacity>
                ))}

              {pickerModal.type === 'employee' &&
                EMPLOYEES_OPTIONS.filter((e) =>
                  e.toLowerCase().includes(pickerSearch.toLowerCase().trim())
                ).map((emp, i) => {
                  const isSelected = addForm.selected_employees.includes(emp);
                  return (
                    <TouchableOpacity
                      key={i}
                      style={[styles.pickerItem, isSelected && styles.pickerItemSelected]}
                      onPress={() => {
                        setAddForm((p) => {
                          const current = p.selected_employees;
                          const next = isSelected
                            ? current.filter((x) => x !== emp)
                            : [...current, emp];
                          return { ...p, selected_employees: next };
                        });
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Text
                          style={[
                            styles.pickerItemText,
                            isSelected && styles.pickerItemTextSelected,
                          ]}
                        >
                          {emp}
                        </Text>
                        {isSelected && <Ionicons name="checkmark-circle" size={18} color="#7C3AED" />}
                      </View>
                    </TouchableOpacity>
                  );
                })}
            </ScrollView>

            {pickerModal.type === 'employee' && (
              <TouchableOpacity
                style={styles.pickerDoneBtn}
                onPress={() => setPickerModal({ visible: false, type: '', title: '' })}
              >
                <Text style={styles.pickerDoneBtnText}>Done Selection</Text>
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Modal: Records Per Page */}
      <Modal visible={perPageModalVisible} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setPerPageModalVisible(false)}
        >
          <View style={[styles.pickerModalCard, { width: 140 }]}>
            {[10, 25, 50, 100].map((num) => (
              <TouchableOpacity
                key={num}
                style={[styles.pickerItem, recordsPerPage === num && styles.pickerItemSelected]}
                onPress={() => {
                  setRecordsPerPage(num);
                  setCurrentPage(1);
                  setPerPageModalVisible(false);
                }}
              >
                <Text
                  style={[
                    styles.pickerItemText,
                    recordsPerPage === num && styles.pickerItemTextSelected,
                    { textAlign: 'center' },
                  ]}
                >
                  {num}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#0F172A',
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  topHeaderTitleBox: {
    flex: 1,
  },
  topHeaderTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  topHeaderSubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 1,
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    padding: 16,
  },
  toastWrap: {
    position: 'absolute',
    top: 50,
    alignSelf: 'center',
    backgroundColor: '#1E293B',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    zIndex: 999,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },

  /* Main Card */
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  topActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  addNoticeBtn: {
    backgroundColor: '#6366F1', // Lavender / Vibrant Purple
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  addNoticeBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  filterToggleBtn: {
    backgroundColor: '#6366F1',
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  filterToggleBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  /* Inline Filter */
  inlineFilterCard: {
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  filterFieldsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  filterCol: {
    flex: 1,
    minWidth: 200,
  },
  filterColLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 4,
  },
  filterInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
    color: '#1E293B',
  },
  clearFilterBtn: {
    alignSelf: 'flex-end',
    marginTop: 8,
  },
  clearFilterText: {
    fontSize: 12,
    color: '#6366F1',
    fontWeight: '600',
  },

  /* Controls Row */
  tableControlsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 12,
  },
  recordsPerPageWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  perPagePill: {
    backgroundColor: '#7C3AED',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  perPagePillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    marginRight: 4,
  },
  recordsPerPageLabel: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  tableActionsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  searchBoxWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchLabel: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
    marginRight: 6,
  },
  tableSearchInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 4,
    width: 140,
    height: 32,
    fontSize: 13,
    color: '#1E293B',
    backgroundColor: '#FFFFFF',
  },
  iconButtonsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionCircleBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },

  /* Table */
  tableScrollHorizontal: {
    marginBottom: 12,
  },
  tableContainer: {
    minWidth: 1155,
  },
  tableHeaderRow: {
    backgroundColor: '#6366F1', // Purple Table Header matching screenshot
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 6,
  },
  thCell: {
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  thText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  tableLoadingWrap: {
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableLoadingText: {
    marginTop: 8,
    color: '#64748B',
    fontSize: 13,
  },
  tableEmptyWrap: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableEmptyText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  tableDataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  tableDataRowEven: {
    backgroundColor: '#FAFAFE',
  },
  tdCell: {
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  tdTextBold: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  tdText: {
    fontSize: 12,
    color: '#334155',
  },
  tdTextSmall: {
    fontSize: 11,
    color: '#475569',
    lineHeight: 16,
  },
  tdTextHighlight: {
    fontSize: 12,
    color: '#1E293B',
    fontWeight: '600',
  },

  /* Pagination */
  paginationRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    gap: 8,
  },
  paginationInfoText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },

  /* Add Notice Circular Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  addModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    width: '100%',
    maxWidth: 680,
    maxHeight: '90%',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6,
  },
  addModalHeader: {
    backgroundColor: '#6366F1', // Purple Gradient header matching screenshot
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addModalTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  addModalBody: {
    padding: 16,
  },
  formRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -8,
    marginBottom: 12,
  },
  formCol: {
    flex: 1,
    minWidth: 260,
    paddingHorizontal: 8,
    marginBottom: 6,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 6,
  },
  formInput: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#1E293B',
    backgroundColor: '#FFFFFF',
  },
  formTextArea: {
    height: 70,
    textAlignVertical: 'top',
  },
  formDropdownBtn: {
    backgroundColor: '#7C3AED', // Purple selector matching screenshot
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  formDropdownText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
    marginRight: 6,
  },
  formDropdownPlaceholder: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '400',
  },

  /* File Chooser */
  fileChooserWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    height: 38,
  },
  chooseFileBtn: {
    backgroundColor: '#F1F5F9',
    borderRightWidth: 1,
    borderRightColor: '#CBD5E1',
    paddingHorizontal: 12,
    height: '100%',
    justifyContent: 'center',
  },
  chooseFileText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  chosenFileName: {
    fontSize: 12,
    color: '#64748B',
    paddingHorizontal: 10,
    flex: 1,
  },

  /* Modal Footer */
  modalFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    marginBottom: 8,
    gap: 12,
  },
  modalAddBtn: {
    backgroundColor: '#6366F1',
    paddingVertical: 8,
    paddingHorizontal: 32,
    borderRadius: 6,
  },
  modalAddBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  modalCancelBtn: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 8,
    paddingHorizontal: 24,
    borderRadius: 6,
  },
  modalCancelBtnText: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '600',
  },

  /* Picker Modal */
  pickerModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    width: '90%',
    maxWidth: 380,
    maxHeight: 450,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6,
  },
  pickerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 10,
  },
  pickerSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#7C3AED',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 10,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13,
    color: '#1E293B',
    padding: 0,
  },
  pickerList: {
    maxHeight: 300,
  },
  pickerItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  pickerItemSelected: {
    backgroundColor: '#F3E8FF',
  },
  pickerItemText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  pickerItemTextSelected: {
    color: '#7C3AED',
    fontWeight: '700',
  },
  pickerDoneBtn: {
    backgroundColor: '#7C3AED',
    borderRadius: 8,
    paddingVertical: 10,
    marginTop: 12,
    alignItems: 'center',
  },
  pickerDoneBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  /* Card View Styles */
  cardListContainer: {
    paddingHorizontal: 12,
    paddingTop: 8,
    gap: 12,
  },
  recordCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    marginBottom: 8,
  },
  recordCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardIndexBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  cardIndexText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#4F46E5',
  },
  recordCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  identPill: {
    backgroundColor: '#EDE9FE',
    borderWidth: 1,
    borderColor: '#C4B5FD',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  identPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6D28D9',
  },
  recordCardBody: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 10,
    gap: 6,
    marginBottom: 10,
  },
  cardDetailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  cardIcon: {
    marginRight: 6,
    marginTop: 2,
  },
  cardFieldLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    width: 85,
  },
  cardFieldValue: {
    fontSize: 12,
    color: '#1E293B',
    fontWeight: '500',
    flex: 1,
  },
  recordCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 5,
  },
  cardActionText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
