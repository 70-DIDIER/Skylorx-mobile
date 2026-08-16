import { Link, useRouter } from 'expo-router';
import { Pressable, ScrollView, View, Switch } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AlertItem } from '@/components/home/alert-item';
import { DeviceCard } from '@/components/home/device-card';
import { SceneCard } from '@/components/home/scene-card';
import { SensorStat } from '@/components/home/sensor-stat';
import { ThemedText } from '@/components/themed-text';
import { SectionHeader } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/store/auth-store';
import { useHome } from '@/store/home-store';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Bonjour';
  if (h < 18) return 'Bon après-midi';
  return 'Bonsoir';
}

export default function HomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { devices, scenes, alerts, sensorSummary, loading, activeDevices, totalPower, unresolvedAlerts, esp32Online, toggleAllOn, toggleAllOff, allOn, anyOn, anyPending } = useHome();

  const prenom = user?.prenom ?? 'Bienvenue';
  const initials = `${user?.prenom?.[0] ?? 'S'}${user?.nom?.[0] ?? ''}`.toUpperCase();
  const avatarColor = user?.avatarColor ?? theme.primary;
  const favorites = devices.slice(0, 4);
  const previewAlerts = alerts.filter((a) => !a.resolved).slice(0, 2);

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
      {/* En-tête */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.three }}>
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: avatarColor,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <ThemedText type="defaultBold" style={{ color: '#fff' }}>
            {initials}
          </ThemedText>
        </View>
        <View style={{ flex: 1 }}>
          <ThemedText type="caption" style={{ color: theme.textSecondary }}>
            {greeting()},
          </ThemedText>
          <ThemedText type="h3">{prenom}</ThemedText>
        </View>
        <Pressable
          onPress={() => router.push('/alerts')}
          style={{
            width: 48,
            height: 48,
            borderRadius: Radius.md,
            borderCurve: 'continuous',
            backgroundColor: theme.card,
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 6px 20px rgba(15, 26, 20, 0.06)',
          }}>
          <Icon name="bell-outline" size={24} color={theme.text} />
          {unresolvedAlerts > 0 ? (
            <View
              style={{
                position: 'absolute',
                top: 10,
                right: 10,
                minWidth: 18,
                height: 18,
                paddingHorizontal: 4,
                borderRadius: 9,
                backgroundColor: theme.danger,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <ThemedText style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>
                {unresolvedAlerts}
              </ThemedText>
            </View>
          ) : null}
        </Pressable>
      </View>

      {/* Carte hero — état maison */}
      <View
        style={{
          borderRadius: Radius.xl,
          borderCurve: 'continuous',
          padding: Spacing.five,
          overflow: 'hidden',
          backgroundColor: '#03624C',
          boxShadow: '0 16px 32px rgba(3, 98, 76, 0.30)',
        }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="shield-check" size={18} color="rgba(255,255,255,0.9)" />
              <ThemedText type="small" style={{ color: 'rgba(255,255,255,0.9)' }}>
                Maison sécurisée
              </ThemedText>
            </View>
            <ThemedText type="caption" style={{ color: 'rgba(255,255,255,0.75)' }}>
              {activeDevices} appareils actifs
            </ThemedText>
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: 'rgba(255,255,255,0.18)',
              paddingHorizontal: Spacing.three,
              paddingVertical: 6,
              borderRadius: Radius.pill,
            }}>
            <Icon name="white-balance-sunny" size={16} color="#fff" />
            <ThemedText type="caption" style={{ color: '#fff', fontWeight: '700' }}>
              {sensorSummary.temperature}°C
            </ThemedText>
          </View>
        </View>

        <View style={{ marginTop: Spacing.five, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <Pressable onPress={() => router.push('/energy')} hitSlop={6}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <ThemedText type="caption" style={{ color: 'rgba(255,255,255,0.75)' }}>
                Consommation actuelle
              </ThemedText>
              <Icon name="chevron-right" size={14} color="rgba(255,255,255,0.75)" />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
              <ThemedText style={{ color: '#fff', fontSize: 36, fontWeight: '800', lineHeight: 40 }}>
                {(totalPower / 1000).toFixed(2)}
              </ThemedText>
              <ThemedText type="defaultBold" style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 5 }}>
                kW
              </ThemedText>
            </View>
          </Pressable>
          <Pressable
            onPress={() => router.push('/(tabs)/devices')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: '#fff',
              paddingHorizontal: Spacing.four,
              paddingVertical: Spacing.three,
              borderRadius: Radius.pill,
            }}>
            <ThemedText type="small" style={{ color: theme.primaryDark, fontWeight: '700' }}>
              Gérer
            </ThemedText>
            <Icon name="arrow-right" size={16} color={theme.primaryDark} />
          </Pressable>
        </View>
      </View>

      {/* ESP32 offline banner */}
      {!esp32Online && (
        <View
          style={{
            marginHorizontal: Spacing.four,
            borderRadius: Radius.lg,
            padding: Spacing.four,
            flexDirection: 'row',
            alignItems: 'center',
            gap: Spacing.three,
            backgroundColor: 'rgba(239,68,68,0.07)',
            borderWidth: 1,
            borderColor: 'rgba(239,68,68,0.2)',
          }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#f87171' }} />
          <ThemedText type="small" style={{ color: '#f87171', fontWeight: '700' }}>ESP32 hors ligne</ThemedText>
          <View style={{ flex: 1 }} />
        </View>
      )}

      {/* Master toggle card */}
      <Pressable
        onPress={() => allOn ? toggleAllOff() : toggleAllOn()}
        style={{
          marginHorizontal: Spacing.four,
          borderRadius: Radius.lg,
          borderCurve: 'continuous',
          padding: Spacing.four,
          gap: Spacing.three,
          minHeight: 100,
          justifyContent: 'space-between',
          backgroundColor: anyOn ? theme.primary : theme.card,
          boxShadow: anyOn
            ? '0 10px 24px rgba(3, 98, 76, 0.30)'
            : '0 6px 20px rgba(15, 26, 20, 0.06)',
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
              backgroundColor: anyOn ? 'rgba(255,255,255,0.18)' : theme.primarySoft,
            }}>
            <Icon name="power" size={24} color={anyOn ? '#fff' : theme.primary} />
          </View>
          <Switch
            value={allOn}
            onValueChange={() => allOn ? toggleAllOff() : toggleAllOn()}
            trackColor={{ true: 'rgba(255,255,255,0.45)', false: theme.backgroundSelected }}
            thumbColor={anyOn ? '#fff' : theme.card}
            ios_backgroundColor={theme.backgroundSelected}
          />
        </View>

        <View style={{ gap: 2 }}>
          <ThemedText type="defaultBold" style={{ color: anyOn ? '#fff' : theme.text }}>
            Tout allumer / éteindre
          </ThemedText>
          <ThemedText
            type="caption"
            style={{ color: anyOn ? 'rgba(255,255,255,0.85)' : theme.textSecondary }}>
            Maison · {allOn ? 'ON' : anyOn ? `${activeDevices} allumé(s)` : 'OFF'}
            {anyPending && ' (en cours...)'}
          </ThemedText>
        </View>
      </Pressable>

      {/* Capteurs */}
      <View style={{ gap: Spacing.three }}>
        <SectionHeader title="Environnement" actionLabel="Historique" onAction={() => router.push('/history')} />
        <View style={{ flexDirection: 'row', gap: Spacing.three }}>
          <SensorStat icon="thermometer" label="Température" value={sensorSummary.temperature} unit="°C" tint="#E0A106" />
          <SensorStat icon="water-percent" label="Humidité" value={sensorSummary.humidity} unit="%" tint="#2563EB" />
        </View>
        <View style={{ flexDirection: 'row', gap: Spacing.three }}>
          <SensorStat icon="leaf" label="Qualité air" value={sensorSummary.airQuality} tint="#04A077" />
          <SensorStat icon="gas-cylinder" label="Gaz" value={sensorSummary.gas} unit="ppm" tint="#DC2626" />
        </View>
      </View>

      {/* Scènes */}
      <View style={{ gap: Spacing.three }}>
        <SectionHeader title="Scènes rapides" actionLabel="Voir tout" onAction={() => router.push('/(tabs)/automations')} />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: Spacing.three, paddingHorizontal: Spacing.one }}>
          {scenes.map((scene) => (
            <SceneCard key={scene.id} scene={scene} />
          ))}
        </ScrollView>
      </View>

      {/* Appareils favoris */}
      <View style={{ gap: Spacing.three }}>
        <SectionHeader title="Mes appareils" actionLabel="Voir tout" onAction={() => router.push('/(tabs)/devices')} />
        {favorites.length > 0 ? (
          <View style={{ gap: Spacing.three }}>
            <View style={{ flexDirection: 'row', gap: Spacing.three }}>
              {favorites[0] ? <DeviceCard device={favorites[0]} /> : <View style={{ flex: 1 }} />}
              {favorites[1] ? <DeviceCard device={favorites[1]} /> : <View style={{ flex: 1 }} />}
            </View>
            {favorites.length > 2 ? (
              <View style={{ flexDirection: 'row', gap: Spacing.three }}>
                {favorites[2] ? <DeviceCard device={favorites[2]} /> : <View style={{ flex: 1 }} />}
                {favorites[3] ? <DeviceCard device={favorites[3]} /> : <View style={{ flex: 1 }} />}
              </View>
            ) : null}
          </View>
        ) : (
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {loading ? 'Chargement des appareils…' : 'Aucun appareil pour le moment.'}
          </ThemedText>
        )}
      </View>

      {/* Alertes */}
      {previewAlerts.length > 0 ? (
        <View style={{ gap: Spacing.three }}>
          <SectionHeader title="Alertes récentes" actionLabel="Voir tout" onAction={() => router.push('/alerts')} />
          <View style={{ gap: Spacing.three }}>
            {previewAlerts.map((alert) => (
              <Link key={alert.id} href="/alerts" asChild>
                <Pressable>
                  <AlertItem alert={alert} />
                </Pressable>
              </Link>
            ))}
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}
