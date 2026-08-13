import { Link } from 'expo-router';
import { Platform, Pressable, Switch, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import type { Device } from '@/data/fake-data';
import { useTheme } from '@/hooks/use-theme';
import { useHome } from '@/store/home-store';

export function DeviceCard({ device }: { device: Device }) {
  const theme = useTheme();
  const { setDeviceState } = useHome();
  const on = device.state && device.status === 'ONLINE';
  const offline = device.status === 'OFFLINE';

  return (
    <Link href={`/device/${device.id}`} asChild>
      <Pressable
        style={{
          flex: 1,
          backgroundColor: on ? theme.primary : theme.card,
          borderRadius: Radius.lg,
          borderCurve: 'continuous',
          padding: Spacing.four,
          gap: Spacing.three,
          minHeight: 132,
          justifyContent: 'space-between',
          boxShadow: on
            ? '0 10px 24px rgba(3, 98, 76, 0.30)'
            : '0 6px 20px rgba(15, 26, 20, 0.06)',
          opacity: offline ? 0.6 : 1,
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
              backgroundColor: on ? 'rgba(255,255,255,0.18)' : theme.primarySoft,
            }}>
            <Icon name={device.icon} size={24} color={on ? '#fff' : theme.primary} />
          </View>
          <Switch
            value={on}
            disabled={offline}
            onValueChange={(value) => setDeviceState(device.id, value)}
            trackColor={{ true: 'rgba(255,255,255,0.45)', false: theme.backgroundSelected }}
            thumbColor={Platform.OS === 'android' ? (on ? '#fff' : theme.card) : undefined}
            ios_backgroundColor={theme.backgroundSelected}
          />
        </View>

        <View style={{ gap: 2 }}>
          <ThemedText type="defaultBold" style={{ color: on ? '#fff' : theme.text }} numberOfLines={1}>
            {device.name}
          </ThemedText>
          <ThemedText
            type="caption"
            style={{ color: on ? 'rgba(255,255,255,0.85)' : theme.textSecondary }}>
            {offline ? 'Hors ligne' : on ? 'Allumé' : 'Éteint'}
            {device.value != null && device.unit && on ? ` · ${device.value}${device.unit}` : ''}
          </ThemedText>
        </View>
      </Pressable>
    </Link>
  );
}
