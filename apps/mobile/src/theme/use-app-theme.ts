import { useColorScheme } from 'react-native';

const light = {
  background: '#F5F7F6',
  surface: '#FFFFFF',
  text: '#172A22',
  muted: '#6E7E75',
  subtle: '#87958D',
  border: '#E3EAE5',
  accent: '#245A48',
  accentSoft: '#EAF3ED',
  warning: '#936D2E',
  danger: '#A13E32',
  input: '#FFFFFF',
};

const dark = {
  background: '#101A15',
  surface: '#192720',
  text: '#EEF4F0',
  muted: '#B2C0B8',
  subtle: '#8FA197',
  border: '#304238',
  accent: '#8BC5A5',
  accentSoft: '#263D30',
  warning: '#E3BD78',
  danger: '#F09A8E',
  input: '#142119',
};

export function useAppTheme() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  return { isDark, colors: isDark ? dark : light };
}
