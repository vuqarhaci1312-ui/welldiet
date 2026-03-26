import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ProductTourProvider } from '../src/context/ProductTourContext';
import { ProductTourOverlay } from '../src/components/ProductTourOverlay';

export default function RootLayout() {
  return (
    <ProductTourProvider>
      <StatusBar style="dark" />
      {/** flex:1 — tur `Modal` ilə kökdə navigator üstündə ayrıca pəncərə kimi render olunur. */}
      <View style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="profile" options={{ presentation: 'modal' }} />
          <Stack.Screen name="my-stats" />
          <Stack.Screen name="addresses" />
          <Stack.Screen name="address-picker" />
          <Stack.Screen name="profile-details" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="inbody" />
          <Stack.Screen name="dietitian" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="complaints" />
          <Stack.Screen name="gift-wheel" />
          <Stack.Screen name="subscription" />
          <Stack.Screen name="promo-code" />
          <Stack.Screen name="subscription-info" />
        </Stack>
        <ProductTourOverlay />
      </View>
    </ProductTourProvider>
  );
}
