import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#070B14',
        surface: '#101726',
        elevated: '#0D1524',
        turf: '#00E676',
        gold: '#FFB300',
        crimson: '#FF2E54',
        ink: '#E7EEF8',
        muted: '#8DA0B8',
      },
      boxShadow: {
        glow: '0 0 32px rgba(0, 230, 118, 0.18)',
        card: '0 18px 50px rgba(0, 0, 0, 0.35)',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'Segoe UI', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(0, 230, 118, 0.35)' },
          '50%': { boxShadow: '0 0 0 8px rgba(0, 230, 118, 0)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        pulseGlow: 'pulseGlow 2s infinite',
      },
    },
  },
  plugins: [],
};

export default config;
