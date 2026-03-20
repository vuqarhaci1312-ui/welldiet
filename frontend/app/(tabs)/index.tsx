import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, RefreshControl, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { Colors, Spacing, Radius, Shadows } from '../../src/utils/theme';
import { api } from '../../src/utils/api';

const { width: SW } = Dimensions.get('window');

const stories = [
  { id: 'today', label: 'Bu gün', icon: 'person', color: '#C5E84D' },
  { id: 'delivery', label: 'Çatdırılma', icon: 'bicycle', color: '#3B82F6' },
  { id: 'dietitian', label: 'Dietoloq', icon: 'medkit', color: '#10B981' },
  { id: 'trainer', label: 'Məşq treneri', icon: 'fitness', color: '#F59E0B' },
  { id: 'psychologist', label: 'Psixoloq', icon: 'heart', color: '#8B5CF6' },
  { id: 'news', label: 'Yeniliklər', icon: 'newspaper', color: '#EF4444' },
  { id: 'tip', label: 'Bu günün ipucu', icon: 'leaf', color: '#10B981' },
  { id: 'challenge', label: 'Çağırış', icon: 'trophy', color: '#F59E0B' },
];

function ProgressRing({ size, strokeWidth, progress, color, bgColor }: { size: number; strokeWidth: number; progress: number; color: string; bgColor: string }) {
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const strokeDashoffset = circumference - (Math.min(progress, 1) * circumference);
  return (
    <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={bgColor} strokeWidth={strokeWidth} fill="none" />
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={strokeWidth} fill="none" strokeDasharray={`${circumference}`} strokeDashoffset={strokeDashoffset} strokeLinecap="round" />
    </Svg>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Sabahınız xeyir';
  if (h < 17) return 'Günortanız xeyir';
  return 'Axşamınız xeyir';
}

const dayNames = ['Bazar', 'Baz.e.', 'Ç.axş.', 'Çərş.', 'C.axş.', 'Cümə', 'Şənbə'];
const monthNames = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'İyun', 'İyul', 'Avqust', 'Sentyabr', 'Oktyabr', 'Noyabr', 'Dekabr'];

