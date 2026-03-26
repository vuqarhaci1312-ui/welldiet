import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ActivityIndicator, Keyboard } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MapView, { Marker, type MapPressEvent, type Region } from 'react-native-maps';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { Colors, Radius, Spacing, Shadows } from '../src/utils/theme';

type SearchResult = {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
};

type AddressType = 'home' | 'work';

type SavedAddressMap = Partial<Record<AddressType, {
  address: string;
  latitude: number;
  longitude: number;
  updatedAt: number;
}>>;

const SAVED_ADDRESSES_KEY = 'saved_addresses_v1';

const INITIAL_REGION: Region = {
  latitude: 40.4093,
  longitude: 49.8671,
  latitudeDelta: 0.02,
  longitudeDelta: 0.02,
};

function titleByType(type: string | string[] | undefined) {
  const t = Array.isArray(type) ? type[0] : type;
  if (t === 'work') return '2-ci ünvanı əlavə et';
  return '1-ci ünvanı əlavə et';
}

function normalizeType(type: string | string[] | undefined): AddressType {
  const t = Array.isArray(type) ? type[0] : type;
  if (t === 'work') return 'work';
  return 'home';
}

async function searchAddress(query: string): Promise<SearchResult[]> {
  const url =
    `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&accept-language=az&limit=15&countrycodes=az&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'wellnewdiet-mobile-app',
    },
  });
  if (!res.ok) throw new Error(`Search failed: ${res.status}`);
  return (await res.json()) as SearchResult[];
}

function rankResults(query: string, list: SearchResult[]): SearchResult[] {
  const q = query.trim().toLowerCase();
  const qTokens = q.split(/\s+/).filter(Boolean);

  const score = (item: SearchResult) => {
    const d = item.display_name.toLowerCase();
    if (d === q) return 10000;
    if (d.startsWith(q)) return 7000;
    if (d.includes(q)) return 4000;
    let tokenHits = 0;
    for (const t of qTokens) {
      if (d.includes(t)) tokenHits += 1;
    }
    return tokenHits * 500;
  };

  return [...list]
    .map(item => ({ item, s: score(item) }))
    .filter(x => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .map(x => x.item);
}

async function reverseAddress(latitude: number, longitude: number): Promise<string> {
  const url =
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`;
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'wellnewdiet-mobile-app',
    },
  });
  if (!res.ok) return `Seçilmiş nöqtə: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
  const json = (await res.json()) as { display_name?: string };
  return json.display_name || `Seçilmiş nöqtə: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
}

