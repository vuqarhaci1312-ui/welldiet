import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Dimensions, Modal, TextInput, Image, Platform, KeyboardAvoidingView, ImageBackground } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import Animated, { 
  FadeIn, FadeInDown, FadeInUp, FadeInRight, FadeOut,
  useSharedValue, useAnimatedStyle, withSpring, withTiming, withSequence, withRepeat,
  interpolate, Extrapolation, runOnJS, Easing
} from 'react-native-reanimated';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { BlurView } from 'expo-blur';
import { Colors, Spacing, Radius } from '../../src/utils/theme';
import { api } from '../../src/utils/api';

const { width: SW, height: SH } = Dimensions.get('window');
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

const storyData = [
  { id: 'today', label: 'Bu gün', subtitle: 'Xülasə', image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600', color: '#C5E84D', gradient: ['#C5E84D', '#A8CC2A'], icon: 'today', content: 'Bu gün 1.340 kkal istehlak etdiniz, 6.240 addım atdınız və 3 stəkan su içdiniz. Gün hələ bitməyib - hədəfə çatmaq üçün davam edin!' },
  { id: 'delivery', label: 'Çatdırılma', subtitle: 'Yolda', image: 'https://images.unsplash.com/photo-1526367790999-0150786686a2?w=600', color: '#3B82F6', gradient: ['#3B82F6', '#2563EB'], icon: 'bicycle', content: 'Nahar yeməyiniz hazırlanır! Toyuq döşü quinoa salatı ilə birlikdə 12:30-da sizdə olacaq.' },
  { id: 'dietitian', label: 'Dietoloq', subtitle: 'Yeni mesaj', image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=600', color: '#10B981', gradient: ['#10B981', '#059669'], icon: 'person', content: 'Dr. Aytən: "Bu həftə zülal hədəfinizin 85%-nə çatdınız. Əla nəticədir! Karbohidratları azaldın."' },
  { id: 'trainer', label: 'Trener', subtitle: 'Bugünkü məşq', image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=600', color: '#F59E0B', gradient: ['#F59E0B', '#D97706'], icon: 'barbell', content: 'Trener Orxan sizin üçün xüsusi proqram hazırlayıb: Yuxarı bədən gücü — 45 dəqiqə. Hazırsınız?' },
  { id: 'tip', label: 'İpucu', subtitle: 'Günlük', image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600', color: '#8B5CF6', gradient: ['#8B5CF6', '#7C3AED'], icon: 'bulb', content: 'Səhər yeməyini oyanandan sonra ilk 30 dəqiqə ərzində yeyin. Bu metabolizmanı aktivləşdirir.' },
  { id: 'challenge', label: 'Çağırış', subtitle: '3 gün qalıb', image: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=600', color: '#EF4444', gradient: ['#EF4444', '#DC2626'], icon: 'trophy', content: '7 günlük su çağırışı! Hər gün 8 stəkan su için. Hazırda 4/7 tamamladınız. Davam edin!' },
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

// Modern Story Item
function StoryItem({ item, index, onPress, isNew }: any) {
  const scale = useSharedValue(1);
  const glowOpacity = useSharedValue(0.5);
  
  useEffect(() => {
    if (isNew) {
      glowOpacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 1000 }),
          withTiming(0.5, { duration: 1000 })
        ),
        -1,
        true
      );
    }
  }, [isNew]);

  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: glowOpacity.value }));

  return (
    <Animated.View entering={FadeInDown.delay(index * 100).springify()}>
      <AnimatedTouchable 
        style={[st.storyItem, animStyle]} 
        onPress={() => { if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
        onPressIn={() => { scale.value = withSpring(0.92); }}
        onPressOut={() => { scale.value = withSpring(1); }}
        activeOpacity={1}
      >
        {/* Glow effect for new stories */}
        <Animated.View style={[st.storyGlow, { backgroundColor: item.color }, glowStyle]} />
        
        {/* Gradient border */}
        <View style={st.storyBorder}>
          <Svg width={78} height={78} style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id={`storyGrad${index}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor={item.gradient[0]} />
                <Stop offset="100%" stopColor={item.gradient[1]} />
              </LinearGradient>
            </Defs>
            <Circle cx={39} cy={39} r={37} stroke={`url(#storyGrad${index})`} strokeWidth={2.5} fill="none" />
          </Svg>
          
          {/* Story image */}
          <Image source={{ uri: item.image }} style={st.storyImage} />
          
          {/* Icon badge */}
          <View style={[st.storyIconBadge, { backgroundColor: item.color }]}>
            <Ionicons name={item.icon as any} size={10} color="#FFF" />
          </View>
        </View>
        
        <Text style={st.storyLabel} numberOfLines={1}>{item.label}</Text>
        <Text style={st.storySubtitle} numberOfLines={1}>{item.subtitle}</Text>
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
      {moods.map((mood) => (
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

// Modern Story Modal
function StoryModal({ visible, stories, activeIndex, onClose, onNext, onPrev, progress }: any) {
  const translateY = useSharedValue(0);
  const story = stories[activeIndex];
  
  const swipeGesture = Gesture.Pan()
    .onUpdate((e) => { if (e.translationY > 0) translateY.value = e.translationY; })
    .onEnd((e) => {
      if (e.translationY > 150) { translateY.value = withTiming(SH, { duration: 200 }); runOnJS(onClose)(); }
      else translateY.value = withSpring(0);
    });

  const modalStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  if (!visible || !story) return null;

  return (
    <Modal visible={visible} animationType="fade" transparent statusBarTranslucent>
      <GestureDetector gesture={swipeGesture}>
        <Animated.View style={[st.storyModalContainer, modalStyle]}>
          {/* Background Image */}
          <Image source={{ uri: story.image }} style={st.storyModalBg} blurRadius={Platform.OS === 'ios' ? 30 : 10} />
          <View style={st.storyModalOverlay} />
          
          {/* Content Card */}
          <SafeAreaView style={st.storyModalSafe}>
            {/* Progress bars */}
            <View style={st.storyProgressContainer}>
              {stories.map((_: any, i: number) => (
                <View key={i} style={st.storyProgressBg}>
                  {i < activeIndex ? (
                    <View style={[st.storyProgressFill, { width: '100%' }]} />
                  ) : i === activeIndex ? (
                    <Animated.View style={[st.storyProgressFill, progressStyle]} />
                  ) : null}
                </View>
              ))}
            </View>

            {/* Header */}
            <View style={st.storyModalHeader}>
              <View style={st.storyModalProfile}>
                <View style={[st.storyModalAvatarRing, { borderColor: story.color }]}>
                  <Image source={{ uri: story.image }} style={st.storyModalAvatar} />
                </View>
                <View>
                  <Text style={st.storyModalName}>{story.label}</Text>
                  <Text style={st.storyModalTime}>İndi</Text>
                </View>
              </View>
              <TouchableOpacity style={st.storyModalCloseBtn} onPress={onClose}>
                <Ionicons name="close" size={24} color="#FFF" />
              </TouchableOpacity>
            </View>

            {/* Tap zones */}
            <View style={st.storyTapZones}>
              <TouchableOpacity style={st.storyTapLeft} onPress={onPrev} activeOpacity={1} />
              <TouchableOpacity style={st.storyTapRight} onPress={onNext} activeOpacity={1} />
            </View>

            {/* Main Content Card */}
            <View style={st.storyContentCard}>
              <View style={st.storyContentInner}>
                {/* Icon */}
                <View style={[st.storyContentIcon, { backgroundColor: story.color + '20' }]}>
                  <Ionicons name={story.icon as any} size={32} color={story.color} />
                </View>
                
                {/* Text */}
                <Text style={st.storyContentTitle}>{story.label}</Text>
                <Text style={st.storyContentText}>{story.content}</Text>
                
                {/* Action Button */}
                <TouchableOpacity style={[st.storyActionBtn, { backgroundColor: story.color }]}>
                  <Text style={st.storyActionText}>Ətraflı bax</Text>
                  <Ionicons name="arrow-forward" size={18} color="#FFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Swipe indicator */}
            <View style={st.storySwipeIndicator}>
              <View style={st.storySwipeLine} />
              <Text style={st.storySwipeText}>Bağlamaq üçün aşağı çəkin</Text>
            </View>
          </SafeAreaView>
        </Animated.View>
      </GestureDetector>
    </Modal>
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
  const [mood, setMood] = useState<string | null>(null);
  const [storyVisible, setStoryVisible] = useState(false);
  const [activeStory, setActiveStory] = useState(0);
  const [weightModal, setWeightModal] = useState(false);
  const [moodModal, setMoodModal] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const storyProgress = useSharedValue(0);
  const storyTimer = useRef<any>(null);

  const loadData = useCallback(async () => {
    try {
      const [d, m, p] = await Promise.all([api.getToday(), api.getTodayMeals(), api.getProfile()]);
      setDaily(d); setMeals(m); setProfile(p);
      setWaterGlasses(Math.floor(d.water_glasses || 0));
      setMood(d.mood || null);
    } catch {}
  }, []);

  useEffect(() => { loadData(); }, []);
  
  async function onRefresh() { 
    setRefreshing(true); 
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
    setStoryVisible(true);
    startStoryTimer();
  }

  function startStoryTimer() {
    storyProgress.value = 0;
    if (storyTimer.current) clearTimeout(storyTimer.current);
    storyProgress.value = withTiming(1, { duration: 5000 });
    storyTimer.current = setTimeout(() => {
      if (activeStory < storyData.length - 1) {
        setActiveStory(prev => prev + 1);
        startStoryTimer();
      } else closeStory();
    }, 5000);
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
        <StoryModal 
          visible={storyVisible}
          stories={storyData}
          activeIndex={activeStory}
          onClose={closeStory}
          onNext={nextStory}
          onPrev={prevStory}
          progress={storyProgress}
        />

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

          {/* Stories - Modern Design */}
          <View style={st.storiesSection}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.storiesRow}>
              {storyData.map((item, index) => (
                <StoryItem key={item.id} item={item} index={index} onPress={() => openStory(index)} isNew={index < 3} />
              ))}
            </ScrollView>
          </View>

          {/* Today's Summary Card */}
          <Animated.View entering={FadeInUp.delay(200).springify()} style={st.summaryCard}>
            <View style={st.summaryHeader}>
              <Text style={st.summaryTitle}>Bugünkü nəticə</Text>
              <View style={[st.streakBadge, { backgroundColor: Colors.warningLight }]}>
                <Ionicons name="flame" size={14} color={Colors.warning} />
                <Text style={st.streakText}>47 gün</Text>
              </View>
            </View>
            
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
  
  // Stories - Modern Design
  storiesSection: { marginBottom: 20 },
  storiesRow: { paddingHorizontal: Spacing.xl, gap: 16 },
  storyItem: { alignItems: 'center', width: 80 },
  storyGlow: { position: 'absolute', top: 0, left: 5, right: 5, height: 78, borderRadius: 39, opacity: 0.3 },
  storyBorder: { width: 78, height: 78, borderRadius: 39, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  storyImage: { width: 68, height: 68, borderRadius: 34, borderWidth: 3, borderColor: Colors.card },
  storyIconBadge: { position: 'absolute', bottom: 0, right: 0, width: 22, height: 22, borderRadius: 11, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: Colors.card },
  storyLabel: { fontSize: 12, fontWeight: '600', color: Colors.text, textAlign: 'center' },
  storySubtitle: { fontSize: 10, color: Colors.textSecondary, textAlign: 'center', marginTop: 1 },
  
  // Story Modal - Modern
  storyModalContainer: { flex: 1, backgroundColor: '#000' },
  storyModalBg: { ...StyleSheet.absoluteFillObject },
  storyModalOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  storyModalSafe: { flex: 1, paddingHorizontal: 16 },
  storyProgressContainer: { flexDirection: 'row', gap: 4, marginTop: 12, marginBottom: 16 },
  storyProgressBg: { flex: 1, height: 3, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 2, overflow: 'hidden' },
  storyProgressFill: { height: '100%', backgroundColor: '#FFF', borderRadius: 2 },
  storyModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  storyModalProfile: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  storyModalAvatarRing: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, padding: 2, justifyContent: 'center', alignItems: 'center' },
  storyModalAvatar: { width: 40, height: 40, borderRadius: 20 },
  storyModalName: { fontSize: 16, fontWeight: '700', color: '#FFF' },
  storyModalTime: { fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  storyModalCloseBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  storyTapZones: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', zIndex: 5 },
  storyTapLeft: { flex: 1 },
  storyTapRight: { flex: 2 },
  storyContentCard: { flex: 1, justifyContent: 'center', paddingHorizontal: 8 },
  storyContentInner: { backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 24, padding: 28, alignItems: 'center' },
  storyContentIcon: { width: 72, height: 72, borderRadius: 36, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  storyContentTitle: { fontSize: 24, fontWeight: '700', color: Colors.text, marginBottom: 12 },
  storyContentText: { fontSize: 16, color: Colors.textSecondary, textAlign: 'center', lineHeight: 26, marginBottom: 24 },
  storyActionBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 14, paddingHorizontal: 28, borderRadius: 50 },
  storyActionText: { fontSize: 16, fontWeight: '600', color: '#FFF' },
  storySwipeIndicator: { alignItems: 'center', paddingBottom: 20 },
  storySwipeLine: { width: 40, height: 4, backgroundColor: 'rgba(255,255,255,0.5)', borderRadius: 2, marginBottom: 8 },
  storySwipeText: { fontSize: 12, color: 'rgba(255,255,255,0.5)' },
  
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
