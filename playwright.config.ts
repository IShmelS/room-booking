import { defineConfig, devices } from '@playwright/test'

const url = 'http://localhost:5190'

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  use: { baseURL: url },
  // Locally the installed Edge, so that no browser download is necessary. CI installs Chromium.
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], channel: process.env.CI ? undefined : 'msedge' } }],
  webServer: { command: 'npm run dev -- --port 5190 --strictPort', url },
})
