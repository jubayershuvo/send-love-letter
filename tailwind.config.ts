import type { Config } from "tailwindcss";
import colors from "tailwindcss/colors";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./data/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // The original build maps the whole "pink" scale onto Tailwind's rose palette.
        pink: colors.rose,
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        cinzel: ["Cinzel", "serif"],
        handwriting: ['"Dancing Script"', "Caveat", "cursive"],
        hangyaboly: ["Hangyaboly", "cursive", "sans-serif"],
        nunito: ['"Nunito Sans"', "sans-serif"],
        patrick: ['"Patrick Hand"', "cursive", "sans-serif"],
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
      },
      animation: {
        float: "float 3s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
