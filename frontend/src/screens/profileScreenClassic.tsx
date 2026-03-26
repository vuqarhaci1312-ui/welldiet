/**
 * Profil ekranının əvvəlki (siyahı + karusel) versiyası.
 * Geri qaytarmaq: bu faylın məzmununu app/profile.tsx-ə kopyalayın
 * və ya: git checkout <commit> -- app/profile.tsx
 */
import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, TextInput, Platform, Image, RefreshControl, Dimensions } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, { FadeInDown, FadeInUp, useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Colors, Spacing, Radius, Shadows } from '../utils/theme';
import { api, clearToken } from '../utils/api';

const { width: SW } = Dimensions.get('window');
const STATS_CARD_W = SW - Spacing.xl * 2;
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);
const PROFILE_AVATAR_KEY = 'profile_avatar_uri';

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

export default function ProfileScreenClassic() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [measureModal, setMeasureModal] = useState(false);
  const [bel, setBel] = useState('');
  const [sine, setSine] = useState('');
  const [kalca, setKalca] = useState('');

  const loadData = useCallback(async () => {
    try { const p = await api.getProfile(); setProfile(p); } catch {}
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

  const onb = profile?.onboarding || {};
  const startWeight = Number(profile?.start_weight) || 0;
  const currentWeight = Number(profile?.current_weight) || startWeight;
  const goalWeight = Number(profile?.goal_weight) || startWeight;
  const weightDiff = Math.abs(startWeight - currentWeight);
  const remainToGoal = Math.abs(currentWeight - goalWeight);
  const inbodyScore = Number(profile?.inbody_score || onb?.inbody_score || 78);

  return (
    <SafeAreaView style={st.container}>
      <Modal visible={measureModal} transparent animationType="slide">
        <View style={st.modalOverlay}>
          <Animated.View entering={FadeInUp.springify()} style={st.modalContent}>
            <View style={st.modalHandle} />
            <View style={st.modalHeader}>
              <Text style={st.modalTitle}>Bədən ölçüləri</Text>
              <TouchableOpacity style={st.modalIconBtn} onPress={() => setMeasureModal(false)}>
                <Ionicons name="close" size={22} color={profileIcon.fg} />
              </TouchableOpacity>
            </View>
            <View style={st.inputGroup}>
              <Text style={st.inputLabel}>Bel (sm)</Text>
              <TextInput style={st.inputField} value={bel} onChangeText={setBel} keyboardType="decimal-pad" placeholder="82" placeholderTextColor={Colors.textMuted} />
            </View>
            <View style={st.inputGroup}>
              <Text style={st.inputLabel}>Sinə (sm)</Text>
              <TextInput style={st.inputField} value={sine} onChangeText={setSine} keyboardType="decimal-pad" placeholder="96" placeholderTextColor={Colors.textMuted} />
            </View>
            <View style={st.inputGroup}>
              <Text style={st.inputLabel}>Kalça (sm)</Text>
              <TextInput style={st.inputField} value={kalca} onChangeText={setKalca} keyboardType="decimal-pad" placeholder="100" placeholderTextColor={Colors.textMuted} />
            </View>
            <TouchableOpacity style={st.saveBtn} onPress={() => {
              setMeasureModal(false);
              if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert('Uğurlu', 'Ölçüləriniz qeyd olundu');
            }}>
              <Text style={st.saveBtnText}>Qeyd et</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        contentContainerStyle={st.scrollContent}
      >
        <View style={st.header}>
          <TouchableOpacity style={st.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={profileIcon.fg} />
          </TouchableOpacity>
          <Image source={require('../../assets/images/logo.png')} style={st.headerLogo} resizeMode="contain" />
          <View style={st.rightSpacer} />
        </View>

        <Animated.View entering={FadeInDown.delay(100).springify()} style={st.profileCard}>
          <View style={st.avatarWrap}>
            <View style={st.avatar}>
              {avatarUri || profile?.avatar ? (
                <Image source={{ uri: String(avatarUri || profile?.avatar) }} style={st.avatarImage} />
              ) : (
                <Ionicons name="person" size={36} color={profileIcon.fg} />
              )}
            </View>
            <TouchableOpacity style={st.avatarEditBtn} onPress={handlePickAvatar}>
              <Ionicons name="camera" size={14} color={profileIcon.fg} />
            </TouchableOpacity>
          </View>
          <Text style={st.name}>{profile?.name || 'İstifadəçi'}</Text>
          <Text style={st.email}>{profile?.email || ''}</Text>
        </Animated.View>

        <View style={st.sectionHeader}>
          <Text style={st.sectionTitle}>Hesab</Text>
        </View>
        <View style={st.menuSection}>
          <MenuItem icon="call-outline" title={profile?.phone || '+994 55 688 24 79'} showChevron={false} onPress={() => Alert.alert('Telefon', profile?.phone || '+994 55 688 24 79')} />
          <MenuItem icon="mail-outline" title={profile?.email || 'user@welldiet.az'} showChevron={false} onPress={() => Alert.alert('Mail', profile?.email || 'user@welldiet.az')} />
          <MenuItem icon="person-outline" title="Şəxsi məlumatlar" onPress={() => router.push('/profile-details')} />
          <MenuItem icon="location-outline" title="Ünvanlarım" onPress={() => router.push('/addresses')} />
        </View>

        <View style={st.sectionHeader}>
          <Text style={st.sectionTitle}>Statistikalarım</Text>
        </View>
        <ScrollView horizontal pagingEnabled snapToInterval={STATS_CARD_W} decelerationRate="fast" showsHorizontalScrollIndicator={false} contentContainerStyle={st.statsCarouselRow}>
          <View style={st.statsSlide}>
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
          <View style={st.statsSlide}>
            <View style={st.statsSlideHead}>
              <Text style={st.statsSlideTitle}>InBody Score</Text>
              <TouchableOpacity onPress={() => router.push({ pathname: '/my-stats', params: { metric: 'inbody', inbodyScore: String(inbodyScore) } })}>
                <Text style={st.statsDetailLink}>Ətraflı</Text>
              </TouchableOpacity>
            </View>
            <Text style={st.statsSlideValue}>{inbodyScore}</Text>
            <Text style={st.statsSlideMeta}>Bədən kompozisiya göstəricisi</Text>
            <Text style={st.statsSlideMeta}>Göstəricinin dinamikasını izləyə bilərsiniz</Text>
          </View>
        </ScrollView>

        <View style={st.sectionHeader}>
          <Text style={st.sectionTitle}>Ümumi</Text>
        </View>
        <View style={st.menuSection}>
          <MenuItem icon="settings-outline" title="Tənzimləmələr" onPress={() => Alert.alert('Tənzimləmələr', 'Tezliklə əlavə ediləcək.')} />
          <MenuItem icon="headset-outline" title="Dəstək" onPress={() => Alert.alert('Dəstək', 'E-poçt: support@welldiet.az\nTelefon: +994 50 123 45 67')} />
          <MenuItem icon="help-circle-outline" title="FAQ" onPress={() => Alert.alert('FAQ', 'Tez-tez verilən suallar bölməsi tezliklə əlavə ediləcək.')} />
          <MenuItem icon="document-text-outline" title="Sənədlər" onPress={() => Alert.alert('Sənədlər', 'Müqavilə və hüquqi sənədlər tezliklə əlavə ediləcək.')} />
        </View>

        <TouchableOpacity style={st.logoutBtn} onPress={handleLogout}>
          <View style={st.logoutIconWrap}>
            <Ionicons name="log-out-outline" size={20} color={Colors.error} />
          </View>
          <Text style={st.logoutText}>Hesabdan çıxış</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingBottom: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.xl, paddingTop: 8, marginBottom: 16 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: profileIcon.bg, justifyContent: 'center', alignItems: 'center' },
  headerLogo: { width: 36, height: 36 },
  rightSpacer: { width: 40, height: 40 },
  profileCard: { alignItems: 'center', paddingVertical: 20 },
  avatarWrap: { position: 'relative', marginBottom: 12 },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: profileIcon.bg, justifyContent: 'center', alignItems: 'center' },
  avatarImage: { width: 88, height: 88, borderRadius: 44 },
  avatarEditBtn: { position: 'absolute', bottom: 0, right: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: profileIcon.bg, justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: Colors.background },
  name: { fontSize: 24, fontWeight: '700', color: Colors.text },
  email: { fontSize: 14, color: Colors.textSecondary, marginTop: 4 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.xl, marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  statsCarouselRow: { paddingHorizontal: Spacing.xl, marginBottom: 20 },
  statsSlide: { width: STATS_CARD_W, backgroundColor: Colors.card, borderRadius: Radius.xxl, padding: 18, marginRight: 10, ...Shadows.sm },
  statsSlideHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  statsSlideTitle: { fontSize: 15, fontWeight: '700', color: Colors.text },
  statsDetailLink: { fontSize: 13, color: Colors.primary, fontWeight: '700' },
  statsSlideValue: { fontSize: 34, fontWeight: '800', color: Colors.button, marginBottom: 6 },
  statsSlideMeta: { fontSize: 13, color: Colors.textSecondary, marginBottom: 2 },
  menuSection: { marginHorizontal: Spacing.xl, backgroundColor: Colors.card, borderRadius: Radius.xxl, overflow: 'hidden', marginBottom: 20, ...Shadows.sm },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  menuIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: profileIcon.bg, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  menuContent: { flex: 1 },
  menuTitle: { fontSize: 15, fontWeight: '600', color: Colors.text },
  menuDesc: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  logoutIconWrap: { width: 40, height: 40, borderRadius: 12, backgroundColor: profileIcon.bg, justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  logoutBtn: { marginHorizontal: Spacing.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FEF2F2', borderRadius: Radius.xl, paddingVertical: 14, paddingHorizontal: 16 },
  logoutText: { fontSize: 16, fontWeight: '600', color: Colors.error },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: Colors.card, borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl, padding: 24, paddingBottom: 40 },
  modalHandle: { width: 40, height: 4, backgroundColor: Colors.border, borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalIconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: profileIcon.bg, justifyContent: 'center', alignItems: 'center' },
  modalTitle: { fontSize: 20, fontWeight: '700', color: Colors.text },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: Colors.text, marginBottom: 8 },
  inputField: { height: 52, backgroundColor: Colors.background, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 16, fontSize: 16, color: Colors.text },
  saveBtn: { backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  saveBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
});
