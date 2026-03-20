import { useState, useRef, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { Colors, Spacing, Radius } from '../../src/utils/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const TICK_WIDTH = 6;
const MIN_W = 30;
const MAX_W = 200;
const STEP = 0.1;
const TOTAL_TICKS = Math.round((MAX_W - MIN_W) / STEP);

export default function GoalWeightScreen() {
  const router = useRouter();
  const [goalWeight, setGoalWeight] = useState(65.0);
  const [currentWeight, setCurrentWeight] = useState(70.5);
  const lastHaptic = useRef(65.0);

  useEffect(() => {
    AsyncStorage.getItem('onb_weight').then(w => { if (w) setCurrentWeight(parseFloat(w)); });
  }, []);

  const onScroll = useCallback((e: any) => {
    const x = e.nativeEvent.contentOffset.x;
    const val = MIN_W + (x / TICK_WIDTH) * STEP;
    const rounded = Math.round(val * 10) / 10;
    const clamped = Math.max(MIN_W, Math.min(MAX_W, rounded));
    setGoalWeight(clamped);
    if (Platform.OS === 'ios' && Math.abs(clamped - lastHaptic.current) >= 0.5) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      lastHaptic.current = clamped;
    } else if (Platform.OS === 'ios' && Math.round(clamped * 10) % 10 === 0) {
      Haptics.selectionAsync();
    }
  }, []);

  async function handleNext() {
    await AsyncStorage.setItem('onb_goal_weight', String(goalWeight));
    router.push('/onboarding/activity');
  }

  const diff = Math.abs(currentWeight - goalWeight);
  const isLosing = goalWeight < currentWeight;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity testID="gw-back-btn" style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: '50%' }]} />
        </View>
      </View>
      <Text style={styles.title}>Hədəf çəkiniz nədir?</Text>
      <View style={styles.valueRow}>
        <Text style={styles.valueText}>{goalWeight.toFixed(1)}</Text>
        <Text style={styles.valueUnit}>kq</Text>
        <Ionicons name="chevron-back" size={18} color={Colors.primary} />
        <Text style={styles.currentText}>{currentWeight}</Text>
      </View>
      <View style={styles.rulerContainer}>
        <View style={styles.indicatorLine} />
        <View style={styles.indicatorTriangle} />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={8}
          contentContainerStyle={{ paddingHorizontal: SCREEN_WIDTH / 2 }}
          contentOffset={{ x: ((goalWeight - MIN_W) / STEP) * TICK_WIDTH, y: 0 }}
          decelerationRate={0.994}
          snapToInterval={TICK_WIDTH}
        >
          {Array.from({ length: TOTAL_TICKS + 1 }).map((_, i) => {
            const val = Math.round((MIN_W + i * STEP) * 10) / 10;
            const isWhole = Math.round(val * 10) % 50 === 0;
            const isHalf = Math.round(val * 10) % 10 === 0 && !isWhole;
            const inRange = (isLosing && val >= goalWeight && val <= currentWeight) || (!isLosing && val >= currentWeight && val <= goalWeight);
            return (
              <View key={i} style={[styles.tickWrap, { width: TICK_WIDTH }]}>
                <View style={[styles.tick, isWhole && styles.tickMajor, isHalf && styles.tickHalf, inRange && styles.tickHighlight]} />
                {isWhole && <Text style={styles.tickLabel}>{val}</Text>}
              </View>
            );
          })}
        </ScrollView>
      </View>
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Realistik Hədəf</Text>
        <Text style={styles.infoText}>
          {isLosing ? `${diff.toFixed(1)} kq arıqlamaq` : `${diff.toFixed(1)} kq kökəlmək`} üçün ən effektiv plan ayda bədən çəkisinin 3%-ni dəyişdirməkdir.
        </Text>
      </View>
      <View style={styles.bottom}>
        <TouchableOpacity testID="gw-next-btn" style={styles.nextBtn} onPress={handleNext}>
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
  title: { fontSize: 28, fontWeight: 'bold', color: Colors.text, textAlign: 'center', marginTop: 40 },
  valueRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'baseline', marginTop: 40, gap: 8 },
  valueText: { fontSize: 56, fontWeight: 'bold', color: Colors.text },
  valueUnit: { fontSize: 22, fontWeight: '600', color: Colors.textSecondary },
  currentText: { fontSize: 22, fontWeight: '600', color: Colors.textSecondary },
  rulerContainer: { marginTop: 24, height: 90, position: 'relative' },
  indicatorLine: { position: 'absolute', top: 0, left: SCREEN_WIDTH / 2 - 1.5, width: 3, height: 48, backgroundColor: Colors.primary, borderRadius: 2, zIndex: 10 },
  indicatorTriangle: { position: 'absolute', top: 48, left: SCREEN_WIDTH / 2 - 6, width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 8, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: Colors.primary, zIndex: 10 },
  tickWrap: { alignItems: 'center' },
  tick: { width: 1, height: 18, backgroundColor: '#D1D5DB' },
  tickMajor: { height: 36, width: 2, backgroundColor: '#6B7280' },
  tickHalf: { height: 26, width: 1.5, backgroundColor: '#9CA3AF' },
  tickHighlight: { backgroundColor: Colors.primary },
  tickLabel: { fontSize: 12, color: Colors.textSecondary, marginTop: 6 },
  infoCard: { marginHorizontal: Spacing.lg, marginTop: 24, padding: 20, backgroundColor: Colors.card, borderRadius: Radius.xl },
  infoTitle: { fontSize: 16, fontWeight: '700', color: Colors.primary, marginBottom: 8 },
  infoText: { fontSize: 15, color: Colors.text, lineHeight: 22 },
  bottom: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
  nextBtn: { backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 18, alignItems: 'center' },
  nextBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
});
