import { useState, type ComponentProps } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '../../src/utils/theme';

type GoalIconName = NonNullable<ComponentProps<typeof Ionicons>['name']>;

const goals: { id: string; label: string; icon: GoalIconName }[] = [
  { id: 'lose', label: 'Artıq çəkimi azaltmaq istəyirəm', icon: 'trending-down-outline' },
  { id: 'gain', label: 'Kilo almaq istəyirəm', icon: 'trending-up-outline' },
  { id: 'health', label: 'Sağlamlığımı ümumi nizamlamaq istəyirəm', icon: 'heart-outline' },
];

export default function GoalScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState('');

  async function handleNext() {
    if (!selected) return;
    await AsyncStorage.setItem('onb_goal', selected);
    router.push('/onboarding/gender');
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
          <Ionicons name="arrow-back" size={22} color="#1A1A2E" />
        </TouchableOpacity>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: '14%' }]} />
        </View>
      </View>

      <Text style={styles.title}>Məqsədiniz nədir?</Text>

      <View style={styles.cardsWrap}>
        {goals.map(g => (
          <TouchableOpacity
            testID={`goal-${g.id}`}
            key={g.id}
            style={[styles.card, selected === g.id && styles.cardSelected]}
            onPress={() => setSelected(g.id)}
            activeOpacity={0.7}
          >
            <View style={[styles.iconCircle, selected === g.id && styles.iconCircleSelected]}>
              <Ionicons name={g.icon} size={26} color={Colors.button} />
            </View>
            <Text style={[styles.cardLabel, selected === g.id && styles.cardLabelSelected]}>
              {g.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.bottom}>
        <TouchableOpacity
          testID="next-btn"
          style={[styles.nextBtn, !selected && styles.nextBtnDisabled]}
          onPress={handleNext}
          disabled={!selected}
        >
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
  title: {
    fontSize: 28, fontWeight: '800', color: '#1A1A2E',
    paddingHorizontal: 28, marginTop: 36, marginBottom: 32,
    textAlign: 'center', letterSpacing: -0.3, lineHeight: 36,
  },
  cardsWrap: { flex: 1, paddingHorizontal: 24, gap: 14 },
  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#F5F5F5', borderRadius: 20,
    paddingVertical: 22, paddingHorizontal: 20, gap: 16,
  },
  cardSelected: {
    backgroundColor: Colors.primary,
  },
  iconCircle: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 1,
  },
  iconCircleSelected: {
    backgroundColor: '#FFFFFF',
  },
  cardLabel: {
    flex: 1, fontSize: 17, fontWeight: '600', color: '#1A1A2E', lineHeight: 24,
  },
  cardLabelSelected: {
    color: '#1A1A2E',
  },
  bottom: { paddingHorizontal: 24, paddingBottom: 36 },
  nextBtn: { backgroundColor: Colors.button, borderRadius: 16, paddingVertical: 20, alignItems: 'center' },
  nextBtnDisabled: { opacity: 0.4 },
  nextBtnText: { color: '#FFF', fontSize: 18, fontWeight: '700', letterSpacing: 0.2 },
});
