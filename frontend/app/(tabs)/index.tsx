import { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, RefreshControl, Dimensions, Modal, TextInput, Image, Animated, Platform, KeyboardAvoidingView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Colors, Spacing, Radius } from '../../src/utils/theme';
import { api } from '../../src/utils/api';

const { width: SW, height: SH } = Dimensions.get('window');

const storyData = [
  { id: 'today', label: 'Bu gün', image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=200', color: '#C5E84D', content: 'Bu gün 1.340 kkal istehlak etdiniz, 6.240 addım atdınız və 3 stəkan su içdiniz. Gün hələ bitməyib!' },
  { id: 'delivery', label: 'Çatdırılma', image: 'https://images.unsplash.com/photo-1526367790999-0150786686a2?w=200', color: '#3B82F6', content: 'Nahar yeməyiniz yola düşdü! Toyuq döşü quinoa salatı ilə — çatdırılma vaxtı: 12:30' },
  { id: 'dietitian', label: 'Dietoloq', image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=200', color: '#10B981', content: 'Dr. Aytən: "Bu həftə zülal hədəfinizin 85%-nə çatdınız. Əla nəticədir! Karbohidratları bir az azaltmağı tövsiyə edirəm."' },
  { id: 'trainer', label: 'Trener', image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=200', color: '#F59E0B', content: 'Trener Orxan bu günün proqramını hazırladı: Yuxarı bədən gücü — 45 dəqiqə. Hazırsınız?' },
  { id: 'psychologist', label: 'Psixoloq', image: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=200', color: '#8B5CF6', content: 'Psixoloq Leyla ilə həftəlik görüşünüz: Cümə saat 15:00. Özünüzü necə hiss etdiyinizi paylaşmağa hazır olun.' },
  { id: 'news', label: 'Yeniliklər', image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=200', color: '#EF4444', content: 'Yeni yaz menyusu hazırdır! 14 yeni sağlam resept əlavə olundu. Mövsümi meyvə-tərəvəzlərdən hazırlanmışdır.' },
  { id: 'tip', label: 'İpucu', image: 'https://images.unsplash.com/photo-1505576399279-0d4f91517561?w=200', color: '#10B981', content: 'Bu günün ipucu: Səhər yeməyini ilk 30 dəqiqə ərzində yeyin. Kortizol hormonu yüksəlməsin.' },
  { id: 'challenge', label: 'Çağırış', image: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=200', color: '#F59E0B', content: 'Bu həftənin çağırışı: 7 gün ardıcıl su hədəfinizə çatın! 2.847 üzv iştirak edir. 3/5 tamamladınız!' },
];

function ProgressRing({ size, strokeWidth, progress, color, bgColor }: { size: number; strokeWidth: number; progress: number; color: string; bgColor: string }) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(progress, 1) * circ);
  return (
    <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
      <Circle cx={size/2} cy={size/2} r={r} stroke={bgColor} strokeWidth={strokeWidth} fill="none" />
      <Circle cx={size/2} cy={size/2} r={r} stroke={color} strokeWidth={strokeWidth} fill="none" strokeDasharray={`${circ}`} strokeDashoffset={offset} strokeLinecap="round" />
    </Svg>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Sabahınız xeyir' : h < 17 ? 'Günortanız xeyir' : 'Axşamınız xeyir';
}
const dayNames = ['Bazar', 'Baz.e.', 'Ç.axş.', 'Çərş.', 'C.axş.', 'Cümə', 'Şənbə'];
const monthNames = ['Yanvar','Fevral','Mart','Aprel','May','İyun','İyul','Avqust','Sentyabr','Oktyabr','Noyabr','Dekabr'];

export default function DashboardScreen() {
  const router = useRouter();
  const [daily, setDaily] = useState<any>(null);
  const [meals, setMeals] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [waterGlasses, setWaterGlasses] = useState(0);
  const [storyVisible, setStoryVisible] = useState(false);
  const [activeStory, setActiveStory] = useState(0);
  const [weightModal, setWeightModal] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const storyProgress = useRef(new Animated.Value(0)).current;
  const storyTimer = useRef<any>(null);

  const loadData = useCallback(async () => {
    try {
      const [d, m, p] = await Promise.all([api.getToday(), api.getTodayMeals(), api.getProfile()]);
      setDaily(d); setMeals(m); setProfile(p);
      setWaterGlasses(Math.floor(d.water_glasses || 0));
    } catch {}
  }, []);

  useEffect(() => { loadData(); }, []);
  async function onRefresh() { setRefreshing(true); await loadData(); setRefreshing(false); }

  async function addWater() {
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try { const r = await api.logWater(250); setDaily(r); setWaterGlasses(Math.floor(r.water_glasses || 0)); } catch {}
  }

  function openStory(idx: number) {
    setActiveStory(idx);
    setStoryVisible(true);
    startStoryTimer();
  }

  function startStoryTimer() {
    storyProgress.setValue(0);
    if (storyTimer.current) clearTimeout(storyTimer.current);
    Animated.timing(storyProgress, { toValue: 1, duration: 10000, useNativeDriver: false }).start();
    storyTimer.current = setTimeout(() => {
      if (activeStory < storyData.length - 1) {
        setActiveStory(prev => prev + 1);
        startStoryTimer();
      } else {
        setStoryVisible(false);
      }
    }, 10000);
  }

  function closeStory() {
    if (storyTimer.current) clearTimeout(storyTimer.current);
    storyProgress.setValue(0);
    setStoryVisible(false);
  }

  function nextStory() {
    if (storyTimer.current) clearTimeout(storyTimer.current);
    if (activeStory < storyData.length - 1) {
      setActiveStory(prev => prev + 1);
      startStoryTimer();
    } else closeStory();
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

  const now = new Date();
  const dateStr = `${dayNames[now.getDay()]}, ${now.getDate()} ${monthNames[now.getMonth()]} ${now.getFullYear()}`;
  const calT = daily?.calories_target || 2000;
  const calC = daily?.calories_consumed || 0;
  const calR = Math.max(0, calT - calC);

  return (
    <SafeAreaView style={s.container}>
      {/* Story Modal */}
      <Modal visible={storyVisible} animationType="fade" transparent={false}>
        <View style={s.storyModal}>
          <Image source={{ uri: storyData[activeStory]?.image?.replace('w=200', 'w=800') }} style={s.storyBg} resizeMode="cover" />
          <View style={s.storyOverlay} />
          {/* Progress bars */}
          <SafeAreaView style={s.storyTop}>
            <View style={s.storyProgressRow}>
              {storyData.map((_, i) => (
                <View key={i} style={s.storyProgressBg}>
                  <Animated.View style={[s.storyProgressFill, i < activeStory ? { width: '100%' } : i === activeStory ? { width: storyProgress.interpolate({ inputRange: [0,1], outputRange: ['0%','100%'] }) } : { width: '0%' }]} />
                </View>
              ))}
            </View>
            <View style={s.storyHeaderRow}>
              <Text style={s.storyAuthor}>{storyData[activeStory]?.label}</Text>
              <TouchableOpacity testID="close-story" onPress={closeStory}><Ionicons name="close" size={28} color="#FFF" /></TouchableOpacity>
            </View>
          </SafeAreaView>
          {/* Tap zones */}
          <View style={s.storyTapZones}>
            <TouchableOpacity style={s.storyTapLeft} onPress={() => { if (activeStory > 0) { setActiveStory(p => p-1); startStoryTimer(); } }} />
            <TouchableOpacity style={s.storyTapRight} onPress={nextStory} />
          </View>
          {/* Content */}
          <View style={s.storyContent}>
            <Text style={s.storyTitle}>{storyData[activeStory]?.label}</Text>
            <Text style={s.storyText}>{storyData[activeStory]?.content}</Text>
          </View>
        </View>
      </Modal>

      {/* Weight Modal */}
      <Modal visible={weightModal} transparent animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.modalOverlay}>
          <View style={s.modalContent}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Çəkinizi qeyd edin</Text>
              <TouchableOpacity testID="close-weight-modal" onPress={() => setWeightModal(false)}><Ionicons name="close" size={24} color={Colors.text} /></TouchableOpacity>
            </View>
            <TextInput testID="weight-input-field" style={s.modalInput} placeholder="Çəkinizi daxil edin (kq)" placeholderTextColor={Colors.textLight} keyboardType="decimal-pad" value={weightInput} onChangeText={setWeightInput} autoFocus />
            <TouchableOpacity testID="save-weight-btn" style={s.modalSaveBtn} onPress={saveWeight}>
              <Text style={s.modalSaveBtnText}>Qeyd et</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={s.headerRow}>
          <View>
            <Text style={s.greeting}>{getGreeting()}, {profile?.name || 'İstifadəçi'}!</Text>
            <Text style={s.dateText}>{dateStr}</Text>
          </View>
          <View style={s.headerRight}>
            <TouchableOpacity testID="notif-btn" style={s.notifBtn}><Ionicons name="notifications-outline" size={24} color={Colors.text} /></TouchableOpacity>
            <TouchableOpacity testID="profile-btn" style={s.avatarBtn} onPress={() => router.push('/profile')}><Ionicons name="person" size={20} color={Colors.button} /></TouchableOpacity>
          </View>
        </View>

        {/* Stories */}
        <FlatList horizontal data={storyData} showsHorizontalScrollIndicator={false} contentContainerStyle={s.storiesRow}
          renderItem={({ item, index }) => (
            <TouchableOpacity testID={`story-${item.id}`} style={s.storyItem} onPress={() => openStory(index)}>
              <View style={[s.storyRing, { borderColor: item.color }]}>
                <Image source={{ uri: item.image }} style={s.storyImage} />
              </View>
              <Text style={s.storyLabel} numberOfLines={1}>{item.label}</Text>
            </TouchableOpacity>
          )}
          keyExtractor={item => item.id}
        />

        {/* Calorie Card */}
        <View style={s.calorieCard}>
          <View style={s.calorieHeader}>
            <Text style={s.calTitle}>Kalori Hədəfi: </Text>
            <Text style={s.calGoal}>{calT} kkal</Text>
          </View>
          <View style={s.calorieBody}>
            <View style={s.ringWrap}>
              <ProgressRing size={150} strokeWidth={14} progress={calC/calT} color={Colors.primary} bgColor="#E8F5E9" />
              <View style={s.ringCenter}>
                <Text style={s.ringVal}>{calR}</Text>
                <Text style={s.ringLbl}>kkal</Text>
                <Text style={s.ringSub}>Qalıb</Text>
              </View>
            </View>
            <View style={s.calStats}>
              <View style={s.calStat}>
                <Ionicons name="nutrition" size={22} color={Colors.success} />
                <Text style={s.calStatVal}>{calC} kkal</Text>
                <Text style={s.calStatLbl}>Qida qəbulu</Text>
              </View>
              <View style={s.calStat}>
                <Ionicons name="flame" size={22} color={Colors.coral} />
                <Text style={s.calStatVal}>0 kkal</Text>
                <Text style={s.calStatLbl}>Məşq yanması</Text>
              </View>
            </View>
          </View>
          <View style={s.macrosRow}>
            <View style={s.macroCol}><Text style={s.macroLbl}>Karbohidrat</Text><Text style={s.macroVal}>{daily?.carb_consumed||0}/{daily?.carb_target||200}q</Text></View>
            <View style={s.macroCol}><Text style={s.macroLbl}>Zülal</Text><Text style={s.macroVal}>{daily?.protein_consumed||0}/{daily?.protein_target||120}q</Text></View>
            <View style={s.macroCol}><Text style={s.macroLbl}>Yağ</Text><Text style={s.macroVal}>{daily?.fat_consumed||0}/{daily?.fat_target||55}q</Text></View>
          </View>
        </View>

        {/* Meals */}
        <Text style={s.sectionTitle}>Qida qəbulu</Text>
        {['breakfast', 'lunch', 'dinner'].map(type => {
          const meal = meals.find(m => m.type === type);
          const labels: any = { breakfast: 'Səhər yeməyi', lunch: 'Nahar', dinner: 'Şam yeməyi' };
          const icons: any = { breakfast: 'sunny', lunch: 'restaurant', dinner: 'moon' };
          return (
            <TouchableOpacity testID={`meal-${type}`} key={type} style={s.mealCard} onPress={() => router.push('/(tabs)/nutrition')}>
              {meal?.image ? <Image source={{ uri: meal.image }} style={s.mealImg} /> : (
                <View style={s.mealIconWrap}><Ionicons name={icons[type]} size={24} color={Colors.primary} /></View>
              )}
              <View style={s.mealInfo}>
                <Text style={s.mealType}>{labels[type]}</Text>
                <Text style={s.mealCal}>{meal?.calories || 0} kkal</Text>
              </View>
              <TouchableOpacity style={s.mealAddBtn}><Ionicons name="add" size={24} color={Colors.textSecondary} /></TouchableOpacity>
            </TouchableOpacity>
          );
        })}

        {/* Water */}
        <View style={s.waterCard}>
          <View style={s.waterHeader}><Ionicons name="water" size={22} color={Colors.water} /><Text style={s.waterTitle}>Su İzləyicisi</Text><Text style={s.waterCount}>{waterGlasses}/8</Text></View>
          <View style={s.waterDrops}>
            {Array.from({length:8}).map((_,i) => (
              <TouchableOpacity testID={`water-${i}`} key={i} onPress={i === waterGlasses ? addWater : undefined}>
                <Ionicons name={i < waterGlasses ? 'water' : 'water-outline'} size={30} color={i < waterGlasses ? Colors.water : Colors.border} />
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity testID="add-water-btn" style={s.waterAddBtn} onPress={addWater}>
            <Ionicons name="add" size={18} color={Colors.button} /><Text style={s.waterAddText}>Su əlavə et</Text>
          </TouchableOpacity>
        </View>

        {/* Steps */}
        <View style={s.stepsCard}>
          <View style={s.stepsHeader}><Ionicons name="footsteps" size={22} color={Colors.primary} /><Text style={s.stepsTitle}>Addımlar</Text></View>
          <View style={s.stepsBody}>
            <ProgressRing size={70} strokeWidth={7} progress={(daily?.steps||6240)/10000} color={Colors.primary} bgColor="#E8F5E9" />
            <View style={s.stepsInfo}>
              <Text style={s.stepsVal}>{(daily?.steps||6240).toLocaleString()} / 10.000</Text>
              <Text style={s.stepsSub}>~{Math.round((daily?.steps||6240)*0.05)} kkal yandırdınız</Text>
            </View>
          </View>
        </View>

        {/* Weight */}
        <View style={s.weightCard}>
          <View style={s.weightHeader}><Ionicons name="scale" size={22} color={Colors.warning} /><Text style={s.weightTitle}>Çəki qeydiyyatı</Text></View>
          {daily?.weight_logged ? (
            <View style={s.weightDone}><Ionicons name="checkmark-circle" size={22} color={Colors.success} /><Text style={s.weightDoneText}>Bu gün: {daily.weight} kq</Text></View>
          ) : (
            <TouchableOpacity testID="log-weight-btn" style={s.weightLogBtn} onPress={() => { setWeightInput(String(profile?.current_weight || '')); setWeightModal(true); }}>
              <Text style={s.weightLogText}>Bu günün çəkisini qeyd edin</Text><Ionicons name="chevron-forward" size={20} color={Colors.button} />
            </TouchableOpacity>
          )}
          <View style={s.weightProgress}>
            <Text style={s.wpLabel}>Başlanğıc: {profile?.start_weight || '-'} kq</Text>
            <Text style={s.wpLabel}>Cari: {profile?.current_weight || '-'} kq</Text>
            <Text style={s.wpLabel}>Hədəf: {profile?.goal_weight || '-'} kq</Text>
          </View>
        </View>
        <View style={{height:24}} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: Spacing.lg, paddingTop: 8 },
  greeting: { fontSize: 22, fontWeight: 'bold', color: Colors.text },
  dateText: { fontSize: 14, color: Colors.textSecondary, marginTop: 4 },
  headerRight: { flexDirection: 'row', gap: 10 },
  notifBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center' },
  avatarBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center' },
  storiesRow: { paddingHorizontal: Spacing.lg, paddingVertical: 16, gap: 14 },
  storyItem: { alignItems: 'center', width: 72 },
  storyRing: { width: 68, height: 68, borderRadius: 34, borderWidth: 3, justifyContent: 'center', alignItems: 'center', padding: 2 },
  storyImage: { width: 56, height: 56, borderRadius: 28 },
  storyLabel: { fontSize: 11, color: Colors.textSecondary, textAlign: 'center', marginTop: 4 },
  storyModal: { flex: 1, backgroundColor: '#000' },
  storyBg: { ...StyleSheet.absoluteFillObject, width: SW, height: SH },
  storyOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)' },
  storyTop: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, paddingHorizontal: 12, paddingTop: 8 },
  storyProgressRow: { flexDirection: 'row', gap: 4, marginBottom: 12 },
  storyProgressBg: { flex: 1, height: 3, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 2, overflow: 'hidden' },
  storyProgressFill: { height: 3, backgroundColor: '#FFF', borderRadius: 2 },
  storyHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  storyAuthor: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  storyTapZones: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', zIndex: 5 },
  storyTapLeft: { flex: 1 },
  storyTapRight: { flex: 2 },
  storyContent: { position: 'absolute', bottom: 100, left: 20, right: 20, zIndex: 10 },
  storyTitle: { color: '#FFF', fontSize: 24, fontWeight: 'bold', marginBottom: 8 },
  storyText: { color: 'rgba(255,255,255,0.9)', fontSize: 16, lineHeight: 24 },
  calorieCard: { marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 20, marginBottom: 16 },
  calorieHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  calTitle: { fontSize: 16, fontWeight: '600', color: Colors.text },
  calGoal: { fontSize: 16, fontWeight: '700', color: Colors.primary },
  calorieBody: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  ringWrap: { position: 'relative', width: 150, height: 150 },
  ringCenter: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' },
  ringVal: { fontSize: 30, fontWeight: 'bold', color: Colors.text },
  ringLbl: { fontSize: 13, color: Colors.textSecondary },
  ringSub: { fontSize: 12, color: Colors.primary, fontWeight: '600' },
  calStats: { flex: 1, gap: 16 },
  calStat: { gap: 2 },
  calStatVal: { fontSize: 16, fontWeight: '700', color: Colors.text },
  calStatLbl: { fontSize: 13, color: Colors.textSecondary },
  macrosRow: { flexDirection: 'row', marginTop: 16, borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 16, justifyContent: 'space-between' },
  macroCol: { alignItems: 'center' },
  macroLbl: { fontSize: 13, color: Colors.textSecondary, marginBottom: 4 },
  macroVal: { fontSize: 15, fontWeight: '700', color: Colors.text },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: Colors.text, paddingHorizontal: Spacing.lg, marginBottom: 12 },
  mealCard: { flexDirection: 'row', alignItems: 'center', marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 12, marginBottom: 8, gap: 12 },
  mealImg: { width: 52, height: 52, borderRadius: 26 },
  mealIconWrap: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center' },
  mealInfo: { flex: 1 },
  mealType: { fontSize: 16, fontWeight: '600', color: Colors.text },
  mealCal: { fontSize: 14, color: Colors.textSecondary, marginTop: 2 },
  mealAddBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center' },
  waterCard: { marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 20, marginTop: 16, marginBottom: 12 },
  waterHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  waterTitle: { flex: 1, fontSize: 17, fontWeight: '700', color: Colors.text },
  waterCount: { fontSize: 15, fontWeight: '600', color: Colors.water },
  waterDrops: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  waterAddBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#FFF', borderRadius: Radius.pill, paddingVertical: 10 },
  waterAddText: { fontSize: 14, fontWeight: '600', color: Colors.button },
  stepsCard: { marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 20, marginBottom: 12 },
  stepsHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  stepsTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  stepsBody: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  stepsInfo: { flex: 1 },
  stepsVal: { fontSize: 18, fontWeight: '700', color: Colors.text },
  stepsSub: { fontSize: 14, color: Colors.textSecondary, marginTop: 4 },
  weightCard: { marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 20, marginBottom: 12 },
  weightHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  weightTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  weightDone: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  weightDoneText: { fontSize: 16, fontWeight: '600', color: Colors.success },
  weightLogBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFF', borderRadius: Radius.lg, padding: 14, marginBottom: 12 },
  weightLogText: { fontSize: 15, fontWeight: '600', color: Colors.button },
  weightProgress: { flexDirection: 'row', justifyContent: 'space-between' },
  wpLabel: { fontSize: 13, color: Colors.textSecondary },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: Colors.text },
  modalInput: { height: 56, backgroundColor: '#F9FAFB', borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 16, fontSize: 20, color: Colors.text, fontWeight: '600', marginBottom: 16 },
  modalSaveBtn: { backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 16, alignItems: 'center' },
  modalSaveBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
});
