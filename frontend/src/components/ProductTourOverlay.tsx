import React, { useCallback, useId, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Modal,
  ScrollView,
  useWindowDimensions,
  type LayoutRectangle,
} from 'react-native';
import Svg, { Defs, Mask, Rect as SvgRect } from 'react-native-svg';
import { useRouter, usePathname, useSegments } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Radius } from '../utils/theme';
import { useProductTour, PRODUCT_TOUR_STEPS, type TourStep, type TourTab } from '../context/ProductTourContext';

/** Altdakı izah panelinin təxmini hündürlüyü — kart bunun altına düşürsə panel yuxarı qoyulur */
const TOOLTIP_BOTTOM_RESERVE = 300;
/** Fokus kartının üst kənarı ilə üzən izah paneli arasında boşluq (px) */
const GAP_TOOLTIP_ABOVE_HOLE = 14;
/** `aboveHole` üçün üstdə minimum boşluq; azdırsa tam enlikdə yuxarı sheet */
const MIN_SPACE_ABOVE_FOR_FLOATING = 128;

function holeCornerRadius(h: LayoutRectangle, step: TourStep | null): number {
  const fallback = Math.min(Radius.xl, Math.max(Radius.sm, Math.min(h.width, h.height) / 12));
  const base = step?.highlightRadius ?? fallback;
  const maxR = Math.min(h.width, h.height) / 2 - 1;
  return Math.max(4, Math.min(base, maxR));
}

function shouldPlaceTooltipTop(
  step: TourStep | null,
  validHole: boolean,
  h: LayoutRectangle | null,
  screenHeight: number,
): boolean {
  if (!step) return false;
  const p = step.tooltipPlacement ?? 'auto';
  if (p === 'top') return true;
  if (p === 'bottom') return false;
  /** `aboveHole` ayrıca idarə olunur */
  if (p === 'aboveHole') return false;
  if (!validHole || !h) return false;
  return h.y + h.height > screenHeight - TOOLTIP_BOTTOM_RESERVE;
}

function tabFromPath(path: string): TourTab | 'other' {
  if (path.includes('nutrition')) return 'nutrition';
  if (path.includes('membership')) return 'membership';
  return 'index';
}

/**
 * usePathname bəzən tab keçidindən dərhal sonra köhnə qalır — tur "yanlış tab" rejimində ilişir.
 * useSegments adətən daha tez yenilənir.
 */
function tabFromSegments(segments: string[]): TourTab | 'other' {
  if (segments.includes('nutrition')) return 'nutrition';
  if (segments.includes('membership')) return 'membership';
  return 'index';
}

function tourTabLabel(tab: TourTab): string {
  switch (tab) {
    case 'index':
      return 'Ana Səhifə';
    case 'nutrition':
      return 'Qidalanma';
    case 'membership':
      return 'Abunəlik';
    default:
      return '';
  }
}

function routeForTab(tab: TourTab): string {
  if (tab === 'index') return '/(tabs)';
  return `/(tabs)/${tab}`;
}

/** Dim zonasında toxunuşları saxlayır — Pressable deyil (tooltip ilə üst-üstə düşəndə Android uduşu) */
function TouchStrip({ style }: { style: any }) {
  return (
    <View style={[styles.strip, style]} pointerEvents="auto" collapsable={false}>
      <View style={[StyleSheet.absoluteFill, styles.touchStripFill]} />
    </View>
  );
}

