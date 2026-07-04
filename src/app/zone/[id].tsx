import { useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { DeviceCard } from '@/components/home/device-card';
import { ThemedText } from '@/components/themed-text';
import { SectionHeader } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useHome } from '@/store/home-store';

export default function ZoneDetailScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { devices, zones } = useHome();
  const zone = zones.find((z) => z.id === Number(id));
  const list = devices.filter((d) => d.zoneId === Number(id));

  if (!zone) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <ScreenHeader title="Zone" />
      </View>
    );
  }

  const Climate = ({ icon, value, label, tint }: { icon: Parameters<typeof Icon>[0]['name']; value: string; label: string; tint: string }) => (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        gap: 4,
        backgroundColor: 'rgba(255,255,255,0.16)',
        borderRadius: Radius.lg,
        borderCurve: 'continuous',
        paddingVertical: Spacing.four,
      }}>
      <Icon name={icon} size={22} color="#fff" />
      <ThemedText type="h3" style={{ color: '#fff' }}>
        {value}
      </ThemedText>
      <ThemedText type="caption" style={{ color: 'rgba(255,255,255,0.8)' }}>
        {label}
      </ThemedText>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScreenHeader title={zone.name} subtitle={`${list.length} appareils`} actionIcon="cog-outline" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: Spacing.four, gap: Spacing.five, paddingBottom: Spacing.seven }}>
        {/* Climat de la zone */}
        <View
          style={{
            borderRadius: Radius.xl,
            borderCurve: 'continuous',
            padding: Spacing.four,
            gap: Spacing.three,
            experimental_backgroundImage: 'linear-gradient(135deg, #22A559 0%, #14532D 100%)',
            boxShadow: '0 16px 30px rgba(27, 122, 67, 0.28)',
          }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.three }}>
            <View
              style={{
                width: 52,
                height: 52,
                borderRadius: Radius.md,
                borderCurve: 'continuous',
                backgroundColor: 'rgba(255,255,255,0.2)',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon name={zone.icon} size={28} color="#fff" />
            </View>
            <View>
              <ThemedText type="h2" style={{ color: '#fff' }}>
                {zone.name}
              </ThemedText>
              <ThemedText type="caption" style={{ color: 'rgba(255,255,255,0.8)' }}>
                {zone.activeCount} appareils actifs
              </ThemedText>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: Spacing.three }}>
            <Climate icon="thermometer" value={`${zone.temperature}°C`} label="Température" tint="#fff" />
            <Climate icon="water-percent" value={`${zone.humidity}%`} label="Humidité" tint="#fff" />
          </View>
        </View>

        {/* Appareils de la zone */}
        <View style={{ gap: Spacing.three }}>
          <SectionHeader title="Appareils" />
          <View style={{ gap: Spacing.three }}>
            {Array.from({ length: Math.ceil(list.length / 2) }).map((_, row) => (
              <View key={row} style={{ flexDirection: 'row', gap: Spacing.three }}>
                <DeviceCard device={list[row * 2]} />
                {list[row * 2 + 1] ? <DeviceCard device={list[row * 2 + 1]} /> : <View style={{ flex: 1 }} />}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
