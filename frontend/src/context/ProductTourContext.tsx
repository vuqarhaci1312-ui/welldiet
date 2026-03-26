import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Dimensions, LayoutRectangle, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

/** Tur bitəndə / atlandıqda yazılır (v3 — statistika + abunəlik addımları) */
export const PRODUCT_TOUR_STORAGE_KEY = 'product_tour_v3_done';
export const PRODUCT_TOUR_LEGACY_DONE_KEY = 'product_tour_v1_done';
/** @deprecated — köçürmə üçün */
export const PRODUCT_TOUR_PENDING_KEY = 'product_tour_v1_pending';

export type TourTab = 'index' | 'nutrition' | 'membership';

export type TourStep = {
  id: string;
  tab: TourTab;
  anchor: string | null;
  title: string;
  body: string;
  navigateTo?: `/(tabs)/${TourTab}`;
  /** Kart UI-dəki borderRadius ilə eyni — spotlight dairəvi kənarları düzgün kəsir */
  highlightRadius?: number;
  /**
   * İzah paneli:
   * - `auto` — kart altda / tooltip zonasına düşürsə tam enlikdə yuxarı sheet.
   * - `aboveHole` — izah birbaşa fokuslanmış kartın üstündə “üzən” panel (aşağıdakı kartlar örtülmür).
   */
  tooltipPlacement?: 'top' | 'bottom' | 'auto' | 'aboveHole';
};

export const PRODUCT_TOUR_STEPS: TourStep[] = [
  {
    id: 'h1',
    tab: 'index',
    anchor: 'home_calorie',
    highlightRadius: 24,
    tooltipPlacement: 'auto',
    title: 'Kalori hədəfi',
    body: 'Gün üçün neçə kalori qaldığını dairədə izləyin. Yemək və aktivliyə görə rəqəmlər yenilənir — makrolara (karbo, zülal, yağ) da baxın.',
  },
  {
    id: 'h2',
    tab: 'index',
    anchor: 'home_steps',
    highlightRadius: 20,
    tooltipPlacement: 'auto',
    title: 'Bugünkü addımlar',
    body: 'Gün ərzində atdığınız addımlar və hədəfə nə qədər yaxın olduğunuz zolaqda görünür. Hərəkətli qalmaq üçün bu göstəricini izləyin.',
  },
  {
    id: 'h3',
    tab: 'index',
    anchor: 'home_water',
    highlightRadius: 20,
    tooltipPlacement: 'aboveHole',
    title: 'Su izləyicisi',
    body: 'Gün üzrə su içməyi stəkanlarla qeyd edin — damcalara və ya «1 stəkan əlavə et» ilə 250 ml əlavə olunur.',
  },
  {
    id: 'h4',
    tab: 'index',
    anchor: 'home_weight',
    highlightRadius: 16,
    /** aboveHole su-dan sonra TouchStrip + üzən panel toqquşması — altdan sheet stabil */
    tooltipPlacement: 'auto',
    title: 'Çəki qeyd et',
    body: 'Çəkini müntəzəm yazmaq trendi görməyə kömək edir. Toxunub kiloqramı daxil edin — planınız daha dəqiq qalır.',
  },
  {
    id: 'n0',
    tab: 'index',
    anchor: null,
    title: 'Qidalanma bölməsi',
    body: 'Növbəti addımda «Qidalanma» vərəqinə keçirik — yeməklər və makrolar orada idarə olunur.',
    navigateTo: '/(tabs)/nutrition',
  },
  {
    id: 'n1',
    tab: 'nutrition',
    anchor: 'nutrition_macros',
    highlightRadius: 28,
    tooltipPlacement: 'auto',
    title: 'Kalori və makrolar',
    body: 'Günün kalori faizi və zülal, karbohidrat, yağ üzükləri hədəflə müqayisəni göstərir.',
  },
  {
    id: 'n2',
    tab: 'nutrition',
    anchor: 'nutrition_meals',
    highlightRadius: 20,
    tooltipPlacement: 'auto',
    title: 'Bu günün yeməkləri',
    body: 'Günün yeməklərini açıb inqrediyentlər və şəkil ilə tanış ola bilərsiniz.',
  },
  {
    id: 'm0',
    tab: 'nutrition',
    anchor: null,
    title: 'Abunəlik',
    body: 'İndi «Abunəlik» vərəqinə keçirik — paketlər, promokod və abunəlik statusu.',
    navigateTo: '/(tabs)/membership',
  },
  {
    id: 'fd1',
    tab: 'membership',
    anchor: 'membership_status',
    highlightRadius: 20,
    tooltipPlacement: 'auto',
    title: 'Abunəlik statusu',
    body: 'Cari paketiniz və ya «Abunəlik yoxdur» məlumatı bu kartda göstərilir.',
  },
  {
    id: 'fd2',
    tab: 'membership',
    anchor: 'membership_menu',
    highlightRadius: 18,
    tooltipPlacement: 'auto',
    title: 'Abunəlik və əlavələr',
    body: 'Abunəlik alın, promokodu aktivləşdirin və ya hədiyyə paketi seçin — FAQ üçün ayrıca bölmə.',
  },
];

