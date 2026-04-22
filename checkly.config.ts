import { defineConfig } from 'checkly'

const config = defineConfig({
  projectName: 'Nixtla Website',
  logicalId: 'nixtla-web',
  repoUrl: 'https://github.com/Nixtla/web',
  checks: {
    frequency: 10,
    locations: ['us-east-1', 'eu-central-1'],
    tags: ['nixtla', 'production'],
    runtimeId: '2025.04',
    checkMatch: '**/__checks__/**/*.check.ts',
    playwrightConfig: {
      timeout: 30000,
      use: {
        baseURL: 'https://www.nixtla.io',
        viewport: { width: 1280, height: 720 },
      },
    },
    browserChecks: {
      testMatch: '**/__checks__/**/*.spec.ts',
    },
  },
  cli: {
    runLocation: 'us-east-1',
    reporters: ['list'],
    retries: 0,
  },
})

export default config
