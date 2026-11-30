import AsyncStorage from '@react-native-async-storage/async-storage';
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
import {
  assertRecordingConsent,
  createRecordingConsent,
  type RecordingConsent,
} from './src/domain/privacy/consent';
import { nativeAudioCapture } from './src/platform/audio/nativeAudioCapture';
import type { CaptureSnapshot } from './src/platform/audio/audioCapture';

const CONSENT_STORAGE_KEY = 'deepsleep.recording-consent.v1';

export default function App(): React.JSX.Element {
  const [capture, setCapture] = useState<CaptureSnapshot>({
    status: 'unavailable',
    sessionId: null,
    startedAtUtc: null,
    lastCommittedAudioAtUtc: null,
    capturedSeconds: 0,
    gapCount: 0,
  });
  const [consent, setConsent] = useState<RecordingConsent | null>(null);
  const [consentLoaded, setConsentLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem(CONSENT_STORAGE_KEY)
      .then((stored) => {
        if (!mounted || !stored) return;
        const parsed = JSON.parse(stored) as RecordingConsent;
        assertRecordingConsent(parsed);
        setConsent(parsed);
      })
      .catch(() => {
        if (mounted) setConsent(null);
      })
      .finally(() => {
        if (mounted) setConsentLoaded(true);
      });

    void nativeAudioCapture.getSnapshot().then((snapshot) => {
      if (mounted) setCapture(snapshot);
    });
    const unsubscribe = nativeAudioCapture.addListener(setCapture);
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const grantRecordingConsent = async (): Promise<void> => {
    const record = createRecordingConsent(true, new Date().toISOString());
    await AsyncStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
    setConsent(record);
  };

  const withdrawRecordingConsent = async (): Promise<void> => {
    if (capture.status === 'recording' || capture.status === 'paused') {
      await nativeAudioCapture.stop().catch(() => undefined);
    }
    const withdrawn = createRecordingConsent(false, new Date().toISOString());
    await AsyncStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(withdrawn));
    setConsent(null);
  };

  const beginSession = async (): Promise<void> => {
    try {
      if (!consent) throw new Error('Review and accept the recording disclosure first.');
      assertRecordingConsent(consent);
      await nativeAudioCapture.start(`session-${Date.now()}`, consent);
    } catch (error) {
      setCapture((current) => ({
        ...current,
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

        {!consentLoaded ? (
          <View style={styles.sessionCard}>
            <Text style={styles.detail}>Loading your privacy choices…</Text>
          </View>
        ) : consent ? (
          <View style={styles.sessionCard}>
            <Text style={styles.cardLabel}>RECORDING STATUS</Text>
            <Text style={styles.status}>{capture.status.toUpperCase()}</Text>
            <Text style={styles.detail}>
              {capture.reason ??
                'Your recording disclosure has been accepted. Microphone permission is still requested by the operating system when recording is implemented.'}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Start a sleep tracking session"
              disabled={capture.status === 'unavailable' || capture.status === 'recording' || capture.status === 'preparing'}
              onPress={() => void beginSession()}
              style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>{capture.status === 'unavailable' ? 'Recorder not installed yet' : 'Start a session'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => void withdrawRecordingConsent()}
              style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Withdraw recording consent</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.sessionCard}>
            <Text style={styles.cardLabel}>BEFORE YOU RECORD</Text>
            <Text style={styles.sectionTitle}>Your microphone. Your choice.</Text>
            <Text style={styles.detail}>
              DeepSleep uses your microphone during a session to analyse overnight sounds and
              identify possible snoring events. Audio may also capture people or sounds nearby,
              so only record where you have the right to do so.
            </Text>
            <Text style={styles.detail}>
              Phase 1 is designed to process audio on this device. DeepSleep does not upload raw
              recordings, use them for advertising, train models with them, or share them for
              research. You can stop recording and withdraw this choice. Your phone may separately
              ask for microphone permission.
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="I agree to overnight sound analysis"
              onPress={() => void grantRecordingConsent()}
              style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>I agree and continue</Text>
            </TouchableOpacity>
            <Text style={styles.finePrint}>
              This choice is specific to overnight sound analysis. It is not acceptance of the
              Terms of Service or permission for optional analytics or research.
            </Text>
          </View>
        )}

        <View style={styles.privacyCard}>
          <Text style={styles.privacyTitle}>Private by default</Text>
          <Text style={styles.detail}>
            Encrypted local audio storage, a persistent recording indicator, a clear stop action
            and verified deletion are mandatory release requirements. Native capture is not yet
            available in this development build.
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
  sectionTitle: { color: '#1D3D32', fontSize: 22, fontWeight: '700', marginTop: 12 },
  detail: { color: '#65736E', fontSize: 14, lineHeight: 21, marginTop: 10 },
  primaryButton: {
    backgroundColor: '#1F5947',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 22,
  },
  primaryButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  secondaryButton: { alignItems: 'center', paddingVertical: 14, marginTop: 8 },
  secondaryButtonText: { color: '#52675E', fontSize: 14, fontWeight: '600' },
  privacyCard: {
    backgroundColor: '#EAF1ED',
    borderRadius: 20,
    padding: 20,
    marginTop: 16,
  },
  privacyTitle: { color: '#1D4939', fontSize: 17, fontWeight: '700' },
  finePrint: { color: '#7B8983', fontSize: 11, lineHeight: 16, marginTop: 14 },
  footer: { color: '#7B8983', fontSize: 12, lineHeight: 18, marginTop: 26 },
});
