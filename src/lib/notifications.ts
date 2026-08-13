import Constants from 'expo-constants';
import { Platform } from 'react-native';
import type * as ExpoNotifications from 'expo-notifications';

import { Brand } from '@/constants/theme';
import type { Alert } from '@/data/fake-data';

/**
 * Expo Go (Android, SDK 53+) a retiré le support des notifications et lève une
 * erreur dès qu'on touche au module natif. On évite donc complètement de le
 * charger dans cet environnement (require paresseux), afin de ne jamais crasher.
 * Les vraies notifications fonctionnent sur iOS et sur un development build.
 * 
 * Detection: appOwnership === 'expo' means running in Expo Go
 * appOwnership === 'standalone' means production build
 * appOwnership === 'guest' means development build
 */
const isExpoGo = Constants.appOwnership === 'expo';
const nativeNotifsUnavailable = isExpoGo && Platform.OS === 'android';

export type NotifyResult = 'ok' | 'denied' | 'unavailable';

const ANDROID_CHANNEL = 'alerts';

let cached: typeof ExpoNotifications | null = null;
let handlerSet = false;

/** Charge expo-notifications uniquement là où c'est supporté. */
function getNotifications(): typeof ExpoNotifications | null {
  if (nativeNotifsUnavailable) return null;
  try {
    if (!cached) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      cached = require('expo-notifications') as typeof ExpoNotifications;
    }
    if (!handlerSet) {
      cached.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
        }),
      });
      handlerSet = true;
    }
    return cached;
  } catch {
    return null;
  }
}

/** Crée le canal Android et demande la permission. Renvoie true si accordée. */
export async function setupNotifications(): Promise<boolean> {
  const N = getNotifications();
  if (!N) return false;
  try {
    if (Platform.OS === 'android') {
      await N.setNotificationChannelAsync(ANDROID_CHANNEL, {
        name: 'Alertes maison',
        importance: N.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: Brand.green,
      });
    }

    const settings = await N.getPermissionsAsync();
    let status = settings.status;
    if (status !== 'granted') {
      status = (await N.requestPermissionsAsync()).status;
    }
    return status === 'granted';
  } catch {
    return false;
  }
}

const SEVERITY_TITLE: Record<Alert['severity'], string> = {
  CRITICAL: '🔴 Alerte critique',
  WARNING: '🟠 Avertissement',
  INFO: 'ℹ️ Information',
};

/** Déclenche une vraie notification système pour une alerte. */
export async function presentAlertNotification(
  alert: Pick<Alert, 'severity' | 'zone' | 'title' | 'message'>,
): Promise<NotifyResult> {
  const N = getNotifications();
  if (!N) return 'unavailable';

  try {
    const granted = await setupNotifications();
    if (!granted) return 'denied';

    await N.scheduleNotificationAsync({
      content: {
        title: `${SEVERITY_TITLE[alert.severity]} · ${alert.zone}`,
        body: `${alert.title} — ${alert.message}`,
        sound: true,
        data: { type: 'alert' },
      },
      trigger:
        Platform.OS === 'android'
          ? { type: N.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 1, channelId: ANDROID_CHANNEL }
          : null,
    });
    return 'ok';
  } catch {
    return 'unavailable';
  }
}
