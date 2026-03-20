import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/utils/theme';

export default function TabLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: Colors.button,
      tabBarInactiveTintColor: Colors.textLight,
      tabBarStyle: { backgroundColor: Colors.background, borderTopColor: Colors.border, height: 84, paddingBottom: 24, paddingTop: 8 },
      tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Ana Səhifə', tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} /> }} />
      <Tabs.Screen name="nutrition" options={{ title: 'Qidalanma', tabBarIcon: ({ color, size }) => <Ionicons name="nutrition" size={size} color={color} /> }} />
      <Tabs.Screen name="fitness" options={{ title: 'Fitnes', tabBarIcon: ({ color, size }) => <Ionicons name="barbell" size={size} color={color} /> }} />
      <Tabs.Screen name="chat" options={{ title: 'Ekspert', tabBarIcon: ({ color, size }) => <Ionicons name="chatbubbles" size={size} color={color} /> }} />
      <Tabs.Screen name="feed" options={{ title: 'Lent', tabBarIcon: ({ color, size }) => <Ionicons name="newspaper" size={size} color={color} /> }} />
    </Tabs>
  );
}
