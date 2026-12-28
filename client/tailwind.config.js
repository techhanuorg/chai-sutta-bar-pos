/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F5F7FA',
        border: '#E3E6ED',
        navy: '#141824',
        slate: {
          750: '#252B3B',
        },
        chai: {
          50: '#FDF8F3',
          100: '#F9EDE0',
          500: '#C26D2D',
          600: '#A5571E',
          700: '#854316',
        },
        lavender: {
          50: '#F4F3FF',
          100: '#EBE9FE',
          500: '#6E56CF',
          600: '#5B42C1',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
