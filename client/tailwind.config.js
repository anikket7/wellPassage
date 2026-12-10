/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  future: {
    hoverOnlyWhenSupported: true,
  },
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#EEF6F5',
          100: '#D3EBE8',
          200: '#A9D6D0',
          300: '#75BCB3',
          400: '#34B8AB',
          500: '#168B80',
          600: '#117970',
          700: '#0F6A62',
          800: '#0B524C',
          900: '#09403C',
          950: '#0B3D36',
        },
        botanical: {
          DEFAULT: '#0B3D36',
          deep: '#072823',
          soft: '#125249',
        },
        signal: {
          50: '#FDF5EC',
          100: '#F8E3CA',
          600: '#B55B14',
          700: '#9A4D12',
          800: '#7B3C0E',
        },
        pine: {
          50: '#EDF7F1',
          100: '#D4EDDF',
          600: '#157347',
          700: '#115D3A',
        },
        surface: {
          DEFAULT: 'var(--color-surface)',
          muted: 'var(--color-surface-muted)',
          elevated: 'var(--color-surface-elevated)',
        },
        ink: {
          DEFAULT: 'var(--color-ink)',
          muted: 'var(--color-ink-muted)',
        },
        line: {
          DEFAULT: 'var(--color-border)',
          strong: 'var(--color-border-strong)',
        },
      },
      fontFamily: {
        display: [
          'Bitter',
          'Noto Serif Devanagari',
          'Noto Serif Gurmukhi',
          'Nirmala UI',
          'Georgia',
          'serif',
        ],
        sans: [
          'IBM Plex Sans',
          'Noto Sans Devanagari',
          'Noto Sans Gurmukhi',
          'Nirmala UI',
          'Raavi',
          'sans-serif',
        ],
        mono: ['IBM Plex Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(20, 25, 24, 0.04)',
        elevated: '0 12px 28px -6px rgba(20, 25, 24, 0.14), 0 4px 10px -4px rgba(20, 25, 24, 0.08)',
      },
      transitionTimingFunction: {
        'out-expo': 'var(--ease-out)',
        'in-out-expo': 'var(--ease-in-out)',
        drawer: 'var(--ease-drawer)',
      },
    },
  },
  plugins: [],
};
