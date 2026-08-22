/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        police: {
          950: '#060B13',
          900: '#0B132B',
          850: '#111D3E',
          800: '#1C2541',
          700: '#2A3B66',
          600: '#3A506B',
          cyan: '#00F0FF',
          neon: '#00E5FF',
          accent: '#3B82F6',
          danger: '#EF4444',
          success: '#10B981',
          warning: '#F59E0B',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        'glow-cyan': '0 0 20px rgba(0, 240, 255, 0.25)',
        'glow-danger': '0 0 20px rgba(239, 68, 68, 0.35)',
        'glow-success': '0 0 20px rgba(16, 185, 129, 0.25)',
      }
    },
  },
  plugins: [],
}
