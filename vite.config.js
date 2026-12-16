import { defineConfig } from 'vite'

// GoatCounter: cookieless visitor stats (pages, referrers, countries; no IPs stored).
// Dashboard: https://typing-gesekorg.goatcounter.com
export const GOATCOUNTER_ENDPOINT = 'https://typing-gesekorg.goatcounter.com/count'

/** Adds the GoatCounter tag to the production build only, so `npm run dev` never counts visits. */
function goatcounter() {
  return {
    name: 'goatcounter',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'script',
        attrs: { 'data-goatcounter': GOATCOUNTER_ENDPOINT, async: true, src: '//gc.zgo.at/count.js' },
        injectTo: 'body',
      },
    ],
  }
}

export default defineConfig({
  // Relative asset paths, so dist/ works from any S3 bucket/prefix or a plain file server.
  base: './',
  plugins: [goatcounter()],
  test: {
    environment: 'node',
  },
})
