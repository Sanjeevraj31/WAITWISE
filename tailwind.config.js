/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./frontend/index.html",
    "./frontend/src/**/*.{js,ts,jsx,tsx}",
    "./backend/**/*.{js,ts}",
    "./database/**/*.{js,ts}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0284c7',
          600: '#0369a1',
          700: '#075985',
          800: '#0c4a6e',
          900: '#082f49',
        },
        clinic: {
          emerald: '#059669',
          teal: '#0d9488',
          blue: '#2563eb',
          amber: '#d97706',
          rose: '#e11d48'
        }
      }
    },
  },
  plugins: [],
}

