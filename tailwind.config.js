/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Heebo', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        chassis: '#070b10',
        panel: '#111827',
        phosphor: '#22c55e',
        spo2: '#38bdf8',
        goldbrand: '#fbbf24',
      },
    },
  },
  plugins: [],
};
