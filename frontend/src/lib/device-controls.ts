import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import * as Notifications from 'expo-notifications';
import { Linking, NativeModules, Platform, Vibration } from 'react-native';

export type DevicePermissionState = 'granted' | 'denied' | 'prompt' | 'unavailable';
export type DeviceControlKey = 'notifications';

export type DevicePermissionSummary = {
  key: DeviceControlKey;
  label: string;
  description: string;
  state: DevicePermissionState;
  detail: string;
};

export type DeviceStorageSummary = {
  usageBytes: number;
  cacheBytes: number;
  usageLabel: string;
  cacheLabel: string;
  source: 'native-cache' | 'estimated';
};

const STORAGE_PREFIX = 'app:v1:';
const CACHE_KEYS = ['area-cache', 'weather-cache'];
export const CHECK_IN_CHANNEL_ID = 'padi-check-ins';

type SoundManagerModule = { playTouchSound?: () => void };

function soundModule(): SoundManagerModule | null {
  if (Platform.OS !== 'android') return null;
  try {
    const native = NativeModules.SoundManager as SoundManagerModule | undefined;
    return typeof native?.playTouchSound === 'function' ? native : null;
  } catch {
    return null;
  }
}

export function isNativeMobile(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

export function supportsHaptics(): boolean {
  return isNativeMobile();
}

export function supportsAppSounds(): boolean {
  return soundModule() !== null;
}

export function supportsOpenDeviceSettings(): boolean {
  return isNativeMobile();
}

export function supportsBrowserPermissions(): boolean {
  return Platform.OS === 'web' && typeof navigator !== 'undefined';
}

export function triggerHapticFeedback(enabled: boolean): void {
  if (!enabled || !supportsHaptics()) return;
  try {
    Vibration.vibrate(12);
  } catch {
    // Haptic feedback is best-effort on devices that do not expose a vibrator.
  }
}

export function triggerAppSound(enabled: boolean): void {
  if (!enabled || !supportsAppSounds()) return;
  try {
    soundModule()?.playTouchSound?.();
  } catch {
    // Sound feedback is best-effort when a native module is unavailable.
  }
}

function notificationState(permission: Notifications.NotificationPermissionsStatus): DevicePermissionState {
  if (permission.granted) return 'granted';
  if (permission.canAskAgain === false) return 'denied';
  return 'prompt';
}

function normalizeBrowserPermission(permission: PermissionState): DevicePermissionState {
  if (permission === 'granted') return 'granted';
  if (permission === 'denied') return 'denied';
  return 'prompt';
}

async function queryBrowserPermission(name: string): Promise<DevicePermissionState> {
  if (!supportsBrowserPermissions()) return 'unavailable';
  try {
    const permissions = (navigator as Navigator & {
      permissions?: { query: (descriptor: { name: string }) => Promise<{ state: PermissionState }> };
    }).permissions;
    if (!permissions?.query) return 'unavailable';
    return normalizeBrowserPermission((await permissions.query({ name })).state);
  } catch {
    return 'unavailable';
  }
}

function permissionDetail(state: DevicePermissionState, platform: string): string {
  if (state === 'granted') {
    return platform === 'web'
      ? 'Browser notifications are allowed for PADI.'
      : 'Notifications are allowed for PADI.';
  }
  if (state === 'denied') {
    return platform === 'web'
      ? 'Blocked in your browser. Allow notifications in site settings.'
      : 'Turn notifications back on in Device Settings to receive PADI alerts.';
  }
  if (state === 'prompt') {
    return 'Allow notifications to receive PADI alerts and check-ins.';
  }
  return 'Notification permission is not available in this build.';
}

export async function readPermissionSummary(): Promise<DevicePermissionSummary[]> {
  const rows: DevicePermissionSummary[] = [];

  try {
    const notification = isNativeMobile()
      ? await Notifications.getPermissionsAsync()
      : null;
    const webNotificationState = isNativeMobile() ? null : await queryBrowserPermission('notifications');
    const state = notification
      ? notificationState(notification)
      : webNotificationState ?? 'unavailable';
    if (state !== 'unavailable' || isNativeMobile()) {
      rows.push({
        key: 'notifications',
        label: 'Notifications',
        description: 'Alerts and PADI check-ins',
        state,
        detail: permissionDetail(state, Platform.OS),
      });
    }
  } catch {
    rows.push({
      key: 'notifications',
      label: 'Notifications',
      description: 'Alerts and PADI check-ins',
      state: 'unavailable',
      detail: 'Notification permission is not available in this build.',
    });
  }

  return rows;
}

export function notificationsSummary(items: DevicePermissionSummary[]): string {
  const notification = items.find((item) => item.key === 'notifications');
  if (!notification) return 'Check permissions';
  if (notification.state === 'granted') return 'Notifications allowed';
  if (notification.state === 'denied') return 'Notifications blocked';
  if (notification.state === 'prompt') return 'Permission required';
  return 'Permission unavailable';
}

export async function requestPermission(key: DeviceControlKey): Promise<DevicePermissionState> {
  if (key !== 'notifications') return 'unavailable';
  if (!isNativeMobile()) return requestBrowserNotificationPermission();

  try {
    const previous = await Notifications.getPermissionsAsync();
    const next = previous.granted
      ? previous
      : await Notifications.requestPermissionsAsync({
          ios: { allowAlert: true, allowBadge: true, allowSound: true },
        });
    return notificationState(next);
  } catch {
    return 'unavailable';
  }
}

async function requestBrowserNotificationPermission(): Promise<DevicePermissionState> {
  if (!supportsBrowserPermissions()) return 'unavailable';
  try {
    const notificationAPI = (globalThis as {
      Notification?: { requestPermission?: () => Promise<NotificationPermission> };
    }).Notification;
    if (!notificationAPI?.requestPermission) return 'unavailable';
    if (notificationAPI.requestPermission) {
      return normalizeBrowserPermission(await notificationAPI.requestPermission());
    }
    return 'unavailable';
  } catch {
    return 'denied';
  }
}

export async function openDeviceSettings(): Promise<boolean> {
  if (!supportsOpenDeviceSettings()) return false;
  try {
    await Linking.openSettings();
    return true;
  } catch {
    return false;
  }
}

export async function updateNotificationChannelPreferences(input: {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
}): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(CHECK_IN_CHANNEL_ID, {
      name: 'PADI check-ins',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: input.soundEnabled ? 'default' : null,
      enableVibrate: input.hapticsEnabled,
      vibrationPattern: input.hapticsEnabled ? [0, 120, 80, 120] : null,
    });
  } catch {
    // Channel settings may be unavailable before permissions are granted.
  }
}

