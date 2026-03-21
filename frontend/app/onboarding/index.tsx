import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, ScrollView, Alert, Image, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn, FadeInDown, FadeInUp, SlideInUp, useSharedValue, useAnimatedStyle, withSpring, withRepeat, withTiming, Easing } from 'react-native-reanimated';
import { Colors, Spacing, Radius, Shadows } from '../../src/utils/theme';
import { api, setToken } from '../../src/utils/api';

const { width: SW, height: SH } = Dimensions.get('window');
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

// Animated Logo Component
function AnimatedLogo() {
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);

  useEffect(() => {
    scale.value = withRepeat(
      withTiming(1.05, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[st.logoWrap, animStyle]}>
      <Image source={require('../../assets/images/logo.png')} style={st.logoImage} resizeMode="contain" />
    </Animated.View>
  );
}

// Feature Item
function FeatureItem({ icon, text, delay }: { icon: string; text: string; delay: number }) {
  return (
    <Animated.View entering={FadeInUp.delay(delay).springify()} style={st.featureItem}>
      <View style={st.featureIcon}>
        <Ionicons name={icon as any} size={20} color={Colors.primary} />
      </View>
      <Text style={st.featureText}>{text}</Text>
    </Animated.View>
  );
}

export default function WelcomeScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<'welcome' | 'login' | 'register'>('welcome');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleAuth() {
    if (mode === 'login' && (!email || !password)) { 
      Alert.alert('Xəta', 'E-poçt və şifrəni daxil edin'); 
      return; 
    }
    if (mode === 'register' && (!name || !email || !password)) { 
      Alert.alert('Xəta', 'Bütün sahələri doldurun'); 
      return; 
    }
    
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    
    try {
      let res;
      if (mode === 'register') {
        res = await api.register(name, email, password);
      } else {
        res = await api.login(email, password);
      }
      await setToken(res.token);
      
      if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      if (res.user.onboarding_complete) {
        router.replace('/(tabs)');
      } else {
        router.push('/onboarding/goal');
      }
    } catch (e: any) {
      if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Xəta', e.message || 'Bir xəta baş verdi');
    } finally {
      setLoading(false);
    }
  }

  // Welcome Screen
  if (mode === 'welcome') {
    return (
      <SafeAreaView style={st.container}>
        <View style={st.welcomeContent}>
          {/* Logo */}
          <AnimatedLogo />
          
          {/* Title */}
          <Animated.View entering={FadeInDown.delay(300).springify()} style={st.titleWrap}>
            <Text style={st.brandName}>WellDiet</Text>
            <Text style={st.tagline}>Sağlam həyat tərzi</Text>
          </Animated.View>

          {/* Hero Text */}
          <Animated.View entering={FadeInDown.delay(400).springify()}>
            <Text style={st.welcomeTitle}>Transformasiyanıza{'\n'}xoş gəldiniz</Text>
            <Text style={st.welcomeSubtitle}>
              Fərdi qidalanma planı, fitness proqramı və psixoloji dəstək ilə sağlam həyat tərzinə başlayın
            </Text>
          </Animated.View>

          {/* Features */}
          <View style={st.featuresWrap}>
            <FeatureItem icon="nutrition" text="Fərdi qidalanma planı" delay={500} />
            <FeatureItem icon="fitness" text="Məşq proqramları" delay={600} />
            <FeatureItem icon="heart" text="Psixoloji dəstək" delay={700} />
            <FeatureItem icon="analytics" text="İrəliləyiş izləmə" delay={800} />
          </View>
        </View>

        {/* Buttons */}
        <Animated.View entering={SlideInUp.delay(500).springify()} style={st.bottomButtons}>
          <TouchableOpacity 
            testID="register-btn" 
            style={st.primaryBtn} 
            onPress={() => {
              if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setMode('register');
            }}
            activeOpacity={0.8}
          >
            <Text style={st.primaryBtnText}>Başla</Text>
            <Ionicons name="arrow-forward" size={20} color="#FFF" />
          </TouchableOpacity>
          
          <TouchableOpacity 
            testID="login-btn" 
            style={st.secondaryBtn} 
            onPress={() => {
              if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setMode('login');
            }}
            activeOpacity={0.8}
          >
            <Text style={st.secondaryBtnText}>Artıq hesabım var</Text>
          </TouchableOpacity>

          {/* Terms */}
          <Text style={st.termsText}>
            Davam etməklə <Text style={st.termsLink}>İstifadə şərtləri</Text> və{' '}
            <Text style={st.termsLink}>Gizlilik siyasəti</Text>ni qəbul edirsiniz
          </Text>
        </Animated.View>
      </SafeAreaView>
    );
  }

  // Auth Screen (Login/Register)
  return (
    <SafeAreaView style={st.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={st.authContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* Header */}
          <Animated.View entering={FadeIn} style={st.authHeader}>
            <TouchableOpacity 
              testID="back-btn" 
              style={st.backBtn} 
              onPress={() => {
                if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setMode('welcome');
              }}
            >
              <Ionicons name="arrow-back" size={24} color={Colors.text} />
            </TouchableOpacity>
            
            <Image source={require('../../assets/images/logo.png')} style={st.authLogo} resizeMode="contain" />
          </Animated.View>

          {/* Title */}
          <Animated.View entering={FadeInDown.delay(100)}>
            <Text style={st.authTitle}>
              {mode === 'register' ? 'Hesab yaradın' : 'Xoş gəldiniz!'}
            </Text>
            <Text style={st.authSubtitle}>
              {mode === 'register' 
                ? 'Transformasiyanıza başlamaq üçün qeydiyyatdan keçin' 
                : 'Hesabınıza daxil olun'}
            </Text>
          </Animated.View>

          {/* Form */}
          <View style={st.formWrap}>
            {mode === 'register' && (
              <Animated.View entering={FadeInUp.delay(200)} style={st.inputWrap}>
                <Text style={st.inputLabel}>Ad</Text>
                <View style={st.inputContainer}>
                  <Ionicons name="person-outline" size={20} color={Colors.textSecondary} style={st.inputIcon} />
                  <TextInput 
                    testID="name-input" 
                    style={st.input} 
                    placeholder="Adınızı daxil edin" 
                    placeholderTextColor={Colors.textLight} 
                    value={name} 
                    onChangeText={setName}
                    autoCapitalize="words"
                  />
                </View>
              </Animated.View>
            )}

            <Animated.View entering={FadeInUp.delay(mode === 'register' ? 300 : 200)} style={st.inputWrap}>
              <Text style={st.inputLabel}>E-poçt</Text>
              <View style={st.inputContainer}>
                <Ionicons name="mail-outline" size={20} color={Colors.textSecondary} style={st.inputIcon} />
                <TextInput 
                  testID="email-input" 
                  style={st.input} 
                  placeholder="E-poçt ünvanınız" 
                  placeholderTextColor={Colors.textLight} 
                  value={email} 
                  onChangeText={setEmail} 
                  keyboardType="email-address" 
                  autoCapitalize="none"
                  autoComplete="email"
                />
              </View>
            </Animated.View>

            <Animated.View entering={FadeInUp.delay(mode === 'register' ? 400 : 300)} style={st.inputWrap}>
              <Text style={st.inputLabel}>Şifrə</Text>
              <View style={st.inputContainer}>
                <Ionicons name="lock-closed-outline" size={20} color={Colors.textSecondary} style={st.inputIcon} />
                <TextInput 
                  testID="password-input" 
                  style={st.input} 
                  placeholder="Şifrənizi daxil edin" 
                  placeholderTextColor={Colors.textLight} 
                  value={password} 
                  onChangeText={setPassword} 
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={st.eyeBtn}>
                  <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </Animated.View>

            {mode === 'login' && (
              <Animated.View entering={FadeIn.delay(400)}>
                <TouchableOpacity style={st.forgotBtn}>
                  <Text style={st.forgotText}>Şifrəni unutmusunuz?</Text>
                </TouchableOpacity>
              </Animated.View>
            )}
          </View>

          {/* Submit Button */}
          <Animated.View entering={FadeInUp.delay(500)}>
            <TouchableOpacity 
              testID="auth-submit-btn" 
              style={[st.primaryBtn, loading && { opacity: 0.6 }]} 
              onPress={handleAuth} 
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <Text style={st.primaryBtnText}>Gözləyin...</Text>
              ) : (
                <>
                  <Text style={st.primaryBtnText}>{mode === 'register' ? 'Qeydiyyat' : 'Daxil ol'}</Text>
                  <Ionicons name="arrow-forward" size={20} color="#FFF" />
                </>
              )}
            </TouchableOpacity>
          </Animated.View>

          {/* Divider */}
          <Animated.View entering={FadeIn.delay(600)} style={st.dividerRow}>
            <View style={st.dividerLine} />
            <Text style={st.dividerText}>və ya</Text>
            <View style={st.dividerLine} />
          </Animated.View>

          {/* Social Buttons */}
          <Animated.View entering={FadeInUp.delay(700)} style={st.socialRow}>
            <TouchableOpacity style={st.socialBtn}>
              <Ionicons name="logo-google" size={22} color="#EA4335" />
            </TouchableOpacity>
            <TouchableOpacity style={st.socialBtn}>
              <Ionicons name="logo-apple" size={22} color={Colors.text} />
            </TouchableOpacity>
            <TouchableOpacity style={st.socialBtn}>
              <Ionicons name="logo-facebook" size={22} color="#1877F2" />
            </TouchableOpacity>
          </Animated.View>

          {/* Switch Mode */}
          <Animated.View entering={FadeIn.delay(800)}>
            <TouchableOpacity style={st.switchBtn} onPress={() => setMode(mode === 'register' ? 'login' : 'register')}>
              <Text style={st.switchText}>
                {mode === 'register' ? 'Artıq hesabınız var? ' : 'Hesabınız yoxdur? '}
                <Text style={st.switchLink}>{mode === 'register' ? 'Daxil olun' : 'Qeydiyyatdan keçin'}</Text>
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  
  // Welcome Screen
  welcomeContent: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: Spacing.xl },
  logoWrap: { marginBottom: 20 },
  logoImage: { width: 120, height: 120 },
  titleWrap: { alignItems: 'center', marginBottom: 32 },
  brandName: { fontSize: 36, fontWeight: '800', color: Colors.text, letterSpacing: -1 },
  tagline: { fontSize: 16, color: Colors.textSecondary, marginTop: 4 },
  welcomeTitle: { fontSize: 28, fontWeight: '700', color: Colors.text, textAlign: 'center', lineHeight: 36 },
  welcomeSubtitle: { fontSize: 15, color: Colors.textSecondary, textAlign: 'center', lineHeight: 24, marginTop: 12, paddingHorizontal: 10 },
  
  featuresWrap: { marginTop: 32, width: '100%' },
  featureItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  featureIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: Colors.primaryLight, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  featureText: { fontSize: 15, fontWeight: '500', color: Colors.text },
  
  bottomButtons: { paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xl },
  primaryBtn: { backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 18, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, ...Shadows.md },
  primaryBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
  secondaryBtn: { marginTop: 12, backgroundColor: Colors.card, borderRadius: Radius.xl, paddingVertical: 16, alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  secondaryBtnText: { color: Colors.text, fontSize: 16, fontWeight: '600' },
  termsText: { fontSize: 12, color: Colors.textLight, textAlign: 'center', marginTop: 20, lineHeight: 18 },
  termsLink: { color: Colors.primary, fontWeight: '500' },
  
  // Auth Screen
  authContent: { paddingHorizontal: Spacing.xl, paddingTop: 12, flexGrow: 1, paddingBottom: 40 },
  authHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center' },
  authLogo: { width: 44, height: 44 },
  authTitle: { fontSize: 28, fontWeight: '700', color: Colors.text, marginBottom: 8 },
  authSubtitle: { fontSize: 15, color: Colors.textSecondary, lineHeight: 22, marginBottom: 32 },
  
  formWrap: { marginBottom: 24 },
  inputWrap: { marginBottom: 20 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: Colors.text, marginBottom: 8 },
  inputContainer: { flexDirection: 'row', alignItems: 'center', height: 56, backgroundColor: Colors.card, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 14 },
  inputIcon: { marginRight: 12 },
  input: { flex: 1, fontSize: 16, color: Colors.text },
  eyeBtn: { padding: 4 },
  forgotBtn: { alignSelf: 'flex-end', marginTop: 8 },
  forgotText: { fontSize: 14, color: Colors.primary, fontWeight: '500' },
  
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 24 },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: { marginHorizontal: 16, fontSize: 14, color: Colors.textSecondary },
  
  socialRow: { flexDirection: 'row', justifyContent: 'center', gap: 16, marginBottom: 24 },
  socialBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  
  switchBtn: { alignItems: 'center', paddingVertical: 12 },
  switchText: { fontSize: 15, color: Colors.textSecondary },
  switchLink: { color: Colors.primary, fontWeight: '600' },
});
