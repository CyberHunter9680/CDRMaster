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
          950: '#0b0f17',
          900: '#111827',
          850: '#161f30',
          800: '#1e293b',
          700: '#334155',
          600: '#475569',
          cyan: '#3b82f6', // Clean cobalt blue instead of neon electric cyan
          neon: '#2563eb',
          accent: '#2563eb',
          danger: '#ef4444',
          success: '#10b981',
          warning: '#f59e0b',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'glow-cyan': '0 2px 8px rgba(37, 99, 235, 0.15)',
        'glow-danger': '0 2px 8px rgba(239, 68, 68, 0.15)',
        'glow-success': '0 2px 8px rgba(16, 185, 129, 0.15)',
      }
    },
  },
  plugins: [],
}
