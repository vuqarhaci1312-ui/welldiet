import { useState, useCallback, useRef, useLayoutEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { Colors, Radius } from '../../src/utils/theme';
import { HumanSilhouette } from '../../src/components/onboarding/HumanSilhouette';

const { height: SH } = Dimensions.get('window');
const CM_ROW_PX = 22;
const MIN_H = 100;
const MAX_H = 230;
const CM_COUNT = MAX_H - MIN_H + 1;
const RULER_HEIGHT = Math.min(SH * 0.5, 380);
const MAX_SCROLL_Y = (CM_COUNT - 1) * CM_ROW_PX;
const SNAP_AFTER_DRAG_MS = 150;

function padForViewport(svH: number) {
  return Math.max(0, (svH - CM_ROW_PX) / 2);
}

function heightFromScrollY(y: number): number {
  const idx = Math.max(0, Math.min(CM_COUNT - 1, Math.round(y / CM_ROW_PX)));
  return MAX_H - idx;
}

function scrollYForHeight(h: number): number {
  const i = MAX_H - h;
  return Math.max(0, Math.min(MAX_SCROLL_Y, i * CM_ROW_PX));
}

export default function HeightScreen() {
  const router = useRouter();
  const [height, setHeight] = useState(175);
  const [gender, setGender] = useState<'female' | 'male'>('male');
  /** Skala ScrollView real hündürlüyü — padding (mərkəzdə seçim) üçün */
  const [svH, setSvH] = useState(RULER_HEIGHT);
  const scrollRef = useRef<ScrollView>(null);
  const heightRef = useRef(175);
  const lastScrollY = useRef(scrollYForHeight(175));
  const snapAfterDragTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastHaptic = useRef(175);

  heightRef.current = height;

  const onRulerScrollLayout = useCallback((e: { nativeEvent: { layout: { height: number } } }) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0) {
      setSvH(prev => (Math.abs(prev - h) < 0.5 ? prev : h));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      AsyncStorage.getItem('onb_gender').then(g => {
        if (cancelled) return;
        if (g === 'female' || g === 'male') setGender(g);
      });
      return () => {
        cancelled = true;
      };
    }, []),
  );

  const clearSnapAfterDrag = useCallback(() => {
    if (snapAfterDragTimer.current) {
      clearTimeout(snapAfterDragTimer.current);
      snapAfterDragTimer.current = null;
    }
  }, []);

  const snapToNearestCm = useCallback((y: number, animated: boolean) => {
    const clampedY = Math.max(0, Math.min(MAX_SCROLL_Y, y));
    const idx = Math.max(0, Math.min(CM_COUNT - 1, Math.round(clampedY / CM_ROW_PX)));
    const snapY = idx * CM_ROW_PX;
    const h = MAX_H - idx;
    lastScrollY.current = snapY;
    setHeight(h);
    if (Math.abs(clampedY - snapY) > 0.5) {
      scrollRef.current?.scrollTo({ y: snapY, animated });
    }
    if (Platform.OS === 'ios' && h !== lastHaptic.current) {
      Haptics.selectionAsync();
    }
    lastHaptic.current = h;
  }, []);

  useLayoutEffect(() => {
    const y = scrollYForHeight(heightRef.current);
    scrollRef.current?.scrollTo({ y, animated: false });
    lastScrollY.current = y;
  }, [svH]);

  const onScroll = useCallback((e: any) => {
    const y = e.nativeEvent.contentOffset.y;
    lastScrollY.current = y;
    const nextH = heightFromScrollY(y);
    setHeight(nextH);
    if (Platform.OS === 'ios' && nextH !== lastHaptic.current) {
      lastHaptic.current = nextH;
      void Haptics.selectionAsync();
    }
  }, []);

  const onScrollEndDrag = useCallback(
    (e: any) => {
      clearSnapAfterDrag();
      const vy = e.nativeEvent.velocity?.y ?? 0;
      if (Math.abs(vy) > 0.5) return;
      snapAfterDragTimer.current = setTimeout(() => {
        snapAfterDragTimer.current = null;
        snapToNearestCm(lastScrollY.current, true);
      }, SNAP_AFTER_DRAG_MS);
    },
    [clearSnapAfterDrag, snapToNearestCm],
  );

  const onMomentumScrollBegin = useCallback(() => {
    clearSnapAfterDrag();
  }, [clearSnapAfterDrag]);

  const onMomentumScrollEnd = useCallback(
    (e: any) => {
      clearSnapAfterDrag();
      snapToNearestCm(e.nativeEvent.contentOffset.y, true);
    },
    [clearSnapAfterDrag, snapToNearestCm],
  );

  async function handleNext() {
    await AsyncStorage.setItem('onb_height', String(height));
    router.push('/onboarding/goal-weight');
  }

  const lineTop = (RULER_HEIGHT - 3) / 2;
  /** Köhnə layoutdakı yaşıl xətt ↔ siluet boşluğuna yaxın */
  const figureTop = RULER_HEIGHT / 2 + 6;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          testID="height-back-btn"
          style={styles.backBtn}
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/onboarding');
          }}
        >
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Boyum</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.measureArea}>
        <View style={styles.rulerCol}>
          <ScrollView
            ref={scrollRef}
            style={styles.rulerScroll}
            showsVerticalScrollIndicator={false}
            removeClippedSubviews={false}
            onLayout={onRulerScrollLayout}
            onScroll={onScroll}
            scrollEventThrottle={16}
            onScrollEndDrag={onScrollEndDrag}
            onMomentumScrollBegin={onMomentumScrollBegin}
            onMomentumScrollEnd={onMomentumScrollEnd}
            contentContainerStyle={{
              paddingTop: padForViewport(svH),
              paddingBottom: padForViewport(svH),
            }}
            contentOffset={{ x: 0, y: scrollYForHeight(175) }}
            decelerationRate="normal"
            {...(Platform.OS === 'android' ? { overScrollMode: 'never' as const } : {})}
          >
            {Array.from({ length: CM_COUNT }, (_, i) => {
              const val = MAX_H - i;
              const isMajor = val % 10 === 0;
              return (
                <View key={val} style={[styles.tickRow, { height: CM_ROW_PX }]}>
                  {isMajor ? (
                    <Text
                      style={styles.tickLabelH}
                      {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                    >
                      {val}
                    </Text>
                  ) : (
                    <View style={styles.tickLabelSpacer} />
                  )}
                  <View style={[styles.tickH, isMajor && styles.tickMajorH]} />
                </View>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.rightPanel}>
          <View style={styles.rightSlot}>
            <View style={styles.heroOverlay} pointerEvents="none">
              <View style={styles.valueRow}>
                <Text style={styles.heroValue}>{height}</Text>
                <Text style={styles.heroUnit}> sm</Text>
              </View>
            </View>
            <View style={[styles.greenLineRowAbs, { top: lineTop }]} pointerEvents="none">
              <View style={styles.greenLine} />
              <View style={styles.greenArrow} />
            </View>
            <View style={[styles.figureAbs, { top: figureTop, marginTop: -32 }]}>
              <HumanSilhouette gender={gender} />
            </View>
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
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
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
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A2E',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  headerSpacer: { width: 48, height: 48 },
  measureArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 8,
    paddingRight: 16,
    marginTop: 8,
    minHeight: RULER_HEIGHT,
  },
  rulerCol: {
    width: 168,
    height: RULER_HEIGHT,
    position: 'relative',
    paddingRight: 4,
  },
  rulerScroll: { flex: 1 },
  tickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingRight: 6,
    gap: 6,
  },
  tickLabelH: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
    width: 44,
    textAlign: 'right',
    lineHeight: 18,
  },
  tickLabelSpacer: { width: 44 },
  tickH: { width: 12, height: 1, backgroundColor: '#E5E7EB' },
  tickMajorH: { width: 32, height: 3, backgroundColor: '#374151' },
  rightPanel: {
    flex: 1,
    height: RULER_HEIGHT,
    minWidth: 0,
    paddingLeft: 4,
    overflow: 'visible',
  },
  /** Skala ilə eyni RULER_HEIGHT — yaşıl xətt skala viewport mərkəzinə (lineTop) düşür */
  rightSlot: {
    flex: 1,
    height: RULER_HEIGHT,
    position: 'relative',
    overflow: 'visible',
  },
  heroOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    alignItems: 'center',
    zIndex: 3,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    marginTop: 4,
  },
  greenLineRowAbs: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    height: 3,
    zIndex: 2,
  },
  figureAbs: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  heroValue: {
    fontSize: 56,
    fontWeight: '800',
    color: '#1A1A2E',
    letterSpacing: -2,
  },
  heroUnit: {
    fontSize: 22,
    fontWeight: '600',
    color: '#9CA3AF',
    marginLeft: 4,
  },
  greenLine: { flex: 1, height: 3, backgroundColor: Colors.primary, borderRadius: 1 },
  greenArrow: {
    width: 0,
    height: 0,
    borderTopWidth: 7,
    borderBottomWidth: 7,
    borderLeftWidth: 9,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: Colors.primary,
  },
  bottom: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 28 },
  nextBtn: {
    backgroundColor: Colors.button,
    borderRadius: Radius.lg,
    paddingVertical: 18,
    alignItems: 'center',
  },
  nextBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700', letterSpacing: 0.2 },
});