export async function storageSummary(): Promise<DeviceStorageSummary> {
  let estimated = 0;
  try {
    const keys = await AsyncStorage.getAllKeys();
    const owned = keys.filter((key) => key.startsWith(STORAGE_PREFIX) || CACHE_KEYS.some((prefix) => key.includes(prefix)));
    const pairs = owned.length ? await AsyncStorage.multiGet(owned) : [];
    estimated = pairs.reduce((total, [, value]) => total + (value ? new Blob([value]).size : 0), 0);
  } catch {
    estimated = 0;
  }

  if (!isNativeMobile()) {
    return {
      usageBytes: estimated,
      cacheBytes: 0,
      usageLabel: formatBytes(estimated),
      cacheLabel: '0 B',
      source: 'estimated',
    };
  }

  try {
    const cache = Paths.cache;
    const cacheBytes = cache.exists ? Math.max(0, cache.size ?? 0) : 0;
    return {
      usageBytes: estimated + cacheBytes,
      cacheBytes,
      usageLabel: formatBytes(estimated + cacheBytes),
      cacheLabel: formatBytes(cacheBytes),
      source: 'native-cache',
    };
  } catch {
    return {
      usageBytes: estimated,
      cacheBytes: 0,
      usageLabel: formatBytes(estimated),
      cacheLabel: '0 B',
      source: 'estimated',
    };
  }
}

export async function clearTemporaryCache(): Promise<DeviceStorageSummary> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    await AsyncStorage.multiRemove(keys.filter((key) => CACHE_KEYS.some((prefix) => key.includes(prefix))));
  } catch {
    // Cache entries are optional; continue clearing the native cache.
  }

  if (isNativeMobile()) {
    try {
      const cache = Paths.cache;
      if (cache.exists) {
        for (const entry of cache.list()) {
          try {
            if (entry instanceof File || entry instanceof Directory) entry.delete();
          } catch {
            // Ignore files the operating system has already reclaimed.
          }
        }
      }
    } catch {
      // File-system cache may be unavailable in a preview build.
    }
  }

  return storageSummary();
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
