// Batverse – Gotham: Gelaende und Wasser (Plan G1, Schritt G1a, Nicolas 2026-11-12 "mit G1 starten")
// Teil der Seite sachen/batverse/ (klassisches Skript, Reihenfolge in index.html; gemeinsame Namen ueber den globalen Bereich)
// Braucht GOTHAM aus ../gotham/daten.js (dieselben Daten wie die Planungskarte) und wird von genH0 (strassen/hauptstrasse.js) benutzt.
"use strict";

// Insel und Wasser werden genau wie in der Karte (gotham/index.html) berechnet: Inselumriss weich (Catmull-Rom), Fluesse als Band in ihrer Breite
// je Uferstueck, Meer im Sueden, alles in ein 8-m-Raster gezeichnet und weichgezeichnet (Festland-Ufer rund), Wasser bei 50 %.
// Daraus zwei Abstandsfelder (Karten-Meter, Chamfer-Abstand): DI = Abstand zum Inselrand (innen negativ), DW = Abstand zum Wasserrand
// (Wasser samt Insel innen negativ, Festland positiv).
// Hoehen (Welt-y, daten.js hoehen): Insel flach auf Strassenebene (-12, Nicolas 2026-11-12: 4 m angehoben, vorher -16); Wasser bei SEA_Y (-34); Flussgrund am Ufer ein 6 m breiter Kiesstreifen knapp
// ueber dem Wasser, dann weich tiefer bis -46 (12 m Wasser); Festland gegenueber steigt natuerlich an (ca. 18 Grad, etwas uneben) und geht in die
// bestehenden Berge ueber, die nur dort weichen (Nicolas 2026-11-12: "Nur Gotham-Flaeche", "Natuerlich abfallend").
// Lage: Karte -> Spiel ueber manorLage (Spiel = Drehung um -dreh von (Karte - Lage)); die Manor bleibt bei 0 / 0. Um die Manor (unter 1000 m) bleibt
// alles wie bisher, zwischen 1000 und 1300 m wird uebergeblendet.
const GOT = (() => {
  const G = GOTHAM, L = G.manorLage, t = L.dreh * Math.PI / 180, ct = Math.cos(t), st = Math.sin(t), WA = G.wasser;
  const toMap = (x, z) => [x * ct - z * st + L.x, x * st + z * ct + L.z];
  const toGame = (mx, mz) => { const dx = mx - L.x, dz = mz - L.z; return [dx * ct + dz * st, -dx * st + dz * ct]; };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  // weiche Linie wie in der Karte (Catmull-Rom, ca. alle step m)
  function smoothL(P, step = 8, closed = false) {
    if (closed) P = [...P, P[0]];
    const n = P.length, Q = k => closed ? P[((k % (n - 1)) + (n - 1)) % (n - 1)] : P[cl(k, 0, n - 1)], out = [];
    for (let i = 0; i < n - 1; i++) {
      const p0 = Q(i - 1), p1 = P[i], p2 = P[i + 1], p3 = Q(i + 2), m = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
      for (let s = 0; s < m; s++) { const u = s / m, u2 = u * u, u3 = u2 * u;
        out.push([0, 1].map(c => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * u + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * u3))); }
    }
    out.push(P[n - 1]); return out;
  }
  const insel = smoothL(G.insel.umriss, 20, true); insel.pop();
  const meer = [...smoothL(WA.kueste, 20), ...WA.kuesteAlt, [1700, 2600], [-5200, 2600]];
  const IX = insel.map(p => p[0]), IZ = insel.map(p => p[1]), ICX = (Math.min(...IX) + Math.max(...IX)) / 2, ICZ = (Math.min(...IZ) + Math.max(...IZ)) / 2;
  const NI = insel.length, flussW = insel.map((p, i) => { const a = insel[(i + NI - 1) % NI], b = insel[(i + 1) % NI]; let nx = b[1] - a[1], nz = -(b[0] - a[0]); const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    if (nx * (p[0] - ICX) + nz * (p[1] - ICZ) < 0) { nx = -nx; nz = -nz; }
    return nx * nx * (nx > 0 ? WA.ost.breite : WA.west.breite) + nz * nz * (nz < 0 ? WA.nord.breite : WA.sued.breite); });
  for (let it = 0; it < 3; it++) { const w = flussW.slice(); flussW.forEach((_, i) => flussW[i] = (w[(i + NI - 1) % NI] + 2 * w[i] + w[(i + 1) % NI]) / 4); }
  // Raster (Karten-Koordinaten) ueber Insel, Fluesse und einen Rand fuer das ansteigende Festland
  const C = 8, X0 = Math.floor(Math.min(...IX) / 100) * 100 - 1100, Z0 = Math.floor(Math.min(...IZ) / 100) * 100 - 1100;
  const NX = Math.ceil((Math.max(...IX) + 1100 - X0) / C), NZ = Math.ceil((Math.max(...IZ) + 1100 - Z0) / C), N = NX * NZ;
  const draw = fn => { const cv = document.createElement("canvas"); cv.width = NX; cv.height = NZ; const c = cv.getContext("2d");
    c.setTransform(1 / C, 0, 0, 1 / C, -X0 / C, -Z0 / C); c.fillStyle = c.strokeStyle = "#000"; c.lineCap = "round"; fn(c);
    const px = c.getImageData(0, 0, NX, NZ).data, f = new Float32Array(N); for (let k = 0; k < N; k++) f[k] = px[k * 4 + 3] / 255; return f; };
  const poly = (c, P) => { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); };
  const isl = draw(c => poly(c, insel));
  const wat = draw(c => { poly(c, meer); poly(c, insel); for (let i = 0; i < NI; i++) { const a = insel[i], b = insel[(i + 1) % NI]; c.lineWidth = 2 * flussW[i]; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); } });
  { const r = Math.max(1, Math.round((WA.rundung || 60) / C / 1.7)), tmp = new Float32Array(N);   // dreifacher Kastenfilter wie in der Karte
    const box = (src, dst, n, m, sa, sb) => { for (let b = 0; b < m; b++) { let s = 0; const at = a => src[cl(a, 0, n - 1) * sa + b * sb];
      for (let a = -r; a <= r; a++) s += at(a); for (let a = 0; a < n; a++) { dst[a * sa + b * sb] = s / (2 * r + 1); s += at(a + r + 1) - at(a - r); } } };
    for (let it = 0; it < 3; it++) { box(wat, tmp, NX, NZ, 1, NX); box(tmp, wat, NZ, NX, NX, 1); } }
  // vorzeichenbehafteter Abstand (Chamfer 1 / Wurzel 2, zwei Durchgaenge), in Metern
  function sdf(inside) {
    const INF = 1e9, a = new Float32Array(N), b = new Float32Array(N), D = Math.SQRT2;
    const pass = (d) => {
      for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) { const q = k * NX + i; let v = d[q]; if (!v) continue;
        if (i > 0) v = Math.min(v, d[q - 1] + 1); if (k > 0) { v = Math.min(v, d[q - NX] + 1); if (i > 0) v = Math.min(v, d[q - NX - 1] + D); if (i < NX - 1) v = Math.min(v, d[q - NX + 1] + D); } d[q] = v; }
      for (let k = NZ - 1; k >= 0; k--) for (let i = NX - 1; i >= 0; i--) { const q = k * NX + i; let v = d[q]; if (!v) continue;
        if (i < NX - 1) v = Math.min(v, d[q + 1] + 1); if (k < NZ - 1) { v = Math.min(v, d[q + NX] + 1); if (i < NX - 1) v = Math.min(v, d[q + NX + 1] + D); if (i > 0) v = Math.min(v, d[q + NX - 1] + D); } d[q] = v; }
    };
    for (let q = 0; q < N; q++) { const inn = inside(q); a[q] = inn ? 0 : INF; b[q] = inn ? INF : 0; }
    pass(a); pass(b);
    const s = new Float32Array(N); for (let q = 0; q < N; q++) s[q] = (a[q] > 0 ? a[q] - 0.5 : 0.5 - b[q]) * C; return s;
  }
  const DI = sdf(q => isl[q] >= 0.5), DW = sdf(q => wat[q] >= 0.5 || isl[q] >= 0.5);
  const samp = (F, mx, mz) => { const fx = (mx - X0) / C - 0.5, fz = (mz - Z0) / C - 0.5, i = cl(Math.floor(fx), 0, NX - 2), k = cl(Math.floor(fz), 0, NZ - 2), u = cl(fx - i, 0, 1), v = cl(fz - k, 0, 1), q = k * NX + i;
    return (F[q] * (1 - u) + F[q + 1] * u) * (1 - v) + (F[q + NX] * (1 - u) + F[q + NX + 1] * u) * v; };
  const inField = (mx, mz) => mx > X0 + C && mz > Z0 + C && mx < X0 + (NX - 2) * C && mz < Z0 + (NZ - 2) * C;
  const STR = G.hoehen.strasse, WY = G.hoehen.wasser;
  return {
    STR, WY, BED: WY - 12, toMap, toGame, insel, inField,
    // Gewicht der Gotham-Ebene: um die Manor nichts aendern
    w: (x, z) => { const r = Math.hypot(x, z); return r < 1000 ? 0 : r > 1300 ? 1 : (r - 1000) / 300; },
    sdi: (mx, mz) => samp(DI, mx, mz), sdw: (mx, mz) => samp(DW, mx, mz),
    di: (x, z) => { const [mx, mz] = toMap(x, z); return inField(mx, mz) ? samp(DI, mx, mz) : 1e4; },
    dw: (x, z) => { const [mx, mz] = toMap(x, z); return inField(mx, mz) ? samp(DW, mx, mz) : 1e4; },
    water: (x, z) => { const [mx, mz] = toMap(x, z); return inField(mx, mz) && samp(DW, mx, mz) < 0 && samp(DI, mx, mz) > 0; },
    bbox: (() => { const P = [[X0, Z0], [X0 + NX * C, Z0], [X0, Z0 + NZ * C], [X0 + NX * C, Z0 + NZ * C]].map(([a, b]) => toGame(a, b)); const xs = P.map(p => p[0]), zs = P.map(p => p[1]);
      return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; })(),
  };
})();
// G1d: genaue Uferlinie der Insel im Spiel (Punkte alle ca. 20 m, Umlauf wie in der Karte) und Abstand dazu (innen negativ). Das Abstandsfeld DI ist
// nur auf ca. 6 m genau (8-m-Raster); am Ufer zaehlt diese Linie: dort steht die Kaimauer (gotham/gotham-kai.js).
{
  const P = GOT.insel.map(([mx, mz]) => GOT.toGame(mx, mz)), n = P.length;
  let A = 0; for (let i = 0; i < n; i++) { const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % n]; A += x0 * z1 - x1 * z0; }
  const sg = A > 0 ? 1 : -1, C = 40, B = new Map(), key = (i, k) => i * 100000 + k;
  // Normale nach innen je Strecke: (-dz, dx) * sg zeigt bei Umlauf mit A > 0 nach innen
  const segs = P.map((a, i) => { const b = P[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return { a, b, dx, dz, l, nx: -dz / l * sg, nz: dx / l * sg }; });
  segs.forEach((g, i) => { const x0 = Math.min(g.a[0], g.b[0]), x1 = Math.max(g.a[0], g.b[0]), z0 = Math.min(g.a[1], g.b[1]), z1 = Math.max(g.a[1], g.b[1]);
    for (let ci = Math.floor(x0 / C); ci <= Math.floor(x1 / C); ci++) for (let ck = Math.floor(z0 / C); ck <= Math.floor(z1 / C); ck++) { const k = key(ci, ck); if (!B.has(k)) B.set(k, []); B.get(k).push(i); } });
  GOT.edgePts = P; GOT.edgeIn = P.map((_, i) => { const g0 = segs[(i + n - 1) % n], g1 = segs[i], x = g0.nx + g1.nx, z = g0.nz + g1.nz, l = Math.hypot(x, z) || 1; return [x / l, z / l]; });
  // Abstand zur Linie, Vorzeichen ueber die Innennormale der naechsten Strecke (an Ecken gemittelt); weiter als ca. 40 m: Abstandsfeld DI
  GOT.edgeSD = (x, z) => {
    const ci = Math.floor(x / C), ck = Math.floor(z / C); let best = 1e9, bs = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = B.get(key(ci + a, ck + b)); if (!L) continue;
      for (const i of L) { const g = segs[i], t = Math.max(0, Math.min(1, ((x - g.a[0]) * g.dx + (z - g.a[1]) * g.dz) / (g.l * g.l))), qx = g.a[0] + g.dx * t, qz = g.a[1] + g.dz * t, d = Math.hypot(x - qx, z - qz);
        if (d < best - 1e-6) { best = d; let nx = g.nx, nz = g.nz; if (t <= 0 || t >= 1) { const v = GOT.edgeIn[t <= 0 ? i : (i + 1) % n]; nx = v[0]; nz = v[1]; } bs = (x - qx) * nx + (z - qz) * nz > 0 ? -1 : 1; } } }
    return best < 1e9 ? best * bs : GOT.di(x, z);
  };
}
// G2c (Nicolas 2026-11-12: "im Nordosten gehen die Bruecken in die Berge rein"): hinter dem anderen Ufer je Bruecke ein Anschluss im Festland,
// 40 m flach auf Fahrbahnhoehe, dann 6 % Steigung (bis 420 m): hoeheres Gelaende wird eingeschnitten (Boeschung 1:1), tieferes Land bis 120 m hinter
// dem Ufer zu einem Damm aufgeschuettet (Boeschung ca. 1:1,4; nur auf Land, nicht im Wasser). Die Strassen darauf kommen mit G2d.
GOT.cuts = GOTHAM_STADT.bruecken.map(b => { const P = b.pts.map(([x, z]) => GOT.toGame(x, z)), a = P[0], e = P[P.length - 1], L = Math.hypot(e[0] - a[0], e[1] - a[1]);
  const ux = (e[0] - a[0]) / L, uz = (e[1] - a[1]) / L; return { a, ux, uz, s0: L - 25, inner: b.w / 2 + 6.5 }; });
