import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { AuthProvider } from '@/contexts/AuthContext';
import { ScanResultsProvider } from '@/contexts/ScanResultsContext';
import { DataCacheProvider } from '@/contexts/DataCacheContext';
import { ThemeProvider as AppThemeProvider } from '@/contexts/ThemeContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';

export const unstable_settings = {
  initialRouteName: 'login',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppThemeProvider>
          <DataCacheProvider>
            <ScanResultsProvider>
              <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
                <Stack initialRouteName="login">
                  <Stack.Screen name="login" options={{ headerShown: false }} />
                  <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                  <Stack.Screen name="notifications" options={{ headerShown: false }} />
                  <Stack.Screen name="scan-results" options={{ headerShown: false }} />
                  <Stack.Screen name="scan-sessions" options={{ headerShown: false }} />
                  <Stack.Screen name="scan-session-details" options={{ headerShown: false }} />
                  <Stack.Screen name="vehicle-details" options={{ headerShown: false }} />
                  <Stack.Screen name="edit-profile" options={{ headerShown: false }} />
                  <Stack.Screen name="change-password" options={{ headerShown: false }} />
                  <Stack.Screen name="rfid-settings" options={{ headerShown: false }} />
                  <Stack.Screen name="theme-settings" options={{ headerShown: false }} />
                  <Stack.Screen name="help-center" options={{ headerShown: false }} />
                  <Stack.Screen name="terms-privacy" options={{ headerShown: false }} />
                  <Stack.Screen name="work-order-details" options={{ headerShown: false }} />
                  <Stack.Screen name="work-order-complete" options={{ headerShown: false }} />
                  <Stack.Screen name="work-order-edit" options={{ headerShown: false }} />
                </Stack>
                <StatusBar style="auto" />
              </ThemeProvider>
            </ScanResultsProvider>
          </DataCacheProvider>
        </AppThemeProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
