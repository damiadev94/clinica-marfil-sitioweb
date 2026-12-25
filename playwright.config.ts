import { defineConfig, devices } from "@playwright/test";

const PUERTO = 3210;

export default defineConfig({
  testDir: "pruebas",
  timeout: 60_000,
  expect: { timeout: 20_000 },
  forbidOnly: !!process.env.CI,
  // Sin placa de video, cada cuadro del 3D ocupa todo el procesador: de a una prueba.
  workers: process.env.CI ? 1 : undefined,
  use: {
    baseURL: `http://localhost:${PUERTO}`,
    launchOptions: {
      // Dibuja el 3D sin placa de video.
      args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
      executablePath: process.env.CHROMIUM || undefined,
    },
  },
  projects: [
    { name: "escritorio", use: { ...devices["Desktop Chrome"], viewport: { width: 960, height: 600 } } },
    { name: "celular", use: { ...devices["Pixel 7"], deviceScaleFactor: 1 } },
  ],
  webServer: {
    command: `npm run start -- -p ${PUERTO}`,
    port: PUERTO,
    reuseExistingServer: !process.env.CI,
  },
});
