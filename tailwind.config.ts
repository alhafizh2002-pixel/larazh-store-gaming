import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#101318",
          900: "#0B0E12",
          700: "#161B22",
          600: "#1C232D"
        },
        gold: {
          DEFAULT: "#D9A441",
          light: "#F0C674",
          dark: "#A87B2A"
        },
        neon: {
          blue: "#38BDF8",
          purple: "#A78BFA"
        }
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        sans: ["var(--font-sans)", "sans-serif"]
      },
      keyframes: {
        fadeUp: {
          "0%": {
            opacity: "0",
            transform: "translateY(14px)"
          },
          "100%": {
            opacity: "1",
            transform: "translateY(0)"
          }
        }
      },
      animation: {
        "fade-up": "fadeUp .5s ease both"
      }
    }
  },
  plugins: []
};

export default config;