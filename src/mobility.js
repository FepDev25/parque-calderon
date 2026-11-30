import { managedStreet } from "./traffic.js";

export function mobilityPanel(
  panel,
  graph,
  flow,
  walkers,
  refreshScene,
  focusStreet,
) {
  panel.innerHTML = `<h2>Movilidad</h2>
    <canvas class="traffic-map" width="420" height="210" role="img" aria-label="Esquema de circulación con vehículos en movimiento"></canvas>
    <dl class="traffic-counts"><div><dt>Vehículos</dt><dd id="cars"></dd></div><div><dt>En espera</dt><dd id="queue"></dd></div><div><dt>A pie</dt><dd id="walking"></dd></div></dl>
    <div class="management"><label for="demand">Entrada de vehículos</label><select id="demand"><option value="baja">Baja</option><option value="normal">Normal</option><option value="alta">Alta</option></select></div>
    <div class="street"><button id="focus-street" aria-label="Acercar la vista a Benigno Malo">Benigno Malo ↗</button><span>Bolívar → Sucre</span><button id="closure"></button></div>
    <p id="restriction" role="status"></p><div class="history"><button id="undo">Deshacer</button><button id="baseline">Restaurar base</button></div>`;
  const find = (s) => panel.querySelector(s);
  function act(callback) {
    callback();
    update();
    refreshScene();
  }
  find("#demand").onchange = (e) =>
    act(() => flow.change({ demand: e.target.value }));
  find("#closure").onclick = () =>
    act(() => flow.change({ closed: !flow.settings.closed }));
  find("#focus-street").onclick = focusStreet;
  find("#undo").onclick = () => act(() => flow.undo());
  find("#baseline").onclick = () => act(() => flow.reset());
  const ctx = find("canvas").getContext("2d");
  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#e5e8db";
    ctx.fillRect(0, 0, 420, 210);
    ctx.setTransform(1, 0, 0, 1, 190, 41);
    ctx.fillStyle = "#c6d1b8";
    ctx.fillRect(7, 6, 83, 96);
    for (const l of graph.lanes) {
      const closed = flow.settings.closed && l.id === managedStreet;
      ctx.beginPath();
      l.line.points.forEach(([x, z], i) =>
        i ? ctx.lineTo(x, z) : ctx.moveTo(x, z),
      );
      ctx.strokeStyle = closed ? "#985234" : "#919d87";
      ctx.lineWidth = closed ? 4 : 3;
      ctx.setLineDash(closed ? [4, 3] : []);
      ctx.stroke();
      ctx.setLineDash([]);
      if (l.line.length > 32) {
        const mid = l.line.points[Math.floor((l.line.points.length - 1) / 2)],
          end = l.b.p;
        const x = mid[0] + (end[0] - mid[0]) * 0.44,
          z = mid[1] + (end[1] - mid[1]) * 0.44;
        ctx.save();
        ctx.translate(x, z);
        ctx.rotate(-Math.atan2(end[0] - mid[0], end[1] - mid[1]));
        ctx.beginPath();
        ctx.moveTo(-3, -2);
        ctx.lineTo(0, 2);
        ctx.lineTo(3, -2);
        ctx.strokeStyle = closed ? "#985234" : "#52614c";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }
    }
    for (const c of flow.cars) {
      ctx.save();
      ctx.translate(...c.pose.p);
      ctx.rotate(-c.pose.yaw);
      ctx.fillStyle = c.tour ? "#a82835" : c.taxi ? "#b07c22" : "#344f46";
      const width = Math.max(2.7, c.width * 1.55);
      const length = Math.max(4.7, c.length * 1.18);
      ctx.fillRect(-width / 2, -length / 2, width, length);
      ctx.restore();
    }
    ctx.fillStyle = "#57634f";
    ctx.font = "13px Georgia";
    ctx.fillText("Parque", 29, 51);
    ctx.fillText("Calderón", 24, 68);
    ctx.textAlign = "right";
    ctx.fillText("Catedral Nueva", -9, 64);
    ctx.textAlign = "left";
  }
  function update() {
    const { closed, demand, canUndo } = flow.settings;
    find("#cars").textContent = flow.cars.length;
    find("#queue").textContent = flow.cars.filter(
      (c) => !c.turn && !c.parked && c.speed < 0.35,
    ).length;
    find("#walking").textContent = walkers.filter(
      (p) => p.active !== false && p.walking,
    ).length;
    find("#demand").value = demand;
    find("#closure").textContent = closed ? "Reabrir" : "Restringir";
    find("#closure").setAttribute("aria-pressed", String(closed));
    const status = closed
      ? flow.draining
        ? "Salen los últimos vehículos del tramo."
        : "Tramo cerrado en la maqueta."
      : "Paso abierto en la maqueta.";
    if (find("#restriction").textContent !== status)
      find("#restriction").textContent = status;
    find("#undo").disabled = !canUndo;
    find("#baseline").disabled = !canUndo && !closed && demand === "normal";
    draw();
  }
  update();
  return update;
}
