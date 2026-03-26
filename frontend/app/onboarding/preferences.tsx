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
    await AsyncStorage.setItem('onboarding_done', 'true');
    router.replace('/(tabs)');
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          testID="back-btn"
          style={styles.backBtn}
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/onboarding');
          }}
        >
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
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, gap: 14 },
  backBtn: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFFFFF',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1.5, borderColor: '#ECECEC',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  progressBar: { flex: 1, height: 6, backgroundColor: '#E8E8E8', borderRadius: 3 },
  progressFill: { height: 6, backgroundColor: Colors.button, borderRadius: 3 },
  title: { fontSize: 28, fontWeight: '800', color: '#1A1A2E', paddingHorizontal: 24, marginTop: 28, letterSpacing: -0.3 },
  subtitle: { fontSize: 15, color: '#999', paddingHorizontal: 24, marginTop: 10, marginBottom: 28, lineHeight: 22 },
  scrollArea: { flex: 1 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 24, gap: 10 },
  chip: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#F5F5F5', borderRadius: Radius.pill,
    paddingVertical: 14, paddingHorizontal: 20, gap: 6,
  },
  chipSelected: { backgroundColor: Colors.primary },
  chipText: { fontSize: 15, fontWeight: '500', color: '#1A1A2E' },
  chipTextSelected: { color: '#1A1A2E', fontWeight: '600' },
  bottom: { paddingHorizontal: 24, paddingBottom: 36 },
  nextBtn: { backgroundColor: Colors.button, borderRadius: 16, paddingVertical: 20, alignItems: 'center' },
  nextBtnText: { color: '#FFF', fontSize: 18, fontWeight: '700', letterSpacing: 0.2 },
});
