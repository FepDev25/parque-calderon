import * as T from "three";
import {
  perimeter,
  clipToSite,
  clipSegment,
  polygonClipper,
  isSection,
} from "./site-boundary.js";
import { heritageBuilders } from "./heritage.js";
import { westBolivarWayIds } from "./bolivar-west-frontage.js";
import { bolivarWayIds, gobernacionEast } from "./bolivar-frontage.js";
import { municipalTrees, municipalWayIds } from "./municipal-block.js";
import {
  corderoWalkBack,
  sagrarioAccess,
  sagrarioPlanters,
  sagrarioTreeBed,
  sagrarioTrees,
} from "./cordero-frontage.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { seeded, sitePoint, theta } from "./geography.js";
import {
  roadHeight,
  sidewalkHeight,
  streetPlan,
  streetCrossings,
  sidewalkLevel,
  cathedralCenter,
} from "./streets.js";
export const wind = { phase: { value: 0 }, strength: { value: 0.025 } };
let rnd;
const tau = Math.PI * 2;
const boxG = new T.BoxGeometry(),
  cyls = new Map(),
  spheres = new Map(),
  arches = new Map();
const materials = new Map(),
  batches = new Map(),
  fixed = [],
  obj = new T.Object3D();
let landmark = "";
const q = new T.Quaternion(),
  up = new T.Vector3(0, 1, 0);
function mat(col, kind = "plain") {
  const key = col + kind;
  if (!materials.has(key)) {
    const m = new T.MeshStandardMaterial({
      color: col,
      transparent: kind === "canopy",
      opacity: kind === "canopy" ? 0.49 : 1,
      depthWrite: kind !== "canopy",
      roughness: 0.91,
      flatShading: kind === "leaf",
    });
    m.userData.kind = kind;
    m.userData.wettable = [
      "paving",
      "setts",
      "plaza-setts",
      "andesite",
      "sidewalk",
      "terracotta",
      "red-pavers",
      "bolivar-clay",
      "bolivar-setts",
    ].includes(kind);
    if (["#484d51", "#535651", "#fcf0cb"].includes(col)) {
      m.emissive.set("#ffc383");
      m.emissiveIntensity = 0;
      m.userData.lit = true;
    }
    if (kind !== "plain")
      m.onBeforeCompile = (sh) => {
        sh.vertexShader =
          "varying vec3 wp;\n" +
          sh.vertexShader.replace(
            "#include <project_vertex>",
            `#include <project_vertex>
    vec4 lp=vec4(transformed,1.);
    #ifdef USE_INSTANCING
    lp=instanceMatrix*lp;
    #endif
    wp=lp.xyz;`,
          );
        if (kind === "leaf") {
          sh.uniforms.windPhase = wind.phase;
          sh.uniforms.windStrength = wind.strength;
          sh.vertexShader =
            "uniform float windPhase; uniform float windStrength;\n" +
            sh.vertexShader.replace(
              "wp=lp.xyz;",
              `wp=lp.xyz;
            float gust=sin(windPhase+wp.x*.18+wp.z*.11)*smoothstep(1.,14.,wp.y)*windStrength;
            gl_Position+=projectionMatrix*modelViewMatrix*vec4(gust,0.,gust*.42,0.);`,
            );
        }
        sh.fragmentShader =
          "varying vec3 wp; float hashp(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n" +
          sh.fragmentShader.replace(
            "#include <color_fragment>",
            `#include <color_fragment>
    vec3 n=abs(normalize(cross(dFdx(wp),dFdy(wp))));
    vec2 uv=n.y>.69 ? wp.xz : vec2(n.x>n.z?wp.z:wp.x,wp.y);
    ${
      kind === "roof"
        ? `vec2 sheet=(n.x>n.z?wp.zx:wp.xz)/vec2(.36,.60);
     float mask=1.-smoothstep(.22,1.2,max(fwidth(sheet.x),fwidth(sheet.y)));
     float roll=cos(6.2831853*sheet.x),lip=smoothstep(.76,.98,fract(sheet.y));
     diffuseColor.rgb*=1.+mask*(.17*roll-.12*lip+.19*(hashp(floor(sheet))-.5));`
        : kind === "brick" || kind === "ashlar" || kind === "paving"
          ? `uv/=vec2(${kind === "ashlar" ? "1.18,.62" : kind === "brick" ? ".68,.30" : "1.2,.72"}); uv.x+=mod(floor(uv.y),2.)*.5;
    vec2 edge=min(fract(uv),1.-fract(uv)); vec2 aa=fwidth(uv);
    float mortar=1.-smoothstep(.035,.09+max(aa.x,aa.y)*.35,min(edge.x,edge.y)); float fade=1.-smoothstep(.45,1.6,max(aa.x,aa.y));
    diffuseColor.rgb*=1.+fade*((hashp(floor(uv))-.5)*.28 + mortar*${kind === "brick" ? ".26" : "-.28"});`
          : [
                "terracotta",
                "sidewalk",
                "setts",
                "red-pavers",
                "bolivar-clay",
                "bolivar-setts",
              ].includes(kind)
            ? `${["terracotta", "bolivar-clay", "bolivar-setts"].includes(kind) ? "uv=mat2(.7071,.7071,-.7071,.7071)*uv;" : ""}
    uv/=vec2(${kind === "terracotta" ? ".47,.47" : kind === "sidewalk" ? ".64,.56" : kind === "red-pavers" ? ".28,.16" : kind === "bolivar-clay" ? ".39,.39" : kind === "bolivar-setts" ? ".66,.42" : ".55,.32"});
    ${["setts", "red-pavers", "bolivar-setts"].includes(kind) ? "uv.x+=mod(floor(uv.y),2.)*.5;" : ""}
    vec2 edge=min(fract(uv),1.-fract(uv)); vec2 aa=fwidth(uv);
    float seam=1.-smoothstep(.022,.06+max(aa.x,aa.y)*.3,min(edge.x,edge.y));
    float fade=1.-smoothstep(.32,1.2,max(aa.x,aa.y));
    diffuseColor.rgb*=1.+fade*(.16*(hashp(floor(uv))-.5)+seam*${kind === "setts" || kind === "bolivar-setts" ? "-.18" : kind === "red-pavers" || kind === "bolivar-clay" ? ".11" : ".42"});`
            : kind === "municipal-marble"
              ? `vec2 grid=mat2(.7071,.7071,-.7071,.7071)*uv/.91;
    vec2 edge=min(fract(grid),1.-fract(grid));
    float detail=max(fwidth(grid.x),fwidth(grid.y));
    float fade=1.-smoothstep(.32,1.26,detail);
    float joint=1.-smoothstep(.011,.029+detail*.30,min(edge.x,edge.y));
    float stone=hashp(floor(grid));
    float vein=sin(uv.x*4.7+uv.y*2.45+sin(uv.x*3.3)*1.1+sin(uv.y*6.0)*.63);
    float stripe=pow(abs(vein),14.)*.115;
    diffuseColor.rgb*=1.+fade*((stone-.5)*.45-.15*joint+stripe);`
              : kind === "andesite"
                ? `vec2 grid=uv/vec2(.66,.55);
    vec2 edge=min(fract(grid),1.-fract(grid));
    float detail=max(fwidth(grid.x),fwidth(grid.y));
    float fade=1.-smoothstep(.26,1.12,detail);
    float seam=1.-smoothstep(.025,.06+detail*.28,min(edge.x,edge.y));
    float stone=hashp(floor(grid));
    diffuseColor.rgb*=1.+fade*((stone-.5)*.26-.13*seam);`
                : kind === "plaza-setts"
                  ? `vec2 grid=mat2(.7071,.7071,-.7071,.7071)*uv/.46;
    vec2 tile=abs(fract(grid)-.5);
    float edge=max(tile.x,tile.y), detail=max(fwidth(grid.x),fwidth(grid.y));
    float seam=smoothstep(.46,.50,edge);
    float inlay=1.-smoothstep(.126,.215,edge);
    float fade=1.-smoothstep(.22,.92,detail);
    diffuseColor.rgb*=1.+(hashp(floor(grid))-.5)*.24*fade-.16*seam*fade;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.63,.57,.44),inlay*fade*.8);`
                  : kind === "portal-stone"
                    ? `vec2 block=uv/vec2(1.35,.91); block.x+=mod(floor(block.y),2.)*.5;
    vec2 edge=min(fract(block),1.-fract(block));
    float width=max(fwidth(block.x),fwidth(block.y));
    float joint=1.-smoothstep(.013,.037+width*.3,min(edge.x,edge.y));
    float veinPhase=uv.x*.8+uv.y*2.9+.55*sin(uv.x*2.3+uv.y*.9);
    float vein=pow(abs(sin(veinPhase)),9.)*.08-.03*sin(veinPhase*.7);
    float shade=(hashp(floor(block))-.5)*.18+vein-.1*joint;
    diffuseColor.rgb*=1.+(1.-smoothstep(.35,1.1,width))*shade;`
                    : kind === "majolica"
                      ? `vec2 tile=uv/.18;
    vec2 edge=min(fract(tile),1.-fract(tile));
    float scale=max(fwidth(tile.x),fwidth(tile.y));
    float joint=1.-smoothstep(.025,.072+scale*.25,min(edge.x,edge.y));
    diffuseColor.rgb*=1.+(1.-smoothstep(.42,1.25,scale))*(.24*(hashp(floor(tile))-.5)+.22*joint);`
                      : kind === "portal-blocks"
                        ? `vec2 block=uv/vec2(.54,.235);
    block.x+=.5*mod(floor(block.y),2.);
    vec2 edge=min(fract(block),1.-fract(block));
    float scale=max(fwidth(block.x),fwidth(block.y));
    float mortar=1.-smoothstep(.026,.065+scale*.3,min(edge.x,edge.y));
    diffuseColor.rgb*=1.+(1.-smoothstep(.32,.94,scale))*(.32*(hashp(floor(block))-.5)-.24*mortar);`
                        : kind === "leaf"
                          ? `diffuseColor.rgb*=.89+.19*hashp(floor(wp.xz*3.));`
                          : kind === "bark"
                            ? `vec2 grain=uv*vec2(13.,6.);
    grain.x+=sin(grain.y*.61)*.51;
    float scale=max(fwidth(grain.x),fwidth(grain.y));
    float light=step(.69,hashp(floor(grain)));
    diffuseColor.rgb*=1.+(1.-smoothstep(.3,1.2,scale))*(.36*light-.22*hashp(floor(grain*1.3)));`
                            : ""
    }`,
          );
      };
    m.customProgramCacheKey = () => kind;
    materials.set(key, m);
  }
  return materials.get(key);
}
function add(g, col, pos, scale = [1, 1, 1], yaw = 0, kind = "plain", rot) {
  const m = mat(col, kind),
    key = g.uuid + m.uuid + landmark;
  if (!batches.has(key)) batches.set(key, { g, m, matrices: [], id: landmark });
  obj.position.set(...pos);
  obj.scale.set(...scale);
  obj.rotation.set(0, yaw, 0);
  if (rot) obj.quaternion.copy(rot);
  obj.updateMatrix();
  batches.get(key).matrices.push(obj.matrix.clone());
}
function box(x, y, z, w, h, d, col, yaw = 0, kind = "plain") {
  add(boxG, col, [x, y, z], [w, h, d], yaw, kind);
}
function cylinder(x, y, z, r, h, col, segments = 16, top = 1) {
  const key = segments + "/" + top;
  if (!cyls.has(key))
    cyls.set(key, new T.CylinderGeometry(top, 1, 1, segments));
  add(cyls.get(key), col, [x, y, z], [r, h, r]);
}
function ball(x, y, z, rx, ry, rz, col, kind = "plain", detail = 1) {
  if (!spheres.has(detail))
    spheres.set(detail, new T.IcosahedronGeometry(1, detail));
  add(spheres.get(detail), col, [x, y, z], [rx, ry, rz], rnd() * tau, kind);
}
function beam(a, b, r, col) {
  const v = new T.Vector3(...b).sub(new T.Vector3(...a));
  q.setFromUnitVectors(up, v.clone().normalize());
  add(
    boxG,
    col,
    a.map((v, i) => (v + b[i]) / 2),
    [r, v.length(), r],
    0,
    "plain",
    q,
  );
}
function poly(pts, y, col, kind = "plain") {
  const sh = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z)));
  const g = new T.ShapeGeometry(sh);
  g.rotateX(-Math.PI / 2);
  if (typeof y === "function") {
    const position = g.attributes.position;
    for (let i = 0; i < position.count; i++)
      position.setY(i, y([position.getX(i), position.getZ(i)]));
    g.computeVertexNormals();
  } else g.translate(0, y, 0);
  fixed.push({ g, m: mat(col, kind), id: landmark });
}
function tris(pts, col, kind) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pts.flat(), 3));
  g.computeVertexNormals();
  const m = mat(col, kind);
  m.side = T.DoubleSide;
  fixed.push({ g, m, id: landmark });
}
function roof(x, z, w, d, h, rise, col) {
  const e = 0.45,
    a = x - w / 2 - e,
    b = x + w / 2 + e,
    c = z - d / 2 - e,
    f = z + d / 2 + e,
    cut = Math.min(w, d) * 0.36;
  const A = [a, h, c],
    B = [b, h, c],
    C = [b, h, f],
    D = [a, h, f];
  const L = w > d ? [a + cut, h + rise, z] : [x, h + rise, c + cut],
    R = w > d ? [b - cut, h + rise, z] : [x, h + rise, f - cut];
  const p =
    w > d
      ? [A, L, R, A, R, B, B, R, C, C, R, L, C, L, D, D, L, A]
      : [A, L, B, B, L, R, B, R, C, C, R, D, D, R, L, D, L, A];
  tris(p, col, "roof");
  beam(L, R, 0.34, "#bc7f53");
}
const ivory = "#ecdbc0",
  stone = "#cba284",
  brick = "#b57656",
  shade = "#483e38",
  wood = "#694737",
  white = "#f3e7cd",
  blue = "#a7c8e0";
