import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Image, Modal, Platform, Dimensions, ActivityIndicator, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { CameraView, useCameraPermissions, BarcodeScanningResult } from 'expo-camera';
import { Colors, Spacing, Radius } from '../../src/utils/theme';
import { api } from '../../src/utils/api';

const { width: SW, height: SH } = Dimensions.get('window');

function MacroBar({ label, current, target, color }: { label: string; current: number; target: number; color: string }) {
  const pct = Math.min(current / target, 1);
  return (
    <View style={mbS.w}><View style={mbS.r}><Text style={mbS.l}>{label}</Text><Text style={mbS.v}>{current}/{target}q</Text></View>
    <View style={mbS.bg}><View style={[mbS.f, { width: `${pct*100}%`, backgroundColor: color }]} /></View></View>
  );
}
const mbS = StyleSheet.create({ w:{marginBottom:12}, r:{flexDirection:'row',justifyContent:'space-between',marginBottom:4}, l:{fontSize:14,color:Colors.textSecondary}, v:{fontSize:14,fontWeight:'600',color:Colors.text}, bg:{height:8,backgroundColor:Colors.border,borderRadius:4}, f:{height:8,borderRadius:4} });

const skipReasons = ['Ac deyildim', 'Bəyənmədim', 'Başqa bir şey yedim', 'Vaxtım olmadı'];

// Meal circle component for horizontal scroll
function MealCircle({ meal, onPress, onImagePress }: { meal: any; onPress: () => void; onImagePress: () => void }) {
  const mealLabels: any = { breakfast: 'Səhər', lunch: 'Nahar', dinner: 'Şam' };
  const statusColors: any = { 
    eaten: Colors.success, 
    pending: Colors.warning, 
    delivered: '#3B82F6' 
  };
  const borderColor = meal.status === 'eaten' ? Colors.success : 
                      meal.delivery_status === 'delivered' ? '#3B82F6' : Colors.warning;
  
  return (
    <TouchableOpacity style={st.mealCircleWrap} onPress={onPress}>
      <TouchableOpacity onPress={onImagePress} activeOpacity={0.8}>
        <View style={[st.mealCircleRing, { borderColor }]}>
          {meal.image ? (
            <Image source={{ uri: meal.image }} style={st.mealCircleImg} />
          ) : (
            <View style={st.mealCirclePlaceholder}>
              <Ionicons name="restaurant" size={24} color={Colors.textSecondary} />
            </View>
          )}
          {meal.status === 'eaten' && (
            <View style={st.mealCircleCheck}>
              <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
            </View>
          )}
        </View>
      </TouchableOpacity>
      <Text style={st.mealCircleLabel}>{mealLabels[meal.type]}</Text>
      <Text style={st.mealCircleCal}>{meal.calories} kkal</Text>
    </TouchableOpacity>
  );
}

