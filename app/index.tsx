import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import {
  addExpense,
  deleteExpense,
  Expense,
  ExpenseCategory,
  getFilteredExpenses,
  getFilteredTotal,
  updateExpense,
} from '../db/database';

const CATEGORIES: ExpenseCategory[] = ['Food', 'Transport', 'Bills', 'Other'];
const FILTERS = ['All', ...CATEGORIES];

const money = (value: number) => `Rs. ${value.toLocaleString('en-LK', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

export default function ExpenseTrackerScreen() {
  const db = useSQLiteContext();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [total, setTotal] = useState(0);
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Food');
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [rows, sum] = await Promise.all([
        getFilteredExpenses(db, selectedFilter, searchQuery),
        getFilteredTotal(db, selectedFilter, searchQuery),
      ]);
      setExpenses(rows);
      setTotal(sum);
    } catch (error) {
      console.error('Unable to load expenses:', error);
      Alert.alert('Database error', 'Could not load expenses. Please restart the app.');
    }
  }, [db, selectedFilter, searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setAmount('');
    setCategory('Food');
  };

  const handleSave = async () => {
    const cleanTitle = title.trim();
    const parsedAmount = Number(amount.trim().replace(',', '.'));
    if (!cleanTitle) {
      Alert.alert('Invalid input', 'Please enter an expense title.');
      return;
    }
    if (!amount.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Invalid input', 'Please enter a valid amount greater than zero.');
      return;
    }
    setBusy(true);
    try {
      if (editingId !== null) {
        await updateExpense(db, editingId, cleanTitle, parsedAmount, category);
      } else {
        await addExpense(db, cleanTitle, parsedAmount, category);
      }
      Keyboard.dismiss();
      resetForm();
      await loadData();
    } catch (error) {
      console.error('Unable to save expense:', error);
      Alert.alert('Save failed', 'The expense could not be saved. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleStartEdit = (item: Expense) => {
    setEditingId(item.id);
    setTitle(item.title);
    setAmount(String(item.amount));
    setCategory(item.category);
  };

  const handleDelete = (id: number) => {
    Alert.alert('Delete expense', 'Are you sure you want to delete this expense?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteExpense(db, id);
            if (editingId === id) resetForm();
            await loadData();
          } catch (error) {
            console.error('Unable to delete expense:', error);
            Alert.alert('Delete failed', 'The expense could not be deleted.');
          }
        },
      },
    ]);
  };

  const renderExpense = ({ item }: { item: Expense }) => (
    <Pressable
      style={[styles.expenseCard, editingId === item.id && styles.expenseCardEditing]}
      onPress={() => handleStartEdit(item)}
      android_ripple={{ color: '#e8eefb' }}
    >
      <View style={styles.expenseMain}>
        <Text style={styles.expenseTitle} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.expenseMeta}>{item.category}  •  {item.date}</Text>
      </View>
      <View style={styles.expenseRight}>
        <Text style={styles.expenseAmount}>{money(item.amount)}</Text>
        <Pressable onPress={() => handleDelete(item.id)} hitSlop={10}>
          <Text style={styles.deleteText}>Delete</Text>
        </Pressable>
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>Expense Tracker</Text>
              <Text style={styles.headerSubtitle}>Manage your daily spending</Text>
            </View>
            <View style={styles.headerIcon}><Text style={styles.headerIconText}>₹</Text></View>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>
              {selectedFilter === 'All' ? 'Total Spent' : `${selectedFilter} Total`}
            </Text>
            <Text style={styles.summaryAmount}>{money(total)}</Text>
            <Text style={styles.summaryFootnote}>Based on the selected filter and search</Text>
          </View>

          <View style={styles.sectionHeadingRow}>
            <Text style={styles.sectionTitle}>{editingId !== null ? 'Edit Expense' : 'New Expense'}</Text>
            {editingId !== null && <Text style={styles.editHint}>Editing selected item</Text>}
          </View>
          <View style={styles.formCard}>
            <TextInput
              style={styles.input}
              placeholder="Expense title (Lunch)"
              placeholderTextColor="#9AA3B2"
              value={title}
              onChangeText={setTitle}
              maxLength={70}
              returnKeyType="next"
            />
            <TextInput
              style={styles.input}
              placeholder="Amount (450)"
              placeholderTextColor="#9AA3B2"
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              returnKeyType="done"
            />
            <View style={styles.chipRow}>
              {CATEGORIES.map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setCategory(item)}
                  style={[styles.categoryChip, category === item && styles.categoryChipActive]}
                >
                  <Text style={[styles.categoryChipText, category === item && styles.categoryChipTextActive]}>{item}</Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.formButtonRow}>
              <Pressable
                style={[styles.saveButton, editingId !== null && styles.updateButton, busy && styles.disabledButton]}
                onPress={handleSave}
                disabled={busy}
              >
                <Text style={styles.saveButtonText}>
                  {busy ? 'Saving...' : editingId !== null ? 'Update Expense' : '+ Add Expense'}
                </Text>
              </Pressable>
              {editingId !== null && (
                <Pressable style={styles.cancelButton} onPress={resetForm}>
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </Pressable>
              )}
            </View>
          </View>

          <TextInput
            style={styles.searchInput}
            placeholder="Search expenses by title..."
            placeholderTextColor="#9AA3B2"
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />

          <View style={styles.filterArea}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
              {FILTERS.map((filter) => (
                <Pressable
                  key={filter}
                  onPress={() => setSelectedFilter(filter)}
                  style={[styles.filterChip, selectedFilter === filter && styles.filterChipActive]}
                >
                  <Text style={[styles.filterChipText, selectedFilter === filter && styles.filterChipTextActive]}>{filter}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          <View style={styles.listHeadingRow}>
            <Text style={styles.sectionTitle}>Your Expenses</Text>
            <Text style={styles.countText}>{expenses.length} {expenses.length === 1 ? 'item' : 'items'}</Text>
          </View>
          <FlatList
            data={expenses}
            renderItem={renderExpense}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false}
            ItemSeparatorComponent={() => <View style={{ height: 9 }} />}
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Text style={styles.emptyIcon}>▤</Text>
                <Text style={styles.emptyTitle}>No matching expenses found</Text>
                <Text style={styles.emptySubtitle}>Add an expense or change your search/filter.</Text>
              </View>
            }
          />
          <Text style={styles.footerText}>Tap an expense card to edit it</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: '#F4F6FA' },
  container: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 34 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#202B3D', letterSpacing: -0.4 },
  headerSubtitle: { fontSize: 12, color: '#8A94A5', marginTop: 3 },
  headerIcon: { width: 39, height: 39, borderRadius: 13, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', elevation: 2 },
  headerIconText: { color: '#2864E8', fontWeight: '800', fontSize: 22 },
  summaryCard: { backgroundColor: '#202B3D', borderRadius: 15, padding: 17, marginBottom: 22, elevation: 3 },
  summaryLabel: { color: '#B9C4D5', fontSize: 12, fontWeight: '600' },
  summaryAmount: { color: '#FFFFFF', fontSize: 27, fontWeight: '800', marginTop: 4 },
  summaryFootnote: { color: '#AAB5C7', fontSize: 10, marginTop: 7 },
  sectionHeadingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 9 },
  sectionTitle: { color: '#263247', fontSize: 14, fontWeight: '800' },
  editHint: { color: '#168C68', fontSize: 10, fontWeight: '600' },
  formCard: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 12, marginBottom: 14, elevation: 1 },
  input: { height: 42, borderWidth: 1, borderColor: '#E8EBF1', borderRadius: 8, paddingHorizontal: 11, color: '#253147', fontSize: 12, marginBottom: 9, backgroundColor: '#FFFFFF' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 1, marginBottom: 12 },
  categoryChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, backgroundColor: '#EDF0F4' },
  categoryChipActive: { backgroundColor: '#2864E8' },
  categoryChipText: { color: '#697487', fontSize: 10, fontWeight: '700' },
  categoryChipTextActive: { color: '#FFFFFF' },
  formButtonRow: { flexDirection: 'row', gap: 8 },
  saveButton: { flex: 1, minHeight: 41, backgroundColor: '#2864E8', borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  updateButton: { backgroundColor: '#15966D' },
  disabledButton: { opacity: 0.65 },
  saveButtonText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  cancelButton: { paddingHorizontal: 15, minHeight: 41, borderRadius: 8, backgroundColor: '#EEF1F5', alignItems: 'center', justifyContent: 'center' },
  cancelButtonText: { color: '#566174', fontSize: 11, fontWeight: '700' },
  searchInput: { height: 42, backgroundColor: '#FFFFFF', borderRadius: 9, paddingHorizontal: 12, borderWidth: 1, borderColor: '#E9ECF2', color: '#263247', fontSize: 12, marginBottom: 11 },
  filterArea: { marginBottom: 17 },
  filterRow: { gap: 7, paddingRight: 4 },
  filterChip: { backgroundColor: '#E9EDF3', paddingHorizontal: 13, paddingVertical: 7, borderRadius: 20 },
  filterChipActive: { backgroundColor: '#202B3D' },
  filterChipText: { color: '#687386', fontSize: 10, fontWeight: '700' },
  filterChipTextActive: { color: '#FFFFFF' },
  listHeadingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  countText: { color: '#929BAD', fontSize: 10 },
  expenseCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: '#EDF0F4', padding: 13, minHeight: 72 },
  expenseCardEditing: { borderColor: '#15966D', backgroundColor: '#F0FBF7' },
  expenseMain: { flex: 1, paddingRight: 8 },
  expenseTitle: { color: '#273348', fontSize: 13, fontWeight: '800' },
  expenseMeta: { color: '#929BAD', fontSize: 10, marginTop: 5 },
  expenseRight: { alignItems: 'flex-end', gap: 5 },
  expenseAmount: { color: '#273348', fontSize: 12, fontWeight: '800' },
  deleteText: { color: '#E36D78', fontSize: 10, fontWeight: '700' },
  emptyBox: { alignItems: 'center', paddingVertical: 28, paddingHorizontal: 15, backgroundColor: '#FFFFFF', borderRadius: 12 },
  emptyIcon: { fontSize: 27, color: '#B6BFCC', marginBottom: 7 },
  emptyTitle: { color: '#657084', fontSize: 12, fontWeight: '700' },
  emptySubtitle: { color: '#A0A8B5', fontSize: 10, marginTop: 5, textAlign: 'center' },
  footerText: { textAlign: 'center', color: '#A3AAB6', fontSize: 10, marginTop: 18 },
});
