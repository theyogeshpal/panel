import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Modal,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { authorityService } from '../../services/authorityService';
import { AUTHORITY_MOCKS } from '../../constants/mockData';
import { pickDocument } from '../../utils/filePicker';
import PaginationBar from '../../components/PaginationBar';

// All 13 sub-tabs matching the portal Authority sidebar menu
const AUTHORITY_TABS = [
  { id: 'award-authority', title: 'Award Authority', icon: 'trophy-outline' },
  { id: 'signatory-id-card', title: 'Signatory ID Card', icon: 'card-outline' },
  { id: 'college-head', title: 'College Head', icon: 'business-outline' },
  { id: 'cas-iqac-authority', title: 'CAS/IQAC Authority', icon: 'ribbon-outline' },
  { id: 'department-head', title: 'Department Head', icon: 'git-network-outline' },
  { id: 'gpf-withdraw-approval-authority', title: 'GPF Withdraw Approval Authority', icon: 'wallet-outline' },
  { id: 'increment-approval-authority', title: 'Increment Approved Approval Authority', icon: 'trending-up-outline' },
  { id: 'logistic-complaint-authority', title: 'Logistic Demand Authority', icon: 'shield-outline' },
  { id: 'leave-approval-authority', title: 'Leave Approval Authority', icon: 'checkbox-outline' },
  { id: 'resignation-approval-authority', title: 'Resignation Approval Authority', icon: 'checkmark-done-circle-outline' },
  { id: 'traning-authority', title: 'Traning Authority', icon: 'school-outline' },
  { id: 'transport-head-authority', title: 'Transport Head Authority', icon: 'bus-outline' },
  { id: 'vehicle-indent-authority', title: 'Vehicle Indent Authority', icon: 'car-outline' },
  { id: 'attestation-form-authority', title: 'Attestation Form Approval', icon: 'lock-closed-outline' },
];

const LOGISTIC_CATEGORIES = ['All', 'Water', 'Computer', 'Electricity', 'Ambulance', 'Civil Work'];

const getComplaintCategoryStyle = (category = '') => {
  const cat = (category || '').toLowerCase();
  if (cat.includes('water')) {
    return { bg: '#E0F2FE', text: '#0369A1', icon: 'water', border: '#BAE6FD', label: 'Water Supply' };
  }
  if (cat.includes('electric') || cat.includes('power')) {
    return { bg: '#FEF3C7', text: '#B45309', icon: 'flash', border: '#FDE68A', label: 'Electricity & Power' };
  }
  if (cat.includes('computer') || cat.includes('it')) {
    return { bg: '#F3E8FF', text: '#7E22CE', icon: 'laptop', border: '#E9D5FF', label: 'IT & Computer' };
  }
  if (cat.includes('ambulance') || cat.includes('health') || cat.includes('medic')) {
    return { bg: '#FEE2E2', text: '#B91C1C', icon: 'medkit', border: '#FECACA', label: 'Ambulance & Medical' };
  }
  if (cat.includes('civil') || cat.includes('construct') || cat.includes('work')) {
    return { bg: '#FFEDD5', text: '#C2410C', icon: 'construct', border: '#FED7AA', label: 'Civil Maintenance' };
  }
  return { bg: '#F1F5F9', text: '#475569', icon: 'build', border: '#E2E8F0', label: category || 'General Logistics' };
};