/** Tur addımı anchor-u üçün ScrollView scroll Y (px) — kart görünən yerə */
export const TOUR_ANCHOR_SCROLL_Y: Partial<Record<string, number>> = {
  home_calorie: 280,
  home_steps: 460,
  home_water: 680,
  /**
   * Çəki kartı quick-row içindədir — onLayout y sıraya görədir (scroll offset deyil), ona görə
   * bu dəyər təkbaşına scroll hədəfidir (kart görünən yerə).
   */
  home_weight: 900,
  membership_status: 0,
  membership_menu: 200,
};

type AnchorRef = React.RefObject<View | null>;

export type ProductTourContextValue = {
  isActive: boolean;
  stepIndex: number;
  setStepIndex: React.Dispatch<React.SetStateAction<number>>;
  currentStep: TourStep | null;
  hole: LayoutRectangle | null;
  registerAnchor: (key: string, ref: AnchorRef) => void;
  unregisterAnchor: (key: string) => void;
  registerTabScrollRef: (tab: TourTab, ref: React.RefObject<any> | null) => void;
  /** ScrollView məzmununda anchor-un y ofseti (onLayout) — sabit scroll səhvlərinin əvəzi */
  registerAnchorContentOffset: (anchorKey: string, yInScrollContent: number) => void;
  refreshLayout: () => void;
  finishTour: () => Promise<void>;
  /** Yaddaşı təmizləyib turu yenidən başladır (Profil menyusu) */
  restartTour: () => Promise<void>;
};

const defaultNoop: ProductTourContextValue = {
  isActive: false,
  stepIndex: 0,
  setStepIndex: () => {},
  currentStep: null,
  hole: null,
  registerAnchor: () => {},
  unregisterAnchor: () => {},
  registerTabScrollRef: () => {},
  registerAnchorContentOffset: () => {},
  refreshLayout: () => {},
  finishTour: async () => {},
  restartTour: async () => {},
};

const ProductTourContext = createContext<ProductTourContextValue>(defaultNoop);

