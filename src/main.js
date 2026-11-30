import * as T from "three";
import { staticPass } from "./static-pass.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { buildSite, wind } from "./model.js";
import { places, worldPoint, sitePoint } from "./geography.js";
import { population, pedestrianGraph, advance } from "./simulation.js";
import { roadGraph, traffic } from "./traffic.js";
import { sidewalkHeight, streetPlan } from "./streets.js";
import { municipalFootprints, municipalWayIds } from "./municipal-block.js";
import { bolivarFootprints, bolivarWayIds } from "./bolivar-frontage.js";
import { vehicleModels } from "./vehicles.js";
import { buildStreetFurniture } from "./street-furniture.js";
import { mobilityPanel } from "./mobility.js";
import "./style.css";
const $ = (s) => document.querySelector(s);
const icons = import.meta.glob(
  "/node_modules/lucide-static/icons/{pause,play,maximize,plus,minus,scan,rotate-3d,compass,landmark,sun,chevron-right,x,route,cloud-sun}.svg",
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
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.1;
  controls.minZoom = 0.6;
  controls.maxZoom = 5;
  controls.minPolarAngle = 0.12;
  controls.maxPolarAngle = Math.PI * 0.459;
  controls.autoRotateSpeed = 0.45;
  const streets = streetPlan(data.ways);
  const site = buildSite(data, streets);
  scene.add(site);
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
    flight = null,
    frameMark = -1,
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
  ) {
    const to = target.clone().add(delta);
    if (reduced || !lastStamp) {
      controls.target.copy(target);
      camera.position.copy(to);
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
      controls.update();
      return;
    }
    flight = {
      from: camera.position.clone(),
      old: controls.target.clone(),
      to,
      target,
      zoom,
      prev: camera.zoom,
      start: performance.now(),
    };
  }
  function home() {
    selected = null;
    $(".title").hidden = false;
    controls.autoRotate = false;
    $("#rotate").setAttribute("aria-pressed", "false");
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
    renderer.setSize(w, h, false);
  }
  new ResizeObserver(resize).observe(host);
  resize();
  home();
  const graph = pedestrianGraph(data.ways, streets.parkBoundary),
    sim = population(graph, 56),
    dummy = new T.Object3D();
  const roads = roadGraph(data.ways),
    flow = traffic(roads),
    paintCars = vehicleModels(site, roads);
  for (let i = 0; i < 60 * 24; i++) flow.step(1 / 24);
  const paintSignals = buildStreetFurniture(site, streets, roads, flow);
  let refreshMobility = null,
    cloudCover = 0,
    wetness = 0;
  function counters() {
    $("#population").textContent =
      sim.people.length + " peatones · " + flow.cars.length + " vehículos";
    refreshMobility?.();
  }
  counters();
  const bodies = new T.InstancedMesh(
    new T.CapsuleGeometry(0.26, 0.68, 2, 5),
    new T.MeshStandardMaterial(),
    sim.people.length,
  );
  const heads = new T.InstancedMesh(
    new T.SphereGeometry(0.22, 6, 4),
    new T.MeshStandardMaterial({ color: "#ac8063" }),
    sim.people.length,
  );
  const coats = [
    "#8e5842",
    "#727e81",
    "#595e4f",
    "#3b5362",
    "#b39875",
    "#a55f49",
  ];
  sim.people.forEach((_, i) =>
    bodies.setColorAt(i, new T.Color(coats[i % coats.length])),
  );
  const legs = new T.InstancedMesh(
    new T.BoxGeometry(0.17, 0.55, 0.19),
    new T.MeshStandardMaterial({ color: "#4b4a43" }),
    sim.people.length * 2,
  );
  legs.frustumCulled = false;
  site.add(bodies, heads, legs);
  bodies.frustumCulled = heads.frustumCulled = false;
  function paintPeople(alpha = 1) {
    sim.people.forEach((p, i) => {
      const x = T.MathUtils.lerp(p.prev[0], p.pos[0], alpha),
        z = T.MathUtils.lerp(p.prev[1], p.pos[1], alpha),
        bob = p.walking ? 0.035 * Math.cos(p.stride * 2) : 0;
      const yaw = Math.atan2(p.b.p[0] - p.a.p[0], p.b.p[1] - p.a.p[1]);
      for (let side = 0; side < 2; side++) {
        const dx = (side - 0.5) * 0.27;
        dummy.rotation.set(0, yaw, 0);
        dummy.rotateX(
          !p.walking ? 0 : Math.sin(p.stride) * (side ? 1 : -1) * 0.47,
        );
        dummy.position.set(
          x + Math.cos(yaw) * dx,
          sidewalkHeight + 0.275,
          z - Math.sin(yaw) * dx,
        );
        dummy.updateMatrix();
        legs.setMatrixAt(i * 2 + side, dummy.matrix);
      }
      dummy.rotation.set(0, yaw, 0);
      dummy.position.set(x, sidewalkHeight + 0.965 + bob, z);
      dummy.updateMatrix();
      bodies.setMatrixAt(i, dummy.matrix);
      dummy.position.y += 0.75;
      dummy.updateMatrix();
      heads.setMatrixAt(i, dummy.matrix);
    });
    legs.instanceMatrix.needsUpdate =
      bodies.instanceMatrix.needsUpdate =
      heads.instanceMatrix.needsUpdate =
        true;
  }
  // Approximate the pools of light on the church porticos, square and cloister at dusk.
  const nightLights = [
    [[13, 76], 15, "#ffc792", 265, 100],
    [[97, 83], 9, "#ffe0b4", 185, 54],
    [[-31, 25], 4, "#ffd094", 125, 44],
    [[-54, 85], 54, "#d1e0ec", 140, 48],
    [[48, 54], 8, "#f4d8aa", 142, 42],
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

  const cache = staticPass(renderer, scene, camera);
  for (const dynamic of [bodies, heads, legs, rain]) dynamic.layers.set(1);
  for (const light of [sky, sun]) light.layers.enableAll();
  camera.layers.enableAll();
  controls.addEventListener("change", () => cache.invalidate());
  const lightMaterials = new Set();
  const simplified = new Map();
  for (const obj of site.children) {
    if (
      !obj.material?.isMeshStandardMaterial ||
      obj === legs ||
      obj === heads ||
      obj === bodies
    )
      continue;
    const full = obj.material;
    if (!simplified.has(full)) {
      const simple = new T.MeshLambertMaterial({
        color: full.color,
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
    scene.fog = new T.FogExp2(scene.background, 0.001);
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
      time();
    };
    time();
  }
  function openMode(m) {
    refreshMobility = null;
    mode = m;
    nav();
    panel.hidden = m === "explorar";
    if (panel.hidden) return;
    if (m === "ambiente") atmosphere();
    else if (m === "movilidad")
      refreshMobility = mobilityPanel(
        panel,
        roads,
        flow,
        sim.people,
        () => paintCars(flow, 1),
        () => {
          selected = null;
          controls.autoRotate = false;
          $("#rotate").setAttribute("aria-pressed", "false");
          $(".title").hidden = true;
          view(W([1, 55], 5), 2.75, new T.Vector3(158, 141, 59));
          $("#status").innerHTML = "<i></i> Benigno Malo";
          if (host.clientWidth < 900) openMode("explorar");
        },
      );
    else {
      panel.innerHTML =
        '<h2>Patrimonio</h2><div class="places">' +
        places
          .map(
            (p) =>
              '<button data-id="' +
              p.id +
              '">' +
              p.name +
              icon("chevron-right") +
              "</button>",
          )
          .join("") +
        "</div>";
      panel
        .querySelectorAll("[data-id]")
        .forEach((b) => (b.onclick = () => inspect(b.dataset.id)));
    }
    closeButton();
  }
  function closeButton() {
    const b = document.createElement("button");
    b.className = "close";
    b.ariaLabel = "Cerrar panel";
    b.innerHTML = icon("x");
    b.onclick = () => openMode("explorar");
    panel.append(b);
  }
  function inspect(id) {
    const p = places.find((v) => v.id === id);
    if (!p) return;
    refreshMobility = null;
    selected = p;
    $(".title").hidden = true;
    mode = "patrimonio";
    nav();
    panel.hidden = false;
    panel.innerHTML =
      "<small>" +
      p.type +
      "</small><h2>" +
      p.name +
      "</h2><p>" +
      p.info +
      "</p>";
    closeButton();
    view(
      W(p.point, p.eye ?? (id === "nueva" ? 18 : 4)),
      p.zoom ?? (id === "nueva" ? 1.9 : 1.6),
      p.camera ? new T.Vector3(...p.camera) : undefined,
    );
    $("#status").innerHTML = "<i></i> " + p.name;
  }
  document
    .querySelectorAll("nav button")
    .forEach((b) => (b.onclick = () => openMode(b.dataset.mode)));
  $("#reset").onclick = () => {
    openMode("explorar");
    home();
  };
  $("#rotate").onclick = () => {
    controls.autoRotate = !controls.autoRotate;
    $("#rotate").setAttribute("aria-pressed", String(controls.autoRotate));
  };
  label.onclick = () => inspect("nueva");
  for (const [id, f] of [
    ["plus", 1.25],
    ["minus", 0.8],
  ])
    $("#" + id).onclick = () => {
      flight = null;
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
  host.onpointerdown = (e) => {
    down = [e.clientX, e.clientY];
    flight = null;
  };
  host.onpointerup = (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4)
      return;
    const r = host.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        1 - ((e.clientY - r.top) / r.height) * 2,
      ),
      camera,
    );
    const hit = ray.intersectObjects(
      site.children.filter((o) => o.visible && o !== rain),
      false,
    )[0];
    if (hit?.object.userData.id) inspect(hit.object.userData.id);
  };
  const ctx = $("#map").getContext("2d");
  ctx.fillStyle = "#e7e8db";
  ctx.fillRect(0, 0, 260, 144);
  function mapPath(points) {
    ctx.beginPath();
    points.forEach(([x, z], i) =>
      ctx[i ? "lineTo" : "moveTo"](119 + x * 0.86, 32 + z * 0.86),
    );
  }
  for (const w of data.ways) {
    if (municipalWayIds.has(w.id) || bolivarWayIds.has(w.id)) continue;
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
  for (const outline of [...municipalFootprints, ...bolivarFootprints]) {
    mapPath(outline);
    ctx.fill();
  }
  ctx.fillStyle = "#526c55";
  ctx.beginPath();
  ctx.arc(160, 78, 3.7, 0, 7);
  ctx.fill();
  time();
  paintPeople();
  paintCars(flow, 1);
  paintSignals();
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
        flow.step(1 / 24, wetness);
        minute = advance(minute, 1 / 24, 1);
        acc -= 1 / 24;
      }
      paintPeople(acc * 24);
      paintCars(flow, acc * 24);
      paintSignals();
    }
    updateWeather(1 - Math.exp(-dt * 1.85));
    elapsed += dt;
    if (elapsed > 0.65) {
      time();
      counters();
      elapsed = 0;
    }
    if (flight) {
      const k = Math.min(1, (now - flight.start) / 700),
        t = k * k * (3 - 2 * k);
      camera.position.lerpVectors(flight.from, flight.to, t);
      controls.target.lerpVectors(flight.old, flight.target, t);
      camera.zoom = T.MathUtils.lerp(flight.prev, flight.zoom, t);
      camera.updateProjectionMatrix();
      if (k === 1) flight = null;
    }
    controls.update(dt);
    const pos = anchor.clone().project(camera);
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
    if (quality === "baja") cache.render();
    else renderer.render(scene, camera);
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
