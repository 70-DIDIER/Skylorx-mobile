import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from 'expo-router/react-navigation';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { useEffect } from 'react';

import { BrandedSystemBars } from '@/components/ui/branded-system-bars';
import { Colors } from '@/constants/theme';
import { setupNotifications } from '@/lib/notifications';
import { AuthProvider } from '@/store/auth-store';
import { HomeProvider } from '@/store/home-store';
import { ThemeModeProvider, useResolvedScheme } from '@/store/theme-store';

export default function RootLayout() {
  return (
    <ThemeModeProvider>
      <RootLayoutNav />
    </ThemeModeProvider>
  );
}

function RootLayoutNav() {
  const scheme = useResolvedScheme();
  const isDark = scheme === 'dark';
  const palette = Colors[isDark ? 'dark' : 'light'];

  useEffect(() => {
    setupNotifications();
  }, []);

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme : DefaultTheme).colors,
      background: palette.background,
      card: palette.card,
      primary: palette.primary,
      text: palette.text,
      border: palette.border,
    },
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <AuthProvider>
          <HomeProvider>
          <ThemeProvider value={navTheme}>
            <BrandedSystemBars />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.background } }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="device/[id]" options={{ presentation: 'card' }} />
              <Stack.Screen name="zone/[id]" options={{ presentation: 'card' }} />
              <Stack.Screen name="alerts" options={{ presentation: 'card' }} />
              <Stack.Screen name="history" options={{ presentation: 'card' }} />
              <Stack.Screen name="energy" options={{ presentation: 'card' }} />
              
              <Stack.Screen name="add-device" options={{ presentation: 'modal' }} />
            </Stack>
          </ThemeProvider>
          </HomeProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
