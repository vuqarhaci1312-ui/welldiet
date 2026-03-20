import { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, Spacing, Radius } from '../../src/utils/theme';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const TICK_HEIGHT = 6;
const MIN_HEIGHT = 120;
const MAX_HEIGHT = 220;
const TOTAL_TICKS = (MAX_HEIGHT - MIN_HEIGHT) * 2;

export default function HeightScreen() {
  const router = useRouter();
  const [height, setHeight] = useState(175);
  const [unit, setUnit] = useState<'cm' | 'ft'>('cm');

  function onScroll(e: any) {
    const y = e.nativeEvent.contentOffset.y;
    const val = MAX_HEIGHT - y / TICK_HEIGHT / 2;
    setHeight(Math.round(val));
  }

  async function handleNext() {
    await AsyncStorage.setItem('onb_height', String(height));
    router.push('/onboarding/goal-weight');
  }

  const displayHeight = unit === 'ft' ? `${Math.floor(height / 30.48)}'${Math.round((height % 30.48) / 2.54)}"` : `${height}`;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity testID="back-btn" style={styles.backBtn} onPress={() => router.back()}>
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

      <View style={styles.rulerArea}>
        <View style={styles.valueOverlay}>
          <Text style={styles.valueText}>{displayHeight}</Text>
          <Text style={styles.valueUnit}>{unit === 'cm' ? 'sm' : ''}</Text>
        </View>

        <View style={styles.indicatorLine} />

        <View style={styles.rulerColumn}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            onScroll={onScroll}
            scrollEventThrottle={16}
            contentContainerStyle={{ paddingVertical: SCREEN_HEIGHT * 0.25 }}
            contentOffset={{ x: 0, y: (MAX_HEIGHT - height) * 2 * TICK_HEIGHT }}
            snapToInterval={TICK_HEIGHT}
            decelerationRate="fast"
          >
            {Array.from({ length: TOTAL_TICKS + 1 }).map((_, i) => {
              const val = MAX_HEIGHT - i / 2;
              const isMajor = val % 10 === 0;
              const isMid = val % 5 === 0 && !isMajor;
              return (
                <View key={i} style={styles.tickRow}>
                  {isMajor && <Text style={styles.tickLabel}>{val}</Text>}
                  <View style={[styles.tick, isMajor && styles.tickMajor, isMid && styles.tickMid]} />
                </View>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.silhouetteArea}>
          <Ionicons name="person" size={180} color="#E5E7EB" />
        </View>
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
  title: { fontSize: 28, fontWeight: 'bold', color: Colors.text, textAlign: 'center', marginTop: 24 },
  unitToggle: { flexDirection: 'row', justifyContent: 'center', marginTop: 16, gap: 0 },
  unitBtn: { paddingVertical: 12, paddingHorizontal: 32, backgroundColor: Colors.card, borderRadius: Radius.pill },
  unitBtnActive: { backgroundColor: Colors.primary },
  unitText: { fontSize: 16, fontWeight: '600', color: Colors.textSecondary },
  unitTextActive: { color: Colors.button },
  rulerArea: { flex: 1, flexDirection: 'row', marginTop: 16 },
  valueOverlay: { position: 'absolute', top: '30%', left: '30%', zIndex: 10, flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  valueText: { fontSize: 56, fontWeight: 'bold', color: Colors.text },
  valueUnit: { fontSize: 20, fontWeight: '600', color: Colors.textSecondary },
  indicatorLine: { position: 'absolute', top: '42%', left: 0, right: 0, height: 3, backgroundColor: Colors.primary, zIndex: 5 },
  rulerColumn: { width: 80, marginLeft: 8 },
  tickRow: { height: TICK_HEIGHT, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
  tick: { width: 12, height: 1, backgroundColor: '#D1D5DB' },
  tickMajor: { width: 24, height: 2, backgroundColor: '#9CA3AF' },
  tickMid: { width: 18, backgroundColor: '#B0B5BC' },
  tickLabel: { fontSize: 12, color: Colors.textSecondary },
  silhouetteArea: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 20 },
  bottom: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
  nextBtn: { backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 18, alignItems: 'center' },
  nextBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
});