function gothamCut(x, z, g, land) {
  for (const c of GOT.cuts) { const dx = x - c.a[0], dz = z - c.a[1], s = dx * c.ux + dz * c.uz; if (s < c.s0 - 10 || s > c.s0 + 420) continue;
    const lat = Math.abs(dz * c.ux - dx * c.uz); if (lat > c.inner + 140) continue;
    const hc = GOT.STR + Math.max(0, s - c.s0 - 40) * 0.06, out = Math.max(0, lat - c.inner);
    g = Math.min(g, hc + out);
    if (land && s > c.s0 - 5 && s < c.s0 + 120) g = Math.max(g, hc - out * 0.7); }
  return g;
}
// Hoehe mit Gotham (h = bisherige Hoehe aus genH0). Insel flach, Fluesse mit Kiesrand und Grund, Festland weich ansteigend bis zu den Bergen.
function gothamH(x, z, h) {
  let w = GOT.w(x, z); if (w <= 0) return h;
  const [mx, mz] = GOT.toMap(x, z); if (!GOT.inField(mx, mz)) return h;
  if (typeof XI !== "undefined" && XI) { const xd = XI.d(x, z); if (xd < 80) { w *= sst(-40, 80, xd); if (w <= 0) return h; } }   // Arkham-Insel im Gotham-Wasser: dort gilt genH0 (Kueste aus XI)
  let sd = GOT.sdi(mx, mz), g; if (Math.abs(sd) < 24) sd = GOT.edgeSD(x, z);   // am Ufer genau (G1d)
  if (sd < -6) g = GOT.STR;                                                    // Insel: Strassenebene; die letzten 6 m vor dem Ufer liegen unter der Kai-Platte (G1d)
  else { const dw = GOT.sdw(mx, mz);
    if (dw < 0 || sd < 0) { const ds = Math.min(Math.max(sd, 0), -dw); g = GOT.WY + 0.4 - (GOT.WY + 0.4 - GOT.BED) * sst(6, 80, ds); }   // Fluss: Kiesstreifen am Mauerfuss, dann bis 12 m tief
    // Wo Gotham Land vorsieht, das Gelaende aber Meer der Manor ist (ihre Kuestenlinie gedacht nach Westen verlaengert), flache Ebene knapp ueber dem Wasser
    else g = Math.min(h < GOT.WY + 1 ? GOT.WY + 3 + Math.min(20, dw * 0.08) : h, GOT.WY + 0.6 + dw * 0.32 + 5 * (vnoise(x / 70 + 41, z / 70 + 17) - 0.5) * sst(0, 80, dw)); }   // Festland: natuerlich ansteigend, Berge dahinter bleiben
  const res = h + (g - h) * w;
  // Brueckenanschluss (G2c) auch im Uebergang zur Manor voll, erst unter 1000 m bleibt alles wie bisher
  const wc = Math.min(1, (Math.hypot(x, z) - 1000) / 60); if (wc <= 0) return res;
  const land = sd >= 0 && GOT.sdw(mx, mz) > 4;
  return res + (gothamCut(x, z, res, land) - res) * wc;
}
// G1b: Gotham-Bereich fuer das eigene 4-m-Raster (gotham-raster.js). Rechteck mit Kanten auf dem 40-m-Raster des Fernrings und 15 x 256 m gross,
// deckt Insel, Fluesse und Ufer ab; dazu mehr als GOT_R0 von der Manor (naeher bleibt das Hauptraster).
const GOT_R = { x0: -4240, x1: -400, z0: -1040, z1: 2800 }, GOT_R0 = 1050;
const inGothamR = (x, z) => x >= GOT_R.x0 && x <= GOT_R.x1 && z >= GOT_R.z0 && z <= GOT_R.z1;
const inGothamG = (x, z) => inGothamR(x, z) && x * x + z * z > GOT_R0 * GOT_R0;

