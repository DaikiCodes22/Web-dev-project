/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#F2F5FA', ink: '#0F1B33', mut: '#5B6780', line: '#E1E7F0', row: '#F7F9FC',
        navy: '#1B3A8F', side: '#0E1F4D', amber: '#F5A01F',
        ok: { DEFAULT: '#0F7A43', bg: '#E2F4E9' },
        warn: { DEFAULT: '#8A5A00', bg: '#FFF1CC' },
        bad: { DEFAULT: '#B42323', bg: '#FDE6E6' },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        cond: ['"IBM Plex Sans Condensed"', '"IBM Plex Sans"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
