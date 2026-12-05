/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        field: {
          bg: "#F6F5EE",
          card: "#FFFFFF",
          deep: "#12372A",
          green: "#1B6B3A",
          mint: "#E6F4EA",
          amber: "#D97706",
          warm: "#FEF3C7",
        },
      },
      fontFamily: {
        sans: [
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};
