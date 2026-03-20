import AsyncStorage from '@react-native-async-storage/async-storage';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;
const API_BASE = `${BACKEND_URL}/api`;

async function getToken(): Promise<string | null> {
  return await AsyncStorage.getItem('auth_token');
}

export async function setToken(token: string): Promise<void> {
  await AsyncStorage.setItem('auth_token', token);
}

export async function clearToken(): Promise<void> {
  await AsyncStorage.removeItem('auth_token');
}

async function request(method: string, path: string, body?: any) {
  const token = await getToken();
  const headers: any = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  
  const config: RequestInit = { method, headers };
  if (body) config.body = JSON.stringify(body);
  
  const res = await fetch(`${API_BASE}${path}`, config);
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Xəta baş verdi');
  return data;
}

export const api = {
  register: (name: string, email: string, password: string) => request('POST', '/auth/register', { name, email, password }),
  login: (email: string, password: string) => request('POST', '/auth/login', { email, password }),
  getProfile: () => request('GET', '/user/profile'),
  updateProfile: (data: any) => request('PUT', '/user/profile', data),
  saveOnboarding: (data: any) => request('POST', '/user/onboarding', data),
  getToday: () => request('GET', '/daily/today'),
  logWater: (amount_ml: number) => request('POST', '/daily/water', { amount_ml }),
  logWeight: (weight: number) => request('POST', '/daily/weight', { weight }),
  logMood: (mood: number, note?: string) => request('POST', '/daily/mood', { mood, note }),
  getWeightHistory: () => request('GET', '/daily/weight-history'),
  getTodayMeals: () => request('GET', '/meals/today'),
  confirmMeal: (meal_id: string, status: string, skip_reason?: string) => request('POST', '/meals/confirm', { meal_id, status, skip_reason }),
  getFitnessPlan: () => request('GET', '/fitness/plan'),
  completeWorkout: (workout_id: string, duration_min: number, calories_burned: number, rating?: number) => request('POST', '/fitness/workout/complete', { workout_id, duration_min, calories_burned, rating }),
  getMessages: (expert_type: string) => request('GET', `/chat/messages/${expert_type}`),
  sendMessage: (expert_type: string, message: string) => request('POST', '/chat/messages', { expert_type, message }),
  getFeed: () => request('GET', '/feed'),
  likeFeed: (item_id: string) => request('POST', `/feed/${item_id}/like`),
  getExperts: () => request('GET', '/experts'),
};
