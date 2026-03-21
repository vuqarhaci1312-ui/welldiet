import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, RefreshControl, Dimensions, Modal, TextInput, Image, Platform, KeyboardAvoidingView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import Animated, { 
  FadeIn, FadeInDown, FadeInUp, FadeInRight, 
  useSharedValue, useAnimatedStyle, withSpring, withTiming,
  interpolate, Extrapolation, runOnJS
} from 'react-native-reanimated';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { Colors, Spacing, Radius, Shadows } from '../../src/utils/theme';
import { api } from '../../src/utils/api';

const { width: SW, height: SH } = Dimensions.get('window');
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

const storyData = [
  { id: 'today', label: 'Bu gün', image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=200', color: '#C5E84D', gradient: ['#C5E84D', '#A8CC2A'], content: 'Bu gün 1.340 kkal istehlak etdiniz, 6.240 addım atdınız və 3 stəkan su içdiniz.' },
  { id: 'delivery', label: 'Çatdırılma', image: 'https://images.unsplash.com/photo-1526367790999-0150786686a2?w=200', color: '#3B82F6', gradient: ['#3B82F6', '#2563EB'], content: 'Nahar yeməyiniz yola düşdü! Çatdırılma vaxtı: 12:30' },
  { id: 'dietitian', label: 'Dietoloq', image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=200', color: '#10B981', gradient: ['#10B981', '#059669'], content: 'Dr. Aytən: "Bu həftə zülal hədəfinizin 85%-nə çatdınız!"' },
  { id: 'trainer', label: 'Trener', image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=200', color: '#F59E0B', gradient: ['#F59E0B', '#D97706'], content: 'Trener Orxan bu günün proqramını hazırladı: Yuxarı bədən gücü — 45 dəqiqə.' },
  { id: 'tip', label: 'İpucu', image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=200', color: '#8B5CF6', gradient: ['#8B5CF6', '#7C3AED'], content: 'Səhər yeməyini ilk 30 dəqiqə ərzində yeyin.' },
];

// Gradient Ring
function GradientRing({ size, strokeWidth, progress, colors }: { size: number; strokeWidth: number; progress: number; colors: string[] }) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(progress, 1) * circ);
  return (
    <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
      <Defs>
        <LinearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor={colors[0]} />
          <Stop offset="100%" stopColor={colors[1]} />
        </LinearGradient>
      </Defs>
      <Circle cx={size/2} cy={size/2} r={r} stroke="#F3F4F6" strokeWidth={strokeWidth} fill="none" />
      <Circle cx={size/2} cy={size/2} r={r} stroke="url(#grad)" strokeWidth={strokeWidth} fill="none" strokeDasharray={`${circ}`} strokeDashoffset={offset} strokeLinecap="round" />
    </Svg>
  );
}

// Small Progress Ring
function SmallRing({ size, progress, color }: { size: number; progress: number; color: string }) {
  const strokeWidth = 4;
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(progress, 1) * circ);
  return (
    <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
      <Circle cx={size/2} cy={size/2} r={r} stroke={color + '30'} strokeWidth={strokeWidth} fill="none" />
      <Circle cx={size/2} cy={size/2} r={r} stroke={color} strokeWidth={strokeWidth} fill="none" strokeDasharray={`${circ}`} strokeDashoffset={offset} strokeLinecap="round" />
    </Svg>
  );
}

// Story Item with animated ring
function StoryItem({ item, index, onPress, isLoading }: any) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const ringSize = 72;
  const r = (ringSize - 3) / 2;
  const circ = 2 * Math.PI * r;

  return (
    <Animated.View entering={FadeInDown.delay(index * 80)}>
      <AnimatedTouchable 
        style={[st.storyItem, animStyle]} 
        onPress={() => { if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
        onPressIn={() => { scale.value = withSpring(0.95); }}
        onPressOut={() => { scale.value = withSpring(1); }}
        activeOpacity={1}
      >
        <View style={st.storyRingWrap}>
          <Svg width={ringSize} height={ringSize} style={[StyleSheet.absoluteFill, { transform: [{ rotate: '-90deg' }] }]}>
            <Defs>
              <LinearGradient id={`sg${index}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor={item.gradient[0]} />
                <Stop offset="100%" stopColor={item.gradient[1]} />
              </LinearGradient>
            </Defs>
            <Circle cx={ringSize/2} cy={ringSize/2} r={r} stroke={`url(#sg${index})`} strokeWidth={3} fill="none" />
          </Svg>
          <Image source={{ uri: item.image }} style={st.storyImage} />
        </View>
        <Text style={st.storyLabel} numberOfLines={1}>{item.label}</Text>
      </AnimatedTouchable>
    </Animated.View>
  );
}

// Quick Action Card
function QuickAction({ icon, label, value, color, onPress, delay }: any) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  
  return (
    <Animated.View entering={FadeInUp.delay(delay).springify()}>
      <AnimatedTouchable 
        style={[st.quickAction, animStyle]}
        onPressIn={() => { scale.value = withSpring(0.95); }}
        onPressOut={() => { scale.value = withSpring(1); }}
        onPress={() => { if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress?.(); }}
        activeOpacity={1}
      >
        <View style={[st.quickActionIcon, { backgroundColor: color + '15' }]}>
          <Ionicons name={icon} size={22} color={color} />
        </View>
        {value !== undefined && <Text style={st.quickActionValue}>{value}</Text>}
        <Text style={st.quickActionLabel}>{label}</Text>
      </AnimatedTouchable>
    </Animated.View>
  );
}

// Mood Selector
function MoodSelector({ selected, onSelect }: { selected: string | null; onSelect: (mood: string) => void }) {
  const moods = [
    { id: 'great', emoji: '😊', label: 'Əla' },
    { id: 'good', emoji: '🙂', label: 'Yaxşı' },
    { id: 'okay', emoji: '😐', label: 'Normal' },
    { id: 'bad', emoji: '😔', label: 'Pis' },
    { id: 'awful', emoji: '😢', label: 'Çox pis' },
  ];
  
  return (
    <View style={st.moodRow}>
      {moods.map((mood, i) => (
        <TouchableOpacity 
          key={mood.id} 
          style={[st.moodBtn, selected === mood.id && st.moodBtnActive]}
          onPress={() => { 
            if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); 
            onSelect(mood.id); 
          }}
        >
          <Text style={st.moodEmoji}>{mood.emoji}</Text>
          <Text style={[st.moodLabel, selected === mood.id && st.moodLabelActive]}>{mood.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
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
  const [storiesLoading, setStoriesLoading] = useState(false);
  const [waterGlasses, setWaterGlasses] = useState(0);
  const [mood, setMood] = useState<string | null>(null);
  const [storyVisible, setStoryVisible] = useState(false);
  const [activeStory, setActiveStory] = useState(0);
  const [weightModal, setWeightModal] = useState(false);
  const [moodModal, setMoodModal] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const storyProgress = useSharedValue(0);
  const storyTimer = useRef<any>(null);
  const storyTranslateY = useSharedValue(0);

  const loadData = useCallback(async () => {
    setStoriesLoading(true);
    try {
      const [d, m, p] = await Promise.all([api.getToday(), api.getTodayMeals(), api.getProfile()]);
      setDaily(d); setMeals(m); setProfile(p);
      setWaterGlasses(Math.floor(d.water_glasses || 0));
      setMood(d.mood || null);
    } catch {}
    setTimeout(() => setStoriesLoading(false), 1000);
  }, []);

  useEffect(() => { loadData(); }, []);
  
  async function onRefresh() { 
    setRefreshing(true); 
    setStoriesLoading(true);
    await loadData(); 
    setRefreshing(false); 
  }

  async function addWater() {
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try { const r = await api.logWater(250); setDaily(r); setWaterGlasses(Math.floor(r.water_glasses || 0)); } catch {}
  }

  async function saveMood(selectedMood: string) {
    setMood(selectedMood);
    if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setMoodModal(false);
    try { await api.logMood(selectedMood); } catch {}
  }

  function openStory(idx: number) {
    setActiveStory(idx);
    storyTranslateY.value = 0;
    setStoryVisible(true);
    startStoryTimer();
  }

  function startStoryTimer() {
    storyProgress.value = 0;
    if (storyTimer.current) clearTimeout(storyTimer.current);
    storyProgress.value = withTiming(1, { duration: 6000 });
    storyTimer.current = setTimeout(() => {
      if (activeStory < storyData.length - 1) {
        setActiveStory(prev => prev + 1);
        startStoryTimer();
      } else closeStory();
    }, 6000);
  }

  function closeStory() {
    if (storyTimer.current) clearTimeout(storyTimer.current);
    storyProgress.value = 0;
    setStoryVisible(false);
  }

  function nextStory() {
    if (storyTimer.current) clearTimeout(storyTimer.current);
    if (activeStory < storyData.length - 1) { setActiveStory(prev => prev + 1); startStoryTimer(); } 
    else closeStory();
  }

  function prevStory() {
    if (storyTimer.current) clearTimeout(storyTimer.current);
    if (activeStory > 0) { setActiveStory(prev => prev - 1); startStoryTimer(); }
  }

  const swipeGesture = Gesture.Pan()
    .onUpdate((e) => { if (e.translationY < 0) storyTranslateY.value = e.translationY; })
    .onEnd((e) => {
      if (e.translationY < -100) { storyTranslateY.value = withTiming(-SH, { duration: 200 }); runOnJS(closeStory)(); }
      else storyTranslateY.value = withSpring(0);
    });

  const storyAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: storyTranslateY.value }],
    opacity: interpolate(storyTranslateY.value, [-200, 0], [0.5, 1], Extrapolation.CLAMP),
  }));

  const storyProgressStyle = useAnimatedStyle(() => ({
    width: `${storyProgress.value * 100}%`,
  }));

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
  const dateStr = `${dayNames[now.getDay()]}, ${now.getDate()} ${monthNames[now.getMonth()]}`;
  const calT = daily?.calories_target || 2000;
  const calC = daily?.calories_consumed || 0;
  const calR = Math.max(0, calT - calC);
  const calPercent = Math.round((calC / calT) * 100);
  const proteinPct = (daily?.protein_consumed || 0) / (daily?.protein_target || 120);
  const carbPct = (daily?.carb_consumed || 0) / (daily?.carb_target || 200);
  const fatPct = (daily?.fat_consumed || 0) / (daily?.fat_target || 55);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={st.container}>
        {/* Story Modal */}
        <Modal visible={storyVisible} animationType="fade" transparent>
          <GestureDetector gesture={swipeGesture}>
            <Animated.View style={[st.storyModal, storyAnimStyle]}>
              <Image source={{ uri: storyData[activeStory]?.image?.replace('w=200', 'w=800') }} style={st.storyBg} resizeMode="cover" />
              <View style={st.storyGradient} />
              <SafeAreaView style={st.storyTop}>
                <View style={st.storyProgressRow}>
                  {storyData.map((_, i) => (
                    <View key={i} style={st.storyProgressBg}>
                      {i < activeStory ? <View style={[st.storyProgressFill, { width: '100%' }]} /> :
                       i === activeStory ? <Animated.View style={[st.storyProgressFill, storyProgressStyle]} /> : null}
                    </View>
                  ))}
                </View>
                <View style={st.storyHeaderRow}>
                  <View style={st.storyProfileRow}>
                    <View style={[st.storyProfileRing, { borderColor: storyData[activeStory]?.color }]}>
                      <Image source={{ uri: storyData[activeStory]?.image }} style={st.storyProfileImg} />
                    </View>
                    <View>
                      <Text style={st.storyAuthor}>{storyData[activeStory]?.label}</Text>
                      <Text style={st.storyTime}>6 san</Text>
                    </View>
                  </View>
                  <TouchableOpacity style={st.storyCloseBtn} onPress={closeStory}>
                    <Ionicons name="close" size={28} color="#FFF" />
                  </TouchableOpacity>
                </View>
              </SafeAreaView>
              <View style={st.storyTapZones}>
                <TouchableOpacity style={st.storyTapLeft} onPress={prevStory} activeOpacity={1} />
                <TouchableOpacity style={st.storyTapRight} onPress={nextStory} activeOpacity={1} />
              </View>
              <View style={st.storyContent}>
                <Text style={st.storyContentText}>{storyData[activeStory]?.content}</Text>
                <View style={st.swipeIndicator}>
                  <Ionicons name="chevron-up" size={20} color="rgba(255,255,255,0.6)" />
                  <Text style={st.swipeText}>Bağla</Text>
                </View>
              </View>
            </Animated.View>
          </GestureDetector>
        </Modal>

        {/* Weight Modal */}
        <Modal visible={weightModal} transparent animationType="slide">
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={st.modalOverlay}>
            <Animated.View entering={FadeInUp.springify()} style={st.modalContent}>
              <View style={st.modalHandle} />
              <Text style={st.modalTitle}>Bugünkü çəkiniz</Text>
              <TextInput style={st.modalInput} placeholder="75.5" placeholderTextColor={Colors.textMuted} keyboardType="decimal-pad" value={weightInput} onChangeText={setWeightInput} autoFocus />
              <Text style={st.modalHint}>Kilogram olaraq daxil edin</Text>
              <View style={st.modalBtns}>
                <TouchableOpacity style={st.modalCancelBtn} onPress={() => setWeightModal(false)}>
                  <Text style={st.modalCancelText}>Ləğv et</Text>
                </TouchableOpacity>
                <TouchableOpacity style={st.modalSaveBtn} onPress={saveWeight}>
                  <Text style={st.modalSaveText}>Qeyd et</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </KeyboardAvoidingView>
        </Modal>

        {/* Mood Modal */}
        <Modal visible={moodModal} transparent animationType="slide">
          <View style={st.modalOverlay}>
            <Animated.View entering={FadeInUp.springify()} style={st.modalContent}>
              <View style={st.modalHandle} />
              <Text style={st.modalTitle}>Özünüzü necə hiss edirsiniz?</Text>
              <MoodSelector selected={mood} onSelect={saveMood} />
            </Animated.View>
          </View>
        </Modal>

        <ScrollView 
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={st.scrollContent}
        >
          {/* Header */}
          <Animated.View entering={FadeInDown.delay(100)} style={st.header}>
            <View>
              <Text style={st.dateText}>{dateStr}</Text>
              <Text style={st.greeting}>{getGreeting()},</Text>
              <Text style={st.userName}>{profile?.name || 'İstifadəçi'} 👋</Text>
            </View>
            <View style={st.headerRight}>
              <TouchableOpacity style={st.headerBtn}>
                <Ionicons name="notifications-outline" size={22} color={Colors.text} />
                <View style={st.notifBadge} />
              </TouchableOpacity>
              <TouchableOpacity style={st.avatarBtn} onPress={() => router.push('/profile')}>
                <Image source={require('../../assets/images/logo.png')} style={st.avatarImg} />
              </TouchableOpacity>
            </View>
          </Animated.View>

          {/* Stories */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.storiesRow}>
            {storyData.map((item, index) => (
              <StoryItem key={item.id} item={item} index={index} onPress={() => openStory(index)} isLoading={storiesLoading} />
            ))}
          </ScrollView>

          {/* Today's Summary Card */}
          <Animated.View entering={FadeInUp.delay(200).springify()} style={st.summaryCard}>
            <View style={st.summaryHeader}>
              <Text style={st.summaryTitle}>Bugünkü nəticə</Text>
              <View style={[st.streakBadge, { backgroundColor: Colors.warningLight }]}>
                <Ionicons name="flame" size={14} color={Colors.warning} />
                <Text style={st.streakText}>47 gün</Text>
              </View>
            </View>
            
            {/* Main Calorie Ring */}
            <View style={st.calorieSection}>
              <View style={st.ringWrap}>
                <GradientRing size={130} strokeWidth={12} progress={calC/calT} colors={['#C5E84D', '#10B981']} />
                <View style={st.ringCenter}>
                  <Text style={st.ringVal}>{calR}</Text>
                  <Text style={st.ringLbl}>kkal qalıb</Text>
                </View>
              </View>
              
              <View style={st.macroRings}>
                <View style={st.macroRingItem}>
                  <View style={st.macroRingWrap}>
                    <SmallRing size={44} progress={proteinPct} color={Colors.success} />
                    <Text style={st.macroRingVal}>{daily?.protein_consumed || 0}</Text>
                  </View>
                  <Text style={st.macroRingLabel}>Zülal</Text>
                </View>
                <View style={st.macroRingItem}>
                  <View style={st.macroRingWrap}>
                    <SmallRing size={44} progress={carbPct} color={Colors.warning} />
                    <Text style={st.macroRingVal}>{daily?.carb_consumed || 0}</Text>
                  </View>
                  <Text style={st.macroRingLabel}>Karbo</Text>
                </View>
                <View style={st.macroRingItem}>
                  <View style={st.macroRingWrap}>
                    <SmallRing size={44} progress={fatPct} color={Colors.coral} />
                    <Text style={st.macroRingVal}>{daily?.fat_consumed || 0}</Text>
                  </View>
                  <Text style={st.macroRingLabel}>Yağ</Text>
                </View>
              </View>
            </View>

            {/* Progress bar */}
            <View style={st.calorieProgressWrap}>
              <View style={st.calorieProgressBg}>
                <View style={[st.calorieProgressFill, { width: `${Math.min(calPercent, 100)}%` }]} />
              </View>
              <Text style={st.calorieProgressText}>{calC} / {calT} kkal ({calPercent}%)</Text>
            </View>
          </Animated.View>

          {/* Quick Actions Grid */}
          <View style={st.quickActionsGrid}>
            <QuickAction icon="water" label="Su" value={`${waterGlasses}/8`} color={Colors.water} onPress={addWater} delay={300} />
            <QuickAction icon="footsteps" label="Addım" value={(daily?.steps || 6240).toLocaleString()} color={Colors.primary} delay={350} />
            <QuickAction icon="scale-outline" label="Çəki" value={`${profile?.current_weight || '-'} kq`} color={Colors.warning} onPress={() => setWeightModal(true)} delay={400} />
            <QuickAction icon="happy-outline" label="Əhval" value={mood ? '✓' : '?'} color={Colors.purple} onPress={() => setMoodModal(true)} delay={450} />
          </View>

          {/* Meals Section */}
          <View style={st.sectionHeader}>
            <Text style={st.sectionTitle}>Yeməklər</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/nutrition')}>
              <Text style={st.sectionLink}>Hamısı →</Text>
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.mealsRow}>
            {['breakfast', 'lunch', 'dinner'].map((type, idx) => {
              const meal = meals.find(m => m.type === type);
              const labels: any = { breakfast: 'Səhər', lunch: 'Nahar', dinner: 'Şam' };
              const times: any = { breakfast: '08:00', lunch: '12:00', dinner: '19:00' };
              const isEaten = meal?.status === 'eaten';
              
              return (
                <Animated.View key={type} entering={FadeInRight.delay(500 + idx * 100).springify()}>
                  <TouchableOpacity style={[st.mealCard, isEaten && st.mealCardEaten]} onPress={() => router.push('/(tabs)/nutrition')} activeOpacity={0.8}>
                    {meal?.image ? <Image source={{ uri: meal.image }} style={st.mealCardImg} /> : 
                      <View style={st.mealCardPlaceholder}><Ionicons name="restaurant-outline" size={28} color={Colors.textLight} /></View>}
                    {isEaten && <View style={st.mealCardCheck}><Ionicons name="checkmark" size={12} color="#FFF" /></View>}
                    <View style={st.mealCardContent}>
                      <Text style={st.mealCardType}>{labels[type]}</Text>
                      <Text style={st.mealCardCal}>{meal?.calories || 0} kkal</Text>
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </ScrollView>

          {/* Water Tracker */}
          <Animated.View entering={FadeInUp.delay(600).springify()} style={st.waterCard}>
            <View style={st.waterHeader}>
              <View style={st.waterTitleRow}>
                <Ionicons name="water" size={20} color={Colors.water} />
                <Text style={st.waterTitle}>Su izləyicisi</Text>
              </View>
              <Text style={st.waterCount}>{waterGlasses} / 8</Text>
            </View>
            <View style={st.waterDrops}>
              {Array.from({ length: 8 }).map((_, i) => (
                <TouchableOpacity key={i} onPress={i === waterGlasses ? addWater : undefined} style={st.waterDropBtn}>
                  <Ionicons name={i < waterGlasses ? 'water' : 'water-outline'} size={28} color={i < waterGlasses ? Colors.water : Colors.borderLight} />
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={st.waterAddBtn} onPress={addWater}>
              <Ionicons name="add" size={18} color={Colors.water} />
              <Text style={st.waterAddText}>1 stəkan əlavə et</Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Today's Workout */}
          <Animated.View entering={FadeInUp.delay(700).springify()}>
            <TouchableOpacity style={st.workoutCard} onPress={() => router.push('/(tabs)/fitness')} activeOpacity={0.9}>
              <View style={st.workoutIconWrap}>
                <Ionicons name="barbell" size={24} color={Colors.purple} />
              </View>
              <View style={st.workoutContent}>
                <Text style={st.workoutTitle}>Bugünkü məşq</Text>
                <Text style={st.workoutDesc}>Yuxarı bədən gücü · 45 dəq</Text>
              </View>
              <View style={st.workoutArrow}>
                <Ionicons name="play" size={18} color="#FFF" />
              </View>
            </TouchableOpacity>
          </Animated.View>

          {/* Tip Card */}
          <Animated.View entering={FadeInUp.delay(800).springify()} style={st.tipCard}>
            <Ionicons name="bulb" size={24} color={Colors.warning} />
            <View style={st.tipContent}>
              <Text style={st.tipTitle}>Günün ipucu</Text>
              <Text style={st.tipText}>Yeməkdən 30 dəqiqə əvvəl su için - həzmi yaxşılaşdırır!</Text>
            </View>
          </Animated.View>

          <View style={{ height: 100 }} />
        </ScrollView>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingBottom: 20 },
  
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: Spacing.xl, paddingTop: 8, marginBottom: 16 },
  dateText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '500' },
  greeting: { fontSize: 26, fontWeight: '300', color: Colors.text, marginTop: 2 },
  userName: { fontSize: 26, fontWeight: '700', color: Colors.text },
  headerRight: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  headerBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center' },
  notifBadge: { position: 'absolute', top: 10, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.coral },
  avatarBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.primaryLight, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  avatarImg: { width: 32, height: 32 },
  
  storiesRow: { paddingHorizontal: Spacing.xl, gap: 14, marginBottom: 20 },
  storyItem: { alignItems: 'center', width: 74 },
  storyRingWrap: { width: 72, height: 72, justifyContent: 'center', alignItems: 'center' },
  storyImage: { width: 62, height: 62, borderRadius: 31, borderWidth: 3, borderColor: Colors.card },
  storyLabel: { fontSize: 11, color: Colors.textSecondary, textAlign: 'center', marginTop: 6, fontWeight: '500' },
  
  storyModal: { flex: 1, backgroundColor: '#000' },
  storyBg: { ...StyleSheet.absoluteFillObject },
  storyGradient: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.3)' },
  storyTop: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, paddingHorizontal: 12, paddingTop: 8 },
  storyProgressRow: { flexDirection: 'row', gap: 4, marginBottom: 14 },
  storyProgressBg: { flex: 1, height: 2.5, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 2, overflow: 'hidden' },
  storyProgressFill: { height: '100%', backgroundColor: '#FFF', borderRadius: 2 },
  storyHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  storyProfileRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  storyProfileRing: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, justifyContent: 'center', alignItems: 'center' },
  storyProfileImg: { width: 32, height: 32, borderRadius: 16 },
  storyAuthor: { color: '#FFF', fontSize: 14, fontWeight: '600' },
  storyTime: { color: 'rgba(255,255,255,0.7)', fontSize: 12 },
  storyCloseBtn: { padding: 4 },
  storyTapZones: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', zIndex: 5 },
  storyTapLeft: { flex: 1 },
  storyTapRight: { flex: 2 },
  storyContent: { position: 'absolute', bottom: 80, left: 20, right: 20, zIndex: 10 },
  storyContentText: { color: '#FFF', fontSize: 17, lineHeight: 26, fontWeight: '500' },
  swipeIndicator: { alignItems: 'center', marginTop: 24 },
  swipeText: { color: 'rgba(255,255,255,0.5)', fontSize: 12, marginTop: 4 },
  
  summaryCard: { marginHorizontal: Spacing.xl, backgroundColor: Colors.card, borderRadius: Radius.xxl, padding: 20, marginBottom: 16 },
  summaryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  summaryTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  streakBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radius.pill },
  streakText: { fontSize: 13, fontWeight: '600', color: Colors.warning },
  
  calorieSection: { flexDirection: 'row', alignItems: 'center', gap: 20, marginBottom: 16 },
  ringWrap: { position: 'relative', width: 130, height: 130 },
  ringCenter: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  ringVal: { fontSize: 28, fontWeight: '700', color: Colors.text },
  ringLbl: { fontSize: 12, color: Colors.textSecondary },
  
  macroRings: { flex: 1, gap: 12 },
  macroRingItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  macroRingWrap: { position: 'relative', width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  macroRingVal: { position: 'absolute', fontSize: 11, fontWeight: '700', color: Colors.text },
  macroRingLabel: { fontSize: 13, color: Colors.textSecondary },
  
  calorieProgressWrap: { marginTop: 4 },
  calorieProgressBg: { height: 8, backgroundColor: Colors.borderLight, borderRadius: 4, overflow: 'hidden' },
  calorieProgressFill: { height: '100%', backgroundColor: Colors.primary, borderRadius: 4 },
  calorieProgressText: { fontSize: 13, color: Colors.textSecondary, marginTop: 8, textAlign: 'center' },
  
  quickActionsGrid: { flexDirection: 'row', paddingHorizontal: Spacing.xl, gap: 10, marginBottom: 20 },
  quickAction: { flex: 1, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 14, alignItems: 'center' },
  quickActionIcon: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  quickActionValue: { fontSize: 16, fontWeight: '700', color: Colors.text },
  quickActionLabel: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.xl, marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  sectionLink: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  
  mealsRow: { paddingHorizontal: Spacing.xl, gap: 12, marginBottom: 20 },
  mealCard: { width: 110, backgroundColor: Colors.card, borderRadius: Radius.xl, overflow: 'hidden' },
  mealCardEaten: { opacity: 0.6 },
  mealCardImg: { width: '100%', height: 80 },
  mealCardPlaceholder: { width: '100%', height: 80, backgroundColor: Colors.borderLight, justifyContent: 'center', alignItems: 'center' },
  mealCardCheck: { position: 'absolute', top: 6, right: 6, width: 20, height: 20, borderRadius: 10, backgroundColor: Colors.success, justifyContent: 'center', alignItems: 'center' },
  mealCardContent: { padding: 10 },
  mealCardType: { fontSize: 13, fontWeight: '600', color: Colors.text },
  mealCardCal: { fontSize: 12, fontWeight: '700', color: Colors.primary, marginTop: 2 },
  
  waterCard: { marginHorizontal: Spacing.xl, backgroundColor: Colors.card, borderRadius: Radius.xxl, padding: 16, marginBottom: 12 },
  waterHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  waterTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  waterTitle: { fontSize: 15, fontWeight: '600', color: Colors.text },
  waterCount: { fontSize: 15, fontWeight: '700', color: Colors.water },
  waterDrops: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  waterDropBtn: { padding: 4 },
  waterAddBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: Colors.waterLight, borderRadius: Radius.lg, paddingVertical: 10 },
  waterAddText: { fontSize: 14, fontWeight: '600', color: Colors.water },
  
  workoutCard: { marginHorizontal: Spacing.xl, backgroundColor: Colors.purpleLight, borderRadius: Radius.xxl, padding: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  workoutIconWrap: { width: 52, height: 52, borderRadius: 16, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  workoutContent: { flex: 1 },
  workoutTitle: { fontSize: 15, fontWeight: '600', color: Colors.text },
  workoutDesc: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  workoutArrow: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.purple, justifyContent: 'center', alignItems: 'center' },
  
  tipCard: { marginHorizontal: Spacing.xl, backgroundColor: Colors.warningLight, borderRadius: Radius.xl, padding: 16, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  tipContent: { flex: 1 },
  tipTitle: { fontSize: 14, fontWeight: '700', color: Colors.text },
  tipText: { fontSize: 13, color: Colors.textSecondary, marginTop: 4, lineHeight: 20 },
  
  moodRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 16 },
  moodBtn: { alignItems: 'center', padding: 10, borderRadius: Radius.lg },
  moodBtnActive: { backgroundColor: Colors.primaryLight },
  moodEmoji: { fontSize: 28 },
  moodLabel: { fontSize: 11, color: Colors.textSecondary, marginTop: 4 },
  moodLabelActive: { color: Colors.button, fontWeight: '600' },
  
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: Colors.card, borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl, padding: 24, paddingBottom: 40 },
  modalHandle: { width: 40, height: 4, backgroundColor: Colors.border, borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: Colors.text, textAlign: 'center', marginBottom: 20 },
  modalInput: { height: 64, backgroundColor: Colors.background, borderRadius: Radius.lg, borderWidth: 2, borderColor: Colors.border, paddingHorizontal: 20, fontSize: 28, fontWeight: '600', color: Colors.text, textAlign: 'center' },
  modalHint: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', marginTop: 8, marginBottom: 24 },
  modalBtns: { flexDirection: 'row', gap: 12 },
  modalCancelBtn: { flex: 1, backgroundColor: Colors.background, borderRadius: Radius.xl, paddingVertical: 16, alignItems: 'center' },
  modalCancelText: { fontSize: 16, fontWeight: '600', color: Colors.textSecondary },
  modalSaveBtn: { flex: 1, backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 16, alignItems: 'center' },
  modalSaveText: { fontSize: 16, fontWeight: '700', color: '#FFF' },
});
