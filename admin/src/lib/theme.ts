// SafeSpace 2026 Design System — Theme Constants
// Colors from: Mardi Gras #800E8B, Blue-Magenta Violet #5424A8

export const colors = {
  primary: {
    DEFAULT: '#800E8B',
    dark: '#5a0963',
    light: '#a52fa8',
  },
  secondary: {
    DEFAULT: '#5424A8',
    dark: '#3a1878',
    light: '#7040c8',
  },
  bg: {
    DEFAULT: '#0A0A0F',
    surface: '#12121A',
    elevated: '#1A1A26',
    card: '#1E1E2E',
  },
  text: {
    primary: '#FFFFFF',
    secondary: '#A0A0B4',
    muted: '#6B6B85',
  },
  accent: '#9B59B6',
  danger: '#E74C3C',
  success: '#27AE60',
  warning: '#F39C12',
  border: '#2A2A3E',
} as const;

export const gradients = {
  brand: 'linear-gradient(135deg, #800E8B 0%, #5424A8 100%)',
  radial: 'radial-gradient(circle at 50% 50%, #800E8B22 0%, transparent 70%)',
} as const;

export type ColorKey = keyof typeof colors;
