import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const TITULO = "Mejorá tu sonrisa sin sorpresas";
const boton = "Pedir turno de evaluación";

async function sinFallas(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`)).toEqual([]);
}

async function pedirTurno(page: Page) {
  const enviados: string[] = [];
  page.on("request", (pedido) => enviados.push(pedido.url()));
  await page.getByLabel("Día").selectOption("Jueves");
  await page.getByLabel("Horario").selectOption("Tarde");
  await page.getByRole("button", { name: boton }).click();
  await expect(page.getByRole("status")).toContainText("el jueves a la tarde");
  await expect(page.getByRole("status")).toContainText("no se guardó ningún dato");
  expect(enviados).toEqual([]);
}

test.describe("con animación", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/lista/);
  });

  test("el scroll lleva al título y a los tratamientos", async ({ page }) => {
    const bajar = (pantallas: number) =>
      page.evaluate((n) => scrollTo(0, (n * document.querySelector("section")!.offsetHeight) / 20), pantallas);
    await bajar(3.2);
    await expect(page.locator(".portada")).toHaveClass(/entra/);
    await bajar(8);
    await expect(page.locator(".tratamientos .paso.entra")).toContainText("Blanqueamiento");
  });

  test("«Pedir turno» lleva al formulario y muestra la confirmación", async ({ page }) => {
    await page.getByRole("banner").getByRole("link", { name: "Pedir turno" }).click();
    await expect(page.locator(".turno .paso")).toHaveClass(/entra/);
    await expect(page.locator(".turno .paso")).toHaveCSS("opacity", "1"); // terminó de aparecer
    await sinFallas(page);
    await pedirTurno(page);
  });

  test("con el teclado se llega al formulario", async ({ page }) => {
    await page.getByLabel("Día").focus();
    await expect(page.locator(".turno .paso")).toHaveClass(/entra/);
  });

  test("se puede pasar a la versión fija, y la recuerda", async ({ page }) => {
    await page.getByRole("contentinfo").getByRole("button", { name: "Ver sin animación" }).click();
    await expect(page.locator("html")).not.toHaveClass(/animada/);
    await expect(page.getByRole("heading", { name: TITULO })).toBeInViewport();
    await page.reload();
    await expect(page.locator("html")).not.toHaveClass(/animada/);
  });
});

test.describe("con movimiento reducido", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("muestra todo sin animar y el turno anda", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).not.toHaveClass(/animada/);
    for (const texto of [TITULO, "Carillas de porcelana", "Natural no es parejo", "Decidís"]) {
      await expect(page.getByRole("heading", { name: texto })).toBeVisible();
    }
    await sinFallas(page);
    await pedirTurno(page);
  });

  test("entra en una pantalla de 320 px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});

test.describe("sin JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("se lee completo", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: TITULO })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Probamos" })).toBeVisible();
  });
});
