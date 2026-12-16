/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./*.html",
    "./*/*.html",
    "./*.js",
    "!./node_modules/**",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
  // Only apply hover styles on devices with a real pointer, so iPad/iPhone taps open links on the first tap
  future: {
    hoverOnlyWhenSupported: true,
  },
};
