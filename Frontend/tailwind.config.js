/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
    extend: {
      fontFamily: {
        heading: ['Manrope', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
      colors: {
        surface: {
          DEFAULT: '#060e20',
          container: '#0f1930',
          high: '#141f38',
          highest: '#192540',
        },
        brand: {
          primary: '#a3a6ff',
          secondary: '#c180ff',
          tertiary: '#ff6daf',
          onContainer: '#0a0081',
          error: '#ff6e84',
        },
        background: '#060e20',
        foreground: '#e8ebff',
        card: { DEFAULT: '#0f1930', foreground: '#e8ebff' },
        popover: { DEFAULT: '#141f38', foreground: '#e8ebff' },
        primary: { DEFAULT: '#a3a6ff', foreground: '#0a0081' },
        secondary: { DEFAULT: '#c180ff', foreground: '#0a0081' },
        muted: { DEFAULT: '#192540', foreground: '#a7aac9' },
        accent: { DEFAULT: '#192540', foreground: '#e8ebff' },
        destructive: { DEFAULT: '#ff6e84', foreground: '#1a0010' },
        border: 'transparent',
        input: '#192540',
        ring: '#a3a6ff',
      },
      backgroundImage: {
        'gradient-tripartite': 'linear-gradient(135deg, #a3a6ff, #c180ff, #ff6daf)',
      },
      borderRadius: {
        xl: '1.5rem',
        '2xl': '2rem',
      },
      keyframes: {
        'accordion-down': { from: { height: '0' }, to: { height: 'var(--radix-accordion-content-height)' } },
        'accordion-up': { from: { height: 'var(--radix-accordion-content-height)' }, to: { height: '0' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(12px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        shimmer: 'shimmer 2.4s linear infinite',
        'fade-up': 'fade-up 0.6s ease-out both',
      },
    }
  },
  plugins: [require("tailwindcss-animate")],
};
