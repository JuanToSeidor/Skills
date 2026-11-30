/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        seidor: {
          main: "var(--color-seidor-main)",
          hard: "var(--color-seidor-hard)",
          light: "var(--color-seidor-light)",
          "main-text": "var(--color-seidor-main-text)",
        },
        neutral: {
          100: "var(--color-neutral-100)",
          400: "var(--color-neutral-400)",
          500: "var(--color-neutral-500)",
          800: "var(--color-neutral-800)",
          900: "var(--color-neutral-900)",
          body: "var(--color-neutral-body)",
        },
        info: {
          100: "var(--color-info-100)",
          main: "var(--color-info-main)",
          hard: "var(--color-info-hard)",
          light: "var(--color-info-light)",
        },
        success: {
          main: "var(--color-success-main)",
          hard: "var(--color-success-hard)",
          light: "var(--color-success-light)",
        },
        danger: {
          main: "var(--color-danger-main)",
          hard: "var(--color-danger-hard)",
          light: "var(--color-danger-light)",
        },
        warning: {
          main: "var(--color-warning-main)",
          hard: "var(--color-warning-hard)",
          light: "var(--color-warning-light)",
        },
        indido: {
          main: "var(--color-indido-main)",
          hard: "var(--color-indido-hard)",
          light: "var(--color-indido-light)",
        },
        sakura: {
          main: "var(--color-sakura-main)",
          hard: "var(--color-sakura-hard)",
          light: "var(--color-sakura-light)",
        },
        container: "var(--color-container)",
        full: "var(--color-full)",
      }
    },
  },
  plugins: [],
}

