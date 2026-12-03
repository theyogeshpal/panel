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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { THEME } from '../../../constants/theme';
import { INSTITUTION_INFO, CURRENT_USER } from '../../../constants/mockData';
import { fetchEmployeesList, createEmployee, updateUser } from '../../../services/employeeService';
import { PaginationBar } from '../../../components/PaginationBar';
import { pickImage } from '../../../utils/filePicker';
import * as Print from 'expo-print';
import { exportEmployeesPdf, generateEmployeesHtml } from '../../../utils/pdfGenerator';
import { exportEmployeesCsv } from '../../../utils/csvGenerator';

export default function EmployeesListScreen() {
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [recordsPerPage, setRecordsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(516);
  const [activeFilter, setActiveFilter] = useState('all');
  const [toastMessage, setToastMessage] = useState(null);

  // Modal State for Add Admin / Add User
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    uid: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    imageUri: null,
    imageName: '',
    isActive: true,
  });
  const [formErrors, setFormErrors] = useState({});

  // Modal State for Edit Employee (Mirrors web portal users-list Edit Modal)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editFormData, setEditFormData] = useState({
    firstName: '',
    lastName: '',
    uid: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    isActive: true,
    avatarUrl: '',
  });
  const [editFormErrors, setEditFormErrors] = useState({});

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
      const res = await fetchEmployeesList({
        search: refresh ? searchQuery : debouncedSearch,
        page: currentPage,
        perPage: recordsPerPage,
      });

      setEmployees(res.items || []);
      if (res.pagination?.total) {
        setTotalCount(res.pagination.total);
      }
    } catch (err) {
      showToast('Error loading employees');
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

  // Filter items
  const displayedEmployees = useMemo(() => {
    if (!employees) return [];
    if (activeFilter === 'all') return employees;
    if (activeFilter === 'active') return employees.filter((e) => (e.status || '').toLowerCase() === 'active');
    if (activeFilter === 'inactive') return employees.filter((e) => (e.status || '').toLowerCase() !== 'active');
    return employees;
  }, [employees, activeFilter]);

  // Open Edit User Modal on Employees List (matching Web Screenshot 1)
  const handleOpenEmployee = (item) => {
    setEditingEmployee(item);
    let fName = item.first_name || item.firstName || '';
    let lName = item.last_name || item.lastName || '';
    if (!fName && (item.name || item.full_name)) {
      const raw = (item.name || item.full_name || '').replace(/^(DR\.|MR\.|MS\.|MRS\.)\s*/i, '').trim();
      const parts = raw.split(' ');
      fName = parts[0] || '';
      lName = parts.slice(1).join(' ') || '';
    }
    setEditFormData({
      firstName: fName,
      lastName: lName,
      uid: item.uid || item.username || '',
      email: item.email || '',
      phone: item.contactNo || item.contact_no || '',
      password: '',
      confirmPassword: '',
      isActive: (item.status || 'Active').toLowerCase() === 'active',
      avatarUrl: item.avatarUrl || item.profile_photo || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    });
    setEditFormErrors({});
    setIsEditModalOpen(true);
  };

  const handleUpdateEmployee = async () => {
    const errors = {};
    if (!editFormData.firstName.trim()) errors.firstName = 'First Name is required';
    if (!editFormData.uid.trim()) errors.uid = 'UID is required';
    if (editFormData.password && editFormData.password.length < 4) {
      errors.password = 'Min 4 characters required';
    }
    if (editFormData.password && editFormData.password !== editFormData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    if (Object.keys(errors).length > 0) {
      setEditFormErrors(errors);
      showToast('Please fix errors in the edit form');
      return;
    }

    setEditSubmitting(true);
    try {
      const res = await updateUser(editingEmployee.id, {
        first_name: editFormData.firstName.trim(),
        last_name: editFormData.lastName.trim(),
        username: editFormData.uid.trim(),
        email: editFormData.email.trim(),
        contact_no: editFormData.phone.trim(),
        password: editFormData.password.trim(),
        is_active: editFormData.isActive ? 1 : 0,
      });

      if (res.success) {
        showToast('✓ Employee updated successfully!');
        setEmployees((prev) =>
          prev.map((emp) =>
            emp.id === editingEmployee.id
              ? {
                  ...emp,
                  name: `${editFormData.firstName} ${editFormData.lastName}`.trim(),
                  full_name: `${editFormData.firstName} ${editFormData.lastName}`.trim(),
                  first_name: editFormData.firstName,
                  last_name: editFormData.lastName,
                  uid: editFormData.uid,
                  username: editFormData.uid,
                  email: editFormData.email,
                  contactNo: editFormData.phone,
                  contact_no: editFormData.phone,
                  status: editFormData.isActive ? 'Active' : 'Inactive',
                }
              : emp
          )
        );
        setIsEditModalOpen(false);
      } else {
        showToast(`Update failed: ${res.message || 'Error'}`);
      }
    } catch (err) {
      showToast('Error updating employee');
    } finally {
      setEditSubmitting(false);
    }
  };

  // Export PDF Report matching Web Portal Screenshot
  const handleExportPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    showToast('Generating official UUHF HRMS PDF Report...');
    try {
      const res = await exportEmployeesPdf(displayedEmployees);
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

  // Export CSV Report matching Web Portal
  const handleExportCsv = async () => {
    if (isExportingCsv) return;
    setIsExportingCsv(true);
    showToast('Generating UUHF HRMS Employees CSV file...');
    try {
      const res = await exportEmployeesCsv(displayedEmployees);
      if (res.success) {
        showToast('CSV downloaded / shared successfully!');
      } else {
        showToast(`CSV Export failed: ${res.error || 'Unknown error'}`);
      }
    } catch (err) {
      showToast('Error generating CSV file');
    } finally {
      setIsExportingCsv(false);
    }
  };

  // Native Print Dialog matching Web Portal
  const handlePrint = async () => {
    if (isPrinting) return;
    setIsPrinting(true);
    try {
      showToast('Opening native print dialog...');
      const html = generateEmployeesHtml(displayedEmployees);
      await Print.printAsync({
        html,
        printerUrl: undefined,
      });
    } catch (err) {
      showToast('Print canceled or unavailable');
    } finally {
      setIsPrinting(false);
    }
  };

  // Pick Image for new User
  const handlePickImage = async () => {
    const res = await pickImage();
    if (res.success) {
      setFormData((prev) => ({
        ...prev,
        imageUri: res.uri,
        imageName: res.name || 'avatar.jpg',
      }));
    }
  };

  // Reset Add Form
  const resetForm = () => {
    setFormData({
      firstName: '',
      lastName: '',
      uid: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      imageUri: null,
      imageName: '',
      isActive: true,
    });
    setFormErrors({});
  };

  // Validate and Submit Add User Form
  const handleCreateUser = async () => {
    const errors = {};
    if (!formData.firstName.trim()) errors.firstName = 'First Name is required';
    if (!formData.lastName.trim()) errors.lastName = 'Last Name is required';
    if (!formData.uid.trim()) errors.uid = 'UID is required';
    if (!formData.phone.trim()) errors.phone = 'Phone number is required';
    if (!formData.password || formData.password.length < 4) {
      errors.password = 'Password must be min 4 characters';
    }
    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      showToast('Please fix required fields marked with *');
      return;
    }

    setFormSubmitting(true);

    try {
      // 1. Call API
      const apiRes = await createEmployee({
        first_name: formData.firstName.trim(),
        last_name: formData.lastName.trim(),
        uid: formData.uid.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        password: formData.password,
        is_active: formData.isActive,
      });

      const newEmp = {
        id: apiRes.data?.id || String(Date.now()),
        serialNo: 1,
        name: `${formData.firstName.trim()} ${formData.lastName.trim()}`.toUpperCase(),
        uid: formData.uid.trim().toUpperCase(),
        college: 'VCSG UUHF',
        role: 'ADMIN',
        email: formData.email.trim() || 'admin@vcsguuhf.ac.in',
        contactNo: formData.phone.trim(),
        lastLoginDate: 'Just Now',
        status: formData.isActive ? 'Active' : 'Inactive',
        avatarUrl:
          formData.imageUri ||
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
      };

      // Prepend to list
      setEmployees((prev) => [
        newEmp,
        ...prev.map((item, idx) => ({ ...item, serialNo: idx + 2 })),
      ]);
      setTotalCount((prev) => prev + 1);

      setIsAddModalOpen(false);
      resetForm();
      showToast(`Admin user "${newEmp.name}" added successfully!`);
    } catch (e) {
      showToast('Error saving user');
    } finally {
      setFormSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* 1. Interactive Toast */}
      {toastMessage && (
        <View style={styles.toastContainer}>
          <Text style={styles.toastText}>✓ {toastMessage}</Text>
        </View>
      )}

      {/* 2. Top Navigation Bar */}
      <View style={styles.navBar}>
        <TouchableOpacity
          style={styles.navButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={styles.navCenter}>
          <Text style={styles.navTitle}>{INSTITUTION_INFO.name}</Text>
          <Text style={styles.navSubtitle}>{INSTITUTION_INFO.portalSubtitle}</Text>
        </View>

        <TouchableOpacity
          style={styles.navButton}
          onPress={handleRefresh}
          activeOpacity={0.7}
        >
          <Ionicons name="refresh" size={19} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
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
        {/* 3. Hero Header Banner (Mirrors Screenshot Purple Banner) */}
        <View style={styles.heroBanner}>
          <View style={styles.heroLeft}>
            <View style={styles.heroIconBadge}>
              <Ionicons name="people" size={26} color="#4F46E5" />
            </View>
            <View style={styles.heroTextContainer}>
              <Text style={styles.heroTitle}>Employees List</Text>
              <Text style={styles.heroSubtitle}>
                Manage, search, and view all registered users and employee accounts
              </Text>
            </View>
          </View>

          {/* + Add User Button -> Opens Modal Form */}
          <TouchableOpacity
            style={styles.addUserButton}
            onPress={() => {
              resetForm();
              setIsAddModalOpen(true);
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="person-add" size={16} color="#FFFFFF" />
            <Text style={styles.addUserButtonText}>+ Add User</Text>
          </TouchableOpacity>
        </View>

        {/* 4. Filter & Search Controls Bar */}
        <View style={styles.controlsCard}>
          {/* Top row: records per page & export buttons */}
          <View style={styles.controlsRowTop}>
            <View style={styles.recordsDropdown}>
              <Text style={styles.recordsNumber}>10</Text>
              <Ionicons name="chevron-down" size={14} color="#64748B" />
              <Text style={styles.recordsText}>records per page</Text>
            </View>

            {/* Quick Export Tools from Web Portal Screenshot */}
            <View style={styles.exportToolsRow}>
              <TouchableOpacity
                style={[styles.exportBtn, { backgroundColor: '#EF4444' }]}
                onPress={handleExportPdf}
                disabled={isExportingPdf}
                activeOpacity={0.8}
              >
                {isExportingPdf ? (
                  <ActivityIndicator size="small" color="#FFFFFF" style={{ transform: [{ scale: 0.7 }] }} />
                ) : (
                  <Ionicons name="document-text-outline" size={13} color="#FFFFFF" />
                )}
                <Text style={styles.exportBtnText}>PDF</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.exportBtn, { backgroundColor: '#10B981' }]}
                onPress={handleExportCsv}
                disabled={isExportingCsv}
                activeOpacity={0.8}
              >
                {isExportingCsv ? (
                  <ActivityIndicator size="small" color="#FFFFFF" style={{ transform: [{ scale: 0.7 }] }} />
                ) : (
                  <Ionicons name="grid-outline" size={13} color="#FFFFFF" />
                )}
                <Text style={styles.exportBtnText}>CSV</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.exportBtn, { backgroundColor: '#0284C7' }]}
                onPress={handlePrint}
                disabled={isPrinting}
                activeOpacity={0.8}
              >
                {isPrinting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" style={{ transform: [{ scale: 0.7 }] }} />
                ) : (
                  <Ionicons name="print-outline" size={13} color="#FFFFFF" />
                )}
                <Text style={styles.exportBtnText}>Print</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Search Box Input */}
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={18} color="#94A3B8" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name, UID, email, phone..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
                style={styles.clearSearchBtn}
              >
                <Ionicons name="close-circle" size={18} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>

          {/* Quick Filter Status Pills */}
          <View style={styles.filterPillsRow}>
            {[
              { id: 'all', label: `All (${totalCount})` },
              { id: 'active', label: 'Active' },
              { id: 'inactive', label: 'Inactive' },
            ].map((tab) => {
              const isSelected = activeFilter === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  style={[styles.filterPill, isSelected && styles.filterPillActive]}
                  onPress={() => setActiveFilter(tab.id)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      isSelected && styles.filterPillTextActive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 5. Employees Count Header */}
        <View style={styles.countSummaryRow}>
          <Text style={styles.countSummaryText}>
            Showing <Text style={styles.countHighlight}>{displayedEmployees.length}</Text> of{' '}
            <Text style={styles.countHighlight}>{totalCount}</Text> Registered Employees
          </Text>
        </View>

        {/* 6. Loading Indicator */}
        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4F46E5" />
            <Text style={styles.loadingText}>Fetching Institutional Personnel...</Text>
          </View>
        )}

        {/* 7. Empty State */}
        {!isLoading && displayedEmployees.length === 0 && (
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={48} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>No Employees Found</Text>
            <Text style={styles.emptySubtitle}>
              Try adjusting your search query or clear filters.
            </Text>
            <TouchableOpacity
              style={styles.resetSearchBtn}
              onPress={() => setSearchQuery('')}
            >
              <Text style={styles.resetSearchBtnText}>Reset Search</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 8. Employees List Cards (Mirrors Web Portal Table Rows) */}
        {!isLoading &&
          displayedEmployees.map((emp, index) => {
            const serialNumber = emp.serialNo || emp.serial_no || index + 1;
            const empName = emp.name || emp.full_name || 'EMPLOYEE';
            const uid = emp.uid || emp.username || 'N/A';
            const college = emp.college || 'VCSG UUHF';
            const role = emp.role || 'EMPLOYEE';
            const email = emp.email || '';
            const contactNo = emp.contactNo || emp.contact_no || '';
            const lastLoginDate = emp.lastLoginDate || emp.last_login_date || 'N/A';
            const status = emp.status || 'Active';
            const avatarUrl =
              emp.avatarUrl ||
              emp.profile_photo ||
              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80';

            return (
              <View key={emp.id || index} style={styles.employeeCard}>
                {/* Top Badge: Serial # */}
                <View style={styles.serialBadge}>
                  <Text style={styles.serialText}>#{serialNumber}</Text>
                </View>

                {/* Section A: Employee Core Info (Avatar, Name, UID, College, Role) */}
                <View style={styles.cardHeaderRow}>
                  <View style={styles.avatarWrapper}>
                    <Image
                      source={{ uri: avatarUrl }}
                      style={styles.avatarImage}
                    />
                  </View>

                  <View style={styles.cardHeaderInfo}>
                    <Text style={styles.employeeNameText}>{empName}</Text>

                    <Text style={styles.infoLine}>
                      <Text style={styles.infoLabel}>UID : </Text>
                      <Text style={styles.infoValue}>{uid}</Text>
                    </Text>

                    <Text style={styles.infoLine}>
                      <Text style={styles.infoLabel}>COLLEGE/INSTITUTE/UNIVERSITY : </Text>
                      <Text style={styles.infoValue}>{college}</Text>
                    </Text>

                    <Text style={styles.infoLine}>
                      <Text style={styles.infoLabel}>ROLE : </Text>
                      <Text style={styles.infoValue}>{role}</Text>
                    </Text>
                  </View>
                </View>

                {/* Section B: Contact Info (Email & Phone matching Screenshot) */}
                <View style={styles.contactContainer}>
                  {email ? (
                    <View style={styles.contactItemRow}>
                      <Ionicons name="mail" size={14} color="#F59E0B" />
                      <Text style={styles.contactEmailText}>{email}</Text>
                    </View>
                  ) : null}

                  {contactNo ? (
                    <View style={styles.contactItemRow}>
                      <Ionicons name="call" size={14} color="#10B981" />
                      <Text style={styles.contactPhoneText}>{contactNo}</Text>
                    </View>
                  ) : null}
                </View>

                {/* Section C: Login Info */}
                <View style={styles.loginInfoBox}>
                  <Ionicons name="time-outline" size={14} color="#0284C7" />
                  <Text style={styles.loginInfoLabel}>
                    Last Login Date :{' '}
                    <Text style={styles.loginInfoValue}>{lastLoginDate}</Text>
                  </Text>
                </View>

                {/* Section D: Status & Action Button Row */}
                <View style={styles.cardFooterRow}>
                  {/* Status Badge */}
                  <View
                    style={[
                      styles.statusPill,
                      status.toLowerCase() === 'active'
                        ? styles.statusPillActive
                        : styles.statusPillInactive,
                    ]}
                  >
                    <View
                      style={[
                        styles.statusDot,
                        {
                          backgroundColor:
                            status.toLowerCase() === 'active' ? '#10B981' : '#94A3B8',
                        },
                      ]}
                    />
                    <Text
                      style={[
                        styles.statusText,
                        {
                          color:
                            status.toLowerCase() === 'active' ? '#047857' : '#475569',
                        },
                      ]}
                    >
                      {status}
                    </Text>
                  </View>

                  {/* ACTION: Open Employee Dossier + Purple Edit Button */}
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <TouchableOpacity
                      style={[styles.editActionButton, { backgroundColor: '#0EA5E9' }]}
                      onPress={() => router.push(`/staff/employees/${emp.id}`)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="folder-open-outline" size={17} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.editActionButton}
                      onPress={() => handleOpenEmployee(emp)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="create-outline" size={18} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })}

        {/* 8. Responsive Pagination Bar */}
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

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* =========================================================================
          ADD ADMIN MODAL FORM (Mirrors Web Portal Screenshot Exactly)
          ========================================================================= */}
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
          <View style={styles.modalCard}>
            {/* Modal Header Banner */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderTitle}>Add Admin</Text>
              <TouchableOpacity
                onPress={() => setIsAddModalOpen(false)}
                style={styles.modalCloseButton}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Modal Body Form */}
            <ScrollView
              style={styles.modalScrollView}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {/* Row 1: First Name & Last Name */}
              <View style={styles.formRow}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>
                    First Name <Text style={styles.requiredAsterisk}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.formInput, formErrors.firstName && styles.formInputError]}
                    placeholder="First Name"
                    placeholderTextColor="#94A3B8"
                    value={formData.firstName}
                    onChangeText={(text) => {
                      setFormData((prev) => ({ ...prev, firstName: text }));
                      if (formErrors.firstName) setFormErrors((prev) => ({ ...prev, firstName: null }));
                    }}
                  />
                  {formErrors.firstName && (
                    <Text style={styles.errorText}>{formErrors.firstName}</Text>
                  )}
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>
                    Last Name <Text style={styles.requiredAsterisk}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.formInput, formErrors.lastName && styles.formInputError]}
                    placeholder="Last Name"
                    placeholderTextColor="#94A3B8"
                    value={formData.lastName}
                    onChangeText={(text) => {
                      setFormData((prev) => ({ ...prev, lastName: text }));
                      if (formErrors.lastName) setFormErrors((prev) => ({ ...prev, lastName: null }));
                    }}
                  />
                  {formErrors.lastName && (
                    <Text style={styles.errorText}>{formErrors.lastName}</Text>
                  )}
                </View>
              </View>

              {/* Row 2: UID & Email */}
              <View style={styles.formRow}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>
                    UID (Unique Identity) <Text style={styles.requiredAsterisk}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.formInput, formErrors.uid && styles.formInputError]}
                    placeholder="UNIQUE VALUE"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="characters"
                    value={formData.uid}
                    onChangeText={(text) => {
                      setFormData((prev) => ({ ...prev, uid: text }));
                      if (formErrors.uid) setFormErrors((prev) => ({ ...prev, uid: null }));
                    }}
                  />
                  {formErrors.uid && (
                    <Text style={styles.errorText}>{formErrors.uid}</Text>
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
                    value={formData.email}
                    onChangeText={(text) => setFormData((prev) => ({ ...prev, email: text }))}
                  />
                </View>
              </View>

              {/* Row 3: Phone & Password */}
              <View style={styles.formRow}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>
                    Phone <Text style={styles.requiredAsterisk}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.formInput, formErrors.phone && styles.formInputError]}
                    placeholder="Phone"
                    placeholderTextColor="#94A3B8"
                    keyboardType="phone-pad"
                    value={formData.phone}
                    onChangeText={(text) => {
                      setFormData((prev) => ({ ...prev, phone: text }));
                      if (formErrors.phone) setFormErrors((prev) => ({ ...prev, phone: null }));
                    }}
                  />
                  {formErrors.phone && (
                    <Text style={styles.errorText}>{formErrors.phone}</Text>
                  )}
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>
                    Password <Text style={styles.requiredAsterisk}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.formInput, formErrors.password && styles.formInputError]}
                    placeholder="min:4 characters"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={true}
                    value={formData.password}
                    onChangeText={(text) => {
                      setFormData((prev) => ({ ...prev, password: text }));
                      if (formErrors.password) setFormErrors((prev) => ({ ...prev, password: null }));
                    }}
                  />
                  {formErrors.password && (
                    <Text style={styles.errorText}>{formErrors.password}</Text>
                  )}
                </View>
              </View>

              {/* Row 4: Confirm Password & Image Picker */}
              <View style={styles.formRow}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>
                    Confirm Password <Text style={styles.requiredAsterisk}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.formInput, formErrors.confirmPassword && styles.formInputError]}
                    placeholder="Re-type Password"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={true}
                    value={formData.confirmPassword}
                    onChangeText={(text) => {
                      setFormData((prev) => ({ ...prev, confirmPassword: text }));
                      if (formErrors.confirmPassword)
                        setFormErrors((prev) => ({ ...prev, confirmPassword: null }));
                    }}
                  />
                  {formErrors.confirmPassword && (
                    <Text style={styles.errorText}>{formErrors.confirmPassword}</Text>
                  )}
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Image</Text>
                  <TouchableOpacity
                    style={styles.filePickerBox}
                    onPress={handlePickImage}
                    activeOpacity={0.7}
                  >
                    <View style={styles.chooseFileBtn}>
                      <Text style={styles.chooseFileBtnText}>Choose File</Text>
                    </View>
                    <Text
                      style={styles.fileStatusText}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {formData.imageName || 'No file chosen'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Row 5: Active Checkbox */}
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() =>
                  setFormData((prev) => ({ ...prev, isActive: !prev.isActive }))
                }
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.checkboxBox,
                    formData.isActive && styles.checkboxBoxActive,
                  ]}
                >
                  {formData.isActive && (
                    <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                  )}
                </View>
                <Text style={styles.checkboxLabel}>Active</Text>
              </TouchableOpacity>

              {/* Row 6: Modal Actions (Add & Cancel) */}
              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={styles.modalAddBtn}
                  onPress={handleCreateUser}
                  disabled={formSubmitting}
                  activeOpacity={0.8}
                >
                  {formSubmitting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.modalAddBtnText}>Add</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => setIsAddModalOpen(false)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalCancelBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* =========================================================================
          EDIT USER MODAL FORM (Mirrors Web Portal Screenshot 1 Exactly)
          ========================================================================= */}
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
          <View style={styles.modalCard}>
            {/* Purple Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderTitle}>Edit</Text>
              <TouchableOpacity
                onPress={() => setIsEditModalOpen(false)}
                style={styles.modalCloseButton}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Modal Body */}
            <ScrollView
              style={styles.modalScrollView}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {/* Centered Employee Photo Avatar */}
              <View style={styles.modalAvatarContainer}>
                <Image
                  source={{ uri: editFormData.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80' }}
                  style={styles.modalAvatarImage}
                />
              </View>

              {/* Row 1: First Name & Last Name */}
              <View style={styles.formRow}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>
                    First Name <Text style={styles.requiredAsterisk}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.formInput, editFormErrors.firstName && styles.formInputError]}
                    placeholder="First Name"
                    placeholderTextColor="#94A3B8"
                    value={editFormData.firstName}
                    onChangeText={(text) => {
                      setEditFormData((prev) => ({ ...prev, firstName: text }));
                      if (editFormErrors.firstName) setEditFormErrors((prev) => ({ ...prev, firstName: null }));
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
                    value={editFormData.lastName}
                    onChangeText={(text) => setEditFormData((prev) => ({ ...prev, lastName: text }))}
                  />
                </View>
              </View>

              {/* Row 2: UID & Email */}
              <View style={styles.formRow}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>
                    UID (Unique Identity) <Text style={styles.requiredAsterisk}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.formInput, editFormErrors.uid && styles.formInputError]}
                    placeholder="UNIQUE VALUE"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="characters"
                    value={editFormData.uid}
                    onChangeText={(text) => {
                      setEditFormData((prev) => ({ ...prev, uid: text }));
                      if (editFormErrors.uid) setEditFormErrors((prev) => ({ ...prev, uid: null }));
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
                    value={editFormData.email}
                    onChangeText={(text) => setEditFormData((prev) => ({ ...prev, email: text }))}
                  />
                </View>
              </View>

              {/* Row 3: Phone & Password */}
              <View style={styles.formRow}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Phone</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Phone"
                    placeholderTextColor="#94A3B8"
                    keyboardType="phone-pad"
                    value={editFormData.phone}
                    onChangeText={(text) => setEditFormData((prev) => ({ ...prev, phone: text }))}
                  />
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Password</Text>
                  <TextInput
                    style={[styles.formInput, editFormErrors.password && styles.formInputError]}
                    placeholder="min:4 characters"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={true}
                    value={editFormData.password}
                    onChangeText={(text) => {
                      setEditFormData((prev) => ({ ...prev, password: text }));
                      if (editFormErrors.password) setEditFormErrors((prev) => ({ ...prev, password: null }));
                    }}
                  />
                  {editFormErrors.password && (
                    <Text style={styles.errorText}>{editFormErrors.password}</Text>
                  )}
                </View>
              </View>

              {/* Row 4: Confirm Password & Active Checkbox */}
              <View style={styles.formRow}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Confirm Password *</Text>
                  <TextInput
                    style={[styles.formInput, editFormErrors.confirmPassword && styles.formInputError]}
                    placeholder="Re-type Password"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={true}
                    value={editFormData.confirmPassword}
                    onChangeText={(text) => {
                      setEditFormData((prev) => ({ ...prev, confirmPassword: text }));
                      if (editFormErrors.confirmPassword)
                        setEditFormErrors((prev) => ({ ...prev, confirmPassword: null }));
                    }}
                  />
                  {editFormErrors.confirmPassword && (
                    <Text style={styles.errorText}>{editFormErrors.confirmPassword}</Text>
                  )}
                </View>

                <View style={[styles.formCol, { justifyContent: 'center', paddingTop: 18 }]}>
                  <TouchableOpacity
                    style={styles.checkboxRow}
                    onPress={() =>
                      setEditFormData((prev) => ({ ...prev, isActive: !prev.isActive }))
                    }
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.checkboxBox,
                        editFormData.isActive && styles.checkboxBoxActive,
                      ]}
                    >
                      {editFormData.isActive && (
                        <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                      )}
                    </View>
                    <Text style={styles.checkboxLabel}>Active</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Row 5: Modal Actions (Edit & Cancel) */}
              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={styles.modalAddBtn}
                  onPress={handleUpdateEmployee}
                  disabled={editSubmitting}
                  activeOpacity={0.8}
                >
                  {editSubmitting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="create-outline" size={16} color="#FFFFFF" />
                      <Text style={styles.modalAddBtnText}>Edit</Text>
                    </View>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => setIsEditModalOpen(false)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalCancelBtnText}>Cancel</Text>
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
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    paddingBottom: 40,
  },

  // Toast
  toastContainer: {
    position: 'absolute',
    top: 55,
    left: 20,
    right: 20,
    zIndex: 9999,
    backgroundColor: '#059669',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
    textAlign: 'center',
  },

  // Nav Bar
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0F172A',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  navButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navCenter: {
    alignItems: 'center',
  },
  navTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.5,
  },
  navSubtitle: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '600',
    letterSpacing: 0.8,
    marginTop: 1,
  },

  // Hero Banner (Purple Gradient Block)
  heroBanner: {
    backgroundColor: '#4F46E5',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'column',
    gap: 14,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  heroLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroIconBadge: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTextContainer: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  heroSubtitle: {
    fontSize: 12,
    color: '#EEF2FF',
    marginTop: 3,
    lineHeight: 16,
  },
  addUserButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    gap: 6,
    alignSelf: 'flex-start',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 3,
  },
  addUserButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  // Controls Card
  controlsCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  controlsRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  recordsDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    gap: 6,
  },
  recordsNumber: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  recordsText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  exportToolsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
    gap: 4,
  },
  exportBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Search Input Box
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    height: 42,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: '#0F172A',
    paddingVertical: 0,
  },
  clearSearchBtn: {
    padding: 4,
  },

  // Filter Pills
  filterPillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterPillActive: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },

  // Summary Count
  countSummaryRow: {
    marginHorizontal: 18,
    marginTop: 14,
    marginBottom: 6,
  },
  countSummaryText: {
    fontSize: 12.5,
    color: '#64748B',
    fontWeight: '500',
  },
  countHighlight: {
    color: '#4F46E5',
    fontWeight: '700',
  },

  // Loading
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },

  // Empty State
  emptyContainer: {
    paddingVertical: 50,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 20,
    marginTop: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
  },
  resetSearchBtn: {
    marginTop: 14,
    backgroundColor: '#4F46E5',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  resetSearchBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },

  // Employee Card
  employeeCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
    position: 'relative',
  },
  serialBadge: {
    position: 'absolute',
    top: 10,
    right: 12,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  serialText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },

  // Card Header: Avatar & Info
  cardHeaderRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  avatarWrapper: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2.5,
    borderColor: 'rgba(124, 58, 237, 0.4)',
    overflow: 'hidden',
    backgroundColor: '#EEF2FF',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 26,
  },
  cardHeaderInfo: {
    flex: 1,
    paddingRight: 24, // clear serial badge
  },
  employeeNameText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#4F46E5',
    letterSpacing: 0.2,
    marginBottom: 4,
  },
  infoLine: {
    fontSize: 11.5,
    lineHeight: 17,
  },
  infoLabel: {
    color: '#0284C7',
    fontWeight: '700',
  },
  infoValue: {
    color: '#334155',
    fontWeight: '600',
  },

  // Contacts Block
  contactContainer: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 4,
  },
  contactItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  contactEmailText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },
  contactPhoneText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },

  // Login Info Box
  loginInfoBox: {
    marginTop: 8,
    backgroundColor: '#F0F9FF',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  loginInfoLabel: {
    fontSize: 11.5,
    color: '#0284C7',
    fontWeight: '700',
  },
  loginInfoValue: {
    color: '#0369A1',
    fontWeight: '600',
  },

  // Footer Row
  cardFooterRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 6,
  },
  statusPillActive: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  statusPillInactive: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11.5,
    fontWeight: '700',
  },

  // Action Button (Purple Edit Button from Screenshot)
  editActionButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },

  // =========================================================================
  // ADD ADMIN MODAL STYLES (Matching Screenshot Exactly)
  // =========================================================================
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 580,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
    maxHeight: '90%',
  },
  modalHeader: {
    backgroundColor: '#4F46E5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  modalHeaderTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  modalCloseButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  modalScrollView: {
    backgroundColor: '#FFFFFF',
  },
  modalScrollContent: {
    padding: 20,
    gap: 14,
  },
  formRow: {
    flexDirection: 'row',
    gap: 12,
  },
  formCol: {
    flex: 1,
  },
  formLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 6,
  },
  requiredAsterisk: {
    color: '#EF4444',
    fontWeight: '800',
  },
  formInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    fontSize: 13,
    color: '#0F172A',
  },
  formInputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  errorText: {
    fontSize: 10.5,
    color: '#EF4444',
    fontWeight: '600',
    marginTop: 3,
  },

  // File Picker Box
  filePickerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 3,
    height: Platform.OS === 'ios' ? 42 : 40,
    gap: 8,
  },
  chooseFileBtn: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  chooseFileBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#334155',
  },
  fileStatusText: {
    flex: 1,
    fontSize: 11.5,
    color: '#64748B',
    paddingRight: 6,
  },

  // Checkbox
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  checkboxBox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkboxBoxActive: {
    backgroundColor: '#0284C7',
    borderColor: '#0284C7',
  },
  checkboxLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },

  modalAvatarContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  modalAvatarImage: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2.5,
    borderColor: '#4F46E5',
  },

  // Modal Actions
  modalActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
    paddingTop: 10,
  },
  modalAddBtn: {
    backgroundColor: '#4F46E5',
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 75,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  modalAddBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  modalCancelBtn: {
    backgroundColor: '#334155',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },

  bottomSpacer: {
    height: 30,
  },
});
