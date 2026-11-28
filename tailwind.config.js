/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#142638",
        accent: "#d97845",
        paper: "#f6f7f8",
      },
    },
  },
  plugins: [],
};
