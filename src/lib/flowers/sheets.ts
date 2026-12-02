// The sheet engine: petals, sepals and leaflets are all "sheets" — a cross-section that
// cups and rolls, swept along a spine that bends. Each has a closed and an open pose,
// and the bloom is the blend between them. Pure math, so `npm run check` runs it in Node.


export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Seeded, so it is the same flower on every visit.
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Pose = {
  len: number; // spine length
  half: number; // widest half-width
  r0: number; // base offset from the flower's axis
  y0: number; // base height
  aB: number; // tilt from vertical at the base, middle and tip (radians, + leans outward)
  aM: number;
  aT: number;
  cup: number; // cross-section radius as a multiple of the distance from the axis (1 wraps the axis)
  roll: number; // curvature of the margins rolling back (0 = none)
};

export type Sheet = {
  closed: Pose;
  open: Pose;
  outline: (v: number) => number; // half-width fraction along the length
  droop: number; // how far the side edges lag the centre at the tip, which rounds the top
  spiral: number; // one side cups tighter than the other, so neighbours tuck under each other
  ruffle: number; // waviness of the margin, grows as the sheet opens
  rMin: number; // floor for the distance `cup` is measured against
  rollFrom?: number; // the margins start rolling back past this fraction of the half-width (default 0.55)
  slant?: number; // cut the tip on the diagonal: one side this much shorter than the other (a ribbon's end)
  round?: boolean; // curl round the upright axis rather than round the sheet's own spine: a cone, not a petal
  pleats?: [count: number, depth: number]; // folds fanning out from the base, deepening toward the tip (gathered paper)
  seed: number;
  m: ArrayLike<number>; // column-major 4x4 placing the sheet (x = outward, y = up, z = across)
};

const M = 32; // spine samples
const ROLL_FROM = 0.55;

