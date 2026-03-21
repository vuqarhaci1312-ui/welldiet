import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Modal, Platform, Image, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn, FadeInDown, FadeInUp, FadeInRight, useSharedValue, useAnimatedStyle, withSpring, withTiming, withSequence, withRepeat, Easing } from 'react-native-reanimated';
import { Colors, Spacing, Radius } from '../../src/utils/theme';
import { api } from '../../src/utils/api';

const { width: SW, height: SH } = Dimensions.get('window');
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

const dayNames = ['B.e.', 'Ç.a.', 'Ç.', 'C.a.', 'C.', 'Ş.', 'B.'];
const typeIcons: any = { strength: 'barbell', cardio: 'heart', rest: 'leaf', flexibility: 'body', hiit: 'flash', yoga: 'body' };
const typeColors: any = { strength: '#8B5CF6', cardio: '#EF4444', rest: '#10B981', flexibility: '#3B82F6', hiit: '#F59E0B', yoga: '#EC4899' };
const typeLabels: any = { strength: 'Güc', cardio: 'Kardio', rest: 'İstirahət', flexibility: 'Çeviklik', hiit: 'HIIT', yoga: 'Yoga' };

// Animated Progress Ring
function ProgressRing({ size, strokeWidth, progress, colors }: { size: number; strokeWidth: number; progress: number; colors: string[] }) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(progress, 1) * circ);
  return (
    <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
      <Defs>
        <LinearGradient id="fitGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor={colors[0]} />
          <Stop offset="100%" stopColor={colors[1]} />
        </LinearGradient>
      </Defs>
      <Circle cx={size/2} cy={size/2} r={r} stroke={Colors.borderLight} strokeWidth={strokeWidth} fill="none" />
      <Circle cx={size/2} cy={size/2} r={r} stroke="url(#fitGrad)" strokeWidth={strokeWidth} fill="none" strokeDasharray={`${circ}`} strokeDashoffset={offset} strokeLinecap="round" />
    </Svg>
  );
}

// Workout Category Card
function CategoryCard({ icon, title, count, color, onPress, delay }: any) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  
  return (
    <Animated.View entering={FadeInUp.delay(delay).springify()}>
      <AnimatedTouchable 
        style={[st.categoryCard, animStyle]}
        onPressIn={() => { scale.value = withSpring(0.95); }}
        onPressOut={() => { scale.value = withSpring(1); }}
        onPress={() => { if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress?.(); }}
        activeOpacity={1}
      >
        <View style={[st.categoryIcon, { backgroundColor: color + '20' }]}>
          <Ionicons name={icon} size={24} color={color} />
        </View>
        <Text style={st.categoryTitle}>{title}</Text>
        <Text style={st.categoryCount}>{count} məşq</Text>
      </AnimatedTouchable>
    </Animated.View>
  );
}

// Exercise Item with animation
function ExerciseItem({ exercise, index, onComplete, isCompleted }: any) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }], opacity: isCompleted ? 0.5 : 1 }));
  
  return (
    <Animated.View entering={FadeInUp.delay(400 + index * 80).springify()}>
      <AnimatedTouchable 
        style={[st.exerciseItem, animStyle]}
        onPressIn={() => { scale.value = withSpring(0.98); }}
        onPressOut={() => { scale.value = withSpring(1); }}
        onPress={() => {
          if (!isCompleted) {
            if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onComplete();
          }
        }}
        activeOpacity={1}
      >
        <View style={[st.exerciseNum, isCompleted && st.exerciseNumDone]}>
          {isCompleted ? (
            <Ionicons name="checkmark" size={14} color="#FFF" />
          ) : (
            <Text style={st.exerciseNumText}>{index + 1}</Text>
          )}
        </View>
        <View style={st.exerciseInfo}>
          <Text style={[st.exerciseName, isCompleted && st.exerciseNameDone]}>{exercise.name}</Text>
          <View style={st.exerciseMeta}>
            <View style={st.exerciseMetaItem}>
              <Ionicons name="layers-outline" size={12} color={Colors.textSecondary} />
              <Text style={st.exerciseMetaText}>{exercise.sets} set</Text>
            </View>
            <View style={st.exerciseMetaItem}>
              <Ionicons name="repeat-outline" size={12} color={Colors.textSecondary} />
              <Text style={st.exerciseMetaText}>{exercise.reps} təkrar</Text>
            </View>
            {exercise.weight > 0 && (
              <View style={st.exerciseMetaItem}>
                <Ionicons name="barbell-outline" size={12} color={Colors.textSecondary} />
                <Text style={st.exerciseMetaText}>{exercise.weight} kq</Text>
              </View>
            )}
          </View>
        </View>
        <TouchableOpacity style={st.exercisePlayBtn}>
          <Ionicons name="play" size={14} color={Colors.primary} />
        </TouchableOpacity>
      </AnimatedTouchable>
    </Animated.View>
  );
}

