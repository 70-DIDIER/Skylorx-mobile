import { Image } from 'expo-image';
import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/store/auth-store';

export default function LoginScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { token, isLoading, login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [secure, setSecure] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Session déjà active → on entre directement dans l'app.
  if (!isLoading && token) return <Redirect href="/(tabs)/home" />;

  const handleLogin = async () => {
    if (submitting) return;
    setError('');
    if (!email.trim() || !password) {
      setError('Renseignez votre e-mail et votre mot de passe.');
      return;
    }
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      router.replace('/(tabs)/home');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Connexion impossible.');
    } finally {
      setSubmitting(false);
    }
  };

  const fieldStyle = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: Spacing.three,
    backgroundColor: theme.backgroundSelected,
    borderRadius: Radius.md,
    borderCurve: 'continuous' as const,
    paddingHorizontal: Spacing.four,
    height: 56,
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: Spacing.five,
            paddingTop: insets.top + Spacing.seven,
            paddingBottom: insets.bottom + Spacing.five,
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}>
          <View style={{ alignItems: 'center', gap: Spacing.three }}>
            <Image
              source={require('@/assets/images/logo.png')}
              style={{ width: 240, height: 96 }}
              contentFit="contain"
            />
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>
              Pilotez votre maison, où que vous soyez.
            </ThemedText>
          </View>

          <View style={{ flexGrow: 1, justifyContent: 'center', gap: Spacing.four, paddingVertical: Spacing.seven }}>
            <View style={{ gap: Spacing.two }}>
              <ThemedText type="h1">Bon retour 👋</ThemedText>
              <ThemedText style={{ color: theme.textSecondary }}>
                Connectez-vous pour accéder à votre maison intelligente.
              </ThemedText>
            </View>

            <View style={{ gap: Spacing.three }}>
              <View style={fieldStyle}>
                <Icon name="email-outline" size={20} color={theme.textSecondary} />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Adresse e-mail"
                  placeholderTextColor={theme.textSecondary}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  editable={!submitting}
                  onSubmitEditing={handleLogin}
                  style={{ flex: 1, color: theme.text, fontSize: 16 }}
                />
              </View>

              <View style={fieldStyle}>
                <Icon name="lock-outline" size={20} color={theme.textSecondary} />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Mot de passe"
                  placeholderTextColor={theme.textSecondary}
                  secureTextEntry={secure}
                  editable={!submitting}
                  onSubmitEditing={handleLogin}
                  style={{ flex: 1, color: theme.text, fontSize: 16 }}
                />
                <Pressable onPress={() => setSecure((s) => !s)} hitSlop={8}>
                  <Icon name={secure ? 'eye-outline' : 'eye-off-outline'} size={20} color={theme.textSecondary} />
                </Pressable>
              </View>

              {error ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: Spacing.two,
                    backgroundColor: theme.danger + '14',
                    borderRadius: Radius.sm,
                    padding: Spacing.three,
                  }}>
                  <Icon name="alert-circle-outline" size={18} color={theme.danger} />
                  <ThemedText type="small" style={{ color: theme.danger, flex: 1 }}>
                    {error}
                  </ThemedText>
                </View>
              ) : null}
            </View>

            <Pressable
              onPress={handleLogin}
              disabled={submitting}
              style={({ pressed }) => ({
                height: 56,
                borderRadius: Radius.md,
                borderCurve: 'continuous',
                backgroundColor: theme.primary,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
                gap: Spacing.two,
                opacity: pressed || submitting ? 0.9 : 1,
                boxShadow: '0 10px 24px rgba(3, 98, 76, 0.35)',
              })}>
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <ThemedText type="defaultBold" style={{ color: '#fff' }}>
                    Se connecter
                  </ThemedText>
                  <Icon name="arrow-right" size={20} color="#fff" />
                </>
              )}
            </Pressable>
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 4 }}>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              Compte géré depuis l'espace web Skylorx.
            </ThemedText>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
