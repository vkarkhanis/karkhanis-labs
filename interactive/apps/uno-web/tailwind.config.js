/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // UNO card colors
        uno: {
          red: '#ED1C24',
          yellow: '#FFDE00',
          green: '#00A651',
          blue: '#0072BC',
          black: '#1A1A1A',
        },
        // Game board
        board: {
          felt: '#1B5E20',
          feltLight: '#2E7D32',
          feltDark: '#0D3B0F',
        },
      },
      fontFamily: {
        display: ['"Fredoka One"', 'cursive'],
        body: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 8px rgba(0, 0, 0, 0.3)',
        'card-hover': '0 8px 16px rgba(0, 0, 0, 0.4)',
        'card-glow': '0 0 12px rgba(255, 255, 255, 0.5)',
      },
      animation: {
        'card-deal': 'cardDeal 0.3s ease-out',
        'card-play': 'cardPlay 0.25s ease-in',
        'pulse-glow': 'pulseGlow 2s infinite',
        'bounce-in': 'bounceIn 0.4s cubic-bezier(0.18, 0.89, 0.32, 1.28)',
        'confetti-fall': 'confettiFall linear forwards',
        'confetti-spin': 'confettiSpin linear infinite',
        'card-shake': 'cardShake 0.4s ease-in-out',
      },
      keyframes: {
        cardDeal: {
          '0%': { transform: 'scale(0.5) translateY(-50px)', opacity: '0' },
          '100%': { transform: 'scale(1) translateY(0)', opacity: '1' },
        },
        cardPlay: {
          '0%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.1)' },
          '100%': { transform: 'scale(1) translateY(-100px)', opacity: '0' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 8px rgba(255, 255, 255, 0.3)' },
          '50%': { boxShadow: '0 0 16px rgba(255, 255, 255, 0.6)' },
        },
        bounceIn: {
          '0%': { transform: 'scale(0)', opacity: '0' },
          '60%': { transform: 'scale(1.15)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        confettiFall: {
          '0%': { transform: 'translateY(-10vh) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translateY(110vh) rotate(720deg)', opacity: '0' },
        },
        confettiSpin: {
          '0%': { transform: 'rotateY(0deg)' },
          '100%': { transform: 'rotateY(360deg)' },
        },
        cardShake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%': { transform: 'translateX(-8px)' },
          '40%': { transform: 'translateX(8px)' },
          '60%': { transform: 'translateX(-4px)' },
          '80%': { transform: 'translateX(4px)' },
        },
      },
    },
  },
  plugins: [],
};
