// Self-check for the rose geometry: `npm run check`.
import assert from "node:assert/strict";
import { leafSheets, petalSheets, sepalSheets } from "./anatomy.ts";
import { buildSheets } from "./sheets.ts";
// Widest distance from the flower's axis and tallest point, at a given openness.
function extent(sheets, k) {
  const set = buildSheets(sheets, 20, 24);
  set.update(() => k);
  let radius = 0;
  let top = -Infinity;
  for (let i = 0; i < set.positions.length; i += 3) {
    const [x, y, z] = set.positions.subarray(i, i + 3);
    assert.ok(Number.isFinite(x + y + z), `non-finite vertex at ${i} (k=${k})`);
    radius = Math.max(radius, Math.hypot(x, z));
    top = Math.max(top, y);
  }
  return { radius, top };
}

const bud = extent(petalSheets(), 0);
const bloom = extent(petalSheets(), 1);
console.log("bud  ", bud);
console.log("bloom", bloom);
assert.ok(bud.radius < 0.45, "bud should be slim");
assert.ok(bloom.radius > 1 && bloom.radius < 1.6, "bloom should be about 2-3 units across");
assert.ok(bloom.radius > bud.radius * 2.5, "the flower should open");
assert.ok(bud.top > 0.7 && bud.top < 1.2, "bud height");

for (const k of [0, 0.5, 1]) {
  extent(sepalSheets(), k);
  extent(leafSheets(3), k);
}

const set = buildSheets(petalSheets(), 20, 24);
assert.equal(set.update(() => 1), true);
assert.equal(set.update(() => 1), false, "an unchanged pose should not rebuild");
console.log("ok");
