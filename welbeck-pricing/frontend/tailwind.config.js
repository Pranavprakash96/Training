/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#1a2e4a',
          light: '#243a5e',
          dark: '#0f1d2e',
        },
        gold: {
          DEFAULT: '#c9a84c',
          light: '#e0c068',
          dark: '#a8892f',
        },
      },
    },
  },
  plugins: [],
};
