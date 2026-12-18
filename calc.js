// Formulas ported from the "1 в день" sheet of cycle14.xlsm (tables from sheet "F").

// F!A1:B101 — intensity coefficient by share of 1RM, step 0.01 (Funtikov + Bondarenko).
const INT_COEF = [-0.001, 0, 0.001, 0.002, 0.003, 0.004, 0.005, 0.006, 0.007, 0.008, 0.009, 0.01, 0.011, 0.012,
  0.015, 0.018, 0.021, 0.024, 0.027, 0.03, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08, 0.09, 0.1, 0.11, 0.12, 0.13, 0.14,
  0.16, 0.18, 0.2, 0.22, 0.24, 0.26, 0.28, 0.3, 0.32, 0.34, 0.36, 0.38, 0.4, 0.42, 0.44, 0.46, 0.47, 0.48, 0.5,
  0.51, 0.53, 0.54, 0.56, 0.58, 0.6, 0.62, 0.65, 0.68, 0.7, 0.71, 0.73, 0.75, 0.78, 0.8, 0.82, 0.84, 0.87, 0.89,
  0.9, 0.95, 1, 1.07, 1.14, 1.2, 1.27, 1.34, 1.4, 1.47, 1.53, 1.6, 1.67, 1.74, 1.82, 1.9, 2.05, 2.2, 2.4, 2.6,
  2.8, 3, 3.2, 3.6, 4, 4.5, 5, 7.5, 12, 18, 25];

// F!O21:AB33 — minutes per set by %1RM (rows) and exercise coefficient (columns).
const TIME_PCT = [0, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9];
const TIME_K = [0.01, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5];
const TIME_BANDS = [ // rows grouped: 0–0.5, 0.55–0.65, 0.7–0.8, 0.85–0.9
  [1.5, 1.5, 1.5, 1.8, 1.8, 1.8, 2, 2, 2.5, 3, 3, 3.5, 3.5],
  [1.8, 1.8, 1.8, 2.5, 2.5, 2.5, 3, 3, 3.5, 4, 4, 4.5, 4.5],
  [2.5, 2.5, 2.5, 3, 3, 3, 4, 4, 5, 5, 5, 5.5, 5.5],
  [3, 3, 3, 3.5, 3.5, 3.5, 4.5, 4.5, 6, 6.5, 6.5, 7, 7],
];
const TIME_ROW_BAND = [0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3];
export const WARMUP_MIN = 30; // F!V37

const EPS = 1e-9;
// Excel MATCH(x, sorted, 1): index of the largest value <= x, or -1.
const matchLe = (arr, x) => { let i = -1; arr.forEach((v, j) => { if (v <= x + EPS) i = j; }); return i; };

export function intCoef(ratio) {
  if (!(ratio >= 0)) return 0;
  return INT_COEF[Math.min(100, Math.floor(ratio * 100 + EPS))];
}

export function setMinutes(ratio, k) {
  const r = matchLe(TIME_PCT, ratio), c = matchLe(TIME_K, k);
  return r < 0 || c < 0 ? 0 : TIME_BANDS[TIME_ROW_BAND[r]][c];
}

// ex: { k, m, pm, sets: [{ w, r, s }] } — weights per implement (m = 2 for a pair of dumbbells).
export function exStats(ex) {
  const m = ex.m || 1, k = ex.k || 1, pm = ex.pm;
  let ton = 0, kpsh = 0, ifb = 0, min = 0;
  for (const { w, r, s } of ex.sets) {
    const reps = (r || 0) * (s || 0);
    if (!reps) continue;
    kpsh += reps;
    ton += (w || 0) * reps * m;
    if (pm && w) {
      ifb += intCoef(w / pm) * w * reps * m * k;
      min += (s || 0) * setMinutes(w / pm, k);
    }
  }
  const avg = kpsh ? ton / kpsh : 0;
  const oi = pm ? avg / (pm * m) : 0;
  return { ton, kpsh, avg, oi, ifb, min, k };
}

// Totals for a day or a microcycle: sums, plus KPSh-weighted ОИ and coefficient.
export function sumStats(list) {
  const t = { ton: 0, kpsh: 0, ifb: 0, min: 0, oi: 0, k: 0 };
  for (const s of list) {
    t.ton += s.ton; t.kpsh += s.kpsh; t.ifb += s.ifb; t.min += s.min;
    t.oi += s.oi * s.kpsh; t.k += s.k * s.kpsh;
  }
  t.avg = t.kpsh ? t.ton / t.kpsh : 0;
  t.oi = t.kpsh ? t.oi / t.kpsh : 0;
  t.k = t.kpsh ? t.k / t.kpsh : 0;
  return t;
}

// Planned weight from %1RM, rounded like the sheet: 1 kg for a pair of dumbbells (m 2),
// 2.5 kg for a barbell (m 1), 0.1 kg otherwise. Without a % the typed weight stands.
export function plannedWeight(pm, set, m = 1) {
  if (!set.p || !pm) return set.w;
  const step = m === 2 ? 1 : m === 1 ? 2.5 : 0.1;
  return Math.round(Math.round(pm * set.p / step) * step * 10) / 10;
}
