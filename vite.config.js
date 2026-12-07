import { defineConfig } from 'vite'

export default defineConfig({
  // Relative asset paths, so dist/ works from any S3 bucket/prefix or a plain file server.
  base: './',
  test: {
    environment: 'node',
  },
})
