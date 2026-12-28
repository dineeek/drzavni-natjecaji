import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  workers: 4,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    trace: 'retain-on-failure'
  },
  projects: [
    {
      name: 'e2e',
      testIgnore: 'live.spec.ts',
      outputDir: 'test-results/e2e'
    },
    {
      name: 'live',
      testMatch: 'live.spec.ts',
      outputDir: 'test-results/live'
    }
  ]
});
