import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, Spacing, Radius } from '../../src/utils/theme';

const goals = [
  { id: 'lose', label: 'Artıq çəkimi azaltmaq istəyirəm', icon: 'scale-outline' as const, desc: 'Sağlam şəkildə arıqlayın' },
  { id: 'gain', label: 'Əzələ kütləsi qazanmaq istəyirəm', icon: 'fitness-outline' as const, desc: 'Güclü bədən qurun' },
  { id: 'health', label: 'Sağlamlığımı ümumi nizamlamaq istəyirəm', icon: 'heart-outline' as const, desc: 'Bütöv sağlamlıq yanaşması' },
  { id: 'maintain', label: 'Mövcud formamı qorumaq istəyirəm', icon: 'body-outline' as const, desc: 'Tarazlığınızı saxlayın' },
];

export default function GoalScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState('');

  async function handleNext() {
    if (!selected) return;
    await AsyncStorage.setItem('onb_goal', selected);
    router.push('/onboarding/weight');
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity testID="back-btn" style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: '12%' }]} />
        </View>
      </View>
      <Text style={styles.title}>Məqsədiniz nədir?</Text>
      <View style={styles.cardsWrap}>
        {goals.map(g => (
          <TouchableOpacity testID={`goal-${g.id}`} key={g.id} style={[styles.card, selected === g.id && styles.cardSelected]} onPress={() => setSelected(g.id)}>
            <View style={[styles.iconCircle, selected === g.id && styles.iconCircleSelected]}>
              <Ionicons name={g.icon} size={28} color={selected === g.id ? Colors.button : Colors.textSecondary} />
            </View>
            <View style={styles.cardText}>
              <Text style={[styles.cardLabel, selected === g.id && styles.cardLabelSelected]}>{g.label}</Text>
            </View>
            {selected === g.id && <Ionicons name="checkmark-circle" size={24} color={Colors.primary} />}
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.bottom}>
        <TouchableOpacity testID="next-btn" style={[styles.nextBtn, !selected && styles.nextBtnDisabled]} onPress={handleNext} disabled={!selected}>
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
  title: { fontSize: 28, fontWeight: 'bold', color: Colors.text, paddingHorizontal: Spacing.lg, marginTop: 32, marginBottom: 24 },
  cardsWrap: { flex: 1, paddingHorizontal: Spacing.lg, gap: 12 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card, borderRadius: Radius.xl, paddingVertical: 20, paddingHorizontal: 20, gap: 16 },
  cardSelected: { backgroundColor: '#E8F5E9', borderWidth: 2, borderColor: Colors.primary },
  iconCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center' },
  iconCircleSelected: { backgroundColor: '#F0FDF4' },
  cardText: { flex: 1 },
  cardLabel: { fontSize: 16, fontWeight: '600', color: Colors.text, lineHeight: 22 },
  cardLabelSelected: { color: Colors.button },
  bottom: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
  nextBtn: { backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 18, alignItems: 'center' },
  nextBtnDisabled: { opacity: 0.4 },
  nextBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
});
