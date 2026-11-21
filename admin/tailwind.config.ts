import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        aeonik: ['Inter', 'system-ui', 'sans-serif'], // Aeonik fallback
      },
      colors: {
        primary: { DEFAULT: '#800E8B', dark: '#5a0963', light: '#a52fa8' },
        secondary: { DEFAULT: '#5424A8', dark: '#3a1878', light: '#7040c8' },
        bg: { DEFAULT: '#0A0A0F', surface: '#12121A', elevated: '#1A1A26', card: '#1E1E2E' },
        text: { primary: '#FFFFFF', secondary: '#A0A0B4', muted: '#6B6B85' },
        accent: '#9B59B6',
        danger: '#E74C3C',
        success: '#27AE60',
        warning: '#F39C12',
        border: '#2A2A3E',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-brand': 'linear-gradient(135deg, #800E8B 0%, #5424A8 100%)',
      },
    },
  },
  plugins: [],
};

export default config;
