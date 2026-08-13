import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useVoiceControl } from '@/hooks/use-voice-control';
import { WAKE_PHRASES, type ActionChip, type Exchange } from '@/lib/voice-nlp';

const EXAMPLES = [
  'Allume la lumière du salon',
  'Éteins toutes les lumières',
  'Allume le ventilateur',
  'Éteins la lumière de la cuisine',
  'Allume tout',
  'Éteins tout',
];

export default function VoiceScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);

  const {
    listening,
    wakeActive,
    wakeHeard,
    interim,
    supported,
    history,
    toggleMic,
    toggleWakeWord,
  } = useVoiceControl();

  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, [pulse]);

  useEffect(() => {
    const t = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
    return () => clearTimeout(t);
  }, [history, interim, wakeHeard]);

  // Couleur du micro / des anneaux selon l'état.
  const accent = listening || wakeHeard ? theme.info : wakeActive ? theme.primary : theme.primary;
  const active = listening || wakeActive || wakeHeard;

  const ring = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * (listening ? 0.55 : 0.4) }],
    opacity: (active ? 0.45 : 0) - pulse.value * 0.4,
  }));
  const inner = useAnimatedStyle(() => ({ transform: [{ scale: 1 + pulse.value * 0.06 }] }));

  const statusText = !supported
    ? 'Reconnaissance vocale non disponible sur cet appareil'
    : listening
      ? 'À l\'écoute — parlez maintenant…'
      : wakeHeard
        ? 'Mot de réveil détecté — j\'écoute votre commande…'
        : wakeActive
          ? `En veille — dites « ${WAKE_PHRASES[0]} »`
          : 'Appuyez sur le micro ou activez la veille';

  const welcome: Exchange = {
    id: 'welcome',
    userText: '',
    reply: `Bonjour ! Appuyez sur le micro et dites par exemple « Allume la lumière du salon », ou activez la veille et dites « ${WAKE_PHRASES[0]} ».`,
    actions: [],
    ts: new Date(0),
  };
  const messages = history.length === 0 ? [welcome] : history;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background, paddingTop: insets.top + Spacing.three }}>
      {/* ── En-tête ─────────────────────────────────────────────── */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: Spacing.four,
          gap: Spacing.three,
        }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flex: 1 }}>
          <Icon name="robot-happy-outline" size={24} color={theme.primary} />
          <ThemedText type="h3">Assistant vocal</ThemedText>
        </View>

        {supported && (
          <Pressable
            onPress={toggleWakeWord}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: Spacing.two,
              paddingHorizontal: Spacing.three,
              paddingVertical: Spacing.two,
              borderRadius: Radius.pill,
              backgroundColor: wakeActive ? theme.primarySoft : theme.card,
              borderWidth: 1,
              borderColor: wakeActive ? theme.primary : theme.border,
            }}>
            <View
              style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: wakeActive ? theme.success : theme.textSecondary,
              }}
            />
            <ThemedText type="caption" style={{ color: wakeActive ? theme.primary : theme.textSecondary }}>
              {wakeActive ? 'Veille active' : 'Activer la veille'}
            </ThemedText>
          </Pressable>
        )}

        <Pressable
          onPress={() => router.back()}
          style={{
            width: 40,
            height: 40,
            borderRadius: Radius.md,
            borderCurve: 'continuous',
            backgroundColor: theme.card,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Icon name="close" size={22} color={theme.text} />
        </Pressable>
      </View>

      {/* ── Conversation ────────────────────────────────────────── */}
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: Spacing.four, gap: Spacing.three }}
        keyboardShouldPersistTaps="handled">
        {messages.map((msg) => (
          <ExchangeBubble key={msg.id} exchange={msg} />
        ))}

        {wakeHeard && !listening && (
          <View style={{ alignItems: 'center' }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: Spacing.two,
                paddingHorizontal: Spacing.four,
                paddingVertical: Spacing.two,
                borderRadius: Radius.pill,
                backgroundColor: theme.primarySoft,
              }}>
              <Icon name="ear-hearing" size={14} color={theme.info} />
              <ThemedText type="caption" style={{ color: theme.info }}>
                Mot de réveil détecté — parlez…
              </ThemedText>
            </View>
          </View>
        )}

        {!!interim && (
          <View style={{ alignItems: 'flex-end' }}>
            <View
              style={{
                maxWidth: '82%',
                paddingHorizontal: Spacing.four,
                paddingVertical: Spacing.three,
                borderRadius: Radius.md,
                borderCurve: 'continuous',
                backgroundColor: theme.info,
                opacity: 0.75,
              }}>
              <ThemedText type="small" style={{ color: '#fff', fontStyle: 'italic' }}>
                {interim}
              </ThemedText>
            </View>
          </View>
        )}
      </ScrollView>

      {/* ── Micro + contrôles ───────────────────────────────────── */}
      <View
        style={{
          paddingHorizontal: Spacing.four,
          paddingBottom: insets.bottom + Spacing.five,
          paddingTop: Spacing.three,
          borderTopWidth: 1,
          borderTopColor: theme.border,
          gap: Spacing.four,
          alignItems: 'center',
        }}>
        <View style={{ width: 160, height: 160, alignItems: 'center', justifyContent: 'center' }}>
          {active && (
            <Animated.View
              style={[
                { position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: accent },
                ring,
              ]}
            />
          )}
          <Animated.View style={inner}>
            <Pressable
              onPress={toggleMic}
              disabled={!supported}
              style={{
                width: 116,
                height: 116,
                borderRadius: 58,
                backgroundColor: listening ? theme.danger : accent,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: supported ? 1 : 0.4,
                boxShadow: `0 14px 32px ${listening ? 'rgba(220,38,38,0.45)' : 'rgba(3,98,76,0.42)'}`,
              }}>
              <Icon
                name={listening ? 'stop' : wakeActive || wakeHeard ? 'microphone' : 'microphone-outline'}
                size={50}
                color="#fff"
              />
            </Pressable>
          </Animated.View>
        </View>

        <ThemedText type="small" style={{ color: theme.textSecondary, textAlign: 'center' }}>
          {statusText}
        </ThemedText>

        {!listening && !wakeHeard && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, justifyContent: 'center' }}>
            {EXAMPLES.map((ex) => (
              <View
                key={ex}
                style={{
                  backgroundColor: theme.card,
                  paddingHorizontal: Spacing.three,
                  paddingVertical: Spacing.two,
                  borderRadius: Radius.pill,
                  borderWidth: 1,
                  borderColor: theme.border,
                }}>
                <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                  {ex}
                </ThemedText>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

// ── Bulles de conversation ────────────────────────────────────────────────────

function ExchangeBubble({ exchange }: { exchange: Exchange }) {
  const theme = useTheme();
  const ts =
    exchange.ts.getTime() === 0
      ? null
      : exchange.ts.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  return (
    <View style={{ gap: Spacing.two }}>
      {!!exchange.userText && (
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'flex-end', gap: Spacing.two }}>
          <View style={{ maxWidth: '80%', alignItems: 'flex-end', gap: 2 }}>
            <View
              style={{
                paddingHorizontal: Spacing.four,
                paddingVertical: Spacing.three,
                borderRadius: Radius.md,
                borderCurve: 'continuous',
                backgroundColor: theme.primary,
              }}>
              <ThemedText type="small" style={{ color: '#fff' }}>
                {exchange.userText}
              </ThemedText>
            </View>
            {ts && (
              <ThemedText type="caption" style={{ color: theme.textSecondary, fontSize: 10 }}>
                {ts}
              </ThemedText>
            )}
          </View>
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: theme.card,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Icon name={exchange.fromWake ? 'ear-hearing' : 'account-outline'} size={15} color={theme.textSecondary} />
          </View>
        </View>
      )}

      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two }}>
        <View
          style={{
            width: 28,
            height: 28,
            borderRadius: 14,
            backgroundColor: theme.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Icon name="robot-happy-outline" size={15} color={theme.primary} />
        </View>
        <View style={{ maxWidth: '80%', alignItems: 'flex-start', gap: Spacing.two }}>
          <View
            style={{
              paddingHorizontal: Spacing.four,
              paddingVertical: Spacing.three,
              borderRadius: Radius.md,
              borderCurve: 'continuous',
              backgroundColor: theme.card,
              borderWidth: 1,
              borderColor: theme.border,
            }}>
            <ThemedText type="small" style={{ color: theme.text }}>
              {exchange.reply}
            </ThemedText>
          </View>
          {exchange.actions.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
              {exchange.actions.map((chip, i) => (
                <ActionBadge key={`${chip.name}-${i}`} chip={chip} />
              ))}
            </View>
          )}
          {ts && (
            <ThemedText type="caption" style={{ color: theme.textSecondary, fontSize: 10 }}>
              {ts}
            </ThemedText>
          )}
        </View>
      </View>
    </View>
  );
}

function ActionBadge({ chip }: { chip: ActionChip }) {
  const theme = useTheme();
  const icon: IconName = chip.state ? 'lightbulb-on-outline' : 'power-plug-off-outline';
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.one,
        paddingHorizontal: Spacing.three,
        paddingVertical: Spacing.one,
        borderRadius: Radius.pill,
        backgroundColor: chip.state ? theme.primarySoft : theme.card,
        borderWidth: 1,
        borderColor: chip.state ? theme.primary : theme.border,
      }}>
      <Icon name={icon} size={12} color={chip.state ? theme.primary : theme.textSecondary} />
      <ThemedText type="caption" style={{ color: chip.state ? theme.primary : theme.textSecondary, fontSize: 11 }}>
        {chip.name}
        {chip.zone ? ` · ${chip.zone}` : ''}
      </ThemedText>
    </View>
  );
}
