import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { alScroll, CONSULTA, DUDA, LARGO, SONRISA, TRATAMIENTOS, TURNO } from "../escena/guion";

const TITULO = "Mejorá tu sonrisa sin sorpresas";
const boton = "Pedir turno de evaluación";

async function sinFallas(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`)).toEqual([]);
}

async function pedirTurno(page: Page) {
  const enviados: string[] = [];
  // Las fotos del sitio se bajan a medida que uno se acerca: no son datos del formulario.
  page.on("request", (pedido) => {
    if (!new URL(pedido.url()).pathname.startsWith("/img/")) enviados.push(pedido.url());
  });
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

  test("la pieza 3D se ve en pantalla", async ({ page, isMobile }) => {
    // Mira lo que ve la persona, no solo que la escena se haya dibujado.
    const contraste = async () => {
      const captura = (await page.screenshot()).toString("base64");
      return page.evaluate(async ({ datos, x, y }) => {
        const imagen = new Image();
        imagen.src = `data:image/png;base64,${datos}`;
        await imagen.decode();
        const lienzo = new OffscreenCanvas(imagen.width, imagen.height);
        const dibujo = lienzo.getContext("2d")!;
        dibujo.drawImage(imagen, 0, 0);
        const { width: ancho, height: alto } = imagen;
        // Donde en la portada solo está la pieza: a la derecha del título, o arriba en el celular.
        const { data } = dibujo.getImageData(ancho * x, alto * y, ancho * 0.2, alto * 0.2);
        const verdes = data.filter((_, i) => i % 4 === 1);
        return Math.max(...verdes) - Math.min(...verdes);
      }, isMobile ? { datos: captura, x: 0.4, y: 0.17 } : { datos: captura, x: 0.64, y: 0.4 });
    };
    await expect.poll(contraste, { timeout: 20_000 }).toBeGreaterThan(40);
  });

  test("el título está desde el inicio y el scroll lleva a cada escena", async ({ page }) => {
    const bajar = (pantallas: number) =>
      page.evaluate(
        (parte) => scrollTo(0, parte * document.querySelector("section")!.offsetHeight),
        alScroll(pantallas) / LARGO,
      );
    const video = (n: number) => page.locator("video").nth(n).evaluate((elemento: HTMLVideoElement) => elemento.paused);
    await expect(page.getByRole("heading", { name: TITULO })).toBeInViewport();
    await expect(page.locator(".portada .palabra").first()).toHaveCSS("opacity", "1");
    await bajar(DUDA.sube[0] - 0.3);
    await expect(page.locator(".frase .palabra").last()).toHaveCSS("opacity", "1");
    await expect(page.locator(".foto")).toBeVisible(); // la sonrisa, al lado
    await expect(page.locator(".cuadro")).toHaveClass(/anda/); // y ahí arranca el video
    await bajar(TRATAMIENTOS.sube[1] + 0.6);
    await expect.poll(() => video(0)).toBe(true);
    const nada = page.locator(".tratamientos").getByText("Nada", { exact: true });
    await expect(nada).toHaveCSS("opacity", "1");
    await expect(nada).toBeInViewport();
    await bajar(CONSULTA.hojas[1][1] + 0.2); // la segunda hoja, con su propio video
    await expect(page.getByRole("heading", { name: "Probamos" })).toBeInViewport();
    await expect.poll(() => video(2)).toBe(false);
    await bajar(TURNO.sube[0] - 0.05); // la hoja escrita, completa
    for (const dato of await page.locator(".escrito dd").all()) {
      await expect(dato).toHaveCSS("opacity", "1");
      await expect(dato).toBeInViewport();
    }
  });

  test("los textos aparecen, se leen y se van con el scroll", async ({ page }) => {
    const palabra = page.locator(".duda .palabra", { hasText: "limar" });
    const opacidadEn = async (lugar: number) => {
      await page.evaluate(
        (parte) => scrollTo(0, parte * document.querySelector("section")!.offsetHeight),
        alScroll(lugar) / LARGO,
      );
      return palabra;
    };
    await expect(await opacidadEn(SONRISA.aparta[1])).toHaveCSS("opacity", "0");
    await expect(await opacidadEn(DUDA.pregunta[0] + 0.9)).toHaveCSS("opacity", "1");
    await expect(await opacidadEn(DUDA.pregunta[1] + 0.2)).toHaveCSS("opacity", "0");
  });

  test("la rueda y las flechas mueven la página de a poco, y paran", async ({ page, isMobile }) => {
    test.skip(isMobile, "en el celular el scroll es el del teléfono");
    const lugar = () => page.evaluate(() => scrollY);
    await page.mouse.move(400, 300);
    await page.mouse.wheel(0, 600);
    await expect.poll(lugar).toBe(600);
    await page.keyboard.press("PageDown");
    await expect.poll(lugar).toBe(1125);
    await page.keyboard.press("Home");
    await expect.poll(lugar).toBe(0);
  });

  test("un enlace corta el scroll que venía andando", async ({ page, isMobile }) => {
    test.skip(isMobile, "en el celular el scroll es el del teléfono");
    await page.mouse.move(400, 300);
    await page.mouse.wheel(0, 3000);
    await page.getByRole("banner").getByRole("link", { name: "Pedir turno" }).click();
    await expect(page.locator(".turno .paso")).toHaveClass(/entra/);
    const lugar = await page.evaluate(() => scrollY);
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => scrollY)).toBe(lugar);
    await page.getByRole("banner").getByRole("link", { name: "Marfil" }).click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  });

  test("«Pedir turno» lleva al formulario y muestra la confirmación", async ({ page }) => {
    // En el celular, la barra no repite el botón mientras se ve el de la portada.
    await page.getByRole("link", { name: "Pedir turno" }).first().click();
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

test.describe("si el 3D falla, queda la versión fija", () => {
  async function quedaFija(page: Page) {
    await expect(page.locator("html")).not.toHaveClass(/animada/, { timeout: 20_000 });
    await expect(page.locator(".fija-portada")).toBeInViewport();
    await expect(page.getByRole("heading", { name: TITULO })).toBeInViewport();
  }

  test("porque no se pudo bajar", async ({ page }) => {
    await page.route("**/*.bin", (ruta) => ruta.abort());
    await page.goto("/");
    await quedaFija(page);
  });

  test("porque el equipo descartó la escena", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/lista/);
    await page.evaluate(() =>
      document.querySelector("canvas")!.getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext(),
    );
    await quedaFija(page);
  });
});

test.describe("con movimiento reducido", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("muestra todo sin animar y el turno anda", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).not.toHaveClass(/animada/);
    for (const texto of [TITULO, "Carillas de porcelana", "Natural no es parejo", "Te lo llevás por escrito"]) {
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
