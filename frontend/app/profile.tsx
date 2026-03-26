import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  Image,
  RefreshControl,
  Dimensions,
  Share,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, { FadeInDown, useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Colors, Spacing, Radius, Shadows } from '../src/utils/theme';
import { api, clearToken } from '../src/utils/api';
import { HelpChatBottomSheet } from '../src/components/HelpChatBottomSheet';

/** Əvvəlki siyahı dizaynı: frontend/src/screens/profileScreenClassic.tsx */

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);
const PROFILE_AVATAR_KEY = 'profile_avatar_uri';
const SW = Dimensions.get('window').width;

/** Profil hero: brend lime gradient + tünd göy mətn/ikon (oxunaqlıq) */
const profileIcon = { bg: '#F3F4F6', fg: '#4A4A4A' } as const;

function MenuItem({ icon, title, desc, onPress, rightElement, showChevron = true }: any) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedTouchable
      style={[st.menuItem, animStyle]}
      onPressIn={() => { scale.value = withSpring(0.98); }}
      onPressOut={() => { scale.value = withSpring(1); }}
      onPress={() => {
        if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.();
      }}
      activeOpacity={1}
    >
      <View style={st.menuIcon}>
        <Ionicons name={icon} size={20} color={profileIcon.fg} />
      </View>
      <View style={st.menuContent}>
        <Text style={st.menuTitle}>{title}</Text>
        {desc && <Text style={st.menuDesc}>{desc}</Text>}
      </View>
      {rightElement || (showChevron ? <Ionicons name="chevron-forward" size={18} color={profileIcon.fg} /> : null)}
    </AnimatedTouchable>
  );
}

function initialsFromName(name: string): string {
  const p = name.trim().split(/\s+/).filter(Boolean);
  if (!p.length) return '?';
  if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
  return (p[0][0] + p[p.length - 1][0]).toUpperCase();
}

