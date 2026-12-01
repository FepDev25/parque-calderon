import { cameraOrbit } from "./scene-camera.js";
import * as T from "three";
import { staticPass } from "./static-pass.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { buildSite, wind } from "./model.js";
import { worldPoint, sitePoint } from "./geography.js";
import { placesById, closestView, streetPicker } from "./heritage-catalog.js";
import { heritagePanel } from "./heritage-panel.js";
import { population, pedestrianGraph, advance } from "./simulation.js";
import { pedestrianModels } from "./pedestrians.js";
import { espumillaMarket } from "./espumillas.js";
import { benignoEspumillas, galleryPoint } from "./benigno-layout.js";
import { benignoWalkers } from "./benigno-life.js";
import { benignoCommerce } from "./benigno-commerce.js";
import { benignoCommerceModels } from "./benigno-furniture.js";
import { addSantaAnaPlaques } from "./santa-ana.js";
import { flowerFollowDirection, flowerTrip } from "./flower-trip.js";
import { streetLife } from "./street-life.js";
import { everydayLife } from "./everyday-life.js";
import { everydayModels } from "./everyday-model.js";
import { roadGraph, traffic } from "./traffic.js";
import { buildStreetFurniture } from "./street-furniture.js";
import { streetPlan } from "./streets.js";
import { municipalFootprints, municipalWayIds } from "./municipal-block.js";
import { bolivarFootprints, bolivarWayIds } from "./bolivar-frontage.js";
import {
  aguirreAnnex,
  aguirreAnnexOutline,
  aguirreLotOutline,
  aguirreWestLots,
  aguirreWestWayIds,
  sanAgustin,
} from "./aguirre-layout.js";
import { vehicleModels } from "./vehicles.js";
import { tourRoute } from "./tour-route.js";
import { touristPassengers } from "./tour-passengers.js";
import { touristBusModel } from "./tour-bus-model.js";
import { floresAtrium, flowerTree } from "./flores-layout.js";
import { perimeter } from "./site-boundary.js";
import { parkCenter } from "./park-layout.js";
import { mobilityPanel } from "./mobility.js";
import "./style.css";
const $ = (s) => document.querySelector(s);
const icons = import.meta.glob(
  "/node_modules/lucide-static/icons/{pause,play,maximize,plus,minus,scan,rotate-3d,layers,hand,move-3d,compass,landmark,sun,chevron-right,x,route,cloud-sun,search,arrow-left}.svg",
  { query: "?raw", import: "default", eager: true },
);
const icon = (name) =>
  icons["/node_modules/lucide-static/icons/" + name + ".svg"] || "";
for (const [id, i] of Object.entries({
  play: "pause",
  full: "maximize",
  plus: "plus",
  minus: "minus",
  reset: "scan",
  rotate: "rotate-3d",
  tilt: "layers",
}))
  $("#" + id).innerHTML = icon(i);
for (const [mode, i, title] of [
  ["explorar", "compass", "Explorar"],
  ["patrimonio", "landmark", "Patrimonio"],
  ["movilidad", "route", "Movilidad"],
  ["ambiente", "cloud-sun", "Ambiente"],
])
  $("[data-mode=" + mode + "]").innerHTML = icon(i) + title;
const host = $("#canvas"),
  panel = $("#panel"),
  label = $("#label");
