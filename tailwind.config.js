/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        cream: '#FAF7F2',
        ink: '#1F201D',
        sage: '#DCE5D8',
        sand: '#EFE5D8',
        skycard: '#DCE4EC',
        peach: '#F2DDD0',
        rosecard: '#EDD5E2',
        butter: '#F6E6A8',
      },
    },
  },
  plugins: [],
};
