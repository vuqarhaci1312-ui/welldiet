import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl,
  Dimensions, Modal, TextInput, Platform, KeyboardAvoidingView, Image, FlatList,
  Pressable, Animated as RNAnimated, Share, Easing,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { LinearGradient as ExpoLinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, Radius } from '../../src/utils/theme';
import { api } from '../../src/utils/api';
import { ProductTourAnchor } from '../../src/components/ProductTourAnchor';
import { AchievementStoryModal, type StoryVariant } from '../../src/components/AchievementStoryModal';
import { HelpChatBottomSheet } from '../../src/components/HelpChatBottomSheet';
import { useProductTour, useTourTabScrollRef } from '../../src/context/ProductTourContext';
const { width: SW, height: SH } = Dimensions.get('window');
/** Altdan çıxan panel hündürlüyü (~ekranın yarısı, məzmun üçün) */
const CAMPAIGN_SHEET_HEIGHT = Math.min(Math.round(SH * 0.52), 460);
/** Kalori kartı ilə eyni yan boşluq */
const H_PAD = 20;
const STEPS_DAILY_GOAL = 10000;
const WHO_WE_ARE_AUTO_MS = 6000;
const WHO_CARD_W = SW;
const WHO_CARD_H = Math.round(WHO_CARD_W * 0.56);
const TOP_BADGE_CARDS = [
  {
    id: 'discover',
    title: 'Biz\nkimik?',
    colors: ['#5B0A46', '#B00F60', '#F59E0B'],
    /** Haqqımızda / kimik sualına cavab — məlumat */
    icon: 'information-circle-outline',
  },
  {
    id: 'rating',
    title: 'Yeniliklər',
    colors: ['#2A2C85', '#2D3CA8'],
    /** Yeniliklər — tək sətirdə (söz bölünməsin) */
    icon: 'sparkles-outline',
  },
] as const;

/** 05–12 sabah, 12–17 günorta, qalanı axşam */
function getAzTimeGreeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Sabahınız xeyir';
  if (h >= 12 && h < 17) return 'Günortanız xeyir';
  return 'Axşamınız xeyir';
}
/** Kompaniya kartı eni — tam səhifə sürüşü (paging) */
const CAMPAIGN_SLIDE_W = SW - H_PAD * 2;
/** Kompaniya kartı hündürlüyü (çarx şəkli bu hündürlüyə uyğun sağda böyüdülür) */
const CAMPAIGN_CARD_H = 100;

function GradientRing({ size, strokeWidth, progress, colors }: {
  size: number; strokeWidth: number; progress: number; colors: string[];
}) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(progress, 1) * circ);
  return (
    <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
      <Defs>
        <LinearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor={colors[0]} />
          <Stop offset="100%" stopColor={colors[1]} />
        </LinearGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke="#F3F4F6" strokeWidth={strokeWidth} fill="none" />
      <Circle cx={size / 2} cy={size / 2} r={r} stroke="url(#grad)" strokeWidth={strokeWidth} fill="none"
        strokeDasharray={`${circ}`} strokeDashoffset={offset} strokeLinecap="round" />
    </Svg>
  );
}

type WhoWeAreCard = {
  id: string;
  title: string;
  subtitle: string;
  cta: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  colors: [string, string];
  image: string;
};

const WHO_WE_ARE_CARDS: WhoWeAreCard[] = [
  {
    id: 'menu',
    title: 'Menyu nümunələri',
    subtitle: 'Gündəlik balanslı menyu variantlarımızla tanış olun.',
    cta: 'Tanış ol',
    icon: 'restaurant-outline',
    colors: ['#1F2937', '#374151'],
    image: 'https://images.unsplash.com/photo-1547592180-85f173990554?w=1200',
  },
  {
    id: 'cooking',
    title: 'Yeməklər necə hazırlanır?',
    subtitle: 'Mətbəxdə keyfiyyət və gigiyena proseslərimizi görün.',
    cta: 'Bax',
    icon: 'flame-outline',
    colors: ['#0F766E', '#14B8A6'],
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=1200',
  },
  {
    id: 'experts',
    title: 'Ekspert komandamız',
    subtitle: 'Dietoloq və mütəxəssislərimiz haqqında ətraflı məlumat.',
    cta: 'Bax',
    icon: 'people-outline',
    colors: ['#4C1D95', '#7C3AED'],
    image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=1200',
  },
  {
    id: 'delivery',
    title: 'Çatdırılma və xidmət',
    subtitle: 'Sifariş, çatdırılma və istifadə qaydaları ilə tanış olun.',
    cta: 'Bax',
    icon: 'bicycle-outline',
    colors: ['#B45309', '#F59E0B'],
    image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=1200',
  },
  {
    id: 'ingredients',
    title: 'Təzə inqrediyentlər',
    subtitle: 'Yeməklərimiz gündəlik seçilən təzə məhsullarla hazırlanır.',
    cta: 'Bax',
    icon: 'leaf-outline',
    colors: ['#166534', '#16A34A'],
    image: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=1200',
  },
  {
    id: 'kitchen-team',
    title: 'Mətbəx komandası',
    subtitle: 'Peşəkar aşpaz komandamızın hazırlıq prosesinə baxın.',
    cta: 'Bax',
    icon: 'people-circle-outline',
    colors: ['#1E3A8A', '#2563EB'],
    image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200',
  },
];
const WHO_WE_ARE_LOOP_CARDS: WhoWeAreCard[] = [...WHO_WE_ARE_CARDS, WHO_WE_ARE_CARDS[0]];

