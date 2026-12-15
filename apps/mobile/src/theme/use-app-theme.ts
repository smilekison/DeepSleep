import { Platform, useColorScheme } from 'react-native';

// A bedside-lamp palette: ink-indigo night, a single warm lamp accent in dark mode.
const light = {
  background: '#F2F3F8',
  surface: '#FFFFFF',
  text: '#141B34',
  muted: '#565E7A',
  subtle: '#6F7792',
  border: '#DDE0EC',
  accent: '#2F3C7E',
  accentSoft: '#E6E9F6',
  onAccent: '#FFFFFF',
  warning: '#8A5A12',
  danger: '#A3362B',
  input: '#FFFFFF',
};

const dark = {
  background: '#0F1428',
  surface: '#181F3B',
  text: '#EEF0FA',
  muted: '#AEB5D0',
  subtle: '#8F97B6',
  border: '#2B3458',
  accent: '#F2B66D',
  accentSoft: '#2A2F52',
  onAccent: '#1A1305',
  warning: '#F2C46F',
  danger: '#F29B8F',
  input: '#131A33',
};

/** System faces only (no font download). The serif gives headlines and the clock a calm, bookish voice. */
export const fonts = {
  display: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }),
};

export function useAppTheme() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  return { isDark, colors: isDark ? dark : light };
}
