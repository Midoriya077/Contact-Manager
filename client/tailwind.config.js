/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "Segoe UI", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      colors: {
        navy: { 950: "#0b1830", 900: "#10213f", 800: "#162b52", 700: "#1f3d73" },
        canvas: "#f4f6f9",
      },
      keyframes: {
        slideIn: { from: { transform: "translateX(100%)" }, to: { transform: "translateX(0)" } },
        fadeIn: { from: { opacity: "0" }, to: { opacity: "1" } },
        float: { "0%, 100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-10px)" } },
        blob: {
          "0%, 100%": { transform: "translate(0, 0) scale(1)" },
          "33%": { transform: "translate(30px, -40px) scale(1.1)" },
          "66%": { transform: "translate(-20px, 20px) scale(0.95)" },
        },
        wave: { "0%, 100%": { transform: "scaleY(0.3)" }, "50%": { transform: "scaleY(1)" } },
        ring: { "0%": { transform: "scale(1)", opacity: "0.6" }, "100%": { transform: "scale(1.7)", opacity: "0" } },
        rise: { from: { opacity: "0", transform: "translateY(14px)" }, to: { opacity: "1", transform: "translateY(0)" } },
      },
      animation: {
        "slide-in": "slideIn .22s ease-out",
        "fade-in": "fadeIn .15s ease-out",
        float: "float 6s ease-in-out infinite",
        blob: "blob 14s ease-in-out infinite",
        wave: "wave 1s ease-in-out infinite",
        ring: "ring 1.6s ease-out infinite",
        rise: "rise .6s ease-out both",
      },
    },
  },
  plugins: [],
};
