import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';
import { usesMockData } from '../services/statisticsService';

/** Scrollable page that handles loading, error with retry, and pull to refresh. */
export default function DataScreen({ header, state, children }) {
  const { data, error, loading, reload } = state;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading && !!data} onRefresh={reload} />}
    >
      {header}
      {usesMockData && <Text style={styles.notice}>Demo data: the API is not configured.</Text>}
      {loading && !data && <ActivityIndicator size="large" color={colors.primary} style={styles.center} />}
      {error && (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <Pressable accessibilityRole="button" onPress={reload} style={styles.button}>
            <Text style={styles.buttonText}>Try again</Text>
          </Pressable>
        </View>
      )}
      {data && children(data)}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  // Readable width on tablets
  content: { padding: 16, width: '100%', maxWidth: 640, alignSelf: 'center' },
  notice: { color: colors.warning, marginBottom: 12 },
  center: { alignItems: 'center', marginTop: 48 },
  error: { color: colors.danger, fontSize: 16, textAlign: 'center', marginBottom: 16 },
  button: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 20, paddingVertical: 12 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});
