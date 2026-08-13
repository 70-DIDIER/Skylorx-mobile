import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand } from '@/constants/theme';
import { useResolvedScheme } from '@/store/theme-store';

/**
 * Colore la zone derrière la barre de statut (haut) et la barre de navigation
 * gestuelle (bas) avec le vert de marque.
 *
 * ⚠️ Edge-to-edge (obligatoire depuis Expo SDK 54) : l'OS rend ces barres
 * TRANSPARENTES. `StatusBar.backgroundColor`, `translucent` et
 * `expo-navigation-bar.setBackgroundColorAsync` sont dépréciés / no-op — on
 * peint donc nous-mêmes les zones de safe-area.
 *
 * Le clignotement « la bande disparaît puis revient » venait d'`insets.top`
 * momentanément à 0 (les insets arrivent de façon asynchrone). Corrigé en
 * fournissant `initialWindowMetrics` au SafeAreaProvider (voir `_layout.tsx`) :
 * les insets sont connus dès la première frame, la bande ne s'écrase plus.
 *
 * NB : Expo Go est une app hôte partagée avec ses propres flags de fenêtre ;
 * le rendu des barres peut y différer. Le dev build / APK fait foi.
 */
export function BrandedSystemBars() {
  const insets = useSafeAreaInsets();
  const isDark = useResolvedScheme() === 'dark';
  const color = isDark ? Brand.greenDark : Brand.green;

  return (
    <>
      {/* Bande verte foncée → icônes claires en permanence. */}
      <StatusBar style="light" animated />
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
