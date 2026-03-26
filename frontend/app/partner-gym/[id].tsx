import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
  FlatList,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Platform,
  Linking,
  Modal,
  StatusBar,
  Pressable,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, {
  FadeInDown,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import {
  FlatList as GHFlatList,
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import MapView from 'react-native-maps';
import { Colors, Radius, Spacing } from '../../src/utils/theme';
import { getPartnerGymById, PARTNER_AMENITY_CATALOG } from '../../src/data/partnerGyms';

const { width: SW, height: SH } = Dimensions.get('window');

export default function PartnerGymDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [lightboxVisible, setLightboxVisible] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  /** Hər açılışda FlatList düzgün slide ilə mount olsun (eyni indeksdə təkrar açılış da daxil) */
  const [lightboxSession, setLightboxSession] = useState(0);

  const gym = useMemo(() => (id ? getPartnerGymById(String(id)) : undefined), [id]);

  const onGalleryScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    const idx = Math.round(x / SW);
    setGalleryIndex(idx);
  }, []);

  const openLightbox = useCallback((index: number) => {
    setLightboxIndex(index);
    setLightboxSession(s => s + 1);
    setLightboxVisible(true);
  }, []);

  const closeLightbox = useCallback(() => {
    setLightboxVisible(false);
  }, []);

  const dismissLightboxFromGesture = useCallback(() => {
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    closeLightbox();
  }, [closeLightbox]);

  const lightboxDragY = useSharedValue(0);

  const lightboxPanGesture = useMemo(
    () =>
      Gesture.Pan()
        /** Üfüqi slayd üçün: əvvəl üfüqi hərəkət çoxdursa bu jest uğursuz olur */
        .failOffsetX([-24, 24])
        /** Şaquli dartma tez aktiv olsun — az dartma ilə çıxış */
        .activeOffsetY([-8, 8])
        .onUpdate(e => {
          'worklet';
          lightboxDragY.value = e.translationY;
        })
        .onEnd(e => {
          'worklet';
          const { translationY: ty, velocityY: vy } = e;
          /** Daha aşağı hədd — rahat bağlanma (qısa dartma və ya sürətli flick) */
          const dismiss = Math.abs(ty) > 56 || Math.abs(vy) > 420;
          if (dismiss) {
            lightboxDragY.value = 0;
            runOnJS(dismissLightboxFromGesture)();
          } else {
            /** Geri yay effekti yox — dərhal əvvəlki vəziyyət */
            lightboxDragY.value = 0;
          }
        }),
    [dismissLightboxFromGesture],
  );

  const lightboxDragStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: lightboxDragY.value }],
    /** Dartma ilə tez solğunlasın — çıxacağı hiss etmək asan olsun */
    opacity: 1 - Math.min(0.55, Math.abs(lightboxDragY.value) / (SH * 0.28)),
  }));

  const onLightboxScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    const idx = Math.round(x / SW);
    setLightboxIndex(Math.max(0, Math.min(idx, (gym?.gallery.length ?? 1) - 1)));
  }, [gym?.gallery.length]);

  useEffect(() => {
    lightboxDragY.value = 0;
    if (lightboxVisible) {
      StatusBar.setBarStyle('light-content');
    } else {
      StatusBar.setBarStyle('dark-content');
    }
  }, [lightboxVisible]);

  const callPhone = useCallback(() => {
    if (!gym?.phone) return;
    const n = gym.phone.replace(/\s/g, '');
    Linking.openURL(`tel:${n}`);
  }, [gym?.phone]);

  const openLocationInMaps = useCallback(() => {
    if (!gym) return;
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const { latitude: lat, longitude: lng } = gym;
    const label = encodeURIComponent(`${gym.city}, ${gym.address}`);
    const url =
      Platform.OS === 'ios'
        ? `http://maps.apple.com/?ll=${lat},${lng}&q=${label}`
        : `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    Linking.openURL(url).catch(() => {
      if (Platform.OS === 'android') {
        Linking.openURL(`geo:${lat},${lng}?q=${label}`);
      }
    });
  }, [gym]);

  if (!gym) {
    return (
      <SafeAreaView style={s.container}>
        <View style={s.header}>
          <TouchableOpacity style={s.back} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={Colors.text} />
          </TouchableOpacity>
          <Text style={s.headerTitle}>Zal</Text>
          <View style={{ width: 44 }} />
        </View>
        <View style={s.empty}>
          <Ionicons name="barbell-outline" size={48} color={Colors.textLight} />
          <Text style={s.emptyText}>Zal tapılmadı</Text>
          <TouchableOpacity style={s.emptyBtn} onPress={() => router.back()}>
            <Text style={s.emptyBtnText}>Geri</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <>
    <SafeAreaView style={s.container} edges={['top']}>
      <View style={s.header}>
        <TouchableOpacity
          style={s.back}
          onPress={() => {
            if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.back();
          }}
        >
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle} numberOfLines={1}>
          Tərəfdaş zal
        </Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scroll}
      >
        {/* Hero qalereya — tam enlik səhifə */}
        <Animated.View entering={FadeInDown.delay(80)} style={s.heroWrap}>
          <FlatList
            data={gym.gallery}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onGalleryScroll}
            keyExtractor={(uri, i) => `${i}-${uri}`}
            renderItem={({ item, index }) => (
              <Pressable onPress={() => openLightbox(index)}>
                <View style={{ width: SW }}>
                  <Image source={{ uri: item }} style={s.heroImg} resizeMode="cover" />
                </View>
              </Pressable>
            )}
            getItemLayout={(_, index) => ({
              length: SW,
              offset: SW * index,
              index,
            })}
          />
          {gym.gallery.length > 1 && (
            <View style={s.heroDots} pointerEvents="none">
              {gym.gallery.map((_, i) => (
                <View key={i} style={[s.heroDot, i === galleryIndex && s.heroDotActive]} />
              ))}
            </View>
          )}
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(100)} style={s.titleBlock}>
          <Text style={s.name}>{gym.name}</Text>
          <Text style={s.tagline}>{gym.tagline}</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(140)} style={s.infoCard}>
          <TouchableOpacity style={s.infoRow} onPress={callPhone} activeOpacity={0.85}>
            <View style={s.infoIcon}>
              <Ionicons name="call-outline" size={20} color={Colors.primary} />
            </View>
            <View style={s.infoBody}>
              <Text style={s.infoLabel}>Telefon</Text>
              <Text style={s.infoVal}>{gym.phone}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
          </TouchableOpacity>
          <View style={s.divider} />
          <View style={s.infoRowPlain}>
            <View style={s.infoIcon}>
              <Ionicons name="time-outline" size={20} color={Colors.textSecondary} />
            </View>
            <View style={s.infoBody}>
              <Text style={s.infoLabel}>İş saatları</Text>
              <Text style={s.infoVal}>{gym.hours}</Text>
            </View>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(155)} style={s.section}>
          <Text style={s.sectionTitle}>Ünvan</Text>
          <TouchableOpacity
            style={s.locationCard}
            onPress={openLocationInMaps}
            activeOpacity={0.92}
            accessibilityRole="button"
            accessibilityLabel="Ünvanı xəritədə aç"
          >
            <View style={s.locationMapClip}>
              <MapView
                key={`map-${gym.id}`}
                style={s.locationMap}
                pointerEvents="none"
                scrollEnabled={false}
                zoomEnabled={false}
                pitchEnabled={false}
                rotateEnabled={false}
                {...(Platform.OS === 'android' ? { toolbarEnabled: false } : {})}
                mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
                {...(Platform.OS === 'android'
                  ? { customMapStyle: ANDROID_MAP_STYLE }
                  : {})}
                showsPointsOfInterest={false}
                showsBuildings={false}
                showsTraffic={false}
                showsIndoors={false}
                loadingEnabled
                initialRegion={{
                  latitude: gym.latitude,
                  longitude: gym.longitude,
                  /** Daha geniş mənzərə — ətrafı təxmini görmək üçün (bir az “yuxarıdan”) */
                  latitudeDelta: 0.034,
                  longitudeDelta: 0.03,
                }}
              />
              <View style={s.locationPinBadge} pointerEvents="none">
                <View style={s.locationPinStack}>
                  <View style={s.locationPinLayer} pointerEvents="none">
                    <Ionicons name="location" size={38} color="#FFFFFF" />
                  </View>
                  <View style={s.locationPinLayer} pointerEvents="none">
                    <Ionicons name="location" size={30} color={Colors.primary} />
                  </View>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(180)} style={s.section}>
          <Text style={s.sectionTitle}>Haqqında</Text>
          <Text style={s.body}>{gym.description}</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(220)} style={s.section}>
          <Text style={s.sectionTitle}>İmkanlar</Text>
          <Text style={s.amenityHint}>
            Zalda olan imkanlar adi mətnlə; təsdiqlənməyənlər üstündən xəttlə göstərilir.
          </Text>
          <View style={s.amenityWrap}>
            {PARTNER_AMENITY_CATALOG.map(item => {
              const has = gym.amenityIds.includes(item.id);
              return (
                <View key={item.id} style={s.amenityChip}>
                  <View style={s.amenityIconWrap}>
                    <Ionicons name={item.icon} size={17} color={Colors.textLight} />
                  </View>
                  <Text
                    style={[s.amenityChipText, !has && s.amenityLabelStrikethrough]}
                    numberOfLines={2}
                  >
                    {item.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(260)} style={s.scheduleBtnWrap}>
          <TouchableOpacity
            style={s.scheduleBtn}
            onPress={() => router.push(`/partner-gym-schedule/${gym.id}` as any)}
            activeOpacity={0.92}
            accessibilityRole="button"
            accessibilityLabel="Məşq cədvəli"
          >
            <Ionicons name="calendar-outline" size={20} color={Colors.button} />
            <Text style={s.scheduleBtnText}>Cədvəl</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>

    <Modal
      visible={lightboxVisible}
      animationType="fade"
      transparent={false}
      {...(Platform.OS === 'ios' ? { presentationStyle: 'fullScreen' as const } : {})}
      onRequestClose={closeLightbox}
      statusBarTranslucent
    >
      <GestureHandlerRootView style={s.lightboxGestureRoot}>
        <GestureDetector gesture={lightboxPanGesture}>
          <Animated.View style={[s.lightboxRoot, lightboxDragStyle]}>
            <GHFlatList
              key={`lightbox-${lightboxSession}`}
              data={gym.gallery}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              initialScrollIndex={lightboxIndex}
              onMomentumScrollEnd={onLightboxScroll}
              keyExtractor={(uri, i) => `lb-${i}-${uri}`}
              getItemLayout={(_, index) => ({
                length: SW,
                offset: SW * index,
                index,
              })}
              renderItem={({ item }) => (
                <View style={{ width: SW, height: SH }}>
                  <Image source={{ uri: item }} style={s.lightboxImg} resizeMode="contain" />
                </View>
              )}
              style={s.lightboxList}
            />
          </Animated.View>
        </GestureDetector>
        <Pressable
          style={[s.lightboxClose, { top: insets.top + 8 }]}
          onPress={() => {
            if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            closeLightbox();
          }}
          accessibilityRole="button"
          accessibilityLabel="Bağla"
        >
          <Ionicons name="close" size={32} color="#FFFFFF" />
        </Pressable>
        <View style={[s.lightboxDots, { bottom: insets.bottom + 20 }]} pointerEvents="none">
          {gym.gallery.map((_, i) => (
            <View key={i} style={[s.lightboxDot, i === lightboxIndex && s.lightboxDotActive]} />
          ))}
        </View>
      </GestureHandlerRootView>
    </Modal>
    </>
  );
}

const HERO_H = 260;
/** Xəritə önizləmə hündürlüyü (bir az böyük, kompakt kart) */
const MAP_PREVIEW_H = 120;
/** Köhnə xxl (28) əvəzinə daha təmiz, müasir künclər */
const MAP_RADIUS = Radius.md;

/**
 * Google Maps (Android) — daha açıq, minimal görünüş
 * iOS üçün `mutedStandard` istifadə olunur
 */
const ANDROID_MAP_STYLE = [
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#dbeafe' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ lightness: 22 }] },
  { featureType: 'road', elementType: 'labels', stylers: [{ lightness: 25 }] },
  { featureType: 'landscape', stylers: [{ lightness: 12 }] },
];

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    backgroundColor: Colors.card,
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, flex: 1, textAlign: 'center' },
  scroll: { paddingBottom: 40 },
  heroWrap: { position: 'relative' },
  heroImg: {
    width: '100%',
    height: HERO_H,
    backgroundColor: Colors.borderLight,
  },
  heroDots: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  heroDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  heroDotActive: {
    width: 18,
    backgroundColor: Colors.primary,
  },
  lightboxGestureRoot: {
    flex: 1,
    backgroundColor: '#000',
  },
  lightboxRoot: {
    flex: 1,
    backgroundColor: '#000',
  },
  lightboxList: {
    flex: 1,
  },
  lightboxImg: {
    width: SW,
    height: SH,
    backgroundColor: '#000',
  },
  lightboxClose: {
    position: 'absolute',
    left: Spacing.lg,
    zIndex: 20,
    padding: 8,
  },
  lightboxDots: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    zIndex: 10,
  },
  lightboxDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  lightboxDotActive: {
    backgroundColor: Colors.primary,
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  titleBlock: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  name: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 15,
    color: Colors.textSecondary,
    marginTop: 6,
  },
  infoCard: {
    marginHorizontal: Spacing.xl,
    backgroundColor: Colors.card,
    borderRadius: MAP_RADIUS,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: Spacing.lg,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
  },
  infoRowPlain: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  infoBody: { flex: 1 },
  infoLabel: { fontSize: 12, fontWeight: '600', color: Colors.textLight, marginBottom: 2 },
  infoVal: { fontSize: 15, fontWeight: '600', color: Colors.text, lineHeight: 22 },
  divider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginLeft: 68,
  },
  locationCard: {
    borderRadius: MAP_RADIUS,
    backgroundColor: Colors.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15, 23, 42, 0.06)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  locationMapClip: {
    height: MAP_PREVIEW_H,
    borderRadius: MAP_RADIUS,
    overflow: 'hidden',
    backgroundColor: Colors.cardAlt,
  },
  locationMap: {
    width: '100%',
    height: MAP_PREVIEW_H,
  },
  locationPinBadge: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  locationPinStack: {
    width: 44,
    height: 44,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 6,
  },
  locationPinLayer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 8,
  },
  body: {
    fontSize: 15,
    lineHeight: 24,
    color: Colors.textSecondary,
  },
  amenityHint: {
    fontSize: 12,
    lineHeight: 18,
    color: Colors.textLight,
    marginBottom: Spacing.md,
  },
  amenityWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  amenityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexShrink: 1,
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: Colors.card,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  amenityIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.borderLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  amenityChipText: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  amenityLabelStrikethrough: {
    textDecorationLine: 'line-through',
    color: Colors.textMuted,
    fontWeight: '500',
  },
  scheduleBtnWrap: {
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  scheduleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primaryLight,
    paddingVertical: 16,
    borderRadius: MAP_RADIUS,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  scheduleBtnText: { fontSize: 16, fontWeight: '700', color: Colors.button },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  emptyText: { fontSize: 16, color: Colors.textSecondary, marginTop: 12 },
  emptyBtn: {
    marginTop: 20,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
  },
  emptyBtnText: { fontSize: 15, fontWeight: '700', color: Colors.button },
});
