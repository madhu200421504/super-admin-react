/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],

  theme: {
    extend: {
      colors: {
        primary: "#222fb9",

        // ✅ Override Tailwind default grays with RGB values to avoid oklch()
        gray: {
          50: "rgb(249 250 251)",
          100: "rgb(243 244 246)",
          200: "rgb(229 231 235)",
          300: "rgb(209 213 219)",
          400: "rgb(156 163 175)",
          500: "rgb(107 114 128)",
          600: "rgb(75 85 99)",
          700: "rgb(55 65 81)",
          800: "rgb(31 41 55)",
          900: "rgb(17 24 39)",
        },
      },
      screens: {
        xs: "475px",
      },
    },
  },

  safelist: [],

  plugins: [require("tailwind-scrollbar")],

  // ✅ Turn off OKLCH / modern color output for export tools compatibility
  experimental: {
    // make sure this is FALSE
    optimizeUniversalDefaults: false,
  },

  // ✅ (Optional but recommended)
  corePlugins: {
    preflight: true,
  },
};
