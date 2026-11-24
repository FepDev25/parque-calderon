import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createServer } from "vite";
const local = process.env.SITE_URL
  ? null
  : await createServer({ server: { host: "127.0.0.1", port: 0 } });
if (local) await local.listen();
const url = process.env.SITE_URL || local.resolvedUrls.local[0];
const native = process.env.BROWSER_GPU === "native";
const browser = await chromium.launch({
  headless: !native,
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: native
    ? ["--enable-gpu", "--use-gl=angle", "--use-angle=gl"]
    : ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 840 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(url);
  await page.locator("#loading").waitFor({ state: "hidden", timeout: 90000 });
  const click = (id) => page.locator(id).click({ force: true }),
    shot = async (name) => {
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      await page.screenshot({
        path: "docs/screenshots/" + name + ".png",
        timeout: 90000,
      });
    };
  await mkdir("docs/screenshots", { recursive: true });
  await shot("hero");
  await click("[data-mode=movilidad]");
  assert.ok(Number(await page.locator("#cars").innerText()) > 0);
  await page.selectOption("#demand", "alta");
  await click("#closure");
  assert.equal(await page.locator("#closure").innerText(), "Reabrir");
  await shot("movilidad");
  await click("#focus-street");
  await shot("benigno-malo");
  await click("#undo");
  assert.equal(await page.locator("#closure").innerText(), "Restringir");
  assert.equal(await page.inputValue("#demand"), "alta");
  await click("#baseline");
  assert.equal(await page.inputValue("#demand"), "normal");
  assert.ok(await page.locator("#undo").isDisabled());
  await click(".close");
  await click("#reset");
  await click("#label");
  assert.equal(await page.locator("#panel h2").innerText(), "Catedral Nueva");
  await click(".close");
  await shot("catedral");
  for (const [id, name] of [
    ["vieja", "Catedral Vieja"],
    ["seminario", "Seminario San Luis"],
    ["municipio", "Palacio Municipal"],
    ["corte", "Corte Provincial de Justicia"],
    ["gobernacion", "Gobernación del Azuay"],
    ["casa", "Casa del Parque"],
    ["parque", "Parque Calderón"],
  ]) {
    await click("[data-mode=patrimonio]");
    await click("[data-id=" + id + "]");
    assert.equal(await page.locator("#panel h2").innerText(), name);
    await click(".close");
    await shot(id);
    const viewport = await page.locator("#canvas").boundingBox();
    await page.mouse.click(
      viewport.x + viewport.width / 2,
      viewport.y + viewport.height / 2,
    );
    assert.equal(await page.locator("#panel h2").innerText(), name);
    await click(".close");
  }
  await click("#reset");
  await page.mouse.move(710, 460);
  await page.mouse.down();
  await page.mouse.move(1030, 460, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(600);
  await shot("reverso");
  await click("#reset");
  await click("#plus");
  await click("#minus");
  await click("#rotate");
  assert.equal(
    await page.locator("#rotate").getAttribute("aria-pressed"),
    "true",
  );
  await click("#reset");
  await click("#speed");
  assert.equal(await page.locator("#speed").innerText(), "2×");
  await click("#play");
  await click("#play");
  await click("[data-mode=ambiente]");
  await page.locator("#scrub").fill("1260");
  await click(".close");
  await shot("noche");
  await click("[data-mode=ambiente]");
  await page.locator("#scrub").fill("630");
  await page.selectOption("#weather", "rain");
  await click(".close");
  await click("#play");
  await shot("lluvia");
  await click("[data-mode=ambiente]");
  await page.selectOption("#weather", "clear");
  await page.selectOption("#quality", "baja");
  await click(".close");
  const ms = await page.evaluate(
    () =>
      new Promise((resolve) => {
        let n = 0;
        const start = performance.now();
        function tick() {
          if (++n >= 25) resolve((performance.now() - start) / 25);
          else requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      }),
  );
  console.log(
    "Chromium",
    browser.version(),
    native
      ? "1360×840, GPU nativa, calidad baja, ms por cuadro"
      : "1360×840, SwiftShader, calidad baja, ms por cuadro",
    ms.toFixed(1),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await click("#reset");
  await shot("movil");
  await click("[data-mode=patrimonio]");
  await click("[data-id=vieja]");
  assert.equal(await page.locator("#panel h2").innerText(), "Catedral Vieja");
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  assert.deepEqual(errors, []);
  console.log("Verificación de navegador completada.");
} finally {
  await browser.close();
  await local?.close();
}
