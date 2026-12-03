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
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { enterpriseModulesService } from '../../services/enterpriseModulesService';
import { authService } from '../../services/authService';
import { exportListToCSV } from '../../utils/csvGenerator';
import PaginationBar from '../../components/PaginationBar';
import { AWARD_AUTH_EXACT } from '../../constants/award_auth_exact';

// Categories matching screenshot 2: Teaching, Non Teaching, Research
const EMPLOYEE_CATEGORIES = [
  'Select Employee Category...',
  'Teaching',
  'Non Teaching',
  'Research',
];

// Designations extracted from portal and AWARD_AUTH_EXACT (129 distinct designations)
const RAW_DESIGNATIONS = (AWARD_AUTH_EXACT?.allDesignations || []).map(
  (d) => d.designation_name || d.name
).filter(Boolean);

const UNIQUE_DESIGNATIONS = [
  'Select Designation...',
  ...Array.from(new Set([
    'Junior Stenographer',
    'Lab Analyst',
    'Lab Assistant',
    'Lab Attendant',
    'Laboratory/Field/Animal/Dark Room Attendant',
    'Library Assistant',
    'Lineman Telephone',
    'Assistant Professor',
    'Associate Professor',
    'Professor',
    'Dean',
    'Director Research',
    'Director Extension',
    'Registrar',
    'Comptroller',
    'Accountant',
    'Accounts Clerk',
    'Accounts Officer',
    'Field Technician',
    'Head Assistant',
    'Office Assistant',
    'Senior Assistant',
    'Technical Assistant',
    'Farm Manager',
    'Medical Officer',
    'Security Officer',
    'Driver',
    'Electrician',
    'Plumber',
    'Gardner',
    'Peon / Attendant',
    'Sweeper',
    ...RAW_DESIGNATIONS,
  ])).sort((a, b) => {
    if (a === 'Select Designation...') return -1;
    if (b === 'Select Designation...') return 1;
    return a.localeCompare(b);
  }),
];

