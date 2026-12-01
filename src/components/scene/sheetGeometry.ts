import * as THREE from "three";
import { buildSheets, type Sheet } from "@/lib/flowers/sheets";

/** A set of sheets as one mesh geometry, with a `pose` that re-shapes it in place. */
export function sheetGeometry(
  sheets: Sheet[],
  nu: number,
  nv: number,
  paint: (n: number, u: number, v: number, out: THREE.Color) => void,
) {
  const set = buildSheets(sheets, nu, nv);
  const colors = new Float32Array(set.positions.length);
  const uvs = new Float32Array((set.positions.length / 3) * 2);
  const c = new THREE.Color();
  let o = 0;
  for (let n = 0; n < sheets.length; n++)
    for (const v of set.V)
      for (const u of set.U) {
        paint(n, u, v, c);
        c.toArray(colors, o * 3);
        uvs.set([u * 0.5 + 0.5, v], o * 2);
        o++;
      }

  const position = new THREE.BufferAttribute(set.positions, 3).setUsage(THREE.DynamicDrawUsage);
  const geometry = new THREE.BufferGeometry()
    .setAttribute("position", position)
    .setAttribute("color", new THREE.BufferAttribute(colors, 3))
    .setAttribute("uv", new THREE.BufferAttribute(uvs, 2))
    .setIndex(new THREE.BufferAttribute(set.index, 1));

  /** `openness(n)` is 0 (closed) to 1 (open) for sheet n. Does nothing if no sheet changed. */
  const pose = (openness: (n: number) => number) => {
    if (!set.update(openness)) return;
    position.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  pose(() => 0);
  return { geometry, pose };
}
