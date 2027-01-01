import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { fetchTransactions } from '../../services/transactionService';
import {
  formatAmountFromMinor,
  formatDisplayDate,
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonthKey,
} from '../../utils/transactionFormat';

export default function TransactionHistoryScreen({
  navigation,
  token,
  baseUrl,
  categories = [],
  refreshKey,
  onSelectTransaction,
  onAddTransaction,
}) {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const loadTransactions = useCallback(
    async ({ isRefresh = false } = {}) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMessage('');

      try {
        const result = await fetchTransactions({
          baseUrl,
          token,
          month: selectedMonth || undefined,
          categoryId: selectedCategoryId || undefined,
        });
        setTransactions(Array.isArray(result?.data) ? result.data : []);
      } catch (error) {
        setErrorMessage(error.message || 'Unable to load transactions.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [baseUrl, token, selectedMonth, selectedCategoryId]
  );

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions, refreshKey]);

  const totalMinor = useMemo(
    () => transactions.reduce((sum, tx) => sum + (Number(tx.amountMinor) || 0), 0),
    [transactions]
  );

  const handleOpenDetail = (transaction) => {
    if (onSelectTransaction) {
      onSelectTransaction(transaction);
      return;
    }
    if (navigation && navigation.navigate) {
      navigation.navigate('TransactionDetail', {
        transactionId: transaction._id,
        transaction,
      });
    }
  };

  const handleAddPress = () => {
    if (onAddTransaction) {
      onAddTransaction();
      return;
    }
    if (navigation && navigation.navigate) {
      navigation.navigate('AddEditTransaction');
    }
  };

  const renderTransactionItem = ({ item }) => {
    const categoryName = item.category?.name || 'Uncategorized';
    const categoryColor = item.category?.color || '#64748B';

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => handleOpenDetail(item)}
        activeOpacity={0.75}
      >
        <View style={[styles.colorBar, { backgroundColor: categoryColor }]} />
        <View style={styles.cardBody}>
          <View style={styles.cardTopRow}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={styles.cardAmount}>
              -{formatAmountFromMinor(item.amountMinor, item.currency || 'MAD')}
            </Text>
          </View>
          <View style={styles.cardMetaRow}>
            <View style={[styles.categoryBadge, { backgroundColor: `${categoryColor}22` }]}>
              <Text style={[styles.categoryBadgeText, { color: categoryColor }]}>
                {categoryName}
              </Text>
            </View>
            <Text style={styles.cardDate}>{formatDisplayDate(item.date)}</Text>
          </View>
          {item.description ? (
            <Text style={styles.cardDescription} numberOfLines={1}>
              {item.description}
            </Text>
          ) : null}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Transactions</Text>
          <Text style={styles.subtitle}>
            {formatMonthLabel(selectedMonth)} • {transactions.length} record
            {transactions.length === 1 ? '' : 's'}
          </Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={handleAddPress}>
          <Text style={styles.addButtonText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Filtered Total Spending</Text>
        <Text style={styles.summaryAmount}>
          {formatAmountFromMinor(totalMinor, 'MAD')}
        </Text>
      </View>

      <View style={styles.monthFilterRow}>
        <TouchableOpacity
          style={styles.monthStepBtn}
          onPress={() => setSelectedMonth((prev) => shiftMonthKey(prev, -1))}
        >
          <Text style={styles.monthStepText}>‹ Prev</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.monthCenterBtn}
          onPress={() => setSelectedMonth((prev) => (prev ? '' : getCurrentMonthKey()))}
        >
          <Text style={styles.monthCenterText}>{formatMonthLabel(selectedMonth)}</Text>
          <Text style={styles.monthHintText}>
            {selectedMonth ? 'Tap to show all' : 'Tap for current month'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.monthStepBtn}
          onPress={() => setSelectedMonth((prev) => shiftMonthKey(prev, 1))}
        >
          <Text style={styles.monthStepText}>Next ›</Text>
        </TouchableOpacity>
      </View>

      {categories.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          <TouchableOpacity
            style={[
              styles.filterChip,
              selectedCategoryId === '' && styles.filterChipActive,
            ]}
            onPress={() => setSelectedCategoryId('')}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedCategoryId === '' && styles.filterChipTextActive,
              ]}
            >
              All
            </Text>
          </TouchableOpacity>
          {categories.map((cat) => {
            const active = selectedCategoryId === String(cat._id);
            return (
              <TouchableOpacity
                key={cat._id}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setSelectedCategoryId(active ? '' : String(cat._id))}
              >
                <View
                  style={[
                    styles.chipDot,
                    { backgroundColor: cat.color || '#64748B' },
                  ]}
                />
                <Text
                  style={[
                    styles.filterChipText,
                    active && styles.filterChipTextActive,
                  ]}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : null}

      {errorMessage ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <TouchableOpacity onPress={() => loadTransactions()}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#0F766E" />
          <Text style={styles.loadingText}>Loading transactions...</Text>
        </View>
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={(item) => String(item._id)}
          renderItem={renderTransactionItem}
          contentContainerStyle={
            transactions.length === 0 ? styles.emptyContainer : styles.listContent
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadTransactions({ isRefresh: true })}
              tintColor="#0F766E"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No transactions found</Text>
              <Text style={styles.emptySubtitle}>
                Try changing the month or category filter, or add your first expense.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  addButton: {
    backgroundColor: '#0F766E',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  summaryCard: {
    backgroundColor: '#0F172A',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
  },
  summaryLabel: {
    color: '#94A3B8',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  summaryAmount: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '700',
    marginTop: 4,
  },
  monthFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  monthStepBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  monthStepText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  monthCenterBtn: {
    alignItems: 'center',
  },
  monthCenterText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  monthHintText: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
  },
  categoryScroll: {
    paddingVertical: 6,
    paddingBottom: 12,
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: '#0F766E',
    borderColor: '#0F766E',
  },
  chipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#334155',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  errorBanner: {
    backgroundColor: '#FEE2E2',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  errorText: {
    color: '#991B1B',
    fontSize: 13,
    flex: 1,
    marginRight: 8,
  },
  retryText: {
    color: '#991B1B',
    fontWeight: '700',
    fontSize: 13,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#64748B',
    fontSize: 14,
  },
  listContent: {
    paddingBottom: 24,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  colorBar: {
    width: 5,
  },
  cardBody: {
    flex: 1,
    padding: 14,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
    flex: 1,
    marginRight: 10,
  },
  cardAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: '#DC2626',
  },
  cardMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  categoryBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  cardDate: {
    fontSize: 12,
    color: '#64748B',
  },
  cardDescription: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 6,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
  },
});