/** Ana səhifə karuselindəki düymə hərəkətləri (bu karusel yalnız 1-ci tabda göstərilir) */
type CampaignAction = 'profile' | 'dietitian' | 'chat' | 'share' | 'wheel';
type SubscriptionTier = 'none' | 'basic' | 'premium' | 'elite';

type CampaignSlide = {
  id: string;
  title: string;
  subtitle: string;
  cta: string;
  colors: [string, string];
  icon: React.ComponentProps<typeof Ionicons>['name'];
  /** Alt paneldə tam mətn */
  sheetDescription: string;
  /** Əsas düymə */
  participateLabel: string;
  action: CampaignAction;
};

const CAMPAIGN_SLIDES: CampaignSlide[] = [
  {
    id: '3',
    title: 'ÇARXI ÇEVİR',
    subtitle: 'HƏDİYYƏ QAZAN',
    cta: '',
    colors: ['#DDEFD7', '#D4EBC8'],
    icon: 'sparkles',
    sheetDescription:
      'Tam ekran hədiyyə çarxı — fırlat düyməsi ilə təsadüfi mükafat (demo). Alt panel istifadə olunmur.',
    participateLabel: 'Çarxı fırlat',
    action: 'wheel',
  },
];

function CampaignCarousel({ onNavigate }: { onNavigate: (slide: CampaignSlide) => void }) {
  return (
    <View style={s.campaignOuter}>
      <FlatList
        data={CAMPAIGN_SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToAlignment="start"
        keyExtractor={item => item.id}
        getItemLayout={(_, index) => ({
          length: CAMPAIGN_SLIDE_W,
          offset: CAMPAIGN_SLIDE_W * index,
          index,
        })}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[s.campaignSlide, { width: CAMPAIGN_SLIDE_W }]}
            activeOpacity={0.92}
            onPress={() => onNavigate(item)}
          >
            <ExpoLinearGradient
              colors={item.colors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[s.campaignGradient, item.action === 'wheel' ? s.campaignGradientWheel : null]}
            >
              {item.action === 'wheel' ? (
                <>
                  <View style={s.campaignWheelLeft}>
                    <View style={s.campaignWheelTextCol}>
                      <Text
                        style={s.campaignWheelTitle}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.75}
                      >
                        {item.title}
                      </Text>
                      <Text
                        style={s.campaignWheelSubtitle}
                        numberOfLines={2}
                        adjustsFontSizeToFit
                        minimumFontScale={0.72}
                      >
                        {item.subtitle}
                      </Text>
                    </View>
                  </View>
                  <Image
                    source={require('../../assets/images/spinner.png')}
                    style={s.campaignSpinnerImgFull}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                </>
              ) : (
                <>
                  <View style={s.campaignIconCircle}>
                    <Ionicons name={item.icon} size={22} color="#FFF" />
                  </View>
                  <View style={s.campaignTextCol}>
                    <Text style={s.campaignTitle} numberOfLines={1}>{item.title}</Text>
                    <Text style={s.campaignSubtitle} numberOfLines={2}>{item.subtitle}</Text>
                  </View>
                  {item.cta ? (
                    <View style={s.campaignCta}>
                      <Text style={s.campaignCtaText}>{item.cta}</Text>
                      <Ionicons name="chevron-forward" size={16} color="#FFF" style={{ marginLeft: 2 }} />
                    </View>
                  ) : null}
                </>
              )}
            </ExpoLinearGradient>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

/** Karuseldəki istənilən kampaniya — üstündə toxunanda: altdan panel, həmin kampaniyanın məzmunu + iştirak düyməsi */
function CampaignDetailBottomSheet({
  slide,
  onClose,
  onAction,
}: {
  slide: CampaignSlide | null;
  onClose: () => void;
  onAction: (slide: CampaignSlide) => void;
}) {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new RNAnimated.Value(CAMPAIGN_SHEET_HEIGHT)).current;

  useEffect(() => {
    if (slide) {
      translateY.setValue(CAMPAIGN_SHEET_HEIGHT);
      RNAnimated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 68,
        friction: 12,
      }).start();
    }
  }, [slide?.id, translateY]);

  const closeWithAnim = useCallback(
    (after?: () => void) => {
      RNAnimated.timing(translateY, {
        toValue: CAMPAIGN_SHEET_HEIGHT,
        duration: 240,
        useNativeDriver: true,
      }).start(() => {
        onClose();
        after?.();
      });
    },
    [onClose, translateY],
  );

  if (!slide) return null;

  const btnColor = slide.colors[0];

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={() => closeWithAnim()}>
      <View style={s.campaignSheetRoot}>
        <Pressable style={s.campaignSheetBackdrop} onPress={() => closeWithAnim()} />
        <RNAnimated.View
          style={[
            s.campaignSheetPanel,
            {
              height: CAMPAIGN_SHEET_HEIGHT,
              paddingBottom: Math.max(insets.bottom, 12),
              transform: [{ translateY }],
            },
          ]}
        >
          <View style={s.campaignSheetHandle} />
          <ExpoLinearGradient
            colors={[slide.colors[0], slide.colors[1]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={s.campaignSheetBanner}
          >
            <Ionicons name={slide.icon} size={22} color="#FFF" style={{ marginRight: 10 }} />
            <Text style={s.campaignSheetBannerTitle} numberOfLines={2}>{slide.title}</Text>
          </ExpoLinearGradient>
          <ScrollView style={s.campaignSheetScroll} showsVerticalScrollIndicator={false}>
            <Text style={s.campaignSheetBody}>{slide.sheetDescription}</Text>
          </ScrollView>
          <TouchableOpacity
            style={[s.campaignSheetBtn, { backgroundColor: btnColor }]}
            onPress={() => {
              if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              const s = slide;
              closeWithAnim(() => onAction(s));
            }}
            activeOpacity={0.9}
          >
            <Text style={s.campaignSheetBtnText}>{slide.participateLabel}</Text>
            <Ionicons
              name={
                slide.action === 'dietitian'
                  ? 'calendar'
                  : slide.action === 'wheel'
                    ? 'sparkles'
                    : 'arrow-forward'
              }
              size={18}
              color="#FFF"
              style={{ marginLeft: 8 }}
            />
          </TouchableOpacity>
        </RNAnimated.View>
      </View>
    </Modal>
  );
}

