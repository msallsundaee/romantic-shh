// Self-check for the flower geometry: `npm run check`.
import assert from "node:assert/strict";
import { FLOWER_IDS } from "./ids.ts";
import { STEMS } from "./bouquet.ts";
import { leafSheets } from "./greenery.ts";
import { buildSheets } from "./sheets.ts";
import { ROSE, rose } from "./species/rose.ts";

// Widest distance from the flower's axis and tallest point, at a given openness.
function extent(sheets, grid, k) {
  const set = buildSheets(sheets, ...grid);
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

// Every flower in the bouquet builds, at every stage, and stays within the reach it claims.
for (const stem of STEMS) {
  const species = stem.make();
  const name = stem.id ?? `filler #${stem.rank}`;
  for (const k of [0, 0.5, 1]) extent(species.sheets, species.grid, k);
  const open = extent(species.sheets, species.grid, 1);
  assert.ok(open.radius < species.reach * 1.25, `${name} is wider (${open.radius.toFixed(2)}) than its reach ${species.reach}`);
  for (let n = 0; n < species.sheets.length; n++) assert.ok(species.delay(n) >= 0 && species.delay(n) <= 1, `${name} delay out of range`);
  for (const p of stem.path) assert.ok(Number.isFinite(p.x + p.y + p.z), `${name} has a broken stem`);
}

// Every note has exactly one flower holding it.
for (const id of FLOWER_IDS) assert.equal(STEMS.filter((s) => s.id === id).length, 1, `${id} should be in the bouquet exactly once`);

const species = rose(ROSE.blush);
const bud = extent(species.sheets, species.grid, 0);
const bloom = extent(species.sheets, species.grid, 1);
assert.ok(bud.radius < 0.45, "a rose bud should be slim");
assert.ok(bloom.radius > bud.radius * 2.5, "the rose should open");

for (const k of [0, 0.5, 1]) extent(leafSheets(3), [8, 24], k);

const set = buildSheets(species.sheets, ...species.grid);
assert.equal(set.update(() => 1), true);
assert.equal(set.update(() => 1), false, "an unchanged pose should not rebuild");
console.log(`ok: ${STEMS.length} stems, ${FLOWER_IDS.length} of them holding a note`);
