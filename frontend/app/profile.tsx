import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, TextInput, Switch, Platform, Image, RefreshControl, Dimensions, Share } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn, FadeInDown, FadeInUp, useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Colors, Spacing, Radius, Shadows } from '../src/utils/theme';
import { api, clearToken } from '../src/utils/api';

const { width: SW } = Dimensions.get('window');
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

// Progress Ring Component
function ProgressRing({ size, strokeWidth, progress, colors }: { size: number; strokeWidth: number; progress: number; colors: string[] }) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(progress, 1) * circ);
  return (
    <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
      <Defs>
        <LinearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor={colors[0]} />
          <Stop offset="100%" stopColor={colors[1]} />
        </LinearGradient>
      </Defs>
      <Circle cx={size/2} cy={size/2} r={r} stroke={Colors.borderLight} strokeWidth={strokeWidth} fill="none" />
      <Circle cx={size/2} cy={size/2} r={r} stroke="url(#ringGrad)" strokeWidth={strokeWidth} fill="none" strokeDasharray={`${circ}`} strokeDashoffset={offset} strokeLinecap="round" />
    </Svg>
  );
}

// Achievement Badge Component
function AchievementBadge({ icon, title, desc, color, earned, delay }: any) {
  return (
    <Animated.View entering={FadeInUp.delay(delay).springify()} style={[st.achievementCard, !earned && st.achievementLocked]}>
      <View style={[st.achievementIcon, { backgroundColor: earned ? color + '20' : Colors.borderLight }]}>
        <Ionicons name={icon} size={24} color={earned ? color : Colors.textLight} />
      </View>
      <Text style={[st.achievementTitle, !earned && st.achievementTitleLocked]}>{title}</Text>
      <Text style={st.achievementDesc}>{desc}</Text>
      {earned && <View style={[st.achievementCheck, { backgroundColor: color }]}><Ionicons name="checkmark" size={10} color="#FFF" /></View>}
    </Animated.View>
  );
}