type ProfileTab = 'general' | 'stats';

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<any>(null);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<ProfileTab>('general');
  const [helpChatSheetVisible, setHelpChatSheetVisible] = useState(false);
  const loadData = useCallback(async () => {
    try {
      const p = await api.getProfile();
      setProfile(p);
    } catch {}
    try {
      const savedAvatar = await AsyncStorage.getItem(PROFILE_AVATAR_KEY);
      setAvatarUri(savedAvatar || null);
    } catch {}
  }, []);

  useEffect(() => { loadData(); }, []);
  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  async function onRefresh() {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }

  async function handleLogout() {
    Alert.alert('Çıxış', 'Hesabınızdan çıxmaq istəyirsiniz?', [
      { text: 'Ləğv et', style: 'cancel' },
      { text: 'Çıxış', style: 'destructive', onPress: async () => {
        if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        await clearToken();
        router.replace('/onboarding?skipVideo=1');
      }},
    ]);
  }

  async function handlePickAvatar() {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('İcazə lazımdır', 'Qalereyadan şəkil seçmək üçün icazə verin.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (result.canceled || !result.assets?.length) return;
      const uri = result.assets[0].uri;
      setAvatarUri(uri);
      await AsyncStorage.setItem(PROFILE_AVATAR_KEY, uri);
      try { await api.updateProfile({ avatar: uri }); } catch {}
      if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert('Xəta', 'Şəkil seçilmədi. Zəhmət olmasa yenidən yoxlayın.');
    }
  }

  async function onShareProfile() {
    try {
      await Share.share({
        message: 'WellDiet — fərdi qidalanma və izləmə. https://welldiet.az',
      });
    } catch {}
  }

  const displayName = profile?.name || 'İstifadəçi';
  const firstName = (() => {
    const n = profile?.name?.trim();
    if (!n) return 'Dost';
    return n.split(/\s+/)[0] || 'Dost';
  })();
  const email = profile?.email || '';
  const onb = profile?.onboarding || {};
  const startWeight = Number(profile?.start_weight) || 0;
  const currentWeight = Number(profile?.current_weight) || startWeight;
  const goalWeight = Number(profile?.goal_weight) || startWeight;
  const weightDiff = Math.abs(startWeight - currentWeight);
  const remainToGoal = Math.abs(currentWeight - goalWeight);
  const inbodyScore = Number(profile?.inbody_score || onb?.inbody_score || 78);

  const hasImage = Boolean(avatarUri || profile?.avatar);

  return (
    <View style={st.container}>
      <HelpChatBottomSheet
        visible={helpChatSheetVisible}
        onClose={() => setHelpChatSheetVisible(false)}
        firstName={firstName}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.button} />}
        contentContainerStyle={[st.scrollContent, { paddingBottom: Math.max(insets.bottom, 12) + 24 }]}
      >
        <LinearGradient
          colors={Colors.gradientPrimary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[st.hero, { paddingTop: insets.top + 10 }]}
        >
          <View style={st.heroTopRow}>
            <TouchableOpacity
              style={st.heroIconBtn}
              onPress={() => router.back()}
              hitSlop={12}
            >
              <Ionicons name="chevron-back" size={24} color={Colors.button} />
            </TouchableOpacity>
            <View style={st.heroTopRight}>
              <TouchableOpacity
                style={st.heroIconBtn}
                onPress={() => router.push('/profile-details')}
                hitSlop={8}
              >
                <Ionicons name="create-outline" size={22} color={Colors.button} />
              </TouchableOpacity>
              <TouchableOpacity
                style={st.heroIconBtn}
                onPress={() => router.push('/settings')}
                hitSlop={8}
              >
                <Ionicons name="settings-outline" size={22} color={Colors.button} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={st.avatarBlock}>
            <View style={st.avatarRing}>
              <View style={st.avatar}>
                {hasImage ? (
                  <Image source={{ uri: String(avatarUri || profile?.avatar) }} style={st.avatarImage} />
                ) : (
                  <Text style={st.avatarInitials}>{initialsFromName(displayName)}</Text>
                )}
              </View>
              <TouchableOpacity style={st.avatarPlus} onPress={handlePickAvatar} activeOpacity={0.85}>
                <Ionicons name="add" size={18} color="#FFF" />
              </TouchableOpacity>
            </View>
          </View>

          <Text style={st.heroName}>{displayName}</Text>
          <View style={st.heroLevelRow}>
            <Ionicons name="star" size={14} color={Colors.button} />
            <Text style={st.heroLevelText}>Abunəlik yoxdur</Text>
          </View>
        </LinearGradient>

        <View style={st.sheet}>
          <View style={st.actionRow}>
            <TouchableOpacity
              style={st.addFriendsBtn}
              onPress={() => Alert.alert('Paylaş', 'Dostunla paylaşma tezliklə əlavə ediləcək.')}
            >
              <Text style={st.addFriendsBtnText}>Dostunla paylaş</Text>
            </TouchableOpacity>
            <TouchableOpacity style={st.shareCircle} onPress={onShareProfile}>
              <Ionicons name="share-outline" size={20} color={Colors.button} />
            </TouchableOpacity>
          </View>

          <View style={st.tabs}>
            <TouchableOpacity style={st.tabBtn} onPress={() => setTab('general')} activeOpacity={0.9}>
              <Text style={[st.tabLabel, tab === 'general' && st.tabLabelActive]}>Ümumi</Text>
              {tab === 'general' && <View style={st.tabUnderline} />}
            </TouchableOpacity>
            <TouchableOpacity style={st.tabBtn} onPress={() => setTab('stats')} activeOpacity={0.9}>
              <Text style={[st.tabLabel, tab === 'stats' && st.tabLabelActive]}>Statistikalar</Text>
              {tab === 'stats' && <View style={st.tabUnderline} />}
            </TouchableOpacity>
          </View>

          {tab === 'general' ? (
            <Animated.View entering={FadeInDown.duration(280)} style={st.tabPanel}>
              <View style={st.sectionHeader}>
                <Text style={st.sectionTitle}>Hesab</Text>
              </View>
              <View style={st.menuSection}>
                <MenuItem
                  icon="call-outline"
                  title={profile?.phone || '+994 55 688 24 79'}
                  showChevron={false}
                  onPress={() => Alert.alert('Telefon', profile?.phone || '+994 55 688 24 79')}
                />
                <MenuItem
                  icon="mail-outline"
                  title={email || 'user@welldiet.az'}
                  showChevron={false}
                  onPress={() => Alert.alert('Mail', email || 'user@welldiet.az')}
                />
                <MenuItem icon="person-outline" title="Şəxsi məlumatlar" onPress={() => router.push('/profile-details')} />
                <MenuItem icon="location-outline" title="Ünvanlarım" onPress={() => router.push('/addresses')} />
              </View>

              <TouchableOpacity
                style={st.supportRow}
                onPress={() => {
                  if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setHelpChatSheetVisible(true);
                }}
                activeOpacity={0.75}
              >
                <View style={st.supportIconBg}>
                  <Ionicons name="chatbubbles-outline" size={22} color={Colors.button} />
                </View>
                <Text style={st.supportLabel}>Dəstək</Text>
                <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
              </TouchableOpacity>
            </Animated.View>
          ) : (
            <Animated.View entering={FadeInDown.duration(280)} style={st.tabPanel}>
              <View style={st.statsTabHeader}>
                <Text style={st.statsTabTitle}>Statistikalarım</Text>
                <Text style={st.statsTabSub}>Sürüşdürərək kartlar arası keçid</Text>
              </View>
              <ScrollView
                horizontal
                pagingEnabled
                snapToInterval={SW - Spacing.xl * 2}
                decelerationRate="fast"
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={st.statsCarouselRow}
              >
                <View style={[st.statsSlide, { width: SW - Spacing.xl * 2 }]}>
                  <View style={st.statsSlideHead}>
                    <Text style={st.statsSlideTitle}>Kilo nəzarəti</Text>
                    <TouchableOpacity onPress={() => router.push({ pathname: '/my-stats', params: { metric: 'weight', currentWeight: String(currentWeight), startWeight: String(startWeight), goalWeight: String(goalWeight) } })}>
                      <Text style={st.statsDetailLink}>Ətraflı</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={st.statsSlideValue}>{currentWeight.toFixed(1)} kq</Text>
                  <Text style={st.statsSlideMeta}>Başlanğıcdan: {weightDiff.toFixed(1)} kq fərq</Text>
                  <Text style={st.statsSlideMeta}>Hədəfə qalan: {remainToGoal.toFixed(1)} kq</Text>
                </View>
                <View style={[st.statsSlide, { width: SW - Spacing.xl * 2 }]}>
                  <View style={st.statsSlideHead}>
                    <Text style={st.statsSlideTitle}>InBody Score</Text>
                    <TouchableOpacity onPress={() => router.push({ pathname: '/my-stats', params: { metric: 'inbody', inbodyScore: String(inbodyScore) } })}>
                      <Text style={st.statsDetailLink}>Ətraflı</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={st.statsSlideValue}>{inbodyScore}</Text>
                  <Text style={st.statsSlideMeta}>Bədən kompozisiya göstəricisi</Text>
                </View>
              </ScrollView>
            </Animated.View>
          )}

          <TouchableOpacity style={st.logoutBtn} onPress={handleLogout} activeOpacity={0.88}>
            <Ionicons name="log-out-outline" size={22} color="#DC2626" style={st.logoutIcon} />
            <Text style={st.logoutText}>Hesabdan çıxış</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4F8' },
  scrollContent: { paddingBottom: 0 },
  hero: {
    paddingBottom: 40,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    marginBottom: 8,
  },
  heroIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(26, 43, 59, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroTopRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatarBlock: { alignItems: 'center', marginTop: 4, marginBottom: 14 },
  heroName: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.button,
    textAlign: 'center',
    paddingHorizontal: Spacing.lg,
  },
  heroLevelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 8,
    marginBottom: 4,
  },
  heroLevelText: { fontSize: 13, color: 'rgba(26, 43, 59, 0.78)', fontWeight: '600' },
  avatarRing: { position: 'relative' },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.purple,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#FFF',
    ...Shadows.md,
  },
  avatarImage: { width: 100, height: 100, borderRadius: 50 },
  avatarInitials: { fontSize: 36, fontWeight: '800', color: '#FFF' },
  avatarPlus: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.button,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFF',
  },
  sheet: {
    backgroundColor: 'transparent',
    paddingHorizontal: Spacing.xl,
    paddingTop: 12,
  },
  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 18 },
  addFriendsBtn: {
    flex: 1,
    maxWidth: 280,
    paddingVertical: 12,
    borderRadius: Radius.pill,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
  },
  addFriendsBtnText: { fontSize: 15, fontWeight: '700', color: Colors.button },
  shareCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.card,
  },
  supportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: Radius.xl,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.sm,
  },
  supportIconBg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(197, 232, 77, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  supportLabel: { flex: 1, fontSize: 16, fontWeight: '600', color: Colors.text },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: Colors.border, marginBottom: 16 },
  tabBtn: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  tabLabel: { fontSize: 15, fontWeight: '600', color: Colors.textLight },
  tabLabelActive: { color: Colors.button, fontWeight: '700' },
  tabUnderline: {
    position: 'absolute',
    bottom: 0,
    height: 3,
    width: 48,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
  tabPanel: { marginBottom: 8 },
  menuSection: { backgroundColor: Colors.card, borderRadius: Radius.xxl, overflow: 'hidden', marginBottom: 16, ...Shadows.sm },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: profileIcon.bg,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  menuContent: { flex: 1 },
  menuTitle: { fontSize: 15, fontWeight: '600', color: Colors.text },
  menuDesc: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  statsTabHeader: { marginBottom: 12, paddingHorizontal: 2 },
  statsTabTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  statsTabSub: { fontSize: 13, color: Colors.textSecondary, marginTop: 4 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, marginTop: 8 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  statsCarouselRow: { paddingBottom: 8, marginBottom: 12 },
  statsSlide: {
    backgroundColor: Colors.card,
    borderRadius: Radius.xxl,
    padding: 18,
    marginRight: 10,
    ...Shadows.sm,
  },
  statsSlideHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  statsSlideTitle: { fontSize: 15, fontWeight: '700', color: Colors.text },
  statsDetailLink: { fontSize: 13, color: Colors.primary, fontWeight: '700' },
  statsSlideValue: { fontSize: 32, fontWeight: '800', color: Colors.button, marginBottom: 6 },
  statsSlideMeta: { fontSize: 13, color: Colors.textSecondary, marginBottom: 2 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.card,
    borderRadius: Radius.xxl,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.22)',
    ...Shadows.sm,
  },
  logoutIcon: { marginTop: 1 },
  logoutText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#DC2626',
    letterSpacing: -0.2,
  },
});