export default function NutritionScreen() {
  const [meals, setMeals] = useState<any[]>([]);
  const [daily, setDaily] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedMeal, setExpandedMeal] = useState<string|null>(null);
  const [imageModal, setImageModal] = useState<string|null>(null);
  const [skipModal, setSkipModal] = useState<string|null>(null);
  
  // Barcode scanner states
  const [scannerModal, setScannerModal] = useState<string|null>(null);
  const [scanned, setScanned] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  const loadData = useCallback(async () => {
    try { const [m, d] = await Promise.all([api.getTodayMeals(), api.getToday()]); setMeals(m); setDaily(d); } catch {}
  }, []);
  useEffect(() => { loadData(); }, []);
  async function onRefresh() { setRefreshing(true); await loadData(); setRefreshing(false); }

  // Open barcode scanner for meal confirmation
  function openBarcodeScanner(mealId: string) {
    setScanned(false);
    setScanSuccess(false);
    setScannerModal(mealId);
  }

  // Handle barcode scanned
  const handleBarcodeScanned = async ({ type, data }: BarcodeScanningResult) => {
    if (scanned || !scannerModal) return;
    setScanned(true);
    
    // Haptic feedback
    if (Platform.OS === 'ios') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    
    // Show success animation
    setScanSuccess(true);
    
    // Wait a moment to show success state
    setTimeout(async () => {
      try {
        await api.confirmMeal(scannerModal, 'eaten');
        loadData();
      } catch {}
      
      // Close scanner after short delay
      setTimeout(() => {
        setScannerModal(null);
        setScanSuccess(false);
        setScanned(false);
      }, 800);
    }, 500);
  };

  async function confirmMealWithoutScan(mealId: string) {
    if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try { await api.confirmMeal(mealId, 'eaten'); loadData(); } catch {}
  }

  async function skipMeal(mealId: string, reason: string) {
    try { await api.confirmMeal(mealId, 'skipped', reason); setSkipModal(null); loadData(); } catch {}
  }

  const mealLabels: any = { breakfast: 'Səhər yeməyi', lunch: 'Nahar', dinner: 'Şam yeməyi' };
  const mealTimes: any = { breakfast: '08:00-10:00', lunch: '12:00-14:00', dinner: '18:00-20:00' };
  const deliveryLabels: any = { pending: 'Gözlənilir', preparing: 'Hazırlanır', shipped: 'Göndərildi', delivering: 'Yolda', delivered: 'Çatdırıldı' };

  // Sort meals by type order
  const orderedMeals = ['breakfast', 'lunch', 'dinner'].map(type => meals.find(m => m.type === type)).filter(Boolean);

  return (
    <SafeAreaView style={st.container}>
      {/* Image fullscreen modal - Instagram style */}
      <Modal visible={!!imageModal} transparent animationType="fade">
        <View style={st.imgModalBg}>
          <SafeAreaView style={st.imgModalHeader}>
            <TouchableOpacity style={st.imgModalCloseBtn} onPress={() => setImageModal(null)}>
              <Ionicons name="close" size={28} color="#FFF" />
            </TouchableOpacity>
          </SafeAreaView>
          <View style={st.imgModalContent}>
            {imageModal && (
              <Image 
                source={{ uri: imageModal }} 
                style={st.imgModalImg} 
                resizeMode="cover" 
              />
            )}
          </View>
          <View style={st.imgModalFooter}>
            <Text style={st.imgModalHint}>Bağlamaq üçün toxunun</Text>
          </View>
          <TouchableOpacity 
            style={StyleSheet.absoluteFill} 
            onPress={() => setImageModal(null)} 
            activeOpacity={1}
          />
        </View>
      </Modal>

      {/* Skip reason modal */}
      <Modal visible={!!skipModal} transparent animationType="slide">
        <View style={st.skipOverlay}>
          <View style={st.skipContent}>
            <Text style={st.skipTitle}>Səbəb qeyd edin</Text>
            {skipReasons.map((r, i) => (
              <TouchableOpacity testID={`skip-reason-${i}`} key={i} style={st.skipOption} onPress={() => skipMeal(skipModal!, r)}>
                <Text style={st.skipOptionText}>{r}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={st.skipCancel} onPress={() => setSkipModal(null)}><Text style={st.skipCancelText}>Ləğv et</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Barcode Scanner Modal */}
      <Modal visible={!!scannerModal} animationType="slide" presentationStyle="fullScreen">
        <View style={st.scannerContainer}>
          {/* Header */}
          <SafeAreaView style={st.scannerHeader}>
            <TouchableOpacity testID="close-scanner" style={st.scannerCloseBtn} onPress={() => { setScannerModal(null); setScanned(false); setScanSuccess(false); }}>
              <Ionicons name="close" size={28} color="#FFF" />
            </TouchableOpacity>
            <Text style={st.scannerTitle}>Barkodu skan edin</Text>
            <View style={{ width: 44 }} />
          </SafeAreaView>

          {/* Camera View */}
          {!permission?.granted ? (
            <View style={st.permissionContainer}>
              <Ionicons name="camera-outline" size={64} color="#FFF" />
              <Text style={st.permissionText}>Barkod skan etmək üçün kamera icazəsi lazımdır</Text>
              <TouchableOpacity style={st.permissionBtn} onPress={requestPermission}>
                <Text style={st.permissionBtnText}>İcazə ver</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <CameraView
              style={StyleSheet.absoluteFill}
              barcodeScannerSettings={{
                barcodeTypes: ['qr', 'ean13', 'ean8', 'code128', 'code39', 'upc_a', 'upc_e']
              }}
              onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
            />
          )}

          {/* Scanner overlay */}
          <View style={st.scannerOverlay}>
            <View style={st.scannerTop} />
            <View style={st.scannerMiddle}>
              <View style={st.scannerSide} />
              <View style={[st.scannerFrame, scanSuccess && st.scannerFrameSuccess]}>
                {scanSuccess && (
                  <View style={st.successIcon}>
                    <Ionicons name="checkmark-circle" size={80} color={Colors.success} />
                  </View>
                )}
                {/* Corner markers */}
                <View style={[st.corner, st.cornerTL]} />
                <View style={[st.corner, st.cornerTR]} />
                <View style={[st.corner, st.cornerBL]} />
                <View style={[st.corner, st.cornerBR]} />
              </View>
              <View style={st.scannerSide} />
            </View>
            <View style={st.scannerBottom}>
              <Text style={st.scannerHint}>
                {scanSuccess ? 'Təsdiqləndi!' : 'Yemək qutusunun üzərindəki barkodu çərçivəyə tutun'}
              </Text>
              
              {/* Skip scan option */}
              {!scanSuccess && (
                <TouchableOpacity 
                  testID="skip-scan-btn" 
                  style={st.skipScanBtn} 
                  onPress={() => {
                    if (scannerModal) {
                      confirmMealWithoutScan(scannerModal);
                      setScannerModal(null);
                    }
                  }}
                >
                  <Text style={st.skipScanText}>Skansız təsdiqlə</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />} showsVerticalScrollIndicator={false}>
        <Text style={st.title}>Qidalanma</Text>
        
        {/* Meal circles - horizontal scroll */}
        <View style={st.mealCirclesSection}>
          <Text style={st.sectionSubtitle}>Bu günün yeməkləri</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.mealCirclesRow}>
            {orderedMeals.map((meal: any) => (
              <MealCircle 
                key={meal.id} 
                meal={meal} 
                onPress={() => setExpandedMeal(expandedMeal === meal.id ? null : meal.id)}
                onImagePress={() => meal.image && setImageModal(meal.image)}
              />
            ))}
          </ScrollView>
        </View>

        {/* Macro card */}
        <View style={st.macroCard}>
          <MacroBar label="Zülal" current={daily?.protein_consumed||0} target={daily?.protein_target||120} color={Colors.success} />
          <MacroBar label="Karbohidrat" current={daily?.carb_consumed||0} target={daily?.carb_target||200} color={Colors.warning} />
          <MacroBar label="Yağ" current={daily?.fat_consumed||0} target={daily?.fat_target||55} color={Colors.coral} />
          <View style={st.calRow}><Text style={st.calLbl}>Kalori: {daily?.calories_consumed||0} / {daily?.calories_target||2000} kkal</Text><Text style={st.calPct}>{Math.round(((daily?.calories_consumed||0)/(daily?.calories_target||2000))*100)}%</Text></View>
        </View>

        {/* Detailed meal cards */}
        <Text style={st.sectionTitle}>Yemək detalları</Text>
        {orderedMeals.map((meal: any) => (
          <TouchableOpacity testID={`meal-card-${meal.type}`} key={meal.id} style={st.mealCard} onPress={() => setExpandedMeal(expandedMeal===meal.id ? null : meal.id)} activeOpacity={0.8}>
            {/* Header with circular image */}
            <View style={st.mealHeader}>
              <TouchableOpacity onPress={() => meal.image && setImageModal(meal.image)}>
                <View style={[st.mealHeaderCircle, meal.status === 'eaten' && st.mealHeaderCircleEaten]}>
                  {meal.image ? (
                    <Image source={{ uri: meal.image }} style={st.mealHeaderImg} />
                  ) : (
                    <Ionicons name="restaurant" size={24} color={Colors.textSecondary} />
                  )}
                </View>
              </TouchableOpacity>
              <View style={st.mealInfo}>
                <Text style={st.mealTime}>{mealLabels[meal.type]} · {mealTimes[meal.type]}</Text>
                <Text style={st.mealName}>{meal.name}</Text>
                <Text style={st.mealCals}>{meal.calories} kkal · Z:{meal.protein}q · K:{meal.carbs}q · Y:{meal.fat}q</Text>
              </View>
              <View style={[st.statusPill, meal.status==='eaten' && st.statusEaten, meal.delivery_status==='delivered' && meal.status!=='eaten' && st.statusDelivered]}>
                <Text style={[st.statusText, meal.status==='eaten' && st.statusEatenText, meal.delivery_status==='delivered' && meal.status!=='eaten' && st.statusDeliveredText]}>
                  {meal.status==='eaten' ? 'Yedim' : deliveryLabels[meal.delivery_status]}
                </Text>
              </View>
            </View>

            {expandedMeal===meal.id && (
              <View style={st.mealExpanded}>
                {/* Large image preview */}
                {meal.image && (
                  <TouchableOpacity onPress={() => setImageModal(meal.image)}>
                    <Image source={{ uri: meal.image }} style={st.mealExpandedImg} />
                  </TouchableOpacity>
                )}
                
                {meal.ingredients && <View style={st.ingSection}>
                  <Text style={st.ingTitle}>İnqrediyentlər:</Text>
                  {meal.ingredients.map((ing: string, i: number) => <Text key={i} style={st.ingItem}>• {ing}</Text>)}
                </View>}
                {meal.allergens?.length > 0 && <View style={st.allergenRow}>{meal.allergens.map((a: string, i: number) => <View key={i} style={st.allergenChip}><Text style={st.allergenText}>{a}</Text></View>)}</View>}
                {meal.status !== 'eaten' && meal.status !== 'skipped' && (
                  <View style={st.actionRow}>
                    {/* Yedim button - opens barcode scanner when delivered */}
                    <TouchableOpacity 
                      testID={`eat-${meal.type}`} 
                      style={st.eatBtn} 
                      onPress={() => {
                        if (meal.delivery_status === 'delivered') {
                          openBarcodeScanner(meal.id);
                        } else {
                          confirmMealWithoutScan(meal.id);
                        }
                      }}
                    >
                      <Ionicons name={meal.delivery_status === 'delivered' ? 'barcode-outline' : 'checkmark'} size={18} color="#FFF" />
                      <Text style={st.eatBtnText}>{meal.delivery_status === 'delivered' ? 'Skan et & Yedim' : 'Yedim'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity testID={`skip-${meal.type}`} style={st.skipBtn} onPress={() => setSkipModal(meal.id)}>
                      <Text style={st.skipBtnText}>Buraxdım</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}
          </TouchableOpacity>
        ))}
        <View style={{height:24}} />
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  title: { fontSize: 28, fontWeight: 'bold', color: Colors.text, paddingHorizontal: Spacing.lg, paddingTop: 12, marginBottom: 8 },
  sectionSubtitle: { fontSize: 15, fontWeight: '600', color: Colors.textSecondary, paddingHorizontal: Spacing.lg, marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.text, paddingHorizontal: Spacing.lg, marginBottom: 12, marginTop: 8 },
  
  // Meal circles section
  mealCirclesSection: { marginBottom: 16 },
  mealCirclesRow: { paddingHorizontal: Spacing.lg, gap: 20 },
  mealCircleWrap: { alignItems: 'center', width: 80 },
  mealCircleRing: { width: 72, height: 72, borderRadius: 36, borderWidth: 3, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF' },
  mealCircleImg: { width: 62, height: 62, borderRadius: 31 },
  mealCirclePlaceholder: { width: 62, height: 62, borderRadius: 31, backgroundColor: Colors.border, justifyContent: 'center', alignItems: 'center' },
  mealCircleCheck: { position: 'absolute', bottom: -2, right: -2, backgroundColor: '#FFF', borderRadius: 10 },
  mealCircleLabel: { fontSize: 13, fontWeight: '600', color: Colors.text, marginTop: 6 },
  mealCircleCal: { fontSize: 11, color: Colors.textSecondary },
  
  macroCard: { marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 20, marginBottom: 16 },
  calRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  calLbl: { fontSize: 15, fontWeight: '600', color: Colors.text },
  calPct: { fontSize: 15, fontWeight: '700', color: Colors.primary },
  
  mealCard: { marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, overflow: 'hidden', marginBottom: 12 },
  mealHeader: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  mealHeaderCircle: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: Colors.warning, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF' },
  mealHeaderCircleEaten: { borderColor: Colors.success },
  mealHeaderImg: { width: 48, height: 48, borderRadius: 24 },
  mealInfo: { flex: 1 },
  mealTime: { fontSize: 12, color: Colors.textSecondary },
  mealName: { fontSize: 15, fontWeight: '600', color: Colors.text, marginTop: 2 },
  mealCals: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  statusPill: { backgroundColor: '#FEF3C7', borderRadius: Radius.pill, paddingVertical: 4, paddingHorizontal: 10 },
  statusEaten: { backgroundColor: '#D1FAE5' },
  statusDelivered: { backgroundColor: '#DBEAFE' },
  statusText: { fontSize: 11, fontWeight: '600', color: Colors.warning },
  statusEatenText: { color: Colors.success },
  statusDeliveredText: { color: '#2563EB' },
  
  mealExpanded: { paddingHorizontal: 16, paddingBottom: 16, borderTopWidth: 1, borderTopColor: Colors.border },
  mealExpandedImg: { width: '100%', height: 180, borderRadius: Radius.lg, marginTop: 12, marginBottom: 12 },
  ingSection: { marginBottom: 12 },
  ingTitle: { fontSize: 14, fontWeight: '700', color: Colors.text, marginBottom: 6 },
  ingItem: { fontSize: 14, color: Colors.textSecondary, lineHeight: 22 },
  allergenRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  allergenChip: { backgroundColor: '#FEF3C7', borderRadius: Radius.pill, paddingVertical: 4, paddingHorizontal: 10 },
  allergenText: { fontSize: 12, fontWeight: '500', color: Colors.warning },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  eatBtn: { flex: 1, flexDirection: 'row', backgroundColor: Colors.button, borderRadius: Radius.lg, paddingVertical: 12, justifyContent: 'center', alignItems: 'center', gap: 6 },
  eatBtnText: { color: '#FFF', fontSize: 15, fontWeight: '600' },
  skipBtn: { flex: 1, backgroundColor: '#FFF', borderRadius: Radius.lg, paddingVertical: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  skipBtnText: { color: Colors.textSecondary, fontSize: 15, fontWeight: '600' },
  
  // Image modal - Instagram style
  imgModalBg: { flex: 1, backgroundColor: '#000', justifyContent: 'center' },
  imgModalHeader: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, paddingHorizontal: 16 },
  imgModalCloseBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  imgModalContent: { 
    marginHorizontal: 8,
    borderRadius: 12,
    overflow: 'hidden',
    aspectRatio: 1,
  },
  imgModalImg: { width: '100%', height: '100%' },
  imgModalFooter: { position: 'absolute', bottom: 60, left: 0, right: 0, alignItems: 'center' },
  imgModalHint: { color: 'rgba(255,255,255,0.6)', fontSize: 13 },
  
  skipOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  skipContent: { backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  skipTitle: { fontSize: 20, fontWeight: 'bold', color: Colors.text, marginBottom: 16 },
  skipOption: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.border },
  skipOptionText: { fontSize: 16, color: Colors.text },
  skipCancel: { paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  skipCancelText: { fontSize: 16, color: Colors.textSecondary, fontWeight: '600' },
  
  // Barcode Scanner styles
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
  scannerMiddle: { flexDirection: 'row', height: 280 },
  scannerSide: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  scannerFrame: { width: 280, height: 280, borderWidth: 2, borderColor: 'transparent', justifyContent: 'center', alignItems: 'center' },
  scannerFrameSuccess: { borderColor: Colors.success },
  successIcon: { position: 'absolute', zIndex: 10 },
  corner: { position: 'absolute', width: 24, height: 24, borderColor: Colors.primary, borderWidth: 3 },
  cornerTL: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0 },
  cornerTR: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0 },
  cornerBL: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0 },
  cornerBR: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0 },
  scannerBottom: { flex: 1, width: '100%', backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', paddingTop: 32 },
  scannerHint: { fontSize: 15, color: '#FFF', textAlign: 'center', paddingHorizontal: 32 },
  skipScanBtn: { marginTop: 24, paddingVertical: 12, paddingHorizontal: 24, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: Radius.pill },
  skipScanText: { fontSize: 14, fontWeight: '600', color: '#FFF' },
});
