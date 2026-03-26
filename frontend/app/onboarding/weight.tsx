import { useState, useCallback, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '../../src/utils/theme';
import { WeightKgPickers } from '../../src/components/onboarding/WeightPickers';

function parseGenderParam(v: string | string[] | undefined): 'female' | 'male' | null {
  const s = Array.isArray(v) ? v[0] : v;
  if (s === 'female' || s === 'male') return s;
  return null;
}

/** Qadın: 60 kq, kişi: 70 kq — istifadəçi çarxdan azaldıb-artıra bilər */
function defaultKgForGender(g: 'female' | 'male' | null): number {
  if (g === 'female') return 60;
  if (g === 'male') return 70;
  return 70;
}

export default function WeightScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ g?: string | string[] }>();
  const routeGender = useMemo(() => parseGenderParam(params.g), [params.g]);

  const [weight, setWeight] = useState(() => defaultKgForGender(routeGender));

  useEffect(() => {
    if (routeGender === 'female' || routeGender === 'male') {
      setWeight(defaultKgForGender(routeGender));
      return;
    }
    let cancelled = false;
    AsyncStorage.getItem('onb_gender').then(s => {
      if (cancelled) return;
      if (s === 'female' || s === 'male') setWeight(defaultKgForGender(s));
    });
    return () => {
      cancelled = true;
    };
  }, [routeGender]);

  const onChangeKg = useCallback((kg: number) => {
    setWeight(kg);
  }, []);

  async function handleNext() {
    await AsyncStorage.setItem('onb_weight', String(Math.round(weight)));
    router.push('/onboarding/height');
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          testID="weight-back-btn"
          style={styles.backBtn}
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/onboarding');
          }}
        >
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: '42%' }]} />
        </View>
      </View>
      <Text style={styles.title}>Çəkinizi seçin</Text>
      <Text style={styles.sub}>Aşağıdan çəkinizi tam kiloqram olaraq seçin.</Text>
      <View style={styles.valueArea}>
        <Text style={styles.valueText}>{Math.round(weight)}</Text>
        <Text style={styles.valueHint}>kq</Text>
      </View>

      <WeightKgPickers valueKg={weight} onChangeKg={onChangeKg} />

      <View style={styles.bottom}>
        <TouchableOpacity testID="weight-next-btn" style={styles.nextBtn} onPress={handleNext}>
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
  title: { fontSize: 28, fontWeight: '800', color: '#1A1A2E', textAlign: 'center', marginTop: 36, letterSpacing: -0.3 },
  sub: { fontSize: 14, color: '#888', textAlign: 'center', marginTop: 10, paddingHorizontal: 24 },
  valueArea: { alignItems: 'center', marginTop: 28 },
  valueText: { fontSize: 64, fontWeight: '800', color: '#1A1A2E', letterSpacing: -2 },
  valueHint: { fontSize: 14, color: '#999', marginTop: 6 },
  bottom: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 24, paddingBottom: 36 },
  nextBtn: { backgroundColor: Colors.button, borderRadius: 16, paddingVertical: 20, alignItems: 'center' },
  nextBtnText: { color: '#FFF', fontSize: 18, fontWeight: '700', letterSpacing: 0.2 },
});
