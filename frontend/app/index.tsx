import { useEffect, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Image } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '../src/utils/theme';

export default function Index() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      const onbDone = await AsyncStorage.getItem('onboarding_done');
      /** Yalnız onboarding bitib + token var → ana səhifə. Əks halda: video → qeydiyyat/onboarding axını */
      if (token && onbDone === 'true') {
        router.replace('/(tabs)');
        return;
      }
      router.replace('/onboarding');
    } catch {
      router.replace('/onboarding');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Image
        source={require('../assets/images/logo.png')}
        style={styles.logoImage}
        resizeMode="contain"
        accessibilityLabel="WellDiet"
      />
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' },
  logoImage: { width: 200, height: 72, marginBottom: 28 },
});