function archGeom(rise) {
  const key = rise.toFixed(2);
  if (arches.has(key)) return arches.get(key);
  const sh = new T.Shape();
  sh.moveTo(-0.5, 0);
  sh.lineTo(0.5, 0);
  sh.lineTo(0.5, rise);
  sh.absarc(0, rise, 0.5, 0, Math.PI, false);
  sh.closePath();
  const g = new T.ExtrudeGeometry(sh, {
    depth: 1,
    bevelEnabled: false,
    curveSegments: 10,
  });
  arches.set(key, g);
  return g;
}
// The facade faces +z before rotation. Layered extrusions give jambs and reveals physical depth.
function opening(x, y, z, w, h, yaw, trim = ivory, fill = shade, depth = 0.36) {
  const dx = Math.sin(yaw),
    dz = Math.cos(yaw);
  add(
    archGeom(Math.max(0.05, h / w - 0.5)),
    trim,
    [x, y, z],
    [w, w, depth],
    yaw,
  );
  const inset = w * 0.12,
    iw = w - 2 * inset;
  add(
    archGeom(Math.max(0.05, (h - inset * 1.4) / iw - 0.5)),
    fill,
    [x + dx * depth, y + inset * 0.32, z + dz * depth],
    [iw, iw, 0.06],
    yaw,
  );
}
// Extrude a masonry head around a semicircular opening. The soffit follows
// the same profile, with a separate stone finish on the surface of the vault.
function vaultedHead(x, z, yaw, r, spring, top, depth) {
  const profile = [
    [-r, top],
    [-r, spring],
  ];
  for (let i = 1; i <= 24; i++) {
    const angle = Math.PI * (1 - i / 24);
    profile.push([r * Math.cos(angle), spring + r * Math.sin(angle)]);
  }
  profile.push([r, top]);
  const g = new T.ExtrudeGeometry(
    new T.Shape(profile.map((p) => new T.Vector2(...p))),
    { depth, bevelEnabled: false },
  );
  const point = (u, y, v) => [
    x + u * Math.cos(yaw) + v * Math.sin(yaw),
    y,
    z - u * Math.sin(yaw) + v * Math.cos(yaw),
  ];
  add(g, brick, point(0, 0, -depth), [1, 1, 1], yaw, "brick");
  const lining = [];
  for (let i = 0; i < 24; i++) {
    const a = Math.PI * (1 - i / 24),
      b = Math.PI * (1 - (i + 1) / 24);
    const u = (r - 0.012) * Math.cos(a),
      y = spring + (r - 0.012) * Math.sin(a);
    const v = (r - 0.012) * Math.cos(b),
      h = spring + (r - 0.012) * Math.sin(b);
    const A = point(u, y, 0),
      B = point(v, h, 0);
    const C = point(v, h, -depth),
      D = point(u, y, -depth);
    lining.push(A, B, C, A, C, D);
  }
  tris(lining, "#a8715c", "portal-stone");
}

function archivolt(x, z, yaw, r, spring, width, depth, colors) {
  const point = (a, rr, offset) => [
    x + rr * Math.cos(a) * Math.cos(yaw) + offset * Math.sin(yaw),
    spring + rr * Math.sin(a),
    z - rr * Math.cos(a) * Math.sin(yaw) + offset * Math.cos(yaw),
  ];
  const courses = colors.map(() => []);
  for (let i = 0; i < 25; i++) {
    const a = (Math.PI * i) / 25,
      b = (Math.PI * (i + 1)) / 25;
    const A = point(a, r, depth),
      B = point(b, r, depth);
    const C = point(b, r + width, depth),
      D = point(a, r + width, depth);
    const E = point(a, r, -0.02),
      F = point(b, r, -0.02);
    const G = point(b, r + width, -0.02),
      H = point(a, r + width, -0.02);
    courses[(i * 7 + Math.floor(i / 3)) % colors.length].push(
      A,
      B,
      C,
      A,
      C,
      D,
      E,
      F,
      B,
      E,
      B,
      A,
      D,
      C,
      G,
      D,
      G,
      H,
    );
  }
  courses.forEach((course, i) => tris(course, colors[i]));
}
const roseStone = ["#c39581", "#ca9c89", "#c09783", "#d2a897", "#bd8d7a"];
const woodBronze = "#a68a58",
  doorGreen = "#273a3b";
