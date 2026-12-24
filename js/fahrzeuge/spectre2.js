// Batverse – Rolls-Royce Spectre, Version 2 (Nicolas 2026-12-24: "2te Version vom Rolls Spectre, direkt hinter den aktuellen bei Wayne Manor")
// Teil der Seite Batverse (klassisches Skript nach modelle.js, Reihenfolge in spiel.html und werkstatt/index.html; gemeinsame Namen ueber den globalen Bereich)
// Gleicher Vertrag wie die anderen Modelle: buildSpectre2(farbe) -> { g, wheels }, Werte in SPEC_SPECTRE2. Der bisherige Spectre (modelle.js) bleibt unveraendert.
// Koordinaten: f = vorne (z = -f), y = hoch, x = rechts. Masse nach dem echten Wagen: 5,48 x 2,08 x 1,57 m, Radstand 3,21 m, 23-Zoll-Raeder (r 0,40).
"use strict";

// ---- Kurven ----
// Kubischer B-Spline mit festen Enden (n Punkte, Parameter u 0 .. n - 3): schreibt die 4 Gewichte nach N, Rueckgabe = erster beteiligter Punkt.
// Damit ist die ganze Karosserie kruemmungsstetig (keine Kanten in den Spiegelungen).
function sp2Basis(u, n, N) {
  const k = Math.max(0, Math.min(n - 4, Math.floor(u))), e = n - 3; N[0] = 1;
  for (let j = 1; j <= 3; j++) { let sv = 0;
    for (let r = 0; r < j; r++) { const R = Math.min(e, k + r + 1) - u, L = u - Math.max(0, k + 1 - j + r), t = N[r] / (R + L); N[r] = sv + R * t; sv = L * t; }
    N[j] = sv; }
  return k;
}
// Natuerlicher kubischer Spline durch Stuetzpunkte [[x, y] ...] (x steigend oder fallend)
function sp2Kurve(T) {
  const P = T.slice().sort((a, b) => a[0] - b[0]), n = P.length, h = [], a = [], c = new Array(n).fill(0), l = [1], mu = [0], z = [0], b = [], d = [];
  for (let i = 0; i < n - 1; i++) h[i] = P[i + 1][0] - P[i][0];
  for (let i = 1; i < n - 1; i++) { a[i] = 3 * ((P[i + 1][1] - P[i][1]) / h[i] - (P[i][1] - P[i - 1][1]) / h[i - 1]); l[i] = 2 * (P[i + 1][0] - P[i - 1][0]) - h[i - 1] * mu[i - 1]; mu[i] = h[i] / l[i]; z[i] = (a[i] - h[i - 1] * z[i - 1]) / l[i]; }
  for (let i = n - 2; i >= 0; i--) { c[i] = (z[i] || 0) - (mu[i] || 0) * c[i + 1]; b[i] = (P[i + 1][1] - P[i][1]) / h[i] - h[i] * (c[i + 1] + 2 * c[i]) / 3; d[i] = (c[i + 1] - c[i]) / (3 * h[i]); }
  return x => { let i = 0; while (i < n - 2 && x > P[i + 1][0]) i++; const t = Math.max(P[0][0], Math.min(P[n - 1][0], x)) - P[i][0]; return P[i][1] + t * (b[i] + t * (c[i] + t * d[i])); };
}
// Nullstelle einer monotonen Funktion durch Halbieren
const sp2Null = (fn, a, b, k = 20) => { const sa = Math.sign(fn(a)) || 1; for (let i = 0; i < k; i++) { const m = (a + b) / 2; if (Math.sign(fn(m)) === sa) a = m; else b = m; } return (a + b) / 2; };
const sp2Lin = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

