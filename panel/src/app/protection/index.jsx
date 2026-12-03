import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, TouchableOpacity, Modal, TextInput, Switch, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ModuleScaffold, moduleCardStyles as cs } from '../../components/ModuleScaffold';
import { enterpriseModulesService } from '../../services/enterpriseModulesService';

const TABS = [
  { id: 'roles', label: 'Roles & Access', icon: 'people-circle-outline' },
  { id: 'ips', label: 'IP Whitelisting', icon: 'globe-outline' },
];

export default function ProtectionScreen() {
  const [activeTab, setActiveTab] = useState('roles');
  const [data, setData] = useState({ roles: [], ip_settings: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [ipForm, setIpForm] = useState({ name: '', ip_address: '' });

  const showToast = (m) => {
    setToast(m);
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async (manual = false) => {
    if (manual) setRefreshing(true);
    const res = await enterpriseModulesService.getSecurity(manual);
    setData(res.data || { roles: [], ip_settings: [] });
    setIsLive(res.isLive);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    loadData(false);
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const src = activeTab === 'roles' ? data.roles || [] : data.ip_settings || [];
    if (!q) return src;
    return src.filter((x) => JSON.stringify(x).toLowerCase().includes(q));
  }, [data, activeTab, search]);

  const handleToggleRole = async (role) => {
    await enterpriseModulesService.toggleRole(role.id);
    setData((prev) => ({
      ...prev,
      roles: prev.roles.map((r) => (r.id === role.id ? { ...r, is_active: r.is_active ? 0 : 1 } : r)),
    }));
    showToast(`Role "${role.name}" updated.`);
  };

  const handleAddIp = async () => {
    if (!ipForm.name.trim() || !ipForm.ip_address.trim()) {
      Alert.alert('Required', 'Network Label and IP Address are required.');
      return;
    }
    const res = await enterpriseModulesService.addIpRule(ipForm);
    setData((prev) => ({ ...prev, ip_settings: [res.data, ...(prev.ip_settings || [])] }));
    setModalOpen(false);
    setIpForm({ name: '', ip_address: '' });
    showToast(res.message);
  };

  const handleDeleteIp = (rule) => {
    Alert.alert('Remove IP Rule', `Remove ${rule.name} (${rule.ip_address})?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await enterpriseModulesService.deleteIpRule(rule.id);
          setData((prev) => ({ ...prev, ip_settings: prev.ip_settings.filter((x) => x.id !== rule.id) }));
          showToast('IP rule removed.');
        },
      },
    ]);
  };

  return (
    <>
      <ModuleScaffold
        title="Protection & Security"
        subtitle="Role-based permissions & campus IP whitelist protection"
        icon="shield"
        isLive={isLive}
        loading={loading}
        refreshing={refreshing}
        onRefresh={() => loadData(true)}
        tabs={TABS}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search roles or IP rules..."
        addLabel={activeTab === 'ips' ? 'Add IP Rule' : undefined}
        onAddPress={() => setModalOpen(true)}
        toastMessage={toast}
        stats={[
          { label: 'Active Roles', value: (data.roles || []).filter((r) => r.is_active).length, color: '#059669' },
          { label: 'Total Roles', value: (data.roles || []).length },
          { label: 'Allowed IPs', value: (data.ip_settings || []).length, color: '#4F46E5' },
        ]}
      >
        {filtered.map((item, idx) =>
          activeTab === 'roles' ? (
            <View key={item.id || idx} style={cs.card}>
              <View style={cs.cardTop}>
                <View style={cs.serialBadge}>
                  <Text style={cs.serialText}>#{idx + 1}</Text>
                </View>
                <Text style={cs.cardTitle}>{item.name}</Text>
                <Switch
                  value={Boolean(item.is_active)}
                  onValueChange={() => handleToggleRole(item)}
                  trackColor={{ false: '#CBD5E1', true: '#4F46E5' }}
                  thumbColor="#FFFFFF"
                />
              </View>
              <Text style={cs.cardSub}>Guard: {item.guard_name || 'web'}</Text>
              <View style={cs.detailsBox}>
                <Text style={{ fontSize: 12, color: '#475569' }}>
                  {item.description || 'System role access control.'}
                </Text>
              </View>
            </View>
          ) : (
            <View key={item.id || idx} style={cs.card}>
              <View style={cs.cardTop}>
                <View style={cs.serialBadge}>
                  <Text style={cs.serialText}>#{idx + 1}</Text>
                </View>
                <Text style={cs.cardTitle}>{item.name}</Text>
                <TouchableOpacity style={cs.btnDanger} onPress={() => handleDeleteIp(item)}>
                  <Ionicons name="trash-outline" size={14} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
              <View style={cs.detailsBox}>
                <View style={cs.detailRow}>
                  <Text style={cs.detailLabel}>Allowed IP / CIDR</Text>
                  <Text style={[cs.detailValue, { color: '#4338CA' }]}>{item.ip_address}</Text>
                </View>
              </View>
            </View>
          )
        )}
      </ModuleScaffold>

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => setModalOpen(false)}>
        <View style={cs.modalOverlay}>
          <View style={cs.modalCard}>
            <View style={cs.modalHeader}>
              <Text style={cs.modalTitle}>Add Whitelisted IP</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <View style={cs.modalBody}>
              <Text style={cs.label}>Campus / Network Name *</Text>
              <TextInput
                style={cs.input}
                placeholder="e.g. Bharsar Admin Block"
                value={ipForm.name}
                onChangeText={(v) => setIpForm({ ...ipForm, name: v })}
              />
              <Text style={cs.label}>IP Address / CIDR *</Text>
              <TextInput
                style={cs.input}
                placeholder="e.g. 192.168.29.0/24"
                value={ipForm.ip_address}
                onChangeText={(v) => setIpForm({ ...ipForm, ip_address: v })}
              />
              <TouchableOpacity style={cs.saveBtn} onPress={handleAddIp}>
                <Text style={cs.saveBtnText}>Save IP Rule</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
