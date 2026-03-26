import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Image,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Pressable,
  Dimensions,
  Platform,
  Animated as RNAnimated,
  ScrollView,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

const { width: W, height: WH } = Dimensions.get('window');

const STORY_BOTTOM_GAP = Math.min(Math.round(WH * 0.012), 12);

/** Hər story seqmenti üçün tam ekran fon (Unsplash) */
const STORY_DISCOVER_IMAGE_URIS = [
  'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=1200&q=85&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=1200&q=85&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1200&q=85&auto=format&fit=crop',
] as const;

/** Reytinq story: 1–6 seqment; 3 və 5-ci köhnə URL-lər işləyirdi, 1·2·4·6 üçün etibarlı şəkillər */
const STORY_RATING_IMAGE_URIS = [
  'https://images.unsplash.com/photo-1552664730-d307ca884978?w=1200&q=85&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1600880292089-90a7e086ee0c?w=1200&q=85&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&q=85&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=1200&q=85&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200&q=85&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1200&q=85&auto=format&fit=crop',
] as const;

function storySegmentImageUri(variant: StoryVariant, segment: number): string {
  if (variant === 'discover') {
    const i = Math.max(0, Math.min(segment, STORY_DISCOVER_IMAGE_URIS.length - 1));
    return STORY_DISCOVER_IMAGE_URIS[i];
  }
  const j = Math.max(0, Math.min(segment, STORY_RATING_IMAGE_URIS.length - 1));
  return STORY_RATING_IMAGE_URIS[j];
}

export type StoryVariant = 'discover' | 'rating';

type Props = {
  visible: boolean;
  variant: StoryVariant;
  onClose: () => void;
};

const SEGMENT_MS = 5000;

const SEGMENT_COUNT: Record<StoryVariant, number> = {
  discover: 3,
  rating: 6,
};

type CarouselKey = { key: StoryVariant };

function getProgressBarMetrics(segmentCount: number) {
  if (segmentCount <= 2) {
    return { trackHeight: 3.5, gap: 5, borderRadius: 2 };
  }
  if (segmentCount <= 3) {
    return { trackHeight: 3, gap: 4, borderRadius: 2 };
  }
  if (segmentCount <= 5) {
    return { trackHeight: 2.5, gap: 3, borderRadius: 1.5 };
  }
  return { trackHeight: 2, gap: 2, borderRadius: 1 };
}

type Playback = 'live' | 'frozenDiscoverEnd' | 'frozenRatingStart';

type StoryLayerProps = {
  segmentImageUri: string;
  topReserved: number;
  bottomReserved: number;
  insetsBottomPad: number;
  horizontalPad: number;
  playback: Playback;
  segmentIndexLive: number;
  fillWidth: RNAnimated.AnimatedInterpolation<number>;
  trackW: number;
  trackHeight: number;
  segmentGap: number;
  progressBarRadius: number;
  segmentCount: number;
  onClosePress: () => void;
  onTapLeft: () => void;
  onTapRight: () => void;
  tapDisabled: boolean;
};

function StoryLayer({
  segmentImageUri,
  topReserved,
  bottomReserved,
  insetsBottomPad,
  horizontalPad,
  playback,
  segmentIndexLive,
  fillWidth,
  trackW,
  trackHeight,
  segmentGap,
  progressBarRadius,
  segmentCount,
  onClosePress,
  onTapLeft,
  onTapRight,
  tapDisabled,
}: StoryLayerProps) {
  const imageTopOffset = topReserved;
  const fullBleedImageHeight = Math.max(0, WH - imageTopOffset - bottomReserved);
  const showImage = Boolean(segmentImageUri);

  const renderBarFill = (i: number) => {
    if (playback === 'frozenDiscoverEnd') {
      return <View style={[styles.progressFillWhite, { width: '100%', borderRadius: progressBarRadius }]} />;
    }
    if (playback === 'frozenRatingStart') {
      return i === 0 ? (
        <View style={[styles.progressFillWhite, { width: '0%', borderRadius: progressBarRadius }]} />
      ) : null;
    }
    /* live */
    return (
      <>
        {i < segmentIndexLive ? (
          <View style={[styles.progressFillWhite, { width: '100%', borderRadius: progressBarRadius }]} />
        ) : null}
        {i === segmentIndexLive ? (
          <RNAnimated.View style={[styles.progressFillWhite, { width: fillWidth, borderRadius: progressBarRadius }]} />
        ) : null}
      </>
    );
  };

  return (
    <View style={styles.layerRoot} collapsable={false}>
      <View style={styles.faceInner}>
        <View style={styles.blackFill} />
        {showImage ? (
          <Image
            source={{ uri: segmentImageUri }}
            style={[styles.storyFullBleedImage, { width: W, height: fullBleedImageHeight, top: imageTopOffset }]}
            resizeMode="cover"
            accessibilityRole="image"
            accessibilityLabel="Story"
            accessibilityIgnoresInvertColors
          />
        ) : null}
      </View>

      <View style={[styles.layerChrome, { paddingTop: topReserved, paddingBottom: insetsBottomPad }]} pointerEvents="box-none">
        <View style={[styles.progressRow, { paddingHorizontal: horizontalPad, gap: segmentGap }]} pointerEvents="none">
          {Array.from({ length: segmentCount }, (_, i) => (
            <View
              key={i}
              style={[
                styles.progressTrack,
                {
                  width: trackW,
                  height: trackHeight,
                  borderRadius: progressBarRadius,
                },
              ]}
            >
              {renderBarFill(i)}
            </View>
          ))}
        </View>

        <View style={[styles.topRow, { paddingHorizontal: horizontalPad }]} pointerEvents="box-none">
          <View style={{ flex: 1 }} pointerEvents="none" />
          <TouchableOpacity style={styles.closeBtn} onPress={onClosePress} hitSlop={12} accessibilityLabel="Bağla">
            <Ionicons name="close" size={26} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.contentColumn} pointerEvents="none">
          <View style={{ flex: 1 }} />
          <View style={{ height: bottomReserved, width: '100%' }} />
        </View>
      </View>

      <View style={styles.tapZonesInner} pointerEvents="box-none">
        <Pressable
          style={styles.tapZoneLeft}
          onPress={onTapLeft}
          accessibilityRole="button"
          accessibilityLabel="Əvvəlki slayd"
          disabled={tapDisabled}
        />
        <Pressable
          style={styles.tapZoneRight}
          onPress={onTapRight}
          accessibilityRole="button"
          accessibilityLabel="Növbəti slayd"
          disabled={tapDisabled}
        />
      </View>
    </View>
  );
}

