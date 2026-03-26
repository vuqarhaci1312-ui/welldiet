import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Platform,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Defs, LinearGradient as SvgGradient, Stop, Text as SvgText } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { Colors } from '../src/utils/theme';

const { width: SW, height: SH } = Dimensions.get('window');
const WHEEL_SIZE = Math.min(SW - 40, SH * 0.5);
const CX = WHEEL_SIZE / 2;
const CY = WHEEL_SIZE / 2;
const R = WHEEL_SIZE / 2 - 8;

export type WheelPrize = { id: string; label: string; short: string; color: string; colorEnd: string };

const PRIZES: WheelPrize[] = [
  { id: 'p1', label: '10% endirim', short: '10%', color: '#7C3AED', colorEnd: '#A78BFA' },
  { id: 'p2', label: 'Pulsuz çatdırılma', short: 'Pulsuz', color: '#0D9488', colorEnd: '#2DD4BF' },
  { id: 'p3', label: '500 bonus xal', short: '500★', color: '#EA580C', colorEnd: '#FB923C' },
  { id: 'p4', label: '50₼ bonus', short: '50₼', color: '#DB2777', colorEnd: '#F472B6' },
  { id: 'p5', label: 'Premium 1 gün', short: '1 gün', color: '#2563EB', colorEnd: '#60A5FA' },
  { id: 'p6', label: '5₼ bonus', short: '5₼', color: '#CA8A04', colorEnd: '#FACC15' },
  { id: 'p7', label: '20% endirim', short: '20%', color: '#059669', colorEnd: '#34D399' },
  { id: 'p8', label: 'Təkrar fırlat', short: 'Təkrar', color: '#4B5563', colorEnd: '#9CA3AF' },
];

function degToRad(d: number) {
  return (d * Math.PI) / 180;
}

/** Dilim yolu: mərkəzdən, yuxarıdan (12) saat istiqamətində */
function slicePath(i: number, n: number): string {
  const step = 360 / n;
  const a0 = -90 + i * step;
  const a1 = -90 + (i + 1) * step;
  const x0 = CX + R * Math.cos(degToRad(a0));
  const y0 = CY + R * Math.sin(degToRad(a0));
  const x1 = CX + R * Math.cos(degToRad(a1));
  const y1 = CY + R * Math.sin(degToRad(a1));
  const large = step > 180 ? 1 : 0;
  return `M ${CX} ${CY} L ${x0} ${y0} A ${R} ${R} 0 ${large} 1 ${x1} ${y1} Z`;
}

function labelPosition(i: number, n: number) {
  const step = 360 / n;
  const mid = -90 + i * step + step / 2;
  const lr = R * 0.58;
  return {
    x: CX + lr * Math.cos(degToRad(mid)),
    y: CY + lr * Math.sin(degToRad(mid)),
    rot: mid + 90,
  };
}

