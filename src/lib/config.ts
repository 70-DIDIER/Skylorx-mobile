import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Adresse du backend Skylorx (le même serveur Node que l'appli web SmartHouse).
 *
 * ⚠️  MODIFIE `apiUrl` dans app.json > expo > extra  (une seule source de vérité).
 *
 *  - URL Render (prod)  ex:  https://mon-backend.onrender.com     ← joignable partout
 *  - IP LAN du PC       ex:  http://192.168.1.10:3000             ← téléphone + PC même WiFi
 *  - Émulateur Android :     http://10.0.2.2:3000                 ← localhost du PC vu par l'émulateur
 *  - Web / iOS simu    :     http://localhost:3000
 *
 * `Platform.select` bascule automatiquement sur 10.0.2.2 pour l'émulateur Android
 * quand l'URL configurée pointe encore vers localhost.
 */

const extra = (Constants.expoConfig?.extra ?? {}) as { apiUrl?: string; wsUrl?: string };

function normalize(url: string): string {
  const trimmed = url.trim().replace(/\/+$/, '');
  // L'émulateur Android ne peut pas joindre "localhost" (c'est lui-même) → 10.0.2.2
  if (Platform.OS === 'android' && /^https?:\/\/(localhost|127\.0\.0\.1)/i.test(trimmed)) {
    return trimmed.replace(/(localhost|127\.0\.0\.1)/i, '10.0.2.2');
  }
  return trimmed;
}

export const API_URL = normalize(extra.apiUrl || 'http://localhost:3000');
export const WS_URL = normalize(extra.wsUrl || extra.apiUrl || 'http://localhost:3000');
