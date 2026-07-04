import { useRouter } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BarChart } from '@/components/charts/bar-chart';
import { ThemedText } from '@/components/themed-text';
import { Card, SectionHeader } from '@/components/ui/card';
import { Icon, type IconName } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { energyStats, energyWeek } from '@/data/fake-data';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/store/auth-store';
import { useHome } from '@/store/home-store';

type Row = { icon: IconName; label: string; tint: string; value?: string; danger?: boolean };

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

  const handleLogout = async () => {
    await logout();
    router.replace('/');
  };

  const rows: Row[] = [
    { icon: 'access-point', label: 'Serveur', tint: '#2563EB', value: connected ? 'Connecté' : 'Hors ligne' },
    { icon: 'devices', label: 'Appareils', tint: '#E0A106', value: String(devices.length) },
    { icon: 'map-marker-outline', label: 'Zones & pièces', tint: '#1B9E4B', value: String(zones.length) },
    { icon: 'shield-lock-outline', label: 'Sécurité', tint: '#7C3AED' },
    { icon: 'theme-light-dark', label: 'Apparence', tint: '#0EA5A5', value: 'Système' },
    { icon: 'help-circle-outline', label: 'Aide & support', tint: '#5B6B61' },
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
            boxShadow: '0 10px 24px rgba(27, 122, 67, 0.30)',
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
        <SectionHeader title="Consommation" actionLabel="Détails" />
        <Card style={{ gap: Spacing.four }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View>
              <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                Ce mois-ci
              </ThemedText>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
                <ThemedText type="h1">{energyStats.month}</ThemedText>
                <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: 6 }}>
                  kWh
                </ThemedText>
              </View>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <ThemedText type="h3" style={{ color: theme.primary }}>
                {energyStats.cost} €
              </ThemedText>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                <Icon name="trending-down" size={16} color={theme.success} />
                <ThemedText type="caption" style={{ color: theme.success, fontWeight: '700' }}>
                  {energyStats.trend}% vs hier
                </ThemedText>
              </View>
            </View>
          </View>
          <BarChart data={energyWeek} unit=" kWh" />
        </Card>
      </View>

      {/* Paramètres */}
      <View style={{ gap: Spacing.three }}>
        <SectionHeader title="Paramètres" />
        <Card padded={false} style={{ overflow: 'hidden' }}>
          {rows.map((row, i) => (
            <Pressable
              key={row.label}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: Spacing.three,
                paddingHorizontal: Spacing.four,
                paddingVertical: Spacing.four,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: theme.border,
              }}>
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