// Video Card
function VideoCard({ video, index }: { video: any; index: number }) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View entering={FadeInRight.delay(600 + index * 100).springify()}>
      <AnimatedTouchable 
        style={[st.videoCard, animStyle]}
        onPressIn={() => { scale.value = withSpring(0.96); }}
        onPressOut={() => { scale.value = withSpring(1); }}
        onPress={() => { if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
        activeOpacity={1}
      >
        <View style={st.videoThumb}>
          <Image source={{ uri: video.image }} style={st.videoThumbImg} />
          <View style={st.videoPlayOverlay}>
            <View style={st.videoPlayBtn}>
              <Ionicons name="play" size={24} color="#FFF" />
            </View>
          </View>
          <View style={st.videoDuration}>
            <Text style={st.videoDurationText}>{video.duration}</Text>
          </View>
        </View>
        <View style={st.videoInfo}>
          <Text style={st.videoTitle} numberOfLines={2}>{video.title}</Text>
          <View style={st.videoMeta}>
            <Text style={st.videoMetaText}>{video.calories} kkal</Text>
            <View style={st.videoMetaDot} />
            <Text style={[st.videoMetaText, { color: video.levelColor }]}>{video.level}</Text>
          </View>
        </View>
      </AnimatedTouchable>
    </Animated.View>
  );
}