export default function DashboardScreen() {
  const router = useRouter();
  const [daily, setDaily] = useState<any>(null);
  const [meals, setMeals] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [waterGlasses, setWaterGlasses] = useState(0);

  const loadData = useCallback(async () => {
    try {
      const [d, m, p] = await Promise.all([api.getToday(), api.getTodayMeals(), api.getProfile()]);
      setDaily(d);
      setMeals(m);
      setProfile(p);
      setWaterGlasses(Math.floor((d.water_glasses || 0)));
    } catch {}
  }, []);

  useEffect(() => { loadData(); }, []);

  async function onRefresh() {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }

  async function addWater() {
    try {
      const res = await api.logWater(250);
      setDaily(res);
      setWaterGlasses(Math.floor(res.water_glasses || 0));
    } catch {}
  }

  const now = new Date();
  const dateStr = `${dayNames[now.getDay()]}, ${now.getDate()} ${monthNames[now.getMonth()]} ${now.getFullYear()}`;
  const calTarget = daily?.calories_target || 2000;
  const calConsumed = daily?.calories_consumed || 0;
  const calRemaining = Math.max(0, calTarget - calConsumed);
  const calProgress = calConsumed / calTarget;
  const proteinTarget = daily?.protein_target || 120;
  const proteinConsumed = daily?.protein_consumed || 0;
  const stepsTarget = 10000;
  const steps = daily?.steps || 6240;
  const score = daily?.transformation_score || 35;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greeting}>{getGreeting()}, {profile?.name || 'İstifadəçi'}!</Text>
            <Text style={styles.dateText}>{dateStr}</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity testID="notif-btn" style={styles.notifBtn}>
              <Ionicons name="notifications-outline" size={24} color={Colors.text} />
            </TouchableOpacity>
            <TouchableOpacity testID="profile-btn" style={styles.avatarBtn} onPress={() => router.push('/profile')}>
              <Ionicons name="person" size={20} color={Colors.button} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Stories */}
        <FlatList
          horizontal
          data={stories}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.storiesRow}
          renderItem={({ item }) => (
            <TouchableOpacity testID={`story-${item.id}`} style={styles.storyItem}>
              <View style={[styles.storyCircle, { borderColor: item.color }]}>
                <Ionicons name={item.icon as any} size={28} color={item.color} />
              </View>
              <Text style={styles.storyLabel} numberOfLines={1}>{item.label}</Text>
            </TouchableOpacity>
          )}
          keyExtractor={item => item.id}
        />

        {/* Transformation Score */}
        <View style={styles.scoreCard}>
          <View style={styles.scoreLeft}>
            <Text style={[styles.scoreValue, { color: score > 70 ? Colors.success : score > 40 ? Colors.warning : Colors.error }]}>{score}</Text>
            <Text style={styles.scoreLabel}>Bu günün puanı</Text>
          </View>
          <View style={styles.scoreRight}>
            <ProgressRing size={56} strokeWidth={6} progress={score / 100} color={score > 70 ? Colors.success : score > 40 ? Colors.warning : Colors.error} bgColor={Colors.border} />
          </View>
        </View>

        {/* Calorie Dashboard - Main Card like ref image 4 */}
        <View style={styles.calorieCard}>
          <View style={styles.calorieHeader}>
            <Text style={styles.calorieTitle}>Kalori Hədəfi: </Text>
            <Text style={styles.calorieGoal}>{calTarget} kkal</Text>
          </View>
          <View style={styles.calorieBody}>
            <View style={styles.ringWrap}>
              <ProgressRing size={160} strokeWidth={14} progress={calProgress} color={Colors.primary} bgColor="#F0FDF4" />
              <View style={styles.ringCenter}>
                <Text style={styles.ringValue}>{calRemaining}</Text>
                <Text style={styles.ringLabel}>kkal</Text>
                <Text style={styles.ringSubLabel}>Qalıb</Text>
              </View>
            </View>
            <View style={styles.calorieStats}>
              <View style={styles.calorieStat}>
                <Ionicons name="nutrition" size={22} color={Colors.success} />
                <Text style={styles.calStatValue}>{calConsumed} kkal</Text>
                <Text style={styles.calStatLabel}>Qida qəbulu</Text>
              </View>
              <View style={styles.calorieStat}>
                <Ionicons name="flame" size={22} color={Colors.coral} />
                <Text style={styles.calStatValue}>0 kkal</Text>
                <Text style={styles.calStatLabel}>Məşq yanması</Text>
              </View>
            </View>
          </View>
          <View style={styles.macrosRow}>
            <View style={styles.macroCol}>
              <Text style={styles.macroLabel}>Karbohidrat</Text>
              <Text style={styles.macroValue}>{daily?.carb_consumed || 0}/{daily?.carb_target || 200}q</Text>
            </View>
            <View style={styles.macroCol}>
              <Text style={styles.macroLabel}>Zülal</Text>
              <Text style={styles.macroValue}>{proteinConsumed}/{proteinTarget}q</Text>
            </View>
            <View style={styles.macroCol}>
              <Text style={styles.macroLabel}>Yağ</Text>
              <Text style={styles.macroValue}>{daily?.fat_consumed || 0}/{daily?.fat_target || 55}q</Text>
            </View>
          </View>
        </View>

        {/* Today's meals preview */}
        <Text style={styles.sectionTitle}>Qida qəbulu</Text>
        {['breakfast', 'lunch', 'dinner'].map(type => {
          const meal = meals.find(m => m.type === type);
          const labels: any = { breakfast: 'Səhər yeməyi', lunch: 'Nahar', dinner: 'Şam yeməyi' };
          const icons: any = { breakfast: 'sunny', lunch: 'restaurant', dinner: 'moon' };
          return (
            <TouchableOpacity testID={`meal-${type}`} key={type} style={styles.mealCard}>
              <View style={styles.mealIconWrap}>
                <Ionicons name={icons[type]} size={24} color={Colors.primary} />
              </View>
              <View style={styles.mealInfo}>
                <Text style={styles.mealType}>{labels[type]}</Text>
                <Text style={styles.mealCal}>{meal?.calories || 0} kkal</Text>
              </View>
              <TouchableOpacity style={styles.mealAddBtn}>
                <Ionicons name="add" size={24} color={Colors.textSecondary} />
              </TouchableOpacity>
            </TouchableOpacity>
          );
        })}

        {/* Water tracker */}
        <View style={styles.waterCard}>
          <View style={styles.waterHeader}>
            <Ionicons name="water" size={22} color={Colors.water} />
            <Text style={styles.waterTitle}>Su İzləyicisi</Text>
            <Text style={styles.waterCount}>{waterGlasses}/8 stəkan</Text>
          </View>
          <View style={styles.waterDrops}>
            {Array.from({ length: 8 }).map((_, i) => (
              <TouchableOpacity testID={`water-${i}`} key={i} onPress={i === waterGlasses ? addWater : undefined}>
                <Ionicons name={i < waterGlasses ? 'water' : 'water-outline'} size={32} color={i < waterGlasses ? Colors.water : Colors.border} />
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity testID="add-water-btn" style={styles.waterAddBtn} onPress={addWater}>
            <Ionicons name="add" size={18} color={Colors.button} />
            <Text style={styles.waterAddText}>Su əlavə et</Text>
          </TouchableOpacity>
        </View>

        {/* Steps */}
        <View style={styles.stepsCard}>
          <View style={styles.stepsHeader}>
            <Ionicons name="footsteps" size={22} color={Colors.primary} />
            <Text style={styles.stepsTitle}>Addımlar</Text>
          </View>
          <View style={styles.stepsBody}>
            <ProgressRing size={80} strokeWidth={8} progress={steps / stepsTarget} color={Colors.primary} bgColor="#F0FDF4" />
            <View style={styles.stepsInfo}>
              <Text style={styles.stepsValue}>{steps.toLocaleString()} / {stepsTarget.toLocaleString()}</Text>
              <Text style={styles.stepsSubtext}>~{Math.round(steps * 0.05)} kkal yandırdınız</Text>
            </View>
          </View>
        </View>

        {/* Weight */}
        <View style={styles.weightCard}>
          <View style={styles.weightHeader}>
            <Ionicons name="scale" size={22} color={Colors.warning} />
            <Text style={styles.weightTitle}>Çəki qeydiyyatı</Text>
          </View>
          {daily?.weight_logged ? (
            <Text style={styles.weightLogged}>Bu gün: {daily.weight} kq</Text>
          ) : (
            <TouchableOpacity testID="log-weight-btn" style={styles.weightLogBtn} onPress={async () => {
              try { await api.logWeight(profile?.current_weight || 70); loadData(); } catch {}
            }}>
              <Text style={styles.weightLogText}>Bu günün çəkisini qeyd edin</Text>
              <Ionicons name="chevron-forward" size={20} color={Colors.button} />
            </TouchableOpacity>
          )}
          <View style={styles.weightProgress}>
            <Text style={styles.wpLabel}>Başlanğıc: {profile?.start_weight || '-'} kq</Text>
            <Text style={styles.wpLabel}>Cari: {profile?.current_weight || '-'} kq</Text>
            <Text style={styles.wpLabel}>Hədəf: {profile?.goal_weight || '-'} kq</Text>
          </View>
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: Spacing.lg, paddingTop: 8 },
  greeting: { fontSize: 22, fontWeight: 'bold', color: Colors.text },
  dateText: { fontSize: 14, color: Colors.textSecondary, marginTop: 4 },
  headerRight: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  notifBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center' },
  avatarBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center' },
  storiesRow: { paddingHorizontal: Spacing.lg, paddingVertical: 16, gap: 16 },
  storyItem: { alignItems: 'center', width: 72 },
  storyCircle: { width: 64, height: 64, borderRadius: 32, borderWidth: 2.5, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF', marginBottom: 6 },
  storyLabel: { fontSize: 11, color: Colors.textSecondary, textAlign: 'center' },
  scoreCard: { flexDirection: 'row', marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 16, marginBottom: 12, justifyContent: 'space-between', alignItems: 'center' },
  scoreLeft: {},
  scoreValue: { fontSize: 40, fontWeight: 'bold' },
  scoreLabel: { fontSize: 14, color: Colors.textSecondary, marginTop: 2 },
  scoreRight: {},
  calorieCard: { marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 20, marginBottom: 16 },
  calorieHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  calorieTitle: { fontSize: 16, fontWeight: '600', color: Colors.text },
  calorieGoal: { fontSize: 16, fontWeight: '700', color: Colors.primary },
  calorieBody: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  ringWrap: { position: 'relative', width: 160, height: 160 },
  ringCenter: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' },
  ringValue: { fontSize: 32, fontWeight: 'bold', color: Colors.text },
  ringLabel: { fontSize: 14, color: Colors.textSecondary },
  ringSubLabel: { fontSize: 12, color: Colors.primary, fontWeight: '600' },
  calorieStats: { flex: 1, gap: 16 },
  calorieStat: { gap: 4 },
  calStatValue: { fontSize: 16, fontWeight: '700', color: Colors.text },
  calStatLabel: { fontSize: 13, color: Colors.textSecondary },
  macrosRow: { flexDirection: 'row', marginTop: 16, borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 16, justifyContent: 'space-between' },
  macroCol: { alignItems: 'center' },
  macroLabel: { fontSize: 13, color: Colors.textSecondary, marginBottom: 4 },
  macroValue: { fontSize: 15, fontWeight: '700', color: Colors.text },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: Colors.text, paddingHorizontal: Spacing.lg, marginBottom: 12 },
  mealCard: { flexDirection: 'row', alignItems: 'center', marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 16, marginBottom: 8, gap: 14 },
  mealIconWrap: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center' },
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
  stepsBody: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  stepsInfo: { flex: 1 },
  stepsValue: { fontSize: 18, fontWeight: '700', color: Colors.text },
  stepsSubtext: { fontSize: 14, color: Colors.textSecondary, marginTop: 4 },
  weightCard: { marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 20, marginBottom: 12 },
  weightHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  weightTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  weightLogged: { fontSize: 16, fontWeight: '600', color: Colors.success, marginBottom: 8 },
  weightLogBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFF', borderRadius: Radius.lg, padding: 14, marginBottom: 12 },
  weightLogText: { fontSize: 15, fontWeight: '600', color: Colors.button },
  weightProgress: { flexDirection: 'row', justifyContent: 'space-between' },
  wpLabel: { fontSize: 13, color: Colors.textSecondary },
});
