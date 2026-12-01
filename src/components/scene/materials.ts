import * as THREE from "three";
import { PETALS } from "@/lib/rose/anatomy";
import { clamp01, rng, smooth } from "@/lib/rose/sheets";

/** Where the two lights sit. The flower turns; the light never does. */
export const KEY_LIGHT = new THREE.Vector3(-5, 3.4, 2.4); // low golden sun, raking in from the left
export const RIM_LIGHT = new THREE.Vector3(4, 3, -4); // warm kicker from behind

// Petals and leaves are thin: lit from behind, they glow. This adds the light coming
// *through* a surface to what the standard material already reflects.
function translucent<T extends THREE.Material>(material: T, key: THREE.ColorRepresentation, rim: THREE.ColorRepresentation): T {
  const uniforms = {
    uSunA: { value: KEY_LIGHT.clone().normalize() },
    uSunB: { value: RIM_LIGHT.clone().normalize() },
    uGlowA: { value: new THREE.Color(key) },
    uGlowB: { value: new THREE.Color(rim) },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uSunA, uSunB, uGlowA, uGlowB;")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float throughA = max(dot(-normal, normalize((viewMatrix * vec4(uSunA, 0.0)).xyz)), 0.0);
        float throughB = max(dot(-normal, normalize((viewMatrix * vec4(uSunB, 0.0)).xyz)), 0.0);
        totalEmissiveRadiance += diffuseColor.rgb * (uGlowA * throughA + uGlowB * throughB);`,
      );
  };
  return material;
}

/** Fine ridges running base to tip, as a petal has. Used for both tone and relief. */
function veins() {
  const N = 256;
  const data = new Uint8Array(N * N * 4);
  const r = rng(3);
  const ridges = Array.from({ length: 7 }, (_, i) => ({ f: 16 + i * 24 + r() * 12, p: r() * 6.28, w: 0.5 + r() * 2 }));
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let h = 0;
      for (const k of ridges) h += Math.sin((x / N) * k.f + k.p + 0.7 * Math.sin((y / N) * 3 * k.w + k.p));
      data.fill(236 + 19 * (0.5 + (0.5 * h) / ridges.length), (y * N + x) * 4, (y * N + x) * 4 + 4);
    }
  const texture = new THREE.DataTexture(data, N, N);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
const veinTexture = veins();

export const petalMaterial = translucent(
  new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    map: veinTexture,
    bumpMap: veinTexture,
    bumpScale: 0.6,
    roughness: 0.72,
    specularIntensity: 0.2,
    sheen: 0.6, // the velvet: a soft bloom of light at grazing angles
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color("#ffb0b6"),
  }),
  "#6e2c3c",
  "#8a3a50",
);

export const leafMaterial = translucent(
  new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.5, bumpMap: veinTexture, bumpScale: 0.4 }),
  "#4a5a20",
  "#48501e",
);

export const stemMaterial = new THREE.MeshStandardMaterial({ color: "#476a38", roughness: 0.55 });

/* ── Colour, painted per vertex ───────────────────────────────────────────── */

const hex = (h: string) => new THREE.Color(h);
const deepRose = hex("#b02f58");
const rose = hex("#ea5f86");
const blush = hex("#fcd3da");
const peach = hex("#fdd2b4");
const champagne = hex("#fbe8d2");
const ivory = hex("#fff3ec");
const base = new THREE.Color();

/** u runs -1..1 across the petal, v 0..1 from its base to its tip. */
export function paintPetal(n: number, u: number, v: number, out: THREE.Color) {
  const t = n / (PETALS - 1); // 0 at the heart, 1 on the outside
  const warmth = 0.5 + 0.5 * Math.sin(n * 2.4); // no two petals take the peach the same way
  out.copy(rose).lerp(blush, smooth(0.05, 0.7, t)); // rosier toward the heart
  out.lerp(peach, 0.34 * smooth(0.2, 1, t) * warmth);
  out.multiplyScalar(0.94 + 0.09 * Math.sin(n * 5.3 + 1)); // and each sits a shade apart from its neighbours
  base.copy(deepRose).lerp(out, 0.25 + 0.35 * t);
  out.lerpColors(base, out, smooth(0, 0.6, v)); // deeper where the petal joins the flower
  out.lerp(champagne, 0.4 * smooth(0.45, 1, v) * t);

  // Light that reaches the depths has bounced off other petals: darker, but richer, never grey.
  const depth = clamp01((1 - smooth(0, 0.6, v)) * (1 - 0.45 * t) + 0.3 * (1 - t) * (1 - t));
  const e = 1 + 1.6 * depth;
  out.setRGB(Math.pow(out.r, e), Math.pow(out.g, e), Math.pow(out.b, e)).multiplyScalar(1 - 0.2 * depth);

  // Ivory along the lip, and only a breath of it down the sides, which roll away from the light.
  const edge = Math.min(1, smooth(0.7, 1, v * v * v) + 0.3 * smooth(0.8, 1, Math.abs(u)));
  out.lerp(ivory, (0.35 + 0.45 * t) * edge);
}

const sepalGreen = hex("#45652f");
const sepalTip = hex("#6f8a48");

export function paintSepal(_n: number, u: number, v: number, out: THREE.Color) {
  out.copy(sepalGreen).lerp(sepalTip, 0.6 * smooth(0.3, 1, Math.max(Math.abs(u), v)));
}

const leafDark = hex("#2f5633");
const leafGreen = hex("#4c7a42");
const leafVein = hex("#86a765");

export function paintLeaf(_n: number, u: number, v: number, out: THREE.Color) {
  out.copy(leafDark).lerp(leafGreen, smooth(0, 0.9, Math.abs(u)) * 0.8 + 0.2 * v);
  out.lerp(leafVein, 0.55 * (1 - smooth(0, 0.14, Math.abs(u))) * (1 - 0.6 * v)); // midrib
}
