/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#3B6CF6', dark: '#2F57C9', light: '#EAF0FE' },
        danger: '#E5484D',
        success: '#3B7A4B',
        ink: '#1F2733',
        sub: '#6B7280',
        canvas: '#F4F5F7',
        line: '#E5E7EB',
      },
      borderRadius: { card: '8px', field: '6px' },
    },
  },
  plugins: [],
}
