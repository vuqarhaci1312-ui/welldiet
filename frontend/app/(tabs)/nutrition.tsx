import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { Colors, Spacing, Radius } from '../../src/utils/theme';
import { api } from '../../src/utils/api';

function MacroBar({ label, current, target, color }: { label: string; current: number; target: number; color: string }) {
  const pct = Math.min(current / target, 1);
  return (
    <View style={mbStyles.wrap}>
      <View style={mbStyles.row}><Text style={mbStyles.label}>{label}</Text><Text style={mbStyles.value}>{current}/{target}q</Text></View>
      <View style={mbStyles.barBg}><View style={[mbStyles.barFill, { width: `${pct * 100}%`, backgroundColor: color }]} /></View>
    </View>
  );
}
const mbStyles = StyleSheet.create({
  wrap: { marginBottom: 12 }, row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  label: { fontSize: 14, color: Colors.textSecondary }, value: { fontSize: 14, fontWeight: '600', color: Colors.text },
  barBg: { height: 8, backgroundColor: Colors.border, borderRadius: 4 }, barFill: { height: 8, borderRadius: 4 },
});

export default function NutritionScreen() {
  const [meals, setMeals] = useState<any[]>([]);
  const [daily, setDaily] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedMeal, setExpandedMeal] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [m, d] = await Promise.all([api.getTodayMeals(), api.getToday()]);
      setMeals(m);
      setDaily(d);
    } catch {}
  }, []);

  useEffect(() => { loadData(); }, []);
  async function onRefresh() { setRefreshing(true); await loadData(); setRefreshing(false); }

  async function confirmMeal(mealId: string) {
    try {
      await api.confirmMeal(mealId, 'eaten');
      loadData();
    } catch {}
  }

  const mealLabels: any = { breakfast: 'Səhər yeməyi', lunch: 'Nahar', dinner: 'Şam yeməyi' };
  const mealIcons: any = { breakfast: 'sunny', lunch: 'restaurant', dinner: 'moon' };
  const deliveryLabels: any = { pending: 'Gözlənilir', preparing: 'Hazırlanır', shipped: 'Göndərildi', delivering: 'Yolda', delivered: 'Çatdırıldı' };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Qidalanma</Text>

        {/* Macro overview */}
        <View style={styles.macroCard}>
          <MacroBar label="Zülal" current={daily?.protein_consumed || 0} target={daily?.protein_target || 120} color={Colors.success} />
          <MacroBar label="Karbohidrat" current={daily?.carb_consumed || 0} target={daily?.carb_target || 200} color={Colors.warning} />
          <MacroBar label="Yağ" current={daily?.fat_consumed || 0} target={daily?.fat_target || 55} color={Colors.coral} />
          <View style={styles.calRow}>
            <Text style={styles.calLabel}>Kalori: {daily?.calories_consumed || 0} / {daily?.calories_target || 2000} kkal</Text>
            <Text style={styles.calPct}>{Math.round(((daily?.calories_consumed || 0) / (daily?.calories_target || 2000)) * 100)}%</Text>
          </View>
        </View>

        {/* Meals */}
        {meals.map(meal => (
          <TouchableOpacity testID={`meal-card-${meal.type}`} key={meal.id} style={styles.mealCard} onPress={() => setExpandedMeal(expandedMeal === meal.id ? null : meal.id)} activeOpacity={0.8}>
            <View style={styles.mealHeader}>
              <View style={styles.mealIconWrap}>
                <Ionicons name={mealIcons[meal.type] || 'restaurant'} size={24} color={Colors.primary} />
              </View>
              <View style={styles.mealInfo}>
                <Text style={styles.mealTime}>{mealLabels[meal.type]} · {meal.time}</Text>
                <Text style={styles.mealName}>{meal.name}</Text>
                <Text style={styles.mealCals}>{meal.calories} kkal · Z:{meal.protein}q · K:{meal.carbs}q · Y:{meal.fat}q</Text>
              </View>
              <View style={[styles.statusPill, meal.status === 'eaten' && styles.statusEaten]}>
                <Text style={[styles.statusText, meal.status === 'eaten' && styles.statusEatenText]}>{meal.status === 'eaten' ? 'Yedim' : deliveryLabels[meal.delivery_status]}</Text>
              </View>
            </View>

            {expandedMeal === meal.id && (
              <View style={styles.mealExpanded}>
                {meal.ingredients && (
                  <View style={styles.ingredientSection}>
                    <Text style={styles.ingredientTitle}>İnqrediyentlər:</Text>
                    {meal.ingredients.map((ing: string, i: number) => (
                      <Text key={i} style={styles.ingredientItem}>• {ing}</Text>
                    ))}
                  </View>
                )}
                {meal.allergens && meal.allergens.length > 0 && (
                  <View style={styles.allergenRow}>
                    {meal.allergens.map((a: string, i: number) => (
                      <View key={i} style={styles.allergenChip}><Text style={styles.allergenText}>{a}</Text></View>
                    ))}
                  </View>
                )}
                {meal.status !== 'eaten' && (
                  <View style={styles.actionRow}>
                    <TouchableOpacity testID={`eat-${meal.type}`} style={styles.eatBtn} onPress={() => confirmMeal(meal.id)}>
                      <Ionicons name="checkmark" size={18} color="#FFF" />
                      <Text style={styles.eatBtnText}>Yedim</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.skipBtn}>
                      <Text style={styles.skipBtnText}>Buraxdım</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}
          </TouchableOpacity>
        ))}

        {/* Manual food logging */}
        <TouchableOpacity testID="manual-food-btn" style={styles.manualBtn}>
          <Ionicons name="add-circle" size={24} color={Colors.primary} />
          <Text style={styles.manualText}>Əl ilə qida əlavə et</Text>
        </TouchableOpacity>

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  title: { fontSize: 28, fontWeight: 'bold', color: Colors.text, paddingHorizontal: Spacing.lg, paddingTop: 12, marginBottom: 16 },
  macroCard: { marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 20, marginBottom: 16 },
  calRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  calLabel: { fontSize: 15, fontWeight: '600', color: Colors.text },
  calPct: { fontSize: 15, fontWeight: '700', color: Colors.primary },
  mealCard: { marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 16, marginBottom: 10 },
  mealHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mealIconWrap: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center' },
  mealInfo: { flex: 1 },
  mealTime: { fontSize: 12, color: Colors.textSecondary },
  mealName: { fontSize: 16, fontWeight: '600', color: Colors.text, marginTop: 2 },
  mealCals: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  statusPill: { backgroundColor: '#FEF3C7', borderRadius: Radius.pill, paddingVertical: 4, paddingHorizontal: 10 },
  statusEaten: { backgroundColor: '#D1FAE5' },
  statusText: { fontSize: 12, fontWeight: '600', color: Colors.warning },
  statusEatenText: { color: Colors.success },
  mealExpanded: { marginTop: 16, borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 16 },
  ingredientSection: { marginBottom: 12 },
  ingredientTitle: { fontSize: 14, fontWeight: '700', color: Colors.text, marginBottom: 6 },
  ingredientItem: { fontSize: 14, color: Colors.textSecondary, lineHeight: 22 },
  allergenRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  allergenChip: { backgroundColor: '#FEF3C7', borderRadius: Radius.pill, paddingVertical: 4, paddingHorizontal: 10 },
  allergenText: { fontSize: 12, fontWeight: '500', color: Colors.warning },
  actionRow: { flexDirection: 'row', gap: 10 },
  eatBtn: { flex: 1, flexDirection: 'row', backgroundColor: Colors.button, borderRadius: Radius.lg, paddingVertical: 12, justifyContent: 'center', alignItems: 'center', gap: 6 },
  eatBtnText: { color: '#FFF', fontSize: 15, fontWeight: '600' },
  skipBtn: { flex: 1, backgroundColor: '#FFF', borderRadius: Radius.lg, paddingVertical: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  skipBtnText: { color: Colors.textSecondary, fontSize: 15, fontWeight: '600' },
  manualBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: Spacing.lg, marginTop: 8, backgroundColor: Colors.card, borderRadius: Radius.xl, paddingVertical: 16 },
  manualText: { fontSize: 16, fontWeight: '600', color: Colors.primary },
});
