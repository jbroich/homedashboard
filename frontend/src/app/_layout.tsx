import '@/global.css';

import { Platform, View, useColorScheme } from 'react-native';
import { vars } from 'nativewind';
import { AppearanceContext, dark, light, Mode } from '@/lib/theme';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';

SplashScreen.preventAutoHideAsync().catch(() => {
  // The splash screen may already be hidden during fast refresh.
});

export default function RootLayout() {
  const system = useColorScheme();
  const [mode, updateMode] = useState<Mode>('system');
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    try {
      const saved = window.localStorage.getItem('dashboard.mode');
      if (saved === 'light' || saved === 'dark') {
        const frame = requestAnimationFrame(() => updateMode(saved));
        return () => cancelAnimationFrame(frame);
      }
    } catch {
      /* Storage can be disabled. */
    }
  }, []);
  function setMode(next: Mode) {
    updateMode(next);
    if (Platform.OS === 'web') {
      try {
        window.localStorage.setItem('dashboard.mode', next);
      } catch {
        /* Keep the session preference. */
      }
    }
  }
  const night = (mode === 'system' ? system : mode) === 'dark';
  const palette = night ? dark : light;
  const colors = vars(
    Object.fromEntries(Object.entries(palette).map(([key, value]) => ['--' + key, value])),
  );
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <AppearanceContext.Provider value={{ mode, setMode, palette }}>
      <View style={[{ flex: 1, backgroundColor: palette.background }, colors]}>
        <ThemeProvider value={night ? DarkTheme : DefaultTheme}>
          <StatusBar style={night ? 'light' : 'dark'} />
          <Stack
            screenOptions={{
              contentStyle: { backgroundColor: palette.background },
              headerShown: false,
            }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="rooms/[room]" />
          </Stack>
        </ThemeProvider>
      </View>
    </AppearanceContext.Provider>
  );
}
