/**
 * Returns a stable per-installation device ID persisted in AsyncStorage.
 * Replaces the deprecated Constants.installationId (removed in Expo SDK 47+).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const DEVICE_ID_KEY = '@tarot_device_id';

export async function getStableDeviceId(): Promise<string> {
  try {
    let id = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id = `${Platform.OS}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      await AsyncStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return `${Platform.OS}-fallback`;
  }
}
