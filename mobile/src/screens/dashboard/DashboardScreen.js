import { StyleSheet, Text, View } from 'react-native';
import Card from '../../components/Card';
import DataScreen from '../../components/DataScreen';
import ProgressBar from '../../components/ProgressBar';
import { colors } from '../../constants/theme';
import useMonthData from '../../hooks/useMonthData';
import { fetchMonthlyStatistics, fetchRecentTransactions } from '../../services/statisticsService';
import { currentMonth, formatDay, formatMoney, formatMonth } from '../../utils/format';

const loadDashboard = async (month) => {
  const [monthly, transactions] = await Promise.all([
    fetchMonthlyStatistics(month),
    fetchRecentTransactions(month),
  ]);
  return { monthly, transactions };
};

const budgetColor = (usedPercentage) => {
  if (usedPercentage > 100) return colors.danger;
  return usedPercentage >= 80 ? colors.warning : colors.primary;
};

function Budget({ budget }) {
  if (!budget) return <Text style={styles.muted}>No general budget set for this month.</Text>;
  const color = budgetColor(budget.usedPercentage);
  const exceeded = budget.remainingMinor < 0;
  return (
    <>
      <Text style={[styles.amount, { color }]}>{formatMoney(Math.abs(budget.remainingMinor))}</Text>
      <Text style={styles.detail}>
        {exceeded ? 'over your budget of' : 'left of'} {formatMoney(budget.limitMinor)} ({budget.usedPercentage}% used)
      </Text>
      <ProgressBar percentage={budget.usedPercentage} color={color} />
    </>
  );
}

function TransactionRow({ transaction }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle} numberOfLines={1}>{transaction.title}</Text>
        <Text style={styles.muted}>
          {transaction.category?.name || 'Unknown'}, {formatDay(transaction.date)}
        </Text>
      </View>
      <Text style={styles.rowTitle}>{formatMoney(transaction.amountMinor, transaction.currency)}</Text>
    </View>
  );
}

export default function DashboardScreen() {
  const month = currentMonth();
  const state = useMonthData(loadDashboard, month);

  return (
    <DataScreen state={state} header={<Text style={styles.month}>{formatMonth(month)}</Text>}>
      {({ monthly, transactions }) => (
        <>
          <Card title="Spent this month">
            <Text style={styles.amount}>{formatMoney(monthly.totalMinor)}</Text>
            <Text style={styles.muted}>
              {monthly.transactionCount} {monthly.transactionCount === 1 ? 'expense' : 'expenses'}
            </Text>
          </Card>
          <Card title="Remaining budget">
            <Budget budget={monthly.budget} />
          </Card>
          <Card title="Recent transactions">
            {transactions.length === 0 && <Text style={styles.muted}>No expenses yet this month.</Text>}
            {transactions.map((item) => <TransactionRow key={item._id} transaction={item} />)}
          </Card>
        </>
      )}
    </DataScreen>
  );
}

const styles = StyleSheet.create({
  month: { color: colors.text, fontSize: 22, fontWeight: '700', marginBottom: 12 },
  amount: { color: colors.text, fontSize: 30, fontWeight: '700' },
  detail: { color: colors.muted, marginTop: 2, marginBottom: 12 },
  muted: { color: colors.muted, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  rowText: { flex: 1, marginRight: 12 },
  rowTitle: { color: colors.text, fontSize: 16, fontWeight: '500' },
});
