import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";
import rtl from "tailwindcss-rtl";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-ibm-plex-arabic)", "sans-serif"]
      },
      colors: {
        brand: {
          50: "#f0fdfa",
          100: "#ccfbf1",
          500: "#14b8a6",
          700: "#0f766e",
          900: "#134e4a"
        }
      }
    }
  },
  plugins: [typography, rtl]
};

export default config;
