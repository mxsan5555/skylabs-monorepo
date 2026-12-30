const { createGlobPatternsForDependencies } = require('@nx/angular/tailwind');
const { join } = require('path');

/** Material 3 role -> generated theme token, so utilities follow light/dark/contrast switching. */
const role = (name) => `var(--md-sys-color-${name})`;
const roles = [
  'primary',
  'on-primary',
  'primary-container',
  'on-primary-container',
  'secondary',
  'on-secondary',
  'secondary-container',
  'on-secondary-container',
  'tertiary',
  'tertiary-container',
  'on-tertiary-container',
  'error',
  'on-error',
  'error-container',
  'on-error-container',
  'success',
  'on-success',
  'success-container',
  'on-success-container',
  'warning',
  'on-warning',
  'warning-container',
  'on-warning-container',
  'surface',
  'on-surface',
  'surface-variant',
  'on-surface-variant',
  'surface-container-lowest',
  'surface-container-low',
  'surface-container',
  'surface-container-high',
  'surface-container-highest',
  'outline',
  'outline-variant',
  'inverse-surface',
  'inverse-on-surface',
  'scrim',
];

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    join(__dirname, 'src/**/!(*.stories|*.spec).{ts,html}'),
    ...createGlobPatternsForDependencies(__dirname),
  ],
  theme: {
    extend: {
      colors: Object.fromEntries(roles.map((name) => [name, role(name)])),
      borderRadius: { card: '12px' },
      spacing: {
        'group-inner': '8px',
        'group-gap': '16px',
        'section-gap': '24px',
        'page-margin': '16px',
        'touch-target': '48px',
      },
      fontFamily: { sans: ['Roboto', 'system-ui', 'sans-serif'] },
      fontSize: {
        body: ['16px', { lineHeight: '24px' }],
        'title-sm': ['15px', { lineHeight: '20px', fontWeight: '500' }],
        'body-sm': ['13px', { lineHeight: '18px' }],
        support: ['12px', { lineHeight: '16px' }],
        'support-md': ['12px', { lineHeight: '16px', fontWeight: '500' }],
        'headline-sm': ['20px', { lineHeight: '26px' }],
        amount: ['24px', { lineHeight: '30px', fontWeight: '500' }],
        'title-lg': ['22px', { lineHeight: '28px', fontWeight: '400' }],
        'title-md': ['16px', { lineHeight: '24px', fontWeight: '500' }],
        'body-lg': ['16px', { lineHeight: '24px' }],
        'body-md': ['14px', { lineHeight: '20px' }],
        'label-lg': ['14px', { lineHeight: '20px', fontWeight: '500' }],
        'label-md': ['12px', { lineHeight: '16px', fontWeight: '500' }],
      },
      screens: { lg: '1024px' },
    },
  },
  plugins: [],
};