function cathedralPortal({ x, z, span, r, spring, top, southern = false }) {
  const back = -10.6,
    depth = x - back,
    yaw = Math.PI / 2;
  vaultedHead(x, z, yaw, r, spring, top, depth);
  const pier = span / 2 - r;
  for (const side of [-1, 1]) {
    const columnZ = z + side * (r + pier / 2);
    if (southern && side > 0) {
      const wallEnd = z + span / 2,
        sideX = -6.95,
        sideR = 1.83,
        sideSpring = 3.63;
      vaultedHead(sideX, wallEnd, 0, sideR, sideSpring, top, pier);
      archivolt(sideX, wallEnd, 0, sideR, sideSpring, 0.36, 0.14, roseStone);
      for (const [a, b] of [
        [back, sideX - sideR],
        [sideX + sideR, x],
      ]) {
        box((a + b) / 2, top / 2, columnZ, b - a, top, pier, brick, 0, "brick");
        box(
          (a + b) / 2,
          0.99,
          columnZ,
          b - a,
          1.45,
          pier + 0.1,
          stone,
          0,
          "ashlar",
        );
      }
    } else {
      box(
        back + depth / 2,
        top / 2,
        columnZ,
        depth,
        top,
        pier,
        brick,
        0,
        "brick",
      );
      box(
        back + depth / 2,
        0.99,
        z + side * (r + 0.035),
        depth,
        1.45,
        0.23,
        stone,
        0,
        "ashlar",
      );
      box(
        back + depth / 2,
        spring - 0.18,
        z + side * (r + 0.035),
        depth,
        0.29,
        0.28,
        stone,
      );
      // The interior cheeks catch light before it reaches the recessed door.
      box(
        back + depth / 2,
        (spring + 1.65) / 2,
        z + side * (r + 0.025),
        depth - 0.04,
        spring - 1.65,
        0.08,
        "#c69f87",
        0,
        "portal-stone",
      );
    }
    const pierZ = z + side * (r + 0.37);
    box(
      x + 0.024,
      0.93,
      columnZ,
      0.11,
      1.37,
      pier - 0.04,
      "#c4a18a",
      0,
      "portal-stone",
    );
    box(x + 0.035, 1.03, pierZ, 0.24, 1.51, 0.86, "#c7a48d", 0, "portal-stone");
    box(
      x + 0.046,
      (spring + 1.6) / 2,
      pierZ,
      0.2,
      spring - 1.6,
      0.65,
      "#ceab92",
      0,
      "portal-stone",
    );
    for (const [y, w, h] of [
      [1.8, 0.93, 0.19],
      [spring - 0.28, 1.01, 0.55],
      [spring + 0.08, 1.13, 0.19],
    ])
      box(x + 0.13, y, pierZ, 0.39, h, w, stone);
  }
  archivolt(x, z, yaw, r - 0.025, spring, 0.18, 0.19, ["#d8b79e"]);
  archivolt(x, z, yaw, r + 0.155, spring, 0.55, 0.12, roseStone);
  archivolt(x, z, yaw, r + 0.705, spring, 0.16, 0.24, ["#b88870"]);

  const landing = sidewalkHeight + 0.12,
    stepRise = 0.155;
  box(
    back + depth / 2,
    landing / 2,
    z,
    depth,
    landing,
    2 * r,
    "#a69b8a",
    0,
    "setts",
  );
  const doorRadius = r * 0.39,
    doorSpring = spring - 0.95;
  const threshold = landing + 4 * stepRise;
  const doorX = back + 0.17;
  for (let i = 0; i < 4; i++) {
    const tread = 1.74 - i * 0.35,
      y = landing + stepRise * (i + 1);
    box(
      doorX + tread / 2,
      (y + landing) / 2,
      z,
      tread,
      y - landing,
      doorRadius * 2 + 0.59,
      "#a9a093",
      0,
      "ashlar",
    );
  }
  add(
    archGeom((doorSpring - threshold) / (2 * doorRadius)),
    doorGreen,
    [doorX, threshold, z],
    [2 * doorRadius, 2 * doorRadius, 0.11],
    yaw,
  );
  for (let i = 0; i < 5; i++) {
    const rr = doorRadius + 0.15 + (i * (r - doorRadius - 0.57)) / 5;
    const width = Math.min(0.48, (r - doorRadius - 0.57) / 5);
    const ringX = doorX + i * 0.22;
    const colors = i % 2 ? ["#b08e76", "#b79b83"] : ["#d0b39a", "#c4a78f"];
    archivolt(ringX, z, yaw, rr, doorSpring, width, 0.22, colors);
    for (const side of [-1, 1]) {
      const zz = z + side * (rr + width * 0.5);
      cylinder(
        ringX + 0.06,
        (doorSpring + threshold) / 2,
        zz,
        width * 0.49,
        doorSpring - threshold,
        colors[0],
        10,
      );
      box(
        ringX + 0.07,
        doorSpring - 0.13,
        zz,
        0.44,
        0.48,
        width * 1.12,
        colors[1],
      );
      box(
        ringX + 0.07,
        threshold + 0.15,
        zz,
        0.46,
        0.3,
        width * 1.12,
        colors[1],
      );
    }
  }
  const leafHeight = doorSpring - threshold;
  box(
    doorX + 0.13,
    (doorSpring + threshold) / 2,
    z,
    0.055,
    leafHeight,
    0.062,
    woodBronze,
  );
  const boss = new T.CircleGeometry(1, 12);
  boss.rotateY(yaw);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const zz = z + side * doorRadius * 0.51;
      const y = threshold + leafHeight * (0.13 + i * 0.245);
      box(
        doorX + 0.12,
        y,
        zz,
        0.05,
        leafHeight * 0.18,
        doorRadius * 0.68,
        "#53615b",
      );
      for (const [dy, dz, scale] of [
        [0, 0, 0.13],
        [0.15, 0.18, 0.065],
        [-0.15, -0.18, 0.065],
      ])
        add(
          boss,
          woodBronze,
          [doorX + 0.151, y + dy, zz + dz],
          [scale, scale, scale],
        );
    }
  }
  for (let i = 1; i < 8; i++) {
    const a = (i * Math.PI) / 8;
    beam(
      [doorX + 0.13, doorSpring, z],
      [
        doorX + 0.13,
        doorSpring + 0.88 * doorRadius * Math.sin(a),
        z + 0.88 * doorRadius * Math.cos(a),
      ],
      0.047,
      woodBronze,
    );
  }
}

