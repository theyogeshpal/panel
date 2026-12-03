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
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { THEME } from '../../../constants/theme';
import {
  INSTITUTION_INFO,
  PREVIOUS_SERVICE_APPROVALS,
  QUALIFICATIONS_APPROVALS,
} from '../../../constants/mockData';
import {
  fetchQualificationsApprovals,
  fetchPreviousServiceApprovals,
  submitQualificationAction,
  submitPreviousServiceAction,
} from '../../../services/employeeService';
import * as Print from 'expo-print';
import { exportEmployeesPdf, generateEmployeesHtml } from '../../../utils/pdfGenerator';
import { exportEmployeesCsv } from '../../../utils/csvGenerator';
import PaginationBar from '../../../components/PaginationBar';

export default function ProfileApprovalsScreen() {
  // Active Tab: 'qualifications' (Tab 1) | 'previous-service' (Tab 2)
  const [activeTab, setActiveTab] = useState('qualifications');
  const [searchQuery, setSearchQuery] = useState('');
  const [qualPage, setQualPage] = useState(1);
  const [qualPageSize, setQualPageSize] = useState(10);
  const [servicePage, setServicePage] = useState(1);
  const [servicePageSize, setServicePageSize] = useState(10);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Export states
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  // Tab 1 & Tab 2 datasets
  const [qualificationsList, setQualificationsList] = useState(QUALIFICATIONS_APPROVALS);
  const [previousServiceList, setPreviousServiceList] = useState(PREVIOUS_SERVICE_APPROVALS);

  // Action Modal State (Approve / Reject)
  const [actionModal, setActionModal] = useState({
    isOpen: false,
    item: null,
    actionType: 'approve', // 'approve' | 'reject'
    tab: 'qualifications',
    remarks: '',
  });

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadData = async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else if (qualificationsList.length === 0 && previousServiceList.length === 0) setIsLoading(true);

    try {
      const [qualRes, serviceRes] = await Promise.all([
        fetchQualificationsApprovals(),
        fetchPreviousServiceApprovals(),
      ]);
      if (qualRes.items) setQualificationsList(qualRes.items);
      if (serviceRes.items) setPreviousServiceList(serviceRes.items);
    } catch (e) {
      // fallback handled inside service
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  React.useEffect(() => {
    loadData(false);
  }, []);

  const handleRefresh = () => {
    loadData(true);
    showToast('Approvals list refreshed');
  };

  // Filter Tab 1: Qualifications
  const filteredQualifications = useMemo(() => {
    if (!searchQuery.trim()) return qualificationsList;
    const q = searchQuery.toLowerCase().trim();
    return qualificationsList.filter(
      (item) =>
        (item.employeeName || '').toLowerCase().includes(q) ||
        (item.school || '').toLowerCase().includes(q) ||
        (item.degree || '').toLowerCase().includes(q) ||
        (item.college || '').toLowerCase().includes(q)
    );
  }, [qualificationsList, searchQuery]);

  // Filter Tab 2: Previous Service
  const filteredPreviousService = useMemo(() => {
    if (!searchQuery.trim()) return previousServiceList;
    const q = searchQuery.toLowerCase().trim();
    return previousServiceList.filter(
      (item) =>
        (item.employeeName || '').toLowerCase().includes(q) ||
        (item.college || '').toLowerCase().includes(q) ||
        (item.previousCollege || '').toLowerCase().includes(q) ||
        (item.designation || '').toLowerCase().includes(q) ||
        (item.username || '').toLowerCase().includes(q)
    );
  }, [previousServiceList, searchQuery]);

  const totalQualRecords = filteredQualifications.length;
  const totalQualPages = Math.ceil(totalQualRecords / qualPageSize) || 1;
  const paginatedQualifications = useMemo(() => {
    const start = (qualPage - 1) * qualPageSize;
    return filteredQualifications.slice(start, start + qualPageSize);
  }, [filteredQualifications, qualPage, qualPageSize]);

  const totalServiceRecords = filteredPreviousService.length;
  const totalServicePages = Math.ceil(totalServiceRecords / servicePageSize) || 1;
  const paginatedPreviousService = useMemo(() => {
    const start = (servicePage - 1) * servicePageSize;
    return filteredPreviousService.slice(start, start + servicePageSize);
  }, [filteredPreviousService, servicePage, servicePageSize]);

  // Open Approval / Rejection confirmation modal
  const handleOpenAction = (item, actionType, tab) => {
    setActionModal({
      isOpen: true,
      item,
      actionType,
      tab,
      remarks: actionType === 'approve' ? 'Verified with institutional records' : 'Insufficient documentation',
    });
  };

  // Submit Approval / Rejection
  const handleSubmitAction = async () => {
    const { item, actionType, tab, remarks } = actionModal;
    const statusText = actionType === 'approve' ? 'Approved' : 'Rejected';

    if (tab === 'qualifications') {
      submitQualificationAction(item.id, actionType, remarks);
      setQualificationsList((prev) =>
        prev.map((q) => (q.id === item.id ? { ...q, approvalStatus: statusText, remarks } : q))
      );
    } else {
      submitPreviousServiceAction(item.id, actionType, remarks);
      setPreviousServiceList((prev) =>
        prev.map((s) => (s.id === item.id ? { ...s, approvalStatus: statusText, remarks } : s))
      );
    }

    setActionModal({ isOpen: false, item: null, actionType: 'approve', tab: 'qualifications', remarks: '' });
    showToast(`Record ${statusText} successfully!`);
  };

  // Add Sample Qualification Record if empty
  const handleAddSampleQualification = () => {
    const sample = {
      id: `qual-${Date.now()}`,
      serialNo: qualificationsList.length + 1,
      college: 'College of Forestry',
      department: 'Silviculture and Agroforestry',
      employeeName: 'Dr. Vipin Kumar',
      designation: 'Assistant Professor',
      school: 'GBPUAT Pantnagar',
      educationLevel: 'Ph.D in Forestry',
      document: 'phd_degree_verification.pdf',
      approvalStatus: 'Pending',
      remarks: 'Pending Dean Verification',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    };
    setQualificationsList([sample, ...qualificationsList]);
    showToast('Sample qualification request added!');
  };

  // PDF Export
  const handleExportPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    showToast('Exporting Approvals PDF...');
    try {
      const itemsToExport = activeTab === 'qualifications' ? filteredQualifications : filteredPreviousService;
      const res = await exportEmployeesPdf(itemsToExport);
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
    showToast('Exporting Approvals CSV...');
    try {
      const itemsToExport = activeTab === 'qualifications' ? filteredQualifications : filteredPreviousService;
      const res = await exportEmployeesCsv(itemsToExport);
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
      const itemsToExport = activeTab === 'qualifications' ? filteredQualifications : filteredPreviousService;
      const html = generateEmployeesHtml(itemsToExport);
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
        {/* 3. Hero Header Banner (Mirrors Screenshot 1 & 2 Banner) */}
        <View style={styles.heroBanner}>
          <View style={styles.heroTopRow}>
            <View style={styles.heroIconBadge}>
              <Ionicons name="id-card" size={24} color="#4F46E5" />
            </View>
            <View style={styles.heroTextContainer}>
              <Text style={styles.heroTitle}>Employee Profile Approvals</Text>
              <Text style={styles.heroSubtitle}>
                Review, verify, and approve pending employee qualifications and previous service records.
              </Text>
            </View>
          </View>

          <View style={styles.heroBadgeRow}>
            <View style={styles.pendingBadgePill}>
              <Ionicons name="time-outline" size={13} color="#FFFFFF" />
              <Text style={styles.pendingBadgeText}>Pending Approvals</Text>
            </View>
          </View>
        </View>

        {/* 4. Tab Switcher (The 2 Tabs from Screenshot 1 & 2) */}
        <View style={styles.tabSwitcherContainer}>
          <TouchableOpacity
            style={[
              styles.tabSwitchButton,
              activeTab === 'qualifications' && styles.tabSwitchButtonActive,
            ]}
            onPress={() => setActiveTab('qualifications')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="school-outline"
              size={16}
              color={activeTab === 'qualifications' ? '#FFFFFF' : '#64748B'}
            />
            <Text
              style={[
                styles.tabSwitchText,
                activeTab === 'qualifications' && styles.tabSwitchTextActive,
              ]}
            >
              Qualifications Approval
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabSwitchButton,
              activeTab === 'previous-service' && styles.tabSwitchButtonActive,
            ]}
            onPress={() => setActiveTab('previous-service')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="briefcase-outline"
              size={16}
              color={activeTab === 'previous-service' ? '#FFFFFF' : '#64748B'}
            />
            <Text
              style={[
                styles.tabSwitchText,
                activeTab === 'previous-service' && styles.tabSwitchTextActive,
              ]}
            >
              Previous Service Detail
            </Text>
            {/* {previousServiceList.filter((s) => s.approvalStatus === 'Pending').length > 0 && (
              <View style={styles.tabCountBadge}>
                <Text style={styles.tabCountBadgeText}>
                  {previousServiceList.filter((s) => s.approvalStatus === 'Pending').length}
                </Text>
              </View>
            )} */}
          </TouchableOpacity>
        </View>

        {/* 5. Controls Bar (Records per page, Search & Export Buttons) */}
        <View style={styles.controlsCard}>
          <View style={styles.controlsRowTop}>
            <View style={styles.recordsDropdown}>
              <Text style={styles.recordsNumber}>10</Text>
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
              placeholder="Search by employee, college, department..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={(text) => {
                setSearchQuery(text);
                setQualPage(1);
                setServicePage(1);
              }}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => {
                  setSearchQuery('');
                  setQualPage(1);
                  setServicePage(1);
                }}
                style={styles.clearSearchBtn}
              >
                <Ionicons name="close-circle" size={18} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* =========================================================================
            TAB 1: QUALIFICATIONS APPROVAL (Screenshot 1)
            ========================================================================= */}
        {activeTab === 'qualifications' && (
          <View style={styles.tabContentContainer}>
            {filteredQualifications.length === 0 ? (
              /* Empty state matching Screenshot 1 ("No data available in table") */
              <View style={styles.emptyTableCard}>
                <View style={styles.emptyIconCircle}>
                  <Ionicons name="school-outline" size={36} color="#94A3B8" />
                </View>
                <Text style={styles.emptyTableTitle}>No data available in table</Text>
                <Text style={styles.emptyTableSubtitle}>
                  Showing 0 to 0 of 0 entries. There are currently no pending qualification approvals.
                </Text>
                <TouchableOpacity
                  style={styles.addSampleButton}
                  onPress={handleAddSampleQualification}
                  activeOpacity={0.8}
                >
                  <Ionicons name="add-circle-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.addSampleButtonText}>+ Add Sample Qualification Request</Text>
                </TouchableOpacity>
              </View>
            ) : (
              paginatedQualifications.map((item, idx) => (
                <View key={item.id || idx} style={styles.recordCard}>
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.avatarWrapper}>
                      <Image source={{ uri: item.avatarUrl }} style={styles.avatarImage} />
                    </View>
                    <View style={styles.headerInfo}>
                      <Text style={styles.empName}>{item.employeeName}</Text>
                      <Text style={styles.empRole}>{item.designation}</Text>
                      <Text style={styles.empCollege}>{item.college}</Text>
                    </View>
                    <View
                      style={[
                        styles.statusBadge,
                        item.approvalStatus === 'Approved'
                          ? styles.statusApproved
                          : item.approvalStatus === 'Rejected'
                          ? styles.statusRejected
                          : styles.statusPending,
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusBadgeText,
                          item.approvalStatus === 'Approved'
                            ? styles.statusTextApproved
                            : item.approvalStatus === 'Rejected'
                            ? styles.statusTextRejected
                            : styles.statusTextPending,
                        ]}
                      >
                        {item.approvalStatus || 'Pending'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.detailGrid}>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>Department</Text>
                      <Text style={styles.detailValue}>{item.department}</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>Education Level / Degree</Text>
                      <Text style={styles.detailValue}>{item.educationLevel}</Text>
                    </View>
                    <View style={styles.detailItemFull}>
                      <Text style={styles.detailLabel}>School / Board / University</Text>
                      <Text style={styles.detailValue}>{item.school}</Text>
                    </View>
                  </View>

                  {item.document && (
                    <TouchableOpacity
                      style={styles.documentRow}
                      onPress={() => showToast(`Opening document: ${item.document}...`)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="document-attach" size={16} color="#4F46E5" />
                      <Text style={styles.documentText}>{item.document}</Text>
                      <Ionicons name="download-outline" size={16} color="#4F46E5" />
                    </TouchableOpacity>
                  )}

                  {item.approvalStatus === 'Pending' && (
                    <View style={styles.actionButtonRow}>
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.approveBtn]}
                        onPress={() => handleOpenAction(item, 'approve', 'qualifications')}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
                        <Text style={styles.actionBtnText}>Approve</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.actionBtn, styles.rejectBtn]}
                        onPress={() => handleOpenAction(item, 'reject', 'qualifications')}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="close-circle" size={16} color="#FFFFFF" />
                        <Text style={styles.actionBtnText}>Reject</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ))
            )}

            {totalQualRecords > 0 && (
              <PaginationBar
                currentPage={qualPage}
                totalPages={totalQualPages}
                totalRecords={totalQualRecords}
                pageSize={qualPageSize}
                onPageChange={(page) => setQualPage(page)}
                onPageSizeChange={(size) => {
                  setQualPageSize(size);
                  setQualPage(1);
                }}
              />
            )}
          </View>
        )}

        {/* =========================================================================
            TAB 2: PREVIOUS SERVICE DETAIL (Screenshot 2 - Dr. Vipin Kumar)
            ========================================================================= */}
        {activeTab === 'previous-service' && (
          <View style={styles.tabContentContainer}>
            <View style={styles.summaryCountBar}>
              <Text style={styles.summaryCountText}>
                Showing <Text style={styles.summaryCountHighlight}>{filteredPreviousService.length}</Text> entries
              </Text>
            </View>

            {paginatedPreviousService.map((service, idx) => (
              <View key={service.id || idx} style={styles.recordCard}>
                {/* Header Row */}
                <View style={styles.cardHeaderRow}>
                  <View style={styles.avatarWrapper}>
                    <Image source={{ uri: service.avatarUrl }} style={styles.avatarImage} />
                  </View>
                  <View style={styles.headerInfo}>
                    <Text style={styles.empName}>{service.employeeName}</Text>
                    <Text style={styles.uidText}>
                      UID : <Text style={styles.uidHighlight}>{service.username}</Text>
                    </Text>
                    <Text style={styles.empRole}>{service.designation}</Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      service.approvalStatus === 'Approved'
                        ? styles.statusApproved
                        : service.approvalStatus === 'Rejected'
                        ? styles.statusRejected
                        : styles.statusPending,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        service.approvalStatus === 'Approved'
                          ? styles.statusTextApproved
                          : service.approvalStatus === 'Rejected'
                          ? styles.statusTextRejected
                          : styles.statusTextPending,
                      ]}
                    >
                      {service.approvalStatus || 'Pending'}
                    </Text>
                  </View>
                </View>

                {/* Institutional College & Department */}
                <View style={styles.instituteBox}>
                  <View style={styles.infoRowSimple}>
                    <Text style={styles.infoLabelSimple}>COLLEGE : </Text>
                    <Text style={styles.infoValSimple}>{service.college}</Text>
                  </View>
                  <View style={styles.infoRowSimple}>
                    <Text style={styles.infoLabelSimple}>DEPARTMENT : </Text>
                    <Text style={styles.infoValSimple}>{service.department}</Text>
                  </View>
                </View>

                {/* Table Data from Screenshot 2 */}
                <View style={styles.detailGrid}>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Previous Institute / Company</Text>
                    <Text style={styles.detailValueBold}>{service.previousCollege}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Previous Designation</Text>
                    <Text style={styles.detailValueBold}>{service.previousDesignation}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Employment Status</Text>
                    <Text style={styles.detailValue}>{service.employmentStatus}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Post / Group</Text>
                    <Text style={styles.detailValue}>
                      {service.post} (Group {service.group})
                    </Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Scale Category Pay</Text>
                    <Text style={styles.detailValue}>{service.scaleCategoryPay}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Current Pay Scale / Basic</Text>
                    <Text style={styles.detailValue}>
                      ₹{service.currentPayScale} (Basic: ₹{service.basicPay})
                    </Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Date of Joining</Text>
                    <Text style={styles.detailValue}>{service.dateOfJoining}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Date of Retirement</Text>
                    <Text style={styles.detailValue}>{service.dateOfRetirement}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Mode of Entry</Text>
                    <Text style={styles.detailValue}>{service.modeOfEntry}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Promotion</Text>
                    <Text style={styles.detailValue}>
                      {service.promotion} ({service.dateOfPromotion})
                    </Text>
                  </View>
                </View>

                {/* Approval Remarks if available */}
                {service.remarks && (
                  <View style={styles.remarksBox}>
                    <Text style={styles.remarksLabel}>Remarks : </Text>
                    <Text style={styles.remarksValue}>{service.remarks}</Text>
                  </View>
                )}

                {/* Action Buttons: Approve / Reject (From Screenshot 2) */}
                {service.approvalStatus === 'Pending' && (
                  <View style={styles.actionButtonRow}>
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.approveBtn]}
                      onPress={() => handleOpenAction(service, 'approve', 'previous-service')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
                      <Text style={styles.actionBtnText}>Approve Record</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.actionBtn, styles.rejectBtn]}
                      onPress={() => handleOpenAction(service, 'reject', 'previous-service')}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="close-circle" size={16} color="#FFFFFF" />
                      <Text style={styles.actionBtnText}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))}

            {totalServiceRecords > 0 && (
              <PaginationBar
                currentPage={servicePage}
                totalPages={totalServicePages}
                totalRecords={totalServiceRecords}
                pageSize={servicePageSize}
                onPageChange={(page) => setServicePage(page)}
                onPageSizeChange={(size) => {
                  setServicePageSize(size);
                  setServicePage(1);
                }}
              />
            )}
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* =========================================================================
          ACTION CONFIRMATION MODAL (Approve / Reject Dialog)
          ========================================================================= */}
      <Modal
        visible={actionModal.isOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setActionModal({ ...actionModal, isOpen: false })}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.actionModalCard}>
            <View
              style={[
                styles.actionModalHeader,
                {
                  backgroundColor:
                    actionModal.actionType === 'approve' ? '#10B981' : '#EF4444',
                },
              ]}
            >
              <Text style={styles.actionModalTitle}>
                {actionModal.actionType === 'approve'
                  ? 'Approve Profile Record'
                  : 'Reject Profile Record'}
              </Text>
              <TouchableOpacity
                onPress={() => setActionModal({ ...actionModal, isOpen: false })}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <View style={styles.actionModalBody}>
              <Text style={styles.confirmQuestion}>
                Are you sure you want to {actionModal.actionType} the submission for{' '}
                <Text style={{ fontWeight: '800', color: '#0F172A' }}>
                  {actionModal.item?.employeeName}
                </Text>
                ?
              </Text>

              <Text style={styles.inputLabel}>Approval Remarks / Comments</Text>
              <TextInput
                style={styles.remarksInput}
                placeholder="Enter remarks..."
                placeholderTextColor="#94A3B8"
                multiline
                numberOfLines={3}
                value={actionModal.remarks}
                onChangeText={(text) =>
                  setActionModal((prev) => ({ ...prev, remarks: text }))
                }
              />

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[
                    styles.confirmActionBtn,
                    {
                      backgroundColor:
                        actionModal.actionType === 'approve' ? '#10B981' : '#EF4444',
                    },
                  ]}
                  onPress={handleSubmitAction}
                  activeOpacity={0.8}
                >
                  <Text style={styles.confirmActionBtnText}>
                    {actionModal.actionType === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setActionModal({ ...actionModal, isOpen: false })}
                  activeOpacity={0.8}
                >
                  <Text style={styles.cancelActionBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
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

  // Hero Banner (Vibrant Purple Box)
  heroBanner: {
    backgroundColor: '#4F46E5',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  heroTopRow: {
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
  heroBadgeRow: {
    flexDirection: 'row',
  },
  pendingBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  pendingBadgeText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },

  // Tab Switcher Container
  tabSwitcherContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 14,
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  tabSwitchButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
    gap: 6,
  },
  tabSwitchButtonActive: {
    backgroundColor: '#4F46E5',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  tabSwitchText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#64748B',
  },
  tabSwitchTextActive: {
    color: '#FFFFFF',
  },
  tabCountBadge: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    marginLeft: 2,
  },
  tabCountBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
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

  // Tab Content
  tabContentContainer: {
    marginTop: 6,
  },
  summaryCountBar: {
    marginHorizontal: 18,
    marginTop: 8,
    marginBottom: 4,
  },
  summaryCountText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  summaryCountHighlight: {
    color: '#4F46E5',
    fontWeight: '700',
  },

  // Empty Table Card (Screenshot 1)
  emptyTableCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 16,
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTableTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 6,
  },
  emptyTableSubtitle: {
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  addSampleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  addSampleButtonText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },

  // Record Card
  recordCard: {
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
  },
  empName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#4F46E5',
  },
  uidText: {
    fontSize: 11.5,
    color: '#0284C7',
    fontWeight: '700',
    marginTop: 1,
  },
  uidHighlight: {
    color: '#334155',
  },
  empRole: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 1,
  },
  empCollege: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 1,
  },

  // Status Badge
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusPending: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  statusApproved: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  statusRejected: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusTextPending: {
    color: '#B45309',
  },
  statusTextApproved: {
    color: '#047857',
  },
  statusTextRejected: {
    color: '#B91C1C',
  },

  // Institute box
  instituteBox: {
    marginTop: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 10,
    gap: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  infoRowSimple: {
    flexDirection: 'row',
  },
  infoLabelSimple: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284C7',
  },
  infoValSimple: {
    fontSize: 11,
    color: '#1E293B',
    fontWeight: '600',
  },

  // Detail Grid
  detailGrid: {
    marginTop: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  detailItem: {
    width: '48%',
    backgroundColor: '#F8FAFC',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  detailItemFull: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  detailLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  detailValue: {
    fontSize: 12,
    color: '#1E293B',
    fontWeight: '600',
    marginTop: 2,
  },
  detailValueBold: {
    fontSize: 12.5,
    color: '#4F46E5',
    fontWeight: '800',
    marginTop: 2,
  },

  // Document row
  documentRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  documentText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#4338CA',
  },

  // Remarks Box
  remarksBox: {
    marginTop: 8,
    flexDirection: 'row',
    backgroundColor: '#FFFBEB',
    padding: 8,
    borderRadius: 6,
  },
  remarksLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#B45309',
  },
  remarksValue: {
    fontSize: 11.5,
    color: '#78350F',
    flex: 1,
  },

  // Action Buttons
  actionButtonRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 8,
    gap: 6,
  },
  approveBtn: {
    backgroundColor: '#10B981',
  },
  rejectBtn: {
    backgroundColor: '#EF4444',
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },

  // Action Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  actionModalCard: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
  },
  actionModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  actionModalTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  modalCloseBtn: {
    padding: 4,
  },
  actionModalBody: {
    padding: 16,
    gap: 12,
  },
  confirmQuestion: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 20,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  remarksInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    color: '#0F172A',
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  confirmActionBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  confirmActionBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  cancelActionBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelActionBtnText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '700',
  },

  bottomSpacer: {
    height: 30,
  },
});
