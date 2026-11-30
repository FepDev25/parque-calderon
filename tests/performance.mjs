import { chromium } from "playwright-core";
import { createServer } from "vite";
const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
await server.listen();
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    headless: false,
    args: [
      "--enable-gpu",
      "--ignore-gpu-blocklist",
      "--use-gl=angle",
      "--use-angle=gl",
    ],
  });
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
  });
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto(server.resolvedUrls.local[0]);
  await page.locator("#loading").waitFor({ state: "hidden", timeout: 60000 });
  const gpu = await page.locator("#canvas canvas").evaluate((c) => {
    const gl = c.getContext("webgl2"),
      ext = gl.getExtension("WEBGL_debug_renderer_info");
    return ext
      ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER);
  });
  console.log("Chromium", browser.version(), gpu);
  async function measure(name) {
    const result = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const durations = [];
          let previous;
          function tick(now) {
            if (previous !== undefined) durations.push(now - previous);
            previous = now;
            if (durations.length < 260) {
              requestAnimationFrame(tick);
              return;
            }
            const frames = durations.slice(20);
            const fps =
              (1000 * frames.length) / frames.reduce((a, b) => a + b, 0);
            frames.sort((a, b) => a - b);
            resolve({
              fps: Math.round(fps * 10) / 10,
              p95ms: Math.round(frames[Math.floor(frames.length * 0.95)]),
            });
          }
          requestAnimationFrame(tick);
        }),
    );
    console.log(name, JSON.stringify(result));
  }
  async function frameStreetLife() {
    await page.locator('[data-mode="patrimonio"]').click();
    await page.locator('[data-id="bolivar"]').click();
    await page.getByRole("button", { name: "Oficios junto al parque" }).click();
    await page.locator(".close").click();
    await page.waitForTimeout(800);
  }
  // The marker is projected above the central dome. Pick the masonry beneath it.
  const marker = await page.locator("#label").boundingBox();
  await page.mouse.click(
    marker.x + marker.width / 2,
    marker.y + marker.height + 80,
  );
  await page.getByRole("heading", { name: "Catedral Nueva" }).waitFor();
  await page.locator(".close").click();
  await page.waitForTimeout(800);
  await measure("Alta, detalle de la catedral");
  await page.locator("#reset").click();
  await page.waitForTimeout(800);
  await measure("Alta, vista general");
  await page.locator("#rotate").click();
  await measure("Alta, órbita");
  await page.locator("#rotate").click();
  await frameStreetLife();
  await measure("Alta, oficios junto al parque");
  await page.locator('[data-mode="ambiente"]').click();
  await page.selectOption("#weather", "rain");
  await page.locator(".close").click();
  await measure("Alta, lluvia");
  await page.locator('[data-mode="ambiente"]').click();
  await page.selectOption("#weather", "clear");
  await page.selectOption("#quality", "baja");
  await page.locator(".close").click();
  await measure("Baja, oficios junto al parque");
  await page.locator("#reset").click();
  await page.waitForTimeout(800);
  await measure("Baja, vista general");
  await page.locator("#rotate").click();
  await measure("Baja, órbita");
} finally {
  await browser?.close();
  await server.close();
}
