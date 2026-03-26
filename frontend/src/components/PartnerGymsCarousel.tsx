import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  Dimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ListRenderItem,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  cancelAnimation,
  runOnJS,
} from 'react-native-reanimated';
import { Colors, Radius, Spacing } from '../utils/theme';
import { PARTNER_GYMS, type PartnerGym } from '../data/partnerGyms';

const AUTO_ADVANCE_MS = 10_000;
/** Aktiv nöqtə bu enə «çubuğa» keçir; dolma bu pill daxilində soldan sağa */
const ACTIVE_PILL_W = 28;
const ACTIVE_PILL_H = 6;

type Props = {
  data?: PartnerGym[];
};

export function PartnerGymsCarousel({ data = PARTNER_GYMS }: Props) {
  const router = useRouter();
  const { width: screenW } = Dimensions.get('window');
  const listRef = useRef<FlatList<PartnerGym>>(null);
  const indexRef = useRef(0);
  const [dotIndex, setDotIndex] = useState(0);

  const progress = useSharedValue(0);

  const advanceSlide = useCallback(() => {
    if (data.length <= 1) return;
    const next = (indexRef.current + 1) % data.length;
    indexRef.current = next;
    setDotIndex(next);
    listRef.current?.scrollToOffset({
      offset: next * screenW,
      animated: true,
    });
  }, [data.length, screenW]);

  const startProgressFill = useRef<() => void>(() => {});

  /** Timer bitəndə yalnız sürüş; dolmanı onMomentumScrollEnd yenidən başladır (ikiqat animasiya / runOnJS crash qarşısı) */
  const onAutoAdvanceComplete = useCallback(() => {
    advanceSlide();
  }, [advanceSlide]);

  startProgressFill.current = () => {
    if (data.length <= 1) return;
    cancelAnimation(progress);
    progress.value = 0;
    progress.value = withTiming(1, { duration: AUTO_ADVANCE_MS }, finished => {
      'worklet';
      if (finished) {
        runOnJS(onAutoAdvanceComplete)();
      }
    });
  };

  useEffect(() => {
    if (data.length <= 1) return;
    startProgressFill.current();
    return () => {
      cancelAnimation(progress);
    };
  }, [data.length]);

  const fillStyle = useAnimatedStyle(() => ({
    width: ACTIVE_PILL_W * progress.value,
  }));

  const onMomentumScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const x = e.nativeEvent.contentOffset.x;
      const idx = Math.round(x / screenW);
      const clamped = Math.max(0, Math.min(idx, data.length - 1));
      indexRef.current = clamped;
      setDotIndex(clamped);
      startProgressFill.current();
    },
    [data.length, screenW],
  );

  const onScrollBeginDrag = useCallback(() => {
    cancelAnimation(progress);
    progress.value = 0;
  }, []);

  const onPressCard = useCallback(
    (gym: PartnerGym) => {
      if (Platform.OS === 'ios') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      router.push(`/partner-gym/${gym.id}` as any);
    },
    [router],
  );

  const renderItem: ListRenderItem<PartnerGym> = useCallback(
    ({ item }) => (
      <View style={[styles.slide, { width: screenW }]}>
        <TouchableOpacity
          style={styles.cardOuter}
          activeOpacity={0.92}
          onPress={() => onPressCard(item)}
          accessibilityRole="button"
          accessibilityLabel={`${item.name}, ətraflı`}
        >
          <Image source={{ uri: item.coverImage }} style={styles.cover} resizeMode="cover" />
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.78)']}
            style={styles.gradient}
          />
          <View style={styles.cardContent}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Tərəfdaş</Text>
            </View>
            <Text style={styles.gymName} numberOfLines={2}>
              {item.name}
            </Text>
            <Text style={styles.tagline} numberOfLines={1}>
              {item.tagline}
            </Text>
            <View style={styles.locRow}>
              <Ionicons name="location-outline" size={14} color="rgba(255,255,255,0.9)" />
              <Text style={styles.locText} numberOfLines={1}>
                {item.city} · {item.address}
              </Text>
            </View>
            <View style={styles.ctaRow}>
              <Text style={styles.ctaText}>Ətraflı bax</Text>
              <Ionicons name="chevron-forward" size={18} color={Colors.primary} />
            </View>
          </View>
        </TouchableOpacity>
      </View>
    ),
    [onPressCard, screenW],
  );

  const keyExtractor = useCallback((item: PartnerGym) => item.id, []);

  const getItemLayout = useCallback(
    (_: ArrayLike<PartnerGym> | null | undefined, index: number) => ({
      length: screenW,
      offset: screenW * index,
      index,
    }),
    [screenW],
  );

  return (
    <View style={styles.wrap}>
      <FlatList
        ref={listRef}
        data={data}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        onScrollBeginDrag={onScrollBeginDrag}
        onMomentumScrollEnd={onMomentumScrollEnd}
        getItemLayout={getItemLayout}
        bounces={false}
        contentContainerStyle={styles.listContent}
      />
      {data.length > 1 && (
        <View style={styles.dots}>
          {data.map((_, i) =>
            i === dotIndex ? (
              <View key={i} style={styles.activePill}>
                <Animated.View style={[styles.activePillFill, fillStyle]} />
              </View>
            ) : (
              <View key={i} style={styles.dot} />
            ),
          )}
        </View>
      )}
    </View>
  );
}

const CARD_H = 220;

const styles = StyleSheet.create({
  wrap: {
    marginBottom: Spacing.lg,
  },
  listContent: {},
  slide: {
    height: CARD_H,
    paddingHorizontal: Spacing.xl,
  },
  cardOuter: {
    flex: 1,
    borderRadius: Radius.xxl,
    overflow: 'hidden',
    backgroundColor: Colors.borderLight,
  },
  cover: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: CARD_H * 0.7,
  },
  cardContent: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: Spacing.lg,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    marginBottom: 8,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.button,
    letterSpacing: 0.3,
  },
  gymName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFF',
    marginBottom: 4,
  },
  tagline: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.88)',
    marginBottom: 8,
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 10,
  },
  locText: {
    flex: 1,
    fontSize: 12,
    color: 'rgba(255,255,255,0.88)',
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ctaText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.md,
    paddingHorizontal: Spacing.xl,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.border,
  },
  activePill: {
    width: ACTIVE_PILL_W,
    height: ACTIVE_PILL_H,
    borderRadius: ACTIVE_PILL_H / 2,
    backgroundColor: Colors.borderLight,
    overflow: 'hidden',
  },
  activePillFill: {
    height: '100%',
    borderRadius: ACTIVE_PILL_H / 2,
    backgroundColor: Colors.primary,
  },
});
