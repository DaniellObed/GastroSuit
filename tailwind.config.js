/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Brand palette — deep dark con acentos vibrantes
        brand: {
          bg: "#0d0f14",
          surface: "#151820",
          card: "#1a1e2a",
          border: "#252a38",
          muted: "#2d3347",
          accent: "#6366f1",     // Indigo vibrante
          "accent-hover": "#818cf8",
          success: "#22c55e",
          warning: "#f59e0b",
          danger: "#ef4444",
          info: "#06b6d4",
        },
        role: {
          admin: "#a855f7",
          waiter: "#f97316",
          cashier: "#22c55e",
          kitchen: "#ef4444",
        },
        status: {
          pending: "#f59e0b",
          "in-progress": "#06b6d4",
          ready: "#22c55e",
          delivered: "#6366f1",
          paid: "#84cc16",
          cancelled: "#ef4444",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      animation: {
        "fade-in": "fadeIn 0.3s ease-in-out",
        "slide-up": "slideUp 0.3s ease-out",
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { transform: "translateY(10px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
};