function cathedral() {
  landmark = "nueva";
  const z = cathedralCenter;
  box(-56.05, 8, z, 90.9, 16, 47, brick, 0, "brick");
  box(-49.4, 17, z, 72.8, 12, 31, brick, 0, "brick");
  const apseX = -85.5,
    apseR = 15.45;
  cylinder(apseX, 18.9, z, apseR, 12.65, brick, 48);
  cylinder(apseX, 24.9, z, apseR + 0.42, 0.76, stone, 48);
  cylinder(apseX, 26.64, z, apseR, 2.79, "#a48366", 48, 0.56);
  for (let j = 0; j <= 8; j++) {
    const a = (-Math.PI * j) / 8,
      dx = Math.sin(a),
      dz = Math.cos(a);
    opening(
      apseX + dx * apseR,
      17.3,
      z + dz * apseR,
      2.65,
      5.55,
      a,
      stone,
      shade,
      0.35,
    );
  }
  roof(-48.4, z, 75.8, 33, 22.8, 6, "#92785f");
  for (const side of [-1, 1]) {
    const sz = z + side * 23.6,
      yaw = side === 1 ? 0 : Math.PI;
    for (let i = 0; i < 7; i++) {
      const x = -94 + i * 12.7;
      box(x, 9, sz, 1.65, 18, 1.6, stone);
      box(x, 3, sz, 2.3, 5.8, 2.15, brick, 0, "brick");
      opening(x + 5.8, 2.1, sz, 4.9, 10.3, yaw, stone);
      box(x + 5.8, 7, sz + side * 0.46, 0.23, 8, 0.15, ivory);
      opening(x + 5.8, 17, z + side * 15.6, 4.3, 5.7, yaw, stone);
    }
    for (const [y, d] of [
      [1, 48.2],
      [13.5, 48],
      [16, 48.8],
      [22, 32],
    ])
      box(
        y === 1 ? -56.3 : y === 22 ? -47 : -52,
        y,
        z,
        y === 1 ? 91.4 : y === 22 ? 79 : 100,
        0.65,
        d,
        stone,
      );
    roof(-53, z + side * 19.2, 93, 8.7, 16.2, 2.8, "#b7805d");
  }
  // Cross-vaults terminate in rounded masonry gables on the long side elevations.
  for (const side of [-1, 1]) {
    const yaw = side === 1 ? 0 : Math.PI;
    for (let i = 0; i < 7; i++) {
      const x = -93 + i * 12.65;
      for (const [sz, y, r, depth] of [
        [z + side * 23.75, 15, 6.3, 8],
        [z + side * 15.8, 22.1, 6.3, 14],
      ]) {
        if (i === 0 && y > 20) continue;
        const end = sz - side * depth,
          pts = [];
        for (let k = 0; k < 18; k++) {
          const a = (Math.PI * k) / 18,
            b = (Math.PI * (k + 1)) / 18;
          const A = [x + r * Math.cos(a), y + r * 0.88 * Math.sin(a), sz],
            B = [x + r * Math.cos(b), y + r * 0.88 * Math.sin(b), sz],
            C = [B[0], B[1], end],
            D = [A[0], A[1], end];
          pts.push(A, B, C, A, C, D);
          tris([[x, y, sz], B, A], brick, "brick");
          beam(A, B, 0.52, stone);
        }
        tris(pts, "#a18368", "roof");
        for (const j of [-1, 0, 1])
          opening(
            x + j * 1.35,
            y - 0.1,
            sz + side * 0.12,
            1.12,
            j === 0 ? 3.75 : 2.8,
            yaw,
            stone,
            shade,
            0.22,
          );
        const px = x + r;
        cylinder(px, y + 2, sz, 0.77, 4, brick, 8);
        cylinder(px, y + 4.85, sz, 1, 1.9, stone, 6, 0);
      }
    }
    const sx = -56,
      sz = z + side * 24.2;
    box(sx, 12.25, sz, 13, 24.5, 1.8, brick, 0, "brick");
    opening(sx, 1, sz + side * 0.95, 8.4, 11.3, yaw, stone, wood);
    opening(sx, 13, sz + side * 0.95, 9.15, 14.4, yaw, stone, shade, 0.5);
    for (const dx of [-1, 1])
      opening(
        sx + dx * 2.1,
        13.5,
        sz + side * 1.54,
        3.4,
        6.5,
        yaw,
        ivory,
        shade,
        0.1,
      );
    const disc = new T.CircleGeometry(2.85, 32);
    disc.rotateY(yaw);
    add(disc, ivory, [sx, 22.3, sz + side * 1.55]);
    for (let k = 0; k < 10; k++) {
      const a = (k * tau) / 10;
      add(
        disc,
        shade,
        [sx + 1.95 * Math.cos(a), 22.3 + 1.95 * Math.sin(a), sz + side * 1.58],
        [0.22, 0.22, 0.22],
      );
    }
  }
  for (const [x, r, base] of [
    [-82, 8.6, 28],
    [-58, 10.9, 32],
    [-32, 8.6, 28],
  ]) {
    cylinder(x, base - 4, z, r * 1.13, 9, brick, 32);
    cylinder(x, base + 0.2, z, r * 1.11, 1, stone, 32);
    cylinder(x, base + 3.1, z, r, 5.5, "#eee6d7", 32);
    for (let j = 0; j < 16; j++) {
      const a = (j * tau) / 16,
        dx = Math.sin(a),
        dz = Math.cos(a);
      if (x === -58)
        opening(
          x + dx * r * 1.11,
          base - 6.4,
          z + dz * r * 1.11,
          2.7,
          4.95,
          a,
          stone,
          shade,
          0.26,
        );
      opening(
        x + dx * r * 0.98,
        base + 1,
        z + dz * r * 0.98,
        1.55,
        3.25,
        a,
        white,
        "#484d51",
        0.16,
      );
    }
    cylinder(x, base + 6, z, r * 1.06, 0.85, white, 48);
    const spring = base + 6.3,
      H = r * 1.15;
    const profile = [];
    for (let k = 0; k <= 22; k++) {
      const a = ((k / 22) * Math.PI) / 2;
      profile.push(new T.Vector2(Math.cos(a) * r, Math.sin(a) * H));
    }
    add(new T.LatheGeometry(profile, 64), blue, [x, spring, z]);
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8;
      let prev;
      for (let k = 0; k <= 11; k++) {
        const b = ((k / 11) * Math.PI) / 2,
          p = [
            x + r * 1.013 * Math.cos(b) * Math.sin(a),
            spring + H * Math.sin(b),
            z + r * 1.013 * Math.cos(b) * Math.cos(a),
          ];
        if (prev) beam(prev, p, 0.68, "#336fa9");
        prev = p;
      }
    }
    const t = spring + H;
    cylinder(x, t + 0.35, z, 1.9, 0.7, white);
    cylinder(x, t + 2, z, 1.42, 2.8, white, 12);
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8;
      opening(
        x + 1.4 * Math.sin(a),
        t + 0.76,
        z + 1.4 * Math.cos(a),
        0.72,
        2.25,
        a,
        white,
        "#484d51",
        0.1,
      );
    }
    cylinder(x, t + 3.55, z, 1.73, 0.42, ivory, 16);
    cylinder(x, t + 4.65, z, 1.59, 1.8, blue, 12, 0.12);
    beam([x, t + 5.25, z], [x, t + 7.45, z], 0.17, "#a77b3f");
    beam([x, t + 6.73, z - 0.6], [x, t + 6.73, z + 0.6], 0.16, "#a77b3f");
  }
  for (const sz of [58.8, 91.2]) {
    box(-10, 34.2, sz, 14, 7, 13, brick, 0, "brick");
    for (const y of [33.2, 37.7]) box(-10, y, sz, 14.9, 0.7, 14.1, stone);
    for (const a of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
      const dx = Math.sin(a),
        dz = Math.cos(a),
        radius = Math.abs(dx) > 0.5 ? 7.1 : 6.6;
      opening(
        -10 + dx * radius,
        31.6,
        sz + dz * radius,
        5.4,
        5.75,
        a,
        stone,
        shade,
        0.32,
      );
    }
    const southern = sz > z;
    const span = southern ? 13.8 : 13;
    const center = southern ? sz + 0.4 : sz;
    box(-10, 21.85, sz, 14, 19.5, 13, brick, 0, "brick");
    cathedralPortal({
      x: -3,
      z: center,
      span,
      r: 3.42,
      spring: 6.4,
      top: 12.1,
      southern,
    });
    for (const [y, w] of [
      [12.1, 14.1],
      [15, 14.4],
      [23, 14.4],
      [29.6, 14.8],
      [31.4, 15.2],
    ])
      box(-10, y, sz, w, 0.75, w, stone);
    for (const off of [-5.45, 5.45])
      box(-2.7, 16, sz + off, 1, 29, 1.15, stone);
    for (const off of [-2.65, 2.65]) {
      opening(-2.55, 18, sz + off, 3.6, 7.4, Math.PI / 2, stone);
      opening(-10 + off, 18, sz + 6.65, 3.55, 7.4, 0, stone);
      opening(-10 + off, 18, sz - 6.65, 3.55, 7.4, Math.PI, stone);
    }
    for (let j = 0; j < 7; j++)
      box(-2.48, 28.3, sz - 5 + j * 1.65, 0.65, 1.45, 0.42, stone);
  }
  const front = -2.15;
  cathedralPortal({ x: front, z, span: 20, r: 6.08, spring: 8.25, top: 17 });
  box(-6.375, 21.5, z, 8.45, 9, 20, brick, 0, "brick");
  function disc(r, x, c) {
    const geom = new T.CircleGeometry(r, 48);
    geom.rotateY(Math.PI / 2);
    add(geom, c, [x, 21, z]);
  }
  disc(4.65, -1.7, stone);
  disc(3.88, -1.61, shade);
  for (let j = 0; j < 12; j++) {
    let a = (j * tau) / 12;
    beam(
      [-1.53, 21, z],
      [-1.53, 21 + 3.76 * Math.sin(a), z + 3.76 * Math.cos(a)],
      0.23,
      ivory,
    );
  }
  disc(0.85, -1.45, stone);
  box(-5.8, 26.9, z, 7.2, 3.5, 20, brick, 0, "brick");
  box(-5.8, 28.8, z, 7.8, 0.65, 20.6, stone);
  const ring = new T.TorusGeometry(0.82, 0.115, 5, 18);
  ring.rotateY(Math.PI / 2);
  for (const [radius, count, scale] of [
    [2.9, 14, 0.74],
    [1.57, 10, 0.54],
  ])
    for (let j = 0; j < count; j++) {
      const a = (tau * j) / count;
      add(
        ring,
        ivory,
        [-1.47, 21 + radius * Math.sin(a), z + radius * Math.cos(a)],
        [scale, scale, scale],
      );
    }
  for (const sz of [58.8, 91.2]) {
    box(-10, 38.03, sz, 13.6, 0.3, 12.8, "#9c795c");
    for (const d of [-1, 1]) {
      box(-10 + d * 6.85, 38.4, sz, 0.46, 0.95, 13.35, stone);
      box(-10, 38.4, sz + d * 6.45, 14, 0.95, 0.46, stone);
    }
  }
  for (const sz of [58.8, 91.2])
    for (const d of [-1, 1]) {
      for (const yy of [3.4, 11.2, 16.4, 26.5])
        box(-2.38, yy, sz + d * 5.45, 1.45, 0.6, 1.6, ivory);
      for (let k = 0; k < 8; k++)
        box(-2.25, 2 + k * 1.1, sz + d * 5.45, 0.8, 0.2, 1.25, "#af805e");
    }
  landmark = "";
}
const plasters = [
  "#e0c5a2",
  "#e2caa4",
  "#d7a988",
  "#e5dcca",
  "#cdbab0",
  "#e4cc9a",
  "#c7cccc",
];
const tiles = ["#b3704f", "#a9674b", "#b97a57", "#b68161", "#ad6d4c"];
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
function streetHouse(p, t) {
  const h = Number(t["building:levels"] || 2) * 3.4 + 1 + rnd() * 2.2,
    wall = pick(plasters),
    tile = pick(tiles),
    rim = "#e4cfb1";
  const xs = p.map((v) => v[0]),
    zs = p.map((v) => v[1]);
  const x = (Math.max(...xs) + Math.min(...xs)) / 2,
    z = (Math.max(...zs) + Math.min(...zs)) / 2;
  const area = p.reduce(
    (a, v, i) =>
      a + v[0] * p[(i + 1) % p.length][1] - v[1] * p[(i + 1) % p.length][0],
    0,
  );
  for (let i = 0; i < p.length; i++) {
    const [ax, az] = p[i],
      [bx, bz] = p[(i + 1) % p.length],
      len = Math.hypot(bx - ax, bz - az);
    if (len < 0.2) continue;
    const mx = (ax + bx) / 2,
      mz = (az + bz) / 2,
      yaw = -Math.atan2(bz - az, bx - ax),
      dx = (bx - ax) / len,
      dz = (bz - az) / len,
      nx = dz * Math.sign(area),
      nz = -dx * Math.sign(area);
    box(mx, h / 2, mz, len, h, 0.32, wall, yaw);
    box(mx, h - 0.25, mz, len + 0.6, 0.5, 0.85, rim, yaw);
    box(mx, 3.7, mz, len, 0.24, 0.5, rim, yaw);
    if (isSection(p[i], p[(i + 1) % p.length])) continue;
    const count = Math.floor(len / 3.45);
    for (let j = 0; j < count; j++) {
      const f = (j + 0.5) / count,
        wx = ax + f * (bx - ax),
        wz = az + f * (bz - az);
      for (let k = 0; k < Math.floor(h / 3.3); k++) {
        const wy = k === 0 ? 1.75 : 5.7 + (k - 1) * 3.25;
        box(wx + nx * 0.19, wy, wz + nz * 0.19, 1.8, 2.7, 0.27, rim, yaw);
        box(
          wx + nx * 0.35,
          wy,
          wz + nz * 0.35,
          1.38,
          2.38,
          0.09,
          k === 0 ? wood : "#535651",
          yaw,
        );
        box(
          wx + nx * 0.41,
          wy + 0.3,
          wz + nz * 0.41,
          1.4,
          0.12,
          0.08,
          rim,
          yaw,
        );
        if (k && j % 2 === 0) {
          box(
            wx + nx * 0.5,
            wy - 1.23,
            wz + nz * 0.5,
            2.12,
            0.23,
            1.02,
            rim,
            yaw,
          );
          box(
            wx + nx * 0.94,
            wy - 0.42,
            wz + nz * 0.94,
            2,
            0.12,
            0.1,
            shade,
            yaw,
          );
          for (let l = -2; l <= 2; l++)
            box(
              wx + nx * 0.94 + l * 0.4 * dx,
              wy - 0.84,
              wz + nz * 0.94 + l * 0.4 * dz,
              0.09,
              0.8,
              0.09,
              shade,
              yaw,
            );
        }
      }
    }
  }
  poly(p, h, tile, "roof");
  // A pitched perimeter allows a courtyard or flat inner roof on deep historic parcels.
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length],
      inset = (v) => [v[0] * 0.57 + x * 0.43, h + 2.5, v[1] * 0.57 + z * 0.43],
      A = [a[0], h + 0.1, a[1]],
      B = [b[0], h + 0.1, b[1]];
    tris([A, B, inset(a), B, inset(b), inset(a)], tile, "roof");
  }
  poly(
    p.map((v) => [v[0] * 0.57 + x * 0.43, v[1] * 0.57 + z * 0.43]),
    h + 2.49,
    tile,
    "roof",
  );
}
const heritage = heritageBuilders({
  box,
  add,
  beam,
  ball,
  roof,
  opening,
  cylinder,
  poly,
  tris,
});
const greens = [
  "#4b6444",
  "#556e43",
  "#617849",
  "#73814b",
  "#7d8954",
  "#506c4c",
  "#86915a",
];
let discGeometry;
function shadowDisc() {
  if (!discGeometry) {
    discGeometry = new T.CircleGeometry(1, 16);
    discGeometry.rotateX(-Math.PI / 2);
  }
  return discGeometry;
}
function tree(x, z, h, conifer = false) {
  const shadowGeo = shadowDisc();
  add(shadowGeo, "#788054", [x, 0.515, z], [h * 0.26, 1, h * 0.27]);
  const bark = "#77644c";
  cylinder(x, h * 0.27, z, h * 0.025, h * 0.54, bark, 8, 0.7);
  if (conifer) {
    if (!spheres.has(1)) spheres.set(1, new T.IcosahedronGeometry(1, 1));
    cylinder(x, h * 0.71, z, 0.18, h * 0.58, bark, 8, 0.45);
    const crownBase = 0.28 + rnd() * 0.14;
    for (let j = 0; j < 10; j++) {
      const y = h * (crownBase + ((0.93 - crownBase) * j) / 9),
        r = h * (0.175 - j * 0.013),
        angle = j * 0.76;
      for (let k = 0; k < 7; k++) {
        const a = (k * tau) / 7 + angle,
          dx = Math.sin(a),
          dz = Math.cos(a),
          length = r * (0.87 + 0.18 * rnd());
        beam(
          [x, y, z],
          [x + dx * length, y + 0.49, z + dz * length],
          0.13,
          bark,
        );
        for (let m = 1; m <= 3; m++) {
          const f = m / 3,
            rx = x + dx * length * f,
            rz = z + dz * length * f;
          add(
            spheres.get(1),
            greens[(j + k) % 4],
            [rx, y + 0.48 * f, rz],
            [length * 0.14, length * 0.12, length * 0.32],
            a,
            "leaf",
          );
        }
      }
    }
    cylinder(x, h * 0.975, z, h * 0.035, h * 0.1, greens[2], 8, 0);
    return;
  }
  const color = pick(greens),
    r = h * 0.32;
  for (let j = 0; j < 10; j++) {
    const a = j * 2.4,
      dist = r * Math.sqrt(j / 11),
      cx = x + Math.sin(a) * dist,
      cz = z + Math.cos(a) * dist,
      cy = h * (0.85 - j * 0.021) + rnd() * 0.55;
    if (j % 3 === 0) beam([x, h * 0.35, z], [cx, cy, cz], h * 0.027, bark);
    const rr = r * (0.63 + rnd() * 0.24);
    ball(cx, cy, cz, rr, rr * 1.12, rr, color, "leaf", 2);
    for (let k = 0; k < 10; k++) {
      const a = rnd() * tau,
        b = rnd() * Math.PI,
        leaf = rr * (0.22 + rnd() * 0.25);
      ball(
        cx + Math.cos(a) * Math.sin(b) * rr * 0.9,
        cy + Math.cos(b) * rr,
        cz + Math.sin(a) * Math.sin(b) * rr * 0.9,
        leaf,
        leaf * 0.85,
        leaf,
        pick([color, color, greens[4]]),
        "leaf",
        0,
      );
    }
  }
}
function palm(x, z, height) {
  cylinder(x, height * 0.49, z, 0.31, height * 0.98, "#897865", 12, 0.69);
  for (let j = 1; j < 12; j++)
    cylinder(x, (height * j) / 13, z, 0.32 - j * 0.006, 0.12, "#aa9477", 12);
  const blades = [];
  for (let j = 0; j < 16; j++) {
    const a = j * 2.4,
      dx = Math.sin(a),
      dz = Math.cos(a),
      r = height * (j % 2 ? 0.28 : 0.34);
    const spine = (t) => [
      x + dx * r * t,
      height + r * (0.85 * Math.sin(t * Math.PI) - t * 0.46),
      z + dz * r * t,
    ];
    for (let k = 0; k < 10; k++) {
      const t = k / 10,
        A = spine(t),
        B = spine((k + 1) / 10),
        reach = 0.12 + Math.sin(t * Math.PI) * 0.79;
      for (const sign of [-1, 1]) {
        blades.push(A, B, [
          B[0] + dz * sign * reach + dx * 0.43,
          B[1] - 0.49,
          B[2] - dx * sign * reach + dz * 0.43,
        ]);
      }
    }
  }
  tris(blades, "#576c40", "leaf");
}
function strip(a, b, w, y, col, kind = "plain") {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  box(
    (a[0] + b[0]) / 2,
    y,
    (a[1] + b[1]) / 2,
    len + 0.1,
    0.12,
    w,
    col,
    -Math.atan2(b[1] - a[1], b[0] - a[0]),
    kind,
  );
}
function park(ways, boundary) {
  landmark = "parque";
  poly(boundary, sidewalkHeight - 0.015, parkPaving, "andesite");
  function openSouthApron([x, z], radius = 14.65) {
    const dx = x - 54.6;
    if (Math.abs(dx) >= radius) return [x, z];
    return [x, Math.min(z, 103.5 - Math.sqrt(radius ** 2 - dx ** 2))];
  }
  const cx = 48.1,
    cz = 53.4,
    corners = [
      [9, 11],
      [47, 9],
      [89, 12],
      [92, 53],
      [92, 99],
      [50, 102],
      [10, 97],
      [8, 54],
    ];
  for (let j = 0; j < 8; j++) {
    const a = corners[j],
      b = corners[(j + 1) % 8],
      toward = (a, b, t) => a.map((n, i) => n + (b[i] - n) * t);
    let u = toward(a, b, 0.065),
      v = toward(b, a, 0.065);
    const inner = (t) => {
      const dx = t[0] - cx,
        dz = t[1] - cz,
        r = Math.hypot(dx, dz);
      return [cx + (dx / r) * 13.2, cz + (dz / r) * 13.2];
    };
    // Round the ends of the parterres and insert a narrow curving garden walk.
    const roundBed = (pts) => {
      const shape = new T.Shape();
      const last = pts.at(-1);
      shape.moveTo((last[0] + pts[0][0]) / 2, (last[1] + pts[0][1]) / 2);
      pts.forEach((p, i) => {
        const next = pts[(i + 1) % pts.length];
        const before = toward(p, pts[(i + pts.length - 1) % pts.length], 0.12),
          after = toward(p, next, 0.12);
        shape.lineTo(...before);
        shape.quadraticCurveTo(...p, ...after);
      });
      return shape.getPoints(6).map((v) => [v.x, v.y]);
    };
    const mid = toward(u, v, 0.5),
      ridge = new T.QuadraticBezierCurve(
        new T.Vector2(...toward(inner(u), u, 0.54)),
        new T.Vector2(...toward(inner(mid), mid, 0.91)),
        new T.Vector2(...toward(inner(v), v, 0.6)),
      )
        .getPoints(9)
        .map((v) => [v.x, v.y]);
    const inside = ridge.map((p) => toward(p, [cx, cz], 0.04)),
      outside = ridge.map((p) => toward(p, [cx, cz], -0.04));
    for (const bed of [
      [inner(u), ...inside, inner(v)],
      [u, v, ...outside.toReversed()],
    ]) {
      const outline = roundBed(bed);
      // Let the two south parterres terminate against the paved semicircle.
      const lawn =
        j === 4 || j === 5
          ? outline.flatMap((p, i) => {
              const end = outline[(i + 1) % outline.length];
              const count = Math.max(1, Math.ceil(separation(p, end) / 1.45));
              return Array.from({ length: count }, (_, k) =>
                openSouthApron(mixPoint(p, end, k / count)),
              );
            })
          : outline;
      poly(lawn, 0.4, pick(["#84945b", "#8b9c63", "#829259"]));
      for (let k = 0; k < lawn.length; k++) {
        const next = lawn[(k + 1) % lawn.length];
        if (Math.hypot(next[0] - lawn[k][0], next[1] - lawn[k][1]) > 0.04)
          strip(lawn[k], next, 0.24, 0.43, "#bbaa8f");
      }
    }
    const plantingAllowed = (p) =>
      Math.min(...ridge.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))) > 2 &&
      Math.hypot(p[0] - 71, p[1] - 20) > 4.1 &&
      Math.hypot(p[0] - 48, p[1] - 12) > 5.2;
    for (let k = 0; k < 4; k++) {
      let edge = toward(u, v, 0.15 + rnd() * 0.7),
        pt = toward(inner(edge), edge, 0.28 + rnd() * 0.62);
      if (
        Math.hypot(pt[0] - 71, pt[1] - 20) > 6 &&
        Math.hypot(pt[0] - 48, pt[1] - 12) > 7 &&
        plantingAllowed(pt)
      )
        tree(...openSouthApron(pt, 17.2), 8 + rnd() * 5.7);
    }
    for (let k = 0; k < 19; k++) {
      const t = toward(u, v, rnd()),
        pt = toward(inner(t), t, rnd() * 0.75 + 0.18);
      if (plantingAllowed(pt))
        ball(
          pt[0],
          0.78,
          openSouthApron(pt, 15.4)[1],
          0.63,
          0.5,
          0.72,
          pick(greens),
          "leaf",
          1,
        );
    }
  }
  const clipPark = polygonClipper(boundary);
  for (const w of ways.filter(
    (w) =>
      w.t.highway === "footway" &&
      w.t.footway !== "crossing" &&
      w.id.startsWith("12965139"),
  )) {
    const pts = w.p.map(sitePoint);
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (length < 0.05) continue;
      const x = ((a[1] - b[1]) * 1.425) / length,
        z = ((b[0] - a[0]) * 1.425) / length;
      const path = clipPark(
        [
          [a[0] + x, a[1] + z],
          [b[0] + x, b[1] + z],
          [b[0] - x, b[1] - z],
          [a[0] - x, a[1] - z],
        ],
        0.18,
      );
      if (path.length >= 3)
        poly(path, sidewalkHeight + 0.003, "#c4c2ba", "andesite");
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) * tau) / 16,
      x = cx + Math.sin(a) * 12.5,
      z = cz + Math.cos(a) * 12.5;
    box(x, 0.96, z, 2.8, 0.3, 0.62, wood, a);
    box(
      x + Math.sin(a) * 0.31,
      1.38,
      z + Math.cos(a) * 0.31,
      2.8,
      0.48,
      0.14,
      wood,
      a,
    );
    for (const side of [-1, 1])
      box(
        x + Math.cos(a) * side,
        0.65,
        z - Math.sin(a) * side,
        0.18,
        0.6,
        0.48,
        shade,
        a,
      );
    if (i % 2 === 0) {
      const lx = cx + Math.sin(a) * 15,
        lz = cz + Math.cos(a) * 15;
      cylinder(lx, 2.2, lz, 0.13, 3.7, shade, 8, 0.6);
      for (const sign of [-1, 1]) {
        const x = lx + sign * 1.04 * Math.cos(a),
          z = lz - sign * 1.04 * Math.sin(a);
        beam([lx, 4.08, lz], [x, 4.08, z], 0.13, "#4c6254");
        cylinder(x, 3.96, z, 0.36, 0.27, "#46564b", 6, 0.25);
        cylinder(x, 3.61, z, 0.2, 0.46, "#fcf0cb", 6, 1.52);
      }
    }
  }
  // The araucarias rise from the central planted island inside the pedestrian ring.
  cylinder(cx, 0.52, cz, 9.7, 0.42, "#a99c83", 8);
  cylinder(cx, 0.76, cz, 9.25, 0.14, "#78834d", 8);
  for (const [dx, dz, h] of [
    [-5.6, -4.6, 18.7],
    [5.1, -5.2, 19.9],
    [-5.7, 4.5, 20.2],
    [5.3, 5.1, 18.1],
    [-0.4, -7.8, 21.3],
    [7.65, 0.25, 17.4],
    [0.2, 7.8, 19.4],
    [-7.7, 0.1, 21.8],
  ])
    tree(cx + dx, cz + dz, h, true);
  palm(68, 89, 12.5);
  palm(18, 68, 11.8);
  palm(82, 32, 10.9);
  const gazebo = ways
    .find((w) => w.id === "1271376411")
    .p.slice(0, -1)
    .map(sitePoint);
  const gx =
    (Math.min(...gazebo.map((p) => p[0])) +
      Math.max(...gazebo.map((p) => p[0]))) /
    2;
  const gz =
    (Math.min(...gazebo.map((p) => p[1])) +
      Math.max(...gazebo.map((p) => p[1]))) /
    2;
  cylinder(gx, 0.65, gz, 4.33, 0.8, "#b4a38d", 8);
  cylinder(gx, 1.12, gz, 4.15, 0.23, stone, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8,
      b = ((i + 1) * tau) / 8,
      x = gx + 3.7 * Math.sin(a),
      z = gz + 3.7 * Math.cos(a);
    cylinder(x, 2.82, z, 0.1, 3.48, "#415756", 8);
    if (i !== 4)
      beam(
        [x, 2, z],
        [gx + 3.7 * Math.sin(b), 2, gz + 3.7 * Math.cos(b)],
        0.12,
        "#415756",
      );
  }
  cylinder(gx, 4.73, gz, 4.63, 0.37, "#536965", 8);
  cylinder(gx, 5.64, gz, 4.64, 1.62, "#65817d", 8, 0.13);
  cylinder(gx, 6.58, gz, 0.21, 0.45, "#485755", 8, 0);
  // Single basin in the northeast quadrant, visible in the survey photograph.
  cylinder(71, 0.61, 20, 3.22, 0.65, "#917e6a", 32);
  cylinder(71, 0.97, 20, 2.87, 0.13, "#749e9a", 32);
  cylinder(71, 1.48, 20, 0.42, 1.02, "#ac9b80", 12, 0.61);
  cylinder(71, 2.05, 20, 0.65, 0.2, "#bcac91", 16);
  cylinder(cx, 0.87, cz, 3.15, 0.32, "#c5b59a", 32);
  cylinder(cx, 1.08, cz, 2.6, 0.35, "#ac9981", 32);
  for (const [y, w, h] of [
    [1.35, 3.7, 0.6],
    [2, 2.9, 0.8],
    [3.4, 2.25, 2.55],
    [4.8, 2.9, 0.4],
  ])
    box(cx, y, cz, w, h, w, stone);
  const bronze = "#454b3c";
  // Kneeling figure, raised flag and stepped pedestal, viewed against the araucarias.
  const flagTop = [cx - 0.78, 8.68, cz + 0.12];
  beam([cx + 0.72, 5.09, cz], [cx + 0.37, 5.34, cz], 0.4, bronze);
  beam([cx + 0.37, 5.34, cz], [cx, 5.95, cz], 0.43, bronze);
  beam([cx - 0.83, 5.19, cz], [cx - 0.46, 5.87, cz], 0.4, bronze);
  beam([cx - 0.46, 5.87, cz], [cx + 0.03, 5.85, cz], 0.47, bronze);
  ball(cx, 6.39, cz, 0.49, 0.79, 0.32, bronze);
  ball(cx + 0.13, 7.27, cz, 0.31, 0.38, 0.28, bronze);
  beam([cx - 0.19, 6.76, cz], [cx - 0.66, 7.74, cz + 0.12], 0.21, bronze);
  beam([cx + 0.34, 6.81, cz], [cx + 0.62, 6.03, cz + 0.19], 0.22, bronze);
  beam([cx + 0.06, 5.12, cz + 0.12], flagTop, 0.095, bronze);
  tris(
    [
      flagTop,
      [cx - 1.18, 7.94, cz + 0.18],
      [cx - 1.54, 6.49, cz + 0.35],
      flagTop,
      [cx - 1.54, 6.49, cz + 0.35],
      [cx - 0.49, 7.3, cz + 0.12],
    ],
    bronze,
  );
  box(cx, 3.51, cz + 1.15, 1.06, 1.32, 0.1, bronze);
  for (let j = 0; j < 8; j++) {
    const a = (tau * j) / 8,
      b = (tau * (j + 1)) / 8,
      r = 4.21;
    const foot = (t) => [cx + Math.sin(t) * r, 1.08, cz + Math.cos(t) * r];
    const A = foot(a),
      B = foot(b);
    beam([A[0], 1.94, A[2]], [B[0], 1.94, B[2]], 0.095, "#464c42");
    for (let k = 0; k < 6; k++) {
      const t = k / 6,
        px = A[0] + (B[0] - A[0]) * t,
        pz = A[2] + (B[2] - A[2]) * t;
      beam([px, 0.91, pz], [px, 2.07, pz], 0.071, "#464c42");
    }
  }
  landmark = "";
}
const parkPaving = "#bcbdb5";
const walkFinishes = {
  park: [parkPaving, "andesite"],
  clay: ["#aa7d6a", "terracotta"],
  "bolivar-clay": ["#9f7667", "bolivar-clay"],
  "red-pavers": ["#a27368", "red-pavers"],
  terracotta: ["#a76651", "terracotta"],
  stone: ["#a4a29b", "sidewalk"],
  plaza: ["#77756d", "plaza-setts"],
};
const mixPoint = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const separation = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function flatRibbon(a, b, width) {
  const length = separation(a, b);
  if (length < 0.01) return [];
  const x = ((a[1] - b[1]) * width) / (2 * length),
    z = ((b[0] - a[0]) * width) / (2 * length);
  return [
    [a[0] + x, a[1] + z],
    [b[0] + x, b[1] + z],
    [b[0] - x, b[1] - z],
    [a[0] - x, a[1] - z],
  ];
}

