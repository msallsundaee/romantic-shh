import * as THREE from "three";
import { rng } from "@/lib/flowers/sheets";

/** Where the two lights sit. The flower turns; the light never does. */
export const KEY_LIGHT = new THREE.Vector3(-4.5, 4.2, 5); // lantern-warm, from the front left
export const RIM_LIGHT = new THREE.Vector3(4, 3.5, -5); // moon-cool, from behind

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
  "#55463c",
  "#40425e",
);

export const leafMaterial = translucent(
  new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.5, bumpMap: veinTexture, bumpScale: 0.4 }),
  "#4a5a20",
  "#48501e",
);

export const stemMaterial = new THREE.MeshStandardMaterial({ color: "#476a38", roughness: 0.55 });

/** The eye of a daisy or sunflower. */
export const eyeMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });

/** Satin: smooth, with a soft sheen across the folds. */
export const ribbonMaterial = new THREE.MeshPhysicalMaterial({ color: "#7a1f3d", roughness: 0.34, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color("#f2a6bd"), side: THREE.DoubleSide });

/** Wrapping paper: matt, and thin enough to glow where the light is behind it. */
export const paperMaterial = translucent(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.88 }), "#5a4038", "#3a3c5c");
