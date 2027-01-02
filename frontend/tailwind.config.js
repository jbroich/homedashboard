/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        dashboard: {
          background: 'var(--background)',
          surface: 'var(--surface)',
          primary: 'var(--primary)',
          temperature: 'var(--temperature)',
          humidity: 'var(--humidity)',
          text: 'var(--text)',
          muted: 'var(--muted)',
          border: 'var(--border)',
          soft: 'var(--soft)',
          warning: 'var(--warning)',
          danger: 'var(--danger)',
        },
      },
      borderRadius: {
        card: '22px',
      },
    },
  },
  plugins: [],
};