// G2d: Strassen auf dem Festland (Nicolas 2026-11-12 "dann direkt Festland"): Highway, Highway-Zubringer, Strasse zur Manor, Zufahrten Westen/Sueden
// aus der Karte (GOTHAM_STADT.haupt), nur die Stuecke an Land (nicht auf der Insel, nicht im Wasser, innerhalb der Weltgrenze), alle 4 m.
// Hoehe: Gelaende ohne Strassen entlang der Linie, +-40 m gemittelt, mindestens 4 m ueber dem Wasser, an Brueckenenden genau die Fahrbahn,
// hoechstens 7 % Steigung (Durchgaenge vor und zurueck). Das Gelaende folgt (Fahrbahn plus 2 m Bankett eben, dann Einschnitt 1:1 bzw. Damm 1:1,4).
// Boden auf der Fahrbahn: gothamRoadAt (wie bei den Bruecken). Aufbau beim ersten Aufruf von genH0 (GLAND.building verhindert die Rueckkopplung).
const GLAND = { roads: null, building: false, grid: null, C: 25, ids: ["highway", "highway-bruecke", "manor-strasse", "nord-zufahrt", "west-nord", "west-sued"] };
const glKey = (i, k) => i * 100000 + k;
// Hoehe der Manor-Hauptstrasse an ihrem Suedwest-Ende, gerechnet wie MAIN.ys (zweimal +-35 Proben gemittelt), mit dem Gelaende im jetzigen Baustand:
// nicht merken, glandBuild ruft das mehrmals auf (Review 2026-12-24, A7)
function glMainY0() { const raw = MAIN.samples.slice(0, 71).map(([x, z]) => genH0(x, z)), m = a => a.map((_, i) => { let t = 0, c = 0; for (let k = Math.max(0, i - 35); k <= Math.min(a.length - 1, i + 35); k++) { t += a[k]; c++; } return t / c; }); return m(m(raw))[0]; }
// Fahrbahnhoehen r.y aus natuerlichem Verlauf h0 und festen Punkten pin: hoechstens 7 % (Durchgaenge vor und zurueck, je echtem Abstand). Erreicht die Strasse zwischen
// zwei festen Stellen das Gelaende nie (tiefer Einschnitt), wird die Kuppe dazwischen auf die hoehere der beiden gekappt, sonst Berg- und Talfahrt (Review 2026-12-24)
function glandSteig(r) { const { h0, pin, s } = r, n = h0.length, y = r.y = Float32Array.from(h0, (v, i) => pin[i] ?? v), lim = (i, k) => { const g = 0.07 * Math.abs(s[i] - s[k]); y[i] = Math.min(y[k] + g, Math.max(y[k] - g, y[i])); };
  for (let it = 0; it < 4; it++) { for (let i = 1; i < n; i++) if (pin[i] === null) lim(i, i - 1); for (let i = n - 2; i >= 0; i--) if (pin[i] === null) lim(i, i + 1); }
  for (let i = 0, a = -1; i < n; i++) if (pin[i] !== null) { if (a >= 0) { let frei = false; for (let k = a + 1; k < i && !frei; k++) frei = y[k] > h0[k] - 0.05; if (!frei) for (let k = a + 1; k < i; k++) y[k] = Math.min(y[k], Math.max(pin[a], pin[i])); } a = i; }
}
function glandBuild() {
  GLAND.building = true; const roads = [];
  const ends = GOT.cuts.map(c => [c.a[0] + c.ux * (c.s0 + 25), c.a[1] + c.uz * (c.s0 + 25), c]);
  for (const h of GOTHAM_STADT.haupt) { if (!GLAND.ids.includes(h.id)) continue;
    const P0 = h.pts.map(([x, z]) => GOT.toGame(x, z)), P = [P0[0]];
    for (let i = 1; i < P0.length; i++) { const a = P0[i - 1], b = P0[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / 4)); for (let k = 1; k <= n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    let run = [];
    const push = () => { if (run.length > 6) roads.push({ id: h.id, name: h.name, w: h.w, pts: run }); run = []; };
    for (const p of P) { const ok = GOT.edgeSD(p[0], p[1]) > 2 && !GOT.water(p[0], p[1]) && Math.hypot(p[0], p[1]) < WELT_R - 60; if (ok) run.push(p); else push(); } push(); }   // bis zur heutigen Weltgrenze (vorher Kreis LIMIT_WORLD: die Zufahrt hinter der Westbruecke fehlte, sie endete im Gras; Review 2026-12-24, S13)
  // Enden bis 80 m neben einem Brueckenende an die Bruecke anschliessen (Nicolas 2026-11-12: Nordbruecke endete im Gras, Highway 47 m daneben):
  // vom Brueckenende 25 m gerade in Brueckenrichtung, dann zum Strassenende
  for (const r of roads) for (const end of [0, 1]) { const P = r.pts, e = (end ? P[P.length - 1] : P[0]).slice();
    let best = null; for (const [ex, ez, c] of ends) { const d = Math.hypot(ex - e[0], ez - e[1]); if (d > 3 && d < 80 && (!best || d < best[0])) best = [d, ex, ez, c]; }
    if (!best) continue; const [, ex, ez, c] = best, add = [];
    // Punkte hinter oder neben dem Brueckenende (weniger als 45 m in Brueckenrichtung davor) weglassen, sonst entsteht eine Haarnadel
    const ahead = q => (q[0] - ex) * c.ux + (q[1] - ez) * c.uz; while (P.length > 4 && ahead(end ? P[P.length - 1] : P[0]) < 15) { if (end) P.pop(); else P.shift(); }
    const e2 = end ? P[P.length - 1] : P[0]; e[0] = e2[0]; e[1] = e2[1];
    // weiche Kurve (kubisch): beginnt in Brueckenrichtung, endet in Fahrtrichtung der Strasse
    const f = end ? P[P.length - 2] : P[1], tl = Math.hypot(e[0] - f[0], e[1] - f[1]) || 1, tx = (e[0] - f[0]) / tl, tz = (e[1] - f[1]) / tl, D = Math.min(40, Math.hypot(e[0] - ex, e[1] - ez) * 0.45);   // Kontrollpunkte kuerzer als der Abstand, sonst Schlaufe
    const B = [[ex, ez], [ex + c.ux * D, ez + c.uz * D], [e[0] + tx * D, e[1] + tz * D], e], len = Math.hypot(e[0] - ex, e[1] - ez) + D, nb = Math.max(4, Math.ceil(len * 1.3 / 4));
    for (let i = 0; i < nb; i++) { const t = i / nb, m = 1 - t; add.push([0, 1].map(j => m * m * m * B[0][j] + 3 * m * m * t * B[1][j] + 3 * m * t * t * B[2][j] + t * t * t * B[3][j])); }
    if (end) P.push(...add.reverse()); else P.unshift(...add); }
  // Enden, die bis 30 m vor einer anderen Festlandstrasse aufhoeren, bis an deren Mitte verlaengern (Nicolas 2026-11-12: Highway-Zubringer endete neben dem Highway)
  // schraeg nach vorn einfaedeln (Ziel: naechster Punkt der anderen Strasse zu einem Punkt 45 m voraus), nicht rechtwinklig
  for (const r of roads) for (const end of [0, 1]) { const P = r.pts, e = end ? P[P.length - 1] : P[0], f = end ? P[P.length - 2] : P[1], fl = Math.hypot(e[0] - f[0], e[1] - f[1]) || 1, ahead = [e[0] + (e[0] - f[0]) / fl * 45, e[1] + (e[1] - f[1]) / fl * 45]; let best = null;
    for (const o of roads) { if (o === r) continue; for (let j = 1; j < o.pts.length; j++) { const a = o.pts[j - 1], b = o.pts[j], dx = b[0] - a[0], dz = b[1] - a[1], LL = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((ahead[0] - a[0]) * dx + (ahead[1] - a[1]) * dz) / LL)), q = [a[0] + dx * t, a[1] + dz * t], d = Math.hypot(e[0] - q[0], e[1] - q[1]);
      if (d > 1 && d < 70 && Math.hypot(ahead[0] - q[0], ahead[1] - q[1]) < 35 && (!best || d < best[0])) best = [d, q]; } }
    if (best) { const [d, q] = best, nn = Math.ceil(d / 4), add = []; for (let k = 1; k <= nn; k++) add.push([e[0] + (q[0] - e[0]) * k / nn, e[1] + (q[1] - e[1]) * k / nn]); if (end) P.push(...add); else P.unshift(...add.reverse()); } }
  // Hoehen: natuerlicher Verlauf h0 und feste Punkte pin (Brueckenenden, Anschluss an die Hauptstrasse der Manor, Einmuendungen, Kreuzungen); s = Weg ab Anfang
  const anMain = p => Math.hypot(p[0] - MAIN.samples[0][0], p[1] - MAIN.samples[0][1]) < 6, main0 = glMainY0() + 0.05;
  for (const r of roads) { const n = r.pts.length, raw = r.pts.map(([x, z]) => genH0(x, z)); r.h0 = new Float32Array(n); r.s = [0]; r.pin = r.pts.map(p => ends.some(([ex, ez]) => Math.hypot(p[0] - ex, p[1] - ez) < 45) ? GOT.STR : anMain(p) ? main0 : null);
    for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let k = Math.max(0, i - 10); k <= Math.min(n - 1, i + 10); k++) { s += raw[k]; c++; } r.h0[i] = Math.max(GOT.WY + 4, s / c); if (i) r.s.push(r.s[i - 1] + Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1])); }
    glandSteig(r); }
  // Gemeinsame Stellen zweier Strassen (Review 2026-12-24, S1/S13): zuerst Einmuendungen (Strassenende auf einer anderen Strasse, deren Hoehe gilt), dann Kreuzungen
  // mitten in der Strecke (die tiefere Hoehe gilt). Vorher wurden nur Enden angeglichen: bei -845/272 lief die Manor-Strasse 6,7 m unter dem Highway in den Erdwall.
  const cross = [], an = (r, x, z) => { let b = null; for (let j = 1; j < r.pts.length; j++) { const p = r.pts[j - 1], dx = r.pts[j][0] - p[0], dz = r.pts[j][1] - p[1], LL = dx * dx + dz * dz, t = LL ? Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / LL)) : 0, ex = x - p[0] - dx * t, ez = z - p[1] - dz * t, dd = ex * ex + ez * ez;
    if (!b || dd < b.dd) b = { dd, x: p[0] + dx * t, z: p[1] + dz * t, s: r.s[j - 1] + (r.s[j] - r.s[j - 1]) * t, y: r.y[j - 1] + (r.y[j] - r.y[j - 1]) * t }; } b.d = Math.sqrt(b.dd); return b; };
  for (const r of roads) for (const p of [r.pts[0], r.pts[r.pts.length - 1]]) { let b = null; for (const o of roads) { if (o === r) continue; const q = an(o, p[0], p[1]); if (q.d < o.w / 2 + 3 && (!b || q.d < b.d)) { b = q; b.o = o; } } if (b) cross.push({ x: b.x, z: b.z, r, o: b.o, ende: true }); }
  for (let a = 0; a < roads.length; a++) for (let b = a + 1; b < roads.length; b++) { const A = roads[a].pts, B = roads[b].pts, [x0, x1, z0, z1] = [0, 1].flatMap(k => [Math.min(...B.map(p => p[k])) - 5, Math.max(...B.map(p => p[k])) + 5]);
    for (let i = 1; i < A.length; i++) if (A[i][0] > x0 && A[i][0] < x1 && A[i][1] > z0 && A[i][1] < z1) for (let j = 1; j < B.length; j++) { const p = A[i - 1], q = B[j - 1], ux = q[0] - p[0], uz = q[1] - p[1]; if (ux > 9 || ux < -9 || uz > 9 || uz < -9) continue;   // Stuecke bis 4 m lang
    const ax = A[i][0] - p[0], az = A[i][1] - p[1], bx = B[j][0] - q[0], bz = B[j][1] - q[1], D = ax * bz - az * bx, t = (ux * bz - uz * bx) / D, v = (ux * az - uz * ax) / D; if (!(t >= 0 && t <= 1 && v >= 0 && v <= 1)) continue;
    const x = p[0] + ax * t, z = p[1] + az * t; if (!cross.some(c => Math.hypot(c.x - x, c.z - z) < 25)) cross.push({ x, z, r: roads[a], o: roads[b], ende: false }); } }
  // Beide Strassen liegen dort eben und gleich hoch (Halbmesser rr der Asphaltscheibe aus gotham-strassen.js, Proben bis 4 m), aber nur so hoch oder tief, wie es von
  // allen schon festen Punkten beider Strassen mit 7 % erreichbar ist; danach gilt davor und dahinter wieder die Steigungsgrenze
  for (const c of cross) { const R = [c.r, c.o], q = R.map(r => an(r, c.x, c.z)); c.rr = Math.max(c.r.w, c.o.w) / 2 + 2; let lo = -1e9, hi = 1e9;
    const Z = R.map((r, k) => r.s.map((s, i) => i).filter(i => Math.abs(r.s[i] - q[k].s) < c.rr + 4));
    R.forEach((r, k) => { const s0 = r.s[Z[k][0]], s1 = r.s[Z[k][Z[k].length - 1]]; r.pin.forEach((h, i) => { if (h === null) return; const g = 0.07 * Math.max(0, s0 - r.s[i], r.s[i] - s1); lo = Math.max(lo, h - g); hi = Math.min(hi, h + g); }); });
    c.y = Math.max(lo, Math.min(hi, c.ende ? q[1].y : Math.min(q[0].y, q[1].y))); R.forEach((r, k) => { for (const i of Z[k]) if (r.pin[i] === null) r.pin[i] = c.y; glandSteig(r); });
    // spitz einmuendend (Zubringer am Highway): solange sich die ebenen Gelaendestreifen (Fahrbahn + 8 m) beider Strassen beruehren, gilt als Verlauf die Hoehe, die die
    // andere Strasse auf der Trennlinie dazwischen hat (gleich weit von beiden Raendern). Sonst steht zwischen ihnen Gelaende ueber der tieferen Fahrbahn
    if (c.ende) { const { r, o } = c, n = r.pts.length, d = q[0].s < r.s[n - 1] / 2 ? 1 : -1;
      for (let i = d > 0 ? 1 : n - 2; i > 0 && i < n - 1; i += d) { const [x, z] = r.pts[i], a = r.pts[i - 1], b = r.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m = an(o, x, z);
        let nx = (a[1] - b[1]) / L, nz = (b[0] - a[0]) / L; const co = ((m.x - x) * nx + (m.z - z) * nz) / (m.d || 1); if (Math.abs(co) < 0.25) { if (m.d > (r.w + o.w) / 2 + 16) break; continue; }   // etwa rechtwinklig: ebene Stelle genuegt
        if (co < 0) { nx = -nx; nz = -nz; } let u = 0, e = r.w / 2 + 8, p = an(o, x + nx * e, z + nz * e); if (p.d - o.w / 2 > 8) break;
        for (let k = 0; k < 9; k++) { const t = (u + e) / 2; p = an(o, x + nx * t, z + nz * t); if (p.d - o.w / 2 > t - r.w / 2) u = t; else e = t; } if (r.pin[i] === null) r.h0[i] = p.y; }
      glandSteig(r); } }
  const grid = new Map(), C = GLAND.C;
  roads.forEach((r, ri) => { for (let j = 1; j < r.pts.length; j++) { const a = r.pts[j - 1], b = r.pts[j]; for (const k of new Set([glKey(Math.floor(a[0] / C), Math.floor(a[1] / C)), glKey(Math.floor(b[0] / C), Math.floor(b[1] / C))])) { if (!grid.has(k)) grid.set(k, []); grid.get(k).push([ri, j]); } } });
  // grobe Vorpruefung: 100-m-Zellen, in deren Naehe (+1 Zelle) eine Festlandstrasse liegt
  const near = new Set(); for (const r of roads) for (const [x, z] of r.pts) { const i = Math.floor(x / 100), k = Math.floor(z / 100); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) near.add(glKey(i + a, k + b)); }
  // dasselbe als Feld (Leistung 2026-11-13: Set-Abfrage je Gelaendepunkt war teurer): 100-m-Zellen ueber +-4400 m
  const NA = new Uint8Array(88 * 88); for (const k of near) { const i = Math.floor(k / 100000 + 0.5) , kk = k - i * 100000; if (i >= -44 && i < 44 && kk >= -44 && kk < 44) NA[(i + 44) * 88 + kk + 44] = 1; }
  GLAND.roads = roads; GLAND.cross = cross; GLAND.grid = grid; GLAND.near = near; GLAND.nearA = NA; GLAND.building = false;
  // Anschluss an die Hauptstrasse der Manor (ihr Suedwest-Ende -61/200): MAIN.ys mittelt spaeter das Gelaende, das dieser Strasse schon folgt. Mit dem unberuehrten
  // Gelaende gerechnet blieb eine Stufe von 0,3 m (Review 2026-12-24, A7). Darum in Schritten, bis beide zusammenpassen (je Schritt bleibt ca. ein Drittel des Fehlers)
  for (let it = 0; it < 5; it++) { const h = glMainY0() + 0.05; for (const r of roads) { let da = false; r.pts.forEach((p, i) => { if (anMain(p)) { r.pin[i] = h; da = true; } }); if (da) glandSteig(r); } }
}
// naechste Festlandstrasse: { r, d (seitlicher Abstand), y (Fahrbahnhoehe dort) } innerhalb von reach, sonst null
function glandNear(x, z, reach) {
  if (GLAND.building) return null; if (!GLAND.roads) glandBuild();
  const ni = Math.floor(x / 100) + 44, nk = Math.floor(z / 100) + 44; if (ni < 0 || ni >= 88 || nk < 0 || nk >= 88 || !GLAND.nearA[ni * 88 + nk]) return null;
  const C = GLAND.C, ci = Math.floor(x / C), ck = Math.floor(z / C), m = Math.ceil(reach / C); let best = null;
  for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) { const L = GLAND.grid.get(glKey(ci + a, ck + b)); if (!L) continue;
    for (const [ri, j] of L) { const r = GLAND.roads[ri], p = r.pts[j - 1], q = r.pts[j], dx = q[0] - p[0], dz = q[1] - p[1], LL = dx * dx + dz * dz, t = LL ? Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / LL)) : 0;
      const d = Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t); if (d < reach && (!best || d - r.w / 2 < best.d - best.r.w / 2)) best = { r, d, y: r.y[j - 1] + (r.y[j] - r.y[j - 1]) * t }; } }
  return best;
}
function gothamLandRoadH(x, z, g) {
  if (x > 0 && z < -600) return g;                                       // Festlandstrassen liegen alle westlich/suedlich der Manor
  const n = glandNear(x, z, 60); if (!n) return g;
  const core = n.r.w / 2 + 8, out = Math.max(0, n.d - core), yy = n.y - 0.1;   // 8 m eben neben der Fahrbahn (Gelaende-Maschen 3-6 m, sonst Wiesenzacken ueber dem Bankett)
  if (out === 0) return yy;
  return g > yy ? Math.min(g, yy + out) : Math.max(g, yy - out * 0.7);
}
// Boden auf einer Festlandstrasse (Fahrbahn plus Bankett), nur wer oben ist
function gothamRoadAt(x, z, feet) {
  if (!GLAND.roads || (x > 0 && z < -600)) return null;
  const n = glandNear(x, z, 12); if (!n || n.d > n.r.w / 2 + 1.5 || feet < n.y - 3) return null;
  return n.y - 0.05;
}

