import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { KYIV_OBLAST_UID } from '@/constants/api';
import { registerPushToken } from './api';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestPermissionsAndRegister(): Promise<string | null> {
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

  if (finalStatus !== 'granted') return null;

  try {
    const tokenData = await Notifications.getExpoPushTokenAsync();
    const token = tokenData.data;

    const platform = Platform.OS === 'ios' ? 'ios' : 'android';
    await registerPushToken(token, KYIV_OBLAST_UID, platform);

    return token;
  } catch (e) {
    console.warn('Push token registration failed:', e);
    return null;
  }
}
