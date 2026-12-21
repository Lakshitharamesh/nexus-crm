/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F8F9FB',
        warm: '#FAF9F6',
        navy: {
          50: '#EEF2F8',
          100: '#D8E2F0',
          500: '#3B6699',
          700: '#1E3A5F',
          800: '#162C49',
          900: '#0F1E33',
        },
        lavender: {
          50: '#F5F3FF',
          100: '#EDE9FE',
          500: '#7C6EC4',
          600: '#6759B2',
        },
        tealaccent: {
          50: '#F0FDFA',
          100: '#CCFBF1',
          600: '#0D9488',
          700: '#0F766E',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(15, 30, 51, 0.05), 0 1px 2px -1px rgba(15, 30, 51, 0.04)',
        elevated: '0 10px 25px -5px rgba(15, 30, 51, 0.08), 0 4px 10px -4px rgba(15, 30, 51, 0.04)',
      },
    },
  },
  plugins: [],
};
