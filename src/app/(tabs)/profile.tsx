import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BarChart } from '@/components/charts/bar-chart';
import { ThemedText } from '@/components/themed-text';
import { Card, SectionHeader } from '@/components/ui/card';
import { Icon, type IconName } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { api, type ApiEnergyStats } from '@/lib/api';
import { buildPrediction, fmtXOF } from '@/lib/energy';
import { useAuth } from '@/store/auth-store';
import { useHome } from '@/store/home-store';
import { useThemeMode, type ThemeMode } from '@/store/theme-store';

type Row = {
  icon: IconName;
  label: string;
  tint: string;
  value?: string;
  danger?: boolean;
  onPress?: () => void;
};

const APPEARANCE_OPTIONS: { mode: ThemeMode; label: string; icon: IconName }[] = [
  { mode: 'system', label: 'Système', icon: 'theme-light-dark' },
  { mode: 'light', label: 'Clair', icon: 'white-balance-sunny' },
  { mode: 'dark', label: 'Sombre', icon: 'moon-waning-crescent' },
];

function AppearanceSelector() {
  const theme = useTheme();
  const { mode, setMode } = useThemeMode();

  return (
    <View style={{ flexDirection: 'row', gap: Spacing.two }}>
      {APPEARANCE_OPTIONS.map((opt) => {
        const active = mode === opt.mode;
        return (
          <Pressable
            key={opt.mode}
            onPress={() => setMode(opt.mode)}
            style={{
              flex: 1,
              alignItems: 'center',
              gap: 6,
              paddingVertical: Spacing.four,
              borderRadius: Radius.md,
              borderCurve: 'continuous',
              borderWidth: 1,
              borderColor: active ? theme.primary : theme.border,
              backgroundColor: active ? theme.primarySoft : theme.backgroundElement,
            }}>
            <Icon
              name={opt.icon}
              size={22}
              color={active ? theme.primary : theme.textSecondary}
            />
            <ThemedText
              type="caption"
              style={{
                color: active ? theme.primary : theme.textSecondary,
                fontWeight: active ? '700' : '600',
              }}>
              {opt.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function ProfileScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { zones, devices, connected } = useHome();

  const prenom = user?.prenom ?? 'Utilisateur';
  const nom = user?.nom ?? '';
  const initials = `${prenom[0] ?? 'S'}${nom[0] ?? ''}`.toUpperCase();
  const roleLabel =
    user?.role === 'ADMIN' ? 'Administrateur' : user?.role === 'GUEST' ? 'Invité' : 'Utilisateur';

  const [energy, setEnergy] = useState<ApiEnergyStats | null>(null);
  useEffect(() => {
    const to = new Date();
    const from = new Date(to.getTime() - 7 * 86_400_000);
    api
      .getEnergyStats(from.toISOString(), to.toISOString())
      .then(setEnergy)
      .catch(() => setEnergy(null));
  }, []);

  const weekChart = (energy?.timeline ?? []).map((b) => ({
    label: new Date(b.period_start).toLocaleDateString('fr-FR', { weekday: 'short' }),
    value: Math.round(b.total_kwh * 10) / 10,
  }));
  const trendPct =
    energy && energy.timeline.length >= 3 ? buildPrediction(energy.timeline, energy.trunc)?.slopePct : undefined;

  const handleLogout = async () => {
    await logout();
    router.replace('/');
  };

  const rows: Row[] = [
    {
      icon: 'access-point',
      label: 'Serveur',
      tint: '#2563EB',
      value: connected ? 'Connecté' : 'Hors ligne',
      onPress: () =>
        Alert.alert(
          'Serveur',
          connected
            ? 'Connexion au serveur active. Les données sont synchronisées en temps réel.'
            : 'Serveur injoignable. Vérifie que le backend est démarré et l’adresse configurée.',
        ),
    },
    {
      icon: 'devices',
      label: 'Appareils',
      tint: '#E0A106',
      value: String(devices.length),
      onPress: () => router.push('/devices'),
    },
    {
      icon: 'map-marker-outline',
      label: 'Zones & pièces',
      tint: '#04A077',
      value: String(zones.length),
      onPress: () => router.push('/home'),
    },
    {
      icon: 'shield-lock-outline',
      label: 'Sécurité',
      tint: '#7C3AED',
      onPress: () => router.push('/alerts'),
    },
    {
      icon: 'help-circle-outline',
      label: 'Aide & support',
      tint: '#64748B',
      onPress: () =>
        Alert.alert('Aide & support', 'Besoin d’aide ? Contacte l’équipe skylorx.', [
          { text: 'Fermer', style: 'cancel' },
          {
            text: 'Écrire un e-mail',
            onPress: () => Linking.openURL('mailto:support@skylorx.app'),
          },
        ]),
    },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingTop: insets.top + Spacing.three,
        paddingBottom: 120,
        paddingHorizontal: Spacing.four,
        gap: Spacing.five,
      }}>
      {/* Profil */}
      <View style={{ alignItems: 'center', gap: Spacing.three, paddingTop: Spacing.three }}>
        <View
          style={{
            width: 88,
            height: 88,
            borderRadius: 44,
            backgroundColor: user?.avatarColor ?? theme.primary,
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 10px 24px rgba(3, 98, 76, 0.30)',
          }}>
          <ThemedText style={{ color: '#fff', fontSize: 30, fontWeight: '800' }}>
            {initials}
          </ThemedText>
        </View>
        <View style={{ alignItems: 'center', gap: 2 }}>
          <ThemedText type="h2">
            {prenom} {nom}
          </ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {user?.email ?? ''}
          </ThemedText>
          <View
            style={{
              marginTop: 6,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              backgroundColor: theme.primarySoft,
              paddingHorizontal: Spacing.three,
              paddingVertical: 4,
              borderRadius: Radius.pill,
            }}>
            <Icon name="crown" size={14} color={theme.primary} />
            <ThemedText type="caption" style={{ color: theme.primary, fontWeight: '700' }}>
              {roleLabel}
            </ThemedText>
          </View>
        </View>
      </View>

      {/* Énergie de la semaine */}
      <View style={{ gap: Spacing.three }}>
        <SectionHeader title="Consommation" actionLabel="Détails" onAction={() => router.push('/energy')} />
        <Pressable onPress={() => router.push('/energy')}>
          <Card style={{ gap: Spacing.four }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: Spacing.four }}>
              <View style={{ flexShrink: 1 }}>
                <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                  7 derniers jours
                </ThemedText>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
                  <ThemedText type="h1">{(energy?.summary.total_kwh ?? 0).toFixed(1)}</ThemedText>
                  <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: 6 }}>
                    kWh
                  </ThemedText>
                </View>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <ThemedText type="h3" style={{ color: theme.primary }}>
                  {fmtXOF(energy?.summary.total_wh ?? 0)}
                </ThemedText>
                {trendPct != null ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                    <Icon
                      name={trendPct > 0 ? 'trending-up' : 'trending-down'}
                      size={16}
                      color={trendPct > 0 ? theme.danger : theme.success}
                    />
                    <ThemedText
                      type="caption"
                      style={{ color: trendPct > 0 ? theme.danger : theme.success, fontWeight: '700' }}>
                      {Math.abs(trendPct).toFixed(0)}% tendance
                    </ThemedText>
                  </View>
                ) : null}
              </View>
            </View>
            {weekChart.length > 0 ? (
              <BarChart data={weekChart} unit=" kWh" />
            ) : (
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                Chargement des données…
              </ThemedText>
            )}
          </Card>
        </Pressable>
      </View>

      {/* Apparence */}
      <View style={{ gap: Spacing.three }}>
        <SectionHeader title="Apparence" />
        <AppearanceSelector />
      </View>

      {/* Paramètres */}
      <View style={{ gap: Spacing.three }}>
        <SectionHeader title="Paramètres" />
        <Card padded={false} style={{ overflow: 'hidden' }}>
          {rows.map((row, i) => (
            <Pressable
              key={row.label}
              onPress={row.onPress}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: Spacing.three,
                paddingHorizontal: Spacing.four,
                paddingVertical: Spacing.four,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: theme.border,
                backgroundColor: pressed ? theme.backgroundSelected : 'transparent',
              })}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: Radius.sm,
                  borderCurve: 'continuous',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: row.tint + '1F',
                }}>
                <Icon name={row.icon} size={20} color={row.tint} />
              </View>
              <ThemedText type="default" style={{ flex: 1 }}>
                {row.label}
              </ThemedText>
              {row.value ? (
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  {row.value}
                </ThemedText>
              ) : null}
              <Icon name="chevron-right" size={22} color={theme.textSecondary} />
            </Pressable>
          ))}
        </Card>
      </View>

      {/* Déconnexion */}
      <Pressable
        onPress={handleLogout}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: Spacing.two,
          height: 56,
          borderRadius: Radius.md,
          borderCurve: 'continuous',
          backgroundColor: theme.danger + '14',
        }}>
        <Icon name="logout" size={20} color={theme.danger} />
        <ThemedText type="defaultBold" style={{ color: theme.danger }}>
          Se déconnecter
        </ThemedText>
      </Pressable>

      <ThemedText type="caption" style={{ color: theme.textSecondary, textAlign: 'center' }}>
        skylorx · v1.0.0 — Maison intelligente
      </ThemedText>
    </ScrollView>
  );
}