function parkInlays(boundary) {
  const clip = polygonClipper(boundary);
  // The Sucre apron has a full inner circle and arcs opening onto the kerb.
  // The Benigno Malo apron repeats the curves on the adjoining quadrant.
  for (const [x, z, radii, start, end] of [
    [54.6, 103.5, [3.2], 0, tau],
    [54.6, 103.5, [6.1, 10.5, 13.2], -Math.PI, 0],
    [8.15, 86.8, [4.7, 9.1], -Math.PI / 2, Math.PI / 2],
  ]) {
    for (const radius of radii) {
      const count = Math.ceil(((end - start) * radius) / 0.5);
      const at = (index, r) => {
        const a = start + ((end - start) * index) / count;
        return [x + r * Math.cos(a), z + r * Math.sin(a)];
      };
      for (let i = 0; i < count; i++) {
        const face = clip(
          [
            at(i, radius - 0.12),
            at(i + 1, radius - 0.12),
            at(i + 1, radius + 0.12),
            at(i, radius + 0.12),
          ],
          0.25,
        );
        if (face.length >= 3)
          poly(
            face,
            sidewalkHeight + 0.009,
            i % 5 === 0 ? "#b78c70" : "#bf9474",
            "portal-stone",
          );
      }
    }
  }
}

function streetscape(ways, streets) {
  const west = polygonClipper([
    [-116, 42],
    [-70.8, 42],
    [-70.8, 121],
    [-116, 121],
  ]);
  const east = polygonClipper([
    [-70.8, 42],
    [5, 42],
    [5, 121],
    [-70.8, 121],
  ]);
  for (const [clip, finish] of [
    [west, "plaza"],
    [east, "terracotta"],
  ])
    poly(
      clip(streets.cathedralBoundary),
      (p) => sidewalkLevel(p) - 0.008,
      ...walkFinishes[finish],
    );

  // Match the shared stone surface beneath the flower stalls to the street.
  poly(
    [
      [-106.6, 108.1],
      [-77, 108.9],
      [-77, 122.1],
      [-86.5, 126.1],
      [-106.6, 126.1],
    ],
    (p) => sidewalkLevel(p) - 0.012,
    ...walkFinishes.plaza,
  );
  for (const { points, finish } of streets.carriageways)
    poly(
      points,
      roadHeight,
      finish === "plaza"
        ? "#626464"
        : finish === "bolivar-setts"
          ? "#776f69"
          : "#777671",
      finish === "plaza" ? "plaza-setts" : finish,
    );
  for (const { points, finish, level = sidewalkLevel } of streets.walks)
    poly(points, level, ...walkFinishes[finish]);

  const crossings = streetCrossings(ways);
  const posts = [];
  for (const {
    edge,
    lip,
    backs,
    finish,
    bollards,
    municipal,
    level = sidewalkLevel,
  } of streets.curbs) {
    for (let i = 1; i < edge.length; i++) {
      const top = clipToSite([edge[i - 1], edge[i], lip[i], lip[i - 1]]);
      if (top.length >= 3)
        poly(
          top,
          (p) => level(p) + 0.003,
          finish === "plaza" ? "#969187" : "#c4b8a7",
        );
      const segment = clipSegment(edge[i - 1], edge[i]);
      if (!segment) continue;
      const [a, b] = segment;
      const A = [a[0], roadHeight, a[1]],
        B = [b[0], roadHeight, b[1]];
      const C = [b[0], level(b), b[1]],
        D = [a[0], level(a), a[1]];
      tris([A, B, C, A, C, D], "#7e7165");

      if (finish !== "plaza") {
        const paint = clipToSite([
          mixPoint(edge[i - 1], lip[i - 1], -0.8),
          mixPoint(edge[i], lip[i], -0.8),
          mixPoint(edge[i], lip[i], -1.55),
          mixPoint(edge[i - 1], lip[i - 1], -1.55),
        ]);
        if (paint.length >= 3) poly(paint, roadHeight + 0.004, "#b99a57");
      }
      if (municipal) {
        const band = clipToSite([
          mixPoint(edge[i - 1], lip[i - 1], 1.1),
          mixPoint(edge[i], lip[i], 1.1),
          mixPoint(edge[i], lip[i], 4.1),
          mixPoint(edge[i - 1], lip[i - 1], 4.1),
        ]);
        if (band.length >= 3)
          poly(band, sidewalkHeight + 0.004, "#a39c8e", "sidewalk");
      }
      if (finish === "park") {
        const insetA = mixPoint(edge[i - 1], backs[i - 1], 0.31);
        const insetB = mixPoint(edge[i], backs[i], 0.31);
        const guide = clipToSite(flatRibbon(insetA, insetB, 0.34));
        if (guide.length >= 3)
          poly(guide, sidewalkHeight + 0.012, "#d0ccc0", "sidewalk");
        const length = separation(insetA, insetB);
        if (length > 0.12) {
          const dx = (insetB[0] - insetA[0]) / length,
            dz = (insetB[1] - insetA[1]) / length;
          for (const offset of [-0.102, -0.034, 0.034, 0.102]) {
            const rail = flatRibbon(
              [insetA[0] - dz * offset, insetA[1] + dx * offset],
              [insetB[0] - dz * offset, insetB[1] + dx * offset],
              0.021,
            );
            const clipped = clipToSite(rail);
            if (clipped.length >= 3)
              poly(clipped, sidewalkHeight + 0.017, "#b2b1a6");
          }
        }
      }
    }

    if (!bollards) continue;
    const length = separation(edge[0], edge.at(-1));
    const spacing = bollards === "iron" ? 2.12 : 3.05;
    const count = Math.max(0, Math.round(length / spacing));
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) / count;
      const point = mixPoint(
        mixPoint(edge[0], edge.at(-1), t),
        mixPoint(lip[0], lip.at(-1), t),
        2.05,
      );
      if (
        !clipSegment(point, [point[0] + 0.005, point[1]], 0.23) ||
        posts.some((p) => separation(p, point) < spacing * 0.58) ||
        crossings.some(
          ({ center, half }) => separation(center, point) < half + 1.6,
        )
      )
        continue;
      posts.push(point);
      const [x, z] = point,
        y = sidewalkLevel(point);
      if (bollards === "iron") {
        cylinder(x, y + 0.25, z, 0.16, 0.49, "#414848", 8, 0.77);
        cylinder(x, y + 0.5, z, 0.12, 0.06, "#687270", 8, 0.65);
      } else {
        box(x, y + 0.055, z, 0.45, 0.11, 0.45, "#66665b");
        box(x, y + 0.17, z, 0.32, 0.18, 0.32, "#55564f");
        box(x, y + 0.29, z, 0.45, 0.075, 0.45, "#78776a");
      }
    }
  }

  const parkClip = polygonClipper(streets.parkBoundary);
  for (const {
    center: [x, z],
    across: [dx, dz],
    half,
    park,
  } of crossings) {
    for (let j = -2; j <= 2; j++) {
      box(
        x + (dx * j * half) / 2.5,
        roadHeight + 0.008,
        z + (dz * j * half) / 2.5,
        0.43,
        0.012,
        2.4,
        "#d9d6c6",
        -Math.atan2(dz, dx),
      );
    }
    if (!park) continue;
    const pad = parkClip(
      flatRibbon(
        [x + dx * 3.25, z + dz * 3.25],
        [x + dx * 5.2, z + dz * 5.2],
        0.53,
      ),
      0.22,
    );
    if (pad.length >= 3)
      poly(pad, sidewalkHeight + 0.018, "#cfcbc1", "sidewalk");
  }
  parkInlays(streets.parkBoundary);

  // Santa Ana and the pedestrian continuation at the flower market are shared paving.
  for (const way of ways.filter((w) => w.t.highway === "pedestrian")) {
    const points = way.p.map(sitePoint);
    const santaAna = way.id === "48903210";
    const flowerMarket = way.id === "49217113";
    if (santaAna)
      points.forEach((p) => {
        p[1] = Math.min(p[1], 48.55);
      });
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]];
      const surface = clipToSite(
        flatRibbon(a, b, santaAna ? 6.05 : flowerMarket ? 10.1 : 3.2),
      );
      if (surface.length >= 3)
        poly(
          surface,
          roadHeight - 0.002,
          flowerMarket ? "#817b6c" : "#797870",
          flowerMarket ? "plaza-setts" : "sidewalk",
        );
      if (!santaAna) continue;
      for (const [offset, width] of [
        [-2.28, 0.13],
        [-1.88, 0.11],
      ]) {
        const border = clipToSite(
          flatRibbon([a[0], a[1] + offset], [b[0], b[1] + offset], width),
        );
        if (border.length >= 3) poly(border, roadHeight + 0.001, "#b1a79a");
      }
    }
  }
}