export default function AuthorityScreen() {
  const params = useLocalSearchParams();
  const tabsScrollRef = React.useRef(null);
  const initialTab =
    params.tab && AUTHORITY_TABS.some((t) => t.id === params.tab)
      ? params.tab
      : 'award-authority';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [search, setSearch] = useState('');
  const [awardPage, setAwardPage] = useState(1);
  const [awardPageSize, setAwardPageSize] = useState(10);
  const [logisticPage, setLogisticPage] = useState(1);
  const [logisticPageSize, setLogisticPageSize] = useState(10);

  // 1. Award Authority State
  const [awardAuthData, setAwardAuthData] = useState(AUTHORITY_MOCKS.awardAuthority);
  const [selectedAwardDesignationIds, setSelectedAwardDesignationIds] = useState(
    AUTHORITY_MOCKS.awardAuthority.selectedIds || []
  );
  const [awardDesignationPickerOpen, setAwardDesignationPickerOpen] = useState(false);
  const [awardPickerSearch, setAwardPickerSearch] = useState('');

  // 2. Signatory ID Card State
  const [signatoryForm, setSignatoryForm] = useState(AUTHORITY_MOCKS.signatoryIdCard);

  // 3. College Head State
  const [collegeHeads, setCollegeHeads] = useState(AUTHORITY_MOCKS.collegeHeads);
  const [collegeHeadModalOpen, setCollegeHeadModalOpen] = useState(false);
  const [editingCollegeHead, setEditingCollegeHead] = useState(null);
  const [collegeHeadForm, setCollegeHeadForm] = useState({ college_name: '', head_name: '' });

  // 4. CAS / IQAC Authority State
  const [casIqacData, setCasIqacData] = useState(AUTHORITY_MOCKS.casIqacAuthority);
  const [selectedCasDesignationIds, setSelectedCasDesignationIds] = useState(
    AUTHORITY_MOCKS.casIqacAuthority.selectedIds || []
  );
  const [casDesignationPickerOpen, setCasDesignationPickerOpen] = useState(false);

  // 5. Department Head State
  const [departmentHeads, setDepartmentHeads] = useState(AUTHORITY_MOCKS.departmentHeads);
  const [deptHeadModalOpen, setDeptHeadModalOpen] = useState(false);
  const [editingDeptHead, setEditingDeptHead] = useState(null);
  const [deptHeadForm, setDeptHeadForm] = useState({
    college_name: 'College of Forestry',
    department_name: 'Silviculture & Agroforestry',
    head_name: '',
    status: 'Active',
  });

  // 6. GPF Withdraw Authority State
  const [gpfRows, setGpfRows] = useState(AUTHORITY_MOCKS.gpfWithdrawAuthority);
  const [gpfModalOpen, setGpfModalOpen] = useState(false);
  const [editingGpf, setEditingGpf] = useState(null);
  const [gpfForm, setGpfForm] = useState({
    auth_1: 'Accounts Officer',
    auth_2: 'Dean',
    auth_3: 'Registrar',
    auth_4: 'Vice-Chancellor',
  });

  // 7. Increment Offer Authority State
  const [incRows, setIncRows] = useState(AUTHORITY_MOCKS.incrementOfferAuthority);
  const [incModalOpen, setIncModalOpen] = useState(false);
  const [editingInc, setEditingInc] = useState(null);
  const [incForm, setIncForm] = useState({
    auth_1: 'Accounts Officer',
    auth_2: 'Dean',
    auth_3: 'Deputy Finance Controller',
    auth_4: 'Comptroller',
    auth_5: 'Vice-Chancellor',
  });

  // 8. Logistic Complaint / Demand Authority State
  const [logisticRows, setLogisticRows] = useState(AUTHORITY_MOCKS.logisticComplaintAuthority);
  const [logisticModalOpen, setLogisticModalOpen] = useState(false);
  const [editingLogistic, setEditingLogistic] = useState(null);
  const [logisticForm, setLogisticForm] = useState({
    college_name: 'College of Forestry',
    I_authority: '',
    II_authority: '',
    complaint_name: 'Water',
  });
  const [logisticCategoryFilter, setLogisticCategoryFilter] = useState('All');

  // 9. Leave Approval Authority State (5 Tiers)
  const [leaveOverview, setLeaveOverview] = useState(AUTHORITY_MOCKS.leaveApprovalAuthorityOverview);
  const [leaveDetailTier, setLeaveDetailTier] = useState(null); // 'HOD' | 'DEAN' | 'Registrar' | 'CPO' | 'VC'
  const [leaveTierList, setLeaveTierList] = useState([]);
  const [leaveFormColleges, setLeaveFormColleges] = useState('');
  const [leaveFormDepartment, setLeaveFormDepartment] = useState('');
  const [leaveFormEmployee, setLeaveFormEmployee] = useState('');
  const [editingLeaveItem, setEditingLeaveItem] = useState(null);

  // 10. Resignation Approval Authority State
  const [resignationRows, setResignationRows] = useState(AUTHORITY_MOCKS.resignationApprovalAuthority);
  const [resignationModalOpen, setResignationModalOpen] = useState(false);
  const [editingResignation, setEditingResignation] = useState(null);
  const [resignationForm, setResignationForm] = useState({
    auth_teaching: 'Dean',
    auth_non_teaching: 'Registrar',
    final_auth: 'Vice-Chancellor',
  });

  // 11. Traning Authority State
  const [trainingData, setTrainingData] = useState(AUTHORITY_MOCKS.traningAuthority);
  const [selectedTrainingIds, setSelectedTrainingIds] = useState(
    AUTHORITY_MOCKS.traningAuthority.selectedIds || []
  );
  const [trainingPickerOpen, setTrainingPickerOpen] = useState(false);

  // 12. Transport Head Authority State
  const [transportData, setTransportData] = useState(AUTHORITY_MOCKS.transportHeadAuthority);
  const [selectedTransportIds, setSelectedTransportIds] = useState(
    AUTHORITY_MOCKS.transportHeadAuthority.selectedIds || []
  );
  const [transportPickerOpen, setTransportPickerOpen] = useState(false);

  // 13. Vehicle Indent Authority State
  const [vehicleData, setVehicleData] = useState(AUTHORITY_MOCKS.vehicleIndentAuthority);
  const [selectedVehicleIds, setSelectedVehicleIds] = useState(
    AUTHORITY_MOCKS.vehicleIndentAuthority.selectedIds || []
  );
  const [vehiclePickerOpen, setVehiclePickerOpen] = useState(false);

  // 14. Attestation Form Approval State
  const [attestationSubView, setAttestationSubView] = useState(null); // null (Overview) | 'schedule' | 'authority'
  const [attestationSchedules, setAttestationSchedules] = useState(
    AUTHORITY_MOCKS.attestationFormAuthority?.schedules || [
      { id: '1', schedule_type: 'Registrar', start_date: '2026-07-23', end_date: '2026-08-23', status: 'Active' },
      { id: '2', schedule_type: 'Employee', start_date: '2026-07-23', end_date: '2026-09-23', status: 'Active' },
    ]
  );
  const [attestationApproval, setAttestationApproval] = useState(
    AUTHORITY_MOCKS.attestationFormAuthority?.approvalAuthority || {
      id: '1',
      college_id: '1',
      college_name: 'College of Forestry, VCSG UUHF',
      employee_id: '351',
      employee_name: 'Dr. Virendra Kumar',
      designation: 'Joint Director / Registrar Representative',
      status: 'Active',
    }
  );
  const [attestationScheduleForm, setAttestationScheduleForm] = useState({
    schedule_type: 'Registrar',
    start_date: '2026-07-23',
    end_date: '2026-08-23',
  });
  const [editingScheduleId, setEditingScheduleId] = useState(null);
  const [attestationAuthForm, setAttestationAuthForm] = useState({
    college_name: 'College of Forestry, VCSG UUHF',
    employee_name: 'Dr. Virendra Kumar',
  });

  // Metadata for dropdowns
  const [meta, setMeta] = useState(AUTHORITY_MOCKS.meta);
  const [submitting, setSubmitting] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  useEffect(() => {
    if (params.tab && AUTHORITY_TABS.some((t) => t.id === params.tab)) {
      setActiveTab(params.tab);
      setLeaveDetailTier(null);
      // Ensure subView is ALWAYS null (Overview Cards first - Image 1)
      setAttestationSubView(null);
      setSearch('');
      const tabIndex = AUTHORITY_TABS.findIndex((t) => t.id === params.tab);
      if (tabIndex >= 0 && tabsScrollRef.current) {
        tabsScrollRef.current.scrollTo({ x: Math.max(0, tabIndex * 135 - 30), animated: true });
      }
    }
  }, [params.tab, params.subView, params._ts]);

  // Load data according to active tab
  const loadData = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const metaRes = await authorityService.getAuthorityMeta();
      if (metaRes?.data) setMeta(metaRes.data);

      if (activeTab === 'award-authority') {
        const res = await authorityService.getAwardAuthority(manual);
        if (res?.data) {
          setAwardAuthData(res.data);
          setSelectedAwardDesignationIds(res.data.selected_ids || res.data.selectedIds || []);
        }
        setIsLive(res?.isLive || false);
      } else if (activeTab === 'signatory-id-card') {
        const res = await authorityService.getSignatoryIdCard();
        if (res?.data) setSignatoryForm(res.data);
        setIsLive(res?.isLive || false);
      } else if (activeTab === 'college-head') {
        const res = await authorityService.getCollegeHeads();
        if (res?.data) setCollegeHeads(res.data);
        setIsLive(res?.isLive || false);
      } else if (activeTab === 'cas-iqac-authority') {
        const res = await authorityService.getCasIqacAuthority();
        if (res?.data) {
          setCasIqacData(res.data);
          setSelectedCasDesignationIds(res.data.selected_ids || res.data.selectedIds || []);
        }
        setIsLive(res?.isLive || false);
      } else if (activeTab === 'department-head') {
        const res = await authorityService.getDepartmentHeads();
        if (res?.data) setDepartmentHeads(res.data);
        setIsLive(res?.isLive || false);
      } else if (activeTab === 'gpf-withdraw-approval-authority') {
        const res = await authorityService.getGpfWithdrawAuthority();
        if (res?.data) setGpfRows(res.data);
        setIsLive(res?.isLive || false);
      } else if (activeTab === 'increment-approval-authority') {
        const res = await authorityService.getIncrementOfferAuthority();
        if (res?.data) setIncRows(res.data);
        setIsLive(res?.isLive || false);
      } else if (activeTab === 'logistic-complaint-authority') {
        const res = await authorityService.getLogisticComplaintAuthority();
        if (res?.data) setLogisticRows(res.data);
        setIsLive(res?.isLive || false);
      } else if (activeTab === 'leave-approval-authority') {
        const res = await authorityService.getLeaveApprovalAuthorityOverview();
        if (res?.data) setLeaveOverview(res.data);
        if (leaveDetailTier) {
          const tierRes = await authorityService.getLeaveTierAuthority(leaveDetailTier);
          if (tierRes?.data) setLeaveTierList(tierRes.data);
        }
        setIsLive(res?.isLive || false);
      } else if (activeTab === 'resignation-approval-authority') {
        const res = await authorityService.getResignationApprovalAuthority();
        if (res?.data) setResignationRows(res.data);
        setIsLive(res?.isLive || false);
      } else if (activeTab === 'traning-authority') {
        const res = await authorityService.getTraningAuthority();
        if (res?.data) {
          setTrainingData(res.data);
          setSelectedTrainingIds(res.data.selected_ids || res.data.selectedIds || []);
        }
        setIsLive(res?.isLive || false);
      } else if (activeTab === 'transport-head-authority') {
        const res = await authorityService.getTransportHeadAuthority();
        if (res?.data) {
          setTransportData(res.data);
          setSelectedTransportIds(res.data.selected_ids || res.data.selectedIds || []);
        }
        setIsLive(res?.isLive || false);
      } else if (activeTab === 'vehicle-indent-authority') {
        const res = await authorityService.getVehicleIndentAuthority();
        if (res?.data) {
          setVehicleData(res.data);
          setSelectedVehicleIds(res.data.selected_ids || res.data.selectedIds || []);
        }
        setIsLive(res?.isLive || false);
      } else if (activeTab === 'attestation-form-authority') {
        const [schedRes, authRes] = await Promise.all([
          authorityService.getAttestationSchedules(),
          authorityService.getAttestationApprovalAuthority(),
        ]);
        if (schedRes?.data) setAttestationSchedules(schedRes.data);
        if (authRes?.data) setAttestationApproval(authRes.data);
        setIsLive(schedRes?.isLive || authRes?.isLive || false);
      }

      if (manual) showToast('✓ Synced with Authority Database');
    } catch (e) {
      console.log('Error loading authority data:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeTab, leaveDetailTier]);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  // Load Tier detail when user taps 'Click Here' on Leave card
  const handleOpenLeaveTier = async (tierName) => {
    setLoading(true);
    setLeaveDetailTier(tierName);
    const tierKey = tierName.toLowerCase();
    const res = await authorityService.getLeaveTierAuthority(tierKey);
    setLeaveTierList(res.data || AUTHORITY_MOCKS.leaveTierAuthority[tierKey] || []);
    setLeaveFormColleges('');
    setLeaveFormDepartment('');
    setLeaveFormEmployee('');
    setEditingLeaveItem(null);
    setLoading(false);
  };

  // Leave Tier Save / Update Handler
  const handleSaveLeaveTier = async () => {
    if (!leaveFormColleges.trim() || !leaveFormEmployee.trim()) {
      Alert.alert('Required', 'Please fill College and Employee details.');
      return;
    }
    if (leaveDetailTier === 'HOD' && !leaveFormDepartment.trim()) {
      Alert.alert('Required', 'Please enter or select Department.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        college_name: leaveFormColleges,
        department_name: leaveFormDepartment,
        employee_name: leaveFormEmployee,
      };
      if (editingLeaveItem) {
        await authorityService.updateLeaveTierAuthority(leaveDetailTier, editingLeaveItem.id, payload);
        setLeaveTierList((prev) =>
          prev.map((it) => (it.id === editingLeaveItem.id ? { ...it, ...payload } : it))
        );
        showToast(`✓ ${leaveDetailTier} Authority updated.`);
      } else {
        const res = await authorityService.saveLeaveTierAuthority(leaveDetailTier, payload);
        setLeaveTierList((prev) => [
          ...prev,
          { id: res?.data?.id || String(Date.now()), ...payload },
        ]);
        showToast(`✓ ${leaveDetailTier} Authority added.`);
      }
      setLeaveFormColleges('');
      setLeaveFormDepartment('');
      setLeaveFormEmployee('');
      setEditingLeaveItem(null);
    } catch (e) {
      Alert.alert('Error', 'Failed to save leave tier authority.');
    } finally {
      setSubmitting(false);
    }
  };

  // 1. AWARD AUTHORITY HANDLERS
  const filteredActiveAwardDesignations = useMemo(() => {
    const list = awardAuthData.active_designations || awardAuthData.activeDesignations || [];
    const q = search.toLowerCase().trim();
    if (!q) return list;
    return list.filter((item) => (item.name || '').toLowerCase().includes(q));
  }, [awardAuthData, search]);

  const totalAwardRecords = filteredActiveAwardDesignations.length;
  const totalAwardPages = Math.ceil(totalAwardRecords / awardPageSize) || 1;
  const paginatedActiveAwardDesignations = useMemo(() => {
    const start = (awardPage - 1) * awardPageSize;
    return filteredActiveAwardDesignations.slice(start, start + awardPageSize);
  }, [filteredActiveAwardDesignations, awardPage, awardPageSize]);

  const handleSaveAwardAuthority = async () => {
    setSubmitting(true);
    try {
      const res = await authorityService.saveAwardAuthority(selectedAwardDesignationIds);
      const allDes = awardAuthData.all_designations || awardAuthData.allDesignations || meta.designations || [];
      const newActive = allDes
        .filter((d) => selectedAwardDesignationIds.includes(String(d.id)))
        .map((d) => ({
          id: String(d.id),
          name: d.designation_name || d.name,
          designation_id: `#${d.id}`,
          scope: 'Award Review & Approval Authority',
          status: 'Active',
        }))
        .sort((a, b) => (a.name || '').localeCompare(b.name || ''));

      setAwardAuthData((prev) => ({
        ...prev,
        authorized_count: selectedAwardDesignationIds.length,
        authorizedCount: selectedAwardDesignationIds.length,
        active_designations: newActive,
        activeDesignations: newActive,
      }));
      setAwardDesignationPickerOpen(false);
      showToast('✓ ' + (res?.message || 'Award Authority saved.'));
    } catch (e) {
      Alert.alert('Error', 'Failed to save award authority.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevokeAwardAuthority = (item) => {
    Alert.alert(
      'Revoke Authority',
      `Revoke Award Review & Approval Authority from "${item.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Revoke',
          style: 'destructive',
          onPress: async () => {
            await authorityService.revokeAwardAuthority(item.id);
            setSelectedAwardDesignationIds((prev) => prev.filter((id) => id !== String(item.id)));
            setAwardAuthData((prev) => {
              const active = (prev.active_designations || prev.activeDesignations || []).filter(
                (d) => String(d.id) !== String(item.id)
              );
              return {
                ...prev,
                authorized_count: active.length,
                authorizedCount: active.length,
                active_designations: active,
                activeDesignations: active,
              };
            });
            showToast('✓ Authority revoked successfully.');
          },
        },
      ]
    );
  };

  // 2. SIGNATORY ID CARD HANDLERS
  const handlePickSignatoryFile = async (fieldKey) => {
    try {
      const doc = await pickDocument(['image/*', 'application/pdf']);
      if (doc && doc.success) {
        setSignatoryForm((prev) => ({ ...prev, [fieldKey]: doc.name }));
        showToast(`✓ File selected: ${doc.name}`);
      }
    } catch (err) {
      showToast('Error selecting file');
    }
  };

  const handleSaveSignatoryCard = async () => {
    setSubmitting(true);
    try {
      const res = await authorityService.saveSignatoryIdCard(signatoryForm);
      showToast('✓ ' + (res?.message || 'Signatory settings saved.'));
    } catch (e) {
      Alert.alert('Error', 'Failed to save signatory settings.');
    } finally {
      setSubmitting(false);
    }
  };

  // 3. COLLEGE HEAD HANDLERS
  const handleOpenEditCollegeHead = (item) => {
    setEditingCollegeHead(item);
    setCollegeHeadForm({
      college_name: item.college_name || '',
      head_name: item.head_name || '',
    });
    setCollegeHeadModalOpen(true);
  };

  const handleSaveCollegeHead = async () => {
    if (!collegeHeadForm.college_name.trim() || !collegeHeadForm.head_name.trim()) {
      Alert.alert('Required', 'Please fill College Name and Head Name.');
      return;
    }
    setSubmitting(true);
    try {
      if (editingCollegeHead) {
        await authorityService.updateCollegeHead(editingCollegeHead.id, collegeHeadForm);
        setCollegeHeads((prev) =>
          prev.map((it) => (it.id === editingCollegeHead.id ? { ...it, ...collegeHeadForm } : it))
        );
        showToast('✓ College Head updated.');
      } else {
        const res = await authorityService.saveCollegeHead(collegeHeadForm);
        setCollegeHeads((prev) => [...prev, { id: res?.data?.id || String(Date.now()), ...collegeHeadForm }]);
        showToast('✓ College Head assigned.');
      }
      setCollegeHeadModalOpen(false);
      setEditingCollegeHead(null);
    } catch (e) {
      Alert.alert('Error', 'Failed to save college head.');
    } finally {
      setSubmitting(false);
    }
  };

  // 4. CAS / IQAC AUTHORITY HANDLERS
  const handleSaveCasIqacAuthority = async () => {
    setSubmitting(true);
    try {
      const res = await authorityService.saveCasIqacAuthority(selectedCasDesignationIds);
      const allDes = meta.designations || [];
      const updatedList = allDes
        .filter((d) => selectedCasDesignationIds.includes(String(d.id)))
        .map((d) => ({ id: String(d.id), name: d.designation_name || d.name }));
      setCasIqacData({
        selected_ids: selectedCasDesignationIds,
        selectedIds: selectedCasDesignationIds,
        selected_designations: updatedList,
        selectedDesignations: updatedList,
      });
      showToast('✓ ' + (res?.message || 'CAS/IQAC designations saved.'));
    } catch (e) {
      Alert.alert('Error', 'Failed to save CAS/IQAC authority.');
    } finally {
      setSubmitting(false);
    }
  };

  const casSelectedNames = useMemo(() => {
    const list = casIqacData.selected_designations || casIqacData.selectedDesignations || [];
    if (list.length > 0) return list;
    const allDes = meta.designations || [];
    return allDes
      .filter((d) => selectedCasDesignationIds.includes(String(d.id)))
      .map((d) => ({ id: String(d.id), name: d.designation_name || d.name }));
  }, [casIqacData, selectedCasDesignationIds, meta]);

  // 5. DEPARTMENT HEAD HANDLERS
  const handleOpenEditDeptHead = (item) => {
    setEditingDeptHead(item);
    setDeptHeadForm({
      college_name: item.college_name || 'College of Forestry',
      department_name: item.department_name || '',
      head_name: item.head_name || '',
      status: item.status || 'Active',
    });
    setDeptHeadModalOpen(true);
  };

  const handleSaveDeptHead = async () => {
    if (!deptHeadForm.department_name.trim() || !deptHeadForm.head_name.trim()) {
      Alert.alert('Required', 'Please fill Department Name and Head Name.');
      return;
    }
    setSubmitting(true);
    try {
      if (editingDeptHead) {
        await authorityService.updateDepartmentHead(editingDeptHead.id, deptHeadForm);
        setDepartmentHeads((prev) =>
          prev.map((it) => (it.id === editingDeptHead.id ? { ...it, ...deptHeadForm } : it))
        );
        showToast('✓ Department Head updated.');
      } else {
        const res = await authorityService.saveDepartmentHead(deptHeadForm);
        setDepartmentHeads((prev) => [...prev, { id: res?.data?.id || String(Date.now()), ...deptHeadForm }]);
        showToast('✓ Department Head added.');
      }
      setDeptHeadModalOpen(false);
      setEditingDeptHead(null);
    } catch (e) {
      Alert.alert('Error', 'Failed to save department head.');
    } finally {
      setSubmitting(false);
    }
  };

  // 6. GPF WITHDRAW AUTHORITY HANDLERS
  const handleOpenEditGpf = (item) => {
    setEditingGpf(item);
    setGpfForm({
      auth_1: item.auth_1 || 'Accounts Officer',
      auth_2: item.auth_2 || 'Dean',
      auth_3: item.auth_3 || 'Registrar',
      auth_4: item.auth_4 || 'Vice-Chancellor',
    });
    setGpfModalOpen(true);
  };

  const handleSaveGpf = async () => {
    setSubmitting(true);
    try {
      if (editingGpf) {
        await authorityService.updateGpfWithdrawAuthority(editingGpf.id, gpfForm);
        setGpfRows((prev) =>
          prev.map((it) => (it.id === editingGpf.id ? { ...it, ...gpfForm } : it))
        );
        showToast('✓ GPF Authority updated.');
      } else {
        const res = await authorityService.saveGpfWithdrawAuthority(gpfForm);
        setGpfRows((prev) => [...prev, { id: res?.data?.id || String(Date.now()), ...gpfForm }]);
        showToast('✓ GPF Authority saved.');
      }
      setGpfModalOpen(false);
      setEditingGpf(null);
    } catch (e) {
      Alert.alert('Error', 'Failed to save GPF authority.');
    } finally {
      setSubmitting(false);
    }
  };

  // 7. INCREMENT OFFER AUTHORITY HANDLERS
  const handleOpenEditInc = (item) => {
    setEditingInc(item);
    setIncForm({
      auth_1: item.auth_1 || 'Accounts Officer',
      auth_2: item.auth_2 || 'Dean',
      auth_3: item.auth_3 || 'Deputy Finance Controller',
      auth_4: item.auth_4 || 'Comptroller',
      auth_5: item.auth_5 || 'Vice-Chancellor',
    });
    setIncModalOpen(true);
  };

  const handleSaveInc = async () => {
    setSubmitting(true);
    try {
      if (editingInc) {
        await authorityService.updateIncrementOfferAuthority(editingInc.id, incForm);
        setIncRows((prev) =>
          prev.map((it) => (it.id === editingInc.id ? { ...it, ...incForm } : it))
        );
        showToast('✓ Increment Authority updated.');
      } else {
        const res = await authorityService.saveIncrementOfferAuthority(incForm);
        setIncRows((prev) => [...prev, { id: res?.data?.id || String(Date.now()), ...incForm }]);
        showToast('✓ Increment Authority saved.');
      }
      setIncModalOpen(false);
      setEditingInc(null);
    } catch (e) {
      Alert.alert('Error', 'Failed to save increment authority.');
    } finally {
      setSubmitting(false);
    }
  };

  // 8. LOGISTIC COMPLAINT AUTHORITY HANDLERS
  const filteredLogisticRows = useMemo(() => {
    const q = search.toLowerCase().trim();
    return logisticRows.filter((item) => {
      const matchesSearch =
        !q ||
        (item.college_name || '').toLowerCase().includes(q) ||
        (item.complaint_name || '').toLowerCase().includes(q) ||
        (item.I_authority || '').toLowerCase().includes(q) ||
        (item.II_authority || '').toLowerCase().includes(q);

      const matchesCat =
        logisticCategoryFilter === 'All' ||
        (item.complaint_name || '').toLowerCase().includes(logisticCategoryFilter.toLowerCase());

      return matchesSearch && matchesCat;
    });
  }, [logisticRows, search, logisticCategoryFilter]);

  const totalLogisticRecords = filteredLogisticRows.length;
  const totalLogisticPages = Math.ceil(totalLogisticRecords / logisticPageSize) || 1;
  const paginatedLogisticRows = useMemo(() => {
    const start = (logisticPage - 1) * logisticPageSize;
    return filteredLogisticRows.slice(start, start + logisticPageSize);
  }, [filteredLogisticRows, logisticPage, logisticPageSize]);

  const handleOpenEditLogistic = (item) => {
    setEditingLogistic(item);
    setLogisticForm({
      college_name: item.college_name || 'College of Forestry',
      I_authority: item.I_authority || '',
      II_authority: item.II_authority || '',
      complaint_name: item.complaint_name || 'Water',
    });
    setLogisticModalOpen(true);
  };

  const handleSaveLogistic = async () => {
    if (!logisticForm.complaint_name.trim() || !logisticForm.I_authority.trim()) {
      Alert.alert('Required', 'Please fill Complaint Name and I Authority.');
      return;
    }
    setSubmitting(true);
    try {
      if (editingLogistic) {
        await authorityService.updateLogisticComplaintAuthority(editingLogistic.id, logisticForm);
        setLogisticRows((prev) =>
          prev.map((it) => (it.id === editingLogistic.id ? { ...it, ...logisticForm } : it))
        );
        showToast('✓ Logistic Authority updated.');
      } else {
        const res = await authorityService.saveLogisticComplaintAuthority(logisticForm);
        setLogisticRows((prev) => [...prev, { id: res?.data?.id || String(Date.now()), ...logisticForm }]);
        showToast('✓ Logistic Authority added.');
      }
      setLogisticModalOpen(false);
      setEditingLogistic(null);
    } catch (e) {
      Alert.alert('Error', 'Failed to save logistic authority.');
    } finally {
      setSubmitting(false);
    }
  };

  // 10. RESIGNATION AUTHORITY HANDLERS
  const handleOpenEditResignation = (item) => {
    setEditingResignation(item);
    setResignationForm({
      auth_teaching: item.auth_teaching || 'Dean',
      auth_non_teaching: item.auth_non_teaching || 'Registrar',
      final_auth: item.final_auth || 'Vice-Chancellor',
    });
    setResignationModalOpen(true);
  };

  const handleSaveResignation = async () => {
    setSubmitting(true);
    try {
      if (editingResignation) {
        await authorityService.updateResignationApprovalAuthority(editingResignation.id, resignationForm);
        setResignationRows((prev) =>
          prev.map((it) => (it.id === editingResignation.id ? { ...it, ...resignationForm } : it))
        );
        showToast('✓ Resignation Authority updated.');
      } else {
        const res = await authorityService.saveResignationApprovalAuthority(resignationForm);
        setResignationRows((prev) => [...prev, { id: res?.data?.id || String(Date.now()), ...resignationForm }]);
        showToast('✓ Resignation Authority added.');
      }
      setResignationModalOpen(false);
      setEditingResignation(null);
    } catch (e) {
      Alert.alert('Error', 'Failed to save resignation authority.');
    } finally {
      setSubmitting(false);
    }
  };

  // 11. TRANING AUTHORITY HANDLERS
  const handleSaveTrainingAuthority = async () => {
    setSubmitting(true);
    try {
      const res = await authorityService.saveTraningAuthority(selectedTrainingIds);
      const allDes = meta.designations || [];
      const updatedList = allDes
        .filter((d) => selectedTrainingIds.includes(String(d.id)))
        .map((d) => ({ id: String(d.id), name: d.designation_name || d.name }));
      setTrainingData({
        selected_ids: selectedTrainingIds,
        selectedIds: selectedTrainingIds,
        selected_designations: updatedList,
        selectedDesignations: updatedList,
      });
      showToast('✓ ' + (res?.message || 'Training Authority designations saved.'));
    } catch (e) {
      Alert.alert('Error', 'Failed to save training authority.');
    } finally {
      setSubmitting(false);
    }
  };

  const trainingSelectedNames = useMemo(() => {
    const list = trainingData.selected_designations || trainingData.selectedDesignations || [];
    if (list.length > 0) return list;
    const allDes = meta.designations || [];
    return allDes
      .filter((d) => selectedTrainingIds.includes(String(d.id)))
      .map((d) => ({ id: String(d.id), name: d.designation_name || d.name }));
  }, [trainingData, selectedTrainingIds, meta]);

  // 12. TRANSPORT HEAD AUTHORITY HANDLERS
  const handleSaveTransportAuthority = async () => {
    setSubmitting(true);
    try {
      const res = await authorityService.saveTransportHeadAuthority(selectedTransportIds);
      const allDes = meta.designations || [];
      const updatedList = allDes
        .filter((d) => selectedTransportIds.includes(String(d.id)))
        .map((d) => ({ id: String(d.id), name: d.designation_name || d.name }));
      setTransportData({
        selected_ids: selectedTransportIds,
        selectedIds: selectedTransportIds,
        selected_designations: updatedList,
        selectedDesignations: updatedList,
      });
      showToast('✓ ' + (res?.message || 'Transport Head Authority saved.'));
    } catch (e) {
      Alert.alert('Error', 'Failed to save transport head authority.');
    } finally {
      setSubmitting(false);
    }
  };

  const transportSelectedNames = useMemo(() => {
    const list = transportData.selected_designations || transportData.selectedDesignations || [];
    if (list.length > 0) return list;
    const allDes = meta.designations || [];
    return allDes
      .filter((d) => selectedTransportIds.includes(String(d.id)))
      .map((d) => ({ id: String(d.id), name: d.designation_name || d.name }));
  }, [transportData, selectedTransportIds, meta]);

  // 13. VEHICLE INDENT AUTHORITY HANDLERS
  const handleSaveVehicleAuthority = async () => {
    setSubmitting(true);
    try {
      const res = await authorityService.saveVehicleIndentAuthority(selectedVehicleIds);
      const allDes = meta.designations || [];
      const updatedList = allDes
        .filter((d) => selectedVehicleIds.includes(String(d.id)))
        .map((d) => ({ id: String(d.id), name: d.designation_name || d.name }));
      setVehicleData({
        selected_ids: selectedVehicleIds,
        selectedIds: selectedVehicleIds,
        selected_designations: updatedList,
        selectedDesignations: updatedList,
      });
      showToast('✓ ' + (res?.message || 'Vehicle Indent Authority saved.'));
    } catch (e) {
      Alert.alert('Error', 'Failed to save vehicle indent authority.');
    } finally {
      setSubmitting(false);
    }
  };

  const vehicleSelectedNames = useMemo(() => {
    const list = vehicleData.selected_designations || vehicleData.selectedDesignations || [];
    if (list.length > 0) return list;
    const allDes = meta.designations || [];
    return allDes
      .filter((d) => selectedVehicleIds.includes(String(d.id)))
      .map((d) => ({ id: String(d.id), name: d.designation_name || d.name }));
  }, [vehicleData, selectedVehicleIds, meta]);

  // 14. ATTESTATION FORM APPROVAL HANDLERS
  const handleSaveAttestationSchedule = async () => {
    if (!attestationScheduleForm.start_date || !attestationScheduleForm.end_date) {
      Alert.alert('Required Fields', 'Please select both start date and end date.');
      return;
    }
    setSubmitting(true);
    try {
      if (editingScheduleId) {
        await authorityService.updateAttestationSchedule(editingScheduleId, attestationScheduleForm);
        setAttestationSchedules((prev) =>
          prev.map((it) => (it.id === editingScheduleId ? { ...it, ...attestationScheduleForm } : it))
        );
        showToast('✓ Attestation schedule updated successfully.');
      } else {
        const res = await authorityService.saveAttestationSchedule(attestationScheduleForm);
        setAttestationSchedules((prev) => [
          ...prev,
          { id: res?.data?.id || String(Date.now()), ...attestationScheduleForm, status: 'Active' },
        ]);
        showToast('✓ Attestation schedule added successfully.');
      }
      setEditingScheduleId(null);
    } catch (e) {
      Alert.alert('Error', 'Failed to save attestation schedule.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSchedule = (item) => {
    setEditingScheduleId(item.id);
    setAttestationScheduleForm({
      schedule_type: item.schedule_type || 'Registrar',
      start_date: item.start_date || '',
      end_date: item.end_date || '',
    });
  };

  const handleDeleteSchedule = async (id) => {
    Alert.alert('Confirm Delete', 'Are you sure you want to remove this attestation schedule?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await authorityService.deleteAttestationSchedule(id);
            setAttestationSchedules((prev) => prev.filter((it) => it.id !== id));
            showToast('✓ Attestation schedule deleted.');
          } catch (e) {
            Alert.alert('Error', 'Failed to delete schedule.');
          }
        },
      },
    ]);
  };

  const handleSaveAttestationApproval = async () => {
    setSubmitting(true);
    try {
      await authorityService.saveAttestationApprovalAuthority(attestationAuthForm);
      setAttestationApproval({
        id: '1',
        college_name: attestationAuthForm.college_name,
        employee_name: attestationAuthForm.employee_name,
        designation: 'Joint Director / Registrar Representative',
        status: 'Active',
      });
      showToast('✓ Attestation Approval Authority updated.');
    } catch (e) {
      Alert.alert('Error', 'Failed to save attestation authority.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {toastMessage && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {/* Top Header */}
      <View style={styles.topHeader}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerMainTitle}>Authority</Text>
            <Text style={styles.headerSub}>UUHF HRMS ENTERPRISE PORTAL</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <View style={[styles.livePill, { backgroundColor: isLive ? '#064E3B' : '#78350F' }]}>
            <View style={[styles.liveDot, { backgroundColor: isLive ? '#34D399' : '#FBBF24' }]} />
            <Text style={[styles.liveText, { color: isLive ? '#34D399' : '#FBBF24' }]}>
              {isLive ? 'LIVE' : 'CACHE'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.refreshIconBtn}
            onPress={() => loadData(true)}
            disabled={refreshing}
            activeOpacity={0.7}
          >
            <Ionicons name="refresh" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Horizontal Sub-Tabs Bar (Scrollable for all 13 sub-screens) */}
      <View style={styles.tabsNavContainer}>
        <ScrollView
          ref={tabsScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsNavScroll}
        >
          {AUTHORITY_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.subTabPill, active && styles.subTabPillActive]}
                onPress={() => {
                  setActiveTab(tab.id);
                  setLeaveDetailTier(null);
                  setAttestationSubView(null);
                  setSearch('');
                }}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={tab.icon}
                  size={15}
                  color={active ? '#FFFFFF' : '#94A3B8'}
                />
                <Text style={[styles.subTabPillText, active && styles.subTabPillTextActive]}>
                  {tab.title}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Main Body */}
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor="#6366F1"
            colors={['#6366F1']}
          />
        }
      >
        {/* ======================================================== */}
        {/* PAGE 1: AWARD AUTHORITY (SCREENSHOT 1)                  */}
        {/* ======================================================== */}
        {activeTab === 'award-authority' && (
          <View style={{ gap: 16 }}>
            <View style={styles.purpleBanner}>
              <View style={styles.bannerRow}>
                <View style={styles.bannerIconBox}>
                  <Ionicons name="trophy" size={24} color="#6366F1" />
                </View>
                <View style={styles.bannerTextBox}>
                  <Text style={styles.bannerTitle}>Award Authority Management</Text>
                  <Text style={styles.bannerSubtitle}>
                    Configure which designations have approval and review permissions for employee award applications
                  </Text>
                </View>
              </View>
              <View style={styles.bannerBadgesRow}>
                <View style={styles.bannerBadgePill}>
                  <Ionicons name="shield-checkmark" size={13} color="#FFFFFF" />
                  <Text style={styles.bannerBadgeText}>
                    {awardAuthData.authorized_count || awardAuthData.authorizedCount || selectedAwardDesignationIds.length} Authorized Designations
                  </Text>
                </View>
                <View style={styles.bannerBadgePill}>
                  <Ionicons name="list" size={13} color="#FFFFFF" />
                  <Text style={styles.bannerBadgeText}>
                    {awardAuthData.total_designations || awardAuthData.totalDesignations || 129} Total Designations
                  </Text>
                </View>
              </View>
            </View>

            {/* Card 1: Configure Award Approving Designations */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.cardTitleWithIcon}>
                  <Ionicons name="options-outline" size={18} color="#4338CA" />
                  <Text style={styles.cardTitle}>Configure Award Approving Designations</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <TouchableOpacity
                    onPress={() => {
                      const allIds = (awardAuthData.all_designations || awardAuthData.allDesignations || meta.designations || []).map((d) => String(d.id));
                      setSelectedAwardDesignationIds(allIds);
                    }}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="checkbox-outline" size={14} color="#6366F1" />
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#6366F1' }}>Select All</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setSelectedAwardDesignationIds([])}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="square-outline" size={14} color="#64748B" />
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#64748B' }}>Deselect All</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <Text style={styles.cardDesc}>
                Select designations from the list below to grant or update authority for award approvals.
              </Text>

              <Text style={styles.fieldLabel}>Select Authorized Designations *</Text>
              <TouchableOpacity
                style={styles.pickerTriggerBox}
                onPress={() => setAwardDesignationPickerOpen((prev) => !prev)}
                activeOpacity={0.8}
              >
                <Text style={styles.pickerTriggerText}>
                  {selectedAwardDesignationIds.length > 0
                    ? `${selectedAwardDesignationIds.length} items selected`
                    : 'Select Designations...'}
                </Text>
                <Ionicons
                  name={awardDesignationPickerOpen ? "chevron-up" : "chevron-down"}
                  size={18}
                  color="#64748B"
                />
              </TouchableOpacity>

              {/* Inline expandable search & selection box matching Screenshot 1 */}
              {awardDesignationPickerOpen && (
                <View style={styles.dropdownExpandBox}>
                  <View style={styles.dropdownSearchRow}>
                    <Ionicons name="search" size={15} color="#94A3B8" />
                    <TextInput
                      style={styles.dropdownSearchInput}
                      placeholder="Search..."
                      placeholderTextColor="#94A3B8"
                      value={awardPickerSearch}
                      onChangeText={setAwardPickerSearch}
                    />
                    {awardPickerSearch.length > 0 && (
                      <TouchableOpacity onPress={() => setAwardPickerSearch('')}>
                        <Ionicons name="close-circle" size={16} color="#94A3B8" />
                      </TouchableOpacity>
                    )}
                  </View>

                  <View style={styles.dropdownActionsRow}>
                    <TouchableOpacity
                      style={[styles.dropdownActionBtn, styles.dropdownActionBtnBorder]}
                      onPress={() => {
                        const allIds = (awardAuthData.all_designations || awardAuthData.allDesignations || meta.designations || []).map((d) => String(d.id));
                        setSelectedAwardDesignationIds(allIds);
                      }}
                    >
                      <Text style={styles.dropdownActionBtnText}>Select All</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.dropdownActionBtn}
                      onPress={() => setSelectedAwardDesignationIds([])}
                    >
                      <Text style={styles.dropdownActionBtnText}>Deselect All</Text>
                    </TouchableOpacity>
                  </View>

                  <ScrollView style={{ maxHeight: 220 }} nestedScrollEnabled>
                    {(awardAuthData.all_designations || awardAuthData.allDesignations || meta.designations || [])
                      .filter((des) =>
                        (des.designation_name || des.name || '')
                          .toLowerCase()
                          .includes(awardPickerSearch.toLowerCase().trim())
                      )
                      .map((des) => {
                        const isSelected = selectedAwardDesignationIds.includes(String(des.id));
                        return (
                          <TouchableOpacity
                            key={des.id}
                            style={styles.dropdownItemRow}
                            onPress={() => {
                              if (isSelected) {
                                setSelectedAwardDesignationIds((prev) => prev.filter((id) => id !== String(des.id)));
                              } else {
                                setSelectedAwardDesignationIds((prev) => [...prev, String(des.id)]);
                              }
                            }}
                            activeOpacity={0.7}
                          >
                            <Ionicons
                              name={isSelected ? 'checkbox' : 'square-outline'}
                              size={18}
                              color={isSelected ? '#6366F1' : '#CBD5E1'}
                            />
                            <Text style={[styles.dropdownItemText, isSelected && styles.dropdownItemTextSelected]}>
                              {des.designation_name || des.name}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                  </ScrollView>
                </View>
              )}

              <View style={styles.infoTipRow}>
                <Ionicons name="information-circle" size={16} color="#3B82F6" />
                <Text style={styles.infoTipText}>
                  Employees holding these designations will have authority to review and sanction employee awards.
                </Text>
              </View>

              <View style={styles.formActionsRow}>
                <TouchableOpacity
                  style={styles.primaryActionBtn}
                  onPress={handleSaveAwardAuthority}
                  disabled={submitting}
                  activeOpacity={0.8}
                >
                  <Ionicons name="save-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.primaryActionBtnText}>Save Authority Configuration</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.secondaryActionBtn}
                  onPress={() => {
                    setSelectedAwardDesignationIds(AUTHORITY_MOCKS.awardAuthority.selectedIds || []);
                    setAwardDesignationPickerOpen(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Ionicons name="refresh" size={15} color="#475569" />
                  <Text style={styles.secondaryActionBtnText}>Reset</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Card 2: Active Award Authority Designations (CARD VIEW) */}
            <View style={styles.sectionHeaderCard}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.cardTitleWithIcon}>
                  <Ionicons name="people-outline" size={20} color="#4338CA" />
                  <Text style={styles.cardTitle}>Active Award Authority Designations</Text>
                </View>
                <View style={styles.statusPillActive}>
                  <View style={styles.activeDotGreen} />
                  <Text style={styles.statusPillActiveText}>
                    {filteredActiveAwardDesignations.length} Active
                  </Text>
                </View>
              </View>
              <Text style={styles.cardDesc}>
                List of all designations currently granted award sanction and review authority
              </Text>

              <View style={styles.tableToolsRow}>
                <View style={styles.searchBarFlex}>
                  <Ionicons name="search" size={16} color="#94A3B8" />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search active designation..."
                    placeholderTextColor="#94A3B8"
                    value={search}
                    onChangeText={setSearch}
                  />
                  {search.length > 0 && (
                    <TouchableOpacity onPress={() => setSearch('')}>
                      <Ionicons name="close-circle" size={16} color="#94A3B8" />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>

            {/* List of Cards */}
            <View style={styles.cardsListContainer}>
              {filteredActiveAwardDesignations.length === 0 ? (
                <View style={styles.emptyCardBox}>
                  <Ionicons name="shield-outline" size={40} color="#CBD5E1" />
                  <Text style={styles.emptyCardTitle}>No Designations Found</Text>
                  <Text style={styles.emptyCardSubtitle}>No active award authorities match your search query.</Text>
                </View>
              ) : (
                paginatedActiveAwardDesignations.map((item, idx) => {
                  const serial = (awardPage - 1) * awardPageSize + idx + 1;
                  return (
                    <View key={item.id || idx} style={styles.designationCard}>
                      {/* Top Row: Index Badge, Briefcase, Name & ID, and Revoke/Trash button */}
                      <View style={styles.designationCardTop}>
                        <View style={styles.designationCardLeft}>
                          <View style={styles.serialCircle}>
                            <Text style={styles.serialCircleText}>{serial}</Text>
                          </View>
                          <View style={styles.briefcaseBox}>
                            <Ionicons name="briefcase-outline" size={16} color="#4F46E5" />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.cardDesignationName}>{item.name}</Text>
                            <Text style={styles.cardDesignationId}>Designation ID: #{item.id || item.designation_id}</Text>
                          </View>
                        </View>
                        <TouchableOpacity
                          style={styles.cardRevokeBtn}
                          onPress={() => handleRevokeAwardAuthority(item)}
                          activeOpacity={0.7}
                        >
                          <Ionicons name="trash-outline" size={16} color="#DC2626" />
                        </TouchableOpacity>
                      </View>

                      {/* Card Divider */}
                      <View style={styles.cardDivider} />

                      {/* Bottom Row: Scope Badge & Active Status Pill */}
                      <View style={styles.designationCardBottom}>
                        <View style={styles.scopeBadge}>
                          <Ionicons name="checkmark-circle" size={15} color="#2563EB" />
                          <Text style={styles.scopeBadgeText}>
                            {item.scope || 'Award Review & Approval Authority'}
                          </Text>
                        </View>
                        <View style={styles.statusPillActive}>
                          <View style={styles.activeDotGreen} />
                          <Text style={styles.statusPillActiveText}>{item.status || 'Active'}</Text>
                        </View>
                      </View>
                    </View>
                  );
                })
              )}
            </View>

            {totalAwardRecords > 0 && (
              <PaginationBar
                currentPage={awardPage}
                totalPages={totalAwardPages}
                totalRecords={totalAwardRecords}
                pageSize={awardPageSize}
                onPageChange={(page) => setAwardPage(page)}
                onPageSizeChange={(size) => {
                  setAwardPageSize(size);
                  setAwardPage(1);
                }}
              />
            )}
          </View>
        )}

        {/* ======================================================== */}
        {/* PAGE 2: SIGNATORY ID CARD (SCREENSHOT 2)                */}
        {/* ======================================================== */}
        {activeTab === 'signatory-id-card' && (
          <View style={{ gap: 16 }}>
            <View style={styles.purpleBanner}>
              <View style={styles.bannerRow}>
                <View style={styles.bannerIconBox}>
                  <Ionicons name="card" size={24} color="#6366F1" />
                </View>
                <View style={styles.bannerTextBox}>
                  <Text style={styles.bannerTitle}>Signatory ID Card</Text>
                  <Text style={styles.bannerSubtitle}>
                    Upload signatures shown above the labels on the employee ID card.
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.backToProfileBtn}
                onPress={() => router.back()}
                activeOpacity={0.8}
              >
                <Ionicons name="arrow-back" size={14} color="#6366F1" />
                <Text style={styles.backToProfileBtnText}>Back to Profile</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <Text style={styles.fieldLabel}>Institution Name</Text>
              <TextInput
                style={styles.textInput}
                value={signatoryForm.institution_name}
                onChangeText={(v) => setSignatoryForm((p) => ({ ...p, institution_name: v }))}
                placeholder="Institution Name"
              />

              <Text style={styles.fieldLabel}>College Name</Text>
              <TextInput
                style={[styles.textInput, { minHeight: 60 }]}
                value={signatoryForm.college_name}
                multiline
                onChangeText={(v) => setSignatoryForm((p) => ({ ...p, college_name: v }))}
                placeholder="Full College / University Address"
              />

              <View style={styles.rowTwoCols}>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.fieldLabel}>Card Tagline</Text>
                  <TextInput
                    style={styles.textInput}
                    value={signatoryForm.card_tagline}
                    onChangeText={(v) => setSignatoryForm((p) => ({ ...p, card_tagline: v }))}
                  />
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.fieldLabel}>Authorized Signatory Text</Text>
                  <TextInput
                    style={styles.textInput}
                    value={signatoryForm.authorized_signatory_text}
                    onChangeText={(v) => setSignatoryForm((p) => ({ ...p, authorized_signatory_text: v }))}
                  />
                </View>
              </View>

              <Text style={styles.fieldLabel}>Card Title</Text>
              <TextInput
                style={styles.textInput}
                value={signatoryForm.card_title}
                onChangeText={(v) => setSignatoryForm((p) => ({ ...p, card_title: v }))}
              />

              {/* Upload 1: University Logo */}
              <View style={styles.uploadBoxSection}>
                <Text style={styles.fieldLabel}>University Logo</Text>
                <View style={styles.filePickerRow}>
                  <TouchableOpacity
                    style={styles.chooseFileBtn}
                    onPress={() => handlePickSignatoryFile('university_logo')}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.chooseFileBtnText}>Choose File</Text>
                  </TouchableOpacity>
                  <Text style={styles.fileNamePreviewText} numberOfLines={1}>
                    {signatoryForm.university_logo || 'No file chosen'}
                  </Text>
                </View>
                <Text style={styles.uploadHint}>Upload the university logo.</Text>
                {!!signatoryForm.university_logo && (
                  <Text style={styles.uploadedTag}>Uploaded: {signatoryForm.university_logo}</Text>
                )}
              </View>

              {/* Upload 2: Uttarakhand Govt Logo */}
              <View style={styles.uploadBoxSection}>
                <Text style={styles.fieldLabel}>Uttarakhand Govt Logo</Text>
                <View style={styles.filePickerRow}>
                  <TouchableOpacity
                    style={styles.chooseFileBtn}
                    onPress={() => handlePickSignatoryFile('uttarakhand_govt_logo')}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.chooseFileBtnText}>Choose File</Text>
                  </TouchableOpacity>
                  <Text style={styles.fileNamePreviewText} numberOfLines={1}>
                    {signatoryForm.uttarakhand_govt_logo || 'No file chosen'}
                  </Text>
                </View>
                <Text style={styles.uploadHint}>Upload the Uttarakhand govt logo.</Text>
                {!!signatoryForm.uttarakhand_govt_logo && (
                  <Text style={styles.uploadedTag}>Uploaded: {signatoryForm.uttarakhand_govt_logo}</Text>
                )}
              </View>

              {/* Upload 3: Registrar / Issuing Authority Signature */}
              <View style={styles.signatureCardBox}>
                <Text style={styles.sigCardTitle}>Registrar / Issuing Authority Signature</Text>
                <Text style={styles.sigCardSub}>
                  This image appears above "Registrar, VCSG UUHF (Issuing Authority)".
                </Text>
                <View style={styles.filePickerRow}>
                  <TouchableOpacity
                    style={styles.chooseFileBtn}
                    onPress={() => handlePickSignatoryFile('authority_signature')}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.chooseFileBtnText}>Choose File</Text>
                  </TouchableOpacity>
                  <Text style={styles.fileNamePreviewText} numberOfLines={1}>
                    {signatoryForm.authority_signature || 'No file chosen'}
                  </Text>
                </View>
                {!!signatoryForm.authority_signature && (
                  <Text style={styles.uploadedTag}>Uploaded: {signatoryForm.authority_signature}</Text>
                )}
              </View>

              <TouchableOpacity
                style={[styles.primaryActionBtn, { alignSelf: 'flex-start', marginTop: 10 }]}
                onPress={handleSaveSignatoryCard}
                disabled={submitting}
                activeOpacity={0.8}
              >
                <Ionicons name="save" size={16} color="#FFFFFF" />
                <Text style={styles.primaryActionBtnText}>Save Signatures</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ======================================================== */}
        {/* PAGE 3: COLLEGE HEAD                                    */}
        {/* ======================================================== */}
        {activeTab === 'college-head' && (
          <View style={{ gap: 16 }}>
            <View style={styles.purpleBanner}>
              <View style={styles.bannerRow}>
                <View style={styles.bannerIconBox}>
                  <Ionicons name="business" size={24} color="#6366F1" />
                </View>
                <View style={styles.bannerTextBox}>
                  <Text style={styles.bannerTitle}>College Head</Text>
                  <Text style={styles.bannerSubtitle}>Manage and view details for College Head</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.bannerActionGreenBtn}
                onPress={() => {
                  setEditingCollegeHead(null);
                  setCollegeHeadForm({ college_name: 'College of Forestry', head_name: '' });
                  setCollegeHeadModalOpen(true);
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="add" size={16} color="#FFFFFF" />
                <Text style={styles.bannerActionGreenBtnText}>+ Add College Head</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.cardsListContainer}>
              {collegeHeads.map((item, idx) => (
                <View key={item.id || idx} style={styles.designationCard}>
                  <View style={styles.designationCardTop}>
                    <View style={styles.designationCardLeft}>
                      <View style={styles.serialCircle}>
                        <Text style={styles.serialCircleText}>{idx + 1}</Text>
                      </View>
                      <View style={styles.briefcaseBox}>
                        <Ionicons name="business-outline" size={16} color="#4F46E5" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardDesignationName}>{item.college_name}</Text>
                        <Text style={styles.cardDesignationId}>College / Faculty Unit</Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      style={styles.cardEditBtn}
                      onPress={() => handleOpenEditCollegeHead(item)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="create-outline" size={16} color="#6366F1" />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.cardDivider} />

                  <View style={styles.designationCardBottom}>
                    <View style={styles.scopeBadge}>
                      <Ionicons name="person-outline" size={14} color="#2563EB" />
                      <Text style={styles.scopeBadgeText}>
                        Head: {item.head_name || 'Not Appointed'}
                      </Text>
                    </View>
                    <View style={styles.statusPillActive}>
                      <View style={styles.activeDotGreen} />
                      <Text style={styles.statusPillActiveText}>Appointed</Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ======================================================== */}
        {/* PAGE 4: CAS / IQAC AUTHORITY                            */}
        {/* ======================================================== */}
        {activeTab === 'cas-iqac-authority' && (
          <View style={{ gap: 16 }}>
            <View style={styles.purpleBanner}>
              <View style={styles.bannerRow}>
                <View style={styles.bannerIconBox}>
                  <Ionicons name="ribbon" size={24} color="#6366F1" />
                </View>
                <View style={styles.bannerTextBox}>
                  <Text style={styles.bannerTitle}>CAS/IQAC Authority</Text>
                  <Text style={styles.bannerSubtitle}>
                    Configure which designations have CAS/IQAC approval permissions
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.fieldLabel}>Select Authorized Designations *</Text>
              <TouchableOpacity
                style={styles.pickerTriggerBox}
                onPress={() => setCasDesignationPickerOpen(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.pickerTriggerText} numberOfLines={1}>
                  {casSelectedNames.length > 0
                    ? `${casSelectedNames.length} Designations Authorized`
                    : 'Select Designations...'}
                </Text>
                <Ionicons name="chevron-down" size={18} color="#64748B" />
              </TouchableOpacity>

              {casSelectedNames.length > 0 && (
                <View style={styles.selectedTagsContainer}>
                  {casSelectedNames.map((des) => (
                    <View key={des.id} style={styles.selectedTagPill}>
                      <Ionicons name="checkmark-circle" size={13} color="#4F46E5" />
                      <Text style={styles.selectedTagPillText}>{des.name}</Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.formButtonsRowRight}>
                <TouchableOpacity
                  style={styles.secondaryActionBtn}
                  onPress={() => setSelectedCasDesignationIds(AUTHORITY_MOCKS.casIqacAuthority.selectedIds || [])}
                  activeOpacity={0.7}
                >
                  <Text style={styles.secondaryActionBtnText}>Reset</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.primaryActionBtn}
                  onPress={handleSaveCasIqacAuthority}
                  disabled={submitting}
                  activeOpacity={0.8}
                >
                  <Text style={styles.primaryActionBtnText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.sectionHeaderCard}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.cardTitleWithIcon}>
                  <Ionicons name="ribbon-outline" size={18} color="#4338CA" />
                  <Text style={styles.cardTitle}>List of Selected Designations</Text>
                </View>
                <View style={styles.statusPillActive}>
                  <View style={styles.activeDotGreen} />
                  <Text style={styles.statusPillActiveText}>{casSelectedNames.length} Active</Text>
                </View>
              </View>
            </View>

            <View style={styles.cardsListContainer}>
              {casSelectedNames.length === 0 ? (
                <View style={styles.emptyCardBox}>
                  <Ionicons name="ribbon-outline" size={40} color="#CBD5E1" />
                  <Text style={styles.emptyCardTitle}>No Designations Selected</Text>
                  <Text style={styles.emptyCardSubtitle}>Use the dropdown above to grant CAS/IQAC approval permissions.</Text>
                </View>
              ) : (
                casSelectedNames.map((item, idx) => (
                  <View key={item.id || idx} style={styles.designationCard}>
                    <View style={styles.designationCardTop}>
                      <View style={styles.designationCardLeft}>
                        <View style={styles.serialCircle}>
                          <Text style={styles.serialCircleText}>{idx + 1}</Text>
                        </View>
                        <View style={styles.briefcaseBox}>
                          <Ionicons name="ribbon-outline" size={16} color="#4F46E5" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cardDesignationName}>{item.name}</Text>
                          <Text style={styles.cardDesignationId}>Designation ID: #{item.id || item.designation_id || idx + 1}</Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.cardDivider} />

                    <View style={styles.designationCardBottom}>
                      <View style={styles.scopeBadge}>
                        <Ionicons name="checkmark-circle" size={14} color="#2563EB" />
                        <Text style={styles.scopeBadgeText}>CAS / IQAC Approval Authority</Text>
                      </View>
                      <View style={styles.statusPillActive}>
                        <View style={styles.activeDotGreen} />
                        <Text style={styles.statusPillActiveText}>Active</Text>
                      </View>
                    </View>
                  </View>
                ))
              )}
            </View>
          </View>
        )}

        {/* ======================================================== */}
        {/* PAGE 5: DEPARTMENT HEAD                                 */}
        {/* ======================================================== */}
        {activeTab === 'department-head' && (
          <View style={{ gap: 16 }}>
            <View style={styles.purpleBanner}>
              <View style={styles.bannerRow}>
                <View style={styles.bannerIconBox}>
                  <Ionicons name="git-network" size={24} color="#6366F1" />
                </View>
                <View style={styles.bannerTextBox}>
                  <Text style={styles.bannerTitle}>Department Head</Text>
                  <Text style={styles.bannerSubtitle}>Manage and view details for Department Head</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.bannerActionGreenBtn}
                onPress={() => {
                  setEditingDeptHead(null);
                  setDeptHeadForm({
                    college_name: 'College of Forestry',
                    department_name: 'Silviculture & Agroforestry',
                    head_name: '',
                    status: 'Active',
                  });
                  setDeptHeadModalOpen(true);
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="add" size={16} color="#FFFFFF" />
                <Text style={styles.bannerActionGreenBtnText}>+ Add Department Head</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.cardsListContainer}>
              {departmentHeads.map((item, idx) => (
                <View key={item.id || idx} style={styles.designationCard}>
                  <View style={styles.designationCardTop}>
                    <View style={styles.designationCardLeft}>
                      <View style={styles.serialCircle}>
                        <Text style={styles.serialCircleText}>{idx + 1}</Text>
                      </View>
                      <View style={styles.briefcaseBox}>
                        <Ionicons name="git-network-outline" size={16} color="#4F46E5" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardDesignationName}>{item.department_name}</Text>
                        <Text style={styles.cardDesignationId}>{item.college_name}</Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      style={styles.cardEditBtn}
                      onPress={() => handleOpenEditDeptHead(item)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="create-outline" size={16} color="#6366F1" />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.cardDivider} />

                  <View style={styles.designationCardBottom}>
                    <View style={styles.scopeBadge}>
                      <Ionicons name="person-outline" size={14} color="#2563EB" />
                      <Text style={styles.scopeBadgeText}>
                        Head: {item.head_name || 'Not Assigned'}
                      </Text>
                    </View>
                    <View style={styles.statusPillActive}>
                      <View style={styles.activeDotGreen} />
                      <Text style={styles.statusPillActiveText}>{item.status || 'Active'}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ======================================================== */}
        {/* PAGE 6: GPF WITHDRAW APPROVAL AUTHORITY                 */}
        {/* ======================================================== */}
        {activeTab === 'gpf-withdraw-approval-authority' && (
          <View style={{ gap: 16 }}>
            <View style={styles.purpleBanner}>
              <View style={styles.bannerRow}>
                <View style={styles.bannerIconBox}>
                  <Ionicons name="wallet" size={24} color="#6366F1" />
                </View>
                <View style={styles.bannerTextBox}>
                  <Text style={styles.bannerTitle}>GPF Withdraw Approval Authority</Text>
                  <Text style={styles.bannerSubtitle}>Manage and view details for GPF Withdraw Approval Authority</Text>
                </View>
              </View>
            </View>

            <View style={styles.cardsListContainer}>
              {gpfRows.map((item, idx) => (
                <View key={item.id || idx} style={styles.designationCard}>
                  <View style={styles.designationCardTop}>
                    <View style={styles.designationCardLeft}>
                      <View style={styles.serialCircle}>
                        <Text style={styles.serialCircleText}>{idx + 1}</Text>
                      </View>
                      <View style={styles.briefcaseBox}>
                        <Ionicons name="wallet-outline" size={16} color="#4F46E5" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardDesignationName}>GPF 4-Tier Approval Workflow</Text>
                        <Text style={styles.cardDesignationId}>Provident Fund Sanction Matrix</Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      style={styles.cardEditBtn}
                      onPress={() => handleOpenEditGpf(item)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="create-outline" size={16} color="#6366F1" />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.cardDivider} />

                  <View style={styles.stepperContainer}>
                    {/* Step 1 */}
                    <View style={styles.stepRow}>
                      <View style={styles.stepIndicatorCol}>
                        <View style={styles.stepCircle}>
                          <Text style={styles.stepCircleText}>1</Text>
                        </View>
                        <View style={styles.stepConnectorLine} />
                      </View>
                      <View style={styles.stepContentCard}>
                        <View style={styles.stepContentHeader}>
                          <Text style={styles.stepTierBadge}>I Authority</Text>
                          <Text style={styles.stepTierRoleHint}>First Level Sanction</Text>
                        </View>
                        <Text style={styles.stepPersonName}>{item.auth_1 || 'Accounts Officer'}</Text>
                      </View>
                    </View>

                    {/* Step 2 */}
                    <View style={styles.stepRow}>
                      <View style={styles.stepIndicatorCol}>
                        <View style={styles.stepCircle}>
                          <Text style={styles.stepCircleText}>2</Text>
                        </View>
                        <View style={styles.stepConnectorLine} />
                      </View>
                      <View style={styles.stepContentCard}>
                        <View style={styles.stepContentHeader}>
                          <Text style={styles.stepTierBadge}>II Authority</Text>
                          <Text style={styles.stepTierRoleHint}>College / Faculty Head</Text>
                        </View>
                        <Text style={styles.stepPersonName}>{item.auth_2 || 'Dean'}</Text>
                      </View>
                    </View>

                    {/* Step 3 */}
                    <View style={styles.stepRow}>
                      <View style={styles.stepIndicatorCol}>
                        <View style={styles.stepCircle}>
                          <Text style={styles.stepCircleText}>3</Text>
                        </View>
                        <View style={styles.stepConnectorLine} />
                      </View>
                      <View style={styles.stepContentCard}>
                        <View style={styles.stepContentHeader}>
                          <Text style={styles.stepTierBadge}>III Authority</Text>
                          <Text style={styles.stepTierRoleHint}>University Administration</Text>
                        </View>
                        <Text style={styles.stepPersonName}>{item.auth_3 || 'Registrar'}</Text>
                      </View>
                    </View>

                    {/* Step 4 (Final) */}
                    <View style={styles.stepRow}>
                      <View style={styles.stepIndicatorCol}>
                        <View style={[styles.stepCircle, { backgroundColor: '#4F46E5', borderColor: '#4338CA' }]}>
                          <Ionicons name="shield-checkmark" size={13} color="#FFFFFF" />
                        </View>
                      </View>
                      <View style={[styles.stepContentCard, styles.stepContentCardFinal]}>
                        <View style={styles.stepContentHeader}>
                          <View style={styles.finalAuthorityBadge}>
                            <Ionicons name="ribbon" size={12} color="#FFFFFF" />
                            <Text style={styles.finalAuthorityBadgeText}>IV Authority (Final)</Text>
                          </View>
                          <Text style={styles.stepTierRoleHint}>Ultimate Sanction</Text>
                        </View>
                        <Text style={styles.stepPersonNameFinal}>{item.auth_4 || 'Vice-Chancellor'}</Text>
                      </View>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ======================================================== */}
        {/* PAGE 7: INCREMENT OFFER APPROVAL AUTHORITY              */}
        {/* ======================================================== */}
        {activeTab === 'increment-approval-authority' && (
          <View style={{ gap: 16 }}>
            <View style={styles.purpleBanner}>
              <View style={styles.bannerRow}>
                <View style={styles.bannerIconBox}>
                  <Ionicons name="trending-up" size={24} color="#6366F1" />
                </View>
                <View style={styles.bannerTextBox}>
                  <Text style={styles.bannerTitle}>Increment Offer Approval Authority</Text>
                  <Text style={styles.bannerSubtitle}>Manage and view details for Increment Offer Approval Authority</Text>
                </View>
              </View>
            </View>

            <View style={styles.cardsListContainer}>
              {incRows.map((item, idx) => (
                <View key={item.id || idx} style={styles.designationCard}>
                  <View style={styles.designationCardTop}>
                    <View style={styles.designationCardLeft}>
                      <View style={styles.serialCircle}>
                        <Text style={styles.serialCircleText}>{idx + 1}</Text>
                      </View>
                      <View style={styles.briefcaseBox}>
                        <Ionicons name="trending-up-outline" size={16} color="#4F46E5" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardDesignationName}>Increment Offer Approval Workflow</Text>
                        <Text style={styles.cardDesignationId}>5-Tier Sanction Matrix</Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      style={styles.cardEditBtn}
                      onPress={() => handleOpenEditInc(item)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="create-outline" size={16} color="#6366F1" />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.cardDivider} />

                  <View style={styles.stepperContainer}>
                    {/* Step 1 */}
                    <View style={styles.stepRow}>
                      <View style={styles.stepIndicatorCol}>
                        <View style={styles.stepCircle}>
                          <Text style={styles.stepCircleText}>1</Text>
                        </View>
                        <View style={styles.stepConnectorLine} />
                      </View>
                      <View style={styles.stepContentCard}>
                        <View style={styles.stepContentHeader}>
                          <Text style={styles.stepTierBadge}>I Authority</Text>
                          <Text style={styles.stepTierRoleHint}>Audit & Initial Check</Text>
                        </View>
                        <Text style={styles.stepPersonName}>{item.auth_1 || 'Accounts Officer'}</Text>
                      </View>
                    </View>

                    {/* Step 2 */}
                    <View style={styles.stepRow}>
                      <View style={styles.stepIndicatorCol}>
                        <View style={styles.stepCircle}>
                          <Text style={styles.stepCircleText}>2</Text>
                        </View>
                        <View style={styles.stepConnectorLine} />
                      </View>
                      <View style={styles.stepContentCard}>
                        <View style={styles.stepContentHeader}>
                          <Text style={styles.stepTierBadge}>II Authority</Text>
                          <Text style={styles.stepTierRoleHint}>Faculty Recommendation</Text>
                        </View>
                        <Text style={styles.stepPersonName}>{item.auth_2 || 'Dean'}</Text>
                      </View>
                    </View>

                    {/* Step 3 */}
                    <View style={styles.stepRow}>
                      <View style={styles.stepIndicatorCol}>
                        <View style={styles.stepCircle}>
                          <Text style={styles.stepCircleText}>3</Text>
                        </View>
                        <View style={styles.stepConnectorLine} />
                      </View>
                      <View style={styles.stepContentCard}>
                        <View style={styles.stepContentHeader}>
                          <Text style={styles.stepTierBadge}>III Authority</Text>
                          <Text style={styles.stepTierRoleHint}>Financial Vetting</Text>
                        </View>
                        <Text style={styles.stepPersonName}>{item.auth_3 || 'Deputy Finance Controller'}</Text>
                      </View>
                    </View>

                    {/* Step 4 */}
                    <View style={styles.stepRow}>
                      <View style={styles.stepIndicatorCol}>
                        <View style={styles.stepCircle}>
                          <Text style={styles.stepCircleText}>4</Text>
                        </View>
                        <View style={styles.stepConnectorLine} />
                      </View>
                      <View style={styles.stepContentCard}>
                        <View style={styles.stepContentHeader}>
                          <Text style={styles.stepTierBadge}>IV Authority</Text>
                          <Text style={styles.stepTierRoleHint}>Budget Verification</Text>
                        </View>
                        <Text style={styles.stepPersonName}>{item.auth_4 || 'Comptroller'}</Text>
                      </View>
                    </View>

                    {/* Step 5 (Final) */}
                    <View style={styles.stepRow}>
                      <View style={styles.stepIndicatorCol}>
                        <View style={[styles.stepCircle, { backgroundColor: '#4F46E5', borderColor: '#4338CA' }]}>
                          <Ionicons name="shield-checkmark" size={13} color="#FFFFFF" />
                        </View>
                      </View>
                      <View style={[styles.stepContentCard, styles.stepContentCardFinal]}>
                        <View style={styles.stepContentHeader}>
                          <View style={styles.finalAuthorityBadge}>
                            <Ionicons name="ribbon" size={12} color="#FFFFFF" />
                            <Text style={styles.finalAuthorityBadgeText}>V Authority (Final)</Text>
                          </View>
                          <Text style={styles.stepTierRoleHint}>Executive Sanction</Text>
                        </View>
                        <Text style={styles.stepPersonNameFinal}>{item.auth_5 || 'Vice-Chancellor'}</Text>
                      </View>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ======================================================== */}
        {/* PAGE 8: LOGISTIC COMPLAINT AUTHORITY (SCREENSHOT 3)     */}
        {/* ======================================================== */}
        {activeTab === 'logistic-complaint-authority' && (
          <View style={{ gap: 16 }}>
            <View style={styles.purpleBanner}>
              <View style={styles.bannerRow}>
                <View style={styles.bannerIconBox}>
                  <Ionicons name="shield-outline" size={24} color="#6366F1" />
                </View>
                <View style={styles.bannerTextBox}>
                  <Text style={styles.bannerTitle}>Logistic Complaint Authority</Text>
                  <Text style={styles.bannerSubtitle}>Manage and view details for Logistic Complaint Authority</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.bannerActionGreenBtn}
                onPress={() => {
                  setEditingLogistic(null);
                  setLogisticForm({
                    college_name: 'College of Forestry',
                    I_authority: '',
                    II_authority: '',
                    complaint_name: 'Water',
                  });
                  setLogisticModalOpen(true);
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="add" size={16} color="#FFFFFF" />
                <Text style={styles.bannerActionGreenBtnText}>+ Add Logistic Complaint Authority</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.searchBarWrapperCard}>
              <Ionicons name="search" size={16} color="#94A3B8" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search complaint category or college..."
                placeholderTextColor="#94A3B8"
                value={search}
                onChangeText={setSearch}
              />
              {search ? (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Ionicons name="close-circle" size={18} color="#94A3B8" />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Quick Category Filter Chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
              {LOGISTIC_CATEGORIES.map((cat) => {
                const active = logisticCategoryFilter === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                    onPress={() => setLogisticCategoryFilter(cat)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.cardsListContainer}>
              {filteredLogisticRows.length === 0 ? (
                <View style={styles.emptyCardBox}>
                  <Ionicons name="search-outline" size={36} color="#94A3B8" />
                  <Text style={styles.emptyCardTitle}>No Complaint Authorities Found</Text>
                  <Text style={styles.emptyCardSubtitle}>Try searching or select another category filter</Text>
                </View>
              ) : (
                paginatedLogisticRows.map((item, idx) => {
                  const serial = (logisticPage - 1) * logisticPageSize + idx + 1;
                  const catMeta = getComplaintCategoryStyle(item.complaint_name);
                  return (
                    <View key={item.id || idx} style={styles.designationCard}>
                      <View style={styles.designationCardTop}>
                        <View style={styles.designationCardLeft}>
                          <View style={styles.serialCircle}>
                            <Text style={styles.serialCircleText}>{serial}</Text>
                          </View>
                          <View style={[styles.complaintCategoryPill, { backgroundColor: catMeta.bg, borderColor: catMeta.border, borderWidth: 1 }]}>
                            <Ionicons name={catMeta.icon} size={14} color={catMeta.text} />
                            <Text style={[styles.complaintCategoryPillText, { color: catMeta.text }]}>{catMeta.label}</Text>
                          </View>
                        </View>
                        <TouchableOpacity
                          style={styles.cardEditBtn}
                          onPress={() => handleOpenEditLogistic(item)}
                          activeOpacity={0.7}
                        >
                          <Ionicons name="create-outline" size={16} color="#6366F1" />
                        </TouchableOpacity>
                      </View>

                      <View style={styles.collegeLocationRow}>
                        <Ionicons name="business-outline" size={14} color="#64748B" />
                        <Text style={styles.collegeLocationText} numberOfLines={1}>{item.college_name}</Text>
                      </View>

                      <View style={styles.authorityTiersGrid}>
                        <View style={styles.authorityTierBox}>
                          <View style={styles.authorityTierBoxHeader}>
                            <Text style={styles.authorityTierNumberTag}>I AUTHORITY</Text>
                            <Text style={styles.authorityTierBoxTitle}>Primary Handling</Text>
                          </View>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Ionicons name="person-circle-outline" size={16} color="#4F46E5" />
                            <Text style={styles.authorityTierPersonName}>{item.I_authority || '-'}</Text>
                          </View>
                        </View>

                        <View style={styles.authorityTierBox}>
                          <View style={styles.authorityTierBoxHeader}>
                            <Text style={[styles.authorityTierNumberTag, { backgroundColor: '#F3E8FF', color: '#7E22CE' }]}>II AUTHORITY</Text>
                            <Text style={styles.authorityTierBoxTitle}>Escalation & Approval</Text>
                          </View>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Ionicons name="person-circle-outline" size={16} color="#7E22CE" />
                            <Text style={[styles.authorityTierPersonName, { color: '#581C87' }]}>{item.II_authority || '-'}</Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  );
                })
              )}
            </View>

            {totalLogisticRecords > 0 && (
              <PaginationBar
                currentPage={logisticPage}
                totalPages={totalLogisticPages}
                totalRecords={totalLogisticRecords}
                pageSize={logisticPageSize}
                onPageChange={(page) => setLogisticPage(page)}
                onPageSizeChange={(size) => {
                  setLogisticPageSize(size);
                  setLogisticPage(1);
                }}
              />
            )}
          </View>
        )}

        {/* ======================================================== */}
        {/* PAGE 9: LEAVE APPROVAL AUTHORITY (SCREENSHOTS 4 & 5)     */}
        {/* ======================================================== */}
        {activeTab === 'leave-approval-authority' && (
          <View>
            {!leaveDetailTier ? (
              <View style={{ gap: 16 }}>
                <View style={styles.purpleBanner}>
                  <View style={styles.bannerRow}>
                    <View style={styles.bannerIconBox}>
                      <Ionicons name="checkbox-outline" size={24} color="#6366F1" />
                    </View>
                    <View style={styles.bannerTextBox}>
                      <Text style={styles.bannerTitle}>Leave Approval Authority</Text>
                      <Text style={styles.bannerSubtitle}>
                        Manage and view details for Leave Approval Authority
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.card}>
                  <Text style={styles.cardSectionTitle}>Leave Approval Authority</Text>
                  <View style={styles.leaveCardsGrid}>
                    {[
                      { num: 1, title: 'HOD', scope: 'Department Level', count: leaveOverview.hod_count || 3, icon: 'git-branch' },
                      { num: 2, title: 'DEAN', scope: 'Faculty & College', count: leaveOverview.dean_count || 2, icon: 'business' },
                      { num: 3, title: 'Registrar', scope: 'University Admin', count: leaveOverview.registrar_count || 1, icon: 'shield-checkmark' },
                      { num: 4, title: 'CPO', scope: 'Central Personnel', count: leaveOverview.cpo_count || 1, icon: 'people' },
                      { num: 5, title: 'VC', scope: 'Vice-Chancellor Apex', count: leaveOverview.vc_count || 1, icon: 'ribbon' },
                    ].map((tier) => (
                      <TouchableOpacity
                        key={tier.num}
                        style={[styles.leaveCardNew, tier.num === 5 && styles.leaveCardNewFull]}
                        onPress={() => handleOpenLeaveTier(tier.title)}
                        activeOpacity={0.85}
                      >
                        {tier.num === 5 ? (
                          <View style={styles.leaveCardFullRow}>
                            <View style={styles.leaveCardFullLeft}>
                              <View style={styles.leaveTierNumberBadgeFull}>
                                <Ionicons name="ribbon" size={20} color="#FDE047" />
                              </View>
                              <View>
                                <View style={styles.leaveTitleRowFull}>
                                  <Text style={styles.leaveCardNewTitle}>VC</Text>
                                  <View style={styles.apexBadge}>
                                    <Text style={styles.apexBadgeText}>Apex</Text>
                                  </View>
                                </View>
                                <Text style={styles.leaveCardNewScope}>Vice-Chancellor Sanction Authority</Text>
                              </View>
                            </View>
                            <View style={styles.leaveCardFullRight}>
                              <View style={styles.leaveCountBadge}>
                                <Text style={styles.leaveCountBadgeText}>{tier.count} Approver</Text>
                              </View>
                              <View style={styles.leaveManageLink}>
                                <Text style={styles.leaveManageLinkText}>Manage</Text>
                                <Ionicons name="arrow-forward" size={12} color="#FFFFFF" />
                              </View>
                            </View>
                          </View>
                        ) : (
                          <>
                            <View style={styles.leaveCardNewHeader}>
                              <View style={styles.leaveTierNumberBadge}>
                                <Text style={styles.leaveTierNumberText}>#{tier.num}</Text>
                              </View>
                              <Ionicons name={tier.icon} size={18} color="#C7D2FE" />
                            </View>
                            <Text style={styles.leaveCardNewTitle}>{tier.title}</Text>
                            <Text style={styles.leaveCardNewScope}>{tier.scope}</Text>
                            <View style={styles.leaveCardNewFooter}>
                              <View style={styles.leaveCountBadge}>
                                <Text style={styles.leaveCountBadgeText}>{tier.count} Approvers</Text>
                              </View>
                              <View style={styles.leaveManageLink}>
                                <Text style={styles.leaveManageLinkText}>Manage</Text>
                                <Ionicons name="arrow-forward" size={12} color="#FFFFFF" />
                              </View>
                            </View>
                          </>
                        )}
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>
            ) : (
              <View style={{ gap: 16 }}>
                <View style={styles.purpleBanner}>
                  <View style={styles.bannerRow}>
                    <View style={styles.bannerIconBox}>
                      <Ionicons name="checkbox" size={24} color="#6366F1" />
                    </View>
                    <View style={styles.bannerTextBox}>
                      <Text style={styles.bannerTitle}>{leaveDetailTier} Leave Approval Authority</Text>
                      <Text style={styles.bannerSubtitle}>
                        Manage and view details for {leaveDetailTier} Leave Approval Authority
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Sub-Banner matching Portal */}
                <View style={styles.subBannerPill}>
                  <Text style={styles.subBannerPillText}>
                    Leave {leaveDetailTier} Approval Authority
                  </Text>
                </View>

                {/* Form Card */}
                <View style={styles.card}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={styles.cardSectionTitle}>
                      {editingLeaveItem ? 'Edit' : 'Create'} Leave {leaveDetailTier} Approval Authority
                    </Text>
                    <TouchableOpacity
                      style={styles.backBtnPill}
                      onPress={() => {
                        setLeaveDetailTier(null);
                        setEditingLeaveItem(null);
                      }}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="arrow-back" size={13} color="#FFFFFF" />
                      <Text style={styles.backBtnPillText}>Back</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.fieldLabel}>Institute/College/University *</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Select College/Institute/University..."
                    placeholderTextColor="#94A3B8"
                    value={leaveFormColleges}
                    onChangeText={setLeaveFormColleges}
                  />

                  {leaveDetailTier === 'HOD' && (
                    <>
                      <Text style={styles.fieldLabel}>Departments *</Text>
                      <TextInput
                        style={styles.textInput}
                        placeholder="Select Department(s)..."
                        placeholderTextColor="#94A3B8"
                        value={leaveFormDepartment}
                        onChangeText={setLeaveFormDepartment}
                      />
                    </>
                  )}

                  <Text style={styles.fieldLabel}>Employee *</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Select Employee..."
                    placeholderTextColor="#94A3B8"
                    value={leaveFormEmployee}
                    onChangeText={setLeaveFormEmployee}
                  />

                  <View style={styles.formActionsRow}>
                    <TouchableOpacity
                      style={styles.secondaryActionBtn}
                      onPress={() => {
                        setLeaveFormColleges('');
                        setLeaveFormDepartment('');
                        setLeaveFormEmployee('');
                        setEditingLeaveItem(null);
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.secondaryActionBtnText}>Reset</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.primaryActionBtn}
                      onPress={handleSaveLeaveTier}
                      disabled={submitting}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.primaryActionBtnText}>
                        {editingLeaveItem ? 'Update' : 'Save'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* List Section Header */}
                <View style={styles.sectionHeaderCard}>
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.cardTitleWithIcon}>
                      <Ionicons name="people-outline" size={18} color="#4F46E5" />
                      <Text style={styles.cardTitle}>
                        List of Leave {leaveDetailTier} Approval Authority
                      </Text>
                    </View>
                    <View style={styles.activePill}>
                      <View style={styles.activeDotGreen} />
                      <Text style={styles.activePillText}>{leaveTierList.length} Active</Text>
                    </View>
                  </View>
                </View>

                {/* List Card View (Converted from Table) */}
                <View style={styles.cardsListContainer}>
                  {leaveTierList.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="person-outline" size={36} color="#94A3B8" />
                      <Text style={styles.emptyCardTitle}>No Approvers Configured</Text>
                      <Text style={styles.emptyCardSubtitle}>Use the form above to assign an approver for this tier</Text>
                    </View>
                  ) : (
                    leaveTierList.map((item, idx) => (
                      <View key={item.id || idx} style={styles.designationCard}>
                        <View style={styles.designationCardTop}>
                          <View style={styles.designationCardLeft}>
                            <View style={styles.serialCircle}>
                              <Text style={styles.serialCircleText}>{idx + 1}</Text>
                            </View>
                            <View style={styles.avatarCircle}>
                              <Text style={styles.avatarCircleText}>
                                {(item.employee_name || 'E').replace(/^(Prof\.|Dr\.|Mr\.|Mrs\.|Ms\.)\s*/i, '').charAt(0) || 'E'}
                              </Text>
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.cardDesignationName}>{item.employee_name}</Text>
                              <Text style={styles.cardDesignationId}>Approver ID: #{item.id || idx + 1}</Text>
                            </View>
                          </View>
                          <TouchableOpacity
                            style={styles.cardEditBtn}
                            onPress={() => {
                              setEditingLeaveItem(item);
                              setLeaveFormColleges(item.college_name || '');
                              setLeaveFormDepartment(item.department_name || '');
                              setLeaveFormEmployee(item.employee_name || '');
                            }}
                            activeOpacity={0.7}
                          >
                            <Ionicons name="create-outline" size={16} color="#6366F1" />
                          </TouchableOpacity>
                        </View>

                        <View style={styles.leaveTierDetailsBox}>
                          <View style={styles.leaveTierDetailRow}>
                            <Ionicons name="business-outline" size={14} color="#6366F1" />
                            <Text style={styles.leaveTierDetailLabel}>College / Institute:</Text>
                            <Text style={styles.leaveTierDetailVal} numberOfLines={2}>
                              {item.college_name || 'All Units'}
                            </Text>
                          </View>

                          {Boolean(item.department_name) && (
                            <View style={styles.leaveTierDetailRow}>
                              <Ionicons name="git-network-outline" size={14} color="#059669" />
                              <Text style={styles.leaveTierDetailLabel}>Department:</Text>
                              <Text style={[styles.leaveTierDetailVal, { color: '#059669', fontWeight: '700' }]}>
                                {item.department_name}
                              </Text>
                            </View>
                          )}
                        </View>

                        <View style={styles.cardDivider} />

                        <View style={styles.designationCardBottom}>
                          <View style={styles.scopeBadge}>
                            <Ionicons name="checkmark-done" size={14} color="#2563EB" />
                            <Text style={styles.scopeBadgeText}>
                              {leaveDetailTier === 'HOD'
                                ? 'HOD Departmental Sanction Authority'
                                : `${leaveDetailTier} Approver Role`}
                            </Text>
                          </View>
                          <View style={styles.statusPillActive}>
                            <View style={styles.activeDotGreen} />
                            <Text style={styles.statusPillActiveText}>Active</Text>
                          </View>
                        </View>
                      </View>
                    ))
                  )}
                </View>
              </View>
            )}
          </View>
        )}

        {/* ======================================================== */}
        {/* PAGE 10: RESIGNATION APPROVAL AUTHORITY (SCREENSHOT 6)  */}
        {/* ======================================================== */}
        {activeTab === 'resignation-approval-authority' && (
          <View style={{ gap: 16 }}>
            <View style={styles.purpleBanner}>
              <View style={styles.bannerRow}>
                <View style={styles.bannerIconBox}>
                  <Ionicons name="checkmark-done-circle" size={24} color="#6366F1" />
                </View>
                <View style={styles.bannerTextBox}>
                  <Text style={styles.bannerTitle}>Resignation Approval Authority</Text>
                  <Text style={styles.bannerSubtitle}>Manage and view details for Resignation Approval Authority</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.bannerActionGreenBtn}
                onPress={() => {
                  setEditingResignation(null);
                  setResignationForm({
                    auth_teaching: 'Dean',
                    auth_non_teaching: 'Registrar',
                    final_auth: 'Vice-Chancellor',
                  });
                  setResignationModalOpen(true);
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="add" size={16} color="#FFFFFF" />
                <Text style={styles.bannerActionGreenBtnText}>+ Add Resignation Approval Authority</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.cardsListContainer}>
              {resignationRows.map((item, idx) => (
                <View key={item.id || idx} style={styles.designationCard}>
                  <View style={styles.designationCardTop}>
                    <View style={styles.designationCardLeft}>
                      <View style={styles.serialCircle}>
                        <Text style={styles.serialCircleText}>{idx + 1}</Text>
                      </View>
                      <View style={styles.briefcaseBox}>
                        <Ionicons name="document-text-outline" size={16} color="#4F46E5" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardDesignationName}>Resignation Approval Workflow</Text>
                        <Text style={styles.cardDesignationId}>Teaching & Non-Teaching Sanction Matrix</Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      style={styles.cardEditBtn}
                      onPress={() => handleOpenEditResignation(item)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="create-outline" size={16} color="#6366F1" />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.cardDivider} />

                  <View style={styles.cadreCard}>
                    <View style={styles.cadreHeaderRow}>
                      <View style={styles.cadreBadge}>
                        <Ionicons name="school-outline" size={14} color="#4F46E5" />
                        <Text style={styles.cadreBadgeText}>Teaching Faculty Cadre</Text>
                      </View>
                      <Text style={styles.stepTierRoleHint}>Level 1 Review</Text>
                    </View>
                    <View style={styles.cadreFlowRow}>
                      <View style={styles.cadreStepBox}>
                        <Text style={styles.cadreStepLabel}>Primary Authority</Text>
                        <Text style={styles.cadreStepName}>{item.auth_teaching || 'Dean'}</Text>
                      </View>
                      <Ionicons name="arrow-forward" size={14} color="#94A3B8" />
                      <View style={[styles.cadreStepBox, { backgroundColor: '#EEF2FF', borderColor: '#C7D2FE' }]}>
                        <Text style={[styles.cadreStepLabel, { color: '#4F46E5' }]}>Final Approver</Text>
                        <Text style={[styles.cadreStepName, { color: '#312E81' }]}>{item.final_auth || 'Vice-Chancellor'}</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.cadreCard}>
                    <View style={styles.cadreHeaderRow}>
                      <View style={[styles.cadreBadge, { backgroundColor: '#F0FDF4' }]}>
                        <Ionicons name="briefcase-outline" size={14} color="#16A34A" />
                        <Text style={[styles.cadreBadgeText, { color: '#16A34A' }]}>Non-Teaching Staff Cadre</Text>
                      </View>
                      <Text style={styles.stepTierRoleHint}>Level 1 Review</Text>
                    </View>
                    <View style={styles.cadreFlowRow}>
                      <View style={styles.cadreStepBox}>
                        <Text style={styles.cadreStepLabel}>Primary Authority</Text>
                        <Text style={styles.cadreStepName}>{item.auth_non_teaching || 'Registrar'}</Text>
                      </View>
                      <Ionicons name="arrow-forward" size={14} color="#94A3B8" />
                      <View style={[styles.cadreStepBox, { backgroundColor: '#EEF2FF', borderColor: '#C7D2FE' }]}>
                        <Text style={[styles.cadreStepLabel, { color: '#4F46E5' }]}>Final Approver</Text>
                        <Text style={[styles.cadreStepName, { color: '#312E81' }]}>{item.final_auth || 'Vice-Chancellor'}</Text>
                      </View>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ======================================================== */}
        {/* PAGE 11: TRANING AUTHORITY                              */}
        {/* ======================================================== */}
        {activeTab === 'traning-authority' && (
          <View style={{ gap: 16 }}>
            <View style={styles.purpleBanner}>
              <View style={styles.bannerRow}>
                <View style={styles.bannerIconBox}>
                  <Ionicons name="school" size={24} color="#6366F1" />
                </View>
                <View style={styles.bannerTextBox}>
                  <Text style={styles.bannerTitle}>Traning Authority</Text>
                  <Text style={styles.bannerSubtitle}>Manage and view details for Traning Authority</Text>
                </View>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.fieldLabel}>Select Authorized Designations *</Text>
              <TouchableOpacity
                style={styles.pickerTriggerBox}
                onPress={() => setTrainingPickerOpen(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.pickerTriggerText} numberOfLines={1}>
                  {trainingSelectedNames.length > 0
                    ? `${trainingSelectedNames.length} Designations Authorized`
                    : 'Select Designations...'}
                </Text>
                <Ionicons name="chevron-down" size={18} color="#64748B" />
              </TouchableOpacity>

              {trainingSelectedNames.length > 0 && (
                <View style={styles.selectedTagsContainer}>
                  {trainingSelectedNames.map((des) => (
                    <View key={des.id} style={styles.selectedTagPill}>
                      <Ionicons name="checkmark-circle" size={13} color="#4F46E5" />
                      <Text style={styles.selectedTagPillText}>{des.name}</Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.formButtonsRowRight}>
                <TouchableOpacity
                  style={styles.secondaryActionBtn}
                  onPress={() => setSelectedTrainingIds(AUTHORITY_MOCKS.traningAuthority.selectedIds || [])}
                  activeOpacity={0.7}
                >
                  <Text style={styles.secondaryActionBtnText}>Reset</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.primaryActionBtn}
                  onPress={handleSaveTrainingAuthority}
                  disabled={submitting}
                  activeOpacity={0.8}
                >
                  <Text style={styles.primaryActionBtnText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.sectionHeaderCard}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.cardTitleWithIcon}>
                  <Ionicons name="school-outline" size={18} color="#4F46E5" />
                  <Text style={styles.cardTitle}>List of Selected Designations</Text>
                </View>
                <View style={styles.activePill}>
                  <View style={styles.activeDotGreen} />
                  <Text style={styles.activePillText}>{trainingSelectedNames.length} Active</Text>
                </View>
              </View>
            </View>

            <View style={styles.cardsListContainer}>
              {trainingSelectedNames.length === 0 ? (
                <View style={styles.emptyCardBox}>
                  <Ionicons name="school-outline" size={36} color="#94A3B8" />
                  <Text style={styles.emptyCardTitle}>No Designations Selected</Text>
                  <Text style={styles.emptyCardSubtitle}>Select designations from the dropdown above</Text>
                </View>
              ) : (
                trainingSelectedNames.map((item, idx) => (
                  <View key={item.id || idx} style={styles.designationCard}>
                    <View style={styles.designationCardTop}>
                      <View style={styles.designationCardLeft}>
                        <View style={styles.serialCircle}>
                          <Text style={styles.serialCircleText}>{idx + 1}</Text>
                        </View>
                        <View style={styles.briefcaseBox}>
                          <Ionicons name="school-outline" size={16} color="#4F46E5" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cardDesignationName}>{item.name}</Text>
                          <Text style={styles.cardDesignationId}>Designation ID: #{item.id || idx + 1}</Text>
                        </View>
                      </View>
                      <View style={styles.statusPillActive}>
                        <View style={styles.activeDotGreen} />
                        <Text style={styles.statusPillActiveText}>Active</Text>
                      </View>
                    </View>

                    <View style={styles.cardDivider} />

                    <View style={styles.designationCardBottom}>
                      <View style={styles.scopeBadge}>
                        <Ionicons name="school" size={14} color="#2563EB" />
                        <Text style={styles.scopeBadgeText}>Training Authority Scope</Text>
                      </View>
                    </View>
                  </View>
                ))
              )}
            </View>
          </View>
        )}

        {/* ======================================================== */}
        {/* PAGE 12: TRANSPORT HEAD AUTHORITY                       */}
        {/* ======================================================== */}
        {activeTab === 'transport-head-authority' && (
          <View style={{ gap: 16 }}>
            <View style={styles.purpleBanner}>
              <View style={styles.bannerRow}>
                <View style={styles.bannerIconBox}>
                  <Ionicons name="bus" size={24} color="#6366F1" />
                </View>
                <View style={styles.bannerTextBox}>
                  <Text style={styles.bannerTitle}>Transport Head Authority</Text>
                  <Text style={styles.bannerSubtitle}>Manage and view details for Transport Head Authority</Text>
                </View>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.fieldLabel}>Select Authorized Designations *</Text>
              <TouchableOpacity
                style={styles.pickerTriggerBox}
                onPress={() => setTransportPickerOpen(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.pickerTriggerText} numberOfLines={1}>
                  {transportSelectedNames.length > 0
                    ? `${transportSelectedNames.length} Designations Authorized`
                    : 'Select Designations...'}
                </Text>
                <Ionicons name="chevron-down" size={18} color="#64748B" />
              </TouchableOpacity>

              {transportSelectedNames.length > 0 && (
                <View style={styles.selectedTagsContainer}>
                  {transportSelectedNames.map((des) => (
                    <View key={des.id} style={styles.selectedTagPill}>
                      <Ionicons name="checkmark-circle" size={13} color="#4F46E5" />
                      <Text style={styles.selectedTagPillText}>{des.name}</Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.formButtonsRowRight}>
                <TouchableOpacity
                  style={styles.secondaryActionBtn}
                  onPress={() => setSelectedTransportIds(AUTHORITY_MOCKS.transportHeadAuthority.selectedIds || [])}
                  activeOpacity={0.7}
                >
                  <Text style={styles.secondaryActionBtnText}>Reset</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.primaryActionBtn}
                  onPress={handleSaveTransportAuthority}
                  disabled={submitting}
                  activeOpacity={0.8}
                >
                  <Text style={styles.primaryActionBtnText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.sectionHeaderCard}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.cardTitleWithIcon}>
                  <Ionicons name="bus-outline" size={18} color="#4F46E5" />
                  <Text style={styles.cardTitle}>List of Selected Designations</Text>
                </View>
                <View style={styles.activePill}>
                  <View style={styles.activeDotGreen} />
                  <Text style={styles.activePillText}>{transportSelectedNames.length} Active</Text>
                </View>
              </View>
            </View>

            <View style={styles.cardsListContainer}>
              {transportSelectedNames.length === 0 ? (
                <View style={styles.emptyCardBox}>
                  <Ionicons name="bus-outline" size={36} color="#94A3B8" />
                  <Text style={styles.emptyCardTitle}>No Designations Selected</Text>
                  <Text style={styles.emptyCardSubtitle}>Select designations from the dropdown above</Text>
                </View>
              ) : (
                transportSelectedNames.map((item, idx) => (
                  <View key={item.id || idx} style={styles.designationCard}>
                    <View style={styles.designationCardTop}>
                      <View style={styles.designationCardLeft}>
                        <View style={styles.serialCircle}>
                          <Text style={styles.serialCircleText}>{idx + 1}</Text>
                        </View>
                        <View style={styles.briefcaseBox}>
                          <Ionicons name="bus-outline" size={16} color="#4F46E5" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cardDesignationName}>{item.name}</Text>
                          <Text style={styles.cardDesignationId}>Designation ID: #{item.id || idx + 1}</Text>
                        </View>
                      </View>
                      <View style={styles.statusPillActive}>
                        <View style={styles.activeDotGreen} />
                        <Text style={styles.statusPillActiveText}>Active</Text>
                      </View>
                    </View>

                    <View style={styles.cardDivider} />

                    <View style={styles.designationCardBottom}>
                      <View style={styles.scopeBadge}>
                        <Ionicons name="bus" size={14} color="#2563EB" />
                        <Text style={styles.scopeBadgeText}>Transport Head Authority Scope</Text>
                      </View>
                    </View>
                  </View>
                ))
              )}
            </View>
          </View>
        )}

        {/* ======================================================== */}
        {/* PAGE 13: VEHICLE INDENT AUTHORITY                       */}
        {/* ======================================================== */}
        {activeTab === 'vehicle-indent-authority' && (
          <View style={{ gap: 16 }}>
            <View style={styles.purpleBanner}>
              <View style={styles.bannerRow}>
                <View style={styles.bannerIconBox}>
                  <Ionicons name="car" size={24} color="#6366F1" />
                </View>
                <View style={styles.bannerTextBox}>
                  <Text style={styles.bannerTitle}>Vehicle Indent Authority</Text>
                  <Text style={styles.bannerSubtitle}>Manage and view details for Vehicle Indent Authority</Text>
                </View>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.fieldLabel}>Select Authorized Designations *</Text>
              <TouchableOpacity
                style={styles.pickerTriggerBox}
                onPress={() => setVehiclePickerOpen(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.pickerTriggerText} numberOfLines={1}>
                  {vehicleSelectedNames.length > 0
                    ? `${vehicleSelectedNames.length} Designations Authorized`
                    : 'Select Designations...'}
                </Text>
                <Ionicons name="chevron-down" size={18} color="#64748B" />
              </TouchableOpacity>

              {vehicleSelectedNames.length > 0 && (
                <View style={styles.selectedTagsContainer}>
                  {vehicleSelectedNames.map((des) => (
                    <View key={des.id} style={styles.selectedTagPill}>
                      <Ionicons name="checkmark-circle" size={13} color="#4F46E5" />
                      <Text style={styles.selectedTagPillText}>{des.name}</Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.formButtonsRowRight}>
                <TouchableOpacity
                  style={styles.secondaryActionBtn}
                  onPress={() => setSelectedVehicleIds(AUTHORITY_MOCKS.vehicleIndentAuthority.selectedIds || [])}
                  activeOpacity={0.7}
                >
                  <Text style={styles.secondaryActionBtnText}>Reset</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.primaryActionBtn}
                  onPress={handleSaveVehicleAuthority}
                  disabled={submitting}
                  activeOpacity={0.8}
                >
                  <Text style={styles.primaryActionBtnText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.sectionHeaderCard}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.cardTitleWithIcon}>
                  <Ionicons name="car-outline" size={18} color="#4F46E5" />
                  <Text style={styles.cardTitle}>List of Selected Designations</Text>
                </View>
                <View style={styles.activePill}>
                  <View style={styles.activeDotGreen} />
                  <Text style={styles.activePillText}>{vehicleSelectedNames.length} Active</Text>
                </View>
              </View>
            </View>

            <View style={styles.cardsListContainer}>
              {vehicleSelectedNames.length === 0 ? (
                <View style={styles.emptyCardBox}>
                  <Ionicons name="car-outline" size={36} color="#94A3B8" />
                  <Text style={styles.emptyCardTitle}>No Designations Selected</Text>
                  <Text style={styles.emptyCardSubtitle}>Select designations from the dropdown above</Text>
                </View>
              ) : (
                vehicleSelectedNames.map((item, idx) => (
                  <View key={item.id || idx} style={styles.designationCard}>
                    <View style={styles.designationCardTop}>
                      <View style={styles.designationCardLeft}>
                        <View style={styles.serialCircle}>
                          <Text style={styles.serialCircleText}>{idx + 1}</Text>
                        </View>
                        <View style={styles.briefcaseBox}>
                          <Ionicons name="car-outline" size={16} color="#4F46E5" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cardDesignationName}>{item.name}</Text>
                          <Text style={styles.cardDesignationId}>Designation ID: #{item.id || idx + 1}</Text>
                        </View>
                      </View>
                      <View style={styles.statusPillActive}>
                        <View style={styles.activeDotGreen} />
                        <Text style={styles.statusPillActiveText}>Active</Text>
                      </View>
                    </View>

                    <View style={styles.cardDivider} />

                    <View style={styles.designationCardBottom}>
                      <View style={styles.scopeBadge}>
                        <Ionicons name="car" size={14} color="#2563EB" />
                        <Text style={styles.scopeBadgeText}>Vehicle Indent Authority Scope</Text>
                      </View>
                    </View>
                  </View>
                ))
              )}
            </View>
          </View>
        )}

        {/* ======================================================== */}
        {/* PAGE 14: ATTESTATION FORM APPROVAL (SCREENSHOTS)        */}
        {/* ======================================================== */}
        {activeTab === 'attestation-form-authority' && (
          <View style={{ gap: 16 }}>
            {attestationSubView === null ? (
              // VIEW 1: ATTESTATION OVERVIEW (SCREENSHOT 1)
              <View style={{ gap: 16 }}>
                <View style={styles.purpleBanner}>
                  <View style={styles.bannerRow}>
                    <View style={styles.bannerIconBox}>
                      <Ionicons name="lock-closed" size={24} color="#6366F1" />
                    </View>
                    <View style={styles.bannerTextBox}>
                      <Text style={styles.bannerTitle}>Attestation Form Approval</Text>
                      <Text style={styles.bannerSubtitle}>
                        Manage and view details for Attestation Form Approval
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.card}>
                  <Text style={styles.cardSectionTitle}>Attestation Approval Modules</Text>
                  <View style={styles.leaveCardsGrid}>
                    {/* Card 1: Attestation Schedule */}
                    <View style={styles.leaveCard}>
                      <View style={styles.leaveCardTopRow}>
                        <View style={styles.leaveCircleNum}>
                          <Text style={styles.leaveCircleNumText}>1</Text>
                        </View>
                        <Text style={styles.leaveCardTitle} numberOfLines={1}>
                          Attestation Schedule
                        </Text>
                      </View>
                      <Text style={styles.leaveCardCount}>
                        {attestationSchedules.length}
                      </Text>
                      <TouchableOpacity
                        style={styles.leaveClickHereBtn}
                        onPress={() => setAttestationSubView('schedule')}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="eye-outline" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                        <Text style={styles.leaveClickHereBtnText}>Click Here / View</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Card 2: Attestation Approval Authority */}
                    <View style={styles.leaveCard}>
                      <View style={styles.leaveCardTopRow}>
                        <View style={styles.leaveCircleNum}>
                          <Text style={styles.leaveCircleNumText}>2</Text>
                        </View>
                        <Text style={styles.leaveCardTitle} numberOfLines={1}>
                          Attestation Authority
                        </Text>
                      </View>
                      <Text style={styles.leaveCardCount}>
                        {attestationApproval ? 1 : 0}
                      </Text>
                      <TouchableOpacity
                        style={styles.leaveClickHereBtn}
                        onPress={() => setAttestationSubView('authority')}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="eye-outline" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                        <Text style={styles.leaveClickHereBtnText}>Click Here / View</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </View>
            ) : attestationSubView === 'schedule' ? (
              // VIEW 2: ATTESTATION SCHEDULE (SCREENSHOT 2)
              <View style={{ gap: 16 }}>
                <View style={styles.purpleBanner}>
                  <View style={styles.bannerRow}>
                    <View style={styles.bannerIconBox}>
                      <Ionicons name="calendar" size={24} color="#6366F1" />
                    </View>
                    <View style={styles.bannerTextBox}>
                      <Text style={styles.bannerTitle}>Attestation Schedule</Text>
                      <Text style={styles.bannerSubtitle}>
                        Manage and view details for Attestation Schedule
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Form Card */}
                <View style={styles.card}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={styles.cardSectionTitle}>
                      {editingScheduleId ? 'Edit Attestation Schedule' : 'Create Attestation Schedule'}
                    </Text>
                    <TouchableOpacity
                      style={styles.backBtnPill}
                      onPress={() => {
                        setAttestationSubView(null);
                        setEditingScheduleId(null);
                      }}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="arrow-back" size={13} color="#FFFFFF" />
                      <Text style={styles.backBtnPillText}>Back</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.fieldLabel}>Schedule Type *</Text>
                  <View style={styles.radioGroupRow}>
                    {['Registrar', 'Employee'].map((type) => {
                      const isSel = attestationScheduleForm.schedule_type === type;
                      return (
                        <TouchableOpacity
                          key={type}
                          style={[styles.radioButtonItem, isSel && styles.radioButtonItemActive]}
                          onPress={() => setAttestationScheduleForm((prev) => ({ ...prev, schedule_type: type }))}
                          activeOpacity={0.8}
                        >
                          <View style={[styles.radioCircle, isSel && styles.radioCircleActive]}>
                            {isSel && <View style={styles.radioInnerDot} />}
                          </View>
                          <Text style={[styles.radioLabel, isSel && styles.radioLabelActive]}>
                            {type}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <Text style={styles.fieldLabel}>Start Date *</Text>
                  <View style={styles.dateInputBox}>
                    <TextInput
                      style={styles.dateInputText}
                      placeholder="YYYY-MM-DD (e.g. 2026-07-23)"
                      placeholderTextColor="#94A3B8"
                      value={attestationScheduleForm.start_date}
                      onChangeText={(val) => setAttestationScheduleForm((prev) => ({ ...prev, start_date: val }))}
                    />
                    <Ionicons name="calendar-outline" size={18} color="#6366F1" />
                  </View>

                  <Text style={styles.fieldLabel}>End Date *</Text>
                  <View style={styles.dateInputBox}>
                    <TextInput
                      style={styles.dateInputText}
                      placeholder="YYYY-MM-DD (e.g. 2026-08-23)"
                      placeholderTextColor="#94A3B8"
                      value={attestationScheduleForm.end_date}
                      onChangeText={(val) => setAttestationScheduleForm((prev) => ({ ...prev, end_date: val }))}
                    />
                    <Ionicons name="calendar-outline" size={18} color="#6366F1" />
                  </View>

                  <View style={styles.formActionsRow}>
                    <TouchableOpacity
                      style={styles.secondaryActionBtn}
                      onPress={() => {
                        setEditingScheduleId(null);
                        setAttestationScheduleForm({
                          schedule_type: 'Registrar',
                          start_date: '',
                          end_date: '',
                        });
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.secondaryActionBtnText}>Reset</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.primaryActionBtn}
                      onPress={handleSaveAttestationSchedule}
                      disabled={submitting}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.primaryActionBtnText}>
                        {editingScheduleId ? 'Update' : 'Save'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* List Card View */}
                <View style={styles.sectionHeaderCard}>
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.cardTitleWithIcon}>
                      <Ionicons name="time-outline" size={18} color="#4F46E5" />
                      <Text style={styles.cardTitle}>List of Attestation Schedule</Text>
                    </View>
                    <View style={styles.activePill}>
                      <View style={styles.activeDotGreen} />
                      <Text style={styles.activePillText}>{attestationSchedules.length} Active</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.cardsListContainer}>
                  {attestationSchedules.length === 0 ? (
                    <View style={styles.emptyCardBox}>
                      <Ionicons name="calendar-outline" size={36} color="#94A3B8" />
                      <Text style={styles.emptyCardTitle}>No Schedules Defined</Text>
                      <Text style={styles.emptyCardSubtitle}>Use the form above to add a schedule window</Text>
                    </View>
                  ) : (
                    attestationSchedules.map((item, idx) => (
                      <View key={item.id || idx} style={styles.designationCard}>
                        <View style={styles.designationCardTop}>
                          <View style={styles.designationCardLeft}>
                            <View style={styles.serialCircle}>
                              <Text style={styles.serialCircleText}>{idx + 1}</Text>
                            </View>
                            <View style={{ flex: 1 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                <Text style={styles.cardDesignationName}>{item.schedule_type}</Text>
                                <View style={[styles.scopeBadge, { backgroundColor: item.schedule_type === 'Registrar' ? '#F5F3FF' : '#F0FDFA', borderColor: item.schedule_type === 'Registrar' ? '#DDD6FE' : '#CCFBF1' }]}>
                                  <Text style={[styles.scopeBadgeText, { color: item.schedule_type === 'Registrar' ? '#7C3AED' : '#0D9488' }]}>
                                    {item.schedule_type === 'Registrar' ? 'Admin Window' : 'Employee Window'}
                                  </Text>
                                </View>
                              </View>
                              <Text style={styles.cardDesignationId}>Schedule ID: #{item.id || idx + 1}</Text>
                            </View>
                          </View>

                          <View style={styles.cardActionsRight}>
                            <TouchableOpacity
                              style={styles.cardEditBtn}
                              onPress={() => handleEditSchedule(item)}
                              activeOpacity={0.7}
                            >
                              <Ionicons name="create-outline" size={16} color="#6366F1" />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.cardDeleteBtn}
                              onPress={() => handleDeleteSchedule(item.id)}
                              activeOpacity={0.7}
                            >
                              <Ionicons name="trash-outline" size={15} color="#EF4444" />
                            </TouchableOpacity>
                          </View>
                        </View>

                        <View style={styles.scheduleDatesBox}>
                          <View style={styles.scheduleDateCol}>
                            <Text style={styles.scheduleDateLabel}>Start Date</Text>
                            <View style={styles.scheduleDateValRow}>
                              <Ionicons name="calendar-outline" size={13} color="#6366F1" />
                              <Text style={styles.scheduleDateValue}>{item.start_date || 'N/A'}</Text>
                            </View>
                          </View>
                          <Ionicons name="arrow-forward" size={14} color="#94A3B8" />
                          <View style={styles.scheduleDateCol}>
                            <Text style={styles.scheduleDateLabel}>End Date</Text>
                            <View style={styles.scheduleDateValRow}>
                              <Ionicons name="calendar-outline" size={13} color="#EF4444" />
                              <Text style={styles.scheduleDateValue}>{item.end_date || 'N/A'}</Text>
                            </View>
                          </View>
                        </View>

                        <View style={styles.cardDivider} />

                        <View style={styles.designationCardBottom}>
                          <View style={styles.scopeBadge}>
                            <Ionicons name="shield-checkmark-outline" size={14} color="#2563EB" />
                            <Text style={styles.scopeBadgeText}>Attestation Verification Window</Text>
                          </View>
                          <View style={styles.statusPillActive}>
                            <View style={styles.activeDotGreen} />
                            <Text style={styles.statusPillActiveText}>Active</Text>
                          </View>
                        </View>
                      </View>
                    ))
                  )}
                </View>
              </View>
            ) : (
              // VIEW 3: ATTESTATION APPROVAL AUTHORITY
              <View style={{ gap: 16 }}>
                <View style={styles.purpleBanner}>
                  <View style={styles.bannerRow}>
                    <View style={styles.bannerIconBox}>
                      <Ionicons name="shield-checkmark" size={24} color="#6366F1" />
                    </View>
                    <View style={styles.bannerTextBox}>
                      <Text style={styles.bannerTitle}>Attestation Approval Authority</Text>
                      <Text style={styles.bannerSubtitle}>
                        Manage and configure Attestation Approval Authority
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Form Card */}
                <View style={styles.card}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={styles.cardSectionTitle}>Configure Attestation Authority</Text>
                    <TouchableOpacity
                      style={styles.backBtnPill}
                      onPress={() => setAttestationSubView(null)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="arrow-back" size={13} color="#FFFFFF" />
                      <Text style={styles.backBtnPillText}>Back</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.fieldLabel}>Institute/College/University *</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Enter College or Institute..."
                    placeholderTextColor="#94A3B8"
                    value={attestationAuthForm.college_name}
                    onChangeText={(val) => setAttestationAuthForm((prev) => ({ ...prev, college_name: val }))}
                  />

                  <Text style={styles.fieldLabel}>Employee *</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Enter Employee Name..."
                    placeholderTextColor="#94A3B8"
                    value={attestationAuthForm.employee_name}
                    onChangeText={(val) => setAttestationAuthForm((prev) => ({ ...prev, employee_name: val }))}
                  />

                  <View style={styles.formActionsRow}>
                    <TouchableOpacity
                      style={styles.secondaryActionBtn}
                      onPress={() =>
                        setAttestationAuthForm({
                          college_name: 'College of Forestry, VCSG UUHF',
                          employee_name: 'Dr. Virendra Kumar',
                        })
                      }
                      activeOpacity={0.7}
                    >
                      <Text style={styles.secondaryActionBtnText}>Reset</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.primaryActionBtn}
                      onPress={handleSaveAttestationApproval}
                      disabled={submitting}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.primaryActionBtnText}>Save</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Active Authority Card */}
                <View style={styles.sectionHeaderCard}>
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.cardTitleWithIcon}>
                      <Ionicons name="person-circle-outline" size={18} color="#4F46E5" />
                      <Text style={styles.cardTitle}>Active Attestation Approval Authority</Text>
                    </View>
                    <View style={styles.statusPillActive}>
                      <View style={styles.activeDotGreen} />
                      <Text style={styles.statusPillActiveText}>Active</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.cardsListContainer}>
                  <View style={styles.designationCard}>
                    <View style={styles.designationCardTop}>
                      <View style={styles.designationCardLeft}>
                        <View style={styles.avatarCircle}>
                          <Text style={styles.avatarCircleText}>
                            {(attestationApproval.employee_name || 'V').charAt(0)}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cardDesignationName}>{attestationApproval.employee_name}</Text>
                          <Text style={styles.cardDesignationId}>{attestationApproval.college_name}</Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        style={styles.cardEditBtn}
                        onPress={() =>
                          setAttestationAuthForm({
                            college_name: attestationApproval.college_name || '',
                            employee_name: attestationApproval.employee_name || '',
                          })
                        }
                        activeOpacity={0.7}
                      >
                        <Ionicons name="create-outline" size={16} color="#6366F1" />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.cardDivider} />

                    <View style={styles.designationCardBottom}>
                      <View style={styles.scopeBadge}>
                        <Ionicons name="ribbon-outline" size={14} color="#2563EB" />
                        <Text style={styles.scopeBadgeText}>
                          {attestationApproval.designation || 'Primary Attestation Sanction Authority'}
                        </Text>
                      </View>
                      <View style={styles.statusPillActive}>
                        <View style={styles.activeDotGreen} />
                        <Text style={styles.statusPillActiveText}>Active</Text>
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Multi-Select Designation Picker Modal */}
      <Modal visible={casDesignationPickerOpen || trainingPickerOpen || transportPickerOpen || vehiclePickerOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '85%' }]}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="checkbox-outline" size={20} color="#FFFFFF" />
                <Text style={styles.modalHeaderTitle}>Select Designations</Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setCasDesignationPickerOpen(false);
                  setTrainingPickerOpen(false);
                  setTransportPickerOpen(false);
                  setVehiclePickerOpen(false);
                  setPickerSearch('');
                }}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Search Input for Designations */}
            <View style={styles.dropdownSearchRow}>
              <Ionicons name="search" size={15} color="#94A3B8" />
              <TextInput
                style={styles.dropdownSearchInput}
                placeholder="Search designation..."
                placeholderTextColor="#94A3B8"
                value={pickerSearch}
                onChangeText={setPickerSearch}
              />
              {pickerSearch.length > 0 && (
                <TouchableOpacity onPress={() => setPickerSearch('')}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>

            {/* Quick Actions Row: Select All & Deselect All */}
            <View style={styles.dropdownActionsRow}>
              <TouchableOpacity
                style={[styles.dropdownActionBtn, styles.dropdownActionBtnBorder]}
                onPress={() => {
                  const allIds = (meta.designations || []).map((d) => String(d.id));
                  if (casDesignationPickerOpen) setSelectedCasDesignationIds(allIds);
                  else if (trainingPickerOpen) setSelectedTrainingIds(allIds);
                  else if (transportPickerOpen) setSelectedTransportIds(allIds);
                  else if (vehiclePickerOpen) setSelectedVehicleIds(allIds);
                }}
              >
                <Text style={styles.dropdownActionBtnText}>Select All</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.dropdownActionBtn}
                onPress={() => {
                  if (casDesignationPickerOpen) setSelectedCasDesignationIds([]);
                  else if (trainingPickerOpen) setSelectedTrainingIds([]);
                  else if (transportPickerOpen) setSelectedTransportIds([]);
                  else if (vehiclePickerOpen) setSelectedVehicleIds([]);
                }}
              >
                <Text style={styles.dropdownActionBtnText}>Deselect All</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScrollBody}>
              {(meta.designations || [])
                .filter((des) =>
                  (des.designation_name || des.name || '')
                    .toLowerCase()
                    .includes(pickerSearch.toLowerCase().trim())
                )
                .map((des) => {
                  const targetIds = casDesignationPickerOpen
                    ? selectedCasDesignationIds
                    : trainingPickerOpen
                    ? selectedTrainingIds
                    : transportPickerOpen
                    ? selectedTransportIds
                    : selectedVehicleIds;

                  const setTargetIds = casDesignationPickerOpen
                    ? setSelectedCasDesignationIds
                    : trainingPickerOpen
                    ? setSelectedTrainingIds
                    : transportPickerOpen
                    ? setSelectedTransportIds
                    : setSelectedVehicleIds;

                  const isSelected = targetIds.includes(String(des.id));
                  return (
                    <TouchableOpacity
                      key={des.id}
                      style={styles.checkboxRow}
                      onPress={() => {
                        if (isSelected) {
                          setTargetIds((prev) => prev.filter((id) => id !== String(des.id)));
                        } else {
                          setTargetIds((prev) => [...prev, String(des.id)]);
                        }
                      }}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name={isSelected ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={isSelected ? '#6366F1' : '#94A3B8'}
                      />
                      <Text style={[styles.checkboxText, isSelected && styles.checkboxTextSelected]}>
                        {des.designation_name || des.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
            </ScrollView>
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.primaryActionBtn}
                onPress={() => {
                  setCasDesignationPickerOpen(false);
                  setTrainingPickerOpen(false);
                  setTransportPickerOpen(false);
                  setVehiclePickerOpen(false);
                  setPickerSearch('');
                }}
              >
                <Text style={styles.primaryActionBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* College Head Add / Edit Modal */}
      <Modal visible={collegeHeadModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderTitle}>
                {editingCollegeHead ? 'Edit College Head' : 'Add College Head'}
              </Text>
              <TouchableOpacity onPress={() => setCollegeHeadModalOpen(false)}>
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.fieldLabel}>College Name *</Text>
              <TextInput
                style={styles.textInput}
                value={collegeHeadForm.college_name}
                onChangeText={(v) => setCollegeHeadForm((p) => ({ ...p, college_name: v }))}
                placeholder="College Name"
              />
              <Text style={styles.fieldLabel}>Head Name (Employee) *</Text>
              <TextInput
                style={styles.textInput}
                value={collegeHeadForm.head_name}
                onChangeText={(v) => setCollegeHeadForm((p) => ({ ...p, head_name: v }))}
                placeholder="Employee / Professor Name"
              />
              <View style={styles.modalActionsRow}>
                <TouchableOpacity
                  style={styles.secondaryActionBtn}
                  onPress={() => setCollegeHeadModalOpen(false)}
                >
                  <Text style={styles.secondaryActionBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.primaryActionBtn}
                  onPress={handleSaveCollegeHead}
                  disabled={submitting}
                >
                  <Text style={styles.primaryActionBtnText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Department Head Add / Edit Modal */}
      <Modal visible={deptHeadModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderTitle}>
                {editingDeptHead ? 'Edit Department Head' : 'Add Department Head'}
              </Text>
              <TouchableOpacity onPress={() => setDeptHeadModalOpen(false)}>
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.fieldLabel}>College Name *</Text>
              <TextInput
                style={styles.textInput}
                value={deptHeadForm.college_name}
                onChangeText={(v) => setDeptHeadForm((p) => ({ ...p, college_name: v }))}
              />
              <Text style={styles.fieldLabel}>Department Name *</Text>
              <TextInput
                style={styles.textInput}
                value={deptHeadForm.department_name}
                onChangeText={(v) => setDeptHeadForm((p) => ({ ...p, department_name: v }))}
              />
              <Text style={styles.fieldLabel}>Head Name *</Text>
              <TextInput
                style={styles.textInput}
                value={deptHeadForm.head_name}
                onChangeText={(v) => setDeptHeadForm((p) => ({ ...p, head_name: v }))}
              />
              <View style={styles.modalActionsRow}>
                <TouchableOpacity
                  style={styles.secondaryActionBtn}
                  onPress={() => setDeptHeadModalOpen(false)}
                >
                  <Text style={styles.secondaryActionBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.primaryActionBtn}
                  onPress={handleSaveDeptHead}
                  disabled={submitting}
                >
                  <Text style={styles.primaryActionBtnText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* GPF Edit Modal */}
      <Modal visible={gpfModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderTitle}>Edit GPF Withdraw Authority</Text>
              <TouchableOpacity onPress={() => setGpfModalOpen(false)}>
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.fieldLabel}>I Authority</Text>
              <TextInput
                style={styles.textInput}
                value={gpfForm.auth_1}
                onChangeText={(v) => setGpfForm((p) => ({ ...p, auth_1: v }))}
              />
              <Text style={styles.fieldLabel}>II Authority</Text>
              <TextInput
                style={styles.textInput}
                value={gpfForm.auth_2}
                onChangeText={(v) => setGpfForm((p) => ({ ...p, auth_2: v }))}
              />
              <Text style={styles.fieldLabel}>III Authority</Text>
              <TextInput
                style={styles.textInput}
                value={gpfForm.auth_3}
                onChangeText={(v) => setGpfForm((p) => ({ ...p, auth_3: v }))}
              />
              <Text style={styles.fieldLabel}>IV Authority</Text>
              <TextInput
                style={styles.textInput}
                value={gpfForm.auth_4}
                onChangeText={(v) => setGpfForm((p) => ({ ...p, auth_4: v }))}
              />
              <View style={styles.modalActionsRow}>
                <TouchableOpacity
                  style={styles.secondaryActionBtn}
                  onPress={() => setGpfModalOpen(false)}
                >
                  <Text style={styles.secondaryActionBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.primaryActionBtn}
                  onPress={handleSaveGpf}
                  disabled={submitting}
                >
                  <Text style={styles.primaryActionBtnText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Increment Edit Modal */}
      <Modal visible={incModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderTitle}>Edit Increment Offer Authority</Text>
              <TouchableOpacity onPress={() => setIncModalOpen(false)}>
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.fieldLabel}>I Authority</Text>
              <TextInput
                style={styles.textInput}
                value={incForm.auth_1}
                onChangeText={(v) => setIncForm((p) => ({ ...p, auth_1: v }))}
              />
              <Text style={styles.fieldLabel}>II Authority</Text>
              <TextInput
                style={styles.textInput}
                value={incForm.auth_2}
                onChangeText={(v) => setIncForm((p) => ({ ...p, auth_2: v }))}
              />
              <Text style={styles.fieldLabel}>III Authority</Text>
              <TextInput
                style={styles.textInput}
                value={incForm.auth_3}
                onChangeText={(v) => setIncForm((p) => ({ ...p, auth_3: v }))}
              />
              <Text style={styles.fieldLabel}>IV Authority</Text>
              <TextInput
                style={styles.textInput}
                value={incForm.auth_4}
                onChangeText={(v) => setIncForm((p) => ({ ...p, auth_4: v }))}
              />
              <Text style={styles.fieldLabel}>V Authority</Text>
              <TextInput
                style={styles.textInput}
                value={incForm.auth_5}
                onChangeText={(v) => setIncForm((p) => ({ ...p, auth_5: v }))}
              />
              <View style={styles.modalActionsRow}>
                <TouchableOpacity
                  style={styles.secondaryActionBtn}
                  onPress={() => setIncModalOpen(false)}
                >
                  <Text style={styles.secondaryActionBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.primaryActionBtn}
                  onPress={handleSaveInc}
                  disabled={submitting}
                >
                  <Text style={styles.primaryActionBtnText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Logistic Complaint Add / Edit Modal */}
      <Modal visible={logisticModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderTitle}>
                {editingLogistic ? 'Edit Logistic Authority' : 'Add Logistic Authority'}
              </Text>
              <TouchableOpacity onPress={() => setLogisticModalOpen(false)}>
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.fieldLabel}>Institute/College/University *</Text>
              <TextInput
                style={styles.textInput}
                value={logisticForm.college_name}
                onChangeText={(v) => setLogisticForm((p) => ({ ...p, college_name: v }))}
              />
              <Text style={styles.fieldLabel}>I Authority *</Text>
              <TextInput
                style={styles.textInput}
                value={logisticForm.I_authority}
                onChangeText={(v) => setLogisticForm((p) => ({ ...p, I_authority: v }))}
                placeholder="Dr. Name, Designation..."
              />
              <Text style={styles.fieldLabel}>II Authority</Text>
              <TextInput
                style={styles.textInput}
                value={logisticForm.II_authority}
                onChangeText={(v) => setLogisticForm((p) => ({ ...p, II_authority: v }))}
                placeholder="Second authority names..."
              />
              <Text style={styles.fieldLabel}>Complaint Name *</Text>
              <TextInput
                style={styles.textInput}
                value={logisticForm.complaint_name}
                onChangeText={(v) => setLogisticForm((p) => ({ ...p, complaint_name: v }))}
                placeholder="e.g. Water, Computer, Electricity"
              />
              <View style={styles.modalActionsRow}>
                <TouchableOpacity
                  style={styles.secondaryActionBtn}
                  onPress={() => setLogisticModalOpen(false)}
                >
                  <Text style={styles.secondaryActionBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.primaryActionBtn}
                  onPress={handleSaveLogistic}
                  disabled={submitting}
                >
                  <Text style={styles.primaryActionBtnText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Resignation Add / Edit Modal */}
      <Modal visible={resignationModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderTitle}>
                {editingResignation ? 'Edit Resignation Authority' : 'Add Resignation Authority'}
              </Text>
              <TouchableOpacity onPress={() => setResignationModalOpen(false)}>
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.fieldLabel}>Authority (For Teaching)</Text>
              <TextInput
                style={styles.textInput}
                value={resignationForm.auth_teaching}
                onChangeText={(v) => setResignationForm((p) => ({ ...p, auth_teaching: v }))}
              />
              <Text style={styles.fieldLabel}>Authority (For Non-Teaching)</Text>
              <TextInput
                style={styles.textInput}
                value={resignationForm.auth_non_teaching}
                onChangeText={(v) => setResignationForm((p) => ({ ...p, auth_non_teaching: v }))}
              />
              <Text style={styles.fieldLabel}>Final Authority</Text>
              <TextInput
                style={styles.textInput}
                value={resignationForm.final_auth}
                onChangeText={(v) => setResignationForm((p) => ({ ...p, final_auth: v }))}
              />
              <View style={styles.modalActionsRow}>
                <TouchableOpacity
                  style={styles.secondaryActionBtn}
                  onPress={() => setResignationModalOpen(false)}
                >
                  <Text style={styles.secondaryActionBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.primaryActionBtn}
                  onPress={handleSaveResignation}
                  disabled={submitting}
                >
                  <Text style={styles.primaryActionBtnText}>Save</Text>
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
  toast: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    left: 20,
    right: 20,
    zIndex: 9999,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#6366F1',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 8,
  },
  toastText: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerMainTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  headerSub: {
    fontSize: 10,
    fontWeight: '600',
    color: '#818CF8',
    letterSpacing: 0.8,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 5,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveText: {
    fontSize: 11,
    fontWeight: '700',
  },
  refreshIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsNavContainer: {
    backgroundColor: '#1E293B',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  tabsNavScroll: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  subTabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
  },
  subTabPillActive: {
    backgroundColor: '#6366F1',
    borderColor: '#6366F1',
  },
  subTabPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  subTabPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  purpleBanner: {
    backgroundColor: '#6366F1',
    borderRadius: 14,
    padding: 16,
    gap: 12,
    shadowColor: '#6366F1',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bannerIconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTextBox: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bannerSubtitle: {
    fontSize: 12,
    color: '#E0E7FF',
    marginTop: 2,
    lineHeight: 16,
  },
  backToProfileBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  backToProfileBtnText: {
    color: '#6366F1',
    fontSize: 11,
    fontWeight: '700',
  },
  bannerBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  bannerBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  bannerBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  bannerActionGreenBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#10B981',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  bannerActionGreenBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
    gap: 12,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardTitleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
  },
  cardSectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 8,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: -4,
  },
  pickerTriggerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  pickerTriggerText: {
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '500',
    flex: 1,
  },
  infoTipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EFF6FF',
    padding: 10,
    borderRadius: 8,
  },
  infoTipText: {
    fontSize: 11,
    color: '#1D4ED8',
    flex: 1,
    lineHeight: 15,
  },
  formActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  formButtonsRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 6,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#6366F1',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
  },
  primaryActionBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
  },
  secondaryActionBtnText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
  },
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
    marginTop: 16,
  },
  tableCardHeader: {
    backgroundColor: '#4338CA',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  tableCardHeaderText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  activeCountBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 8,
  },
  activeCountBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  tableToolsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 8,
  },
  searchBarFlex: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: '#1E293B',
    padding: 0,
  },
  tableHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  thText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  tableBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
    backgroundColor: '#FFFFFF',
  },
  tableBodyRowAlt: {
    backgroundColor: '#F8FAFC',
  },
  colNum: {
    width: 32,
    fontSize: 12,
    color: '#64748B',
  },
  colDesignation: {
    flex: 2,
  },
  colScope: {
    flex: 2,
  },
  colStatus: {
    width: 70,
    alignItems: 'center',
  },
  colActionRevoke: {
    width: 44,
    alignItems: 'center',
  },
  colActionEdit: {
    width: 50,
    alignItems: 'center',
  },
  colFlex2: {
    flex: 2,
  },
  colFlexFull: {
    flex: 1,
  },
  tdText: {
    fontSize: 12,
    color: '#334155',
  },
  tdBoldName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  tdSubId: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 2,
  },
  scopeText: {
    fontSize: 11,
    color: '#15803D',
    fontWeight: '600',
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  activePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
  },
  revokeBtn: {
    width: 30,
    height: 30,
    borderRadius: 6,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editPencilBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#1E293B',
  },
  rowTwoCols: {
    flexDirection: 'row',
    gap: 12,
  },
  uploadBoxSection: {
    gap: 6,
    padding: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chooseFileBtn: {
    backgroundColor: '#E2E8F0',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  chooseFileBtnText: {
    color: '#1E293B',
    fontSize: 12,
    fontWeight: '600',
  },
  fileNamePreviewText: {
    flex: 1,
    fontSize: 12,
    color: '#64748B',
  },
  uploadHint: {
    fontSize: 11,
    color: '#94A3B8',
  },
  uploadedTag: {
    fontSize: 11,
    color: '#16A34A',
    fontWeight: '600',
  },
  signatureCardBox: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
  sigCardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#166534',
  },
  sigCardSub: {
    fontSize: 11,
    color: '#15803D',
  },
  backBtnPill: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backBtnPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  subBannerPill: {
    backgroundColor: '#4338CA',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    shadowColor: '#4338CA',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  subBannerPillText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  leaveTierDetailsBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 10,
    gap: 6,
    marginTop: 4,
  },
  leaveTierDetailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  leaveTierDetailLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  leaveTierDetailVal: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
    flex: 1,
  },
  leaveCardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
    marginTop: 6,
  },
  leaveCard: {
    width: '48.2%',
    backgroundColor: '#1E3A8A',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    gap: 12,
    shadowColor: '#1E3A8A',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  leaveCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  leaveCircleNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leaveCircleNumText: {
    color: '#1E3A8A',
    fontSize: 11,
    fontWeight: '800',
  },
  leaveCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  leaveCardCount: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  leaveClickHereBtn: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 20,
    paddingVertical: 7,
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
  },
  leaveClickHereBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#6366F1',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  modalHeaderTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalBody: {
    padding: 16,
    gap: 12,
  },
  modalScrollBody: {
    padding: 16,
    maxHeight: 380,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  checkboxText: {
    fontSize: 13,
    color: '#334155',
    flex: 1,
  },
  checkboxTextSelected: {
    fontWeight: '700',
    color: '#6366F1',
  },
  modalFooter: {
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    alignItems: 'flex-end',
  },
  modalActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 8,
  },
  cardDesc: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
    marginBottom: 12,
    lineHeight: 16,
  },
  dropdownExpandBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    marginTop: 6,
    marginBottom: 12,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  dropdownSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 8,
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 13,
    color: '#1E293B',
    padding: 0,
  },
  dropdownActionsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#F1F5F9',
  },
  dropdownActionBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownActionBtnBorder: {
    borderRightWidth: 1,
    borderRightColor: '#CBD5E1',
  },
  dropdownActionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4338CA',
  },
  dropdownItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  dropdownItemText: {
    fontSize: 13,
    color: '#334155',
    flex: 1,
  },
  dropdownItemTextSelected: {
    fontWeight: '600',
    color: '#4338CA',
  },
  awardTableHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  awardThText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  serialCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  serialCircleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4338CA',
  },
  briefcaseBox: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  sectionHeaderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4 },
      android: { elevation: 2 },
    }),
  },
  cardsListContainer: {
    gap: 10,
    marginBottom: 20,
  },
  designationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Platform.select({
      ios: { shadowColor: '#0F172A', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 5 },
      android: { elevation: 2 },
    }),
  },
  designationCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  designationCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  cardDesignationName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
  },
  cardDesignationId: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  cardRevokeBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 10,
  },
  designationCardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  scopeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    flexShrink: 1,
  },
  scopeBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E40AF',
  },
  statusPillActive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  activeDotGreen: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#16A34A',
  },
  statusPillActiveText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#15803D',
  },
  emptyCardBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#334155',
    marginTop: 12,
  },
  emptyCardSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
    textAlign: 'center',
  },
  searchBarWrapperCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3 },
      android: { elevation: 1 },
    }),
  },
  cardEditBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierHierarchyContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 8,
  },
  tierItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  tierLabelText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  tierValueText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
    maxWidth: '65%',
    textAlign: 'right',
  },
  // Stepper Styles for GPF, Increment
  stepperContainer: {
    gap: 0,
    marginTop: 6,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  stepIndicatorCol: {
    alignItems: 'center',
    width: 28,
  },
  stepCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#EEF2FF',
    borderWidth: 1.5,
    borderColor: '#6366F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#4F46E5',
  },
  stepConnectorLine: {
    width: 2,
    height: 34,
    backgroundColor: '#C7D2FE',
    marginVertical: 2,
  },
  stepContentCard: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 8,
  },
  stepContentCardFinal: {
    backgroundColor: '#EEF2FF',
    borderColor: '#C7D2FE',
  },
  stepContentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  stepTierBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: '#4F46E5',
    backgroundColor: '#E0E7FF',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  stepTierRoleHint: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '600',
  },
  stepPersonName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  stepPersonNameFinal: {
    fontSize: 14,
    fontWeight: '800',
    color: '#312E81',
  },
  finalAuthorityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#4F46E5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  finalAuthorityBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  // Logistic Demand / Complaint Styles
  complaintCategoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  complaintCategoryPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  collegeLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginVertical: 8,
  },
  collegeLocationText: {
    fontSize: 12,
    color: '#64748B',
    flex: 1,
  },
  authorityTiersGrid: {
    gap: 8,
  },
  authorityTierBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 10,
  },
  authorityTierBoxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  authorityTierNumberTag: {
    fontSize: 10,
    fontWeight: '700',
    color: '#4F46E5',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  authorityTierBoxTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  authorityTierPersonName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  chipsScroll: {
    marginVertical: 6,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: '#6366F1',
    borderColor: '#6366F1',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  // Leave Cards Modern Layout
  leaveCardNew: {
    width: '48.2%',
    backgroundColor: '#1E3A8A',
    borderRadius: 14,
    padding: 14,
    gap: 6,
    shadowColor: '#1E3A8A',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  leaveCardNewFull: {
    width: '100%',
    backgroundColor: '#312E81',
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginTop: 2,
  },
  leaveCardFullRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  leaveCardFullLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  leaveTierNumberBadgeFull: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leaveTitleRowFull: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  apexBadge: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  apexBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  leaveCardFullRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  leaveCardNewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  leaveTierNumberBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  leaveTierNumberText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  leaveCardNewTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  leaveCardNewScope: {
    fontSize: 11,
    color: '#C7D2FE',
    fontWeight: '500',
  },
  leaveCardNewFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.15)',
    paddingTop: 8,
  },
  leaveCountBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  leaveCountBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  leaveManageLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  leaveManageLinkText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#EEF2FF',
    borderWidth: 1.5,
    borderColor: '#C7D2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCircleText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#4338CA',
  },
  // Resignation Cadre Cards
  cadreCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 6,
    marginBottom: 10,
  },
  cadreHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cadreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  cadreBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4F46E5',
  },
  cadreFlowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  cadreStepBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 8,
  },
  cadreStepLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
    marginBottom: 2,
  },
  cadreStepName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  // Selected Tags Container
  selectedTagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
    marginBottom: 4,
  },
  selectedTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  selectedTagPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4338CA',
  },
  // Attestation Form Styles
  radioGroupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
    marginBottom: 6,
  },
  radioButtonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  radioButtonItemActive: {
    borderColor: '#6366F1',
    backgroundColor: '#EEF2FF',
  },
  radioCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: '#6366F1',
  },
  radioInnerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#6366F1',
  },
  radioLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  radioLabelActive: {
    color: '#4F46E5',
    fontWeight: '700',
  },
  dateInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
    height: 44,
  },
  dateInputText: {
    fontSize: 14,
    color: '#1E293B',
    flex: 1,
  },
  cardActionsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardDeleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scheduleDatesBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 6,
  },
  scheduleDateCol: {
    gap: 2,
  },
  scheduleDateLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  scheduleDateValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  scheduleDateValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
});
