import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

/**
 * Colore la barre de statut (haut) ET la barre de navigation / zone de geste
 * (bas) avec le vert de marque.
 *
 * Deux approches combinées car le rendu Android varie :
 *  - on peint nous-mêmes les zones de safe area (fonctionne en edge-to-edge) ;
 *  - on colore aussi la barre de navigation système via expo-navigation-bar
 *    (utile quand l'inset bas vaut 0). Les appels sont protégés car certains
 *    sont ignorés en mode edge-to-edge.
 */
export function BrandedSystemBars() {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark';
  const color = isDark ? Brand.greenDark : Brand.green;

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    let cancelled = false;
    (async () => {
      try {
        const NavigationBar = await import('expo-navigation-bar');
        if (cancelled) return;
        await NavigationBar.setButtonStyleAsync('light');
        await NavigationBar.setBackgroundColorAsync(color);
      } catch {
        // ignoré (ex. mode edge-to-edge : la bande peinte prend le relais)
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [color]);

  return (
    <>
      <StatusBar style="light" />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: insets.top,
          backgroundColor: color,
          zIndex: 1000,
        }}
      />
      {insets.bottom > 0 ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: insets.bottom,
            backgroundColor: color,
            zIndex: 1000,
          }}
        />
      ) : null}
    </>
  );
}
