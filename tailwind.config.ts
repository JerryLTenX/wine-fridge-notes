import type { Config } from 'tailwindcss'

export default {
  content: ['./src/**/*.{ts,tsx,js,jsx,mdx}'],
  theme: {
    extend: {
      boxShadow: {
        soft: '0 20px 80px -30px rgba(15, 23, 42, 0.75)',
      },
    },
  },
  plugins: [],
} satisfies Config

