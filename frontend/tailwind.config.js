/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#040d1a',
          900: '#08182e',
          800: '#0d2645',
          700: '#133761'
        },
        ocean: {
          500: '#0284c7',
          400: '#38bdf8'
        },
        beacon: {
          gold: '#fbbf24',
          amber: '#f59e0b'
        }
      },
      animation: {
        'pulse-slow': 'pulse 3.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fog-drift': 'fogDrift 16s linear infinite'
      },
      keyframes: {
        fogDrift: {
          '0%': { transform: 'translateX(-8%)' },
          '50%': { transform: 'translateX(8%)' },
          '100%': { transform: 'translateX(-8%)' }
        }
      }
    }
  },
  plugins: []
};
