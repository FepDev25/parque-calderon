import { curbRampFaces, curbRampLevel, curbRampStations } from "./crossing-ramps.js";
import {
  salonTrees,
  cathedralSucreTrees,
  sucreWayIds,
} from "./sucre-layout.js";
import { floresAtrium, flowerPlanters, flowerPlanterTrees, flowerTree, padreAguirreSouth } from "./flores-layout.js";
import { lawnLevel, parkDetails } from "./park-details.js";
import {
  araucarias,
  broadTrees,
  flagstaffs,
  fountainCenter,
  gardenBeds,
  insideBed,
  palms,
  parkBenches,
  parkBins,
  parkCenter,
  parkLamps,
  planting,
  plantingDrifts,
  southSeat,
} from "./park-layout.js";
import * as T from "three";
import { bollardSites, curbAnchor, signals } from "./street-fixtures.js";
import {
  perimeter,
  clipToSite,
  clipSegment,
  polygonClipper,
  isSection,
} from "./site-boundary.js";
import { heritageBuilders } from "./heritage.js";
import {
  cathedralCenter,
  cathedralLanding,
  cathedralNorthPortal,
  cathedralSouthPortal,
} from "./cathedral-layout.js";
import { santaAnaPaving } from "./benigno-layout.js";
import { buildSantaAnaPlanters } from "./santa-ana.js";
import { buildBenignoFurniture } from "./benigno-furniture.js";
import { buildCathedralRoofs } from "./cathedral-roofs.js";
import { cathedralRose } from "./cathedral-rose.js";
import { westBolivarWayIds } from "./bolivar-west-frontage.js";
import {
  aguirreCurbEast,
  aguirrePedestrian,
  aguirreWestWayIds,
  santaAnaEntrance,
} from "./aguirre-layout.js";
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
function identify(id, build) {
  const previous = landmark;
  landmark = id;
  try {
    build();
  } finally {
    landmark = previous;
  }
}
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
      ...(kind === "water" ? { roughness: 0.23, metalness: 0.14 } : {}),
    });
    m.userData.kind = kind;
    m.userData.wettable = [
      "paving",
      "setts",
      "sucre-setts",
      "plaza-setts",
      "andesite",
      "sidewalk",
      "terracotta",
      "red-pavers",
      "bolivar-clay",
      "bolivar-setts",
      "aguirre-setts",
      "santa-ana-setts",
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
        : kind === "santa-ana-brick"
          ? `vec2 course=uv/vec2(.274,.091);
    course.x+=mod(floor(course.y),2.)*.5;
    vec2 p=min(fract(course),1.-fract(course));
    float detail=max(fwidth(course.x),fwidth(course.y));
    float seam=1.-smoothstep(.045,.094+detail*.35,min(p.x,p.y));
    float cell=hashp(floor(course));
    float grit=hashp(floor(uv*92.));
    float fade=1.-smoothstep(.22,1.24,detail);
    diffuseColor.rgb *= 1.+fade*((cell-.5)*.40+(grit-.5)*.095);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.61+vec3(.126,.114,.091),seam*fade*.79);`
        : kind === "santa-ana-setts"
          ? `vec2 grid=uv/vec2(.36,.23);
    grid.x+=mod(floor(grid.y),2.)*.5;
    vec2 p=min(fract(grid),1.-fract(grid));
    float detail=max(fwidth(grid.x),fwidth(grid.y));
    float seam=1.-smoothstep(.022,.070+.22*detail,min(p.x,p.y));
    float fade=1.-smoothstep(.27,1.27,detail);
    float stone=hashp(floor(grid));
    float grit=hashp(floor(uv*31.));
    diffuseColor.rgb*=.98+fade*((stone-.5)*.32+seam*.16+(grit-.5)*.16);`
        : kind === "vault-brick"
          ? `vec2 course=uv/vec2(.48,.26);
    course.x+=mod(floor(course.y),2.)*.5;
    vec2 edge=min(fract(course),1.-fract(course));
    float detail=max(fwidth(course.x),fwidth(course.y));
    float seam=1.-smoothstep(.038,.105+.15*detail,min(edge.x,edge.y));
    diffuseColor.rgb*=1.+(1.-smoothstep(.28,1.18,detail))*(.26*(hashp(floor(course))-.5)+.16*seam);`
        : kind === "brick" || kind === "ashlar" || kind === "paving"
          ? `uv/=vec2(${kind === "ashlar" ? "1.18,.62" : kind === "brick" ? ".68,.30" : "1.2,.72"}); uv.x+=mod(floor(uv.y),2.)*.5;
    vec2 edge=min(fract(uv),1.-fract(uv)); vec2 aa=fwidth(uv);
    float mortar=1.-smoothstep(.035,.09+max(aa.x,aa.y)*.35,min(edge.x,edge.y)); float fade=1.-smoothstep(.45,1.6,max(aa.x,aa.y));
    diffuseColor.rgb*=1.+fade*((hashp(floor(uv))-.5)*.28 + mortar*${kind === "brick" ? ".26" : "-.28"});`
          : kind === "sucre-setts"
            ? `vec2 setts=mat2(.81915,.57358,-.57358,.81915)*uv/vec2(.51,.34);
    setts.x+=.5*mod(floor(setts.y),2.);
    vec2 p=min(fract(setts),1.-fract(setts));
    float footprint=max(fwidth(setts.x),fwidth(setts.y));
    float fade=1.-smoothstep(.21,.98,footprint);
    float joint=1.-smoothstep(.085,.16+footprint*.27,min(p.x,p.y));
    float stone=hashp(floor(setts))-.5;
    diffuseColor.rgb *= .99+fade*(stone*.26-joint*.23+.10*(hashp(floor(uv*9.))-.5));`
            : [
                  "terracotta",
                  "sidewalk",
                  "setts",
                  "red-pavers",
                  "bolivar-clay",
                  "bolivar-setts",
                  "aguirre-setts",
                ].includes(kind)
              ? `${["terracotta", "bolivar-clay", "bolivar-setts", "aguirre-setts"].includes(kind) ? "uv=mat2(.7071,.7071,-.7071,.7071)*uv;" : ""}
    uv/=vec2(${kind === "terracotta" ? ".47,.47" : kind === "sidewalk" ? ".64,.56" : kind === "red-pavers" ? ".28,.16" : kind === "bolivar-clay" ? ".39,.39" : kind === "bolivar-setts" ? ".66,.42" : kind === "aguirre-setts" ? ".53,.36" : ".55,.32"});
    ${["setts", "red-pavers", "bolivar-setts", "aguirre-setts"].includes(kind) ? "uv.x+=mod(floor(uv.y),2.)*.5;" : ""}
    vec2 edge=min(fract(uv),1.-fract(uv)); vec2 aa=fwidth(uv);
    float seam=1.-smoothstep(.022,.06+max(aa.x,aa.y)*.3,min(edge.x,edge.y));
    float fade=1.-smoothstep(.32,1.2,max(aa.x,aa.y));
    diffuseColor.rgb*=1.+fade*(.16*(hashp(floor(uv))-.5)+seam*${["setts", "bolivar-setts", "aguirre-setts"].includes(kind) ? "-.18" : kind === "red-pavers" || kind === "bolivar-clay" ? ".11" : ".42"});`
              : kind === "carmen-plaster"
                ? `float age=sin(uv.x*.65+sin(uv.y*1.9))*.025;
    float mottling=(hashp(floor(uv*vec2(13.,15.)))-.5)*(1.-smoothstep(.01,.07,max(fwidth(uv.x),fwidth(uv.y))));
    diffuseColor.rgb *= .985 + age + mottling*.067;`
              : kind === "limewash" || kind === "rubble"
                ? `float detail=max(fwidth(uv.x),fwidth(uv.y));
    vec2 coarse=floor(uv*vec2(4.,7.));
    float ageing=.07*sin(uv.x*1.2+sin(uv.y*2.6))+.052*sin(uv.x*7.+uv.y*13.);
    float grit=hashp(coarse)*.16-.08;
    ${kind === "rubble" ? "float stone=sin(uv.x*28.+sin(uv.y*19.))*cos(uv.y*46.+sin(uv.x*15.)); grit+=.27*smoothstep(.01,.21,stone);" : ""}
    diffuseColor.rgb *= .98+ageing+(1.-smoothstep(.05,.29,detail))*grit;`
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
    float inlay=1.-smoothstep(.102,.146,edge);
    float fade=1.-smoothstep(.22,.92,detail);
    diffuseColor.rgb*=1.+(hashp(floor(grid))-.5)*.24*fade-.16*seam*fade;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.63,.57,.44),inlay*fade*.69);`
                      : kind === "portal-stone"
                        ? `vec2 block=uv/vec2(1.35,.91); block.x+=mod(floor(block.y),2.)*.5;
    vec2 edge=min(fract(block),1.-fract(block));
    float width=max(fwidth(block.x),fwidth(block.y));
    float joint=1.-smoothstep(.013,.037+width*.3,min(edge.x,edge.y));
    float veinPhase=uv.x*.8+uv.y*2.9+.55*sin(uv.x*2.3+uv.y*.9);
    float vein=pow(abs(sin(veinPhase)),9.)*.08-.03*sin(veinPhase*.7);
    float shade=(hashp(floor(block))-.5)*.18+vein-.1*joint;
    diffuseColor.rgb*=1.+(1.-smoothstep(.35,1.1,width))*shade;`
                        : kind === "water"
                          ? `float wave=sin(wp.x*16.+sin(wp.z*8.)) * cos(wp.z*17.1+wp.x*9.3);
    float fade=1.-smoothstep(.38,1.18,max(fwidth(wp.x),fwidth(wp.z))*16.);
    diffuseColor.rgb *= .97 + .12*wave*fade;`
                          : kind === "majolica"
                            ? `vec2 tile=uv/.18;
    vec2 edge=min(fract(tile),1.-fract(tile));
    float scale=max(fwidth(tile.x),fwidth(tile.y));
    float joint=1.-smoothstep(.025,.072+scale*.25,min(edge.x,edge.y));
    diffuseColor.rgb*=1.+(1.-smoothstep(.30,1.12,scale))*(.13*(hashp(floor(tile))-.5)+.11*joint);`
                            : kind === "portal-blocks"
                              ? `vec2 block=uv/vec2(.54,.235);
    block.x+=.5*mod(floor(block.y),2.);
    vec2 edge=min(fract(block),1.-fract(block));
    float scale=max(fwidth(block.x),fwidth(block.y));
    float mortar=1.-smoothstep(.026,.065+scale*.3,min(edge.x,edge.y));
    diffuseColor.rgb*=1.+(1.-smoothstep(.32,.94,scale))*(.32*(hashp(floor(block))-.5)-.24*mortar);`
                              : kind === "lawn"
                                ? `vec2 blades=uv*13.;
    float fades=1.-smoothstep(.45,1.9,max(fwidth(blades.x),fwidth(blades.y)));
    diffuseColor.rgb *= .91 + .18*hashp(floor(uv*1.35)) + .22*fades*(hashp(floor(blades))-.5);`
                                : kind === "wood"
                                  ? `diffuseColor.rgb *= 1.+.10*sin(uv.y*45.+sin(uv.x*3.)*.9);`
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
function add(
  g,
  col,
  pos,
  scale = [1, 1, 1],
  yaw = 0,
  kind = "plain",
  rot,
  essential = false,
) {
  const m = mat(col, kind),
    key = g.uuid + m.uuid + landmark + (essential ? "/essential" : "");
  if (!batches.has(key))
    batches.set(key, { g, m, matrices: [], id: landmark, essential });
  obj.position.set(...pos);
  obj.scale.set(...scale);
  obj.rotation.set(0, yaw, 0);
  if (rot) obj.quaternion.copy(rot);
  obj.updateMatrix();
  batches.get(key).matrices.push(obj.matrix.clone());
}
function box(x, y, z, w, h, d, col, yaw = 0, kind = "plain", essential = false) {
  add(boxG, col, [x, y, z], [w, h, d], yaw, kind, undefined, essential);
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
function beam(a, b, r, col, essential = false) {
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
    essential,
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
  wood = "#694737";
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
function cathedralPortal({ x, z, span, r, spring, top, end = 0 }) {
  const back = -10.6,
    depth = x - back,
    yaw = Math.PI / 2;
  vaultedHead(x, z, yaw, r, spring, top, depth);
  const pier = span / 2 - r;
  for (const side of [-1, 1]) {
    const columnZ = z + side * (r + pier / 2);
    const corner = side !== end ? null : end < 0 ? cathedralNorthPortal : cathedralSouthPortal;
    const {
      x: sideX, z: wallEnd, radius: sideR, spring: sideSpring,
    } = corner ?? { x: -7.77, z: z + side * r, radius: 1.24, spring: 2.43 };
    const inside = corner ? -side : side;
    const wallYaw = inside > 0 ? Math.PI : 0;
    vaultedHead(sideX, wallEnd, wallYaw, sideR, sideSpring, top, pier);
    const stones = corner === cathedralNorthPortal
      ? ["#b98971", "#bb8d76", "#a97762", "#c29880"] : roseStone;
    archivolt(sideX, wallEnd, wallYaw, sideR, sideSpring, 0.28, 0.14, stones);
    const threshold = [
      [sideX - sideR, wallEnd],
      [sideX + sideR, wallEnd],
      [sideX + sideR, wallEnd + inside * pier],
      [sideX - sideR, wallEnd + inside * pier],
    ];
    const level = corner
      ? ([, pointZ]) => T.MathUtils.lerp(sidewalkHeight, cathedralLanding,
        Math.abs(pointZ - wallEnd) / pier)
      : cathedralLanding;
    poly(threshold, level, "#b29176", "sidewalk");
    for (const [a, b] of [
      [back, sideX - sideR],
      [sideX + sideR, x],
    ]) {
      box((a + b) / 2, top / 2, columnZ, b - a, top, pier, brick, 0, "brick");
      box((a + b) / 2, 0.99, columnZ, b - a, 1.45, pier + 0.1, stone, 0, "ashlar");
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

  const landing = cathedralLanding,
    stepRise = 0.155;
  box(
    back + depth / 2,
    landing / 2,
    z,
    depth,
    landing,
    2 * r,
    "#b29176",
    0,
    "sidewalk",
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

function cathedralBelfry(x, z) {
  const floor = 31.57, spring = 34.32, top = 37.63;
  const r = 2.03;
  for (let i = 0; i < 4; i++) {
    const yaw = i * Math.PI / 2;
    const w = i % 2 ? 13 : 14;
    const n = (i % 2 ? 14 : 13) / 2;
    const [dx, dz] = [Math.sin(yaw), Math.cos(yaw)];
    const f = [x + dx * n, z + dz * n];
    const mouth = Array.from({ length: 21 }, (_, k) => {
      const a = Math.PI * (1 - k / 20);
      return [r * Math.cos(a), spring + r * Math.sin(a)];
    });
    const outline = [[-w / 2, floor], [-r, floor], ...mouth, [r, floor],
      [w / 2, floor], [w / 2, top], [-w / 2, top]];
    const body = new T.ExtrudeGeometry(new T.Shape(outline.map((p) => new T.Vector2(...p))),
      { bevelEnabled: false, depth: 0.84 });
    add(body, brick, [f[0] - dx * 0.84, 0, f[1] - dz * 0.84], [1, 1, 1], yaw, "brick");
    archivolt(f[0], f[1], yaw, r, spring, 0.27, 0.18, roseStone);
    for (const sign of [-1, 1])
      box(f[0] + dz * sign * (r + 0.12), (floor + spring) / 2,
        f[1] - dx * sign * (r + 0.12), 0.26, spring - floor, 0.35, stone, yaw, "ashlar");
    for (let u = -w / 2 + 0.22; u < w / 2; u += 0.47)
      box(f[0] + dz * u + dx * 0.19, top - 0.48, f[1] - dx * u + dz * 0.19,
        0.19, 0.24, 0.38, stone, yaw);
    for (let u = -r + 0.12; u < r; u += 0.29)
      box(f[0] + dz * u - dx * 0.25, floor + 0.42, f[1] - dx * u - dz * 0.25,
        0.041, 0.90, 0.052, "#4c4841", yaw);
    box(f[0] - dx * 0.25, floor + 0.81, f[1] - dz * 0.25,
      2 * r, 0.055, 0.054, "#4c4841", yaw);
  }
  for (const [y, width, depth, h] of [
    [31.52, 14.67, 13.72, 0.38], [37.65, 14.66, 13.70, 0.35], [37.91, 15.03, 14.04, 0.25],
  ]) box(x, y, z, width, h, depth, stone, 0, "ashlar");
}

function cathedral() {
  landmark = "nueva";
  const z = cathedralCenter;
  // The interior cores end behind the open street and clerestory joinery.
  box(-56.05, 7.7, z, 90.9, 15.4, 39.6, brick, 0, "brick");
  box(-51.83, 19.32, z, 78.96, 7.88, 26.3, brick, 0, "brick");
  heritage.cathedralRear.streetWall();
  heritage.cathedralRear.apse(-85.5, z, 15.45);
  heritage.cathedralSides();
  buildCathedralRoofs({ add, cylinder, tris, opening, beam })();
  for (const sz of [58.8, 91.2]) {
    cathedralBelfry(-10, sz);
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
      end: southern ? 1 : -1,
    });
    for (const [y, w] of [
      [12.1, 14.1],
      [16.95, 14.4],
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
    for (const off of [-0.93, 0.93])
      opening(-2.89, 12.82, sz + off, 1.78, 3.36, Math.PI / 2,
        "#b69985", "#504943", 0.13);
    for (let j = 0; j < 7; j++)
      box(-2.48, 28.3, sz - 5 + j * 1.65, 0.65, 1.45, 0.42, stone);
  }
  const front = -2.15;
  cathedralPortal({ x: front, z, span: 20, r: 6.08, spring: 8.25, top: 17 });
  box(-6.375, 21.5, z, 8.45, 9, 20, brick, 0, "brick");
  cathedralRose({ add, beam }, -1.98, 21.42, z, Math.PI / 2, 3.8);
  box(-5.8, 26.9, z, 7.2, 3.5, 20, brick, 0, "brick");
  box(-5.8, 28.67, z, 7.8, 0.41, 20.6, stone);
  box(-5.8, 28.97, z, 8.1, 0.24, 20.8, "#c3a48a");
  box(-6.0, 29.095, z, 7.75, 0.032, 19.86, "#ae9276", 0, "paving");
  for (const [r, w, relief, col] of [
    [6.2, 0.27, 0.22, ["#bea18a"]],
    [6.56, 0.38, 0.18, roseStone],
    [7.03, 0.19, 0.24, ["#cba789"]],
  ]) {
    archivolt(-2.06, z, Math.PI / 2, r, 19.57, w, relief, col);
    for (const side of [-1, 1])
      box(-2.0, 18.28, z + side * (r + w / 2), 0.26, 2.58, w, col[0], 0, "ashlar");
  }
  box(-1.89, 16.13, z, 0.56, 0.17, 4.75, "#bfa386", 0, "ashlar");
  ball(-1.76, 16.63, z, 0.30, 0.39, 0.38, "#baa287");
  ball(-1.64, 17.06, z, 0.22, 0.24, 0.24, "#cbb69a");
  for (const side of [-1, 1]) {
    ball(-1.75, 16.55, z + side * 1.28, 0.27, 0.38, 0.33, "#bea88c");
    ball(-1.89, 16.83, z + side * 1.60, 0.21, 0.44, 0.17, "#c8af92");
    ball(-1.64, 16.94, z + side * 1.12, 0.16, 0.16, 0.15, "#ccba9d");
  }
  // The stone figures sit on the centre of the bridge between the towers.
  box(-3.17, 29.33, z, 1.36, 0.49, 2.3, stone, 0, "ashlar");
  for (const [dz, y, h, r] of [[-0.28, 30.62, 2.1, 0.46], [0.39, 30.23, 1.37, 0.31]]) {
    cylinder(-3.15, y, z + dz, r, h, "#d2c4ac", 10, 0.57);
    ball(-3.16, y + h * 0.57, z + dz, r * 0.48, r * 0.59, r * 0.48, "#c9bca5");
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
  if (!conifer)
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
function gradedPaving(points, base, ramps, color, kind) {
  const pieces = curbRampFaces(points, ramps);
  if (pieces.length === 1 && pieces[0] === points) return poly(points, base, color, kind);
  for (const piece of pieces)
    poly(piece, (point) => curbRampLevel(point, typeof base === "number" ? base : base(point), ramps), color, kind);
}

function park(ways, boundary, ramps) {
  landmark = "parque";
  gradedPaving(boundary, sidewalkHeight - 0.015, ramps, parkPaving, "andesite");
  const [cx, cz] = parkCenter;
  const {
    parkBorder,
    parkGarden,
    parkBench,
    parkLantern,
    parkBin,
    parkBroadTree,
    parkPlant,
    parkGazebo,
    parkFountain,
    parkSouthSeating,
  } = parkDetails({
    add,
    box,
    ball,
    beam,
    cylinder,
    poly,
    strip,
    tris,
    pick,
    rnd,
  });
  const planted = (x, z) =>
    gardenBeds.some(({ points }) => insideBed([x, z], points));
  for (const bed of gardenBeds) parkGarden(bed);
  for (const [x, z, h, r, form] of broadTrees) parkBroadTree(x, z, h, r, form);
  for (const [x, z, r, form] of planting)
    if (planted(x, z)) parkPlant(x, z, r, form);
  for (const [a, b, r, form] of plantingDrifts) {
    const steps = Math.ceil(separation(a, b) / (r * 1.24));
    for (let j = 0; j <= steps; j++) {
      const [x, z] = mixPoint(a, b, j / steps);
      if (planted(x, z)) parkPlant(x, z, r * (0.84 + 0.19 * rnd()), form);
    }
  }
  for (const [x, z, h] of palms) palm(x, z, h);
  for (const [x, z, a] of parkBenches) parkBench(x, z, a);
  for (const [x, z, a, heads] of parkLamps) parkLantern(x, z, a, heads);
  for (const [x, z] of parkBins) parkBin(x, z);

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
        gradedPaving(path, sidewalkHeight + 0.003, ramps, "#c4c2ba", "andesite");
    }
  }
  // Low enclosure aligned with the OSM walkway, with eight araucarias.
  const island = Array.from({ length: 40 }, (_, i) => [
    cx + Math.sin((i * tau) / 40) * 9.32,
    cz + Math.cos((i * tau) / 40) * 9.15,
  ]);
  poly(island, lawnLevel - 0.015, "#73844e", "lawn");
  parkBorder(island, lawnLevel, false);
  for (const [x, z, h] of araucarias) tree(x, z, h, true);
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
  identify("glorieta", () => parkGazebo(gx, gz));
  identify("pileta", () => parkFountain(...fountainCenter));
  parkSouthSeating(southSeat, flagstaffs);
  landmark = "abdon";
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
  plaza: ["#8c8178", "plaza-setts"],
  "aguirre-pedestrian": ["#8c8178", "plaza-setts"],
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
  const ramps = streets.crossings.flatMap(({ ramps }) => ramps);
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
    gradedPaving(
      clip(streets.cathedralBoundary),
      (p) => sidewalkLevel(p) - 0.008,
      ramps,
      ...walkFinishes[finish],
    );

  // Match the shared stone surface beneath the flower stalls to the street.
  landmark = "flores";
  poly(
    floresAtrium,
    (p) => sidewalkLevel(p) + 0.003,
    ...walkFinishes.plaza,
  );
  landmark = "";
  for (const { points, finish } of streets.carriageways)
    poly(
      points,
      roadHeight,
      finish === "plaza"
        ? "#776f68"
        : finish === "bolivar-setts"
          ? "#776f69"
          : finish === "aguirre-setts"
            ? "#666467"
          : finish === "sucre-setts"
            ? "#73716d"
            : "#777671",
      finish === "plaza" ? "plaza-setts" : finish,
    );
  for (const { points, finish, level = sidewalkLevel } of streets.walks)
    gradedPaving(points, level, ramps, ...walkFinishes[finish]);

  const crossings = streetCrossings(ways);
  for (const {
    edge,
    lip,
    backs,
    finish,
    municipal,
    sucre,
    level = sidewalkLevel,
  } of streets.curbs) {
    for (let i = 1; i < edge.length; i++) {
      const top = clipToSite([edge[i - 1], edge[i], lip[i], lip[i - 1]]);
      if (top.length >= 3)
        gradedPaving(top, (p) => level(p) + 0.003, ramps, finish === "plaza" ? "#969187" : "#c4b8a7");
      const segment = clipSegment(edge[i - 1], edge[i]);
      if (!segment) continue;
      const stations = curbRampStations(...segment, ramps);
      for (let j = 1; j < stations.length; j++) {
        const a = mixPoint(...segment, stations[j - 1]);
        const b = mixPoint(...segment, stations[j]);
        const A = [a[0], roadHeight, a[1]], B = [b[0], roadHeight, b[1]];
        const C = [b[0], curbRampLevel(b, level(b), ramps), b[1]];
        const D = [a[0], curbRampLevel(a, level(a), ramps), a[1]];
        tris([A, B, C, A, C, D], "#7e7165");
      }

      if (finish !== "plaza") {
        const paint = clipToSite([
          mixPoint(edge[i - 1], lip[i - 1], -0.8),
          mixPoint(edge[i], lip[i], -0.8),
          mixPoint(edge[i], lip[i], -1.55),
          mixPoint(edge[i - 1], lip[i - 1], -1.55),
        ]);
        if (paint.length >= 3) poly(paint, roadHeight + 0.004, "#b99a57");
      }
      if (sucre && finish === "terracotta") {
        const row = clipToSite([
          mixPoint(edge[i - 1], lip[i - 1], 1.13),
          mixPoint(edge[i], lip[i], 1.13),
          mixPoint(edge[i], lip[i], 2.64),
          mixPoint(edge[i - 1], lip[i - 1], 2.64),
        ]);
        if (row.length >= 3)
          gradedPaving(row, (p) => level(p) + 0.005, ramps, "#ae7761", "red-pavers");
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
          gradedPaving(guide, sidewalkHeight + 0.012, ramps, "#d0ccc0", "sidewalk");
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
              gradedPaving(clipped, sidewalkHeight + 0.017, ramps, "#b2b1a6");
          }
        }
      }
    }
  }

  function bevelBollard(x, y, z, yaw, top, bottom, h, color) {
    const key = "bollard/" + top + "/" + bottom + "/" + h;
    if (!cyls.has(key))
      cyls.set(
        key,
        new T.CylinderGeometry(top, bottom, h, 4, 1, false, Math.PI / 4),
      );
    add(cyls.get(key), color, [x, y, z], [1, 1, 1], yaw);
  }
  const poleSites = signals.flatMap(({ poles }) =>
    poles.map(({ curb }) => curbAnchor(streets.curbs, curb, 0.58).point),
  );
  for (const { type, point, yaw } of bollardSites(
    streets.curbs,
    crossings,
    poleSites,
  )) {
    if (!clipSegment(point, [point[0] + 0.005, point[1]], 0.23)) continue;
    const [x, z] = point,
      y = sidewalkLevel(point);
    if (type === "stone") {
      box(x, y + 0.046, z, 0.45, 0.092, 0.45, "#66665b", yaw);
      box(x, y + 0.146, z, 0.33, 0.15, 0.33, "#55564f", yaw);
      box(x, y + 0.248, z, 0.43, 0.073, 0.43, "#78776a", yaw);
    } else {
      const tone = type === "park" ? "#454f4a" : "#414a49";
      const height = type === "park" ? 0.45 : 0.4;
      bevelBollard(x, y + 0.022, z, yaw, 0.171, 0.191, 0.045, "#4d5350");
      bevelBollard(
        x,
        y + (height + 0.003) / 2,
        z,
        yaw,
        0.126,
        0.171,
        height - 0.087,
        tone,
      );
      bevelBollard(
        x,
        y + height - 0.021,
        z,
        yaw,
        0.087,
        0.126,
        0.042,
        "#626c65",
      );
    }
  }

  const parkClip = polygonClipper(streets.parkBoundary);
  for (const { point, tangent, inward } of ramps) {
    const corners = [[-0.66, -0.04], [0.66, -0.04], [0.66, 0.026], [-0.66, 0.026]];
    poly(corners.map(([u, v]) => point.map((p, i) => p + u * tangent[i] + v * inward[i])),
      roadHeight + 0.006, "#a79b8b", "sidewalk");
  }
  for (const {
    center: [x, z],
    across: [dx, dz],
    half,
    park,
    marking,
    id,
  } of crossings) {
    if (marking === "line") {
      box(x, roadHeight + 0.008, z, half * 2, 0.012, 0.24, "#d9d6c6", -Math.atan2(dz, dx));
      continue;
    }
    const toes = streets.crossings.find((crossing) => crossing.id === id)?.ramps;
    const distances = toes?.length === 2 ? (() => {
      const from = (toes[0].point[0] - x) * dx + (toes[0].point[1] - z) * dz + 0.53;
      const to = (toes[1].point[0] - x) * dx + (toes[1].point[1] - z) * dz - 0.53;
      const count = Math.max(2, Math.round((to - from) / 0.72));
      return Array.from({ length: count + 1 }, (_, i) => from + (to - from) * i / count);
    })() : [-2, -1, 0, 1, 2].map((j) => j * half / 2.5);
    for (const distance of distances) {
      box(
        x + dx * distance,
        roadHeight + 0.008,
        z + dz * distance,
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
      gradedPaving(pad, sidewalkHeight + (id ? 0.004 : 0.018), ramps, "#cfcbc1", "sidewalk");
  }
  parkInlays(streets.parkBoundary);

  // At Padre Aguirre Santa Ana meets the sidewalk through the narrow opening.
  for (const way of ways.filter((w) => w.t.highway === "pedestrian" &&
      w.id !== aguirrePedestrian && w.id !== padreAguirreSouth)) {
    const points = way.p.map(sitePoint);
    const santaAna = way.id === "48903210";
    landmark = santaAna ? "santa-ana" : "";
    if (santaAna) {
      const { north, south } = santaAnaEntrance;
      const entrance = aguirreCurbEast((north + south) / 2) + 0.12;
      const stations = [[entrance, north, south], ...santaAnaPaving];
      for (let i = 1; i < stations.length; i++) {
        const [a, an, as] = stations[i - 1];
        const [b, bn, bs] = stations[i];
        const y = sidewalkHeight + 0.006;
        poly([[a, an], [b, bn], [b, bs], [a, as]], y, "#8e8a80", "santa-ana-setts");
        for (const offset of [0.32, 0.51])
          poly(flatRibbon([a, an + offset], [b, bn + offset], 0.045),
            y + 0.004, "#b7ac96");
        for (let x = Math.ceil((a + 0.12) / 3.4) * 3.4; x < b - 0.12; x += 3.4) {
          const t = (x - a) / (b - a);
          const start = T.MathUtils.lerp(an, bn, t) + 0.56;
          const end = T.MathUtils.lerp(as, bs, t) - 0.09;
          poly(flatRibbon([x, start], [x, end], 0.048), y + 0.004, "#b4a895");
        }
      }
      continue;
    }
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]];
      const surface = clipToSite(
        flatRibbon(a, b, 3.2),
      );
      if (surface.length >= 3)
        poly(
          surface,
          roadHeight - 0.002,
          "#797870",
          "sidewalk",
        );
    }
  }
  landmark = "";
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
  function forkedCanopy(x, z, floor, height, spread, leafDensity = 1) {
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
        const size = spread * (0.2 + rnd() * 0.23) * leafDensity;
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
    const height = 6.1 + rnd() * 0.85;
    treeBed(x, z, w, d, height, spread, true, forkedCanopy);
    ball(
      x,
      y + height + 0.33,
      z,
      spread * 0.48,
      0.68,
      spread * 0.46,
      "#687b52",
      "leaf",
      1,
    );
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
  function sucreTreePit({ x, z, width, depth, height, spread }, hedge) {
    treeBed(x, z, width, depth, height, spread, hedge, forkedCanopy);
    const f = "#58604d",
      y = sidewalkLevel([x, z]) + 0.46;
    for (const sign of [-1, 1]) {
      const dz = z + (sign * depth) / 2,
        dx = x + (sign * width) / 2;
      box(x, y, dz, width, 0.047, 0.035, f);
      box(dx, y, z, 0.035, 0.048, depth, f);
      for (let i = 0; i <= 7; i++) {
        const start = x + (i / 7 - 0.5) * width;
        box(start, y - 0.085, dz, 0.044, 0.205, 0.042, f);
        if (i < 7)
          beam([start, y - 0.17, dz], [start + width / 7, y, dz], 0.022, f);
      }
      for (let i = 0; i < 3; i++)
        box(dx, y - 0.085, z + (i / 2 - 0.5) * depth, 0.043, 0.22, 0.042, f);
    }
  }
  landmark = "salon";
  for (const { x, z, width, depth } of salonTrees) {
    const apron = clipToSite([
      [x - width * 0.65, z - depth * 0.66],
      [x + width * 0.65, z - depth * 0.66],
      [x + width * 0.65, z + depth * 0.67],
      [x - width * 0.65, z + depth * 0.67],
    ]);
    if (apron.length >= 3)
      poly(apron, sidewalkHeight + 0.004, "#928d7c", "sidewalk");
  }
  salonTrees.forEach((tree, i) => sucreTreePit(tree, i !== 0));
  landmark = "";
  cathedralSucreTrees.forEach((tree) => sucreTreePit(tree, true));
  landmark = "flores";
  forkedCanopy(...flowerTree, sidewalkLevel(flowerTree) + 0.64, 9.45, 4.15, 0.67);
  for (const { point, height, spread } of flowerPlanterTrees)
    forkedCanopy(...point, sidewalkLevel(point) + 0.48, height, spread, 0.56);
  for (const [x, z] of flowerPlanters)
    forkedCanopy(x, z, sidewalkLevel([x, z]) + 0.42, 2.24, 0.77, 0.57);
  landmark = "";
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

  buildSantaAnaPlanters({ cylinder, ball });
}

export function retractFromCurbs(polygon, curbs, minClearance = 1.85) {
  let current = polygon;
  for (const c of curbs) {
    if (!c.edge || c.edge.length !== 2 || !c.backs || c.backs.length !== 2)
      continue;
    const [a, b] = c.edge;
    const [ba, bb] = c.backs;
    const dx = b[0] - a[0],
      dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 0.5 || current.length < 3) continue;
    const ux = dx / len,
      uz = dz / len;
    let nx = -uz,
      nz = ux;
    const backMidX = (ba[0] + bb[0]) / 2 - (a[0] + b[0]) / 2;
    const backMidZ = (ba[1] + bb[1]) / 2 - (a[1] + b[1]) / 2;
    if (backMidX * nx + backMidZ * nz < 0) {
      nx = -nx;
      nz = -nz;
    }
    const cx = current.reduce((s, p) => s + p[0], 0) / current.length;
    const cz = current.reduce((s, p) => s + p[1], 0) / current.length;
    if ((cx - a[0]) * nx + (cz - a[1]) * nz <= 0) continue;
    let minT = Infinity,
      maxT = -Infinity,
      minD = Infinity;
    for (const p of current) {
      const rx = p[0] - a[0],
        rz = p[1] - a[1];
      const t = rx * ux + rz * uz;
      const d = rx * nx + rz * nz;
      if (t < minT) minT = t;
      if (t > maxT) maxT = t;
      if (d < minD) minD = d;
    }
    if (maxT < -1.5 || minT > len + 1.5 || minD >= minClearance || minD < -3)
      continue;
    const next = [];
    for (let i = 0; i < current.length; i++) {
      const p = current[i];
      const q = current[(i + 1) % current.length];
      const dp = (p[0] - a[0]) * nx + (p[1] - a[1]) * nz - minClearance;
      const dq = (q[0] - a[0]) * nx + (q[1] - a[1]) * nz - minClearance;
      if (dp >= 0) next.push(p);
      if (dp >= 0 !== dq >= 0) {
        const t = dp / (dp - dq);
        next.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    if (next.length >= 3) current = next;
  }
  return current;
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
      sucreWayIds.has(way.id) ||
      municipalWayIds.has(way.id) ||
      bolivarWayIds.has(way.id) ||
      aguirreWestWayIds.has(way.id) ||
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
    const clipped = retractFromCurbs(clipToSite(pts), streets.curbs);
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
  identify("salon", heritage.sucre.salon);
  identify("convento", () => heritage.sucre.monastery(data.ways));
  identify("carmen", () => heritage.carmen.church(data.ways));
  identify("flores", heritage.carmen.plaza);
  heritage.sucre.beyondFlores(data.ways);
  identify("teatro", heritage.sucre.theatre);
  heritage.sucre.eastEnd(data.ways);
  cathedral();
  identify("seminario", heritage.seminary);
  identify("benigno", () => buildBenignoFurniture({ box, cylinder, beam, tris }));
  identify("canonigos", heritage.cordero.canonigos);
  identify("vieja", () => {
    heritage.oldChurch();
    heritage.cordero.atrium();
  });
  const vinueza = data.ways.find((w) => w.id === "1177257292");
  if (vinueza)
    identify("vinueza", () =>
      heritage.cordero.vinueza(clipToSite(vinueza.p.slice(0, -1).map(sitePoint))),
    );
  heritage.bolivar.neighbors(identify);
  heritage.westBolivar.frontages(data.ways, identify);
  identify("aguirre", heritage.aguirre.frontages);
  identify("san-agustin", heritage.aguirre.hotel);
  identify("gobernacion", heritage.bolivar.gobernacion);
  identify("casa", heritage.cordero.casa);
  identify("municipio", heritage.municipal.palace);
  identify("banecuador", heritage.municipal.bank);
  heritage.municipal.corderoNeighbors();
  identify("corte", () =>
    heritage.court(data.ways.find((w) => w.id === "1081357982").p.slice(0, -1).map(sitePoint)),
  );
  park(data.ways, streets.parkBoundary, streets.crossings.flatMap(({ ramps }) => ramps));
  streetPlanting(streets);
  for (const { g: geo, m, matrices, id, essential } of batches.values()) {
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
      (!essential && (tinyFoliage || smallFitting) ? minor : major).push(matrix);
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