// G2e: zweistoeckige Strassen (Nicolas 2026-11-12 "Ja, G2e"; Plan: Park Row und Uferstrasse Nord, oben normaler Verkehr, 5,5 m darunter die untere
// Strasse (Lower Level) auf Hoehe der Tiefgarage 1). Gleiche Linien wie gotham-strassen.js (4-m-Proben, nur auf der Insel). Unten: Boden GDECK.LY
// (-17,5), Fahrbahnplatte 1 m (Unterkante -13, 4,5 m licht), Innenbreite wie oben Fahrbahn plus Gehsteige (HW = w/2 + 4). Einfahrt an jedem Ende
// als Rampe in der Strassenmitte (RW 7 m, RL 80 m bei ca. 6,9 %, die letzten 12 m flach), die obere Fahrbahn laeuft beidseits daran vorbei; ein Ende
// an einer Bruecke oder nahe am Kai bleibt zu (Wand 30 m vor dem Ende). Gelaende darunter ausgeschnitten (bis HW + 6, damit das 4-m-Raster nicht
// in den Raum ragt), obendrauf deckt eine Platte bis HW + 12 den Ausschnitt ab (gotham-unterstrasse.js). Boden: gothamDeckAt (oben wer oben ist).
// Leistung (Nicolas 2026-11-13): grosse Gotham-Netze (Strassen, Gehsteige, Bordsteine, Kai, untere Strasse) in Zellen von GCELL m teilen. Jede Zelle
// wird nur gezeichnet, wenn sie im Blickfeld liegt (eigene Huelle) und naeher als die Sichtweite plus 200 m ist (gHideStep, jedes Bild aus start.js);
// vorher war je Netz die ganze Insel ein Stueck und wurde immer ganz gezeichnet. free: Punktdaten nach dem Hochladen auf die Grafikkarte freigeben
// (spart JS-Speicher; die Teile sind dann nicht mehr per Rechtsklick anwaehlbar, der Strahl trifft das Gelaende/die Fahrbahn darunter). Freigegeben wird nur noch am Handy
// (Review 2026-12-24, E8): am PC sind es 27 MB, ohne sie kann die Grafikkarte nach einem Kontextverlust nichts wiederherstellen (kern/kontext.js)
const GCELL = 768, GHIDE = [], GHIDE_FAR = [];   // GHIDE_FAR: bis zur Kamera-Fernebene sichtbar (Gebaeude-Huellen, Skyline G3/G4)
// 384 m getestet (2026-11-13): 5-9 % weniger Dreiecke, aber bis 37 Aufrufe mehr; bei G3 neu pruefen
function freeAfterUpload() { this.array = null; }
function gsplit(g, m, name, opt = {}) {
  const grp = new THREE.Group(); grp.name = name; grp.userData.keep = true; grp.userData.noLift = true;
  const pos = g.attributes.position.array, idx = g.index ? g.index.array : null, nTri = (idx ? idx.length : pos.length / 3) / 3, buckets = new Map();
  for (let t = 0; t < nTri; t++) { const a = idx ? idx[t * 3] : t * 3, b = idx ? idx[t * 3 + 1] : t * 3 + 1, c = idx ? idx[t * 3 + 2] : t * 3 + 2;
    const cx = (pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3, cz = (pos[a * 3 + 2] + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3, k = Math.floor(cx / GCELL) * 100000 + Math.floor(cz / GCELL);
    let B = buckets.get(k); if (!B) buckets.set(k, B = []); B.push(a, b, c); }
  const v = new THREE.Vector3();
  for (const B of buckets.values()) { const sg = new THREE.BufferGeometry(); for (const [k, at] of Object.entries(g.attributes)) sg.setAttribute(k, at); sg.setIndex(B);
    const box = new THREE.Box3(); for (const i of B) box.expandByPoint(v.fromArray(pos, i * 3)); sg.boundingBox = box; sg.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    if (opt.free && TILES.mobile) sg.index.onUpload(freeAfterUpload);
    const o = new THREE.Mesh(sg, m); o.name = name; o.receiveShadow = opt.recv !== false; o.castShadow = !!opt.cast; o.userData.keep = true; o.userData.noLift = true; if (opt.free) o.raycast = () => {};
    grp.add(o); (opt.far ? GHIDE_FAR : GHIDE).push(o); }
  if (opt.free && TILES.mobile) for (const at of Object.values(g.attributes)) at.onUpload(freeAfterUpload);
  scene.add(grp); return grp;
}
function gHideStep(cam) { const lim = typeof OVERVIEW !== "undefined" && OVERVIEW.on ? Infinity : (TILES.range * TILE + 150) + 200, p = cam.position;   // Mega-Orbit (Uebersicht): alle Strassen/Gehsteige zeigen (Nicolas 2026-11-16)
  for (const o of GHIDE) { const s = o.geometry.boundingSphere; o.visible = p.distanceTo(s.center) - s.radius < lim; }
  for (const o of GHIDE_FAR) { const s = o.geometry.boundingSphere; o.visible = p.distanceTo(s.center) - s.radius < cam.far; } }
const GDECK = { roads: null, building: false, C: 25, grid: null, RW: 7, RL: 80, FL: 30, CL: 30, TL: 50, LY: GOT.STR - 5.5, DY: GOT.STR - 1, COVER: 12, PZ: 80, UZ: 30,
  // Rampen mitten im Wayne Circle (Nicolas 2026-11-14 "Alle vier bauen"): Startpunkte (Spielkoordinaten) zwischen den Hauptstrassen, je FL + RL = 110 m in
  // Laufrichtung des Rings; die inneren Spuren tauchen ab (Variante B), oben und unten bleibt je eine Spur pro Richtung neben dem Schacht
  RING_RAMPS: [[-1810, 782], [-1908.3, 1056.5], [-2290.7, 1019.5], [-2235.8, 681.7]] };
function gdeckBuild() {
  GDECK.building = true; const roads = [];
  // alle anderen Strassenlinien (Spielkoordinaten, alle 4 m), fuer "endet hier eine andere Strasse?"
  const others = [...GOTHAM_STADT.haupt, ...GOTHAM_STADT.neben].map(o => { const P0 = o.pts.map(([x, z]) => GOT.toGame(x, z)), P = [P0[0]]; for (let i = 1; i < P0.length; i++) { const a = P0[i - 1], b = P0[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let k = 1; k <= n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } P.id = o.id; return P; });
  const brEnds = GOTHAM_STADT.bruecken.flatMap(b => [b.pts[0], b.pts[b.pts.length - 1]].map(([x, z]) => GOT.toGame(x, z)));
  for (const h of GOTHAM_STADT.haupt) { if (!h.zweistock) continue;
    const P0 = h.pts.map(([x, z]) => GOT.toGame(x, z)), P = [P0[0]];
    for (let i = 1; i < P0.length; i++) { const a = P0[i - 1], b = P0[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / 4)); for (let k = 1; k <= n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    let run = [];
    const push = () => { if (run.length > 2) { const s = [0]; for (let i = 1; i < run.length; i++) s.push(s[i - 1] + Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]));
      const L = s[s.length - 1], closed = e => GOT.edgeSD(e[0], e[1]) > -40 || brEnds.some(b => Math.hypot(b[0] - e[0], b[1] - e[1]) < 60) || !others.some(o => o.id !== h.id && o.some(g => Math.hypot(g[0] - e[0], g[1] - e[1]) < 15));   // Sackgasse (keine andere Strasse am Ende, Nicolas 2026-11-12: Spuren fuehrten ins Nichts): unten zu, keine Rampe
      const ca = closed(run[0]), cb = closed(run[run.length - 1]), sA = ca ? GDECK.CL : GDECK.FL + GDECK.RL, sB = L - (cb ? GDECK.CL : GDECK.FL + GDECK.RL);
      if (h.ring) { roads.push({ id: h.id, w: h.w, HW: h.w / 2 + 4, pts: run, s, L, ca: true, cb: true, sA: 0, sB: L, loop: true }); run = []; return; }   // Ring (Wayne Circle): rundum unten, ohne Enden
      if (sB - sA > 40) roads.push({ id: h.id, w: h.w, HW: h.w / 2 + 4, pts: run, s, L, ca, cb, sA, sB }); } run = []; };
    for (const p of P) { if (GOT.edgeSD(p[0], p[1]) < -1) run.push(p); else push(); } push(); }
  // Muendung (Nicolas 2026-11-12: Wayne Circle unten, Park Row endet am Ring): liegt ein Ende im Innenraum einer anderen zweistoeckigen Strasse,
  // geht die untere Strasse dort ohne Rampe und ohne Wand bis ans Ende weiter (die Waende beider Strassen fallen dort weg, gotham-unterstrasse.js)
  const segD = (p, o) => { let m = 1e9; for (let j = 1; j < o.pts.length; j++) { const a = o.pts[j - 1], b = o.pts[j], dx = b[0] - a[0], dz = b[1] - a[1], LL = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / LL)); m = Math.min(m, Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t)); } return m; };
  for (const r of roads) { if (r.loop) continue; for (const end of [0, 1]) { const e = end ? r.pts[r.pts.length - 1] : r.pts[0];
    if (roads.some(o => o !== r && segD(e, o) < o.HW)) { if (end) { r.cb = true; r.joinB = true; r.sB = r.L; } else { r.ca = true; r.joinA = true; r.sA = 0; } } } }
  // Muendung verlaengern (Nicolas 2026-11-13, Park Row am Ring -1855/645: "hier ist noch ein loch"): trifft eine Strasse schraeg auf die andere, lag ihre
  // gerade Endkante auf der spitzen Seite noch ausserhalb der anderen (Keil ohne Boden, Wand und Decke). Das Ende wird in Fahrtrichtung verlaengert,
  // bis beide Raender (+-HW) 1 m tief im Innenraum der anderen liegen (hoechstens 40 m)
  for (const r of roads) for (const end of [0, 1]) { if (!(end ? r.joinB : r.joinA)) continue; const P = r.pts, e = end ? P[P.length - 1] : P[0], q = end ? P[P.length - 2] : P[1], l = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1, ux = (e[0] - q[0]) / l, uz = (e[1] - q[1]) / l;
    const inside = (x, z) => roads.some(o => o !== r && segD([x, z], o) < o.HW - 1);
    let t = 0; while (t < 40 && !(inside(e[0] + ux * t - uz * r.HW, e[1] + uz * t + ux * r.HW) && inside(e[0] + ux * t + uz * r.HW, e[1] + uz * t - ux * r.HW))) t += 1;
    if (t > 0 && t < 40) { const n = [e[0] + ux * t, e[1] + uz * t]; if (end) P.push(n); else P.unshift(n); r.s = [0]; for (let i = 1; i < P.length; i++) r.s.push(r.s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      const L0 = r.L; r.L = r.s[r.s.length - 1]; if (end) r.sB = r.L; else { r.sB += r.L - L0; r.sA = 0; } r.ext = (r.ext || 0) + t; } }
  // Rampen als Abschnitte { a: Strassenhoehe, b: unten (Portal), sg: Richtung von a nach b, mid: mitten in der Strasse }
  for (const r of roads) { r.ramps = []; if (!r.ca) r.ramps.push({ a: 0, b: r.sA, sg: 1 }); if (!r.cb) r.ramps.push({ a: r.L, b: r.sB, sg: -1 });
    if (r.loop && r.id === "ring") for (const [x, z] of GDECK.RING_RAMPS) { let bs = 0, bd = 1e9; for (let j = 1; j < r.pts.length; j++) { const A = r.pts[j - 1], B = r.pts[j], dx = B[0] - A[0], dz = B[1] - A[1], LL = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - A[0]) * dx + (z - A[1]) * dz) / LL)), d = Math.hypot(x - A[0] - dx * t, z - A[1] - dz * t); if (d < bd) { bd = d; bs = r.s[j - 1] + t * Math.sqrt(LL); } }
      const len = GDECK.FL + GDECK.RL; if (bs + len < r.L) r.ramps.push({ a: bs, b: bs + len, sg: 1, mid: true }); } }
  const grid = new Map(), C = GDECK.C;
  roads.forEach((r, ri) => { for (let j = 1; j < r.pts.length; j++) { const a = r.pts[j - 1], b = r.pts[j]; for (const k of new Set([glKey(Math.floor(a[0] / C), Math.floor(a[1] / C)), glKey(Math.floor(b[0] / C), Math.floor(b[1] / C))])) { if (!grid.has(k)) grid.set(k, []); grid.get(k).push([ri, j]); } } });
  GDECK.roads = roads; GDECK.grid = grid; GDECK.building = false;
}
// naechste zweistoeckige Strasse: { r, d (seitlich, Betrag), s (laengs, vor dem Anfang negativ, hinter dem Ende > L) } innerhalb von reach, sonst null.
// Hinter einem Strassenende (bo) gilt eine andere Strasse, wenn der Punkt in deren Breite liegt; der Ring hat an seiner Naht kein Ende (Review 2026-12-24: am
// Wayne Circle, hinter dem Ende der Park Row und an der Ringnaht, gab es keinen Boden, man fiel durch die Strasse)
function gdeckNear(x, z, reach) {
  if (GDECK.building) return null; if (!GDECK.roads) gdeckBuild();
  const C = GDECK.C, ci = Math.floor(x / C), ck = Math.floor(z / C), m = Math.ceil(reach / C); let best = null, bo = null;
  for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) { const L = GDECK.grid.get(glKey(ci + a, ck + b)); if (!L) continue;
    for (const [ri, j] of L) { const r = GDECK.roads[ri], p = r.pts[j - 1], q = r.pts[j], dx = q[0] - p[0], dz = q[1] - p[1], LL = dx * dx + dz * dz, l = Math.sqrt(LL) || 1, t0 = LL ? ((x - p[0]) * dx + (z - p[1]) * dz) / LL : 0, t = Math.max(0, Math.min(1, t0));
      const d = Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t), out = !r.loop && ((j === 1 && t0 < 0) || (j === r.pts.length - 1 && t0 > 1)), v = out ? bo : best; if (d >= reach || (v && d >= v.dd)) continue;
      const q1 = { r, dd: d, d: out ? Math.abs((x - p[0]) * dz - (z - p[1]) * dx) / l : d, s: r.s[j - 1] + (out ? t0 : t) * l }; if (out) bo = q1; else best = q1; } }
  return bo && (!best || (bo.dd < best.dd && best.dd > best.r.HW + GDECK.COVER)) ? bo : best;
}
// wie gdeckNear, aber nur fuer die Strasse o (Projektion auf ihre Linie)
function gdeckNearOn(o, x, z) { let best = null; for (let j = 1; j < o.pts.length; j++) { const a = o.pts[j - 1], b = o.pts[j], dx = b[0] - a[0], dz = b[1] - a[1], LL = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / LL)), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
  if (!best || d < best.d) best = { d, s: o.s[j - 1] + t * Math.sqrt(LL) }; } return best && best.d < o.HW + 2 ? best : null; }
