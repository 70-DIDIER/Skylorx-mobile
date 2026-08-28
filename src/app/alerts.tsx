import { Pressable, ScrollView, View } from 'react-native';

import { AlertItem } from '@/components/home/alert-item';
import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useHome } from '@/store/home-store';

export default function AlertsScreen() {
  const theme = useTheme();
  const { alerts, resolveAlert } = useHome();
  const active = alerts.filter((a) => !a.resolved);
  const resolved = alerts.filter((a) => a.resolved);

  const resolveAll = () => active.forEach((a) => resolveAlert(a.id));

  const critical = active.filter((a) => a.severity === 'CRITICAL').length;
  const warning = active.filter((a) => a.severity === 'WARNING').length;

  const Stat = ({ value, label, color }: { value: number; label: string; color: string }) => (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.card,
        borderRadius: Radius.lg,
        borderCurve: 'continuous',
        padding: Spacing.four,
        gap: 2,
        boxShadow: '0 6px 20px rgba(15, 26, 20, 0.06)',
      }}>
      <ThemedText type="h1" style={{ color }}>
        {value}
      </ThemedText>
      <ThemedText type="caption" style={{ color: theme.textSecondary }}>
        {label}
      </ThemedText>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScreenHeader
        title="Alertes"
        subtitle={`${active.length} non résolues`}
        actionIcon={active.length > 0 ? 'check-all' : undefined}
        onAction={resolveAll}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: Spacing.four, gap: Spacing.five, paddingBottom: Spacing.seven }}>
        <View style={{ flexDirection: 'row', gap: Spacing.three }}>
          <Stat value={critical} label="Critiques" color={theme.danger} />
          <Stat value={warning} label="Avertissements" color={theme.warning} />
          <Stat value={resolved.length} label="Résolues" color={theme.success} />
        </View>

        {active.length > 0 ? (
          <View style={{ gap: Spacing.three }}>
            <ThemedText type="defaultBold">À traiter</ThemedText>
            {active.map((alert) => (
              <View key={alert.id} style={{ gap: Spacing.two }}>
                <AlertItem alert={alert} />
                <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
                  <Pressable
                    onPress={() => resolveAlert(alert.id)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      paddingHorizontal: Spacing.three,
                      paddingVertical: 6,
                      borderRadius: Radius.pill,
                      backgroundColor: theme.primarySoft,
                    }}>
                    <Icon name="check" size={14} color={theme.primary} />
                    <ThemedText type="caption" style={{ color: theme.primary, fontWeight: '700' }}>
                      Marquer comme résolue
                    </ThemedText>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={{ alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.six }}>
            <Icon name="shield-check" size={48} color={theme.success} />
            <ThemedText type="defaultBold">Tout est sous contrôle</ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              Aucune alerte active pour le moment.
            </ThemedText>
          </View>
        )}

        {resolved.length > 0 ? (
          <View style={{ gap: Spacing.three }}>
            <ThemedText type="defaultBold">Historique</ThemedText>
            {resolved.map((alert) => (
              <AlertItem key={alert.id} alert={alert} />
            ))}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
