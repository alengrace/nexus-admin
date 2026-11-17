/** @type {import('tailwindcss').Config} */
// Tailwind is prefixed with `tw-` and preflight is disabled so it can coexist
// with Bootstrap (grid, reboot, components) and Angular Material (components, theming).
const sys = (token) => `var(--mat-sys-${token})`;

module.exports = {
  prefix: 'tw-',
  darkMode: 'class',
  content: ['./src/**/*.{html,ts}'],
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        // Material 3 system tokens exposed as Tailwind colors -> one source of truth for theming
        primary: sys('primary'),
        'on-primary': sys('on-primary'),
        'primary-container': sys('primary-container'),
        'on-primary-container': sys('on-primary-container'),
        secondary: sys('secondary'),
        'secondary-container': sys('secondary-container'),
        'on-secondary-container': sys('on-secondary-container'),
        tertiary: sys('tertiary'),
        'tertiary-container': sys('tertiary-container'),
        'on-tertiary-container': sys('on-tertiary-container'),
        surface: sys('surface'),
        'surface-container-lowest': sys('surface-container-lowest'),
        'surface-container-low': sys('surface-container-low'),
        'surface-container': sys('surface-container'),
        'surface-container-high': sys('surface-container-high'),
        'surface-container-highest': sys('surface-container-highest'),
        'on-surface': sys('on-surface'),
        'on-surface-variant': sys('on-surface-variant'),
        outline: sys('outline'),
        'outline-variant': sys('outline-variant'),
        error: sys('error'),
        'error-container': sys('error-container'),
        'on-error-container': sys('on-error-container'),
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgb(0 0 0 / 0.04), 0 4px 16px rgb(0 0 0 / 0.06)',
      },
    },
  },
  plugins: [],
};
