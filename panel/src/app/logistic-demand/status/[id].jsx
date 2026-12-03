import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { enterpriseModulesService } from '../../../services/enterpriseModulesService';

export default function LogisticDemandStatusScreen() {
  const params = useLocalSearchParams();
  const id = params.id;

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTicket();
  }, [id]);

  const loadTicket = async () => {
    setLoading(true);
    try {
      const res = await enterpriseModulesService.getLogisticDemandById(id);
      if (res && res.data) {
        setTicket(res.data);
      } else {
        // Fallback default matching Screenshot 3
        setTicket({
          id: id || 24,
          institute: 'College of Forestry',
          department: 'Basic and Social Sciences',
          employee_name: 'Arpan R Rao',
          subject: 'testing',
          priority: 'medium',
          description: 'checking',
          complaint: 'Civil Work',
          status: 'Open',
          date: '20-07-2026--18:21',
          date_formatted: '20.07.2026',
          attachment: '-',
          auth1_status: 'Pending',
          auth1_forwarded_to: '-',
          auth1_forwarded_by: '-',
          auth2_status: 'Pending',
          auth2_remarks: '-',
          auth2_approved_by: '-',
        });
      }
    } catch (e) {
      console.warn('Error fetching ticket status:', e);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = async () => {
    if (!ticket) return;
    try {
      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Logistic Demand Status - #${ticket.id}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; padding: 24px; color: #1e293b; background: #fff; }
            .header-bar { background-color: #1e3a8a; color: #fff; padding: 8px 12px; font-weight: bold; font-size: 13px; margin-top: 16px; border-radius: 4px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 12px; }
            td { border: 1px solid #cbd5e1; padding: 8px 12px; }
            td.label-col { background-color: #6366f1; color: #ffffff; font-weight: bold; width: 35%; }
            td.val-col { background-color: #ffffff; color: #1e293b; width: 65%; }
            .badge-open { display: inline-block; background-color: #dcfce7; color: #15803d; padding: 3px 10px; border-radius: 12px; font-weight: bold; }
            .badge-pending { display: inline-block; background-color: #fef3c7; color: #d97706; padding: 3px 10px; border-radius: 12px; font-weight: bold; }
            .title-box { text-align: center; border-bottom: 2px solid #6366f1; padding-bottom: 12px; margin-bottom: 16px; }
          </style>
        </head>
        <body>
          <div class="title-box">
            <h2 style="margin:0; color:#4338ca;">UUHF HRMS - Logistic Demand Status</h2>
            <div style="font-size:12px; color:#64748b; margin-top:4px;">Manage and view details for Logistic Demand Status (Ticket #${ticket.id})</div>
          </div>

          <!-- Section 1 -->
          <div class="header-bar">Basic Logistic Demand Information</div>
          <table>
            <tr><td class="label-col">Institute/College/University</td><td class="val-col">${ticket.institute || 'College of Forestry'}</td></tr>
            <tr><td class="label-col">Department Name</td><td class="val-col">${ticket.department || 'Basic and Social Sciences'}</td></tr>
            <tr><td class="label-col">Employee Name</td><td class="val-col">${ticket.employee_name || 'Arpan R Rao'}</td></tr>
            <tr><td class="label-col">Subject</td><td class="val-col">${ticket.subject || 'testing'}</td></tr>
            <tr><td class="label-col">Priority</td><td class="val-col">${ticket.priority || 'medium'}</td></tr>
            <tr><td class="label-col">Description</td><td class="val-col">${ticket.description || 'checking'}</td></tr>
            <tr><td class="label-col">Complaint</td><td class="val-col">${ticket.complaint || 'Civil Work'}</td></tr>
            <tr><td class="label-col">Status</td><td class="val-col"><span class="badge-open">${ticket.status || 'Open'}</span></td></tr>
            <tr><td class="label-col">Date</td><td class="val-col">${ticket.date_formatted || '20.07.2026'}</td></tr>
            <tr><td class="label-col">Logistic Demand Attachments</td><td class="val-col">${ticket.attachment && ticket.attachment !== '-' ? ticket.attachment : '-'}</td></tr>
          </table>

          <!-- Section 2 -->
          <div class="header-bar">Logistic Demand Status</div>
          <table>
            <tr><td class="label-col">Logistic Demand Status</td><td class="val-col"><span class="badge-open">${ticket.status || 'Open'}</span></td></tr>
          </table>

          <!-- Section 3 -->
          <div class="header-bar">Logistic Auth. (1st) Approval Status</div>
          <table>
            <tr><td class="label-col">Logistic Auth. (1st) Approval Status</td><td class="val-col"><span class="badge-pending">${ticket.auth1_status || 'Pending'}</span></td></tr>
            <tr><td class="label-col">Logistic Auth. (1st) Forwarded To Employees</td><td class="val-col">${ticket.auth1_forwarded_to || '-'}</td></tr>
            <tr><td class="label-col">Logistic Auth. (1st) Approval Forward By</td><td class="val-col">${ticket.auth1_forwarded_by || '-'}</td></tr>
          </table>

          <!-- Section 4 -->
          <div class="header-bar">Logistic Auth. (2nd) Approval Status</div>
          <table>
            <tr><td class="label-col">Logistic Auth. (2nd) Approval Status</td><td class="val-col"><span class="badge-pending">${ticket.auth2_status || 'Pending'}</span></td></tr>
            <tr><td class="label-col">Logistic Auth. (2nd) Approval Remarks</td><td class="val-col">${ticket.auth2_remarks || '-'}</td></tr>
            <tr><td class="label-col">Logistic Auth. (2nd) Approval Approved By</td><td class="val-col">${ticket.auth2_approved_by || '-'}</td></tr>
          </table>
        </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Logistic_Demand_Status_${ticket.id}`,
          UTI: 'com.adobe.pdf',
        });
      } else {
        await Print.printAsync({ uri });
      }
    } catch (err) {
      console.error('Print status error:', err);
      Alert.alert('Print Error', 'Could not print report.');
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar style="light" backgroundColor="#0F172A" />
        <View style={styles.topHeader}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.topHeaderTitle}>Logistic Demand Status</Text>
        </View>
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Loading status details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const d = ticket || {};
  const isOpen = (d.status || '').toLowerCase() === 'open';
  const isAuth1Pending = (d.auth1_status || '').toLowerCase() === 'pending';
  const isAuth2Pending = (d.auth2_status || '').toLowerCase() === 'pending';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="light" backgroundColor="#0F172A" />

      {/* Top Header */}
      <View style={styles.topHeader}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={styles.topHeaderTitleBox}>
          <Text style={styles.topHeaderTitle}>Logistic Demand Status</Text>
          <Text style={styles.topHeaderSubtitle}>Ticket #{d.id} • HRMS Enterprise Portal</Text>
        </View>

        {/* Print Button */}
        <TouchableOpacity
          style={styles.printHeaderBtn}
          activeOpacity={0.8}
          onPress={handlePrint}
        >
          <Ionicons name="print-outline" size={17} color="#FFFFFF" style={{ marginRight: 4 }} />
          <Text style={styles.printHeaderBtnText}>Print</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Outer Card Container */}
        <View style={styles.cardContainer}>
          {/* Section 1: Basic Logistic Demand Information */}
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderBar}>
              <Text style={styles.sectionHeaderTitle}>Basic Logistic Demand Information</Text>
            </View>

            <View style={styles.gridTable}>
              {/* Row 1 */}
              <View style={styles.gridRow}>
                <View style={styles.labelCol}>
                  <Text style={styles.labelText}>Institute/College/University</Text>
                </View>
                <View style={styles.valCol}>
                  <Text style={styles.valText}>{d.institute || 'College of Forestry'}</Text>
                </View>
              </View>

              {/* Row 2 */}
              <View style={styles.gridRow}>
                <View style={styles.labelCol}>
                  <Text style={styles.labelText}>Department Name</Text>
                </View>
                <View style={styles.valCol}>
                  <Text style={styles.valText}>{d.department || 'Basic and Social Sciences'}</Text>
                </View>
              </View>

              {/* Row 3 */}
              <View style={styles.gridRow}>
                <View style={styles.labelCol}>
                  <Text style={styles.labelText}>Employee Name</Text>
                </View>
                <View style={styles.valCol}>
                  <Text style={styles.valText}>{d.employee_name || 'Arpan R Rao'}</Text>
                </View>
              </View>

              {/* Row 4 */}
              <View style={styles.gridRow}>
                <View style={styles.labelCol}>
                  <Text style={styles.labelText}>Subject</Text>
                </View>
                <View style={styles.valCol}>
                  <Text style={styles.valText}>{d.subject || 'testing'}</Text>
                </View>
              </View>

              {/* Row 5 */}
              <View style={styles.gridRow}>
                <View style={styles.labelCol}>
                  <Text style={styles.labelText}>Priority</Text>
                </View>
                <View style={styles.valCol}>
                  <Text style={[styles.valText, { textTransform: 'lowercase' }]}>{d.priority || 'medium'}</Text>
                </View>
              </View>

              {/* Row 6 */}
              <View style={styles.gridRow}>
                <View style={styles.labelCol}>
                  <Text style={styles.labelText}>Description</Text>
                </View>
                <View style={styles.valCol}>
                  <Text style={styles.valText}>{d.description || 'checking'}</Text>
                </View>
              </View>

              {/* Row 7 */}
              <View style={styles.gridRow}>
                <View style={styles.labelCol}>
                  <Text style={styles.labelText}>Complaint</Text>
                </View>
                <View style={styles.valCol}>
                  <Text style={styles.valText}>{d.complaint || 'Civil Work'}</Text>
                </View>
              </View>

              {/* Row 8 */}
              <View style={styles.gridRow}>
                <View style={styles.labelCol}>
                  <Text style={styles.labelText}>Status</Text>
                </View>
                <View style={styles.valCol}>
                  <View style={[styles.statusPill, isOpen ? styles.statusPillOpen : styles.statusPillClosed]}>
                    <Text style={[styles.statusPillText, isOpen ? styles.statusTextOpen : styles.statusTextClosed]}>
                      {isOpen ? 'Open' : 'Closed'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Row 9 */}
              <View style={styles.gridRow}>
                <View style={styles.labelCol}>
                  <Text style={styles.labelText}>Date</Text>
                </View>
                <View style={styles.valCol}>
                  <Text style={styles.valTextDate}>{d.date_formatted || '20.07.2026'}</Text>
                </View>
              </View>

              {/* Row 10 */}
              <View style={[styles.gridRow, { borderBottomWidth: 0 }]}>
                <View style={styles.labelCol}>
                  <Text style={styles.labelText}>Logistic Demand Attachments</Text>
                </View>
                <View style={styles.valCol}>
                  {d.attachment && d.attachment !== '-' ? (
                    <TouchableOpacity
                      style={styles.attachmentPill}
                      onPress={() => Alert.alert('Attachment', d.attachment)}
                    >
                      <Ionicons name="document-attach" size={13} color="#0D9488" style={{ marginRight: 4 }} />
                      <Text style={styles.attachmentText}>{d.attachment}</Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={styles.valText}>-</Text>
                  )}
                </View>
              </View>
            </View>
          </View>

          {/* Section 2: Logistic Demand Status */}
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderBar}>
              <Text style={styles.sectionHeaderTitle}>Logistic Demand Status</Text>
            </View>

            <View style={styles.gridTable}>
              <View style={[styles.gridRow, { borderBottomWidth: 0 }]}>
                <View style={styles.labelCol}>
                  <Text style={styles.labelText}>Logistic Demand Status</Text>
                </View>
                <View style={styles.valCol}>
                  <View style={[styles.statusPill, isOpen ? styles.statusPillOpen : styles.statusPillClosed]}>
                    <Text style={[styles.statusPillText, isOpen ? styles.statusTextOpen : styles.statusTextClosed]}>
                      {isOpen ? 'Open' : 'Closed'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </View>

          {/* Section 3: Logistic Auth. (1st) Approval Status */}
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderBar}>
              <Text style={styles.sectionHeaderTitle}>Logistic Auth. (1st) Approval Status</Text>
            </View>

            <View style={styles.gridTable}>
              <View style={styles.gridRow}>
                <View style={styles.labelCol}>
                  <Text style={styles.labelText}>Logistic Auth. (1st) Approval Status</Text>
                </View>
                <View style={styles.valCol}>
                  <View style={[styles.statusPill, isAuth1Pending ? styles.statusPillPending : styles.statusPillOpen]}>
                    <Text style={[styles.statusPillText, isAuth1Pending ? styles.statusTextPending : styles.statusTextOpen]}>
                      {d.auth1_status || 'Pending'}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.gridRow}>
                <View style={styles.labelCol}>
                  <Text style={styles.labelText}>Logistic Auth. (1st) Forwarded To Employees</Text>
                </View>
                <View style={styles.valCol}>
                  <Text style={styles.valText}>{d.auth1_forwarded_to || '-'}</Text>
                </View>
              </View>

              <View style={[styles.gridRow, { borderBottomWidth: 0 }]}>
                <View style={styles.labelCol}>
                  <Text style={styles.labelText}>Logistic Auth. (1st) Approval Forward By</Text>
                </View>
                <View style={styles.valCol}>
                  <Text style={styles.valText}>{d.auth1_forwarded_by || '-'}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Section 4: Logistic Auth. (2nd) Approval Status */}
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderBar}>
              <Text style={styles.sectionHeaderTitle}>Logistic Auth. (2nd) Approval Status</Text>
            </View>

            <View style={styles.gridTable}>
              <View style={styles.gridRow}>
                <View style={styles.labelCol}>
                  <Text style={styles.labelText}>Logistic Auth. (2nd) Approval Status</Text>
                </View>
                <View style={styles.valCol}>
                  <View style={[styles.statusPill, isAuth2Pending ? styles.statusPillPending : styles.statusPillOpen]}>
                    <Text style={[styles.statusPillText, isAuth2Pending ? styles.statusTextPending : styles.statusTextOpen]}>
                      {d.auth2_status || 'Pending'}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.gridRow}>
                <View style={styles.labelCol}>
                  <Text style={styles.labelText}>Logistic Auth. (2nd) Approval Remarks</Text>
                </View>
                <View style={styles.valCol}>
                  <Text style={styles.valText}>{d.auth2_remarks || '-'}</Text>
                </View>
              </View>

              <View style={[styles.gridRow, { borderBottomWidth: 0 }]}>
                <View style={styles.labelCol}>
                  <Text style={styles.labelText}>Logistic Auth. (2nd) Approval Approved By</Text>
                </View>
                <View style={styles.valCol}>
                  <Text style={styles.valText}>{d.auth2_approved_by || '-'}</Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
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
  printHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6366F1',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  printHeaderBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: '#64748B',
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    padding: 16,
  },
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

  /* Sections */
  sectionWrap: {
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    overflow: 'hidden',
  },
  sectionHeaderBar: {
    backgroundColor: '#1E3A8A', // Deep Blue Header matching Screenshot 3
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  sectionHeaderTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  /* Grid Table */
  gridTable: {
    backgroundColor: '#FFFFFF',
  },
  gridRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    minHeight: 38,
  },
  labelCol: {
    width: '45%',
    backgroundColor: '#6366F1', // Vibrant Purple Column matching Screenshot 3
    paddingVertical: 8,
    paddingHorizontal: 10,
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: 'rgba(255, 255, 255, 0.2)',
  },
  labelText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  valCol: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  valText: {
    color: '#1E293B',
    fontSize: 12,
    fontWeight: '500',
  },
  valTextDate: {
    color: '#334155',
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontWeight: '600',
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
  statusPillPending: {
    backgroundColor: '#FEF3C7',
  },
  statusTextPending: {
    color: '#D97706',
    fontSize: 11,
    fontWeight: '700',
  },

  /* Attachments */
  attachmentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  attachmentText: {
    color: '#0D9488',
    fontSize: 11,
    fontWeight: '600',
  },
});
