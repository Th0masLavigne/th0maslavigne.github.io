/* =====================================================================
   Two-compartment poromechanical model of the skin, in 2D, in real time.
   ---------------------------------------------------------------------
   Reduced version (longitudinal section, plane strain, small strains) of
   the 3D FEniCSx model of T. Lavigne et al., Int. J. Numer. Method.
   Biomed. Eng. (2025), doi 10.1002/cnm.70066:
   github.com/Th0masLavigne/2-compartment-poromechanical-and-LDF-measurement

   Unknowns at each node: displacement (ux, uy), interstitial fluid
   pressure pl, blood pressure pb.
     vessels        eb = eb0 (1 - 2/pi atan((pl - pb)/K))
     permeability   kb = kb0 (eb/eb0)^alpha
     blood          d(eb)/dt + eb div(v) = div(kb/mub grad pb)
     interstitium   (1 - eb) div(v) - d(eb)/dt = div(kl/mul grad pl)
     equilibrium    div(teff) - grad((1 - eb) pl + eb pb) = 0
   Q1 elements, backward Euler, Newton-like iterations, banded LDL^T.
   Units: mm, s, kPa. Parameters: those of 3D_Phalanx/Finite_Element_Files/
   main_finger.py. After any change: node tools/demos/skin-press/check.js
   ===================================================================== */
