import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DeviceCard } from '@/components/home/device-card';
import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useHome } from '@/store/home-store';

export default function DevicesScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { devices, zones, loading, activeDevices, totalPower } = useHome();
  const [zone, setZone] = useState<string>('Tous');

  const filters = ['Tous', ...zones.map((z) => z.name)];
  const list = zone === 'Tous' ? devices : devices.filter((d) => d.zone === zone);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingTop: insets.top + Spacing.three,
        paddingBottom: 120,
        gap: Spacing.four,
      }}>
      {/* En-tête */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: Spacing.four,
        }}>
        <View>
          <ThemedText type="h1">Appareils</ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {activeDevices} actifs · {(totalPower / 1000).toFixed(2)} kW
          </ThemedText>
        </View>
        <Pressable
          onPress={() => router.push('/add-device')}
          style={{
            width: 48,
            height: 48,
            borderRadius: Radius.md,
            borderCurve: 'continuous',
            backgroundColor: theme.primary,
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 20px rgba(27, 122, 67, 0.30)',
          }}>
          <Icon name="plus" size={26} color="#fff" />
        </Pressable>
      </View>

      {/* Filtres par zone */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: Spacing.two, paddingHorizontal: Spacing.four }}>
        {filters.map((f) => {
          const active = f === zone;
          return (
            <Pressable
              key={f}
              onPress={() => setZone(f)}
              style={{
                paddingHorizontal: Spacing.four,
                paddingVertical: Spacing.three,
                borderRadius: Radius.pill,
                backgroundColor: active ? theme.primary : theme.card,
                boxShadow: active ? 'none' : '0 4px 14px rgba(15, 26, 20, 0.05)',
              }}>
              <ThemedText
                type="small"
                style={{ color: active ? '#fff' : theme.textSecondary, fontWeight: active ? '700' : '500' }}>
                {f}
              </ThemedText>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Grille d'appareils */}
      <View style={{ paddingHorizontal: Spacing.four, gap: Spacing.three }}>
        {Array.from({ length: Math.ceil(list.length / 2) }).map((_, row) => (
          <View key={row} style={{ flexDirection: 'row', gap: Spacing.three }}>
            <DeviceCard device={list[row * 2]} />
            {list[row * 2 + 1] ? <DeviceCard device={list[row * 2 + 1]} /> : <View style={{ flex: 1 }} />}
          </View>
        ))}
        {list.length === 0 ? (
          <ThemedText style={{ color: theme.textSecondary, textAlign: 'center', paddingVertical: Spacing.six }}>
            {loading ? 'Chargement des appareils…' : 'Aucun appareil dans cette zone.'}
          </ThemedText>
        ) : null}
      </View>
    </ScrollView>
  );
}
