import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  createCategory,
  deleteCategory,
  fetchCategories,
  updateCategory,
} from '../../services/categoryBudgetService';

const palette = {
  background: '#F4F7F9',
  card: '#FFFFFF',
  text: '#16303F',
  muted: '#5B6B77',
  border: '#DCE4EA',
  primary: '#1B6F8A',
  danger: '#B42318',
};

const EMPTY_FORM = { name: '', color: '#FFB86B', icon: 'tag' };

export default function CategoriesScreen({ token }) {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setCategories(await fetchCategories(token));
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        await updateCategory(token, editingId, form);
      } else {
        await createCategory(token, form);
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadCategories();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  const beginEdit = (category) => {
    setEditingId(category._id);
    setForm({
      name: category.name,
      color: category.color || EMPTY_FORM.color,
      icon: category.icon || EMPTY_FORM.icon,
    });
    setError('');
  };

  const remove = (category) => {
    Alert.alert(
      'Delete category?',
      `Delete "${category.name}"? Categories used by transactions or budgets must be reassigned first.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setError('');
            try {
              await deleteCategory(token, category._id);
              await loadCategories();
            } catch (deleteError) {
              setError(deleteError.message);
            }
          },
        },
      ]
    );
  };

  const renderCategory = ({ item }) => (
    <View style={styles.categoryRow}>
      <View style={[styles.colorDot, { backgroundColor: item.color || palette.primary }]} />
      <View style={styles.categoryInfo}>
        <Text style={styles.categoryName}>{item.name}</Text>
        <Text style={styles.categoryMeta}>{item.icon || 'tag'}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Edit ${item.name}`}
        onPress={() => beginEdit(item)}
        style={styles.smallButton}
      >
        <Text style={styles.smallButtonText}>Edit</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Delete ${item.name}`}
        onPress={() => remove(item)}
        style={[styles.smallButton, styles.deleteButton]}
      >
        <Text style={[styles.smallButtonText, styles.deleteText]}>Delete</Text>
      </Pressable>
    </View>
  );

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={loading ? [] : categories}
      keyExtractor={(item) => item._id}
      renderItem={renderCategory}
      ListHeaderComponent={
        <View>
          <Text style={styles.title}>Categories</Text>
          <Text style={styles.subtitle}>Organize expenses with your own labels.</Text>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>
              {editingId ? 'Edit category' : 'Add a category'}
            </Text>
            <Text style={styles.label}>Name</Text>
            <TextInput
              accessibilityLabel="Category name"
              value={form.name}
              onChangeText={(name) => setForm((current) => ({ ...current, name }))}
              placeholder="e.g. Food"
              placeholderTextColor={palette.muted}
              maxLength={50}
              style={styles.input}
            />
            <Text style={styles.label}>Color (hex)</Text>
            <TextInput
              accessibilityLabel="Category color"
              value={form.color}
              onChangeText={(color) => setForm((current) => ({ ...current, color }))}
              placeholder="#FFB86B"
              placeholderTextColor={palette.muted}
              autoCapitalize="characters"
              maxLength={7}
              style={styles.input}
            />
            <Text style={styles.label}>Icon name</Text>
            <TextInput
              accessibilityLabel="Category icon name"
              value={form.icon}
              onChangeText={(icon) => setForm((current) => ({ ...current, icon }))}
              placeholder="e.g. utensils"
              placeholderTextColor={palette.muted}
              maxLength={50}
              style={styles.input}
            />
            {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
            <Pressable
              accessibilityRole="button"
              disabled={saving}
              onPress={save}
              style={[styles.button, saving && styles.disabledButton]}
            >
              <Text style={styles.buttonText}>
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add category'}
              </Text>
            </Pressable>
            {editingId ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setForm(EMPTY_FORM);
                  setEditingId(null);
                  setError('');
                }}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelText}>Cancel edit</Text>
              </Pressable>
            ) : null}
          </View>
          <Text style={styles.sectionTitle}>Your categories</Text>
          {loading ? <ActivityIndicator color={palette.primary} style={styles.loader} /> : null}
          {!loading && categories.length === 0 ? (
            <Text style={styles.emptyText}>No categories yet. Add one above to get started.</Text>
          ) : null}
        </View>
      }
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={loadCategories} />
      }
      ListFooterComponent={<View style={styles.listFooter} />}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.background },
  content: { padding: 16, width: '100%', maxWidth: 640, alignSelf: 'center' },
  title: { color: palette.text, fontSize: 28, fontWeight: '700', marginBottom: 4 },
  subtitle: { color: palette.muted, fontSize: 15, marginBottom: 18 },
  card: {
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  sectionTitle: { color: palette.text, fontSize: 18, fontWeight: '700', marginBottom: 12 },
  label: { color: palette.muted, fontSize: 13, fontWeight: '600', marginBottom: 6 },
  input: {
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 8,
    color: palette.text,
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  button: {
    alignItems: 'center',
    backgroundColor: palette.primary,
    borderRadius: 8,
    padding: 13,
    marginTop: 4,
  },
  disabledButton: { opacity: 0.6 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  cancelButton: { alignItems: 'center', padding: 12 },
  cancelText: { color: palette.muted, fontWeight: '600' },
  error: { color: palette.danger, marginBottom: 12, lineHeight: 20 },
  loader: { margin: 20 },
  emptyText: { color: palette.muted, marginTop: 4 },
  categoryRow: {
    alignItems: 'center',
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 10,
    flexDirection: 'row',
    padding: 12,
    marginBottom: 8,
  },
  colorDot: { width: 14, height: 14, borderRadius: 7, marginRight: 10 },
  categoryInfo: { flex: 1 },
  categoryName: { color: palette.text, fontSize: 16, fontWeight: '600' },
  categoryMeta: { color: palette.muted, fontSize: 13, marginTop: 2 },
  smallButton: {
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 7,
    marginLeft: 6,
  },
  smallButtonText: { color: palette.primary, fontSize: 13, fontWeight: '600' },
  deleteButton: { borderColor: '#F1C8C5' },
  deleteText: { color: palette.danger },
  listFooter: { height: 20 },
});
