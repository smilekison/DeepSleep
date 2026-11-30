import { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { grantRecordingConsent } from '@/services/recording-consent';
import { useAppTheme } from '@/theme/use-app-theme';

export default function ConsentScreen() {
  const { colors } = useAppTheme();
  const [accepted, setAccepted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const continueToSession = async () => {
    if (!accepted || saving) return;
    setSaving(true);
    setError(null);
    try {
      await grantRecordingConsent(new Date().toISOString());
      router.replace('/session');
    } catch {
      setError('Your consent choice could not be saved securely. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.eyebrow, { color: colors.accent }]}>DEEPSLEEP · PHASE 1</Text>
        <Text style={[styles.title, { color: colors.text }]}>Your sleep. Your sounds. Your choice.</Text>
        <Text style={[styles.body, { color: colors.muted }]}>DeepSleep analyses overnight sounds during a session you start. It can help identify possible snoring events, but it does not diagnose a medical condition or measure clinical sleep stages.</Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Before continuing</Text>
          <Text style={styles.body}>• Audio may include voices and sounds from people nearby. Only record where you have the right to do so.</Text>
          <Text style={styles.body}>• Phase 1 is designed for on-device processing. It does not upload raw recordings or use them for advertising, research or model training.</Text>
          <Text style={styles.body}>• You control when a session starts and stops. Your phone will separately request microphone permission.</Text>
          <Text style={styles.body}>• Optional recording clips, diagnostics and cloud processing are separate choices, not bundled into this consent.</Text>
        </View>
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: accepted }} onPress={() => setAccepted((value) => !value)} style={styles.choice}>
          <View style={[styles.check, accepted && styles.checked]}>{accepted ? <Text style={styles.tick}>✓</Text> : null}</View>
          <Text style={[styles.choiceText, { color: colors.text }]}>I understand and agree to overnight sound analysis on this device.</Text>
        </Pressable>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <Pressable disabled={!accepted || saving} accessibilityRole="button" onPress={() => void continueToSession()} style={[styles.button, (!accepted || saving) && styles.disabled]}>
          <Text style={styles.buttonText}>{saving ? 'Saving securely…' : 'Continue'}</Text>
        </Pressable>
        <Text style={[styles.note, { color: colors.subtle }]}>This consent is separate from the Terms of Service and operating-system microphone permission. The recording feature is not yet enabled in this development build.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F7F6' },
  content: { padding: 24, paddingTop: 48 },
  eyebrow: { color: '#5A7B6A', fontSize: 11, fontWeight: '700', letterSpacing: 2 },
  title: { color: '#172A22', fontSize: 34, lineHeight: 40, fontWeight: '700', marginTop: 16 },
  body: { color: '#66766E', fontSize: 14, lineHeight: 22, marginTop: 12 },
  card: { backgroundColor: '#FFFFFF', borderColor: '#E3EAE5', borderWidth: 1, borderRadius: 20, padding: 20, marginTop: 28 },
  cardTitle: { color: '#20372B', fontSize: 17, fontWeight: '700', marginBottom: 4 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 24 },
  check: { width: 24, height: 24, borderRadius: 7, borderWidth: 1, borderColor: '#8BA194', alignItems: 'center', justifyContent: 'center' },
  checked: { backgroundColor: '#245A48', borderColor: '#245A48' },
  tick: { color: '#FFFFFF', fontWeight: '700' },
  choiceText: { flex: 1, color: '#385045', fontSize: 13, lineHeight: 20 },
  button: { backgroundColor: '#245A48', alignItems: 'center', padding: 16, borderRadius: 14, marginTop: 24 },
  disabled: { opacity: 0.4 },
  buttonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  error: { color: '#A13E32', fontSize: 12, marginTop: 12 },
  note: { color: '#87958D', fontSize: 11, lineHeight: 17, marginTop: 18 },
});
