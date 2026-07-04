import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Stockage persistant du token/utilisateur.
 * SecureStore sur natif (chiffré), localStorage sur le web (SecureStore n'y est pas dispo).
 */

const isWeb = Platform.OS === 'web';

export async function storageGet(key: string): Promise<string | null> {
  if (isWeb) {
    try {
      return globalThis.localStorage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

export async function storageSet(key: string, value: string): Promise<void> {
  if (isWeb) {
    try {
      globalThis.localStorage?.setItem(key, value);
    } catch {
      /* ignore */
    }
    return;
  }
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    /* ignore */
  }
}

export async function storageDelete(key: string): Promise<void> {
  if (isWeb) {
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
      /* ignore */
    }
    return;
  }
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    /* ignore */
  }
}

export const TOKEN_KEY = 'skylorx_jwt';
export const USER_KEY = 'skylorx_user';
