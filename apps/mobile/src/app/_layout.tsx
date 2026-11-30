import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAppTheme } from '@/theme/use-app-theme';
import { RecordingProvider } from '@/features/sessions/recording-provider';

export default function RootLayout() {
  const { isDark, colors } = useAppTheme();

  return (
    <RecordingProvider>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="consent" />
        <Stack.Screen name="session" />
        <Stack.Screen name="report" />
        <Stack.Screen name="history" />
        <Stack.Screen name="settings" />
      </Stack>
    </RecordingProvider>
  );
}
