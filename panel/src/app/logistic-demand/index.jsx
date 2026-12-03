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
import { exportListToCSV } from '../../utils/csvGenerator';
import PaginationBar from '../../components/PaginationBar';

const PRIORITY_OPTIONS = ['Select Priority...', 'low', 'medium', 'high', 'critical'];

const COMPLAINT_OPTIONS = [
  'Electricity',
  'Water',
  'Computer',
  'Civil Work',
  'Ambulance',
  'Furniture',
  'Network / Internet',
  'Other',
];

export default function LogisticDemandScreen() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tableSearch, setTableSearch] = useState('');
  const [recordsPerPage, setRecordsPerPage] = useState(10);
  const [perPageModalVisible, setPerPageModalVisible] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [toast, setToast] = useState(null);

  // Add Ticket Modal
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    priority: 'Select Priority...',
    subject: '',
    note: '',
    attachment: 'No file chosen',
    complaint: 'Electricity',
    description: '',
    college: 'College of Forestry',
    department: 'Basic and Social Sciences',
    employee_name: 'Mr. Arpan R Rao',
  });

  // Pickers modal (Priority / Complaint)
  const [pickerModal, setPickerModal] = useState({ visible: false, type: '', title: '', options: [] });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await enterpriseModulesService.getLogisticDemands({}, manual);
      setItems(res.data || []);
    } catch (e) {
      console.warn('Error loading logistic demands:', e);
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
        setForm((p) => ({ ...p, attachment: res.assets[0].name }));
      }
    } catch (e) {
      console.warn('Doc picker error:', e);
    }
  };

  const handleSaveTicket = async () => {
    if (!form.subject.trim()) {
      Alert.alert('Required Field', 'Please enter Ticket Subject.');
      return;
    }
    if (form.priority === 'Select Priority...') {
      Alert.alert('Required Field', 'Please select Priority level.');
      return;
    }

    setSubmitting(true);
    try {
      const newId = Date.now();
      const now = new Date();
      const dateStr = `${String(now.getDate()).padStart(2, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${now.getFullYear()}--${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const dateFormatted = `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`;

      const payload = {
        id: newId,
        ticket_code: `TIC-${Math.floor(1000 + Math.random() * 9000)}`,
        employee_name: form.employee_name,
        college_name: `${form.college} (${form.department})`,
        institute: form.college,
        department: form.department,
        subject: form.subject.trim(),
        priority: form.priority,
        complaint: form.complaint,
        status: 'Open',
        date: dateStr,
        date_formatted: dateFormatted,
        attachment: form.attachment !== 'No file chosen' ? form.attachment : '-',
        description: form.description.trim() || 'Logistics service request',
        ticket_note: form.note.trim() || '',
        auth1_status: 'Pending',
        auth1_forwarded_to: '-',
        auth1_forwarded_by: '-',
        auth2_status: 'Pending',
        auth2_remarks: '-',
        auth2_approved_by: '-',
      };

      await enterpriseModulesService.addLogisticDemand(payload);
      setItems((prev) => [payload, ...prev]);
      showToast('Logistic Demand Ticket added successfully.');
      setAddModalVisible(false);
      setForm({
        priority: 'Select Priority...',
        subject: '',
        note: '',
        attachment: 'No file chosen',
        complaint: 'Electricity',
        description: '',
        college: 'College of Forestry',
        department: 'Basic and Social Sciences',
        employee_name: 'Mr. Arpan R Rao',
      });
    } catch (e) {
      Alert.alert('Error', 'Failed to add Ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (item) => {
    Alert.alert(
      'Delete Ticket',
      `Are you sure you want to delete ticket for "${item.subject}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await enterpriseModulesService.deleteLogisticDemand(item.id);
              setItems((prev) => prev.filter((x) => x.id !== item.id));
              showToast('Ticket deleted successfully.');
            } catch (e) {
              Alert.alert('Error', 'Failed to delete ticket.');
            }
          },
        },
      ]
    );
  };

  // Open status details screen (Screenshot 3)
  const handleOpenStatus = (item) => {
    router.push(`/logistic-demand/status/${item.id}`);
  };

  // Filtered dataset
  const filteredData = useMemo(() => {
    const q = tableSearch.toLowerCase().trim();
    if (!q) return items;
    return items.filter((it) => {
      return (
        (it.employee_name || '').toLowerCase().includes(q) ||
        (it.college_name || '').toLowerCase().includes(q) ||
        (it.subject || '').toLowerCase().includes(q) ||
        (it.priority || '').toLowerCase().includes(q) ||
        (it.complaint || '').toLowerCase().includes(q) ||
        (it.status || '').toLowerCase().includes(q) ||
        (it.date || '').toLowerCase().includes(q)
      );
    });
  }, [items, tableSearch]);

  const totalPages = Math.ceil(filteredData.length / recordsPerPage) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * recordsPerPage;
    return filteredData.slice(start, start + recordsPerPage);
  }, [filteredData, currentPage, recordsPerPage]);

  // Export handlers
  const handleExportCSV = async () => {
    if (filteredData.length === 0) {
      showToast('No records to export.');
      return;
    }
    await exportListToCSV(filteredData, 'Logistic_Demands_Tickets');
    showToast('Exported CSV file successfully.');
  };

  const handlePrintOrPdf = async () => {
    if (filteredData.length === 0) {
      showToast('No records to print.');
      return;
    }
    try {
      const rowsHtml = filteredData
        .map(
          (r, idx) => `
          <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td style="font-weight:600;">${r.employee_name || '—'}</td>
            <td>${r.college_name || '—'}</td>
            <td style="font-weight:600; color:#4338ca;">${r.subject || '—'}</td>
            <td style="text-align:center; text-transform:capitalize;">${r.priority || '—'}</td>
            <td>${r.complaint || '—'}</td>
            <td style="text-align:center; font-weight:bold; color:${r.status === 'Open' ? '#16a34a' : '#dc2626'};">${r.status || 'Open'}</td>
            <td>${r.date || '—'}</td>
            <td style="text-align:center;">${r.attachment && r.attachment !== '-' ? r.attachment : '-'}</td>
          </tr>`
        )
        .join('');

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Logistic Demand - Tickets List</title>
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
            <div class="title">UUHF HRMS - Logistic Demand</div>
            <div class="subtitle">Veer Chandra Singh Garhwali Uttarakhand University of Horticulture & Forestry</div>
            <div class="subtitle">Generated: ${new Date().toLocaleString('en-IN')} | Total Records: ${filteredData.length}</div>
          </div>
          <table>
            <thead>
              <tr>
                <th style="width: 35px; text-align:center;">#</th>
                <th>EMPLOYEE</th>
                <th>COLLEGE/INSTITUTE/UNIVERSITY</th>
                <th>SUBJECT</th>
                <th style="text-align:center;">PRIORITY</th>
                <th>COMPLAINT</th>
                <th style="text-align:center;">STATUS</th>
                <th>DATE</th>
                <th style="text-align:center;">ATTACHMENTS</th>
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
          dialogTitle: 'Logistic Demands List',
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
          <Text style={styles.topHeaderTitle}>Logistic Demand</Text>
          <Text style={styles.topHeaderSubtitle}>HRMS Enterprise Portal • Support & Requisitions</Text>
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
        <View style={styles.cardContainer}>
          {/* Top Banner: Purple header with icon + "+ Add Logistic Demand" green button */}
          <View style={styles.bannerHeader}>
            <View style={styles.bannerLeft}>
              <View style={styles.bannerIconBox}>
                <Ionicons name="receipt-outline" size={20} color="#FFFFFF" />
              </View>
              <View>
                <Text style={styles.bannerTitle}>Logistic Demand</Text>
                <Text style={styles.bannerSubtitle}>Manage and view details for Logistic Demand</Text>
              </View>
            </View>

            {/* + Add Logistic Demand Green Button */}
            <TouchableOpacity
              style={styles.addDemandBtn}
              activeOpacity={0.85}
              onPress={() => setAddModalVisible(true)}
            >
              <Ionicons name="add" size={17} color="#FFFFFF" style={{ marginRight: 4 }} />
              <Text style={styles.addDemandBtnText}>Add Logistic Demand</Text>
            </TouchableOpacity>
          </View>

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

              {/* Action Circle Buttons: Red PDF, Green CSV, Blue Print, Purple Refresh */}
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
              <Text style={styles.tableLoadingText}>Loading logistic demand tickets...</Text>
            </View>
          ) : paginatedData.length === 0 ? (
            <View style={styles.tableEmptyWrap}>
              <Text style={styles.tableEmptyText}>No logistic demand tickets found</Text>
            </View>
          ) : (
            <View style={styles.cardListContainer}>
              {paginatedData.map((row, idx) => {
                const sNo = (currentPage - 1) * recordsPerPage + idx + 1;
                const isOpen = (row.status || '').toLowerCase() === 'open';
                const hasAttachment = row.attachment && row.attachment !== '-';
                const prio = (row.priority || 'medium').toLowerCase();
                const prioColor =
                  prio === 'critical' ? '#EF4444' :
                  prio === 'high' ? '#F59E0B' :
                  prio === 'medium' ? '#3B82F6' : '#10B981';

                return (
                  <View key={row.id || idx} style={styles.recordCard}>
                    {/* Top Row: S.No badge, Subject title, Priority & Status pills */}
                    <View style={styles.recordCardTop}>
                      <View style={styles.cardIndexBadge}>
                        <Text style={styles.cardIndexText}>#{sNo}</Text>
                      </View>
                      <View style={{ flex: 1, marginHorizontal: 8 }}>
                        <Text style={styles.recordCardTitle} numberOfLines={1}>
                          {row.subject || 'Ticket'}
                        </Text>
                        <Text style={styles.recordCardSub}>Code: {row.ticket_code || `TIC-${row.id}`}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                        <View style={[styles.priorityPill, { borderColor: prioColor, backgroundColor: `${prioColor}15` }]}>
                          <Text style={[styles.priorityPillText, { color: prioColor }]}>
                            {row.priority || 'medium'}
                          </Text>
                        </View>
                        <View style={[styles.statusPill, isOpen ? styles.statusPillOpen : styles.statusPillClosed]}>
                          <Text style={[styles.statusPillText, isOpen ? styles.statusTextOpen : styles.statusTextClosed]}>
                            {isOpen ? 'Open' : 'Closed'}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Details Box */}
                    <View style={styles.recordCardBody}>
                      <View style={styles.cardDetailRow}>
                        <Ionicons name="person-outline" size={14} color="#6366F1" style={styles.cardIcon} />
                        <Text style={styles.cardFieldLabel}>Employee:</Text>
                        <Text style={styles.cardFieldValue} numberOfLines={1}>{row.employee_name || '—'}</Text>
                      </View>

                      <View style={styles.cardDetailRow}>
                        <Ionicons name="business-outline" size={14} color="#6366F1" style={styles.cardIcon} />
                        <Text style={styles.cardFieldLabel}>College / Dept:</Text>
                        <Text style={styles.cardFieldValue} numberOfLines={1}>{row.college_name || 'College of Forestry'}</Text>
                      </View>

                      <View style={styles.cardDetailRow}>
                        <Ionicons name="construct-outline" size={14} color="#6366F1" style={styles.cardIcon} />
                        <Text style={styles.cardFieldLabel}>Complaint:</Text>
                        <Text style={styles.cardFieldValue}>{row.complaint || '—'}</Text>
                      </View>

                      <View style={styles.cardDetailRow}>
                        <Ionicons name="calendar-outline" size={14} color="#6366F1" style={styles.cardIcon} />
                        <Text style={styles.cardFieldLabel}>Date:</Text>
                        <Text style={styles.cardFieldValue}>{row.date || '—'}</Text>
                      </View>

                      {hasAttachment && (
                        <View style={styles.cardDetailRow}>
                          <Ionicons name="attach-outline" size={14} color="#6366F1" style={styles.cardIcon} />
                          <Text style={styles.cardFieldLabel}>Attachment:</Text>
                          <TouchableOpacity
                            style={styles.attachmentViewPill}
                            activeOpacity={0.8}
                            onPress={() => Alert.alert('Attachment', `File: ${row.attachment}`)}
                          >
                            <Text style={styles.attachmentViewText}>View File</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>

                    {/* Actions Row */}
                    <View style={styles.recordCardFooter}>
                      {/* View Status Button -> Opens Status Page */}
                      <TouchableOpacity
                        style={[styles.cardActionBtn, { borderColor: '#10B981', backgroundColor: '#ECFDF5', flex: 1 }]}
                        activeOpacity={0.8}
                        onPress={() => handleOpenStatus(row)}
                      >
                        <Ionicons name="eye-outline" size={15} color="#10B981" />
                        <Text style={[styles.cardActionText, { color: '#047857' }]}>View Status</Text>
                      </TouchableOpacity>

                      {/* Edit Button */}
                      <TouchableOpacity
                        style={[styles.cardActionBtn, { borderColor: '#3B82F6', backgroundColor: '#EFF6FF', flex: 1 }]}
                        activeOpacity={0.8}
                        onPress={() => {
                          setForm({
                            priority: row.priority || 'medium',
                            subject: row.subject || '',
                            note: row.ticket_note || '',
                            attachment: row.attachment || 'No file chosen',
                            complaint: row.complaint || 'Electricity',
                            description: row.description || '',
                            college: row.institute || 'College of Forestry',
                            department: row.department || 'Basic and Social Sciences',
                            employee_name: row.employee_name || 'Mr. Arpan R Rao',
                          });
                          setAddModalVisible(true);
                        }}
                      >
                        <Ionicons name="pencil-outline" size={15} color="#3B82F6" />
                        <Text style={[styles.cardActionText, { color: '#1D4ED8' }]}>Edit</Text>
                      </TouchableOpacity>

                      {/* Delete Button */}
                      <TouchableOpacity
                        style={[styles.cardActionBtn, { borderColor: '#EF4444', backgroundColor: '#FEF2F2', width: 44 }]}
                        activeOpacity={0.8}
                        onPress={() => handleDelete(row)}
                      >
                        <Ionicons name="trash-outline" size={15} color="#EF4444" />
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

      {/* Modal: Add Ticket (Matching Screenshot 2) */}
      <Modal visible={addModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.addModalCard}>
            {/* Modal Header */}
            <View style={styles.addModalHeader}>
              <Text style={styles.addModalTitle}>Add Ticket</Text>
              <TouchableOpacity
                onPress={() => setAddModalVisible(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.addModalBody} showsVerticalScrollIndicator={false}>
              {/* Row 1: Priority & Subject */}
              <View style={styles.formRow}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Priority</Text>
                  <TouchableOpacity
                    style={styles.formDropdownBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      setPickerModal({
                        visible: true,
                        type: 'priority',
                        title: 'Select Priority',
                        options: PRIORITY_OPTIONS.filter((x) => x !== 'Select Priority...'),
                      });
                    }}
                  >
                    <Text
                      style={[
                        styles.formDropdownText,
                        form.priority === 'Select Priority...' && styles.formDropdownPlaceholder,
                      ]}
                      numberOfLines={1}
                    >
                      {form.priority}
                    </Text>
                    <Ionicons name="chevron-down" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Subject *</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Subject"
                    placeholderTextColor="#94A3B8"
                    value={form.subject}
                    onChangeText={(t) => setForm((p) => ({ ...p, subject: t }))}
                  />
                </View>
              </View>

              {/* Row 2: Logistic Demand Note & Logistic Demand Attachments */}
              <View style={styles.formRow}>
                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Logistic Demand Note</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Optional"
                    placeholderTextColor="#94A3B8"
                    value={form.note}
                    onChangeText={(t) => setForm((p) => ({ ...p, note: t }))}
                  />
                </View>

                <View style={styles.formCol}>
                  <Text style={styles.formLabel}>Logistic Demand Attachments</Text>
                  <View style={styles.fileChooserWrap}>
                    <TouchableOpacity
                      style={styles.chooseFileBtn}
                      activeOpacity={0.8}
                      onPress={handlePickDocument}
                    >
                      <Text style={styles.chooseFileText}>Choose File</Text>
                    </TouchableOpacity>
                    <Text style={styles.chosenFileName} numberOfLines={1}>
                      {form.attachment}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Row 3: Complaint */}
              <View style={styles.formRow}>
                <View style={[styles.formCol, { minWidth: '100%' }]}>
                  <Text style={styles.formLabel}>Complaint</Text>
                  <TouchableOpacity
                    style={styles.formDropdownBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      setPickerModal({
                        visible: true,
                        type: 'complaint',
                        title: 'Select Complaint',
                        options: COMPLAINT_OPTIONS,
                      });
                    }}
                  >
                    <Text style={styles.formDropdownText} numberOfLines={1}>
                      {form.complaint}
                    </Text>
                    <Ionicons name="chevron-down" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Row 4: Description */}
              <View style={styles.formRow}>
                <View style={[styles.formCol, { minWidth: '100%' }]}>
                  <Text style={styles.formLabel}>Description</Text>
                  <TextInput
                    style={[styles.formInput, styles.formTextArea]}
                    placeholder="Description"
                    placeholderTextColor="#94A3B8"
                    multiline={true}
                    numberOfLines={4}
                    value={form.description}
                    onChangeText={(t) => setForm((p) => ({ ...p, description: t }))}
                  />
                </View>
              </View>

              {/* Modal Footer Buttons: Add & Cancel */}
              <View style={styles.modalFooterRow}>
                <TouchableOpacity
                  style={styles.modalAddBtn}
                  activeOpacity={0.85}
                  onPress={handleSaveTicket}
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

      {/* Picker Modal for Priority / Complaint */}
      <Modal visible={pickerModal.visible} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setPickerModal({ visible: false, type: '', title: '', options: [] })}
        >
          <View style={styles.pickerModalCard}>
            <Text style={styles.pickerTitle}>{pickerModal.title}</Text>
            <ScrollView style={styles.pickerList} keyboardShouldPersistTaps="handled">
              {pickerModal.options.map((opt, i) => (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.pickerItem,
                    (form[pickerModal.type] === opt) && styles.pickerItemSelected,
                  ]}
                  onPress={() => {
                    setForm((p) => ({ ...p, [pickerModal.type]: opt }));
                    setPickerModal({ visible: false, type: '', title: '', options: [] });
                  }}
                >
                  <Text
                    style={[
                      styles.pickerItemText,
                      (form[pickerModal.type] === opt) && styles.pickerItemTextSelected,
                    ]}
                  >
                    {opt}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Records Per Page Modal */}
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

  /* Top Banner matching Screenshot 1 */
  bannerHeader: {
    backgroundColor: '#6366F1',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 12,
  },
  bannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 220,
  },
  bannerIconBox: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  bannerSubtitle: {
    color: '#E0E7FF',
    fontSize: 11,
    marginTop: 2,
  },
  addDemandBtn: {
    backgroundColor: '#10B981', // Vibrant Green Button
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  addDemandBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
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
    minWidth: 1270,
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
  tdTextDate: {
    fontSize: 11,
    color: '#64748B',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },

  /* Status Badges */
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  statusPillOpen: {
    backgroundColor: '#DCFCE7',
  },
  statusTextOpen: {
    color: '#15803D',
    fontSize: 11,
    fontWeight: '700',
  },
  statusPillClosed: {
    backgroundColor: '#FEE2E2',
  },
  statusTextClosed: {
    color: '#DC2626',
    fontSize: 11,
    fontWeight: '700',
  },

  /* Attachments View Pill */
  attachmentViewPill: {
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  attachmentViewText: {
    color: '#0D9488',
    fontSize: 11,
    fontWeight: '700',
  },

  /* Row Action Button Outlines */
  rowActionBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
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

  /* Modal: Add Ticket */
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
    backgroundColor: '#6366F1',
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
    height: 80,
    textAlignVertical: 'top',
  },
  formDropdownBtn: {
    backgroundColor: '#7C3AED',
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
    width: '85%',
    maxWidth: 320,
    maxHeight: 380,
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
  pickerList: {
    maxHeight: 280,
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
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  priorityPill: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  priorityPillText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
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
    alignItems: 'center',
  },
  cardIcon: {
    marginRight: 6,
  },
  cardFieldLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    width: 95,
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
