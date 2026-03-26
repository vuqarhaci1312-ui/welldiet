import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  Image,
  ActivityIndicator,
  Animated as RNAnimated,
} from 'react-native';
import { Asset } from 'expo-asset';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import Animated, { FadeIn, FadeInDown, FadeInUp, SlideInUp, useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing } from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '../../src/utils/theme';
import { api, setToken } from '../../src/utils/api';
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

function readSkipVideoParam(v: string | string[] | undefined): boolean {
  const s = Array.isArray(v) ? v[0] : v;
  return s === '1' || s === 'true';
}

/** `assets/videos/welcome.mp4` əlavə etdikdən sonra true edin (Metro həmin faylı tələb edir). */
const USE_LOCAL_WELCOME_VIDEO = true;

const DEFAULT_WELCOME_VIDEO_URI =
  'https://assets.mixkit.co/videos/preview/mixkit-sunlight-through-the-trees-of-a-forest-1164-large.mp4';

function getWelcomeVideoSource() {
  if (USE_LOCAL_WELCOME_VIDEO) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('../../assets/videos/welcome.mp4');
  }
  const uri = process.env.EXPO_PUBLIC_WELCOME_VIDEO_URL ?? DEFAULT_WELCOME_VIDEO_URI;
  return { uri };
}

/** Tam ekran intro: 1 dəfə oxunur, bitəndə `onFinished` çağırılır */
function WelcomeSplashVideo({ onFinished }: { onFinished: () => void }) {
  const videoRef = useRef<Video>(null);
  const hasEndedRef = useRef(false);
  const coverHiddenRef = useRef(false);
  const coverOpacity = useRef(new RNAnimated.Value(1)).current;

  const hideSplashCover = useCallback(() => {
    if (coverHiddenRef.current) return;
    coverHiddenRef.current = true;
    RNAnimated.timing(coverOpacity, {
      toValue: 0,
      duration: 320,
      useNativeDriver: true,
    }).start();
  }, [coverOpacity]);

  useEffect(() => {
    videoRef.current?.setIsMutedAsync(true).catch(() => {});
  }, []);

  /** Lokal videonu əvvəlcədən yükləyir — ilk qara ekranı azaldır */
  useEffect(() => {
    if (!USE_LOCAL_WELCOME_VIDEO) return;
    Asset.fromModule(require('../../assets/videos/welcome.mp4'))
      .downloadAsync()
      .catch(() => {});
  }, []);

  /** Son çarə: heç bir hadisə gəlməsə (nadir), örtük ilişməsin */
  useEffect(() => {
    const t = setTimeout(() => hideSplashCover(), 8000);
    return () => clearTimeout(t);
  }, [hideSplashCover]);

  function handlePlaybackStatus(status: AVPlaybackStatus) {
    if (!status.isLoaded) return;
    if (status.isPlaying) hideSplashCover();
    if (hasEndedRef.current) return;
    if (status.didJustFinish) {
      hasEndedRef.current = true;
      onFinished();
      return;
    }
    const dur = status.durationMillis;
    const pos = status.positionMillis;
    if (dur != null && dur > 0 && pos != null && pos >= dur - 120) {
      hasEndedRef.current = true;
      onFinished();
    }
  }

  return (
    <View style={st.welcomeRoot}>
      <Video
        ref={videoRef}
        style={StyleSheet.absoluteFill}
        source={getWelcomeVideoSource()}
        resizeMode={ResizeMode.COVER}
        isLooping={false}
        shouldPlay
        isMuted
        useNativeControls={false}
        onPlaybackStatusUpdate={handlePlaybackStatus}
        onLoad={() => hideSplashCover()}
        onReadyForDisplay={() => hideSplashCover()}
        onError={() => {
          hideSplashCover();
          if (!hasEndedRef.current) {
            hasEndedRef.current = true;
            onFinished();
          }
        }}
      />
      <RNAnimated.View
        style={[StyleSheet.absoluteFill, st.videoSplashCover, { opacity: coverOpacity }]}
        pointerEvents="none"
      >
        <Image
          source={require('../../assets/images/logo.png')}
          style={st.videoSplashLogo}
          resizeMode="contain"
          accessibilityLabel="WellDiet"
        />
        <ActivityIndicator size="large" color={Colors.primary} style={st.videoSplashSpinner} />
      </RNAnimated.View>
    </View>
  );
}

