import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Radius, Spacing } from '@/constants/theme';
import { type Device } from '@/data/fake-data';
import { useTheme } from '@/hooks/use-theme';
import { useHome } from '@/store/home-store';

type DeviceType = Device['type'];

const TYPE_META: Record<
  DeviceType,
  { label: string; icon: IconName; value?: number; unit?: string; power?: number }
> = {
  lumiere: { label: 'Lumière', icon: 'lightbulb', value: 60, unit: '%', power: 12 },
  climatisation: { label: 'Climatiseur', icon: 'snowflake', value: 22, unit: '°C', power: 900 },
  chauffage: { label: 'Chauffage', icon: 'radiator', value: 21, unit: '°C', power: 1000 },
  ventilateur: { label: 'Ventilateur', icon: 'fan', value: 50, unit: '%', power: 45 },
  volet: { label: 'Volet', icon: 'window-shutter', value: 0, unit: '%' },
  prise: { label: 'Prise', icon: 'power-socket', power: 60 },
  serrure: { label: 'Serrure', icon: 'lock' },
  camera: { label: 'Caméra', icon: 'cctv', power: 8 },
};

const TYPES = Object.keys(TYPE_META) as DeviceType[];

export default function AddDeviceScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { addDevice, zones } = useHome();

  const [name, setName] = useState('');
  const [type, setType] = useState<DeviceType>('lumiere');
  const [zoneId, setZoneId] = useState<number | null>(null);

  const selectedZoneId = zoneId ?? zones[0]?.id ?? null;
  const canSave = name.trim().length > 0;

  const handleSave = () => {
    if (!canSave) return;
    const meta = TYPE_META[type];
    const zone = zones.find((z) => z.id === selectedZoneId);
    addDevice({
      name: name.trim(),
      zone: zone?.name ?? 'Maison',
      zoneId: zone?.id ?? 0,
      type,
      icon: meta.icon,
      state: false,
      status: 'ONLINE',
      value: meta.value,
      unit: meta.unit,
      power: meta.power,
    });
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScreenHeader title="Ajouter un appareil" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: Spacing.four, gap: Spacing.five, paddingBottom: Spacing.seven }}>
        {/* Aperçu */}
        <View style={{ alignItems: 'center', gap: Spacing.three }}>
          <View
            style={{
              width: 84,
              height: 84,
              borderRadius: 42,
              backgroundColor: theme.primary,
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 12px 26px rgba(27, 122, 67, 0.30)',
            }}>
            <Icon name={TYPE_META[type].icon} size={40} color="#fff" />
          </View>
          <ThemedText type="caption" style={{ color: theme.textSecondary }}>
            {name.trim() || 'Nouvel appareil'}
          </ThemedText>
        </View>

        {/* Nom */}
        <View style={{ gap: Spacing.three }}>
          <ThemedText type="defaultBold">Nom de l'appareil</ThemedText>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: Spacing.three,
              backgroundColor: theme.card,
              borderRadius: Radius.md,
              borderCurve: 'continuous',
              paddingHorizontal: Spacing.four,
              height: 56,
              boxShadow: '0 4px 14px rgba(15, 26, 20, 0.05)',
            }}>
            <Icon name="tag-outline" size={20} color={theme.textSecondary} />
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Ex. Lampe salon"
              placeholderTextColor={theme.textSecondary}
              style={{ flex: 1, color: theme.text, fontSize: 16 }}
              autoFocus
            />
          </View>
        </View>

        {/* Type */}
        <View style={{ gap: Spacing.three }}>
          <ThemedText type="defaultBold">Type</ThemedText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three }}>
            {TYPES.map((t) => {
              const active = t === type;
              return (
                <Pressable
                  key={t}
                  onPress={() => setType(t)}
                  style={{
                    width: '22%',
                    minWidth: 76,
                    flexGrow: 1,
                    alignItems: 'center',
                    gap: 6,
                    paddingVertical: Spacing.four,
                    borderRadius: Radius.lg,
                    borderCurve: 'continuous',
                    backgroundColor: active ? theme.primary : theme.card,
                    boxShadow: active ? 'none' : '0 4px 14px rgba(15, 26, 20, 0.05)',
                  }}>
                  <Icon name={TYPE_META[t].icon} size={24} color={active ? '#fff' : theme.primary} />
                  <ThemedText
                    type="caption"
                    numberOfLines={1}
                    style={{ color: active ? '#fff' : theme.textSecondary, fontWeight: active ? '700' : '500' }}>
                    {TYPE_META[t].label}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Zone */}
        <View style={{ gap: Spacing.three }}>
          <ThemedText type="defaultBold">Pièce / zone</ThemedText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
            {zones.map((z) => {
              const active = z.id === selectedZoneId;
              return (
                <Pressable
                  key={z.id}
                  onPress={() => setZoneId(z.id)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: Spacing.four,
                    paddingVertical: Spacing.three,
                    borderRadius: Radius.pill,
                    backgroundColor: active ? theme.primary : theme.card,
                    boxShadow: active ? 'none' : '0 4px 14px rgba(15, 26, 20, 0.05)',
                  }}>
                  <Icon name={z.icon} size={16} color={active ? '#fff' : theme.primary} />
                  <ThemedText
                    type="small"
                    style={{ color: active ? '#fff' : theme.textSecondary, fontWeight: active ? '700' : '500' }}>
                    {z.name}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Enregistrer */}
        <Pressable
          onPress={handleSave}
          disabled={!canSave}
          style={{
            height: 56,
            borderRadius: Radius.md,
            borderCurve: 'continuous',
            backgroundColor: theme.primary,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'row',
            gap: Spacing.two,
            opacity: canSave ? 1 : 0.5,
            boxShadow: '0 10px 24px rgba(27, 122, 67, 0.30)',
          }}>
          <Icon name="check" size={20} color="#fff" />
          <ThemedText type="defaultBold" style={{ color: '#fff' }}>
            Ajouter l'appareil
          </ThemedText>
        </Pressable>
      </ScrollView>
    </View>
  );
}
