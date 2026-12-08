import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  RefreshControl,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Print from 'expo-print';
import { THEME } from '../../../constants/theme';
import { INSTITUTION_INFO } from '../../../constants/mockData';
import {
  fetchAddonEmployees,
  uploadRelievingLetter,
  createAddonEmployee,
} from '../../../services/employeeService';
import { pickDocument } from '../../../utils/filePicker';
import {
  exportAddonEmployeesPdf,
  generateAddonEmployeesHtml,
} from '../../../utils/pdfGenerator';
import { exportAddonEmployeesCsv } from '../../../utils/csvGenerator';
import { PaginationBar } from '../../../components/PaginationBar';

export default function AddonEmployeesScreen() {
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLiveApi, setIsLiveApi] = useState(false);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [recordsPerPage, setRecordsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(516);
  const [activeFilter, setActiveFilter] = useState('all'); // all, uploaded, pending
  const [toastMessage, setToastMessage] = useState(null);

  // Export states
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  // Relieving Letter Upload Modal
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedEmpForUpload, setSelectedEmpForUpload] = useState(null);
  const [uploadFileName, setUploadFileName] = useState('');
  const [uploadRemarks, setUploadRemarks] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // Add Employee Modal (matches Laravel EmployeeController::store)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newEmpForm, setNewEmpForm] = useState({
    prefix: 'Mr.',
    firstName: '',
    lastName: '',
    fatherName: '',
    motherName: '',
    uid: '',
    dob: '',
    gender: 'Male',
    college: 'VCSG UUHF',
    department: 'Director Research Office',
    designation: 'Staff',
    employeeType: 'Non-Teaching',
    status: 'Regular',
    joiningDate: '',
    officeShift: 'General Shift',
    pensionType: 'NPS',
    pfNumber: '',
    email: '',
    phone: '',
    role: 'EMPLOYEE',
    password: '',
  });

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
      const res = await fetchAddonEmployees({
        search: refresh ? searchQuery : debouncedSearch,
        page: currentPage,
        perPage: recordsPerPage,
      });

      setEmployees(res.items || []);
      setIsLiveApi(res.isLive);
      if (res.pagination?.total) {
        setTotalCount(res.pagination.total);
      }
    } catch (err) {
      showToast('Error loading addon employees');
    } finally {
      setHasLoaded(true);
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData(false);
  }, [debouncedSearch, recordsPerPage, currentPage]);

  const handleRefresh = () => {
    loadData(true);
  };

  // Filtered displayed records
  const displayedEmployees = useMemo(() => {
    if (!employees) return [];
    if (activeFilter === 'all') return employees;
    if (activeFilter === 'uploaded') {
      return employees.filter((e) => e.hasRelievingLetter || e.relieving_letter);
    }
    if (activeFilter === 'pending') {
      return employees.filter((e) => !e.hasRelievingLetter && !e.relieving_letter);
    }
    return employees;
  }, [employees, activeFilter]);

  /* =========================================================================
   * ACTION: REDIRECT TO FULL SERVICE DOSSIER SCREEN (from User Request)
   * ========================================================================= */
  const handleEditDossier = (item) => {
    showToast(`Opening Service Dossier: ${item.name || item.full_name}...`);
    // Redirects to /staff/employees/[id] passing employee metadata so screen populates instantly
    router.push({
      pathname: `/staff/employees/${item.id}`,
      params: {
        id: String(item.id),
        name: item.name || item.full_name || '',
        designation: item.designation || '',
        department: item.department || '',
        college: item.college || item.institute || '',
        uid: item.uid || item.staffCode || '',
        email: item.email || '',
        phone: item.phone || item.mobile || '',
        gender: item.gender || '',
        status: item.status || 'Active',
      },
    });
  };

  /* =========================================================================
   * EXPORTS (PDF, CSV, Print)
   * ========================================================================= */
  const handleExportPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    showToast('Generating Addon Employee Directory PDF...');
    try {
      const res = await exportAddonEmployeesPdf(displayedEmployees);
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
    showToast('Exporting Addon Employee Directory CSV...');
    try {
      const res = await exportAddonEmployeesCsv(displayedEmployees);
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
      const html = generateAddonEmployeesHtml(displayedEmployees);
      await Print.printAsync({ html });
      showToast('Print request sent!');
    } catch (err) {
      showToast('Print cancelled or unavailable');
    } finally {
      setIsPrinting(false);
    }
  };

  /* =========================================================================
   * RELIEVING LETTER UPLOAD
   * ========================================================================= */
  const handleOpenUploadModal = (item) => {
    setSelectedEmpForUpload(item);
    setUploadFileName('');
    setUploadRemarks('');
    setIsUploadModalOpen(true);
  };

  const handlePickRelievingDocument = async () => {
    try {
      const doc = await pickDocument();
      if (doc && doc.name) {
        setUploadFileName(doc.name);
        showToast(`Selected file: ${doc.name}`);
      }
    } catch (err) {
      showToast('Error selecting document');
    }
  };

  const handleConfirmUpload = async () => {
    if (!uploadFileName) {
      showToast('Please choose a relieving letter file to upload');
      return;
    }

    setIsUploading(true);
    try {
      const res = await uploadRelievingLetter(selectedEmpForUpload.id, uploadFileName);
      showToast('✓ Relieving letter uploaded successfully!');

      // Update in local state
      setEmployees((prev) =>
        prev.map((e) =>
          e.id === selectedEmpForUpload.id
            ? {
                ...e,
                hasRelievingLetter: true,
                relievingStatus: 'Uploaded',
                relievingLetter: uploadFileName,
              }
            : e
        )
      );
      setIsUploadModalOpen(false);
    } catch (err) {
      showToast('Error uploading relieving letter');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Dynamic Toast Feedback */}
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
          style={[styles.subModulePill, styles.subModulePillActive]}
          activeOpacity={0.8}
        >
          <Ionicons name="list-outline" size={14} color="#FFFFFF" />
          <Text style={[styles.subModulePillText, styles.subModulePillTextActive]}>
            Addon Employee Lists
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.subModulePill}
          onPress={() => router.push('/staff/addon-employees/retired')}
          activeOpacity={0.7}
        >
          <Ionicons name="exit-outline" size={14} color="#94A3B8" />
          <Text style={styles.subModulePillText}>Retired Employee List</Text>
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
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews={Platform.OS === 'android'}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#4F46E5"
            colors={['#4F46E5']}
          />
        }
      >
        {/* Purple Hero Card matching Screenshot 2 */}
        <View style={styles.heroCard}>
          <View style={styles.heroLeft}>
            <View style={styles.heroIconBadge}>
              <Ionicons name="card" size={24} color="#4F46E5" />
            </View>
            <View style={styles.heroTextContainer}>
              <Text style={styles.heroTitle}>Addon Employee Directory</Text>
              <Text style={styles.heroSubtitle}>
                Manage, search, and filter all registered institution employees
              </Text>
            </View>
          </View>

          {/* 3 Action Buttons on Top Row: + Add Employee (Green), Filter (Cyan), Import (Orange) */}
          <View style={styles.heroButtonsRow}>
            <TouchableOpacity
              style={[styles.heroBtn, styles.heroBtnAdd]}
              onPress={() => setIsAddModalOpen(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="add" size={16} color="#FFFFFF" />
              <Text style={styles.heroBtnText}>Add Employee</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.heroBtn, styles.heroBtnFilter]}
              onPress={() =>
                setActiveFilter((prev) => (prev === 'all' ? 'pending' : 'all'))
              }
              activeOpacity={0.8}
            >
              <Ionicons name="filter" size={15} color="#FFFFFF" />
              <Text style={styles.heroBtnText}>Filter Employees</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.heroBtn, styles.heroBtnImport]}
              onPress={() => router.push('/staff/addon-employees/import')}
              activeOpacity={0.8}
            >
              <Ionicons name="cloud-upload" size={15} color="#FFFFFF" />
              <Text style={styles.heroBtnText}>Import Employees</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Toolbar & Controls */}
        <View style={styles.toolbarCard}>
          {/* Top Row: Records per page & Search */}
          <View style={styles.toolbarTopRow}>
            <View style={styles.recordsPill}>
              <Text style={styles.recordsPillText}>10</Text>
              <Ionicons name="chevron-down" size={14} color="#64748B" />
              <Text style={styles.recordsPillLabel}>records per page</Text>
            </View>

            <View style={styles.searchBox}>
              <Ionicons name="search" size={16} color="#94A3B8" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search..."
                placeholderTextColor="#94A3B8"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Export Buttons: PDF, CSV, Print, Columns */}
          <View style={styles.exportButtonsRow}>
            <TouchableOpacity
              style={[styles.exportBtn, styles.pdfBtn]}
              onPress={handleExportPdf}
              activeOpacity={0.8}
              disabled={isExportingPdf}
            >
              {isExportingPdf ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="document-text" size={14} color="#FFFFFF" />
                  <Text style={styles.exportBtnText}>PDF</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.exportBtn, styles.csvBtn]}
              onPress={handleExportCsv}
              activeOpacity={0.8}
              disabled={isExportingCsv}
            >
              {isExportingCsv ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="grid" size={14} color="#FFFFFF" />
                  <Text style={styles.exportBtnText}>CSV</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.exportBtn, styles.printBtn]}
              onPress={handlePrint}
              activeOpacity={0.8}
              disabled={isPrinting}
            >
              {isPrinting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="print" size={14} color="#FFFFFF" />
                  <Text style={styles.exportBtnText}>Print</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.exportBtn, styles.columnsBtn]}
              onPress={() => showToast('Displaying all 6 core employee columns')}
              activeOpacity={0.8}
            >
              <Ionicons name="options-outline" size={14} color="#FFFFFF" />
              <Text style={styles.exportBtnText}>Columns</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Filter Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterTabsContainer}>
          <TouchableOpacity
            style={[styles.filterTab, activeFilter === 'all' && styles.filterTabActive]}
            onPress={() => setActiveFilter('all')}
          >
            <Text style={[styles.filterTabText, activeFilter === 'all' && styles.filterTabTextActive]}>
              All ({totalCount})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, activeFilter === 'uploaded' && styles.filterTabActive]}
            onPress={() => setActiveFilter('uploaded')}
          >
            <Text style={[styles.filterTabText, activeFilter === 'uploaded' && styles.filterTabTextActive]}>
              Relieving Letter Uploaded
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, activeFilter === 'pending' && styles.filterTabActive]}
            onPress={() => setActiveFilter('pending')}
          >
            <Text style={[styles.filterTabText, activeFilter === 'pending' && styles.filterTabTextActive]}>
              Pending Relieving Letter
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* List Section */}
        {isLoading && !isRefreshing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4F46E5" />
            <Text style={styles.loadingText}>Loading Addon Employee Directory...</Text>
          </View>
        ) : displayedEmployees.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={48} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No Employees Found</Text>
            <Text style={styles.emptySub}>Try searching with a different term.</Text>
          </View>
        ) : (
          <View style={styles.cardsContainer}>
            {displayedEmployees.map((item, index) => {
              const serial = item.serialNo || item.serial_no || index + 1;
              const name = item.name || item.full_name || 'Staff Member';
              const uid = item.uid || item.username || 'N/A';
              const gender = item.gender || 'Male';
              const college = item.college || 'VCSG UUHF';
              const dept = item.department || 'General Section';
              const desig = item.designation || 'Staff';
              const email = item.email || '';
              const phone = item.phone || item.contactNo || item.contact_no || '';
              const hasLetter = item.hasRelievingLetter || !!item.relieving_letter;

              return (
                <View key={item.id || index} style={styles.employeeCard}>
                  {/* Top Bar: S.NO, Avatar, Name & UID, Edit Action */}
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.headerLeft}>
                      <View style={styles.serialBadge}>
                        <Text style={styles.serialText}>#{serial}</Text>
                      </View>

                      {/* Photo / Avatar */}
                      <View style={styles.avatarWrapper}>
                        {item.avatarUrl ? (
                          <Image
                            source={{ uri: item.avatarUrl }}
                            style={styles.avatarImage}
                          />
                        ) : (
                          <Ionicons name="person-circle" size={44} color="#4F46E5" />
                        )}
                      </View>

                      <View style={styles.nameBox}>
                        <Text style={styles.employeeName} numberOfLines={1}>
                          {name}
                        </Text>
                        <Text style={styles.uidLine}>
                          <Text style={styles.uidLabel}>UID: </Text>
                          <Text style={styles.uidValue}>{uid}</Text>
                        </Text>
                        <Text style={styles.genderLine}>
                          <Text style={styles.genderLabel}>Gender: </Text>
                          <Text style={styles.genderValue}>{gender}</Text>
                        </Text>
                      </View>
                    </View>

                    {/* ACTION BUTTON (PURPLE EDIT PENCIL) -> REDIRECTS TO FULL DOSSIER /staff/employees/[id] */}
                    <TouchableOpacity
                      style={styles.editActionBtn}
                      onPress={() => handleEditDossier(item)}
                      activeOpacity={0.7}
                      title="View / Edit Details"
                    >
                      <Ionicons name="pencil" size={17} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>

                  {/* Organization & Hierarchy Box matching Screenshot 2 */}
                  <View style={styles.orgInfoBox}>
                    <View style={styles.orgRow}>
                      <Text style={styles.orgLabel}>College/Institute/University:</Text>
                      <Text style={styles.orgCollegeValue} numberOfLines={1}>
                        {college}
                      </Text>
                    </View>
                    <View style={styles.orgRow}>
                      <Text style={styles.orgLabel}>Department:</Text>
                      <Text style={styles.orgValue} numberOfLines={1}>
                        {dept}
                      </Text>
                    </View>
                    <View style={styles.orgRow}>
                      <Text style={styles.orgLabel}>Designation:</Text>
                      <Text style={styles.orgValue} numberOfLines={1}>
                        {desig}
                      </Text>
                    </View>
                  </View>

                  {/* Contact Details */}
                  <View style={styles.contactCard}>
                    {email ? (
                      <View style={styles.contactItem}>
                        <Ionicons name="mail" size={14} color="#0284C7" />
                        <Text style={styles.contactText} numberOfLines={1}>
                          {email}
                        </Text>
                      </View>
                    ) : null}

                    {phone ? (
                      <View style={styles.contactItem}>
                        <Ionicons name="call" size={14} color="#10B981" />
                        <Text style={styles.contactText}>{phone}</Text>
                      </View>
                    ) : null}

                    {item.whatsapp ? (
                      <View style={styles.contactItem}>
                        <Ionicons name="logo-whatsapp" size={14} color="#16A34A" />
                        <Text style={styles.whatsappText} numberOfLines={1}>
                          WhatsApp Connected
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Relieving Letter (कार्यमुक्ति पत्र) Section matching Screenshot 2 */}
                  <View style={styles.relievingSection}>
                    <View style={styles.relievingLeft}>
                      <Text style={styles.relievingHeading}>
                        RELIEVING LETTER (कार्यमुक्ति पत्र)
                      </Text>
                      <View
                        style={[
                          styles.relievingBadge,
                          hasLetter && styles.relievingBadgeUploaded,
                        ]}
                      >
                        <Ionicons
                          name={hasLetter ? 'checkmark-circle' : 'time-outline'}
                          size={12}
                          color={hasLetter ? '#0D9488' : '#64748B'}
                        />
                        <Text
                          style={[
                            styles.relievingBadgeText,
                            hasLetter && styles.relievingBadgeTextUploaded,
                          ]}
                        >
                          {hasLetter ? 'Uploaded' : 'Not Uploaded'}
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      style={[
                        styles.uploadRelievingBtn,
                        hasLetter && styles.uploadRelievingBtnDone,
                      ]}
                      onPress={() => handleOpenUploadModal(item)}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name={hasLetter ? 'document-text-outline' : 'cloud-upload-outline'}
                        size={14}
                        color="#FFFFFF"
                      />
                      <Text style={styles.uploadRelievingBtnText}>
                        {hasLetter ? 'Update Letter' : 'Upload'}
                      </Text>
                    </TouchableOpacity>
                  </View>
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

        {/* Footer */}
        <View style={styles.footerContainer}>
          <Text style={styles.footerBrand}>© {INSTITUTION_INFO.name}</Text>
          <Text style={styles.footerDevelopedBy}>
            Developed by {INSTITUTION_INFO.shortCampus}
          </Text>
          <Text style={styles.footerDomain}>{INSTITUTION_INFO.portalDomain}</Text>
        </View>
      </ScrollView>

      {/* =========================================================================
       * MODAL: RELIEVING LETTER UPLOAD
       * ========================================================================= */}
      <Modal
        visible={isUploadModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsUploadModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.uploadModalCard}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Upload Relieving Letter</Text>
              <TouchableOpacity
                onPress={() => setIsUploadModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {selectedEmpForUpload && (
              <View style={styles.uploadModalBody}>
                <Text style={styles.uploadEmpName}>
                  {selectedEmpForUpload.name || selectedEmpForUpload.full_name}
                </Text>
                <Text style={styles.uploadEmpUid}>
                  UID: {selectedEmpForUpload.uid}
                </Text>

                <TouchableOpacity
                  style={styles.filePickerButton}
                  onPress={handlePickRelievingDocument}
                  activeOpacity={0.7}
                >
                  <Ionicons name="document-attach" size={24} color="#4F46E5" />
                  <Text style={styles.filePickerButtonText}>
                    {uploadFileName || 'Select Relieving Letter (PDF / DOC)'}
                  </Text>
                </TouchableOpacity>

                <TextInput
                  style={styles.remarksInput}
                  placeholder="Relieving remarks (optional)"
                  placeholderTextColor="#94A3B8"
                  value={uploadRemarks}
                  onChangeText={setUploadRemarks}
                />

                <View style={styles.uploadModalActions}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => setIsUploadModalOpen(false)}
                    disabled={isUploading}
                  >
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.confirmUploadBtn}
                    onPress={handleConfirmUpload}
                    disabled={isUploading}
                  >
                    {isUploading ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.confirmUploadBtnText}>Upload Letter</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* =========================================================================
       * MODAL: ADD EMPLOYEE (Header + Add Employee Button)
       * ========================================================================= */}
      <Modal
        visible={isAddModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsAddModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.uploadModalCard}>
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add Employee</Text>
              <TouchableOpacity
                onPress={() => setIsAddModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ padding: 18, maxHeight: 460 }}>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Title / Prefix *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Mr. / Ms. / Dr."
                  placeholderTextColor="#94A3B8"
                  value={newEmpForm.prefix}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, prefix: v }))}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>First Name *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="First Name"
                  placeholderTextColor="#94A3B8"
                  value={newEmpForm.firstName}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, firstName: v }))}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Last Name</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Last Name"
                  placeholderTextColor="#94A3B8"
                  value={newEmpForm.lastName}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, lastName: v }))}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Father / Husband Name</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Father / Husband Name"
                  placeholderTextColor="#94A3B8"
                  value={newEmpForm.fatherName}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, fatherName: v }))}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Mother Name</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Mother Name"
                  placeholderTextColor="#94A3B8"
                  value={newEmpForm.motherName}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, motherName: v }))}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>UID (Unique Identity) *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="UNIQUE VALUE"
                  placeholderTextColor="#94A3B8"
                  value={newEmpForm.uid}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, uid: v }))}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Date of Birth (DD-MM-YYYY) *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="15-05-1985"
                  placeholderTextColor="#94A3B8"
                  value={newEmpForm.dob}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, dob: v }))}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Gender *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Male / Female"
                  placeholderTextColor="#94A3B8"
                  value={newEmpForm.gender}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, gender: v }))}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Institute / College / University *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="VCSG UUHF / College of Horticulture"
                  placeholderTextColor="#94A3B8"
                  value={newEmpForm.college}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, college: v }))}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Department *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Department Name"
                  placeholderTextColor="#94A3B8"
                  value={newEmpForm.department}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, department: v }))}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Designation *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Designation"
                  placeholderTextColor="#94A3B8"
                  value={newEmpForm.designation}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, designation: v }))}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Employee Category / Nature *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Teaching / Non-Teaching"
                  placeholderTextColor="#94A3B8"
                  value={newEmpForm.employeeType}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, employeeType: v }))}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Employment Status *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Regular / Contractual / Work Charge"
                  placeholderTextColor="#94A3B8"
                  value={newEmpForm.status}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, status: v }))}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Joining Date (DD-MM-YYYY) *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="01-07-2020"
                  placeholderTextColor="#94A3B8"
                  value={newEmpForm.joiningDate}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, joiningDate: v }))}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Office Shift</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="General Shift"
                  placeholderTextColor="#94A3B8"
                  value={newEmpForm.officeShift}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, officeShift: v }))}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Pension Type & PF/PRAN Number</Text>
                <TextInput
                  style={[styles.formInput, { marginBottom: 8 }]}
                  placeholder="NPS / GPF"
                  placeholderTextColor="#94A3B8"
                  value={newEmpForm.pensionType}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, pensionType: v }))}
                />
                <TextInput
                  style={styles.formInput}
                  placeholder="PF / PRAN Number"
                  placeholderTextColor="#94A3B8"
                  value={newEmpForm.pfNumber}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, pfNumber: v }))}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Email *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="example@vcsguuhf.ac.in"
                  placeholderTextColor="#94A3B8"
                  value={newEmpForm.email}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, email: v }))}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Phone *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Contact Number"
                  placeholderTextColor="#94A3B8"
                  value={newEmpForm.phone}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, phone: v }))}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Password *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Minimum 4 characters"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry
                  value={newEmpForm.password}
                  onChangeText={(v) => setNewEmpForm((p) => ({ ...p, password: v }))}
                />
              </View>

              <View style={styles.uploadModalActions}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setIsAddModalOpen(false)}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.confirmUploadBtn}
                  onPress={async () => {
                    if (!newEmpForm.firstName.trim() || !newEmpForm.uid.trim() || !newEmpForm.phone.trim()) {
                      showToast('Please fill required fields (First Name, UID & Phone)');
                      return;
                    }
                    try {
                      showToast('Saving employee record...');
                      const res = await createAddonEmployee(newEmpForm);
                      if (res && res.success) {
                        showToast('✓ Employee record added successfully!');
                        if (res.data) {
                          setEmployees((prev) => [res.data, ...prev]);
                          setTotalCount((c) => c + 1);
                        }
                        setIsAddModalOpen(false);
                        setNewEmpForm({
                          prefix: 'Mr.',
                          firstName: '',
                          lastName: '',
                          fatherName: '',
                          motherName: '',
                          uid: '',
                          dob: '',
                          gender: 'Male',
                          college: 'VCSG UUHF',
                          department: 'Director Research Office',
                          designation: 'Staff',
                          employeeType: 'Non-Teaching',
                          status: 'Regular',
                          joiningDate: '',
                          officeShift: 'General Shift',
                          pensionType: 'NPS',
                          pfNumber: '',
                          email: '',
                          phone: '',
                          role: 'EMPLOYEE',
                          password: '',
                        });
                      } else {
                        showToast(res?.message || 'Failed to add employee');
                      }
                    } catch (err) {
                      showToast('Error saving employee record');
                    }
                  }}
                >
                  <Text style={styles.confirmUploadBtnText}>Save</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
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
    top: Platform.OS === 'ios' ? 52 : 36,
    left: 20,
    right: 20,
    zIndex: 9999,
    backgroundColor: '#1E1B4B',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#4F46E5',
    ...THEME.shadows.lg,
  },
  toastText: {
    color: '#34D399',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  topNavbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#0F172A',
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
    flex: 1,
    marginLeft: 12,
  },
  navBrandTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  navBrandSub: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#94A3B8',
    letterSpacing: 0.8,
  },
  navRightIcons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  navIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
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
  },

  /* Purple Hero Card matching Screenshot 2 */
  heroCard: {
    backgroundColor: '#4F46E5',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    ...THEME.shadows.md,
  },
  heroLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  heroIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    ...THEME.shadows.sm,
  },
  heroTextContainer: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  heroSubtitle: {
    fontSize: 11.5,
    color: '#C7D2FE',
    lineHeight: 16,
  },
  heroButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  heroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 4,
  },
  heroBtnAdd: {
    backgroundColor: '#10B981',
  },
  heroBtnFilter: {
    backgroundColor: '#0284C7',
  },
  heroBtnImport: {
    backgroundColor: '#F59E0B',
  },
  heroBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },

  /* Action Toolbar */
  toolbarCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...THEME.shadows.sm,
  },
  toolbarTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 10,
  },
  recordsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  recordsPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
    marginRight: 4,
  },
  recordsPillLabel: {
    fontSize: 11,
    color: '#64748B',
    marginLeft: 6,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: Platform.OS === 'ios' ? 7 : 4,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#1E293B',
    marginLeft: 6,
  },
  exportButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  pdfBtn: {
    backgroundColor: '#EF4444',
  },
  csvBtn: {
    backgroundColor: '#10B981',
  },
  printBtn: {
    backgroundColor: '#0284C7',
  },
  columnsBtn: {
    backgroundColor: '#4F46E5',
  },
  exportBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  /* Filter Tabs */
  filterTabsContainer: {
    flexDirection: 'row',
    marginBottom: 14,
    gap: 8,
  },
  filterTab: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#E2E8F0',
  },
  filterTabActive: {
    backgroundColor: '#4F46E5',
  },
  filterTabText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#475569',
  },
  filterTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  /* Loading & Empty */
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: '#64748B',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 12,
  },
  emptySub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 6,
  },

  /* Employee Cards */
  cardsContainer: {
    gap: 12,
  },
  employeeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...THEME.shadows.sm,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  serialBadge: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  serialText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
  },
  avatarWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    borderWidth: 1.5,
    borderColor: '#C7D2FE',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  nameBox: {
    flex: 1,
  },
  employeeName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 2,
  },
  uidLine: {
    fontSize: 11,
    color: '#475569',
  },
  uidLabel: {
    fontWeight: '700',
    color: '#0284C7',
  },
  uidValue: {
    fontWeight: '600',
    color: '#1E293B',
  },
  genderLine: {
    fontSize: 10.5,
    color: '#64748B',
    marginTop: 1,
  },
  genderLabel: {
    fontWeight: '600',
  },
  genderValue: {
    fontWeight: '500',
  },

  /* Action Button (Purple Edit icon) */
  editActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
    ...THEME.shadows.sm,
  },

  /* Org Info Box */
  orgInfoBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    gap: 4,
  },
  orgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  orgLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  orgCollegeValue: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0284C7',
    maxWidth: '55%',
    textAlign: 'right',
  },
  orgValue: {
    fontSize: 11.5,
    color: '#1E293B',
    fontWeight: '600',
    maxWidth: '55%',
    textAlign: 'right',
  },

  /* Contact Card */
  contactCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    gap: 6,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  contactText: {
    fontSize: 11.5,
    color: '#334155',
    fontWeight: '500',
  },
  whatsappText: {
    fontSize: 11,
    color: '#16A34A',
    fontWeight: '600',
  },

  /* Relieving Letter Section */
  relievingSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  relievingLeft: {
    flex: 1,
  },
  relievingHeading: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    marginBottom: 4,
    letterSpacing: 0.3,
  },
  relievingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    alignSelf: 'flex-start',
    gap: 4,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  relievingBadgeUploaded: {
    backgroundColor: '#E6F7F5',
    borderColor: '#CCFBF1',
  },
  relievingBadgeText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#64748B',
  },
  relievingBadgeTextUploaded: {
    color: '#0D9488',
  },
  uploadRelievingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 4,
  },
  uploadRelievingBtnDone: {
    backgroundColor: '#0D9488',
  },
  uploadRelievingBtnText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },

  /* Modal Common */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  uploadModalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    ...THEME.shadows.lg,
  },
  modalHeaderPurple: {
    backgroundColor: '#4F46E5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  modalHeaderTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadModalBody: {
    padding: 18,
  },
  uploadEmpName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 2,
  },
  uploadEmpUid: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 16,
  },
  filePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF2FF',
    borderWidth: 1.5,
    borderColor: '#C7D2FE',
    borderStyle: 'dashed',
    borderRadius: 10,
    paddingVertical: 20,
    paddingHorizontal: 14,
    gap: 10,
    marginBottom: 14,
  },
  filePickerButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3730A3',
  },
  remarksInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#1E293B',
    marginBottom: 16,
  },
  uploadModalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  confirmUploadBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
  },
  confirmUploadBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* Add modal form */
  formGroup: {
    marginBottom: 12,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 5,
  },
  formInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    fontSize: 13,
    color: '#1E293B',
  },

  /* Footer */
  footerContainer: {
    alignItems: 'center',
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  footerBrand: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  footerDevelopedBy: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  footerDomain: {
    fontSize: 10.5,
    color: '#4F46E5',
    marginTop: 2,
    fontWeight: '600',
  },
});
