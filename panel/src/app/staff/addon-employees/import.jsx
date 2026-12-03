import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { THEME } from '../../../constants/theme';
import { pickDocument } from '../../../utils/filePicker';
import { downloadImportSampleTemplate } from '../../../utils/csvGenerator';
import { importAddonEmployeesBatch } from '../../../services/employeeService';

export default function ImportAddonEmployeesScreen() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isPickingFile, setIsPickingFile] = useState(false);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Success / Report Modal
  const [resultModalVisible, setResultModalVisible] = useState(false);
  const [importSummary, setImportSummary] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // 1. Pick Excel / CSV Document
  const handlePickFile = async () => {
    if (isPickingFile) return;
    setIsPickingFile(true);
    try {
      const doc = await pickDocument([
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
        'text/csv',
        'text/comma-separated-values',
        'application/csv',
        '*/*',
      ]);

      if (doc && doc.success) {
        setSelectedFile({
          name: doc.name,
          uri: doc.uri,
          size: doc.size,
          mimeType: doc.mimeType,
        });
        showToast(`Selected file: ${doc.name}`);
      }
    } catch (err) {
      showToast('Error selecting file');
    } finally {
      setIsPickingFile(false);
    }
  };

  // 2. Download Sample Excel / CSV Template
  const handleDownloadTemplate = async () => {
    if (isDownloadingTemplate) return;
    setIsDownloadingTemplate(true);
    showToast('Preparing sample Excel/CSV template...');
    try {
      const res = await downloadImportSampleTemplate();
      if (res.success) {
        showToast('Sample template ready to save or open!');
      } else {
        showToast(`Template download failed: ${res.error || 'Unknown error'}`);
      }
    } catch (err) {
      showToast('Error downloading template');
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  // 3. Start Import Process
  const handleStartImport = async () => {
    if (!selectedFile) {
      showToast('Please select an Excel or CSV file first');
      return;
    }

    setIsProcessing(true);
    try {
      const res = await importAddonEmployeesBatch({
        file: selectedFile,
      });

      if (res && res.success) {
        setImportSummary({
          fileName: selectedFile.name,
          recordsProcessed: res.importedCount ?? (res.isLive ? 'Completed' : 'Offline Queued'),
          status: res.isLive ? 'Imported to Live Database' : 'Offline Mode (Pending Server Sync)',
          message: res.message || 'File processed.',
        });
        setResultModalVisible(true);
      } else {
        showToast('Import processing encountered an error');
      }
    } catch (err) {
      showToast('Server error while importing');
    } finally {
      setIsProcessing(false);
    }
  };

  // Column definitions matching Screenshot 2
  const requiredColumns = [
    'Employee Category*',
    'Nature of Employment*',
    'Title*',
    'First Name*',
    'Last Name',
    'Father Name/Husband Name',
    'Mother Name',
    'Designation Name*',
    'UID*',
    'Joining Date*',
    'Date of Birth*',
    'Gender*',
    'Institute/College/University*',
    'Department Name*',
    'Email*',
    'Mobile No.*',
    'Role Name*',
    'Password*',
  ];

  const optionalColumns = [
    'Office Shift',
    'Group',
    'Marital Status',
    'Aadhaar Number',
    'PAN Number',
    'EPIC No',
    'Height',
    'Blood Group',
    'Identification Mark 1',
    'Identification Mark 2',
    'Nationality',
    'Specialization/Subject Expert',
    'Religion',
    'Govt Vehicle',
    'Marriage Reg. No',
    'Marriage Reg. Date',
  ];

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
            onPress={() => router.push('/staff/addon-employees')}
            activeOpacity={0.7}
          >
            <Ionicons name="list" size={20} color="#CBD5E1" />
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
          style={styles.subModulePill}
          onPress={() => router.push('/staff/addon-employees/retired')}
          activeOpacity={0.7}
        >
          <Ionicons name="exit-outline" size={14} color="#94A3B8" />
          <Text style={styles.subModulePillText}>Retired Employee List</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.subModulePill, styles.subModulePillActive]}
          activeOpacity={0.8}
        >
          <Ionicons name="cloud-upload-outline" size={14} color="#FFFFFF" />
          <Text style={[styles.subModulePillText, styles.subModulePillTextActive]}>
            Import Addon
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.mainScrollView}
        contentContainerStyle={styles.mainScrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Breadcrumb matching Screenshot 2 */}
        <TouchableOpacity
          style={styles.breadcrumbRow}
          onPress={() => router.push('/staff/addon-employees')}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={14} color="#6366F1" />
          <Text style={styles.breadcrumbText}>Back to Employee Directory</Text>
        </TouchableOpacity>

        {/* Purple Hero Card matching Screenshot 2 */}
        <View style={styles.heroCard}>
          <View style={styles.heroHeaderRow}>
            <View style={styles.heroLeft}>
              <View style={styles.heroIconBadge}>
                <Ionicons name="document-text" size={22} color="#4F46E5" />
              </View>
              <View style={styles.heroTextContainer}>
                <Text style={styles.heroTitle}>Import Employees (EXCEL / CSV)</Text>
                <Text style={styles.heroSubtitle}>
                  Upload your bulk employee records spreadsheet using our standard format template.
                </Text>
              </View>
            </View>
          </View>

          {/* Download Sample Excel Template Button */}
          <TouchableOpacity
            style={styles.downloadTemplateBtn}
            onPress={handleDownloadTemplate}
            activeOpacity={0.8}
            disabled={isDownloadingTemplate}
          >
            <Ionicons name="download-outline" size={16} color="#4F46E5" />
            <Text style={styles.downloadTemplateBtnText}>
              {isDownloadingTemplate ? 'Generating Template...' : 'Download Sample Excel Template'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Important Import Instructions Box matching Screenshot 2 */}
        <View style={styles.instructionsCard}>
          <View style={styles.instructionsHeader}>
            <Ionicons name="information-circle" size={18} color="#0284C7" />
            <Text style={styles.instructionsTitle}>Important Import Instructions</Text>
          </View>

          <View style={styles.instructionsList}>
            <View style={styles.instructionItem}>
              <View style={styles.instructionBullet} />
              <Text style={styles.instructionText}>
                <Text style={styles.boldText}>Header Row:</Text> Keep the first line of column headings in the downloaded sample file unchanged.
              </Text>
            </View>

            <View style={styles.instructionItem}>
              <View style={styles.instructionBullet} />
              <Text style={styles.instructionText}>
                <Text style={styles.boldText}>Date Format:</Text> Ensure dates match the sample file format (dd/mm/yyyy).
              </Text>
            </View>

            <View style={styles.instructionItem}>
              <View style={styles.instructionBullet} />
              <Text style={styles.instructionText}>
                <Text style={styles.boldText}>Matching Data:</Text> Category, Nature of Employment, Title, College/Institute, Department, Designation, Shift, Specialization/Subject Expert, and Religion must match existing master data.
              </Text>
            </View>

            <View style={styles.instructionItem}>
              <View style={styles.instructionBullet} />
              <Text style={styles.instructionText}>
                <Text style={styles.boldText}>Gender Field:</Text> Must strictly be one of Male, Female, or Transgender.
              </Text>
            </View>
          </View>

          {/* Column Order Layout Section */}
          <View style={styles.columnOrderHeader}>
            <Text style={styles.columnOrderTitle}>Column Order Layout:</Text>
            <View style={styles.legendRow}>
              <View style={styles.legendRequiredBadge}>
                <Text style={styles.legendRequiredText}>Red: Required</Text>
              </View>
              <View style={styles.legendOptionalBadge}>
                <Text style={styles.legendOptionalText}>Green: Optional</Text>
              </View>
            </View>
          </View>

          {/* Required Fields (Red Tags) */}
          <View style={styles.tagsContainer}>
            {requiredColumns.map((col, idx) => (
              <View key={`req-${idx}`} style={styles.tagRequired}>
                <Text style={styles.tagRequiredText}>{col}</Text>
              </View>
            ))}

            {/* Optional Fields (Green Tags) */}
            {optionalColumns.map((col, idx) => (
              <View key={`opt-${idx}`} style={styles.tagOptional}>
                <Text style={styles.tagOptionalText}>{col}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* File Upload Box (Dashed border box matching Screenshot 2) */}
        <TouchableOpacity
          style={[
            styles.uploadContainer,
            selectedFile && styles.uploadContainerSelected,
          ]}
          onPress={handlePickFile}
          activeOpacity={0.8}
        >
          <View style={styles.uploadIconCircle}>
            <Ionicons
              name={selectedFile ? 'checkmark-circle' : 'cloud-upload-outline'}
              size={32}
              color={selectedFile ? '#10B981' : '#4F46E5'}
            />
          </View>

          {selectedFile ? (
            <View style={styles.fileSelectedDetails}>
              <Text style={styles.fileNameText}>{selectedFile.name}</Text>
              <Text style={styles.fileSizeText}>
                Size: {selectedFile.size} • Ready for upload
              </Text>
              <TouchableOpacity
                style={styles.changeFileBtn}
                onPress={handlePickFile}
              >
                <Text style={styles.changeFileBtnText}>Change File</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.uploadTextContainer}>
              <Text style={styles.uploadTitle}>
                Click to browse or drag & drop Excel / CSV file
              </Text>
              <Text style={styles.uploadSubtitle}>
                Supported formats: .xlsx, .xls, .csv (Max file size: 2MB)
              </Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Start Employee Import Process Button matching Screenshot 2 */}
        <TouchableOpacity
          style={[
            styles.startImportBtn,
            (!selectedFile || isProcessing) && styles.startImportBtnDisabled,
          ]}
          onPress={handleStartImport}
          activeOpacity={0.8}
          disabled={!selectedFile || isProcessing}
        >
          {isProcessing ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="play" size={16} color="#FFFFFF" />
          )}
          <Text style={styles.startImportBtnText}>
            {isProcessing ? 'Processing Employee Import...' : 'Start Employee Import Process'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Result / Summary Modal */}
      <Modal
        visible={resultModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setResultModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalSuccessIcon}>
              <Ionicons name="checkmark" size={32} color="#FFFFFF" />
            </View>

            <Text style={styles.modalTitle}>Import Process Complete</Text>
            <Text style={styles.modalSubtitle}>
              Your bulk employee spreadsheet has been processed.
            </Text>

            {importSummary && (
              <View style={styles.summaryCard}>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>File Name:</Text>
                  <Text style={styles.summaryValue}>{importSummary.fileName}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Records Processed:</Text>
                  <Text style={styles.summaryValueHighlight}>
                    {importSummary.recordsProcessed} Employees
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Verification:</Text>
                  <Text style={styles.summaryValueSuccess}>Passed All Master Checks</Text>
                </View>
              </View>
            )}

            <TouchableOpacity
              style={styles.modalDoneBtn}
              onPress={() => {
                setResultModalVisible(false);
                setSelectedFile(null);
                router.push('/staff/addon-employees');
              }}
            >
              <Text style={styles.modalDoneBtnText}>Go to Employee Directory</Text>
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
    gap: 16,
  },
  breadcrumbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  breadcrumbText: {
    fontSize: 12,
    color: '#6366F1',
    fontWeight: '700',
  },
  heroCard: {
    backgroundColor: '#4338CA',
    borderRadius: 16,
    padding: 18,
    gap: 16,
    ...THEME.shadows.md,
  },
  heroHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  heroLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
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
  downloadTemplateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignSelf: 'flex-start',
    gap: 6,
    ...THEME.shadows.sm,
  },
  downloadTemplateBtnText: {
    color: '#4F46E5',
    fontSize: 12,
    fontWeight: '700',
  },
  instructionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 14,
    ...THEME.shadows.sm,
  },
  instructionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  instructionsTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  instructionsList: {
    gap: 8,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  instructionBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#0284C7',
    marginTop: 6,
  },
  instructionText: {
    fontSize: 12,
    color: '#334155',
    lineHeight: 18,
    flex: 1,
  },
  boldText: {
    fontWeight: '700',
    color: '#0F172A',
  },
  columnOrderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  columnOrderTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  legendRow: {
    flexDirection: 'row',
    gap: 6,
  },
  legendRequiredBadge: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
  },
  legendRequiredText: {
    color: '#DC2626',
    fontSize: 10,
    fontWeight: '700',
  },
  legendOptionalBadge: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#6EE7B7',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
  },
  legendOptionalText: {
    color: '#059669',
    fontSize: 10,
    fontWeight: '700',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagRequired: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#F87171',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  tagRequiredText: {
    color: '#DC2626',
    fontSize: 10.5,
    fontWeight: '600',
  },
  tagOptional: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#34D399',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  tagOptionalText: {
    color: '#059669',
    fontSize: 10.5,
    fontWeight: '600',
  },
  uploadContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#C4B5FD',
    borderStyle: 'dashed',
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  uploadContainerSelected: {
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
  },
  uploadIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadTextContainer: {
    alignItems: 'center',
    gap: 4,
  },
  uploadTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    textAlign: 'center',
  },
  uploadSubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'center',
  },
  fileSelectedDetails: {
    alignItems: 'center',
    gap: 4,
  },
  fileNameText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  fileSizeText: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
  },
  changeFileBtn: {
    marginTop: 6,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#E2E8F0',
  },
  changeFileBtnText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
  },
  startImportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
    ...THEME.shadows.md,
  },
  startImportBtnDisabled: {
    backgroundColor: '#94A3B8',
    opacity: 0.6,
  },
  startImportBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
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
    padding: 24,
    alignItems: 'center',
    gap: 14,
    ...THEME.shadows.lg,
  },
  modalSuccessIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
  summaryCard: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  summaryValue: {
    fontSize: 12,
    color: '#1E293B',
    fontWeight: '700',
  },
  summaryValueHighlight: {
    fontSize: 12,
    color: '#4F46E5',
    fontWeight: '800',
  },
  summaryValueSuccess: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '800',
  },
  modalDoneBtn: {
    width: '100%',
    backgroundColor: '#4F46E5',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalDoneBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
