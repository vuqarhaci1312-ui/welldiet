import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl,
  Image, Modal, Platform, Dimensions, TextInput, Alert, KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, {
  FadeIn, FadeInDown, FadeInUp, FadeOut,
  useSharedValue, useAnimatedStyle, withSpring,
  Layout,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Colors, Spacing, Radius, Shadows } from '../../src/utils/theme';
import { api } from '../../src/utils/api';
import { ProductTourAnchor } from '../../src/components/ProductTourAnchor';

const { width: SW } = Dimensions.get('window');
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);
const EXTRA_FOOD_KEY = 'nutrition_extra_food_logs';
const SAVED_ADDRESSES_KEY = 'saved_addresses_v1';
const TOMORROW_DELIVERY_SELECTION_KEY = 'tomorrow_delivery_selection_v1';

const DELIVERY_AZ: Record<string, string> = {
  preparing: 'Hazırlanır',
  on_way: 'Yolda',
  delivering: 'Çatdırılır',
  delivered: 'Çatdırıldı',
  pending: 'Gözlənilir',
  shipped: 'Yolda',
};

const MEAL_CIRCLE_ICON_GRAY = '#9CA3AF';

function mealTypeIconName(type: string): React.ComponentProps<typeof Ionicons>['name'] {
  switch (type) {
    case 'breakfast':
      return 'sunny-outline';
    case 'lunch':
      return 'restaurant-outline';
    case 'dinner':
      return 'moon-outline';
    case 'snack':
      return 'nutrition-outline';
    default:
      return 'cafe-outline';
  }
}

function GradientRing({ size, strokeWidth, progress, colors }: {
  size: number; strokeWidth: number; progress: number; colors: string[];
}) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(progress, 1) * circ);
  const gradId = `nutrition-grad-${size}-${strokeWidth}`;
  return (
    <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
      <Defs>
        <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor={colors[0]} />
          <Stop offset="100%" stopColor={colors[1]} />
        </LinearGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke="#F3F4F6" strokeWidth={strokeWidth} fill="none" />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke={`url(#${gradId})`}
        strokeWidth={strokeWidth}
        fill="none"
        strokeDasharray={`${circ}`}
        strokeDashoffset={offset}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function MacroRing({ size, progress, color, label, current, target }: any) {
  const sw = 6;
  const r = (size - sw) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(progress, 1) * circ);
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke="#F3F4F6" strokeWidth={sw} fill="none" />
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={sw} fill="none"
            strokeDasharray={`${circ}`} strokeDashoffset={offset} strokeLinecap="round" />
        </Svg>
        <View style={StyleSheet.absoluteFill}>
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.text }}>{current}</Text>
          </View>
        </View>
      </View>
      <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginTop: 6 }}>{label}</Text>
      <Text style={{ fontSize: 11, color: Colors.textLight }}>{target}q</Text>
    </View>
  );
}