// Animated Logo Component
function AnimatedLogo() {
  const scale = useSharedValue(1);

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
      <Image
        source={require('../../assets/images/logo.png')}
        style={st.welcomeLogo}
        resizeMode="contain"
        accessibilityLabel="WellDiet"
      />
    </Animated.View>
  );
}

export default function WelcomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ skipVideo?: string | string[] }>();
  const skipIntroVideo = readSkipVideoParam(params.skipVideo);
  const [mode, setMode] = useState<'welcome' | 'login' | 'register'>('welcome');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  /** `video` — yalnız intro; `main` — Başla / Artıq hesabım var; çıxışdan sonra `skipVideo=1` ilə birbaşa main */
  const [welcomePhase, setWelcomePhase] = useState<'video' | 'main'>(() => (skipIntroVideo ? 'main' : 'video'));

  useEffect(() => {
    if (skipIntroVideo && welcomePhase === 'video') setWelcomePhase('main');
  }, [skipIntroVideo, welcomePhase]);

  /** Video bitəndə: artıq daxil olub, onboarding qalıbsa birbaşa məqsəd addımına (qeydiyyatı təkrarlamır) */
  async function onWelcomeVideoFinished() {
    try {
      const [token, done] = await Promise.all([
        AsyncStorage.getItem('auth_token'),
        AsyncStorage.getItem('onboarding_done'),
      ]);
      if (token && done !== 'true') {
        router.replace('/onboarding/goal');
        return;
      }
    } catch {
      /* davam */
    }
    setWelcomePhase('main');
  }

  async function handleAuth() {
    if (mode === 'login' && (!email || !password)) { 
      Alert.alert('Xəta', 'E-poçt və şifrəni daxil edin'); 
      return; 
    }
    if (mode === 'register' && (!name.trim() || !email.trim() || !password || !phone.trim())) {
      Alert.alert('Xəta', 'Ad, e-poçt, telefon və şifrəni daxil edin');
      return;
    }
    if (mode === 'register') {
      const digits = phone.replace(/\D/g, '');
      if (digits.length < 9) {
        Alert.alert('Xəta', 'Telefon nömrəsini tam daxil edin (ən azı 9 rəqəm)');
        return;
      }
    }
    
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    
    try {
      let res;
      if (mode === 'register') {
        res = await api.register(name.trim(), email.trim(), password, phone.trim());
      } else {
        res = await api.login(email, password);
      }
      await setToken(res.token);

      if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      /**
       * Yeni qeydiyyat: cihazda qalmış köhnə `onboarding_done` səbəbindən onboarding atlanmasın —
       * həmişə sıfırlayıb addım-addım axına göndəririk.
       * Giriş: mümkünsə server `user.onboarding_complete`, yoxdasa köhnə lokal bayraq.
       */
      if (mode === 'register') {
        await AsyncStorage.removeItem('onboarding_done');
        router.push('/onboarding/goal');
      } else {
        const user = (res as { user?: { onboarding_complete?: boolean } }).user;
        if (user?.onboarding_complete === true) {
          await AsyncStorage.setItem('onboarding_done', 'true');
          router.replace('/(tabs)');
        } else if (user && user.onboarding_complete === false) {
          await AsyncStorage.removeItem('onboarding_done');
          router.push('/onboarding/goal');
        } else {
          const localDone = await AsyncStorage.getItem('onboarding_done');
          if (localDone === 'true') {
            router.replace('/(tabs)');
          } else {
            router.push('/onboarding/goal');
          }
        }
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
    // 1-ci mərhələ: yalnız intro videosu (1 dəfə), bitəndə avtomatik keçid
    if (welcomePhase === 'video') {
      return <WelcomeSplashVideo onFinished={onWelcomeVideoFinished} />;
    }

    // 2-ci mərhələ: Başla / Artıq hesabım var — logo mərkəzdə
    return (
      <SafeAreaView style={st.container}>
        <View style={st.welcomeMainCenter}>
          <AnimatedLogo />
        </View>

        <Animated.View entering={SlideInUp.delay(400).springify()} style={st.bottomButtons}>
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
                setWelcomePhase('main');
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

            {mode === 'register' && (
              <Animated.View entering={FadeInUp.delay(380)} style={st.inputWrap}>
                <Text style={st.inputLabel}>Telefon</Text>
                <View style={st.inputContainer}>
                  <Ionicons name="call-outline" size={20} color={Colors.textSecondary} style={st.inputIcon} />
                  <TextInput
                    testID="phone-input"
                    style={st.input}
                    placeholder="+994 50 123 45 67"
                    placeholderTextColor={Colors.textLight}
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    autoComplete="tel"
                  />
                </View>
              </Animated.View>
            )}

            <Animated.View entering={FadeInUp.delay(mode === 'register' ? 460 : 300)} style={st.inputWrap}>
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
          <Animated.View entering={FadeInUp.delay(mode === 'register' ? 560 : 500)}>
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
  container: { flex: 1, backgroundColor: '#FFFFFF' },

  welcomeRoot: { flex: 1, backgroundColor: Colors.button },
  videoSplashCover: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.button,
  },
  videoSplashLogo: { width: 200, height: 80 },
  videoSplashSpinner: { marginTop: 20 },

  /** Başla ekranı — logo şaquli mərkəzdə */
  welcomeMainCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  welcomeContent: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  logoWrap: { alignItems: 'center' },
  welcomeLogo: { width: 240, height: 96 },
  titleWrap: { alignItems: 'center', marginBottom: 32 },
  brandName: { fontSize: 36, fontWeight: '800', color: '#1A1A2E', letterSpacing: -1 },
  tagline: { fontSize: 16, color: '#999', marginTop: 4 },
  welcomeTitle: { fontSize: 28, fontWeight: '800', color: '#1A1A2E', textAlign: 'center', lineHeight: 36, letterSpacing: -0.3 },
  welcomeSubtitle: { fontSize: 15, color: '#999', textAlign: 'center', lineHeight: 24, marginTop: 12, paddingHorizontal: 10 },

  bottomButtons: { paddingHorizontal: 24, paddingBottom: 36 },
  primaryBtn: {
    backgroundColor: Colors.button, borderRadius: 16, paddingVertical: 20,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 4,
  },
  primaryBtnText: { color: '#FFF', fontSize: 18, fontWeight: '700', letterSpacing: 0.2 },
  secondaryBtn: {
    marginTop: 14, backgroundColor: '#F5F5F5', borderRadius: 16, paddingVertical: 18, alignItems: 'center',
  },
  secondaryBtnText: { color: '#1A1A2E', fontSize: 16, fontWeight: '600' },
  termsText: { fontSize: 12, color: '#BBB', textAlign: 'center', marginTop: 20, lineHeight: 18 },
  termsLink: { color: Colors.primary, fontWeight: '500' },

  authContent: { paddingHorizontal: 24, paddingTop: 12, flexGrow: 1, paddingBottom: 40 },
  authHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 36 },
  backBtn: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFFFFF',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1.5, borderColor: '#ECECEC',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  authLogo: { width: 44, height: 44 },
  authTitle: { fontSize: 28, fontWeight: '800', color: '#1A1A2E', marginBottom: 8, letterSpacing: -0.3 },
  authSubtitle: { fontSize: 15, color: '#999', lineHeight: 22, marginBottom: 32 },

  formWrap: { marginBottom: 24 },
  inputWrap: { marginBottom: 20 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: '#1A1A2E', marginBottom: 8 },
  inputContainer: {
    flexDirection: 'row', alignItems: 'center', height: 56,
    backgroundColor: '#F5F5F5', borderRadius: 14, borderWidth: 1, borderColor: '#E8E8E8', paddingHorizontal: 14,
  },
  inputIcon: { marginRight: 12 },
  input: { flex: 1, fontSize: 16, color: '#1A1A2E' },
  eyeBtn: { padding: 4 },
  forgotBtn: { alignSelf: 'flex-end', marginTop: 8 },
  forgotText: { fontSize: 14, color: Colors.primary, fontWeight: '500' },

  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 24 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#E8E8E8' },
  dividerText: { marginHorizontal: 16, fontSize: 14, color: '#999' },

  socialRow: { flexDirection: 'row', justifyContent: 'center', gap: 16, marginBottom: 24 },
  socialBtn: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: '#F5F5F5',
    justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#E8E8E8',
  },

  switchBtn: { alignItems: 'center', paddingVertical: 12 },
  switchText: { fontSize: 15, color: '#999' },
  switchLink: { color: Colors.primary, fontWeight: '600' },
});
