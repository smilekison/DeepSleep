import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

export default function ReportScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>MORNING SUMMARY · PREVIEW</Text>
        <Text style={styles.title}>Your night, clearly explained.</Text>
        <Text style={styles.body}>This is the intended report structure. Values remain empty until real capture and event data are available.</Text>
        <View style={styles.grid}>
          <Metric label="Recording time" value="—" />
          <Metric label="Captured audio" value="—" />
          <Metric label="Capture gaps" value="—" />
          <Metric label="Snoring candidates" value="—" />
        </View>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Sound timeline</Text>
          <Text style={styles.body}>Event timestamps, confidence, review state and optional clips will be listed here. Recording time will never be labelled as total sleep time.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <View style={styles.metric}><Text style={styles.metricLabel}>{label}</Text><Text style={styles.metricValue}>{value}</Text></View>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F7F6' },
  content: { padding: 24, paddingTop: 48 },
  eyebrow: { color: '#5A7B6A', fontSize: 11, fontWeight: '700', letterSpacing: 2 },
  title: { color: '#172A22', fontSize: 31, fontWeight: '700', marginTop: 14 },
  body: { color: '#6E7E75', fontSize: 14, lineHeight: 22, marginTop: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 24 },
  metric: { width: '48%', flexGrow: 1, backgroundColor: '#FFFFFF', padding: 16, borderRadius: 16, borderColor: '#E3EAE5', borderWidth: 1 },
  metricLabel: { color: '#77867E', fontSize: 11 },
  metricValue: { color: '#20372B', fontSize: 25, fontWeight: '700', marginTop: 10 },
  card: { backgroundColor: '#FFFFFF', padding: 20, borderRadius: 18, borderColor: '#E3EAE5', borderWidth: 1, marginTop: 18 },
  cardTitle: { color: '#20372B', fontSize: 17, fontWeight: '700' },
});
