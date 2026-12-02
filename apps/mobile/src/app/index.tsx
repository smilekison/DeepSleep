
import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { hasCurrentRecordingConsent } from '@/services/recording-consent';
import { useAppTheme } from '@/theme/use-app-theme';
import { ActivityIndicator, SafeAreaView, Text, View } from 'react-native';

export function getInitialRoute(hasConsent: boolean): '/consent' | '/session' {
  return hasConsent ? '/session' : '/consent';
}

export default function IndexRoute() {
  const { colors } = useAppTheme();
  const [destination, setDestination] = useState<'/consent' | '/session' | null>(null);

  useEffect(() => {
    let mounted = true;
    void hasCurrentRecordingConsent()
      .then((granted) => {
        if (mounted) setDestination(getInitialRoute(granted));
      })
      .catch(() => {
        // Fail closed: unreadable or invalid consent must never bypass onboarding.
        if (mounted) setDestination('/consent');
      });
    return () => { mounted = false; };
  }, []);

  if (destination) return <Redirect href={destination} />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <ActivityIndicator color={colors.accent} />
        <Text style={{ color: colors.muted }}>Checking your recording preferences…</Text>
      </View>
    </SafeAreaView>
  );
}