export default function SeniorityScreen() {
  const currentUser = authService.getUser();
  const isEmployee = currentUser?.role_id === 2;

  // Filters
  const [selectedCategory, setSelectedCategory] = useState(
    isEmployee ? currentUser?.employee_category || currentUser?.category || 'Teaching' : 'Select Employee Category...'
  );
  const [selectedDesignation, setSelectedDesignation] = useState(
    isEmployee ? currentUser?.designation || currentUser?.designation_name || 'Tracer' : 'Select Designation...'
  );

  // Modal Pickers
  const [catModalVisible, setCatModalVisible] = useState(false);
  const [catSearch, setCatSearch] = useState('');

  const [desModalVisible, setDesModalVisible] = useState(false);
  const [desSearch, setDesSearch] = useState('');

  // Table Search and Pagination
  const [tableSearch, setTableSearch] = useState('');
  const [recordsPerPage, setRecordsPerPage] = useState(10);
  const [perPageModalVisible, setPerPageModalVisible] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Data & Status
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);

    try {
      const params = {};
      if (selectedCategory && selectedCategory !== 'Select Employee Category...') {
        params.category = selectedCategory;
      }
      if (selectedDesignation && selectedDesignation !== 'Select Designation...') {
        params.designation = selectedDesignation;
      }

      const res = await enterpriseModulesService.getSeniority(params, manual);
      setItems(res.data || []);
    } catch (e) {
      console.warn('Error loading seniority data:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData(false);
  }, []);

  const handleFilterSearch = () => {
    setCurrentPage(1);
    loadData(true);
    showToast('Applied Seniority filter');
  };

  // Filtered dataset for Table
  const filteredData = useMemo(() => {
    const q = tableSearch.toLowerCase().trim();
    return items.filter((it) => {
      // Category filter check if not default
      if (
        selectedCategory &&
        selectedCategory !== 'Select Employee Category...' &&
        (it.cadre || '').toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }
      // Designation filter check if not default
      if (
        selectedDesignation &&
        selectedDesignation !== 'Select Designation...' &&
        !(it.designation || '').toLowerCase().includes(selectedDesignation.toLowerCase())
      ) {
        return false;
      }
      // Table search box query
      if (!q) return true;
      return (
        (it.name || '').toLowerCase().includes(q) ||
        (it.department || '').toLowerCase().includes(q) ||
        (it.designation || '').toLowerCase().includes(q) ||
        (it.email || '').toLowerCase().includes(q) ||
        (it.contact_no || '').toLowerCase().includes(q) ||
        (it.joining_date || '').toLowerCase().includes(q) ||
        (it.date_of_birth || '').toLowerCase().includes(q)
      );
    });
  }, [items, selectedCategory, selectedDesignation, tableSearch]);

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
    await exportListToCSV(filteredData, 'Seniority_Info_Report');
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
            <td style="font-weight:600;">${r.name || '—'}</td>
            <td>${r.department || '—'}</td>
            <td style="text-align:center;">${r.joining_date || '—'}</td>
            <td style="text-align:center;">${r.date_of_birth || '—'}</td>
            <td>${r.contact_no || '—'}</td>
            <td>${r.email || '—'}</td>
          </tr>`
        )
        .join('');

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Seniority Info Report</title>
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
            <div class="title">UUHF HRMS - Seniority Info Report</div>
            <div class="subtitle">Veer Chandra Singh Garhwali Uttarakhand University of Horticulture & Forestry</div>
            <div class="subtitle">Generated: ${new Date().toLocaleString('en-IN')} | Total Records: ${filteredData.length}</div>
          </div>
          <table>
            <thead>
              <tr>
                <th style="width: 40px; text-align:center;">S.NO</th>
                <th>NAME</th>
                <th>DEPARTMENT</th>
                <th style="text-align:center;">DATE OF JOINING</th>
                <th style="text-align:center;">DATE OF BIRTH</th>
                <th>CONTACT NO.</th>
                <th>EMAIL</th>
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
          dialogTitle: 'Seniority Info Report',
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

  // Filter category choices
  const filteredCategories = useMemo(() => {
    if (!catSearch.trim()) return EMPLOYEE_CATEGORIES;
    return EMPLOYEE_CATEGORIES.filter((c) =>
      c.toLowerCase().includes(catSearch.toLowerCase().trim())
    );
  }, [catSearch]);

  // Filter designation choices
  const filteredDesignations = useMemo(() => {
    if (!desSearch.trim()) return UNIQUE_DESIGNATIONS;
    return UNIQUE_DESIGNATIONS.filter((d) =>
      d.toLowerCase().includes(desSearch.toLowerCase().trim())
    );
  }, [desSearch]);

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
          <Text style={styles.topHeaderTitle}>Seniority</Text>
          <Text style={styles.topHeaderSubtitle}>HRMS Enterprise Portal • Seniority List</Text>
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
        {/* Section 1: Filter Seniority Card */}
        <View style={styles.cardContainer}>
          {/* Lavender/Purple Gradient Top Header */}
          <View style={styles.filterHeader}>
            <Text style={styles.filterHeaderText}>Filter Seniority</Text>
          </View>

          <View style={styles.cardBody}>
            {/* Top row: Category & Designation Selectors */}
            <View style={styles.filterRow}>
              {/* Employee Category */}
              <View style={styles.inputCol}>
                <Text style={styles.fieldLabel}>Employee Category</Text>
                {isEmployee ? (
                  <View style={{ borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#F8FAFC' }}>
                    <Text style={{ fontSize: 13, color: '#334155', fontWeight: '500' }} numberOfLines={1}>
                      {selectedCategory}
                    </Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.dropdownBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      setCatSearch('');
                      setCatModalVisible(true);
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownText,
                        selectedCategory === 'Select Employee Category...' && styles.dropdownPlaceholder,
                      ]}
                      numberOfLines={1}
                    >
                      {selectedCategory}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                )}
              </View>

              {/* Designation */}
              <View style={styles.inputCol}>
                <Text style={styles.fieldLabel}>Designation</Text>
                {isEmployee ? (
                  <View style={{ borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#F8FAFC' }}>
                    <Text style={{ fontSize: 13, color: '#334155', fontWeight: '500' }} numberOfLines={1}>
                      {selectedDesignation}
                    </Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.dropdownBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      setDesSearch('');
                      setDesModalVisible(true);
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownText,
                        selectedDesignation === 'Select Designation...' && styles.dropdownPlaceholder,
                      ]}
                      numberOfLines={1}
                    >
                      {selectedDesignation}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Centered Purple Search Button */}
            <View style={styles.searchBtnWrap}>
              <TouchableOpacity
                style={styles.searchBtn}
                activeOpacity={0.85}
                onPress={handleFilterSearch}
              >
                <Ionicons name="search-outline" size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.searchBtnText}>Search</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Section 2: Seniority Info Table Card */}
        <View style={[styles.cardContainer, { marginTop: 20 }]}>
          {/* Blue/Navy Top Header */}
          <View style={styles.infoSectionHeader}>
            <Text style={styles.infoSectionHeaderText}>Seniority Info</Text>
          </View>

          <View style={styles.cardBody}>
            {/* Controls Row: Records per page, Search Box, Action Buttons */}
            <View style={styles.tableControlsRow}>
              {/* Left: records per page selector */}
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

              {/* Right: Search Input + Action Icons */}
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

                {/* Circular Action Buttons: Red PDF, Green CSV, Blue Print, Purple Eye */}
                <View style={styles.iconButtonsGroup}>
                  {/* PDF Export */}
                  <TouchableOpacity
                    style={[styles.actionCircleBtn, { backgroundColor: '#EF4444' }]}
                    activeOpacity={0.8}
                    onPress={handlePrintOrPdf}
                  >
                    <Ionicons name="document-text" size={15} color="#FFFFFF" />
                  </TouchableOpacity>

                  {/* CSV Export */}
                  <TouchableOpacity
                    style={[styles.actionCircleBtn, { backgroundColor: '#10B981' }]}
                    activeOpacity={0.8}
                    onPress={handleExportCSV}
                  >
                    <Ionicons name="grid" size={15} color="#FFFFFF" />
                  </TouchableOpacity>

                  {/* Print */}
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
                <Text style={styles.tableLoadingText}>Loading seniority data...</Text>
              </View>
            ) : paginatedData.length === 0 ? (
              <View style={styles.tableEmptyWrap}>
                <Text style={styles.tableEmptyNumber}>1</Text>
                <Text style={styles.tableEmptyText}>No seniority records found</Text>
              </View>
            ) : (
              <View style={styles.cardListContainer}>
                {paginatedData.map((row, idx) => {
                  const sNo = (currentPage - 1) * recordsPerPage + idx + 1;
                  return (
                    <View key={row.id || idx} style={styles.recordCard}>
                      {/* Card Top: S.No badge, Name, Cadre badge */}
                      <View style={styles.recordCardTop}>
                        <View style={styles.cardIndexBadge}>
                          <Text style={styles.cardIndexText}>#{sNo}</Text>
                        </View>
                        <View style={{ flex: 1, marginHorizontal: 8 }}>
                          <Text style={styles.recordCardTitle}>{row.name || '—'}</Text>
                          <Text style={styles.recordCardSub}>{row.designation || 'Staff'}</Text>
                        </View>
                        <View style={styles.cadreBadge}>
                          <Text style={styles.cadreBadgeText}>{row.cadre || 'Teaching'}</Text>
                        </View>
                      </View>

                      {/* Details Box */}
                      <View style={styles.recordCardBody}>
                        <View style={styles.cardDetailRow}>
                          <Ionicons name="briefcase-outline" size={14} color="#6366F1" style={styles.cardIcon} />
                          <Text style={styles.cardFieldLabel}>Department:</Text>
                          <Text style={styles.cardFieldValue} numberOfLines={1}>{row.department || '—'}</Text>
                        </View>

                        <View style={styles.cardDetailRow}>
                          <Ionicons name="calendar-outline" size={14} color="#6366F1" style={styles.cardIcon} />
                          <Text style={styles.cardFieldLabel}>Date of Joining:</Text>
                          <Text style={styles.cardFieldValue}>{row.joining_date || '—'}</Text>
                        </View>

                        <View style={styles.cardDetailRow}>
                          <Ionicons name="gift-outline" size={14} color="#6366F1" style={styles.cardIcon} />
                          <Text style={styles.cardFieldLabel}>Date of Birth:</Text>
                          <Text style={styles.cardFieldValue}>{row.date_of_birth || '—'}</Text>
                        </View>

                        <View style={styles.cardDetailRow}>
                          <Ionicons name="call-outline" size={14} color="#6366F1" style={styles.cardIcon} />
                          <Text style={styles.cardFieldLabel}>Contact No:</Text>
                          <Text style={styles.cardFieldValue}>{row.contact_no || '—'}</Text>
                        </View>

                        <View style={styles.cardDetailRow}>
                          <Ionicons name="mail-outline" size={14} color="#6366F1" style={styles.cardIcon} />
                          <Text style={styles.cardFieldLabel}>Email ID:</Text>
                          <Text style={[styles.cardFieldValue, { color: '#4F46E5' }]}>{row.email || '—'}</Text>
                        </View>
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
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Modal 1: Employee Category Dropdown */}
      <Modal visible={catModalVisible} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setCatModalVisible(false)}
        >
          <View style={styles.dropdownModalCard}>
            {/* Search within dropdown (matching screenshot 2) */}
            <View style={styles.dropdownSearchBox}>
              <Ionicons name="search" size={15} color="#8B5CF6" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.dropdownSearchInput}
                placeholder="Search..."
                placeholderTextColor="#94A3B8"
                value={catSearch}
                onChangeText={setCatSearch}
                autoFocus={true}
              />
            </View>

            <ScrollView style={styles.dropdownList} keyboardShouldPersistTaps="handled">
              {filteredCategories.map((cat, i) => {
                const isSelected = selectedCategory === cat;
                return (
                  <TouchableOpacity
                    key={i}
                    style={[styles.dropdownItem, isSelected && styles.dropdownItemSelected]}
                    onPress={() => {
                      setSelectedCategory(cat);
                      setCatModalVisible(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownItemText,
                        isSelected && styles.dropdownItemTextSelected,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Modal 2: Designation Dropdown (matching screenshot 3) */}
      <Modal visible={desModalVisible} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setDesModalVisible(false)}
        >
          <View style={styles.dropdownModalCard}>
            {/* Search within dropdown (matching screenshot 3) */}
            <View style={styles.dropdownSearchBox}>
              <Ionicons name="search" size={15} color="#8B5CF6" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.dropdownSearchInput}
                placeholder="Search..."
                placeholderTextColor="#94A3B8"
                value={desSearch}
                onChangeText={setDesSearch}
                autoFocus={true}
              />
            </View>

            <ScrollView style={styles.dropdownList} keyboardShouldPersistTaps="handled">
              {filteredDesignations.map((des, i) => {
                const isSelected = selectedDesignation === des;
                return (
                  <TouchableOpacity
                    key={i}
                    style={[styles.dropdownItem, isSelected && styles.dropdownItemSelected]}
                    onPress={() => {
                      setSelectedDesignation(des);
                      setDesModalVisible(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownItemText,
                        isSelected && styles.dropdownItemTextSelected,
                      ]}
                    >
                      {des}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Modal 3: Records Per Page */}
      <Modal visible={perPageModalVisible} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setPerPageModalVisible(false)}
        >
          <View style={[styles.dropdownModalCard, { width: 140 }]}>
            {[10, 25, 50, 100].map((num) => (
              <TouchableOpacity
                key={num}
                style={[styles.dropdownItem, recordsPerPage === num && styles.dropdownItemSelected]}
                onPress={() => {
                  setRecordsPerPage(num);
                  setCurrentPage(1);
                  setPerPageModalVisible(false);
                }}
              >
                <Text
                  style={[
                    styles.dropdownItemText,
                    recordsPerPage === num && styles.dropdownItemTextSelected,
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

  /* Card Layouts */
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  filterHeader: {
    backgroundColor: '#6366F1', // Lavender / Vibrant Purple
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  filterHeaderText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  infoSectionHeader: {
    backgroundColor: '#2563EB', // Blue matching Seniority Info header
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  infoSectionHeaderText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  cardBody: {
    padding: 16,
  },

  /* Filters */
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -8,
  },
  inputCol: {
    flex: 1,
    minWidth: 260,
    paddingHorizontal: 8,
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 6,
  },
  dropdownBtn: {
    backgroundColor: '#7C3AED', // Purple selector matching screenshot
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
    marginRight: 6,
  },
  dropdownPlaceholder: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '400',
  },

  searchBtnWrap: {
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 4,
  },
  searchBtn: {
    backgroundColor: '#6366F1',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 28,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  searchBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  /* Table Controls */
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
    minWidth: 995,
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
    fontSize: 12,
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
  tableEmptyNumber: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 4,
  },
  tableEmptyText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  tableDataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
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
  tdTextSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  tdText: {
    fontSize: 12,
    color: '#334155',
  },
  tdTextLink: {
    fontSize: 12,
    color: '#2563EB',
    fontWeight: '500',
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

  /* Modals */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  dropdownModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    width: '90%',
    maxWidth: 360,
    maxHeight: 420,
    padding: 12,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6,
  },
  dropdownSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#7C3AED',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 10,
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 13,
    color: '#1E293B',
    padding: 0,
  },
  dropdownList: {
    maxHeight: 340,
  },
  dropdownItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  dropdownItemSelected: {
    backgroundColor: '#F3E8FF',
  },
  dropdownItemText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  dropdownItemTextSelected: {
    color: '#7C3AED',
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
  recordCardSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  cadreBadge: {
    backgroundColor: '#F3E8FF',
    borderWidth: 1,
    borderColor: '#D8B4FE',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  cadreBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7C3AED',
  },
  recordCardBody: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 10,
    gap: 6,
  },
  cardDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardIcon: {
    marginRight: 6,
  },
  cardFieldLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    width: 100,
  },
  cardFieldValue: {
    fontSize: 12,
    color: '#1E293B',
    fontWeight: '500',
    flex: 1,
  },
});
