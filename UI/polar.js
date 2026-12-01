import { DataTexture, TextureLoader, LinearFilter, LinearMipmapLinearFilter, ClampToEdgeWrapping, NoColorSpace } from "three";

// The poles: sharper maps drawn over the globe's own near 80° (north and south).
// The globe's maps are lat / lon grids, which stretch and thin out towards the poles (its relief
// map is 1.9 km per pixel). NASA's polar maps are in a polar stereographic projection (rho = 2 R
// tan(colatitude / 2)). tools/make_polar_maps.py makes one picture per pole from them (tif/poles):
// 4096 × 4096 pixels, 208 m each, from the pole to 76°, seen from above with longitude 0° at the
// top and longitude growing clockwise. Its channels: red = the detail of the LROC WAC imagery (its brightness
// against its surroundings, in powers of 2); green and blue = the
// slope (x, y) of the LOLA relief's detail (the relief minus the same smoothed to ~1.3 km, which
// the globe's own mesh already has).
// The shader (extendMoonMaterial in main.js) multiplies the globe's colour by that detail from 76.3° to
// 79.5°, and tilts the lighting by the slopes from 80.3° to 81.3° (where LOLA's polar relief starts).
// It has only one texture slot for all this (the Moon's shader is at the graphics card's limit of 16):
// it shows the pole on the camera's side. A pole's picture loads when the camera comes near it.
const BASE = "tif/poles";
const LOAD_ABOVE_DEG = 35; // the camera's latitude from which a pole's picture is loaded
const LOAD_BELOW_DIST = 3; // ... and the camera's distance from the Moon's centre (3.2 at the start)

const EMPTY = new DataTexture(new Uint8Array(4), 1, 1);
EMPTY.needsUpdate = true;

export const polarUniforms = {
  polarMap: { value: EMPTY },
  polarHemi: { value: 0 },                          // 1: the north's picture is in polarMap, -1: the south's, 0: none
  polarGeom: { value: [334600, 1737400, 1, 1] },    // half-width of the picture (m), radius (m), slope range, bump
  polarDetail: { value: 1 },                        // the imagery's detail, 0 (none) to 1
  polarLog: { value: 2 },                           // its range, in powers of 2
  polarBase: { value: [0.6, 0.6, 0.6] },            // the globe's colour near the pole (linear), which replaces its rays
  polarOn: { value: 1 },                            // the tick box
};

export const polarShader = {
  uniforms: polarUniforms,
  head: /* glsl */ `
    uniform sampler2D polarMap;
    uniform float polarHemi, polarDetail, polarOn;
    uniform float polarLog;
    uniform vec3 polarBase;
    uniform vec4 polarGeom;
  `,
  afterMap: /* glsl */ `
    float polarLat = (vMapUv.y - 0.5) * 3.14159265;
    float polarLon = (vMapUv.x - 0.5) * 6.2831853;
    float polarDeg = degrees(abs(polarLat));
    float polarRho = 2.0 * polarGeom.y * tan(0.5 * (1.5707963 - abs(polarLat)));
    vec2 polarUv = 0.5 + 0.5 * polarRho * vec2(sin(polarLon), cos(polarLon)) / polarGeom.x;
    vec2 polarDx = dFdx(polarUv), polarDy = dFdy(polarUv);
    float polarHere = ((polarLat > 0.0) == (polarHemi > 0.0) && polarHemi != 0.0) ? polarOn : 0.0;
    vec3 polarTex = vec3(0.5);
    float polarWC = smoothstep(76.3, 79.5, polarDeg) * polarHere;
    if (polarHere > 0.0 && polarDeg > 76.0) {
      polarTex = textureGrad(polarMap, polarUv, polarDx, polarDy).rgb;
      // The globe's map is smeared into rays round the pole: from 83° its colour gives way to a plain one
      diffuseColor.rgb = mix(diffuseColor.rgb, polarBase, smoothstep(83.0, 87.0, polarDeg));
      if (polarWC > 0.0) diffuseColor.rgb *= exp2((polarTex.r * 255.0 - 128.0) / 127.0 * polarLog * polarWC * polarDetail);
    }
  `,
  afterNormal: /* glsl */ `
    float polarWH = smoothstep(80.3, 81.3, polarDeg) * polarHere;
    if (polarWH > 0.0) {
      // The picture's x and y axes on the surface, in view space (from the screen-space derivatives)
      vec3 pPos = -vViewPosition;
      vec3 pdx = dFdx(pPos), pdy = dFdy(pPos);
      vec3 pr1 = cross(pdy, normal), pr2 = cross(normal, pdx);
      vec3 pT = normalize(pr1 * polarDx.x + pr2 * polarDy.x);
      vec3 pB = normalize(pr1 * polarDx.y + pr2 * polarDy.y);
      // The slopes in the picture are per metre of picture; on the ground a metre is a little shorter
      float pScale = 2.0 / (1.0 + sin(abs(polarLat))) * polarGeom.z * polarGeom.w;
      vec2 pSlope = (polarTex.gb * 255.0 - 128.0) / 127.0 * pScale * polarWH;
      normal = normalize(normal - pSlope.x * pT - pSlope.y * pB);
    }
  `,
};

const poles = {
  north: { hemi: 1, state: "idle", texture: null, base: null },
  south: { hemi: -1, state: "idle", texture: null, base: null },
};
let info = null;
let shown = null; // the pole whose picture is in polarMap

function show(pole) {
  if (shown === pole) return;
  if (shown) shown.texture.dispose(); // frees the graphics card's copy; the picture stays here
  shown = pole;
  polarUniforms.polarMap.value = pole.texture;
  polarUniforms.polarHemi.value = pole.hemi;
  polarUniforms.polarBase.value = pole.base;
}

async function loadPole(name, renderer) {
  const pole = poles[name];
  pole.state = "loading";
  try {
    info ??= await (await fetch(`${BASE}/poles.json`)).json();
    const texture = await new TextureLoader().loadAsync(`${BASE}/${name}.jpg`);
    texture.colorSpace = NoColorSpace; // the channels are data, not only colour
    texture.generateMipmaps = true;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.magFilter = LinearFilter;
    texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    pole.texture = texture;
    pole.base = info[`${name}Base`];
    pole.state = "ready";
    polarUniforms.polarGeom.value[0] = info.halfM;
    polarUniforms.polarGeom.value[1] = info.radiusM;
    polarUniforms.polarGeom.value[2] = info.slopeRange;
    polarUniforms.polarLog.value = info.logRange;
  } catch (err) {
    console.warn(`Pole (${name}): ${err.message}. Run tools/make_polar_maps.py to make tif/poles.`);
    pole.state = "failed";
  }
}

// exaggeration: the relief slider's value (1 to 5), which also stretches the polar slopes
export function setPolarExaggeration(exaggeration) {
  polarUniforms.polarGeom.value[3] = exaggeration;
}

export function setPolarVisible(visible) {
  polarUniforms.polarOn.value = visible ? 1 : 0;
}

// Called often (cheap): loads the picture of the pole the camera is near, and shows it
export function updatePolar(camera, renderer) {
  const dist = camera.position.length();
  const lat = Math.asin(camera.position.y / dist) * 180 / Math.PI;
  if (dist > LOAD_BELOW_DIST || Math.abs(lat) < LOAD_ABOVE_DEG) return;
  const pole = poles[lat > 0 ? "north" : "south"];
  if (pole.state === "idle") loadPole(lat > 0 ? "north" : "south", renderer).then(() => { if (pole.state === "ready") show(pole); });
  else if (pole.state === "ready") show(pole);
}
