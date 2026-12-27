// Skin: table CONTROL and value PMAX of resources/demos/skin-press/demo.js. To run again after any change of a parameter of model.js:
//   node check.js
// Explanations: ../README.md
const Model = require('../../../resources/demos/skin-press/model.js'), X = 6;                 // X: middle of the section, mm
// flow under the probe when nobody presses, every 10 s: the state shown at the start is not quite at equilibrium
const c = Model({}); c.rest(false);
const q0 = c.flux(X, c.U), free = [100];
for (let t = 1; t <= 160; t++) { c.step(1, 0, X); free.push(100 * c.flux(X, c.U) / q0); }
console.log('CONTROL = [' + free.filter((_, t) => t % 10 === 0).map(v => +v.toFixed(1)).join(', ') + ']');
// one press of 26 s for each load (kPa), as on the page
let top = 0;
for (const load of [15.8, 31.6]) {
  const m = Model({}); m.rest(false); const f0 = m.fluid(X, m.U); let p = 0, peak = 0, low = 999; const pl = [];
  for (let t = 1; t <= 160; t++) {
    const goal = t <= 26 ? load : 0; p += Math.max(-load / 2, Math.min(load / 2, goal - p)); m.step(1, p, X);
    const q = 100 * 100 * m.flux(X, m.U) / q0 / free[t]; pl.push(m.fluid(X, m.U)); if (t <= 26) low = Math.min(low, q); else peak = Math.max(peak, q);
  }
  top = Math.max(top, Math.max(...pl) - f0);
  console.log(`load ${load} kPa: flow down to ${low.toFixed(0)} %, rebound ${peak.toFixed(0)} % of rest; interstitial pressure ${f0.toFixed(2)} kPa at rest, ${Math.max(...pl).toFixed(2)} at most, ${pl[25].toFixed(2)} at release`);
}
console.log('PMAX = ' + top.toFixed(1));
