import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, TouchableOpacity, Modal, TextInput, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ModuleScaffold, moduleCardStyles as cs } from '../../components/ModuleScaffold';
import { enterpriseModulesService } from '../../services/enterpriseModulesService';
import { authService } from '../../services/authService';

const TABS = [
  { id: 'all', label: 'All Leaves', icon: 'list-outline' },
  { id: 'Pending Approval', label: 'Pending', icon: 'time-outline' },
  { id: 'Approved', label: 'Approved', icon: 'checkmark-circle-outline' },
  { id: 'Rejected', label: 'Rejected', icon: 'close-circle-outline' },
];

export default function LeaveApprovalScreen() {
  const currentUser = authService.getUser();
  const isEmployee = currentUser?.role_id === 2;
  const [activeTab, setActiveTab] = useState(isEmployee ? 'Pending Approval' : 'all');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState(null);
  const [modal, setModal] = useState({ visible: false, item: null, status: 'Approved', remarks: '' });

  const showToast = (m) => {
    setToast(m);
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async (manual = false) => {
    if (manual) setRefreshing(true);
    const res = await enterpriseModulesService.getLeaveApprovals(manual);
    setItems(res.data || []);
    setIsLive(res.isLive);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    loadData(false);
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return items.filter((it) => {
      if (activeTab !== 'all' && (it.status || '').toLowerCase() !== activeTab.toLowerCase()) return false;
      if (!q) return true;
      return (
        (it.employee_name || '').toLowerCase().includes(q) ||
        (it.leave_type || '').toLowerCase().includes(q) ||
        (it.department || '').toLowerCase().includes(q)
      );
    });
  }, [items, activeTab, search]);

  const handleConfirm = async () => {
    if (!modal.remarks.trim()) {
      Alert.alert('Required', 'Please enter approval/rejection remarks.');
      return;
    }
    const res = await enterpriseModulesService.actionLeaveApproval(modal.item.id, modal.status, modal.remarks.trim());
    setItems((prev) => prev.map((x) => (x.id === modal.item.id ? { ...x, status: modal.status } : x)));
    setModal({ visible: false, item: null, status: 'Approved', remarks: '' });
    showToast(res.message);
  };

  return (
    <>
      <ModuleScaffold
        title="Leave / Attendance Approval"
        subtitle="Multi-level leave queue for HOD, Dean & Registrar action"
        icon="checkbox"
        isLive={isLive}
        loading={loading}
        refreshing={refreshing}
        onRefresh={() => loadData(true)}
        tabs={TABS}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search employee, leave type, department..."
        toastMessage={toast}
        stats={[
          { label: 'Total Requests', value: items.length },
          { label: 'Pending', value: items.filter((x) => x.status === 'Pending Approval').length, color: '#D97706' },
          { label: 'Approved', value: items.filter((x) => x.status === 'Approved').length, color: '#059669' },
        ]}
      >
        {filtered.map((item, idx) => {
          const isApproved = item.status === 'Approved';
          const isRejected = item.status === 'Rejected';
          return (
            <View key={item.id || idx} style={cs.card}>
              <View style={cs.cardTop}>
                <View style={cs.serialBadge}>
                  <Text style={cs.serialText}>#{idx + 1}</Text>
                </View>
                <Text style={cs.cardTitle}>{item.employee_name}</Text>
                <View
                  style={[
                    cs.badge,
                    { backgroundColor: isApproved ? '#DCFCE7' : isRejected ? '#FEE2E2' : '#FEF3C7' },
                  ]}
                >
                  <Text
                    style={[
                      cs.badgeText,
                      { color: isApproved ? '#15803D' : isRejected ? '#DC2626' : '#B45309' },
                    ]}
                  >
                    {item.status}
                  </Text>
                </View>
              </View>
              <Text style={cs.cardSub}>
                {item.leave_type} • {item.total_days} Day(s)
              </Text>
              <View style={cs.detailsBox}>
                <View style={cs.detailRow}>
                  <Text style={cs.detailLabel}>Dates</Text>
                  <Text style={cs.detailValue}>
                    {item.start_date} → {item.end_date}
                  </Text>
                </View>
                <View style={cs.detailRow}>
                  <Text style={cs.detailLabel}>Department</Text>
                  <Text style={cs.detailValue}>{item.department}</Text>
                </View>
                <View style={cs.detailRow}>
                  <Text style={cs.detailLabel}>Purpose</Text>
                  <Text style={cs.detailValue}>{item.purpose || '—'}</Text>
                </View>
              </View>
              {!isEmployee && item.status === 'Pending Approval' ? (
                <View style={cs.actionsRow}>
                  <TouchableOpacity
                    style={cs.btnSuccess}
                    onPress={() => setModal({ visible: true, item, status: 'Approved', remarks: '' })}
                  >
                    <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                    <Text style={cs.btnText}>Approve</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={cs.btnDanger}
                    onPress={() => setModal({ visible: true, item, status: 'Rejected', remarks: '' })}
                  >
                    <Ionicons name="close" size={14} color="#FFFFFF" />
                    <Text style={cs.btnText}>Reject</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          );
        })}
      </ModuleScaffold>

      <Modal visible={modal.visible} transparent animationType="fade">
        <View style={cs.modalOverlay}>
          <View style={cs.modalCard}>
            <View style={cs.modalHeader}>
              <Text style={cs.modalTitle}>{modal.status} Leave Application</Text>
              <TouchableOpacity onPress={() => setModal({ visible: false, item: null, status: 'Approved', remarks: '' })}>
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <View style={cs.modalBody}>
              <Text style={cs.cardSub}>
                {modal.item?.employee_name} ({modal.item?.leave_type})
              </Text>
              <Text style={cs.label}>Officer Remarks *</Text>
              <TextInput
                style={[cs.input, { minHeight: 70, textAlignVertical: 'top' }]}
                multiline
                placeholder="Enter remarks..."
                value={modal.remarks}
                onChangeText={(v) => setModal((p) => ({ ...p, remarks: v }))}
              />
              <TouchableOpacity
                style={[cs.saveBtn, { backgroundColor: modal.status === 'Approved' ? '#059669' : '#EF4444' }]}
                onPress={handleConfirm}
              >
                <Text style={cs.saveBtnText}>Confirm {modal.status}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
