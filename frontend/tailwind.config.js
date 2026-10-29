/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Core Paper and Vermilion palette (Section 7)
        paper: "#F4F1EA",
        "paper-card": "#FBF9F4",
        "paper-line": "#DDD8CC",
        ink: "#0E0E0C",
        "ink-mut": "#6B6A64",
        vermilion: "#FF5A1F",
        cobalt: "#2B3BFF",
        
        // Cockpit Dark Theme palette
        "cockpit-bg": "#0E0E0C",
        "cockpit-card": "#17171A",
        "cockpit-line": "#2A2A2E",
        "cockpit-text": "#F4F1EA",
        "cockpit-mut": "#A7A59D",
        
        // Status colors (Strictly state-only, never brand)
        status: {
          approved: "#2FBF71",
          referred: "#F2B134",
          declined: "#E5484D",
          info: "#4C8DFF",
        },
        
        // Backwards compatibility mappings
        obsidian: "#0E0E0C",
        surface: "#17171A",
        "surface-elevated": "#222227",
        "border-subtle": "#2A2A2E",
        "border-hover": "#3E3E44",
        "warm-bone": "#F4F1EA",
        "emerald-clean": "#2FBF71",
        "amber-warm": "#F2B134",
        "crimson-warn": "#E5484D",
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      fontSize: {
        'display-hero': ['clamp(40px, 7vw, 84px)', { lineHeight: '1.05', letterSpacing: '-0.03em' }],
        'display-section': ['clamp(28px, 4vw, 42px)', { lineHeight: '1.1', letterSpacing: '-0.02em' }],
      }
    },
  },
  plugins: [],
}
