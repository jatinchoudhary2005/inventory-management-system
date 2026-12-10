/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        // Dark navy used for the sidebar
        navy: {
          950: '#070d1f',
          900: '#0b1330',
          800: '#111c40',
          700: '#1a2a58',
          600: '#26397a',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,40,0.04), 0 4px 16px rgba(16,24,40,0.05)',
        pop: '0 12px 32px rgba(16,24,40,0.16)',
      },
    },
  },
  plugins: [],
};