export default function AddressPickerScreen() {
  const router = useRouter();
  const { type, mode, address, lat, lon } = useLocalSearchParams<{
    type?: string;
    mode?: string;
    address?: string;
    lat?: string;
    lon?: string;
  }>();
  const [region, setRegion] = useState<Region>(INITIAL_REGION);
  const [marker, setMarker] = useState({
    latitude: INITIAL_REGION.latitude,
    longitude: INITIAL_REGION.longitude,
  });
  const [query, setQuery] = useState('');
  const [addressText, setAddressText] = useState('Bakı, Azərbaycan');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isResolvingAddress, setIsResolvingAddress] = useState(false);
  const [isSearchMode, setIsSearchMode] = useState(false);
  const [isLocating, setIsLocating] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const addressType = normalizeType(type);
  const isEditMode = mode === 'edit';

  const showSuggestions = useMemo(() => query.trim().length >= 2, [query]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }

    let cancelled = false;
    const t = setTimeout(async () => {
      setIsSearching(true);
      try {
        const list = await searchAddress(q);
        if (!cancelled) setResults(rankResults(q, list));
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query]);

  useEffect(() => {
    if (!isEditMode) return;
    const latitude = Number(lat);
    const longitude = Number(lon);
    if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
      setMarker({ latitude, longitude });
      setRegion({
        latitude,
        longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    }
    if (typeof address === 'string' && address.trim().length > 0) {
      setAddressText(address);
      setQuery(address);
    }
    setIsLocating(false);
  }, [isEditMode, lat, lon, address]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 1700);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (isEditMode) return;
    let alive = true;
    (async () => {
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (!alive) return;
        if (perm.status !== 'granted') {
          setIsLocating(false);
          return;
        }
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (!alive) return;
        const latitude = pos.coords.latitude;
        const longitude = pos.coords.longitude;
        setMarker({ latitude, longitude });
        setRegion({
          latitude,
          longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });
        const resolved = await reverseAddress(latitude, longitude);
        if (!alive) return;
        setAddressText(resolved);
      } catch {
        // Fallback: initial region qalır
      } finally {
        if (alive) setIsLocating(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [isEditMode]);

  const applyCoordinate = async (latitude: number, longitude: number) => {
    setMarker({ latitude, longitude });
    setRegion(prev => ({
      ...prev,
      latitude,
      longitude,
    }));
    setIsResolvingAddress(true);
    try {
      const resolved = await reverseAddress(latitude, longitude);
      setAddressText(resolved);
    } finally {
      setIsResolvingAddress(false);
    }
  };

  const onMapPress = (e: MapPressEvent) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    void applyCoordinate(latitude, longitude);
  };

  return (
    <SafeAreaView style={s.container}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>{titleByType(type)}</Text>
        <View style={s.headerSpacer} />
      </View>

      <View style={s.searchWrap}>
        <Ionicons name="search" size={24} color={Colors.textSecondary} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Axtarış"
          placeholderTextColor={Colors.textSecondary}
          style={s.searchInput}
          onFocus={() => setIsSearchMode(true)}
        />
        {isSearching ? <ActivityIndicator size="small" color={Colors.primary} /> : null}
        {isSearchMode ? (
          <TouchableOpacity
            onPress={() => {
              setIsSearchMode(false);
              setQuery('');
              setResults([]);
            }}
            style={s.cancelBtn}
          >
            <Text style={s.cancelText}>Bağla</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {isSearchMode ? (
        <View style={s.suggestions}>
          {showSuggestions && results.length === 0 && !isSearching ? (
            <Text style={s.emptySuggestion}>Nəticə tapılmadı</Text>
          ) : !showSuggestions ? (
            <Text style={s.emptySuggestion}>Ünvan axtarmaq üçün ən azı 2 hərf yazın</Text>
          ) : (
            results.slice(0, 8).map(item => (
              <TouchableOpacity
                key={String(item.place_id)}
                style={s.suggestionItem}
                onPress={() => {
                  const latitude = Number(item.lat);
                  const longitude = Number(item.lon);
                  Keyboard.dismiss();
                  setQuery(item.display_name);
                  setAddressText(item.display_name);
                  setResults([]);
                  setIsSearchMode(false);
                  if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
                    setMarker({ latitude, longitude });
                    setRegion({
                      latitude,
                      longitude,
                      latitudeDelta: 0.01,
                      longitudeDelta: 0.01,
                    });
                  }
                }}
              >
                <Ionicons name="location-outline" size={16} color={Colors.button} />
                <Text style={s.suggestionText} numberOfLines={2}>
                  {item.display_name}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </View>
      ) : null}

      {!isSearchMode ? (
        <>
          <View style={s.mapWrap}>
            <MapView
              style={StyleSheet.absoluteFill}
              initialRegion={INITIAL_REGION}
              region={region}
              onRegionChangeComplete={setRegion}
              onPress={onMapPress}
            >
              <Marker
                coordinate={marker}
                draggable
                pinColor={Colors.primary}
                onDragEnd={(e) => {
                  const { latitude, longitude } = e.nativeEvent.coordinate;
                  void applyCoordinate(latitude, longitude);
                }}
              />
            </MapView>
            {isLocating ? (
              <View style={s.locatingOverlay}>
                <ActivityIndicator size="small" color={Colors.primary} />
                <Text style={s.locatingText}>Cari yeriniz tapılır...</Text>
              </View>
            ) : null}
          </View>

          <View style={s.bottomSheet}>
            <View style={s.addressBox}>
              {isResolvingAddress ? (
                <View style={s.resolvingRow}>
                  <ActivityIndicator size="small" color={Colors.primary} />
                  <Text style={s.addressText}>Ünvan dəqiqləşdirilir...</Text>
                </View>
              ) : (
                <Text style={s.addressText}>{addressText}</Text>
              )}
            </View>
            <TouchableOpacity
              style={s.saveBtn}
              activeOpacity={0.9}
              onPress={async () => {
                try {
                  const raw = await AsyncStorage.getItem(SAVED_ADDRESSES_KEY);
                  const parsed = raw ? JSON.parse(raw) : {};
                  const next: SavedAddressMap = {
                    ...(parsed.home ? { home: parsed.home } : {}),
                    ...(parsed.work ? { work: parsed.work } : {}),
                    [addressType]: {
                      address: addressText,
                      latitude: marker.latitude,
                      longitude: marker.longitude,
                      updatedAt: Date.now(),
                    },
                  };
                  await AsyncStorage.setItem(SAVED_ADDRESSES_KEY, JSON.stringify(next));
                  setToast('Ünvan saxlanıldı');
                  setTimeout(() => router.back(), 500);
                } catch {
                  setToast('Xəta: Ünvan saxlanmadı');
                }
              }}
            >
              <Text style={s.saveBtnText}>Ünvanı saxla</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : null}

      {toast ? (
        <View style={s.toastWrap} pointerEvents="none">
          <View style={s.toast}>
            <Ionicons
              name={toast.startsWith('Xeta') ? 'alert-circle-outline' : 'checkmark-circle-outline'}
              size={18}
              color="#FFFFFF"
            />
            <Text style={s.toastText}>{toast}</Text>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingTop: 6,
    marginBottom: 14,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EFEFEF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '500', color: '#1F2937' },
  headerSpacer: { width: 40, height: 40 },
  searchWrap: {
    marginHorizontal: Spacing.xl,
    marginBottom: 10,
    backgroundColor: '#EFEFEF',
    borderRadius: Radius.xl,
    paddingHorizontal: 14,
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 18, color: Colors.text },
  cancelBtn: { paddingHorizontal: 8, paddingVertical: 4 },
  cancelText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '600' },
  suggestions: {
    marginHorizontal: Spacing.xl,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    marginBottom: 8,
    maxHeight: 320,
    ...Shadows.xs,
  },
  suggestionItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomColor: Colors.borderLight,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  suggestionText: { fontSize: 13, color: Colors.textSecondary, flex: 1 },
  emptySuggestion: { padding: 12, color: Colors.textSecondary, fontSize: 13 },
  mapWrap: {
    flex: 1,
    marginHorizontal: Spacing.xl,
    borderRadius: Radius.xxl,
    overflow: 'hidden',
    backgroundColor: '#E5E7EB',
  },
  bottomSheet: {
    paddingHorizontal: Spacing.xl,
    paddingTop: 16,
    paddingBottom: 20,
  },
  addressBox: {
    backgroundColor: '#EFEFEF',
    borderRadius: Radius.xl,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
  },
  resolvingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  addressText: { fontSize: 17, color: '#3F3F46' },
  saveBtn: {
    height: 56,
    borderRadius: Radius.xl,
    backgroundColor: '#3DB56B',
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.xs,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  toastWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 92,
    alignItems: 'center',
  },
  toast: {
    backgroundColor: '#1F2937',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...Shadows.xs,
  },
  toastText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  locatingOverlay: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: Radius.lg,
    paddingVertical: 8,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...Shadows.xs,
  },
  locatingText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '600' },
});

