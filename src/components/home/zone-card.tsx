import { Link } from 'expo-router';
import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import type { Zone } from '@/data/fake-data';
import { useTheme } from '@/hooks/use-theme';

export function ZoneCard({ zone }: { zone: Zone }) {
  const theme = useTheme();
  return (
    <Link href={`/zone/${zone.id}`} asChild>
      <Pressable
        style={{
          flex: 1,
          backgroundColor: theme.card,
          borderRadius: Radius.lg,
          borderCurve: 'continuous',
          padding: Spacing.four,
          gap: Spacing.three,
          boxShadow: '0 6px 20px rgba(15, 26, 20, 0.06)',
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
              backgroundColor: theme.primarySoft,
            }}>
            <Icon name={zone.icon} size={24} color={theme.primary} />
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              backgroundColor: zone.activeCount > 0 ? theme.primarySoft : theme.backgroundSelected,
              paddingHorizontal: Spacing.three,
              paddingVertical: 4,
              borderRadius: Radius.pill,
            }}>
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: zone.activeCount > 0 ? theme.primary : theme.textSecondary,
              }}
            />
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>
              {zone.activeCount}/{zone.deviceCount}
            </ThemedText>
          </View>
        </View>

        <View style={{ gap: 2 }}>
          <ThemedText type="defaultBold">{zone.name}</ThemedText>
          <ThemedText type="caption" style={{ color: theme.textSecondary }}>
            {zone.temperature}°C · {zone.humidity}%
          </ThemedText>
        </View>
      </Pressable>
    </Link>
  );
}
