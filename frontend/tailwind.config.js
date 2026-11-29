// Defines the shared Apni Baat colors and font stack.
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        case: {
          ink: '#2f241e',
          muted: '#6e625a',
          paper: '#fffdfa',
          canvas: '#f7f3ed',
          line: '#e7ddd2',
          coral: '#b4442e',
          'coral-hover': '#983a28',
          sage: '#64865a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Devanagari', 'Segoe UI', 'Roboto', 'Nirmala UI', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
