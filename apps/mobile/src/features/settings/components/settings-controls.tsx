import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import type { ReactNode } from 'react';
import { useAppTheme } from '@/theme/use-app-theme';

export function SettingsSection({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.helper, { color: colors.muted }]}>{description}</Text>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );
}

export function SettingsToggleRow({ title, description, value, onChange }: {
  title: string;
  description: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.flex}>
        <Text style={[styles.rowTitle, { color: '#2C4438' }]}>{title}</Text>
        <Text style={styles.helper}>{description}</Text>
      </View>
      <Switch accessibilityLabel={title} value={value} onValueChange={onChange}
        trackColor={{ false: '#D9E1DC', true: '#91B6A2' }}
        thumbColor={value ? '#245A48' : '#FFFFFF'} />
    </View>
  );
}

export function SettingsTimeField({ label, value, onChange }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.timeRow}>
      <Text style={[styles.helper, { color: colors.muted }]}>{label} (24-hour)</Text>
      <TextInput accessibilityLabel={label} value={value} onChangeText={onChange}
        keyboardType="numbers-and-punctuation" maxLength={5} placeholder="07:00"
        style={[styles.timeInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.text }]} />
    </View>
  );
}

export function SettingsChoice({ label, selected, onPress }: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
      style={[styles.choice, { borderColor: colors.border }, selected && { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}>
      <Text style={[styles.choiceText, { color: selected ? colors.accent : colors.muted }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: { borderWidth: 1, borderRadius: 18, padding: 17, marginTop: 18 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  sectionContent: { marginTop: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  flex: { flex: 1 },
  rowTitle: { fontSize: 13, fontWeight: '700' },
  helper: { fontSize: 11, lineHeight: 17, marginTop: 4, color: '#84918A' },
  timeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  timeInput: { minWidth: 76, borderWidth: 1, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 7, textAlign: 'center', fontSize: 13 },
  choice: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 8 },
  choiceText: { fontSize: 11, fontWeight: '600' },
});
