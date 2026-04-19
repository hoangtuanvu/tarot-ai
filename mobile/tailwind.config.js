/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        accent:        '#9D4EDD',
        'accent-dark': '#7B2CBF',
        'bg-base':     '#F5F3FF',
        'text-deep':   '#2D1B4E',
        rose:          '#E54F80',
        'rose-dark':   '#C4386A',
      },
    },
  },
  plugins: [],
};
