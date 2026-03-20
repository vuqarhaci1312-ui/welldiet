import { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, Spacing, Radius } from '../../src/utils/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const TICK_WIDTH = 8;
const MAJOR_EVERY = 5;
const MIN_WEIGHT = 30;
const MAX_WEIGHT = 200;
const TOTAL_TICKS = (MAX_WEIGHT - MIN_WEIGHT) * 2;

export default function WeightScreen() {
  const router = useRouter();
  const [weight, setWeight] = useState(70.5);
  const [unit, setUnit] = useState<'kg' | 'lbs'>('kg');
  const scrollRef = useRef<ScrollView>(null);

  function onScroll(e: any) {
    const x = e.nativeEvent.contentOffset.x;
    const val = MIN_WEIGHT + x / TICK_WIDTH / 2;
    setWeight(Math.round(val * 2) / 2);
  }

  async function handleNext() {
    await AsyncStorage.setItem('onb_weight', String(weight));
    router.push('/onboarding/height');
  }

  const displayWeight = unit === 'lbs' ? Math.round(weight * 2.205 * 10) / 10 : weight;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity testID="back-btn" style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: '25%' }]} />
        </View>
      </View>

      <Text style={styles.title}>Çəkiniz nə qədərdir?</Text>

      <View style={styles.unitToggle}>
        <TouchableOpacity testID="unit-lbs" style={[styles.unitBtn, unit === 'lbs' && styles.unitBtnActive]} onPress={() => setUnit('lbs')}>
          <Text style={[styles.unitText, unit === 'lbs' && styles.unitTextActive]}>lbs</Text>
        </TouchableOpacity>
        <TouchableOpacity testID="unit-kg" style={[styles.unitBtn, unit === 'kg' && styles.unitBtnActive]} onPress={() => setUnit('kg')}>
          <Text style={[styles.unitText, unit === 'kg' && styles.unitTextActive]}>kq</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.valueArea}>
        <Text style={styles.valueText}>{displayWeight}</Text>
        <Text style={styles.valueUnit}>{unit === 'kg' ? 'kq' : 'lbs'}</Text>
      </View>

      <View style={styles.rulerContainer}>
        <View style={styles.indicator} />
        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          contentContainerStyle={{ paddingHorizontal: SCREEN_WIDTH / 2 }}
          contentOffset={{ x: (weight - MIN_WEIGHT) * 2 * TICK_WIDTH, y: 0 }}
          snapToInterval={TICK_WIDTH}
          decelerationRate="fast"
        >
          {Array.from({ length: TOTAL_TICKS + 1 }).map((_, i) => {
            const val = MIN_WEIGHT + i / 2;
            const isMajor = val % MAJOR_EVERY === 0;
            const isHalf = val % 1 === 0 && !isMajor;
            return (
              <View key={i} style={styles.tickWrap}>
                <View style={[styles.tick, isMajor && styles.tickMajor, isHalf && styles.tickHalf]} />
                {isMajor && <Text style={styles.tickLabel}>{val}</Text>}
              </View>
            );
          })}
        </ScrollView>
      </View>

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
  title: { fontSize: 28, fontWeight: 'bold', color: Colors.text, textAlign: 'center', marginTop: 40 },
  unitToggle: { flexDirection: 'row', justifyContent: 'center', marginTop: 24, gap: 0 },
  unitBtn: { paddingVertical: 12, paddingHorizontal: 32, backgroundColor: Colors.card, borderRadius: Radius.pill },
  unitBtnActive: { backgroundColor: Colors.primary },
  unitText: { fontSize: 16, fontWeight: '600', color: Colors.textSecondary },
  unitTextActive: { color: Colors.button },
  valueArea: { flexDirection: 'row', justifyContent: 'center', alignItems: 'baseline', marginTop: 48, gap: 8 },
  valueText: { fontSize: 64, fontWeight: 'bold', color: Colors.text },
  valueUnit: { fontSize: 24, fontWeight: '600', color: Colors.textSecondary },
  rulerContainer: { marginTop: 32, height: 80, position: 'relative' },
  indicator: { position: 'absolute', top: 0, left: SCREEN_WIDTH / 2 - 2, width: 4, height: 50, backgroundColor: Colors.primary, borderRadius: 2, zIndex: 10 },
  tickWrap: { width: TICK_WIDTH, alignItems: 'center' },
  tick: { width: 1, height: 16, backgroundColor: '#D1D5DB' },
  tickMajor: { height: 32, width: 2, backgroundColor: '#9CA3AF' },
  tickHalf: { height: 24, backgroundColor: '#B0B5BC' },
  tickLabel: { fontSize: 12, color: Colors.textSecondary, marginTop: 4 },
  bottom: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
  nextBtn: { backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 18, alignItems: 'center' },
  nextBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
});