// Timer Modal
function TimerModal({ visible, workout, onClose, onComplete }: any) {
  const [seconds, setSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(true);
  const [currentExercise, setCurrentExercise] = useState(0);
  const [isResting, setIsResting] = useState(false);
  const [restSeconds, setRestSeconds] = useState(0);
  const intervalRef = useRef<any>(null);
  const pulseAnim = useSharedValue(1);
  
  useEffect(() => {
    if (visible) {
      pulseAnim.value = withRepeat(
        withSequence(
          withTiming(1.1, { duration: 500 }),
          withTiming(1, { duration: 500 })
        ),
        -1,
        true
      );
    }
  }, [visible]);

  useEffect(() => {
    if (visible && isRunning && !isResting) {
      intervalRef.current = setInterval(() => setSeconds(s => s + 1), 1000);
    } else if (visible && isResting) {
      intervalRef.current = setInterval(() => {
        setRestSeconds(s => {
          if (s <= 1) {
            setIsResting(false);
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [visible, isRunning, isResting]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseAnim.value }],
  }));

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = workout?.exercises ? currentExercise / workout.exercises.length : 0;
  const totalExercises = workout?.exercises?.length || 0;

  function startRest() {
    setRestSeconds(60);
    setIsResting(true);
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  function nextExercise() {
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (currentExercise < totalExercises - 1) {
      setCurrentExercise(c => c + 1);
      startRest();
    }
  }

  function finishWorkout() {
    if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onComplete(seconds, Math.round(seconds / 60 * 8));
  }

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
      <SafeAreaView style={st.timerContainer}>
        <View style={st.timerHeader}>
          <TouchableOpacity style={st.timerCloseBtn} onPress={onClose}>
            <Ionicons name="close" size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={st.timerTitle}>{workout?.title}</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Rest Overlay */}
        {isResting && (
          <View style={st.restOverlay}>
            <Animated.View style={[st.restCircle, pulseStyle]}>
              <Text style={st.restTime}>{restSeconds}</Text>
              <Text style={st.restLabel}>saniyə</Text>
            </Animated.View>
            <Text style={st.restTitle}>İstirahət vaxtı</Text>
            <TouchableOpacity style={st.skipRestBtn} onPress={() => setIsResting(false)}>
              <Text style={st.skipRestText}>Keç</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={st.timerBody}>
          {/* Progress Ring */}
          <View style={st.timerRingWrap}>
            <ProgressRing size={180} strokeWidth={14} progress={progress} colors={['#C5E84D', '#10B981']} />
            <View style={st.timerCenter}>
              <Text style={st.timerTime}>{formatTime(seconds)}</Text>
              <Text style={st.timerLabel}>Keçən vaxt</Text>
            </View>
          </View>

          {/* Stats Row */}
          <View style={st.timerStatsRow}>
            <View style={st.timerStat}>
              <Ionicons name="fitness" size={20} color={Colors.purple} />
              <Text style={st.timerStatVal}>{currentExercise}/{totalExercises}</Text>
              <Text style={st.timerStatLabel}>Hərəkət</Text>
            </View>
            <View style={st.timerStatDivider} />
            <View style={st.timerStat}>
              <Ionicons name="flame" size={20} color={Colors.coral} />
              <Text style={st.timerStatVal}>~{Math.round(seconds / 60 * 8)}</Text>
              <Text style={st.timerStatLabel}>Kalori</Text>
            </View>
            <View style={st.timerStatDivider} />
            <View style={st.timerStat}>
              <Ionicons name="heart" size={20} color={Colors.error} />
              <Text style={st.timerStatVal}>128</Text>
              <Text style={st.timerStatLabel}>BPM</Text>
            </View>
          </View>

          {/* Current Exercise */}
          {workout?.exercises && currentExercise < totalExercises && (
            <View style={st.currentExerciseCard}>
              <View style={st.currentExerciseHeader}>
                <View style={st.currentExerciseNum}>
                  <Text style={st.currentExerciseNumText}>{currentExercise + 1}</Text>
                </View>
                <View>
                  <Text style={st.currentExerciseLabel}>Cari hərəkət</Text>
                  <Text style={st.currentExerciseName}>{workout.exercises[currentExercise]?.name}</Text>
                </View>
              </View>
              <View style={st.currentExerciseMeta}>
                <View style={st.currentExerciseMetaItem}>
                  <Ionicons name="layers" size={18} color={Colors.primary} />
                  <Text style={st.currentExerciseMetaVal}>{workout.exercises[currentExercise]?.sets} set</Text>
                </View>
                <View style={st.currentExerciseMetaItem}>
                  <Ionicons name="repeat" size={18} color={Colors.warning} />
                  <Text style={st.currentExerciseMetaVal}>{workout.exercises[currentExercise]?.reps} təkrar</Text>
                </View>
                {workout.exercises[currentExercise]?.weight > 0 && (
                  <View style={st.currentExerciseMetaItem}>
                    <Ionicons name="barbell" size={18} color={Colors.purple} />
                    <Text style={st.currentExerciseMetaVal}>{workout.exercises[currentExercise]?.weight} kq</Text>
                  </View>
                )}
              </View>
            </View>
          )}
        </View>

        {/* Bottom Actions */}
        <View style={st.timerActions}>
          <TouchableOpacity style={st.timerPauseBtn} onPress={() => setIsRunning(!isRunning)}>
            <Ionicons name={isRunning ? 'pause' : 'play'} size={24} color={Colors.text} />
          </TouchableOpacity>
          
          {currentExercise < totalExercises - 1 ? (
            <TouchableOpacity style={st.timerNextBtn} onPress={nextExercise}>
              <Text style={st.timerNextText}>Növbəti hərəkət</Text>
              <Ionicons name="arrow-forward" size={20} color="#FFF" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={[st.timerNextBtn, { backgroundColor: Colors.success }]} onPress={finishWorkout}>
              <Text style={st.timerNextText}>Məşqi bitir</Text>
              <Ionicons name="checkmark" size={20} color="#FFF" />
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

// Sample video data
const videos = [
  { id: 1, title: 'Tam bədən HIIT məşqi', duration: '30:00', calories: 320, level: 'Orta', levelColor: Colors.warning, image: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400' },
  { id: 2, title: 'Yuxarı bədən gücü', duration: '25:00', calories: 240, level: 'Ağır', levelColor: Colors.error, image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400' },
  { id: 3, title: 'Yoqa və uzanma', duration: '20:00', calories: 120, level: 'Yüngül', levelColor: Colors.success, image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400' },
  { id: 4, title: 'Kardio yanma', duration: '35:00', calories: 380, level: 'Orta', levelColor: Colors.warning, image: 'https://images.unsplash.com/photo-1538805060514-97d9cc17730c?w=400' },
];

export default function FitnessScreen() {
  const [plan, setPlan] = useState<any[]>([]);
  const [selectedDay, setSelectedDay] = useState(new Date().getDay() === 0 ? 6 : new Date().getDay() - 1);
  const [refreshing, setRefreshing] = useState(false);
  const [timerVisible, setTimerVisible] = useState(false);
  const [completedExercises, setCompletedExercises] = useState<Set<number>>(new Set());

  const loadData = useCallback(async () => {
    try { const p = await api.getFitnessPlan(); setPlan(p); } catch {}
  }, []);

  useEffect(() => { loadData(); }, []);
  async function onRefresh() { setRefreshing(true); await loadData(); setRefreshing(false); }

  const todayWorkout = plan[selectedDay];
  const weekProgress = plan.filter(p => p?.completed).length;
  const workoutColor = typeColors[todayWorkout?.type] || Colors.purple;

  return (
    <SafeAreaView style={st.container}>
      {/* Timer Modal */}
      <TimerModal 
        visible={timerVisible} 
        workout={todayWorkout}
        onClose={() => setTimerVisible(false)}
        onComplete={async (duration: number, calories: number) => {
          setTimerVisible(false);
          try { await api.completeWorkout(todayWorkout.id, Math.round(duration / 60), calories, 5); loadData(); } catch {}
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
            <Text style={st.subtitle}>Bu həftə {weekProgress}/7 məşq tamamlandı</Text>
          </View>
          <View style={st.headerBadges}>
            <View style={st.streakBadge}>
              <Ionicons name="flame" size={16} color={Colors.warning} />
              <Text style={st.streakText}>12</Text>
            </View>
          </View>
        </Animated.View>

        {/* Week Progress Card */}
        <Animated.View entering={FadeInUp.delay(150).springify()} style={st.weekProgressCard}>
          <View style={st.weekProgressHeader}>
            <Text style={st.weekProgressTitle}>Həftəlik proqres</Text>
            <View style={st.weekProgressRingWrap}>
              <ProgressRing size={48} strokeWidth={5} progress={weekProgress / 7} colors={['#C5E84D', '#10B981']} />
              <Text style={st.weekProgressPercent}>{Math.round((weekProgress / 7) * 100)}%</Text>
            </View>
          </View>
          
          {/* Week Days */}
          <View style={st.weekDaysRow}>
            {dayNames.map((d, i) => {
              const isSelected = selectedDay === i;
              const isCompleted = plan[i]?.completed;
              const isRest = plan[i]?.type === 'rest';
              const dayColor = typeColors[plan[i]?.type] || Colors.textSecondary;
              
              return (
                <TouchableOpacity 
                  key={i}
                  style={[st.weekDay, isSelected && st.weekDaySelected]}
                  onPress={() => { if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSelectedDay(i); }}
                >
                  <Text style={[st.weekDayText, isSelected && st.weekDayTextSelected]}>{d}</Text>
                  <View style={[
                    st.weekDayIndicator,
                    isCompleted && { backgroundColor: Colors.success },
                    isRest && !isCompleted && { backgroundColor: Colors.successLight },
                    isSelected && { borderColor: dayColor, borderWidth: 2 }
                  ]}>
                    {isCompleted && <Ionicons name="checkmark" size={10} color="#FFF" />}
                    {isRest && !isCompleted && <Ionicons name="leaf" size={8} color={Colors.success} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>

        {/* Categories */}
        <View style={st.sectionHeader}>
          <Text style={st.sectionTitle}>Kateqoriyalar</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.categoriesRow}>
          <CategoryCard icon="barbell" title="Güc" count={8} color="#8B5CF6" delay={250} />
          <CategoryCard icon="heart" title="Kardio" count={6} color="#EF4444" delay={300} />
          <CategoryCard icon="flash" title="HIIT" count={4} color="#F59E0B" delay={350} />
          <CategoryCard icon="body" title="Yoga" count={5} color="#EC4899" delay={400} />
        </ScrollView>

        {/* Today's Workout */}
        {todayWorkout && (
          <>
            <View style={st.sectionHeader}>
              <Text style={st.sectionTitle}>Bugünkü məşq</Text>
              <View style={[st.typeBadge, { backgroundColor: workoutColor + '20' }]}>
                <Ionicons name={typeIcons[todayWorkout.type] || 'barbell'} size={14} color={workoutColor} />
                <Text style={[st.typeBadgeText, { color: workoutColor }]}>{typeLabels[todayWorkout.type] || todayWorkout.type}</Text>
              </View>
            </View>

            <Animated.View entering={FadeInUp.delay(300).springify()} style={st.workoutCard}>
              {todayWorkout.type === 'rest' ? (
                <View style={st.restDayCard}>
                  <View style={st.restDayIcon}>
                    <Ionicons name="leaf" size={48} color={Colors.success} />
                  </View>
                  <Text style={st.restDayTitle}>Bərpa Günü</Text>
                  <Text style={st.restDayText}>Bu gün bədəninizə istirahət verin. Yüngül gəzinti, uzanma və ya meditasiya tövsiyə olunur.</Text>
                  <View style={st.restDaySuggestions}>
                    <TouchableOpacity style={st.restDaySuggestion}>
                      <Ionicons name="walk" size={20} color={Colors.success} />
                      <Text style={st.restDaySuggestionText}>Gəzinti</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={st.restDaySuggestion}>
                      <Ionicons name="body" size={20} color={Colors.water} />
                      <Text style={st.restDaySuggestionText}>Uzanma</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={st.restDaySuggestion}>
                      <Ionicons name="cloudy" size={20} color={Colors.purple} />
                      <Text style={st.restDaySuggestionText}>Meditasiya</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <>
                  {/* Workout Header */}
                  <View style={st.workoutHeader}>
                    <View style={[st.workoutIconWrap, { backgroundColor: workoutColor + '20' }]}>
                      <Ionicons name={typeIcons[todayWorkout.type] || 'barbell'} size={28} color={workoutColor} />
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
                        <View style={st.workoutMetaItem}>
                          <Ionicons name="fitness-outline" size={14} color={Colors.textSecondary} />
                          <Text style={st.workoutMetaText}>{todayWorkout.exercises?.length || 0} hərəkət</Text>
                        </View>
                      </View>
                    </View>
                    {todayWorkout.completed && (
                      <View style={st.completedBadge}>
                        <Ionicons name="checkmark-circle" size={28} color={Colors.success} />
                      </View>
                    )}
                  </View>

                  {/* Muscle Groups */}
                  {todayWorkout.muscles?.length > 0 && (
                    <View style={st.musclesRow}>
                      {todayWorkout.muscles.map((m: string, i: number) => (
                        <View key={i} style={st.muscleChip}>
                          <Text style={st.muscleText}>{m}</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Exercises */}
                  {todayWorkout.exercises?.map((ex: any, i: number) => (
                    <ExerciseItem 
                      key={i} 
                      exercise={ex} 
                      index={i} 
                      isCompleted={completedExercises.has(i)}
                      onComplete={() => setCompletedExercises(prev => new Set(prev).add(i))}
                    />
                  ))}

                  {/* Start Button */}
                  {!todayWorkout.completed && (
                    <TouchableOpacity 
                      style={[st.startBtn, { backgroundColor: workoutColor }]}
                      onPress={() => { if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); setTimerVisible(true); }}
                    >
                      <Ionicons name="play" size={20} color="#FFF" />
                      <Text style={st.startBtnText}>Məşqə başla</Text>
                    </TouchableOpacity>
                  )}
                </>
              )}
            </Animated.View>
          </>
        )}

        {/* Video Library */}
        <View style={st.sectionHeader}>
          <Text style={st.sectionTitle}>Məşq videoları</Text>
          <TouchableOpacity>
            <Text style={st.sectionLink}>Hamısı →</Text>
          </TouchableOpacity>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.videosRow}>
          {videos.map((video, index) => (
            <VideoCard key={video.id} video={video} index={index} />
          ))}
        </ScrollView>

        {/* Breathing Exercise */}
        <Animated.View entering={FadeInUp.delay(700).springify()}>
          <TouchableOpacity style={st.breathingCard}>
            <View style={st.breathingIconWrap}>
              <Ionicons name="cloudy" size={28} color={Colors.water} />
            </View>
            <View style={st.breathingContent}>
              <Text style={st.breathingTitle}>4-7-8 Nəfəs Məşqi</Text>
              <Text style={st.breathingDesc}>5 dəqiqə · Stressi azaldır</Text>
            </View>
            <View style={st.breathingArrow}>
              <Ionicons name="play" size={16} color="#FFF" />
            </View>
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
  headerBadges: { flexDirection: 'row', gap: 8 },
  streakBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.warningLight, paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radius.pill },
  streakText: { fontSize: 14, fontWeight: '700', color: Colors.warning },
  
  weekProgressCard: { marginHorizontal: Spacing.xl, backgroundColor: Colors.card, borderRadius: Radius.xxl, padding: 20, marginBottom: 20 },
  weekProgressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  weekProgressTitle: { fontSize: 16, fontWeight: '600', color: Colors.text },
  weekProgressRingWrap: { position: 'relative', width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
  weekProgressPercent: { position: 'absolute', fontSize: 11, fontWeight: '700', color: Colors.text },
  weekDaysRow: { flexDirection: 'row', justifyContent: 'space-between' },
  weekDay: { alignItems: 'center', paddingVertical: 8, paddingHorizontal: 8 },
  weekDaySelected: { backgroundColor: Colors.background, borderRadius: Radius.lg },
  weekDayText: { fontSize: 12, fontWeight: '500', color: Colors.textSecondary, marginBottom: 8 },
  weekDayTextSelected: { color: Colors.text, fontWeight: '600' },
  weekDayIndicator: { width: 24, height: 24, borderRadius: 12, backgroundColor: Colors.borderLight, justifyContent: 'center', alignItems: 'center' },
  
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.xl, marginBottom: 12, marginTop: 4 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  sectionLink: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  typeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.pill },
  typeBadgeText: { fontSize: 12, fontWeight: '600' },
  
  categoriesRow: { paddingHorizontal: Spacing.xl, gap: 12, marginBottom: 20 },
  categoryCard: { width: 90, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 14, alignItems: 'center' },
  categoryIcon: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  categoryTitle: { fontSize: 13, fontWeight: '600', color: Colors.text },
  categoryCount: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  
  workoutCard: { marginHorizontal: Spacing.xl, backgroundColor: Colors.card, borderRadius: Radius.xxl, padding: 20, marginBottom: 20 },
  workoutHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  workoutIconWrap: { width: 56, height: 56, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  workoutInfo: { flex: 1 },
  workoutTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  workoutMetaRow: { flexDirection: 'row', gap: 14, marginTop: 6 },
  workoutMetaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  workoutMetaText: { fontSize: 12, color: Colors.textSecondary },
  completedBadge: {},
  
  musclesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  muscleChip: { backgroundColor: Colors.primaryLight, borderRadius: Radius.pill, paddingVertical: 5, paddingHorizontal: 12 },
  muscleText: { fontSize: 12, fontWeight: '600', color: Colors.button },
  
  exerciseItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderTopWidth: 1, borderTopColor: Colors.borderLight },
  exerciseNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  exerciseNumDone: { backgroundColor: Colors.success },
  exerciseNumText: { fontSize: 12, fontWeight: '700', color: Colors.button },
  exerciseInfo: { flex: 1 },
  exerciseName: { fontSize: 14, fontWeight: '600', color: Colors.text },
  exerciseNameDone: { textDecorationLine: 'line-through', color: Colors.textSecondary },
  exerciseMeta: { flexDirection: 'row', gap: 12, marginTop: 4 },
  exerciseMetaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  exerciseMetaText: { fontSize: 11, color: Colors.textSecondary },
  exercisePlayBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.primaryLight, justifyContent: 'center', alignItems: 'center' },
  
  startBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, borderRadius: Radius.xl, paddingVertical: 16, marginTop: 8 },
  startBtnText: { fontSize: 17, fontWeight: '700', color: '#FFF' },
  
  restDayCard: { alignItems: 'center', padding: 20 },
  restDayIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.successLight, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  restDayTitle: { fontSize: 22, fontWeight: '700', color: Colors.success, marginBottom: 8 },
  restDayText: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: 20 },
  restDaySuggestions: { flexDirection: 'row', gap: 12 },
  restDaySuggestion: { alignItems: 'center', backgroundColor: Colors.background, borderRadius: Radius.lg, padding: 16, width: 80 },
  restDaySuggestionText: { fontSize: 12, fontWeight: '500', color: Colors.text, marginTop: 8 },
  
  videosRow: { paddingHorizontal: Spacing.xl, gap: 14, marginBottom: 20 },
  videoCard: { width: 200, backgroundColor: Colors.card, borderRadius: Radius.xl, overflow: 'hidden' },
  videoThumb: { height: 120, position: 'relative' },
  videoThumbImg: { width: '100%', height: '100%' },
  videoPlayOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' },
  videoPlayBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.3)', justifyContent: 'center', alignItems: 'center' },
  videoDuration: { position: 'absolute', bottom: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.7)', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  videoDurationText: { fontSize: 11, fontWeight: '600', color: '#FFF' },
  videoInfo: { padding: 12 },
  videoTitle: { fontSize: 14, fontWeight: '600', color: Colors.text },
  videoMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  videoMetaText: { fontSize: 12, color: Colors.textSecondary },
  videoMetaDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: Colors.border, marginHorizontal: 8 },
  
  breathingCard: { marginHorizontal: Spacing.xl, backgroundColor: Colors.waterLight, borderRadius: Radius.xxl, padding: 16, flexDirection: 'row', alignItems: 'center' },
  breathingIconWrap: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  breathingContent: { flex: 1 },
  breathingTitle: { fontSize: 15, fontWeight: '600', color: Colors.text },
  breathingDesc: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  breathingArrow: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.water, justifyContent: 'center', alignItems: 'center' },
  
  // Timer Modal
  timerContainer: { flex: 1, backgroundColor: Colors.background },
  timerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.xl, paddingVertical: 12 },
  timerCloseBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center' },
  timerTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  timerBody: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.xl },
  timerRingWrap: { position: 'relative', width: 180, height: 180, marginBottom: 32 },
  timerCenter: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  timerTime: { fontSize: 42, fontWeight: '700', color: Colors.text },
  timerLabel: { fontSize: 14, color: Colors.textSecondary },
  timerStatsRow: { flexDirection: 'row', backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 16, marginBottom: 24 },
  timerStat: { flex: 1, alignItems: 'center', gap: 6 },
  timerStatVal: { fontSize: 20, fontWeight: '700', color: Colors.text },
  timerStatLabel: { fontSize: 12, color: Colors.textSecondary },
  timerStatDivider: { width: 1, height: '100%', backgroundColor: Colors.border },
  currentExerciseCard: { backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 20, width: '100%' },
  currentExerciseHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  currentExerciseNum: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  currentExerciseNumText: { fontSize: 16, fontWeight: '700', color: Colors.button },
  currentExerciseLabel: { fontSize: 12, color: Colors.textSecondary },
  currentExerciseName: { fontSize: 18, fontWeight: '700', color: Colors.text },
  currentExerciseMeta: { flexDirection: 'row', justifyContent: 'space-around' },
  currentExerciseMetaItem: { alignItems: 'center', gap: 6 },
  currentExerciseMetaVal: { fontSize: 14, fontWeight: '600', color: Colors.text },
  timerActions: { flexDirection: 'row', paddingHorizontal: Spacing.xl, paddingBottom: 32, gap: 12 },
  timerPauseBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center' },
  timerNextBtn: { flex: 1, flexDirection: 'row', backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 18, justifyContent: 'center', alignItems: 'center', gap: 10 },
  timerNextText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
  
  restOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center', zIndex: 100 },
  restCircle: { width: 160, height: 160, borderRadius: 80, backgroundColor: Colors.success, justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  restTime: { fontSize: 56, fontWeight: '700', color: '#FFF' },
  restLabel: { fontSize: 16, color: 'rgba(255,255,255,0.8)' },
  restTitle: { fontSize: 24, fontWeight: '700', color: '#FFF', marginBottom: 16 },
  skipRestBtn: { paddingVertical: 12, paddingHorizontal: 32, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: Radius.pill },
  skipRestText: { fontSize: 16, fontWeight: '600', color: '#FFF' },
});
