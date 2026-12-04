/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        display: ["Plus Jakarta Sans", "Inter", "system-ui", "sans-serif"],
      },
      colors: {
        navy: {
          950: "#091A2C",
          900: "#0F2942",
          800: "#163A5C",
          700: "#1E4D78",
          100: "#E6EEF5",
          50: "#F2F6FA",
        },
        teal: {
          700: "#0F766E",
          600: "#0D9488",
          500: "#14B8A6",
          100: "#CCFBF1",
          50: "#F0FDFA",
        },
        sage: {
          700: "#15803D",
          600: "#16A34A",
          500: "#22C55E",
          100: "#DCFCE7",
          50: "#F0FDF4",
        },
      },
    },
  },
  plugins: [],
};
