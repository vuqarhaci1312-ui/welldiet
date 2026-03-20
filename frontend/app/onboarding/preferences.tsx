import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, Spacing, Radius } from '../../src/utils/theme';

const prefs = [
  'Qlutensiz', 'Südsüz', 'Vegan', 'Vegetarian', 'Halal', 'Az karbohidrat',
  'Keto', 'Diabetik dostu', 'Qoz allergiyası', 'Dəniz məhsulları allergiyası',
  'Soya allergiyası', 'Yumurta allergiyası',
];

export default function PreferencesScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);

  function toggle(p: string) {
    setSelected(prev => prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p]);
  }

  async function handleNext() {
    await AsyncStorage.setItem('onb_preferences', JSON.stringify(selected));
    router.push('/onboarding/loading');
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity testID="back-btn" style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: '75%' }]} />
        </View>
      </View>
      <Text style={styles.title}>Qida tərcihləriniz</Text>
      <Text style={styles.subtitle}>Sizə uyğun olmayan və ya allergik olduğunuz qidaları seçin</Text>
      <ScrollView style={styles.scrollArea} contentContainerStyle={styles.chipGrid}>
        {prefs.map(p => (
          <TouchableOpacity testID={`pref-${p}`} key={p} style={[styles.chip, selected.includes(p) && styles.chipSelected]} onPress={() => toggle(p)}>
            {selected.includes(p) && <Ionicons name="checkmark" size={16} color={Colors.button} />}
            <Text style={[styles.chipText, selected.includes(p) && styles.chipTextSelected]}>{p}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <View style={styles.bottom}>
        <TouchableOpacity testID="next-btn" style={styles.nextBtn} onPress={handleNext}>
          <Text style={styles.nextBtnText}>Davam et</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingTop: 8, gap: 12 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center' },
  progressBar: { flex: 1, height: 4, backgroundColor: Colors.border, borderRadius: 2 },
  progressFill: { height: 4, backgroundColor: Colors.button, borderRadius: 2 },
  title: { fontSize: 28, fontWeight: 'bold', color: Colors.text, paddingHorizontal: Spacing.lg, marginTop: 24 },
  subtitle: { fontSize: 15, color: Colors.textSecondary, paddingHorizontal: Spacing.lg, marginTop: 8, marginBottom: 24, lineHeight: 22 },
  scrollArea: { flex: 1 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: Spacing.lg, gap: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card, borderRadius: Radius.pill, paddingVertical: 12, paddingHorizontal: 18, gap: 6 },
  chipSelected: { backgroundColor: '#E8F5E9', borderWidth: 1.5, borderColor: Colors.primary },
  chipText: { fontSize: 15, fontWeight: '500', color: Colors.text },
  chipTextSelected: { color: Colors.button, fontWeight: '600' },
  bottom: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
  nextBtn: { backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 18, alignItems: 'center' },
  nextBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
});
