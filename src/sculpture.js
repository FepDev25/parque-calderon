import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function sculpture() {
  const pieces = [];
  function add(shape, pigment, x, y, z) {
    const geometry = shape.index ? shape.toNonIndexed() : shape;
    if (geometry !== shape) shape.dispose();
    geometry.deleteAttribute("uv");
    geometry.translate(x, y, z);
    const color = new T.Color(pigment);
    const data = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < data.length; i += 3) color.toArray(data, i);
    geometry.setAttribute("color", new T.BufferAttribute(data, 3));
    pieces.push(geometry);
  }
  return {
    add,
    box(w, h, d, x, y, z, color) {
      add(new T.BoxGeometry(w, h, d), color, x, y, z);
    },
    ball(a, b, c, x, y, z, color) {
      add(new T.SphereGeometry(1, 10, 7).scale(a, b, c), color, x, y, z);
    },
    rod(radius, height, x, y, z, color, sides = 12, rotation = 0) {
      add(
        new T.CylinderGeometry(radius, radius, height, sides).rotateX(rotation),
        color,
        x,
        y,
        z,
      );
    },
    mesh(material) {
      const mesh = new T.Mesh(mergeGeometries(pieces), material);
      for (const geometry of pieces) geometry.dispose();
      mesh.receiveShadow = true;
      return mesh;
    },
  };
}

export function lettering(width, height, lines, background, ink) {
  const paper = document.createElement("canvas");
  paper.width = 512;
  paper.height = Math.round((512 * height) / width);
  const ctx = paper.getContext("2d");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, paper.width, paper.height);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(13, 11, paper.width - 26, paper.height - 22);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const [i, line] of lines.entries()) {
    ctx.fillStyle = ink;
    ctx.font = i === 0 ? "600 47px Georgia" : "600 20px sans-serif";
    ctx.fillText(
      line,
      256,
      ((i + 0.64) * paper.height) / (lines.length + 0.15),
      443,
    );
  }
  const texture = new T.CanvasTexture(paper);
  texture.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshStandardMaterial({
      map: texture,
      roughness: 0.96,
      emissive: background,
      emissiveIntensity: 0.17,
    }),
  );
  mesh.receiveShadow = true;
  return mesh;
}
