import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, Spacing, Radius } from '../../src/utils/theme';

const levels = [
  { id: 'sedentary', label: 'Oturaq həyat tərzi', desc: 'Gündə təqribən 1.800 kkal yanır', icon: 'desktop-outline' as const },
  { id: 'light', label: 'Az aktiv', desc: 'Həftədə 1-2 yüngül məşq, gündə ~2.100 kkal', icon: 'walk-outline' as const },
  { id: 'moderate', label: 'Orta aktiv', desc: 'Həftədə 3-4 məşq, gündə ~2.400 kkal', icon: 'bicycle-outline' as const },
  { id: 'active', label: 'Aktiv', desc: 'Həftədə 5+ məşq, gündə ~2.700 kkal', icon: 'barbell-outline' as const },
  { id: 'athlete', label: 'İdmançı', desc: 'Gündəlik intensiv məşq, gündə ~3.100+ kkal', icon: 'trophy-outline' as const },
];

export default function ActivityScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState('');

  async function handleNext() {
    if (!selected) return;
    await AsyncStorage.setItem('onb_activity', selected);
    router.push('/onboarding/preferences');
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
          <View style={[styles.progressFill, { width: '62%' }]} />
        </View>
      </View>
      <Text style={styles.title}>Fəaliyyət səviyyəniz</Text>
      <ScrollView style={styles.scrollArea} contentContainerStyle={styles.cards}>
        {levels.map(l => (
          <TouchableOpacity testID={`activity-${l.id}`} key={l.id} style={[styles.card, selected === l.id && styles.cardSelected]} onPress={() => setSelected(l.id)}>
            <View style={[styles.iconCircle, selected === l.id && styles.iconCircleSelected]}>
              <Ionicons name={l.icon} size={26} color={selected === l.id ? Colors.button : Colors.textSecondary} />
            </View>
            <View style={styles.cardContent}>
              <Text style={[styles.cardLabel, selected === l.id && styles.cardLabelSelected]}>{l.label}</Text>
              <Text style={styles.cardDesc}>{l.desc}</Text>
            </View>
            {selected === l.id && <Ionicons name="checkmark-circle" size={24} color={Colors.primary} />}
          </TouchableOpacity>
        ))}
      </ScrollView>
      <View style={styles.bottom}>
        <TouchableOpacity testID="next-btn" style={[styles.nextBtn, !selected && styles.nextBtnDisabled]} onPress={handleNext} disabled={!selected}>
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
  title: { fontSize: 28, fontWeight: '800', color: '#1A1A2E', paddingHorizontal: 24, marginTop: 28, marginBottom: 20, letterSpacing: -0.3 },
  scrollArea: { flex: 1 },
  cards: { paddingHorizontal: 24, gap: 14, paddingBottom: 16 },
  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#F5F5F5', borderRadius: 20,
    padding: 18, gap: 14,
  },
  cardSelected: { backgroundColor: Colors.primary },
  iconCircle: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFFFFF',
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 1,
  },
  iconCircleSelected: { backgroundColor: '#FFFFFF' },
  cardContent: { flex: 1 },
  cardLabel: { fontSize: 16, fontWeight: '600', color: '#1A1A2E' },
  cardLabelSelected: { color: '#1A1A2E' },
  cardDesc: { fontSize: 13, color: '#999', marginTop: 2 },
  bottom: { paddingHorizontal: 24, paddingBottom: 36 },
  nextBtn: { backgroundColor: Colors.button, borderRadius: 16, paddingVertical: 20, alignItems: 'center' },
  nextBtnDisabled: { opacity: 0.4 },
  nextBtnText: { color: '#FFF', fontSize: 18, fontWeight: '700', letterSpacing: 0.2 },
});
