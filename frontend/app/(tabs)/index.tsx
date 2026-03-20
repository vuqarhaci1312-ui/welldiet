import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, RefreshControl, Dimensions, Modal, TextInput, Image, Platform, KeyboardAvoidingView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import Animated, { 
  FadeIn, FadeInDown, FadeInUp, FadeOut, 
  useSharedValue, useAnimatedStyle, withSpring, withTiming,
  interpolate, Extrapolation, runOnJS
} from 'react-native-reanimated';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { Colors, Spacing, Radius, Shadows } from '../../src/utils/theme';
import { api } from '../../src/utils/api';

const { width: SW, height: SH } = Dimensions.get('window');
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

const storyData = [
  { id: 'today', label: 'Bu gün', image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=200', color: '#C5E84D', gradient: ['#C5E84D', '#A8CC2A'], content: 'Bu gün 1.340 kkal istehlak etdiniz, 6.240 addım atdınız və 3 stəkan su içdiniz. Gün hələ bitməyib!' },
  { id: 'delivery', label: 'Çatdırılma', image: 'https://images.unsplash.com/photo-1526367790999-0150786686a2?w=200', color: '#3B82F6', gradient: ['#3B82F6', '#2563EB'], content: 'Nahar yeməyiniz yola düşdü! Toyuq döşü quinoa salatı ilə — çatdırılma vaxtı: 12:30' },
  { id: 'dietitian', label: 'Dietoloq', image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=200', color: '#10B981', gradient: ['#10B981', '#059669'], content: 'Dr. Aytən: "Bu həftə zülal hədəfinizin 85%-nə çatdınız. Əla nəticədir!"' },
  { id: 'trainer', label: 'Trener', image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=200', color: '#F59E0B', gradient: ['#F59E0B', '#D97706'], content: 'Trener Orxan bu günün proqramını hazırladı: Yuxarı bədən gücü — 45 dəqiqə.' },
  { id: 'tip', label: 'İpucu', image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=200', color: '#8B5CF6', gradient: ['#8B5CF6', '#7C3AED'], content: 'Səhər yeməyini ilk 30 dəqiqə ərzində yeyin. Kortizol hormonu yüksəlməsin.' },
];

// Animated Progress Ring with gradient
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

// Quick Action Button
function QuickAction({ icon, label, color, onPress, delay }: { icon: string; label: string; color: string; onPress: () => void; delay: number }) {
  return (
    <Animated.View entering={FadeInUp.delay(delay).springify()}>
      <TouchableOpacity style={[s.quickAction, { backgroundColor: color + '15' }]} onPress={onPress} activeOpacity={0.7}>
        <View style={[s.quickActionIcon, { backgroundColor: color }]}>
          <Ionicons name={icon as any} size={20} color="#FFF" />
        </View>
        <Text style={s.quickActionLabel}>{label}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

// Animated Story Item
function StoryItem({ item, index, onPress, isLoading }: { item: any; index: number; onPress: () => void; isLoading: boolean }) {
  const scale = useSharedValue(1);
  const ringProgress = useSharedValue(0);

  useEffect(() => {
    if (isLoading) {
      ringProgress.value = 0;
      ringProgress.value = withTiming(1, { duration: 1200 });
    }
  }, [isLoading]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const ringSize = 72;
  const strokeW = 3;
  const r = (ringSize - strokeW) / 2;
  const circ = 2 * Math.PI * r;

  return (
    <Animated.View entering={FadeInDown.delay(index * 80).springify()}>
      <AnimatedTouchable 
        style={[s.storyItem, animatedStyle]} 
        onPress={onPress}
        onPressIn={() => { scale.value = withSpring(0.95); }}
        onPressOut={() => { scale.value = withSpring(1); }}
        activeOpacity={1}
      >
        <View style={s.storyRingWrap}>
          <Svg width={ringSize} height={ringSize} style={[StyleSheet.absoluteFill, { transform: [{ rotate: '-90deg' }] }]}>
            <Defs>
              <LinearGradient id={`storyGrad${index}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor={item.gradient[0]} />
                <Stop offset="100%" stopColor={item.gradient[1]} />
              </LinearGradient>
            </Defs>
            <Circle cx={ringSize/2} cy={ringSize/2} r={r} stroke="#E5E7EB" strokeWidth={strokeW} fill="none" />
            <Circle cx={ringSize/2} cy={ringSize/2} r={r} stroke={`url(#storyGrad${index})`} strokeWidth={strokeW} fill="none" strokeDasharray={`${circ}`} strokeDashoffset={0} strokeLinecap="round" />
          </Svg>
          <Image source={{ uri: item.image }} style={s.storyImage} />
        </View>
        <Text style={s.storyLabel} numberOfLines={1}>{item.label}</Text>
      </AnimatedTouchable>
    </Animated.View>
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
  const [storyVisible, setStoryVisible] = useState(false);
  const [activeStory, setActiveStory] = useState(0);
  const [weightModal, setWeightModal] = useState(false);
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
    } catch {}
    setTimeout(() => setStoriesLoading(false), 1200);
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

  function openStory(idx: number) {
    setActiveStory(idx);
    storyTranslateY.value = 0;
    setStoryVisible(true);
    startStoryTimer();
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  function startStoryTimer() {
    storyProgress.value = 0;
    if (storyTimer.current) clearTimeout(storyTimer.current);
    storyProgress.value = withTiming(1, { duration: 8000 });
    storyTimer.current = setTimeout(() => {
      if (activeStory < storyData.length - 1) {
        setActiveStory(prev => prev + 1);
        startStoryTimer();
      } else {
        closeStory();
      }
    }, 8000);
  }

  function closeStory() {
    if (storyTimer.current) clearTimeout(storyTimer.current);
    storyProgress.value = 0;
    setStoryVisible(false);
  }

  function nextStory() {
    if (storyTimer.current) clearTimeout(storyTimer.current);
    if (activeStory < storyData.length - 1) {
      setActiveStory(prev => prev + 1);
      startStoryTimer();
    } else closeStory();
  }

  function prevStory() {
    if (storyTimer.current) clearTimeout(storyTimer.current);
    if (activeStory > 0) {
      setActiveStory(prev => prev - 1);
      startStoryTimer();
    }
  }

  // Swipe gesture for story
  const swipeGesture = Gesture.Pan()
    .onUpdate((e) => {
      if (e.translationY < 0) {
        storyTranslateY.value = e.translationY;
      }
    })
    .onEnd((e) => {
      if (e.translationY < -100) {
        storyTranslateY.value = withTiming(-SH, { duration: 200 });
        runOnJS(closeStory)();
      } else {
        storyTranslateY.value = withSpring(0);
      }
    });

  const storyAnimatedStyle = useAnimatedStyle(() => ({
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

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={s.container}>
        {/* Story Modal */}
        <Modal visible={storyVisible} animationType="fade" transparent>
          <GestureDetector gesture={swipeGesture}>
            <Animated.View style={[s.storyModal, storyAnimatedStyle]}>
              <Image source={{ uri: storyData[activeStory]?.image?.replace('w=200', 'w=800') }} style={s.storyBg} resizeMode="cover" />
              <View style={s.storyGradientOverlay} />
              
              <SafeAreaView style={s.storyTop}>
                <View style={s.storyProgressRow}>
                  {storyData.map((_, i) => (
                    <View key={i} style={s.storyProgressBg}>
                      {i < activeStory ? (
                        <View style={[s.storyProgressFill, { width: '100%' }]} />
                      ) : i === activeStory ? (
                        <Animated.View style={[s.storyProgressFill, storyProgressStyle]} />
                      ) : null}
                    </View>
                  ))}
                </View>
                
                <View style={s.storyHeaderRow}>
                  <View style={s.storyProfileRow}>
                    <View style={[s.storyProfileRing, { borderColor: storyData[activeStory]?.color }]}>
                      <Image source={{ uri: storyData[activeStory]?.image }} style={s.storyProfileImg} />
                    </View>
                    <View>
                      <Text style={s.storyAuthor}>{storyData[activeStory]?.label}</Text>
                      <Text style={s.storyTime}>8 san əvvəl</Text>
                    </View>
                  </View>
                  <TouchableOpacity style={s.storyCloseBtn} onPress={closeStory}>
                    <Ionicons name="close" size={28} color="#FFF" />
                  </TouchableOpacity>
                </View>
              </SafeAreaView>

              <View style={s.storyTapZones}>
                <TouchableOpacity style={s.storyTapLeft} onPress={prevStory} activeOpacity={1} />
                <TouchableOpacity style={s.storyTapRight} onPress={nextStory} activeOpacity={1} />
              </View>

              <View style={s.storyContent}>
                <Text style={s.storyContentText}>{storyData[activeStory]?.content}</Text>
                <View style={s.swipeIndicator}>
                  <Ionicons name="chevron-up" size={20} color="rgba(255,255,255,0.6)" />
                  <Text style={s.swipeText}>Bağlamaq üçün yuxarı sürüşdür</Text>
                </View>
              </View>
            </Animated.View>
          </GestureDetector>
        </Modal>

        {/* Weight Modal */}
        <Modal visible={weightModal} transparent animationType="slide">
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.modalOverlay}>
            <Animated.View entering={FadeInUp.springify()} style={s.modalContent}>
              <View style={s.modalHandle} />
              <View style={s.modalHeader}>
                <Text style={s.modalTitle}>Çəkinizi qeyd edin</Text>
                <TouchableOpacity onPress={() => setWeightModal(false)}>
                  <Ionicons name="close-circle" size={28} color={Colors.textLight} />
                </TouchableOpacity>
              </View>
              <TextInput 
                style={s.modalInput} 
                placeholder="75.5" 
                placeholderTextColor={Colors.textMuted} 
                keyboardType="decimal-pad" 
                value={weightInput} 
                onChangeText={setWeightInput} 
                autoFocus 
              />
              <Text style={s.modalHint}>Kilogram olaraq daxil edin</Text>
              <TouchableOpacity style={s.modalSaveBtn} onPress={saveWeight}>
                <Text style={s.modalSaveBtnText}>Qeyd et</Text>
              </TouchableOpacity>
            </Animated.View>
          </KeyboardAvoidingView>
        </Modal>

        <ScrollView 
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={s.scrollContent}
        >
          {/* Header */}
          <Animated.View entering={FadeInDown.delay(100)} style={s.headerRow}>
            <View>
              <Text style={s.dateText}>{dateStr}</Text>
              <Text style={s.greeting}>{getGreeting()},</Text>
              <Text style={s.userName}>{profile?.name || 'İstifadəçi'} 👋</Text>
            </View>
            <View style={s.headerRight}>
              <TouchableOpacity style={s.headerBtn}>
                <Ionicons name="notifications-outline" size={22} color={Colors.text} />
                <View style={s.notifBadge} />
              </TouchableOpacity>
              <TouchableOpacity style={s.avatarBtn} onPress={() => router.push('/profile')}>
                <Ionicons name="person" size={18} color="#FFF" />
              </TouchableOpacity>
            </View>
          </Animated.View>

          {/* Stories */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.storiesRow}>
            {storyData.map((item, index) => (
              <StoryItem key={item.id} item={item} index={index} onPress={() => openStory(index)} isLoading={storiesLoading} />
            ))}
          </ScrollView>

          {/* Quick Actions */}
          <View style={s.quickActionsRow}>
            <QuickAction icon="water" label="Su" color={Colors.water} onPress={addWater} delay={200} />
            <QuickAction icon="scale-outline" label="Çəki" color={Colors.warning} onPress={() => setWeightModal(true)} delay={250} />
            <QuickAction icon="barbell-outline" label="Məşq" color={Colors.purple} onPress={() => router.push('/(tabs)/fitness')} delay={300} />
            <QuickAction icon="chatbubble-outline" label="Chat" color={Colors.success} onPress={() => router.push('/(tabs)/chat')} delay={350} />
          </View>

          {/* Main Calorie Card */}
          <Animated.View entering={FadeInUp.delay(200).springify()} style={s.calorieCard}>
            <View style={s.calorieCardHeader}>
              <View>
                <Text style={s.calorieCardTitle}>Günlük Kalori</Text>
                <Text style={s.calorieCardSub}>Hədəf: {calT} kkal</Text>
              </View>
              <View style={[s.percentBadge, calPercent >= 100 && s.percentBadgeFull]}>
                <Text style={[s.percentText, calPercent >= 100 && s.percentTextFull]}>{calPercent}%</Text>
              </View>
            </View>
            
            <View style={s.calorieBody}>
              <View style={s.ringWrap}>
                <GradientRing size={140} strokeWidth={12} progress={calC/calT} colors={['#C5E84D', '#10B981']} />
                <View style={s.ringCenter}>
                  <Text style={s.ringVal}>{calR}</Text>
                  <Text style={s.ringLbl}>kkal qalıb</Text>
                </View>
              </View>
              
              <View style={s.calorieStats}>
                <View style={s.calorieStat}>
                  <View style={[s.calorieStatIcon, { backgroundColor: Colors.successLight }]}>
                    <Ionicons name="restaurant" size={18} color={Colors.success} />
                  </View>
                  <View>
                    <Text style={s.calorieStatVal}>{calC}</Text>
                    <Text style={s.calorieStatLbl}>Yeyildi</Text>
                  </View>
                </View>
                <View style={s.calorieStat}>
                  <View style={[s.calorieStatIcon, { backgroundColor: '#FEE2E2' }]}>
                    <Ionicons name="flame" size={18} color={Colors.coral} />
                  </View>
                  <View>
                    <Text style={s.calorieStatVal}>0</Text>
                    <Text style={s.calorieStatLbl}>Yandırıldı</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Macros */}
            <View style={s.macrosRow}>
              {[
                { label: 'Zülal', val: daily?.protein_consumed||0, target: daily?.protein_target||120, color: Colors.success },
                { label: 'Karbo', val: daily?.carb_consumed||0, target: daily?.carb_target||200, color: Colors.warning },
                { label: 'Yağ', val: daily?.fat_consumed||0, target: daily?.fat_target||55, color: Colors.coral },
              ].map((m, i) => (
                <View key={i} style={s.macroItem}>
                  <View style={s.macroBarBg}>
                    <View style={[s.macroBarFill, { width: `${Math.min((m.val/m.target)*100, 100)}%`, backgroundColor: m.color }]} />
                  </View>
                  <Text style={s.macroLabel}>{m.label}</Text>
                  <Text style={s.macroVal}>{m.val}/{m.target}q</Text>
                </View>
              ))}
            </View>
          </Animated.View>

          {/* Today's Meals */}
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Bu günün yeməkləri</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/nutrition')}>
              <Text style={s.sectionLink}>Hamısı →</Text>
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.mealsRow}>
            {['breakfast', 'lunch', 'dinner'].map((type, idx) => {
              const meal = meals.find(m => m.type === type);
              const labels: any = { breakfast: 'Səhər', lunch: 'Nahar', dinner: 'Şam' };
              const times: any = { breakfast: '08:00', lunch: '12:00', dinner: '19:00' };
              const isEaten = meal?.status === 'eaten';
              
              return (
                <Animated.View key={type} entering={FadeInUp.delay(300 + idx * 100).springify()}>
                  <TouchableOpacity 
                    style={[s.mealCard, isEaten && s.mealCardEaten]} 
                    onPress={() => router.push('/(tabs)/nutrition')}
                    activeOpacity={0.8}
                  >
                    {meal?.image ? (
                      <Image source={{ uri: meal.image }} style={s.mealCardImg} />
                    ) : (
                      <View style={s.mealCardPlaceholder}>
                        <Ionicons name="restaurant-outline" size={32} color={Colors.textLight} />
                      </View>
                    )}
                    {isEaten && (
                      <View style={s.mealCardCheck}>
                        <Ionicons name="checkmark" size={14} color="#FFF" />
                      </View>
                    )}
                    <View style={s.mealCardContent}>
                      <Text style={s.mealCardType}>{labels[type]}</Text>
                      <Text style={s.mealCardTime}>{times[type]}</Text>
                      <Text style={s.mealCardCal}>{meal?.calories || 0} kkal</Text>
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </ScrollView>

          {/* Water & Steps Row */}
          <View style={s.statsRow}>
            <Animated.View entering={FadeInUp.delay(500).springify()} style={[s.statCard, s.waterCard]}>
              <View style={s.statCardHeader}>
                <View style={[s.statIconWrap, { backgroundColor: Colors.waterLight }]}>
                  <Ionicons name="water" size={20} color={Colors.water} />
                </View>
                <Text style={s.statCardTitle}>Su</Text>
              </View>
              <View style={s.waterDropsRow}>
                {Array.from({ length: 8 }).map((_, i) => (
                  <TouchableOpacity key={i} onPress={i === waterGlasses ? addWater : undefined}>
                    <Ionicons 
                      name={i < waterGlasses ? 'water' : 'water-outline'} 
                      size={22} 
                      color={i < waterGlasses ? Colors.water : Colors.borderLight} 
                    />
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={s.statCardVal}>{waterGlasses}/8 stəkan</Text>
            </Animated.View>

            <Animated.View entering={FadeInUp.delay(550).springify()} style={[s.statCard, s.stepsCard]}>
              <View style={s.statCardHeader}>
                <View style={[s.statIconWrap, { backgroundColor: Colors.primaryLight }]}>
                  <Ionicons name="footsteps" size={20} color={Colors.primary} />
                </View>
                <Text style={s.statCardTitle}>Addım</Text>
              </View>
              <Text style={s.stepsVal}>{(daily?.steps || 6240).toLocaleString()}</Text>
              <View style={s.stepsBarBg}>
                <View style={[s.stepsBarFill, { width: `${Math.min(((daily?.steps || 6240) / 10000) * 100, 100)}%` }]} />
              </View>
              <Text style={s.statCardSub}>Hədəf: 10.000</Text>
            </Animated.View>
          </View>

          {/* Weight Card */}
          <Animated.View entering={FadeInUp.delay(600).springify()}>
            <TouchableOpacity style={s.weightCard} onPress={() => setWeightModal(true)} activeOpacity={0.8}>
              <View style={s.weightCardLeft}>
                <View style={[s.statIconWrap, { backgroundColor: Colors.warningLight }]}>
                  <Ionicons name="scale-outline" size={20} color={Colors.warning} />
                </View>
                <View>
                  <Text style={s.weightCardTitle}>Çəki izləmə</Text>
                  {daily?.weight_logged ? (
                    <Text style={s.weightCardVal}>Bu gün: {daily.weight} kq ✓</Text>
                  ) : (
                    <Text style={s.weightCardHint}>Toxunun qeyd etmək üçün</Text>
                  )}
                </View>
              </View>
              <View style={s.weightProgress}>
                <Text style={s.weightProgressText}>{profile?.current_weight || '-'} kq</Text>
                <Ionicons name="trending-down" size={18} color={Colors.success} />
              </View>
            </TouchableOpacity>
          </Animated.View>

          <View style={{ height: 100 }} />
        </ScrollView>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingBottom: 20 },
  
  // Header
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: Spacing.xl, paddingTop: 8, marginBottom: 16 },
  dateText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '500' },
  greeting: { fontSize: 28, fontWeight: '300', color: Colors.text, marginTop: 2 },
  userName: { fontSize: 28, fontWeight: '700', color: Colors.text },
  headerRight: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  headerBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center', ...Shadows.sm },
  notifBadge: { position: 'absolute', top: 10, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.coral },
  avatarBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.button, justifyContent: 'center', alignItems: 'center' },
  
  // Stories
  storiesRow: { paddingHorizontal: Spacing.xl, gap: 16, marginBottom: 20 },
  storyItem: { alignItems: 'center', width: 76 },
  storyRingWrap: { width: 72, height: 72, justifyContent: 'center', alignItems: 'center' },
  storyImage: { width: 62, height: 62, borderRadius: 31, borderWidth: 3, borderColor: Colors.card },
  storyLabel: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center', marginTop: 6, fontWeight: '500' },
  
  // Story Modal
  storyModal: { flex: 1, backgroundColor: '#000' },
  storyBg: { ...StyleSheet.absoluteFillObject },
  storyGradientOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.3)' },
  storyTop: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, paddingHorizontal: 12, paddingTop: 8 },
  storyProgressRow: { flexDirection: 'row', gap: 4, marginBottom: 16 },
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
  swipeIndicator: { alignItems: 'center', marginTop: 30 },
  swipeText: { color: 'rgba(255,255,255,0.5)', fontSize: 12, marginTop: 4 },
  
  // Quick Actions
  quickActionsRow: { flexDirection: 'row', paddingHorizontal: Spacing.xl, gap: 10, marginBottom: 20 },
  quickAction: { flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: Radius.lg },
  quickActionIcon: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
  quickActionLabel: { fontSize: 12, fontWeight: '600', color: Colors.text },
  
  // Calorie Card
  calorieCard: { marginHorizontal: Spacing.xl, backgroundColor: Colors.card, borderRadius: Radius.xxl, padding: 20, marginBottom: 20, ...Shadows.md },
  calorieCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  calorieCardTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  calorieCardSub: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  percentBadge: { backgroundColor: Colors.primaryLight, paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.pill },
  percentBadgeFull: { backgroundColor: Colors.success },
  percentText: { fontSize: 14, fontWeight: '700', color: Colors.button },
  percentTextFull: { color: '#FFF' },
  calorieBody: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  ringWrap: { position: 'relative', width: 140, height: 140 },
  ringCenter: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  ringVal: { fontSize: 32, fontWeight: '700', color: Colors.text },
  ringLbl: { fontSize: 12, color: Colors.textSecondary },
  calorieStats: { flex: 1, gap: 16 },
  calorieStat: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  calorieStatIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  calorieStatVal: { fontSize: 20, fontWeight: '700', color: Colors.text },
  calorieStatLbl: { fontSize: 12, color: Colors.textSecondary },
  macrosRow: { flexDirection: 'row', marginTop: 20, gap: 12 },
  macroItem: { flex: 1 },
  macroBarBg: { height: 6, backgroundColor: Colors.borderLight, borderRadius: 3, marginBottom: 6, overflow: 'hidden' },
  macroBarFill: { height: '100%', borderRadius: 3 },
  macroLabel: { fontSize: 12, color: Colors.textSecondary, fontWeight: '500' },
  macroVal: { fontSize: 13, fontWeight: '600', color: Colors.text },
  
  // Section
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.xl, marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  sectionLink: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  
  // Meals
  mealsRow: { paddingHorizontal: Spacing.xl, gap: 12, marginBottom: 20 },
  mealCard: { width: 120, backgroundColor: Colors.card, borderRadius: Radius.xl, overflow: 'hidden', ...Shadows.sm },
  mealCardEaten: { opacity: 0.7 },
  mealCardImg: { width: '100%', height: 90 },
  mealCardPlaceholder: { width: '100%', height: 90, backgroundColor: Colors.borderLight, justifyContent: 'center', alignItems: 'center' },
  mealCardCheck: { position: 'absolute', top: 8, right: 8, width: 24, height: 24, borderRadius: 12, backgroundColor: Colors.success, justifyContent: 'center', alignItems: 'center' },
  mealCardContent: { padding: 12 },
  mealCardType: { fontSize: 14, fontWeight: '600', color: Colors.text },
  mealCardTime: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  mealCardCal: { fontSize: 13, fontWeight: '700', color: Colors.primary, marginTop: 4 },
  
  // Stats Row
  statsRow: { flexDirection: 'row', paddingHorizontal: Spacing.xl, gap: 12, marginBottom: 12 },
  statCard: { flex: 1, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 16, ...Shadows.sm },
  statCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  statIconWrap: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  statCardTitle: { fontSize: 14, fontWeight: '600', color: Colors.text },
  statCardVal: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary, marginTop: 8 },
  statCardSub: { fontSize: 11, color: Colors.textSecondary, marginTop: 4 },
  waterCard: {},
  waterDropsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  stepsCard: {},
  stepsVal: { fontSize: 24, fontWeight: '700', color: Colors.text },
  stepsBarBg: { height: 6, backgroundColor: Colors.borderLight, borderRadius: 3, marginTop: 8, overflow: 'hidden' },
  stepsBarFill: { height: '100%', backgroundColor: Colors.primary, borderRadius: 3 },
  
  // Weight Card
  weightCard: { marginHorizontal: Spacing.xl, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', ...Shadows.sm },
  weightCardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  weightCardTitle: { fontSize: 14, fontWeight: '600', color: Colors.text },
  weightCardVal: { fontSize: 13, color: Colors.success, fontWeight: '500', marginTop: 2 },
  weightCardHint: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  weightProgress: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  weightProgressText: { fontSize: 18, fontWeight: '700', color: Colors.text },
  
  // Modal
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: Colors.card, borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl, padding: 24, paddingBottom: 40 },
  modalHandle: { width: 40, height: 4, backgroundColor: Colors.border, borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: Colors.text },
  modalInput: { height: 64, backgroundColor: Colors.background, borderRadius: Radius.lg, borderWidth: 2, borderColor: Colors.border, paddingHorizontal: 20, fontSize: 28, fontWeight: '600', color: Colors.text, textAlign: 'center' },
  modalHint: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', marginTop: 8, marginBottom: 24 },
  modalSaveBtn: { backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 18, alignItems: 'center' },
  modalSaveBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
});
