import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, TextInput, Switch, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, Spacing, Radius } from '../src/utils/theme';
import { api, clearToken } from '../src/utils/api';

export default function ProfileScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [activeSection, setActiveSection] = useState<string|null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [bioAuth, setBioAuth] = useState(false);
  const [notifMeals, setNotifMeals] = useState(true);
  const [notifWater, setNotifWater] = useState(true);
  const [notifWorkout, setNotifWorkout] = useState(true);
  const [notifExpert, setNotifExpert] = useState(true);
  const [measureModal, setMeasureModal] = useState(false);
  const [bel, setBel] = useState('');
  const [sine, setSine] = useState('');
  const [kalca, setKalca] = useState('');

  useEffect(() => { api.getProfile().then(setProfile).catch(() => {}); }, []);

  async function handleLogout() {
    Alert.alert('Çıxış', 'Hesabınızdan çıxmaq istəyirsiniz?', [
      { text: 'Ləğv et', style: 'cancel' },
      { text: 'Çıxış', style: 'destructive', onPress: async () => { await clearToken(); router.replace('/onboarding'); } },
    ]);
  }

  const onb = profile?.onboarding || {};
  const progress = profile?.start_weight && profile?.goal_weight ? Math.min(100, Math.round(Math.abs(profile.start_weight - (profile.current_weight || profile.start_weight)) / Math.max(1, Math.abs(profile.start_weight - profile.goal_weight)) * 100)) : 0;

  return (
    <SafeAreaView style={st.container}>
      {/* Body Measurements Modal */}
      <Modal visible={measureModal} transparent animationType="slide">
        <View style={st.modalOverlay}>
          <View style={st.modalContent}>
            <View style={st.modalHeader}><Text style={st.modalTitle}>Bədən ölçüləri</Text><TouchableOpacity onPress={() => setMeasureModal(false)}><Ionicons name="close" size={24} color={Colors.text} /></TouchableOpacity></View>
            <View style={st.inputRow}><Text style={st.inputLabel}>Bel (sm)</Text><TextInput style={st.inputField} value={bel} onChangeText={setBel} keyboardType="decimal-pad" placeholder="82" placeholderTextColor={Colors.textLight} /></View>
            <View style={st.inputRow}><Text style={st.inputLabel}>Sinə (sm)</Text><TextInput style={st.inputField} value={sine} onChangeText={setSine} keyboardType="decimal-pad" placeholder="96" placeholderTextColor={Colors.textLight} /></View>
            <View style={st.inputRow}><Text style={st.inputLabel}>Kalça (sm)</Text><TextInput style={st.inputField} value={kalca} onChangeText={setKalca} keyboardType="decimal-pad" placeholder="100" placeholderTextColor={Colors.textLight} /></View>
            <TouchableOpacity style={st.saveBtn} onPress={() => { setMeasureModal(false); Alert.alert('Uğurlu', 'Ölçüləriniz qeyd olundu'); }}><Text style={st.saveBtnText}>Qeyd et</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={st.headerRow}>
          <TouchableOpacity testID="close-profile" style={st.closeBtn} onPress={() => router.back()}><Ionicons name="close" size={24} color={Colors.text} /></TouchableOpacity>
          <Text style={st.headerTitle}>Profil</Text>
          <View style={{width:40}} />
        </View>

        <View style={st.avatarSection}>
          <View style={st.avatar}><Ionicons name="person" size={40} color={Colors.button} /></View>
          <Text style={st.name}>{profile?.name || 'İstifadəçi'}</Text>
          <Text style={st.email}>{profile?.email || ''}</Text>
          <View style={st.badgeRow}><View style={st.badge}><Text style={st.badgeText}>Premium Üzv</Text></View></View>
        </View>

        <View style={st.progressCard}>
          <Text style={st.cardTitle}>Transformasiya yolculuğu</Text>
          <View style={st.progressRow}>
            <Text style={st.pLabel}>Başlanğıc: {profile?.start_weight||'-'} kq</Text>
            <Text style={st.pLabel}>Cari: {profile?.current_weight||'-'} kq</Text>
            <Text style={st.pLabel}>Hədəf: {profile?.goal_weight||'-'} kq</Text>
          </View>
          <View style={st.progressBarBg}><View style={[st.progressBarFill, { width: `${progress}%` }]} /></View>
          <Text style={st.progressPct}>{progress}% tamamlandı</Text>
        </View>

        <View style={st.bmiCard}>
          <View style={st.bmiRow}>
            <View><Text style={st.bmiLbl}>BMİ</Text><Text style={st.bmiVal}>{onb.bmi || '-'}</Text></View>
            <View><Text style={st.bmiLbl}>BMR</Text><Text style={st.bmiVal}>{onb.bmr || '-'}</Text></View>
            <View><Text style={st.bmiLbl}>TDEE</Text><Text style={st.bmiVal}>{onb.tdee || '-'}</Text></View>
          </View>
        </View>

        {/* Menu sections */}
        <View style={st.menuSection}>
          <TouchableOpacity testID="menu-body" style={st.menuItem} onPress={() => setMeasureModal(true)}>
            <View style={st.menuIcon}><Ionicons name="body-outline" size={22} color={Colors.text} /></View>
            <View style={st.menuContent}><Text style={st.menuLabel}>Bədən ölçüləri</Text><Text style={st.menuDesc}>Bel, sinə, kalça ölçüləri</Text></View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
          </TouchableOpacity>

          <TouchableOpacity testID="menu-subscription" style={st.menuItem} onPress={() => setActiveSection(activeSection === 'subscription' ? null : 'subscription')}>
            <View style={st.menuIcon}><Ionicons name="card-outline" size={22} color={Colors.text} /></View>
            <View style={st.menuContent}><Text style={st.menuLabel}>Abunəlik idarəetməsi</Text><Text style={st.menuDesc}>Premium — 149 AZN/ay</Text></View>
            <Ionicons name={activeSection === 'subscription' ? 'chevron-down' : 'chevron-forward'} size={18} color={Colors.textLight} />
          </TouchableOpacity>
          {activeSection === 'subscription' && (
            <View style={st.expandedSection}>
              <Text style={st.expandedText}>Cari plan: Premium</Text>
              <Text style={st.expandedText}>Yenilənmə: 1 may 2025</Text>
              <Text style={st.expandedText}>Daxildir: Gündəlik 3 öğün, fitness treneri, dietoloq, psixoloq</Text>
              <View style={st.expandedBtns}>
                <TouchableOpacity style={st.expandedBtn}><Text style={st.expandedBtnText}>Plana yükselt</Text></TouchableOpacity>
                <TouchableOpacity style={st.expandedBtnAlt}><Text style={st.expandedBtnAltText}>Ləğv et</Text></TouchableOpacity>
              </View>
            </View>
          )}

          <TouchableOpacity testID="menu-notif" style={st.menuItem} onPress={() => setActiveSection(activeSection === 'notif' ? null : 'notif')}>
            <View style={st.menuIcon}><Ionicons name="notifications-outline" size={22} color={Colors.text} /></View>
            <View style={st.menuContent}><Text style={st.menuLabel}>Bildiriş tənzimləmələri</Text><Text style={st.menuDesc}>Kateqoriya üzrə idarə edin</Text></View>
            <Ionicons name={activeSection === 'notif' ? 'chevron-down' : 'chevron-forward'} size={18} color={Colors.textLight} />
          </TouchableOpacity>
          {activeSection === 'notif' && (
            <View style={st.expandedSection}>
              <View style={st.switchRow}><Text style={st.switchLabel}>Yemək çatdırılması</Text><Switch value={notifMeals} onValueChange={setNotifMeals} trackColor={{ true: Colors.primary }} /></View>
              <View style={st.switchRow}><Text style={st.switchLabel}>Su xatırlatması</Text><Switch value={notifWater} onValueChange={setNotifWater} trackColor={{ true: Colors.primary }} /></View>
              <View style={st.switchRow}><Text style={st.switchLabel}>Məşq xatırlatması</Text><Switch value={notifWorkout} onValueChange={setNotifWorkout} trackColor={{ true: Colors.primary }} /></View>
              <View style={st.switchRow}><Text style={st.switchLabel}>Ekspert mesajları</Text><Switch value={notifExpert} onValueChange={setNotifExpert} trackColor={{ true: Colors.primary }} /></View>
            </View>
          )}

          <TouchableOpacity testID="menu-theme" style={st.menuItem} onPress={() => setActiveSection(activeSection === 'theme' ? null : 'theme')}>
            <View style={st.menuIcon}><Ionicons name="color-palette-outline" size={22} color={Colors.text} /></View>
            <View style={st.menuContent}><Text style={st.menuLabel}>Tema</Text><Text style={st.menuDesc}>{darkMode ? 'Tünd' : 'Açıq'}</Text></View>
            <Ionicons name={activeSection === 'theme' ? 'chevron-down' : 'chevron-forward'} size={18} color={Colors.textLight} />
          </TouchableOpacity>
          {activeSection === 'theme' && (
            <View style={st.expandedSection}>
              <View style={st.switchRow}><Text style={st.switchLabel}>Tünd rejim</Text><Switch value={darkMode} onValueChange={setDarkMode} trackColor={{ true: Colors.primary }} /></View>
            </View>
          )}

          <TouchableOpacity testID="menu-lang" style={st.menuItem} onPress={() => Alert.alert('Dil', 'Azərbaycan dili seçilmişdir')}>
            <View style={st.menuIcon}><Ionicons name="language-outline" size={22} color={Colors.text} /></View>
            <View style={st.menuContent}><Text style={st.menuLabel}>Dil</Text><Text style={st.menuDesc}>Azərbaycan dili</Text></View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
          </TouchableOpacity>

          <TouchableOpacity testID="menu-bio" style={st.menuItem} onPress={() => setActiveSection(activeSection === 'bio' ? null : 'bio')}>
            <View style={st.menuIcon}><Ionicons name="finger-print-outline" size={22} color={Colors.text} /></View>
            <View style={st.menuContent}><Text style={st.menuLabel}>Biyometrik giriş</Text><Text style={st.menuDesc}>{bioAuth ? 'Aktiv' : 'Deaktiv'}</Text></View>
            <Ionicons name={activeSection === 'bio' ? 'chevron-down' : 'chevron-forward'} size={18} color={Colors.textLight} />
          </TouchableOpacity>
          {activeSection === 'bio' && (
            <View style={st.expandedSection}>
              <View style={st.switchRow}><Text style={st.switchLabel}>Face ID / Touch ID</Text><Switch value={bioAuth} onValueChange={setBioAuth} trackColor={{ true: Colors.primary }} /></View>
            </View>
          )}

          <TouchableOpacity testID="menu-referral" style={st.menuItem} onPress={() => Alert.alert('Referans kodu', `VELL${(profile?.name || 'USER').toUpperCase()}\n\nPaylaşın və pulsuz çatdırılma günləri qazanın!`)}>
            <View style={st.menuIcon}><Ionicons name="people-outline" size={22} color={Colors.text} /></View>
            <View style={st.menuContent}><Text style={st.menuLabel}>Referans proqramı</Text><Text style={st.menuDesc}>Kodunuzu paylaşın</Text></View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
          </TouchableOpacity>

          <TouchableOpacity testID="menu-privacy" style={st.menuItem} onPress={() => Alert.alert('Məxfilik', 'Məlumatlarınız təhlükəsiz saxlanılır.\n\nHesab silmək üçün dəstək xidməti ilə əlaqə saxlayın.')}>
            <View style={st.menuIcon}><Ionicons name="shield-outline" size={22} color={Colors.text} /></View>
            <View style={st.menuContent}><Text style={st.menuLabel}>Məxfilik</Text><Text style={st.menuDesc}>Məlumat ixracı, hesab silmə</Text></View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
          </TouchableOpacity>

          <TouchableOpacity testID="menu-about" style={st.menuItem} onPress={() => Alert.alert('Haqqında', 'Velldiet v1.0.0\n\n© 2025 Velldiet. Bütün hüquqlar qorunur.')}>
            <View style={st.menuIcon}><Ionicons name="information-circle-outline" size={22} color={Colors.text} /></View>
            <View style={st.menuContent}><Text style={st.menuLabel}>Haqqında</Text><Text style={st.menuDesc}>v1.0.0</Text></View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity testID="logout-btn" style={st.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={Colors.error} /><Text style={st.logoutText}>Çıxış</Text>
        </TouchableOpacity>
        <View style={{height:40}} />
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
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
  progressCard: { marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 20, marginBottom: 12 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: Colors.text, marginBottom: 12 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  pLabel: { fontSize: 13, color: Colors.textSecondary },
  progressBarBg: { height: 8, backgroundColor: Colors.border, borderRadius: 4, marginBottom: 8 },
  progressBarFill: { height: 8, backgroundColor: Colors.primary, borderRadius: 4 },
  progressPct: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  bmiCard: { marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 20, marginBottom: 16 },
  bmiRow: { flexDirection: 'row', justifyContent: 'space-between' },
  bmiLbl: { fontSize: 13, color: Colors.textSecondary, marginBottom: 4 },
  bmiVal: { fontSize: 20, fontWeight: 'bold', color: Colors.text },
  menuSection: { marginHorizontal: Spacing.lg, marginBottom: 16 },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 14 },
  menuIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center' },
  menuContent: { flex: 1 },
  menuLabel: { fontSize: 15, fontWeight: '600', color: Colors.text },
  menuDesc: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  expandedSection: { paddingVertical: 12, paddingLeft: 50, gap: 8 },
  expandedText: { fontSize: 14, color: Colors.text, lineHeight: 20 },
  expandedBtns: { flexDirection: 'row', gap: 10, marginTop: 8 },
  expandedBtn: { backgroundColor: Colors.button, borderRadius: Radius.lg, paddingVertical: 10, paddingHorizontal: 16 },
  expandedBtnText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
  expandedBtnAlt: { backgroundColor: '#FEF2F2', borderRadius: Radius.lg, paddingVertical: 10, paddingHorizontal: 16 },
  expandedBtnAltText: { color: Colors.error, fontSize: 14, fontWeight: '600' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  switchLabel: { fontSize: 14, color: Colors.text },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: Spacing.lg, paddingVertical: 16, borderRadius: Radius.xl, backgroundColor: '#FEF2F2' },
  logoutText: { fontSize: 16, fontWeight: '600', color: Colors.error },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: Colors.text },
  inputRow: { marginBottom: 16 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: Colors.text, marginBottom: 6 },
  inputField: { height: 48, backgroundColor: '#F9FAFB', borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 14, fontSize: 16, color: Colors.text },
  saveBtn: { backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  saveBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
});
