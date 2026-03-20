import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../../src/utils/api';
import { Colors } from '../../src/utils/theme';

const steps = [
  'Gündəlik kalori hədəfiniz hesablanır...',
  'Makro balansınız müəyyən edilir...',
  'Sizə uyğun yemək paketləri seçilir...',
  'Ekspert komandanız təyin edilir...',
];

export default function LoadingScreen() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const fadeAnim = useState(new Animated.Value(0))[0];

  useEffect(() => {
    animateStep(0);
  }, []);

  function animateStep(idx: number) {
    if (idx >= steps.length) {
      submitOnboarding();
      return;
    }
    setCurrentStep(idx);
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.delay(800),
      Animated.timing(fadeAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(() => animateStep(idx + 1));
  }

  async function submitOnboarding() {
    try {
      const [goal, weight, height, goalWeight, activity, prefsStr] = await Promise.all([
        AsyncStorage.getItem('onb_goal'),
        AsyncStorage.getItem('onb_weight'),
        AsyncStorage.getItem('onb_height'),
        AsyncStorage.getItem('onb_goal_weight'),
        AsyncStorage.getItem('onb_activity'),
        AsyncStorage.getItem('onb_preferences'),
      ]);
      const prefs = prefsStr ? JSON.parse(prefsStr) : [];
      const data = {
        goal: goal || 'health',
        weight: parseFloat(weight || '70'),
        height: parseFloat(height || '175'),
        goal_weight: parseFloat(goalWeight || '65'),
        age: 28,
        gender: 'male',
        activity_level: activity || 'moderate',
        food_preferences: prefs,
      };
      const result = await api.saveOnboarding(data);
      await AsyncStorage.setItem('onb_result', JSON.stringify(result));
      router.replace('/onboarding/plan');
    } catch (e) {
      router.replace('/onboarding/plan');
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.center}>
        <View style={styles.iconWrap}>
          <Ionicons name="leaf" size={64} color={Colors.primary} />
        </View>
        <Text style={styles.title}>Planınız hazırlanır</Text>
        <View style={styles.stepsWrap}>
          {steps.map((s, i) => (
            <View key={i} style={styles.stepRow}>
              <Ionicons name={i < currentStep ? 'checkmark-circle' : i === currentStep ? 'ellipse' : 'ellipse-outline'} size={20} color={i <= currentStep ? Colors.primary : Colors.border} />
              <Text style={[styles.stepText, i <= currentStep && styles.stepTextActive]}>{s}</Text>
            </View>
          ))}
        </View>
        <Animated.View style={[styles.animWrap, { opacity: fadeAnim }]}>
          <Text style={styles.animText}>{steps[currentStep]}</Text>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 },
  iconWrap: { width: 120, height: 120, borderRadius: 60, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center', marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 'bold', color: Colors.text, marginBottom: 40 },
  stepsWrap: { gap: 16, width: '100%' },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepText: { fontSize: 15, color: Colors.textLight },
  stepTextActive: { color: Colors.text, fontWeight: '500' },
  animWrap: { position: 'absolute', bottom: 100 },
  animText: { fontSize: 16, color: Colors.primary, fontWeight: '600' },
});
