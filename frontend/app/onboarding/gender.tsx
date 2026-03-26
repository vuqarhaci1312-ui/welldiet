import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '../../src/utils/theme';

type GenderId = 'female' | 'male';

const options: { id: GenderId; label: string; icon: 'female-outline' | 'male-outline' }[] = [
  { id: 'female', label: 'Qadın', icon: 'female-outline' },
  { id: 'male', label: 'Kişi', icon: 'male-outline' },
];

export default function GenderScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState<GenderId | null>(null);

  async function handleNext() {
    if (!selected) return;
    await AsyncStorage.setItem('onb_gender', selected);
    router.push(`/onboarding/weight?g=${selected}`);
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          testID="gender-back-btn"
          style={styles.backBtn}
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/onboarding');
          }}
        >
          <Ionicons name="arrow-back" size={22} color="#1A1A2E" />
        </TouchableOpacity>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: '28%' }]} />
        </View>
      </View>

      <Text style={styles.title}>Cinsinizi seçin</Text>
      <Text style={styles.subtitle}>Sizə daha uyğun planlama üçün bu məlumat istifadə olunacaq.</Text>

      <View style={styles.cardsWrap}>
        {options.map(option => (
          <TouchableOpacity
            key={option.id}
            testID={`gender-${option.id}`}
            style={[styles.card, selected === option.id && styles.cardSelected]}
            activeOpacity={0.75}
            onPress={() => setSelected(option.id)}
          >
            <View style={[styles.iconCircle, selected === option.id && styles.iconCircleSelected]}>
              <Ionicons name={option.icon} size={28} color={Colors.button} />
            </View>
            <Text style={[styles.cardLabel, selected === option.id && styles.cardLabelSelected]}>
              {option.label}
            </Text>
            {selected === option.id ? <Ionicons name="checkmark-circle" size={24} color={Colors.button} /> : null}
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.bottom}>
        <TouchableOpacity
          testID="gender-next-btn"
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
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#ECECEC',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  progressBar: { flex: 1, height: 6, backgroundColor: '#E8E8E8', borderRadius: 3 },
  progressFill: { height: 6, backgroundColor: Colors.button, borderRadius: 3 },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A1A2E',
    textAlign: 'center',
    marginTop: 34,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 15,
    color: '#8B8B8B',
    textAlign: 'center',
    marginTop: 10,
    paddingHorizontal: 30,
    lineHeight: 22,
  },
  cardsWrap: { flex: 1, paddingHorizontal: 24, gap: 14, marginTop: 26 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 18,
    gap: 14,
  },
  cardSelected: { backgroundColor: Colors.primary },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 1,
  },
  iconCircleSelected: { backgroundColor: '#FFFFFF' },
  cardLabel: { flex: 1, fontSize: 18, fontWeight: '700', color: '#1A1A2E' },
  cardLabelSelected: { color: '#1A1A2E' },
  bottom: { paddingHorizontal: 24, paddingBottom: 36 },
  nextBtn: { backgroundColor: Colors.button, borderRadius: 16, paddingVertical: 20, alignItems: 'center' },
  nextBtnDisabled: { opacity: 0.4 },
  nextBtnText: { color: '#FFF', fontSize: 18, fontWeight: '700', letterSpacing: 0.2 },
});
