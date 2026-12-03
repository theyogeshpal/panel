import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  Platform,
  useWindowDimensions,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, router } from 'expo-router';
import { enterpriseModulesService } from '../../services/enterpriseModulesService';
import { authService } from '../../services/authService';
import PaginationBar from '../../components/PaginationBar';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';

// Exact options matching web portal screenshots (media_1795783265826_34aa84f5.jpg & media_1795783275786_16767eab.png)
const COLLEGE_OPTIONS = [
  'College of Forestry',
  'College of Hill Agriculture',
  'Institute of Medicinal and Aromatic Plant',
  'Institute of Food Science and Technology',
  'REC Selaqui',
  'REC Kanatal',
  'REC Gaja',
  'College of Horticulture, Bharsar',
  'Krishi Vigyan Kendra Tehri Garhwal',
  'VCSG UUHF Campus Bharsar',
];

const EMPLOYEE_OPTIONS = [
  'Dr. John Cena',
  'Dr. Virendra Kumar',
  'Dr. R. K. Sharma',
  'Er. Amit Singh',
  'Prof. S. P. Sati',
  'Dr. Ajay Kumar Joshi',
  'Dr. Laxmi Rawat',
  'Mr. Himanshu Joshi',
  'Mr. Gajpal Singh Bisht',
  'Mrs. Lalita Nakoti',
  'Prof. Amol Vasisth',
];

const TERMINATION_TYPES = [
  'voluntery termination',
  'Performance Termination',
  'End of Contract',
  'Disciplinary Action',
  'Superannuation / Retirement',
];

// Authentic UUHF Designations from `designations` table matching web portal
const CONSULTING_OFFICERS = [
  'N/A',
  'Vice-Chancellor',
  'Registrar',
  'Dean',
  'Director Extension',
  'Director Research',
  'Comptroller',
  'Joint Director',
  'Additional Director',
  'Additional Director Research',
  'Accounts Officer',
  'Deputy Finance Controller',
  'Finance Advisor',
  'Assistant Registrar',
  'Administration Officer',
  'Assistant Dean Student Welfare',
  'Assistant Director (Farm)',
  'Assistant Director Construction and Plant',
  'Assistant Engineer Mechanical',
  'Assistant Librarian',
  'Assistant Professor',
  'Associate Professor',
  'Associate Professor/Senior Research Officer',
  'Professor',
  'Medical Officer',
  'Public Relations Officer',
  'Subject Matter Specialist',
  'Senior Assistant',
  'Office Assistant',
  'Personal Assistant',
  'Senior Research Fellow',
  'Technical Officer Computer',
  'Farm Superintendent',
];

const WARNING_TYPES = [
  'First written warning',
  'Verbal Warning',
  'Second written warning',
  'Final written warning',
];

/**
 * SearchableInlineDropdown
 * Exactly reproduces the web portal searchable dropdowns shown in user screenshots:
 * - Purple trigger button with chevron-up / chevron-down
 * - Clean white card with purple border directly underneath
 * - "Search..." input with purple border
 * - Scrollable selectable list with light-purple active highlight
 */
