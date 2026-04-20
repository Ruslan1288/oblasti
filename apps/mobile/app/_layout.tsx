import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { requestPermissionsAndRegister } from '@/lib/notifications';
import { useAppStore } from '@/lib/store';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 10_000,
    },
  },
});

export default function RootLayout() {
  const setFcmToken = useAppStore((s) => s.setFcmToken);
  const watchedOblasts = useAppStore((s) => s.prefs.watchedOblasts);

  useEffect(() => {
    SplashScreen.hideAsync();
    requestPermissionsAndRegister(watchedOblasts).then(({ token, error }) => {
      if (token) setFcmToken(token);
      if (error) console.error('[Push] Registration failed on startup:', error);
    });
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="light" backgroundColor="#000000" />
        <Stack screenOptions={{ headerShown: false }} />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