function streetPlanting(streets) {
  // Separate seed so the street furnishings don't reshuffle the park or the houses.
  rnd = seeded(2058);
  function canopy(x, z, floor, height, spread) {
    const trunk = "#79634e";
    cylinder(
      x,
      floor + height * 0.32,
      z,
      height * 0.031,
      height * 0.64,
      trunk,
      9,
      0.6,
    );
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4,
        r = spread * (0.26 + rnd() * 0.35);
      const u = x + Math.cos(a) * r,
        v = z + Math.sin(a) * r;
      const y = floor + height * (0.72 + 0.22 * rnd());
      beam([x, floor + height * 0.4, z], [u, y, v], height * 0.018, trunk);
      const shade =
        greens[(i + Math.floor(rnd() * greens.length)) % greens.length];
      ball(
        u,
        y,
        v,
        spread * 0.66,
        height * 0.2,
        spread * 0.62,
        shade,
        "leaf",
        1,
      );
    }
  }
  const branch = new T.CylinderGeometry(0.57, 1, 1, 8);
  function forkedCanopy(x, z, floor, height, spread) {
    function limb(a, b, thickness) {
      const delta = new T.Vector3(...b).sub(new T.Vector3(...a));
      const length = delta.length();
      q.setFromUnitVectors(up, delta.normalize());
      add(
        branch,
        "#736050",
        a.map((value, i) => (value + b[i]) * 0.5),
        [thickness, length + 0.02, thickness],
        0,
        "bark",
        q,
      );
    }
    const knee = [x - 0.06, floor + height * 0.14, z + 0.05];
    const fork = [x + 0.02, floor + height * 0.34, z + 0.11];
    limb([x, floor, z], knee, height * 0.047);
    limb(knee, fork, height * 0.035);
    for (let j = 0; j < 6; j++) {
      const turn = j * 2.4 + rnd() * 0.42;
      const u = Math.cos(turn);
      const v = Math.sin(turn);
      const elbow = [
        fork[0] + u * spread * 0.36,
        floor + height * (0.51 + rnd() * 0.08),
        z + v * spread * 0.46,
      ];
      const tip = [
        fork[0] + u * spread * 0.72,
        floor + height * (0.76 + rnd() * 0.14),
        z + v * spread * 0.76,
      ];
      limb(fork, elbow, height * (0.017 + rnd() * 0.009));
      limb(elbow, tip, height * 0.013);
      for (let k = 0; k < 4; k++) {
        const end = [
          tip[0] + (rnd() - 0.57) * spread * 0.95,
          tip[1] + rnd() * height * 0.12,
          tip[2] + (rnd() - 0.5) * spread * 1.23,
        ];
        const size = spread * (0.2 + rnd() * 0.23);
        limb(tip, end, height * 0.006);
        const shade = pick(greens);
        ball(...end, size, size * 0.68, size * 0.96, shade, "leaf", 2);
        for (let m = 0; m < 4; m++) {
          const a = (j + k + m) * 2.4;
          ball(
            end[0] + Math.cos(a) * size * 0.8,
            end[1] + (rnd() - 0.5) * size * 0.83,
            end[2] + Math.sin(a) * size * 0.8,
            size * 0.44,
            size * 0.34,
            size * 0.44,
            pick([shade, shade, greens[2], greens[3]]),
            "leaf",
            1,
          );
        }
      }
    }
  }
  function treeBed(x, z, w, d, height, spread, hedge = true, grow = canopy) {
    const floor = sidewalkLevel([x, z]);
    box(x, floor + 0.11, z, w, 0.23, d, "#9e9684", 0, "ashlar");
    box(x, floor + 0.24, z, w - 0.13, 0.04, d - 0.13, "#66624c");
    if (hedge) {
      for (const sign of [-1, 1]) {
        for (const t of [-0.32, 0, 0.32]) {
          ball(
            x + t * w,
            floor + 0.41,
            z + sign * d * 0.32,
            w * 0.19,
            0.34,
            d * 0.23,
            pick(greens),
            "leaf",
          );
        }
      }
    }
    grow(x, z, floor + 0.23, height, spread);
  }
  // Place the tree pits off the actual curb and clear of the frontage volumes.
  for (const { x, z, spread } of municipalTrees(streets.curbs)) {
    const w = 2.7,
      d = 1.55,
      y = sidewalkHeight;
    treeBed(x, z, w, d, 5.25 + rnd() * 0.63, spread);
    const iron = "#535d52";
    for (const side of [-1, 1]) {
      const front = z + (side * d) / 2;
      box(x, y + 0.28, front, w, 0.053, 0.047, iron);
      box(x, y + 0.52, front, w, 0.053, 0.047, iron);
      for (let i = 0; i <= 6; i++) {
        const p = x + (i / 6 - 0.5) * w;
        box(p, y + 0.39, front, 0.046, 0.27, 0.06, iron);
        if (i < 6)
          beam([p, y + 0.29, front], [p + w / 6, y + 0.51, front], 0.033, iron);
      }
      box(x + (side * w) / 2, y + 0.49, z, 0.052, 0.057, d, iron);
    }
  }
  // Court forecourt, flower market and planted pocket north of Bolívar.
  const forecourt = [
    [114.7, 119.0],
    [121.4, 116.7],
    [155, 116.0],
    [155, 120.85],
    [120.4, 121.08],
    [113.8, 126.1],
  ];
  poly(clipToSite(forecourt), 0.41, "#bd9d8c", "sidewalk");
  for (let i = 1; i <= 2; i++) {
    const [a, b] = [forecourt[i - 1], forecourt[i]];
    const rise = [[...a], [...b]].map(([x, z]) => [x, 0.41, z]);
    tris(
      [
        [a[0], sidewalkHeight, a[1]],
        [b[0], sidewalkHeight, b[1]],
        rise[1],
        [a[0], sidewalkHeight, a[1]],
        rise[1],
        rise[0],
      ],
      "#84776b",
    );
  }
  treeBed(125.5, 117.4, 2.4, 2.0, 4.65, 2.65, false);
  for (const x of [121.8, 130.6]) {
    box(x, 0.84, 119.2, 2.55, 0.16, 0.53, "#6f503d");
    box(x, 1.16, 119.43, 2.55, 0.39, 0.1, "#72533d");
    for (const offset of [-0.93, 0.93])
      box(x + offset, 0.55, 119.2, 0.095, 0.46, 0.5, "#55554e");
  }
  treeBed(-102.5, 111.4, 2.8, 2.18, 7.3, 3.55);
  treeBed(-82.5, 114.5, 2.6, 2.05, 6.6, 3.05);
  treeBed(91.75, -17, 1.72, 3.45, 4.55, 1.78);
  // In the August panorama the street trees shade the walk outside the fence.
  for (const [x, z, height, spread] of sagrarioTrees) {
    const { width: w, depth: d } = sagrarioTreeBed;
    treeBed(x, z, w, d, height, spread, true, forkedCanopy);
    const y = sidewalkHeight;
    const iron = "#454439";
    for (const side of [-1, 1]) {
      for (const [length, center, isLong] of [
        [w, z + (side * d) / 2, false],
        [d, x + (side * w) / 2, true],
      ]) {
        const point = (u, v) =>
          isLong ? [center, v, z + u] : [x + u, v, center];
        const n = Math.ceil(length / 0.27);
        beam(
          point(-length / 2, y + 0.45),
          point(length / 2, y + 0.45),
          0.027,
          iron,
        );
        for (let j = 0; j <= n; j++) {
          const u = (j / n - 0.5) * length;
          beam(point(u, y + 0.21), point(u, y + 0.5), 0.024, iron);
          if (j < n)
            beam(
              point(u, y + 0.22),
              point(u + length / n, y + 0.45),
              0.021,
              iron,
            );
        }
      }
    }
  }
  for (const z of sagrarioPlanters) {
    const x = corderoWalkBack(z) + 0.58;
    const base = sagrarioAccess.terrace;
    const terra = "#915d46";
    box(x, base + 0.24, z, 0.65, 0.46, 0.66, terra);
    box(x, base + 0.53, z, 0.78, 0.15, 0.79, "#ac7356");
    box(x, base + 0.615, z, 0.65, 0.035, 0.66, "#544838");
    cylinder(x, base + 0.79, z, 0.042, 0.44, "#6d5a43", 8);
    ball(x, base + 1.14, z, 0.39, 0.43, 0.39, "#5a643c", "leaf", 1);
    if (z === 91)
      for (let j = 0; j < 7; j++)
        ball(
          x + Math.cos(j * 2.4) * 0.24,
          base + 1.28 + (j % 3) * 0.1,
          z + Math.sin(j * 2.4) * 0.29,
          0.071,
          0.068,
          0.072,
          "#b54e53",
        );
  }
  const lamp = [
    [105.47, 0.31, 76.38],
    [105.47, 3.71, 76.38],
    [105.39, 4.03, 76.38],
    [105.21, 4.18, 76.38],
    [104.94, 4.22, 76.38],
    [104.73, 4.15, 76.38],
  ];
  cylinder(105.47, 0.49, 76.38, 0.098, 0.42, "#434a40", 10, 0.75);
  for (let i = 1; i < lamp.length; i++)
    beam(lamp[i - 1], lamp[i], 0.052, "#434a40");
  ball(104.72, 4.13, 76.38, 0.17, 0.05, 0.085, "#484d51", "plain", 1);
  for (const [z, h, spread] of [
    [-17.1, 4.25, 1.4],
    [-27.8, 3.85, 1.1],
    [-32.8, 3.67, 1.06],
  ]) {
    treeBed(
      gobernacionEast(z) + 0.44,
      z,
      0.79,
      1.51,
      h,
      spread,
      true,
      forkedCanopy,
    );
  }

  // Potted specimens along the cathedral wall in the Santa Ana photograph.
  for (const x of [-96, -86.5, -76.8, -64.5, -51.5, -39.5, -28.5]) {
    const z = 50.48;
    cylinder(x, 0.55, z, 0.34, 0.81, "#ac6d4e", 12, 1.21);
    cylinder(x, 0.97, z, 0.42, 0.115, "#b57855", 12);
    cylinder(x, 1.02, z, 0.35, 0.032, "#665442", 12);
    for (let j = 0; j < 5; j++) {
      const r = 0.45 - j * 0.056;
      ball(
        x + (rnd() - 0.5) * 0.13,
        1.13 + j * 0.23,
        z,
        r,
        0.27,
        r,
        pick(greens),
        "leaf",
        1,
      );
    }
  }
}