// Stat Card Component  
function StatCard({ icon, value, label, color, delay }: any) {
  return (
    <Animated.View entering={FadeInUp.delay(delay).springify()} style={st.statCard}>
      <View style={[st.statIcon, { backgroundColor: color + '15' }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text style={st.statValue}>{value}</Text>
      <Text style={st.statLabel}>{label}</Text>
    </Animated.View>
  );
}

// Menu Item Component
function MenuItem({ icon, title, desc, onPress, rightElement, color = Colors.text }: any) {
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
      <View style={[st.menuIcon, { backgroundColor: color + '15' }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <View style={st.menuContent}>
        <Text style={st.menuTitle}>{title}</Text>
        {desc && <Text style={st.menuDesc}>{desc}</Text>}
      </View>
      {rightElement || <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />}
    </AnimatedTouchable>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [measureModal, setMeasureModal] = useState(false);
  const [goalModal, setGoalModal] = useState(false);
  const [bel, setBel] = useState('');
  const [sine, setSine] = useState('');
  const [kalca, setKalca] = useState('');
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [darkMode, setDarkMode] = useState(false);

  const loadData = useCallback(async () => {
    try { const p = await api.getProfile(); setProfile(p); } catch {}
  }, []);

  useEffect(() => { loadData(); }, []);
  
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
        router.replace('/onboarding'); 
      }},
    ]);
  }

  async function handleShare() {
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await Share.share({
        message: `WellDiet ilə sağlam həyat tərzinə başladım! Referans kodum: WELL${(profile?.name || 'USER').toUpperCase().slice(0, 4)}\n\nSən də yüklə: welldiet.az`,
      });
    } catch {}
  }

  const onb = profile?.onboarding || {};
  const startWeight = profile?.start_weight || 0;
  const currentWeight = profile?.current_weight || startWeight;
  const goalWeight = profile?.goal_weight || startWeight;
  const weightLost = Math.abs(startWeight - currentWeight);
  const totalToLose = Math.abs(startWeight - goalWeight);
  const progress = totalToLose > 0 ? Math.min(100, Math.round((weightLost / totalToLose) * 100)) : 0;

  // Achievements
  const achievements = [
    { icon: 'flame', title: '7 Gün Seriya', desc: 'Ardıcıl 7 gün', color: '#F59E0B', earned: true },
    { icon: 'water', title: 'Su Ustası', desc: 'Hədəfə 30 dəfə', color: '#3B82F6', earned: true },
    { icon: 'scale-outline', title: 'İlk 5 kq', desc: '5 kq itirildi', color: '#10B981', earned: weightLost >= 5 },
    { icon: 'trophy', title: 'Ayın Qəhrəmanı', desc: 'Top 10%-də', color: '#8B5CF6', earned: false },
  ];

  // Stats
  const stats = [
    { icon: 'calendar', value: '47', label: 'Gün', color: Colors.primary },
    { icon: 'restaurant', value: '132', label: 'Yemək', color: Colors.success },
    { icon: 'fitness', value: '28', label: 'Məşq', color: Colors.purple },
    { icon: 'chatbubble', value: '15', label: 'Chat', color: Colors.water },
  ];

  return (
    <SafeAreaView style={st.container}>
      {/* Body Measurements Modal */}
      <Modal visible={measureModal} transparent animationType="slide">
        <View style={st.modalOverlay}>
          <Animated.View entering={FadeInUp.springify()} style={st.modalContent}>
            <View style={st.modalHandle} />
            <View style={st.modalHeader}>
              <Text style={st.modalTitle}>Bədən ölçüləri</Text>
              <TouchableOpacity onPress={() => setMeasureModal(false)}>
                <Ionicons name="close-circle" size={28} color={Colors.textLight} />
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
        {/* Header */}
        <View style={st.header}>
          <TouchableOpacity style={st.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={Colors.text} />
          </TouchableOpacity>
          <Image source={require('../assets/images/logo.png')} style={st.headerLogo} resizeMode="contain" />
          <TouchableOpacity style={st.settingsBtn}>
            <Ionicons name="settings-outline" size={22} color={Colors.text} />
          </TouchableOpacity>
        </View>

        {/* Profile Card */}
        <Animated.View entering={FadeInDown.delay(100).springify()} style={st.profileCard}>
          <View style={st.avatarWrap}>
            <View style={st.avatar}>
              <Ionicons name="person" size={36} color={Colors.button} />
            </View>
            <TouchableOpacity style={st.avatarEditBtn}>
              <Ionicons name="camera" size={14} color="#FFF" />
            </TouchableOpacity>
          </View>
          <Text style={st.name}>{profile?.name || 'İstifadəçi'}</Text>
          <Text style={st.email}>{profile?.email || ''}</Text>
          <View style={st.badgeRow}>
            <View style={st.premiumBadge}>
              <Ionicons name="star" size={14} color="#FFF" />
              <Text style={st.premiumText}>Premium</Text>
            </View>
            <View style={st.streakBadge}>
              <Ionicons name="flame" size={14} color={Colors.warning} />
              <Text style={st.streakText}>47 gün</Text>
            </View>
          </View>
        </Animated.View>

        {/* Weight Progress */}
        <Animated.View entering={FadeInUp.delay(200).springify()} style={st.progressCard}>
          <View style={st.progressHeader}>
            <Text style={st.progressTitle}>Çəki hədəfi</Text>
            <TouchableOpacity>
              <Text style={st.progressLink}>Ətraflı →</Text>
            </TouchableOpacity>
          </View>
          <View style={st.progressBody}>
            <View style={st.progressRingWrap}>
              <ProgressRing size={100} strokeWidth={10} progress={progress / 100} colors={['#C5E84D', '#10B981']} />
              <View style={st.progressCenter}>
                <Text style={st.progressPercent}>{progress}%</Text>
              </View>
            </View>
            <View style={st.progressStats}>
              <View style={st.progressStat}>
                <Text style={st.progressStatLabel}>Başlanğıc</Text>
                <Text style={st.progressStatVal}>{startWeight} kq</Text>
              </View>
              <View style={st.progressStatDivider} />
              <View style={st.progressStat}>
                <Text style={st.progressStatLabel}>Cari</Text>
                <Text style={[st.progressStatVal, { color: Colors.success }]}>{currentWeight} kq</Text>
              </View>
              <View style={st.progressStatDivider} />
              <View style={st.progressStat}>
                <Text style={st.progressStatLabel}>Hədəf</Text>
                <Text style={[st.progressStatVal, { color: Colors.primary }]}>{goalWeight} kq</Text>
              </View>
            </View>
          </View>
          {weightLost > 0 && (
            <View style={st.progressFooter}>
              <Ionicons name="trending-down" size={18} color={Colors.success} />
              <Text style={st.progressFooterText}>
                <Text style={st.progressFooterBold}>{weightLost.toFixed(1)} kq</Text> itirildi!
              </Text>
            </View>
          )}
        </Animated.View>

        {/* Stats Grid */}
        <View style={st.statsGrid}>
          {stats.map((stat, i) => (
            <StatCard key={i} {...stat} delay={300 + i * 80} />
          ))}
        </View>

        {/* Achievements */}
        <View style={st.sectionHeader}>
          <Text style={st.sectionTitle}>Nailiyyətlər</Text>
          <TouchableOpacity>
            <Text style={st.sectionLink}>Hamısı ({achievements.filter(a => a.earned).length}/{achievements.length})</Text>
          </TouchableOpacity>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.achievementsRow}>
          {achievements.map((ach, i) => (
            <AchievementBadge key={i} {...ach} delay={400 + i * 100} />
          ))}
        </ScrollView>

        {/* Body Stats */}
        <Animated.View entering={FadeInUp.delay(500).springify()} style={st.bodyStatsCard}>
          <View style={st.bodyStatsHeader}>
            <Text style={st.bodyStatsTitle}>Bədən göstəriciləri</Text>
          </View>
          <View style={st.bodyStatsGrid}>
            <View style={st.bodyStat}>
              <Text style={st.bodyStatVal}>{onb.bmi || '24.2'}</Text>
              <Text style={st.bodyStatLabel}>BMİ</Text>
              <View style={[st.bodyStatBadge, { backgroundColor: Colors.successLight }]}>
                <Text style={[st.bodyStatBadgeText, { color: Colors.success }]}>Normal</Text>
              </View>
            </View>
            <View style={st.bodyStat}>
              <Text style={st.bodyStatVal}>{onb.bmr || '1680'}</Text>
              <Text style={st.bodyStatLabel}>BMR (kkal)</Text>
            </View>
            <View style={st.bodyStat}>
              <Text style={st.bodyStatVal}>{onb.tdee || '2100'}</Text>
              <Text style={st.bodyStatLabel}>TDEE (kkal)</Text>
            </View>
          </View>
        </Animated.View>

        {/* Menu Section */}
        <View style={st.menuSection}>
          <MenuItem 
            icon="body-outline" 
            title="Bədən ölçüləri" 
            desc="Bel, sinə, kalça" 
            color={Colors.purple}
            onPress={() => setMeasureModal(true)} 
          />
          <MenuItem 
            icon="card-outline" 
            title="Abunəlik" 
            desc="Premium — 149 AZN/ay" 
            color={Colors.warning}
            onPress={() => Alert.alert('Abunəlik', 'Premium üzvsünüz. Yenilənmə: 1 may 2025')} 
          />
          <MenuItem 
            icon="notifications-outline" 
            title="Bildirişlər" 
            color={Colors.coral}
            rightElement={<Switch value={notifEnabled} onValueChange={setNotifEnabled} trackColor={{ true: Colors.primary }} />}
          />
          <MenuItem 
            icon="share-social-outline" 
            title="Dostlara tövsiyə et" 
            desc="Pulsuz günlər qazanın" 
            color={Colors.water}
            onPress={handleShare} 
          />
          <MenuItem 
            icon="help-circle-outline" 
            title="Dəstək" 
            desc="7/24 yardım" 
            color={Colors.success}
            onPress={() => Alert.alert('Dəstək', 'E-poçt: support@welldiet.az\nTelefon: +994 50 123 45 67')} 
          />
          <MenuItem 
            icon="information-circle-outline" 
            title="Haqqında" 
            desc="WellDiet v1.0.0" 
            color={Colors.textSecondary}
            onPress={() => Alert.alert('WellDiet', 'Versiya 1.0.0\n\n© 2025 WellDiet. Bütün hüquqlar qorunur.')} 
          />
        </View>

        {/* Logout Button */}
        <TouchableOpacity style={st.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={Colors.error} />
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
  
  // Header
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.xl, paddingTop: 8, marginBottom: 16 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center' },
  headerLogo: { width: 36, height: 36 },
  settingsBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center' },
  
  // Profile Card
  profileCard: { alignItems: 'center', paddingVertical: 20 },
  avatarWrap: { position: 'relative', marginBottom: 12 },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: Colors.primaryLight, justifyContent: 'center', alignItems: 'center' },
  avatarEditBtn: { position: 'absolute', bottom: 0, right: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.button, justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: Colors.background },
  name: { fontSize: 24, fontWeight: '700', color: Colors.text },
  email: { fontSize: 14, color: Colors.textSecondary, marginTop: 4 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  premiumBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.button, borderRadius: Radius.pill, paddingVertical: 6, paddingHorizontal: 12 },
  premiumText: { fontSize: 13, fontWeight: '600', color: '#FFF' },
  streakBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.warningLight, borderRadius: Radius.pill, paddingVertical: 6, paddingHorizontal: 12 },
  streakText: { fontSize: 13, fontWeight: '600', color: Colors.warning },
  
  // Progress Card
  progressCard: { marginHorizontal: Spacing.xl, backgroundColor: Colors.card, borderRadius: Radius.xxl, padding: 20, marginBottom: 16, ...Shadows.sm },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  progressTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  progressLink: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  progressBody: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  progressRingWrap: { position: 'relative', width: 100, height: 100 },
  progressCenter: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  progressPercent: { fontSize: 24, fontWeight: '700', color: Colors.text },
  progressStats: { flex: 1, flexDirection: 'row', justifyContent: 'space-between' },
  progressStat: { alignItems: 'center' },
  progressStatLabel: { fontSize: 12, color: Colors.textSecondary, marginBottom: 4 },
  progressStatVal: { fontSize: 18, fontWeight: '700', color: Colors.text },
  progressStatDivider: { width: 1, height: 40, backgroundColor: Colors.borderLight },
  progressFooter: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 16, backgroundColor: Colors.successLight, borderRadius: Radius.lg, padding: 12 },
  progressFooterText: { fontSize: 14, color: Colors.text },
  progressFooterBold: { fontWeight: '700', color: Colors.success },
  
  // Stats Grid
  statsGrid: { flexDirection: 'row', paddingHorizontal: Spacing.xl, gap: 10, marginBottom: 20 },
  statCard: { flex: 1, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 14, alignItems: 'center', ...Shadows.xs },
  statIcon: { width: 36, height: 36, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  statValue: { fontSize: 20, fontWeight: '700', color: Colors.text },
  statLabel: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  
  // Section
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.xl, marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  sectionLink: { fontSize: 13, fontWeight: '600', color: Colors.primary },
  
  // Achievements
  achievementsRow: { paddingHorizontal: Spacing.xl, gap: 12, marginBottom: 20 },
  achievementCard: { width: 100, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 14, alignItems: 'center', position: 'relative', ...Shadows.xs },
  achievementLocked: { opacity: 0.5 },
  achievementIcon: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  achievementTitle: { fontSize: 12, fontWeight: '600', color: Colors.text, textAlign: 'center' },
  achievementTitleLocked: { color: Colors.textSecondary },
  achievementDesc: { fontSize: 10, color: Colors.textSecondary, textAlign: 'center', marginTop: 2 },
  achievementCheck: { position: 'absolute', top: 8, right: 8, width: 18, height: 18, borderRadius: 9, justifyContent: 'center', alignItems: 'center' },
  
  // Body Stats Card
  bodyStatsCard: { marginHorizontal: Spacing.xl, backgroundColor: Colors.card, borderRadius: Radius.xxl, padding: 20, marginBottom: 20, ...Shadows.sm },
  bodyStatsHeader: { marginBottom: 16 },
  bodyStatsTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  bodyStatsGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  bodyStat: { alignItems: 'center', flex: 1 },
  bodyStatVal: { fontSize: 24, fontWeight: '700', color: Colors.text },
  bodyStatLabel: { fontSize: 12, color: Colors.textSecondary, marginTop: 4 },
  bodyStatBadge: { marginTop: 6, paddingVertical: 4, paddingHorizontal: 10, borderRadius: Radius.pill },
  bodyStatBadgeText: { fontSize: 11, fontWeight: '600' },
  
  // Menu Section
  menuSection: { marginHorizontal: Spacing.xl, backgroundColor: Colors.card, borderRadius: Radius.xxl, overflow: 'hidden', marginBottom: 20, ...Shadows.sm },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  menuIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  menuContent: { flex: 1 },
  menuTitle: { fontSize: 15, fontWeight: '600', color: Colors.text },
  menuDesc: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  
  // Logout
  logoutBtn: { marginHorizontal: Spacing.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#FEF2F2', borderRadius: Radius.xl, paddingVertical: 16 },
  logoutText: { fontSize: 16, fontWeight: '600', color: Colors.error },
  
  // Modal
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: Colors.card, borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl, padding: 24, paddingBottom: 40 },
  modalHandle: { width: 40, height: 4, backgroundColor: Colors.border, borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: Colors.text },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: Colors.text, marginBottom: 8 },
  inputField: { height: 52, backgroundColor: Colors.background, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 16, fontSize: 16, color: Colors.text },
  saveBtn: { backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  saveBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
});