async function init() {
  const response = await fetch(import.meta.env.BASE_URL + "data/site.json");
  if (!response.ok) throw Error("datos");
  const data = await response.json();
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  host.append(renderer.domElement);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-180, 180, 110, -110, 0.5, 1600);
  const streetCamera = new T.PerspectiveCamera(48, 1, 0.08, 520);
  let streetFrame = null, streetDrag = null;
  const activeCamera = () => streetFrame ? streetCamera : camera;
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.zoomSpeed = 1.25;
  controls.panSpeed = 1.15;
  controls.minZoom = 0.6;
  controls.maxZoom = 32;
  controls.minPolarAngle = 0.12;
  controls.maxPolarAngle = Math.PI * 0.459;
  controls.autoRotateSpeed = 0.45;
  const streets = streetPlan(data.ways);
  const pickStreet = streetPicker(data.ways, streets);
  const site = buildSite(data, streets);
  scene.add(site);
  const orbit = cameraOrbit(camera, controls, site);
  const floor = new T.Mesh(
    new T.PlaneGeometry(3000, 3000),
    new T.MeshStandardMaterial({ color: "#e0e2d8", roughness: 1 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -4.65;
  floor.receiveShadow = true;
  scene.add(floor);
  const grid = new T.GridHelper(1800, 150, "#aeae9d", "#aeae9d");
  grid.position.y = -4.62;
  grid.material.transparent = true;
  grid.material.opacity = 0.17;
  scene.add(grid);
  const sky = new T.HemisphereLight("#fff8e9", "#879080", 1.85),
    sun = new T.DirectionalLight("#fff4e2", 2.55);
  scene.add(sky, sun, sun.target);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -175,
    right: 175,
    top: 150,
    bottom: -150,
    near: 5,
    far: 550,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.15;
  sun.shadow.bias = -0.00012;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = !reduced,
    speed = 1,
    minute = 630,
    weather = "clear",
    quality = "alta",
    mode = "explorar",
    selected = null,
    frameMark = -1,
    activity = null,
    followingFlowers = false,
    followingBus = false,
    flowerViewDirection = null,
    busFollowParked = null,
    movementStep = 0,
    lastStamp = 0,
    acc = 0,
    elapsed = 0;
  const nav = () =>
    document.querySelectorAll("nav button").forEach((b) => {
      b.classList.toggle("active", b.dataset.mode === mode);
      b.setAttribute("aria-pressed", String(b.dataset.mode === mode));
    });
  const W = (point, y = 0) => {
    const [x, z] = worldPoint(point);
    return new T.Vector3(x, y, z);
  };
  const hero = W([23, 66], 4),
    offset = new T.Vector3(195, 194, 245);
  function view(
    target,
    zoom,
    delta = host.clientWidth < 600 ? new T.Vector3(320, 290, 42) : offset,
    streetDistance,
  ) {
    leaveStreet();
    controls.autoRotate = false;
    $("#rotate").setAttribute("aria-pressed", "false");
    orbit.frame(
      target,
      zoom,
      delta,
      reduced || !lastStamp ? null : performance.now(),
      streetDistance,
    );
  }
  function leaveStreet() {
    if (!streetFrame) return;
    streetFrame = null;
    streetDrag = null;
    cache.invalidate();
  }
  function resizeStreet(aspect) {
    if (!streetFrame) return;
    streetCamera.aspect = aspect;
    streetCamera.fov = host.clientWidth < 600 ? 76 : streetFrame.fov ?? 48;
    streetCamera.updateProjectionMatrix();
  }
  function home() {
    activity = null;
    setFlowerFollow(false);
    setBusFollow(false);
    selected = null;
    $(".title").hidden = false;
    view(hero, 1);
    $("#status").innerHTML = "<i></i> Vista general";
  }
  function resize() {
    const { width: w, height: h } = host.getBoundingClientRect(),
      aspect = w / h,
      span = Math.max(204, (w < 600 ? 223 : 332) / aspect);
    camera.top = span / 2;
    camera.bottom = -span / 2;
    camera.left = (-span * aspect) / 2;
    camera.right = -camera.left;
    camera.updateProjectionMatrix();
    resizeStreet(aspect);
    renderer.setSize(w, h, false);
  }
  new ResizeObserver(resize).observe(host);
  resize();
  home();
  const graph = pedestrianGraph(data.ways, streets.parkBoundary),
    sim = population(graph, 46),
    market = espumillaMarket(),
    northMarket = espumillaMarket(benignoEspumillas);
  const roads = roadGraph(data.ways),
    flow = traffic(roads, tourRoute(roads)),
    paintCars = vehicleModels(site, roads),
    paintBus = touristBusModel(site),
    tour = touristPassengers(flow);
  const flowerNeighbors = [...market.people, market.companion];
  const flowers = flowerTrip(streets, flow, sim.people, flowerNeighbors);
  const streetActors = streetLife();
  const commerce = benignoCommerce(minute);
  const paintCommerce = benignoCommerceModels(site);
  paintCommerce(commerce.shift);
  const neighborhood = everydayLife(streets, flow, [
    ...sim.people, ...market.people, market.companion, ...flowers.people, ...streetActors.people,
  ], minute);
  const porticoWalkers = benignoWalkers([
    ...northMarket.people, ...streetActors.people, ...commerce.people,
    ...neighborhood.benignoBread.people, ...neighborhood.candles.people,
  ]);
  flowerNeighbors.push(neighborhood.pitimas.buyer);
  const paintNeighborhood = everydayModels(site, neighborhood);
  addSantaAnaPlaques(site);
  const pedestrians = [
    ...sim.people,
    ...market.people,
    market.companion,
    ...flowers.people,
    ...streetActors.people,
    ...tour.people,
    ...neighborhood.people,
    ...northMarket.people,
    ...porticoWalkers.people,
    ...commerce.people,
  ];
  const peopleModels = pedestrianModels(site, pedestrians, flowers);
  for (let i = 0; i < 60 * 24; i++) flow.step(1 / 24);
  const paintSignals = buildStreetFurniture(site, streets, roads, flow);
  paintSignals();
  let refreshMobility = null,
    cloudCover = 0,
    wetness = 0;
  function counters() {
    $("#population").textContent =
      pedestrians.filter((person) => person.active !== false && !person.riding).length +
      " peatones · " + flow.cars.length + " vehículos";
    refreshMobility?.();
  }
  counters();
  // Approximate the pools of light on the church porticos, square and cloister at dusk.
  const nightLights = [
    [[13, 76], 15, "#ffc792", 265, 100],
    [[97, 83], 9, "#ffe0b4", 185, 54],
    [[-31, 25], 4, "#ffd094", 125, 44],
    [[-54, 85], 54, "#d1e0ec", 140, 48],
    [[48, 54], 8, "#f4d8aa", 142, 42],
    [galleryPoint(13.9, 1.74), 3.45, "#ffdbab", 27, 9.5],
    [galleryPoint(20.55, 1.67), 3.45, "#ffd2a2", 33, 10.5],
    [[-80.8, 46.98], 4.15, "#ffd9a7", 29, 14],
    [[-66.1, 45.64], 3.23, "#ffcb95", 29, 12],
  ].map(([point, height, color, power, range]) => {
    const light = new T.PointLight(color, 0, range, 1.5);
    light.position.copy(W(point, height));
    light.layers.enableAll();
    scene.add(light);
    return { light, power };
  });
  const rainGeometry = new T.BufferGeometry(),
    drops = new Float32Array(5400);
  for (let i = 0; i < drops.length; i += 6) {
    const n = i / 6;
    drops[i] = drops[i + 3] = ((n * 73.71) % 255) - 114;
    drops[i + 3] -= 0.36;
    drops[i + 1] = (n * 17.43) % 69;
    drops[i + 4] = drops[i + 1] + 1.4;
    drops[i + 2] = drops[i + 5] = ((n * 61.27) % 173) - 36;
  }
  rainGeometry.setAttribute("position", new T.BufferAttribute(drops, 3));
  const rain = new T.LineSegments(
    rainGeometry,
    new T.LineBasicMaterial({
      color: "#869fae",
      transparent: true,
      opacity: 0.55,
    }),
  );
  rain.visible = false;
  site.add(rain);

  const cache = staticPass(renderer, scene);
  function commerceClock() {
    if (!commerce.clock(minute)) return false;
    paintCommerce(commerce.shift);
    cache.invalidate();
    renderer.shadowMap.needsUpdate = true;
    return true;
  }
  rain.layers.set(1);
  for (const light of [sky, sun]) light.layers.enableAll();
  camera.layers.enableAll();
  streetCamera.layers.enableAll();
  controls.addEventListener("change", () => cache.invalidate());
  const lightMaterials = new Set();
  const simplified = new Map();
  for (const obj of site.children) {
    if (!obj.material?.isMeshStandardMaterial) continue;
    const full = obj.material;
    if (!simplified.has(full)) {
      const simple = new T.MeshLambertMaterial({
        color: full.color,
        map: full.map,
        vertexColors: full.vertexColors,
        side: full.side,
        transparent: full.transparent,
        opacity: full.opacity,
        depthWrite: full.depthWrite,
        emissive: full.emissive,
        emissiveIntensity: 0,
      });
      simplified.set(full, simple);
      if (full.userData.lit) {
        lightMaterials.add(full);
        lightMaterials.add(simple);
      }
    }
    obj.userData.fullMaterial = full;
    obj.userData.fullGeometry = obj.geometry;
  }
  function setQuality(low) {
    peopleModels.quality(low);
    for (const obj of site.children) {
      const d = obj.userData;
      if (!d.fullMaterial) continue;
      obj.material = low ? simplified.get(d.fullMaterial) : d.fullMaterial;
      obj.geometry = low && d.lowGeometry ? d.lowGeometry : d.fullGeometry;
      if (d.highCount !== undefined) {
        obj.count = low ? d.lowCount : d.highCount;
        obj.visible = obj.count > 0;
      }
    }
    cache.invalidate();
    renderer.shadowMap.enabled = !low;
    renderer.shadowMap.needsUpdate = true;
    renderer.setPixelRatio(low ? 0.72 : Math.min(devicePixelRatio, 1.6));
    resize();
  }
  function time() {
    const stamp = Math.floor(minute),
      hours = Math.floor(stamp / 60),
      format =
        String(hours).padStart(2, "0") +
        ":" +
        String(stamp % 60).padStart(2, "0");
    $("#hour").textContent = format;
    if ($("#scrub")) {
      $("#scrub").value = String(stamp);
      $("#timeval").textContent = format;
    }
    const a = (minute / 1440 - 0.25) * Math.PI * 2,
      day = T.MathUtils.smoothstep(Math.sin(a), -0.12, 0.45),
      cloud = cloudCover;
    $("#viewport").classList.toggle("night", day < 0.4);
    rain.visible = wetness > 0.001;
    rain.material.opacity = 0.55 * wetness;
    sun.position.set(
      170 * Math.cos(a) - 150,
      Math.max(24, 155 * Math.sin(a)),
      110,
    );
    sun.intensity = (2.25 - 1.3 * cloud) * day + 0.13;
    sky.intensity = 0.48 + day * (1.05 + 0.7 * cloud);
    for (const { light, power } of nightLights) {
      light.visible = day < 0.999;
      light.intensity = (1 - day) * power;
    }
    for (const m of lightMaterials) m.emissiveIntensity = (1 - day) * 0.49;
    sky.color
      .set("#f6f5ee")
      .lerp(new T.Color("#eaf0f2"), cloud)
      .lerp(new T.Color("#a3b5d0"), 1 - day);
    scene.background = new T.Color("#343f4a").lerp(
      new T.Color("#edeee3").lerp(new T.Color("#d8dfda"), cloud),
      day,
    );
    scene.fog = new T.Fog(
      scene.background,
      controls.minDistance - 42,
      controls.maxDistance + 480,
    );
    if (frameMark < 0 || Math.abs(frameMark - minute) > 5) {
      cache.invalidate();
      renderer.shadowMap.needsUpdate = true;
      frameMark = minute;
    }
  }
  function updateWeather(blend) {
    const targetCloud = weather === "clear" ? 0 : 1,
      targetWet = weather === "rain" ? 1 : 0;
    if (cloudCover === targetCloud && wetness === targetWet) return;
    const approach = (v, t) =>
      Math.abs(t - v) < 0.008 ? t : T.MathUtils.lerp(v, t, blend);
    cloudCover = approach(cloudCover, targetCloud);
    wetness = approach(wetness, targetWet);
    for (const [m, simple] of simplified)
      if (m.userData.wettable) {
        m.userData.dryColor ??= m.color.clone();
        m.color.copy(m.userData.dryColor).multiplyScalar(1 - 0.32 * wetness);
        m.roughness = 0.91 - 0.53 * wetness;
        simple.color.copy(m.color);
      }
    cache.invalidate();
    time();
  }
  function atmosphere() {
    panel.innerHTML =
      '<h2>Ambiente</h2><label>Hora simulada <span id="timeval"></span><input id="scrub" aria-label="Hora simulada" type="range" min="0" max="1439"></label><label>Cielo<select id="weather"><option value="clear">Despejado</option><option value="cloud">Nublado</option><option value="rain">Lluvia</option></select></label><label>Calidad de renderizado<select id="quality"><option value="alta">Alta</option><option value="baja">Baja</option></select></label>';
    $("#weather").value = weather;
    $("#quality").value = quality;
    $("#weather").onchange = (e) => {
      weather = e.target.value;
      updateWeather(reduced ? 1 : 0);
    };
    $("#quality").onchange = (e) => {
      quality = e.target.value;
      setQuality(quality === "baja");
    };
    $("#scrub").oninput = (e) => {
      cache.invalidate();
      minute = Number(e.target.value);
      const commerceChanged = commerceClock();
      if (neighborhood.clock(minute) || commerceChanged) {
        movementStep++;
        counters();
      }
      if (activity) renderActivityStatus();
      time();
    };
    time();
  }
  const heritage = heritagePanel(panel, {
    icon, inspect, frame: framePlace,
    followFlowers: () => setFlowerFollow(!followingFlowers),
    followingFlowers: () => followingFlowers,
    followBus: () => setBusFollow(!followingBus),
    followingBus: () => followingBus,
  });
  function openMode(m, returning = false) {
    refreshMobility = null;
    mode = m;
    nav();
    panel.classList.remove("heritage", "heritage-catalog", "heritage-detail");
    panel.removeAttribute("aria-labelledby");
    panel.removeAttribute("aria-label");
    panel.hidden = m === "explorar";
    if (panel.hidden) return;
    if (m === "ambiente" || m === "movilidad")
      panel.setAttribute("aria-label", m === "ambiente" ? "Ambiente" : "Movilidad");
    if (m === "ambiente") atmosphere();
    else if (m === "movilidad")
      refreshMobility = mobilityPanel(
        panel,
        roads,
        flow,
        pedestrians,
        () => paintCars(flow, 1),
        () => {
          activity = null;
          setFlowerFollow(false);
          setBusFollow(false);
          selected = null;
          $(".title").hidden = true;
          view(W([1, 55], 5), 2.75, new T.Vector3(158, 141, 59));
          $("#status").innerHTML = "<i></i> Benigno Malo";
          if (host.clientWidth < 900) openMode("explorar");
        },
      );
    else heritage.catalog(returning);
    closeButton();
  }
  function closeButton() {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "close";
    b.ariaLabel = "Cerrar panel";
    b.innerHTML = icon("x");
    b.onclick = () => {
      const trigger = document.querySelector(`nav [data-mode="${mode}"]`);
      openMode("explorar");
      trigger?.focus({ preventScroll: true });
    };
    panel.append(b);
  }
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      panel.querySelector(".close")?.click();
    }
  });
  function renderActivityStatus() {
    const status = $("#status");
    const aspects = { green: "verde", amber: "amarillo", red: "rojo" };
    const value = commerce.status(activity) ?? neighborhood.status(activity) ?? (activity === "bus" ? tour.status
      : activity === "cruce-sucre" ? `Benigno Malo · ${aspects[flow.signalAspect("337277951")]} | Sucre · ${aspects[flow.signalAspect("567060342")]}`
      : activity === "espumillas" ? market.status
      : activity === "espumillas-portico" ? northMarket.status
      : activity === "ramos" && flowers.stage !== "purchase" ? "Puesto de ramos"
      : flowers.status);
    if (status.textContent.trim() === value) return;
    status.innerHTML = "<i></i> " + value;
  }
  function setFlowerFollow(on) {
    followingFlowers = on;
    panel.querySelector(".flower-follow")?.setAttribute("aria-pressed", String(on));
    if (!on) return;
    setBusFollow(false);
    activity = "flores";
    frameFlowerFollow();
    renderActivityStatus();
  }
  function frameFlowerFollow() {
    // Look along Sucre so the cathedral's high flank never blocks the crossing.
    flowerViewDirection = flowerFollowDirection(flowers.buyer.pos);
    const direction = new T.Vector3(...flowerViewDirection);
    view(W(flowers.buyer.pos, 1.15), host.clientWidth < 600 ? 22 : 14, direction);
  }
  function setBusFollow(on) {
    followingBus = on;
    panel.querySelector(".bus-follow")?.setAttribute("aria-pressed", String(on));
    if (!on) return;
    setFlowerFollow(false);
    activity = "bus";
    frameBusFollow();
    renderActivityStatus();
  }
  function frameBusFollow() {
    busFollowParked = flow.bus.parked;
    const direction = busFollowParked
      ? new T.Vector3(0.42, 2, -0.58)
      : new T.Vector3(-0.88, 1.52, 0.52);
    view(W(flow.bus.pose.p, 1.9), host.clientWidth < 600 ? 15 : 11, direction);
  }
  controls.addEventListener("start", () => {
    if (followingFlowers) setFlowerFollow(false);
    if (followingBus) setBusFollow(false);
  });
  function framePlace(place, index) {
    const preset = index ? place.views[index - 1] : place;
    const cathedral = place.id === "nueva";
    setFlowerFollow(false);
    setBusFollow(false);
    activity = preset.activity ?? null;
    const zoom = preset.mobileZoom && host.clientWidth < 600 ? preset.mobileZoom
      : activity && activity !== "bus" && host.clientWidth < 600 && !neighborhood.status(activity) ? 24
      : preset.zoom;
    view(
      W(preset.point, preset.eye ?? (cathedral ? 18 : 4)),
      zoom ?? (cathedral ? 1.9 : 1.6),
      preset.camera ? new T.Vector3(...preset.camera) : undefined,
      preset.streetDistance,
    );
    if (preset.streetView) {
      streetFrame = preset.streetView;
      const { from, to } = streetFrame;
      streetCamera.position.copy(W(from, from[2]));
      streetCamera.lookAt(W(to, to[2]));
      streetCamera.zoom = 1;
      streetCamera.updateMatrixWorld();
      resizeStreet(host.clientWidth / host.clientHeight);
      cache.invalidate();
    }
    if (activity) renderActivityStatus();
    else $("#status").innerHTML = "<i></i> " + place.name;
  }
  function inspect(id, localPoint) {
    const p = placesById.get(id);
    if (!p) return;
    const index = localPoint && p.category === "calles" ? closestView(p, localPoint) : 0;
    refreshMobility = null;
    selected = p;
    $(".title").hidden = true;
    mode = "patrimonio";
    nav();
    panel.hidden = false;
    panel.removeAttribute("aria-label");
    heritage.detail(p, index, () => openMode("patrimonio", true));
    closeButton();
    framePlace(p, index);
  }
  document
    .querySelectorAll("nav button")
    .forEach((b) => (b.onclick = () => openMode(b.dataset.mode)));
  $("#reset").onclick = () => {
    openMode("explorar");
    home();
  };
  $("#rotate").onclick = () => {
    leaveStreet();
    orbit.resetDepth();
    controls.autoRotate = !controls.autoRotate;
    $("#rotate").setAttribute("aria-pressed", String(controls.autoRotate));
  };
  $("#tilt").onclick = () => {
    leaveStreet();
    controls.autoRotate = false;
    $("#rotate").setAttribute("aria-pressed", "false");
    orbit.toggleTilt(reduced ? null : performance.now());
  };
  $("#compass").onclick = () => {
    leaveStreet();
    controls.autoRotate = false;
    $("#rotate").setAttribute("aria-pressed", "false");
    orbit.alignNorth(reduced ? null : performance.now());
  };
  const isTouchDevice =
    matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
  function syncTouchMode() {
    const modeNow = orbit.getTouchMode();
    const isOrbit = modeNow === "orbit";
    const btn = $("#touch-mode");
    btn.innerHTML = icon(isOrbit ? "move-3d" : "hand");
    btn.setAttribute("aria-pressed", String(isOrbit));
    btn.setAttribute(
      "aria-label",
      isOrbit
        ? "Modo un dedo: Orbitar (toca para mover)"
        : "Modo un dedo: Mover (toca para orbitar)",
    );
    btn.title = isOrbit ? "Un dedo: Orbitar" : "Un dedo: Mover";
  }
  if (isTouchDevice) orbit.setTouchMode("pan");
  syncTouchMode();
  $("#touch-mode").onclick = () => {
    orbit.setTouchMode(orbit.getTouchMode() === "pan" ? "orbit" : "pan");
    syncTouchMode();
  };
  label.onclick = () => inspect("nueva");
  for (const [id, f] of [
    ["plus", 1.25],
    ["minus", 0.8],
  ])
    $("#" + id).onclick = () => {
      if (streetFrame) {
        zoomStreet(f);
        return;
      }
      orbit.stop();
      camera.zoom = T.MathUtils.clamp(
        camera.zoom * f,
        controls.minZoom,
        controls.maxZoom,
      );
      camera.updateProjectionMatrix();
      cache.invalidate();
    };
  function playIcon() {
    const b = $("#play");
    b.innerHTML = icon(playing ? "pause" : "play");
    b.ariaLabel = playing ? "Pausar simulación" : "Reanudar simulación";
  }
  playIcon();
  $("#play").onclick = () => {
    playing = !playing;
    if (!playing) time();
    playIcon();
  };
  $("#speed").onclick = (e) => {
    speed = speed === 1 ? 2 : speed === 2 ? 5 : 1;
    e.currentTarget.textContent = speed + "×";
  };
  $("#full").onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      $("#status").textContent = "Pantalla completa no disponible";
    }
  };
  let down;
  function zoomStreet(factor) {
    streetCamera.zoom = T.MathUtils.clamp(streetCamera.zoom * factor, 0.83, 2.25);
    streetCamera.updateProjectionMatrix();
    cache.invalidate();
  }
  host.addEventListener("wheel", (event) => {
    if (!streetFrame || !event.deltaY || event.ctrlKey) return;
    event.preventDefault();
    event.stopPropagation();
    zoomStreet(event.deltaY < 0 ? 1.12 : 1 / 1.12);
  }, { capture: true, passive: false });
  host.onpointerdown = (e) => {
    if (streetFrame) streetDrag = [e.clientX, e.clientY];
    if (e.isPrimary && e.button === 0) down = [e.clientX, e.clientY];
  };
  host.onpointermove = (e) => {
    if (streetDrag && Math.hypot(e.clientX - streetDrag[0], e.clientY - streetDrag[1]) > 4)
      leaveStreet();
  };
  host.onpointercancel = () => { down = streetDrag = null; };
  const ray = new T.Raycaster();
  function focusAtClientPoint(clientX, clientY) {
    const r = host.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((clientX - r.left) / r.width) * 2 - 1,
        1 - ((clientY - r.top) / r.height) * 2,
      ),
      activeCamera(),
    );
    const hit = ray.intersectObjects(
      site.children.filter((o) => o.visible && o !== rain),
      false,
    )[0];
    if (!hit) return;
    leaveStreet();
    controls.autoRotate = false;
    $("#rotate").setAttribute("aria-pressed", "false");
    const nextZoom = Math.min(controls.maxZoom, Math.max(camera.zoom * 1.85, 3.6));
    orbit.focus(
      new T.Vector3(hit.point.x, Math.min(Math.max(hit.point.y, 0), 4), hit.point.z),
      nextZoom,
      reduced ? null : performance.now(),
    );
  }
  host.addEventListener("dblclick", (e) => {
    if (e.button !== 0) return;
    focusAtClientPoint(e.clientX, e.clientY);
  });
  const heldKeys = new Set();
  const isFormField = (el) =>
    !!el &&
    (el.tagName === "INPUT" ||
      el.tagName === "TEXTAREA" ||
      el.tagName === "SELECT" ||
      el.isContentEditable);
  window.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (isFormField(document.activeElement)) return;
    const code = event.code;
    if (
      [
        "KeyW",
        "KeyS",
        "KeyA",
        "KeyD",
        "KeyQ",
        "KeyE",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
      ].includes(code)
    ) {
      heldKeys.add(code);
      if (code.startsWith("Arrow")) event.preventDefault();
      return;
    }
    if (code === "Equal" || code === "NumpadAdd") $("#plus").click();
    else if (code === "Minus" || code === "NumpadSubtract") $("#minus").click();
    else if (code === "KeyR") $("#reset").click();
    else if (code === "KeyT") $("#tilt").click();
  });
  window.addEventListener("keyup", (event) => heldKeys.delete(event.code));
  window.addEventListener("blur", () => heldKeys.clear());
  let lastTap = null;
  host.onpointerup = (e) => {
    streetDrag = null;
    if (!e.isPrimary || e.button !== 0) return;
    const start = down;
    down = null;
    if (!start || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 4)
      return;
    if (e.pointerType === "touch") {
      const nowTap = performance.now();
      const isDoubleTap =
        lastTap &&
        nowTap - lastTap.time < 300 &&
        Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 28;
      if (isDoubleTap) {
        lastTap = null;
        focusAtClientPoint(e.clientX, e.clientY);
        return;
      }
      lastTap = { time: nowTap, x: e.clientX, y: e.clientY };
    }
    const r = host.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        1 - ((e.clientY - r.top) / r.height) * 2,
      ),
      activeCamera(),
    );
    const hit = ray.intersectObjects(
      site.children.filter((o) => o.visible && o !== rain),
      false,
    )[0];
    if (!hit) return;
    const { x, y, z } = site.worldToLocal(hit.point);
    const id = hit.object.userData.id || (y <= 0.36 && pickStreet([x, z]));
    if (id) inspect(id, [x, z]);
  };
  const map = $("#map");
  const ctx = map.getContext("2d");
  ctx.fillStyle = "#e7e8db";
  ctx.fillRect(0, 0, map.width, map.height);
  const [minX, maxX, minZ, maxZ] = [0, 1].flatMap((axis) => {
    const values = perimeter.map((p) => p[axis]);
    return [Math.min(...values), Math.max(...values)];
  });
  const mapScale = Math.min((map.width - 12) / (maxX - minX), (map.height - 12) / (maxZ - minZ));
  const mapPoint = ([x, z]) => [
    map.width / 2 + (x - (minX + maxX) / 2) * mapScale,
    map.height / 2 + (z - (minZ + maxZ) / 2) * mapScale,
  ];
  function mapPath(points) {
    ctx.beginPath();
    points.forEach((p, i) => ctx[i ? "lineTo" : "moveTo"](...mapPoint(p)));
  }
  mapPath(perimeter);
  ctx.closePath();
  ctx.fillStyle = "#dbddcf";
  ctx.fill();
  ctx.save();
  ctx.clip();
  mapPath(floresAtrium);
  ctx.fillStyle = "#d4c8b5";
  ctx.fill();
  for (const w of data.ways) {
    if (municipalWayIds.has(w.id) || bolivarWayIds.has(w.id) ||
      aguirreWestWayIds.has(w.id) || w.id === aguirreAnnex.way) continue;
    if (!w.t.building && !w.t.highway && !w.t.leisure) continue;
    mapPath(w.p.map(sitePoint));
    if (w.t.highway) {
      ctx.strokeStyle = "#f9f8ef";
      ctx.lineWidth = w.t.highway === "footway" ? 1 : 3.4;
      ctx.stroke();
    } else {
      ctx.fillStyle =
        w.id === "1081353723" ? "#8c9984" : w.t.leisure ? "#bac7a4" : "#c7cbba";
      ctx.fill();
    }
  }
  ctx.fillStyle = "#c7cbba";
  for (const outline of [
    ...municipalFootprints,
    ...bolivarFootprints,
    ...aguirreWestLots.map(aguirreLotOutline),
    aguirreAnnexOutline,
    sanAgustin,
  ]) {
    mapPath(outline);
    ctx.fill();
  }
  ctx.fillStyle = "#526c55";
  ctx.beginPath();
  ctx.arc(...mapPoint(flowerTree), 2.05, 0, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(...mapPoint(parkCenter), 3.7, 0, 7);
  ctx.fill();
  ctx.restore();
  time();
  paintNeighborhood(1, movementStep);
  peopleModels.paint(1, camera, host.clientHeight, true, movementStep);
  paintCars(flow, 1);
  paintBus(flow.bus, tour.doorOpen, 1, 0);
  nav();
  const anchor = W([-57, 76], 64);
  function render(now) {
    const dt = Math.min((now - lastStamp) / 1000, 0.15);
    lastStamp = now;
    if (document.hidden) return;
    if (playing && !reduced) wind.phase.value += dt * speed * 0.9;
    wind.strength.value = 0.035 + 0.24 * wetness;
    if (playing && rain.visible) {
      for (let i = 1; i < drops.length; i += 6) {
        drops[i] -= dt * 20;
        if (drops[i] < 0) drops[i] += 69;
        drops[i + 3] = drops[i] + 1.4;
      }
      rainGeometry.attributes.position.needsUpdate = true;
    }
    if (playing) {
      acc += dt * speed;
      while (acc >= 1 / 24) {
        sim.step(1 / 24);
        market.step(1 / 24, flowers.buyer);
        northMarket.step(1 / 24);
        flowers.step(1 / 24, wetness);
        streetActors.step(1 / 24, wetness);
        neighborhood.step(1 / 24, wetness, minute);
        commerce.step(1 / 24, wetness);
        porticoWalkers.step(1 / 24, wetness);
        movementStep++;
        flow.step(1 / 24, wetness);
        tour.step(1 / 24);
        minute = advance(minute, 1 / 24, 1);
        acc -= 1 / 24;
      }
      if (commerceClock()) {
        movementStep++;
        counters();
      }
      paintCars(flow, acc * 24);
      paintBus(flow.bus, tour.doorOpen, acc * 24, dt * speed);
      paintSignals();
      if (activity) renderActivityStatus();
    }
    updateWeather(1 - Math.exp(-dt * 1.85));
    elapsed += dt;
    if (elapsed > 0.65) {
      time();
      counters();
      elapsed = 0;
    }
    const rightKey =
      (heldKeys.has("KeyD") || heldKeys.has("ArrowRight") ? 1 : 0) -
      (heldKeys.has("KeyA") || heldKeys.has("ArrowLeft") ? 1 : 0);
    const fwdKey =
      (heldKeys.has("KeyW") || heldKeys.has("ArrowUp") ? 1 : 0) -
      (heldKeys.has("KeyS") || heldKeys.has("ArrowDown") ? 1 : 0);
    const yawKey =
      (heldKeys.has("KeyE") ? 1 : 0) - (heldKeys.has("KeyQ") ? 1 : 0);
    if (rightKey || fwdKey || yawKey) {
      leaveStreet();
      controls.autoRotate = false;
      $("#rotate").setAttribute("aria-pressed", "false");
      orbit.panBy(rightKey, fwdKey, dt);
      if (yawKey) orbit.rotateBy(yawKey * dt * 1.45);
    }
    orbit.update(now, dt);
    $("#tilt").setAttribute("aria-pressed", String(orbit.isTopDown()));
    if (followingFlowers) {
      if (flowerViewDirection !== flowerFollowDirection(flowers.buyer.pos))
        frameFlowerFollow();
      const alpha = acc * 24;
      orbit.follow(W([
        T.MathUtils.lerp(flowers.buyer.prev[0], flowers.buyer.pos[0], alpha),
        T.MathUtils.lerp(flowers.buyer.prev[1], flowers.buyer.pos[1], alpha),
      ], 1.15), dt);
    }
    if (followingBus) {
      if (busFollowParked !== flow.bus.parked) frameBusFollow();
      const { pose, prev } = flow.bus;
      const alpha = acc * 24;
      orbit.follow(W([
        T.MathUtils.lerp(prev.p[0], pose.p[0], alpha),
        T.MathUtils.lerp(prev.p[1], pose.p[1], alpha),
      ], 1.9), dt);
    }
    const renderCamera = activeCamera();
    peopleModels.paint(acc * 24, renderCamera, host.clientHeight, playing, movementStep);
    paintNeighborhood(acc * 24, movementStep);
    const pos = anchor.clone().project(renderCamera);
    label.hidden =
      !!selected ||
      pos.z > 1 ||
      Math.abs(pos.x) > 0.8 ||
      Math.abs(pos.y) > 0.81 ||
      host.clientWidth < 600;
    label.style.left = (pos.x * 0.5 + 0.5) * 100 + "%";
    label.style.top = (0.5 - pos.y * 0.5) * 100 + "%";
    $("#needle").setAttribute(
      "transform",
      "rotate(" + (controls.getAzimuthalAngle() * 180) / Math.PI + " 20 20)",
    );
    if (quality === "baja") cache.render(renderCamera);
    else renderer.render(scene, renderCamera);
    $("#loading").hidden = true;
  }
  renderer.domElement.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    $("#loading").textContent =
      "Se interrumpió la vista 3D. Recarga la página para recuperarla.";
    $("#loading").hidden = false;
    renderer.setAnimationLoop(null);
  });
  renderer.setAnimationLoop(render);
}
init().catch((err) => {
  console.error(err);
  $("#loading").textContent =
    "No se pudo iniciar la maqueta. Comprueba WebGL y la aceleración gráfica y recarga la página.";
});
