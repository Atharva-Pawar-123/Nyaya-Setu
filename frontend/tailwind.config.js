/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        legal: {
          bg:     '#0a0918',
          surface:'#151325',
          card:   '#1a1935',
          border: '#2d2b52',
          muted:  '#8e8bba',
          text:   '#f3f2ff'
        },
        gold: {
          400: '#d4a843',
          500: '#c09535'
        },
      },
      fontFamily: {
        display: ['ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'gold-gradient': 'linear-gradient(90deg, #d4a843, #f0c060)',
      }
    },
  },
  plugins: [],
}
