import { useLocalSearchParams } from 'expo-router';
import { Platform, Pressable, ScrollView, Switch, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useHome } from '@/store/home-store';

export default function DeviceDetailScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { devices, toggleDevice, setDeviceValue } = useHome();
  const device = devices.find((d) => d.id === Number(id));

  if (!device) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <ScreenHeader title="Appareil" />
        <ThemedText style={{ textAlign: 'center', marginTop: Spacing.six, color: theme.textSecondary }}>
          Appareil introuvable.
        </ThemedText>
      </View>
    );
  }

  const on = device.state && device.status === 'OFFLINE' ? false : device.state;
  const isTemp = device.unit === '°C';
  const min = isTemp ? 16 : 0;
  const max = isTemp ? 30 : 100;
  const step = isTemp ? 1 : 5;
  const hasControl = device.value != null;
  const value = device.value ?? 0;
  const pct = (value - min) / (max - min);

  const adjust = (dir: 1 | -1) => {
    const next = Math.min(max, Math.max(min, value + dir * step));
    setDeviceValue(device.id, next);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScreenHeader title={device.name} subtitle={device.zone} actionIcon="dots-horizontal" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: Spacing.four, gap: Spacing.four, paddingBottom: Spacing.seven }}>
        {/* Statut & gros toggle */}
        <Card style={{ alignItems: 'center', gap: Spacing.four, paddingVertical: Spacing.six }}>
          <View
            style={{
              width: 110,
              height: 110,
              borderRadius: 55,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? theme.primary : theme.backgroundSelected,
              boxShadow: on ? '0 14px 30px rgba(27, 122, 67, 0.35)' : 'none',
            }}>
            <Icon name={device.icon} size={50} color={on ? '#fff' : theme.textSecondary} />
          </View>
          <View style={{ alignItems: 'center', gap: 2 }}>
            <ThemedText type="h2">{device.name}</ThemedText>
            <ThemedText style={{ color: on ? theme.primary : theme.textSecondary, fontWeight: '600' }}>
              {device.status === 'OFFLINE' ? 'Hors ligne' : on ? 'Allumé' : 'Éteint'}
            </ThemedText>
          </View>
          <Switch
            value={on}
            disabled={device.status === 'OFFLINE'}
            onValueChange={() => toggleDevice(device.id)}
            trackColor={{ true: theme.primary, false: theme.backgroundSelected }}
            thumbColor={Platform.OS === 'android' ? '#fff' : undefined}
            ios_backgroundColor={theme.backgroundSelected}
            style={{ transform: [{ scale: 1.2 }] }}
          />
        </Card>

        {/* Contrôle (intensité / température / position) */}
        {hasControl ? (
          <Card style={{ gap: Spacing.four }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <ThemedText type="defaultBold">
                {isTemp ? 'Température cible' : device.type === 'volet' ? 'Ouverture' : 'Intensité'}
              </ThemedText>
              <ThemedText type="h3" style={{ color: theme.primary }}>
                {value}
                {device.unit}
              </ThemedText>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.four }}>
              <Pressable
                onPress={() => adjust(-1)}
                disabled={!on || value <= min}
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: theme.backgroundSelected,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: !on || value <= min ? 0.4 : 1,
                }}>
                <Icon name="minus" size={24} color={theme.text} />
              </Pressable>

              <View
                style={{
                  flex: 1,
                  height: 12,
                  borderRadius: 6,
                  backgroundColor: theme.backgroundSelected,
                  overflow: 'hidden',
                }}>
                <View
                  style={{
                    width: `${Math.max(0, Math.min(1, pct)) * 100}%`,
                    height: '100%',
                    borderRadius: 6,
                    backgroundColor: on ? theme.primary : theme.textSecondary,
                  }}
                />
              </View>

              <Pressable
                onPress={() => adjust(1)}
                disabled={!on || value >= max}
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: theme.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: !on || value >= max ? 0.4 : 1,
                }}>
                <Icon name="plus" size={24} color="#fff" />
              </Pressable>
            </View>
          </Card>
        ) : null}

        {/* Infos */}
        <Card padded={false} style={{ overflow: 'hidden' }}>
          <InfoRow first icon="map-marker-outline" label="Zone" value={device.zone} />
          <InfoRow
            icon="access-point"
            label="Connexion"
            value={device.status === 'ONLINE' ? 'En ligne' : 'Hors ligne'}
            valueColor={device.status === 'ONLINE' ? theme.success : theme.danger}
          />
          <InfoRow
            icon="flash-outline"
            label="Consommation"
            value={on && device.power ? `${device.power} W` : '0 W'}
          />
        </Card>
      </ScrollView>
    </View>
  );
}

function InfoRow({
  icon,
  label,
  value,
  valueColor,
  first,
}: {
  icon: Parameters<typeof Icon>[0]['name'];
  label: string;
  value: string;
  valueColor?: string;
  first?: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.three,
        paddingHorizontal: Spacing.four,
        paddingVertical: Spacing.four,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: theme.border,
      }}>
      <Icon name={icon} size={20} color={theme.textSecondary} />
      <ThemedText style={{ flex: 1, color: theme.textSecondary }}>{label}</ThemedText>
      <ThemedText type="defaultBold" style={{ color: valueColor ?? theme.text }}>
        {value}
      </ThemedText>
    </View>
  );
}
