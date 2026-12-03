/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Void-Black + Inverted Contrast + Vermilion Palette (AXIOM.)
        "void-black": "#050505",
        offwhite: "#F0F0F0",
        "surface-dark": "#111111",
        paper: "#F0F0F0",
        "paper-card": "#F5F5F5",
        "paper-line": "#D4D4D8",
        ink: "#050505",
        "ink-mut": "#6B6A64",
        vermilion: "#FF5A1F",
        cobalt: "#2B3BFF",

        // Cockpit Void-Black Theme palette
        "cockpit-bg": "#050505",
        "cockpit-card": "#0D0D10",
        "cockpit-line": "#222226",
        "cockpit-text": "#F0F0F0",
        "cockpit-mut": "#8E8E93",
        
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
        display: ['"Oswald"', '"Syne"', 'Impact', 'sans-serif'],
        editorial: ['"Playfair Display"', 'Georgia', 'serif'],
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
