/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#0B101B",
        canvasDeep: "#080B12",
        surface: "#121826",
        surfaceBorder: "#1E293B",
        gold: {
          DEFAULT: "#C5A059",
          bright: "#D4AF37",
        },
        ok: {
          bg: "#14423A",
          border: "#226E5D",
          text: "#6EE7B7",
        },
        err: {
          bg: "#3B1722",
          border: "#7A2E40",
          text: "#FB7185",
          panel: "#24131B",
        },
        ink: {
          DEFAULT: "#F1F5F9",
          muted: "#94A3B8",
        },
      },
    },
  },
  plugins: [],
};