function SkinModel(o) {
  o = Object.assign({ L: 12, H: 4, nx: 32, ny: 10, E: 100, nu: 0.42, kl: 1e-13, kb: 1e-9, mul: 1, mub: 1,
    alpha: 5, K: Math.PI / 2, eb0: 0.08, pin: 4, a: 2, probeDepth: 0.5, stab: 1, dt: 1 }, o);
  const { L, H, nx, ny, nu, alpha, K, eb0 } = o;
  const E = o.E, lam = E * nu / ((1 + nu) * (1 - 2 * nu)), G = E / (2 * (1 + nu));
  const Kl = o.kl / o.mul * 1e9, Kb = o.kb / o.mub * 1e9;         // m2/(Pa s) -> mm2/(kPa s)
  const nn = (nx + 1) * (ny + 1), nd = 4 * nn, bw = 4 * (ny + 1) + 8, W = bw + 1;
  const hx = L / nx, ys = new Float64Array(ny + 1);
  for (let j = 0; j <= ny; j++) { const s = j / ny; ys[j] = H * (1 - Math.pow(1 - s, 1.35)); }   // y up, finer near the skin surface (y = H)
  const id = (i, j) => i * (ny + 1) + j;
  const U = new Float64Array(nd), Un = new Float64Array(nd), A = new Float64Array(nd * W), R = new Float64Array(nd);
  const fixed = new Uint8Array(nd), g = 1 / Math.sqrt(3), GP = [[-g, -g], [g, -g], [g, g], [-g, g]];
  for (let j = 0; j <= ny; j++) for (const i of [0, nx]) { const n = id(i, j); fixed[4 * n] = 1; fixed[4 * n + 2] = 1; fixed[4 * n + 3] = 1; }
  for (let i = 0; i <= nx; i++) { const n = id(i, 0); fixed[4 * n] = fixed[4 * n + 1] = 1; }
  const eb = d => eb0 * (1 - 2 / Math.PI * Math.atan(d / K));
  const deb = d => -2 * eb0 / (Math.PI * K) / (1 + (d / K) * (d / K));       // d(eb)/d(pl - pb)
  const kbf = d => Kb * Math.pow(eb(d) / eb0, alpha);
  // shape functions and derivatives, per row of elements
  const SH = [];
  for (let j = 0; j < ny; j++) {
    const hy = ys[j + 1] - ys[j], rows = [];
    for (const [s, t] of GP) {
      const N = [(1 - s) * (1 - t) / 4, (1 + s) * (1 - t) / 4, (1 + s) * (1 + t) / 4, (1 - s) * (1 + t) / 4];
      const ds = [-(1 - t) / 4, (1 - t) / 4, (1 + t) / 4, -(1 + t) / 4], dt = [-(1 - s) / 4, -(1 + s) / 4, (1 + s) / 4, (1 - s) / 4];
      rows.push({ N, dx: ds.map(v => v * 2 / hx), dy: dt.map(v => v * 2 / hy), w: hx * hy / 4 });
    }
    SH.push(rows);
  }
  const add = (r, c, v) => { if (c <= r) A[r * W + (c - r + bw)] += v; };    // lower triangle only
  let load = { x: L / 2, p: 0 }, pin = 0, t = 0;

  function assemble(dt) {
    A.fill(0); R.fill(0);
    const ue = new Float64Array(16), un = new Float64Array(16), dof = new Int32Array(16);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const ns = [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)];
      for (let a = 0; a < 4; a++) for (let k = 0; k < 4; k++) { const q = 4 * ns[a] + k; dof[4 * a + k] = q; ue[4 * a + k] = U[q]; un[4 * a + k] = Un[q]; }
      let mpl = 0, mpln = 0; for (let a = 0; a < 4; a++) { mpl += ue[4 * a + 2] / 4; mpln += un[4 * a + 2] / 4; }
      const hy = ys[j + 1] - ys[j], tau = o.stab / (2 * G);
      for (const { N, dx, dy, w } of SH[j]) {
        let exx = 0, eyy = 0, gxy = 0, dv = 0, pl = 0, pb = 0, pln = 0, pbn = 0, plx = 0, ply = 0, pbx = 0, pby = 0;
        for (let a = 0; a < 4; a++) {
          const X = ue[4 * a], Y = ue[4 * a + 1], P = ue[4 * a + 2], B = ue[4 * a + 3];
          exx += dx[a] * X; eyy += dy[a] * Y; gxy += dy[a] * X + dx[a] * Y;
          dv += dx[a] * (X - un[4 * a]) + dy[a] * (Y - un[4 * a + 1]);
          pl += N[a] * P; pb += N[a] * B; pln += N[a] * un[4 * a + 2]; pbn += N[a] * un[4 * a + 3];
          plx += dx[a] * P; ply += dy[a] * P; pbx += dx[a] * B; pby += dy[a] * B;
        }
        const d = pl - pb, e = eb(d), en = eb(pln - pbn), C = -deb(d), kb = kbf(d);   // C > 0
        const tr = exx + eyy, sxx = lam * tr + 2 * G * exx, syy = lam * tr + 2 * G * eyy, sxy = G * gxy;
        const p = (1 - e) * pl + e * pb, sf = pl - mpl - (pln - mpln);
        for (let a = 0; a < 4; a++) {
          const r = 4 * a, ax = dx[a] * w, ay = dy[a] * w, Na = N[a] * w;
          R[dof[r]] -= sxx * ax + sxy * ay - p * ax;
          R[dof[r + 1]] -= sxy * ax + syy * ay - p * ay;
          // mass balances multiplied by -dt: symmetric system
          R[dof[r + 2]] += (1 - e) * dv * Na - (e - en) * Na + dt * Kl * (plx * ax + ply * ay) + tau * sf * (N[a] - .25) * w;
          R[dof[r + 3]] += (e - en) * Na + e * dv * Na + dt * kb * (pbx * ax + pby * ay);
          for (let b = 0; b < 4; b++) {
            const c = 4 * b, bx = dx[b], by = dy[b], Nb = N[b], lap = ax * bx + ay * by;
            add(dof[r], dof[c], (lam + 2 * G) * ax * bx + G * ay * by);
            add(dof[r], dof[c + 1], lam * ax * by + G * ay * bx);
            add(dof[r + 1], dof[c], lam * ay * bx + G * ax * by);
            add(dof[r + 1], dof[c + 1], (lam + 2 * G) * ay * by + G * ax * bx);
            add(dof[r], dof[c + 2], -(1 - e) * ax * Nb); add(dof[r + 1], dof[c + 2], -(1 - e) * ay * Nb);
            add(dof[r], dof[c + 3], -e * ax * Nb); add(dof[r + 1], dof[c + 3], -e * ay * Nb);
            add(dof[r + 2], dof[c], -(1 - e) * bx * Na); add(dof[r + 2], dof[c + 1], -(1 - e) * by * Na);
            add(dof[r + 3], dof[c], -e * bx * Na); add(dof[r + 3], dof[c + 1], -e * by * Na);
            add(dof[r + 2], dof[c + 2], -(C * Na * Nb + dt * Kl * lap + tau * (N[a] - .25) * (N[b] - .25) * w));
            add(dof[r + 3], dof[c + 3], -(C * Na * Nb + dt * kb * lap));
            add(dof[r + 2], dof[c + 3], C * Na * Nb); add(dof[r + 3], dof[c + 2], C * Na * Nb);
          }
        }
      }
    }
    // pressure of the probe on the surface (partial elements integrated exactly)
    if (load.p) for (let i = 0; i < nx; i++) {
      const x0 = i * hx, u0 = Math.max(x0, load.x - o.a), u1 = Math.min(x0 + hx, load.x + o.a);
      if (u1 <= u0) continue;
      const m = ((u0 + u1) / 2 - x0) / hx, F = load.p * (u1 - u0);
      R[4 * id(i, ny) + 1] -= F * (1 - m); R[4 * id(i + 1, ny) + 1] -= F * m;
    }
  }
  function solve() {                      // banded LDL^T, no pivoting (quasi-definite matrix)
    for (let i = 0; i < nd; i++) if (fixed[i]) {
      const v = R[i];                     // here R holds the imposed increment (0 or change of pb)
      for (let k = Math.max(0, i - bw); k < i; k++) { const q = i * W + (k - i + bw); if (v && !fixed[k]) R[k] -= A[q] * v; A[q] = 0; }
      for (let k = i + 1; k <= Math.min(nd - 1, i + bw); k++) { const q = k * W + (i - k + bw); if (v && !fixed[k]) R[k] -= A[q] * v; A[q] = 0; }
      A[i * W + bw] = 1;
    }
    for (let i = 0; i < nd; i++) {
      const i0 = Math.max(0, i - bw), oi = i * W - i + bw;
      let s = A[oi + i], b = R[i];
      for (let k = i0; k < i; k++) {
        const ok = k * W - k + bw; let v = A[oi + k];
        for (let m = Math.max(i0, k - bw); m < k; m++) v -= A[oi + m] * A[ok + m];      // A[oi+m] holds L*D
        A[oi + k] = v;
      }
      for (let k = i0; k < i; k++) { const l = A[oi + k] / A[k * W + bw]; s -= l * A[oi + k]; b -= l * R[k]; A[oi + k] = l; }
      A[oi + i] = s; R[i] = b;
    }
    for (let i = 0; i < nd; i++) R[i] /= A[i * W + bw];
    for (let i = nd - 1; i >= 0; i--) { const v = R[i], oi = i * W - i + bw; for (let k = Math.max(0, i - bw); k < i; k++) R[k] -= A[oi + k] * v; }
  }
  /* One time step = begin(dt, p, x), then iterate() until it returns true.
     An animation can call iterate() once per frame, so that the page never freezes. */
  let sdt = 1, it = 0;
  function begin(dt, p, x) { Un.set(U); load = { x: x, p: p }; sdt = dt; it = 0; }
  function iterate(tol) {
    assemble(sdt);
    for (let q = 0; q < nd; q++) if (fixed[q]) R[q] = 0;                    // imposed increments
    for (let j = 0; j <= ny; j++) { R[4 * id(0, j) + 3] = pin - U[4 * id(0, j) + 3]; R[4 * id(nx, j) + 3] = -U[4 * id(nx, j) + 3]; }
    solve();
    let big = 0;
    for (let q = 0; q < nd; q++) if (q % 4 > 1) big = Math.max(big, Math.abs(R[q]));
    const s = Math.min(1, 4 / big);                 // damping: the vessel law is steep, no jump above 4 kPa
    for (let q = 0; q < nd; q++) U[q] += s * R[q];
    if (++it < 25 && big > (tol || 1e-4)) return false;
    t += sdt;
    return true;
  }
  function step(dt, p, x, tol) { begin(dt, p, x); while (!iterate(tol)); return it; }
  /* fields at a point: { ux, uy, pl, pb, eb (relative), qx, qy (blood flux, mm/s) } */
  const out = {};
  function at(x, y, V) {
    V = V || U;
    const fi = Math.min(nx - 1e-9, Math.max(0, x / hx)), i = Math.floor(fi), m = fi - i;
    let j = 0; while (j < ny - 1 && ys[j + 1] < y) j++;
    const hy = ys[j + 1] - ys[j], r = Math.min(1, Math.max(0, (y - ys[j]) / hy));
    const a = 4 * id(i, j), b = 4 * id(i + 1, j), c = 4 * id(i + 1, j + 1), d = 4 * id(i, j + 1);
    const w0 = (1 - m) * (1 - r), w1 = m * (1 - r), w2 = m * r, w3 = (1 - m) * r;
    const f = k => w0 * V[a + k] + w1 * V[b + k] + w2 * V[c + k] + w3 * V[d + k];
    out.ux = f(0); out.uy = f(1); out.pl = f(2); out.pb = f(3);
    const q = out.pl - out.pb, kb = kbf(q);
    out.eb = eb(q) / eb0;
    out.qx = -kb * ((1 - r) * (V[b + 3] - V[a + 3]) + r * (V[c + 3] - V[d + 3])) / hx;
    out.qy = -kb * ((1 - m) * (V[d + 3] - V[a + 3]) + m * (V[c + 3] - V[b + 3])) / hy;
    return out;
  }
  /* lighter versions for the drawing: displacement only (into o2), opening of the vessels only */
  const o2 = { x: 0, y: 0 }, row = new Uint8Array(401);
  for (let k = 0, j = 0; k <= 400; k++) { while (j < ny - 1 && ys[j + 1] <= H * k / 400) j++; row[k] = j; }
  let n0 = 0, n1 = 0, n2 = 0, n3 = 0, g0 = 0, g1 = 0, g2 = 0, g3 = 0;
  function locate(x, y) {
    const fi = Math.min(nx - 1e-9, Math.max(0, x / hx)), i = Math.floor(fi), m = fi - i;
    let j = row[Math.max(0, Math.min(400, y / H * 400)) | 0]; if (j < ny - 1 && ys[j + 1] < y) j++;
    const r = Math.min(1, Math.max(0, (y - ys[j]) / (ys[j + 1] - ys[j])));
    n0 = 4 * id(i, j); n1 = 4 * id(i + 1, j); n2 = n1 + 4; n3 = n0 + 4;
    g0 = (1 - m) * (1 - r); g1 = m * (1 - r); g2 = m * r; g3 = (1 - m) * r;
  }
  function shift(x, y, V) { locate(x, y); o2.x = g0 * V[n0] + g1 * V[n1] + g2 * V[n2] + g3 * V[n3]; o2.y = g0 * V[n0 + 1] + g1 * V[n1 + 1] + g2 * V[n2 + 1] + g3 * V[n3 + 1]; return o2; }
  function open(x, y, V) { locate(x, y); return eb(g0 * (V[n0 + 2] - V[n0 + 3]) + g1 * (V[n1 + 2] - V[n1 + 3]) + g2 * (V[n2 + 2] - V[n2 + 3]) + g3 * (V[n3 + 2] - V[n3 + 3])) / eb0; }
  /* any unknown (0 ux, 1 uy, 2 pl, 3 pb) at the point last given to shift() or open() */
  function here(k, V) { return g0 * V[n0 + k] + g1 * V[n1 + k] + g2 * V[n2 + k] + g3 * V[n3 + k]; }
  /* pressure of the interstitial fluid under the probe: mean of pl down to 3 mm */
  function fluid(x, V) { let s = 0; for (let k = 0; k < 9; k++) for (let j = 0; j < 6; j++) s += at(x - .8 * o.a + k * .2 * o.a, H - .25 - .55 * j, V).pl; return s / 54; }
  /* blood flux seen by the laser probe: mean of qx in the first 0.5 mm under it */
  function flux(x, V) {
    let s = 0, n = 0;
    for (let k = 0; k < 16; k++) for (let m = 0; m < 4; m++) { s += at(x - o.a + (k + .5) * o.a / 8, H - (m + .5) * o.probeDepth / 4, V).qx; n++; }
    return s / n;
  }
  function sink(x, V) { let s = 0; for (let k = 0; k <= 8; k++) s += at(x - o.a + k * o.a / 4, H, V).uy; return s / 9; }
  /* rest state: the blood pressure is raised in 5 steps of 1 s, then the tissue settles (if asked) */
  function rest(settle) {
    U.fill(0);
    for (let k = 1; k <= 5; k++) { pin = o.pin * k / 5; step(1, 0, L / 2); }
    if (settle) for (let d = 10; d < 1e6; d *= 4) step(d, 0, L / 2);
    t = 0;
  }
  return { L, H, nx, ny, U, ys, o, begin, iterate, step, at, shift, open, here, flux, fluid, sink, rest, get time() { return t; } };
}
if (typeof module !== 'undefined') module.exports = SkinModel;