export function buildSheets(sheets: Sheet[], nu: number, nv: number) {
  const cols = nu + 1;
  const rows = nv + 1;
  const per = cols * rows;
  const positions = new Float32Array(sheets.length * per * 3);
  const index = new Uint32Array(sheets.length * nu * nv * 6);

  // Vertices crowd toward the margins and the tip, where the surface curls hardest.
  const U = new Float32Array(cols);
  const V = new Float32Array(rows);
  const lag = new Float32Array(cols);
  for (let j = 0; j < cols; j++) {
    const q = (j / nu) * 2 - 1;
    U[j] = 0.5 * q + 0.5 * Math.sin((q * Math.PI) / 2);
    lag[j] = Math.pow(Math.abs(U[j]), 2.2);
  }
  for (let i = 0; i < rows; i++) V[i] = 1 - Math.pow(1 - i / nv, 1.3);

  const wave = new Float32Array(sheets.length * per);
  sheets.forEach((sh, n) => {
    const r = rng(sh.seed);
    const p1 = r() * 6.28;
    const p2 = r() * 6.28;
    const p3 = r() * 6.28;
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        const u = U[j];
        const v = V[i];
        const margin = (Math.sin(u * 4.1 + p1) * 0.6 + Math.sin(u * 9.3 + v * 3 + p2) * 0.4) * v * v * (0.25 + 0.75 * Math.abs(u));
        wave[n * per + i * cols + j] = margin + 0.35 * Math.sin(v * 4.4 + u * 1.7 + p3) * v;
      }
    let o = n * nu * nv * 6;
    for (let i = 0; i < nv; i++)
      for (let j = 0; j < nu; j++) {
        const a = n * per + i * cols + j;
        index.set([a, a + cols, a + 1, a + 1, a + cols, a + cols + 1], o);
        o += 6;
      }
  });

  const last = new Float32Array(sheets.length).fill(-1);
  const sp = new Float32Array((M + 1) * 4); // spine: distance from axis, height, sin and cos of tilt

  /** Re-pose every sheet whose openness changed. Returns whether anything moved. */
  function update(kOf: (n: number) => number) {
    let changed = false;
    for (let n = 0; n < sheets.length; n++) {
      const k = kOf(n);
      if (k === last[n] || (k > 0 && k < 1 && Math.abs(k - last[n]) < 0.004)) continue;
      last[n] = k;
      changed = true;
      const sh = sheets[n];
      const a = sh.closed;
      const b = sh.open;
      const m = sh.m;
      const len = lerp(a.len, b.len, k);
      const half = lerp(a.half, b.half, k);
      const aB = lerp(a.aB, b.aB, k);
      const aM = lerp(a.aM, b.aM, k);
      const aT = lerp(a.aT, b.aT, k);
      const cup = lerp(a.cup, b.cup, k);
      const roll = lerp(a.roll, b.roll, k);
      const ruffle = sh.ruffle * k;
      const rollFrom = sh.rollFrom ?? ROLL_FROM;

      // The tilt eases from base to middle, then turns faster and faster toward the tip.
      const tilt = (s: number) => (s < 0.5 ? aB + (aM - aB) * smooth(0, 0.5, s) : aM + (aT - aM) * (s * 2 - 1) * (s * 2 - 1));
      let rho = lerp(a.r0, b.r0, k);
      let y = lerp(a.y0, b.y0, k);
      for (let j = 0; j <= M; j++) {
        const t = tilt(j / M);
        sp.set([rho, y, Math.sin(t), Math.cos(t)], j * 4);
        const tm = tilt((j + 0.5) / M);
        rho += (len * Math.sin(tm)) / M;
        y += (len * Math.cos(tm)) / M;
      }

      let o = n * per * 3;
      for (let i = 0; i < rows; i++) {
        const v = V[i];
        const w = sh.outline(v) * half;
        const k2 = -roll * smooth(0.2, 0.75, v);
        for (let j = 0; j < cols; j++, o += 3) {
          const u = U[j];
          const au = Math.abs(u);
          const side = u < 0 ? -1 : 1;

          const cut = sh.slant ? (1 + sh.slant * u) / (1 + Math.abs(sh.slant)) : 1;
          const f = clamp01((v - sh.droop * lag[j] * v * v) * cut) * M;
          const j0 = Math.min(f | 0, M - 1) * 4;
          const fr = f - j0 / 4;
          const sRho = sp[j0] + (sp[j0 + 4] - sp[j0]) * fr;
          const sY = sp[j0 + 1] + (sp[j0 + 5] - sp[j0 + 1]) * fr;
          const sa = sp[j0 + 2] + (sp[j0 + 6] - sp[j0 + 2]) * fr;
          const ca = sp[j0 + 3] + (sp[j0 + 7] - sp[j0 + 3]) * fr;

          // Across the width: one arc cupping toward the axis, then a second arc rolling back.
          const R = cup * Math.max(sRho, sh.rMin) * (1 + sh.spiral * side);
          const a1 = Math.min(au, rollFrom) * w;
          const a2 = Math.max(au - rollFrom, 0) * w;
          const th1 = a1 / R;
          let across = R * Math.sin(th1);
          let depth = R * (1 - Math.cos(th1));
          if (a2 > 0) {
            if (k2 < -1e-4) {
              const th2 = th1 + k2 * a2;
              across += (Math.sin(th2) - Math.sin(th1)) / k2;
              depth += (Math.cos(th1) - Math.cos(th2)) / k2;
            } else {
              across += Math.cos(th1) * a2;
              depth += Math.sin(th1) * a2;
            }
          }
          depth += ruffle * wave[n * per + i * cols + j];
          if (sh.pleats) depth += sh.pleats[1] * v * Math.sin(u * Math.PI * sh.pleats[0]);

          // A petal cups toward its own inner face; rolled paper cups straight toward the axis.
          const x = sRho - depth * (sh.round ? 1 : ca);
          const yy = sY + depth * (sh.round ? 0 : sa);
          const z = side * across;
          positions[o] = m[0] * x + m[4] * yy + m[8] * z + m[12];
          positions[o + 1] = m[1] * x + m[5] * yy + m[9] * z + m[13];
          positions[o + 2] = m[2] * x + m[6] * yy + m[10] * z + m[14];
        }
      }
    }
    return changed;
  }

  return { positions, index, U, V, per, cols, update };
}

