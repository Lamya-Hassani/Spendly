import { StyleSheet, View } from 'react-native';
import { colors } from '../constants/theme';

/** Horizontal bar; the value is limited to 0-100 so overspending does not overflow. */
export default function ProgressBar({ percentage, color }) {
  const width = `${Math.min(Math.max(percentage, 0), 100)}%`;
  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
});