export default function GiftWheelScreen() {
  const router = useRouter();
  const rotation = useSharedValue(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<WheelPrize | null>(null);
  const [showModal, setShowModal] = useState(false);

  const n = PRIZES.length;
  const segmentAngle = 360 / n;

  const wheelStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const finishSpin = useCallback((idx: number) => {
    setSpinning(false);
    setResult(PRIZES[idx]);
    setShowModal(true);
    if (Platform.OS === 'ios') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, []);

  const spin = useCallback(() => {
    if (spinning) return;
    setSpinning(true);
    setResult(null);
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    const targetIdx = Math.floor(Math.random() * n);
    const spins = 5 + Math.floor(Math.random() * 3);
    const F = (360 - (targetIdx * segmentAngle + segmentAngle / 2) + 360) % 360;
    const current = rotation.value;
    const currentMod = ((current % 360) + 360) % 360;
    let delta = (F - currentMod + 360) % 360;
    delta += 360 * spins;

    rotation.value = withTiming(
      current + delta,
      { duration: 4800, easing: Easing.out(Easing.cubic) },
      finished => {
        if (finished) {
          runOnJS(finishSpin)(targetIdx);
        }
      },
    );
  }, [spinning, n, segmentAngle, rotation, finishSpin]);

  const closeResult = useCallback(() => {
    setShowModal(false);
  }, []);

  const slices = useMemo(
    () =>
      PRIZES.map((p, i) => (
        <Path key={p.id} d={slicePath(i, n)} fill={`url(#grad${i})`} stroke="rgba(255,255,255,0.35)" strokeWidth={1.5} />
      )),
    [n],
  );

  const defs = useMemo(
    () =>
      PRIZES.map((p, i) => (
        <SvgGradient key={p.id} id={`grad${i}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={p.color} />
          <Stop offset="100%" stopColor={p.colorEnd} />
        </SvgGradient>
      )),
    [],
  );

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <LinearGradient colors={['#0F172A', '#1E1B4B', '#312E81']} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityLabel="Geri"
          >
            <Ionicons name="chevron-back" size={26} color="#FFF" />
          </TouchableOpacity>
          <View style={styles.headerTextCol}>
            <Text style={styles.headerTitle}>Hədiyyə çarxı</Text>
            <Text style={styles.headerSub}>Fırlat — hədiyyəni qazan</Text>
          </View>
          <View style={{ width: 44 }} />
        </View>

        <Text style={styles.intro}>
          Hər gün bir fırlatma — mükafatlar WellDiet bonusları və endirimləridir (demo).
        </Text>

        <View style={styles.wheelStage}>
          {/* Göstərici — yuxarıda sabit */}
          <View style={styles.pointerWrap} pointerEvents="none">
            <View style={styles.pointer} />
          </View>

          <Animated.View style={[styles.wheelShadow, wheelStyle]}>
            <Svg width={WHEEL_SIZE} height={WHEEL_SIZE}>
              <Defs>{defs}</Defs>
              {slices}
              {PRIZES.map((p, i) => {
                const pos = labelPosition(i, n);
                return (
                  <SvgText
                    key={`t-${p.id}`}
                    x={pos.x}
                    y={pos.y}
                    fill="#FFFFFF"
                    fontSize={11}
                    fontWeight="800"
                    textAnchor="middle"
                    alignmentBaseline="middle"
                    transform={`rotate(${pos.rot}, ${pos.x}, ${pos.y})`}
                  >
                    {p.short}
                  </SvgText>
                );
              })}
            </Svg>
          </Animated.View>

          <View style={styles.centerCap} pointerEvents="none">
            <LinearGradient colors={['#F8FAFC', '#E2E8F0']} style={styles.centerCapGrad}>
              <Ionicons name="gift" size={28} color="#7C3AED" />
            </LinearGradient>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.spinBtn, spinning && styles.spinBtnDisabled]}
          onPress={spin}
          activeOpacity={0.9}
          disabled={spinning}
        >
          <LinearGradient colors={[Colors.primary, '#65A30D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.spinBtnGrad}>
            <Ionicons name="sync" size={22} color="#FFF" style={{ marginRight: 10 }} />
            <Text style={styles.spinBtnText}>{spinning ? 'Fırlanır...' : 'Fırlat'}</Text>
          </LinearGradient>
        </TouchableOpacity>
      </SafeAreaView>

      <Modal visible={showModal} transparent animationType="fade" onRequestClose={closeResult}>
        <View style={styles.modalRoot}>
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={closeResult} />
          <View style={styles.modalCard}>
            <LinearGradient colors={['#C5E84D', '#10B981']} style={styles.modalIconRing}>
              <Ionicons name="trophy" size={40} color="#FFF" />
            </LinearGradient>
            <Text style={styles.modalTitle}>Təbriklər!</Text>
            <Text style={styles.modalPrize}>{result?.label}</Text>
            <Text style={styles.modalHint}>Mükafat hesabınıza əlavə olunacaq (demo).</Text>
            <TouchableOpacity style={styles.modalBtn} onPress={closeResult}>
              <Text style={styles.modalBtnText}>Əla</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0F172A' },
  safe: { flex: 1, paddingHorizontal: 20 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTextCol: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#FFF', letterSpacing: 0.3 },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.65)', marginTop: 2 },
  intro: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.75)',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  wheelStage: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 28,
  },
  wheelShadow: {
    borderRadius: WHEEL_SIZE / 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
    elevation: 20,
  },
  pointerWrap: {
    position: 'absolute',
    top: -6,
    zIndex: 10,
    alignItems: 'center',
  },
  pointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 14,
    borderRightWidth: 14,
    borderTopWidth: 22,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#FDE68A',
    shadowColor: '#FBBF24',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.9,
    shadowRadius: 6,
  },
  centerCap: {
    position: 'absolute',
    alignSelf: 'center',
    top: WHEEL_SIZE / 2 - 36,
    width: 72,
    height: 72,
    borderRadius: 36,
    zIndex: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  centerCapGrad: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.9)',
  },
  spinBtn: {
    borderRadius: 18,
    overflow: 'hidden',
    marginTop: 'auto',
    marginBottom: Platform.OS === 'ios' ? 8 : 16,
  },
  spinBtnDisabled: { opacity: 0.75 },
  spinBtnGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 32,
  },
  spinBtnText: { fontSize: 18, fontWeight: '800', color: '#FFF', letterSpacing: 0.5 },
  modalRoot: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFF',
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
  },
  modalIconRing: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: { fontSize: 22, fontWeight: '800', color: '#1A1A2E', marginBottom: 8 },
  modalPrize: { fontSize: 18, fontWeight: '700', color: Colors.primary, textAlign: 'center', marginBottom: 12 },
  modalHint: { fontSize: 14, color: '#6B7280', textAlign: 'center', marginBottom: 20 },
  modalBtn: {
    backgroundColor: '#1A1A2E',
    paddingVertical: 14,
    paddingHorizontal: 48,
    borderRadius: 14,
  },
  modalBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
});
