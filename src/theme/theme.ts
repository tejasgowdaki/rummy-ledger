import { TextStyle } from 'react-native';

export const colors = {
  bg: '#F7F5F1',
  surface: '#FFFFFF',
  border: '#D4D0C8',
  text: '#1A1A1A',
  muted: '#6B6560',
  accent: '#1F5C4A',
  accentSoft: '#E3F0EB',
  danger: '#B42318',
  show: '#C8E6C9',
  drop: '#FFF9C4',
  midDrop: '#FFE0B2',
  book: '#FFCDD2',
  normal: '#FFFFFF',
  eliminated: '#9E9E9E',
  header: '#E8E4DC',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

export const typography: Record<string, TextStyle> = {
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  body: {
    fontSize: 15,
    color: colors.text,
  },
  caption: {
    fontSize: 13,
    color: colors.muted,
  },
  mono: {
    fontSize: 14,
    fontVariant: ['tabular-nums'],
    color: colors.text,
  },
};
