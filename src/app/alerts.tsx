import { Alert as RNAlert, Platform, Pressable, ScrollView, View } from 'react-native';
import * as Haptics from 'expo-haptics';

import { AlertItem } from '@/components/home/alert-item';
import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Radius, Spacing } from '@/constants/theme';
import type { Alert } from '@/data/fake-data';
import { useTheme } from '@/hooks/use-theme';
import { presentAlertNotification } from '@/lib/notifications';
import { useHome } from '@/store/home-store';

// Modèles d'alertes pour la simulation (déclenchera une vraie notification).
const SAMPLE_ALERTS: Omit<Alert, 'id'>[] = [
  { type: 'GAS_LEAK', severity: 'CRITICAL', zone: 'Cuisine', title: 'Fuite de gaz détectée', message: 'Capteur cuisine à 1024 ppm.', icon: 'gas-cylinder', time: "à l'instant", resolved: false },
  { type: 'INTRUSION', severity: 'WARNING', zone: 'Entrée', title: 'Mouvement suspect', message: 'Présence détectée à la porte.', icon: 'motion-sensor', time: "à l'instant", resolved: false },
  { type: 'HIGH_TEMP', severity: 'WARNING', zone: 'Salon', title: 'Température élevée', message: 'Le salon a atteint 29°C.', icon: 'thermometer-alert', time: "à l'instant", resolved: false },
  { type: 'WATER_LEAK', severity: 'CRITICAL', zone: 'Salle de bain', title: "Fuite d'eau", message: 'Détecteur sous le lavabo activé.', icon: 'water-alert', time: "à l'instant", resolved: false },
  { type: 'POWER_CUT', severity: 'INFO', zone: 'Maison', title: 'Coupure secteur', message: 'Bascule sur batterie de secours.', icon: 'power-plug-off', time: "à l'instant", resolved: false },
];

export default function AlertsScreen() {
  const theme = useTheme();
  const { alerts, resolveAlert, addAlert } = useHome();
  const active = alerts.filter((a) => !a.resolved);
  const resolved = alerts.filter((a) => a.resolved);

  const simulateAlert = async () => {
    const sample = SAMPLE_ALERTS[Math.floor(Math.random() * SAMPLE_ALERTS.length)];
    addAlert(sample);
    if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);

    const result = await presentAlertNotification(sample);
    if (result === 'unavailable') {
      RNAlert.alert(
        'Alerte ajoutée à la liste',
        "Les notifications système ne sont pas disponibles dans Expo Go (Android). Utilisez un development build pour recevoir une vraie notification.",
      );
    } else if (result === 'denied') {
      RNAlert.alert(
        'Notifications désactivées',
        'Autorisez les notifications dans les réglages pour recevoir les alertes en bannière.',
      );
    }
  };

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

        {/* Déclenche une vraie notification système */}
        <Pressable
          onPress={simulateAlert}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: Spacing.two,
            height: 52,
            borderRadius: Radius.md,
            borderCurve: 'continuous',
            backgroundColor: theme.primary,
            boxShadow: '0 10px 24px rgba(27, 122, 67, 0.30)',
          }}>
          <Icon name="bell-ring-outline" size={20} color="#fff" />
          <ThemedText type="defaultBold" style={{ color: '#fff' }}>
            Simuler une alerte
          </ThemedText>
        </Pressable>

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