// Rampenboden (an offenen Enden), sonst LY bzw. Strassenhoehe
function gdeckRampOf(r, s) { if (!r.ramps) return null; for (const p of r.ramps) { const u = (s - p.a) * p.sg; if (u >= 0 && u <= (p.b - p.a) * p.sg) return p; } return null; }
function gdeckRampY(r, s) { const G = GDECK, p = gdeckRampOf(r, s); if (!p) return G.LY; const u = (s - p.a) * p.sg; return u <= G.FL ? GOT.STR : u >= G.FL + G.RL ? G.LY : GOT.STR + (G.LY - GOT.STR) * (u - G.FL) / G.RL; }
// Trichter (Nicolas 2026-11-12, Bild: unten muessen die Spuren zur Rampe zusammenlaufen): an offenen Enden wird die untere Strasse auf den letzten
// TL 50 m vor der Rampe von HW auf RW/2 schmaler (Seitenwaende schraeg, Gehsteige laufen aus); gdeckK = 0 an der Rampe, 1 = volle Breite
function gdeckK(r, s) { const u = Math.min(r.ca ? 1e9 : s - r.sA, r.cb ? 1e9 : r.sB - s); return sst(0, GDECK.TL, u); }
const gdeckHW = (r, s) => GDECK.RW / 2 + (r.HW - GDECK.RW / 2) * gdeckK(r, s);
// Trichter oben (Nicolas 2026-11-12: Spuren fuehrten oben ins Nichts): im ebenen Rampenteil (FL 30 m vor dem Strassenende) laufen die beiden Spuren
// neben der Rampe in die Rampenspuren zusammen; Aussenkante der oberen Fahrbahn bei s (volle Breite w/2 ab FL, am Strassenende RW/2), daneben Gehsteig
// Variante B (Nicolas 2026-11-13, Plan docs/superpowers/specs/2026-11-13-rampen-spuren-oben-design.md): kein Trichter mehr, die obere Spur bleibt bis zum
// Strassenende voll breit (vorher Gehsteig-Keil in den letzten 30 m, Seitenstrassen am Ende stiessen darauf); die innere Spur ist die Rampe
function gdeckUp(r, s) { return r.w / 2; }
const gdeckInRamp = (r, s) => !!gdeckRampOf(r, s);
// Portalzone (Variante B): die ersten PZ m Deck hinter einem offenen Rampenportal; Abstand hinter dem Portal, sonst -1
function gdeckPortalU(r, s, ext = 0) { const L = GDECK.PZ + ext; for (const p of r.ramps || []) { const q = (s - p.b) * p.sg; if (q >= 0 && q <= L) return q; } return -1; }
// ext: Zone laenger (das Band zeichnet ein Viereck nur, wenn beide Probenreihen gut sind; die Portalzone reicht darum eine Probe weiter, sonst 4-m-Loch am Zonenende)
function gdeckPortalZone(x, z, ext = 0) { const n = gdeckNear(x, z, 12); return !!n && n.d < n.r.w / 2 + 0.6 && gdeckPortalU(n.r, n.s, ext) >= 0; }
// grob: liegt (x, z) im Gotham-Rechteck (vor gotham-raster.js schon nutzbar)
function inGothamG0(x, z) { return x > -4240 && x < -400 && z > -1040 && z < 2800; }
// Gelaende: Ausschnitt unter dem unteren Raum und unter den Rampen
function gothamDeckH(x, z, g) {
  if (g > GOT.STR + 0.5 || !inGothamG0(x, z)) return g;
  const n = gdeckNear(x, z, 24); if (!n) return g; const r = n.r, s = n.s;
  if (s >= r.sA - 6 && s <= r.sB + 6 && n.d < r.HW + 6) return Math.min(g, GDECK.LY - 0.5);
  // Rampe: nur wo sie abfaellt (6 m Vorlauf gegen das 4-m-Raster); im ebenen Teil am Strassenende bleibt das Gelaende (Nicolas 2026-11-12, Bild: Wiesenstreifen mit Kante)
  const p = gdeckRampOf(r, s), u = p ? (s - p.a) * p.sg : -1;
  if (u >= GDECK.FL - 6 && n.d < GDECK.RW / 2 + 6) return Math.min(g, gdeckRampY(r, Math.max(0, Math.min(r.L, s))) - 0.5);
  return g;
}
// Boden: oben die Fahrbahn (wer oben ist), unten der Boden der unteren Strasse, in der Rampe der Rampenboden; sonst null
function gothamDeckAt(x, z, feet) {
  if (!GDECK.roads || !inGothamG0(x, z)) return null;
  const n = gdeckNear(x, z, 26); if (!n) return null; const r = n.r, s = n.s, G = GDECK;
  // unten an Kreuzungen/Muendungen: liegt der Punkt im Innenraum einer anderen Strasse (nicht der naechsten), gilt deren Boden
  if (feet <= GOT.STR - 2.5 && !(s >= r.sA && s <= r.sB && n.d < gdeckHW(r, s))) for (const o of G.roads) { if (o === r) continue; const m = gdeckNearOn(o, x, z); if (m && m.s >= o.sA && m.s <= o.sB && m.d < gdeckHW(o, m.s)) return G.LY; }
  if (s < 0 || s > r.L || n.d > r.HW + G.COVER) return null;
  if (gdeckInRamp(r, s) && n.d < G.RW / 2) { const ry = gdeckRampY(r, s); return gdeckRampOf(r, s).mid && feet < ry - 2.5 ? G.LY : ry; }   // Ring-Rampe: unter dem ebenen Teil liegt unten die Strasse
  if (gdeckInRamp(r, s) && feet > GOT.STR - 2.5 && n.d > gdeckUp(r, s) && n.d < r.w / 2 + 4 && !(GSTR.onRoad && GSTR.onRoad(x, z, 0.3))) return GOT.STR + 0.15;   // Gehsteig neben dem oberen Trichter
  if (feet > GOT.STR - 2.5) return GOT.STR;
  if (s >= r.sA && s <= r.sB) { const hw = gdeckHW(r, s); if (n.d < hw) return G.LY + (n.d > hw - 2 * gdeckK(r, s) && !G.roads.some(o => { if (o === r) return false; const m = gdeckNearOn(o, x, z); return m && m.s >= o.sA && m.s <= o.sB && m.d < gdeckHW(o, m.s) + 0.3; }) ? 0.15 : 0); }   // in Kreuzungen kein Gehsteig   // Gehsteige unten 15 cm hoch (im Trichter schmaler)
  return null;
}
// Kamera: in der Fahrbahnplatte und in den Waenden unten gesperrt (true), sonst undefined (normale Pruefung)
function gothamDeckCam(x, y, z) {
  if (!GDECK.roads || y > GOT.STR + 0.3 || y < GDECK.LY - 1 || !inGothamG0(x, z)) return undefined;
  const n = gdeckNear(x, z, 26); if (!n) return undefined; const r = n.r, s = n.s, G = GDECK;
  if (s < 0 || s > r.L || n.d > r.HW + G.COVER) return undefined;
  if (gdeckInRamp(r, s) && n.d < G.RW / 2 - 0.5) { const ry = gdeckRampY(r, s); if (gdeckRampOf(r, s).mid && y < Math.min(G.DY, ry - 1) - 0.3) return y > G.DY - 0.3; return y < ry + 0.3; }
  if (s >= r.sA && s <= r.sB && n.d < gdeckHW(r, s) - 0.6) return y > G.DY - 0.3;
  return y < GOT.STR + 0.2;
}
