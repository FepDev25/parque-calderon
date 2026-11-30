import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
import { createServer } from "vite";

const local = process.env.SITE_URL
  ? null
  : await createServer({ server: { host: "127.0.0.1", port: 0 } });
if (local) await local.listen();
const url = process.env.SITE_URL || local.resolvedUrls.local[0];
const screenshots = process.env.SCREENSHOT_DIR || "docs/screenshots/readme";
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
    viewport: { width: 1600, height: 1000 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(url);
  await page.locator("#loading").waitFor({ state: "hidden", timeout: 90000 });
  await page.waitForTimeout(1200);
  await mkdir(screenshots, { recursive: true });

  const click = (selector) => page.locator(selector).click({ force: true });
  const shot = async (name) => {
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    await page.waitForTimeout(700);
    await page.screenshot({
      path: `${screenshots}/${name}.jpg`,
      type: "jpeg",
      quality: 86,
      timeout: 90000,
    });
  };
  const frame = async (id) => {
    await click("[data-mode=patrimonio]");
    await click(`[data-id=${id}]`);
    await click(".close");
    await page.waitForTimeout(1400);
  };

  await shot("hero");
  await frame("nueva");
  await shot("catedral");
  await frame("parque");
  await shot("parque");
  await click("#reset");
  await page.waitForTimeout(1000);

  await click("[data-mode=ambiente]");
  await page.locator("#scrub").fill("1260");
  await click(".close");
  await page.waitForTimeout(900);
  await shot("noche");

  await click("[data-mode=ambiente]");
  await page.locator("#scrub").fill("630");
  await page.selectOption("#weather", "rain");
  await click(".close");
  await page.waitForTimeout(1200);
  await shot("lluvia");

  await click("[data-mode=ambiente]");
  await page.selectOption("#weather", "clear");
  await click(".close");
  await click("[data-mode=movilidad]");
  await page.selectOption("#demand", "alta");
  await page.waitForTimeout(700);
  await shot("movilidad");
  await click(".close");

  await click("[data-mode=ambiente]");
  await page.locator("#scrub").fill("1080");
  await click(".close");
  await click("[data-mode=patrimonio]");
  await click("[data-id=benigno]");
  await page
    .getByRole("button", { name: "Artesanos al atardecer", exact: true })
    .click();
  await click(".close");
  await page.waitForTimeout(1600);
  await shot("benigno");

  await click("#reset");
  await click("[data-mode=ambiente]");
  await page.locator("#scrub").fill("630");
  await click(".close");
  await page.setViewportSize({ width: 390, height: 844 });
  await click("#reset");
  await page.waitForTimeout(900);
  await click("#plus");
  await page.waitForTimeout(900);
  await shot("movil");

  if (errors.length) throw new Error("Errores de consola: " + errors.join(" · "));
  console.log("Capturas del README en", screenshots);
} finally {
  await browser.close();
  if (local) await local.close();
}
