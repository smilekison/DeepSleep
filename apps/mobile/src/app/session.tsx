import { Link } from 'expo-router';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';

export default function SessionScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <Text style={styles.eyebrow}>TONIGHT</Text>
        <Text style={styles.title}>Ready when you are.</Text>
        <Text style={styles.body}>Your session controls, device readiness checks and native recording status will appear here.</Text>
        <View style={styles.card}>
          <Text style={styles.label}>RECORDER STATUS</Text>
          <Text style={styles.status}>Not available yet</Text>
          <Text style={styles.body}>The native iOS and Android capture services are not connected in this milestone. No microphone recording will start from this screen.</Text>
        </View>
        <Link href="/settings" style={styles.link}>Privacy and settings</Link>
        <Link href="/report" style={styles.link}>Example report layout</Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F7F6' },
  content: { padding: 24, paddingTop: 48 },
  eyebrow: { color: '#5A7B6A', fontSize: 11, fontWeight: '700', letterSpacing: 2 },
  title: { color: '#172A22', fontSize: 32, fontWeight: '700', marginTop: 14 },
  body: { color: '#6E7E75', fontSize: 14, lineHeight: 22, marginTop: 10 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 1, borderColor: '#E3EAE5', padding: 22, marginTop: 30 },
  label: { color: '#87958D', fontSize: 10, fontWeight: '700', letterSpacing: 1.6 },
  status: { color: '#8B6D35', fontSize: 22, fontWeight: '700', marginTop: 12 },
  link: { color: '#245A48', fontSize: 14, fontWeight: '700', marginTop: 20 },
});
