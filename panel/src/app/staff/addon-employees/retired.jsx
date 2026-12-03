import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Print from 'expo-print';
import { THEME } from '../../../constants/theme';
import { fetchRetiredEmployees } from '../../../services/employeeService';
import {
  exportRetiredEmployeesPdf,
  generateRetiredEmployeesHtml,
} from '../../../utils/pdfGenerator';
import { exportRetiredEmployeesCsv } from '../../../utils/csvGenerator';
import { PaginationBar } from '../../../components/PaginationBar';

export default function RetiredEmployeesScreen() {
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLiveApi, setIsLiveApi] = useState(false);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [recordsPerPage, setRecordsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [natureFilter, setNatureFilter] = useState('all'); // all, Pay-Pension, Contractual
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isColumnsModalOpen, setIsColumnsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Column visibility state
  const [visibleCols, setVisibleCols] = useState({
    employee: true,
    institute: true,
    exitDetails: true,
    contact: true,
  });

  // Export states
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  const [debouncedSearch, setDebouncedSearch] = useState(searchQuery);
  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadData = async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else if (!hasLoaded) setIsLoading(true);

    try {
      const res = await fetchRetiredEmployees({
        search: refresh ? searchQuery : debouncedSearch,
        page: currentPage,
        perPage: recordsPerPage,
        nature: natureFilter === 'all' ? '' : natureFilter,
      });

      setEmployees(res.items || []);
      setIsLiveApi(res.isLive);
      if (res.pagination?.total) {
        setTotalCount(res.pagination.total);
      } else {
        setTotalCount(res.items?.length || 0);
      }
    } catch (err) {
      showToast('Error loading retired employees');
    } finally {
      setHasLoaded(true);
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData(false);
  }, [debouncedSearch, recordsPerPage, currentPage, natureFilter]);

  const handleRefresh = () => {
    loadData(true);
  };

  /* =========================================================================
   * EXPORTS (PDF, CSV, Print)
   * ========================================================================= */
  const handleExportPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    showToast('Generating Retired Employee Directory PDF...');
    try {
      const res = await exportRetiredEmployeesPdf(employees);
      if (res.success) {
        showToast('PDF downloaded / opened in viewer!');
      } else {
        showToast(`PDF Export failed: ${res.error || 'Unknown error'}`);
      }
    } catch (err) {
      showToast('Error generating PDF report');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportCsv = async () => {
    if (isExportingCsv) return;
    setIsExportingCsv(true);
    showToast('Exporting Retired Employee Directory CSV...');
    try {
      const res = await exportRetiredEmployeesCsv(employees);
      if (res.success) {
        showToast('CSV generated and ready to share!');
      } else {
        showToast(`CSV Export failed: ${res.error || 'Unknown error'}`);
      }
    } catch (err) {
      showToast('Error generating CSV');
    } finally {
      setIsExportingCsv(false);
    }
  };

  const handlePrint = async () => {
    if (isPrinting) return;
    setIsPrinting(true);
    showToast('Opening native print spooler...');
    try {
      const html = generateRetiredEmployeesHtml(employees);
      await Print.printAsync({ html });
      showToast('Print request sent!');
    } catch (err) {
      showToast('Print cancelled or unavailable');
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Toast Feedback */}
      {toastMessage && (
        <View style={styles.toastContainer}>
          <Text style={styles.toastText}>✓ {toastMessage}</Text>
        </View>
      )}

      {/* Top Navbar */}
      <View style={styles.topNavbar}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={styles.navTitleContainer}>
          <Text style={styles.navBrandTitle}>UUHF HRMS</Text>
          <Text style={styles.navBrandSub}>HRMS ENTERPRISE PORTAL</Text>
        </View>

        <View style={styles.navRightIcons}>
          <TouchableOpacity
            style={styles.navIconBtn}
            onPress={handleRefresh}
            activeOpacity={0.7}
          >
            <Ionicons name="refresh-outline" size={20} color="#CBD5E1" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Addon Sub-Navigation Pills */}
      <View style={styles.subModuleNav}>
        <TouchableOpacity
          style={styles.subModulePill}
          onPress={() => router.replace('/staff/addon-employees')}
          activeOpacity={0.7}
        >
          <Ionicons name="list-outline" size={14} color="#94A3B8" />
          <Text style={styles.subModulePillText}>Addon Employee Lists</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.subModulePill, styles.subModulePillActive]}
          activeOpacity={0.8}
        >
          <Ionicons name="exit-outline" size={14} color="#FFFFFF" />
          <Text style={[styles.subModulePillText, styles.subModulePillTextActive]}>
            Retired Employee List
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.subModulePill}
          onPress={() => router.push('/staff/addon-employees/import')}
          activeOpacity={0.7}
        >
          <Ionicons name="cloud-upload-outline" size={14} color="#94A3B8" />
          <Text style={styles.subModulePillText}>Import Addon</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.mainScrollView}
        contentContainerStyle={styles.mainScrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#4F46E5"
            colors={['#4F46E5']}
          />
        }
      >
        {/* Purple Hero Card matching Screenshot 1 */}
        <View style={styles.heroCard}>
          <View style={styles.heroLeft}>
            <View style={styles.heroIconBadge}>
              <Ionicons name="person-remove-outline" size={24} color="#EA580C" />
            </View>
            <View style={styles.heroTextContainer}>
              <Text style={styles.heroTitle}>Retired Employee Directory</Text>
              <Text style={styles.heroSubtitle}>
                View employees whose service has ended or retirement date has passed
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.heroFilterBtn}
            onPress={() => setIsFilterModalOpen(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="funnel-outline" size={15} color="#FFFFFF" />
            <Text style={styles.heroFilterBtnText}>Filter Employees</Text>
          </TouchableOpacity>
        </View>

        {/* Table Controls Bar (10 records per page | Search | PDF, CSV, Print, Columns) */}
        <View style={styles.controlsBar}>
          <View style={styles.recordsPerPageWrapper}>
            <View style={styles.dropdownPicker}>
              <Text style={styles.dropdownPickerText}>{recordsPerPage}</Text>
              <Ionicons name="chevron-down" size={14} color="#475569" />
            </View>
            <Text style={styles.recordsPerPageLabel}>records per page</Text>
          </View>

          <View style={styles.searchRow}>
            <Text style={styles.searchLabel}>Search</Text>
            <View style={styles.searchInputWrapper}>
              <TextInput
                style={styles.searchInput}
                placeholder=""
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholderTextColor="#94A3B8"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Action Buttons: PDF (Red), CSV (Green), Print (Cyan), Columns (Purple) */}
          <View style={styles.actionButtonsRow}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.btnPdf]}
              onPress={handleExportPdf}
              activeOpacity={0.8}
              disabled={isExportingPdf}
            >
              <Ionicons name="document-text-outline" size={14} color="#FFFFFF" />
              <Text style={styles.actionBtnText}>
                {isExportingPdf ? '...' : 'PDF'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, styles.btnCsv]}
              onPress={handleExportCsv}
              activeOpacity={0.8}
              disabled={isExportingCsv}
            >
              <Ionicons name="grid-outline" size={14} color="#FFFFFF" />
              <Text style={styles.actionBtnText}>
                {isExportingCsv ? '...' : 'CSV'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, styles.btnPrint]}
              onPress={handlePrint}
              activeOpacity={0.8}
              disabled={isPrinting}
            >
              <Ionicons name="print-outline" size={14} color="#FFFFFF" />
              <Text style={styles.actionBtnText}>
                {isPrinting ? '...' : 'Print'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, styles.btnColumns]}
              onPress={() => setIsColumnsModalOpen(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="options-outline" size={14} color="#FFFFFF" />
              <Text style={styles.actionBtnText}>Columns</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Live / Offline Status Indicator */}
        <View style={styles.statusBar}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isLiveApi ? '#10B981' : '#F59E0B' },
            ]}
          />
          <Text style={styles.statusText}>
            {isLiveApi ? 'Connected to UUHF Live Backend' : 'Offline Mode (Local Cache)'} • {totalCount} records found
          </Text>
        </View>

        {/* Directory Records List */}
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4F46E5" />
            <Text style={styles.loadingText}>Fetching retired employee directory...</Text>
          </View>
        ) : employees.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="file-tray-outline" size={48} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No Retired Employees Found</Text>
            <Text style={styles.emptySubtitle}>
              Try adjusting your search query or reset the filter.
            </Text>
          </View>
        ) : (
          <View style={styles.recordsList}>
            {employees.map((item, index) => {
              const serial = item.serialNo || index + 1;
              return (
                <View key={item.id || index} style={styles.employeeCard}>
                  {/* Top Bar with Serial and Tenure badge */}
                  <View style={styles.cardTopBar}>
                    <View style={styles.serialBadge}>
                      <Text style={styles.serialBadgeText}>#{serial}</Text>
                    </View>

                    {visibleCols.exitDetails && (
                      <View style={styles.tenureBadge}>
                        <Ionicons name="time-outline" size={12} color="#FFFFFF" />
                        <Text style={styles.tenureBadgeText}>
                          {item.tenureStatus || 'Tenure Completed'}
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Section 1: Employee Basic Info */}
                  {visibleCols.employee && (
                    <View style={styles.employeeInfoRow}>
                      <View style={styles.avatarCircle}>
                        <Ionicons name="person" size={26} color="#6366F1" />
                      </View>
                      <View style={styles.nameContainer}>
                        <Text style={styles.empName}>{item.name || item.fullName}</Text>
                        <View style={styles.empUidRow}>
                          <Text style={styles.empUidText}>
                            UID: <Text style={styles.empUidValue}>{item.uid}</Text>
                          </Text>
                          <Text style={styles.empGenderText}>Gender: {item.gender || 'Male'}</Text>
                        </View>
                      </View>
                    </View>
                  )}

                  <View style={styles.divider} />

                  {/* Section 2: Institute / College / University */}
                  {visibleCols.institute && (
                    <View style={styles.instituteSection}>
                      <View style={styles.detailRow}>
                        <Text style={styles.fieldLabel}>College/Institute/University:</Text>
                        <Text style={styles.fieldValue}>{item.college || 'VCSG UUHF'}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.fieldLabel}>Department:</Text>
                        <Text style={styles.fieldValue}>{item.department || 'N/A'}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.fieldLabel}>Designation:</Text>
                        <Text style={styles.fieldValue}>{item.designation || 'N/A'}</Text>
                      </View>
                    </View>
                  )}

                  <View style={styles.divider} />

                  {/* Section 3: Exit & Tenure Details */}
                  {visibleCols.exitDetails && (
                    <View style={styles.exitSection}>
                      <View style={styles.detailRow}>
                        <Text style={styles.fieldLabel}>Nature:</Text>
                        <Text style={styles.fieldValueDark}>{item.nature || 'Pay-Pension'}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.fieldLabel}>Exit Date:</Text>
                        <Text style={styles.exitDateValue}>
                          {item.exitDate || item.retirement_date || 'N/A'}
                        </Text>
                      </View>
                    </View>
                  )}

                  <View style={styles.divider} />

                  {/* Section 4: Contact Information */}
                  {visibleCols.contact && (
                    <View style={styles.contactSection}>
                      {item.email ? (
                        <View style={styles.contactItem}>
                          <Ionicons name="mail-outline" size={14} color="#0891B2" />
                          <Text style={styles.contactText}>{item.email}</Text>
                        </View>
                      ) : null}
                      {item.phone || item.contactNo ? (
                        <View style={styles.contactItem}>
                          <Ionicons name="call-outline" size={14} color="#0891B2" />
                          <Text style={styles.contactText}>{item.phone || item.contactNo}</Text>
                        </View>
                      ) : null}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* Responsive Pagination Bar */}
        {!isLoading && totalCount > 0 && (
          <PaginationBar
            currentPage={currentPage}
            totalItems={totalCount}
            pageSize={recordsPerPage}
            onPageChange={(p) => setCurrentPage(p)}
            onPageSizeChange={(sz) => {
              setRecordsPerPage(sz);
              setCurrentPage(1);
            }}
            pageSizeOptions={[10, 25, 50]}
          />
        )}
      </ScrollView>

      {/* Filter Modal */}
      <Modal
        visible={isFilterModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsFilterModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <Ionicons name="funnel" size={20} color="#06B6D4" />
                <Text style={styles.modalTitle}>Filter Retired Employees</Text>
              </View>
              <TouchableOpacity onPress={() => setIsFilterModalOpen(false)}>
                <Ionicons name="close" size={22} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <Text style={styles.filterSectionTitle}>Nature of Employment</Text>
            <View style={styles.filterOptionsGrid}>
              {[
                { label: 'All Categories', value: 'all' },
                { label: 'Pay-Pension', value: 'Pay-Pension' },
                { label: 'Contractual', value: 'Contractual' },
              ].map((opt) => (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.filterChip,
                    natureFilter === opt.value && styles.filterChipActive,
                  ]}
                  onPress={() => setNatureFilter(opt.value)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      natureFilter === opt.value && styles.filterChipTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActionsRow}>
              <TouchableOpacity
                style={styles.modalResetBtn}
                onPress={() => {
                  setNatureFilter('all');
                  setSearchQuery('');
                  setIsFilterModalOpen(false);
                }}
              >
                <Text style={styles.modalResetBtnText}>Reset Filter</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalApplyBtn}
                onPress={() => setIsFilterModalOpen(false)}
              >
                <Text style={styles.modalApplyBtnText}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Columns Visibility Modal */}
      <Modal
        visible={isColumnsModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsColumnsModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <Ionicons name="options" size={20} color="#4F46E5" />
                <Text style={styles.modalTitle}>Toggle Column Visibility</Text>
              </View>
              <TouchableOpacity onPress={() => setIsColumnsModalOpen(false)}>
                <Ionicons name="close" size={22} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <View style={styles.columnTogglesList}>
              {[
                { key: 'employee', label: 'Employee Profile & UID' },
                { key: 'institute', label: 'Institute / College / Dept / Designation' },
                { key: 'exitDetails', label: 'Exit & Tenure Details' },
                { key: 'contact', label: 'Contact (Email & Mobile)' },
              ].map((col) => (
                <TouchableOpacity
                  key={col.key}
                  style={styles.toggleRow}
                  onPress={() =>
                    setVisibleCols((prev) => ({
                      ...prev,
                      [col.key]: !prev[col.key],
                    }))
                  }
                >
                  <Text style={styles.toggleLabel}>{col.label}</Text>
                  <Ionicons
                    name={visibleCols[col.key] ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={visibleCols[col.key] ? '#4F46E5' : '#94A3B8'}
                  />
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.modalApplyBtn}
              onPress={() => setIsColumnsModalOpen(false)}
            >
              <Text style={styles.modalApplyBtnText}>Done</Text>
            </TouchableOpacity>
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
  toastContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    left: 20,
    right: 20,
    backgroundColor: '#10B981',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    zIndex: 9999,
    ...THEME.shadows.md,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  topNavbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0F172A',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitleContainer: {
    alignItems: 'center',
  },
  navBrandTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  navBrandSub: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 1.2,
  },
  navRightIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subModuleNav: {
    flexDirection: 'row',
    backgroundColor: '#1E293B',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  subModulePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#0F172A',
    gap: 5,
  },
  subModulePillActive: {
    backgroundColor: '#4F46E5',
  },
  subModulePillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
  },
  subModulePillTextActive: {
    color: '#FFFFFF',
  },
  mainScrollView: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  mainScrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 14,
  },
  heroCard: {
    backgroundColor: '#4338CA',
    borderRadius: 16,
    padding: 18,
    gap: 14,
    ...THEME.shadows.md,
  },
  heroLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...THEME.shadows.sm,
  },
  heroTextContainer: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroSubtitle: {
    fontSize: 12,
    color: '#C7D2FE',
    marginTop: 2,
    lineHeight: 16,
  },
  heroFilterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#06B6D4',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignSelf: 'flex-start',
    gap: 6,
  },
  heroFilterBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  controlsBar: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...THEME.shadows.sm,
  },
  recordsPerPageWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dropdownPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6366F1',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 6,
  },
  dropdownPickerText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  recordsPerPageLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  searchInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 36,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    paddingVertical: 0,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 4,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 4,
  },
  btnPdf: {
    backgroundColor: '#DC2626',
  },
  btnCsv: {
    backgroundColor: '#10B981',
  },
  btnPrint: {
    backgroundColor: '#0284C7',
  },
  btnColumns: {
    backgroundColor: '#6366F1',
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 4,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
  recordsList: {
    gap: 12,
  },
  employeeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 10,
    ...THEME.shadows.sm,
  },
  cardTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  serialBadge: {
    backgroundColor: '#F1F5F9',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  serialBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#475569',
  },
  tenureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EA580C',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 12,
    gap: 4,
  },
  tenureBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  employeeInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#C7D2FE',
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameContainer: {
    flex: 1,
  },
  empName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  empUidRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 2,
  },
  empUidText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  empUidValue: {
    color: '#0284C7',
    fontWeight: '700',
  },
  empGenderText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  instituteSection: {
    gap: 4,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0891B2',
  },
  fieldValue: {
    fontSize: 11,
    color: '#334155',
    fontWeight: '500',
    flex: 1,
  },
  fieldValueDark: {
    fontSize: 11,
    color: '#0F172A',
    fontWeight: '700',
  },
  exitSection: {
    gap: 4,
  },
  exitDateValue: {
    fontSize: 11,
    color: '#0284C7',
    fontWeight: '700',
  },
  contactSection: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  contactText: {
    fontSize: 11,
    color: '#334155',
    fontWeight: '600',
  },
  loadingContainer: {
    paddingVertical: 50,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  emptyContainer: {
    paddingVertical: 50,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    gap: 16,
    ...THEME.shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  filterSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginTop: 4,
  },
  filterOptionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipActive: {
    backgroundColor: '#06B6D4',
    borderColor: '#06B6D4',
  },
  filterChipText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  modalActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 8,
  },
  modalResetBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  modalResetBtnText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '700',
  },
  modalApplyBtn: {
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: '#4F46E5',
  },
  modalApplyBtnText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  columnTogglesList: {
    gap: 12,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  toggleLabel: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '600',
    flex: 1,
  },
});
