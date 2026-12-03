import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  useWindowDimensions,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

/**
 * Printable HTML generator matching media_1795843811676_0a0ff262.png
 */
export async function printPayslipDocument(slip) {
  try {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Payslip - ${slip.payslip_number}</title>
        <style>
          @page { size: A4; margin: 10mm; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #0F172A; margin: 0; padding: 0; font-size: 11px; }
          .payslip-card { border: 1.5px solid #CBD5E1; border-radius: 6px; overflow: hidden; background: #fff; margin: auto; }
          .header-banner { background: #1E40AF; color: #fff; text-align: center; padding: 14px 16px; position: relative; }
          .header-banner h1 { margin: 0; font-size: 14px; font-weight: 800; letter-spacing: 0.5px; text-transform: uppercase; }
          .header-banner h2 { margin: 4px 0 0 0; font-size: 11px; font-weight: 600; opacity: 0.9; text-transform: uppercase; }
          .meta-bar { display: flex; justify-content: space-between; padding: 8px 14px; border-bottom: 1px solid #E2E8F0; font-size: 11px; font-weight: 700; background: #FFFFFF; }
          .info-grid { display: grid; grid-template-columns: 1.2fr 1fr 1fr; gap: 4px 16px; padding: 10px 14px; border-bottom: 1px solid #E2E8F0; font-size: 11px; }
          .info-col p { margin: 3px 0; }
          .label { font-weight: 600; color: #475569; }
          .val { font-weight: 700; color: #0F172A; }
          .sub-banner { background: #1E40AF; color: #fff; text-align: center; padding: 7px 14px; font-weight: 800; font-size: 12px; }
          .tables-container { display: flex; border-bottom: 1px solid #E2E8F0; }
          .table-col { flex: 1; border-right: 1px solid #E2E8F0; }
          .table-col:last-child { border-right: none; }
          .col-header { background: #EDE9FE; color: #4338CA; text-align: center; font-weight: 800; padding: 7px; border-bottom: 1px solid #E2E8F0; font-size: 12px; }
          .data-table { width: 100%; border-collapse: collapse; }
          .data-table th { padding: 6px 10px; background: #F8FAFC; text-align: left; font-size: 11px; border-bottom: 1px solid #E2E8F0; color: #475569; }
          .data-table td { padding: 5px 10px; font-size: 11px; border-bottom: 1px solid #F1F5F9; }
          .data-table td.amount { text-align: right; font-weight: 700; }
          .footer-row { background: #1E40AF; color: #fff; font-weight: 800; display: flex; justify-content: space-between; padding: 7px 10px; font-size: 12px; }
          .net-pay-banner { background: #1E40AF; color: #fff; display: flex; justify-content: space-between; align-items: center; padding: 9px 14px; font-weight: 800; font-size: 12px; }
          .signatures-row { display: flex; justify-content: space-between; padding: 26px 20px 14px; font-size: 11px; font-weight: 700; }
          .sign-box { text-align: center; }
        </style>
      </head>
      <body>
        <div class="payslip-card">
          <div class="header-banner">
            <h1>VCSG UTTARAKHAND UNIVERSITY OF HORTICULTURE &amp; FORESTRY, BHARSAR</h1>
            <h2>PAURI GARHWAL, UTTARAKHAND</h2>
          </div>
          <div class="meta-bar">
            <span>Payslip No.: ${slip.payslip_number}</span>
            <span>Date: ${slip.date}</span>
          </div>
          <div class="info-grid">
            <div class="info-col">
              <p><span class="label">Name of Employee:</span> <span class="val">${slip.employee_name}</span></p>
              <p><span class="label">College / Institute:</span> <span class="val">${slip.college}</span></p>
              <p><span class="label">Aadhar No.:</span> <span class="val">${slip.aadhar_no}</span></p>
              <p><span class="label">Bank Name:</span> <span class="val">${slip.bank_name}</span></p>
            </div>
            <div class="info-col">
              <p><span class="label">Pay Scale/Pay:</span> <span class="val">${slip.pay_scale}</span></p>
              <p><span class="label">Department:</span> <span class="val">${slip.department}</span></p>
              <p><span class="label">NPS No.:</span> <span class="val">${slip.nps_no}</span></p>
              <p><span class="label">Bank A/C No.:</span> <span class="val">${slip.bank_account}</span></p>
            </div>
            <div class="info-col">
              <p><span class="label">Designation:</span> <span class="val">${slip.designation}</span></p>
              <p><span class="label">Working Days:</span> <span class="val">${slip.working_days}</span></p>
              <p><span class="label">PAN No.:</span> <span class="val">${slip.pan_no}</span></p>
              <p><span class="label">Employee Type:</span> <span class="val">${slip.employee_type}</span></p>
            </div>
          </div>
          <div class="sub-banner">
            Last Pay Certificate / PAY SLIP FOR THE MONTH OF: ${slip.salary_month}
          </div>
          <div class="tables-container">
            <div class="table-col">
              <div class="col-header">Payments</div>
              <table class="data-table">
                <thead><tr><th>Head</th><th style="text-align: right;">Amount</th></tr></thead>
                <tbody>
                  ${(slip.payments || []).map(p => `<tr><td>${p.head}</td><td class="amount">₹${p.amount < 0 ? `(${Math.abs(p.amount)})` : p.amount.toLocaleString ? p.amount.toLocaleString('en-IN') : p.amount}</td></tr>`).join('')}
                </tbody>
              </table>
              <div class="footer-row">
                <span>Gross Pay</span>
                <span>${slip.gross_pay}</span>
              </div>
            </div>
            <div class="table-col">
              <div class="col-header">Deductions</div>
              <table class="data-table">
                <thead><tr><th>Head</th><th style="text-align: right;">Amount</th></tr></thead>
                <tbody>
                  ${(slip.deductions || []).map(d => `<tr><td>${d.head}</td><td class="amount">₹${d.amount.toLocaleString ? d.amount.toLocaleString('en-IN') : d.amount}</td></tr>`).join('')}
                </tbody>
              </table>
              <div class="footer-row">
                <span>Total Deduction</span>
                <span>${slip.total_deduction}</span>
              </div>
            </div>
          </div>
          <div class="net-pay-banner">
            <span>Net Pay: ${slip.net_pay}</span>
            <span>${slip.net_pay_words}</span>
          </div>
          <div class="signatures-row">
            <div class="sign-box">
              <p style="margin: 0;">${slip.asst_section}</p>
            </div>
            <div class="sign-box">
              <p style="margin: 0;">${slip.officer_title}</p>
              <p style="margin: 2px 0 0 0; color: #64748B;">${slip.officer_college}</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    const { uri } = await Print.printToFileAsync({ html });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: `Payslip_${slip.payslip_number}`,
        UTI: 'com.adobe.pdf',
      });
    } else {
      await Print.printAsync({ uri });
    }
  } catch (err) {
    Alert.alert('Print Error', 'Could not generate printable payslip.');
  }
}

export default function PayslipCertificateView({ slip, onClose }) {
  const { width } = useWindowDimensions();
  const isWide = width >= 640;

  if (!slip) return null;

  return (
    <SafeAreaView style={styles.safeContainer} edges={['top', 'left', 'right']}>
      <StatusBar style="light" backgroundColor="#0F172A" />

      {/* Top Header Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={onClose}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
          <Text style={styles.backBtnText}>Back</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.printBtn}
          onPress={() => printPayslipDocument(slip)}
          activeOpacity={0.85}
        >
          <Ionicons name="print-outline" size={16} color="#FFFFFF" />
          <Text style={styles.printBtnText}>Print Payslip</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* The Official Certificate Card (matching media_1795843811676_0a0ff262.png) */}
        <View style={styles.payslipCard}>
          {/* 1. Deep Blue University Header Banner */}
          <View style={styles.headerBanner}>
            <Image
              source={require('../../assets/logo.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
            <View style={styles.headerTextWrap}>
              <Text style={styles.universityTitle}>
                VCSG UTTARAKHAND UNIVERSITY OF HORTICULTURE & FORESTRY, BHARSAR
              </Text>
              <Text style={styles.universitySub}>
                PAURI GARHWAL, UTTARAKHAND
              </Text>
            </View>
          </View>

          {/* 2. Metadata Bar: Payslip No. & Date */}
          <View style={styles.metaRow}>
            <Text style={styles.metaText}>
              <Text style={styles.metaBold}>Payslip No.: </Text>
              {slip.payslip_number}
            </Text>
            <Text style={styles.metaText}>
              <Text style={styles.metaBold}>Date: </Text>
              {slip.date}
            </Text>
          </View>

          {/* 3. Employee & Establishment Details Grid */}
          <View style={[styles.infoGrid, isWide ? styles.infoGridWide : styles.infoGridStacked]}>
            {/* Col 1 */}
            <View style={styles.infoCol}>
              <View style={styles.infoLine}>
                <Text style={styles.infoLabel}>Name of Employee: </Text>
                <Text style={styles.infoVal}>{slip.employee_name}</Text>
              </View>
              <View style={styles.infoLine}>
                <Text style={styles.infoLabel}>College / Institute: </Text>
                <Text style={styles.infoVal}>{slip.college}</Text>
              </View>
              <View style={styles.infoLine}>
                <Text style={styles.infoLabel}>Aadhar No.: </Text>
                <Text style={styles.infoVal}>{slip.aadhar_no}</Text>
              </View>
              <View style={styles.infoLine}>
                <Text style={styles.infoLabel}>Bank Name: </Text>
                <Text style={styles.infoVal}>{slip.bank_name}</Text>
              </View>
            </View>

            {/* Col 2 */}
            <View style={styles.infoCol}>
              <View style={styles.infoLine}>
                <Text style={styles.infoLabel}>Pay Scale/Pay: </Text>
                <Text style={styles.infoVal}>{slip.pay_scale}</Text>
              </View>
              <View style={styles.infoLine}>
                <Text style={styles.infoLabel}>Department: </Text>
                <Text style={styles.infoVal}>{slip.department}</Text>
              </View>
              <View style={styles.infoLine}>
                <Text style={styles.infoLabel}>NPS No.: </Text>
                <Text style={styles.infoVal}>{slip.nps_no}</Text>
              </View>
              <View style={styles.infoLine}>
                <Text style={styles.infoLabel}>Bank A/C No.: </Text>
                <Text style={styles.infoVal}>{slip.bank_account}</Text>
              </View>
            </View>

            {/* Col 3 */}
            <View style={styles.infoCol}>
              <View style={styles.infoLine}>
                <Text style={styles.infoLabel}>Designation: </Text>
                <Text style={styles.infoVal}>{slip.designation}</Text>
              </View>
              <View style={styles.infoLine}>
                <Text style={styles.infoLabel}>Working Days: </Text>
                <Text style={styles.infoVal}>{slip.working_days}</Text>
              </View>
              <View style={styles.infoLine}>
                <Text style={styles.infoLabel}>PAN No.: </Text>
                <Text style={styles.infoVal}>{slip.pan_no}</Text>
              </View>
              <View style={styles.infoLine}>
                <Text style={styles.infoLabel}>Employee Type: </Text>
                <Text style={styles.infoVal}>{slip.employee_type}</Text>
              </View>
            </View>
          </View>

          {/* 4. Sub-banner: Last Pay Certificate Month */}
          <View style={styles.subBanner}>
            <Text style={styles.subBannerText}>
              Last Pay Certificate / PAY SLIP FOR THE MONTH OF: {slip.salary_month}
            </Text>
          </View>

          {/* 5. Payments & Deductions Two-Column Comparison */}
          <View style={[styles.tablesRow, !isWide && styles.tablesRowStacked]}>
            {/* Left: Payments */}
            <View style={styles.tableCol}>
              <View style={styles.colHeader}>
                <Text style={styles.colHeaderText}>Payments</Text>
              </View>
              <View style={styles.tableSubHeader}>
                <Text style={styles.thHead}>Head</Text>
                <Text style={styles.thAmount}>Amount</Text>
              </View>
              <View style={styles.tableBody}>
                {(slip.payments || []).map((item, idx) => (
                  <View key={idx} style={styles.tableRow}>
                    <Text style={styles.rowHeadText}>{item.head}</Text>
                    <Text style={styles.rowAmountText}>
                      ₹{item.amount < 0 ? `(${Math.abs(item.amount)})` : item.amount.toLocaleString ? item.amount.toLocaleString('en-IN') : item.amount}
                    </Text>
                  </View>
                ))}
              </View>
              <View style={styles.totalRow}>
                <Text style={styles.totalRowLabel}>Gross Pay</Text>
                <Text style={styles.totalRowVal}>{slip.gross_pay}</Text>
              </View>
            </View>

            {/* Right: Deductions */}
            <View style={styles.tableCol}>
              <View style={styles.colHeader}>
                <Text style={styles.colHeaderText}>Deductions</Text>
              </View>
              <View style={styles.tableSubHeader}>
                <Text style={styles.thHead}>Head</Text>
                <Text style={styles.thAmount}>Amount</Text>
              </View>
              <View style={styles.tableBody}>
                {(slip.deductions || []).map((item, idx) => (
                  <View key={idx} style={styles.tableRow}>
                    <Text style={styles.rowHeadText}>{item.head}</Text>
                    <Text style={styles.rowAmountText}>
                      ₹{item.amount.toLocaleString ? item.amount.toLocaleString('en-IN') : item.amount}
                    </Text>
                  </View>
                ))}
              </View>
              <View style={styles.totalRow}>
                <Text style={styles.totalRowLabel}>Total Deduction</Text>
                <Text style={styles.totalRowVal}>{slip.total_deduction}</Text>
              </View>
            </View>
          </View>

          {/* 6. Net Pay Banner with Words */}
          <View style={[styles.netPayBanner, !isWide && { flexDirection: 'column', alignItems: 'flex-start', gap: 4 }]}>
            <Text style={styles.netPayText}>Net Pay: {slip.net_pay}</Text>
            {isWide && <View style={styles.netPayDivider} />}
            <Text style={styles.netPayWordsText}>{slip.net_pay_words}</Text>
          </View>

          {/* 7. Signatures Row */}
          <View style={styles.signaturesRow}>
            <View style={styles.signatureCol}>
              <Text style={styles.signatureText}>{slip.asst_section}</Text>
            </View>
            <View style={[styles.signatureCol, { alignItems: 'flex-end' }]}>
              <Text style={styles.signatureText}>{slip.officer_title}</Text>
              <Text style={styles.signatureSubText}>{slip.officer_college}</Text>
            </View>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#0F172A',
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: '#1E293B',
  },
  backBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  printBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1E40AF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    shadowColor: '#1E40AF',
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  printBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  scrollArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    padding: 16,
  },

  /* Payslip Certificate Card */
  payslipCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },

  /* 1. Header Banner */
  headerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E40AF',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  logoImage: {
    width: 44,
    height: 44,
  },
  headerTextWrap: {
    flex: 1,
    alignItems: 'center',
  },
  universityTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  universitySub: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 2,
    letterSpacing: 0.5,
  },

  /* 2. Metadata Bar */
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  metaText: {
    fontSize: 11,
    color: '#334155',
  },
  metaBold: {
    fontWeight: '700',
    color: '#0F172A',
  },

  /* 3. Info Grid */
  infoGrid: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  infoGridWide: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  infoGridStacked: {
    flexDirection: 'column',
    gap: 8,
  },
  infoCol: {
    flex: 1,
    minWidth: 180,
    gap: 4,
  },
  infoLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  infoVal: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F172A',
  },

  /* 4. Sub-banner */
  subBanner: {
    backgroundColor: '#1E40AF',
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  subBannerText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.3,
  },

  /* 5. Payments & Deductions Table */
  tablesRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tablesRowStacked: {
    flexDirection: 'column',
  },
  tableCol: {
    flex: 1,
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
  },
  colHeader: {
    backgroundColor: '#EDE9FE',
    paddingVertical: 8,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  colHeaderText: {
    color: '#4338CA',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  tableSubHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  thHead: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  thAmount: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  tableBody: {
    minHeight: 120,
    backgroundColor: '#FFFFFF',
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  rowHeadText: {
    fontSize: 11,
    color: '#334155',
  },
  rowAmountText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F172A',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#1E40AF',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  totalRowLabel: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  totalRowVal: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },

  /* 6. Net Pay Banner */
  netPayBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1E40AF',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  netPayText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  netPayDivider: {
    width: 1,
    height: 16,
    backgroundColor: 'rgba(255,255,255,0.4)',
    marginHorizontal: 10,
  },
  netPayWordsText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
  },

  /* 7. Signatures Row */
  signaturesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 36,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
  },
  signatureCol: {
    minWidth: 140,
  },
  signatureText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F172A',
  },
  signatureSubText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
});
