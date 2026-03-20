import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, Spacing, Radius } from '../src/utils/theme';
import { api, clearToken } from '../src/utils/api';

export default function ProfileScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => { api.getProfile().then(setProfile).catch(() => {}); }, []);

  async function handleLogout() {
    Alert.alert('Çıxış', 'Hesabınızdan çıxmaq istəyirsiniz?', [
      { text: 'Ləğv et', style: 'cancel' },
      { text: 'Çıxış', style: 'destructive', onPress: async () => {
        await clearToken();
        router.replace('/onboarding');
      }},
    ]);
  }

  const onb = profile?.onboarding || {};
  const bmi = onb.bmi || 0;
  const progress = profile?.start_weight && profile?.goal_weight ?
    Math.round(Math.abs(profile.start_weight - (profile.current_weight || profile.start_weight)) / Math.abs(profile.start_weight - profile.goal_weight) * 100) : 0;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <TouchableOpacity testID="close-btn" style={styles.closeBtn} onPress={() => router.back()}>
            <Ionicons name="close" size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Profil</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={40} color={Colors.button} />
          </View>
          <Text style={styles.name}>{profile?.name || 'İstifadəçi'}</Text>
          <Text style={styles.email}>{profile?.email || ''}</Text>
          <View style={styles.badgeRow}>
            <View style={styles.badge}><Text style={styles.badgeText}>Premium Üzv</Text></View>
            <Text style={styles.memberSince}>Mart 2024-dən bəri</Text>
          </View>
        </View>

        {/* Transformation progress */}
        <View style={styles.progressCard}>
          <Text style={styles.cardTitle}>Transformasiya yolculuğu</Text>
          <View style={styles.progressRow}>
            <Text style={styles.progressLabel}>Başlanğıc: {profile?.start_weight || '-'} kq</Text>
            <Text style={styles.progressLabel}>Cari: {profile?.current_weight || '-'} kq</Text>
            <Text style={styles.progressLabel}>Hədəf: {profile?.goal_weight || '-'} kq</Text>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${Math.min(progress, 100)}%` }]} />
          </View>
          <Text style={styles.progressPct}>{progress}% tamamlandı</Text>
        </View>

        {/* BMI Card */}
        <View style={styles.bmiCard}>
          <View style={styles.bmiRow}>
            <View>
              <Text style={styles.bmiLabel}>BMİ</Text>
              <Text style={styles.bmiValue}>{bmi}</Text>
            </View>
            <View>
              <Text style={styles.bmiLabel}>BMR</Text>
              <Text style={styles.bmiValue}>{onb.bmr || '-'} kkal</Text>
            </View>
            <View>
              <Text style={styles.bmiLabel}>TDEE</Text>
              <Text style={styles.bmiValue}>{onb.tdee || '-'} kkal</Text>
            </View>
          </View>
        </View>

        {/* Settings menu */}
        <View style={styles.menuSection}>
          {[
            { icon: 'body-outline', label: 'Bədən ölçüləri', desc: 'Bel, sinə, kalça ölçüləri' },
            { icon: 'card-outline', label: 'Abunəlik idarəetməsi', desc: 'Premium — 149 AZN/ay' },
            { icon: 'location-outline', label: 'Çatdırılma ünvanları', desc: 'Ev, İş' },
            { icon: 'notifications-outline', label: 'Bildiriş tənzimləmələri', desc: 'Kateqoriya üzrə idarə edin' },
            { icon: 'color-palette-outline', label: 'Tema', desc: 'Açıq / Tünd / Sistem' },
            { icon: 'language-outline', label: 'Dil', desc: 'Azərbaycan dili' },
            { icon: 'finger-print-outline', label: 'Biyometrik giriş', desc: 'Face ID / Touch ID' },
            { icon: 'people-outline', label: 'Referans proqramı', desc: '3 dost dəvət etdiniz' },
            { icon: 'shield-outline', label: 'Məxfilik', desc: 'Məlumat ixracı, hesab silmə' },
            { icon: 'information-circle-outline', label: 'Haqqında', desc: 'v1.0.0' },
          ].map((item, i) => (
            <TouchableOpacity testID={`menu-${i}`} key={i} style={styles.menuItem}>
              <View style={styles.menuIcon}>
                <Ionicons name={item.icon as any} size={22} color={Colors.text} />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <Text style={styles.menuDesc}>{item.desc}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity testID="logout-btn" style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={Colors.error} />
          <Text style={styles.logoutText}>Çıxış</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingTop: 8, marginBottom: 16 },
  closeBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  avatarSection: { alignItems: 'center', marginBottom: 24 },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  name: { fontSize: 22, fontWeight: 'bold', color: Colors.text },
  email: { fontSize: 14, color: Colors.textSecondary, marginTop: 4 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  badge: { backgroundColor: Colors.primary, borderRadius: Radius.pill, paddingVertical: 4, paddingHorizontal: 12 },
  badgeText: { fontSize: 12, fontWeight: '700', color: Colors.button },
  memberSince: { fontSize: 12, color: Colors.textSecondary },
  progressCard: { marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 20, marginBottom: 12 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: Colors.text, marginBottom: 12 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  progressLabel: { fontSize: 13, color: Colors.textSecondary },
  progressBarBg: { height: 8, backgroundColor: Colors.border, borderRadius: 4, marginBottom: 8 },
  progressBarFill: { height: 8, backgroundColor: Colors.primary, borderRadius: 4 },
  progressPct: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  bmiCard: { marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 20, marginBottom: 16 },
  bmiRow: { flexDirection: 'row', justifyContent: 'space-between' },
  bmiLabel: { fontSize: 13, color: Colors.textSecondary, marginBottom: 4 },
  bmiValue: { fontSize: 20, fontWeight: 'bold', color: Colors.text },
  menuSection: { marginHorizontal: Spacing.lg, marginBottom: 16 },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 14 },
  menuIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center' },
  menuContent: { flex: 1 },
  menuLabel: { fontSize: 15, fontWeight: '600', color: Colors.text },
  menuDesc: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: Spacing.lg, paddingVertical: 16, borderRadius: Radius.xl, backgroundColor: '#FEF2F2' },
  logoutText: { fontSize: 16, fontWeight: '600', color: Colors.error },
});
