import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './context/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        gold: '#F5A623',
        sidebar: '#080705',
        'sidebar-text': '#F0EDE6',
        surface: '#FFFFFF',
        bg: '#FAFAF8',
        success: '#27AE60',
        error: '#E74C3C',
        primary: '#0C0C0A',
        muted: 'rgba(12,12,10,0.55)',
        border: 'rgba(0,0,0,0.07)',
      },
      fontFamily: {
        sans: ['Lexend', 'sans-serif'],
      },
      borderRadius: {
        card: '12px',
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.08)',
      },
    },
  },
  plugins: [],
};
export default config;
