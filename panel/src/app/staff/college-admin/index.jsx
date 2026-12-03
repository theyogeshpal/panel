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
  fetchCollegeAdmins,
  fetchConstituentColleges,
  createCollegeAdmin,
  updateCollegeAdmin,
  deleteCollegeAdmin,
} from '../../../services/collegeAdminService';
import {
  exportCollegeAdminsPdf,
  generateCollegeAdminsHtml,
} from '../../../utils/pdfGenerator';
import { exportCollegeAdminsCsv } from '../../../utils/csvGenerator';
import { PaginationBar } from '../../../components/PaginationBar';

export default function CollegeAdminScreen() {
  const [admins, setAdmins] = useState([]);
  const [collegesList, setCollegesList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLiveApi, setIsLiveApi] = useState(false);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [recordsPerPage, setRecordsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(7);
  const [statusFilter, setStatusFilter] = useState('all'); // all, active, inactive
  const [toastMessage, setToastMessage] = useState(null);

  // Export states
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  // Modal 1: Add College Admin
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    collegeId: '',
    collegeName: '',
    firstName: '',
    lastName: '',
    uid: '',
    email: '',
    mobile: '',
    role: 'college admin',
    password: '',
    confirmPassword: '',
    status: 'Active',
  });
  const [addFormErrors, setAddFormErrors] = useState({});
  const [isSubmittingAdd, setIsSubmittingAdd] = useState(false);

  // Modal 2: Edit College Admin
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editAdminId, setEditAdminId] = useState(null);
  const [editForm, setEditForm] = useState({
    collegeId: '',
    collegeName: '',
    firstName: '',
    lastName: '',
    uid: '',
    email: '',
    mobile: '',
    role: 'college admin',
    password: '',
    confirmPassword: '',
    status: 'Active',
  });
  const [editFormErrors, setEditFormErrors] = useState({});
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);

  // Modal 3: View Details Modal
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState(null);

  // Modal 4: Delete Confirmation
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [adminToDelete, setAdminToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // College dropdown selection picker modal
  const [isCollegePickerOpen, setIsCollegePickerOpen] = useState(false);
  const [pickerTarget, setPickerTarget] = useState('add'); // 'add' or 'edit'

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
      const [adminsRes, collegesRes] = await Promise.all([
        fetchCollegeAdmins({
          search: refresh ? searchQuery : debouncedSearch,
          perPage: recordsPerPage,
          status: statusFilter === 'all' ? '' : statusFilter,
        }),
        fetchConstituentColleges(),
      ]);

      setAdmins(adminsRes.items || []);
      setIsLiveApi(adminsRes.isLive);
      if (adminsRes.pagination?.total !== undefined) {
        setTotalCount(adminsRes.pagination.total);
      }

      if (collegesRes.colleges) {
        setCollegesList(collegesRes.colleges);
        if (!addForm.collegeId && collegesRes.colleges.length > 0) {
          setAddForm((prev) => ({
            ...prev,
            collegeId: collegesRes.colleges[0].id,
            collegeName: collegesRes.colleges[0].name,
          }));
        }
      }
    } catch (err) {
      showToast('Error loading college administrators');
    } finally {
      setHasLoaded(true);
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData(false);
  }, [debouncedSearch, recordsPerPage, statusFilter]);

  const handleRefresh = () => {
    loadData(true);
  };

  // Filtered displayed records
  const displayedAdmins = useMemo(() => {
    if (!admins) return [];
    if (statusFilter === 'all') return admins;
    return admins.filter((a) => (a.status || '').toLowerCase() === statusFilter.toLowerCase());
  }, [admins, statusFilter]);

  /* =========================================================================
   * EXPORT ACTIONS (PDF, CSV, Print)
   * ========================================================================= */

  const handleExportPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    showToast('Generating College Admin PDF Report...');
    try {
      const res = await exportCollegeAdminsPdf(displayedAdmins);
      if (res.success) {
        showToast('PDF downloaded / opened in viewer!');
      } else {
        showToast(`PDF Export failed: ${res.error || 'Unknown error'}`);
      }
    } catch (err) {
      showToast('Error exporting PDF');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportCsv = async () => {
    if (isExportingCsv) return;
    setIsExportingCsv(true);
    showToast('Exporting College Admin CSV...');
    try {
      const res = await exportCollegeAdminsCsv(displayedAdmins);
      if (res.success) {
        showToast('CSV generated and ready to share!');
      } else {
        showToast(`CSV Export failed: ${res.error || 'Unknown error'}`);
      }
    } catch (err) {
      showToast('Error exporting CSV');
    } finally {
      setIsExportingCsv(false);
    }
  };

  const handlePrint = async () => {
    if (isPrinting) return;
    setIsPrinting(true);
    showToast('Opening native print spooler...');
    try {
      const html = generateCollegeAdminsHtml(displayedAdmins);
      await Print.printAsync({ html });
      showToast('Print request sent!');
    } catch (err) {
      showToast('Print cancelled or unavailable');
    } finally {
      setIsPrinting(false);
    }
  };

  /* =========================================================================
   * MODAL 1: ADD COLLEGE ADMIN
   * ========================================================================= */

  const handleOpenAddModal = () => {
    setAddForm({
      collegeId: collegesList[0]?.id || 11,
      collegeName: collegesList[0]?.name || 'REC Jakhinda',
      firstName: '',
      lastName: '',
      uid: '',
      email: '',
      mobile: '',
      role: 'college admin',
      password: '',
      confirmPassword: '',
      status: 'Active',
    });
    setAddFormErrors({});
    setIsAddModalOpen(true);
  };

  const handleAddSubmit = async () => {
    const errors = {};
    if (!addForm.firstName.trim()) errors.firstName = 'First Name is required';
    if (!addForm.uid.trim()) errors.uid = 'UID is required';
    if (!addForm.mobile.trim()) errors.mobile = 'Mobile No. is required';
    if (!addForm.password.trim()) {
      errors.password = 'Password is required';
    } else if (addForm.password.length < 4) {
      errors.password = 'Password must be min 4 characters';
    }
    if (addForm.password !== addForm.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    if (Object.keys(errors).length > 0) {
      setAddFormErrors(errors);
      showToast('Please fix highlighted form errors');
      return;
    }

    setIsSubmittingAdd(true);
    try {
      const payload = {
        college_id: [addForm.collegeId],
        collegeName: addForm.collegeName,
        first_name: addForm.firstName.trim(),
        last_name: addForm.lastName.trim(),
        username: addForm.uid.trim(),
        uid: addForm.uid.trim(),
        email: addForm.email.trim(),
        contact_no: addForm.mobile.trim(),
        mobile: addForm.mobile.trim(),
        role: addForm.role,
        role_users_id: 3,
        password: addForm.password,
        status: addForm.status,
      };

      const res = await createCollegeAdmin(payload);
      if (res.success) {
        showToast('✓ College admin created successfully!');
        setIsAddModalOpen(false);
        loadData(true);
      } else {
        const errorMsg = Array.isArray(res.errors) ? res.errors.join(', ') : res.message || 'Error creating';
        showToast(`Failed: ${errorMsg}`);
      }
    } catch (err) {
      showToast('Error saving college admin');
    } finally {
      setIsSubmittingAdd(false);
    }
  };

  /* =========================================================================
   * MODAL 2: EDIT COLLEGE ADMIN
   * ========================================================================= */

  const handleOpenEditModal = (admin) => {
    setEditAdminId(admin.id);
    setEditForm({
      collegeId: admin.collegeId || admin.college_id?.[0] || 11,
      collegeName: admin.college || admin.college_names || 'REC Jakhinda',
      firstName: admin.firstName || admin.first_name || '',
      lastName: admin.lastName || admin.last_name || '',
      uid: admin.uid || admin.username || '',
      email: admin.email || '',
      mobile: admin.mobile || admin.contactNo || admin.contact_no || '',
      role: admin.role || 'college admin',
      password: '',
      confirmPassword: '',
      status: admin.status || 'Active',
    });
    setEditFormErrors({});
    setIsEditModalOpen(true);
  };

  const handleEditSubmit = async () => {
    const errors = {};
    if (!editForm.firstName.trim()) errors.firstName = 'First Name is required';
    if (!editForm.uid.trim()) errors.uid = 'UID is required';
    if (!editForm.mobile.trim()) errors.mobile = 'Mobile No. is required';
    if (editForm.password && editForm.password !== editForm.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    if (Object.keys(errors).length > 0) {
      setEditFormErrors(errors);
      showToast('Please fix highlighted errors');
      return;
    }

    setIsSubmittingEdit(true);
    try {
      const payload = {
        college_id: [editForm.collegeId],
        first_name: editForm.firstName.trim(),
        last_name: editForm.lastName.trim(),
        username: editForm.uid.trim(),
        email: editForm.email.trim(),
        contact_no: editForm.mobile.trim(),
        role_users_id: 3,
        status: editForm.status,
      };
      if (editForm.password.trim()) {
        payload.password = editForm.password.trim();
      }

      const res = await updateCollegeAdmin(editAdminId, payload);
      if (res.success) {
        showToast('✓ College admin updated successfully!');
        setIsEditModalOpen(false);
        // Locally update admin in list for instant feedback
        setAdmins((prev) =>
          prev.map((a) =>
            a.id === editAdminId
              ? {
                  ...a,
                  name: `${editForm.firstName} ${editForm.lastName}`.trim(),
                  firstName: editForm.firstName,
                  lastName: editForm.lastName,
                  username: editForm.uid,
                  uid: editForm.uid,
                  email: editForm.email,
                  mobile: editForm.mobile,
                  contactNo: editForm.mobile,
                  college: editForm.collegeName,
                  status: editForm.status,
                }
              : a
          )
        );
      } else {
        const errorMsg = Array.isArray(res.errors) ? res.errors.join(', ') : res.message || 'Update failed';
        showToast(`Failed: ${errorMsg}`);
      }
    } catch (err) {
      showToast('Error updating college admin');
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  /* =========================================================================
   * MODAL 3: DETAIL VIEW
   * ========================================================================= */

  const handleOpenDetailModal = (admin) => {
    setSelectedAdmin(admin);
    setIsDetailModalOpen(true);
  };

  /* =========================================================================
   * MODAL 4: DELETE CONFIRMATION
   * ========================================================================= */

  const handleOpenDeleteModal = (admin) => {
    setAdminToDelete(admin);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!adminToDelete) return;
    setIsDeleting(true);
    try {
      const res = await deleteCollegeAdmin(adminToDelete.id);
      if (res.success) {
        showToast(`✓ Removed ${adminToDelete.name || 'college admin'}`);
        setAdmins((prev) => prev.filter((a) => a.id !== adminToDelete.id));
        setTotalCount((prev) => Math.max(0, prev - 1));
        setIsDeleteModalOpen(false);
        setAdminToDelete(null);
      } else {
        showToast(res.message || 'Deletion failed');
      }
    } catch (err) {
      showToast('Error deleting college admin');
    } finally {
      setIsDeleting(false);
    }
  };

  // College selector helper
  const handleSelectCollegeOption = (college) => {
    if (pickerTarget === 'add') {
      setAddForm((prev) => ({
        ...prev,
        collegeId: college.id,
        collegeName: college.name,
      }));
    } else {
      setEditForm((prev) => ({
        ...prev,
        collegeId: college.id,
        collegeName: college.name,
      }));
    }
    setIsCollegePickerOpen(false);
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
        {/* Purple Hero Header matching Screenshot 1 */}
        <View style={styles.heroCard}>
          <View style={styles.heroLeft}>
            <View style={styles.heroIconBadge}>
              <Ionicons name="school" size={24} color="#4F46E5" />
            </View>
            <View style={styles.heroTextContainer}>
              <Text style={styles.heroTitle}>College Admin</Text>
              <Text style={styles.heroSubtitle}>
                Manage college administrators, account access, status and college assignments
              </Text>
            </View>
          </View>

          {/* + Add College Admin Green Button */}
          <TouchableOpacity
            style={styles.addAdminBtn}
            onPress={handleOpenAddModal}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.addAdminBtnText}>Add College Admin</Text>
          </TouchableOpacity>
        </View>

        {/* Action Controls & Export Toolbar */}
        <View style={styles.toolbarCard}>
          {/* Top Row: Records per page & Search */}
          <View style={styles.toolbarTopRow}>
            {/* Records per page pill */}
            <View style={styles.recordsPill}>
              <Text style={styles.recordsPillText}>10</Text>
              <Ionicons name="chevron-down" size={14} color="#64748B" />
              <Text style={styles.recordsPillLabel}>records per page</Text>
            </View>

            {/* Search Input */}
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

          {/* Bottom Row: Export Buttons (PDF, CSV, Print, Columns) */}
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
              onPress={() => showToast('Displaying all 8 standardized data columns')}
              activeOpacity={0.8}
            >
              <Ionicons name="options-outline" size={14} color="#FFFFFF" />
              <Text style={styles.exportBtnText}>Columns</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Status Filter Tabs */}
        <View style={styles.filterTabsContainer}>
          <TouchableOpacity
            style={[styles.filterTab, statusFilter === 'all' && styles.filterTabActive]}
            onPress={() => setStatusFilter('all')}
          >
            <Text style={[styles.filterTabText, statusFilter === 'all' && styles.filterTabTextActive]}>
              All ({totalCount})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, statusFilter === 'active' && styles.filterTabActive]}
            onPress={() => setStatusFilter('active')}
          >
            <Text style={[styles.filterTabText, statusFilter === 'active' && styles.filterTabTextActive]}>
              Active
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, statusFilter === 'inactive' && styles.filterTabActive]}
            onPress={() => setStatusFilter('inactive')}
          >
            <Text style={[styles.filterTabText, statusFilter === 'inactive' && styles.filterTabTextActive]}>
              Inactive
            </Text>
          </TouchableOpacity>
        </View>

        {/* List Section */}
        {isLoading && !isRefreshing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4F46E5" />
            <Text style={styles.loadingText}>Loading College Administrators...</Text>
          </View>
        ) : displayedAdmins.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="school-outline" size={48} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No College Administrators Found</Text>
            <Text style={styles.emptySub}>
              {searchQuery ? 'Try clearing your search query.' : 'Click "+ Add College Admin" above to register.'}
            </Text>
          </View>
        ) : (
          <View style={styles.cardsContainer}>
            {displayedAdmins.map((item, index) => {
              const serial = item.serialNo || item.serial_no || index + 1;
              const name = item.name || item.full_name || 'College Admin';
              const email = item.email || '—';
              const college = item.college || item.college_names || 'REC Jakhinda';
              const username = item.username || '—';
              const mobile = item.mobile || item.contactNo || item.contact_no || '—';
              const initials = item.initials || 'CA';
              const avatarBg = item.avatarColor || '#F97316';

              return (
                <View key={item.id || index} style={styles.adminCard}>
                  {/* Card Header Row */}
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.cardHeaderLeft}>
                      {/* S.NO Badge */}
                      <View style={styles.serialBadge}>
                        <Text style={styles.serialText}>{serial}</Text>
                      </View>

                      {/* Warm Orange Initial Avatar */}
                      <View style={[styles.avatarBadge, { backgroundColor: avatarBg }]}>
                        <Text style={styles.avatarText}>{initials}</Text>
                      </View>

                      {/* Name and Username */}
                      <View style={styles.nameContainer}>
                        <Text style={styles.adminNameText} numberOfLines={1}>
                          {name}
                        </Text>
                        <Text style={styles.usernameText}>@{username}</Text>
                      </View>
                    </View>

                    {/* Status Pill */}
                    <View style={styles.statusPill}>
                      <Text style={styles.statusPillText}>{item.status || 'Active'}</Text>
                      <Ionicons name="chevron-down" size={11} color="#0D9488" />
                    </View>
                  </View>

                  {/* Card Content Details */}
                  <View style={styles.cardDetailsBox}>
                    {/* College Badge */}
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Assigned Unit:</Text>
                      <View style={styles.collegePill}>
                        <Ionicons name="business" size={12} color="#3730A3" style={{ marginRight: 4 }} />
                        <Text style={styles.collegePillText} numberOfLines={1}>
                          {college}
                        </Text>
                      </View>
                    </View>

                    {/* Email */}
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Email:</Text>
                      <Text style={styles.detailValueEmail} numberOfLines={1}>
                        {email}
                      </Text>
                    </View>

                    {/* Mobile & Role */}
                    <View style={styles.detailSplitRow}>
                      <View style={styles.splitItem}>
                        <Text style={styles.detailLabel}>Mobile No.:</Text>
                        <Text style={styles.detailValueBold}>{mobile}</Text>
                      </View>
                      <View style={styles.splitItem}>
                        <Text style={styles.detailLabel}>Role:</Text>
                        <View style={styles.roleBadge}>
                          <Text style={styles.roleBadgeText}>College Admin</Text>
                        </View>
                      </View>
                    </View>
                  </View>

                  {/* Card Action Buttons (Purple Edit, Blue View, Red Delete) matching Screenshot 1 */}
                  <View style={styles.cardActionsRow}>
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.editActionBtn]}
                      onPress={() => handleOpenEditModal(item)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="pencil" size={15} color="#FFFFFF" />
                      <Text style={styles.actionBtnText}>Edit</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.actionBtn, styles.viewActionBtn]}
                      onPress={() => handleOpenDetailModal(item)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="eye" size={15} color="#FFFFFF" />
                      <Text style={styles.actionBtnText}>View</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.actionBtn, styles.deleteActionBtn]}
                      onPress={() => handleOpenDeleteModal(item)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="trash" size={15} color="#FFFFFF" />
                      <Text style={styles.actionBtnText}>Delete</Text>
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
          <Text style={styles.footerDevelopedBy}>Developed by {INSTITUTION_INFO.shortCampus}</Text>
          <Text style={styles.footerDomain}>{INSTITUTION_INFO.portalDomain}</Text>
        </View>
      </ScrollView>

      {/* =========================================================================
       * MODAL 1: ADD COLLEGE ADMIN (from Screenshot 2)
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
          <View style={styles.modalContainer}>
            {/* Purple Modal Header */}
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add College Admin</Text>
              <TouchableOpacity
                onPress={() => setIsAddModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalScrollBody}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {/* College Dropdown */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>
                  College/Institute/University <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.dropdownSelector}
                  onPress={() => {
                    setPickerTarget('add');
                    setIsCollegePickerOpen(true);
                  }}
                >
                  <Text style={styles.dropdownSelectorText} numberOfLines={1}>
                    {addForm.collegeName || 'Select College/Institute/University...'}
                  </Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>
              </View>

              {/* First Name & Last Name */}
              <View style={styles.formRowTwo}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>
                    First Name <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.formInput, addFormErrors.firstName && styles.inputError]}
                    placeholder="First Name"
                    placeholderTextColor="#94A3B8"
                    value={addForm.firstName}
                    onChangeText={(val) => {
                      setAddForm((p) => ({ ...p, firstName: val }));
                      if (addFormErrors.firstName) setAddFormErrors((p) => ({ ...p, firstName: null }));
                    }}
                  />
                  {addFormErrors.firstName && (
                    <Text style={styles.errorText}>{addFormErrors.firstName}</Text>
                  )}
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Last Name</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Last Name"
                    placeholderTextColor="#94A3B8"
                    value={addForm.lastName}
                    onChangeText={(val) => setAddForm((p) => ({ ...p, lastName: val }))}
                  />
                </View>
              </View>

              {/* UID & Email */}
              <View style={styles.formRowTwo}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>
                    UID (Unique Identity) <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.formInput, addFormErrors.uid && styles.inputError]}
                    placeholder="UNIQUE VALUE"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="characters"
                    value={addForm.uid}
                    onChangeText={(val) => {
                      setAddForm((p) => ({ ...p, uid: val }));
                      if (addFormErrors.uid) setAddFormErrors((p) => ({ ...p, uid: null }));
                    }}
                  />
                  {addFormErrors.uid && (
                    <Text style={styles.errorText}>{addFormErrors.uid}</Text>
                  )}
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Email</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="example@example.com"
                    placeholderTextColor="#94A3B8"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={addForm.email}
                    onChangeText={(val) => setAddForm((p) => ({ ...p, email: val }))}
                  />
                </View>
              </View>

              {/* Mobile No. & Role */}
              <View style={styles.formRowTwo}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>
                    Mobile No. <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.formInput, addFormErrors.mobile && styles.inputError]}
                    placeholder="Mobile No."
                    placeholderTextColor="#94A3B8"
                    keyboardType="phone-pad"
                    value={addForm.mobile}
                    onChangeText={(val) => {
                      setAddForm((p) => ({ ...p, mobile: val }));
                      if (addFormErrors.mobile) setAddFormErrors((p) => ({ ...p, mobile: null }));
                    }}
                  />
                  {addFormErrors.mobile && (
                    <Text style={styles.errorText}>{addFormErrors.mobile}</Text>
                  )}
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>
                    Role <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <View style={styles.dropdownSelector}>
                    <Text style={styles.dropdownSelectorText}>college admin</Text>
                    <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                  </View>
                </View>
              </View>

              {/* Password & Confirm Password */}
              <View style={styles.formRowTwo}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>
                    Password <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.formInput, addFormErrors.password && styles.inputError]}
                    placeholder="Password"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={true}
                    value={addForm.password}
                    onChangeText={(val) => {
                      setAddForm((p) => ({ ...p, password: val }));
                      if (addFormErrors.password) setAddFormErrors((p) => ({ ...p, password: null }));
                    }}
                  />
                  {addFormErrors.password && (
                    <Text style={styles.errorText}>{addFormErrors.password}</Text>
                  )}
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>
                    Confirm Password <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.formInput, addFormErrors.confirmPassword && styles.inputError]}
                    placeholder="Re-type Password"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={true}
                    value={addForm.confirmPassword}
                    onChangeText={(val) => {
                      setAddForm((p) => ({ ...p, confirmPassword: val }));
                      if (addFormErrors.confirmPassword)
                        setAddFormErrors((p) => ({ ...p, confirmPassword: null }));
                    }}
                  />
                  {addFormErrors.confirmPassword && (
                    <Text style={styles.errorText}>{addFormErrors.confirmPassword}</Text>
                  )}
                </View>
              </View>

              {/* Status */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>
                  Status <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.dropdownSelector}
                  onPress={() =>
                    setAddForm((p) => ({
                      ...p,
                      status: p.status === 'Active' ? 'Inactive' : 'Active',
                    }))
                  }
                >
                  <Text style={styles.dropdownSelectorText}>{addForm.status}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </ScrollView>

            {/* Modal Footer with Cancel & Add */}
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setIsAddModalOpen(false)}
                disabled={isSubmittingAdd}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={handleAddSubmit}
                disabled={isSubmittingAdd}
              >
                {isSubmittingAdd ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalPrimaryBtnText}>Add</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* =========================================================================
       * MODAL 2: EDIT COLLEGE ADMIN (from Screenshot 3)
       * ========================================================================= */}
      <Modal
        visible={isEditModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsEditModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContainer}>
            {/* Purple Modal Header */}
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Edit College Admin</Text>
              <TouchableOpacity
                onPress={() => setIsEditModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalScrollBody}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {/* College Dropdown */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>
                  College/Institute/University <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.dropdownSelector}
                  onPress={() => {
                    setPickerTarget('edit');
                    setIsCollegePickerOpen(true);
                  }}
                >
                  <Text style={styles.dropdownSelectorText} numberOfLines={1}>
                    {editForm.collegeName || 'Select College...'}
                  </Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>
              </View>

              {/* First Name & Last Name */}
              <View style={styles.formRowTwo}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>
                    First Name <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.formInput, editFormErrors.firstName && styles.inputError]}
                    placeholder="First Name"
                    placeholderTextColor="#94A3B8"
                    value={editForm.firstName}
                    onChangeText={(val) => {
                      setEditForm((p) => ({ ...p, firstName: val }));
                      if (editFormErrors.firstName) setEditFormErrors((p) => ({ ...p, firstName: null }));
                    }}
                  />
                  {editFormErrors.firstName && (
                    <Text style={styles.errorText}>{editFormErrors.firstName}</Text>
                  )}
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Last Name</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Last Name"
                    placeholderTextColor="#94A3B8"
                    value={editForm.lastName}
                    onChangeText={(val) => setEditForm((p) => ({ ...p, lastName: val }))}
                  />
                </View>
              </View>

              {/* UID & Email */}
              <View style={styles.formRowTwo}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>
                    UID (Unique Identity) <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.formInput, editFormErrors.uid && styles.inputError]}
                    placeholder="UNIQUE VALUE"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="characters"
                    value={editForm.uid}
                    onChangeText={(val) => {
                      setEditForm((p) => ({ ...p, uid: val }));
                      if (editFormErrors.uid) setEditFormErrors((p) => ({ ...p, uid: null }));
                    }}
                  />
                  {editFormErrors.uid && (
                    <Text style={styles.errorText}>{editFormErrors.uid}</Text>
                  )}
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Email</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="example@example.com"
                    placeholderTextColor="#94A3B8"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={editForm.email}
                    onChangeText={(val) => setEditForm((p) => ({ ...p, email: val }))}
                  />
                </View>
              </View>

              {/* Mobile No. & Role */}
              <View style={styles.formRowTwo}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>
                    Mobile No. <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.formInput, editFormErrors.mobile && styles.inputError]}
                    placeholder="Mobile No."
                    placeholderTextColor="#94A3B8"
                    keyboardType="phone-pad"
                    value={editForm.mobile}
                    onChangeText={(val) => {
                      setEditForm((p) => ({ ...p, mobile: val }));
                      if (editFormErrors.mobile) setEditFormErrors((p) => ({ ...p, mobile: null }));
                    }}
                  />
                  {editFormErrors.mobile && (
                    <Text style={styles.errorText}>{editFormErrors.mobile}</Text>
                  )}
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>
                    Role <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <View style={styles.dropdownSelector}>
                    <Text style={styles.dropdownSelectorText}>college admin</Text>
                    <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                  </View>
                </View>
              </View>

              {/* Password & Confirm Password (Optional on Edit) */}
              <View style={styles.formRowTwo}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Password</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Password"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={true}
                    value={editForm.password}
                    onChangeText={(val) => setEditForm((p) => ({ ...p, password: val }))}
                  />
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Confirm Password</Text>
                  <TextInput
                    style={[styles.formInput, editFormErrors.confirmPassword && styles.inputError]}
                    placeholder="Re-type Password"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={true}
                    value={editForm.confirmPassword}
                    onChangeText={(val) => {
                      setEditForm((p) => ({ ...p, confirmPassword: val }));
                      if (editFormErrors.confirmPassword)
                        setEditFormErrors((p) => ({ ...p, confirmPassword: null }));
                    }}
                  />
                  {editFormErrors.confirmPassword && (
                    <Text style={styles.errorText}>{editFormErrors.confirmPassword}</Text>
                  )}
                </View>
              </View>

              {/* Status */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>
                  Status <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.dropdownSelector}
                  onPress={() =>
                    setEditForm((p) => ({
                      ...p,
                      status: p.status === 'Active' ? 'Inactive' : 'Active',
                    }))
                  }
                >
                  <Text style={styles.dropdownSelectorText}>{editForm.status}</Text>
                  <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </ScrollView>

            {/* Modal Footer with Cancel & Edit */}
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setIsEditModalOpen(false)}
                disabled={isSubmittingEdit}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={handleEditSubmit}
                disabled={isSubmittingEdit}
              >
                {isSubmittingEdit ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalPrimaryBtnText}>Edit</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* =========================================================================
       * MODAL 3: DETAIL VIEW (from Screenshot 4)
       * ========================================================================= */}
      <Modal
        visible={isDetailModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsDetailModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.detailModalContainer}>
            {/* Purple Modal Header */}
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Edit College Admin</Text>
              <TouchableOpacity
                onPress={() => setIsDetailModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {selectedAdmin && (
              <View style={styles.detailModalBody}>
                {/* Large Orange Initial Avatar Badge */}
                <View
                  style={[
                    styles.largeAvatarBadge,
                    { backgroundColor: selectedAdmin.avatarColor || '#F97316' },
                  ]}
                >
                  <Text style={styles.largeAvatarText}>
                    {selectedAdmin.initials || 'OJ'}
                  </Text>
                </View>

                {/* Name */}
                <Text style={styles.detailNameText}>
                  {selectedAdmin.name || selectedAdmin.full_name || 'OIC Jakhinda Jakhinda'}
                </Text>

                {/* @Username */}
                <Text style={styles.detailUsernameText}>
                  @{selectedAdmin.username || selectedAdmin.uid || 'RECJakhinda'}
                </Text>

                {/* Status Badge */}
                <View style={styles.detailStatusBadge}>
                  <Text style={styles.detailStatusBadgeText}>
                    {selectedAdmin.status || 'Active'}
                  </Text>
                </View>

                {/* Card with 4 rows */}
                <View style={styles.detailCard}>
                  <View style={styles.detailCardRow}>
                    <Text style={styles.detailCardLabel}>Email:</Text>
                    <Text style={styles.detailCardValue} numberOfLines={1}>
                      {selectedAdmin.email || '—'}
                    </Text>
                  </View>

                  <View style={styles.detailCardDivider} />

                  <View style={styles.detailCardRow}>
                    <Text style={styles.detailCardLabel}>Mobile No.:</Text>
                    <Text style={styles.detailCardValueBold}>
                      {selectedAdmin.mobile || selectedAdmin.contactNo || selectedAdmin.contact_no || '—'}
                    </Text>
                  </View>

                  <View style={styles.detailCardDivider} />

                  <View style={styles.detailCardRow}>
                    <Text style={styles.detailCardLabel}>Assigned Colleges:</Text>
                    <Text style={styles.detailCardValuePurple} numberOfLines={2}>
                      {selectedAdmin.college || selectedAdmin.college_names || 'REC Jakhinda'}
                    </Text>
                  </View>

                  <View style={styles.detailCardDivider} />

                  <View style={styles.detailCardRow}>
                    <Text style={styles.detailCardLabel}>Registered On:</Text>
                    <Text style={styles.detailCardValue}>
                      {selectedAdmin.registeredOn || selectedAdmin.registered_on || '03.02.2026'}
                    </Text>
                  </View>
                </View>

                {/* Close Button */}
                <View style={styles.detailCloseBtnRow}>
                  <TouchableOpacity
                    style={styles.detailCloseBtn}
                    onPress={() => setIsDetailModalOpen(false)}
                  >
                    <Text style={styles.detailCloseBtnText}>Close</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* =========================================================================
       * MODAL 4: DELETE CONFIRMATION
       * ========================================================================= */}
      <Modal
        visible={isDeleteModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsDeleteModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.deleteModalBox}>
            <View style={styles.deleteIconBadge}>
              <Ionicons name="trash-outline" size={32} color="#EF4444" />
            </View>

            <Text style={styles.deleteModalTitle}>Delete College Admin</Text>
            <Text style={styles.deleteModalSub}>
              Are you sure you want to delete administrator{' '}
              <Text style={{ fontWeight: '700', color: '#1E293B' }}>
                {adminToDelete?.name || adminToDelete?.username}
              </Text>
              ? This action cannot be undone.
            </Text>

            <View style={styles.deleteModalActions}>
              <TouchableOpacity
                style={styles.deleteCancelBtn}
                onPress={() => setIsDeleteModalOpen(false)}
                disabled={isDeleting}
              >
                <Text style={styles.deleteCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.deleteConfirmBtn}
                onPress={handleConfirmDelete}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.deleteConfirmBtnText}>Delete</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* =========================================================================
       * COLLEGE SELECTION PICKER MODAL
       * ========================================================================= */}
      <Modal
        visible={isCollegePickerOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsCollegePickerOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModalContainer}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>Select College / Unit</Text>
              <TouchableOpacity onPress={() => setIsCollegePickerOpen(false)}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.pickerList}>
              {collegesList.map((col) => (
                <TouchableOpacity
                  key={col.id}
                  style={styles.pickerItem}
                  onPress={() => handleSelectCollegeOption(col)}
                >
                  <Ionicons name="business" size={18} color="#4F46E5" style={{ marginRight: 10 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pickerItemName}>{col.name}</Text>
                    {col.location && (
                      <Text style={styles.pickerItemLocation}>{col.location}</Text>
                    )}
                  </View>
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
  mainScrollView: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  mainScrollContent: {
    padding: 16,
    paddingBottom: 40,
  },

  /* Purple Hero Header matching Screenshot 1 */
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
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  heroSubtitle: {
    fontSize: 12,
    color: '#C7D2FE',
    lineHeight: 17,
  },
  addAdminBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignSelf: 'flex-start',
    ...THEME.shadows.sm,
  },
  addAdminBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
    marginLeft: 6,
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
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#E2E8F0',
  },
  filterTabActive: {
    backgroundColor: '#4F46E5',
  },
  filterTabText: {
    fontSize: 12,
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
    textAlign: 'center',
    marginTop: 6,
  },

  /* Cards List */
  cardsContainer: {
    gap: 12,
  },
  adminCard: {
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
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  serialBadge: {
    width: 22,
    height: 22,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  serialText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  avatarBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    ...THEME.shadows.sm,
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  nameContainer: {
    flex: 1,
  },
  adminNameText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  usernameText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E6F7F5',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: '#CCFBF1',
    gap: 3,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0D9488',
  },
  cardDetailsBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailSplitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  splitItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 11,
    color: '#64748B',
    marginBottom: 2,
  },
  detailValueEmail: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '500',
    maxWidth: '70%',
  },
  detailValueBold: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  collegePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#C7D2FE',
    maxWidth: '70%',
  },
  collegePillText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#3730A3',
  },
  roleBadge: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignSelf: 'flex-start',
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },

  /* Card Action Buttons */
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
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
  editActionBtn: {
    backgroundColor: '#4F46E5',
  },
  viewActionBtn: {
    backgroundColor: '#0284C7',
  },
  deleteActionBtn: {
    backgroundColor: '#EF4444',
  },
  actionBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* Modal Common Styles */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContainer: {
    width: '100%',
    maxHeight: '90%',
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
  modalScrollBody: {
    padding: 18,
    maxHeight: 460,
  },
  modalScrollContent: {
    gap: 12,
    paddingBottom: 10,
  },
  formGroup: {
    marginBottom: 4,
  },
  formRowTwo: {
    flexDirection: 'row',
    gap: 10,
  },
  formCol: {
    flex: 1,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 5,
  },
  requiredStar: {
    color: '#EF4444',
  },
  formInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 10 : 7,
    fontSize: 13,
    color: '#1E293B',
  },
  inputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  errorText: {
    fontSize: 11,
    color: '#EF4444',
    marginTop: 3,
  },
  dropdownSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#4F46E5',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  dropdownSelectorText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
    flex: 1,
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 10,
    backgroundColor: '#F8FAFC',
  },
  modalCancelBtn: {
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  modalCancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  modalPrimaryBtn: {
    paddingVertical: 9,
    paddingHorizontal: 22,
    borderRadius: 8,
    backgroundColor: '#4F46E5',
    minWidth: 80,
    alignItems: 'center',
  },
  modalPrimaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* Detail Modal Styles (from Screenshot 4) */
  detailModalContainer: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    ...THEME.shadows.lg,
  },
  detailModalBody: {
    padding: 20,
    alignItems: 'center',
  },
  largeAvatarBadge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    ...THEME.shadows.md,
  },
  largeAvatarText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  detailNameText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 4,
    textAlign: 'center',
  },
  detailUsernameText: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 10,
  },
  detailStatusBadge: {
    backgroundColor: '#E6F7F5',
    paddingVertical: 4,
    paddingHorizontal: 14,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: '#CCFBF1',
    marginBottom: 16,
  },
  detailStatusBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0D9488',
  },
  detailCard: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 18,
  },
  detailCardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  detailCardLabel: {
    fontSize: 12.5,
    color: '#64748B',
  },
  detailCardValue: {
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '500',
  },
  detailCardValueBold: {
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '800',
  },
  detailCardValuePurple: {
    fontSize: 13,
    color: '#4F46E5',
    fontWeight: '700',
    maxWidth: '60%',
    textAlign: 'right',
  },
  detailCardDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 4,
  },
  detailCloseBtnRow: {
    width: '100%',
    alignItems: 'flex-end',
  },
  detailCloseBtn: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F1F5F9',
  },
  detailCloseBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },

  /* Delete Modal */
  deleteModalBox: {
    width: '85%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    ...THEME.shadows.lg,
  },
  deleteIconBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  deleteModalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 6,
  },
  deleteModalSub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
  },
  deleteModalActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  deleteCancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  deleteCancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  deleteConfirmBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#EF4444',
    alignItems: 'center',
  },
  deleteConfirmBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* Picker Modal */
  pickerModalContainer: {
    width: '90%',
    maxHeight: '75%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    ...THEME.shadows.lg,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },
  pickerList: {
    padding: 10,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  pickerItemName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  pickerItemLocation: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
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
