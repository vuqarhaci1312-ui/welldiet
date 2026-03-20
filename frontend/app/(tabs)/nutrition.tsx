import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Image, Modal, Platform, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { CameraView, useCameraPermissions, BarcodeScanningResult } from 'expo-camera';
import Animated, { 
  FadeIn, FadeInDown, FadeInUp, FadeOut, 
  useSharedValue, useAnimatedStyle, withSpring, withTiming,
  Layout, SlideInRight, SlideOutRight
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Colors, Spacing, Radius, Shadows } from '../../src/utils/theme';
import { api } from '../../src/utils/api';

const { width: SW } = Dimensions.get('window');
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

// Animated Macro Ring
function MacroRing({ size, progress, color, label, current, target }: any) {
  const strokeWidth = 6;
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(progress, 1) * circ);
  
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
          <Circle cx={size/2} cy={size/2} r={r} stroke={Colors.borderLight} strokeWidth={strokeWidth} fill="none" />
          <Circle cx={size/2} cy={size/2} r={r} stroke={color} strokeWidth={strokeWidth} fill="none" strokeDasharray={`${circ}`} strokeDashoffset={offset} strokeLinecap="round" />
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

// Meal Card Component with Animation
function MealCard({ meal, isExpanded, onToggle, onEat, onSkip, onImagePress, labels, times, deliveryLabels, index }: any) {
  const scale = useSharedValue(1);
  const expandHeight = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View 
      entering={FadeInUp.delay(200 + index * 100).springify()}
      layout={Layout.springify()}
    >
      <AnimatedTouchable 
        style={[st.mealCard, animatedStyle]} 
        onPress={onToggle}
        onPressIn={() => { scale.value = withSpring(0.98); }}
        onPressOut={() => { scale.value = withSpring(1); }}
        activeOpacity={1}
      >
        {/* Header */}
        <View style={st.mealHeader}>
          <TouchableOpacity onPress={onImagePress} activeOpacity={0.8}>
            <View style={[st.mealCircle, meal.status === 'eaten' && st.mealCircleEaten]}>
              {meal.image ? (
                <Image source={{ uri: meal.image }} style={st.mealCircleImg} />
              ) : (
                <Ionicons name="restaurant" size={24} color={Colors.textLight} />
              )}
              {meal.status === 'eaten' && (
                <View style={st.mealCheckBadge}>
                  <Ionicons name="checkmark" size={12} color="#FFF" />
                </View>
              )}
            </View>
          </TouchableOpacity>
          
          <View style={st.mealInfo}>
            <View style={st.mealTitleRow}>
              <Text style={st.mealType}>{labels[meal.type]}</Text>
              <Text style={st.mealTime}>{times[meal.type]}</Text>
            </View>
            <Text style={st.mealName} numberOfLines={1}>{meal.name}</Text>
            <View style={st.mealMacroRow}>
              <Text style={st.mealCal}>{meal.calories} kkal</Text>
              <Text style={st.mealMacros}>Z:{meal.protein}q · K:{meal.carbs}q · Y:{meal.fat}q</Text>
            </View>
          </View>
          
          <View style={[st.statusBadge, 
            meal.status === 'eaten' && st.statusEaten,
            meal.delivery_status === 'delivered' && meal.status !== 'eaten' && st.statusDelivered
          ]}>
            <Text style={[st.statusText,
              meal.status === 'eaten' && st.statusTextEaten,
              meal.delivery_status === 'delivered' && meal.status !== 'eaten' && st.statusTextDelivered
            ]}>
              {meal.status === 'eaten' ? '✓ Yedim' : deliveryLabels[meal.delivery_status]}
            </Text>
          </View>
        </View>

        {/* Expanded Content */}
        {isExpanded && (
          <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} style={st.mealExpanded}>
            {/* Large image */}
            {meal.image && (
              <TouchableOpacity onPress={onImagePress} activeOpacity={0.9}>
                <Image source={{ uri: meal.image }} style={st.mealExpandedImg} />
              </TouchableOpacity>
            )}
            
            {/* Ingredients */}
            {meal.ingredients && (
              <View style={st.ingredientsSection}>
                <Text style={st.ingredientsTitle}>İnqrediyentlər</Text>
                <View style={st.ingredientsList}>
                  {meal.ingredients.map((ing: string, i: number) => (
                    <View key={i} style={st.ingredientItem}>
                      <View style={st.ingredientDot} />
                      <Text style={st.ingredientText}>{ing}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
            
            {/* Allergens */}
            {meal.allergens?.length > 0 && (
              <View style={st.allergensRow}>
                <Ionicons name="warning-outline" size={14} color={Colors.warning} />
                {meal.allergens.map((a: string, i: number) => (
                  <View key={i} style={st.allergenChip}>
                    <Text style={st.allergenText}>{a}</Text>
                  </View>
                ))}
              </View>
            )}
            
            {/* Actions */}
            {meal.status !== 'eaten' && meal.status !== 'skipped' && (
              <View style={st.actionsRow}>
                <TouchableOpacity style={st.eatBtn} onPress={onEat} activeOpacity={0.8}>
                  <Ionicons name={meal.delivery_status === 'delivered' ? 'barcode-outline' : 'checkmark-circle'} size={20} color="#FFF" />
                  <Text style={st.eatBtnText}>{meal.delivery_status === 'delivered' ? 'Skan et' : 'Yedim'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={st.skipBtn} onPress={onSkip} activeOpacity={0.8}>
                  <Text style={st.skipBtnText}>Buraxdım</Text>
                </TouchableOpacity>
              </View>
            )}
            
            {/* Rating (if eaten) */}
            {meal.status === 'eaten' && (
              <View style={st.ratingSection}>
                <Text style={st.ratingTitle}>Yemeyi qiymətləndirin</Text>
                <View style={st.ratingStars}>
                  {[1,2,3,4,5].map(star => (
                    <TouchableOpacity key={star} onPress={() => {
                      if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }}>
                      <Ionicons name="star" size={28} color={star <= 4 ? Colors.warning : Colors.borderLight} />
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

const skipReasons = ['Ac deyildim', 'Bəyənmədim', 'Başqa bir şey yedim', 'Vaxtım olmadı'];

export default function NutritionScreen() {
  const [meals, setMeals] = useState<any[]>([]);
  const [daily, setDaily] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedMeal, setExpandedMeal] = useState<string|null>(null);
  const [imageModal, setImageModal] = useState<string|null>(null);
  const [skipModal, setSkipModal] = useState<string|null>(null);
  const [scannerModal, setScannerModal] = useState<string|null>(null);
  const [scanned, setScanned] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  const loadData = useCallback(async () => {
    try { 
      const [m, d] = await Promise.all([api.getTodayMeals(), api.getToday()]); 
      setMeals(m); 
      setDaily(d); 
    } catch {}
  }, []);
  
  useEffect(() => { loadData(); }, []);
  
  async function onRefresh() { 
    setRefreshing(true); 
    await loadData(); 
    setRefreshing(false); 
  }

  function openBarcodeScanner(mealId: string) {
    setScanned(false);
    setScanSuccess(false);
    setScannerModal(mealId);
  }

  const handleBarcodeScanned = async ({ type, data }: BarcodeScanningResult) => {
    if (scanned || !scannerModal) return;
    setScanned(true);
    if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setScanSuccess(true);
    setTimeout(async () => {
      try { await api.confirmMeal(scannerModal, 'eaten'); loadData(); } catch {}
      setTimeout(() => { setScannerModal(null); setScanSuccess(false); setScanned(false); }, 600);
    }, 400);
  };

  async function confirmMeal(mealId: string) {
    if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try { await api.confirmMeal(mealId, 'eaten'); loadData(); } catch {}
  }

  async function skipMeal(mealId: string, reason: string) {
    try { await api.confirmMeal(mealId, 'skipped', reason); setSkipModal(null); loadData(); } catch {}
  }

  const mealLabels: any = { breakfast: 'Səhər yeməyi', lunch: 'Nahar', dinner: 'Şam yeməyi' };
  const mealTimes: any = { breakfast: '08:00 - 10:00', lunch: '12:00 - 14:00', dinner: '18:00 - 20:00' };
  const deliveryLabels: any = { pending: 'Gözlənilir', preparing: 'Hazırlanır', shipped: 'Yolda', delivering: 'Çatdırılır', delivered: 'Çatdı' };
  const orderedMeals = ['breakfast', 'lunch', 'dinner'].map(type => meals.find(m => m.type === type)).filter(Boolean);

  const calPercent = Math.round(((daily?.calories_consumed || 0) / (daily?.calories_target || 2000)) * 100);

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

      {/* Skip Reason Modal */}
      <Modal visible={!!skipModal} transparent animationType="slide">
        <View style={st.skipOverlay}>
          <Animated.View entering={FadeInUp.springify()} style={st.skipContent}>
            <View style={st.skipHandle} />
            <Text style={st.skipTitle}>Niyə buraxdınız?</Text>
            {skipReasons.map((r, i) => (
              <TouchableOpacity key={i} style={st.skipOption} onPress={() => skipMeal(skipModal!, r)}>
                <Text style={st.skipOptionText}>{r}</Text>
                <Ionicons name="chevron-forward" size={20} color={Colors.textLight} />
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={st.skipCancel} onPress={() => setSkipModal(null)}>
              <Text style={st.skipCancelText}>Ləğv et</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>

      {/* Barcode Scanner Modal */}
      <Modal visible={!!scannerModal} animationType="slide" presentationStyle="fullScreen">
        <View style={st.scannerContainer}>
          <SafeAreaView style={st.scannerHeader}>
            <TouchableOpacity style={st.scannerCloseBtn} onPress={() => { setScannerModal(null); setScanned(false); setScanSuccess(false); }}>
              <Ionicons name="close" size={28} color="#FFF" />
            </TouchableOpacity>
            <Text style={st.scannerTitle}>Barkodu skan edin</Text>
            <View style={{ width: 44 }} />
          </SafeAreaView>

          {!permission?.granted ? (
            <View style={st.permissionContainer}>
              <Ionicons name="camera-outline" size={64} color="#FFF" />
              <Text style={st.permissionText}>Kamera icazəsi lazımdır</Text>
              <TouchableOpacity style={st.permissionBtn} onPress={requestPermission}>
                <Text style={st.permissionBtnText}>İcazə ver</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <CameraView
              style={StyleSheet.absoluteFill}
              barcodeScannerSettings={{ barcodeTypes: ['qr', 'ean13', 'ean8', 'code128', 'code39', 'upc_a', 'upc_e'] }}
              onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
            />
          )}

          <View style={st.scannerOverlay}>
            <View style={st.scannerTop} />
            <View style={st.scannerMiddle}>
              <View style={st.scannerSide} />
              <View style={[st.scannerFrame, scanSuccess && st.scannerFrameSuccess]}>
                {scanSuccess && <Ionicons name="checkmark-circle" size={80} color={Colors.success} />}
                <View style={[st.corner, st.cornerTL]} />
                <View style={[st.corner, st.cornerTR]} />
                <View style={[st.corner, st.cornerBL]} />
                <View style={[st.corner, st.cornerBR]} />
              </View>
              <View style={st.scannerSide} />
            </View>
            <View style={st.scannerBottom}>
              <Text style={st.scannerHint}>{scanSuccess ? 'Təsdiqləndi!' : 'Yemək qutusundakı barkodu çərçivəyə tutun'}</Text>
              {!scanSuccess && (
                <TouchableOpacity style={st.skipScanBtn} onPress={() => { if (scannerModal) { confirmMeal(scannerModal); setScannerModal(null); } }}>
                  <Text style={st.skipScanText}>Skansız davam et</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

      <ScrollView 
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={st.scrollContent}
      >
        {/* Header */}
        <Animated.View entering={FadeInDown.delay(100)} style={st.header}>
          <Text style={st.title}>Qidalanma</Text>
          <View style={st.calorieSummary}>
            <Text style={st.calorieText}>{daily?.calories_consumed || 0} / {daily?.calories_target || 2000} kkal</Text>
            <View style={[st.calorieBadge, calPercent >= 100 && st.calorieBadgeFull]}>
              <Text style={[st.caloriePercent, calPercent >= 100 && st.caloriePercentFull]}>{calPercent}%</Text>
            </View>
          </View>
        </Animated.View>

        {/* Macros Section */}
        <Animated.View entering={FadeInUp.delay(150).springify()} style={st.macrosCard}>
          <View style={st.macrosHeader}>
            <Text style={st.macrosTitle}>Makrolar</Text>
            <TouchableOpacity>
              <Text style={st.macrosLink}>Ətraflı →</Text>
            </TouchableOpacity>
          </View>
          <View style={st.macrosGrid}>
            <MacroRing 
              size={70} 
              progress={(daily?.protein_consumed || 0) / (daily?.protein_target || 120)} 
              color={Colors.success} 
              label="Zülal" 
              current={daily?.protein_consumed || 0} 
              target={daily?.protein_target || 120} 
            />
            <MacroRing 
              size={70} 
              progress={(daily?.carb_consumed || 0) / (daily?.carb_target || 200)} 
              color={Colors.warning} 
              label="Karbo" 
              current={daily?.carb_consumed || 0} 
              target={daily?.carb_target || 200} 
            />
            <MacroRing 
              size={70} 
              progress={(daily?.fat_consumed || 0) / (daily?.fat_target || 55)} 
              color={Colors.coral} 
              label="Yağ" 
              current={daily?.fat_consumed || 0} 
              target={daily?.fat_target || 55} 
            />
          </View>
        </Animated.View>

        {/* Meals Section */}
        <View style={st.mealsSection}>
          <Text style={st.sectionTitle}>Bu günün yeməkləri</Text>
          {orderedMeals.map((meal: any, index: number) => (
            <MealCard
              key={meal.id}
              meal={meal}
              index={index}
              isExpanded={expandedMeal === meal.id}
              onToggle={() => setExpandedMeal(expandedMeal === meal.id ? null : meal.id)}
              onEat={() => meal.delivery_status === 'delivered' ? openBarcodeScanner(meal.id) : confirmMeal(meal.id)}
              onSkip={() => setSkipModal(meal.id)}
              onImagePress={() => meal.image && setImageModal(meal.image)}
              labels={mealLabels}
              times={mealTimes}
              deliveryLabels={deliveryLabels}
            />
          ))}
        </View>

        {/* Tips Card */}
        <Animated.View entering={FadeInUp.delay(500).springify()} style={st.tipCard}>
          <View style={st.tipIcon}>
            <Ionicons name="bulb" size={24} color={Colors.warning} />
          </View>
          <View style={st.tipContent}>
            <Text style={st.tipTitle}>Günün ipucu</Text>
            <Text style={st.tipText}>Yeməkdən 30 dəqiqə əvvəl su için. Bu həzmi yaxşılaşdırır və doyma hissini artırır.</Text>
          </View>
        </Animated.View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingBottom: 20 },
  
  header: { paddingHorizontal: Spacing.xl, paddingTop: 12, marginBottom: 20 },
  title: { fontSize: 28, fontWeight: '700', color: Colors.text },
  calorieSummary: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 12 },
  calorieText: { fontSize: 16, fontWeight: '600', color: Colors.textSecondary },
  calorieBadge: { backgroundColor: Colors.primaryLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill },
  calorieBadgeFull: { backgroundColor: Colors.success },
  caloriePercent: { fontSize: 13, fontWeight: '700', color: Colors.button },
  caloriePercentFull: { color: '#FFF' },
  
  macrosCard: { marginHorizontal: Spacing.xl, backgroundColor: Colors.card, borderRadius: Radius.xxl, padding: 20, marginBottom: 20, ...Shadows.sm },
  macrosHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  macrosTitle: { fontSize: 16, fontWeight: '600', color: Colors.text },
  macrosLink: { fontSize: 13, fontWeight: '600', color: Colors.primary },
  macrosGrid: { flexDirection: 'row', justifyContent: 'space-around' },
  
  mealsSection: { paddingHorizontal: Spacing.xl, marginBottom: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: Colors.text, marginBottom: 16 },
  
  mealCard: { backgroundColor: Colors.card, borderRadius: Radius.xl, marginBottom: 12, overflow: 'hidden', ...Shadows.sm },
  mealHeader: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 14 },
  mealCircle: { width: 60, height: 60, borderRadius: 30, borderWidth: 2, borderColor: Colors.warning, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF' },
  mealCircleEaten: { borderColor: Colors.success },
  mealCircleImg: { width: 52, height: 52, borderRadius: 26 },
  mealCheckBadge: { position: 'absolute', bottom: -2, right: -2, width: 20, height: 20, borderRadius: 10, backgroundColor: Colors.success, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#FFF' },
  mealInfo: { flex: 1 },
  mealTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  mealType: { fontSize: 15, fontWeight: '700', color: Colors.text },
  mealTime: { fontSize: 12, color: Colors.textSecondary },
  mealName: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  mealMacroRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 8 },
  mealCal: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  mealMacros: { fontSize: 11, color: Colors.textLight },
  statusBadge: { backgroundColor: Colors.warningLight, paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.pill },
  statusEaten: { backgroundColor: Colors.successLight },
  statusDelivered: { backgroundColor: Colors.infoLight },
  statusText: { fontSize: 11, fontWeight: '600', color: Colors.warning },
  statusTextEaten: { color: Colors.success },
  statusTextDelivered: { color: Colors.info },
  
  mealExpanded: { borderTopWidth: 1, borderTopColor: Colors.borderLight, padding: 16 },
  mealExpandedImg: { width: '100%', height: 180, borderRadius: Radius.lg, marginBottom: 16 },
  ingredientsSection: { marginBottom: 16 },
  ingredientsTitle: { fontSize: 14, fontWeight: '700', color: Colors.text, marginBottom: 10 },
  ingredientsList: {},
  ingredientItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  ingredientDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.primary, marginRight: 10 },
  ingredientText: { fontSize: 14, color: Colors.textSecondary },
  allergensRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  allergenChip: { backgroundColor: Colors.warningLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill },
  allergenText: { fontSize: 11, fontWeight: '600', color: Colors.warning },
  
  actionsRow: { flexDirection: 'row', gap: 12 },
  eatBtn: { flex: 1, flexDirection: 'row', backgroundColor: Colors.button, borderRadius: Radius.lg, paddingVertical: 14, justifyContent: 'center', alignItems: 'center', gap: 8 },
  eatBtnText: { color: '#FFF', fontSize: 15, fontWeight: '600' },
  skipBtn: { flex: 1, backgroundColor: Colors.background, borderRadius: Radius.lg, paddingVertical: 14, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  skipBtnText: { color: Colors.textSecondary, fontSize: 15, fontWeight: '600' },
  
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
  
  skipOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  skipContent: { backgroundColor: Colors.card, borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl, padding: 24, paddingBottom: 40 },
  skipHandle: { width: 40, height: 4, backgroundColor: Colors.border, borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  skipTitle: { fontSize: 20, fontWeight: '700', color: Colors.text, marginBottom: 20 },
  skipOption: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  skipOptionText: { fontSize: 16, color: Colors.text },
  skipCancel: { paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  skipCancelText: { fontSize: 16, color: Colors.textSecondary, fontWeight: '600' },
  
  scannerContainer: { flex: 1, backgroundColor: '#000' },
  scannerHeader: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 8 },
  scannerCloseBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  scannerTitle: { fontSize: 18, fontWeight: '700', color: '#FFF' },
  permissionContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  permissionText: { fontSize: 16, color: '#FFF', textAlign: 'center', marginTop: 16, marginBottom: 24 },
  permissionBtn: { backgroundColor: Colors.primary, borderRadius: Radius.xl, paddingVertical: 14, paddingHorizontal: 32 },
  permissionBtnText: { fontSize: 16, fontWeight: '700', color: Colors.button },
  scannerOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  scannerTop: { flex: 1, width: '100%', backgroundColor: 'rgba(0,0,0,0.6)' },
  scannerMiddle: { flexDirection: 'row', height: 260 },
  scannerSide: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  scannerFrame: { width: 260, height: 260, borderWidth: 0, justifyContent: 'center', alignItems: 'center' },
  scannerFrameSuccess: { backgroundColor: 'rgba(16,185,129,0.2)' },
  corner: { position: 'absolute', width: 30, height: 30, borderColor: Colors.primary, borderWidth: 4 },
  cornerTL: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 8 },
  cornerTR: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 8 },
  cornerBL: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 8 },
  cornerBR: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 8 },
  scannerBottom: { flex: 1, width: '100%', backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', paddingTop: 32 },
  scannerHint: { fontSize: 15, color: '#FFF', textAlign: 'center', paddingHorizontal: 32 },
  skipScanBtn: { marginTop: 24, paddingVertical: 12, paddingHorizontal: 28, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: Radius.pill },
  skipScanText: { fontSize: 14, fontWeight: '600', color: '#FFF' },
});
