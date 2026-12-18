// Run: node calc.test.mjs — expected values are the ones Excel computed in cycle14.xlsm.
import assert from 'node:assert/strict';
import { exStats, sumStats, plannedWeight } from './calc.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);

// Row 4: squat, 1RM 100, k 1.2
const squat = exStats({ k: 1.2, m: 1, pm: 100, sets: [{ w: 50, r: 6, s: 1 }, { w: 62.5, r: 5, s: 1 }, { w: 67.5, r: 5, s: 5 }] });
near(squat.ton, 2300); near(squat.kpsh, 36); near(squat.oi, 0.638888888888889); near(squat.ifb, 2154.75); near(squat.min, 27);

// Row 7: dumbbell press, pair of dumbbells (m 2), k 0.8
const db = exStats({ k: 0.8, m: 2, pm: 21, sets: [{ w: 12, r: 5, s: 5 }] });
near(db.ton, 600); near(db.oi, 0.5714285714285714); near(db.ifb, 297.6); near(db.min, 12.5);

// Rows 4–12: whole day 1, total row 12
const day = sumStats([
  squat,
  exStats({ k: 1, m: 1, pm: 70, sets: [{ w: 20, r: 6, s: 4 }, { w: 25, r: 5, s: 4 }] }),
  exStats({ k: 1.2, m: 1, pm: 80, sets: [{ w: 32.5, r: 5, s: 5 }] }),
  db,
  exStats({ k: 0.4, m: 1, pm: 28, sets: [{ w: 7.5, r: 6, s: 4 }, { w: 10, r: 5, s: 4 }] }),
]);
near(day.ton, 5072.5); near(day.kpsh, 174); near(day.oi, 0.43111145320197047); near(day.ifb, 2951.23);
near(Math.round(day.k * 1000) / 1000, 0.89);

// Planned weights in row 4 (1RM 100) and row 7 (dumbbells, 1RM 21)
assert.deepEqual([0.5, 0.62, 0.67].map(p => plannedWeight(100, { p })), [50, 62.5, 67.5]);
assert.equal(plannedWeight(21, { p: 0.55 }, 2), 12);
// New 1RM rescales the plan
assert.equal(plannedWeight(140, { p: 0.67 }), 95);

console.log('ok');
