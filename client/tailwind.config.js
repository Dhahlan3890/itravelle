/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#fdf8e7',
          100: '#faecb8',
          200: '#f4db87',
          300: '#ecc559',
          400: '#e2ac36',
          500: '#c9901c',
          600: '#a97214',
          700: '#855812',
          800: '#5d3d10',
          900: '#3c2709',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['Fraunces', 'Georgia', 'Cambria', 'Times New Roman', 'Times', 'serif'],
      },
    },
  },
  plugins: [],
}
