import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
              priority: 30,
            },
            {
              name: 'katex',
              test: /node_modules[\\/]katex[\\/]/,
              priority: 25,
            },
            {
              name: 'lucide',
              test: /node_modules[\\/]lucide-react[\\/]/,
              priority: 25,
            },
            {
              name: 'firebase-app',
              test: /node_modules[\\/](?:@?firebase)[\\/](app|component|logger|util)[\\/]/,
              priority: 22,
            },
            {
              name: 'firebase-auth',
              test: /node_modules[\\/](?:@?firebase)[\\/]auth/,
              priority: 20,
            },
            {
              name: 'firebase-firestore',
              test: /node_modules[\\/](?:@?firebase)[\\/](firestore|webchannel-wrapper)/,
              priority: 18,
            },
            {
              name: 'firebase',
              test: /node_modules[\\/](?:@?firebase)[\\/]/,
              priority: 15,
            },
          ],
        },
      },
    },
  },
})
