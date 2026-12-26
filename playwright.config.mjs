import { defineConfig } from '@playwright/test';

// Testa o app compilado (`npm run build` antes). NAVEGADOR aponta outro executável, como o Brave.
export default defineConfig({
  testDir: 'uso-teste',
  testMatch: '*.spec.mjs',
  fullyParallel: true,
  workers: 4,
  timeout: 60_000,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    viewport: { width: 390, height: 844 },
    ...(process.env.NAVEGADOR
      ? { launchOptions: { executablePath: process.env.NAVEGADOR } }
      : { channel: 'chrome' }),
  },
  webServer: [
    {
      command: 'npx vite preview --port 4173 --strictPort --host localhost',
      url: 'http://localhost:4173',
      reuseExistingServer: false,
    },
    {
      // O mesmo app com um Firebase de mentira, para testar com conta conectada.
      command: 'npx vite build --config uso-teste/nuvem-falsa/vite.config.mjs --configLoader native && npx vite preview --config uso-teste/nuvem-falsa/vite.config.mjs --configLoader native',
      url: 'http://localhost:4174',
      reuseExistingServer: false,
    },
  ],
});
