import path from 'path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Content tests parse every blog post once, which is slow on a cold disk.
  test: { testTimeout: 30000 },
  resolve: { alias: { '@': path.resolve(__dirname) } },
})
