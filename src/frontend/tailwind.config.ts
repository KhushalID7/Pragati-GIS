import type { Config } from 'tailwindcss'

export default {
  content: ['./src/**/*.{ts,tsx,html}', './index.html'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#f59e0b',
          hover:   '#d97706',
          50:  '#fffbeb',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
        },
        surface: {
          DEFAULT: '#1e293b',
          800: '#1e293b',
          900: '#0f172a',
          950: '#020617',
        },
        score: {
          'very-high': '#16a34a',
          high:        '#84cc16',
          medium:      '#f59e0b',
          low:         '#ef4444',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        'panel': '0 0 0 1px rgba(255,255,255,0.05), 0 4px 24px rgba(0,0,0,0.4)',
        'card':  '0 1px 4px rgba(0,0,0,0.3)',
        'score': '0 0 32px rgba(245,158,11,0.15)',
      },
      backgroundImage: {
        'gradient-panel': 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)',
      },
    },
  },
} satisfies Config
