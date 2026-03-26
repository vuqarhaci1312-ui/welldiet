import { useEffect, useState, useCallback } from 'react';
import { View, ActivityIndicator, Platform, StyleSheet } from 'react-native';
import { Tabs, Redirect, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/utils/theme';

type Gate = 'loading' | 'ok' | 'out';

async function readAccess(): Promise<boolean> {
  const [token, done] = await Promise.all([
    AsyncStorage.getItem('auth_token'),
    AsyncStorage.getItem('onboarding_done'),
  ]);
  return !!(token && done === 'true');
}

/**
 * Expo Go / QR bəzən birbaşa tablara düşür; yalnız onboarding bitənə qədər /onboarding-ə qaytarırıq.
 */
export default function TabLayout() {
  const [gate, setGate] = useState<Gate>('loading');

  const refreshGate = useCallback(async () => {
    const ok = await readAccess();
    setGate(ok ? 'ok' : 'out');
  }, []);

  useEffect(() => {
    refreshGate();
  }, [refreshGate]);

  useFocusEffect(
    useCallback(() => {
      refreshGate();
    }, [refreshGate]),
  );

  if (gate === 'loading') {
    return (
      <View style={styles.gate}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (gate === 'out') {
    return <Redirect href="/onboarding" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#2563EB',
        tabBarInactiveTintColor: '#BCBCBC',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#F0F0F0',
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 88 : 70,
          paddingBottom: Platform.OS === 'ios' ? 28 : 10,
          paddingTop: 10,
          shadowColor: 'transparent',
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0,
          shadowRadius: 0,
          elevation: 0,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Ana Səhifə',
          tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="nutrition"
        options={{
          title: 'Qidalanma',
          tabBarIcon: ({ color, size }) => <Ionicons name="nutrition" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="membership"
        options={{
          title: 'Abunəlik',
          tabBarIcon: ({ color, size }) => <Ionicons name="card-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'Profil',
          tabBarIcon: ({ color, size }) => <Ionicons name="person-circle-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen name="chat" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  gate: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFFFF' },
});
