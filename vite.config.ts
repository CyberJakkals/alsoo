import { defineConfig } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import viteTsConfigPaths from 'vite-tsconfig-paths'
import tailwindcss from '@tailwindcss/vite'
import netlify from '@netlify/vite-plugin-tanstack-start'

const storefrontClosed = ['1', 'true', 'yes', 'on'].includes(
  (process.env.STOREFRONT_CLOSED ?? '').trim().toLowerCase(),
)

const config = defineConfig({
  define: {
    // Gives the first render the correct state. A runtime status request then
    // keeps already-built deploys in step with the Netlify environment value.
    __STOREFRONT_CLOSED__: JSON.stringify(storefrontClosed),
  },
  plugins: [
    viteTsConfigPaths({
      projects: ['./tsconfig.json'],
    }),
    tailwindcss(),
    netlify(),
    tanstackStart(),
    viteReact(),
  ],
})

export default config
