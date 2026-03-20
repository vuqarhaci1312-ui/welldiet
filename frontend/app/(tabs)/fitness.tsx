import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius } from '../../src/utils/theme';
import { api } from '../../src/utils/api';

const dayShort = ['B.e.', 'Ç.a.', 'Ç.', 'C.a.', 'C.', 'Ş.', 'B.'];
const typeIcons: any = { strength: 'barbell', cardio: 'heart', rest: 'leaf', flexibility: 'body' };

export default function FitnessScreen() {
  const [plan, setPlan] = useState<any[]>([]);
  const [selectedDay, setSelectedDay] = useState(new Date().getDay() === 0 ? 6 : new Date().getDay() - 1);
  const [refreshing, setRefreshing] = useState(false);
  const [activeWorkout, setActiveWorkout] = useState(false);
  const [timer, setTimer] = useState(0);

  const loadData = useCallback(async () => {
    try { const p = await api.getFitnessPlan(); setPlan(p); } catch {}
  }, []);

  useEffect(() => { loadData(); }, []);
  async function onRefresh() { setRefreshing(true); await loadData(); setRefreshing(false); }

  const todayWorkout = plan[selectedDay];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Fitnes Zonu</Text>

        {/* Week calendar */}
        <View style={styles.weekRow}>
          {dayShort.map((d, i) => (
            <TouchableOpacity testID={`day-${i}`} key={i} style={[styles.dayBtn, selectedDay === i && styles.dayBtnActive]} onPress={() => setSelectedDay(i)}>
              <Text style={[styles.dayText, selectedDay === i && styles.dayTextActive]}>{d}</Text>
              <View style={[styles.dayDot, plan[i]?.completed && styles.dayDotDone]} />
            </TouchableOpacity>
          ))}
        </View>

        {/* Today's workout */}
        {todayWorkout && (
          <View style={styles.workoutCard}>
            <View style={styles.workoutHeader}>
              <View style={styles.workoutIconWrap}>
                <Ionicons name={typeIcons[todayWorkout.type] || 'barbell'} size={28} color={Colors.primary} />
              </View>
              <View style={styles.workoutInfo}>
                <Text style={styles.workoutTitle}>{todayWorkout.title}</Text>
                <Text style={styles.workoutMeta}>{todayWorkout.duration} dəq · {todayWorkout.difficulty} · ~{todayWorkout.calories_est} kkal</Text>
              </View>
              {todayWorkout.completed && <Ionicons name="checkmark-circle" size={28} color={Colors.success} />}
            </View>

            {todayWorkout.muscles?.length > 0 && (
              <View style={styles.muscleRow}>
                {todayWorkout.muscles.map((m: string, i: number) => (
                  <View key={i} style={styles.muscleChip}><Text style={styles.muscleText}>{m}</Text></View>
                ))}
              </View>
            )}

            {todayWorkout.equipment?.length > 0 && (
              <View style={styles.equipRow}>
                <Ionicons name="construct-outline" size={16} color={Colors.textSecondary} />
                <Text style={styles.equipText}>{todayWorkout.equipment.join(' · ')}</Text>
              </View>
            )}

            {/* Exercises */}
            {todayWorkout.exercises?.map((ex: any, i: number) => (
              <View key={i} style={styles.exerciseCard}>
                <View style={styles.exerciseNum}><Text style={styles.exerciseNumText}>{i + 1}</Text></View>
                <View style={styles.exerciseInfo}>
                  <Text style={styles.exerciseName}>{ex.name}</Text>
                  <Text style={styles.exerciseMeta}>{ex.sets} set · {ex.reps} təkrar{ex.weight > 0 ? ` · ${ex.weight} kq` : ''}</Text>
                </View>
              </View>
            ))}

            {!todayWorkout.completed && todayWorkout.type !== 'rest' && (
              <TouchableOpacity testID="start-workout-btn" style={styles.startBtn} onPress={async () => {
                try {
                  await api.completeWorkout(todayWorkout.id, todayWorkout.duration, todayWorkout.calories_est, 4);
                  loadData();
                } catch {}
              }}>
                <Ionicons name="play" size={20} color="#FFF" />
                <Text style={styles.startBtnText}>Məşqə başla</Text>
              </TouchableOpacity>
            )}

            {todayWorkout.type === 'rest' && (
              <View style={styles.restCard}>
                <Ionicons name="leaf" size={32} color={Colors.success} />
                <Text style={styles.restText}>Bu gün bərpa günüdür — bədəninizə istirahət verin</Text>
              </View>
            )}
          </View>
        )}

        {/* Video library preview */}
        <Text style={styles.sectionTitle}>Məşq video kitabxanası</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.videoRow}>
          {['Tam bədən HIIT — 30 dəq', 'Yuxarı bədən gücü — 25 dəq', 'Yoqa bərpa — 20 dəq', 'Kardio yanma — 35 dəq'].map((v, i) => (
            <TouchableOpacity testID={`video-${i}`} key={i} style={styles.videoCard}>
              <View style={styles.videoThumb}>
                <Ionicons name="play-circle" size={36} color="#FFF" />
              </View>
              <Text style={styles.videoTitle} numberOfLines={2}>{v}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Breathing */}
        <Text style={styles.sectionTitle}>Nəfəs məşqi</Text>
        <TouchableOpacity testID="breathing-btn" style={styles.breathCard}>
          <View style={styles.breathIcon}><Ionicons name="cloudy" size={28} color={Colors.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.breathTitle}>4-7-8 Nəfəs Məşqi</Text>
            <Text style={styles.breathDesc}>5 dəqiqə · Stressi azaldır, yuxunu yaxşılaşdırır</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  title: { fontSize: 28, fontWeight: 'bold', color: Colors.text, paddingHorizontal: Spacing.lg, paddingTop: 12, marginBottom: 16 },
  weekRow: { flexDirection: 'row', paddingHorizontal: Spacing.lg, gap: 8, marginBottom: 16, justifyContent: 'space-between' },
  dayBtn: { alignItems: 'center', paddingVertical: 10, paddingHorizontal: 12, borderRadius: Radius.lg, backgroundColor: Colors.card },
  dayBtnActive: { backgroundColor: Colors.primary },
  dayText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  dayTextActive: { color: Colors.button },
  dayDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.border, marginTop: 4 },
  dayDotDone: { backgroundColor: Colors.success },
  workoutCard: { marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 20, marginBottom: 16 },
  workoutHeader: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },
  workoutIconWrap: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center' },
  workoutInfo: { flex: 1 },
  workoutTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.text },
  workoutMeta: { fontSize: 14, color: Colors.textSecondary, marginTop: 2 },
  muscleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  muscleChip: { backgroundColor: '#E8F5E9', borderRadius: Radius.pill, paddingVertical: 4, paddingHorizontal: 10 },
  muscleText: { fontSize: 12, fontWeight: '600', color: Colors.success },
  equipRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 16 },
  equipText: { fontSize: 13, color: Colors.textSecondary },
  exerciseCard: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: Colors.border },
  exerciseNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
  exerciseNumText: { fontSize: 13, fontWeight: 'bold', color: Colors.button },
  exerciseInfo: { flex: 1 },
  exerciseName: { fontSize: 15, fontWeight: '600', color: Colors.text },
  exerciseMeta: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  startBtn: { flexDirection: 'row', backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 16, justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 16 },
  startBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
  restCard: { alignItems: 'center', paddingVertical: 20, gap: 12 },
  restText: { fontSize: 15, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: Colors.text, paddingHorizontal: Spacing.lg, marginBottom: 12, marginTop: 8 },
  videoRow: { paddingHorizontal: Spacing.lg, gap: 12 },
  videoCard: { width: 160, borderRadius: Radius.xl, overflow: 'hidden' },
  videoThumb: { height: 100, backgroundColor: Colors.button, justifyContent: 'center', alignItems: 'center', borderRadius: Radius.xl },
  videoTitle: { fontSize: 14, fontWeight: '600', color: Colors.text, marginTop: 8 },
  breathCard: { flexDirection: 'row', alignItems: 'center', marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 16, gap: 14, marginBottom: 16 },
  breathIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center' },
  breathTitle: { fontSize: 16, fontWeight: '600', color: Colors.text },
  breathDesc: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
});
