import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Modal, Platform, Image, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn, FadeInDown, FadeInUp, FadeOut, useSharedValue, useAnimatedStyle, withSpring, withTiming, withRepeat, Easing } from 'react-native-reanimated';
import { Colors, Spacing, Radius, Shadows } from '../../src/utils/theme';
import { api } from '../../src/utils/api';

const { width: SW } = Dimensions.get('window');
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

const dayNames = ['B.e.', 'Ç.a.', 'Ç.', 'C.a.', 'C.', 'Ş.', 'B.'];
const typeIcons: any = { strength: 'barbell', cardio: 'heart', rest: 'leaf', flexibility: 'body', hiit: 'flash' };
const typeColors: any = { strength: Colors.purple, cardio: Colors.coral, rest: Colors.success, flexibility: Colors.water, hiit: Colors.warning };

// Progress Ring
function ProgressRing({ size, strokeWidth, progress, colors }: { size: number; strokeWidth: number; progress: number; colors: string[] }) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(progress, 1) * circ);
  return (
    <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
      <Defs>
        <LinearGradient id="progGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor={colors[0]} />
          <Stop offset="100%" stopColor={colors[1]} />
        </LinearGradient>
      </Defs>
      <Circle cx={size/2} cy={size/2} r={r} stroke={Colors.borderLight} strokeWidth={strokeWidth} fill="none" />
      <Circle cx={size/2} cy={size/2} r={r} stroke="url(#progGrad)" strokeWidth={strokeWidth} fill="none" strokeDasharray={`${circ}`} strokeDashoffset={offset} strokeLinecap="round" />
    </Svg>
  );
}

// Exercise Card with animation
function ExerciseCard({ exercise, index, onComplete }: { exercise: any; index: number; onComplete: () => void }) {
  const [completed, setCompleted] = useState(false);
  const scale = useSharedValue(1);
  
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: completed ? 0.6 : 1,
  }));

  return (
    <Animated.View entering={FadeInUp.delay(300 + index * 80).springify()}>
      <AnimatedTouchable 
        style={[st.exerciseCard, animStyle, completed && st.exerciseCardDone]}
        onPressIn={() => { scale.value = withSpring(0.98); }}
        onPressOut={() => { scale.value = withSpring(1); }}
        onPress={() => {
          if (!completed) {
            setCompleted(true);
            if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onComplete();
          }
        }}
        activeOpacity={1}
      >
        <View style={[st.exerciseNum, completed && st.exerciseNumDone]}>
          {completed ? (
            <Ionicons name="checkmark" size={16} color="#FFF" />
          ) : (
            <Text style={st.exerciseNumText}>{index + 1}</Text>
          )}
        </View>
        <View style={st.exerciseInfo}>
          <Text style={[st.exerciseName, completed && st.exerciseNameDone]}>{exercise.name}</Text>
          <View style={st.exerciseMeta}>
            <View style={st.exerciseMetaItem}>
              <Ionicons name="layers-outline" size={14} color={Colors.textSecondary} />
              <Text style={st.exerciseMetaText}>{exercise.sets} set</Text>
            </View>
            <View style={st.exerciseMetaItem}>
              <Ionicons name="repeat-outline" size={14} color={Colors.textSecondary} />
              <Text style={st.exerciseMetaText}>{exercise.reps} təkrar</Text>
            </View>
            {exercise.weight > 0 && (
              <View style={st.exerciseMetaItem}>
                <Ionicons name="barbell-outline" size={14} color={Colors.textSecondary} />
                <Text style={st.exerciseMetaText}>{exercise.weight} kq</Text>
              </View>
            )}
          </View>
        </View>
        {!completed && (
          <View style={st.exercisePlayBtn}>
            <Ionicons name="play" size={16} color={Colors.primary} />
          </View>
        )}
      </AnimatedTouchable>
    </Animated.View>
  );
}

