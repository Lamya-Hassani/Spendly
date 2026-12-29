import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';

export default function Card({ title, children }) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  title: { color: colors.muted, fontSize: 14, fontWeight: '600', marginBottom: 8 },
});
