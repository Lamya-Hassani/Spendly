import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Card from '../../components/Card';
import DataScreen from '../../components/DataScreen';
import ProgressBar from '../../components/ProgressBar';
import { colors } from '../../constants/theme';
import useMonthData from '../../hooks/useMonthData';
import { fetchCategoryStatistics, fetchMonthlyStatistics } from '../../services/statisticsService';
import { currentMonth, formatMoney, formatMonth, shiftMonth, shortMonth } from '../../utils/format';

const CHART_HEIGHT = 120;

const loadStatistics = async (month) => {
  const [monthly, byCategory] = await Promise.all([
    fetchMonthlyStatistics(month),
    fetchCategoryStatistics(month),
  ]);
  return { monthly, categories: byCategory.categories };
};

function MonthButton({ label, symbol, disabled, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.monthButton, disabled && styles.disabled]}
    >
      <Text style={styles.monthButtonText}>{symbol}</Text>
    </Pressable>
  );
}

function TrendChart({ trend }) {
  const highest = Math.max(...trend.map((item) => item.totalMinor), 1);
  return (
    <View style={styles.chart}>
      {trend.map((item, index) => (
        <View
          key={item.month}
          style={styles.column}
          accessible
          accessibilityLabel={`${formatMonth(item.month)}: ${formatMoney(item.totalMinor)}`}
        >
          <Text style={styles.barValue} numberOfLines={1}>{Math.round(item.totalMinor / 100)}</Text>
          <View
            style={[
              styles.bar,
              { height: Math.max((item.totalMinor / highest) * CHART_HEIGHT, 2) },
              // The last bar is the selected month
              index === trend.length - 1 && { backgroundColor: colors.primary },
            ]}
          />
          <Text style={styles.barLabel}>{shortMonth(item.month)}</Text>
        </View>
      ))}
    </View>
  );
}

function CategoryRow({ category }) {
  return (
    <View style={styles.category}>
      <View style={styles.categoryHeader}>
        <Text style={styles.categoryName} numberOfLines={1}>{category.name}</Text>
        <Text style={styles.categoryValue}>
          {formatMoney(category.totalMinor)} ({category.percentage}%)
        </Text>
      </View>
      <ProgressBar percentage={category.percentage} color={category.color} />
    </View>
  );
}

export default function StatisticsScreen() {
  const [month, setMonth] = useState(currentMonth);
  const state = useMonthData(loadStatistics, month);

  const header = (
    <View style={styles.monthPicker}>
      <MonthButton label="Previous month" symbol="‹" onPress={() => setMonth(shiftMonth(month, -1))} />
      <Text style={styles.month}>{formatMonth(month)}</Text>
      <MonthButton
        label="Next month"
        symbol="›"
        disabled={month >= currentMonth()}
        onPress={() => setMonth(shiftMonth(month, 1))}
      />
    </View>
  );

  return (
    <DataScreen state={state} header={header}>
      {({ monthly, categories }) => (
        <>
          <Card title="Monthly total">
            <Text style={styles.total}>{formatMoney(monthly.totalMinor)}</Text>
          </Card>
          <Card title="Last 6 months (MAD)">
            <TrendChart trend={monthly.trend} />
          </Card>
          <Card title="Spending by category">
            {categories.length === 0 && <Text style={styles.empty}>No expenses this month.</Text>}
            {categories.map((item) => <CategoryRow key={item.categoryId} category={item} />)}
          </Card>
        </>
      )}
    </DataScreen>
  );
}

const styles = StyleSheet.create({
  monthPicker: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  month: { color: colors.text, fontSize: 20, fontWeight: '700' },
  monthButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  monthButtonText: { color: colors.primary, fontSize: 30, lineHeight: 34 },
  disabled: { opacity: 0.3 },
  total: { color: colors.text, fontSize: 30, fontWeight: '700' },
  chart: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 4 },
  column: { flex: 1, alignItems: 'center' },
  bar: { width: '60%', borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: '#A9C9D6' },
  barValue: { color: colors.muted, fontSize: 12, marginBottom: 4 },
  barLabel: { color: colors.text, fontSize: 12, marginTop: 6 },
  category: { marginBottom: 14 },
  categoryHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  categoryName: { color: colors.text, fontSize: 16, fontWeight: '500', flex: 1, marginRight: 12 },
  categoryValue: { color: colors.muted },
  empty: { color: colors.muted },
});