// Workout Timer Modal
function WorkoutTimer({ visible, onClose, workout, onComplete }: any) {
  const [seconds, setSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(true);
  const [currentExercise, setCurrentExercise] = useState(0);
  const intervalRef = useRef<any>(null);
  
  useEffect(() => {
    if (visible && isRunning) {
      intervalRef.current = setInterval(() => {
        setSeconds(s => s + 1);
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [visible, isRunning]);

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = workout?.exercises ? currentExercise / workout.exercises.length : 0;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
      <SafeAreaView style={st.timerContainer}>
        <View style={st.timerHeader}>
          <TouchableOpacity style={st.timerCloseBtn} onPress={onClose}>
            <Ionicons name="close" size={28} color={Colors.text} />
          </TouchableOpacity>
          <Text style={st.timerTitle}>{workout?.title}</Text>
          <View style={{ width: 44 }} />
        </View>

        <View style={st.timerBody}>
          <View style={st.timerRingWrap}>
            <ProgressRing size={200} strokeWidth={12} progress={progress} colors={['#C5E84D', '#10B981']} />
            <View style={st.timerCenter}>
              <Text style={st.timerTime}>{formatTime(seconds)}</Text>
              <Text style={st.timerLabel}>Keçən vaxt</Text>
            </View>
          </View>

          <View style={st.timerStats}>
            <View style={st.timerStat}>
              <Text style={st.timerStatVal}>{currentExercise}/{workout?.exercises?.length || 0}</Text>
              <Text style={st.timerStatLabel}>Hərəkət</Text>
            </View>
            <View style={st.timerStat}>
              <Text style={st.timerStatVal}>~{workout?.calories_est || 0}</Text>
              <Text style={st.timerStatLabel}>Kalori</Text>
            </View>
          </View>

          {workout?.exercises && currentExercise < workout.exercises.length && (
            <Animated.View entering={FadeIn} style={st.currentExercise}>
              <Text style={st.currentExerciseLabel}>Cari hərəkət</Text>
              <Text style={st.currentExerciseName}>{workout.exercises[currentExercise]?.name}</Text>
              <Text style={st.currentExerciseMeta}>
                {workout.exercises[currentExercise]?.sets} set × {workout.exercises[currentExercise]?.reps} təkrar
              </Text>
            </Animated.View>
          )}
        </View>

        <View style={st.timerActions}>
          <TouchableOpacity style={st.timerPauseBtn} onPress={() => setIsRunning(!isRunning)}>
            <Ionicons name={isRunning ? 'pause' : 'play'} size={24} color={Colors.text} />
          </TouchableOpacity>
          
          {currentExercise < (workout?.exercises?.length || 0) ? (
            <TouchableOpacity 
              style={st.timerNextBtn} 
              onPress={() => {
                if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                setCurrentExercise(c => c + 1);
              }}
            >
              <Text style={st.timerNextText}>Növbəti hərəkət</Text>
              <Ionicons name="arrow-forward" size={20} color="#FFF" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              style={[st.timerNextBtn, { backgroundColor: Colors.success }]} 
              onPress={() => {
                if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                onComplete(seconds, Math.round(seconds / 60 * 8));
              }}
            >
              <Text style={st.timerNextText}>Məşqi bitir</Text>
              <Ionicons name="checkmark" size={20} color="#FFF" />
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

export default function FitnessScreen() {
  const [plan, setPlan] = useState<any[]>([]);
  const [selectedDay, setSelectedDay] = useState(new Date().getDay() === 0 ? 6 : new Date().getDay() - 1);
  const [refreshing, setRefreshing] = useState(false);
  const [timerVisible, setTimerVisible] = useState(false);
  const [completedExercises, setCompletedExercises] = useState(0);

  const loadData = useCallback(async () => {
    try { const p = await api.getFitnessPlan(); setPlan(p); } catch {}
  }, []);

  useEffect(() => { loadData(); }, []);
  async function onRefresh() { setRefreshing(true); await loadData(); setRefreshing(false); }

  const todayWorkout = plan[selectedDay];
  const weekProgress = plan.filter(p => p?.completed).length;

  return (
    <SafeAreaView style={st.container}>
      {/* Workout Timer Modal */}
      <WorkoutTimer 
        visible={timerVisible} 
        workout={todayWorkout}
        onClose={() => setTimerVisible(false)}
        onComplete={async (duration: number, calories: number) => {
          setTimerVisible(false);
          try {
            await api.completeWorkout(todayWorkout.id, Math.round(duration / 60), calories, 5);
            loadData();
          } catch {}
        }}
      />

      <ScrollView 
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={st.scrollContent}
      >
        {/* Header */}
        <Animated.View entering={FadeInDown.delay(100)} style={st.header}>
          <View>
            <Text style={st.title}>Fitnes Zonu</Text>
            <Text style={st.subtitle}>Bu həftə {weekProgress}/7 məşq tamamladın</Text>
          </View>
          <TouchableOpacity style={st.streakBadge}>
            <Ionicons name="flame" size={18} color={Colors.warning} />
            <Text style={st.streakText}>5 gün</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Week Progress */}
        <Animated.View entering={FadeInUp.delay(150).springify()} style={st.weekProgress}>
          <View style={st.weekProgressHeader}>
            <Text style={st.weekProgressTitle}>Həftəlik proqres</Text>
            <Text style={st.weekProgressPercent}>{Math.round((weekProgress / 7) * 100)}%</Text>
          </View>
          <View style={st.weekProgressBar}>
            <View style={[st.weekProgressFill, { width: `${(weekProgress / 7) * 100}%` }]} />
          </View>
        </Animated.View>

        {/* Week Calendar */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.weekRow}>
          {dayNames.map((d, i) => {
            const isSelected = selectedDay === i;
            const isCompleted = plan[i]?.completed;
            const isRest = plan[i]?.type === 'rest';
            
            return (
              <Animated.View key={i} entering={FadeInDown.delay(200 + i * 50)}>
                <TouchableOpacity 
                  style={[st.dayBtn, isSelected && st.dayBtnActive]} 
                  onPress={() => setSelectedDay(i)}
                  activeOpacity={0.8}
                >
                  <Text style={[st.dayText, isSelected && st.dayTextActive]}>{d}</Text>
                  <View style={[
                    st.dayIndicator, 
                    isCompleted && st.dayIndicatorDone,
                    isRest && st.dayIndicatorRest,
                    isSelected && st.dayIndicatorActive
                  ]}>
                    {isCompleted && <Ionicons name="checkmark" size={12} color="#FFF" />}
                    {isRest && !isCompleted && <Ionicons name="leaf" size={10} color={Colors.success} />}
                  </View>
                </TouchableOpacity>
              </Animated.View>
            );
          })}
        </ScrollView>

        {/* Today's Workout */}
        {todayWorkout && (
          <Animated.View entering={FadeInUp.delay(250).springify()} style={st.workoutCard}>
            <View style={st.workoutHeader}>
              <View style={[st.workoutIconWrap, { backgroundColor: (typeColors[todayWorkout.type] || Colors.purple) + '20' }]}>
                <Ionicons name={typeIcons[todayWorkout.type] || 'barbell'} size={28} color={typeColors[todayWorkout.type] || Colors.purple} />
              </View>
              <View style={st.workoutInfo}>
                <Text style={st.workoutTitle}>{todayWorkout.title}</Text>
                <View style={st.workoutMetaRow}>
                  <View style={st.workoutMetaItem}>
                    <Ionicons name="time-outline" size={14} color={Colors.textSecondary} />
                    <Text style={st.workoutMetaText}>{todayWorkout.duration} dəq</Text>
                  </View>
                  <View style={st.workoutMetaItem}>
                    <Ionicons name="flame-outline" size={14} color={Colors.textSecondary} />
                    <Text style={st.workoutMetaText}>~{todayWorkout.calories_est} kkal</Text>
                  </View>
                </View>
              </View>
              {todayWorkout.completed && (
                <View style={st.completedBadge}>
                  <Ionicons name="checkmark-circle" size={24} color={Colors.success} />
                </View>
              )}
            </View>

            {/* Muscle groups */}
            {todayWorkout.muscles?.length > 0 && (
              <View style={st.muscleRow}>
                {todayWorkout.muscles.map((m: string, i: number) => (
                  <View key={i} style={st.muscleChip}>
                    <Text style={st.muscleText}>{m}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Equipment */}
            {todayWorkout.equipment?.length > 0 && (
              <View style={st.equipRow}>
                <Ionicons name="fitness-outline" size={16} color={Colors.textSecondary} />
                <Text style={st.equipText}>{todayWorkout.equipment.join(' · ')}</Text>
              </View>
            )}

            {/* Exercises */}
            {todayWorkout.type !== 'rest' && todayWorkout.exercises?.map((ex: any, i: number) => (
              <ExerciseCard 
                key={i} 
                exercise={ex} 
                index={i} 
                onComplete={() => setCompletedExercises(c => c + 1)}
              />
            ))}

            {/* Rest Day */}
            {todayWorkout.type === 'rest' && (
              <View style={st.restCard}>
                <Ionicons name="leaf" size={48} color={Colors.success} />
                <Text style={st.restTitle}>Bərpa Günü</Text>
                <Text style={st.restText}>Bədəninizə istirahət verin. Yüngül gəzinti, uzanma və ya meditasiya edə bilərsiniz.</Text>
              </View>
            )}

            {/* Start Button */}
            {!todayWorkout.completed && todayWorkout.type !== 'rest' && (
              <TouchableOpacity 
                style={st.startBtn} 
                onPress={() => {
                  if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                  setTimerVisible(true);
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="play" size={20} color="#FFF" />
                <Text style={st.startBtnText}>Məşqə başla</Text>
              </TouchableOpacity>
            )}
          </Animated.View>
        )}

        {/* Quick Actions */}
        <View style={st.quickActionsSection}>
          <Text style={st.sectionTitle}>Tez əməliyyatlar</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.quickActionsRow}>
            {[
              { icon: 'body-outline', label: 'Uzanma', color: Colors.water, duration: '10 dəq' },
              { icon: 'walk-outline', label: 'Gəzinti', color: Colors.success, duration: '30 dəq' },
              { icon: 'flash-outline', label: 'HIIT', color: Colors.warning, duration: '20 dəq' },
              { icon: 'heart-outline', label: 'Kardio', color: Colors.coral, duration: '25 dəq' },
            ].map((item, i) => (
              <Animated.View key={i} entering={FadeInUp.delay(400 + i * 80).springify()}>
                <TouchableOpacity style={st.quickActionCard} activeOpacity={0.8}>
                  <View style={[st.quickActionIcon, { backgroundColor: item.color + '20' }]}>
                    <Ionicons name={item.icon as any} size={24} color={item.color} />
                  </View>
                  <Text style={st.quickActionLabel}>{item.label}</Text>
                  <Text style={st.quickActionDuration}>{item.duration}</Text>
                </TouchableOpacity>
              </Animated.View>
            ))}
          </ScrollView>
        </View>

        {/* Video Library */}
        <View style={st.videoSection}>
          <View style={st.sectionHeader}>
            <Text style={st.sectionTitle}>Məşq videoları</Text>
            <TouchableOpacity>
              <Text style={st.sectionLink}>Hamısı →</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.videoRow}>
            {[
              { title: 'Tam bədən HIIT', duration: '30 dəq', level: 'Orta' },
              { title: 'Yuxarı bədən gücü', duration: '25 dəq', level: 'Ağır' },
              { title: 'Yoqa bərpa', duration: '20 dəq', level: 'Yüngül' },
              { title: 'Kardio yanma', duration: '35 dəq', level: 'Orta' },
            ].map((v, i) => (
              <Animated.View key={i} entering={FadeInUp.delay(500 + i * 80).springify()}>
                <TouchableOpacity style={st.videoCard} activeOpacity={0.9}>
                  <View style={st.videoThumb}>
                    <View style={st.videoPlayBtn}>
                      <Ionicons name="play" size={24} color="#FFF" />
                    </View>
                  </View>
                  <View style={st.videoInfo}>
                    <Text style={st.videoTitle} numberOfLines={1}>{v.title}</Text>
                    <View style={st.videoMeta}>
                      <Text style={st.videoMetaText}>{v.duration}</Text>
                      <View style={st.videoDot} />
                      <Text style={st.videoMetaText}>{v.level}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </Animated.View>
            ))}
          </ScrollView>
        </View>

        {/* Breathing Exercise */}
        <Animated.View entering={FadeInUp.delay(600).springify()}>
          <TouchableOpacity style={st.breathCard} activeOpacity={0.8}>
            <View style={st.breathIconWrap}>
              <Ionicons name="cloudy" size={28} color={Colors.water} />
            </View>
            <View style={st.breathContent}>
              <Text style={st.breathTitle}>4-7-8 Nəfəs Məşqi</Text>
              <Text style={st.breathDesc}>5 dəqiqə · Stressi azaldır, yuxunu yaxşılaşdırır</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textLight} />
          </TouchableOpacity>
        </Animated.View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingBottom: 20 },
  
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: Spacing.xl, paddingTop: 12, marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '700', color: Colors.text },
  subtitle: { fontSize: 14, color: Colors.textSecondary, marginTop: 4 },
  streakBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.warningLight, paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.pill },
  streakText: { fontSize: 14, fontWeight: '700', color: Colors.warning },
  
  weekProgress: { marginHorizontal: Spacing.xl, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 16, marginBottom: 16, ...Shadows.sm },
  weekProgressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  weekProgressTitle: { fontSize: 14, fontWeight: '600', color: Colors.text },
  weekProgressPercent: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  weekProgressBar: { height: 8, backgroundColor: Colors.borderLight, borderRadius: 4, overflow: 'hidden' },
  weekProgressFill: { height: '100%', backgroundColor: Colors.primary, borderRadius: 4 },
  
  weekRow: { paddingHorizontal: Spacing.xl, gap: 10, marginBottom: 20 },
  dayBtn: { alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, borderRadius: Radius.lg, backgroundColor: Colors.card, minWidth: 48 },
  dayBtnActive: { backgroundColor: Colors.button },
  dayText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  dayTextActive: { color: '#FFF' },
  dayIndicator: { width: 20, height: 20, borderRadius: 10, backgroundColor: Colors.borderLight, marginTop: 8, justifyContent: 'center', alignItems: 'center' },
  dayIndicatorDone: { backgroundColor: Colors.success },
  dayIndicatorRest: { backgroundColor: Colors.successLight },
  dayIndicatorActive: { borderWidth: 2, borderColor: Colors.primary, backgroundColor: 'transparent' },
  
  workoutCard: { marginHorizontal: Spacing.xl, backgroundColor: Colors.card, borderRadius: Radius.xxl, padding: 20, marginBottom: 20, ...Shadows.md },
  workoutHeader: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },
  workoutIconWrap: { width: 56, height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  workoutInfo: { flex: 1 },
  workoutTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  workoutMetaRow: { flexDirection: 'row', gap: 16, marginTop: 6 },
  workoutMetaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  workoutMetaText: { fontSize: 13, color: Colors.textSecondary },
  completedBadge: {},
  
  muscleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  muscleChip: { backgroundColor: Colors.primaryLight, borderRadius: Radius.pill, paddingVertical: 6, paddingHorizontal: 12 },
  muscleText: { fontSize: 12, fontWeight: '600', color: Colors.button },
  
  equipRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  equipText: { fontSize: 13, color: Colors.textSecondary },
  
  exerciseCard: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderTopWidth: 1, borderTopColor: Colors.borderLight },
  exerciseCardDone: { opacity: 0.6 },
  exerciseNum: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
  exerciseNumDone: { backgroundColor: Colors.success },
  exerciseNumText: { fontSize: 14, fontWeight: '700', color: Colors.button },
  exerciseInfo: { flex: 1 },
  exerciseName: { fontSize: 15, fontWeight: '600', color: Colors.text },
  exerciseNameDone: { textDecorationLine: 'line-through', color: Colors.textSecondary },
  exerciseMeta: { flexDirection: 'row', gap: 12, marginTop: 4 },
  exerciseMetaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  exerciseMetaText: { fontSize: 12, color: Colors.textSecondary },
  exercisePlayBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primaryLight, justifyContent: 'center', alignItems: 'center' },
  
  restCard: { alignItems: 'center', paddingVertical: 32, gap: 12 },
  restTitle: { fontSize: 20, fontWeight: '700', color: Colors.success },
  restText: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, paddingHorizontal: 20 },
  
  startBtn: { flexDirection: 'row', backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 16, justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 8 },
  startBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
  
  quickActionsSection: { marginBottom: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: Colors.text, paddingHorizontal: Spacing.xl, marginBottom: 14 },
  quickActionsRow: { paddingHorizontal: Spacing.xl, gap: 12 },
  quickActionCard: { width: 100, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 16, alignItems: 'center', ...Shadows.sm },
  quickActionIcon: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  quickActionLabel: { fontSize: 13, fontWeight: '600', color: Colors.text },
  quickActionDuration: { fontSize: 11, color: Colors.textSecondary, marginTop: 4 },
  
  videoSection: { marginBottom: 20 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.xl, marginBottom: 14 },
  sectionLink: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  videoRow: { paddingHorizontal: Spacing.xl, gap: 14 },
  videoCard: { width: 200, backgroundColor: Colors.card, borderRadius: Radius.xl, overflow: 'hidden', ...Shadows.sm },
  videoThumb: { height: 120, backgroundColor: Colors.button, justifyContent: 'center', alignItems: 'center' },
  videoPlayBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  videoInfo: { padding: 12 },
  videoTitle: { fontSize: 14, fontWeight: '600', color: Colors.text },
  videoMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  videoMetaText: { fontSize: 12, color: Colors.textSecondary },
  videoDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: Colors.textLight, marginHorizontal: 8 },
  
  breathCard: { marginHorizontal: Spacing.xl, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, ...Shadows.sm },
  breathIconWrap: { width: 52, height: 52, borderRadius: 26, backgroundColor: Colors.waterLight, justifyContent: 'center', alignItems: 'center' },
  breathContent: { flex: 1 },
  breathTitle: { fontSize: 15, fontWeight: '600', color: Colors.text },
  breathDesc: { fontSize: 13, color: Colors.textSecondary, marginTop: 4 },
  
  // Timer Modal
  timerContainer: { flex: 1, backgroundColor: Colors.background },
  timerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.xl, paddingVertical: 12 },
  timerCloseBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  timerTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  timerBody: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.xl },
  timerRingWrap: { position: 'relative', width: 200, height: 200, marginBottom: 32 },
  timerCenter: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  timerTime: { fontSize: 48, fontWeight: '700', color: Colors.text },
  timerLabel: { fontSize: 14, color: Colors.textSecondary, marginTop: 4 },
  timerStats: { flexDirection: 'row', gap: 48, marginBottom: 32 },
  timerStat: { alignItems: 'center' },
  timerStatVal: { fontSize: 24, fontWeight: '700', color: Colors.text },
  timerStatLabel: { fontSize: 13, color: Colors.textSecondary, marginTop: 4 },
  currentExercise: { backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 20, width: '100%', alignItems: 'center' },
  currentExerciseLabel: { fontSize: 13, color: Colors.textSecondary, marginBottom: 8 },
  currentExerciseName: { fontSize: 20, fontWeight: '700', color: Colors.text },
  currentExerciseMeta: { fontSize: 15, color: Colors.primary, marginTop: 8 },
  timerActions: { flexDirection: 'row', paddingHorizontal: Spacing.xl, paddingBottom: 32, gap: 12 },
  timerPauseBtn: { width: 60, height: 60, borderRadius: 30, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center', ...Shadows.sm },
  timerNextBtn: { flex: 1, flexDirection: 'row', backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 18, justifyContent: 'center', alignItems: 'center', gap: 10 },
  timerNextText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
});
