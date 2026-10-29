/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: "#0B0B0C",
        surface: "#131316",
        "surface-elevated": "#1C1C21",
        "border-subtle": "#222226",
        "border-hover": "#383840",
        "warm-bone": "#F5F2EB",
        "warm-muted": "#918D86",
        "amber-warm": "#D97736",
        "amber-glow": "#E89552",
        "emerald-clean": "#2B825B",
        "crimson-warn": "#B83E3E"
      },
      fontFamily: {
        sans: ["Plus Jakarta Sans", "Inter", "system-ui", "-apple-system", "sans-serif"],
        mono: ["JetBrains Mono", "Geist Mono", "monospace"]
      }
    },
  },
  plugins: [],
}
