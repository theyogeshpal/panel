import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  RefreshControl,
  Modal,
  Linking,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { THEME } from '../../../constants/theme';
import { INSTITUTION_INFO, UNIVERSITY_DIRECTORY } from '../../../constants/mockData';
import {
  fetchUniversityDirectory,
  fetchEmergencyContact,
  fetchSocialProfile,
} from '../../../services/employeeService';
import * as Print from 'expo-print';
import { exportEmployeesPdf, generateEmployeesHtml } from '../../../utils/pdfGenerator';
import { exportEmployeesCsv } from '../../../utils/csvGenerator';
import PaginationBar from '../../../components/PaginationBar';

export default function UniversityDirectoryScreen() {
  const [directoryList, setDirectoryList] = useState(UNIVERSITY_DIRECTORY);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Export states
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  // Active Modals
  const [emergencyModal, setEmergencyModal] = useState({
    isOpen: false,
    employee: null,
  });

  const [socialModal, setSocialModal] = useState({
    isOpen: false,
    employee: null,
  });

  const [debouncedSearch, setDebouncedSearch] = React.useState(searchQuery);
  const [hasLoaded, setHasLoaded] = React.useState(false);

  React.useEffect(() => {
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
      const res = await fetchUniversityDirectory({ search: refresh ? searchQuery : debouncedSearch });
      if (res.items && res.items.length > 0) {
        setDirectoryList(res.items);
      }
    } catch (e) {
      // fallback handled in service
    } finally {
      setHasLoaded(true);
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  React.useEffect(() => {
    loadData(false);
  }, [debouncedSearch]);

  const handleRefresh = () => {
    loadData(true);
    showToast('University Directory refreshed');
  };

  // Search filter across Name, Designation, Email, Mobile
  const filteredDirectory = useMemo(() => {
    if (!searchQuery.trim()) return directoryList;
    const q = searchQuery.toLowerCase().trim();
    return directoryList.filter(
      (item) =>
        (item.name || '').toLowerCase().includes(q) ||
        (item.designation || '').toLowerCase().includes(q) ||
        (item.email || '').toLowerCase().includes(q) ||
        (item.mobile || '').includes(q) ||
        (item.college || '').toLowerCase().includes(q)
    );
  }, [directoryList, searchQuery]);

  const totalRecords = filteredDirectory.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;
  const paginatedDirectory = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredDirectory.slice(start, start + pageSize);
  }, [filteredDirectory, currentPage, pageSize]);

  // Open Emergency Contact Modal (Image 2) with API fetch
  const handleOpenEmergency = async (item) => {
    setEmergencyModal({
      isOpen: true,
      employee: item,
    });
    try {
      const contactRes = await fetchEmergencyContact(item.id);
      if (contactRes.data) {
        setEmergencyModal((prev) => ({
          ...prev,
          employee: {
            ...prev.employee,
            emergencyContact: {
              contactName: contactRes.data.contact_name,
              relation: contactRes.data.relation,
              mobile: contactRes.data.mobile,
              email: contactRes.data.email,
              country: contactRes.data.country,
              city: contactRes.data.city,
              state: contactRes.data.state,
              address: contactRes.data.address,
              pincode: contactRes.data.pincode,
            },
          },
        }));
      }
    } catch (e) {
      // fallback in place
    }
  };

  // Open Social Profile Modal (Image 3) with API fetch
  const handleOpenSocial = async (item) => {
    setSocialModal({
      isOpen: true,
      employee: item,
    });
    try {
      const socialRes = await fetchSocialProfile(item.id);
      if (socialRes.data) {
        setSocialModal((prev) => ({
          ...prev,
          employee: {
            ...prev.employee,
            socialProfile: socialRes.data,
          },
        }));
      }
    } catch (e) {
      // fallback in place
    }
  };

  // Native phone dialer
  const handleCall = (number) => {
    if (!number) return;
    Linking.openURL(`tel:${number}`).catch(() => showToast(`Cannot dial ${number}`));
  };

  // Native mail client
  const handleEmail = (email) => {
    if (!email) return;
    Linking.openURL(`mailto:${email}`).catch(() => showToast(`Cannot email ${email}`));
  };

  // Open WhatsApp
  const handleWhatsApp = (number) => {
    if (!number) return;
    Linking.openURL(`https://wa.me/91${number}`).catch(() =>
      showToast('WhatsApp not installed')
    );
  };

  // PDF Export
  const handleExportPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    showToast('Exporting Directory PDF...');
    try {
      const res = await exportEmployeesPdf(filteredDirectory);
      if (res.success) showToast('PDF downloaded / opened in viewer!');
      else showToast(`PDF Export failed: ${res.error || 'Unknown error'}`);
    } catch (e) {
      showToast('Error generating PDF');
    } finally {
      setIsExportingPdf(false);
    }
  };

  // CSV Export
  const handleExportCsv = async () => {
    if (isExportingCsv) return;
    setIsExportingCsv(true);
    showToast('Exporting Directory CSV...');
    try {
      const res = await exportEmployeesCsv(filteredDirectory);
      if (res.success) showToast('CSV downloaded / shared successfully!');
      else showToast(`CSV Export failed: ${res.error || 'Unknown error'}`);
    } catch (e) {
      showToast('Error generating CSV');
    } finally {
      setIsExportingCsv(false);
    }
  };

  // Native Print
  const handlePrint = async () => {
    if (isPrinting) return;
    setIsPrinting(true);
    try {
      showToast('Opening native print dialog...');
      const html = generateEmployeesHtml(filteredDirectory);
      await Print.printAsync({ html });
    } catch (e) {
      showToast('Print canceled or unavailable');
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* 1. Toast Notification */}
      {toastMessage && (
        <View style={styles.toastContainer}>
          <Text style={styles.toastText}>✓ {toastMessage}</Text>
        </View>
      )}

      {/* 2. Top App Bar */}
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
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#4F46E5"
            colors={['#4F46E5']}
          />
        }
      >
        {/* 3. Hero Header Banner (Mirrors Image 1 Banner) */}
        <View style={styles.heroBanner}>
          <View style={styles.heroLeft}>
            <View style={styles.heroIconBadge}>
              <Ionicons name="book-outline" size={24} color="#4F46E5" />
            </View>
            <View style={styles.heroTextContainer}>
              <Text style={styles.heroTitle}>University Directory</Text>
              <Text style={styles.heroSubtitle}>
                Manage and view details for University Directory
              </Text>
            </View>
          </View>
        </View>

        {/* 4. Controls Bar (20 records per page, Search, Export buttons) */}
        <View style={styles.controlsCard}>
          <View style={styles.controlsRowTop}>
            <View style={styles.recordsDropdown}>
              <Text style={styles.recordsNumber}>20</Text>
              <Ionicons name="chevron-down" size={14} color="#64748B" />
              <Text style={styles.recordsText}>records per page</Text>
            </View>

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
              placeholder="Search by name, designation, email, phone..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={(text) => {
                setSearchQuery(text);
                setCurrentPage(1);
              }}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => {
                  setSearchQuery('');
                  setCurrentPage(1);
                }}
                style={styles.clearSearchBtn}
              >
                <Ionicons name="close-circle" size={18} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* 5. Directory Count Summary */}
        <View style={styles.summaryCountBar}>
          <Text style={styles.summaryCountText}>
            Showing <Text style={styles.summaryCountHighlight}>{filteredDirectory.length}</Text> Entries in Directory
          </Text>
        </View>

        {/* 6. Directory Cards List (Mirrors Image 1 Table Rows) */}
        {paginatedDirectory.map((emp, index) => {
          const serial = (currentPage - 1) * pageSize + index + 1;
          return (
            <View key={emp.id || index} style={styles.employeeCard}>
              {/* Serial Badge */}
              <View style={styles.serialBadge}>
                <Text style={styles.serialText}>#{serial}</Text>
              </View>

              {/* Header: Avatar, Name, College, Designation */}
              <View style={styles.cardHeaderRow}>
                <View style={styles.avatarWrapper}>
                  <Image source={{ uri: emp.avatarUrl }} style={styles.avatarImage} />
                </View>
                <View style={styles.headerInfo}>
                  <Text style={styles.empName}>{emp.name}</Text>
                  <Text style={styles.empDesignation}>{emp.designation}</Text>
                  <Text style={styles.empCollege}>{emp.college}</Text>
                </View>
              </View>

              {/* Contact Info (Email & Phone) */}
              <View style={styles.contactContainer}>
                {emp.email ? (
                  <TouchableOpacity
                    style={styles.contactItemRow}
                    onPress={() => handleEmail(emp.email)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="mail" size={14} color="#F59E0B" />
                    <Text style={styles.contactEmailText}>{emp.email}</Text>
                  </TouchableOpacity>
                ) : null}

                {emp.mobile ? (
                  <TouchableOpacity
                    style={styles.contactItemRow}
                    onPress={() => handleCall(emp.mobile)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="call" size={14} color="#10B981" />
                    <Text style={styles.contactPhoneText}>{emp.mobile}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              {/* Action Buttons: View Emergency Contacts & View Social Profile (From Image 1) */}
              <View style={styles.actionButtonsRow}>
                <TouchableOpacity
                  style={styles.emergencyBtn}
                  onPress={() => handleOpenEmergency(emp)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="shield-checkmark" size={15} color="#2563EB" />
                  <Text style={styles.emergencyBtnText}>View Emergency</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.socialBtn}
                  onPress={() => handleOpenSocial(emp)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="share-social" size={15} color="#4F46E5" />
                  <Text style={styles.socialBtnText}>View Social Profile</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        {/* Pagination Bar */}
        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          totalRecords={totalRecords}
          pageSize={pageSize}
          onPageChange={(page) => setCurrentPage(page)}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* =========================================================================
          IMAGE 2 MODAL: EMERGENCY CONTACTS LIST
          ========================================================================= */}
      <Modal
        visible={emergencyModal.isOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setEmergencyModal({ isOpen: false, employee: null })}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {/* Header Banner */}
            <View style={styles.modalHeaderPurple}>
              <View style={styles.modalHeaderTitleRow}>
                <Ionicons name="list" size={20} color="#FFFFFF" />
                <View>
                  <Text style={styles.modalHeaderTitle}>Emergency Contacts List</Text>
                  <Text style={styles.modalHeaderSubtitle}>
                    Manage and view details for Emergency Contacts List
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setEmergencyModal({ isOpen: false, employee: null })}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Content Table / Data (Matching Image 2) */}
            <ScrollView style={styles.modalBodyScroll} showsVerticalScrollIndicator={false}>
              {emergencyModal.employee && (
                <View style={styles.emergencyDetailsCard}>
                  {/* Employee Name */}
                  <View style={styles.emergencyFieldGroup}>
                    <Text style={styles.fieldLabel}>EMPLOYEE NAME</Text>
                    <Text style={styles.fieldValueBold}>
                      {emergencyModal.employee.name}
                    </Text>
                  </View>

                  {/* Contact Name & Relation */}
                  <View style={styles.twoColRow}>
                    <View style={styles.col}>
                      <Text style={styles.fieldLabel}>CONTACT NAME</Text>
                      <Text style={styles.fieldValue}>
                        {emergencyModal.employee.emergencyContact?.contactName || 'Not Provided'}
                      </Text>
                    </View>
                    <View style={styles.col}>
                      <Text style={styles.fieldLabel}>RELATION</Text>
                      <View style={styles.relationBadge}>
                        <Text style={styles.relationBadgeText}>
                          {emergencyModal.employee.emergencyContact?.relation || 'Guardian'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Mobile & Email */}
                  <View style={styles.twoColRow}>
                    <View style={styles.col}>
                      <Text style={styles.fieldLabel}>MOBILE</Text>
                      <TouchableOpacity
                        style={styles.phoneCallRow}
                        onPress={() =>
                          handleCall(emergencyModal.employee.emergencyContact?.mobile)
                        }
                      >
                        <Ionicons name="call" size={14} color="#10B981" />
                        <Text style={styles.phoneNumberText}>
                          {emergencyModal.employee.emergencyContact?.mobile || 'N/A'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <View style={styles.col}>
                      <Text style={styles.fieldLabel}>EMAIL</Text>
                      <Text style={styles.fieldValue}>
                        {emergencyModal.employee.emergencyContact?.email || 'N/A'}
                      </Text>
                    </View>
                  </View>

                  {/* Country, City, State */}
                  <View style={styles.threeColRow}>
                    <View style={styles.col}>
                      <Text style={styles.fieldLabel}>COUNTRY</Text>
                      <Text style={styles.fieldValue}>
                        {emergencyModal.employee.emergencyContact?.country || 'India'}
                      </Text>
                    </View>
                    <View style={styles.col}>
                      <Text style={styles.fieldLabel}>CITY</Text>
                      <Text style={styles.fieldValue}>
                        {emergencyModal.employee.emergencyContact?.city || 'Pauri'}
                      </Text>
                    </View>
                    <View style={styles.col}>
                      <Text style={styles.fieldLabel}>STATE</Text>
                      <Text style={styles.fieldValue}>
                        {emergencyModal.employee.emergencyContact?.state || 'Uttarakhand'}
                      </Text>
                    </View>
                  </View>

                  {/* Address & Pin code */}
                  <View style={styles.emergencyFieldGroup}>
                    <Text style={styles.fieldLabel}>ADDRESS</Text>
                    <Text style={styles.fieldValue}>
                      {emergencyModal.employee.emergencyContact?.address || 'N/A'}
                    </Text>
                  </View>

                  <View style={styles.emergencyFieldGroup}>
                    <Text style={styles.fieldLabel}>PIN CODE</Text>
                    <Text style={styles.fieldValue}>
                      {emergencyModal.employee.emergencyContact?.pincode || '246001'}
                    </Text>
                  </View>

                  {/* Quick Action: Call Emergency Contact */}
                  <TouchableOpacity
                    style={styles.callNowBtn}
                    onPress={() =>
                      handleCall(emergencyModal.employee.emergencyContact?.mobile)
                    }
                    activeOpacity={0.8}
                  >
                    <Ionicons name="call" size={16} color="#FFFFFF" />
                    <Text style={styles.callNowBtnText}>Call Emergency Contact</Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* =========================================================================
          IMAGE 3 MODAL: EMPLOYEE SOCIAL PROFILE
          ========================================================================= */}
      <Modal
        visible={socialModal.isOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setSocialModal({ isOpen: false, employee: null })}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {/* Header Banner */}
            <View style={styles.modalHeaderPurple}>
              <View style={styles.modalHeaderTitleRow}>
                <Ionicons name="people" size={20} color="#FFFFFF" />
                <View>
                  <Text style={styles.modalHeaderTitle}>Employee Social Profile</Text>
                  <Text style={styles.modalHeaderSubtitle}>
                    Manage and view details for Employee Social Profile
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setSocialModal({ isOpen: false, employee: null })}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Social Media Inputs (Matching Image 3) */}
            <ScrollView style={styles.modalBodyScroll} showsVerticalScrollIndicator={false}>
              {socialModal.employee && (
                <View style={styles.socialFormContainer}>
                  {/* 1. Facebook Profile */}
                  <View style={styles.socialInputGroup}>
                    <Text style={styles.socialLabel}>Facebook Profile</Text>
                    <View style={styles.socialInputWrapper}>
                      <Ionicons name="logo-facebook" size={18} color="#1877F2" style={styles.socialIcon} />
                      <TextInput
                        style={styles.socialInput}
                        placeholder="Facebook Profile"
                        placeholderTextColor="#94A3B8"
                        value={socialModal.employee.socialProfile?.facebook || ''}
                        editable={false}
                      />
                    </View>
                  </View>

                  {/* 2. LinkedIn Profile */}
                  <View style={styles.socialInputGroup}>
                    <Text style={styles.socialLabel}>LinkedIn Profile</Text>
                    <View style={styles.socialInputWrapper}>
                      <Ionicons name="logo-linkedin" size={18} color="#0A66C2" style={styles.socialIcon} />
                      <TextInput
                        style={styles.socialInput}
                        placeholder="Linkedin Profile"
                        placeholderTextColor="#94A3B8"
                        value={socialModal.employee.socialProfile?.linkedin || ''}
                        editable={false}
                      />
                    </View>
                  </View>

                  {/* 3. Twitter Profile (X) */}
                  <View style={styles.socialInputGroup}>
                    <Text style={styles.socialLabel}>Twitter Profile (X)</Text>
                    <View style={styles.socialInputWrapper}>
                      <Ionicons name="logo-twitter" size={18} color="#0F172A" style={styles.socialIcon} />
                      <TextInput
                        style={styles.socialInput}
                        placeholder="Twitter (X)"
                        placeholderTextColor="#94A3B8"
                        value={socialModal.employee.socialProfile?.twitter || ''}
                        editable={false}
                      />
                    </View>
                  </View>

                  {/* 4. WhatsApp Profile */}
                  <View style={styles.socialInputGroup}>
                    <Text style={styles.socialLabel}>WhatsApp Profile</Text>
                    <View style={styles.socialInputWrapper}>
                      <Ionicons name="logo-whatsapp" size={18} color="#22C55E" style={styles.socialIcon} />
                      <TextInput
                        style={styles.socialInput}
                        placeholder="WhatsApp Number"
                        placeholderTextColor="#94A3B8"
                        value={socialModal.employee.socialProfile?.whatsapp || socialModal.employee.mobile}
                        editable={false}
                      />
                      {socialModal.employee.socialProfile?.whatsapp || socialModal.employee.mobile ? (
                        <TouchableOpacity
                          style={styles.whatsappActionBtn}
                          onPress={() =>
                            handleWhatsApp(
                              socialModal.employee.socialProfile?.whatsapp ||
                                socialModal.employee.mobile
                            )
                          }
                        >
                          <Text style={styles.whatsappActionText}>Chat</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>

                  {/* 5. Research Gate Link */}
                  <View style={styles.socialInputGroup}>
                    <Text style={styles.socialLabel}>Research Gate Link</Text>
                    <View style={styles.socialInputWrapper}>
                      <Ionicons name="search" size={18} color="#00CCBB" style={styles.socialIcon} />
                      <TextInput
                        style={styles.socialInput}
                        placeholder="Research Gate Link"
                        placeholderTextColor="#94A3B8"
                        value={socialModal.employee.socialProfile?.researchGate || ''}
                        editable={false}
                      />
                    </View>
                  </View>

                  {/* 6. ORCID ID */}
                  <View style={styles.socialInputGroup}>
                    <Text style={styles.socialLabel}>ORCID ID</Text>
                    <View style={styles.socialInputWrapper}>
                      <Ionicons name="finger-print-outline" size={18} color="#A6CE39" style={styles.socialIcon} />
                      <TextInput
                        style={styles.socialInput}
                        placeholder="ORCID ID"
                        placeholderTextColor="#94A3B8"
                        value={socialModal.employee.socialProfile?.orcid || ''}
                        editable={false}
                      />
                    </View>
                  </View>

                  {/* 7. Google Scholar */}
                  <View style={styles.socialInputGroup}>
                    <Text style={styles.socialLabel}>Google Scholar</Text>
                    <View style={styles.socialInputWrapper}>
                      <Ionicons name="school" size={18} color="#4285F4" style={styles.socialIcon} />
                      <TextInput
                        style={styles.socialInput}
                        placeholder="Google Scholar"
                        placeholderTextColor="#94A3B8"
                        value={socialModal.employee.socialProfile?.googleScholar || ''}
                        editable={false}
                      />
                    </View>
                  </View>

                  {/* 8. Scopus Id */}
                  <View style={styles.socialInputGroup}>
                    <Text style={styles.socialLabel}>Scopus Id</Text>
                    <View style={styles.socialInputWrapper}>
                      <Ionicons name="analytics" size={18} color="#FF8200" style={styles.socialIcon} />
                      <TextInput
                        style={styles.socialInput}
                        placeholder="Scopus Id"
                        placeholderTextColor="#94A3B8"
                        value={socialModal.employee.socialProfile?.scopus || ''}
                        editable={false}
                      />
                    </View>
                  </View>

                  {/* 9. Academia */}
                  <View style={styles.socialInputGroup}>
                    <Text style={styles.socialLabel}>Academia</Text>
                    <View style={styles.socialInputWrapper}>
                      <Ionicons name="shield" size={18} color="#2C3E50" style={styles.socialIcon} />
                      <TextInput
                        style={styles.socialInput}
                        placeholder="Academia"
                        placeholderTextColor="#94A3B8"
                        value={socialModal.employee.socialProfile?.academia || ''}
                        editable={false}
                      />
                    </View>
                  </View>
                </View>
              )}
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

  // Hero Banner (Image 1)
  heroBanner: {
    backgroundColor: '#4F46E5',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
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
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTextContainer: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 19,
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
  },
  clearSearchBtn: {
    padding: 4,
  },

  // Summary Count
  summaryCountBar: {
    marginHorizontal: 18,
    marginTop: 12,
    marginBottom: 4,
  },
  summaryCountText: {
    fontSize: 12.5,
    color: '#64748B',
    fontWeight: '500',
  },
  summaryCountHighlight: {
    color: '#4F46E5',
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
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarWrapper: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'rgba(124, 58, 237, 0.4)',
    overflow: 'hidden',
    backgroundColor: '#EEF2FF',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  headerInfo: {
    flex: 1,
    paddingRight: 24,
  },
  empName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#4F46E5',
  },
  empDesignation: {
    fontSize: 12,
    color: '#0F172A',
    fontWeight: '700',
    marginTop: 2,
  },
  empCollege: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },

  // Contact Info
  contactContainer: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 6,
  },
  contactItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  contactEmailText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '500',
  },
  contactPhoneText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '600',
  },

  // Action Buttons (Emergency & Social Profile)
  actionButtonsRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    flexDirection: 'row',
    gap: 8,
  },
  emergencyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  emergencyBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#2563EB',
  },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  socialBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#4F46E5',
  },

  // =========================================================================
  // MODALS STYLING (Matching Images 2 & 3)
  // =========================================================================
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 580,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    maxHeight: '88%',
  },
  modalHeaderPurple: {
    backgroundColor: '#4F46E5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  modalHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  modalHeaderTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  modalHeaderSubtitle: {
    color: '#EEF2FF',
    fontSize: 11,
    marginTop: 1,
  },
  modalCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  modalBodyScroll: {
    backgroundColor: '#FFFFFF',
  },

  // Emergency Details (Image 2)
  emergencyDetailsCard: {
    padding: 18,
    gap: 12,
  },
  emergencyFieldGroup: {
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  fieldValue: {
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '600',
  },
  fieldValueBold: {
    fontSize: 15,
    fontWeight: '800',
    color: '#4F46E5',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  threeColRow: {
    flexDirection: 'row',
    gap: 8,
  },
  col: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  relationBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 2,
  },
  relationBadgeText: {
    fontSize: 11.5,
    color: '#4F46E5',
    fontWeight: '700',
  },
  phoneCallRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  phoneNumberText: {
    fontSize: 13,
    color: '#10B981',
    fontWeight: '700',
  },
  callNowBtn: {
    marginTop: 8,
    backgroundColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
  },
  callNowBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },

  // Social Profile (Image 3)
  socialFormContainer: {
    padding: 18,
    gap: 12,
  },
  socialInputGroup: {
    gap: 4,
  },
  socialLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  socialInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 42,
  },
  socialIcon: {
    marginRight: 10,
  },
  socialInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
  },
  whatsappActionBtn: {
    backgroundColor: '#22C55E',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  whatsappActionText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },

  bottomSpacer: {
    height: 30,
  },
});
