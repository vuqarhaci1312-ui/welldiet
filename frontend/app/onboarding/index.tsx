import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius } from '../../src/utils/theme';
import { api, setToken } from '../../src/utils/api';

export default function WelcomeScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<'welcome' | 'login' | 'register'>('welcome');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleAuth() {
    if (mode === 'login' && (!email || !password)) { Alert.alert('Xəta', 'E-poçt və şifrəni daxil edin'); return; }
    if (mode === 'register' && (!name || !email || !password)) { Alert.alert('Xəta', 'Bütün sahələri doldurun'); return; }
    setLoading(true);
    try {
      let res;
      if (mode === 'register') {
        res = await api.register(name, email, password);
      } else {
        res = await api.login(email, password);
      }
      await setToken(res.token);
      if (res.user.onboarding_complete) {
        router.replace('/(tabs)');
      } else {
        router.push('/onboarding/goal');
      }
    } catch (e: any) {
      Alert.alert('Xəta', e.message || 'Bir xəta baş verdi');
    } finally {
      setLoading(false);
    }
  }

  if (mode === 'welcome') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.welcomeContent}>
          <View style={styles.logoArea}>
            <View style={styles.logoCircle}>
              <Ionicons name="leaf" size={48} color={Colors.primary} />
            </View>
            <Text style={styles.logoText}>Velldiet</Text>
          </View>
          <Text style={styles.welcomeTitle}>Transformasiyanıza{'\n'}xoş gəldiniz</Text>
          <Text style={styles.welcomeSubtitle}>Velldiet sizin üçün fərdi qidalanma, fitness və psixoloji sağlamlıq proqramı hazırlayır.</Text>
        </View>
        <View style={styles.bottomButtons}>
          <TouchableOpacity testID="register-btn" style={styles.primaryBtn} onPress={() => setMode('register')}>
            <Text style={styles.primaryBtnText}>Qeydiyyatdan keç</Text>
          </TouchableOpacity>
          <TouchableOpacity testID="login-btn" style={styles.secondaryBtn} onPress={() => setMode('login')}>
            <Text style={styles.secondaryBtnText}>Daxil ol</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.authContent} keyboardShouldPersistTaps="handled">
          <TouchableOpacity testID="back-btn" style={styles.backBtn} onPress={() => setMode('welcome')}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.authTitle}>{mode === 'register' ? 'Hesab yaradın' : 'Daxil olun'}</Text>
          <Text style={styles.authSubtitle}>{mode === 'register' ? 'Transformasiyanıza başlamaq üçün' : 'Hesabınıza qayıdın'}</Text>
          {mode === 'register' && (
            <View style={styles.inputWrap}>
              <Text style={styles.inputLabel}>Ad</Text>
              <TextInput testID="name-input" style={styles.input} placeholder="Adınızı daxil edin" placeholderTextColor={Colors.textLight} value={name} onChangeText={setName} />
            </View>
          )}
          <View style={styles.inputWrap}>
            <Text style={styles.inputLabel}>E-poçt</Text>
            <TextInput testID="email-input" style={styles.input} placeholder="E-poçt ünvanınız" placeholderTextColor={Colors.textLight} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          </View>
          <View style={styles.inputWrap}>
            <Text style={styles.inputLabel}>Şifrə</Text>
            <TextInput testID="password-input" style={styles.input} placeholder="Şifrənizi daxil edin" placeholderTextColor={Colors.textLight} value={password} onChangeText={setPassword} secureTextEntry />
          </View>
          <TouchableOpacity testID="auth-submit-btn" style={[styles.primaryBtn, loading && { opacity: 0.6 }]} onPress={handleAuth} disabled={loading}>
            <Text style={styles.primaryBtnText}>{loading ? 'Gözləyin...' : mode === 'register' ? 'Qeydiyyat' : 'Daxil ol'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.switchBtn} onPress={() => setMode(mode === 'register' ? 'login' : 'register')}>
            <Text style={styles.switchText}>{mode === 'register' ? 'Artıq hesabınız var? Daxil olun' : 'Hesabınız yoxdur? Qeydiyyatdan keçin'}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  welcomeContent: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: Spacing.lg },
  logoArea: { alignItems: 'center', marginBottom: 40 },
  logoCircle: { width: 96, height: 96, borderRadius: 48, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  logoText: { fontSize: 40, fontWeight: 'bold', color: Colors.text, letterSpacing: -1 },
  welcomeTitle: { fontSize: 32, fontWeight: 'bold', color: Colors.text, textAlign: 'center', lineHeight: 40, marginBottom: 16 },
  welcomeSubtitle: { fontSize: 16, color: Colors.textSecondary, textAlign: 'center', lineHeight: 24, paddingHorizontal: 20 },
  bottomButtons: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg, gap: 12 },
  primaryBtn: { backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 18, alignItems: 'center' },
  primaryBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
  secondaryBtn: { backgroundColor: Colors.card, borderRadius: Radius.xl, paddingVertical: 18, alignItems: 'center' },
  secondaryBtnText: { color: Colors.text, fontSize: 17, fontWeight: '600' },
  authContent: { paddingHorizontal: Spacing.lg, paddingTop: 20, flexGrow: 1 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  authTitle: { fontSize: 28, fontWeight: 'bold', color: Colors.text, marginBottom: 8 },
  authSubtitle: { fontSize: 16, color: Colors.textSecondary, marginBottom: 32 },
  inputWrap: { marginBottom: 20 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: Colors.text, marginBottom: 8 },
  input: { height: 56, backgroundColor: '#F9FAFB', borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 16, fontSize: 16, color: Colors.text },
  switchBtn: { alignItems: 'center', marginTop: 20, paddingVertical: 12 },
  switchText: { fontSize: 15, color: Colors.textSecondary },
});
