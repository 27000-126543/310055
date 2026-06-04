/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        primary: {
          50: "#E8F3FF",
          100: "#BEDAFF",
          200: "#94BFFF",
          300: "#6AA3FF",
          400: "#4080FF",
          500: "#165DFF",
          600: "#0E42D2",
          700: "#0A2BA0",
          800: "#061A6E",
          900: "#030D3C",
        },
        warning: {
          50: "#FFF7E8",
          100: "#FFE7B3",
          200: "#FFD580",
          300: "#FFC24D",
          400: "#FFAF1A",
          500: "#FF7D00",
          600: "#CC6400",
          700: "#994B00",
          800: "#663200",
          900: "#331900",
        },
        success: {
          50: "#E8FFEA",
          100: "#B3FFBA",
          200: "#80FF8B",
          300: "#4DFF5C",
          400: "#1AFF2D",
          500: "#00B42A",
          600: "#009020",
          700: "#006C18",
          800: "#004810",
          900: "#002408",
        },
        danger: {
          50: "#FFECE8",
          100: "#FFC9BF",
          200: "#FFA795",
          300: "#FF856C",
          400: "#FF6242",
          500: "#F53F3F",
          600: "#CB2634",
          700: "#A11229",
          800: "#77071F",
          900: "#4D0314",
        },
        neutral: {
          50: "#F7F8FA",
          100: "#F2F3F5",
          200: "#E5E6EB",
          300: "#C9CDD4",
          400: "#86909C",
          500: "#4E5969",
          600: "#272E3B",
          700: "#1D2129",
          800: "#0F1115",
          900: "#000000",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["Roboto Mono", "monospace"],
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-slow": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.5" },
        },
        "slide-in": {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(0)" },
        },
        "alert-blink": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.3" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.5s ease-out",
        "pulse-slow": "pulse-slow 2s ease-in-out infinite",
        "slide-in": "slide-in 0.3s ease-out",
        "alert-blink": "alert-blink 1s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
