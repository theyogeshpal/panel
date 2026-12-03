import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ModuleScaffold, moduleCardStyles as cs } from '../../components/ModuleScaffold';
import { enterpriseModulesService } from '../../services/enterpriseModulesService';
import { exportListToCSV } from '../../utils/csvGenerator';

const TABS = [
  { id: 'docs', label: 'Official Documents', icon: 'document-text-outline' },
  { id: 'logs', label: 'System & NOC Audit Logs', icon: 'trail-sign-outline' },
];

export default function ViewRecordsScreen() {
  const [activeTab, setActiveTab] = useState('docs');
  const [data, setData] = useState({ official_documents: [], audit_logs: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState(null);
  const [inspectModal, setInspectModal] = useState({ visible: false, item: null, type: 'doc' });

  const showToast = (m) => {
    setToast(m);
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async (manual = false) => {
    if (manual) setRefreshing(true);
    const res = await enterpriseModulesService.getRecordsAudits(manual);
    setData(res.data || { official_documents: [], audit_logs: [] });
    setIsLive(res.isLive);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    loadData(false);
  }, []);

  const list = useMemo(() => {
    const q = search.toLowerCase().trim();
    const src = activeTab === 'docs' ? data.official_documents || [] : data.audit_logs || [];
    if (!q) return src;
    return src.filter((r) => JSON.stringify(r).toLowerCase().includes(q));
  }, [data, activeTab, search]);

  const handleExport = async () => {
    await exportListToCSV(list, `uuhf_${activeTab === 'docs' ? 'official_docs' : 'audit_trail'}`);
    showToast('✓ Records exported to CSV successfully.');
  };

  return (
    <>
      <ModuleScaffold
        title="View Records & Audits"
        subtitle="Official institutional records, statutes & workflow audit trail"
        icon="search"
        isLive={isLive}
        loading={loading}
        refreshing={refreshing}
        onRefresh={() => loadData(true)}
        tabs={TABS}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search document title, audit action, ID..."
        addLabel="Export CSV"
        onAddPress={handleExport}
        toastMessage={toast}
        stats={[
          { label: 'Official Docs', value: (data.official_documents || []).length },
          { label: 'Audit Logs', value: (data.audit_logs || []).length, color: '#4F46E5' },
        ]}
      >
        {list.map((item, idx) =>
          activeTab === 'docs' ? (
            <TouchableOpacity
              key={item.id || idx}
              style={cs.card}
              activeOpacity={0.8}
              onPress={() => setInspectModal({ visible: true, item, type: 'doc' })}
            >
              <View style={cs.cardTop}>
                <View style={cs.serialBadge}>
                  <Text style={cs.serialText}>#{idx + 1}</Text>
                </View>
                <Text style={cs.cardTitle}>{item.document_title}</Text>
                <Ionicons name="information-circle-outline" size={16} color="#6366F1" />
              </View>
              <Text style={cs.cardSub}>
                {item.company_name} • Ref: {item.identification_number || '—'}
              </Text>
              <View style={cs.detailsBox}>
                <View style={cs.detailRow}>
                  <Text style={cs.detailLabel}>File</Text>
                  <Text style={cs.detailValue}>{item.document_file || '—'}</Text>
                </View>
                <View style={cs.detailRow}>
                  <Text style={cs.detailLabel}>Valid / Expiry</Text>
                  <Text style={cs.detailValue}>{item.expiry_date || 'Permanent'}</Text>
                </View>
              </View>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              key={item.id || idx}
              style={cs.card}
              activeOpacity={0.8}
              onPress={() => setInspectModal({ visible: true, item, type: 'log' })}
            >
              <View style={cs.cardTop}>
                <View style={cs.serialBadge}>
                  <Text style={cs.serialText}>#{idx + 1}</Text>
                </View>
                <Text style={cs.cardTitle}>{item.action}</Text>
                <View style={[cs.badge, { backgroundColor: '#DCFCE7' }]}>
                  <Text style={[cs.badgeText, { color: '#15803D' }]}>{item.to_status}</Text>
                </View>
              </View>
              <View style={cs.detailsBox}>
                <View style={cs.detailRow}>
                  <Text style={cs.detailLabel}>Transition</Text>
                  <Text style={cs.detailValue}>
                    {item.from_status} → {item.to_status}
                  </Text>
                </View>
                <View style={cs.detailRow}>
                  <Text style={cs.detailLabel}>Remarks</Text>
                  <Text style={cs.detailValue}>{item.remarks || '—'}</Text>
                </View>
                <View style={cs.detailRow}>
                  <Text style={cs.detailLabel}>Timestamp</Text>
                  <Text style={cs.detailValue}>{item.created_at}</Text>
                </View>
              </View>
            </TouchableOpacity>
          )
        )}
      </ModuleScaffold>

      {/* Record Inspection Modal */}
      <Modal visible={inspectModal.visible} transparent animationType="fade">
        <View style={cs.modalOverlay}>
          <View style={cs.modalCard}>
            <View style={cs.modalHeader}>
              <Text style={cs.modalTitle}>
                {inspectModal.type === 'doc' ? 'Official Document Record' : 'Audit Trail Entry'}
              </Text>
              <TouchableOpacity onPress={() => setInspectModal({ visible: false, item: null, type: 'doc' })}>
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <ScrollView style={cs.modalBody}>
              {inspectModal.type === 'doc' ? (
                <>
                  <Text style={cs.cardTitle}>{inspectModal.item?.document_title}</Text>
                  <Text style={cs.cardSub}>{inspectModal.item?.company_name}</Text>
                  <View style={[cs.detailsBox, { marginTop: 12 }]}>
                    <View style={cs.detailRow}>
                      <Text style={cs.detailLabel}>Identification / Order No</Text>
                      <Text style={[cs.detailValue, { color: '#4F46E5', fontWeight: '700' }]}>
                        {inspectModal.item?.identification_number || 'UUHF/DOC/2026/01'}
                      </Text>
                    </View>
                    <View style={cs.detailRow}>
                      <Text style={cs.detailLabel}>Document File</Text>
                      <Text style={cs.detailValue}>{inspectModal.item?.document_file || 'Attached (PDF)'}</Text>
                    </View>
                    <View style={cs.detailRow}>
                      <Text style={cs.detailLabel}>Valid Up to</Text>
                      <Text style={cs.detailValue}>{inspectModal.item?.expiry_date || 'Permanent Statute'}</Text>
                    </View>
                  </View>
                </>
              ) : (
                <>
                  <Text style={cs.cardTitle}>{inspectModal.item?.action}</Text>
                  <Text style={cs.cardSub}>Timestamp: {inspectModal.item?.created_at}</Text>
                  <View style={[cs.detailsBox, { marginTop: 12 }]}>
                    <View style={cs.detailRow}>
                      <Text style={cs.detailLabel}>State Transition</Text>
                      <Text style={[cs.detailValue, { color: '#15803D', fontWeight: '700' }]}>
                        {inspectModal.item?.from_status} → {inspectModal.item?.to_status}
                      </Text>
                    </View>
                    <View style={cs.detailRow}>
                      <Text style={cs.detailLabel}>Audit Remarks</Text>
                      <Text style={cs.detailValue}>{inspectModal.item?.remarks || 'System recorded event'}</Text>
                    </View>
                  </View>
                </>
              )}
              <TouchableOpacity
                style={[cs.saveBtn, { marginTop: 14 }]}
                onPress={() => setInspectModal({ visible: false, item: null, type: 'doc' })}
              >
                <Text style={cs.saveBtnText}>Done</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}
