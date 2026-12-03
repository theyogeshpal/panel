import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../constants/theme';

/**
 * Reusable Mobile Pagination Bar
 * Props:
 * - currentPage: number (1-based)
 * - totalItems: number
 * - pageSize: number (default 10)
 * - onPageChange: (newPage: number) => void
 * - onPageSizeChange?: (newSize: number) => void
 * - pageSizeOptions?: number[] (e.g. [10, 25, 50, 100])
 */
export function PaginationBar({
  currentPage = 1,
  totalItems = 0,
  totalRecords,
  totalPages: propTotalPages,
  pageSize = 10,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50],
}) {
  const count = totalRecords !== undefined ? totalRecords : totalItems;
  const totalPages = propTotalPages !== undefined ? propTotalPages : Math.max(1, Math.ceil(count / pageSize));
  const startItem = count === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(count, currentPage * pageSize);

  const canPrev = currentPage > 1;
  const canNext = currentPage < totalPages;

  return (
    <View style={styles.container}>
      {/* Top / Info Row */}
      <View style={styles.infoRow}>
        <Text style={styles.infoText}>
          Showing <Text style={styles.boldText}>{startItem}</Text> to{' '}
          <Text style={styles.boldText}>{endItem}</Text> of{' '}
          <Text style={styles.boldText}>{count}</Text> entries
        </Text>

        {/* Page size picker if onPageSizeChange is provided */}
        {onPageSizeChange && (
          <View style={styles.pageSizeRow}>
            {pageSizeOptions.map((sz) => {
              const active = sz === pageSize;
              return (
                <TouchableOpacity
                  key={sz}
                  style={[styles.pageSizePill, active && styles.pageSizePillActive]}
                  onPress={() => onPageSizeChange(sz)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.pageSizeText, active && styles.pageSizeTextActive]}>
                    {sz}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {/* Navigation Controls */}
      <View style={styles.controlsRow}>
        {/* First Page Button */}
        <TouchableOpacity
          style={[styles.btn, !canPrev && styles.btnDisabled]}
          onPress={() => canPrev && onPageChange(1)}
          disabled={!canPrev}
          activeOpacity={0.7}
        >
          <Ionicons
            name="play-back-outline"
            size={14}
            color={canPrev ? THEME.colors.primary : '#94A3B8'}
          />
        </TouchableOpacity>

        {/* Previous Page Button */}
        <TouchableOpacity
          style={[styles.btn, !canPrev && styles.btnDisabled]}
          onPress={() => canPrev && onPageChange(currentPage - 1)}
          disabled={!canPrev}
          activeOpacity={0.7}
        >
          <Ionicons
            name="chevron-back"
            size={16}
            color={canPrev ? THEME.colors.primary : '#94A3B8'}
          />
          <Text style={[styles.btnText, !canPrev && styles.btnTextDisabled]}>Prev</Text>
        </TouchableOpacity>

        {/* Page Indicator */}
        <View style={styles.pageBadge}>
          <Text style={styles.pageBadgeText}>
            Page {currentPage} of {totalPages}
          </Text>
        </View>

        {/* Next Page Button */}
        <TouchableOpacity
          style={[styles.btn, !canNext && styles.btnDisabled]}
          onPress={() => canNext && onPageChange(currentPage + 1)}
          disabled={!canNext}
          activeOpacity={0.7}
        >
          <Text style={[styles.btnText, !canNext && styles.btnTextDisabled]}>Next</Text>
          <Ionicons
            name="chevron-forward"
            size={16}
            color={canNext ? THEME.colors.primary : '#94A3B8'}
          />
        </TouchableOpacity>

        {/* Last Page Button */}
        <TouchableOpacity
          style={[styles.btn, !canNext && styles.btnDisabled]}
          onPress={() => canNext && onPageChange(totalPages)}
          disabled={!canNext}
          activeOpacity={0.7}
        >
          <Ionicons
            name="play-forward-outline"
            size={14}
            color={canNext ? THEME.colors.primary : '#94A3B8'}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    gap: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  infoText: {
    fontSize: 12,
    color: '#64748B',
  },
  boldText: {
    fontWeight: '700',
    color: '#1E293B',
  },
  pageSizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pageSizePill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  pageSizePillActive: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },
  pageSizeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  pageSizeTextActive: {
    color: '#FFFFFF',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
  },
  btnDisabled: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  btnText: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.primary,
  },
  btnTextDisabled: {
    color: '#94A3B8',
  },
  pageBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  pageBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
});

export default PaginationBar;