function WeekCalendar({
  onPress,
  selectedDate,
  onSelectDate,
}: {
  onPress: () => void;
  selectedDate: Date;
  onSelectDate: (d: Date) => void;
}) {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const dayNames = ['Baz', 'B.e', 'Ç.a', 'Çər', 'C.a', 'Cüm', 'Şən'];
  const days = [];
  for (let i = -dayOfWeek; i < 7 - dayOfWeek; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const normalized = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const selected = normalized.getTime() === new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate()).getTime();
    days.push({ date: d.getDate(), dayName: dayNames[d.getDay()], isToday: i === 0, selected, value: normalized });
  }

  return (
    <View style={st.calendarStrip}>
      <TouchableOpacity
        style={st.calendarIcon}
        onPress={onPress}
        activeOpacity={0.9}
        accessibilityRole="button"
        accessibilityLabel="Təqvim"
      >
        <Ionicons name="calendar-outline" size={22} color="#1A1A2E" />
      </TouchableOpacity>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.calendarRow}>
        {days.map((d, i) => (
          <TouchableOpacity key={i} style={[st.calendarDay, d.selected && st.calendarDayActive]} onPress={() => onSelectDate(d.value)} activeOpacity={0.85}>
            <Text style={[st.calendarDayName, d.selected && st.calendarDayNameActive]}>{d.dayName}</Text>
            <Text style={[st.calendarDayNum, d.selected && st.calendarDayNumActive]}>{d.date}</Text>
            {d.isToday && <Text style={st.calendarTodayLabel}>Bu gün</Text>}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

function MealCard({ meal, isExpanded, onToggle, onImagePress, labels, index, readOnly = false }: any) {
  const scale = useSharedValue(1);
  const [rating, setRating] = useState(0);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View entering={FadeInUp.delay(200 + index * 100).springify()} layout={Layout.springify()}>
      <AnimatedTouchable
        style={[st.mealCard, animatedStyle]}
        onPress={onToggle}
        onPressIn={() => { scale.value = withSpring(0.98); }}
        onPressOut={() => { scale.value = withSpring(1); }}
        activeOpacity={1}
      >
        <View style={st.mealHeader}>
          <View style={[st.mealCircle, meal.status === 'eaten' && st.mealCircleEaten]}>
            <Ionicons name={mealTypeIconName(meal.type)} size={26} color={MEAL_CIRCLE_ICON_GRAY} />
            {meal.status === 'eaten' && (
              <View style={st.mealCheckBadge}>
                <Ionicons name="checkmark" size={12} color="#FFF" />
              </View>
            )}
          </View>
          <View style={st.mealInfo}>
            <Text style={st.mealType}>{labels[meal.type]}</Text>
            <Text style={st.mealName} numberOfLines={1}>{meal.name}</Text>
            {meal.status !== 'eaten' && meal.status !== 'skipped' && meal.delivery_status ? (
              <View style={st.deliveryRow}>
                <Ionicons name="bicycle-outline" size={14} color={Colors.info} />
                <Text style={st.deliveryTxt}>
                  Çatdırılma: {DELIVERY_AZ[meal.delivery_status] || meal.delivery_status}
                </Text>
              </View>
            ) : null}
            <Text style={st.mealCal}>{meal.calories} kkal  <Text style={st.mealMacros}>Z:{meal.protein}q  K:{meal.carbs}q  Y:{meal.fat}q</Text></Text>
          </View>
          {meal.status === 'eaten' ? (
            <View style={st.statusEaten}><Text style={st.statusTextEaten}>✓ Yedim</Text></View>
          ) : meal.status === 'skipped' ? (
            <View style={st.statusSkipped}><Text style={st.statusTextSkipped}>Problem bildirildi</Text></View>
          ) : null}
        </View>

        {isExpanded && (
          <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} style={st.mealExpanded}>
            {meal.image && (
              <TouchableOpacity onPress={onImagePress} activeOpacity={0.9}>
                <Image source={{ uri: meal.image }} style={st.mealExpandedImg} />
              </TouchableOpacity>
            )}
            {meal.ingredients && (
              <View style={st.ingredientsSection}>
                <Text style={st.ingredientsTitle}>İnqrediyentlər</Text>
                {meal.ingredients.map((ing: string, i: number) => (
                  <View key={i} style={st.ingredientItem}>
                    <View style={st.ingredientDot} />
                    <Text style={st.ingredientText}>{ing}</Text>
                  </View>
                ))}
              </View>
            )}
            {!readOnly && meal.status === 'eaten' && (
              <View style={st.ratingSection}>
                <Text style={st.ratingTitle}>Yemeyi qiymətləndirin</Text>
                <View style={st.ratingStars}>
                  {[1, 2, 3, 4, 5].map(star => (
                    <TouchableOpacity key={star} onPress={() => {
                      setRating(star);
                      if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }}>
                      <Ionicons name={star <= rating ? 'star' : 'star-outline'} size={28} color={star <= rating ? Colors.warning : Colors.borderLight} />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </Animated.View>
        )}
      </AnimatedTouchable>
    </Animated.View>
  );
}

export default function NutritionScreen() {
  const router = useRouter();
  const [meals, setMeals] = useState<any[]>([]);
  const [daily, setDaily] = useState<any>(null);
  const [extraFoods, setExtraFoods] = useState<Array<{ id: string; name: string; amount: string }>>([]);
  const [savedAddresses, setSavedAddresses] = useState<any>({});
  const [selectedTomorrowAddressType, setSelectedTomorrowAddressType] = useState<'home' | 'work' | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedMeal, setExpandedMeal] = useState<string | null>(null);
  const [imageModal, setImageModal] = useState<string | null>(null);
  const [weightModal, setWeightModal] = useState(false);
  const [weightInput, setWeightInput] = useState('');

  const [extraModal, setExtraModal] = useState(false);
  const [extraFoodName, setExtraFoodName] = useState('');
  const [extraFoodAmount, setExtraFoodAmount] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  });

  const dateKey = new Date().toISOString().slice(0, 10);

  const loadData = useCallback(async () => {
    try {
      const [m, d, savedExtraRaw, savedAddressesRaw, tomorrowSelectionRaw] = await Promise.all([
        api.getTodayMeals(),
        api.getToday(),
        AsyncStorage.getItem(EXTRA_FOOD_KEY),
        AsyncStorage.getItem(SAVED_ADDRESSES_KEY),
        AsyncStorage.getItem(TOMORROW_DELIVERY_SELECTION_KEY),
      ]);
      setMeals(m); setDaily(d);
      const savedExtra = savedExtraRaw ? JSON.parse(savedExtraRaw) : {};
      setExtraFoods(Array.isArray(savedExtra?.[dateKey]) ? savedExtra[dateKey] : []);
      const addr = savedAddressesRaw ? JSON.parse(savedAddressesRaw) : {};
      setSavedAddresses(addr || {});
      const tSel = tomorrowSelectionRaw ? JSON.parse(tomorrowSelectionRaw) : {};
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowKey = tomorrow.toISOString().slice(0, 10);
      const rawType = tSel?.[tomorrowKey] as string | undefined;
      const selectedType = rawType === 'work' || rawType === 'home' ? rawType : null;
      setSelectedTomorrowAddressType(selectedType);
    } catch {}
  }, [dateKey]);

  useEffect(() => { loadData(); }, []);
  async function onRefresh() { setRefreshing(true); await loadData(); setRefreshing(false); }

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

  async function saveExtraFood() {
    if (!extraFoodName.trim()) {
      Alert.alert('Xəta', 'Nə yediyinizi yazın');
      return;
    }
    const entry = {
      id: `${Date.now()}`,
      name: extraFoodName.trim(),
      amount: extraFoodAmount.trim() || 'Miqdar qeyd edilməyib',
    };
    try {
      const raw = await AsyncStorage.getItem(EXTRA_FOOD_KEY);
      const data = raw ? JSON.parse(raw) : {};
      const dayList = [...(Array.isArray(data?.[dateKey]) ? data[dateKey] : []), entry];
      const next = { ...data, [dateKey]: dayList };
      await AsyncStorage.setItem(EXTRA_FOOD_KEY, JSON.stringify(next));
      setExtraFoods(dayList);
      setExtraFoodName('');
      setExtraFoodAmount('');
      setExtraModal(false);
      if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert('Xəta', 'Əlavə qida qeydi saxlanılmadı');
    }
  }

  const todayDate = new Date();
  const todayOnly = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate());
  const tomorrowOnly = new Date(todayOnly);
  tomorrowOnly.setDate(todayOnly.getDate() + 1);
  const isTomorrowView = selectedDate.getTime() === tomorrowOnly.getTime();
  const isTodayView = selectedDate.getTime() === todayOnly.getTime();
  const deadline = new Date(tomorrowOnly);
  deadline.setHours(4, 0, 0, 0);
  const canSetTomorrowAddress = isTomorrowView && new Date().getTime() <= deadline.getTime();

  async function chooseTomorrowAddress(type: 'home' | 'work') {
    if (!canSetTomorrowAddress) return;
    if (!savedAddresses?.[type]) return;
    const tomorrowKey = tomorrowOnly.toISOString().slice(0, 10);
    try {
      const raw = await AsyncStorage.getItem(TOMORROW_DELIVERY_SELECTION_KEY);
      const data = raw ? JSON.parse(raw) : {};
      const next = { ...data, [tomorrowKey]: type };
      await AsyncStorage.setItem(TOMORROW_DELIVERY_SELECTION_KEY, JSON.stringify(next));
      setSelectedTomorrowAddressType(type);
    } catch {}
  }

  const mealLabels: any = { breakfast: 'Səhər yeməyi', lunch: 'Nahar', dinner: 'Şam yeməyi', snack: 'Qəlyanaltı' };
  const baseMeals = ['breakfast', 'lunch', 'dinner', 'snack']
    .map(t => meals.find(m => m.type === t))
    .filter(Boolean);
  const orderedMeals = [...baseMeals];
  if (!orderedMeals.some((m: any) => m.type === 'snack')) {
    orderedMeals.push({
      id: 'snack-local',
      type: 'snack',
      name: 'Yüngül qəlyanaltı',
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      status: 'pending',
      delivery_status: null,
      image: null,
      ingredients: ['Günün əlavə qida qeydlərini aşağıdan əlavə edə bilərsiniz'],
    });
  }
  const displayMeals = !isTodayView
    ? orderedMeals.map((m: any) => ({ ...m, status: 'pending', delivery_status: 'preparing' }))
    : orderedMeals.map((m: any) => ({ ...m, delivery_status: 'delivered' }));
  const calT = daily?.calories_target || 2035;
  const calC = daily?.calories_consumed || 0;
  const calR = Math.max(0, calT - calC);
  const calBurn = daily?.exercise_burn || 0;
  const proteinC = daily?.protein_consumed || 0;
  const proteinT = daily?.protein_target || 120;
  const carbC = daily?.carb_consumed || 0;
  const carbT = daily?.carb_target || 200;
  const fatC = daily?.fat_consumed || 0;
  const fatT = daily?.fat_target || 55;
  return (
    <SafeAreaView style={st.container}>
      {/* Image Modal */}
      <Modal visible={!!imageModal} transparent animationType="fade">
        <TouchableOpacity style={st.imgModal} onPress={() => setImageModal(null)} activeOpacity={1}>
          <Animated.View entering={FadeIn} style={st.imgModalContent}>
            {imageModal && <Image source={{ uri: imageModal }} style={st.imgModalImg} resizeMode="cover" />}
          </Animated.View>
          <TouchableOpacity style={st.imgModalClose} onPress={() => setImageModal(null)}>
            <Ionicons name="close-circle" size={36} color="#FFF" />
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <Modal visible={weightModal} transparent animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={st.nWeightModalOverlay}>
          <Animated.View entering={FadeInUp.springify()} style={st.nWeightModalContent}>
            <View style={st.nWeightModalHandle} />
            <Text style={st.nWeightModalTitle}>Bugünkü çəkiniz</Text>
            <TextInput
              style={st.nWeightModalInput}
              placeholder="75.5"
              placeholderTextColor="#CCC"
              keyboardType="decimal-pad"
              value={weightInput}
              onChangeText={setWeightInput}
              autoFocus
            />
            <Text style={st.nWeightModalHint}>Kilogram olaraq daxil edin</Text>
            <View style={st.nWeightModalBtns}>
              <TouchableOpacity style={st.nWeightModalCancelBtn} onPress={() => setWeightModal(false)}>
                <Text style={st.nWeightModalCancelText}>Ləğv et</Text>
              </TouchableOpacity>
              <TouchableOpacity style={st.nWeightModalSaveBtn} onPress={saveWeight}>
                <Text style={st.nWeightModalSaveText}>Qeyd et</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
      <Modal visible={extraModal} transparent animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={st.nWeightModalOverlay}>
          <Animated.View entering={FadeInUp.springify()} style={st.nWeightModalContent}>
            <View style={st.nWeightModalHandle} />
            <Text style={st.nWeightModalTitle}>Əlavə qida qəbul etdim</Text>
            <TextInput
              style={st.nWeightModalInput}
              placeholder="Nə yediniz?"
              placeholderTextColor="#CCC"
              value={extraFoodName}
              onChangeText={setExtraFoodName}
              autoFocus
            />
            <TextInput
              style={[st.nWeightModalInput, { marginTop: 10 }]}
              placeholder="Təxmini miqdar (məs: 1 porsiya, 150 qram)"
              placeholderTextColor="#CCC"
              value={extraFoodAmount}
              onChangeText={setExtraFoodAmount}
            />
            <Text style={st.nWeightModalHint}>Bu qeyd yalnız bu gün üçün saxlanılır</Text>
            <View style={st.nWeightModalBtns}>
              <TouchableOpacity style={st.nWeightModalCancelBtn} onPress={() => setExtraModal(false)}>
                <Text style={st.nWeightModalCancelText}>Ləğv et</Text>
              </TouchableOpacity>
              <TouchableOpacity style={st.nWeightModalSaveBtn} onPress={saveExtraFood}>
                <Text style={st.nWeightModalSaveText}>Qeyd et</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        showsVerticalScrollIndicator={false} contentContainerStyle={st.scrollContent}
      >
        <WeekCalendar onPress={() => {}} selectedDate={selectedDate} onSelectDate={setSelectedDate} />

        <ProductTourAnchor tourKey="nutrition_macros">
        <Animated.View entering={FadeInDown.delay(100)} style={st.header}>
          <Text style={st.title}>Qidalanma</Text>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(150).springify()} style={st.calorieCard}>
          <View style={st.calorieHeader}>
            <Text style={st.calorieTitle}>Kalori Hədəfi: </Text>
            <Text style={st.calorieTitleValue}>{calT} kkal</Text>
          </View>

          <View style={st.calorieBody}>
            <View style={st.ringWrap}>
              <GradientRing size={160} strokeWidth={14} progress={calC / calT} colors={['#C5E84D', '#10B981']} />
              <View style={st.ringCenter}>
                <Text style={st.ringVal}>{calR}</Text>
                <Text style={st.ringUnit}>kkal</Text>
                <Text style={st.ringLabel}>Qalır</Text>
              </View>
            </View>

            <View style={st.calorieInfo}>
              <View style={st.calorieInfoRow}>
                <View style={st.calorieInfoIconWrap}>
                  <Ionicons name="nutrition-outline" size={22} color="#10B981" />
                </View>
                <View>
                  <Text style={st.calorieInfoVal}>{calC} kkal</Text>
                  <Text style={st.calorieInfoLabel}>Qida qəbulu</Text>
                </View>
              </View>
              <View style={st.calorieInfoRow}>
                <View style={[st.calorieInfoIconWrap, st.calorieInfoIconWrapBurn]}>
                  <Ionicons name="flame-outline" size={22} color="#F59E0B" />
                </View>
                <View>
                  <Text style={st.calorieInfoVal}>{calBurn} kkal</Text>
                  <Text style={st.calorieInfoLabel}>Məşq yanması</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={st.macroRow}>
            <View style={st.macroItem}>
              <Text style={st.macroLabel}>Karbo</Text>
              <Text style={st.macroValue}>{carbC}<Text style={st.macroTarget}>/{carbT}q</Text></Text>
            </View>
            <View style={st.macroDivider} />
            <View style={st.macroItem}>
              <Text style={st.macroLabel}>Zülal</Text>
              <Text style={st.macroValue}>{proteinC}<Text style={st.macroTarget}>/{proteinT}q</Text></Text>
            </View>
            <View style={st.macroDivider} />
            <View style={st.macroItem}>
              <Text style={st.macroLabel}>Yağ</Text>
              <Text style={st.macroValue}>{fatC}<Text style={st.macroTarget}>/{fatT}q</Text></Text>
            </View>
          </View>
        </Animated.View>
        </ProductTourAnchor>

        <ProductTourAnchor tourKey="home_weight">
          <Animated.View entering={FadeInUp.delay(320).springify()} style={st.quickRow}>
            <TouchableOpacity style={st.quickCard} onPress={() => setWeightModal(true)}>
              <Ionicons name="scale-outline" size={24} color="#F59E0B" />
              <Text style={st.quickLabel}>Çəki qeyd et</Text>
            </TouchableOpacity>
          </Animated.View>
        </ProductTourAnchor>

        <ProductTourAnchor tourKey="nutrition_meals">
        <View style={st.mealsSection}>
          <Text style={st.sectionTitle}>
            {isTodayView ? 'Bu günün yeməkləri' : isTomorrowView ? 'Sabahın yeməkləri' : 'Seçilmiş günün yeməkləri'}
          </Text>
          {displayMeals.map((meal: any, index: number) => (
            <MealCard key={meal.id} meal={meal} index={index}
              readOnly={!isTodayView}
              isExpanded={expandedMeal === meal.id}
              onToggle={() => setExpandedMeal(expandedMeal === meal.id ? null : meal.id)}
              onImagePress={() => meal.image && setImageModal(meal.image)}
              labels={mealLabels} />
          ))}
        </View>
        </ProductTourAnchor>

        {isTomorrowView ? (
          <View style={st.addressCard}>
            <Text style={st.addressTitle}>Sabah üçün çatdırılma ünvanı</Text>
            <Text style={st.addressHint}>
              {canSetTomorrowAddress
                ? 'Ünvan seçimini sabah saat 04:00-a qədər dəyişə bilərsiniz.'
                : 'Ünvan seçimi üçün vaxt tamamlandı (04:00 keçib).'}
            </Text>
            <View style={st.addressOptions}>
              {(['home', 'work'] as const).map((t) => {
                const labels: Record<'home' | 'work', string> = { home: '1-ci ünvan', work: '2-ci ünvan' };
                const hasAddress = !!savedAddresses?.[t];
                const selected = selectedTomorrowAddressType === t;
                return (
                  <TouchableOpacity
                    key={t}
                    style={[st.addressOptionBtn, selected && st.addressOptionBtnActive, (!hasAddress || !canSetTomorrowAddress) && st.addressOptionBtnDisabled]}
                    disabled={!hasAddress || !canSetTomorrowAddress}
                    onPress={() => chooseTomorrowAddress(t)}
                  >
                    <Text style={[st.addressOptionText, selected && st.addressOptionTextActive]}>{labels[t]}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {!savedAddresses?.home && !savedAddresses?.work ? (
              <Text style={st.addressMissing}>Ünvan tapılmadı. Əvvəlcə “Ünvanlarım” bölməsindən ünvan əlavə edin.</Text>
            ) : null}
          </View>
        ) : null}

        <View style={st.extraIntakeCard}>
          <TouchableOpacity style={st.extraIntakeBtn} onPress={() => setExtraModal(true)} activeOpacity={0.9}>
            <Ionicons name="add-circle-outline" size={18} color={Colors.primary} />
            <Text style={st.extraIntakeBtnText}>Əlavə qida qəbul etdim</Text>
          </TouchableOpacity>
          {extraFoods.length > 0 ? (
            <View style={st.extraFoodList}>
              {extraFoods.map((f) => (
                <View key={f.id} style={st.extraFoodItem}>
                  <Text style={st.extraFoodName}>{f.name}</Text>
                  <Text style={st.extraFoodAmount}>{f.amount}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingBottom: 20 },
  calendarStrip: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, marginBottom: 16, marginTop: 6 },
  calendarIcon: {
    width: 42, height: 42, borderRadius: 12, backgroundColor: '#F2F2F2',
    justifyContent: 'center', alignItems: 'center', marginRight: 8,
  },
  calendarRow: { gap: 4, paddingRight: 20 },
  calendarDay: { alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  calendarDayActive: { backgroundColor: '#1A1A2E' },
  calendarDayName: { fontSize: 12, fontWeight: '500', color: '#999', marginBottom: 4 },
  calendarDayNameActive: { color: '#FFF' },
  calendarDayNum: { fontSize: 16, fontWeight: '700', color: '#1A1A2E' },
  calendarDayNumActive: { color: '#FFF' },
  calendarTodayLabel: { fontSize: 10, fontWeight: '600', color: Colors.primary, marginTop: 2 },
  header: { paddingHorizontal: Spacing.xl, paddingTop: 12, marginBottom: 20 },
  title: { fontSize: 28, fontWeight: '700', color: Colors.text },
  calorieCard: {
    marginHorizontal: Spacing.xl,
    backgroundColor: Colors.card,
    borderRadius: Radius.xxl,
    padding: 20,
    marginBottom: 20,
    ...Shadows.sm,
  },
  calorieHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  calorieTitle: { fontSize: 16, fontWeight: '600', color: '#1A1A2E' },
  calorieTitleValue: { fontSize: 16, fontWeight: '700', color: '#4CAF50' },
  calorieBody: { flexDirection: 'row', alignItems: 'center', gap: 20, marginBottom: 16 },
  ringWrap: { position: 'relative', width: 160, height: 160 },
  ringCenter: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  ringVal: { fontSize: 36, fontWeight: '800', color: '#1A1A2E' },
  ringUnit: { fontSize: 14, fontWeight: '600', color: '#999', marginTop: -2 },
  ringLabel: { fontSize: 13, color: '#999', marginTop: 2 },
  calorieInfo: { flex: 1, gap: 20 },
  calorieInfoRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  calorieInfoIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ECFDF5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  calorieInfoIconWrapBurn: { backgroundColor: '#FFF7ED' },
  calorieInfoVal: { fontSize: 15, fontWeight: '700', color: '#1A1A2E' },
  calorieInfoLabel: { fontSize: 13, color: '#999', marginTop: 1 },
  macroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F2F2F2',
  },
  macroItem: { alignItems: 'center' },
  macroDivider: { width: 1, height: 30, backgroundColor: '#F0F0F0' },
  macroLabel: { fontSize: 13, fontWeight: '500', color: '#999', marginBottom: 4 },
  macroValue: { fontSize: 16, fontWeight: '700', color: '#1A1A2E' },
  macroTarget: { fontSize: 14, fontWeight: '500', color: '#999' },
  quickRow: { flexDirection: 'row', gap: 12, paddingHorizontal: Spacing.xl, marginBottom: 14 },
  quickCard: {
    flex: 1, backgroundColor: '#FFFFFF', borderRadius: Radius.xl, paddingVertical: 16,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#F0F0F0', ...Shadows.sm,
  },
  quickLabel: { marginTop: 8, fontSize: 13, fontWeight: '600', color: '#1A1A2E' },

  mealsSection: { paddingHorizontal: Spacing.xl, marginBottom: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: Colors.text, marginBottom: 16 },
  extraIntakeCard: {
    marginHorizontal: Spacing.xl,
    marginBottom: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 14,
    ...Shadows.sm,
  },
  extraIntakeBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  extraIntakeBtnText: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  extraFoodList: { marginTop: 10, marginBottom: 2, gap: 8 },
  extraFoodItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  extraFoodName: { fontSize: 14, fontWeight: '700', color: Colors.text },
  extraFoodAmount: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  addressCard: {
    marginHorizontal: Spacing.xl,
    marginBottom: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 14,
    ...Shadows.sm,
  },
  addressTitle: { fontSize: 16, fontWeight: '800', color: Colors.text },
  addressHint: { marginTop: 6, fontSize: 12, color: Colors.textSecondary },
  addressOptions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  addressOptionBtn: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  addressOptionBtnActive: { borderColor: Colors.primary, backgroundColor: '#EEF2FF' },
  addressOptionBtnDisabled: { opacity: 0.5 },
  addressOptionText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  addressOptionTextActive: { color: Colors.primary },
  addressMissing: { marginTop: 10, fontSize: 12, color: Colors.error },

  mealCard: { backgroundColor: Colors.card, borderRadius: Radius.xl, marginBottom: 12, overflow: 'hidden', ...Shadows.sm },
  mealHeader: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  mealCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  mealCircleEaten: { borderColor: Colors.success, backgroundColor: '#F0FDF4' },
  mealCheckBadge: { position: 'absolute', bottom: -2, right: -2, width: 20, height: 20, borderRadius: 10, backgroundColor: Colors.success, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#FFF' },
  mealInfo: { flex: 1 },
  mealType: { fontSize: 15, fontWeight: '700', color: Colors.text },
  mealName: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  deliveryRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  deliveryTxt: { fontSize: 12, fontWeight: '600', color: Colors.info },
  mealCal: { fontSize: 14, fontWeight: '700', color: Colors.primary, marginTop: 4 },
  mealMacros: { fontSize: 11, fontWeight: '400', color: Colors.textLight },
  statusEaten: { backgroundColor: Colors.successLight, paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.pill },
  statusTextEaten: { fontSize: 11, fontWeight: '600', color: Colors.success },
  statusSkipped: { backgroundColor: '#FEF2F2', paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.pill },
  statusTextSkipped: { fontSize: 11, fontWeight: '600', color: '#EF4444' },

  mealExpanded: { borderTopWidth: 1, borderTopColor: Colors.borderLight, padding: 16 },
  mealExpandedImg: { width: '100%', height: 180, borderRadius: Radius.lg, marginBottom: 16 },
  ingredientsSection: { marginBottom: 16 },
  ingredientsTitle: { fontSize: 14, fontWeight: '700', color: Colors.text, marginBottom: 10 },
  ingredientItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  ingredientDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.primary, marginRight: 10 },
  ingredientText: { fontSize: 14, color: Colors.textSecondary },

  ratingSection: { marginTop: 16, alignItems: 'center' },
  ratingTitle: { fontSize: 13, color: Colors.textSecondary, marginBottom: 8 },
  ratingStars: { flexDirection: 'row', gap: 8 },

  tipCard: { marginHorizontal: Spacing.xl, backgroundColor: Colors.warningLight, borderRadius: Radius.xl, padding: 16, flexDirection: 'row', gap: 14 },
  tipIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center' },
  tipContent: { flex: 1 },
  tipTitle: { fontSize: 14, fontWeight: '700', color: Colors.text, marginBottom: 4 },
  tipText: { fontSize: 13, color: Colors.textSecondary, lineHeight: 20 },

  imgModal: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', justifyContent: 'center', alignItems: 'center' },
  imgModalContent: { width: SW - 32, aspectRatio: 1, borderRadius: Radius.xl, overflow: 'hidden' },
  imgModalImg: { width: '100%', height: '100%' },
  imgModalClose: { position: 'absolute', top: 60, right: 16 },

  nWeightModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  nWeightModalContent: {
    backgroundColor: '#FFF', borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl,
    paddingHorizontal: 24, paddingTop: 12, paddingBottom: 36,
  },
  nWeightModalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#E5E7EB', alignSelf: 'center', marginBottom: 14 },
  nWeightModalTitle: { fontSize: 22, fontWeight: '700', color: Colors.text, marginBottom: 14, textAlign: 'center' },
  nWeightModalInput: {
    height: 54, borderRadius: 14, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#F9FAFB',
    paddingHorizontal: 16, fontSize: 18, color: Colors.text, textAlign: 'center',
  },
  nWeightModalHint: { textAlign: 'center', marginTop: 10, fontSize: 13, color: Colors.textLight, marginBottom: 16 },
  nWeightModalBtns: { flexDirection: 'row', gap: 12 },
  nWeightModalCancelBtn: { flex: 1, backgroundColor: '#F3F4F6', borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  nWeightModalCancelText: { fontSize: 16, fontWeight: '600', color: Colors.textSecondary },
  nWeightModalSaveBtn: { flex: 1, backgroundColor: Colors.button, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  nWeightModalSaveText: { fontSize: 16, fontWeight: '700', color: '#FFF' },
});
