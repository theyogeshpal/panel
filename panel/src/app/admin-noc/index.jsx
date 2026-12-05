import React, { useState, useEffect } from 'react';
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
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as Print from 'expo-print';
import { THEME } from '../../constants/theme';
import { fetchNocApplications, fetchNocDetails, issueNocApplication } from '../../services/nocService';
import { pickDocument } from '../../utils/filePicker';

export default function AdminNocScreen() {
  const params = useLocalSearchParams();
  const initialTab = params.tab === 'pending' || params.tab === 'issued' ? params.tab : 'all';

  const [activeTab, setActiveTab] = useState(initialTab); // 'pending', 'issued', 'all'
  const [searchQuery, setSearchQuery] = useState('');
  const [applications, setApplications] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, issued: 0, all: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLiveApi, setIsLiveApi] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Details Modal State (Screenshot 4)
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  // Filter Modal
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  // Issue Signed NOC Modal State
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [issuingApp, setIssuingApp] = useState(null);
  const [issueFileName, setIssueFileName] = useState('');
  const [issueRemarks, setIssueRemarks] = useState('Final signed NOC issued with hard-copy delivery confirmation.');
  const [hardCopyConfirmed, setHardCopyConfirmed] = useState(true);
  const [isSubmittingIssue, setIsSubmittingIssue] = useState(false);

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
      const res = await fetchNocApplications({
        tab: activeTab,
        search: refresh ? searchQuery : debouncedSearch,
      });

      setApplications(res.items || []);
      if (res.counts) setCounts(res.counts);
      setIsLiveApi(res.isLive);
    } catch (err) {
      showToast('Error loading NOC applications');
    } finally {
      setHasLoaded(true);
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData(false);
  }, [activeTab, debouncedSearch]);

  const handleRefresh = () => {
    loadData(true);
  };

  const handleOpenDetails = async (item) => {
    setSelectedApp(item);
    setIsDetailsModalOpen(true);
    setIsLoadingDetails(true);

    try {
      const res = await fetchNocDetails(item.id);
      if (res && res.data) {
        setSelectedApp(res.data);
      }
    } catch (err) {
      console.log('Error fetching details:', err.message);
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const handleViewPdf = async (pdfName, app = null) => {
    const docName = pdfName || 'NOC_Application.pdf';
    try {
      const html = `
        <html>
          <body style="font-family: Arial, sans-serif; padding: 24px;">
            <h2>VCSG UUHF HRMS - NOC Document</h2>
            <p><strong>Document File:</strong> ${docName}</p>
            ${app ? `<p><strong>Application No:</strong> ${app.application_number}</p>
            <p><strong>Applicant:</strong> ${app.applicant_name || app.applicant?.name || ''} (${app.staff_id || ''})</p>
            <p><strong>Status:</strong> ${app.status}</p>
            <p><strong>Title:</strong> ${app.title}</p>` : ''}
          </body>
        </html>
      `;
      await Print.printAsync({ html });
    } catch (e) {
      showToast(`Document: ${docName}`);
    }
  };

  const handleOpenIssueModal = (app) => {
    setIssuingApp(app);
    setIssueFileName(app?.signed_noc_document || `signed_noc_${app?.application_number || 'uuhf'}.pdf`);
    setIssueRemarks('Final signed NOC issued with hard-copy delivery confirmation.');
    setHardCopyConfirmed(true);
    setIsIssueModalOpen(true);
  };

  const handlePickSignedNoc = async () => {
    const res = await pickDocument(['application/pdf', 'image/*']);
    if (res && res.success) {
      setIssueFileName(res.name);
      showToast(`Attached: ${res.name}`);
    }
  };

  const handleConfirmIssueNoc = async () => {
    if (!issuingApp) return;
    if (!hardCopyConfirmed) {
      Alert.alert('Confirmation Required', 'Please confirm hard copy delivery verification.');
      return;
    }
    setIsSubmittingIssue(true);
    try {
      const issueDate = new Date().toISOString().slice(0, 10);
      const res = await issueNocApplication(issuingApp.id, {
        signed_noc_document: issueFileName || `signed_noc_${Date.now()}.pdf`,
        issue_date: issueDate,
        admin_remarks: issueRemarks.trim() || 'Final signed NOC issued.',
        hard_copy_confirmed: true,
      });

      const updatedFields = {
        status: 'Issued',
        signed_noc_document: issueFileName,
        noc_issue_date: issueDate,
        hard_copy_confirmed: true,
        admin_remarks: issueRemarks.trim(),
        current_step: 5,
      };
      setApplications((prev) =>
        prev.map((a) => (String(a.id) === String(issuingApp.id) ? { ...a, ...updatedFields } : a))
      );
      if (selectedApp && String(selectedApp.id) === String(issuingApp.id)) {
        setSelectedApp((prev) => ({
          ...prev,
          ...updatedFields,
          logs: [
            ...(prev?.logs || []),
            {
              id: String(Date.now()),
              timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
              action: 'Issued NOC',
              to_status: 'Issued',
              remarks: issueRemarks.trim(),
            },
          ],
        }));
      }
      setCounts((c) => ({
        ...c,
        pending: Math.max(0, c.pending - 1),
        issued: c.issued + 1,
      }));
      setIsIssueModalOpen(false);
      showToast(res?.message || 'Final Signed NOC issued successfully!');
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to issue NOC.');
    } finally {
      setIsSubmittingIssue(false);
    }
  };

  // Determine active step index for visual approval stepper (Screenshot 4)
  const getStepIndex = (status) => {
    if (!status || status === 'Applied') return 1;
    if (status.includes('VC') && status.includes('Forwarded')) return 3;
    if (status.includes('Approved by VC') || status.includes('Forwarded to Admin')) return 4;
    if (status === 'Issued') return 5;
    if (status.includes('Registrar')) return 2;
    return 2;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Toast Notification */}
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
        {/* Hero Banner matching Dashboard Indigo Theme */}
        <View style={styles.heroCard}>
          <View style={styles.heroLeft}>
            <View style={styles.heroIconBadge}>
              <Ionicons name="shield-checkmark" size={24} color="#4F46E5" />
            </View>
            <View style={styles.heroTextContainer}>
              <Text style={styles.heroTitle}>Admin NOC Management (Admin)</Text>
              <Text style={styles.heroSubtitle}>
                Verify VC approval, confirm hard copy delivery, and upload final signed NOC PDF
              </Text>
            </View>
          </View>
        </View>

        {/* 3 Metric Stat Cards matching Screenshot 1, 2, 3 */}
        <View style={styles.statsRow}>
          {/* Card 1: Pending Issuance */}
          <TouchableOpacity
            style={[styles.statCard, activeTab === 'pending' && styles.statCardActive]}
            onPress={() => setActiveTab('pending')}
            activeOpacity={0.8}
          >
            <View style={[styles.statIconBadge, { backgroundColor: '#FEF3C7' }]}>
              <Ionicons name="time-outline" size={20} color="#D97706" />
            </View>
            <View style={styles.statTextContainer}>
              <Text style={styles.statCount}>{counts.pending}</Text>
              <Text style={styles.statLabel}>PENDING ISSUANCE</Text>
            </View>
          </TouchableOpacity>

          {/* Card 2: Issued NOCs */}
          <TouchableOpacity
            style={[styles.statCard, activeTab === 'issued' && styles.statCardActive]}
            onPress={() => setActiveTab('issued')}
            activeOpacity={0.8}
          >
            <View style={[styles.statIconBadge, { backgroundColor: '#D1FAE5' }]}>
              <Ionicons name="sparkles-outline" size={20} color="#059669" />
            </View>
            <View style={styles.statTextContainer}>
              <Text style={styles.statCount}>{counts.issued}</Text>
              <Text style={styles.statLabel}>ISSUED NOCS</Text>
            </View>
          </TouchableOpacity>

          {/* Card 3: Total Applications */}
          <TouchableOpacity
            style={[styles.statCard, activeTab === 'all' && styles.statCardActive]}
            onPress={() => setActiveTab('all')}
            activeOpacity={0.8}
          >
            <View style={[styles.statIconBadge, { backgroundColor: '#F1F5F9' }]}>
              <Ionicons name="folder-outline" size={20} color="#475569" />
            </View>
            <View style={styles.statTextContainer}>
              <Text style={styles.statCount}>{counts.all}</Text>
              <Text style={styles.statLabel}>TOTAL APPLICATIONS</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Tab Switcher Pills matching Screenshot 1, 2, 3 */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsRow}>
          <TouchableOpacity
            style={[styles.tabPill, activeTab === 'pending' && styles.tabPillActive]}
            onPress={() => setActiveTab('pending')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="time-outline"
              size={14}
              color={activeTab === 'pending' ? '#FFFFFF' : '#64748B'}
            />
            <Text
              style={[
                styles.tabPillText,
                activeTab === 'pending' && styles.tabPillTextActive,
              ]}
            >
              Pending Issuance {counts.pending}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabPill, activeTab === 'issued' && styles.tabPillActive]}
            onPress={() => setActiveTab('issued')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="sparkles-outline"
              size={14}
              color={activeTab === 'issued' ? '#FFFFFF' : '#64748B'}
            />
            <Text
              style={[
                styles.tabPillText,
                activeTab === 'issued' && styles.tabPillTextActive,
              ]}
            >
              Issued NOCs {counts.issued}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabPill, activeTab === 'all' && styles.tabPillActive]}
            onPress={() => setActiveTab('all')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="list"
              size={14}
              color={activeTab === 'all' ? '#FFFFFF' : '#64748B'}
            />
            <Text
              style={[
                styles.tabPillText,
                activeTab === 'all' && styles.tabPillTextActive,
              ]}
            >
              All Applications {counts.all}
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Search & Filter Bar matching Screenshot 1, 2, 3 */}
        <View style={styles.searchFilterRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={16} color="#94A3B8" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by Employee Name, Staff ID, Application No..."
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

          <TouchableOpacity
            style={styles.filterBtn}
            onPress={() => setIsFilterModalOpen(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="funnel" size={14} color="#FFFFFF" />
            <Text style={styles.filterBtnText}>Filter</Text>
          </TouchableOpacity>
        </View>

        {/* Live / Cache Status Bar */}
        <View style={styles.statusIndicatorBar}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isLiveApi ? '#10B981' : '#F59E0B' },
            ]}
          />
          <Text style={styles.statusIndicatorText}>
            {isLiveApi ? 'Connected to UUHF Live Backend' : 'Offline Mode (Local Cache)'} • {applications.length} displayed
          </Text>
        </View>

        {/* Main Content Area: Table / Cards */}
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4F46E5" />
            <Text style={styles.loadingText}>Loading NOC applications...</Text>
          </View>
        ) : applications.length === 0 ? (
          /* Empty State matching Screenshot 1 & 2 */
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="cube-outline" size={48} color="#94A3B8" />
            </View>
            <Text style={styles.emptyTitle}>No Applications Available</Text>
            <Text style={styles.emptySubtitle}>
              There are currently no applications in this tab.
            </Text>
          </View>
        ) : (
          /* Applications List matching Screenshot 3 */
          <View style={styles.applicationsList}>
            {applications.map((item, index) => {
              const serial = index + 1;
              return (
                <View key={item.id || index} style={styles.appCard}>
                  {/* Top Bar with Application No and Date */}
                  <View style={styles.cardHeader}>
                    <View style={styles.appNoCol}>
                      <View style={styles.appNoRow}>
                        <Text style={styles.serialText}>#{serial}</Text>
                        <Text style={styles.appNoText}>{item.application_number}</Text>
                      </View>
                      <Text style={styles.appDateText}>{item.application_date}</Text>
                    </View>

                    <View style={styles.statusBadge}>
                      <Ionicons name="time-outline" size={12} color="#D97706" />
                      <Text style={styles.statusBadgeText}>{item.status}</Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  {/* Applicant Details */}
                  <View style={styles.applicantRow}>
                    <View style={styles.applicantAvatar}>
                      <Ionicons name="person" size={20} color="#4F46E5" />
                    </View>
                    <View style={styles.applicantInfo}>
                      <Text style={styles.applicantName}>{item.applicant_name}</Text>
                      <View style={styles.staffIdBadge}>
                        <Text style={styles.staffIdText}>{item.staff_id}</Text>
                        <Text style={styles.designationText}>• {item.designation}</Text>
                      </View>
                      <View style={styles.deptRow}>
                        <Ionicons name="business-outline" size={12} color="#64748B" />
                        <Text style={styles.deptText}>{item.department}</Text>
                      </View>
                    </View>
                  </View>

                  {/* Title & Purpose */}
                  <View style={styles.titlePurposeBox}>
                    <Text style={styles.purposeLabel}>TITLE & PURPOSE:</Text>
                    <Text style={styles.purposeText}>{item.title}</Text>
                  </View>

                  <View style={styles.divider} />

                  {/* Actions Row */}
                  <View style={styles.cardActionsRow}>
                    <TouchableOpacity
                      style={styles.viewPdfBtn}
                      onPress={() => handleViewPdf(item.submitted_document, item)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="document-text-outline" size={14} color="#4F46E5" />
                      <Text style={styles.viewPdfBtnText}>View PDF</Text>
                    </TouchableOpacity>

                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      {item.status !== 'Issued' && (
                        <TouchableOpacity
                          style={styles.issueActionBtn}
                          onPress={() => handleOpenIssueModal(item)}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="shield-checkmark-outline" size={14} color="#FFFFFF" />
                          <Text style={styles.issueActionBtnText}>Issue NOC</Text>
                        </TouchableOpacity>
                      )}

                      <TouchableOpacity
                        style={styles.detailsEyeBtn}
                        onPress={() => handleOpenDetails(item)}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="eye-outline" size={18} color="#4F46E5" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Details & Tracking Modal matching Screenshot 4 */}
      <Modal
        visible={isDetailsModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsDetailsModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <Ionicons name="document-text" size={18} color="#FFFFFF" />
                <Text style={styles.modalTitle}>NOC Application Details & Tracking</Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsDetailsModalOpen(false)}
                style={styles.modalCloseIconBtn}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalScroll}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {selectedApp && (
                <>
                  {/* Section 1: WORKFLOW APPROVAL CHAIN (5 Steps visual stepper) */}
                  <View style={styles.sectionBox}>
                    <View style={styles.sectionHeaderRow}>
                      <Ionicons name="git-network-outline" size={16} color="#4F46E5" />
                      <Text style={styles.sectionHeaderTitle}>WORKFLOW APPROVAL CHAIN</Text>
                    </View>

                    <View style={styles.stepperContainer}>
                      {(() => {
                        const activeStep = selectedApp.current_step || getStepIndex(selectedApp.status);
                        const isIssued = selectedApp.status === 'Issued';
                        return [
                          { step: 1, name: '1. Applied', sub: 'Employee', icon: 'person-outline' },
                          { step: 2, name: '2. Registrar', sub: 'Review / Forward', icon: 'scale-outline' },
                          { step: 3, name: '3. Vice Chancellor', sub: 'VC Approval', icon: 'business-outline' },
                          { step: 4, name: '4. Registrar', sub: 'To Admin', icon: 'share-social-outline' },
                          { step: 5, name: '5. Admin', sub: 'Issue Signed NOC', icon: 'shield-checkmark-outline' },
                        ].map((st) => {
                          const done = isIssued ? true : st.step < activeStep;
                          const active = !isIssued && st.step === activeStep;
                          return (
                            <View key={st.step} style={styles.stepItem}>
                              <View
                                style={[
                                  styles.stepCircle,
                                  done && styles.stepCircleDone,
                                  active && styles.stepCircleActive,
                                ]}
                              >
                                <Ionicons
                                  name={done ? 'checkmark' : st.icon}
                                  size={14}
                                  color={done || active ? '#FFFFFF' : '#94A3B8'}
                                />
                              </View>
                              <Text
                                style={[
                                  styles.stepName,
                                  (done || active) && styles.stepNameActive,
                                ]}
                                numberOfLines={1}
                              >
                                {st.name}
                              </Text>
                              <Text style={styles.stepSub} numberOfLines={1}>
                                {st.sub}
                              </Text>
                            </View>
                          );
                        });
                      })()}
                    </View>
                  </View>

                  {/* Section 2: Two Columns / Cards (Employee Info & Application Info) */}
                  <View style={styles.infoCardsGrid}>
                    {/* Card A: Employee Information */}
                    <View style={styles.infoCard}>
                      <View style={styles.infoCardHeader}>
                        <Ionicons name="person-outline" size={14} color="#4F46E5" />
                        <Text style={styles.infoCardTitle}>Employee Information</Text>
                      </View>
                      <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Name:</Text>
                        <Text style={styles.infoValue}>{selectedApp.applicant_name || selectedApp.applicant?.name}</Text>
                      </View>
                      <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Staff ID:</Text>
                        <Text style={styles.infoValueBadge}>{selectedApp.staff_id || selectedApp.applicant?.staff_id}</Text>
                      </View>
                      <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Designation:</Text>
                        <Text style={styles.infoValue}>{selectedApp.designation || selectedApp.applicant?.designation}</Text>
                      </View>
                      <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Department:</Text>
                        <Text style={styles.infoValue}>{selectedApp.department || selectedApp.applicant?.department}</Text>
                      </View>
                    </View>

                    {/* Card B: Application Information */}
                    <View style={styles.infoCard}>
                      <View style={styles.infoCardHeader}>
                        <Ionicons name="information-circle-outline" size={14} color="#4F46E5" />
                        <Text style={styles.infoCardTitle}>Application Information</Text>
                      </View>
                      <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Apply Date:</Text>
                        <Text style={styles.infoValue}>{selectedApp.apply_date_raw || selectedApp.application_date}</Text>
                      </View>
                      <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Current Status:</Text>
                        <View style={styles.statusBadgeSmall}>
                          <Ionicons name="time-outline" size={10} color="#D97706" />
                          <Text style={styles.statusBadgeSmallText}>{selectedApp.status}</Text>
                        </View>
                      </View>
                      <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Title:</Text>
                        <Text style={styles.infoValueBlue}>{selectedApp.title}</Text>
                      </View>
                      <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Description:</Text>
                        <Text style={styles.infoValue}>{selectedApp.description || 'No description provided.'}</Text>
                      </View>
                    </View>
                  </View>

                  {/* Section 3: Attached Documents */}
                  <View style={styles.sectionBox}>
                    <View style={styles.sectionHeaderRow}>
                      <Ionicons name="attach-outline" size={16} color="#4F46E5" />
                      <Text style={styles.sectionHeaderTitle}>Attached Documents</Text>
                    </View>

                    <View style={styles.docsRow}>
                      <TouchableOpacity
                        style={styles.docButton}
                        onPress={() => handleViewPdf(selectedApp.submitted_document, selectedApp)}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="document-text-outline" size={14} color="#EF4444" />
                        <Text style={styles.docButtonText}>Original Application PDF</Text>
                      </TouchableOpacity>

                      {selectedApp.signed_noc_document ? (
                        <TouchableOpacity
                          style={[styles.docButton, { borderColor: '#6EE7B7', backgroundColor: '#ECFDF5' }]}
                          onPress={() => handleViewPdf(selectedApp.signed_noc_document, selectedApp)}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="shield-checkmark-outline" size={14} color="#059669" />
                          <Text style={[styles.docButtonText, { color: '#059669' }]}>
                            Signed NOC: {selectedApp.signed_noc_document}
                          </Text>
                        </TouchableOpacity>
                      ) : (
                        <View style={styles.docPendingNotice}>
                          <Ionicons name="lock-closed-outline" size={12} color="#64748B" />
                          <Text style={styles.docPendingText}>Final Signed NOC pending issuance</Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {/* Section 4: Workflow History & Remarks Log */}
                  <View style={styles.sectionBox}>
                    <View style={styles.sectionHeaderRow}>
                      <Ionicons name="time-outline" size={16} color="#4F46E5" />
                      <Text style={styles.sectionHeaderTitle}>Workflow History & Remarks Log</Text>
                    </View>

                    <View style={styles.logTable}>
                      {/* Log Table Header */}
                      <View style={styles.logTableHeader}>
                        <Text style={[styles.logTh, { flex: 1.2 }]}>TIMESTAMP</Text>
                        <Text style={[styles.logTh, { flex: 1.2 }]}>ACTION</Text>
                        <Text style={[styles.logTh, { flex: 1.2 }]}>STATUS</Text>
                        <Text style={[styles.logTh, { flex: 1.8 }]}>REMARKS / REASON</Text>
                      </View>

                      {/* Log Table Rows */}
                      {(selectedApp.logs || [
                        {
                          id: '1',
                          timestamp: '2026-10-31 14:32:57',
                          action: 'Submitted Application',
                          to_status: 'Pending at Registrar',
                          remarks: 'Application submitted by employee.',
                        },
                      ]).map((log, lIdx) => (
                        <View key={log.id || lIdx} style={styles.logTableRow}>
                          <Text style={[styles.logTdTime, { flex: 1.2 }]}>{log.timestamp}</Text>
                          <Text style={[styles.logTd, { flex: 1.2, fontWeight: '700' }]}>{log.action}</Text>
                          <View style={{ flex: 1.2 }}>
                            <View style={styles.statusBadgeTiny}>
                              <Text style={styles.statusBadgeTinyText}>{log.to_status}</Text>
                            </View>
                          </View>
                          <Text style={[styles.logTdRemarks, { flex: 1.8 }]}>{log.remarks}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </>
              )}
            </ScrollView>

            {/* Modal Bottom Action & Close Footer */}
            <View style={[styles.modalFooter, { flexDirection: 'row', justifyContent: 'space-between' }]}>
              {selectedApp && selectedApp.status !== 'Issued' ? (
                <TouchableOpacity
                  style={styles.issueActionBtn}
                  onPress={() => handleOpenIssueModal(selectedApp)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="shield-checkmark" size={15} color="#FFFFFF" />
                  <Text style={styles.issueActionBtnText}>Issue Signed NOC</Text>
                </TouchableOpacity>
              ) : (
                <View />
              )}
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setIsDetailsModalOpen(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalCloseBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Issue Signed NOC Modal */}
      <Modal
        visible={isIssueModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsIssueModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.filterModalContent}>
            <View style={styles.filterModalHeader}>
              <Text style={styles.filterModalTitle}>Issue Final Signed NOC</Text>
              <TouchableOpacity onPress={() => setIsIssueModalOpen(false)}>
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text style={{ fontSize: 12, color: '#475569' }}>
              Application:{' '}
              <Text style={{ fontWeight: '700', color: '#0F172A' }}>
                {issuingApp?.application_number} ({issuingApp?.applicant_name || issuingApp?.applicant?.name})
              </Text>
            </Text>

            <TouchableOpacity
              style={[styles.docButton, { alignSelf: 'stretch', justifyContent: 'center', borderColor: '#A5B4FC', backgroundColor: '#EEF2FF' }]}
              onPress={handlePickSignedNoc}
            >
              <Ionicons name="cloud-upload-outline" size={16} color="#4F46E5" />
              <Text style={[styles.docButtonText, { color: '#4F46E5' }]} numberOfLines={1}>
                {issueFileName || 'Attach Signed NOC PDF'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 }}
              onPress={() => setHardCopyConfirmed((v) => !v)}
            >
              <Ionicons
                name={hardCopyConfirmed ? 'checkbox' : 'square-outline'}
                size={20}
                color={hardCopyConfirmed ? '#059669' : '#94A3B8'}
              />
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#1E293B', flex: 1 }}>
                Confirm Hard Copy Verified & Delivered
              </Text>
            </TouchableOpacity>

            <TextInput
              style={{
                borderWidth: 1,
                borderColor: '#CBD5E1',
                borderRadius: 8,
                padding: 10,
                fontSize: 12,
                color: '#0F172A',
                minHeight: 68,
                textAlignVertical: 'top',
              }}
              multiline
              placeholder="Admin remarks..."
              placeholderTextColor="#94A3B8"
              value={issueRemarks}
              onChangeText={setIssueRemarks}
            />

            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
              <TouchableOpacity
                style={[styles.modalCloseBtn, { backgroundColor: '#E2E8F0' }]}
                onPress={() => setIsIssueModalOpen(false)}
              >
                <Text style={[styles.modalCloseBtnText, { color: '#334155' }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.issueActionBtn}
                onPress={handleConfirmIssueNoc}
                disabled={isSubmittingIssue}
              >
                {isSubmittingIssue ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.issueActionBtnText}>Confirm & Issue</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Filter Modal */}
      <Modal
        visible={isFilterModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsFilterModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.filterModalContent}>
            <View style={styles.filterModalHeader}>
              <Text style={styles.filterModalTitle}>Filter NOC Applications</Text>
              <TouchableOpacity onPress={() => setIsFilterModalOpen(false)}>
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={styles.filterOptions}>
              {[
                { label: 'All Applications', val: 'all' },
                { label: 'Pending Issuance', val: 'pending' },
                { label: 'Issued NOCs', val: 'issued' },
              ].map((opt) => (
                <TouchableOpacity
                  key={opt.val}
                  style={[
                    styles.filterOptionItem,
                    activeTab === opt.val && styles.filterOptionItemActive,
                  ]}
                  onPress={() => {
                    setActiveTab(opt.val);
                    setIsFilterModalOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.filterOptionText,
                      activeTab === opt.val && styles.filterOptionTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                  {activeTab === opt.val && (
                    <Ionicons name="checkmark" size={18} color="#4F46E5" />
                  )}
                </TouchableOpacity>
              ))}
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
  toastContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    left: 20,
    right: 20,
    backgroundColor: '#10B981',
    paddingVertical: 10,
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
  mainScrollView: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  mainScrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 14,
  },
  /* Hero Card matching Dashboard Indigo Theme */
  heroCard: {
    backgroundColor: '#1E1B4B',
    borderRadius: 16,
    padding: 18,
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
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroSubtitle: {
    fontSize: 11,
    color: '#C7D2FE',
    marginTop: 2,
    lineHeight: 16,
  },
  /* 3 Metric Stat Cards */
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 10,
    gap: 6,
    ...THEME.shadows.sm,
  },
  statCardActive: {
    borderColor: '#4F46E5',
    borderWidth: 1.5,
  },
  statIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statTextContainer: {
    gap: 1,
  },
  statCount: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  statLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#64748B',
  },
  /* Tab Switcher Pills */
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 20,
    gap: 6,
    ...THEME.shadows.sm,
  },
  tabPillActive: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  tabPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#64748B',
  },
  tabPillTextActive: {
    color: '#FFFFFF',
  },
  /* Search & Filter Bar */
  searchFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 38,
    gap: 8,
    ...THEME.shadows.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: '#0F172A',
    paddingVertical: 0,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 10,
    gap: 6,
    ...THEME.shadows.sm,
  },
  filterBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  statusIndicatorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statusIndicatorText: {
    fontSize: 10.5,
    color: '#64748B',
    fontWeight: '500',
  },
  /* Empty State matching Screenshot 1 & 2 */
  emptyContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 45,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
    ...THEME.shadows.sm,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#334155',
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
  },
  loadingContainer: {
    paddingVertical: 50,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  /* Applications List matching Screenshot 3 */
  applicationsList: {
    gap: 12,
  },
  appCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 10,
    ...THEME.shadows.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  appNoCol: {
    gap: 2,
  },
  appNoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  serialText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
  },
  appNoText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  appDateText: {
    fontSize: 11,
    color: '#94A3B8',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 12,
    gap: 4,
  },
  statusBadgeText: {
    color: '#D97706',
    fontSize: 10.5,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  applicantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  applicantAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  applicantInfo: {
    flex: 1,
    gap: 2,
  },
  applicantName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  staffIdBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  staffIdText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4F46E5',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  designationText: {
    fontSize: 11,
    color: '#64748B',
  },
  deptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  deptText: {
    fontSize: 11,
    color: '#64748B',
  },
  titlePurposeBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 8,
    gap: 2,
  },
  purposeLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  purposeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  viewPdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    backgroundColor: '#EEF2FF',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 6,
    gap: 5,
  },
  viewPdfBtnText: {
    color: '#4F46E5',
    fontSize: 11.5,
    fontWeight: '700',
  },
  detailsEyeBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  /* Details & Tracking Modal (Screenshot 4) */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '92%',
    overflow: 'hidden',
    ...THEME.shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1E1B4B',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  modalCloseIconBtn: {
    padding: 4,
  },
  modalScroll: {
    flex: 1,
  },
  modalScrollContent: {
    padding: 16,
    gap: 14,
  },
  sectionBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 10,
    ...THEME.shadows.sm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionHeaderTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#4F46E5',
    letterSpacing: 0.5,
  },
  /* 5 Step Workflow Stepper */
  stepperContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 10,
  },
  stepItem: {
    alignItems: 'center',
    flex: 1,
    gap: 3,
  },
  stepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  stepCircleDone: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  stepCircleActive: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  stepName: {
    fontSize: 9,
    fontWeight: '700',
    color: '#64748B',
    textAlign: 'center',
  },
  stepNameActive: {
    color: '#1E293B',
    fontWeight: '800',
  },
  stepSub: {
    fontSize: 8,
    color: '#94A3B8',
    textAlign: 'center',
  },
  /* Info Cards Grid (Card A & B) */
  infoCardsGrid: {
    flexDirection: 'column',
    gap: 10,
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 8,
    ...THEME.shadows.sm,
  },
  infoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 6,
  },
  infoCardTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1E293B',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  infoValue: {
    fontSize: 11,
    color: '#1E293B',
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  infoValueBadge: {
    fontSize: 11,
    color: '#4F46E5',
    fontWeight: '700',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  infoValueBlue: {
    fontSize: 11,
    color: '#2563EB',
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
  },
  statusBadgeSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    gap: 3,
  },
  statusBadgeSmallText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#D97706',
  },
  /* Attached Docs */
  docsRow: {
    gap: 8,
  },
  docButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignSelf: 'flex-start',
    gap: 6,
  },
  docButtonText: {
    color: '#DC2626',
    fontSize: 11.5,
    fontWeight: '700',
  },
  docPendingNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 2,
  },
  docPendingText: {
    fontSize: 10.5,
    color: '#64748B',
    fontStyle: 'italic',
  },
  /* Log Table */
  logTable: {
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  logTableHeader: {
    flexDirection: 'row',
    backgroundColor: '#4F46E5',
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  logTh: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  logTableRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 8,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    alignItems: 'center',
  },
  logTdTime: {
    fontSize: 9.5,
    color: '#64748B',
  },
  logTd: {
    fontSize: 10,
    color: '#1E293B',
  },
  logTdRemarks: {
    fontSize: 10,
    color: '#64748B',
  },
  statusBadgeTiny: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  statusBadgeTinyText: {
    color: '#D97706',
    fontSize: 8.5,
    fontWeight: '700',
  },
  modalFooter: {
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    alignItems: 'flex-end',
    backgroundColor: '#F8FAFC',
  },
  modalCloseBtn: {
    backgroundColor: '#1E293B',
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  modalCloseBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  /* Filter Modal Content */
  filterModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
    marginHorizontal: 30,
    gap: 12,
    ...THEME.shadows.lg,
  },
  filterModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 8,
  },
  filterModalTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  filterOptions: {
    gap: 8,
  },
  filterOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
  },
  filterOptionItemActive: {
    backgroundColor: '#EEF2FF',
  },
  filterOptionText: {
    fontSize: 12.5,
    color: '#475569',
    fontWeight: '600',
  },
  filterOptionTextActive: {
    color: '#4F46E5',
    fontWeight: '700',
  },
  issueActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#059669',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  issueActionBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
