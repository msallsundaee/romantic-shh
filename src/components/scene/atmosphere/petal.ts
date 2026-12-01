// The loose petal that drifts through the night and flies out of a burst.
import * as THREE from "three";

/** One small cupped petal, about a unit long. */
function shape() {
  const g = new THREE.PlaneGeometry(1, 1, 4, 6);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = p.getY(i) + 0.5;
    const x = p.getX(i) * 0.84 * Math.pow(Math.sin(Math.PI * Math.pow(0.04 + 0.92 * v, 0.75)), 0.8);
    p.setXYZ(i, x, p.getY(i), 0.9 * x * x + 0.35 * (v - 0.5) * (v - 0.5));
  }
  g.computeVertexNormals();
  return g;
}
export const petalGeometry = shape();

export const petalMaterial = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.62 });
petalMaterial.onBeforeCompile = (shader) => {
  // A little of its own colour even in shadow, so a petal never reads as a black fleck against the night.
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <emissivemap_fragment>",
    "#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * 0.16;",
  );
};

/** The bouquet's colours, muted: blush, dusty rose, cream, burgundy, lilac. */
export const PETAL_COLORS = ["#f3c4cf", "#c97b94", "#f4e9dc", "#6e1f38", "#b9a3e0"].map((hex) => new THREE.Color(hex));
