/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        case: { ink: '#321509', muted: '#75685e', paper: '#fffdfa', canvas: '#f8f0e8', line: '#e6d9cc', coral: '#f87b58', sage: '#7b9f70' },
      },
      fontFamily: {
        sans: ['Segoe UI', 'Roboto', 'Noto Sans Devanagari', 'Nirmala UI', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