export default function DashboardScreen() {
  const router = useRouter();
  const [daily, setDaily] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [subscriptionTier, setSubscriptionTier] = useState<SubscriptionTier>('none');
  const [subscriptionActive, setSubscriptionActive] = useState(false);
  const [subscriptionLoaded, setSubscriptionLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [waterGlasses, setWaterGlasses] = useState(0);
  const [weightModal, setWeightModal] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const [selectedCampaign, setSelectedCampaign] = useState<CampaignSlide | null>(null);
  const [achievementStory, setAchievementStory] = useState<StoryVariant | null>(null);
  const [helpChatSheetVisible, setHelpChatSheetVisible] = useState(false);
  const whoCardsRef = useRef<FlatList<WhoWeAreCard>>(null);
  const [whoCardIndex, setWhoCardIndex] = useState(0);
  const [whoRawIndex, setWhoRawIndex] = useState(0);
  const whoDotAnim = useRef(new RNAnimated.Value(0)).current;
  const whoWrappingRef = useRef(false);
  const whoDraggingRef = useRef(false);
  const whoRawIndexRef = useRef(0);

  const handleCampaignAction = useCallback(
    (slide: CampaignSlide) => {
      if (slide.action === 'share') {
        Share.share({
          title: 'WellDiet',
          message:
            'WellDiet — fərdi qidalanma və izləmə tətbiqi. Daha çox məlumat: https://welldiet.az',
        }).catch(() => {});
        return;
      }
      if (slide.action === 'wheel') {
        router.push('/gift-wheel');
        return;
      }
      if (slide.action === 'dietitian') {
        router.push('/dietitian');
        return;
      }
      if (slide.action === 'chat') {
        setHelpChatSheetVisible(true);
        return;
      }
      router.push('/profile');
    },
    [router],
  );

  const loadData = useCallback(async () => {
    try {
      const [d, p] = await Promise.all([api.getToday(), api.getProfile()]);
      setDaily(d); setProfile(p);
      setWaterGlasses(Math.floor(d.water_glasses || 0));
    } catch {}
  }, []);

  useEffect(() => { loadData(); }, []);

  const loadSubscriptionTier = useCallback(async () => {
    try {
      const [savedTier, savedActive] = await Promise.all([
        AsyncStorage.getItem('subscription_tier'),
        AsyncStorage.getItem('subscription_active'),
      ]);
      setSubscriptionActive(savedActive === 'true');
      if (savedTier === 'premium' || savedTier === 'elite' || savedTier === 'basic') {
        setSubscriptionTier(savedTier);
        return;
      }
      setSubscriptionTier('none');
    } catch {
      setSubscriptionActive(false);
      setSubscriptionTier('none');
    } finally {
      setSubscriptionLoaded(true);
    }
  }, []);

  useEffect(() => {
    loadSubscriptionTier();
  }, [loadSubscriptionTier]);

  useFocusEffect(
    useCallback(() => {
      loadSubscriptionTier();
    }, [loadSubscriptionTier]),
  );

  async function onRefresh() {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }

  async function addWater() {
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const r = await api.logWater(250);
      setDaily(r);
      setWaterGlasses(Math.floor(r.water_glasses || 0));
    } catch {}
  }

  async function saveWeight() {
    const w = parseFloat(weightInput);
    if (isNaN(w) || w < 30 || w > 300) return;
    try {
      await api.logWeight(w);
      setWeightModal(false);
      setWeightInput('');
      loadData();
      if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}
  }

  const calT = daily?.calories_target || 2035;
  const calC = daily?.calories_consumed || 0;
  const calR = Math.max(0, calT - calC);
  const calBurn = daily?.exercise_burn || 0;
  const proteinC = daily?.protein_consumed || 0;
  const proteinT = daily?.protein_target || 152;
  const carbC = daily?.carb_consumed || 0;
  const carbT = daily?.carb_target || 254;
  const fatC = daily?.fat_consumed || 0;
  const fatT = daily?.fat_target || 45;

  const firstName = (() => {
    const n = profile?.name?.trim();
    if (!n) return 'Dost';
    return n.split(/\s+/)[0] || 'Dost';
  })();
  const timeGreeting = getAzTimeGreeting();

  const stepsToday = Math.max(0, Math.floor(Number(daily?.steps) || 0));
  const stepsProgress = Math.min(1, STEPS_DAILY_GOAL > 0 ? stepsToday / STEPS_DAILY_GOAL : 0);
  const hasSubscription = subscriptionLoaded && subscriptionActive;

  const tourScrollRef = useTourTabScrollRef('index');
  const { isActive: tourActive } = useProductTour();

  useEffect(() => {
    if (whoWrappingRef.current) {
      whoDotAnim.setValue(whoCardIndex);
      return;
    }
    RNAnimated.timing(whoDotAnim, {
      toValue: whoCardIndex,
      duration: 220,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [whoCardIndex, whoDotAnim]);

  useEffect(() => {
    if (hasSubscription) return;
    const id = setInterval(() => {
      if (whoDraggingRef.current || whoWrappingRef.current) return;
      setWhoRawIndex(prevRaw => {
        if (prevRaw >= WHO_WE_ARE_CARDS.length) return prevRaw;
        const nextRaw = prevRaw + 1;
        whoCardsRef.current?.scrollToOffset({ offset: nextRaw * WHO_CARD_W, animated: true });
        return nextRaw;
      });
    }, WHO_WE_ARE_AUTO_MS);
    return () => clearInterval(id);
  }, [hasSubscription]);

  const syncWhoIndexFromOffset = useCallback((x: number) => {
    if (whoWrappingRef.current) return;
    const rawIdx = Math.max(0, Math.round(x / WHO_CARD_W));
    if (rawIdx >= WHO_WE_ARE_CARDS.length) return;
    if (whoRawIndexRef.current !== rawIdx) {
      whoRawIndexRef.current = rawIdx;
      setWhoRawIndex(rawIdx);
      setWhoCardIndex(rawIdx);
    }
  }, []);

  return (
    <SafeAreaView style={s.container} edges={['top', 'left', 'right']}>
      {/* Weight Modal */}
      <CampaignDetailBottomSheet
        slide={selectedCampaign}
        onClose={() => setSelectedCampaign(null)}
        onAction={handleCampaignAction}
      />

      <AchievementStoryModal
        visible={achievementStory !== null}
        variant={achievementStory ?? 'discover'}
        onClose={() => setAchievementStory(null)}
      />

      <HelpChatBottomSheet
        visible={helpChatSheetVisible}
        onClose={() => setHelpChatSheetVisible(false)}
        firstName={firstName}
      />

      <Modal visible={weightModal} transparent animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.modalOverlay}>
          <Animated.View entering={FadeInUp.springify()} style={s.modalContent}>
            <View style={s.modalHandle} />
            <Text style={s.modalTitle}>Bugünkü çəkiniz</Text>
            <TextInput style={s.modalInput} placeholder="75.5" placeholderTextColor="#CCC"
              keyboardType="decimal-pad" value={weightInput} onChangeText={setWeightInput} autoFocus />
            <Text style={s.modalHint}>Kilogram olaraq daxil edin</Text>
            <View style={s.modalBtns}>
              <TouchableOpacity style={s.modalCancelBtn} onPress={() => setWeightModal(false)}>
                <Text style={s.modalCancelText}>Ləğv et</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.modalSaveBtn} onPress={saveWeight}>
                <Text style={s.modalSaveText}>Qeyd et</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>

      <ScrollView
        ref={tourScrollRef}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          s.scrollContent,
          {
            /** FAB (56) + kiçik boşluq; tab ekranında insets.bottom ~34 olub düyməni süni yuxarı qaldırır, ona görə sabit */
            paddingBottom: 96,
          },
        ]}
      >
        {/* Header */}
        <Animated.View entering={FadeInDown.delay(100)} style={s.header}>
          <View style={s.headerLeft}>
            <Text style={s.headerLine}>
              <Text style={s.headerLineText}>Salam, </Text>
              <Text style={s.headerName}>{firstName}</Text>
              <Text style={s.headerLineText}> {timeGreeting}</Text>
            </Text>
          </View>
          <View style={s.headerRight}>
          <TouchableOpacity style={s.expertBtn} onPress={() => router.push('/notifications')}>
            <Ionicons name="notifications-outline" size={24} color="#1A1A2E" />
          </TouchableOpacity>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(140).springify()} style={s.topBadgesWrap}>
          {TOP_BADGE_CARDS.map(card => (
            <TouchableOpacity
              key={card.id}
              style={s.topBadgeCard}
              activeOpacity={0.9}
              onPress={() => {
                if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setAchievementStory(card.id as StoryVariant);
              }}
            >
              <ExpoLinearGradient colors={card.colors as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.topBadgeGradient}>
                <View style={s.topBadgeTitleWrap}>
                  {card.title.includes('\n') ? (
                    <View style={s.topBadgeTitleStack}>
                      {card.title.split('\n').map((line, idx) => (
                        <Text key={idx} style={s.topBadgeTitle} numberOfLines={1}>
                          {line}
                        </Text>
                      ))}
                    </View>
                  ) : (
                    <Text
                      style={s.topBadgeTitle}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.65}
                      allowFontScaling
                    >
                      {card.title}
                    </Text>
                  )}
                </View>
                <View style={s.topBadgeIconWrap}>
                  <Ionicons name={card.icon} size={28} color="#FDE68A" />
                </View>
              </ExpoLinearGradient>
            </TouchableOpacity>
          ))}
        </Animated.View>

        {/* Kompaniya karuseli: yalnız Ana səhifə (1-ci tab). Digər tablar üçün ayrıca ekran/marşrutlar. */}
        <Animated.View entering={FadeInUp.delay(160).springify()}>
          <CampaignCarousel
            onNavigate={(slide) => {
              if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              if (slide.action === 'wheel') {
                router.push('/gift-wheel');
                return;
              }
              setSelectedCampaign(slide);
            }}
          />
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(300).springify()}>
          <Text style={s.sectionTitle}>WellDiet mətbəxi</Text>
          <View style={s.whoWrap}>
            <FlatList
              ref={whoCardsRef}
              data={WHO_WE_ARE_LOOP_CARDS}
              horizontal
              pagingEnabled
              decelerationRate="fast"
              snapToAlignment="start"
              showsHorizontalScrollIndicator={false}
              bounces={false}
              keyExtractor={(item, i) => `${item.id}-${i}`}
              onScrollBeginDrag={() => {
                whoDraggingRef.current = true;
              }}
              onScroll={(e) => {
                syncWhoIndexFromOffset(e.nativeEvent.contentOffset.x);
              }}
              scrollEventThrottle={16}
              onMomentumScrollEnd={(e) => {
                whoDraggingRef.current = false;
                const x = e.nativeEvent.contentOffset.x;
                const rawIdx = Math.max(0, Math.round(x / WHO_CARD_W));
                if (rawIdx >= WHO_WE_ARE_CARDS.length) {
                  // Clone card reached: instantly jump to first card without reverse dot animation.
                  whoWrappingRef.current = true;
                  // Move dot animation forward to virtual next step first, then jump to start.
                  whoDotAnim.setValue(WHO_WE_ARE_CARDS.length);
                  whoCardsRef.current?.scrollToOffset({ offset: 0, animated: false });
                  whoRawIndexRef.current = 0;
                  setWhoRawIndex(0);
                  setWhoCardIndex(0);
                  requestAnimationFrame(() => {
                    whoDotAnim.setValue(0);
                    whoWrappingRef.current = false;
                  });
                  return;
                }
                whoRawIndexRef.current = rawIdx;
                setWhoRawIndex(rawIdx);
                setWhoCardIndex(rawIdx);
              }}
              renderItem={({ item }) => (
                <View style={s.whoCardSlide}>
                  <TouchableOpacity
                    style={s.whoCard}
                    activeOpacity={0.92}
                    onPress={() => router.push('/subscription' as any)}
                  >
                    <Image source={{ uri: item.image || 'https://images.unsplash.com/photo-1547592180-85f173990554?w=1200' }} style={s.whoCardImage} />
                  </TouchableOpacity>
                </View>
              )}
            />
            <View style={s.whoDots}>
              {WHO_WE_ARE_CARDS.map((_, i) => (
                <RNAnimated.View
                  key={`who-dot-${i}`}
                  style={[
                    s.whoDot,
                    (i === 0 || i === WHO_WE_ARE_CARDS.length - 1) ? s.whoDotEdge : null,
                    {
                      opacity: whoDotAnim.interpolate({
                        inputRange: [i - 1, i, i + 1],
                        outputRange: [0.35, 1, 0.35],
                        extrapolate: 'clamp',
                      }),
                      transform: [
                        {
                          scale: whoDotAnim.interpolate({
                            inputRange: [i - 1, i, i + 1],
                            outputRange: [1, 1.35, 1],
                            extrapolate: 'clamp',
                          }),
                        },
                      ],
                    },
                  ]}
                />
              ))}
            </View>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(340).springify()}>
          <View style={s.orderSection}>
            <TouchableOpacity style={s.orderCard} activeOpacity={0.92} onPress={() => router.push('/subscription' as any)}>
              <View style={s.orderCardContent}>
                <Text style={s.orderCardTitle}>Bizi sınamaq üçün</Text>
                <View style={s.orderCardCtaRow}>
                  <Text style={s.orderCardSubtitle}>Menyu</Text>
                  <View style={s.orderCardArrow}>
                    <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
                  </View>
                </View>
                <Text style={s.orderCardBtnText}>Sifariş et</Text>
              </View>
              <Image
                source={require('../../assets/images/spin.png')}
                style={s.orderCardFoodImage}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>
        </Animated.View>

      </ScrollView>
      <TouchableOpacity
        style={[s.floatingChatBtn, { bottom: 6 }]}
        activeOpacity={0.9}
        onPress={() => setHelpChatSheetVisible(true)}
      >
        <Ionicons name="chatbubbles" size={24} color="#FFFFFF" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAFBFC' },
  scrollContent: { flexGrow: 1 },

  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 24, paddingTop: 8, paddingBottom: 12,
  },
  headerLeft: { flex: 1, paddingRight: 8 },
  headerLine: { flexShrink: 1 },
  /** Eyni ölçü və çəki — yalnız ad yaşıl */
  headerLineText: { fontSize: 14, fontWeight: '600', color: '#1A1A2E' },
  headerName: { fontSize: 14, fontWeight: '600', color: '#4CAF50' },
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  expertBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F2F2F2', justifyContent: 'center', alignItems: 'center' },
  profileBtn: { marginLeft: 4 },
  profileAvatarFrame: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', position: 'relative' },
  profileAvatar: { width: 40, height: 40, borderRadius: 20, borderWidth: 2 },
  profileTierBasic: { borderWidth: 2, borderColor: '#94A3B8', borderRadius: 20 },
  profileTierPremium: { borderWidth: 2, borderColor: '#D4AF37', borderRadius: 20 },
  profileTierElite: { borderWidth: 2, borderColor: '#6D28D9', borderRadius: 20 },
  profileTierBadge: {
    position: 'absolute',
    right: -2,
    top: -2,
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  profileTierBadgeBasic: { backgroundColor: '#94A3B8' },
  profileTierBadgePremium: { backgroundColor: '#D4AF37' },
  profileTierBadgeElite: { backgroundColor: '#6D28D9' },

  campaignOuter: {
    marginHorizontal: H_PAD,
    marginBottom: 14,
  },
  topBadgesWrap: {
    flexDirection: 'row',
    width: '50%',
    alignSelf: 'flex-start',
    marginLeft: H_PAD,
    gap: 6,
    marginBottom: 10,
  },
  topBadgeCard: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: '#2D4BD3',
    padding: 1.5,
    backgroundColor: '#EEF2FF',
  },
  topBadgeGradient: {
    borderRadius: 15,
    aspectRatio: 1,
    paddingHorizontal: 6,
    paddingTop: 8,
    paddingBottom: 6,
    justifyContent: 'space-between',
  },
  topBadgeTitleWrap: {
    width: '100%',
    maxWidth: '100%',
    flexShrink: 1,
    paddingRight: 2,
  },
  topBadgeTitleStack: {
    flexDirection: 'column',
    gap: 1,
  },
  topBadgeTitle: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 14,
    letterSpacing: 0,
  },
  topBadgeIconWrap: {
    alignSelf: 'flex-end',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 2,
    paddingLeft: 4,
  },
  campaignSlide: {
    height: CAMPAIGN_CARD_H,
    borderRadius: 16,
    overflow: 'hidden',
  },
  campaignGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    position: 'relative',
    overflow: 'hidden',
  },
  campaignGradientWheel: {
    paddingHorizontal: 0,
    paddingVertical: 0,
    alignItems: 'stretch',
  },
  campaignWheelLeft: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingLeft: 12,
    paddingVertical: 6,
    paddingRight: 4,
    minWidth: 0,
  },
  campaignWheelTextCol: {
    justifyContent: 'center',
    gap: 3,
    maxWidth: '100%',
  },
  campaignSpinnerImgFull: {
    width: CAMPAIGN_CARD_H,
    height: CAMPAIGN_CARD_H,
    flexShrink: 0,
  },
  campaignIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  campaignTextCol: { flex: 1, minWidth: 0 },
  campaignTitle: { fontSize: 15, fontWeight: '800', color: '#FFF' },
  campaignSubtitle: { fontSize: 11, fontWeight: '500', color: 'rgba(255,255,255,0.88)', marginTop: 3, lineHeight: 15 },
  /** Çarx kartı — orderCard ilə eyni şrift (başlıq + “Sifariş et” çəki) */
  campaignWheelTitle: { fontSize: 20, fontWeight: '800', color: '#14532D', marginBottom: 8 },
  campaignWheelSubtitle: { fontSize: 24, fontWeight: '800', color: '#166534', marginTop: 2 },
  campaignCta: { flexDirection: 'row', alignItems: 'center', marginLeft: 6 },
  campaignCtaText: { fontSize: 12, fontWeight: '700', color: '#FFF' },

  campaignSheetRoot: { flex: 1, justifyContent: 'flex-end' },
  campaignSheetBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  campaignSheetPanel: {
    flexDirection: 'column',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 16,
  },
  campaignSheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    marginBottom: 10,
  },
  campaignSheetBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  campaignSheetBannerTitle: { flex: 1, fontSize: 17, fontWeight: '800', color: '#FFF' },
  campaignSheetScroll: { flexGrow: 1, flexShrink: 1, marginBottom: 10 },
  campaignSheetBody: { fontSize: 14, color: '#6B7280', lineHeight: 20 },
  campaignSheetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
  },
  campaignSheetBtnText: { fontSize: 16, fontWeight: '700', color: '#FFF' },

  calorieCard: {
    marginHorizontal: 20, backgroundColor: '#FFFFFF', borderRadius: 24,
    padding: 20, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 2,
    overflow: 'hidden',
  },
  lockedCalorieCard: {
    minHeight: 290,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  lockMessageText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A2E',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 16,
  },
  lockInfoBtn: {
    backgroundColor: Colors.button,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  lockInfoBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },

  stepsCard: {
    marginHorizontal: H_PAD,
    marginBottom: 20,
    backgroundColor: Colors.card,
    borderRadius: Radius.xl,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.035,
    shadowRadius: 6,
    elevation: 1,
  },
  stepsRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  stepsIconWrap: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: '#F2F2F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stepsTextCol: { flex: 1, minWidth: 0 },
  stepsTitle: { fontSize: 14, fontWeight: '600', color: '#1A1A2E' },
  stepsMetaRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 3, flexWrap: 'wrap' },
  stepsVal: { fontSize: 19, fontWeight: '800', color: '#1A1A2E', letterSpacing: -0.4 },
  stepsSep: { fontSize: 14, fontWeight: '500', color: Colors.textMuted, marginHorizontal: 2 },
  stepsGoal: { fontSize: 13, fontWeight: '500', color: Colors.textSecondary },
  stepsBarTrack: {
    height: 5,
    borderRadius: Radius.pill,
    backgroundColor: Colors.borderLight,
    overflow: 'hidden',
  },
  stepsBarFill: {
    height: '100%',
    borderRadius: Radius.pill,
    backgroundColor: Colors.teal,
  },
  calorieHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  calorieTitle: { fontSize: 16, fontWeight: '600', color: '#1A1A2E' },
  calorieTitleValue: { fontSize: 16, fontWeight: '700', color: '#4CAF50' },

  calorieBody: { flexDirection: 'row', alignItems: 'center', gap: 20, marginBottom: 16 },
  ringWrap: { position: 'relative', width: 160, height: 160 },
  ringCenter: {
    ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center',
  },
  ringVal: { fontSize: 36, fontWeight: '800', color: '#1A1A2E' },
  ringUnit: { fontSize: 14, fontWeight: '600', color: '#999', marginTop: -2 },
  ringLabel: { fontSize: 13, color: '#999', marginTop: 2 },

  calorieInfo: { flex: 1, gap: 20 },
  calorieInfoRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  calorieInfoIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ECFDF5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  calorieInfoIconWrapBurn: {
    backgroundColor: '#FFF7ED',
  },
  calorieInfoVal: { fontSize: 15, fontWeight: '700', color: '#1A1A2E' },
  calorieInfoLabel: { fontSize: 13, color: '#999', marginTop: 1 },

  macroRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
    paddingTop: 16, borderTopWidth: 1, borderTopColor: '#F2F2F2',
  },
  macroItem: { alignItems: 'center' },
  macroDivider: { width: 1, height: 30, backgroundColor: '#F0F0F0' },
  macroLabel: { fontSize: 13, fontWeight: '500', color: '#999', marginBottom: 4 },
  macroValue: { fontSize: 16, fontWeight: '700', color: '#1A1A2E' },
  macroTarget: { fontSize: 14, fontWeight: '500', color: '#999' },

  sectionTitle: { fontSize: 20, fontWeight: '800', color: '#1A1A2E', paddingHorizontal: 24, marginBottom: 12 },

  whoWrap: { marginBottom: 18 },
  whoCardSlide: { width: WHO_CARD_W, paddingHorizontal: 20 },
  whoCard: {
    borderRadius: 14,
    height: WHO_CARD_H,
    width: '100%',
    paddingHorizontal: 0,
    paddingVertical: 0,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  whoCardImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  whoCardShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10,14,24,0.42)',
  },
  whoIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  whoTextCol: { flex: 1, minWidth: 0 },
  whoTitle: { fontSize: 18, fontWeight: '800', color: '#FFF' },
  whoSubtitle: { fontSize: 13, fontWeight: '500', color: 'rgba(255,255,255,0.92)', marginTop: 4, lineHeight: 18 },
  whoCta: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginLeft: 10,
  },
  whoCtaText: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  whoDots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 10 },
  whoDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: '#111827', marginHorizontal: 4 },
  whoDotEdge: { width: 5.5, height: 5.5, borderRadius: 2.75 },
  orderSection: { paddingHorizontal: 20, marginBottom: 18 },
  orderCard: {
    backgroundColor: '#DDEFD7',
    borderRadius: 24,
    overflow: 'hidden',
    minHeight: 158,
    position: 'relative',
  },
  orderCardContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    paddingRight: 120,
    zIndex: 1,
  },
  orderCardFoodImage: {
    position: 'absolute',
    right: 8,
    top: 16,
    width: 112,
    height: 112,
    zIndex: 2,
    transform: [{ rotate: '28deg' }],
  },
  orderCardTitle: { fontSize: 20, fontWeight: '800', color: '#14532D', marginBottom: 8 },
  orderCardCtaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  orderCardSubtitle: { fontSize: 16, fontWeight: '500', color: '#166534' },
  orderCardArrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginLeft: 8,
    backgroundColor: '#166534',
    justifyContent: 'center',
    alignItems: 'center',
  },
  orderCardBtnText: { fontSize: 24, fontWeight: '800', color: '#166534', marginTop: 2 },
  mealsWrap: { paddingHorizontal: 20, gap: 10, marginBottom: 20 },
  mealRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, gap: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.03, shadowRadius: 4, elevation: 1,
  },
  mealRowEaten: { backgroundColor: '#F0FFF4', borderWidth: 1, borderColor: '#D1FAE5' },
  mealImage: { width: 52, height: 52, borderRadius: 14, backgroundColor: '#F2F2F2' },
  mealEmoji: { fontSize: 28, width: 52, textAlign: 'center' },
  mealContent: { flex: 1 },
  mealTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mealLabel: { fontSize: 16, fontWeight: '600', color: '#1A1A2E' },
  mealName: { fontSize: 13, color: '#999', marginTop: 1 },
  mealCal: { fontSize: 14, fontWeight: '600', color: Colors.primary, marginTop: 2 },
  mealAddBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#F2F2F2', justifyContent: 'center', alignItems: 'center',
  },

  waterCard: {
    marginHorizontal: 20, backgroundColor: '#FFFFFF', borderRadius: 20,
    padding: 16, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.03, shadowRadius: 4, elevation: 1,
  },
  waterHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  waterTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  waterTitle: { fontSize: 15, fontWeight: '600', color: '#1A1A2E' },
  waterCount: { fontSize: 15, fontWeight: '700', color: '#3B82F6' },
  waterDrops: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  waterDropBtn: { padding: 4 },
  waterAddBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: '#EFF6FF', borderRadius: 12, paddingVertical: 10,
  },
  waterAddText: { fontSize: 14, fontWeight: '600', color: '#3B82F6' },
  floatingChatBtn: {
    position: 'absolute',
    right: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },

  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: {
    backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 24, paddingBottom: 40,
  },
  modalHandle: { width: 40, height: 4, backgroundColor: '#E0E0E0', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#1A1A2E', textAlign: 'center', marginBottom: 20 },
  modalInput: {
    height: 64, backgroundColor: '#F5F5F5', borderRadius: 16, borderWidth: 2, borderColor: '#E0E0E0',
    paddingHorizontal: 20, fontSize: 28, fontWeight: '600', color: '#1A1A2E', textAlign: 'center',
  },
  modalHint: { fontSize: 13, color: '#999', textAlign: 'center', marginTop: 8, marginBottom: 24 },
  modalBtns: { flexDirection: 'row', gap: 12 },
  modalCancelBtn: { flex: 1, backgroundColor: '#F5F5F5', borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
  modalCancelText: { fontSize: 16, fontWeight: '600', color: '#999' },
  modalSaveBtn: { flex: 1, backgroundColor: Colors.button, borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
  modalSaveText: { fontSize: 16, fontWeight: '700', color: '#FFF' },
});
