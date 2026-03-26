import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, Radius, Spacing, Shadows } from '../src/utils/theme';

function AddressOption({
  icon,
  title,
  subtitle,
  onPress,
  hasSaved,
  onAccessoryPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  subtitle: string;
  onPress: () => void;
  hasSaved: boolean;
  onAccessoryPress: () => void;
}) {
  return (
    <TouchableOpacity style={s.option} activeOpacity={0.85} onPress={onPress}>
      <View style={s.optionLeft}>
        <View style={s.iconWrap}>
          <Ionicons name={icon} size={22} color={Colors.button} />
        </View>
        <View>
          <Text style={s.optionTitle}>{title}</Text>
          <Text style={s.optionSubtitle} numberOfLines={1}>{subtitle}</Text>
        </View>
      </View>
      <TouchableOpacity style={s.accessoryBtn} onPress={onAccessoryPress} hitSlop={8}>
        <Ionicons
          name={hasSaved ? 'create-outline' : 'add'}
          size={20}
          color={hasSaved ? Colors.button : Colors.primary}
        />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

type AddressType = 'home' | 'work';
type SavedAddressMap = Partial<Record<AddressType, {
  address: string;
  latitude: number;
  longitude: number;
  updatedAt: number;
}>>;

const SAVED_ADDRESSES_KEY = 'saved_addresses_v1';
const DEFAULT_SUBTITLES: Record<AddressType, string> = {
  home: 'Birinci çatdırılma ünvanınızı daxil edin',
  work: 'İkinci çatdırılma ünvanınızı daxil edin',
};

function shortAddressLabel(value?: string) {
  if (!value) return '';
  const firstPart = value.split(',')[0]?.trim() || value.trim();
  return firstPart.length > 34 ? `${firstPart.slice(0, 34)}...` : firstPart;
}

function savedAddressesFromParsed(full: unknown): SavedAddressMap {
  const f = full && typeof full === 'object' ? (full as Record<string, unknown>) : {};
  return {
    ...(f.home ? { home: f.home as NonNullable<SavedAddressMap['home']> } : {}),
    ...(f.work ? { work: f.work as NonNullable<SavedAddressMap['work']> } : {}),
  };
}

function savedAddressesFromStorage(raw: string | null): SavedAddressMap {
  return savedAddressesFromParsed(raw ? JSON.parse(raw) : {});
}

export default function AddressesScreen() {
  const router = useRouter();
  const [savedAddresses, setSavedAddresses] = useState<SavedAddressMap>({});
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<AddressType>('home');

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        try {
          const raw = await AsyncStorage.getItem(SAVED_ADDRESSES_KEY);
          if (!alive) return;
          setSavedAddresses(savedAddressesFromStorage(raw));
        } catch {
          if (!alive) return;
          setSavedAddresses({});
        }
      })();
      return () => {
        alive = false;
      };
    }, []),
  );

  const selectedAddress = useMemo(() => savedAddresses[selectedType], [savedAddresses, selectedType]);

  const openSheet = (type: AddressType) => {
    setSelectedType(type);
    setMenuOpen(true);
  };

  const openPicker = (type: AddressType, editMode = false) => {
    const current = savedAddresses[type];
    router.push({
      pathname: '/address-picker',
      params: {
        type,
        mode: editMode ? 'edit' : 'create',
        ...(current
          ? {
              address: current.address,
              lat: String(current.latitude),
              lon: String(current.longitude),
            }
          : {}),
      },
    });
  };

  const deleteAddress = async () => {
    try {
      const raw = await AsyncStorage.getItem(SAVED_ADDRESSES_KEY);
      const prev: Record<string, unknown> = raw ? JSON.parse(raw) : {};
      delete prev[selectedType];
      await AsyncStorage.setItem(SAVED_ADDRESSES_KEY, JSON.stringify(prev));
      setSavedAddresses(savedAddressesFromParsed(prev));
      setMenuOpen(false);
    } catch {
      setMenuOpen(false);
    }
  };

  return (
    <SafeAreaView style={s.container}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Ünvanlarım</Text>
        <View style={s.headerSpacer} />
      </View>

      <Text style={s.hint}>Ünvan əlavə etmək üçün seçim edin</Text>

      <View style={s.card}>
        <AddressOption
          icon="location-outline"
          title="1-ci ünvan əlavə et"
          subtitle={shortAddressLabel(savedAddresses.home?.address) || DEFAULT_SUBTITLES.home}
          onPress={() => openPicker('home', !!savedAddresses.home)}
          hasSaved={!!savedAddresses.home}
          onAccessoryPress={() => (savedAddresses.home ? openSheet('home') : openPicker('home'))}
        />
        <AddressOption
          icon="location-outline"
          title="2-ci ünvan əlavə et"
          subtitle={shortAddressLabel(savedAddresses.work?.address) || DEFAULT_SUBTITLES.work}
          onPress={() => openPicker('work', !!savedAddresses.work)}
          hasSaved={!!savedAddresses.work}
          onAccessoryPress={() => (savedAddresses.work ? openSheet('work') : openPicker('work'))}
        />
      </View>

      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <Pressable style={s.sheetOverlay} onPress={() => setMenuOpen(false)}>
          <Pressable style={s.sheetCard} onPress={() => {}}>
            <View style={s.sheetHandle} />
            <Text style={s.sheetTitle}>Ünvan əməliyyatları</Text>

            <TouchableOpacity
              style={s.sheetAction}
              onPress={() => {
                setMenuOpen(false);
                openPicker(selectedType, true);
              }}
            >
              <Ionicons name="create-outline" size={20} color={Colors.text} />
              <Text style={s.sheetActionText}>Ünvanda düzəliş et</Text>
            </TouchableOpacity>

            <TouchableOpacity style={s.sheetAction} onPress={deleteAddress}>
              <Ionicons name="trash-outline" size={20} color={Colors.error} />
              <Text style={[s.sheetActionText, { color: Colors.error }]}>Ünvanı sil</Text>
            </TouchableOpacity>

            <Text style={s.sheetMeta} numberOfLines={2}>
              {selectedAddress?.address || ''}
            </Text>
          </Pressable>
        </Pressable>
      </Modal>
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
    paddingTop: 8,
    marginBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  headerSpacer: { width: 40, height: 40 },
  hint: {
    marginHorizontal: Spacing.xl,
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 12,
  },
  card: {
    marginHorizontal: Spacing.xl,
    backgroundColor: Colors.card,
    borderRadius: Radius.xxl,
    overflow: 'hidden',
    ...Shadows.sm,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  accessoryBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    marginLeft: 10,
    flexShrink: 0,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 0,
    paddingRight: 4,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(197, 232, 77, 0.28)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionTitle: { fontSize: 15, fontWeight: '600', color: Colors.text },
  optionSubtitle: { fontSize: 12, color: Colors.textSecondary, marginTop: 2, maxWidth: '94%' },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: Radius.xxl,
    borderTopRightRadius: Radius.xxl,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    backgroundColor: Colors.border,
    marginBottom: 10,
  },
  sheetTitle: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 10,
  },
  sheetAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  sheetActionText: { fontSize: 15, fontWeight: '600', color: Colors.text },
  sheetMeta: { marginTop: 12, fontSize: 12, color: Colors.textSecondary },
});
