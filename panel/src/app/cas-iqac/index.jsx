import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { authService } from '../../services/authService';
import { apiFetch } from '../../services/apiClient';
import { pickDocument } from '../../utils/filePicker';

const CAS_SECTIONS = [
  { id: 'documents', label: 'Documents' },
  { id: 'exam-details', label: 'Examination Details' },
  { id: 'exam-duties', label: 'Examination Duties' },
  { id: 'innovative-teaching', label: 'Innovative Teaching' },
  { id: 'knowledge', label: 'Knowledge' },
  { id: 'lectures', label: 'Lectures' },
  { id: 'profile', label: 'Profile' },
  { id: 'previous-service', label: 'Previous Service Details' },
  { id: 'present-position', label: 'Present Position' },
  { id: 'publications', label: 'Publications' },
  { id: 'patent', label: 'Patent' },
  { id: 'prof-societies', label: 'Professional Societies' },
  { id: 'prof-dev', label: 'Professional Development' },
  { id: 'qualifications', label: 'Qualifications' },
  { id: 'research', label: 'Research' },
  { id: 'services', label: 'Services' },
  { id: 'sar', label: 'SAR' },
];

const SUB_TABS_MAP = {
  documents: ['Certification & Attestation', 'Documents', 'Qualification', 'Nominee/Family Details'],
  knowledge: ['Research Publication', 'Other Publications', 'Project Grants', 'E-Content / Course', 'Policy Document'],
  profile: ['Biographical Details', 'Contacts', 'Social Links', 'Family Details'],
  'present-position': ['Present Position', 'Teaching Experience', 'Specialization'],
  research: [
    'Research Projects',
    'Research Guidance',
    'Fellowship Details',
    'Foreign Translation',
    'Honour And Awards',
    'Other Research Activities',
    'Financial Support',
    'Seed Money For Research',
    'Consultancy Details',
  ],
  services: ['Employment Info', 'Payroll', 'Income Tax'],
  sar: [
    'Teaching Experience',
    'Administrative Experience',
    'Duties',
    'MoUs Undertaken',
    'Collaborations',
    'Mentorship',
    'Professional Bodies',
    'Library Experience',
  ],
};