export function ProductTourOverlay() {
  const maskId = useId().replace(/:/g, '_');
  const router = useRouter();
  const pathname = usePathname();
  const segments = useSegments();
  const insets = useSafeAreaInsets();
  const navBusyRef = useRef(false);
  const {
    isActive,
    stepIndex,
    setStepIndex,
    currentStep,
    hole,
    refreshLayout,
    finishTour,
  } = useProductTour();

  const { width: W, height: H } = useWindowDimensions();

  const handleNext = useCallback(() => {
    const step = PRODUCT_TOUR_STEPS[stepIndex];
    if (!step) return;
    if (navBusyRef.current) return;

    if (Platform.OS === 'ios') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    if (step.navigateTo) {
      navBusyRef.current = true;
      /**
       * replace — tab daxilində push bəzən tarixçə/overlay ilə toqquşur; Modal arxasında "donmuş" ekran.
       * Addımı dərhal artırırıq — pathTab üçün segments istifadə olunur (pathname gecikməsi).
       */
      try {
        router.replace(step.navigateTo as any);
      } catch {
        router.push(step.navigateTo as any);
      }
      setStepIndex(i => i + 1);
      setTimeout(() => {
        navBusyRef.current = false;
      }, 600);
      return;
    }

    if (stepIndex >= PRODUCT_TOUR_STEPS.length - 1) {
      finishTour();
      return;
    }
    setStepIndex(i => i + 1);
  }, [stepIndex, router, setStepIndex, finishTour]);

  const handleSkip = useCallback(() => {
    if (Platform.OS === 'ios') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    finishTour();
  }, [finishTour]);

  const goToStepTab = useCallback(() => {
    if (!currentStep) return;
    try {
      router.replace(routeForTab(currentStep.tab) as any);
    } catch {
      router.push(routeForTab(currentStep.tab) as any);
    }
    setTimeout(refreshLayout, 400);
  }, [currentStep, router, refreshLayout]);

  const h = hole;
  const pathTabSeg = tabFromSegments(Array.isArray(segments) ? segments : []);
  const pathTabPath = tabFromPath(pathname ?? '');
  /** Pathname və segments üst-üstə düşəndə etibarlı tab */
  const pathTab: TourTab | 'other' =
    pathTabSeg !== 'index' ? pathTabSeg : pathTabPath;
  const wrongTab = !!(
    currentStep &&
    !currentStep.navigateTo &&
    currentStep.anchor !== null &&
    pathTab !== currentStep.tab
  );

  const hasAnchor = !!currentStep?.anchor;
  const validHole = !!(h && h.width >= 6 && h.height >= 6);

  const topH = validHole && h ? h.y : 0;
  const leftW = validHole && h ? h.x : 0;
  const rightW = validHole && h ? Math.max(0, W - h.x - h.width) : 0;
  const bottomH = validHole && h ? Math.max(0, H - h.y - h.height) : 0;

  const holeRx =
    validHole && h && currentStep ? holeCornerRadius(h, currentStep) : Radius.lg;

  const placement = currentStep?.tooltipPlacement ?? 'auto';
  const wantsAboveHoleMode =
    placement === 'aboveHole' && !wrongTab && validHole && h && !!currentStep;

  const fallbackTopBecauseTight =
    !!wantsAboveHoleMode && h != null && h.y < insets.top + MIN_SPACE_ABOVE_FOR_FLOATING;

  const useFloatingAboveHole = !!wantsAboveHoleMode && !fallbackTopBecauseTight;

  const tooltipAtTop =
    !!currentStep &&
    !wrongTab &&
    (fallbackTopBecauseTight ||
      (placement !== 'aboveHole' && shouldPlaceTooltipTop(currentStep, validHole, h, H)));

  const stepLabel = `${stepIndex + 1} / ${PRODUCT_TOUR_STEPS.length}`;

  const floatingMetrics = useMemo(() => {
    if (!useFloatingAboveHole || !h) return null;
    const maxPanelH = Math.min(320, Math.max(168, h.y - insets.top - 10));
    const maxScrollH = Math.max(100, maxPanelH - 78);
    return {
      bottom: H - h.y + GAP_TOOLTIP_ABOVE_HOLE,
      maxPanelH,
      maxScrollH,
    };
  }, [useFloatingAboveHole, h, insets.top, H]);

  const tooltipStyle = useMemo(() => {
    if (wrongTab) {
      return [
        styles.tooltipBottom,
        {
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ];
    }
    if (useFloatingAboveHole && floatingMetrics) {
      return [
        styles.tooltipAboveHole,
        {
          bottom: floatingMetrics.bottom,
          left: 12,
          right: 12,
          maxHeight: floatingMetrics.maxPanelH,
          paddingBottom: 12,
        },
      ];
    }
    if (tooltipAtTop) {
      return [
        styles.tooltipTop,
        {
          paddingTop: Math.max(insets.top, 12),
          paddingBottom: 14,
        },
      ];
    }
    return [
      styles.tooltipBottom,
      {
        paddingBottom: Math.max(insets.bottom, 16),
      },
    ];
  }, [
    wrongTab,
    useFloatingAboveHole,
    floatingMetrics,
    tooltipAtTop,
    insets.bottom,
    insets.top,
  ]);

  if (!isActive || !currentStep) return null;

  /**
   * Tək Modal + animationType="none": tam ekran View overlay bəzən navigator altında qalır;
   * Modal ayrıca native pəncərə — toxunuş z-orden. Tooltip indi çəki üçün çox vaxt altdan (auto).
   */
  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      presentationStyle="overFullScreen"
      onRequestClose={() => {}}
      {...Platform.select({
        android: { hardwareAccelerated: true },
        default: {},
      })}
    >
      <View style={styles.root} pointerEvents="box-none" collapsable={false}>
        {wrongTab ? (
          /**
           * Tam ekran Pressable Android-də tooltip düymələrinin toxunuşunu udur / Modal donması.
           * Arxa plana toxunuş lazım deyil — yalnız "Taba keç" işləsin.
           */
          <View
            style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(15,23,42,0.82)' }]}
            pointerEvents="auto"
          />
        ) : validHole && h ? (
          <>
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <Svg width={W} height={H}>
                <Defs>
                  <Mask id={maskId} maskUnits="userSpaceOnUse">
                    <SvgRect x={0} y={0} width={W} height={H} fill="#ffffff" />
                    <SvgRect
                      x={h.x}
                      y={h.y}
                      width={h.width}
                      height={h.height}
                      rx={holeRx}
                      ry={holeRx}
                      fill="#000000"
                    />
                  </Mask>
                </Defs>
                <SvgRect
                  x={0}
                  y={0}
                  width={W}
                  height={H}
                  fill="rgba(15,23,42,0.78)"
                  mask={`url(#${maskId})`}
                />
              </Svg>
            </View>
            <TouchStrip style={{ top: 0, left: 0, right: 0, height: topH }} />
            <TouchStrip style={{ top: h.y, left: 0, width: leftW, height: h.height }} />
            <TouchStrip
              style={{
                top: h.y,
                left: h.x + h.width,
                width: rightW,
                height: h.height,
              }}
            />
            <TouchStrip
              style={{
                top: h.y + h.height,
                left: 0,
                right: 0,
                height: bottomH,
              }}
            />
            <View
              pointerEvents="none"
              style={[
                styles.focusRing,
                {
                  left: h.x,
                  top: h.y,
                  width: h.width,
                  height: h.height,
                  borderRadius: holeRx,
                },
              ]}
            />
          </>
        ) : hasAnchor && !wrongTab ? (
          <View
            pointerEvents="auto"
            style={[StyleSheet.absoluteFill, styles.dimBackdrop, { backgroundColor: 'rgba(15,23,42,0.22)' }]}
            collapsable={false}
          />
        ) : (
          <View
            pointerEvents="auto"
            style={[StyleSheet.absoluteFill, styles.dimBackdrop, { backgroundColor: 'rgba(15,23,42,0.82)' }]}
            collapsable={false}
          />
        )}

        <View style={[tooltipStyle, styles.tooltipLayer]} pointerEvents="box-none">
          {wrongTab ? (
            <>
              <Text style={styles.tTitle}>Başqa vərəq</Text>
              <Text style={styles.tBody}>
                Bu addım üçün «{tourTabLabel(currentStep.tab)}» tabına keçin — aşağıdakı düymə sizi aparır.
              </Text>
            </>
          ) : useFloatingAboveHole && floatingMetrics ? (
            <>
              <ScrollView
                showsVerticalScrollIndicator={false}
                style={{ maxHeight: floatingMetrics.maxScrollH }}
                contentContainerStyle={styles.tooltipScrollContent}
                keyboardShouldPersistTaps="handled"
              >
                <View style={styles.stepRow}>
                  <Text style={styles.stepBadge}>{stepLabel}</Text>
                  {currentStep.navigateTo ? (
                    <View style={styles.navHint}>
                      <Ionicons name="arrow-forward-circle" size={18} color={Colors.primary} />
                      <Text style={styles.navHintText}>Tab dəyişəcək</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.tTitle}>{currentStep.title}</Text>
                <Text style={styles.tBody}>{currentStep.body}</Text>
                {hasAnchor && !validHole && !wrongTab ? (
                  <Pressable onPress={refreshLayout} style={styles.inlineRefresh} hitSlop={8}>
                    <Text style={styles.inlineRefreshText}>Fokusu yenilə</Text>
                  </Pressable>
                ) : null}
              </ScrollView>
            </>
          ) : (
            <>
              <View style={styles.stepRow}>
                <Text style={styles.stepBadge}>{stepLabel}</Text>
                {currentStep.navigateTo ? (
                  <View style={styles.navHint}>
                    <Ionicons name="arrow-forward-circle" size={18} color={Colors.primary} />
                    <Text style={styles.navHintText}>Tab dəyişəcək</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.tTitle}>{currentStep.title}</Text>
              <Text style={styles.tBody}>{currentStep.body}</Text>
              {hasAnchor && !validHole && !wrongTab ? (
                <Pressable onPress={refreshLayout} style={styles.inlineRefresh} hitSlop={8}>
                  <Text style={styles.inlineRefreshText}>Fokusu yenilə</Text>
                </Pressable>
              ) : null}
            </>
          )}

          <View style={styles.btnRow}>
            <Pressable style={styles.skipBtn} onPress={handleSkip} hitSlop={8}>
              <Text style={styles.skipText}>Tur bitir</Text>
            </Pressable>
            <Pressable style={styles.nextBtn} onPress={wrongTab ? goToStepTab : handleNext}>
              <Text style={styles.nextText}>{wrongTab ? 'Taba keç' : 'Növbəti'}</Text>
              <Ionicons name="arrow-forward" size={18} color={Colors.button} style={{ marginLeft: 4 }} />
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  dimBackdrop: {
    zIndex: 0,
  },
  /** Spotlight / dim üzərində — düymələr həmişə üst qatda */
  tooltipLayer: {
    zIndex: 100001,
    ...Platform.select({
      android: { elevation: 50 },
      default: {},
    }),
  },
  inlineRefresh: {
    alignSelf: 'flex-start',
    marginBottom: 8,
    paddingVertical: 6,
  },
  inlineRefreshText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
    textDecorationLine: 'underline',
  },
  strip: {
    position: 'absolute',
    overflow: 'hidden',
  },
  touchStripFill: {
    backgroundColor: 'rgba(15,23,42,0.04)',
  },
  focusRing: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.85,
    shadowRadius: 12,
    elevation: 8,
  },
  tooltipBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.card,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: 20,
    paddingTop: 18,
    borderTopWidth: 3,
    borderColor: Colors.primary,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.12,
        shadowRadius: 12,
      },
      android: { elevation: 16 },
    }),
  },
  tooltipTop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    backgroundColor: Colors.card,
    borderBottomLeftRadius: Radius.xl,
    borderBottomRightRadius: Radius.xl,
    paddingHorizontal: 20,
    borderBottomWidth: 3,
    borderColor: Colors.primary,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 12,
      },
      android: { elevation: 16 },
    }),
  },
  /** Kartın dərhal üstündə — altdakı kart örtülmür */
  tooltipAboveHole: {
    position: 'absolute',
    backgroundColor: Colors.card,
    borderRadius: Radius.xl,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderWidth: 2,
    borderColor: Colors.primary,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.18,
        shadowRadius: 16,
      },
      android: { elevation: 20 },
    }),
  },
  tooltipScrollContent: {
    paddingBottom: 4,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  stepBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  navHint: { flexDirection: 'row', alignItems: 'center' },
  navHintText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginLeft: 6 },
  tTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 8,
  },
  tBody: {
    fontSize: 14,
    lineHeight: 21,
    color: Colors.textSecondary,
    marginBottom: 16,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skipBtn: {
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  skipText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textLight,
  },
  nextBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: 220,
    alignSelf: 'flex-end',
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: Radius.pill,
  },
  nextText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.button,
  },
});
