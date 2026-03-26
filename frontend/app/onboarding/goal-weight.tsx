import { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '../../src/utils/theme';
import { GoalWeightPicker, getGoalPickerItems } from '../../src/components/onboarding/WeightPickers';

export default function GoalWeightScreen() {
  const router = useRouter();
  const [goalWeight, setGoalWeight] = useState(65.0);
  const [currentWeight, setCurrentWeight] = useState(70.5);
  const [onbGoal, setOnbGoal] = useState<string | null>(null);

  const goalMode = useMemo<'gain' | 'lose' | 'any'>(() => {
    if (onbGoal === 'gain') return 'gain';
    if (onbGoal === 'lose') return 'lose';
    return 'any';
  }, [onbGoal]);

  const pickerItems = useMemo(
    () => getGoalPickerItems(currentWeight, goalMode),
    [currentWeight, goalMode],
  );

  useEffect(() => {
    AsyncStorage.getItem('onb_weight').then(w => {
      if (w) setCurrentWeight(parseFloat(w));
    });
    AsyncStorage.getItem('onb_goal').then(setOnbGoal);
  }, []);

  /** Cari çəki və məqsəd rejimi dəyişəndə hədəfi icazə verilən siyahıya uyğunlaşdır */
  useEffect(() => {
    if (!pickerItems.length) return;
    setGoalWeight(prev => {
      const match = pickerItems.find(x => Math.abs(x - prev) < 1e-6);
      if (match !== undefined) return match;
      if (goalMode === 'gain') return pickerItems[0];
      if (goalMode === 'lose') return pickerItems[pickerItems.length - 1];
      return pickerItems[Math.min(pickerItems.length - 1, Math.floor(pickerItems.length / 2))];
    });
  }, [currentWeight, goalMode, pickerItems]);

  const onChangeGoal = useCallback((kg: number) => {
    setGoalWeight(kg);
  }, []);

  async function handleNext() {
    await AsyncStorage.setItem('onb_goal_weight', String(goalWeight));
    router.push('/onboarding/datepicker');
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          testID="gw-back-btn"
          style={styles.backBtn}
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/onboarding');
          }}
        >
          <Ionicons name="arrow-back" size={22} color="#1A1A2E" />
        </TouchableOpacity>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: '70%' }]} />
        </View>
      </View>

      <Text style={styles.title}>Hədəf çəkiniz nədir?</Text>

      <View style={styles.valueRow}>
        <Text style={styles.valueText}>{goalWeight.toFixed(1)}</Text>
        <Text style={styles.valueUnit}> kq</Text>
        <Ionicons name="chevron-back" size={18} color={Colors.primary} style={{ marginLeft: 12 }} />
        <Text style={styles.currentText}> {currentWeight}</Text>
      </View>

      <GoalWeightPicker valueKg={goalWeight} onChangeKg={onChangeGoal} pickerItems={pickerItems} />

      <View style={styles.bottom}>
        <TouchableOpacity testID="gw-next-btn" style={styles.nextBtn} onPress={handleNext}>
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
  title: { fontSize: 28, fontWeight: '800', color: '#1A1A2E', textAlign: 'center', marginTop: 32, letterSpacing: -0.3 },
  valueRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'baseline', marginTop: 28 },
  valueText: { fontSize: 56, fontWeight: '800', color: '#1A1A2E' },
  valueUnit: { fontSize: 22, fontWeight: '600', color: '#999' },
  currentText: { fontSize: 22, fontWeight: '600', color: '#999' },
  bottom: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 24, paddingBottom: 36 },
  nextBtn: { backgroundColor: Colors.button, borderRadius: 16, paddingVertical: 20, alignItems: 'center' },
  nextBtnText: { color: '#FFF', fontSize: 18, fontWeight: '700', letterSpacing: 0.2 },
});
