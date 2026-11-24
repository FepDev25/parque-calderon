import * as T from "three";

// The low preset reuses opaque architecture and its depth between camera/light changes.
// Pedestrians and rain still depth-test against the buildings on every frame.
export function staticPass(renderer, scene, camera) {
  const target = new T.WebGLRenderTarget(1, 1, { depthBuffer: true });
  target.texture.colorSpace = T.SRGBColorSpace;
  target.depthTexture = new T.DepthTexture(1, 1);
  const copy = new T.Scene();
  const plane = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: {
        image: { value: target.texture },
        depth: { value: target.depthTexture },
      },
      vertexShader:
        "varying vec2 coord;void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `varying vec2 coord;uniform sampler2D image;uniform sampler2D depth;
    void main(){gl_FragColor=texture2D(image,coord);gl_FragDepth=texture2D(depth,coord).r;
    #include <colorspace_fragment>
    }`,
      depthTest: true,
      depthWrite: true,
      depthFunc: T.AlwaysDepth,
    }),
  );
  plane.frustumCulled = false;
  copy.add(plane);
  const screenCamera = new T.Camera();
  const size = new T.Vector2();
  let dirty = true;
  return {
    invalidate() {
      dirty = true;
    },
    render() {
      renderer.getDrawingBufferSize(size);
      if (target.width !== size.x || target.height !== size.y) {
        target.setSize(size.x, size.y);
        dirty = true;
      }
      if (dirty) {
        renderer.setRenderTarget(target);
        camera.layers.set(0);
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        dirty = false;
      }
      renderer.render(copy, screenCamera);
      const background = scene.background;
      scene.background = null;
      renderer.autoClear = false;
      camera.layers.set(1);
      renderer.render(scene, camera);
      camera.layers.enableAll();
      renderer.autoClear = true;
      scene.background = background;
    },
  };
}
