import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir:'tests',testMatch:'**/*.spec.ts',fullyParallel:false,workers:1,timeout:65000,
  use:{actionTimeout:7000,colorScheme:'light',baseURL:process.env.GARAGE_TEST_URL??'http://127.0.0.1:3207',launchOptions:{executablePath:process.env.GARAGE_CHROMIUM,args:['--no-sandbox']},trace:'retain-on-failure'},
});
