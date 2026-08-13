import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View, Switch } from 'react-native';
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
  const { devices, zones, loading, activeDevices, totalPower, esp32Online, toggleAllOn, toggleAllOff, allOn, anyOn, anyPending } = useHome();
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
            boxShadow: '0 8px 20px rgba(3, 98, 76, 0.30)',
          }}>
          <Icon name="plus" size={26} color="#fff" />
        </Pressable>
      </View>

      {/* ESP32 offline banner */}
      {!esp32Online && (
        <View
          style={{
            marginHorizontal: Spacing.four,
            borderRadius: Radius.lg,
            padding: Spacing.four,
            flexDirection: 'row',
            alignItems: 'center',
            gap: Spacing.three,
            backgroundColor: 'rgba(239,68,68,0.07)',
            borderWidth: 1,
            borderColor: 'rgba(239,68,68,0.2)',
          }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#f87171' }} />
          <ThemedText type="small" style={{ color: '#f87171', fontWeight: '700' }}>ESP32 hors ligne</ThemedText>
          <View style={{ flex: 1 }} />
          <Pressable onPress={() => {}} style={{ paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, borderRadius: Radius.md, backgroundColor: 'rgba(239,68,68,0.12)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)' }}>
            <ThemedText type="small" style={{ color: '#f87171', fontWeight: '700' }}>Forcer reconnexion</ThemedText>
          </Pressable>
        </View>
      )}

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
        {/* Master toggle card */}
        <Pressable
          onPress={() => allOn ? toggleAllOff() : toggleAllOn()}
          style={{
            backgroundColor: anyOn ? theme.primary : theme.card,
            borderRadius: Radius.lg,
            borderCurve: 'continuous',
            padding: Spacing.four,
            gap: Spacing.three,
            minHeight: 132,
            justifyContent: 'space-between',
            boxShadow: anyOn
              ? '0 10px 24px rgba(3, 98, 76, 0.30)'
              : '0 6px 20px rgba(15, 26, 20, 0.06)',
          }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: Radius.md,
                borderCurve: 'continuous',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: anyOn ? 'rgba(255,255,255,0.18)' : theme.primarySoft,
              }}>
              <Icon name="power" size={24} color={anyOn ? '#fff' : theme.primary} />
            </View>
            <Switch
              value={allOn}
              onValueChange={() => allOn ? toggleAllOff() : toggleAllOn()}
              trackColor={{ true: 'rgba(255,255,255,0.45)', false: theme.backgroundSelected }}
              thumbColor={anyOn ? '#fff' : theme.card}
              ios_backgroundColor={theme.backgroundSelected}
            />
          </View>

          <View style={{ gap: 2 }}>
            <ThemedText type="defaultBold" style={{ color: anyOn ? '#fff' : theme.text }}>
              Tout
            </ThemedText>
            <ThemedText
              type="caption"
              style={{ color: anyOn ? 'rgba(255,255,255,0.85)' : theme.textSecondary }}>
              Maison · {allOn ? 'ON' : anyOn ? `${activeDevices}` : 'OFF'}
              {anyPending && ' (en cours...)'}
            </ThemedText>
          </View>
        </Pressable>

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
