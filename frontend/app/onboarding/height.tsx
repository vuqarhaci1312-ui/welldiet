import { useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import Svg, { Path, Ellipse } from 'react-native-svg';
import { Colors, Spacing, Radius } from '../../src/utils/theme';

const { width: SW, height: SH } = Dimensions.get('window');
const TICK_HEIGHT = 4;
const MIN_H = 120;
const MAX_H = 220;
const TOTAL_TICKS = (MAX_H - MIN_H) * 2;
const RULER_HEIGHT = SH * 0.45;

function HumanSilhouette({ height: h }: { height: number }) {
  const scale = Math.max(0.6, Math.min(1.0, (h - 140) / 60));
  const svgH = 240 * scale;
  return (
    <Svg width={100} height={svgH} viewBox="0 0 100 240" fill="none">
      <Ellipse cx="50" cy="22" rx="16" ry="19" fill="#D1D5DB" />
      <Path d="M50 42 C30 44 22 60 22 80 L22 90 C22 95 28 96 32 92 L32 80 C32 72 38 66 50 64 C62 66 68 72 68 80 L68 92 C72 96 78 95 78 90 L78 80 C78 60 70 44 50 42Z" fill="#D1D5DB" />
      <Path d="M34 90 L34 160 C34 166 38 168 42 168 L42 220 C42 228 58 228 58 220 L58 168 C62 168 66 166 66 160 L66 90" fill="#D1D5DB" />
      <Path d="M42 168 L38 220 C37 228 46 228 47 220 L48 175" fill="#D1D5DB" />
      <Path d="M58 168 L62 220 C63 228 54 228 53 220 L52 175" fill="#D1D5DB" />
    </Svg>
  );
}

export default function HeightScreen() {
  const router = useRouter();
  const [height, setHeight] = useState(175);
  const [unit, setUnit] = useState<'cm' | 'ft'>('cm');
  const lastHaptic = useRef(175);

  const onScroll = useCallback((e: any) => {
    const y = e.nativeEvent.contentOffset.y;
    const val = MAX_H - y / TICK_HEIGHT / 2;
    const rounded = Math.round(val);
    const clamped = Math.max(MIN_H, Math.min(MAX_H, rounded));
    setHeight(clamped);
    if (Platform.OS === 'ios' && Math.abs(clamped - lastHaptic.current) >= 1) {
      Haptics.selectionAsync();
      lastHaptic.current = clamped;
    }
  }, []);

  async function handleNext() {
    await AsyncStorage.setItem('onb_height', String(height));
    router.push('/onboarding/goal-weight');
  }

  const displayHeight = unit === 'ft' ? `${Math.floor(height / 30.48)}'${Math.round((height % 30.48) / 2.54)}"` : `${height}`;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity testID="height-back-btn" style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: '37%' }]} />
        </View>
      </View>
      <Text style={styles.title}>Boyunuz nə qədərdir?</Text>
      <View style={styles.unitToggle}>
        <TouchableOpacity style={[styles.unitBtn, unit === 'ft' && styles.unitBtnActive]} onPress={() => setUnit('ft')}>
          <Text style={[styles.unitText, unit === 'ft' && styles.unitTextActive]}>ft</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.unitBtn, unit === 'cm' && styles.unitBtnActive]} onPress={() => setUnit('cm')}>
          <Text style={[styles.unitText, unit === 'cm' && styles.unitTextActive]}>sm</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.measureArea}>
        {/* Ruler on left */}
        <View style={styles.rulerCol}>
          <View style={styles.indicatorLineH} />
          <ScrollView
            showsVerticalScrollIndicator={false}
            onScroll={onScroll}
            scrollEventThrottle={12}
            contentContainerStyle={{ paddingVertical: RULER_HEIGHT / 2 }}
            contentOffset={{ x: 0, y: (MAX_H - height) * 2 * TICK_HEIGHT }}
            snapToInterval={TICK_HEIGHT}
            decelerationRate={0.994}
          >
            {Array.from({ length: TOTAL_TICKS + 1 }).map((_, i) => {
              const val = MAX_H - i / 2;
              const isMajor = val % 10 === 0;
              const isMid = val % 5 === 0 && !isMajor;
              return (
                <View key={i} style={[styles.tickRow, { height: TICK_HEIGHT }]}>
                  {isMajor ? <Text style={styles.tickLabelH}>{val}</Text> : <View style={{ width: 30 }} />}
                  <View style={[styles.tickH, isMajor && styles.tickMajorH, isMid && styles.tickMidH]} />
                </View>
              );
            })}
          </ScrollView>
        </View>

        {/* Value + silhouette */}
        <View style={styles.centerArea}>
          <View style={styles.valueBubble}>
            <Text style={styles.valueText}>{displayHeight}</Text>
            <Text style={styles.valueUnit}>{unit === 'cm' ? 'sm' : ''}</Text>
          </View>
          <View style={styles.greenLine} />
          <View style={styles.silhouetteWrap}>
            <HumanSilhouette height={height} />
          </View>
        </View>
      </View>

      <View style={styles.bottom}>
        <TouchableOpacity testID="height-next-btn" style={styles.nextBtn} onPress={handleNext}>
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
  title: { fontSize: 28, fontWeight: 'bold', color: Colors.text, textAlign: 'center', marginTop: 16 },
  unitToggle: { flexDirection: 'row', justifyContent: 'center', marginTop: 12 },
  unitBtn: { paddingVertical: 12, paddingHorizontal: 32, backgroundColor: Colors.card, borderRadius: Radius.pill },
  unitBtnActive: { backgroundColor: Colors.primary },
  unitText: { fontSize: 16, fontWeight: '600', color: Colors.textSecondary },
  unitTextActive: { color: Colors.button },
  measureArea: { flex: 1, flexDirection: 'row', marginTop: 8 },
  rulerCol: { width: 90, position: 'relative' },
  indicatorLineH: { position: 'absolute', top: '50%', left: 0, right: -20, height: 3, backgroundColor: Colors.primary, zIndex: 10 },
  tickRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 4, gap: 4 },
  tickLabelH: { fontSize: 13, fontWeight: '600', color: '#6B7280', width: 30, textAlign: 'right' },
  tickH: { width: 14, height: 1, backgroundColor: '#D1D5DB' },
  tickMajorH: { width: 28, height: 2, backgroundColor: '#6B7280' },
  tickMidH: { width: 20, backgroundColor: '#9CA3AF' },
  centerArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  valueBubble: { flexDirection: 'row', alignItems: 'baseline', gap: 4, marginBottom: 8 },
  valueText: { fontSize: 56, fontWeight: 'bold', color: Colors.text },
  valueUnit: { fontSize: 20, fontWeight: '600', color: Colors.textSecondary },
  greenLine: { width: '100%', height: 3, backgroundColor: Colors.primary, marginBottom: 16 },
  silhouetteWrap: { alignItems: 'center' },
  bottom: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
  nextBtn: { backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 18, alignItems: 'center' },
  nextBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
});