// ---- Spiegelung ----
// Kleine gemalte Umgebung (Himmel, Wolken, Waldrand, Kies) fuer Lack, Chrom und Glas; nachts gedimmt (sp2Licht). Das Spiel hat sonst keine Umgebungsspiegelung,
// ohne sie wirkt metallischer Lack stumpf. Einmal gebaut, gilt fuer alle Exemplare.
let SP2_ENV = null;
function sp2Env() {
  if (SP2_ENV) return SP2_ENV;
  const W = 512, H = 256, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), r = rng(77);
  let v = g.createLinearGradient(0, 0, 0, H / 2); v.addColorStop(0, "#2f67a8"); v.addColorStop(0.5, "#79b0df"); v.addColorStop(0.86, "#d9e9f6"); v.addColorStop(1, "#fbf6ea"); g.fillStyle = v; g.fillRect(0, 0, W, H / 2 + 1);
  g.filter = "blur(5px)"; for (let i = 0; i < 22; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.5})`; g.beginPath(); g.ellipse(r() * W, 30 + r() * 65, 20 + r() * 55, 3 + r() * 8, 0, 0, 7); g.fill(); } g.filter = "none";
  v = g.createLinearGradient(0, H / 2, 0, H); v.addColorStop(0, "#2a3823"); v.addColorStop(0.12, "#4a5a36"); v.addColorStop(0.4, "#8b8268"); v.addColorStop(1, "#6b6350"); g.fillStyle = v; g.fillRect(0, H / 2, W, H / 2);
  g.filter = "blur(2px)"; g.fillStyle = "#24351f"; g.beginPath(); g.moveTo(0, H / 2 + 3); for (let x = 0; x <= W; x += 4) g.lineTo(x, H / 2 - 5 - 2.5 * Math.sin(x * 0.0491) - 1.5 * Math.sin(x * 0.1473 + 1)); g.lineTo(W, H / 2 + 3); g.fill(); g.filter = "none";   // Waldrand, weich (Zacken saehe man im Lack)
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer); SP2_ENV = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
  return SP2_ENV;
}
// Tag/Nacht: haengt als onBeforeRender an jedem Netz mit Spiegelung oder Leuchten (Werkstatt hat kein night/under: dann Tag)
function sp2Licht() {
  const m = this.material, u = m.userData, n = typeof night === "number" ? night : 0, un = typeof under === "number" ? under : 0;
  if (u.env0) m.envMapIntensity = u.env0 * (1 - 0.88 * n) * (1 - 0.6 * un);
  if (u.em) m.emissiveIntensity = u.em[0] + (u.em[1] - u.em[0]) * Math.max(n, un * 0.8);
}

// ---- Karosserie als B-Spline-Flaeche: Stationen rund um den Wagen (s: vorne Mitte -> rechte Seite -> hinten Mitte) x Linien von unten nach oben (t) ----
function sp2Flaeche() {
  const ST = [[2.6, 0], [2.6, 0.3], [2.588, 0.6], [2.5, 0.85], [2.24, 0.985], [1.95, 1.005], [1.6, 1.01], [1.2, 1.003], [0.8, 0.992], [0.4, 0.988], [0, 0.988], [-0.4, 0.995], [-0.8, 1.012], [-1.15, 1.035], [-1.5, 1.05], [-1.85, 1.045], [-2.2, 1.012], [-2.52, 0.945], [-2.76, 0.82], [-2.88, 0.58], [-2.9, 0.29], [-2.9, 0]];
  // Je Linie [Hoehe y, Einzug d von der breitesten Linie] an Schluesselstationen: 0 Unterkante, 1 Schweller, 2 Hohlkehle, 3 Lichtkante unten, 4 breiteste Linie, 5 Flanke, 6-8 Schulter (eng beieinander = klare Kante)
  const KEY = {
    0: [[0.17, 0.19], [0.215, 0.085], [0.32, 0.028], [0.43, 0.008], [0.6, 0], [0.82, 0.01], [0.925, 0.022], [0.968, 0.045], [0.99, 0.11]],
    2: [[0.17, 0.19], [0.215, 0.085], [0.32, 0.028], [0.43, 0.008], [0.6, 0], [0.81, 0.012], [0.91, 0.026], [0.952, 0.052], [0.977, 0.12]],
    4: [[0.18, 0.14], [0.23, 0.07], [0.34, 0.036], [0.44, 0.012], [0.61, 0], [0.8, 0.012], [0.9, 0.032], [0.942, 0.062], [0.97, 0.13]],
    6: [[0.185, 0.11], [0.24, 0.06], [0.34, 0.06], [0.435, 0.012], [0.62, 0], [0.82, 0.01], [0.925, 0.03], [0.965, 0.06], [0.994, 0.13]],
    9: [[0.185, 0.105], [0.24, 0.066], [0.335, 0.088], [0.45, 0.012], [0.63, 0], [0.84, 0.012], [0.955, 0.032], [0.996, 0.06], [1.025, 0.125]],
    12: [[0.185, 0.11], [0.24, 0.068], [0.35, 0.08], [0.475, 0.01], [0.64, 0], [0.86, 0.01], [0.975, 0.032], [1.016, 0.062], [1.045, 0.13]],
    14: [[0.19, 0.125], [0.25, 0.066], [0.37, 0.04], [0.47, 0.012], [0.66, 0], [0.88, 0.01], [0.99, 0.034], [1.03, 0.066], [1.058, 0.14]],
    16: [[0.21, 0.16], [0.275, 0.082], [0.4, 0.034], [0.5, 0.01], [0.67, 0], [0.87, 0.018], [0.98, 0.044], [1.022, 0.074], [1.05, 0.14]],
    18: [[0.25, 0.25], [0.31, 0.125], [0.42, 0.042], [0.52, 0.012], [0.66, 0], [0.85, 0.028], [0.965, 0.056], [1.01, 0.084], [1.036, 0.15]],
    21: [[0.26, 0.29], [0.32, 0.145], [0.43, 0.048], [0.53, 0.014], [0.66, 0], [0.85, 0.032], [0.965, 0.062], [1.012, 0.09], [1.04, 0.16]] };
  const ks = Object.keys(KEY).map(Number), key = (i, j, c) => { let a = 0; while (a < ks.length - 2 && i > ks[a + 1]) a++; const k = (i - ks[a]) / (ks[a + 1] - ks[a]); return lerp(KEY[ks[a]][j][c], KEY[ks[a + 1]][j][c], k); };
  const PF = 1.9, PR = -2.3, mitte = sp2Kurve([[2.0, 1.062], [1.5, 1.085], [1.1, 1.1], [0.4, 1.115], [-0.8, 1.13], [-1.8, 1.13], [-2.3, 1.115]]);   // Haube bzw. (gedachte) Mittellinie auf Hoehe der Guertellinie
  const n = ST.length, m = 12, C = new Float64Array(n * m * 3);
  ST.forEach(([fB, xB], i) => { const fE = Math.max(PR, Math.min(PF, fB)), L = Math.hypot(fE - fB, xB) || 1, uf = (fE - fB) / L, ux = -xB / L, yE = mitte(fE), d6 = key(i, 8, 1), y6 = key(i, 8, 0);
    for (let j = 0; j < m; j++) { let d, y; if (j < 9) { d = key(i, j, 1); y = key(i, j, 0); } else { const q = [0.4, 0.75, 1][j - 9]; d = lerp(d6, L, q); y = j > 9 ? yE : y6 + (yE - y6) * (1 - (1 - q) ** 1.8); }
      const o = (i * m + j) * 3; C[o] = xB + ux * d; C[o + 1] = y; C[o + 2] = fB + uf * d; } });
  // Punkt der Flaeche: die Linien an einer Station werden gemerkt (die letzten 8 Stationen), sonst rechnet jede Suche alles neu
  const Ns = [0, 0, 0, 0], Nt = [0, 0, 0, 0], sM = n - 3, tM = m - 3, SP = Array.from({ length: 8 }, () => ({ s: NaN, P: new Float64Array(m * 3) })); let spn = 0;
  const spalte = s => { for (let k = 0; k < 8; k++) if (SP[k].s === s) return SP[k].P; const e = SP[spn = (spn + 1) & 7], P = e.P, a = sp2Basis(s, n, Ns); e.s = s; P.fill(0);
    for (let i = 0; i < 4; i++) { const w = Ns[i], o = (a + i) * m * 3; for (let k = 0; k < m * 3; k++) P[k] += w * C[o + k]; } return P; };
  const pkt = (s, t) => { const P = spalte(s), b = sp2Basis(t, m, Nt) * 3; return [Nt[0] * P[b] + Nt[1] * P[b + 3] + Nt[2] * P[b + 6] + Nt[3] * P[b + 9], Nt[0] * P[b + 1] + Nt[1] * P[b + 4] + Nt[2] * P[b + 7] + Nt[3] * P[b + 10], Nt[0] * P[b + 2] + Nt[1] * P[b + 5] + Nt[2] * P[b + 8] + Nt[3] * P[b + 11]]; };
  // Normale (x, y, z) nach aussen aus zwei Richtungen auf der Flaeche; an den Polen (alle Linien laufen zusammen) etwas daneben messen
  const nrm = (s, t) => { t = Math.min(t, tM - 0.03); const e = 2e-3, s0 = Math.max(0, s - e), s1 = Math.min(sM, s + e), t0 = Math.max(0, t - e), t1 = Math.min(tM, t + e), a = pkt(s0, t), b = pkt(s1, t), c = pkt(s, t0), d = pkt(s, t1);
    const ax = b[0] - a[0], ay = b[1] - a[1], az = a[2] - b[2], bx = d[0] - c[0], by = d[1] - c[1], bz = c[2] - d[2]; let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax; const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  const tY = (s, y, a = 0, b = tM) => sp2Null(t => pkt(s, t)[1] - y, a, b), sF = (f, t, a = 1, b = sM - 1) => sp2Null(s => pkt(s, t)[2] - f, a, b);
  // Stelle auf der Flanke zu (f, y): s und t im Wechsel nachgezogen
  const stelle = (f, y) => { let t = 4, s = 8; for (let k = 0; k < 3; k++) { s = sF(f, t); t = tY(s, y); } return [s, t]; };
  // Stelle oben zu (f, x), innerhalb der Schulter (am Heck faechern die Stationen auf, darum s aussen und t innen)
  const tX = (s, x) => sp2Null(q => pkt(s, q)[0] - x, 6, tM, 16), oben = (f, x) => { const s = sp2Null(q => pkt(q, tX(q, x))[2] - f, 4, sM - 0.6, 18); return [s, tX(s, x)]; };
  return { pkt, nrm, tY, sF, stelle, oben, sM, tM };
}

function buildSpectre2(col = 0xd2aa3c) {
  const g = new THREE.Group(), env = sp2Env(), F = sp2Flaeche(), { pkt, nrm, tY, sF, stelle, oben, sM, tM } = F;
  const phy = (c, o, e = 0.8) => { const m = new THREE.MeshPhysicalMaterial({ color: c, envMap: env, envMapIntensity: e, ...o }); m.userData.env0 = e; return m; };
  const std = (c, o, e = 0) => { const m = M(c, e ? { envMap: env, envMapIntensity: e, ...o } : o); if (e) m.userData.env0 = e; return m; };
  const lack = phy(col, { metalness: 0.78, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03 }, 0.95), schwarz = phy(0x07080a, { metalness: 0.3, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03 });
  const chrom = std(0xe9ebee, { metalness: 1, roughness: 0.1 }, 1), silber = std(0xc3c8ce, { metalness: 0.9, roughness: 0.28 }, 0.9), dunkel = M(0x0b0c0e, { roughness: 0.85 }), rand = M(0x0a0b0d, { roughness: 0.7, side: THREE.DoubleSide });
  const glas = phy(0x1a232b, { metalness: 0.3, roughness: 0.03, transparent: true, opacity: 0.44, depthWrite: false }, 1.25);

  // ---- Sammler: je Material ein Netz (Punkte gemeinsam, eigene Normalen) ----
  const TEILE = new Map(), nimm = (m, geo) => { if (!TEILE.has(m)) TEILE.set(m, []); TEILE.get(m).push(geo); return geo; };
  const roh = (pos, nor, uv, idx) => { const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); o.setIndex(idx); return o; };
  // Gitter aus Punkten fn(i, j) -> [p, n, uv] (p, n als [x, y, z]); Flaechen ohne Ausdehnung fallen weg. seiten: 2 = auch gespiegelt auf die linke Seite
  const gitter = (m, ni, nj, fn, seiten = 2, um = false) => { const P = [], NN = [], UV = [], w = nj + 1;
    for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { const [p, q, u] = fn(i, j); P.push(p[0], p[1], p[2]); NN.push(q[0], q[1], q[2]); UV.push(...(u || [i / ni, j / nj])); }
    const A = (a, b, c) => { const ax = P[b * 3] - P[a * 3], ay = P[b * 3 + 1] - P[a * 3 + 1], az = P[b * 3 + 2] - P[a * 3 + 2], bx = P[c * 3] - P[a * 3], by = P[c * 3 + 1] - P[a * 3 + 1], bz = P[c * 3 + 2] - P[a * 3 + 2]; return Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) > 1e-8; };
    const R = [], Lk = []; const tri = (a, b, c) => { if (!A(a, b, c)) return; um ? R.push(a, c, b) : R.push(a, b, c); um ? Lk.push(a, b, c) : Lk.push(a, c, b); };
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = i * w + j, b = a + w; tri(a, a + 1, b + 1); tri(a, b + 1, b); }
    if (!R.length) return; nimm(m, roh(P, NN, UV, R));
    if (seiten === 2) nimm(m, roh(P.map((v, k) => k % 3 ? v : -v), NN.map((v, k) => k % 3 ? v : -v), UV, Lk)); };
  const vP = (s, t, off = 0) => { const p = pkt(s, t), q = nrm(s, t); return [[p[0] + q[0] * off, p[1] + q[1] * off, -p[2] + q[2] * off], q]; };

  // ---- Karosserie: Abschnitte entlang s, Radlaeufe als Kreise ausgeschnitten, Kabine offen (Innenraum) ----
  const RAD = 0.4, YA = 0.4, RA = 0.447, FV = 1.735, FH = -1.475, TS = 0.66, TH = 6.72;   // Rad, Achshoehe, Radlauf, Achsen, Schweller silber bis t, ab TH schwarze Haube
  const gB = sp2Kurve([[0.82, 0.822], [0.4, 0.836], [0, 0.838], [-0.6, 0.832], [-1.2, 0.812], [-1.7, 0.772], [-2.1, 0.716], [-2.5, 0.635], [-2.78, 0.56]]);   // halbe Breite an der Guertellinie (Scheibenfuss)
  const scheibe = f => f > 1.13 ? 0 : f > 0.81 ? 0.822 * Math.sqrt((1.13 - f) / 0.32) : gB(f);                                  // innerer Rand der Karosserie: Frontscheibenfuss, dann Guertellinie
  const bogen = fw => { const L = []; for (let k = 0; k <= 40; k++) { const a = k / 40 * Math.PI, f = fw + RA * Math.cos(a), y = YA + RA * Math.sin(a), [s, t] = stelle(f, y); L.push({ s, t0: t, f }); } return L; };
  const bV = bogen(FV), bH = bogen(FH), sV0 = bV[0].s, sV1 = bV[40].s, sH0 = bH[0].s, sH1 = bH[40].s;
  const innen = L => L.map(q => { const f = pkt(q.s, 8)[2], x = scheibe(f); return { ...q, t1: x > 0 ? sp2Null(t => pkt(q.s, t)[0] - (x - 0.012), 6, tM) : tM }; });
  const ecke = (a, b, n, k) => sp2Lin(0, 1, n).map(u => ({ s: a + (b - a) * (1 - (1 - u) ** k) }));
  const sCowl = sF(0.81, 7.5), segs = [
    { L: [...sp2Lin(0, 2.2, 14).map(s => ({ s })), ...sp2Lin(2.2, sV0, 26).slice(1).map(s => ({ s }))], h: 1 }, { L: bV, h: 1 },
    { L: innen(sp2Lin(sV1, sCowl, 12).map(s => ({ s }))), h: 1 }, { L: innen(sp2Lin(sCowl, sH0, 34).map(s => ({ s }))), h: 0 }, { L: innen(bH), h: 0 },
    { L: [...sp2Lin(sH1, sM - 2.6, 26).map(s => ({ s })), ...sp2Lin(sM - 2.6, sM, 16).slice(1).map(s => ({ s }))], h: 0 }];
  const T1 = sp2Lin(0, TS, 5), T2 = [...sp2Lin(TS, 4.6, 17), ...sp2Lin(4.6, TH, 15).slice(1)], T3 = sp2Lin(TH, tM, 14);
  for (const { L, h } of segs) for (const [T, m] of [[T1, silber], [T2, lack], [T3, h ? schwarz : lack]])
    gitter(m, L.length - 1, T.length - 1, (i, j) => { const q = L[i], t = Math.max(q.t0 || 0, Math.min(q.t1 ?? tM, T[j])); return vP(q.s, t); });
  // Radhaeuser (Regel "Radhaus geschlossen"): Kante des Kotfluegels nach innen, dunkle Schale und Wand bis zum Wagenboden
  for (const [L, fw] of [[bV, FV], [bH, FH]]) { const K = [{ s: L[0].s, t0: 0 }, ...L, { s: L[40].s, t0: 0 }], xi = 0.6;
    gitter(lack, K.length - 1, 1, (i, j) => { const p = pkt(K[i].s, K[i].t0), a = i <= 1 ? 0 : i >= 41 ? Math.PI : (i - 1) / 40 * Math.PI; return [[p[0] - j * 0.03, p[1], -p[2]], [0, -Math.sin(a), Math.cos(a)]]; }, 2, true);
    gitter(dunkel, K.length - 1, 2, (i, j) => { const p = pkt(K[i].s, K[i].t0), a = i <= 1 ? 0 : i >= 41 ? Math.PI : (i - 1) / 40 * Math.PI, x = p[0] - 0.03; return [[x + (xi - x) * j / 2, p[1], -p[2]], [0, -Math.sin(a), Math.cos(a)]]; }, 2, true);
    gitter(dunkel, K.length - 1, 1, (i, j) => { const p = pkt(K[i].s, K[i].t0); return [[xi, j ? 0.17 : p[1], -p[2]], [1, 0, 0]]; }, 2, true); }

  for (const k of [0, 2, 3, 5]) { const L = segs[k].L; gitter(dunkel, L.length - 1, 1, (i, j) => { const p = pkt(L[i].s, 0), mi = p[0] < 0.6 && j; return [[j ? Math.min(0.6, p[0]) : p[0], p[1], mi ? (k ? 2.45 : -2.3) : -p[2]], [0, -1, 0]]; }, 2, true); }   // Unterboden
  gitter(dunkel, 3, 1, (i, j) => { const [f, y] = [[2.3, 0.17], [1.6, 0.172], [-1.95, 0.176], [-2.45, 0.245]][i]; return [[0.6 - 1.2 * j, y, -f], [0, -1, 0]]; }, 1, true);

  // ---- Kabine: Dachkante (Rail) und Mittellinie je Station gs; f der Dachkante liegt vorne weiter hinten (Scheibe von oben gewoelbt) ----
  const RL = [[1.15, 0.822, 0.822, 1.088, 1.078], [0.8, 0.515, 0.752, 1.228, 1.24], [0.4, 0.185, 0.676, 1.388, 1.414], [0.14, -0.02, 0.636, 1.464, 1.504], [-0.2, -0.27, 0.615, 1.503, 1.559], [-0.5, -0.5, 0.607, 1.506, 1.573], [-0.9, -0.87, 0.601, 1.48, 1.553],
    [-1.3, -1.25, 0.596, 1.415, 1.489], [-1.7, -1.63, 0.59, 1.322, 1.396], [-2.1, -2.03, 0.583, 1.212, 1.283], [-2.45, -2.4, 0.57, 1.112, 1.176], [-2.8, -2.75, 0.545, 1.034, 1.054]];
  const rf = sp2Kurve(RL.map(r => [r[0], r[1]])), rx = sp2Kurve(RL.map(r => [r[0], r[2]])), ry = sp2Kurve(RL.map(r => [r[0], r[3]])), ym = sp2Kurve(RL.map(r => [r[0], r[4]]));
  const gBy = sp2Kurve([0.82, 0.6, 0.3, 0, -0.4, -0.8, -1.2, -1.6, -2, -2.3, -2.55, -2.8].map(f => { const [s, t] = oben(f, gB(f)); return [f, pkt(s, t)[1]]; }));   // Hoehe der Karosserie am Scheibenfuss
  const oP = (q, w) => { const x = rx(q), f0 = rf(q); return [w * x, ry(q) + (ym(q) - ry(q)) * (1 - Math.abs(w) ** 2.3), -(f0 + (q - f0) * (1 - w * w))]; };   // oben: w 0 Mitte .. 1 Dachkante
  const sP = (q, v) => { const f = rf(q), xb = gB(f), yb = gBy(f) - 0.012, x1 = rx(q), y1 = Math.max(yb + 0.002, ry(q)), b = 4 * v * (1 - v) * 0.02; return [xb + (x1 - xb) * v + b, yb + (y1 - yb) * v, -f]; };   // Seite: v 0 Guertellinie .. 1 Dachkante
  const W0 = q => 1 - 0.052 / rx(q), V0 = 0.88;
  const kP = (q, u) => { const a = sP(q, V0), r = sP(q, 1), b = oP(q, W0(q)), i = 1 - u; return [0, 1, 2].map(k => i * i * a[k] + 2 * u * i * r[k] + u * u * b[k]); };   // Holm: runde Kante zwischen Seite und Dach
  const nD = (fn, q, u, e = 2e-3) => { const a = fn(Math.min(1.15, q + e), u), b = fn(q - e, u), c = fn(q, u - e), d = fn(q, u + e), ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = d[0] - c[0], by = d[1] - c[1], bz = d[2] - c[2]; let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax; const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  const oN = (q, w) => nD(oP, q, w).map(v => -v);   // w laeuft nach aussen: Normale umdrehen
  const haut = (m, Q, U, p, nn, off = 0, um = false) => gitter(m, Q.length - 1, U.length - 1, (i, j) => { const u = typeof U[j] === "function" ? U[j](Q[i]) : U[j], a = p(Q[i], u), q = nn(Q[i], u), s = um ? -1 : 1; return [[a[0] + q[0] * off, a[1] + q[1] * off, a[2] + q[2] * off], [q[0] * s, q[1] * s, q[2] * s]]; }, 2, um);
  const sN = (q, v) => nD(sP, q, v), kN = (q, u) => nD(kP, q, u), dichte = (a, b, d = 0.05) => sp2Lin(a, b, Math.max(1, Math.round((a - b) / d)));
  const wR = [q => 0, ...[0.2, 0.4, 0.6, 0.8, 0.92].map(k => q => W0(q) * k), W0].reverse(), wG = [q => W0(q) - 0.04, ...[0.8, 0.6, 0.4, 0.2, 0].map(k => q => (W0(q) - 0.04) * k)], wF = [W0, q => W0(q) - 0.04];
  haut(rand, dichte(1.15, 1.095), wR, oP, oN); haut(glas, dichte(1.095, 0.21), wG, oP, oN); haut(rand, dichte(1.095, 0.21), wF, oP, oN); haut(rand, [0.21, 0.165], wR, oP, oN);   // Frontscheibe mit schwarzem Rand
  haut(lack, [0.165, 0.13, 0.1], wR, oP, oN); haut(schwarz, dichte(0.1, -1.16), wR, oP, oN);                                      // Rahmen in Wagenfarbe, Dach schwarz
  haut(rand, [-1.16, -1.2], wR, oP, oN); haut(glas, dichte(-1.2, -1.9), wG, oP, oN); haut(rand, dichte(-1.2, -1.9), wF, oP, oN); haut(rand, [-1.9, -1.945], wR, oP, oN);   // Heckscheibe
  haut(schwarz, dichte(-1.945, -2.8, 0.04), wR, oP, oN);                                                                              // Heckdeckel schwarz, so schmal wie das Dach
  haut(lack, dichte(1.15, -2.8, 0.04), sp2Lin(0, 1, 6), kP, kN);                                                                        // Holme in Wagenfarbe
  const FE = q => { const f = rf(q); if (f > -0.95) return V0; const u = Math.min(1, (-0.95 - f) / 0.56); return 0.06 + (V0 - 0.06) * (1 - u ** 1.9); }, vL = q => Math.min(0.06, FE(q));
  haut(lack, dichte(1.15, -2.8, 0.04), [0, 0.03, vL], sP, sN);
  haut(rand, dichte(1.15, 0.86, 0.04), [vL, 0.35, 0.65, FE], sP, sN);                                                                 // Spiegeldreieck
  haut(glas, dichte(0.86, -1.57, 0.045), [vL, ...[0.25, 0.5, 0.75].map(k => q => vL(q) + (FE(q) - vL(q)) * k), FE], sP, sN);            // Seitenfenster ohne B-Saeule
  haut(lack, dichte(-0.93, -2.8, 0.04), [FE, ...[0.33, 0.66].map(k => q => FE(q) + (V0 - FE(q)) * k), V0], sP, sN);

  gitter(schwarz, 14, 2, (i, j) => { const w = 1 - i / 14, p = oP(-2.8, w), q = j / 2; return [[p[0], p[1] - 0.018 * q * q, p[2] + 0.006 * q], [0, 1 - q, 0.3 + q]]; }, 2, true);   // Abrisskante hinten am Deckel
  gitter(lack, 6, 2, (i, j) => { const p = kP(-2.8, i / 6), q = j / 2; return [[p[0], p[1] - 0.045 * q, p[2] + 0.01 * q], [0, 1 - q, 0.3 + q]]; }, 2, true);   // und an den Holmen

  // ---- Helfer fuer Teile auf der Oberflaeche ----
  const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ein = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
  // Band der Breite b entlang von Punkten [p, n]; zu = geschlossener Ring
  const band = (m, L, b, seiten = 2, zu = false) => { const N = L.length; gitter(m, zu ? N : N - 1, 1, (i, j) => { const k = i % N, a = L[zu ? (k + N - 1) % N : Math.max(0, k - 1)][0], c = L[zu ? (k + 1) % N : Math.min(N - 1, k + 1)][0], [p, q] = L[k], u = ein(kreuz([c[0] - a[0], c[1] - a[1], c[2] - a[2]], q)), h = (j - 0.5) * b; return [[p[0] + u[0] * h, p[1] + u[1] * h, p[2] + u[2] * h], q]; }, seiten); };
  const linie = (m, ST, b, off, seiten = 2, zu = false) => band(m, ST.map(([s, t]) => vP(s, t, off)), b, seiten, zu);
  const vX = (x, y) => sp2Null(s => pkt(s, tY(s, y, 0, 6))[0] - x, 0, 3.4), hX = (x, y) => sp2Null(s => pkt(s, tY(s, y, 0, 6))[0] - x, sM - 4, sM);   // Station vorne bzw. hinten zur halben Breite x auf Hoehe y
  const st = (s, y) => [s, tY(s, y, 0, 6.5)];
  // Feld mit runden Ecken (Radius r) zwischen den Stationen s0 .. s1 und den Hoehen y0 .. y1 (auch Funktionen von u 0 .. 1); Rueckgabe: Rand als Ring
  const feld = (m, s0, s1, y0, y1, off, r = 0.015, ni = 18, nj = 6, seiten = 2) => { const Y0 = typeof y0 === "function" ? y0 : () => y0, Y1 = typeof y1 === "function" ? y1 : () => y1, pa = vP(...st(s0, Y0(0)))[0], pb = vP(...st(s1, Y0(1)))[0], len = Math.hypot(pa[0] - pb[0], pa[2] - pb[2]) || 1, H = (Y0(0.5) + Y1(0.5)) / 2;
    const c0 = s0 <= 0 ? 0 : 1, c1 = s1 >= sM ? 0 : 1, P = (u, v) => { const lo = Y0(u), hi = Y1(u), e = Math.min(v, 1 - v) * (hi - lo), in_ = e < r ? (r - Math.sqrt(Math.max(0, r * r - (r - e) ** 2))) / len : 0, uu = in_ * c0 + u * (1 - in_ * (c0 + c1)); return st(s0 + (s1 - s0) * uu, lo + (hi - lo) * v); };
    const V = [0, 0.08, 0.2, 0.5, 0.8, 0.92, 1]; if (m) gitter(m, ni, V.length - 1, (i, j) => { const [p, q] = vP(...P(i / ni, V[j]), off); return [p, q, [i / ni, V[j]]]; }, seiten);
    const R = []; for (let i = 0; i <= ni; i++) R.push(P(i / ni, 0)); for (const v of V.slice(1, -1)) R.push(P(1, v)); for (let i = ni; i >= 0; i--) R.push(P(i / ni, 1)); for (const v of V.slice(1, -1).reverse()) R.push(P(0, v)); return R; };
  const geoZu = (m, geo, seiten = 1) => { if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i)); for (const k of Object.keys(geo.attributes)) if (!["position", "normal", "uv"].includes(k)) geo.deleteAttribute(k); geo.clearGroups(); nimm(m, geo);
    if (seiten === 2) { const o = geo.clone(), P = o.attributes.position, Q = o.attributes.normal, I = o.index; for (let i = 0; i < P.count; i++) { P.setX(i, -P.getX(i)); Q.setX(i, -Q.getX(i)); } for (let i = 0; i < I.count; i += 3) { const a = I.getX(i + 1); I.setX(i + 1, I.getX(i + 2)); I.setX(i + 2, a); } nimm(m, o); } return geo; };
  // Weicher Koerper (Superellipsoid): halbe Masse a, b, c; e klein = kantiger; rx = Neigung
  const kissen = (m, x, y, f, a, b, c, e = 0.5, rx = 0, seiten = 1) => { const o = new THREE.SphereGeometry(1, 20, 12), P = o.attributes.position, k = v => Math.sign(v) * Math.abs(v) ** e; for (let i = 0; i < P.count; i++) P.setXYZ(i, a * k(P.getX(i)), b * k(P.getY(i)), c * k(P.getZ(i))); o.computeVertexNormals(); return geoZu(m, o.rotateX(rx).translate(x, y, -f), seiten); };
  const kasten = (m, x0, x1, y0, y1, f0, f1, seiten = 1) => geoZu(m, new THREE.BoxGeometry(x1 - x0, y1 - y0, Math.abs(f0 - f1)).translate((x0 + x1) / 2, (y0 + y1) / 2, -(f0 + f1) / 2), seiten);
  const tafel = (w, h, malen) => { const t = canvasTex(w, h, malen); t.repeat.set(1, 1); return t; };

  // ---- Front: beleuchteter Grill mit senkrechten Staeben, Tagfahrlicht, Scheinwerfer, Lufteinlass, Kuehlerfigur ----
  const licht = new THREE.MeshBasicMaterial({ color: 0xf3f8ff }), lampe = phy(0x0b0e13, { metalness: 0.5, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02 }, 1.1);
  const grillL = M(0x08090b, { roughness: 0.6, emissive: 0xdfe9ff, emissiveMap: tafel(4, 64, (c, w, h) => { const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, "#fff"); v.addColorStop(0.45, "#556"); v.addColorStop(1, "#223"); c.fillStyle = v; c.fillRect(0, 0, w, h); }) }); grillL.userData.em = [0.12, 1.1];
  const gf = (x, y) => 2.613 - 0.02 * (x / 0.48) ** 2 - 0.032 * Math.max(0, y - 0.5) / 0.5, bieg = geo => { const P = geo.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, -(gf(P.getX(i), P.getY(i)) + P.getZ(i))); const I = geo.index; if (I) for (let i = 0; i < I.count; i += 3) { const a = I.getX(i + 1); I.setX(i + 1, I.getX(i + 2)); I.setX(i + 2, a); } geo.computeVertexNormals(); return geo; };
  { const rahmen = (o, h) => { const [xu, xo, yu, yo, r] = o, s = h || new THREE.Shape(); s.moveTo(-xu + r, yu); s.lineTo(xu - r, yu); s.quadraticCurveTo(xu, yu, xu - 0.001, yu + r); s.lineTo(xo, yo - r); s.quadraticCurveTo(xo, yo, xo - r, yo); s.lineTo(-xo + r, yo); s.quadraticCurveTo(-xo, yo, -xo, yo - r); s.lineTo(-xu + 0.001, yu + r); s.quadraticCurveTo(-xu, yu, -xu + r, yu); return s; };
    const sh = rahmen([0.505, 0.482, 0.44, 0.984, 0.03]); sh.holes.push(rahmen([0.477, 0.455, 0.468, 0.936, 0.012], new THREE.Path()));
    const eg = new THREE.ExtrudeGeometry(sh, { depth: 0.036, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.007, bevelSegments: 3, curveSegments: 6 }); eg.setIndex(Array.from({ length: eg.attributes.position.count }, (_, i) => i)); geoZu(chrom, bieg(eg));
    gitter(grillL, 8, 6, (i, j) => { const y = lerp(0.46, 0.945, j / 6), x = lerp(-0.485, 0.485, i / 8); return [[x, y, -gf(x, y) - 0.004], [0, 0, -1], [i / 8, j / 6]]; }, 1);
    for (let k = 0; k < 23; k++) { const x = lerp(-0.445, 0.445, k / 22), W = [[-0.0085, 0.006], [-0.0075, 0.026], [0, 0.033], [0.0075, 0.026], [0.0085, 0.006]], NW = [[-1, 0], [-0.75, 0.65], [0, 1], [0.75, 0.65], [1, 0]];   // Staebe
      gitter(chrom, 4, 4, (i, j) => { const y = lerp(0.466, 0.94, j / 4), xx = x * lerp(1.045, 1, j / 4) + W[i][0]; return [[xx, y, -gf(xx, y) - W[i][1]], [NW[i][0], 0, -NW[i][1]]]; }, 1); } }
  { const s1 = vX(0.985, 0.9), s0 = vX(0.56, 0.9), K = sp2Lin(s0, s1 - 0.12, 26).map(s => st(s, 0.898));                         // Tagfahrlicht: schmaler Lichtstab um die Ecke, aussen nach unten geknickt
    linie(dunkel, K, 0.036, 0.003); linie(licht, K, 0.017, 0.007); const e = K[K.length - 1][0]; linie(licht, sp2Lin(0.892, 0.835, 5).map(y => st(e, y)), 0.012, 0.007); }
  { const s0 = vX(0.6, 0.71), s1 = vX(0.93, 0.71), R = feld(lampe, s0, s1, 0.648, 0.782, 0.006, 0.03, 20); linie(silber, R, 0.008, 0.009, 2, true);   // Scheinwerfer: dunkles Glas mit drei Linsen
    for (const k of [0.2, 0.48, 0.76]) feld(licht, lerp(s0, s1, k - 0.09), lerp(s0, s1, k + 0.09), 0.695, 0.737, 0.01, 0.012, 6); }
  { const e = vX(0.86, 0.33); feld(dunkel, 0, e, 0.278, 0.392, 0.004, 0.02, 26); for (const y of [0.312, 0.354]) linie(chrom, sp2Lin(0, e - 0.1, 26).map(s => st(s, y)), 0.009, 0.012);   // Lufteinlass mit zwei Leisten
    linie(chrom, sp2Lin(0, e, 26).map(s => st(s, 0.272)), 0.008, 0.004); }
  { const o = [0, 0.993, 2.5], L = pr => new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y)), 14);                       // Kuehlerfigur, stilisiert: nach vorne gebeugt, Gewand nach hinten
    geoZu(chrom, L([[0, 0], [0.03, 0], [0.028, 0.006], [0.016, 0.012], [0.011, 0.02], [0, 0.02]]).translate(o[0], o[1], -o[2])); geoZu(chrom, L([[0.012, 0], [0.013, 0.02], [0.009, 0.045], [0.012, 0.062], [0.006, 0.074], [0, 0.076]]).rotateX(-0.42).translate(o[0], o[1] + 0.016, -o[2]));
    geoZu(chrom, new THREE.SphereGeometry(0.0085, 10, 8).translate(0, o[1] + 0.094, -o[2] - 0.036));
    for (const [h, um] of [[0, true], [0.0015, false]]) gitter(chrom, 8, 3, (i, j) => { const u = i / 8, v = j / 3, b = 0.034 * (1 - 0.75 * u); return [[0.005 + 0.036 * u ** 1.3 + h, o[1] + 0.084 + 0.016 * Math.sin(u * 2.6) - b * v, -o[2] - 0.03 + 0.078 * u + 0.014 * v], ein(um ? [0.6, 0.5, 0.2] : [-0.6, -0.5, -0.2])]; }, 2, um); }

  // ---- Seite: Tuerfuge, Griff, Zierleisten, Spiegel, Ladeklappe ----
  const fuge = 0.009, fy = L => L.map(([f, y]) => stelle(f, y)), rund = (P, n = 3) => { for (let k = 0; k < n; k++) P = P.flatMap((a, i) => { if (i === P.length - 1) return [a]; const b = P[i + 1], q = [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]]; return i ? q : [a, ...q]; }); return P; };
  linie(dunkel, [oben(0.79, gB(0.79)), oben(0.81, 0.87), ...fy(rund([[0.83, 0.985], [0.9, 0.82], [1.0, 0.58], [1.04, 0.4], [1.0, 0.3], [0.8, 0.3], [0.3, 0.3], [-0.3, 0.3], [-0.6, 0.3], [-0.64, 0.42], [-0.66, 0.7], [-0.7, 0.985]])), oben(-0.71, 0.87), oben(-0.715, gB(-0.715))], fuge, 0.0015);   // eine lange Tuer je Seite, hinten angeschlagen
  { const [sa] = stelle(0.7, 0.86), [sb] = stelle(0.38, 0.86); feld(dunkel, sa, sb, 0.838, 0.882, 0.0015, 0.02, 10); const p = pkt(...stelle(0.54, 0.86)); geoZu(chrom, new THREE.CapsuleGeometry(0.0105, 0.235, 4, 10).rotateX(Math.PI / 2).scale(0.8, 1, 1).translate(p[0] + 0.012, 0.862, -0.54), 2); }   // Griff vorne an der Tuer
  const Qz = dichte(0.84, -1.545, 0.05); band(chrom, Qz.map(q => { const p = sP(q, 0.035), k = sN(q, 0.035); return [p.map((v, i) => v + k[i] * 0.005), k]; }).reverse(), 0.018);                  // Chromlinie unter den Fenstern
  band(chrom, dichte(0.86, -1.5, 0.04).map(q => { const v = FE(q), p = sP(q, v), k = sN(q, v); return [p.map((w, i) => w + k[i] * 0.003), k]; }).reverse(), 0.009);                                 // und schmal darueber
  band(dunkel, sp2Lin(0.07, 0.99, 6).map(k => { const q = -0.69, v = k * FE(q), p = sP(q, v), a = sN(q, v); return [p.map((w, i) => w + a[i] * 0.003), a]; }), 0.016);                             // Stoss der beiden Seitenscheiben
  linie(chrom, sp2Lin(0, 1, 70).map(u => [lerp(0, sCowl, u), TH]), 0.007, 0.0015);                                                          // Zierlinie zwischen Haube und Kotfluegel
  { const w = L => gitter(dunkel, 24, 2, (i, j) => { const x = 0.8 * i / 24, f = 1.145 - 0.32 * (x / 0.83) ** 2 + L[j] * (1 - 0.6 * (i / 24) ** 4), [s, t] = oben(f, Math.max(0.004, x)); return vP(s, t, 0.004); }); w([0.034, 0.01, -0.02]);   // Windlauf: schwarzer Streifen vor der Frontscheibe
    const nah = (q, k, h) => { const p = oP(q, k), n = oN(q, k); return [[p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h], n]; };
    for (const [k0, k1] of [[0.62, -0.05], [-0.08, -0.78]]) { band(dunkel, sp2Lin(0, 1, 12).map(u => nah(lerp(1.075, 1.02, u), lerp(k0, k1, u), 0.012)), 0.014, 1); band(dunkel, sp2Lin(0, 1, 5).map(u => nah(lerp(1.12, 1.05, u), lerp(k0, k0 - 0.28, u), 0.018)), 0.016, 1); } }   // Scheibenwischer
  { const o = new THREE.SphereGeometry(1, 22, 14), P = o.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); P.setXYZ(i, x * 0.115 * (1 - 0.12 * z), Math.sign(y) * Math.abs(y) ** 0.8 * 0.068 + x * 0.008, z > 0 ? Math.min(z, 0.62) * 0.07 : z * 0.105); } o.computeVertexNormals(); geoZu(lack, o.translate(1.0, 1.165, -0.62), 2);   // Spiegel: runde Schale, Glas hinten
    geoZu(chrom, new THREE.CircleGeometry(1, 28).scale(0.093, 0.05, 1).translate(0.995, 1.164, -0.62 + 0.0445), 2);
    gitter(schwarz, 8, 8, (i, j) => { const u = i / 8, a = j / 8 * Math.PI * 2, x = lerp(0.845, 0.95, u), h = lerp(0.012, 0.016, u), d = lerp(0.05, 0.035, u); return [[x, lerp(1.095, 1.135, u) + Math.sin(a) * h, -0.63 - Math.cos(a) * d], [0, Math.sin(a), -Math.cos(a)]]; }); }
  linie(dunkel, sp2Lin(0, 1, 28).slice(0, -1).map(u => stelle(-2.02 + 0.075 * Math.cos(u * 7), 0.86 + 0.075 * Math.sin(u * 6.283))), 0.005, 0.0015, 1, true);

  // ---- Heck: Leuchten als ein Stueck um die Ecke, schwarze Blende bis zum Bogen, Kennzeichenfeld, Leiste, Diffusor ----
  const rot = phy(0x5c0307, { metalness: 0.1, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, emissive: 0xff1a0c, emissiveMap: tafel(256, 64, (c, w, h) => { c.fillStyle = "#3a3a3a"; c.fillRect(0, 0, w, h); c.strokeStyle = "#fff"; c.lineWidth = 6; c.beginPath(); c.moveTo(w, h * 0.22); c.lineTo(14, h * 0.16); c.lineTo(14, h * 0.86); c.lineTo(w * 0.42, h * 0.8); c.stroke(); c.lineWidth = 3; for (let k = 0; k < 9; k++) { c.beginPath(); c.moveTo(34 + k * 11, h * 0.34); c.lineTo(34 + k * 11, h * 0.68); c.stroke(); } }) }, 0.7); rot.userData.em = [1.25, 1.9];
  { const s0 = sF(-2.4, 5, 10, sM - 1), s1 = hX(0.68, 0.82), u0 = u => lerp(0.885, 0.705, Math.min(1, u * 1.5) ** 0.8), u1 = u => lerp(0.93, 0.925, u);
    const R = feld(null, s1, s0, u => u0(1 - u), u => u1(1 - u), 0, 0.012, 26); gitter(rot, 30, 8, (i, j) => { const u = i / 30, [p, q] = vP(...st(lerp(s0, s1, u), lerp(u0(u), u1(u), j / 8)), 0.006); return [p, q, [1 - u, j / 8]]; }); linie(chrom, R.reverse(), 0.007, 0.008, 2, true); }
  { const s0 = hX(0.6, 0.95), bot = x => 0.915 + 0.12 * (x / 0.6) ** 2; gitter(schwarz, 24, 6, (i, j) => { const s = lerp(s0, sM, i / 24), a = tY(s, bot(pkt(s, 5)[0]), 0, 6.5); return vP(s, lerp(a, 6.9, j / 6), 0.004); }); }                              // schwarze Heckblende bis zum Bogen
  { const s0 = hX(0.27, 0.6); feld(dunkel, s0, sM, 0.545, 0.665, 0.004, 0.02, 12); feld(M(0xdfe2e4, { roughness: 0.45 }), hX(0.25, 0.6), sM, 0.558, 0.652, 0.008, 0.012, 12); }                      // Kennzeichenfeld (leer)
  linie(chrom, sp2Lin(sF(-2.5, 3, 10, sM - 1), sM, 40).map(s => st(s, 0.47)), 0.014, 0.006); linie(rot, sp2Lin(hX(0.82, 0.41), hX(0.62, 0.41), 8).map(s => st(s, 0.41)), 0.022, 0.006);
  { const s0 = sF(-2.12, 1.5, 10, sM - 1), y1 = u => lerp(0.3, 0.435, Math.min(1, u * 2.2) ** 0.7); gitter(silber, 34, 4, (i, j) => { const u = i / 34, s = lerp(s0, sM, u); return vP(s, lerp(0, tY(s, y1(u), 0, 4), j / 4), 0.005); });   // Diffusor silbern, steigt nach hinten an und folgt dem runden Heck
    feld(dunkel, hX(0.5, 0.34), sM, 0.285, 0.4, 0.009, 0.02, 14); for (const x of [0.12, 0.24, 0.36]) { const q = hX(x, 0.34); linie(silber, [0.29, 0.31, 0.34, 0.37, 0.395].map(y => st(q, y)), 0.012, 0.022); linie(dunkel, [0.29, 0.31, 0.34, 0.37, 0.395].map(y => st(q, y)), 0.02, 0.0145); } }

  // ---- Innenraum: vier Sitze in hellem Leder, Armaturenbrett mit Anzeigen, Lenkrad (dreht mit), Sternenhimmel; aus der Fahrersicht (V) und durch die Scheiben zu sehen ----
  const leder = M(0xe6decb, { roughness: 0.6, emissive: 0x4a4438 }), leder2 = M(0x17181c, { roughness: 0.62, emissive: 0x050506 }), gold = std(0xc79f49, { metalness: 0.9, roughness: 0.3 }, 0.7); leder.userData.em = [0.8, 0.12];
  const sterne = (n, seed, grund) => tafel(512, 512, (c, w, h) => { const r = rng(seed); c.fillStyle = grund; c.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { c.fillStyle = `rgba(${225 + r() * 30},${232 + r() * 20},255,${0.35 + r() * 0.65})`; c.beginPath(); c.arc(r() * w, r() * h, 0.7 + r() * r() * 1.8, 0, 7); c.fill(); } });
  const himmel = new THREE.MeshStandardMaterial({ color: 0x1b1d26, roughness: 0.95, emissive: 0xffffff, emissiveMap: sterne(520, 5, "#000"), emissiveIntensity: 0.6 }); himmel.userData.em = [0.55, 1.5];
  const stoff = M(0x24262d, { roughness: 0.95, emissive: 0x08090b });
  haut(himmel, dichte(0.165, -1.17, 0.12), wR, oP, oN, -0.03, true); haut(stoff, dichte(1.1, -2.0, 0.1), [0, 0.5, 1], kP, kN, -0.028, true); haut(stoff, dichte(-0.93, -2.0, 0.1), [q => FE(q), V0], sP, sN, -0.026, true);
  const innenF = f => sst(-0.86, -1.04, f);                                                                     // 0 = Tuer, 1 = neben der Rueckbank (vor dem Radhaus)
  const wand = (f, y) => { const yo = gBy(f) + 0.024, xo = gB(f) - 0.01, k = innenF(f), xt = lerp(xo, 0.775, clamp01((yo - y) / 0.14) ** 0.6), xr = lerp(xo, 0.585, clamp01((yo - y) / 0.2)); return lerp(xt, xr, k); };
  const wandN = [-1, 0.05, 0], WF = dichte(0.86, -1.95, 0.08), wandY = (f, v) => lerp(gBy(f) + 0.024, 0.31, v);
  gitter(leder2, WF.length - 1, 4, (i, j) => { const f = WF[i], y = wandY(f, j / 4 * 0.3); return [[wand(f, y), y, -f], j ? wandN : [-0.7, 0.7, 0]]; }); gitter(leder, WF.length - 1, 4, (i, j) => { const f = WF[i], y = wandY(f, 0.3 + j / 4 * 0.7); return [[wand(f, y), y, -f], wandN]; });   // Tuertafel oben dunkel, unten hell
  gitter(gold, 24, 1, (i, j) => { const f = lerp(0.72, -0.82, i / 24), y = wandY(f, 0.3) + 0.012 - j * 0.014; return [[wand(f, y) - 0.004, y, -f], wandN]; });
  kissen(leder, 0.752, 0.71, 0.0, 0.05, 0.045, 0.42, 0.5, 0, 2);                                                  // Armlehne
  gitter(dunkel, 3, 1, (i, j) => { const [f, b] = [[1.0, 0.8], [-1.0, 0.8], [-1.0, 0.59], [-1.7, 0.59]][i]; return [[b * (1 - 2 * j), 0.305, -f], [0, 1, 0]]; }, 1);              // Boden, hinten schmaler (Radhaeuser)
  { const PR = [[1.08, 1.05], [0.86, 1.062], [0.66, 1.056], [0.56, 1.034], [0.515, 0.985], [0.505, 0.9], [0.53, 0.78], [0.62, 0.62], [0.72, 0.45]];   // Armaturenbrett: Profil von der Scheibe zum Fussraum
    gitter(leder2, 26, PR.length - 1, (i, j) => { const x = lerp(-0.8, 0.8, i / 26), [f0, y] = PR[j], k = j < 3 ? 1 - j / 3 : 0, f = f0 - 0.3 * (x / 0.822) ** 2 * k - (j > 3 ? 0.03 * (x / 0.8) ** 2 : 0), a = PR[Math.max(0, j - 1)], b = PR[Math.min(PR.length - 1, j + 1)], q = ein([0, a[0] - b[0], -(a[1] - b[1])].map(v => v)); return [[x, y, -f], [0, q[1], -q[2]]]; }, 1);
    const anz = new THREE.MeshBasicMaterial({ map: tafel(1024, 128, (c, w, h) => { c.fillStyle = "#05070b"; c.fillRect(0, 0, w, h); c.strokeStyle = "#cfd8e6"; c.fillStyle = "#e9eef6"; for (const x of [120, 330]) { c.lineWidth = 3; c.beginPath(); c.arc(x, 66, 48, 0.75 * Math.PI, 2.25 * Math.PI); c.stroke(); for (let k = 0; k <= 8; k++) { const a = (0.75 + k / 8 * 1.5) * Math.PI; c.beginPath(); c.moveTo(x + Math.cos(a) * 40, 66 + Math.sin(a) * 40); c.lineTo(x + Math.cos(a) * 47, 66 + Math.sin(a) * 47); c.stroke(); } }
      c.fillStyle = "#101a26"; c.fillRect(470, 12, 290, 104); c.strokeStyle = "#35506e"; c.lineWidth = 2; for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(470, 20 + k * 16); c.bezierCurveTo(560, 8 + k * 18, 660, 40 + k * 10, 760, 16 + k * 17); c.stroke(); } c.strokeStyle = "#e2a93b"; c.lineWidth = 4; c.beginPath(); c.moveTo(500, 104); c.lineTo(580, 70); c.lineTo(640, 78); c.lineTo(720, 30); c.stroke();
      const r = rng(21); for (let i = 0; i < 130; i++) { c.fillStyle = `rgba(230,236,255,${0.3 + r() * 0.7})`; c.fillRect(790 + r() * 226, 6 + r() * 116, 1.5 + r() * 1.5, 1.5 + r() * 1.5); } }) });
    gitter(anz, 20, 1, (i, j) => { const u = i / 20, x = lerp(-0.74, 0.74, u); return [[x, lerp(0.895, 0.985, j), -(0.498 - 0.03 * (x / 0.8) ** 2 + 0.012 * j)], [0, 0, 1], [u, j]]; }, 1, true);   // Anzeigen, Karte, Sternenfeld vor dem Beifahrer
    gitter(gold, 20, 1, (i, j) => { const x = lerp(-0.76, 0.76, i / 20); return [[x, 0.884 + 0.008 * j, -(0.499 - 0.03 * (x / 0.8) ** 2)], [0, 0, 1]]; }, 1, true); }
  kissen(leder2, 0, 0.5, -0.28, 0.115, 0.2, 0.72, 0.3); kasten(schwarz, -0.085, 0.085, 0.7, 0.706, 0.3, -0.1); kasten(gold, -0.09, 0.09, 0.698, 0.703, 0.306, -0.106); geoZu(gold, new THREE.CylinderGeometry(0.026, 0.028, 0.022, 26).translate(0, 0.716, -0.02)); kissen(leder, 0, 0.7, -0.62, 0.1, 0.05, 0.26, 0.45);   // Mittelkonsole
  for (const sd of [-1, 1]) {
    kissen(leder, sd * 0.41, 0.52, -0.42, 0.25, 0.1, 0.28, 0.42, 0.06); kissen(leder, sd * 0.41, 0.86, -0.74, 0.235, 0.33, 0.085, 0.45, -0.2); kissen(leder, sd * 0.41, 1.225, -0.83, 0.13, 0.085, 0.05, 0.55, -0.12);            // Vordersitze
    for (const k of [-1, 1]) { kissen(leder, sd * 0.41 + k * 0.205, 0.83, -0.69, 0.045, 0.27, 0.1, 0.6, -0.2); kissen(leder, sd * 0.41 + k * 0.215, 0.575, -0.42, 0.04, 0.07, 0.25, 0.6, 0.06); }
    kissen(leder2, sd * 0.41, 0.84, -0.815, 0.2, 0.28, 0.045, 0.4, -0.2);                                         // dunkle Lehnenrueckseite
    kissen(leder, sd * 0.33, 0.55, -1.3, 0.25, 0.1, 0.26, 0.42, 0.05); kissen(leder, sd * 0.33, 0.86, -1.6, 0.245, 0.27, 0.085, 0.45, -0.32); kissen(leder, sd * 0.33, 1.13, -1.71, 0.12, 0.075, 0.05, 0.55, -0.25); }                // Rueckbank
  gitter(leder2, 4, 1, (i, j) => { const f = lerp(-1.64, -2.0, i / 4); return [[(gB(f) - 0.045) * (1 - 2 * j), 1.046, -f], [0, 1, 0]]; }, 1);           // Hutablage

  // ---- Zusammenfassen: je Material ein Netz; Lack, Chrom, Glas und Leuchten folgen Tag und Nacht ----
  const schatten = new Set([lack, schwarz, silber, dunkel, leder2]), fertig = (T, par) => { for (const [m, list] of T) { const o = new THREE.Mesh(mergeGeometries(list, false), m); o.castShadow = schatten.has(m); o.receiveShadow = !m.transparent && !m.isMeshBasicMaterial; if (m.userData.env0 || m.userData.em) o.onBeforeRender = sp2Licht; par.add(o); } T.clear(); };
  fertig(TEILE, g);
  // Lenkrad: eigene Gruppe, folgt dem Lenkeinschlag des Vorderrads
  const lenk = new THREE.Group(), neig = new THREE.Group(); neig.position.set(-0.41, 0.93, -0.235); neig.rotation.x = -0.38; neig.add(lenk); g.add(neig);
  geoZu(leder2, new THREE.TorusGeometry(0.182, 0.0145, 12, 44)); for (const a of [0, Math.PI, -Math.PI / 2]) geoZu(silber, new THREE.BoxGeometry(0.15, 0.026, 0.012).translate(0.1, 0, -0.006).rotateZ(a)); geoZu(leder2, new THREE.CylinderGeometry(0.06, 0.066, 0.035, 26).rotateX(Math.PI / 2)); geoZu(gold, new THREE.TorusGeometry(0.058, 0.003, 6, 30).translate(0, 0, 0.018)); fertig(TEILE, lenk);
  geoZu(leder2, new THREE.CylinderGeometry(0.035, 0.045, 0.24, 14).rotateX(Math.PI / 2).translate(0, 0, -0.13)); fertig(TEILE, neig);

  // ---- Raeder ueber addWheel (Regel "Reifen immer rund"); die volle Felgenscheibe weicht einer offenen 23-Zoll-Felge mit sieben geschwungenen Blaettern, Bremsscheibe und -sattel ----
  const tireM = M(0x101011, { roughness: 0.88 }), stahl = std(0x8f959c, { metalness: 0.9, roughness: 0.35, side: THREE.DoubleSide }, 0.7), bett = std(0x1c1e22, { metalness: 0.7, roughness: 0.4, side: THREE.DoubleSide }, 0.4), felge = std(0xdfe3e7, { metalness: 0.92, roughness: 0.2, side: THREE.DoubleSide }, 0.95);
  const dreh = (m, P, n = 48) => geoZu(m, new THREE.LatheGeometry(P.map(([r, x]) => new THREE.Vector2(r, x)), n).rotateZ(-Math.PI / 2));   // Drehkoerper um die Radachse, x nach aussen
  dreh(felge, [[0.25, 0.092], [0.268, 0.112], [0.284, 0.132], [0.293, 0.138], [0.299, 0.133], [0.3, 0.1]]); dreh(bett, [[0.256, 0.1], [0.248, 0.02], [0.246, -0.06], [0.262, -0.12], [0.29, -0.134]]);
  dreh(felge, [[0.045, 0.118], [0.052, 0.12], [0.06, 0.116], [0.062, 0.09]], 30); dreh(bett, [[0, 0.106], [0.047, 0.106]], 30);
  for (let k = 0; k < 7; k++) gitter(felge, 10, 4, (i, j) => { const u = i / 10, r = 0.052 + 0.208 * u, a = k / 7 * Math.PI * 2 + 0.34 * u ** 1.25, h = (0.31 - 0.15 * u + 0.17 * u * u) * [-1, -0.86, 0, 0.86, 1][j], x = 0.104 + 0.026 * u ** 1.6 - [0.026, 0.001, 0, 0.001, 0.026][j]; return [[x, Math.cos(a + h) * r, Math.sin(a + h) * r], ein([1, [-0.9, -0.12, 0, 0.12, 0.9][j] * -Math.sin(a + h), [-0.9, -0.12, 0, 0.12, 0.9][j] * Math.cos(a + h)])]; }, 1);
  const RAD_T = [...TEILE].map(([m, l]) => [m, mergeGeometries(l, false)]); TEILE.clear();
  dreh(stahl, [[0.07, 0.05], [0.085, 0.05], [0.09, 0.03], [0.205, 0.03], [0.207, 0.026], [0.207, 0.004], [0.205, 0], [0.09, 0]], 40); const SCH_T = [...TEILE].map(([m, l]) => [m, mergeGeometries(l, false)]); TEILE.clear();
  { const sh = new THREE.Shape(); sh.absarc(0, 0, 0.222, 0.35, 1.3, false); sh.absarc(0, 0, 0.135, 1.3, 0.35, true); sh.closePath(); geoZu(gold, new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 10 }).rotateY(Math.PI / 2).translate(-0.02, 0, 0)); }
  geoZu(schwarz, new THREE.CylinderGeometry(0.044, 0.044, 0.012, 28).rotateZ(Math.PI / 2).translate(0.112, 0, 0)); geoZu(felge, new THREE.BoxGeometry(0.004, 0.011, 0.056).translate(0.1185, 0, 0)); geoZu(felge, new THREE.BoxGeometry(0.004, 0.03, 0.009).translate(0.1185, -0.004, 0));   // Nabenkappe bleibt immer aufrecht (haengt nicht am drehenden Rad)
  const FEST_T = [...TEILE].map(([m, l]) => [m, mergeGeometries(l, false)]); TEILE.clear();
  const wheels = [[-0.845, -FV, true], [0.845, -FV, true], [-0.875, -FH, false], [0.875, -FH, false]].map(([x, z, v]) => { const w = addWheel(g, x, z, RAD, 0.27, v, tireM, bett, 0, 48); w.spin.remove(w.spin.children[1]);
    const D = new THREE.Group(), S = new THREE.Group(); if (x < 0) D.rotation.y = S.rotation.y = Math.PI; w.spin.add(D); w.piv.add(S);
    for (const [T, p] of [[RAD_T, D], [SCH_T, D], [FEST_T, S]]) for (const [m, geo] of T) { const o = new THREE.Mesh(geo, m); o.receiveShadow = true; if (m.userData.env0) o.onBeforeRender = sp2Licht; p.add(o); } return w; });
  // Nadeln: links Tempo (bis 200 km/h), rechts Schub bzw. Bremse; beides aus der Drehung des Vorderrads, damit es in Spiel und Werkstatt gleich geht
  const nadM = new THREE.MeshBasicMaterial({ color: 0xe2a93b }), nadeln = [-0.5666, -0.263].map(x => { const o = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.034, 0.001).translate(0, 0.012, 0), nadM); o.position.set(x, 0.941, -(0.5 - 0.03 * (x / 0.8) ** 2) + 0.004); o.rotation.z = 2.356; g.add(o); return o; }), T0 = { r: 0, t: 0, v: 0, a: 0 };
  lenk.children[0].onBeforeRender = () => { lenk.rotation.z = wheels[0].piv.rotation.y * 3.2;
    const t = performance.now(), dt = (t - T0.t) / 1000, r = wheels[0].spin.rotation.x; if (dt < 0.012) return; const v = dt < 0.3 ? Math.abs(r - T0.r) * RAD / dt : 0, k = Math.min(1, dt * 8), v0 = T0.v; T0.v += (Math.min(60, v) - T0.v) * k; T0.a += ((T0.v - v0) / dt - T0.a) * k; T0.r = r; T0.t = t;
    nadeln[0].rotation.z = 2.356 - 4.712 * Math.min(1, T0.v / 55.6); nadeln[1].rotation.z = 2.356 - 4.712 * Math.min(1, Math.abs(T0.a) / 20); };
  return { g, wheels };
}
// Werte wie beim Spectre (Fahrgefuehl gleich), Raeder, Radstand, Spur und Sitz nach dem neuen Modell
const SPEC_SPECTRE2 = { ...SPEC_SPECTRE, name: "Rolls-Royce Spectre 2", wheels: [[-0.845, -1.735], [0.845, -1.735], [-0.875, 1.475], [0.875, 1.475]], wb: 3.21, track: 1.72, seat: [-0.42, 1.17, 0.3], bodyH: 1.57,
  msg: "Rolls-Royce Spectre 2: W/S Gas/Bremse, A/D lenken, V Fahrersicht, R zurücksetzen, L Autoaufzug, Shift aussteigen" };
ENG_PROFILES[SPEC_SPECTRE2.name] = ENG_PROFILES[SPEC_SPECTRE.name]; ARMOR[SPEC_SPECTRE2.name] = ARMOR[SPEC_SPECTRE.name];   // Ton und Schutzstufe wie der bisherige