export function ProductTourProvider({ children }: { children: React.ReactNode }) {
  const [storageLoaded, setStorageLoaded] = useState(false);
  /** null = hələ oxunmayıb; false = tur göstər; true = bitib */
  const [tourDone, setTourDone] = useState<boolean | null>(null);
  const [tourVisible, setTourVisible] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [hole, setHole] = useState<LayoutRectangle | null>(null);

  const anchorsRef = useRef<Map<string, AnchorRef>>(new Map());
  const anchorContentYRef = useRef<Map<string, number>>(new Map());
  const tabScrollRefs = useRef<Partial<Record<TourTab, React.RefObject<any> | null>>>({});
  const stepIndexRef = useRef(0);
  stepIndexRef.current = stepIndex;
  const isActiveRef = useRef(false);
  /** Addım dəyişəndə təkrar ölçümlər — təmizlənir */
  const stepPipelineTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const anchorOffsetDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const measureHoleRef = useRef<() => void>(() => {});

  useEffect(() => {
    (async () => {
      try {
        const v3 = await AsyncStorage.getItem(PRODUCT_TOUR_STORAGE_KEY);
        const v2 = await AsyncStorage.getItem('product_tour_v2_done');
        /** v2 bitənlər bir dəfə v3-ə köçürülür — tam tur təkrar göstərilmir */
        if (v3 === 'true' || v2 === 'true') {
          if (v2 === 'true' && v3 !== 'true') {
            await AsyncStorage.setItem(PRODUCT_TOUR_STORAGE_KEY, 'true');
          }
          setTourDone(true);
        } else {
          setTourDone(false);
        }
      } finally {
        setStorageLoaded(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!storageLoaded || tourDone !== false) return;
    /** Qısa gecikmə: tab ekranı və anchor-lar ölçülsün */
    const t = setTimeout(() => setTourVisible(true), 120);
    return () => clearTimeout(t);
  }, [storageLoaded, tourDone]);

  const isActive = storageLoaded && tourDone === false && tourVisible;
  isActiveRef.current = isActive;

  const currentStep = PRODUCT_TOUR_STEPS[stepIndex] ?? null;

  const measureHole = useCallback(() => {
    if (!isActive || !currentStep?.anchor) {
      setHole(null);
      return;
    }
    const ref = anchorsRef.current.get(currentStep.anchor);
    const node = ref?.current;
    if (!node) {
      setHole(null);
      return;
    }

    const { width: winW, height: winH } = Dimensions.get('window');

    const apply = (x: number, y: number, width: number, height: number) => {
      if (
        !Number.isFinite(x) ||
        !Number.isFinite(y) ||
        !Number.isFinite(width) ||
        !Number.isFinite(height) ||
        width < 6 ||
        height < 6
      ) {
        return false;
      }
      /** Kartın dəqiq ölçüsü — pad yox (spotlight kartın üstünə düşsün) */
      let x0 = x;
      let y0 = y;
      let w0 = width;
      let h0 = height;
      if (x0 + w0 > winW + 2) w0 = Math.max(6, winW - Math.max(0, x0));
      if (y0 + h0 > winH + 2) h0 = Math.max(6, winH - Math.max(0, y0));
      if (x0 < 0) {
        w0 += x0;
        x0 = 0;
      }
      if (y0 < 0) {
        h0 += y0;
        y0 = 0;
      }
      if (w0 < 6 || h0 < 6) return false;
      setHole({ x: x0, y: y0, width: w0, height: h0 });
      return true;
    };

    /** İki rAF: layout tam oturandan sonra ölçüm (xüsusil Android) */
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        node.measureInWindow((x, y, width, height) => {
          if (!apply(x, y, width, height)) {
            setHole(null);
          }
        });
      });
    });
  }, [isActive, currentStep]);

  measureHoleRef.current = measureHole;

  /**
   * Bir addım üçün vahid sxem: ani scroll (donmayı azaldır) → qısa gözləmə → ölçüm (2 ehtiyat).
   * Əvvəlki çoxlu setTimeout/scrollTo təkrarları və anchorLayoutTick ləğv edildi.
   */
  useEffect(() => {
    if (!isActive) return;
    const step = PRODUCT_TOUR_STEPS[stepIndex];
    if (!step?.anchor) {
      setHole(null);
      return;
    }

    stepPipelineTimersRef.current.forEach(clearTimeout);
    stepPipelineTimersRef.current = [];

    const scrollRef = tabScrollRefs.current[step.tab];
    if (scrollRef?.current) {
      /**
       * home_weight quick-row içindədir — registerAnchorContentOffset y dəyəri scroll məzmununa
       * aid deyil (~0). Həmişə sabit fallback + bir az əlavə pad (altdan sheet üçün).
       */
      let rawY: number | undefined;
      let scrollPad = 52;
      if (step.anchor === 'home_weight') {
        anchorContentYRef.current.delete('home_weight');
        rawY = TOUR_ANCHOR_SCROLL_Y.home_weight;
        scrollPad = 100;
      } else {
        const hasMeasured = anchorContentYRef.current.has(step.anchor);
        rawY = hasMeasured
          ? anchorContentYRef.current.get(step.anchor)!
          : TOUR_ANCHOR_SCROLL_Y[step.anchor];
      }
      if (rawY !== undefined) {
        scrollRef.current.scrollTo({ y: Math.max(0, rawY - scrollPad), animated: false });
      }
    }

    setHole(null);

    /**
     * ScrollView scrollTo bəzən bir neçə frame sonra oturur (xüsusilə Android).
     * Əvvəl rAF zənciri — layout oturandan sonra ölçüm.
     */
    const run = () => measureHoleRef.current();
    const runAfterLayout = () => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          run();
        });
      });
    };
    const t1 = setTimeout(runAfterLayout, 140);
    const t2 = setTimeout(run, 400);
    const t3 = setTimeout(run, 780);
    stepPipelineTimersRef.current.push(t1, t2, t3);

    return () => {
      stepPipelineTimersRef.current.forEach(clearTimeout);
      stepPipelineTimersRef.current = [];
    };
  }, [stepIndex, isActive]);

  const registerAnchorContentOffset = useCallback((anchorKey: string, yInScrollContent: number) => {
    /** Quick action sırasında — y valideyn sırasına görədir, scroll Y deyil */
    if (anchorKey === 'home_weight') {
      return;
    }
    anchorContentYRef.current.set(anchorKey, yInScrollContent);
    const step = PRODUCT_TOUR_STEPS[stepIndexRef.current];
    if (!isActiveRef.current || step?.anchor !== anchorKey) return;
    if (anchorOffsetDebounceRef.current) clearTimeout(anchorOffsetDebounceRef.current);
    anchorOffsetDebounceRef.current = setTimeout(() => {
      anchorOffsetDebounceRef.current = null;
      measureHoleRef.current();
    }, 120);
  }, []);

  const registerAnchor = useCallback((key: string, ref: AnchorRef) => {
    anchorsRef.current.set(key, ref);
  }, []);

  const unregisterAnchor = useCallback((key: string) => {
    anchorsRef.current.delete(key);
    anchorContentYRef.current.delete(key);
  }, []);

  const registerTabScrollRef = useCallback((tab: TourTab, ref: React.RefObject<any> | null) => {
    if (ref) tabScrollRefs.current[tab] = ref;
    else delete tabScrollRefs.current[tab];
  }, []);

  const finishTour = useCallback(async () => {
    await AsyncStorage.setItem(PRODUCT_TOUR_STORAGE_KEY, 'true');
    await AsyncStorage.removeItem(PRODUCT_TOUR_LEGACY_DONE_KEY);
    await AsyncStorage.removeItem(PRODUCT_TOUR_PENDING_KEY);
    setTourDone(true);
    setTourVisible(false);
    setHole(null);
  }, []);

  const restartTour = useCallback(async () => {
    await AsyncStorage.removeItem(PRODUCT_TOUR_STORAGE_KEY);
    await AsyncStorage.removeItem('product_tour_v2_done');
    await AsyncStorage.removeItem(PRODUCT_TOUR_LEGACY_DONE_KEY);
    await AsyncStorage.removeItem(PRODUCT_TOUR_PENDING_KEY);
    setStepIndex(0);
    setHole(null);
    setTourDone(false);
    setTourVisible(false);
    setTimeout(() => setTourVisible(true), 350);
  }, []);

  const value = useMemo(
    () => ({
      isActive,
      stepIndex,
      setStepIndex,
      currentStep,
      hole,
      registerAnchor,
      unregisterAnchor,
      registerTabScrollRef,
      registerAnchorContentOffset,
      refreshLayout: measureHole,
      finishTour,
      restartTour,
    }),
    [
      isActive,
      stepIndex,
      currentStep,
      hole,
      registerAnchor,
      unregisterAnchor,
      registerTabScrollRef,
      registerAnchorContentOffset,
      measureHole,
      finishTour,
      restartTour,
    ],
  );

  return <ProductTourContext.Provider value={value}>{children}</ProductTourContext.Provider>;
}

export function useProductTour() {
  return useContext(ProductTourContext);
}

/** Tab ScrollView ref — mərkəzi TOUR_ANCHOR_SCROLL_Y ilə scroll */
export function useTourTabScrollRef(tab: TourTab) {
  const { registerTabScrollRef } = useProductTour();
  const scrollRef = useRef<any>(null);

  useEffect(() => {
    registerTabScrollRef(tab, scrollRef);
    return () => registerTabScrollRef(tab, null);
  }, [tab, registerTabScrollRef]);

  return scrollRef;
}

/** @deprecated useTourTabScrollRef('index') */
export function useTourHomeScroll(_stepIndex: number, _isTourActive: boolean) {
  return useTourTabScrollRef('index');
}
