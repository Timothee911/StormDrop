// Cartoon outlines (post-process). The scene is rendered once into a render target;
// a full-screen pass reads colour + depth and draws dark lines on silhouettes and creases.
// Uses the second derivative of 1/z: it is zero on flat surfaces, so only real edges get lines.
import * as THREE from 'three';

const VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FS = `
precision highp float;
uniform sampler2D tColor; uniform sampler2D tDepth;
uniform vec2 texel; uniform float cNear; uniform float cFar; uniform float thick;
uniform vec3 lineColor; uniform float strength; uniform float fadeNear; uniform float fadeFar; uniform float useAlpha;
uniform sampler2D tBloom; uniform float bloomK;
uniform vec2 blurC; uniform float blurK; uniform float caK; uniform vec3 sunP; uniform vec3 sunCol;
uniform float gradeK; uniform float vigK; uniform vec3 flashCol; uniform float flashK; uniform float aoK;
varying vec2 vUv;
float viewZ(float d) { float z = d * 2.0 - 1.0; return 2.0 * cNear * cFar / (cFar + cNear - z * (cFar - cNear)); }
void main() {
  vec4 c = texture2D(tColor, vUv);
  vec2 toC = vUv - blurC;
  // flou radial de vitesse (sprint, chute, véhicule) : 8 échantillons vers le centre de l'écran
  if (blurK > 0.002) {
    float r = length(toC * vec2(1.0, 0.75));
    float k = blurK * smoothstep(0.08, 0.7, r);
    vec3 acc = c.rgb;
    for (int i = 1; i < 8; i++) acc += texture2D(tColor, vUv - toC * k * (float(i) / 7.0) * 0.16).rgb;
    c.rgb = acc / 8.0;
  }
  // aberration chromatique (impact reçu, explosion proche)
  if (caK > 0.0005) {
    c.r = texture2D(tColor, vUv + toC * caK).r;
    c.b = texture2D(tColor, vUv - toC * caK).b;
  }
  vec2 o = texel * thick;
  float z0 = viewZ(texture2D(tDepth, vUv).x);
  float zl = viewZ(texture2D(tDepth, vUv - vec2(o.x, 0.0)).x);
  float zr = viewZ(texture2D(tDepth, vUv + vec2(o.x, 0.0)).x);
  float zd = viewZ(texture2D(tDepth, vUv - vec2(0.0, o.y)).x);
  float zu = viewZ(texture2D(tDepth, vUv + vec2(0.0, o.y)).x);
  // creases + silhouettes: laplacian of inverse depth, relative to the centre pixel
  float w0 = 1.0 / z0;
  float lap = abs(1.0 / zl + 1.0 / zr + 1.0 / zu + 1.0 / zd - 4.0 * w0) * z0;
  // silhouettes: pixel is in front of a neighbour that is much further away
  float zmax = max(max(zl, zr), max(zu, zd));
  float sil = (zmax - z0) / z0;
  float e = max(smoothstep(0.03, 0.12, lap), smoothstep(0.06, 0.25, sil));
  // occlusion ambiante bon marché : les creux (lap signé négatif = concave) s'assombrissent un peu
  float conc = (1.0 / zl + 1.0 / zr + 1.0 / zu + 1.0 / zd - 4.0 * w0) * z0;
  float ao = clamp(-conc * 2.2, 0.0, 1.0) * (1.0 - smoothstep(fadeNear * 0.5, fadeFar, z0)) * aoK;
  c.rgb *= 1.0 - ao * 0.35;
  e *= 1.0 - smoothstep(fadeNear, fadeFar, z0);
  e *= step(z0, cFar * 0.98);
  e *= strength;
  // lueur (bloom) + rayons de soleil, ajoutés en lumière linéaire avant le tone mapping
  c.rgb += texture2D(tBloom, vUv).rgb * bloomK;
  if (sunP.z > 0.001) {
    vec2 dl = (sunP.xy - vUv) * 0.085; vec2 uv = vUv; float acc = 0.0; float w = 1.0;
    for (int i = 0; i < 11; i++) {
      uv += dl;
      float far = step(20000.0, viewZ(texture2D(tDepth, uv).x));
      acc += far * w; w *= 0.9;
    }
    float fall = 1.0 - smoothstep(0.0, 1.0, length(sunP.xy - vUv) * 0.9);
    c.rgb += sunCol * acc * 0.06 * sunP.z * fall;
  }
  // étalonnage : un peu plus de saturation et de contraste pour le rendu « dessin animé »
  float lum = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
  vec3 g = mix(vec3(lum), c.rgb, 1.05 + 0.13 * gradeK);
  g = mix(g, g * g * (3.0 - 2.0 * min(g, vec3(1.0))) + max(g - 1.0, 0.0), 0.12 * gradeK); // courbe en S douce
  g *= mix(vec3(1.0), vec3(1.03, 1.0, 0.96), gradeK * smoothstep(0.0, 0.6, lum)); // lumières chaudes
  g = mix(g, g * vec3(0.94, 0.98, 1.06), gradeK * (1.0 - smoothstep(0.0, 0.25, lum))); // ombres froides
  float vg = 1.0 - vigK * smoothstep(0.35, 1.05, length((vUv - 0.5) * vec2(1.0, 0.85)) * 1.25);
  g *= vg;
  g = mix(g, flashCol, flashK * smoothstep(0.25, 1.1, length(vUv - 0.5) * 1.5));
  vec3 col = mix(max(g, 0.0), lineColor, e);
  float a = useAlpha > 0.5 ? max(c.a, e) : 1.0;
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// --- bloom : extraction des zones très lumineuses en 1/4 de résolution, puis deux flous gaussiens séparables
const BR_FS = `
precision highp float;
uniform sampler2D tColor; uniform vec2 texel; uniform float thr;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tColor, vUv + texel * vec2(-2.0, -2.0)).rgb + texture2D(tColor, vUv + texel * vec2(2.0, -2.0)).rgb
         + texture2D(tColor, vUv + texel * vec2(-2.0, 2.0)).rgb + texture2D(tColor, vUv + texel * vec2(2.0, 2.0)).rgb;
  c = min(c * 0.25, vec3(6.0));
  float l = max(max(c.r, c.g), c.b);
  float knee = 0.5; float soft = clamp(l - thr + knee, 0.0, 2.0 * knee); soft = soft * soft / (4.0 * knee + 1e-4);
  float k = max(soft, l - thr) / max(l, 1e-4);
  gl_FragColor = vec4(c * k, 1.0);
}`;
const BL_FS = `
precision highp float;
uniform sampler2D tSrc; uniform vec2 dir;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * 0.2270;
  c += (texture2D(tSrc, vUv + dir * 1.385).rgb + texture2D(tSrc, vUv - dir * 1.385).rgb) * 0.3162;
  c += (texture2D(tSrc, vUv + dir * 3.231).rgb + texture2D(tSrc, vUv - dir * 3.231).rgb) * 0.0702;
  gl_FragColor = vec4(c, 1.0);
}`;

export function createOutline(renderer, opts = {}) {
  const gl2 = renderer.capabilities.isWebGL2;
  const dt = new THREE.DepthTexture(1, 1); dt.type = THREE.UnsignedIntType;
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: gl2 ? (opts.samples ?? 4) : 0, depthTexture: dt, depthBuffer: true });
  const bOpts = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const bA = new THREE.WebGLRenderTarget(1, 1, bOpts), bB = new THREE.WebGLRenderTarget(1, 1, bOpts);
  const brMat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: BR_FS, depthTest: false, depthWrite: false, uniforms: { tColor: { value: rt.texture }, texel: { value: new THREE.Vector2() }, thr: { value: 1.0 } } });
  const blMat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: BL_FS, depthTest: false, depthWrite: false, uniforms: { tSrc: { value: null }, dir: { value: new THREE.Vector2() } } });
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  const mat = new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: FS, depthTest: false, depthWrite: false,
    transparent: !!opts.alpha, premultipliedAlpha: !!opts.alpha,
    uniforms: {
      tColor: { value: rt.texture }, tDepth: { value: dt }, texel: { value: new THREE.Vector2() },
      cNear: { value: 0.1 }, cFar: { value: 1000 }, thick: { value: 1 },
      lineColor: { value: new THREE.Color(opts.color ?? 0x0d0a24) }, strength: { value: opts.strength ?? 0.9 },
      fadeNear: { value: opts.fadeNear ?? 60 }, fadeFar: { value: opts.fadeFar ?? 220 }, useAlpha: { value: opts.alpha ? 1 : 0 },
      tBloom: { value: blank }, bloomK: { value: 0 }, blurC: { value: new THREE.Vector2(0.5, 0.5) }, blurK: { value: 0 }, caK: { value: 0 },
      sunP: { value: new THREE.Vector3(0.5, 0.5, 0) }, sunCol: { value: new THREE.Color(1, 0.9, 0.7) },
      gradeK: { value: 0 }, vigK: { value: 0 }, flashCol: { value: new THREE.Color(1, 0, 0) }, flashK: { value: 0 }, aoK: { value: 0 },
    },
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
  const qScene = new THREE.Scene(); qScene.add(quad);
  const fScene = new THREE.Scene(), fQuad = new THREE.Mesh(quad.geometry, brMat); fQuad.frustumCulled = false; fScene.add(fQuad);
  const bloomSz = new THREE.Vector2();
  function runBloom(sz, thr) {
    const bw = Math.max(2, Math.ceil(sz.x / 4)), bh = Math.max(2, Math.ceil(sz.y / 4));
    if (bA.width !== bw || bA.height !== bh) { bA.setSize(bw, bh); bB.setSize(bw, bh); }
    brMat.uniforms.texel.value.set(1 / sz.x, 1 / sz.y); brMat.uniforms.thr.value = thr;
    fQuad.material = brMat; renderer.setRenderTarget(bA); renderer.render(fScene, qCam);
    fQuad.material = blMat; const U = blMat.uniforms;
    for (let i = 0; i < 2; i++) {
      const st = i === 0 ? 1 : 2.2;
      U.tSrc.value = bA.texture; U.dir.value.set(st / bw, 0); renderer.setRenderTarget(bB); renderer.render(fScene, qCam);
      U.tSrc.value = bB.texture; U.dir.value.set(0, st / bh); renderer.setRenderTarget(bA); renderer.render(fScene, qCam);
    }
    mat.uniforms.tBloom.value = bA.texture;
  }
  const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const sz = new THREE.Vector2();
  const strength = opts.strength ?? 0.9;
  const O = {
    enabled: opts.enabled ?? true, width: opts.width ?? 1,
    uniforms: mat.uniforms,
    // effets pilotés chaque image par le jeu : blur (0..1), blurC (centre), ca, sun (x,y écran + visibilité), flash...
    fx: { bloom: 0, thr: 1.0, grade: 0, vignette: 0, ao: 0, blur: 0, blurCx: 0.5, blurCy: 0.5, ca: 0, sunX: 0.5, sunY: 0.5, sunVis: 0, flash: 0 },
    // without canvas MSAA the scene keeps going through the anti-aliased target, lines just switch off
    get linear() { return O.enabled || opts.canvasAA === false; },
    render(scene, camera) {
      if (!O.linear) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
      renderer.getDrawingBufferSize(sz);
      if (rt.width !== sz.x || rt.height !== sz.y) rt.setSize(sz.x, sz.y);
      const U = mat.uniforms;
      U.texel.value.set(1 / sz.x, 1 / sz.y);
      U.cNear.value = camera.near; U.cFar.value = camera.far;
      // keep lines about the same on-screen thickness on high-DPI screens
      U.thick.value = Math.max(0.5, O.width * renderer.getPixelRatio());
      U.strength.value = O.enabled ? strength : 0;
      const F = O.fx;
      U.gradeK.value = F.grade; U.vigK.value = F.vignette; U.aoK.value = F.ao;
      U.blurK.value = F.blur; U.blurC.value.set(F.blurCx, F.blurCy); U.caK.value = F.ca;
      U.sunP.value.set(F.sunX, F.sunY, F.sunVis); U.flashK.value = F.flash;
      U.bloomK.value = F.bloom;
      renderer.setRenderTarget(rt); renderer.render(scene, camera);
      if (F.bloom > 0.001) runBloom(sz, F.thr); else U.tBloom.value = blank;
      renderer.setRenderTarget(null); renderer.render(qScene, qCam);
    },
    // compile materials for the target the scene is really drawn into (tone mapping / colour space differ from the canvas)
    compile(scene, camera) {
      const prev = renderer.getRenderTarget();
      renderer.setRenderTarget(O.linear ? rt : null); renderer.compile(scene, camera); renderer.setRenderTarget(prev);
    },
    dispose() { rt.dispose(); bA.dispose(); bB.dispose(); dt.dispose(); mat.dispose(); quad.geometry.dispose(); },
  };
  return O;
}
