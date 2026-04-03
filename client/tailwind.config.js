/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'brand-bg': '#0b0f19',
        border: 'rgba(255, 255, 255, 0.1)',
        'neon-accent': '#00f0ff',
        'neon-glow': 'rgba(0, 240, 255, 0.5)',
        'text-main': '#f0f4f8',
        'text-muted': '#8e9bb0',
        'panel-bg': 'rgba(18, 24, 43, 0.4)',
        'input-bg': 'rgba(255, 255, 255, 0.03)',
      },
      animation: {
        fadeInDown: 'fadeInDown 1s ease forwards',
        slideUpFade: 'slideUpFade 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) forwards',
        fadeIn: 'fadeIn 0.3s',
        shimmer: 'shimmer 3s infinite 2s',
        rotateBg: 'rotateBg 60s infinite linear',
        pulseBg: 'pulseBg 10s infinite alternate cubic-bezier(0.4, 0, 0.2, 1)',
      },
      keyframes: {
        fadeInDown: {
          '0%': { opacity: '0', transform: 'translateY(-30px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideUpFade: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        shimmer: {
          '0%': { left: '-100%' },
          '100%': { left: '200%' },
        },
        rotateBg: {
          '0%': { transform: 'translate(-50%, -50%) rotate(0deg)' },
          '100%': { transform: 'translate(-50%, -50%) rotate(360deg)' },
        },
        pulseBg: {
          '0%': { transform: 'scale(1)', opacity: '0.5' },
          '100%': { transform: 'scale(1.2)', opacity: '0.8' },
        }
      }
    },
  },
  plugins: [],
}
