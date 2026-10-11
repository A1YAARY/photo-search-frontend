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
        heading: ['Inter', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        serif: ['Instrument Serif', 'Georgia', 'serif'],
      },
      colors: {
        // Every colour comes from a CSS variable (see index.css) so the light/dark toggle
        // only has to flip the variables. `<alpha-value>` keeps opacity modifiers working.
        surface: {
          DEFAULT: 'rgb(var(--surface) / <alpha-value>)',
          container: 'rgb(var(--surface-container) / <alpha-value>)',
          high: 'rgb(var(--surface-high) / <alpha-value>)',
          highest: 'rgb(var(--surface-highest) / <alpha-value>)',
        },
        fg: {
          DEFAULT: 'rgb(var(--fg) / <alpha-value>)',
          muted: 'rgb(var(--fg-muted) / <alpha-value>)',
          subtle: 'rgb(var(--fg-subtle) / <alpha-value>)',
          faint: 'rgb(var(--fg-faint) / <alpha-value>)',
        },
        line: 'rgb(var(--line) / <alpha-value>)',
        brand: {
          primary: 'rgb(var(--brand-primary) / <alpha-value>)',
          secondary: 'rgb(var(--brand-secondary) / <alpha-value>)',
          tertiary: 'rgb(var(--brand-tertiary) / <alpha-value>)',
          onContainer: 'rgb(var(--on-gradient) / <alpha-value>)',
          error: 'rgb(var(--brand-error) / <alpha-value>)',
          success: 'rgb(var(--brand-success) / <alpha-value>)',
        },
        background: 'rgb(var(--surface) / <alpha-value>)',
        foreground: 'rgb(var(--fg) / <alpha-value>)',
        card: { DEFAULT: 'rgb(var(--surface-container) / <alpha-value>)', foreground: 'rgb(var(--fg) / <alpha-value>)' },
        popover: { DEFAULT: 'rgb(var(--surface-high) / <alpha-value>)', foreground: 'rgb(var(--fg) / <alpha-value>)' },
        primary: { DEFAULT: 'rgb(var(--brand-primary) / <alpha-value>)', foreground: 'rgb(var(--on-gradient) / <alpha-value>)' },
        secondary: { DEFAULT: 'rgb(var(--brand-secondary) / <alpha-value>)', foreground: 'rgb(var(--on-gradient) / <alpha-value>)' },
        muted: { DEFAULT: 'rgb(var(--surface-highest) / <alpha-value>)', foreground: 'rgb(var(--fg-muted) / <alpha-value>)' },
        accent: { DEFAULT: 'rgb(var(--surface-highest) / <alpha-value>)', foreground: 'rgb(var(--fg) / <alpha-value>)' },
        destructive: { DEFAULT: 'rgb(var(--brand-error) / <alpha-value>)', foreground: '#1a0010' },
        border: 'transparent',
        input: 'rgb(var(--surface-highest) / <alpha-value>)',
        ring: 'rgb(var(--brand-primary) / <alpha-value>)',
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
        indeterminate: { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(300%)' } },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        shimmer: 'shimmer 2.4s linear infinite',
        'fade-up': 'fade-up 0.6s ease-out both',
        indeterminate: 'indeterminate 1.3s ease-in-out infinite',
      },
    }
  },
  plugins: [require("tailwindcss-animate")],
};
