import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createServer } from "vite";
const local = process.env.SITE_URL
  ? null
  : await createServer({ server: { host: "127.0.0.1", port: 0 } });
if (local) await local.listen();
const url = process.env.SITE_URL || local.resolvedUrls.local[0];
const screenshots = process.env.SCREENSHOT_DIR || "docs/screenshots";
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
        path: screenshots + "/" + name + ".png",
        timeout: 90000,
      });
    };
  await mkdir(screenshots, { recursive: true });
  await shot("hero");
  await click("[data-mode=patrimonio]");
  await click("[data-id=parque]");
  await page.getByRole("button", { name: "Paseantes", exact: true }).click();
  await click(".close");
  await shot("peatones-parque");
  for (const [id, name, file] of [
    ["parque", "Bancas y lectura", "elenco-bancas"],
    ["parque", "Encuentro en la banca", "elenco-encuentro"],
    ["bolivar", "Bajo los portales", "elenco-portales"],
    ["bolivar", "Oficios junto al parque", "elenco-oficios"],
    ["cordero", "Parada del bus turístico", "bus-parada"],
  ]) {
    await click("[data-mode=patrimonio]");
    await click(`[data-id=${id}]`);
    const scene = page.getByRole("button", { name, exact: true });
    await scene.click();
    assert.equal(await scene.getAttribute("aria-pressed"), "true");
    await click(".close");
    await shot(file);
  }
  await click("[data-mode=patrimonio]");
  await click("[data-id=cordero]");
  const followBus = page.getByRole("button", { name: "Seguir bus turístico", exact: true });
  await followBus.click();
  assert.equal(await followBus.getAttribute("aria-pressed"), "true");
  assert.match(await page.locator("#status").innerText(), /Embarcando · 0 de 6/);
  await followBus.click();
  assert.equal(await followBus.getAttribute("aria-pressed"), "false");
  await click(".close");
  await click("[data-mode=patrimonio]");
  await click("[data-id=parque]");
  const follow = page.getByRole("button", { name: "Seguir recorrido a Flores", exact: true });
  await follow.click();
  assert.equal(await follow.getAttribute("aria-pressed"), "true");
  assert.match(await page.locator("#status").innerText(), /Camino a Plaza de las Flores/);
  await follow.click();
  assert.equal(await follow.getAttribute("aria-pressed"), "false");
  await click(".close");
  await click("[data-mode=patrimonio]");
  await click("[data-id=benigno]");
  const marketView = page.getByRole("button", { name: "Espumillas", exact: true });
  await marketView.click();
  assert.equal(await marketView.getAttribute("aria-pressed"), "true");
  await click(".close");
  const marketCanvas = page.locator("#canvas canvas");
  assert.match(await page.locator("#population").innerText(), /^131 peatones/);
  await click("#play");
  await page.waitForFunction(() => document.querySelector("#status").textContent.includes("Sirviendo"));
  await click("#play");
  await shot("espumillas-sirviendo");
  const pause = await marketCanvas.screenshot();
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
  assert.ok((await marketCanvas.screenshot()).equals(pause));
  await click("#play");
  await page.waitForFunction(() => document.querySelector("#status").textContent.includes("Entregó"));
  await shot("espumillas-entrega");
  await click("#speed");
  await click("#speed");
  await page.waitForFunction(() => document.querySelector("#status").textContent.includes("Tomando el pedido"));
  await page.waitForFunction(() => document.querySelector("#status").textContent.includes("Entregó"));
  await click("#play");
  await click("#speed");
  assert.equal(await page.locator("#speed").innerText(), "1×");
  await click("[data-mode=patrimonio]");
  await click("[data-id=cordero]");
  await followBus.click();
  await click(".close");
  await click("#speed");
  await click("#speed");
  await click("#play");
  await page.waitForFunction(
    () => document.querySelector("#status").textContent.trim() === "Bus turístico · 6 a bordo",
  );
  await shot("bus-en-recorrido");
  await click("#play");
  await click("#speed");
  await click("#reset");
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
  await click("[data-mode=patrimonio]");
  await click("[data-id=benigno]");
  const carsAtSucre = page.getByRole("button", { name: "Cruce con Sucre", exact: true });
  await carsAtSucre.click();
  assert.equal(await carsAtSucre.getAttribute("aria-pressed"), "true");
  await click(".close");
  assert.match(await page.locator("#status").innerText(), /Benigno Malo · (verde|amarillo|rojo) \| Sucre · (verde|amarillo|rojo)/);
  await shot("trafico-cruce-sucre");
  await click("#reset");
  await page.locator("#label").waitFor({ state: "visible" });
  await click("#label");
  assert.equal(await page.locator("#panel h2").innerText(), "Catedral Nueva");
  for (const name of ["Cúpulas", "Costado de Sucre", "Ábside", "Costado de Santa Ana", "Portada", "Conjunto"]) {
    const framing = page.getByRole("button", { name, exact: true });
    await framing.click();
    assert.equal(await framing.getAttribute("aria-pressed"), "true");
  }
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
    ["salon", "Salón del Pueblo"],
    ["flores", "Plaza de las Flores"],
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
    await page
      .locator("#panel h2")
      .waitFor({ state: "visible", timeout: 5000 });
    assert.equal(await page.locator("#panel h2").innerText(), name);
    await click(".close");
  }
  await click("[data-mode=patrimonio]");
  await click("[data-id=flores]");
  const fromSucre = page.getByRole("button", { name: "Desde Sucre", exact: true });
  await fromSucre.click();
  assert.equal(await fromSucre.getAttribute("aria-pressed"), "true");
  const bouquets = page.getByRole("button", { name: "Puesto de ramos", exact: true });
  await bouquets.click();
  assert.equal(await bouquets.getAttribute("aria-pressed"), "true");
  await page.getByRole("button", { name: "Santuario del Carmen de la Asunción", exact: true }).click();
  assert.equal(await page.locator("#panel h2").innerText(), "Santuario del Carmen de la Asunción");
  await shot("carmen-portada");
  const roofView = page.getByRole("button", { name: "Cubierta y convento", exact: true });
  await roofView.click();
  assert.equal(await roofView.getAttribute("aria-pressed"), "true");
  await shot("carmen-cubierta");
  await click(".close");
  await click("[data-mode=patrimonio]");
  await click("[data-id=aguirre]");
  assert.equal(await page.locator("#panel h2").innerText(), "Padre Aguirre");
  await click(".close");
  await shot("padre-aguirre");
  await click("[data-mode=patrimonio]");
  const search = page.getByRole("searchbox", { name: "Buscar en Patrimonio" });
  await page.getByRole("button", { name: "Calles", exact: true }).click();
  assert.equal(await page.locator(".heritage-count").innerText(), "6 lugares");
  await shot("patrimonio-calles");
  await search.fill("canonigos");
  assert.equal(
    await page.locator(".heritage-empty").innerText(),
    "No hay coincidencias.",
  );
  await page.getByRole("button", { name: "Edificios", exact: true }).click();
  const canonigos = page.getByRole("button", {
    name: "Casa de los Canónigos",
    exact: true,
  });
  await canonigos.focus();
  await page.keyboard.press("Enter");
  assert.equal(
    await page.locator("#panel h2").innerText(),
    "Casa de los Canónigos",
  );
  await shot("patrimonio-canonigos");
  await page.getByRole("button", { name: "Volver a Patrimonio" }).click();
  assert.equal(await search.inputValue(), "canonigos");
  assert.ok(
    await canonigos.evaluate((button) => button === document.activeElement),
  );
  await search.fill("");
  await page.getByRole("button", { name: "Calles", exact: true }).click();
  await page
    .getByRole("button", { name: "Simón Bolívar", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Hacia Padre Aguirre", exact: true })
    .click();
  assert.equal(
    await page
      .getByRole("button", { name: "Hacia Padre Aguirre", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  await shot("patrimonio-bolivar");
  await click(".close");
  const view = await page.locator("#canvas").boundingBox();
  await page.mouse.click(view.x + view.width / 2, view.y + view.height / 2);
  assert.equal(await page.locator("#panel h2").innerText(), "Simón Bolívar");
  await page.getByRole("button", { name: "Volver a Patrimonio" }).click();
  await page
    .getByRole("button", { name: "Calle Santa Ana", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Entrada de Padre Aguirre", exact: true })
    .click();
  await shot("patrimonio-santa-ana");
  await page
    .getByRole("button", { name: "Seminario San Luis", exact: true })
    .click();
  assert.equal(
    await page.locator("#panel h2").innerText(),
    "Seminario San Luis",
  );
  await page.keyboard.press("Escape");
  assert.ok(await page.locator("#panel").isHidden());
  await click("[data-mode=patrimonio]");
  await page.getByRole("button", { name: "Todos", exact: true }).click();
  await click(".close");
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
  await page.getByRole("button", { name: "Volver a Patrimonio" }).click();
  await search.fill("glorieta");
  await page
    .getByRole("button", { name: "Glorieta del Parque Calderón" })
    .click();
  assert.equal(
    await page.locator("#panel h2").innerText(),
    "Glorieta del Parque Calderón",
  );
  const mobilePanel = await page.locator("#panel").boundingBox();
  const mobileControls = await page.locator(".camera").boundingBox();
  assert.ok(mobilePanel.x + mobilePanel.width <= mobileControls.x);
  await shot("patrimonio-movil");
  await page.getByRole("button", { name: "Volver a Patrimonio" }).click();
  await search.fill("benigno malo");
  await click("[data-id=benigno]");
  await marketView.click();
  assert.equal(await marketView.getAttribute("aria-pressed"), "true");
  await click(".close");
  await shot("espumillas-movil");
  await click("[data-mode=patrimonio]");
  await search.fill("parque calderón");
  await click("[data-id=parque]");
  const meeting = page.getByRole("button", {
    name: "Encuentro en la banca",
    exact: true,
  });
  await meeting.click();
  assert.equal(await meeting.getAttribute("aria-pressed"), "true");
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await click(".close");
  await shot("elenco-encuentro-movil");
  await page.setViewportSize({ width: 1920, height: 1054 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await page.locator("#loading").waitFor({ state: "hidden", timeout: 90000 });
  await page.getByRole("button", { name: "Pausar simulación" }).click();
  const canvas = page.locator("#canvas canvas");
  for (const id of ["flores", "salon"]) {
    await click("[data-mode=patrimonio]");
    await click("[data-id=" + id + "]");
    await page.waitForTimeout(800);
    await shot(id + "-encuadre");
    await click(".close");
    const before = await canvas.screenshot();
    await page.mouse.move(960, 455);
    await page.mouse.wheel(0, 850);
    await page.waitForTimeout(200);
    assert.ok(
      !(await canvas.screenshot()).equals(before),
      "wheel should change the framing",
    );
    const needle = await page.locator("#needle").getAttribute("transform");
    await page.mouse.down();
    await page.mouse.move(1235, 518, { steps: 12 });
    await page.mouse.up();
    await page.waitForTimeout(220);
    assert.notEqual(
      await page.locator("#needle").getAttribute("transform"),
      needle,
    );
    await shot(id + "-orbita");
    await click("#reset");
    await page.waitForTimeout(800);
  }
  const ordinary = await browser.newPage({
    viewport: { width: 1440, height: 900 }, reducedMotion: "reduce",
  });
  ordinary.on("pageerror", (error) => errors.push(error.message));
  ordinary.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  await ordinary.goto(url);
  await ordinary.locator("#loading").waitFor({ state: "hidden", timeout: 90000 });
  async function focusEveryday(id, name) {
    await ordinary.locator("[data-mode=patrimonio]").click();
    await ordinary.locator(`[data-id=${id}]`).click();
    const button = ordinary.getByRole("button", { name, exact: true });
    await button.click();
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    await ordinary.locator(".close").click();
  }
  async function ordinaryShot(status, name, settle = 0) {
    const play = ordinary.locator("#play");
    if (await play.getAttribute("aria-label") === "Reanudar simulación") await play.click();
    await ordinary.waitForFunction((text) => document.querySelector("#status").textContent.includes(text),
      status, { timeout: 65000 });
    if (settle) await ordinary.waitForTimeout(settle);
    await play.click();
    await ordinary.screenshot({ path: screenshots + "/" + name + ".png", timeout: 90000 });
  }
  await ordinary.locator("#speed").click();
  await ordinary.locator("#speed").click();
  await focusEveryday("bolivar", "Mostrador de paletas");
  await ordinaryShot("Paleta de mora", "cotidiana-heladeria", 420);
  await focusEveryday("bolivar", "Helados rumbo al parque");
  await ordinaryShot("Cruzan Simón Bolívar", "cotidiana-helados-bolivar", 500);
  await focusEveryday("benigno", "Paletas en el cruce");
  await ordinaryShot("Cruzan Benigno Malo", "cotidiana-helados-benigno", 520);
  await focusEveryday("parque", "Paletas en el parque");
  await ordinaryShot("Una pausa en el parque", "cotidiana-paletas-banca", 560);
  await focusEveryday("parque", "Pan de canasta");
  await ordinaryShot("Entrega del pan", "cotidiana-pan-de-canasta", 580);
  await focusEveryday("parque", "Amigos de la mañana");
  await ordinaryShot("Conversación de la mañana", "cotidiana-amigos", 400);
  await focusEveryday("nueva", "Velas y estampitas");
  await ordinaryShot("Entrega de la vela", "cotidiana-velas", 580);
  await focusEveryday("flores", "Agua de pítimas");
  await ordinaryShot("Recibe el vaso", "cotidiana-pitimas", 220);
  for (const [id, label, file] of [
    ["santa-ana", "Entrada de Benigno Malo", "benigno-entrada-santa-ana"],
    ["nueva", "Arco hacia Santa Ana", "benigno-arco"],
    ["benigno", "Lustrabotas del soportal", "benigno-lustrabotas"],
  ]) {
    await focusEveryday(id, label);
    await ordinary.screenshot({ path: screenshots + "/" + file + ".png" });
  }
  await focusEveryday("benigno", "Puestos junto a Santa Ana");
  await ordinaryShot("Entregó la espumilla", "benigno-espumillas", 80);
  await focusEveryday("benigno", "Pan de canasta en San Luis");
  await ordinaryShot("Entrega del pan", "benigno-pan", 580);
  async function setOrdinaryTime(minute) {
    await ordinary.locator("[data-mode=ambiente]").click();
    await ordinary.locator("#scrub").fill(String(minute));
    await ordinary.locator(".close").click();
  }
  async function porticoShot(name) {
    await ordinary.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
    await ordinary.screenshot({ path: `${screenshots}/${name}.png` });
  }
  await setOrdinaryTime(630);
  await ordinary.locator("[data-mode=patrimonio]").click();
  await ordinary.locator("[data-id=benigno]").click();
  await ordinary.locator(".close").click();
  await porticoShot("benigno-cuadra-completa");
  await focusEveryday("benigno", "Lustrabotas del soportal");
  assert.match(await ordinary.locator("#status").innerText(), /Jornada de día/);
  await porticoShot("benigno-betuneros-agrupados");
  await focusEveryday("benigno", "Detalle del lustrado");
  await porticoShot("benigno-detalle-betunero");
  await setOrdinaryTime(1079);
  await focusEveryday("benigno", "Artesanos al atardecer");
  assert.match(await ordinary.locator("#status").innerText(), /Desde las 18:00/);
  const peopleInPortals = async () => Number.parseInt(await ordinary.locator("#population").innerText(), 10);
  const previousPopulation = await peopleInPortals();
  await setOrdinaryTime(1080);
  assert.match(await ordinary.locator("#status").innerText(), /Probando una pulsera/);
  assert.equal(await peopleInPortals(), previousPopulation + 1);
  await porticoShot("benigno-bisuteria-atardecer");
  await ordinary.setViewportSize({ width: 390, height: 844 });
  await ordinary.locator("[data-mode=ambiente]").click();
  await ordinary.locator("#quality").selectOption("baja");
  await ordinary.locator(".close").click();
  await focusEveryday("benigno", "Artesanos al atardecer");
  assert.match(await ordinary.locator("#status").innerText(), /Probando una pulsera/);
  await porticoShot("benigno-bisuteria-movil");
  await setOrdinaryTime(630);
  await focusEveryday("santa-ana", "Entrada de Benigno Malo");
  await ordinary.screenshot({ path: screenshots + "/benigno-santa-ana-movil.png" });
  await focusEveryday("flores", "Agua de pítimas");
  await ordinaryShot("Gira el torno", "cotidiana-pitimas-movil", 500);
  await focusEveryday("parque", "Amigos de la mañana");
  await ordinary.locator("[data-mode=ambiente]").click();
  await ordinary.locator("#scrub").evaluate((input) => {
    input.value = "870";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  assert.match(await ordinary.locator("#status").innerText(), /Encuentro de mañana/);
  await ordinary.locator(".close").click();
  await setOrdinaryTime(630);
  await focusEveryday("santa-ana", "Galería florida");
  await porticoShot("santa-ana-galeria-movil");
  await ordinary.setViewportSize({ width: 1440, height: 900 });
  await ordinary.locator("[data-mode=ambiente]").click();
  await ordinary.locator("#quality").selectOption("alta");
  await ordinary.locator(".close").click();
  for (const [view, file] of [
    ["Entrada de Benigno Malo", "santa-ana-desde-benigno"],
    ["Entrada de Padre Aguirre", "santa-ana-desde-padre-aguirre"],
    ["Galería florida", "santa-ana-galeria-florida"],
    ["Santa Ana y María", "santa-ana-escultura"],
    ["Acceso al mirador", "santa-ana-acceso-mirador"],
  ]) {
    await focusEveryday("santa-ana", view);
    await porticoShot(file);
  }
  const streetCanvas = ordinary.locator("#canvas canvas");
  const beforeStreetZoom = await streetCanvas.screenshot();
  await ordinary.locator("#plus").click();
  assert.ok(!(await streetCanvas.screenshot()).equals(beforeStreetZoom));
  await focusEveryday("santa-ana", "Galería florida");
  await setOrdinaryTime(1170);
  await porticoShot("santa-ana-galeria-noche");
  await ordinary.mouse.move(760, 490);
  const beforeStreetWheel = await streetCanvas.screenshot();
  await ordinary.mouse.wheel(0, -160);
  assert.ok(!(await streetCanvas.screenshot()).equals(beforeStreetWheel));
  const headingBeforeOrbit = await ordinary.locator("#needle").getAttribute("transform");
  await ordinary.mouse.down();
  await ordinary.mouse.move(894, 522, { steps: 8 });
  await ordinary.mouse.up();
  await ordinary.waitForFunction((heading) => document.querySelector("#needle").getAttribute("transform") !== heading, headingBeforeOrbit);
  await ordinary.locator("#reset").click();
  assert.match(await ordinary.locator("#status").innerText(), /Vista general/);
  await ordinary.close();
  assert.deepEqual(errors, []);
  console.log("Verificación de navegador completada.");
} finally {
  await browser.close();
  await local?.close();
}
