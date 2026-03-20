import { Stack } from 'expo-router';

export default function OnboardingLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="goal" />
      <Stack.Screen name="weight" />
      <Stack.Screen name="height" />
      <Stack.Screen name="goal-weight" />
      <Stack.Screen name="activity" />
      <Stack.Screen name="preferences" />
      <Stack.Screen name="loading" />
      <Stack.Screen name="plan" />
      <Stack.Screen name="package" />
    </Stack>
  );
}