export function AchievementStoryModal({ visible, variant, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const progressAnim = useRef(new RNAnimated.Value(0)).current;
  const storyScrollRef = useRef<ScrollView>(null);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [segDiscover, setSegDiscover] = useState(0);
  const [segRating, setSegRating] = useState(0);
  const [storySession, setStorySession] = useState(0);
  const carouselIndexRef = useRef(0);
  const initialVariantRef = useRef<StoryVariant>(variant);

  const topReserved = insets.top + 4;
  const bottomReserved = STORY_BOTTOM_GAP + insets.bottom;
  const insetsBottomPad = insets.bottom + 8;

  const horizontalPad = 20;

  const carouselData = useMemo<CarouselKey[]>(() => {
    if (variant === 'discover') return [{ key: 'discover' }, { key: 'rating' }];
    return [{ key: 'rating' }];
  }, [variant]);

  const entryIsDiscover = variant === 'discover';

  useEffect(() => {
    carouselIndexRef.current = carouselIndex;
  }, [carouselIndex]);

  useEffect(() => {
    if (!visible) {
      progressAnim.setValue(0);
      setCarouselIndex(0);
      setSegDiscover(0);
      setSegRating(0);
    }
  }, [visible, progressAnim]);

  useLayoutEffect(() => {
    if (!visible) return;
    initialVariantRef.current = variant;
    carouselIndexRef.current = 0;
    setCarouselIndex(0);
    setSegDiscover(0);
    setSegRating(0);
    progressAnim.setValue(0);
    setStorySession(s => s + 1);
    requestAnimationFrame(() => {
      storyScrollRef.current?.scrollTo({ x: 0, y: 0, animated: false });
    });
  }, [visible, variant, progressAnim]);

  const goToRatingSlide = useCallback(() => {
    if (!entryIsDiscover) return;
    storyScrollRef.current?.scrollTo({ x: W, y: 0, animated: true });
    carouselIndexRef.current = 1;
    setCarouselIndex(1);
    setStorySession(s => s + 1);
  }, [entryIsDiscover]);

  useEffect(() => {
    if (!visible) return;

    progressAnim.setValue(0);
    const anim = RNAnimated.timing(progressAnim, {
      toValue: 1,
      duration: SEGMENT_MS,
      useNativeDriver: false,
    });

    anim.start(({ finished }) => {
      if (!finished) return;

      if (initialVariantRef.current === 'rating') {
        setSegRating(sr => {
          if (sr < SEGMENT_COUNT.rating - 1) return sr + 1;
          onClose();
          return sr;
        });
        return;
      }

      if (carouselIndexRef.current === 0) {
        setSegDiscover(sd => {
          if (sd < SEGMENT_COUNT.discover - 1) return sd + 1;
          goToRatingSlide();
          return sd;
        });
        return;
      }

      setSegRating(sr => {
        if (sr < SEGMENT_COUNT.rating - 1) return sr + 1;
        onClose();
        return sr;
      });
    });

    return () => anim.stop();
  }, [visible, carouselIndex, segDiscover, segRating, storySession, progressAnim, onClose, goToRatingSlide]);

  const handleClose = useCallback(() => {
    if (Platform.OS === 'ios') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onClose();
  }, [onClose]);

  const bumpSession = useCallback(() => {
    setStorySession(s => s + 1);
  }, []);

  const goPrev = useCallback(() => {
    if (!visible) return;
    if (Platform.OS === 'ios') Haptics.selectionAsync();
    if (entryIsDiscover && carouselIndex === 1 && segRating === 0) {
      storyScrollRef.current?.scrollTo({ x: 0, y: 0, animated: true });
      carouselIndexRef.current = 0;
      setCarouselIndex(0);
      bumpSession();
      return;
    }
    if (carouselIndex === 0 && segDiscover > 0) {
      setSegDiscover(s => s - 1);
      bumpSession();
      return;
    }
    if (carouselIndex === 1 && segRating > 0) {
      setSegRating(s => s - 1);
      bumpSession();
    }
  }, [visible, entryIsDiscover, carouselIndex, segDiscover, segRating, bumpSession]);

  const goNext = useCallback(() => {
    if (!visible) return;
    if (Platform.OS === 'ios') Haptics.selectionAsync();
    if (entryIsDiscover && carouselIndex === 0) {
      if (segDiscover < SEGMENT_COUNT.discover - 1) {
        setSegDiscover(s => s + 1);
        bumpSession();
        return;
      }
      goToRatingSlide();
      return;
    }
    if (segRating < SEGMENT_COUNT.rating - 1) {
      setSegRating(s => s + 1);
      bumpSession();
      return;
    }
    onClose();
  }, [visible, entryIsDiscover, carouselIndex, segDiscover, segRating, goToRatingSlide, bumpSession, onClose]);

  const onStoryScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const x = e.nativeEvent.contentOffset.x;
      const idx = Math.min(carouselData.length - 1, Math.max(0, Math.round(x / W)));
      if (idx === carouselIndexRef.current) return;
      carouselIndexRef.current = idx;
      setCarouselIndex(idx);
      bumpSession();
    },
    [carouselData.length, bumpSession],
  );

  const renderStoryPage = useCallback(
    (item: CarouselKey, index: number) => {
      const faceVariant = item.key;
      const isActive = index === carouselIndex;
      let playback: Playback;
      if (faceVariant === 'discover') {
        playback = isActive ? 'live' : 'frozenDiscoverEnd';
      } else {
        playback = isActive ? 'live' : 'frozenRatingStart';
      }
      const seg = faceVariant === 'discover' ? segDiscover : segRating;
      const sc = SEGMENT_COUNT[faceVariant];
      const m = getProgressBarMetrics(sc);
      const tw = (W - horizontalPad * 2 - m.gap * (sc - 1)) / sc;
      const fillForSlide = progressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, tw],
      });

      return (
        <View key={item.key} style={styles.storyPage}>
        <StoryLayer
          segmentImageUri={storySegmentImageUri(faceVariant, seg)}
          topReserved={topReserved}
            bottomReserved={bottomReserved}
            insetsBottomPad={insetsBottomPad}
            horizontalPad={horizontalPad}
            playback={playback}
            segmentIndexLive={seg}
            fillWidth={fillForSlide}
            trackW={tw}
            trackHeight={m.trackHeight}
            segmentGap={m.gap}
            progressBarRadius={m.borderRadius}
            segmentCount={sc}
            onClosePress={handleClose}
            onTapLeft={goPrev}
            onTapRight={goNext}
            tapDisabled={false}
          />
        </View>
      );
    },
    [
      carouselIndex,
      segDiscover,
      segRating,
      topReserved,
      bottomReserved,
      insetsBottomPad,
      horizontalPad,
      progressAnim,
      handleClose,
      goPrev,
      goNext,
    ],
  );

  return (
    <Modal visible={visible} animationType="fade" presentationStyle="fullScreen" onRequestClose={handleClose}>
      <StatusBar style="light" />
      <GestureHandlerRootView style={styles.flexOne}>
        <View style={styles.modalRoot}>
          <ScrollView
            ref={storyScrollRef}
            style={styles.storyScroll}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            scrollEnabled={carouselData.length > 1}
            decelerationRate="fast"
            onMomentumScrollEnd={onStoryScrollEnd}
            contentContainerStyle={[styles.storyScrollContent, { width: W * carouselData.length }]}
          >
            {carouselData.map((item, index) => renderStoryPage(item, index))}
          </ScrollView>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  modalRoot: {
    flex: 1,
    backgroundColor: '#000000',
  },
  storyScroll: {
    flex: 1,
  },
  storyScrollContent: {
    flexDirection: 'row',
  },
  storyPage: {
    width: W,
    minHeight: WH,
  },
  layerRoot: {
    flex: 1,
    width: W,
    minHeight: WH,
    backgroundColor: '#000000',
  },
  faceInner: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
  },
  layerChrome: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
  },
  tapZonesInner: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    zIndex: 3,
  },
  blackFill: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
  },
  tapZoneLeft: {
    flex: 1,
  },
  tapZoneRight: {
    flex: 1,
  },
  contentColumn: {
    flex: 1,
    justifyContent: 'space-between',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressTrack: {
    backgroundColor: 'rgba(255,255,255,0.28)',
    overflow: 'hidden',
  },
  progressFillWhite: {
    height: '100%',
    backgroundColor: '#FFFFFF',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.14)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  storyFullBleedImage: {
    position: 'absolute',
    left: 0,
    zIndex: 0,
  },
});
