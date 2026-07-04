import { Platform, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SceneCard } from '@/components/home/scene-card';
import { ThemedText } from '@/components/themed-text';
import { SectionHeader } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useHome } from '@/store/home-store';

export default function AutomationsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { scenes, automations, toggleAutomation } = useHome();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingTop: insets.top + Spacing.three,
        paddingBottom: 120,
        gap: Spacing.five,
      }}>
      <View style={{ paddingHorizontal: Spacing.four }}>
        <ThemedText type="h1">Scènes</ThemedText>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          Activez une ambiance en un geste
        </ThemedText>
      </View>

      {/* Scènes */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, paddingHorizontal: Spacing.four }}>
        {scenes.map((scene) => (
          <SceneCard key={scene.id} scene={scene} />
        ))}
      </View>

      {/* Automatisations */}
      <View style={{ gap: Spacing.three, paddingHorizontal: Spacing.four }}>
        <SectionHeader title="Automatisations" />
        <View style={{ gap: Spacing.three }}>
          {automations.map((a) => (
            <View
              key={a.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: Spacing.three,
                backgroundColor: theme.card,
                borderRadius: Radius.lg,
                borderCurve: 'continuous',
                padding: Spacing.four,
                boxShadow: '0 6px 20px rgba(15, 26, 20, 0.06)',
              }}>
              <View
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: Radius.md,
                  borderCurve: 'continuous',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: a.enabled ? theme.primarySoft : theme.backgroundSelected,
                }}>
                <Icon name={a.icon} size={24} color={a.enabled ? theme.primary : theme.textSecondary} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <ThemedText type="defaultBold">{a.name}</ThemedText>
                <ThemedText type="caption" style={{ color: theme.textSecondary }} numberOfLines={1}>
                  {a.description}
                </ThemedText>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                  <Icon name="lightning-bolt-outline" size={12} color={theme.textSecondary} />
                  <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                    {a.trigger}
                  </ThemedText>
                </View>
              </View>
              <Switch
                value={a.enabled}
                onValueChange={() => toggleAutomation(a.id)}
                trackColor={{ true: theme.primary, false: theme.backgroundSelected }}
                thumbColor={Platform.OS === 'android' ? '#fff' : undefined}
                ios_backgroundColor={theme.backgroundSelected}
              />
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}
