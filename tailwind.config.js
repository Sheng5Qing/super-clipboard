/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/renderer/**/*.{tsx,ts,html}'],
  theme: {
    extend: {
      colors: {
        nord: {
          bg: '#2E3440', sidebar: '#242933', surface: '#3B4252',
          snow: '#ECEFF4', muted: '#D8DEE9', grey: '#4C566A',
          frost: '#88C0D0', green: '#A3BE8C', amber: '#EBCB8B',
          blue: '#81A1C1', purple: '#B48EAD', red: '#BF616A',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['Fira Code', 'monospace'],
      },
    },
  },
};
