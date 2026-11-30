import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { nativeAudioCapture } from './src/platform/audio/nativeAudioCapture';
import type { CaptureSnapshot } from './src/platform/audio/audioCapture';

export default function App(): React.JSX.Element {
  const [capture, setCapture] = useState<CaptureSnapshot>({
    status: 'unavailable',
    sessionId: null,
    startedAtUtc: null,
    lastCommittedAudioAtUtc: null,
    capturedSeconds: 0,
    gapCount: 0,
  });

  useEffect(() => {
    let mounted = true;
    void nativeAudioCapture.getSnapshot().then((snapshot) => {
      if (mounted) setCapture(snapshot);
    });
    const unsubscribe = nativeAudioCapture.addListener(setCapture);
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const beginSession = async (): Promise<void> => {
    try {
      await nativeAudioCapture.start(`session-${Date.now()}`);
    } catch (error) {
      setCapture((current) => ({
        ...current,
        status: 'unavailable',
        reason: error instanceof Error ? error.message : 'Unable to start recording.',
      }));
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.eyebrow}>OVERNIGHT SOUND TRACKING</Text>
        <Text style={styles.title}>Sleep, understood.</Text>
        <Text style={styles.subtitle}>
          Review overnight sound patterns with private, on-device processing.
        </Text>

        <View style={styles.sessionCard}>
          <Text style={styles.cardLabel}>RECORDING STATUS</Text>
          <Text style={styles.status}>{capture.status.toUpperCase()}</Text>
          <Text style={styles.detail}>
            {capture.reason ??
              'Microphone capture will only be available after the disclosure, consent and native recording service are implemented.'}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Start a sleep tracking session"
            disabled={capture.status === 'recording' || capture.status === 'preparing'}
            onPress={() => void beginSession()}
            style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>Start a session</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.privacyCard}>
          <Text style={styles.privacyTitle}>Private by default</Text>
          <Text style={styles.detail}>
            Phase 1 is designed for local-only recording. Audio will not be uploaded to a DeepSleep
            server. A persistent recording indicator, clear stop action and encrypted local storage
            are release requirements.
          </Text>
        </View>

        <Text style={styles.footer}>
          DeepSleep is a wellness tool, not a medical device. It does not diagnose sleep apnoea or
          measure clinical sleep stages.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F5F7F6' },
  container: { flexGrow: 1, padding: 24, justifyContent: 'center' },
  eyebrow: { color: '#55766B', fontSize: 11, fontWeight: '700', letterSpacing: 2 },
  title: { color: '#152A25', fontSize: 34, fontWeight: '700', marginTop: 12 },
  subtitle: { color: '#60716C', fontSize: 16, lineHeight: 24, marginTop: 10 },
  sessionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    marginTop: 32,
    borderWidth: 1,
    borderColor: '#E4EBE7',
  },
  cardLabel: { color: '#71817B', fontSize: 11, fontWeight: '700', letterSpacing: 1.5 },
  status: { color: '#1D3D32', fontSize: 23, fontWeight: '700', marginTop: 14 },
  detail: { color: '#65736E', fontSize: 14, lineHeight: 21, marginTop: 10 },
  primaryButton: {
    backgroundColor: '#1F5947',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 22,
  },
  primaryButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  privacyCard: {
    backgroundColor: '#EAF1ED',
    borderRadius: 20,
    padding: 20,
    marginTop: 16,
  },
  privacyTitle: { color: '#1D4939', fontSize: 17, fontWeight: '700' },
  footer: { color: '#7B8983', fontSize: 12, lineHeight: 18, marginTop: 26 },
});