export default function EmployeeCasIqacScreen() {
  const router = useRouter();
  const user = authService.getUser();
  const [activeSection, setActiveSection] = useState('documents');
  const [activeSubTab, setActiveSubTab] = useState('Certification & Attestation');
  const [records, setRecords] = useState({});
  const [form, setForm] = useState({});
  const [selectedFile, setSelectedFile] = useState(null);

  const subTabs = SUB_TABS_MAP[activeSection] || [];
  const recordKey = subTabs.length > 0 ? `${activeSection}:${activeSubTab}` : activeSection;
  const currentList = records[recordKey] || [];

  const loadSectionRecords = useCallback(async () => {
    try {
      const q = new URLSearchParams({
        employee_id: String(user?.id || 0),
        section: activeSection,
        sub_tab: activeSubTab || '',
      });
      const json = await apiFetch(`/cas-iqac?${q.toString()}`);
      if (json && json.status === 'success' && Array.isArray(json.data)) {
        const parsed = json.data.map((row) => {
          let extra = {};
          try {
            extra = typeof row.payload === 'string' ? JSON.parse(row.payload) : (row.payload || {});
          } catch {}
          return { id: String(row.id), ...extra };
        });
        setRecords((prev) => ({ ...prev, [recordKey]: parsed }));
      }
    } catch {
      // Keep local state if offline
    }
  }, [user?.id, activeSection, activeSubTab, recordKey]);

  useEffect(() => {
    loadSectionRecords();
  }, [loadSectionRecords]);

  const handleSave = async (requiredKeys = []) => {
    for (const k of requiredKeys) {
      if (!String(form[k] || '').trim()) {
        Alert.alert('Validation', `Please fill ${k.replace(/_/g, ' ')}.`);
        return;
      }
    }
    const newEntry = {
      id: Date.now().toString(),
      ...form,
      document: selectedFile?.name || null,
    };

    try {
      await apiFetch('/cas-iqac', {
        method: 'POST',
        body: JSON.stringify({
          employee_id: user?.id || 0,
          section: activeSection,
          sub_tab: activeSubTab || '',
          ...form,
          document: selectedFile?.name || null,
        }),
      });
    } catch {
      // Fallback to local state if offline
    }

    setRecords((prev) => ({
      ...prev,
      [recordKey]: [newEntry, ...(prev[recordKey] || [])],
    }));
    setForm({});
    setSelectedFile(null);
    Alert.alert('Saved', 'Record saved successfully.');
  };

  const renderDocPicker = () => (
    <TouchableOpacity
      style={styles.fileBtn}
      onPress={async () => {
        const file = await pickDocument({ type: '*/*' });
        if (file) setSelectedFile(file);
      }}
    >
      <Feather name="upload" size={14} color="#4F46E5" />
      <Text style={styles.fileBtnText}>
        {selectedFile ? selectedFile.name : 'Choose Document *'}
      </Text>
    </TouchableOpacity>
  );

  const renderSectionBody = () => {
    switch (activeSection) {
      case 'documents':
        if (activeSubTab === 'Documents') {
          return (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Documents</Text>
              <Text style={styles.cardSub}>View official & uploaded employee documents (Read-Only)</Text>
              {records.length === 0 ? (
                <Text style={styles.emptyText}>No Documents records found.</Text>
              ) : (
                records.map((r, idx) => (
                  <View key={r.id || idx} style={styles.recordRow}>
                    <Text style={styles.recordTitle}>{r.document_type || r.title || 'Document'}</Text>
                    <Text style={styles.recordSub}>
                      {[r.document_number ? `No: ${r.document_number}` : null, r.expired_date ? `Exp: ${r.expired_date}` : null]
                        .filter(Boolean)
                        .join(' • ') || r.description || '—'}
                    </Text>
                  </View>
                ))
              )}
            </View>
          );
        }
        if (activeSubTab === 'Qualification') {
          return (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Qualification</Text>
              <Text style={styles.cardSub}>View employee qualification records (Read-Only)</Text>
              {records.length === 0 ? (
                <Text style={styles.emptyText}>No Qualification records found.</Text>
              ) : (
                records.map((r, idx) => (
                  <View key={r.id || idx} style={styles.recordRow}>
                    <Text style={styles.recordTitle}>{r.school_university || r.title || 'Qualification'}</Text>
                    <Text style={styles.recordSub}>{r.education_level || r.remarks || '—'}</Text>
                  </View>
                ))
              )}
            </View>
          );
        }
        if (activeSubTab === 'Nominee/Family Details') {
          return (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Nominee / Family Details</Text>
              <Text style={styles.cardSub}>View nominee and family details (Read-Only)</Text>
              {records.length === 0 ? (
                <Text style={styles.emptyText}>No nominee records found.</Text>
              ) : (
                records.map((r, idx) => (
                  <View key={r.id || idx} style={styles.recordRow}>
                    <Text style={styles.recordTitle}>{r.nominee_name || r.title || 'Nominee'}</Text>
                    <Text style={styles.recordSub}>
                      {[r.relation, r.share_percentage ? `Share: ${r.share_percentage}%` : null]
                        .filter(Boolean)
                        .join(' • ') || r.remarks || '—'}
                    </Text>
                  </View>
                ))
              )}
            </View>
          );
        }
        return (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Certification & Attestation</Text>
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Category:</Text><Text style={styles.infoVal}>—</Text></View>
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Category Document:</Text><Text style={styles.infoVal}>N/A</Text></View>
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Subcategory:</Text><Text style={styles.infoVal}>—</Text></View>
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Subcategory Document:</Text><Text style={styles.infoVal}>N/A</Text></View>
          </View>
        );

      case 'exam-details':
        return (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Examination Details</Text>
            <TextInput style={styles.input} placeholder="Examination Name *" value={form.exam_name || ''} onChangeText={(v) => setForm({ ...form, exam_name: v })} />
            <TextInput style={styles.input} placeholder="Date of Passing/Issue (YYYY-MM-DD) *" value={form.passing_date || ''} onChangeText={(v) => setForm({ ...form, passing_date: v })} />
            <TextInput style={styles.input} placeholder="Certificate No. *" value={form.cert_no || ''} onChangeText={(v) => setForm({ ...form, cert_no: v })} />
            <TextInput style={styles.input} placeholder="Roll No. *" value={form.roll_no || ''} onChangeText={(v) => setForm({ ...form, roll_no: v })} />
            <TextInput style={styles.input} placeholder="Conducted By *" value={form.conducted_by || ''} onChangeText={(v) => setForm({ ...form, conducted_by: v })} />
            <TouchableOpacity style={styles.saveBtn} onPress={() => handleSave(['exam_name', 'passing_date', 'cert_no'])}>
              <Text style={styles.saveBtnText}>Save</Text>
            </TouchableOpacity>
          </View>
        );

      case 'exam-duties':
        return (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Examination Duties</Text>
            <TextInput style={styles.input} placeholder="Course / Paper *" value={form.course || ''} onChangeText={(v) => setForm({ ...form, course: v })} />
            <TextInput style={styles.input} placeholder="Nature of duty Assigned *" value={form.duty || ''} onChangeText={(v) => setForm({ ...form, duty: v })} />
            <TextInput style={styles.input} placeholder="% of duty performed *" keyboardType="numeric" value={form.percent || ''} onChangeText={(v) => setForm({ ...form, percent: v })} />
            <TextInput style={styles.input} placeholder="Actual Score *" keyboardType="numeric" value={form.score || ''} onChangeText={(v) => setForm({ ...form, score: v })} />
            {renderDocPicker()}
            <TouchableOpacity style={styles.saveBtn} onPress={() => handleSave(['course', 'duty'])}>
              <Text style={styles.saveBtnText}>Save</Text>
            </TouchableOpacity>
          </View>
        );

      case 'innovative-teaching':
        return (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Innovative Teaching</Text>
            <TextInput style={styles.input} placeholder="Course / Paper *" value={form.course || ''} onChangeText={(v) => setForm({ ...form, course: v })} />
            <TextInput style={styles.input} placeholder="Reading / Instructional material consulted *" value={form.material || ''} onChangeText={(v) => setForm({ ...form, material: v })} />
            <TextInput style={styles.input} placeholder="Participatory and Innovative Teaching *" value={form.method || ''} onChangeText={(v) => setForm({ ...form, method: v })} />
            <TextInput style={styles.input} placeholder="Actual Score *" keyboardType="numeric" value={form.score || ''} onChangeText={(v) => setForm({ ...form, score: v })} />
            {renderDocPicker()}
            <TouchableOpacity style={styles.saveBtn} onPress={() => handleSave(['course', 'material'])}>
              <Text style={styles.saveBtnText}>Save</Text>
            </TouchableOpacity>
          </View>
        );

      case 'lectures':
        return (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Lectures</Text>
            <TextInput style={styles.input} placeholder="Course / Paper *" value={form.course || ''} onChangeText={(v) => setForm({ ...form, course: v })} />
            <TextInput style={styles.input} placeholder="Levels (UG / PG / PhD) *" value={form.level || ''} onChangeText={(v) => setForm({ ...form, level: v })} />
            <TextInput style={styles.input} placeholder="Hours per week allotted *" keyboardType="numeric" value={form.hours || ''} onChangeText={(v) => setForm({ ...form, hours: v })} />
            <TextInput style={styles.input} placeholder="% of classes taken *" keyboardType="numeric" value={form.percent || ''} onChangeText={(v) => setForm({ ...form, percent: v })} />
            <TextInput style={styles.input} placeholder="Actual Score *" keyboardType="numeric" value={form.score || ''} onChangeText={(v) => setForm({ ...form, score: v })} />
            {renderDocPicker()}
            <TouchableOpacity style={styles.saveBtn} onPress={() => handleSave(['course', 'level'])}>
              <Text style={styles.saveBtnText}>Save</Text>
            </TouchableOpacity>
          </View>
        );

      case 'profile':
        return (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>CAS Profile (Biographical / Contacts / Social / Family)</Text>
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Name:</Text><Text style={styles.infoVal}>{user?.name || 'Employee'}</Text></View>
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Email:</Text><Text style={styles.infoVal}>{user?.email || '—'}</Text></View>
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Role:</Text><Text style={styles.infoVal}>Employee</Text></View>
          </View>
        );

      case 'publications':
        return (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Publications Entry</Text>
            <TextInput style={styles.input} placeholder="Publications Category *" value={form.category || ''} onChangeText={(v) => setForm({ ...form, category: v })} />
            <TextInput style={styles.input} placeholder="No. Of Books / Papers *" keyboardType="numeric" value={form.count || ''} onChangeText={(v) => setForm({ ...form, count: v })} />
            <TextInput style={styles.input} placeholder="Publication Status *" value={form.status || ''} onChangeText={(v) => setForm({ ...form, status: v })} />
            <TouchableOpacity style={styles.saveBtn} onPress={() => handleSave(['category', 'count'])}>
              <Text style={styles.saveBtnText}>Save Publication</Text>
            </TouchableOpacity>
          </View>
        );

      case 'patent':
        return (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Patent Entry</Text>
            <TextInput style={styles.input} placeholder="Registration Agency (e.g. IPO India, USPTO) *" value={form.agency || ''} onChangeText={(v) => setForm({ ...form, agency: v })} />
            <TextInput style={styles.input} placeholder="Patent / File No. & Year *" value={form.file_no || ''} onChangeText={(v) => setForm({ ...form, file_no: v })} />
            <TextInput style={styles.input} placeholder="Patent Title *" value={form.title || ''} onChangeText={(v) => setForm({ ...form, title: v })} />
            {renderDocPicker()}
            <TouchableOpacity style={styles.saveBtn} onPress={() => handleSave(['agency', 'file_no', 'title'])}>
              <Text style={styles.saveBtnText}>Save Patent</Text>
            </TouchableOpacity>
          </View>
        );

      case 'prof-societies':
        return (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Professional Societies</Text>
            <TextInput style={styles.input} placeholder="Name Of Membership *" value={form.membership || ''} onChangeText={(v) => setForm({ ...form, membership: v })} />
            <TextInput style={styles.input} placeholder="Registration Agency *" value={form.agency || ''} onChangeText={(v) => setForm({ ...form, agency: v })} />
            <TextInput style={styles.input} placeholder="From Membership (YYYY-MM-DD) *" value={form.from_date || ''} onChangeText={(v) => setForm({ ...form, from_date: v })} />
            <TextInput style={styles.input} placeholder="To Membership (YYYY-MM-DD) *" value={form.to_date || ''} onChangeText={(v) => setForm({ ...form, to_date: v })} />
            {renderDocPicker()}
            <TouchableOpacity style={styles.saveBtn} onPress={() => handleSave(['membership', 'agency'])}>
              <Text style={styles.saveBtnText}>Save</Text>
            </TouchableOpacity>
          </View>
        );

      case 'prof-dev':
        return (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Professional Development Activities</Text>
            <TextInput style={styles.input} placeholder="Type of Activity *" value={form.activity || ''} onChangeText={(v) => setForm({ ...form, activity: v })} />
            <TextInput style={styles.input} placeholder="Type of Sub Activity *" value={form.sub_activity || ''} onChangeText={(v) => setForm({ ...form, sub_activity: v })} />
            <TextInput style={styles.input} placeholder="Average Hrs/week *" keyboardType="numeric" value={form.hours || ''} onChangeText={(v) => setForm({ ...form, hours: v })} />
            <TextInput style={styles.input} placeholder="Self assessed API Score *" keyboardType="numeric" value={form.score || ''} onChangeText={(v) => setForm({ ...form, score: v })} />
            {renderDocPicker()}
            <TouchableOpacity style={styles.saveBtn} onPress={() => handleSave(['activity', 'sub_activity'])}>
              <Text style={styles.saveBtnText}>Save</Text>
            </TouchableOpacity>
          </View>
        );

      case 'services':
        return (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Employee Services</Text>
            <Text style={styles.cardSub}>Employment Info • Payroll • Income Tax</Text>
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Name:</Text><Text style={styles.infoVal}>{user?.name || 'Employee'}</Text></View>
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Type of Employee:</Text><Text style={styles.infoVal}>Teaching</Text></View>
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Nature of Employment:</Text><Text style={styles.infoVal}>Regular</Text></View>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
              <TouchableOpacity style={styles.saveBtn} onPress={() => router.push('/payroll')}>
                <Text style={[styles.saveBtnText, { paddingHorizontal: 12 }]}>View Payroll / Payslips</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.saveBtn, { backgroundColor: '#0F172A' }]} onPress={() => router.push('/payroll-report')}>
                <Text style={[styles.saveBtnText, { paddingHorizontal: 12 }]}>Income Tax Scroll</Text>
              </TouchableOpacity>
            </View>
          </View>
        );

      case 'sar':
        return (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>SAR (Self Appraisal Report)</Text>
            <Text style={styles.cardSub}>Teaching Experience, Administrative Experience, Duties, MoUs, Collaborations, Mentorship, Library Experience</Text>
            <TextInput style={styles.input} placeholder="Experience / Activity Category *" value={form.category || ''} onChangeText={(v) => setForm({ ...form, category: v })} />
            <TextInput style={styles.input} placeholder="Institute / Organization *" value={form.institute || ''} onChangeText={(v) => setForm({ ...form, institute: v })} />
            <TextInput style={styles.input} placeholder="Duration / Remarks" value={form.remarks || ''} onChangeText={(v) => setForm({ ...form, remarks: v })} />
            <TouchableOpacity style={styles.saveBtn} onPress={() => handleSave(['category', 'institute'])}>
              <Text style={styles.saveBtnText}>Add SAR Record</Text>
            </TouchableOpacity>
          </View>
        );

      default: {
        const label = CAS_SECTIONS.find((s) => s.id === activeSection)?.label || 'CAS/IQAC';
        const heading = activeSubTab ? `${label} — ${activeSubTab}` : label;
        return (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{heading}</Text>
            <Text style={styles.cardSub}>Add and view your {activeSubTab || label} records.</Text>
            <TextInput style={styles.input} placeholder={`Enter ${activeSubTab || label} Title / Detail *`} value={form.title || ''} onChangeText={(v) => setForm({ ...form, title: v })} />
            <TextInput style={styles.input} placeholder="Year / Duration / Remarks" value={form.remarks || ''} onChangeText={(v) => setForm({ ...form, remarks: v })} />
            {renderDocPicker()}
            <TouchableOpacity style={styles.saveBtn} onPress={() => handleSave(['title'])}>
              <Text style={styles.saveBtnText}>Save {activeSubTab || 'Record'}</Text>
            </TouchableOpacity>
          </View>
        );
      }
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={20} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>CAS / IQAC</Text>
        <View style={{ width: 28 }} />
      </View>

      <LinearGradient colors={['#4F46E5', '#7C3AED']} style={styles.banner}>
        <Text style={styles.bannerTitle}>CAS / IQAC Portal</Text>
        <Text style={styles.bannerSub}>
          Manage your academic, teaching, research, and professional development records
        </Text>
      </LinearGradient>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabBar} contentContainerStyle={styles.tabBarContent}>
        {CAS_SECTIONS.map((sec) => {
          const active = sec.id === activeSection;
          return (
            <TouchableOpacity
              key={sec.id}
              style={[styles.tabPill, active && styles.tabPillActive]}
              onPress={() => {
                setActiveSection(sec.id);
                const nextSubs = SUB_TABS_MAP[sec.id] || [];
                setActiveSubTab(nextSubs[0] || '');
                setForm({});
                setSelectedFile(null);
              }}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{sec.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {subTabs.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.subTabBar} contentContainerStyle={styles.tabBarContent}>
          {subTabs.map((sub) => {
            const active = sub === activeSubTab;
            return (
              <TouchableOpacity
                key={sub}
                style={[styles.subTabPill, active && styles.subTabPillActive]}
                onPress={() => {
                  setActiveSubTab(sub);
                  setForm({});
                  setSelectedFile(null);
                }}
              >
                <Text style={[styles.subTabText, active && styles.subTabTextActive]}>{sub}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {renderSectionBody()}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Saved Records ({currentList.length})</Text>
          {currentList.length === 0 ? (
            <Text style={styles.emptyText}>No records found in this section.</Text>
          ) : (
            currentList.map((r) => (
              <View key={r.id} style={styles.recordRow}>
                <Text style={styles.recordTitle}>
                  {r.exam_name || r.course || r.title || r.category || r.membership || r.activity || 'Record'}
                </Text>
                {!!r.document && <Text style={styles.recordSub}>Doc: {r.document}</Text>}
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backBtn: { padding: 4 },
  topBarTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  banner: { paddingHorizontal: 16, paddingVertical: 14 },
  bannerTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  bannerSub: { color: '#E0E7FF', fontSize: 12, marginTop: 2 },
  tabBar: { maxHeight: 52, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  tabBarContent: { paddingHorizontal: 12, alignItems: 'center', gap: 8 },
  tabPill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, backgroundColor: '#F1F5F9' },
  tabPillActive: { backgroundColor: '#4F46E5' },
  tabText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  tabTextActive: { color: '#FFFFFF' },
  subTabBar: { maxHeight: 44, backgroundColor: '#F8FAFC', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  subTabPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0' },
  subTabPillActive: { backgroundColor: '#EEF2FF', borderColor: '#4F46E5' },
  subTabText: { fontSize: 11, fontWeight: '700', color: '#64748B' },
  subTabTextActive: { color: '#4F46E5' },
  container: { flex: 1 },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  cardSub: { fontSize: 12, color: '#64748B' },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: '#0F172A' },
  fileBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: '#6366F1', borderRadius: 10, padding: 12, backgroundColor: '#EEF2FF' },
  fileBtnText: { fontSize: 12, fontWeight: '700', color: '#4338CA' },
  saveBtn: { backgroundColor: '#4F46E5', paddingVertical: 11, borderRadius: 10, alignItems: 'center' },
  saveBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  infoLabel: { fontSize: 12, fontWeight: '700', color: '#475569' },
  infoVal: { fontSize: 12, color: '#0F172A', fontWeight: '600' },
  emptyText: { fontSize: 12, color: '#94A3B8', textAlign: 'center', paddingVertical: 12 },
  recordRow: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  recordTitle: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  recordSub: { fontSize: 11, color: '#64748B', marginTop: 2 },
});
