import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { withdrawRecordingConsent } from '@/services/recording-consent';

const items = [
  ['Recording consent', 'Purpose-specific recording consent is required before every session.'],
  ['Audio retention', 'Event clips are off by default. Retention controls will appear before clip saving is enabled.'],
  ['Diagnostics', 'Optional diagnostics are disabled in the Phase 1 baseline.'],
  ['Delete my data', 'Verified deletion for session metadata, audio segments and derived clips is a release requirement.'],
];

export default function SettingsScreen() {
  return <SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content}>
    <Text style={styles.eyebrow}>YOUR CONTROL</Text><Text style={styles.title}>Privacy & settings</Text>
    <Text style={styles.body}>These settings describe the privacy baseline. Destructive data operations will not appear as active until storage can verify complete deletion.</Text>
    {items.map(([title, description]) => <View key={title} style={styles.card}><Text style={styles.cardTitle}>{title}</Text><Text style={styles.body}>{description}</Text></View>)}
    <Link href="/consent" style={styles.link}>Review recording disclosure</Link>
    <Text style={styles.note}>To withdraw recording consent now, return to the consent flow. A persistent settings action and recording-stop orchestration remain to be completed.</Text>
  </ScrollView></SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F7F6' },
  content: { padding: 24, paddingTop: 48 },
  eyebrow: { color: '#5A7B6A', fontSize: 11, fontWeight: '700', letterSpacing: 2 },
  title: { color: '#172A22', fontSize: 32, fontWeight: '700', marginTop: 14 },
  body: { color: '#6E7E75', fontSize: 13, lineHeight: 21, marginTop: 8 },
  card: { backgroundColor: '#FFFFFF', padding: 18, borderRadius: 18, borderColor: '#E3EAE5', borderWidth: 1, marginTop: 14 },
  cardTitle: { color: '#20372B', fontSize: 15, fontWeight: '700' },
  link: { color: '#245A48', fontSize: 14, fontWeight: '700', marginTop: 20 },
  note: { color: '#87958D', fontSize: 11, lineHeight: 17, marginTop: 14 },
});
