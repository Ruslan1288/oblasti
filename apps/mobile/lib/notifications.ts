import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { registerPushToken } from './api';

async function registerWithRetry(
  token: string,
  platform: 'ios' | 'android',
  watchedOblasts: string[],
  maxAttempts = 3,
): Promise<void> {
  let lastError: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      await registerPushToken(token, platform, watchedOblasts);
      return;
    } catch (e) {
      lastError = e;
      if (attempt < maxAttempts - 1) {
        await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
      }
    }
  }
  throw lastError;
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestPermissionsAndRegister(
  watchedOblasts: string[] = [],
): Promise<{ token: string | null; error: string | null }> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;

  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
        allowCriticalAlerts: true,
      },
    });
    finalStatus = status;
  }

  if (finalStatus !== 'granted') return { token: null, error: null };

  try {
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      (Constants.easConfig as { projectId?: string } | undefined)?.projectId;
    const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
    const token = tokenData.data;

    const platform = Platform.OS === 'ios' ? 'ios' : 'android';
    await registerWithRetry(token, platform, watchedOblasts);

    return { token, error: null };
  } catch (e) {
    console.error('[Push] Token registration failed after retries:', e);
    return { token: null, error: e instanceof Error ? e.message : String(e) };
  }
}