export function buildSite(data, streets = streetPlan(data.ways)) {
  rnd = seeded(1885);
  const g = new T.Group();
  g.rotation.y = -theta;
  g.position.set(11.56, 0, -19.65);
  function plinth(bottom, top, col, kind) {
    const sh = new T.Shape(perimeter.map(([x, z]) => new T.Vector2(x, -z)));
    const geo = new T.ExtrudeGeometry(sh, {
      depth: top - bottom,
      bevelEnabled: false,
    });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, bottom, 0);
    add(geo, col, [0, 0, 0], [1, 1, 1], 0, kind);
  }
  plinth(-4.55, -2, "#655848");
  plinth(-2, -1.55, "#b2a084");
  plinth(-1.55, -0.02, "#a79c85", "paving");
  streetscape(data.ways, streets);
  for (const way of data.ways.filter((v) => v.t.building)) {
    if (
      municipalWayIds.has(way.id) ||
      bolivarWayIds.has(way.id) ||
      westBolivarWayIds.has(way.id)
    )
      continue;
    if (
      [
        "1081353723",
        "252683990",
        "1271376411",
        "1081357982",
        "1081353732",
        "1431213862",
        "1177257292",
      ].includes(way.id)
    )
      continue;
    const pts = way.p.slice(0, -1).map(sitePoint);
    if (pts.length < 3) continue;
    const x = pts.reduce((s, p) => s + p[0], 0) / pts.length,
      z = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    if (x < 0 && x > -100 && z > 0 && z < 48) continue;
    const clipped = clipToSite(pts);
    if (
      clipped.length >= 3 &&
      Math.abs(
        clipped.reduce((sum, a, i) => {
          const b = clipped[(i + 1) % clipped.length];
          return sum + a[0] * b[1] - a[1] * b[0];
        }, 0),
      ) > 48
    )
      streetHouse(clipped, way.t);
  }
  // Small temporary flower displays in the plaza are interpretive, with generated bouquets.
  for (let j = 0; j < 8; j++) {
    const x = -99 + (j % 4) * 3.95,
      z = 114 + Math.floor(j / 4) * 4.2;
    box(x, 0.98, z, 3.4, 0.46, 1.7, wood);
    for (const d of [-1, 1])
      cylinder(x + d * 1.48, 1.58, z, 0.065, 2.9, wood, 6);
    roof(x, z, 3.75, 2.1, 2.9, 0.65, j % 2 ? "#c0936f" : "#e0c8a3");
    for (let k = 0; k < 14; k++)
      ball(
        x + (rnd() - 0.5) * 3,
        1.45,
        z + (rnd() - 0.5) * 1.5,
        0.32,
        0.32,
        0.28,
        pick(["#d99a54", "#a55556", "#e4c379", "#bd7787", "#73905f"]),
        "leaf",
        0,
      );
  }
  // The unmapped frontage south of Sucre is interpreted from its courtyard typology.
  for (const [x, z, w, d, h] of [
    [-51, 115, 56, 8, 5.9],
    [-14, 119, 15, 15, 8],
    [-74, 128, 9, 16, 6.6],
    [-51, 133, 41, 6, 6.2],
    [-30, 125, 7, 13, 6.6],
  ]) {
    box(x, h / 2, z, w, h, d, "#d5b491");
    roof(x, z, w, d, h, 2.4, "#a97051");
    for (let j = x - w / 2 + 2; j < x + w / 2 - 1; j += 3.6)
      opening(j, 0.35, z - d / 2 - 0.08, 2.4, 3.9, Math.PI, ivory, wood, 0.22);
  }
  tree(-53, 126, 7.4);
  cathedral();
  landmark = "seminario";
  heritage.seminary();
  landmark = "vieja";
  heritage.oldChurch();
  heritage.cordero.canonigos();
  heritage.cordero.atrium();
  landmark = "";
  const vinueza = data.ways.find((w) => w.id === "1177257292");
  if (vinueza)
    heritage.cordero.vinueza(clipToSite(vinueza.p.slice(0, -1).map(sitePoint)));
  heritage.bolivar.neighbors();
  heritage.westBolivar.frontages(data.ways);
  landmark = "gobernacion";
  heritage.bolivar.gobernacion();
  landmark = "casa";
  heritage.cordero.casa();
  landmark = "municipio";
  heritage.municipal.palace();
  landmark = "";
  heritage.municipal.bank();
  heritage.municipal.corderoNeighbors();
  landmark = "corte";
  heritage.court(
    data.ways
      .find((w) => w.id === "1081357982")
      .p.slice(0, -1)
      .map(sitePoint),
  );
  landmark = "";
  park(data.ways, streets.parkBoundary);
  streetPlanting(streets);
  for (const { g: geo, m, matrices, id } of batches.values()) {
    const inst = new T.InstancedMesh(geo, m, matrices.length);
    // Put macrogeometry first so the lower preset can omit small fittings in one draw.
    const scale = new T.Vector3();
    const major = [],
      minor = [];
    for (const matrix of matrices) {
      scale.setFromMatrixScale(matrix);
      const size = [scale.x, scale.y, scale.z].sort((a, b) => a - b);
      const tinyFoliage = m.userData.kind === "leaf" && geo === spheres.get(0);
      const smallFitting =
        geo === boxG && size[1] < 0.34 && m.userData.kind !== "portal-blocks";
      (tinyFoliage || smallFitting ? minor : major).push(matrix);
    }
    [...major, ...minor].forEach((v, i) => inst.setMatrixAt(i, v));
    inst.userData.lowCount = major.length;
    inst.userData.highCount = matrices.length;
    if (geo === spheres.get(2)) inst.userData.lowGeometry = spheres.get(1);
    inst.castShadow = m.userData.kind !== "canopy";
    inst.receiveShadow = true;
    inst.userData.id = id;
    g.add(inst);
  }
  const merged = new Map();
  for (const { g: geo, m, id } of fixed) {
    const key = m.uuid + id;
    if (!merged.has(key)) merged.set(key, { geos: [], m, id });
    const b = geo.index ? geo.toNonIndexed() : geo;
    b.deleteAttribute("uv");
    merged.get(key).geos.push(b);
  }
  for (const { geos, m, id } of merged.values()) {
    const geometry = mergeGeometries(geos);
    geometry.computeBoundingBox();
    const mesh = new T.Mesh(geometry, m);
    // Pavement surfaces receive shadows without re-drawing the ground into the shadow map.
    mesh.castShadow = geometry.boundingBox.max.y > 0.6;
    mesh.receiveShadow = true;
    mesh.userData.id = id;
    g.add(mesh);
    geos.forEach((v) => v.dispose());
  }
  batches.clear();
  fixed.length = 0;
  return g;
}
