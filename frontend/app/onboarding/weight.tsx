import { useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { Colors, Spacing, Radius } from '../../src/utils/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const TICK_WIDTH = 6;
const MIN_WEIGHT = 30;
const MAX_WEIGHT = 200;
const STEP = 0.1;
const TOTAL_TICKS = Math.round((MAX_WEIGHT - MIN_WEIGHT) / STEP);

export default function WeightScreen() {
  const router = useRouter();
  const [weight, setWeight] = useState(70.5);
  const [unit, setUnit] = useState<'kg' | 'lbs'>('kg');
  const lastHapticVal = useRef(weight);

  const onScroll = useCallback((e: any) => {
    const x = e.nativeEvent.contentOffset.x;
    const val = MIN_WEIGHT + (x / TICK_WIDTH) * STEP;
    const rounded = Math.round(val * 10) / 10;
    const clamped = Math.max(MIN_WEIGHT, Math.min(MAX_WEIGHT, rounded));
    setWeight(clamped);
    if (Platform.OS === 'ios' && Math.abs(clamped - lastHapticVal.current) >= 0.5) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      lastHapticVal.current = clamped;
    } else if (Platform.OS === 'ios' && Math.round(clamped * 10) % 10 === 0) {
      Haptics.selectionAsync();
    }
  }, []);

  async function handleNext() {
    await AsyncStorage.setItem('onb_weight', String(weight));
    router.push('/onboarding/height');
  }

  const displayWeight = unit === 'lbs' ? Math.round(weight * 2.205 * 10) / 10 : weight;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity testID="weight-back-btn" style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: '25%' }]} />
        </View>
      </View>
      <Text style={styles.title}>Çəkiniz nə qədərdir?</Text>
      <View style={styles.unitToggle}>
        <TouchableOpacity style={[styles.unitBtn, unit === 'lbs' && styles.unitBtnActive]} onPress={() => setUnit('lbs')}>
          <Text style={[styles.unitText, unit === 'lbs' && styles.unitTextActive]}>lbs</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.unitBtn, unit === 'kg' && styles.unitBtnActive]} onPress={() => setUnit('kg')}>
          <Text style={[styles.unitText, unit === 'kg' && styles.unitTextActive]}>kq</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.valueArea}>
        <Text style={styles.valueText}>{displayWeight.toFixed(1)}</Text>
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
          contentOffset={{ x: ((weight - MIN_WEIGHT) / STEP) * TICK_WIDTH, y: 0 }}
          decelerationRate={0.994}
          snapToInterval={TICK_WIDTH}
        >
          {Array.from({ length: TOTAL_TICKS + 1 }).map((_, i) => {
            const val = Math.round((MIN_WEIGHT + i * STEP) * 10) / 10;
            const isWhole = Math.round(val * 10) % 50 === 0;
            const isHalf = Math.round(val * 10) % 10 === 0 && !isWhole;
            return (
              <View key={i} style={[styles.tickWrap, { width: TICK_WIDTH }]}>
                <View style={[styles.tick, isWhole && styles.tickMajor, isHalf && styles.tickHalf]} />
                {isWhole && <Text style={styles.tickLabel}>{val}</Text>}
              </View>
            );
          })}
        </ScrollView>
      </View>
      <View style={styles.bottom}>
        <TouchableOpacity testID="weight-next-btn" style={styles.nextBtn} onPress={handleNext}>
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
  title: { fontSize: 28, fontWeight: 'bold', color: Colors.text, textAlign: 'center', marginTop: 48 },
  unitToggle: { flexDirection: 'row', justifyContent: 'center', marginTop: 28 },
  unitBtn: { paddingVertical: 12, paddingHorizontal: 36, backgroundColor: Colors.card, borderRadius: Radius.pill },
  unitBtnActive: { backgroundColor: Colors.primary },
  unitText: { fontSize: 16, fontWeight: '600', color: Colors.textSecondary },
  unitTextActive: { color: Colors.button },
  valueArea: { alignItems: 'center', marginTop: 56 },
  valueText: { fontSize: 72, fontWeight: 'bold', color: Colors.text, letterSpacing: -2 },
  rulerContainer: { marginTop: 20, height: 90, position: 'relative' },
  indicatorLine: { position: 'absolute', top: 0, left: SCREEN_WIDTH / 2 - 1.5, width: 3, height: 48, backgroundColor: Colors.primary, borderRadius: 2, zIndex: 10 },
  indicatorTriangle: { position: 'absolute', top: 48, left: SCREEN_WIDTH / 2 - 6, width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 8, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: Colors.primary, zIndex: 10 },
  tickWrap: { alignItems: 'center' },
  tick: { width: 1, height: 18, backgroundColor: '#D1D5DB' },
  tickMajor: { height: 36, width: 2, backgroundColor: '#6B7280' },
  tickHalf: { height: 26, width: 1.5, backgroundColor: '#9CA3AF' },
  tickLabel: { fontSize: 12, color: Colors.textSecondary, marginTop: 6 },
  bottom: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
  nextBtn: { backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 18, alignItems: 'center' },
  nextBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
});