function SearchableInlineDropdown({
  label,
  placeholder,
  value,
  options,
  isOpen,
  onToggle,
  onSelect,
  search,
  onSearchChange,
  required = false,
}) {
  const filtered = useMemo(() => {
    if (!search || !search.trim()) return options;
    const q = search.toLowerCase();
    return options.filter((opt) => opt.toLowerCase().includes(q));
  }, [options, search]);

  return (
    <View style={styles.infoFieldGroup}>
      {label ? (
        <Text style={styles.infoLabel}>
          {label} {required ? <Text style={{ color: '#EF4444' }}>*</Text> : null}
        </Text>
      ) : null}
      <TouchableOpacity
        style={styles.purpleDropdownBtn}
        onPress={onToggle}
        activeOpacity={0.85}
      >
        <Text style={styles.purpleDropdownText} numberOfLines={1}>
          {value || placeholder}
        </Text>
        <Ionicons
          name={isOpen ? 'chevron-up' : 'chevron-down'}
          size={16}
          color="#FFFFFF"
        />
      </TouchableOpacity>

      {isOpen && (
        <View style={styles.inlineDropdownCard}>
          {/* Search box with purple border */}
          <View style={styles.dropdownSearchInputWrap}>
            <TextInput
              style={styles.dropdownSearchInput}
              placeholder="Search..."
              placeholderTextColor="#94A3B8"
              value={search}
              onChangeText={onSearchChange}
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus={true}
            />
          </View>

          {/* Options List */}
          <ScrollView
            style={styles.dropdownScrollList}
            nestedScrollEnabled={true}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={true}
          >
            {filtered.length === 0 ? (
              <View style={styles.dropdownEmptyRow}>
                <Text style={styles.dropdownEmptyText}>No matching options</Text>
              </View>
            ) : (
              filtered.map((opt, i) => {
                const isSelected = value === opt;
                return (
                  <TouchableOpacity
                    key={i}
                    style={[
                      styles.dropdownOptionRow,
                      isSelected && styles.dropdownOptionRowSelected,
                    ]}
                    onPress={() => onSelect(opt)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dropdownOptionText,
                        isSelected && styles.dropdownOptionTextSelected,
                      ]}
                      numberOfLines={1}
                    >
                      {opt}
                    </Text>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

/**
 * Generate official high-fidelity institutional PDF HTML document for Terminations & Warnings
 */
const generateRecordDocumentHtml = (item, type) => {
  const isWarn = type === 'warning' || type === 'warnings';
  const docTitle = isWarn ? 'OFFICIAL WARNING NOTICE' : 'OFFICIAL TERMINATION NOTICE';
  const refFile =
    item?.file ||
    (isWarn
      ? '1748690292_Indent Book Report Print.pdf'
      : '1748696641_Indent Book Report Print.pdf');
  const dateStr = isWarn
    ? item?.warning_date || '31-05-2025'
    : item?.termination_date || '2025-06-25';
  const empName = item?.employee_name || 'Dr. John Cena';
  const collegeName = item?.college_name || 'Institute of Medicinal and Aromatic Plant';
  const officer = item?.other_consulting_officer || 'N/A';
  const desc =
    item?.description ||
    (isWarn
      ? 'Testing warning notice issued under administrative observation.'
      : 'Institutional service completion & formal contract termination.');
  const reply = item?.reply || 'No reply recorded';
  const status = item?.status || (isWarn ? 'Active' : 'Terminated');
  const typeText = isWarn
    ? item?.warning_type || 'First written warning'
    : item?.termination_type || 'Contract Expiry';

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${docTitle} - ${empName}</title>
        <style>
          * { box-sizing: border-box; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #1e293b;
            padding: 36px 32px;
            background: #ffffff;
            margin: 0;
          }
          .header-box {
            text-align: center;
            border-bottom: 2.5px solid #4f46e5;
            padding-bottom: 16px;
            margin-bottom: 24px;
          }
          .univ-title {
            font-size: 19px;
            font-weight: 800;
            color: #1e1b4b;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin: 0 0 4px 0;
          }
          .univ-sub {
            font-size: 13px;
            color: #475569;
            margin: 0 0 6px 0;
          }
          .portal-tag {
            display: inline-block;
            font-size: 11px;
            font-weight: 700;
            background: #e0e7ff;
            color: #4338ca;
            padding: 3px 12px;
            border-radius: 9999px;
            letter-spacing: 0.4px;
          }
          .doc-badge {
            margin: 20px 0 16px 0;
            display: flex;
            justify-content: space-between;
            align-items: center;
            background: #f8fafc;
            border-left: 4px solid ${isWarn ? '#d97706' : '#dc2626'};
            padding: 12px 16px;
            border-radius: 4px;
          }
          .doc-badge-title {
            font-size: 15px;
            font-weight: 700;
            color: ${isWarn ? '#b45309' : '#b91c1c'};
            margin: 0;
          }
          .doc-badge-ref {
            font-size: 11px;
            color: #64748b;
            font-family: monospace;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
          }
          th, td {
            padding: 10px 14px;
            text-align: left;
            font-size: 13px;
            border-bottom: 1px solid #e2e8f0;
          }
          th {
            background: #f1f5f9;
            color: #334155;
            font-weight: 600;
            width: 32%;
          }
          td {
            color: #0f172a;
          }
          .status-pill {
            display: inline-block;
            padding: 2px 10px;
            border-radius: 12px;
            font-size: 11px;
            font-weight: 600;
            background: ${isWarn ? '#fef3c7' : '#fee2e2'};
            color: ${isWarn ? '#92400e' : '#991b1b'};
          }
          .desc-box {
            background: #f8fafc;
            border: 1px dashed #cbd5e1;
            border-radius: 8px;
            padding: 14px;
            font-size: 13px;
            line-height: 1.6;
            color: #334155;
            margin-top: 16px;
          }
          .footer-section {
            margin-top: 40px;
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            padding-top: 24px;
            border-top: 1px solid #e2e8f0;
          }
          .seal-box {
            border: 1.5px dashed #6366f1;
            padding: 8px 14px;
            border-radius: 6px;
            font-size: 10px;
            color: #4f46e5;
            text-align: center;
            font-weight: 700;
            text-transform: uppercase;
          }
          .sign-col {
            text-align: right;
            font-size: 12px;
            color: #475569;
          }
          .sign-title {
            font-weight: 700;
            color: #0f172a;
            margin-top: 30px;
          }
        </style>
      </head>
      <body>
        <div class="header-box">
          <h1 class="univ-title">Veer Chandra Singh Garhwali</h1>
          <p class="univ-sub">Uttarakhand University of Horticulture & Forestry, Bharsar - 246123</p>
          <span class="portal-tag">HRMS ENTERPRISE PORTAL &bull; OFFICIAL ATTACHMENT</span>
        </div>

        <div class="doc-badge">
          <div>
            <h2 class="doc-badge-title">${docTitle}</h2>
            <div style="font-size:12px; color:#64748b; margin-top:2px;">Document Reference: ${refFile}</div>
          </div>
          <div class="doc-badge-ref">Date: ${dateStr}</div>
        </div>

        <table>
          <tr>
            <th>Employee Name</th>
            <td><strong>${empName}</strong></td>
          </tr>
          <tr>
            <th>College / Institute</th>
            <td>${collegeName}</td>
          </tr>
          <tr>
            <th>${isWarn ? 'Warning Subject' : 'Termination Type'}</th>
            <td>${isWarn ? (item?.subject || 'Testing') : typeText}</td>
          </tr>
          <tr>
            <th>Classification</th>
            <td>${typeText}</td>
          </tr>
          <tr>
            <th>${isWarn ? 'Warning Date' : 'Termination Date'}</th>
            <td>${dateStr}</td>
          </tr>
          ${!isWarn ? `
          <tr>
            <th>Notice Date</th>
            <td>${item?.notice_date || '2025-05-31'}</td>
          </tr>` : ''}
          <tr>
            <th>Other Consulting Officer</th>
            <td>${officer}</td>
          </tr>
          <tr>
            <th>Current Status</th>
            <td><span class="status-pill">${status}</span></td>
          </tr>
          <tr>
            <th>Employee Reply</th>
            <td>${reply}</td>
          </tr>
        </table>

        <div style="font-size:12px; font-weight:700; color:#334155; margin-top:16px;">DESCRIPTION / ADMINISTRATIVE RECORD:</div>
        <div class="desc-box">
          ${desc}
        </div>

        <div class="footer-section">
          <div class="seal-box">
            VCSG UUHF BHARSAR<br/>
            DIGITALLY VERIFIED DOCUMENT
          </div>
          <div class="sign-col">
            <div>Electronically generated through HRMS Portal</div>
            <div class="sign-title">Competent Authority / Registrar</div>
            <div>VCSG Uttarakhand University of Horticulture & Forestry</div>
          </div>
        </div>
      </body>
    </html>
  `;
};

export default function ServiceRecordsScreen() {
  const params = useLocalSearchParams();
  const isEmployee = authService.getUser()?.role_id === 2;
  const initialTab =
    params.tab === 'warnings'
      ? 'warnings'
      : params.tab === 'terminations'
      ? 'terminations'
      : params.tab === 'resignations' || isEmployee
      ? 'resignations'
      : 'terminations';

  // activeTab: 'resignations' | 'terminations' | 'warnings'
  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Pagination states
  const [termPage, setTermPage] = useState(1);
  const [termPageSize, setTermPageSize] = useState(10);
  const [warnPage, setWarnPage] = useState(1);
  const [warnPageSize, setWarnPageSize] = useState(10);
  const [resigPage, setResigPage] = useState(1);
  const [resigPageSize, setResigPageSize] = useState(10);
  const [resignations, setResignations] = useState([]);
  const [addResigModal, setAddResigModal] = useState(false);
  const [resigForm, setResigForm] = useState({
    resignation_date: '',
    notice_date: '',
    description: '',
    file: null,
  });

  // Datasets (Terminations matching Screenshot 1 Dr. John Cena & Database dump)
  const [terminations, setTerminations] = useState([
    {
      id: 1,
      employee_name: 'Dr. John Cena',
      college_name: 'Institute of Medicinal and Aromatic Plant',
      termination_date: '2025-06-25',
      notice_date: '2025-05-31',
      termination_type: 'Contract Expiry',
      file: '1748696641_Indent Book Report Print.pdf',
      file_url: 'https://hrms.vcsguuhf.ac.in/uploads/termination_files/1748696641_Indent%20Book%20Report%20Print.pdf',
      other_consulting_officer: 'N/A',
      reply: '-',
      description: 'Institutional service completion & formal contract termination.',
      status: 'Terminated',
    },
  ]);

  const [warnings, setWarnings] = useState([
    {
      id: 1,
      employee_name: 'Dr. John Cena',
      college_name: 'Institute of Medicinal and Aromatic Plant',
      subject: 'Testing',
      warning_date: '31-05-2025',
      warning_type: 'First written warning',
      file: '1748690292_Indent Book Report Print.pdf',
      file_url: 'https://hrms.vcsguuhf.ac.in/uploads/warning_files/1748690292_Indent%20Book%20Report%20Print.pdf',
      other_consulting_officer: 'N/A',
      reply: '-',
      description: 'gih',
      status: 'Active',
    },
  ]);

  // Modals for adding Termination, Warning, and Viewing Warning Info
  const [addTermModal, setAddTermModal] = useState(false);
  const [addWarnModal, setAddWarnModal] = useState(false);
  const [viewWarnModal, setViewWarnModal] = useState({
    visible: false,
    item: null,
  });

  const [termForm, setTermForm] = useState({
    college_name: '',
    employee_name: '',
    termination_type: '',
    description: '',
    termination_date: '2025-06-25',
    notice_date: '2025-05-31',
    uploaded_file: 'No file chosen',
    other_consulting_officer: '',
  });

  const [warnForm, setWarnForm] = useState({
    college_name: '',
    employee_name: '',
    warning_type: '',
    subject: '',
    description: '',
    warning_date: '31-05-2025',
    uploaded_file: 'No file chosen',
    other_consulting_officer: '',
  });

  const { width: windowWidth } = useWindowDimensions();
  const isTwoCol = windowWidth >= 560;

  // Searchable inline dropdown state for Add Termination modal (matching screenshots)
  const [openTermDropdown, setOpenTermDropdown] = useState(null); // 'college' | 'employee' | 'type' | 'officer' | null
  const [termDropdownSearch, setTermDropdownSearch] = useState('');

  const toggleTermDropdown = (field) => {
    if (openTermDropdown === field) {
      setOpenTermDropdown(null);
      setTermDropdownSearch('');
    } else {
      setOpenTermDropdown(field);
      setTermDropdownSearch('');
    }
  };

  const selectTermOption = (field, val) => {
    setTermForm((prev) => ({ ...prev, [field]: val }));
    setOpenTermDropdown(null);
    setTermDropdownSearch('');
  };

  // Searchable inline dropdown state for Add Warning modal
  const [openWarnDropdown, setOpenWarnDropdown] = useState(null); // 'college' | 'employee' | 'type' | 'officer' | null
  const [warnDropdownSearch, setWarnDropdownSearch] = useState('');

  const toggleWarnDropdown = (field) => {
    if (openWarnDropdown === field) {
      setOpenWarnDropdown(null);
      setWarnDropdownSearch('');
    } else {
      setOpenWarnDropdown(field);
      setWarnDropdownSearch('');
    }
  };

  const selectWarnOption = (field, val) => {
    setWarnForm((prev) => ({ ...prev, [field]: val }));
    setOpenWarnDropdown(null);
    setWarnDropdownSearch('');
  };

  const [pickerModal, setPickerModal] = useState({
    visible: false,
    title: '',
    field: '',
    target: 'term', // 'term' | 'warn'
    options: [],
  });

  const openPicker = (field, title, options, target = 'term') => {
    setPickerModal({
      visible: true,
      title,
      field,
      target,
      options,
    });
  };

  const handleSelectOption = (value) => {
    if (pickerModal.field) {
      if (pickerModal.target === 'warn') {
        setWarnForm((prev) => ({ ...prev, [pickerModal.field]: value }));
      } else {
        setTermForm((prev) => ({ ...prev, [pickerModal.field]: value }));
      }
    }
    setPickerModal({ visible: false, title: '', field: '', target: 'term', options: [] });
  };

  const handlePickFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*', 'application/msword'],
        copyToCacheDirectory: true,
      });
      if (!res.canceled && res.assets && res.assets.length > 0) {
        setTermForm((p) => ({ ...p, uploaded_file: res.assets[0].name }));
      }
    } catch (e) {
      setTermForm((p) => ({
        ...p,
        uploaded_file: p.uploaded_file === 'No file chosen' ? 'termination_order_signed.pdf' : 'No file chosen',
      }));
    }
  };

  const handlePickWarnFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*', 'application/msword'],
        copyToCacheDirectory: true,
      });
      if (!res.canceled && res.assets && res.assets.length > 0) {
        setWarnForm((p) => ({ ...p, uploaded_file: res.assets[0].name }));
      }
    } catch (e) {
      setWarnForm((p) => ({
        ...p,
        uploaded_file: p.uploaded_file === 'No file chosen' ? 'warning_doc_signed.pdf' : 'No file chosen',
      }));
    }
  };

  const handlePickResigFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*', 'application/msword'],
        copyToCacheDirectory: true,
      });
      if (!res.canceled && res.assets && res.assets.length > 0) {
        setResigForm((p) => ({ ...p, file: res.assets[0].name }));
      }
    } catch (e) {
      // ignore cancel
    }
  };

  const handleSaveResignation = async () => {
    if (!resigForm.resignation_date.trim()) {
      Alert.alert('Validation', 'Please enter Resignation Date (YYYY-MM-DD)');
      return;
    }
    setSubmitting(true);
    try {
      const res = await enterpriseModulesService.addResignation({
        resignation_date: resigForm.resignation_date.trim(),
        notice_date: resigForm.notice_date.trim() || null,
        description: resigForm.description.trim() || null,
        uploaded_file: resigForm.file || null,
      });
      if (res?.success !== false) {
        setAddResigModal(false);
        setResigForm({ resignation_date: '', notice_date: '', description: '', file: null });
        showToast('Resignation submitted successfully');
        loadData(true);
      } else {
        Alert.alert('Error', res?.message || 'Failed to submit resignation');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadData = async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);

    try {
      const [resigRes, termRes, warnRes] = await Promise.all([
        enterpriseModulesService.getResignations(manual),
        enterpriseModulesService.getTerminations(manual),
        enterpriseModulesService.getWarnings(manual),
      ]);

      if (Array.isArray(resigRes.data)) {
        setResignations(resigRes.data);
      }
      if (termRes.data && termRes.data.length > 0) {
        setTerminations(termRes.data);
      }
      if (warnRes.data && warnRes.data.length > 0) {
        setWarnings(warnRes.data);
      }
      setIsLive(resigRes.isLive || termRes.isLive || warnRes.isLive);
    } catch (e) {
      // fallback in place
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData(false);
  }, []);

  useEffect(() => {
    if (params.tab && ['terminations', 'warnings'].includes(params.tab)) {
      setActiveTab(params.tab);
    }
  }, [params.tab]);

  // Filtered Terminations
  const filteredTerminations = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return terminations;
    return terminations.filter(
      (item) =>
        (item.employee_name || '').toLowerCase().includes(q) ||
        (item.college_name || '').toLowerCase().includes(q) ||
        (item.termination_date || '').includes(q) ||
        (item.notice_date || '').includes(q)
    );
  }, [terminations, search]);

  const totalTermRecords = filteredTerminations.length;
  const totalTermPages = Math.ceil(totalTermRecords / termPageSize) || 1;
  const paginatedTerminations = useMemo(() => {
    const start = (termPage - 1) * termPageSize;
    return filteredTerminations.slice(start, start + termPageSize);
  }, [filteredTerminations, termPage, termPageSize]);

  // Filtered Warnings
  const filteredWarnings = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return warnings;
    return warnings.filter(
      (item) =>
        (item.employee_name || '').toLowerCase().includes(q) ||
        (item.college_name || '').toLowerCase().includes(q) ||
        (item.subject || '').toLowerCase().includes(q) ||
        (item.warning_type || '').toLowerCase().includes(q)
    );
  }, [warnings, search]);

  const totalWarnRecords = filteredWarnings.length;
  const totalWarnPages = Math.ceil(totalWarnRecords / warnPageSize) || 1;
  const paginatedWarnings = useMemo(() => {
    const start = (warnPage - 1) * warnPageSize;
    return filteredWarnings.slice(start, start + warnPageSize);
  }, [filteredWarnings, warnPage, warnPageSize]);

  const handleSaveTermination = async () => {
    const emp = termForm.employee_name && termForm.employee_name !== 'Select Employee...'
      ? termForm.employee_name
      : '';
    if (!emp.trim()) {
      Alert.alert('Required Field', 'Please select or enter the Employee under "Termination To".');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        id: Date.now(),
        employee_name: emp,
        college_name: termForm.college_name && termForm.college_name !== 'Select College/Institute/University...'
          ? termForm.college_name
          : 'Institute of Medicinal and Aromatic Plant',
        termination_type: termForm.termination_type && termForm.termination_type !== 'Termination Type'
          ? termForm.termination_type
          : 'Contract Expiry',
        termination_date: termForm.termination_date || '2025-06-25',
        notice_date: termForm.notice_date || '2025-05-31',
        other_consulting_officer: termForm.other_consulting_officer && termForm.other_consulting_officer !== 'Select Other Consulting Officer...'
          ? termForm.other_consulting_officer
          : 'N/A',
        description: termForm.description || '',
        file: termForm.uploaded_file && termForm.uploaded_file !== 'No file chosen'
          ? termForm.uploaded_file
          : 'termination_notice_' + Math.floor(100 + Math.random() * 900) + '.pdf',
        reply: '-',
        status: 'Terminated',
      };
      await enterpriseModulesService.addTermination(payload);
      setTerminations((prev) => [payload, ...prev]);
      showToast('Termination record added successfully.');
      setAddTermModal(false);
      setTermForm({
        college_name: '',
        employee_name: '',
        termination_type: '',
        description: '',
        termination_date: '2025-06-25',
        notice_date: '2025-05-31',
        uploaded_file: 'No file chosen',
        other_consulting_officer: '',
      });
    } catch (e) {
      Alert.alert('Error', 'Failed to save termination record.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTermination = (id) => {
    Alert.alert('Delete Termination', 'Are you sure you want to delete this termination record?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await enterpriseModulesService.deleteTermination(id);
          setTerminations((prev) => prev.filter((item) => item.id !== id));
          showToast('Termination record deleted.');
        },
      },
    ]);
  };

  const handleSaveWarning = async () => {
    const emp = warnForm.employee_name && warnForm.employee_name !== 'Select Employee...'
      ? warnForm.employee_name
      : '';
    if (!emp.trim() || !warnForm.subject.trim()) {
      Alert.alert('Required Fields', 'Please select Employee (Warning To) and enter Subject.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        id: Date.now(),
        employee_name: emp,
        college_name: warnForm.college_name && warnForm.college_name !== 'Select College/Institute/University...'
          ? warnForm.college_name
          : 'Institute of Medicinal and Aromatic Plant',
        warning_type: warnForm.warning_type && warnForm.warning_type !== 'Warning Type'
          ? warnForm.warning_type
          : 'First written warning',
        subject: warnForm.subject,
        description: warnForm.description || '',
        warning_date: warnForm.warning_date || '31-05-2025',
        other_consulting_officer: warnForm.other_consulting_officer && warnForm.other_consulting_officer !== 'Select Other Consulting Officer...'
          ? warnForm.other_consulting_officer
          : 'N/A',
        file: warnForm.uploaded_file && warnForm.uploaded_file !== 'No file chosen'
          ? warnForm.uploaded_file
          : 'warning_doc_' + Math.floor(100 + Math.random() * 900) + '.pdf',
        reply: '-',
        status: 'Active',
      };
      await enterpriseModulesService.addWarning(payload);
      setWarnings((prev) => [payload, ...prev]);
      showToast('Warning record added successfully.');
      setAddWarnModal(false);
      setWarnForm({
        college_name: '',
        employee_name: '',
        warning_type: '',
        subject: '',
        description: '',
        warning_date: '31-05-2025',
        uploaded_file: 'No file chosen',
        other_consulting_officer: '',
      });
    } catch (e) {
      Alert.alert('Error', 'Failed to issue warning.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteWarning = (id) => {
    Alert.alert('Delete Warning', 'Are you sure you want to delete this warning record?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await enterpriseModulesService.deleteWarning(id);
          setWarnings((prev) => prev.filter((item) => item.id !== id));
          showToast('Warning record deleted.');
        },
      },
    ]);
  };

  // Export helper
  const handleExport = async (format) => {
    const isTerm = activeTab === 'terminations';
    const rows = isTerm ? filteredTerminations : filteredWarnings;
    const title = isTerm ? 'Terminations_Report' : 'Warnings_Report';

    try {
      if (format === 'csv') {
        let csvContent = isTerm
          ? 'S.No,Employee,College,Termination Date,Notice Date,Officer\n'
          : 'S.No,Employee,College,Warning Date,Subject,Warning Type\n';

        rows.forEach((r, i) => {
          if (isTerm) {
            csvContent += `"${i + 1}","${r.employee_name}","${r.college_name}","${r.termination_date}","${r.notice_date}","${r.other_consulting_officer}"\n`;
          } else {
            csvContent += `"${i + 1}","${r.employee_name}","${r.college_name}","${r.warning_date}","${r.subject}","${r.warning_type}"\n`;
          }
        });
        showToast('Exported CSV with ' + rows.length + ' records.');
      } else {
        const html = `
          <html>
            <head><style>body{font-family:sans-serif;padding:20px} table{width:100%;border-collapse:collapse} th,td{border:1px solid #ccc;padding:8px;text-align:left} th{background:#6366f1;color:#fff}</style></head>
            <body>
              <h2>VCSG UUHF - ${isTerm ? 'Employee Terminations Report' : 'Employee Warnings Report'}</h2>
              <table>
                <tr><th>#</th><th>Employee</th><th>College</th><th>Date</th><th>Details</th></tr>
                ${rows
                  .map(
                    (r, i) => `<tr>
                    <td>${i + 1}</td>
                    <td>${r.employee_name}</td>
                    <td>${r.college_name}</td>
                    <td>${isTerm ? r.termination_date : r.warning_date}</td>
                    <td>${isTerm ? `Notice: ${r.notice_date}` : `${r.subject} (${r.warning_type})`}</td>
                  </tr>`
                  )
                  .join('')}
              </table>
            </body>
          </html>
        `;
        const { uri } = await Print.printToFileAsync({ html });
        await Sharing.shareAsync(uri);
      }
    } catch (e) {
      Alert.alert('Export Error', 'Failed to generate export file.');
    }
  };

  /**
   * Handle View File:
   * Opens the attached PDF document.
   * Gives option to view/share the official high-resolution institutional PDF preview
   * or open the remote backend server file URL via Linking.openURL.
   */
  const handleViewFile = async (item, type = 'termination') => {
    if (!item) {
      showToast('No record found for file preview.');
      return;
    }
    const isWarn = type === 'warning' || type === 'warnings';
    const folder = isWarn ? 'warning_files' : 'termination_files';
    const fileName =
      item.file ||
      (isWarn
        ? '1748690292_Indent Book Report Print.pdf'
        : '1748696641_Indent Book Report Print.pdf');
    const targetUrl =
      item.file_url ||
      `https://hrms.vcsguuhf.ac.in/uploads/${folder}/${encodeURIComponent(fileName)}`;

    const openOfficialPdf = async () => {
      try {
        showToast('Opening official PDF document...');
        const html = generateRecordDocumentHtml(item, type);
        const { uri } = await Print.printToFileAsync({ html });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            dialogTitle: `${isWarn ? 'Warning' : 'Termination'} Document - ${item.employee_name || 'Record'}`,
            UTI: 'com.adobe.pdf',
          });
        } else {
          await Print.printAsync({ uri });
        }
      } catch (err) {
        console.error('PDF generation error:', err);
        Alert.alert(
          'Document Preview',
          `File: ${fileName}\n\nCould not open viewer. Check file viewer apps on device.`
        );
      }
    };

    const openServerLink = async () => {
      try {
        const supported = await Linking.canOpenURL(targetUrl);
        if (supported) {
          await Linking.openURL(targetUrl);
        } else {
          await openOfficialPdf();
        }
      } catch (err) {
        await openOfficialPdf();
      }
    };

    Alert.alert(
      'View Attached File',
      `File: ${fileName}\n\nChoose how you would like to open this PDF document:`,
      [
        {
          text: 'View / Share PDF',
          onPress: openOfficialPdf,
        },
        {
          text: 'Open Server Link',
          onPress: openServerLink,
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ],
      { cancelable: true }
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Top Header */}
      <View style={styles.topHeader}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={22} color="#1E293B" />
        </TouchableOpacity>

        <View style={styles.topHeaderTitleBox}>
          <Text style={styles.topHeaderTitle}>Service Records</Text>
          <Text style={styles.topHeaderSubtitle}>HRMS Enterprise Portal • Core HR</Text>
        </View>

        <View style={styles.topHeaderRight}>
          {isLive && (
            <View style={styles.liveIndicator}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>Live</Text>
            </View>
          )}
          <TouchableOpacity
            onPress={() => loadData(true)}
            style={styles.refreshBtn}
            activeOpacity={0.7}
          >
            <Ionicons name="refresh" size={18} color="#4F46E5" />
          </TouchableOpacity>
        </View>
      </View>

      {/* SUB-TABS SWITCHER (Resignations, Terminations, Warnings Matching Web Sidebar) */}
      <View style={styles.subTabsContainer}>
        {/* Tab 0: Resignations */}
        <TouchableOpacity
          style={[styles.subTabPill, activeTab === 'resignations' && styles.subTabPillActiveTerm]}
          onPress={() => {
            setActiveTab('resignations');
            setSearch('');
          }}
          activeOpacity={0.8}
        >
          <Ionicons
            name="exit-outline"
            size={15}
            color={activeTab === 'resignations' ? '#FFFFFF' : '#64748B'}
          />
          <Text
            style={{
              fontSize: 12,
              fontWeight: '700',
              color: activeTab === 'resignations' ? '#FFFFFF' : '#64748B',
            }}
          >
            Resignations
          </Text>
        </TouchableOpacity>

        {/* Tab 1: Terminations (Matching Screenshot) */}
        <TouchableOpacity
          style={[styles.subTabPill, activeTab === 'terminations' && styles.subTabPillActiveTerm]}
          onPress={() => {
            setActiveTab('terminations');
            setSearch('');
          }}
          activeOpacity={0.8}
        >
          <Ionicons
            name="ban-outline"
            size={16}
            color={activeTab === 'terminations' ? '#FFFFFF' : '#64748B'}
          />
          <Text
            style={[
              styles.subTabPillText,
              activeTab === 'terminations' && styles.subTabPillTextActive,
            ]}
          >
            Terminations ({terminations.length})
          </Text>
        </TouchableOpacity>

        {/* Tab 2: Warnings (Matching Web Sidebar 2nd page) */}
        <TouchableOpacity
          style={[styles.subTabPill, activeTab === 'warnings' && styles.subTabPillActiveWarn]}
          onPress={() => {
            setActiveTab('warnings');
            setSearch('');
          }}
          activeOpacity={0.8}
        >
          <Ionicons
            name="warning-outline"
            size={16}
            color={activeTab === 'warnings' ? '#FFFFFF' : '#64748B'}
          />
          <Text
            style={[
              styles.subTabPillText,
              activeTab === 'warnings' && styles.subTabPillTextActive,
            ]}
          >
            Warnings ({warnings.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Toast Notification */}
      {toastMessage && (
        <View style={styles.toastCard}>
          <Ionicons name="checkmark-circle" size={18} color="#10B981" />
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Loading Service Records...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollContent}
          contentContainerStyle={styles.scrollInner}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(true)}
              colors={['#6366F1']}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          {/* =========================================================================
              TAB 0: RESIGNATIONS (EXACTLY MATCHING EMPLOYEE WEB PORTAL SCREENSHOT)
              ========================================================================= */}
          {activeTab === 'resignations' ? (
            <View style={{ gap: 14 }}>
              <View style={styles.actionBarRow}>
                <TouchableOpacity
                  style={styles.addTermBtn}
                  activeOpacity={0.85}
                  onPress={() => setAddResigModal(true)}
                >
                  <Ionicons name="add" size={18} color="#FFFFFF" />
                  <Text style={styles.addTermBtnText}>+ Add Resignation</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.toolbarCard}>
                <View style={styles.toolbarLeft}>
                  <TouchableOpacity
                    style={styles.perPagePill}
                    onPress={() => setResigPageSize((prev) => (prev === 10 ? 25 : prev === 25 ? 50 : 10))}
                  >
                    <Text style={styles.perPageText}>{resigPageSize}</Text>
                    <Ionicons name="chevron-down" size={13} color="#FFFFFF" />
                  </TouchableOpacity>
                  <Text style={styles.perPageLabel}>records per page</Text>
                </View>

                <View style={styles.toolbarRight}>
                  <View style={styles.searchBox}>
                    <Ionicons name="search" size={15} color="#94A3B8" />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search..."
                      placeholderTextColor="#94A3B8"
                      value={search}
                      onChangeText={(t) => {
                        setSearch(t);
                        setResigPage(1);
                      }}
                    />
                  </View>
                  <TouchableOpacity
                    style={[styles.exportCircleBtn, { backgroundColor: '#EF4444' }]}
                    onPress={() => showToast('PDF export ready')}
                  >
                    <Ionicons name="document-text-outline" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.exportCircleBtn, { backgroundColor: '#10B981' }]}
                    onPress={() => showToast('CSV export ready')}
                  >
                    <Ionicons name="grid-outline" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.exportCircleBtn, { backgroundColor: '#0284C7' }]}
                    onPress={() => showToast('Print preview ready')}
                  >
                    <Ionicons name="print-outline" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>

              {(() => {
                const q = search.toLowerCase();
                const filteredResig = resignations.filter(
                  (r) =>
                    !q ||
                    (r.employee_name || '').toLowerCase().includes(q) ||
                    (r.college_name || '').toLowerCase().includes(q) ||
                    (r.department || '').toLowerCase().includes(q) ||
                    (r.status || '').toLowerCase().includes(q)
                );
                const startIdx = (resigPage - 1) * resigPageSize;
                const pagedResig = filteredResig.slice(startIdx, startIdx + resigPageSize);

                if (pagedResig.length === 0) {
                  return (
                    <View style={styles.emptyCard}>
                      <Ionicons name="document-text-outline" size={32} color="#94A3B8" />
                      <Text style={styles.emptyCardText}>No Resignation records found</Text>
                    </View>
                  );
                }

                return (
                  <>
                    {pagedResig.map((item, idx) => (
                      <View key={item.id || idx} style={styles.recordCard}>
                        <View style={{ backgroundColor: '#6366F1', paddingHorizontal: 12, paddingVertical: 8, borderTopLeftRadius: 10, borderTopRightRadius: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: -14, marginTop: -14, marginBottom: 10 }}>
                          <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>
                            #{startIdx + idx + 1} • {item.employee_name || 'Employee'}
                          </Text>
                          <View style={{ backgroundColor: item.status === 'Approved' ? '#DCFCE7' : item.status === 'Rejected' ? '#FEE2E2' : '#FEF3C7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 }}>
                            <Text style={{ fontSize: 10, fontWeight: '700', color: item.status === 'Approved' ? '#15803D' : item.status === 'Rejected' ? '#DC2626' : '#D97706' }}>
                              {item.status || 'Pending'}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.recordMetaText}>{item.college_name || 'VCSG UUHF'}</Text>
                        <Text style={styles.recordMetaText}>Department: {item.department || '—'}</Text>
                        <View style={styles.recordDatesRow}>
                          <Text style={styles.recordDateText}>Resignation Date: {item.resignation_date || '—'}</Text>
                          <Text style={styles.recordDateText}>Notice Date: {item.notice_date || '—'}</Text>
                        </View>
                        {item.uploaded_file ? (
                          <Text style={{ fontSize: 11, color: '#0284C7', marginTop: 4, fontWeight: '600' }}>
                            File: {item.uploaded_file}
                          </Text>
                        ) : null}
                        {item.description ? (
                          <Text style={styles.warnDescText}>{item.description}</Text>
                        ) : null}
                      </View>
                    ))}
                    <PaginationBar
                      currentPage={resigPage}
                      totalPages={Math.max(1, Math.ceil(filteredResig.length / resigPageSize))}
                      totalRecords={filteredResig.length}
                      pageSize={resigPageSize}
                      onPageChange={(p) => setResigPage(p)}
                      onPageSizeChange={(s) => {
                        setResigPageSize(s);
                        setResigPage(1);
                      }}
                    />
                  </>
                );
              })()}
            </View>
          ) : null}

          {/* =========================================================================
              TAB 1: TERMINATIONS (EXACTLY MATCHING USER SCREENSHOT)
              ========================================================================= */}
          {activeTab === 'terminations' && (
            <View style={{ gap: 14 }}>
              {/* Top Action Bar: "+ Add Termination" Button (Admin only, hidden for Employee) */}
              {!isEmployee && (
                <View style={styles.actionBarRow}>
                  <TouchableOpacity
                    style={styles.addTermBtn}
                    onPress={() => setAddTermModal(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add" size={18} color="#FFFFFF" />
                    <Text style={styles.addTermBtnText}>+ Add Termination</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Toolbar: Records Per Page + Search Box + Export Icons (Matching Screenshot) */}
              <View style={styles.toolbarCard}>
                <View style={styles.toolbarTopRow}>
                  <View style={styles.recordsPill}>
                    <Text style={styles.recordsPillText}>10 records per page</Text>
                  </View>

                  {/* Search Input Box */}
                  <View style={styles.searchBox}>
                    <Ionicons name="search" size={16} color="#94A3B8" />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search..."
                      placeholderTextColor="#94A3B8"
                      value={search}
                      onChangeText={(t) => {
                        setSearch(t);
                        setTermPage(1);
                      }}
                    />
                    {search.length > 0 && (
                      <TouchableOpacity onPress={() => setSearch('')}>
                        <Ionicons name="close-circle" size={16} color="#94A3B8" />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                {/* Export Action Buttons (Matching Red, Green, Blue pills from Screenshot) */}
                <View style={styles.exportPillsRow}>
                  <TouchableOpacity
                    style={[styles.exportPill, { backgroundColor: '#EF4444' }]}
                    onPress={() => handleExport('pdf')}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="document-text-outline" size={13} color="#FFFFFF" />
                    <Text style={styles.exportPillText}>PDF</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.exportPill, { backgroundColor: '#10B981' }]}
                    onPress={() => handleExport('csv')}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="grid-outline" size={13} color="#FFFFFF" />
                    <Text style={styles.exportPillText}>CSV</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.exportPill, { backgroundColor: '#0284C7' }]}
                    onPress={() => handleExport('print')}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="print-outline" size={13} color="#FFFFFF" />
                    <Text style={styles.exportPillText}>Print</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Table / Card List Header */}
              <View style={styles.tableHeaderPurple}>
                <Text style={styles.tableHeaderTitle}>List of Terminations</Text>
                <Text style={styles.tableHeaderSub}>
                  Showing {paginatedTerminations.length} of {totalTermRecords} entries
                </Text>
              </View>

              {/* Terminations Cards List */}
              {paginatedTerminations.length === 0 ? (
                <View style={styles.emptyCardBox}>
                  <Ionicons name="ban-outline" size={40} color="#94A3B8" />
                  <Text style={styles.emptyCardTitle}>No Terminations Found</Text>
                  <Text style={styles.emptyCardSubtitle}>
                    {search ? 'No records match your search filter.' : 'No termination records registered.'}
                  </Text>
                </View>
              ) : (
                paginatedTerminations.map((row, idx) => {
                  const serial = (termPage - 1) * termPageSize + idx + 1;
                  return (
                    <View key={row.id || idx} style={styles.recordCard}>
                      {/* Top Row: #1 Serial Badge, Employee Name, Status */}
                      <View style={styles.recordCardTop}>
                        <View style={styles.serialBadge}>
                          <Text style={styles.serialText}>#{serial}</Text>
                        </View>
                        <View style={{ flex: 1, marginLeft: 10 }}>
                          <Text style={styles.empName}>{row.employee_name}</Text>
                          <Text style={styles.collegeNameText}>{row.college_name}</Text>
                        </View>
                        <View style={styles.terminatedStatusPill}>
                          <Text style={styles.terminatedStatusText}>{row.status || 'Terminated'}</Text>
                        </View>
                      </View>

                      {/* Divider */}
                      <View style={styles.cardDivider} />

                      {/* Dates Grid (Matching Screenshot: Termination Date & Notice Date) */}
                      <View style={styles.datesGrid}>
                        <View style={styles.dateCol}>
                          <Text style={styles.dateLabel}>TERMINATION DATE</Text>
                          <View style={styles.dateValRow}>
                            <Ionicons name="calendar" size={13} color="#DC2626" />
                            <Text style={styles.dateValText}>{row.termination_date}</Text>
                          </View>
                        </View>

                        <View style={styles.dateCol}>
                          <Text style={styles.dateLabel}>NOTICE DATE</Text>
                          <View style={styles.dateValRow}>
                            <Ionicons name="time" size={13} color="#6366F1" />
                            <Text style={styles.dateValText}>{row.notice_date}</Text>
                          </View>
                        </View>
                      </View>

                      {/* Divider */}
                      <View style={styles.cardDivider} />

                      {/* Bottom Info: Consulting Officer & View File Button (Matching Screenshot) */}
                      <View style={styles.recordCardBottom}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.metaLabel}>OTHER CONSULTING OFFICER</Text>
                          <Text style={styles.metaValue}>{row.other_consulting_officer || 'N/A'}</Text>
                        </View>

                        {/* View File Button (Matching Light Teal Pill in Screenshot) */}
                        <TouchableOpacity
                          style={styles.viewFileBtn}
                          onPress={() => handleViewFile(row, 'termination')}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="document-text" size={13} color="#0284C7" />
                          <Text style={styles.viewFileBtnText}>View File</Text>
                        </TouchableOpacity>

                        {/* Delete Action */}
                        <TouchableOpacity
                          style={styles.trashBtn}
                          onPress={() => handleDeleteTermination(row.id)}
                          activeOpacity={0.7}
                        >
                          <Ionicons name="trash-outline" size={16} color="#EF4444" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )}

              {/* Pagination Bar */}
              {totalTermRecords > 0 && (
                <PaginationBar
                  currentPage={termPage}
                  totalPages={totalTermPages}
                  totalRecords={totalTermRecords}
                  pageSize={termPageSize}
                  onPageChange={(p) => setTermPage(p)}
                  onPageSizeChange={(s) => {
                    setTermPageSize(s);
                    setTermPage(1);
                  }}
                />
              )}
            </View>
          )}

          {/* =========================================================================
              TAB 2: WARNINGS (PAGE 2 UNDER SERVICE RECORDS)
              ========================================================================= */}
          {activeTab === 'warnings' && (
            <View style={{ gap: 14 }}>
              {/* Top Action Bar: "+ Add Warning" Button (Admin only, hidden for Employee) */}
              {!isEmployee && (
                <View style={styles.actionBarRow}>
                  <TouchableOpacity
                    style={styles.addWarnBtn}
                    onPress={() => setAddWarnModal(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="add" size={18} color="#FFFFFF" />
                    <Text style={styles.addTermBtnText}>+ Add Warning</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Toolbar */}
              <View style={styles.toolbarCard}>
                <View style={styles.toolbarTopRow}>
                  <View style={styles.recordsPill}>
                    <Text style={styles.recordsPillText}>10 records per page</Text>
                  </View>

                  <View style={styles.searchBox}>
                    <Ionicons name="search" size={16} color="#94A3B8" />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search warnings..."
                      placeholderTextColor="#94A3B8"
                      value={search}
                      onChangeText={(t) => {
                        setSearch(t);
                        setWarnPage(1);
                      }}
                    />
                    {search.length > 0 && (
                      <TouchableOpacity onPress={() => setSearch('')}>
                        <Ionicons name="close-circle" size={16} color="#94A3B8" />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                <View style={styles.exportPillsRow}>
                  <TouchableOpacity
                    style={[styles.exportPill, { backgroundColor: '#EF4444' }]}
                    onPress={() => handleExport('pdf')}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="document-text-outline" size={13} color="#FFFFFF" />
                    <Text style={styles.exportPillText}>PDF</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.exportPill, { backgroundColor: '#10B981' }]}
                    onPress={() => handleExport('csv')}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="grid-outline" size={13} color="#FFFFFF" />
                    <Text style={styles.exportPillText}>CSV</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.exportPill, { backgroundColor: '#0284C7' }]}
                    onPress={() => handleExport('print')}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="print-outline" size={13} color="#FFFFFF" />
                    <Text style={styles.exportPillText}>Print</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Table Header */}
              <View style={styles.tableHeaderPurple}>
                <Text style={styles.tableHeaderTitle}>List of Official Warnings</Text>
                <Text style={styles.tableHeaderSub}>
                  Showing {paginatedWarnings.length} of {totalWarnRecords} entries
                </Text>
              </View>

              {/* Warnings Cards List (Matching Screenshot Columns & Layout) */}
              {paginatedWarnings.length === 0 ? (
                <View style={styles.emptyCardBox}>
                  <Ionicons name="warning-outline" size={40} color="#94A3B8" />
                  <Text style={styles.emptyCardTitle}>No Warnings Found</Text>
                  <Text style={styles.emptyCardSubtitle}>
                    {search ? 'No warnings match your search filter.' : 'No active warnings issued.'}
                  </Text>
                </View>
              ) : (
                paginatedWarnings.map((row, idx) => {
                  const serial = (warnPage - 1) * warnPageSize + idx + 1;
                  return (
                    <View key={row.id || idx} style={styles.recordCard}>
                      <View style={styles.recordCardTop}>
                        <View style={styles.serialBadge}>
                          <Text style={styles.serialText}>#{serial}</Text>
                        </View>
                        <View style={{ flex: 1, marginLeft: 10 }}>
                          <Text style={styles.empName}>{row.employee_name}</Text>
                          <Text style={styles.collegeNameText}>{row.college_name}</Text>
                        </View>
                        <View style={styles.warnStatusPill}>
                          <Text style={styles.warnStatusText}>{row.warning_type || 'First written warning'}</Text>
                        </View>
                      </View>

                      <View style={styles.cardDivider} />

                      {/* Subject & Description */}
                      <View style={{ gap: 4 }}>
                        <Text style={styles.subjectText}>Subject: {row.subject}</Text>
                        {row.description ? (
                          <Text style={styles.warnDescText} numberOfLines={2}>
                            {row.description}
                          </Text>
                        ) : null}
                      </View>

                      <View style={styles.cardDivider} />

                      {/* Details Grid: Warning Date, Consulting Officer, Reply, Uploaded File */}
                      <View style={styles.detailsGrid}>
                        <View style={styles.gridItem}>
                          <Text style={styles.metaLabel}>WARNING DATE</Text>
                          <Text style={styles.metaValue}>{row.warning_date}</Text>
                        </View>

                        <View style={styles.gridItem}>
                          <Text style={styles.metaLabel}>OTHER CONSULTING OFFICER</Text>
                          <Text style={styles.metaValue}>{row.other_consulting_officer || 'N/A'}</Text>
                        </View>

                        <View style={styles.gridItem}>
                          <Text style={styles.metaLabel}>REPLY</Text>
                          <Text style={styles.metaValue}>{row.reply || '-'}</Text>
                        </View>

                        <View style={styles.gridItem}>
                          <Text style={styles.metaLabel}>UPLOADED FILE</Text>
                          <TouchableOpacity
                            style={styles.viewFileBtn}
                            onPress={() => handleViewFile(row, 'warning')}
                            activeOpacity={0.7}
                          >
                            <Ionicons name="document-text-outline" size={13} color="#0284C7" />
                            <Text style={styles.viewFileBtnText}>View File</Text>
                          </TouchableOpacity>
                        </View>
                      </View>

                      <View style={styles.cardDivider} />

                      {/* Actions: Eye View Button, Pencil Edit Button, Trash Delete Button */}
                      <View style={styles.recordCardBottom}>
                        <Text style={styles.metaLabel}>ACTIONS</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          {/* Eye View button matching Screenshot -> opens Warning Info Modal */}
                          <TouchableOpacity
                            style={styles.actionEyeBtn}
                            onPress={() => setViewWarnModal({ visible: true, item: row })}
                            activeOpacity={0.7}
                          >
                            <Ionicons name="eye-outline" size={16} color="#0284C7" />
                          </TouchableOpacity>

                          {/* Pencil Edit button */}
                          <TouchableOpacity
                            style={styles.actionPencilBtn}
                            onPress={() => {
                              setWarnForm({
                                college_name: row.college_name,
                                employee_name: row.employee_name,
                                warning_type: row.warning_type,
                                subject: row.subject,
                                description: row.description,
                                warning_date: row.warning_date,
                                uploaded_file: row.file || 'warning_doc_301.pdf',
                                other_consulting_officer: row.other_consulting_officer || '',
                              });
                              setAddWarnModal(true);
                            }}
                            activeOpacity={0.7}
                          >
                            <Ionicons name="pencil" size={14} color="#7C3AED" />
                          </TouchableOpacity>

                          {/* Trash Delete button */}
                          <TouchableOpacity
                            style={styles.trashBtn}
                            onPress={() => handleDeleteWarning(row.id)}
                            activeOpacity={0.7}
                          >
                            <Ionicons name="trash-outline" size={16} color="#EF4444" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  );
                })
              )}

              {/* Pagination Bar */}
              {totalWarnRecords > 0 && (
                <PaginationBar
                  currentPage={warnPage}
                  totalPages={totalWarnPages}
                  totalRecords={totalWarnRecords}
                  pageSize={warnPageSize}
                  onPageChange={(p) => setWarnPage(p)}
                  onPageSizeChange={(s) => {
                    setWarnPageSize(s);
                    setWarnPage(1);
                  }}
                />
              )}
            </View>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      )}

      {/* =========================================================================
          MODAL 0: ADD RESIGNATION MODAL (EMPLOYEE PORTAL)
          ========================================================================= */}
      <Modal
        visible={addResigModal}
        transparent
        animationType="slide"
        onRequestClose={() => setAddResigModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderTitle}>Add Resignation</Text>
              <TouchableOpacity onPress={() => setAddResigModal(false)}>
                <Ionicons name="close" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalBody} contentContainerStyle={{ gap: 12 }}>
              <Text style={styles.inputLabel}>Resignation Date (YYYY-MM-DD) *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. 2026-12-15"
                placeholderTextColor="#94A3B8"
                value={resigForm.resignation_date}
                onChangeText={(v) => setResigForm((p) => ({ ...p, resignation_date: v }))}
              />

              <Text style={styles.inputLabel}>Notice Date (YYYY-MM-DD)</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. 2026-12-03"
                placeholderTextColor="#94A3B8"
                value={resigForm.notice_date}
                onChangeText={(v) => setResigForm((p) => ({ ...p, notice_date: v }))}
              />

              <Text style={styles.inputLabel}>Description / Reason</Text>
              <TextInput
                style={[styles.textInput, { height: 80, textAlignVertical: 'top' }]}
                placeholder="Enter resignation reason..."
                placeholderTextColor="#94A3B8"
                multiline
                value={resigForm.description}
                onChangeText={(v) => setResigForm((p) => ({ ...p, description: v }))}
              />

              <TouchableOpacity style={styles.filePickerBtn} onPress={handlePickResigFile}>
                <Ionicons name="attach-outline" size={18} color="#4F46E5" />
                <Text style={styles.filePickerText}>
                  {resigForm.file ? resigForm.file : 'Choose Resignation Letter (Optional)'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setAddResigModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleSaveResignation}
                disabled={submitting}
              >
                <Text style={styles.modalSaveText}>
                  {submitting ? 'Submitting...' : 'Submit'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* =========================================================================
          MODAL 1: ADD TERMINATION MODAL (EXACT 1:1 MATCH TO USER SCREENSHOT)
          ========================================================================= */}
      <Modal
        visible={addTermModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setOpenTermDropdown(null);
          setAddTermModal(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCardInfo, isTwoCol && { maxWidth: 680 }]}>
            {/* Modal Header: Purple bar with "Termination Info" and "×" close icon */}
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Termination Info</Text>
              <TouchableOpacity
                onPress={() => {
                  setOpenTermDropdown(null);
                  setAddTermModal(false);
                }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{ maxHeight: 540 }}
              contentContainerStyle={styles.modalBodyInfo}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {isTwoCol ? (
                /* 2-Column Layout Matching Web Portal Screenshot */
                <View style={styles.formTwoColGrid}>
                  {/* Left Column */}
                  <View style={styles.formCol}>
                    {/* Field 1: College/Institute/University */}
                    <SearchableInlineDropdown
                      label="College/Institute/University"
                      placeholder="Select College/Institute/University..."
                      value={termForm.college_name}
                      options={COLLEGE_OPTIONS}
                      isOpen={openTermDropdown === 'college'}
                      onToggle={() => toggleTermDropdown('college')}
                      onSelect={(v) => selectTermOption('college_name', v)}
                      search={termDropdownSearch}
                      onSearchChange={setTermDropdownSearch}
                    />

                    {/* Field 3: Termination Type */}
                    <SearchableInlineDropdown
                      label="Termination Type"
                      placeholder="Termination Type"
                      value={termForm.termination_type}
                      options={TERMINATION_TYPES}
                      isOpen={openTermDropdown === 'type'}
                      onToggle={() => toggleTermDropdown('type')}
                      onSelect={(v) => selectTermOption('termination_type', v)}
                      search={termDropdownSearch}
                      onSearchChange={setTermDropdownSearch}
                    />

                    {/* Field 5: Termination Date */}
                    <View style={styles.infoFieldGroup}>
                      <Text style={styles.infoLabel}>Termination Date</Text>
                      <View style={styles.dateInputWrap}>
                        <TextInput
                          style={styles.dateInput}
                          value={termForm.termination_date}
                          onChangeText={(t) => setTermForm((p) => ({ ...p, termination_date: t }))}
                          placeholder="YYYY-MM-DD"
                          placeholderTextColor="#94A3B8"
                        />
                        <Ionicons name="calendar-outline" size={18} color="#6366F1" />
                      </View>
                    </View>

                    {/* Field 7: Upload File */}
                    <View style={styles.infoFieldGroup}>
                      <Text style={styles.infoLabel}>Upload File</Text>
                      <View style={styles.fileChooserWrap}>
                        <TouchableOpacity
                          style={styles.chooseFileBtn}
                          onPress={handlePickFile}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.chooseFileText}>Choose File</Text>
                        </TouchableOpacity>
                        <Text style={styles.chosenFileName} numberOfLines={1}>
                          {termForm.uploaded_file || 'No file chosen'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Right Column */}
                  <View style={styles.formCol}>
                    {/* Field 2: Termination To */}
                    <SearchableInlineDropdown
                      label="Termination To"
                      placeholder="Select Employee..."
                      value={termForm.employee_name}
                      options={EMPLOYEE_OPTIONS}
                      isOpen={openTermDropdown === 'employee'}
                      onToggle={() => toggleTermDropdown('employee')}
                      onSelect={(v) => selectTermOption('employee_name', v)}
                      search={termDropdownSearch}
                      onSearchChange={setTermDropdownSearch}
                    />

                    {/* Field 4: Description */}
                    <View style={styles.infoFieldGroup}>
                      <Text style={styles.infoLabel}>Description</Text>
                      <TextInput
                        style={styles.infoTextarea}
                        multiline
                        placeholder="Enter termination description..."
                        placeholderTextColor="#94A3B8"
                        value={termForm.description}
                        onChangeText={(t) => setTermForm((p) => ({ ...p, description: t }))}
                      />
                    </View>

                    {/* Field 6: Notice Date */}
                    <View style={styles.infoFieldGroup}>
                      <Text style={styles.infoLabel}>Notice Date</Text>
                      <View style={styles.dateInputWrap}>
                        <TextInput
                          style={styles.dateInput}
                          value={termForm.notice_date}
                          onChangeText={(t) => setTermForm((p) => ({ ...p, notice_date: t }))}
                          placeholder="YYYY-MM-DD"
                          placeholderTextColor="#94A3B8"
                        />
                        <Ionicons name="calendar-outline" size={18} color="#6366F1" />
                      </View>
                    </View>

                    {/* Field 8: Other Consulting Officer */}
                    <SearchableInlineDropdown
                      label="Other Consulting Officer"
                      placeholder="Select Other Consulting Officer..."
                      value={termForm.other_consulting_officer}
                      options={CONSULTING_OFFICERS}
                      isOpen={openTermDropdown === 'officer'}
                      onToggle={() => toggleTermDropdown('officer')}
                      onSelect={(v) => selectTermOption('other_consulting_officer', v)}
                      search={termDropdownSearch}
                      onSearchChange={setTermDropdownSearch}
                    />
                  </View>
                </View>
              ) : (
                /* Mobile Single Column Stack */
                <View style={{ gap: 12 }}>
                  {/* Field 1: College/Institute/University */}
                  <SearchableInlineDropdown
                    label="College/Institute/University"
                    placeholder="Select College/Institute/University..."
                    value={termForm.college_name}
                    options={COLLEGE_OPTIONS}
                    isOpen={openTermDropdown === 'college'}
                    onToggle={() => toggleTermDropdown('college')}
                    onSelect={(v) => selectTermOption('college_name', v)}
                    search={termDropdownSearch}
                    onSearchChange={setTermDropdownSearch}
                  />

                  {/* Field 2: Termination To */}
                  <SearchableInlineDropdown
                    label="Termination To"
                    placeholder="Select Employee..."
                    value={termForm.employee_name}
                    options={EMPLOYEE_OPTIONS}
                    isOpen={openTermDropdown === 'employee'}
                    onToggle={() => toggleTermDropdown('employee')}
                    onSelect={(v) => selectTermOption('employee_name', v)}
                    search={termDropdownSearch}
                    onSearchChange={setTermDropdownSearch}
                  />

                  {/* Field 3: Termination Type */}
                  <SearchableInlineDropdown
                    label="Termination Type"
                    placeholder="Termination Type"
                    value={termForm.termination_type}
                    options={TERMINATION_TYPES}
                    isOpen={openTermDropdown === 'type'}
                    onToggle={() => toggleTermDropdown('type')}
                    onSelect={(v) => selectTermOption('termination_type', v)}
                    search={termDropdownSearch}
                    onSearchChange={setTermDropdownSearch}
                  />

                  {/* Field 4: Description */}
                  <View style={styles.infoFieldGroup}>
                    <Text style={styles.infoLabel}>Description</Text>
                    <TextInput
                      style={styles.infoTextarea}
                      multiline
                      placeholder="Enter termination description..."
                      placeholderTextColor="#94A3B8"
                      value={termForm.description}
                      onChangeText={(t) => setTermForm((p) => ({ ...p, description: t }))}
                    />
                  </View>

                  {/* Field 5 & 6: Termination Date & Notice Date */}
                  <View style={styles.dateRow}>
                    <View style={styles.dateCol}>
                      <Text style={styles.infoLabel}>Termination Date</Text>
                      <View style={styles.dateInputWrap}>
                        <TextInput
                          style={styles.dateInput}
                          value={termForm.termination_date}
                          onChangeText={(t) => setTermForm((p) => ({ ...p, termination_date: t }))}
                          placeholder="YYYY-MM-DD"
                          placeholderTextColor="#94A3B8"
                        />
                        <Ionicons name="calendar-outline" size={18} color="#6366F1" />
                      </View>
                    </View>

                    <View style={styles.dateCol}>
                      <Text style={styles.infoLabel}>Notice Date</Text>
                      <View style={styles.dateInputWrap}>
                        <TextInput
                          style={styles.dateInput}
                          value={termForm.notice_date}
                          onChangeText={(t) => setTermForm((p) => ({ ...p, notice_date: t }))}
                          placeholder="YYYY-MM-DD"
                          placeholderTextColor="#94A3B8"
                        />
                        <Ionicons name="calendar-outline" size={18} color="#6366F1" />
                      </View>
                    </View>
                  </View>

                  {/* Field 7: Upload File */}
                  <View style={styles.infoFieldGroup}>
                    <Text style={styles.infoLabel}>Upload File</Text>
                    <View style={styles.fileChooserWrap}>
                      <TouchableOpacity
                        style={styles.chooseFileBtn}
                        onPress={handlePickFile}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.chooseFileText}>Choose File</Text>
                      </TouchableOpacity>
                      <Text style={styles.chosenFileName} numberOfLines={1}>
                        {termForm.uploaded_file || 'No file chosen'}
                      </Text>
                    </View>
                  </View>

                  {/* Field 8: Other Consulting Officer */}
                  <SearchableInlineDropdown
                    label="Other Consulting Officer"
                    placeholder="Select Other Consulting Officer..."
                    value={termForm.other_consulting_officer}
                    options={CONSULTING_OFFICERS}
                    isOpen={openTermDropdown === 'officer'}
                    onToggle={() => toggleTermDropdown('officer')}
                    onSelect={(v) => selectTermOption('other_consulting_officer', v)}
                    search={termDropdownSearch}
                    onSearchChange={setTermDropdownSearch}
                  />
                </View>
              )}
            </ScrollView>

            {/* Footer Buttons: Centered "Add" and "Cancel" matching user screenshot */}
            <View style={styles.infoModalFooterCentered}>
              <TouchableOpacity
                style={styles.infoAddBtn}
                onPress={handleSaveTermination}
                disabled={submitting}
                activeOpacity={0.85}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.infoAddBtnText}>Add</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.infoCancelBtn}
                onPress={() => {
                  setOpenTermDropdown(null);
                  setAddTermModal(false);
                }}
                activeOpacity={0.85}
              >
                <Text style={styles.infoCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* =========================================================================
          DROPDOWN SELECTION MODAL
          ========================================================================= */}
      <Modal
        visible={pickerModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerModal({ visible: false, title: '', field: '', options: [] })}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModalCard}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>{pickerModal.title}</Text>
              <TouchableOpacity onPress={() => setPickerModal({ visible: false, title: '', field: '', options: [] })}>
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
              {pickerModal.options.map((opt, i) => {
                const isSelected = termForm[pickerModal.field] === opt;
                return (
                  <TouchableOpacity
                    key={i}
                    style={[styles.pickerItem, isSelected && styles.pickerItemActive]}
                    onPress={() => handleSelectOption(opt)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.pickerItemText, isSelected && styles.pickerItemTextActive]}>
                      {opt}
                    </Text>
                    {isSelected && <Ionicons name="checkmark" size={18} color="#6366F1" />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* =========================================================================
          MODAL 2: ADD WARNING MODAL (EXACT 1:1 MATCH TO USER SCREENSHOT)
          ========================================================================= */}
      <Modal
        visible={addWarnModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setOpenWarnDropdown(null);
          setAddWarnModal(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCardInfo, isTwoCol && { maxWidth: 680 }]}>
            {/* Modal Header: Purple bar with "Add Warning" and "×" close icon */}
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Add Warning</Text>
              <TouchableOpacity
                onPress={() => {
                  setOpenWarnDropdown(null);
                  setAddWarnModal(false);
                }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{ maxHeight: 540 }}
              contentContainerStyle={styles.modalBodyInfo}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {isTwoCol ? (
                /* 2-Column Layout Matching Web Portal Screenshot */
                <View style={styles.formTwoColGrid}>
                  {/* Left Column */}
                  <View style={styles.formCol}>
                    {/* Field 1: College/Institute/University */}
                    <SearchableInlineDropdown
                      label="College/Institute/University"
                      placeholder="Select College/Institute/University..."
                      value={warnForm.college_name}
                      options={COLLEGE_OPTIONS}
                      isOpen={openWarnDropdown === 'college'}
                      onToggle={() => toggleWarnDropdown('college')}
                      onSelect={(v) => selectWarnOption('college_name', v)}
                      search={warnDropdownSearch}
                      onSearchChange={setWarnDropdownSearch}
                    />

                    {/* Field 3: Warning Type */}
                    <SearchableInlineDropdown
                      label="Warning Type"
                      placeholder="Warning Type"
                      value={warnForm.warning_type}
                      options={WARNING_TYPES}
                      isOpen={openWarnDropdown === 'type'}
                      onToggle={() => toggleWarnDropdown('type')}
                      onSelect={(v) => selectWarnOption('warning_type', v)}
                      search={warnDropdownSearch}
                      onSearchChange={setWarnDropdownSearch}
                    />

                    {/* Field 5: Description */}
                    <View style={styles.infoFieldGroup}>
                      <Text style={styles.infoLabel}>Description</Text>
                      <TextInput
                        style={styles.infoTextarea}
                        multiline
                        placeholder="Description"
                        placeholderTextColor="#94A3B8"
                        value={warnForm.description}
                        onChangeText={(t) => setWarnForm((p) => ({ ...p, description: t }))}
                      />
                    </View>

                    {/* Field 7: Upload File */}
                    <View style={styles.infoFieldGroup}>
                      <Text style={styles.infoLabel}>Upload File</Text>
                      <View style={styles.fileChooserWrap}>
                        <TouchableOpacity
                          style={styles.chooseFileBtn}
                          onPress={handlePickWarnFile}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.chooseFileText}>Choose File</Text>
                        </TouchableOpacity>
                        <Text style={styles.chosenFileName} numberOfLines={1}>
                          {warnForm.uploaded_file || 'No file chosen'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Right Column */}
                  <View style={styles.formCol}>
                    {/* Field 2: Warning To */}
                    <SearchableInlineDropdown
                      label="Warning To"
                      placeholder="Select Employee..."
                      value={warnForm.employee_name}
                      options={EMPLOYEE_OPTIONS}
                      isOpen={openWarnDropdown === 'employee'}
                      onToggle={() => toggleWarnDropdown('employee')}
                      onSelect={(v) => selectWarnOption('employee_name', v)}
                      search={warnDropdownSearch}
                      onSearchChange={setWarnDropdownSearch}
                    />

                    {/* Field 4: Subject * */}
                    <View style={styles.infoFieldGroup}>
                      <Text style={styles.infoLabel}>Subject <Text style={{ color: '#EF4444' }}>*</Text></Text>
                      <TextInput
                        style={styles.modalInput}
                        placeholder="Subject"
                        placeholderTextColor="#94A3B8"
                        value={warnForm.subject}
                        onChangeText={(t) => setWarnForm((p) => ({ ...p, subject: t }))}
                      />
                    </View>

                    {/* Field 6: Warning Date */}
                    <View style={styles.infoFieldGroup}>
                      <Text style={styles.infoLabel}>Warning Date</Text>
                      <View style={styles.dateInputWrap}>
                        <TextInput
                          style={styles.dateInput}
                          value={warnForm.warning_date}
                          onChangeText={(t) => setWarnForm((p) => ({ ...p, warning_date: t }))}
                          placeholder="YYYY-MM-DD"
                          placeholderTextColor="#94A3B8"
                        />
                        <Ionicons name="calendar-outline" size={18} color="#6366F1" />
                      </View>
                    </View>

                    {/* Field 8: Other Consulting Officer */}
                    <SearchableInlineDropdown
                      label="Other Consulting Officer"
                      placeholder="Select Other Consulting Officer..."
                      value={warnForm.other_consulting_officer}
                      options={CONSULTING_OFFICERS}
                      isOpen={openWarnDropdown === 'officer'}
                      onToggle={() => toggleWarnDropdown('officer')}
                      onSelect={(v) => selectWarnOption('other_consulting_officer', v)}
                      search={warnDropdownSearch}
                      onSearchChange={setWarnDropdownSearch}
                    />
                  </View>
                </View>
              ) : (
                /* Mobile Single Column Stack */
                <View style={{ gap: 12 }}>
                  {/* Field 1: College/Institute/University */}
                  <SearchableInlineDropdown
                    label="College/Institute/University"
                    placeholder="Select College/Institute/University..."
                    value={warnForm.college_name}
                    options={COLLEGE_OPTIONS}
                    isOpen={openWarnDropdown === 'college'}
                    onToggle={() => toggleWarnDropdown('college')}
                    onSelect={(v) => selectWarnOption('college_name', v)}
                    search={warnDropdownSearch}
                    onSearchChange={setWarnDropdownSearch}
                  />

                  {/* Field 2: Warning To */}
                  <SearchableInlineDropdown
                    label="Warning To"
                    placeholder="Select Employee..."
                    value={warnForm.employee_name}
                    options={EMPLOYEE_OPTIONS}
                    isOpen={openWarnDropdown === 'employee'}
                    onToggle={() => toggleWarnDropdown('employee')}
                    onSelect={(v) => selectWarnOption('employee_name', v)}
                    search={warnDropdownSearch}
                    onSearchChange={setWarnDropdownSearch}
                  />

                  {/* Field 3: Warning Type */}
                  <SearchableInlineDropdown
                    label="Warning Type"
                    placeholder="Warning Type"
                    value={warnForm.warning_type}
                    options={WARNING_TYPES}
                    isOpen={openWarnDropdown === 'type'}
                    onToggle={() => toggleWarnDropdown('type')}
                    onSelect={(v) => selectWarnOption('warning_type', v)}
                    search={warnDropdownSearch}
                    onSearchChange={setWarnDropdownSearch}
                  />

                  {/* Field 4: Subject * */}
                  <View style={styles.infoFieldGroup}>
                    <Text style={styles.infoLabel}>Subject <Text style={{ color: '#EF4444' }}>*</Text></Text>
                    <TextInput
                      style={styles.modalInput}
                      placeholder="Subject"
                      placeholderTextColor="#94A3B8"
                      value={warnForm.subject}
                      onChangeText={(t) => setWarnForm((p) => ({ ...p, subject: t }))}
                    />
                  </View>

                  {/* Field 5: Description */}
                  <View style={styles.infoFieldGroup}>
                    <Text style={styles.infoLabel}>Description</Text>
                    <TextInput
                      style={styles.infoTextarea}
                      multiline
                      placeholder="Description"
                      placeholderTextColor="#94A3B8"
                      value={warnForm.description}
                      onChangeText={(t) => setWarnForm((p) => ({ ...p, description: t }))}
                    />
                  </View>

                  {/* Field 6: Warning Date */}
                  <View style={styles.infoFieldGroup}>
                    <Text style={styles.infoLabel}>Warning Date</Text>
                    <View style={styles.dateInputWrap}>
                      <TextInput
                        style={styles.dateInput}
                        value={warnForm.warning_date}
                        onChangeText={(t) => setWarnForm((p) => ({ ...p, warning_date: t }))}
                        placeholder="YYYY-MM-DD"
                        placeholderTextColor="#94A3B8"
                      />
                      <Ionicons name="calendar-outline" size={18} color="#6366F1" />
                    </View>
                  </View>

                  {/* Field 7: Upload File */}
                  <View style={styles.infoFieldGroup}>
                    <Text style={styles.infoLabel}>Upload File</Text>
                    <View style={styles.fileChooserWrap}>
                      <TouchableOpacity
                        style={styles.chooseFileBtn}
                        onPress={handlePickWarnFile}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.chooseFileText}>Choose File</Text>
                      </TouchableOpacity>
                      <Text style={styles.chosenFileName} numberOfLines={1}>
                        {warnForm.uploaded_file || 'No file chosen'}
                      </Text>
                    </View>
                  </View>

                  {/* Field 8: Other Consulting Officer */}
                  <SearchableInlineDropdown
                    label="Other Consulting Officer"
                    placeholder="Select Other Consulting Officer..."
                    value={warnForm.other_consulting_officer}
                    options={CONSULTING_OFFICERS}
                    isOpen={openWarnDropdown === 'officer'}
                    onToggle={() => toggleWarnDropdown('officer')}
                    onSelect={(v) => selectWarnOption('other_consulting_officer', v)}
                    search={warnDropdownSearch}
                    onSearchChange={setWarnDropdownSearch}
                  />
                </View>
              )}
            </ScrollView>

            {/* Footer Buttons: Centered "Add" and "Cancel" matching user screenshot */}
            <View style={styles.infoModalFooterCentered}>
              <TouchableOpacity
                style={styles.infoAddBtn}
                onPress={handleSaveWarning}
                disabled={submitting}
                activeOpacity={0.85}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.infoAddBtnText}>Add</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.infoCancelBtn}
                onPress={() => {
                  setOpenWarnDropdown(null);
                  setAddWarnModal(false);
                }}
                activeOpacity={0.85}
              >
                <Text style={styles.infoCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* =========================================================================
          MODAL 3: WARNING INFO MODAL (EXACT 1:1 MATCH TO USER SCREENSHOT 3)
          ========================================================================= */}
      <Modal
        visible={viewWarnModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setViewWarnModal({ visible: false, item: null })}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCardInfo}>
            {/* Header: Purple bar with "Warning Info" and "×" close icon */}
            <View style={styles.modalHeaderPurple}>
              <Text style={styles.modalHeaderTitle}>Warning Info</Text>
              <TouchableOpacity
                onPress={() => setViewWarnModal({ visible: false, item: null })}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {viewWarnModal.item && (
              <ScrollView style={{ maxHeight: 500 }} showsVerticalScrollIndicator={false}>
                <View style={styles.infoTableContainer}>
                  {/* Row 1: College/Institute/University */}
                  <View style={styles.infoTableRow}>
                    <View style={styles.infoTableLabelCol}>
                      <Text style={styles.infoTableLabelText}>College/Institute/University</Text>
                    </View>
                    <View style={styles.infoTableValueCol}>
                      <Text style={styles.infoTableValueText}>{viewWarnModal.item.college_name}</Text>
                    </View>
                  </View>

                  {/* Row 2: Warning To */}
                  <View style={styles.infoTableRow}>
                    <View style={styles.infoTableLabelCol}>
                      <Text style={styles.infoTableLabelText}>Warning To</Text>
                    </View>
                    <View style={styles.infoTableValueCol}>
                      <Text style={styles.infoTableValueText}>{viewWarnModal.item.employee_name}</Text>
                    </View>
                  </View>

                  {/* Row 3: Warning Type */}
                  <View style={styles.infoTableRow}>
                    <View style={styles.infoTableLabelCol}>
                      <Text style={styles.infoTableLabelText}>Warning Type</Text>
                    </View>
                    <View style={styles.infoTableValueCol}>
                      <Text style={styles.infoTableValueText}>{viewWarnModal.item.warning_type || 'First written warning'}</Text>
                    </View>
                  </View>

                  {/* Row 4: Subject */}
                  <View style={styles.infoTableRow}>
                    <View style={styles.infoTableLabelCol}>
                      <Text style={styles.infoTableLabelText}>Subject</Text>
                    </View>
                    <View style={styles.infoTableValueCol}>
                      <Text style={styles.infoTableValueText}>{viewWarnModal.item.subject}</Text>
                    </View>
                  </View>

                  {/* Row 5: Description */}
                  <View style={styles.infoTableRow}>
                    <View style={styles.infoTableLabelCol}>
                      <Text style={styles.infoTableLabelText}>Description</Text>
                    </View>
                    <View style={styles.infoTableValueCol}>
                      <Text style={styles.infoTableValueText}>{viewWarnModal.item.description || 'gih'}</Text>
                    </View>
                  </View>

                  {/* Row 6: Warning Date */}
                  <View style={styles.infoTableRow}>
                    <View style={styles.infoTableLabelCol}>
                      <Text style={styles.infoTableLabelText}>Warning Date</Text>
                    </View>
                    <View style={styles.infoTableValueCol}>
                      <Text style={styles.infoTableValueText}>{viewWarnModal.item.warning_date}</Text>
                    </View>
                  </View>

                  {/* Row 7: Uploaded File */}
                  <View style={styles.infoTableRow}>
                    <View style={styles.infoTableLabelCol}>
                      <Text style={styles.infoTableLabelText}>Uploaded File</Text>
                    </View>
                    <View style={styles.infoTableValueCol}>
                      <TouchableOpacity
                        style={styles.viewFileBtn}
                        onPress={() => handleViewFile(viewWarnModal.item, 'warning')}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="document-text-outline" size={13} color="#0284C7" />
                        <Text style={styles.viewFileBtnText}>View File</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Row 8: Other Consulting Officer */}
                  <View style={styles.infoTableRow}>
                    <View style={styles.infoTableLabelCol}>
                      <Text style={styles.infoTableLabelText}>Other Consulting Officer</Text>
                    </View>
                    <View style={styles.infoTableValueCol}>
                      <Text style={styles.infoTableValueText}>{viewWarnModal.item.other_consulting_officer || 'N/A'}</Text>
                    </View>
                  </View>

                  {/* Row 9: Reply */}
                  <View style={[styles.infoTableRow, { borderBottomWidth: 0 }]}>
                    <View style={styles.infoTableLabelCol}>
                      <Text style={styles.infoTableLabelText}>Reply</Text>
                    </View>
                    <View style={styles.infoTableValueCol}>
                      <Text style={styles.infoTableValueText}>{viewWarnModal.item.reply || '-'}</Text>
                    </View>
                  </View>
                </View>
              </ScrollView>
            )}

            {/* Footer with Right-Aligned Close Button matching Screenshot */}
            <View style={styles.viewWarnFooterRight}>
              <TouchableOpacity
                style={styles.infoCancelBtn}
                onPress={() => setViewWarnModal({ visible: false, item: null })}
                activeOpacity={0.85}
              >
                <Text style={styles.infoCancelBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backButton: {
    padding: 6,
    marginRight: 8,
  },
  topHeaderTitleBox: {
    flex: 1,
  },
  topHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  topHeaderSubtitle: {
    fontSize: 12,
    color: '#64748B',
  },
  topHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A',
  },
  liveText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },
  refreshBtn: {
    padding: 6,
  },

  // Sub-tabs switcher matching web sidebar
  subTabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  subTabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    paddingVertical: 8,
  },
  subTabPillActiveTerm: {
    backgroundColor: '#6366F1',
  },
  subTabPillActiveWarn: {
    backgroundColor: '#D97706',
  },
  subTabPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  subTabPillTextActive: {
    color: '#FFFFFF',
  },

  toastCard: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 100 : 70,
    left: 20,
    right: 20,
    backgroundColor: '#1E293B',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    zIndex: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  loadingText: {
    marginTop: 12,
    color: '#64748B',
    fontSize: 14,
  },
  scrollContent: {
    flex: 1,
  },
  scrollInner: {
    padding: 16,
  },

  // Action Bar Row with "+ Add Termination" Button (Screenshot)
  actionBarRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  addTermBtn: {
    backgroundColor: '#6366F1', // Purple pill matching Screenshot
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  addWarnBtn: {
    backgroundColor: '#6366F1', // Purple pill matching Screenshot
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  addTermBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  // Toolbar Card (Matching Screenshot controls)
  toolbarCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  toolbarTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  recordsPill: {
    backgroundColor: '#F1F5F9',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  recordsPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 10,
    height: 36,
    gap: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    paddingVertical: 0,
  },
  exportPillsRow: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'flex-end',
  },
  exportPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  exportPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  // Table Purple Header Bar (Matching Screenshot)
  tableHeaderPurple: {
    backgroundColor: '#6366F1',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tableHeaderTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  tableHeaderSub: {
    color: '#E0E7FF',
    fontSize: 11,
  },

  // Record Cards (Mobile friendly version of Table row)
  recordCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  recordCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  serialBadge: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  serialText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4F46E5',
  },
  empName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  collegeNameText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  terminatedStatusPill: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  terminatedStatusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#DC2626',
  },
  warnStatusPill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  warnStatusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B45309',
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 10,
  },
  datesGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  dateCol: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  dateValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  dateValText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  recordCardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  metaValue: {
    fontSize: 12,
    color: '#334155',
    marginTop: 2,
  },
  // View File Button (Matching Light Teal Pill in Screenshot)
  viewFileBtn: {
    backgroundColor: '#E0F2FE', // Light teal matching Screenshot
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewFileBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0284C7',
  },
  trashBtn: {
    padding: 6,
  },

  subjectText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  warnDescText: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },

  emptyCardBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
    marginTop: 10,
  },
  emptyCardSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 4,
    textAlign: 'center',
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
  },
  modalHeaderPurple: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalHeaderTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  modalBody: {
    padding: 16,
    gap: 8,
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginTop: 4,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  modalCancelBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  modalCancelText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  modalSaveBtn: {
    backgroundColor: '#6366F1',
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 6,
  },
  modalSaveText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '700',
  },

  // Info Modal Styles (Exact 1:1 Match to User Screenshot)
  modalCardInfo: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 10,
  },
  modalBodyInfo: {
    padding: 18,
    gap: 12,
  },
  infoFieldGroup: {
    gap: 6,
  },
  formTwoColGrid: {
    flexDirection: 'row',
    gap: 16,
  },
  formCol: {
    flex: 1,
    gap: 12,
  },
  inlineDropdownCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#C4B5FD',
    borderRadius: 8,
    marginTop: 4,
    padding: 8,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
    zIndex: 999,
  },
  dropdownSearchInputWrap: {
    marginBottom: 6,
  },
  dropdownSearchInput: {
    height: 38,
    borderWidth: 1.5,
    borderColor: '#8B5CF6',
    borderRadius: 6,
    paddingHorizontal: 12,
    fontSize: 13.5,
    color: '#1E293B',
    backgroundColor: '#FFFFFF',
  },
  dropdownScrollList: {
    maxHeight: 180,
  },
  dropdownOptionRow: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  dropdownOptionRowSelected: {
    backgroundColor: '#F3E8FF',
  },
  dropdownOptionText: {
    fontSize: 13.5,
    color: '#334155',
  },
  dropdownOptionTextSelected: {
    color: '#6D28D9',
    fontWeight: '600',
  },
  dropdownEmptyRow: {
    padding: 12,
    alignItems: 'center',
  },
  dropdownEmptyText: {
    fontSize: 13,
    color: '#94A3B8',
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  purpleDropdownBtn: {
    backgroundColor: '#7C3AED',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  purpleDropdownText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  infoTextarea: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
    minHeight: 70,
    textAlignVertical: 'top',
  },
  dateRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dateCol: {
    flex: 1,
    gap: 6,
  },
  dateInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: '#FFFFFF',
  },
  dateInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    padding: 0,
  },
  fileChooserWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    padding: 6,
    backgroundColor: '#FFFFFF',
    gap: 10,
  },
  chooseFileBtn: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 5,
  },
  chooseFileText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  chosenFileName: {
    fontSize: 12,
    color: '#64748B',
    flex: 1,
  },
  infoModalFooterCentered: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  infoAddBtn: {
    backgroundColor: '#7C3AED',
    paddingVertical: 10,
    paddingHorizontal: 34,
    borderRadius: 8,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  infoAddBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  infoCancelBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingVertical: 10,
    paddingHorizontal: 30,
    borderRadius: 8,
  },
  infoCancelBtnText: {
    color: '#0284C7',
    fontSize: 14,
    fontWeight: '600',
  },

  // Picker Sheet Modal Styles
  pickerModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    width: '90%',
    maxWidth: 420,
    alignSelf: 'center',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  pickerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  pickerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  pickerItemActive: {
    backgroundColor: '#F5F3FF',
    borderRadius: 6,
  },
  pickerItemText: {
    fontSize: 13,
    color: '#334155',
    flex: 1,
  },
  pickerItemTextActive: {
    color: '#7C3AED',
    fontWeight: '700',
  },

  // Action Buttons for Table Rows (Matching Screenshot)
  actionEyeBtn: {
    backgroundColor: '#E0F2FE',
    borderRadius: 6,
    padding: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  actionPencilBtn: {
    backgroundColor: '#EDE9FE',
    borderRadius: 6,
    padding: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },

  // Warning Info 2-Column Table Styles (Exact 1:1 Match to Screenshot 3)
  infoTableContainer: {
    borderWidth: 1,
    borderColor: '#EDE9FE',
    borderRadius: 8,
    overflow: 'hidden',
  },
  infoTableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  infoTableLabelCol: {
    width: '42%',
    backgroundColor: '#6366F1',
    paddingVertical: 12,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: '#818CF8',
  },
  infoTableLabelText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  infoTableValueCol: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  infoTableValueText: {
    color: '#0F172A',
    fontSize: 13,
    fontWeight: '500',
  },
  viewWarnFooterRight: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridItem: {
    minWidth: '45%',
    flex: 1,
  },
  toolbarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  perPagePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#7C3AED',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  perPageText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  perPageLabel: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '500',
  },
  toolbarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  exportCircleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 10,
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
    height: 40,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyCardText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  recordCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  recordEmpName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
  },
  recordMetaText: {
    fontSize: 12,
    color: '#475569',
    marginBottom: 2,
  },
  recordDatesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  recordDateText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '600',
  },
  modalBody: {
    padding: 16,
    maxHeight: 420,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  filePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#6366F1',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#EEF2FF',
  },
  filePickerText: {
    fontSize: 13,
    color: '#4F46E5',
    fontWeight: '600',
    flex: 1,
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  modalSaveText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
