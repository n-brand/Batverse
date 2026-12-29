// Batverse – Batman und Bruce 2 (Nicolas 2026-12-25: "alle durcharbeiten - in der werkstatt"). Klassisches Skript nach kern/basis.js und fahrzeuge/modellbau.js, nur in der Werkstatt geladen
// (werkstatt/index.html, Vorfuehrung werkstatt/batman-neu.js). Das Spiel benutzt weiter figur.js (buildFigur, buildBatman, figurPose, batUmhang).
// Aufbau: ein Skelett mit denselben Gelenknamen wie in figur.js (kopf, rumpf, armL/R, unterarmL/R, beinL/R, knieL/R), dazu Huefte, Haende, Finger, Fuesse, Zehen, Augen und Lider. Alle Netze haengen weich
// daran (SkinnedMesh, je Material eines). Meter, Fuesse bei y 0, Blick nach -z, 1,86 m gross. Gebaut wird die rechte Seite (+x), die linke ist gespiegelt.
// Benutzen: BM2.holen("bat" | "bruce") -> Gruppe, Gelenke in userData wie bisher, dazu userData.griff (Gegenstand in der rechten Hand, Lauf nach -z), .cape, .augen (Augenhoehe). BM2.haltung(F, dt, { ... })
// bewegt alles samt Umhang, BM2.pose(F, dt, tempo, sprung) hat dieselben Angaben wie figurPose, BM2.frisch(F) nach einem Ortswechsel. Abschnitte: Skelett und Werkzeug, Ruestung, Kopf, Anzug, Umhang, Bewegung.
"use strict";
const BM2 = {};
{
  const { sin, cos, PI, abs, hypot, sign, min, max, ceil } = Math, G = PI / 180;

  // ---- Skelett: [Name, Eltern, Lage zum Elterngelenk]; in der Grundstellung (alle Drehungen 0) haengen Arme und Beine gerade nach unten ----
  const seiten = L => L.flatMap(([n, e, x, y, z]) => ["R", "L"].map(s => [n + s, e.replace("*", s), s === "R" ? x : -x, y, z]));
  const KNOCHEN = [["huefte", "", 0, 0.985, 0], ["taille", "huefte", 0, 0.115, 0.015], ["rumpf", "huefte", 0, 0.115, 0.015], ["hals", "rumpf", 0, 0.559, -0.005], ["kopf", "rumpf", 0, 0.559, -0.005],
    ...seiten([["achsel", "rumpf", 0.2, 0.382, -0.003], ["arm", "rumpf", 0.2, 0.382, -0.003], ["ell", "arm*", 0, -0.305, 0], ["unterarm", "arm*", 0, -0.305, 0], ["hand", "unterarm*", 0, -0.265, 0],
      ["finger", "hand*", 0, -0.092, 0], ["kuppe", "finger*", 0, -0.045, 0], ["daumen", "hand*", -0.008, -0.03, -0.03],
      ["leiste", "huefte", 0.092, 0, 0], ["bein", "huefte", 0.092, 0, 0], ["kehle", "bein*", 0, -0.445, 0], ["knie", "bein*", 0, -0.445, 0], ["fuss", "knie*", 0, -0.442, 0], ["zeh", "fuss*", 0, -0.075, -0.125], ["auge", "kopf", 0.032, 0.0615, -0.0775], ["lid", "kopf", 0.032, 0.0615, -0.0775]])];
  // Hilfsgelenke drehen von selbst halb so weit wie ihr Ziel: Knie, Ellbogen, Taille und Hals behalten beim Beugen ihre Dicke
  const HALB = { taille: "rumpf", hals: "kopf", achsel: "arm", ell: "unterarm", leiste: "bein", kehle: "knie" };
  const NR = new Map(KNOCHEN.map(([n], i) => [n, i])), ORT = {};
  for (const [n, e, x, y, z] of KNOCHEN) { const p = ORT[e] || [0, 0, 0]; ORT[n] = [p[0] + x, p[1] + y, p[2] + z]; }
  function skelett(g) {
    const B = KNOCHEN.map(([n, , x, y, z]) => { const b = new THREE.Bone(); b.name = n; b.position.set(x, y, z); return b; });
    KNOCHEN.forEach(([n, e], i) => { (e ? B[NR.get(e)] : g).add(B[i]); const [, art, s] = /^(.*?)([LR]?)$/.exec(n), z = HALB[art]; if (!z) return; const ziel = B[NR.get(z + s)];
      B[i].updateMatrix = function () { this.quaternion.identity().slerp(ziel.quaternion, 0.5); THREE.Object3D.prototype.updateMatrix.call(this); }; });
    return { gelenke: Object.fromEntries(B.map(b => [b.name, b])), skel: new THREE.Skeleton(B, KNOCHEN.map(([n]) => new THREE.Matrix4().makeTranslation(-ORT[n][0], -ORT[n][1], -ORT[n][2]))) };
  }

  // ---- Formen: runde Koerper um die y-Achse ----
  // R = [[y, halbe Breite, Tiefe vorne, Tiefe hinten, Mitte z, Kantigkeit (2 = Ellipse), Mitte x], ...], dazwischen weich; beule(Winkel, y) = Zuschlag nach aussen. Winkel 0 = vorne, + = nach rechts (+x)
  function form(R, beule = null) {
    const S = R.map(([y, b, v = b, h = v, m = 0, k = 2, x = 0]) => [y, b, v, h, m, k, x]).sort((p, q) => p[0] - q[0]), K = [1, 2, 3, 4, 5, 6].map(i => mbSanft(S.map(q => [q[0], q[i]]))), C = new Map();
    const ring = y => { let w = C.get(y); if (!w) { if (C.size > 500) C.clear(); C.set(y, w = K.map(f => f(y))); } return w; };
    const auf = (a, y) => { const [b, v, h, m, k, x0] = ring(y), s = sin(a), c = cos(a), e = 2 / k; let x = b * sign(s) * abs(s) ** e, z = -(c > 0 ? v : h) * sign(c) * abs(c) ** e;
      if (beule) { const q = beule(a, y), l = hypot(x, z) || 1; x += x / l * q; z += z / l * q; } return [x + x0, y, z + m]; };
    const nrm = (a, y) => { const e = 1e-3, p = auf(a - e, y), q = auf(a + e, y), u = auf(a, y - e), o = auf(a, y + e), ax = q[0] - p[0], az = q[2] - p[2], bx = o[0] - u[0], by = o[1] - u[1], bz = o[2] - u[2];
      const x = az * by, y1 = ax * bz - az * bx, z = -ax * by, l = hypot(x, y1, z) || 1; return [x / l, y1 / l, z / l]; };
    const p = (a, y, d = 0) => { const q = auf(a, y); if (!d) return q; const n = nrm(a, y); return [q[0] + n[0] * d, q[1] + n[1] * d, q[2] + n[2] * d]; };
    const vorn = (x, y) => { const [b, , , , k, x0] = ring(y), q = x - x0; return sign(q) * Math.asin(min(1, abs(q) / b) ** (k / 2)); };   // Winkel zur Stelle x auf der Vorderseite
    return { p, nrm, vorn, ring };
  }
  // Rundum geschlossene Gitter: erste und letzte Spalte bekommen dieselbe Schattierung
  function naht(geo, nj) { const N = geo.attributes.normal, w = nj + 1; for (let r = 0; r < N.count / w; r++) { const a = r * w, b = a + nj, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = hypot(x, y, z) || 1; for (const i of [a, b]) N.setXYZ(i, x / l, y / l, z / l); } return geo; }
  // Haut einer Form: Y = Hoehen von oben nach unten, n Spalten, d = Abstand (Zahl oder fn(Winkel, y)), UV in Metern
  function haut(F, Y, n, { d = 0, a0 = -PI, a1 = PI, um = false } = {}) { const zu = a1 - a0 > 2 * PI - 1e-6, geo = mbGitter(Y.length - 1, n, (i, j) => { const a = a0 + (a1 - a0) * j / n, y = Y[i]; return [...F.p(a, y, typeof d === "function" ? d(a, y) : d), a * F.ring(y)[0], y]; }, um); return zu ? naht(geo, n) : geo; }

  // ---- Platte auf einer Form: Umriss U = [[Winkel in Grad (oder x in m bei vorn), y], ...], Dicke h, Fase b, Woelbung w, Eckenrundung r, t = so tief steckt der Rand im Koerper ----
  function platte(F, U, { h = 0.007, b = 0.0025, w = 0, r = 0.004, t = 0.004, n = w ? 2 : 1, seg = 0.021, vorn = false } = {}) {
    const A = vorn ? (s, y) => F.vorn(s, y) : s => s * G, m = U.length, mitte = (L, k) => L.reduce((q, p) => q + p[k], 0) / L.length, cs = mitte(U, 0), cy = mitte(U, 1), e = vorn ? 1e-3 : 0.5;
    const p0 = F.p(A(cs - e, cy), cy), p1 = F.p(A(cs + e, cy), cy), M = hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]) / (2 * e);   // Meter je Einheit quer
    const E = U.map(([s, y]) => [s * M, y]); if (E.reduce((q, [x, y], i) => { const [u, v] = E[(i + 1) % m]; return q + x * v - u * y; }, 0) < 0) E.reverse();
    const R = E.flatMap((c, i) => { if (!r) return [c]; const zu = q => { const l = hypot(q[0] - c[0], q[1] - c[1]) || 1, k = min(r, l * 0.45) / l; return [c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k]; }, u = zu(E[(i + m - 1) % m]), v = zu(E[(i + 1) % m]);
      return (r > 0.0045 ? [0, 0.5, 1] : [0, 1]).map(k => [0, 1].map(j => (1 - k) ** 2 * u[j] + 2 * k * (1 - k) * c[j] + k * k * v[j])); });
    const Q = R.flatMap((a, i) => { const d = R[(i + 1) % R.length], k = max(1, ceil(hypot(d[0] - a[0], d[1] - a[1]) / seg)); return Array.from({ length: k }, (_, j) => [a[0] + (d[0] - a[0]) * j / k, a[1] + (d[1] - a[1]) * j / k]); }), N = Q.length;
    const I = Q.map((c, i) => { const a = Q[(i + N - 1) % N], d = Q[(i + 1) % N], l1 = hypot(c[0] - a[0], c[1] - a[1]) || 1, l2 = hypot(d[0] - c[0], d[1] - c[1]) || 1, x = -(c[1] - a[1]) / l1 - (d[1] - c[1]) / l2, y = (c[0] - a[0]) / l1 + (d[0] - c[0]) / l2, l = hypot(x, y) || 1, k = b * min(1.6, 2 / l); return [c[0] + x / l * k, c[1] + y / l * k]; });
    const cx = mitte(I, 0), cz = mitte(I, 1), P = [], UV = [], X = [], punkt = (s, y, d) => { const q = F.p(A(s / M, y), y, d); P.push(q[0], q[1], q[2]); UV.push(s, y); };
    const ringe = [[Q, 1, -t], [Q, 1, h - b], [Q, 1, h - b], [I, 1, h], [I, 1, h], ...Array.from({ length: n }, (_, k) => { const f = 1 - (k + 1) / (n + 1); return [I, f, h + w * (1 - f * f)]; })];
    for (const [L, f, d] of ringe) for (const [s, y] of L) punkt(cx + (s - cx) * f, cz + (y - cz) * f, d); punkt(cx, cz, h + w);
    const band = j => { for (let i = 0; i < N; i++) { const a = j * N + i, q = j * N + (i + 1) % N, c = q + N, d = a + N; X.push(a, c, q, a, d, c); } }; band(0); band(2); for (let j = 4; j < ringe.length - 1; j++) band(j);
    const z = (ringe.length - 1) * N; for (let i = 0; i < N; i++) X.push(z + i, ringe.length * N, z + (i + 1) % N);
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); geo.setIndex(X); geo.computeVertexNormals(); return geo;
  }
  // Kappe: geschlossene Kuppel einer Form von der Spitze oben bis zum Rand rand(Winkel), Dicke h, Fase b
  function kappe(F, oben, rand, { h = 0.008, b = 0.003, t = 0.008, n = 30, m = 7 } = {}) { const w = j => -PI + 2 * PI * j / n, M = F.ring(oben), bahn = (k, fn) => naht(mbGitter(k, n, (i, j) => { const a = w(j), [y, d] = fn(i, rand(a)); return k > 1 && !i ? [M[5], oben + h, M[3], 0, y] : [...F.p(a, y, d), a * 0.07, y]; }), n);
    return mergeGeometries([bahn(m, (i, r) => [oben + (r + b - oben) * (i / m) ** 0.8, h]), bahn(1, (i, r) => i ? [r, h - b] : [r + b, h]), bahn(1, (i, r) => [r, i ? -t : h - b])]); }
  // Reif rund um eine Form zwischen y0 und y1 (Guertel, Saeume, Manschetten), Kanten gefast
  function reif(F, y0, y1, { h = 0.006, b = 0.002, t = 0.003, n = 48 } = {}) { const Q = [[y1, -t], [y1, h - b], [y1 - b, h], [y0 + b, h], [y0, h - b], [y0, -t]];
    return mergeGeometries(Q.slice(1).map((q, k) => naht(mbGitter(1, n, (i, j) => { const a = -PI + 2 * PI * j / n, [y, d] = i ? q : Q[k]; return [...F.p(a, y, d), a * 0.1, y]; }), n))); }

  // ---- Sammler: Teile je Material, jedes an einem Gelenk (an = Ursprung der Masse, "" = Figur) und fest oder mit Gewichten daran ----
  // Gewichte an einem Scharnier bei yj, r = halbe Laenge des Uebergangs: oberhalb, Hilfsgelenk, unterhalb
  const scharnier = (y, yj, r, oben, halb, unten) => { const t = (y - yj) / r, k = sst(0, 1, abs(t)); return abs(t) >= 1 ? [[t > 0 ? oben : unten, 1]] : [[t > 0 ? oben : unten, k], [halb, 1 - k]]; };
  function sammler() { const T = new Map();
    const put = (m, geo, an = "", gew = an || "rumpf", spiegel = false) => { if (!T.has(m)) T.set(m, []); T.get(m).push({ geo, o: an ? ORT[an] : [0, 0, 0], gew, spiegel }); };
    const beide = (m, geo, an, gew) => { put(m, geo, an, gew); put(m, geo, an, gew, true); };   // rechts und gespiegelt links
    const backen = () => [...T].map(([m, L]) => { let n = 0, k = 0; for (const { geo } of L) { if (!geo.attributes.normal) geo.computeVertexNormals(); n += geo.attributes.position.count; k += (geo.index || geo.attributes.position).count; }
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), J = new Uint8Array(n * 4), W = new Float32Array(n * 4), I = new Uint32Array(k); let v0 = 0, i0 = 0;
      for (const { geo, o, gew, spiegel } of L) { const p = geo.attributes.position, q = geo.attributes.normal, u = geo.attributes.uv, ix = geo.index, s = spiegel ? -1 : 1, nr = b => NR.get(spiegel ? b.replace(/R$/, "L") : b), fest = typeof gew === "string" ? [[gew, 1]] : null;
        for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = v0 + i; P[a * 3] = s * (x + o[0]); P[a * 3 + 1] = y + o[1]; P[a * 3 + 2] = z + o[2]; N[a * 3] = s * q.getX(i); N[a * 3 + 1] = q.getY(i); N[a * 3 + 2] = q.getZ(i); if (u) { U[a * 2] = u.getX(i); U[a * 2 + 1] = u.getY(i); }
          const g = fest || gew(x, y, z), ganz = g.reduce((c, e) => c + e[1], 0) || 1; for (let c = 0; c < g.length && c < 4; c++) { J[a * 4 + c] = nr(g[c][0]); W[a * 4 + c] = g[c][1] / ganz; } }
        const c = (ix || p).count, w = i => v0 + (ix ? ix.getX(i) : i); for (let i = 0; i < c; i += 3) { I[i0 + i] = w(i); I[i0 + i + 1] = w(i + (spiegel ? 2 : 1)); I[i0 + i + 2] = w(i + (spiegel ? 1 : 2)); } v0 += p.count; i0 += c; }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(P, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(N, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(U, 2));
      geo.setAttribute("skinIndex", new THREE.BufferAttribute(J, 4)); geo.setAttribute("skinWeight", new THREE.BufferAttribute(W, 4)); geo.setIndex(new THREE.BufferAttribute(I, 1)); return [m, geo]; });
    return { put, beide, backen }; }
  // Gebackene Netze an ein Skelett haengen (Geometrien und Materialien teilen sich alle Figuren derselben Art)
  function anziehen(g, L, skel) { return L.map(([m, geo]) => { const o = new THREE.SkinnedMesh(geo, m); o.bind(skel, new THREE.Matrix4()); o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.7);
    o.castShadow = !m.transparent && !m.userData.ohneSchatten; o.receiveShadow = !m.transparent && !m.isMeshBasicMaterial; if (m.userData.env0 || m.userData.em) o.onBeforeRender = mbLicht; g.add(o); return o; }); }

  Object.assign(BM2, { KNOCHEN, ORT, skelett, form, naht, haut, platte, kappe, reif, scharnier, sammler, anziehen });
}

// ---------- Oberflaechen und Batmans Ruestung ----------
// Einzelne Platten auf dunklem Wabengewebe, jede fest an ihrem Gelenk; das Gewebe darunter biegt sich weich mit. Matt (Gummi, Gewebe), satiniert (Platten), Metall (Zeichen, Schnalle) und Bronze (Guertel).
{
  const { sin, cos, PI, abs, hypot, sign, max, min, atan2 } = Math, { form, haut, platte, kappe, reif, naht, scharnier, sammler } = BM2, reihe = mbLin;
  const gemerkt = new Map(), einmal = (k, bau) => { if (!gemerkt.has(k)) gemerkt.set(k, bau()); return gemerkt.get(k); };
  // Relief in Graustufen, Kachel q x hoch in Metern (die UV der Koerper sind Meter)
  const relief = (k, w, h, q, hoch, malen) => einmal("t:" + k, () => { const t = canvasTex(w, h, malen, 1 / q, 1 / hoch); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t; });
  const wabe = () => relief("wabe", 128, 112, 0.022, 0.01925, (c, w, h) => { c.fillStyle = "#3a3a3a"; c.fillRect(0, 0, w, h); for (let r = -1; r < 5; r++) for (let i = -1; i < 5; i++) { const x = (i + abs(r) % 2 / 2) * 32, y = r * 28; c.fillStyle = "#c8c8c8"; c.beginPath(); for (let k = 0; k < 6; k++) { const a = (k + 0.5) * PI / 3; c[k ? "lineTo" : "moveTo"](x + cos(a) * 15, y + sin(a) * 15); } c.fill(); } });
  const korn = () => mbTex("leder", 16, 16);
  const BAU = {
    gewebe: () => mbMat(0x3a3f47, { roughness: 0.84, metalness: 0.05, bumpMap: wabe(), bumpScale: 1.4 }, 0.16),
    platte: () => mbMat(0x1d2025, { roughness: 0.42, metalness: 0.5, bumpMap: korn(), bumpScale: 0.2 }, 0.85),
    matt: () => mbMat(0x16181b, { roughness: 0.82, metalness: 0.08, bumpMap: korn(), bumpScale: 0.35 }, 0.2),
    glanz: () => mbMat(0x565d66, { roughness: 0.28, metalness: 0.9 }, 1),
    bronze: () => mbMat(0x86704a, { roughness: 0.44, metalness: 0.82, bumpMap: korn(), bumpScale: 0.15 }, 0.95),
  };
  const mat = n => einmal("m:" + n, () => { const m = BAU[n](); if (n === "glanz") m.userData.ohneSchatten = true; return m; });

  // ---- Werkzeug ----
  // Koerper laengs nach vorne (Schuhe, Sohlen): T = [[z, Mitte y, halbe Hoehe, halbe Breite, Kantigkeit, Mitte x], ...] von hinten nach vorne, an den Enden dichter geteilt
  function laengs(T, n, m) { const K = [1, 2, 3, 4, 5].map(i => mbSanft(T.map(q => [-q[0], q[i] ?? [0, 0, 0, 0, 2.4, 0][i]]))), f0 = -T[0][0], f1 = -T[T.length - 1][0];
    return naht(mbGitter(n, m, (i, j) => { const f = f0 + (f1 - f0) * (1 - cos(PI * i / n)) / 2, a = j / m * 2 * PI, e = 2 / K[3](f), c = cos(a), s = sin(a); return [K[4](f) + K[2](f) * sign(c) * abs(c) ** e, K[0](f) + K[1](f) * sign(s) * abs(s) ** e, -f, f, a * 0.05]; }, true), m); }
  // Dasselbe als Form fuer Platten: Winkel 0 = oben, + = nach rechts, zweite Koordinate = z (nach hinten)
  function laengsForm(T) { const K = [1, 2, 3, 4, 5].map(i => mbSanft(T.map(q => [-q[0], q[i] ?? [0, 0, 0, 0, 2.4, 0][i]]))), auf = (a, z) => { const f = -z, e = 2 / K[3](f), s = sin(a), c = cos(a); return [K[4](f) + K[2](f) * sign(s) * abs(s) ** e, K[0](f) + K[1](f) * sign(c) * abs(c) ** e, z]; };
    const nrm = (a, z) => { const e = 1e-3, p = auf(a - e, z), q = auf(a + e, z), u = auf(a, z - e), o = auf(a, z + e), A = q.map((v, i) => v - p[i]), B = o.map((v, i) => v - u[i]), x = A[2] * B[1] - A[1] * B[2], y = A[0] * B[2] - A[2] * B[0], w = A[1] * B[0] - A[0] * B[1], l = hypot(x, y, w) || 1; return [x / l, y / l, w / l]; };
    return { p: (a, z, d = 0) => { const q = auf(a, z), n = nrm(a, z); return q.map((v, i) => v + n[i] * d); }, nrm }; }
  // Schlauch mit wechselnder Dicke durch die Punkte P, R = Radien an denselben Stellen
  function schlauch(P, R, n = 10, m = 10) { const K = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p)), false, "centripetal"), f = K.computeFrenetFrames(n, false), r = mbSanft(R.map((v, i) => [i / (R.length - 1), v])), q = new THREE.Vector3();
    return naht(mbGitter(n, m, (i, j) => { K.getPointAt(i / n, q); const a = j / m * 2 * PI, N = f.normals[i], B = f.binormals[i], c = cos(a) * r(i / n), s = sin(a) * r(i / n); return [q.x + N.x * c + B.x * s, q.y + N.y * c + B.y * s, q.z + N.z * c + B.z * s, i / n * 0.1, a * 0.01]; }), m); }
  // Fertiges Teil auf eine Form setzen: beim Winkel w (Grad), Hoehe y, Abstand d; die Seite -z des Teils zeigt nach aussen
  const setzen = (F, geo, w, y, d = 0) => { const a = w * PI / 180, p = F.p(a, y, d), n = F.nrm(a, y); return geo.clone().rotateY(atan2(-n[0], -n[2])).translate(p[0], p[1], p[2]); };
  // Klinge (Finnen an der Armschiene): Umriss [[Abstand nach aussen, y], ...], am Fuss dick, zur Spitze duenn; steht in der Ebene des Winkels w
  function klinge(F, U, w, y, dick = 0.007) { const s = new THREE.Shape(); U.forEach(([r, v], i) => i ? s.lineTo(r, v) : s.moveTo(r, v)); const weit = max(...U.map(q => q[0])), g = new THREE.ExtrudeGeometry(s, { depth: dick * 0.7, bevelEnabled: true, bevelThickness: dick * 0.15, bevelSize: 0.0015, bevelOffset: -0.0015, bevelSegments: 1 }).translate(0, 0, -dick * 0.35), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) * (1 - 0.8 * max(0, P.getX(i)) / weit)); g.computeVertexNormals(); const a = w * PI / 180, p = F.p(a, y), n = F.nrm(a, y); return g.rotateY(atan2(-n[2], n[0])).translate(p[0], p[1], p[2]); }

  // ---- Koerper unter der Ruestung ----
  const glocke = (x, m, b) => Math.exp(-(((x - m) / b) ** 2)), zone = (y, a, b, r) => sst(a - r, a + r, y) * (1 - sst(b - r, b + r, y));
  const RUMPF = [[0.868, 0.02, 0.02, 0.03, 0.012], [0.882, 0.1, 0.06, 0.085, 0.012], [0.915, 0.158, 0.092, 0.12, 0.012, 2.1], [0.955, 0.176, 0.104, 0.13, 0.012, 2.2], [1.0, 0.176, 0.108, 0.12, 0.012, 2.2], [1.05, 0.165, 0.108, 0.102, 0.01, 2.2], [1.1, 0.152, 0.106, 0.092, 0.008, 2.2],
    [1.15, 0.147, 0.106, 0.09, 0.006, 2.2], [1.21, 0.153, 0.112, 0.096, 0.006, 2.2], [1.28, 0.168, 0.122, 0.106, 0.006, 2.25], [1.35, 0.184, 0.132, 0.114, 0.008, 2.35], [1.405, 0.192, 0.13, 0.116, 0.012, 2.4], [1.455, 0.191, 0.114, 0.113, 0.016, 2.4], [1.492, 0.178, 0.09, 0.103, 0.018, 2.3],
    [1.518, 0.148, 0.073, 0.091, 0.02, 2.2], [1.54, 0.108, 0.063, 0.079, 0.02, 2.1], [1.56, 0.078, 0.058, 0.067, 0.018], [1.585, 0.064, 0.056, 0.062, 0.015]];
  const muskeln = (a, y) => { const w = abs(Math.atan2(sin(a), cos(a))); return 0.01 * glocke(w, 0.62, 0.42) * glocke(y, 1.36, 0.055) - 0.004 * glocke(w, 0, 0.1) * zone(y, 1.16, 1.43, 0.03) + 0.008 * glocke(w, 2.45, 0.36) * glocke(y, 1.385, 0.07) - 0.006 * glocke(w, PI, 0.13) * zone(y, 1.1, 1.45, 0.04) + 0.012 * glocke(w, 2.55, 0.42) * glocke(y, 0.945, 0.05); };
  const ARM = [[0.055, 0.004], [0.048, 0.03, 0.034], [0.03, 0.048, 0.054], [0, 0.058, 0.064, 0.063], [-0.05, 0.062, 0.066], [-0.11, 0.057, 0.063], [-0.18, 0.05, 0.06, 0.058], [-0.25, 0.043, 0.05, 0.052], [-0.305, 0.042, 0.045, 0.05], [-0.35, 0.046, 0.05, 0.048], [-0.41, 0.045, 0.048, 0.046], [-0.48, 0.037, 0.039, 0.038], [-0.54, 0.03, 0.033], [-0.575, 0.027, 0.031], [-0.59, 0.02, 0.024]];
  const BEIN = [[0.07, 0.004], [0.06, 0.05, 0.06, 0.07], [0.02, 0.082, 0.095, 0.105], [-0.05, 0.09, 0.098, 0.108], [-0.12, 0.089, 0.096, 0.1], [-0.22, 0.08, 0.088], [-0.32, 0.069, 0.076, 0.074], [-0.4, 0.06, 0.066, 0.063], [-0.445, 0.057, 0.064, 0.058], [-0.49, 0.054, 0.058, 0.06], [-0.56, 0.056, 0.053, 0.072], [-0.6, 0.05, 0.048, 0.066]];
  const gRumpf = (x, y) => scharnier(y, 1.1, 0.085, "rumpf", "taille", "huefte");
  const gArm = (x, y) => { if (y > -0.05) { const k = 0.6 * sst(-0.05, 0.045, y); return [["armR", 1 - k], ["achselR", k]]; } if (y < -0.54) { const k = sst(-0.54, -0.585, y); return [["unterarmR", 1 - k], ["handR", k]]; } return scharnier(y, -0.305, 0.06, "armR", "ellR", "unterarmR"); };
  const gBein = (x, y) => { if (y > -0.06) { const k = 0.6 * sst(-0.06, 0.05, y); return [["beinR", 1 - k], ["leisteR", k]]; } return scharnier(y, -0.445, 0.075, "beinR", "kehleR", "knieR"); };

  // ---- Hand: Finger nach unten, Handflaeche nach innen (-x), Daumen vorne; d = Zuschlag fuer Handschuhe ----
  const FINGER = [[-0.0305, -0.087, 0.098, 0.0092], [-0.0105, -0.092, 0.108, 0.0095], [0.0102, -0.089, 0.101, 0.0091], [0.0288, -0.08, 0.081, 0.0081]];   // z, Ansatz, Laenge, Halbmesser
  const gFinger = (x, y) => { const a = sst(-0.08, -0.104, y), b = sst(-0.127, -0.147, y); return [["handR", 1 - a], ["fingerR", a * (1 - b)], ["kuppeR", a * b]]; };
  function hand(S, m, d = 0, nagel = null) {
    const F = form([[0.03, 0.0205, 0.0275], [0, 0.02, 0.028], [-0.025, 0.0195, 0.034], [-0.055, 0.0172, 0.0405], [-0.082, 0.0152, 0.0415], [-0.098, 0.012, 0.04], [-0.106, 0.006, 0.036], [-0.109, 0.001, 0.033]].map(([y, b, t]) => [y, b + d, t + d, t + d, 0, 2.6]), (a, y) => FINGER.reduce((q, [z, y0]) => q + 0.0028 * glocke(Math.sin(a) > 0 ? -cos(a) * 0.041 : 9, z, 0.007) * glocke(y, y0 - 0.002, 0.009), 0));
    S.beide(m, haut(F, [0.03, 0.012, -0.01, -0.035, -0.06, -0.08, -0.095, -0.104, -0.109], 16), "handR", (x, y) => { const k = 1 - sst(-0.012, 0.028, y); return [["handR", k], ["unterarmR", 1 - k]]; });
    for (const [z, y0, l, r0] of FINGER) { const r = r0 + d * 0.6, q = form([[y0 + 0.014, r * 0.85], [y0, r], [y0 - l * 0.42, r * 0.94], [y0 - l * 0.5, r], [y0 - l * 0.84, r * 0.84], [y0 - l * 0.96, r * 0.5], [y0 - l, 0.0006]].map(([y, b]) => [y, b, b, b, z, 2.2]));
      S.beide(m, haut(q, [0.014, 0, -0.18, -0.36, -0.46, -0.56, -0.74, -0.9, -0.97, -1].map((k, i) => i ? y0 + l * k : y0 + k), 8), "handR", gFinger);
      if (nagel) S.beide(nagel, platte(q, [[62, y0 - l * 0.985], [118, y0 - l * 0.985], [124, y0 - l * 0.86], [90, y0 - l * 0.835], [56, y0 - l * 0.86]], { h: 0.0007, b: 0.0004, t: 0.001, r: 0.002, n: 1, seg: 0.004 }), "handR", "kuppeR"); }
    S.beide(m, schlauch([[-0.004, -0.012, -0.012], [-0.009, -0.034, -0.032], [-0.013, -0.062, -0.05], [-0.015, -0.088, -0.061], [-0.015, -0.098, -0.064]], [0.014, 0.0165 + d, 0.0115 + d, 0.0098 + d, 0.001], 9, 8), "handR", (x, y) => { const k = sst(-0.026, -0.05, y); return [["handR", 1 - k], ["daumenR", k]]; });
  }

  // Umriss des Fledermaus-Zeichens, Halbbreite 1
  const ZEICHEN = (H => [...H, ...H.slice(1, -1).reverse().map(([x, y]) => [-x, y])])([[0, 0.13], [0.045, 0.25], [0.09, 0.125], [0.24, 0.15], [0.44, 0.245], [0.64, 0.255], [1, 0.02], [0.76, 0.035], [0.6, -0.1], [0.47, -0.015], [0.31, -0.1], [0.21, -0.23], [0.105, -0.145], [0, -0.35]]);

  // ---- Batmans Ruestung (ohne Kopf und Umhang) ----
  function ruestung(S) {
    const st = mat("gewebe"), pl = mat("platte"), ma = mat("matt"), gl = mat("glanz"), br = mat("bronze"), le = ma, TB = form(RUMPF, muskeln);
    S.put(st, haut(TB, [...reihe(1.575, 1.45, 8), ...reihe(1.425, 0.868, 20)], 38), "", gRumpf);
    const brust = (U, o = {}, an = "rumpf", m = pl) => S.beide(m, platte(TB, U, { vorn: true, h: 0.01, b: 0.003, ...o }), "", an), rund = (U, o = {}, an = "rumpf", m = pl) => S.beide(m, platte(TB, U, { h: 0.009, b: 0.003, ...o }), "", an);
    // Brust: obere und grosse untere Platte je Seite, darueber das Schluesselbein; Bauch in V-Reihen, aussen drei groessere, Flanken schraeg nach hinten
    brust([[0.058, 1.472], [0.108, 1.482], [0.152, 1.47], [0.166, 1.486], [0.132, 1.504], [0.074, 1.51]], { h: 0.008 });
    brust([[0.007, 1.394], [0.07, 1.39], [0.122, 1.4], [0.172, 1.428], [0.158, 1.458], [0.105, 1.471], [0.05, 1.462], [0.007, 1.447]], { w: 0.003 });
    brust([[0.007, 1.386], [0.068, 1.381], [0.124, 1.391], [0.176, 1.417], [0.183, 1.37], [0.176, 1.325], [0.146, 1.292], [0.102, 1.277], [0.055, 1.283], [0.007, 1.302]], { h: 0.012, w: 0.005, n: 3 });
    [[1.274, 1, 0.041], [1.227, 0.96, 0.039], [1.182, 0.9, 0.037], [1.139, 0.8, 0.04]].forEach(([y, u, l], i) => brust([[0.005, y - 0.007], [0.047 * u, y + 0.004], [0.059 * u, y - l * 0.32], [0.05 * u, y - l * 0.84], [0.005, y - l - 0.006]], { h: 0.009, w: 0.003 }, i < 2 ? "rumpf" : "taille"));
    [[[0.066, 1.266], [0.118, 1.29], [0.132, 1.262], [0.114, 1.222], [0.064, 1.217]], [[0.063, 1.208], [0.111, 1.213], [0.119, 1.188], [0.103, 1.155], [0.058, 1.16]], [[0.056, 1.151], [0.1, 1.146], [0.104, 1.124], [0.09, 1.102], [0.047, 1.106]]].forEach((U, i) => brust(U, { h: 0.0085, w: 0.003 }, i ? "taille" : "rumpf"));
    [[1.268, 58], [1.21, 54], [1.156, 54]].forEach(([q, w], i) => rund([[w, q + 0.006], [84, q + 0.03], [108, q + 0.037], [108, q - 0.01], [84, q - 0.018], [w + 1, q - 0.036]], { h: 0.008, w: 0.002 }, i ? "taille" : "rumpf"));
    // Fledermaus-Zeichen auf der Brust
    { const k = 0.09, U = ZEICHEN.map(([x, y]) => [x * k, 1.409 + y * k]); S.put(gl, platte(TB, U, { vorn: true, h: 0.0205, b: 0.0022, r: 0.0015, t: -0.004, n: 2 }), "", "rumpf"); }
    // Ruecken: Schulterblaetter, Lenden, Wirbel
    rund([[112, 1.445], [150, 1.467], [171, 1.455], [171, 1.345], [150, 1.3], [116, 1.335]], { w: 0.003 }); rund([[116, 1.28], [150, 1.29], [170, 1.275], [170, 1.2], [150, 1.165], [118, 1.19]]);
    for (let i = 0; i < 7; i++) { const y = 1.44 - i * 0.045; S.put(ma, platte(TB, [[174, y], [186, y], [187, y - 0.02], [184, y - 0.038], [176, y - 0.038], [173, y - 0.02]], { h: 0.013, b: 0.004 }), "", i < 5 ? "rumpf" : "taille"); }
    // Becken: Schild vorne, Hueften, Gesaess
    S.put(pl, platte(TB, [[-0.056, 1.026], [0.056, 1.026], [0.05, 0.968], [0.02, 0.905], [-0.02, 0.905], [-0.05, 0.968]], { vorn: true, h: 0.012, b: 0.004, w: 0.004 }), "", "huefte");
    rund([[34, 1.03], [92, 1.034], [106, 0.99], [88, 0.94], [58, 0.948], [36, 0.982]], { h: 0.018, t: 0.02 }, "huefte"); rund([[116, 1.03], [168, 1.03], [168, 0.985], [146, 0.935], [118, 0.95]], { h: 0.016, t: 0.02 }, "huefte");
    // Guertel: Band, Taschen mit Deckel und Knopf, Schnalle
    S.put(le, reif(TB, 1.044, 1.096, { h: 0.011, b: 0.003, n: 44 }), "", gRumpf); for (const y of [1.0485, 1.0915]) S.put(br, reif(TB, y - 0.0035, y + 0.0035, { h: 0.0135, b: 0.0015, t: -0.006, n: 44 }), "", gRumpf);
    for (const [w, b] of [[27, 0.04], [48, 0.046], [72, 0.046], [98, 0.05], [130, 0.05], [160, 0.044]]) { const t = (m, geo, y, d) => S.beide(m, setzen(TB, geo, w, y, d), "", "taille"); t(br, mbQuader(b, 0.05, 0.026, 0.005), 1.066, 0.023); t(br, mbQuader(b + 0.003, 0.021, 0.031, 0.004), 1.086, 0.0235); t(gl, mbQuader(0.012, 0.012, 0.006, 0.002), 1.078, 0.04); }
    S.put(br, platte(TB, [[-0.034, 1.103], [0.034, 1.103], [0.044, 1.07], [0.034, 1.037], [-0.034, 1.037], [-0.044, 1.07]], { vorn: true, h: 0.026, b: 0.005, w: 0.003 }), "", "taille"); S.put(gl, platte(TB, [[-0.022, 1.09], [0.022, 1.09], [0.03, 1.07], [0.022, 1.05], [-0.022, 1.05], [-0.03, 1.07]], { vorn: true, h: 0.032, b: 0.002, t: -0.024 }), "", "taille");
    // Hals: Gummi mit Querrippen, darunter die Halsberge, an der der Umhang haengt
    const HA = form([[1.5, 0.114, 0.092, 0.104, 0.02], [1.535, 0.096, 0.085, 0.094, 0.018], [1.57, 0.084, 0.078, 0.086, 0.012], [1.62, 0.075, 0.07, 0.077, 0.005], [1.675, 0.068, 0.062, 0.07, 0.001]], (a, y) => 0.0045 * abs(sin((y - 1.5) * PI / 0.026)) ** 0.7);
    S.put(ma, haut(HA, reihe(1.675, 1.5, 27), 22), "", (x, y) => { const a = sst(1.545, 1.61, y), b = sst(1.61, 1.665, y); return [["rumpf", 1 - a], ["hals", a * (1 - b)], ["kopf", a * b]]; });
    { const HB = form([[1.492, 0.134, 0.097, 0.118, 0.02], [1.52, 0.115, 0.093, 0.108, 0.02], [1.57, 0.097, 0.088, 0.098, 0.017]]); S.put(pl, reif(HB, 1.503, 1.558, { h: 0.007, b: 0.004, n: 40 }), "", "rumpf"); S.put(pl, platte(HB, [[-32, 1.566], [32, 1.566], [24, 1.512], [0, 1.488], [-24, 1.512]], { h: 0.014, b: 0.004, w: 0.002 }), "", "rumpf"); }
    { const sch = (m, geo, z) => S.beide(m, geo.rotateX(-PI / 2 + 0.62).rotateY(-0.42).translate(0.128, 1.523, z), "", "rumpf"); sch(gl, mbDreh([[0.001, 0], [0.021, 0], [0.022, 0.004], [0.018, 0.009], [0.001, 0.0105]], "y", 18), -0.078); }   // Schliessen des Umhangs

    // ---- Arme ----
    const AR = form(ARM, (a, y) => 0.006 * glocke(abs(a), 0, 0.7) * glocke(y, -0.17, 0.05) + 0.005 * glocke(abs(a), PI, 0.8) * glocke(y, -0.14, 0.06)); S.beide(st, haut(AR, [0.055, 0.05, 0.04, 0.025, ...reihe(0, -0.59, 20)], 14), "armR", gArm);
    const arm = (F, an) => (U, o = {}, m = pl) => S.beide(m, platte(F, U, { h: 0.008, b: 0.003, ...o }), an, an);
    // Schulter: drei Lagen wie Dachziegel, drehen halb mit dem Arm
    const SP = form([[0.056, 0.004], [0.052, 0.03, 0.034], [0.041, 0.053, 0.06], [0.02, 0.07, 0.078], [-0.012, 0.078, 0.086], [-0.05, 0.076, 0.083], [-0.1, 0.069, 0.075], [-0.14, 0.064, 0.07]]), schulter = arm(SP, "achselR");
    schulter([[18, -0.068], [46, -0.05], [90, -0.058], [134, -0.05], [162, -0.068], [142, -0.096], [90, -0.118], [38, -0.096]], { h: 0.003, t: 0.012 }); schulter([[6, -0.022], [38, 0.002], [90, -0.006], [142, 0.002], [174, -0.022], [147, -0.052], [90, -0.072], [33, -0.052]], { h: 0.0085, t: 0.012 });
    S.beide(pl, kappe(SP, 0.0555, w => { const c = cos(w - PI / 2); return c > 0 ? 0.012 - 0.036 * c ** 1.6 : 0.012 + 0.03 * -c; }, { h: 0.0145, b: 0.004, t: 0.012, n: 32, m: 6 }), "achselR", "achselR");
    const ober = arm(AR, "armR"); ober([[-40, -0.118], [0, -0.108], [44, -0.12], [42, -0.2], [6, -0.238], [-34, -0.205]], { w: 0.003 }); ober([[58, -0.112], [110, -0.104], [166, -0.114], [160, -0.2], [112, -0.243], [62, -0.21]], { w: 0.003 });
    S.beide(pl, platte(form([[0.06, 0.05, 0.052, 0.056], [0, 0.048, 0.05, 0.057], [-0.06, 0.05, 0.052, 0.055]]), [[140, 0.024], [180, 0.04], [220, 0.024], [218, -0.02], [180, -0.04], [142, -0.02]], { h: 0.011, b: 0.004, w: 0.004 }), "ellR", "ellR");
    // Armschiene: Schale mit Rand, Platten aussen, Querlamellen innen, drei Finnen
    const GA = form([[-0.03, 0.05, 0.053, 0.056], [-0.05, 0.059, 0.061, 0.063], [-0.1, 0.06, 0.062, 0.063], [-0.16, 0.053, 0.055, 0.056], [-0.22, 0.046, 0.049], [-0.25, 0.043, 0.047], [-0.272, 0.048, 0.052]].map(q => [q[0], q[1], q[2], q[3] ?? q[2], 0, 2.35])), unter = arm(GA, "unterarmR");
    S.beide(ma, haut(GA, reihe(-0.03, -0.272, 11), 20), "unterarmR"); S.beide(pl, reif(GA, -0.056, -0.038, { h: 0.0055, b: 0.0035, t: 0.006, n: 24 }), "unterarmR"); S.beide(pl, reif(GA, -0.27, -0.254, { h: 0.0045, b: 0.003, t: 0.004, n: 24 }), "unterarmR");
    unter([[40, -0.064], [90, -0.058], [104, -0.066], [104, -0.236], [82, -0.248], [48, -0.238]], { w: 0.003 }); unter([[142, -0.066], [180, -0.06], [206, -0.07], [202, -0.232], [178, -0.246], [146, -0.236]], { w: 0.002 }); for (let i = 0; i < 4; i++) unter([[-58, -0.07 - i * 0.045], [-14, -0.062 - i * 0.045], [28, -0.07 - i * 0.045], [28, -0.106 - i * 0.045], [-14, -0.1 - i * 0.045], [-58, -0.106 - i * 0.045]], { h: 0.006 });
    for (const y of [-0.078, -0.132, -0.186]) S.beide(pl, klinge(GA, [[-0.004, -0.024], [0.016, -0.02], [0.034, -0.004], [0.05, 0.02], [0.06, 0.05], [0.04, 0.034], [0.02, 0.024], [-0.004, 0.022]], 123, y), "unterarmR");
    hand(S, ma, 0.002); const HR = form([[0.03, 0.024, 0.031], [-0.03, 0.023, 0.037], [-0.06, 0.021, 0.0435], [-0.1, 0.018, 0.045]].map(([y, b, t]) => [y, b, t, t, 0, 2.6])); S.beide(pl, platte(HR, [[52, -0.02], [90, -0.012], [128, -0.02], [122, -0.07], [90, -0.082], [58, -0.07]], { h: 0.005, b: 0.002 }), "handR", "handR");

    // ---- Beine ----
    const BE = form(BEIN, (a, y) => 0.006 * glocke(a, 0.45, 0.5) * glocke(y, -0.2, 0.09) + 0.007 * glocke(a, -0.7, 0.45) * glocke(y, -0.37, 0.04)); S.beide(st, haut(BE, [0.07, 0.064, 0.052, 0.035, ...reihe(0.015, -0.6, 21)], 16), "beinR", gBein);
    const schenkel = arm(BE, "beinR"); schenkel([[-32, -0.122], [8, -0.1], [47, -0.124], [44, -0.2], [8, -0.228], [-28, -0.206]], { h: 0.01, w: 0.004 }); schenkel([[-28, -0.216], [8, -0.238], [44, -0.21], [38, -0.3], [18, -0.348], [-12, -0.348], [-27, -0.296]], { h: 0.01, w: 0.004 }); schenkel([[58, -0.092], [98, -0.078], [124, -0.104], [118, -0.25], [90, -0.31], [58, -0.278]], { w: 0.003 }); schenkel([[146, -0.13], [180, -0.12], [208, -0.134], [204, -0.26], [178, -0.306], [150, -0.262]], { h: 0.007 });
    // Knie: Kappe mit zweiter Lage, bleibt beim Beugen vorne
    const KN = form([[0.09, 0.06, 0.068, 0.06], [0, 0.058, 0.068, 0.058], [-0.07, 0.056, 0.063, 0.06]]), knie = arm(KN, "kehleR"); knie([[-54, 0.02], [-30, 0.062], [0, 0.074], [30, 0.062], [54, 0.02], [46, -0.034], [0, -0.062], [-46, -0.034]], { h: 0.013, b: 0.004, w: 0.006 }); knie([[-26, 0.03], [0, 0.046], [26, 0.03], [22, -0.018], [0, -0.034], [-22, -0.018]], { h: 0.023, b: 0.004, w: 0.004, t: -0.012 });
    // Stiefel: Schaft mit Rand, Schienbein aus zwei Haelften mit Grat, Seiten, Wade, Riemen; Fuss mit Kappe und Sohle
    const SF = form([[-0.07, 0.064, 0.064, 0.076], [-0.12, 0.066, 0.064, 0.083], [-0.19, 0.064, 0.061, 0.083], [-0.28, 0.054, 0.055, 0.065], [-0.36, 0.045, 0.051, 0.053], [-0.41, 0.043, 0.053, 0.053], [-0.45, 0.044, 0.058, 0.057]].map(q => [...q, 0, 2.2])), schaft = arm(SF, "knieR");
    S.beide(ma, haut(SF, reihe(-0.07, -0.45, 12), 18), "knieR", (x, y) => { const k = sst(-0.39, -0.45, y); return [["knieR", 1 - k], ["fussR", k]]; }); S.beide(pl, reif(SF, -0.09, -0.068, { h: 0.007, b: 0.004, t: 0.012, n: 26 }), "knieR");
    for (const s of [-1, 1]) schaft([[s * 2, -0.098], [s * 34, -0.108], [s * 46, -0.18], [s * 38, -0.29], [s * 22, -0.352], [s * 2, -0.372]], { h: 0.01, b: 0.004, w: 0.003 }); schaft([[58, -0.11], [96, -0.104], [112, -0.13], [106, -0.26], [84, -0.33], [58, -0.29]]); schaft([[-58, -0.11], [-96, -0.104], [-112, -0.13], [-106, -0.26], [-84, -0.33], [-58, -0.29]]); schaft([[134, -0.112], [180, -0.1], [226, -0.112], [222, -0.2], [180, -0.25], [138, -0.2]], { h: 0.007 });
    for (const y of [-0.385, -0.412]) S.beide(le, reif(SF, y - 0.008, y + 0.008, { h: 0.005, t: 0.004, n: 18 }), "knieR", (x, q) => { const k = sst(-0.39, -0.45, q); return [["knieR", 1 - k], ["fussR", k]]; });
    const gFuss = (x, y, z) => { const k = sst(-0.105, -0.145, z); return [["fussR", 1 - k], ["zehR", k]]; }, OB = [[0.082, -0.045, 0.002, 0.002], [0.076, -0.045, 0.034, 0.024], [0.055, -0.028, 0.056, 0.039], [0.02, -0.016, 0.07, 0.045], [-0.02, -0.02, 0.066, 0.046], [-0.055, -0.033, 0.053, 0.048], [-0.09, -0.045, 0.041, 0.052], [-0.125, -0.053, 0.033, 0.054], [-0.165, -0.059, 0.027, 0.051], [-0.2, -0.064, 0.022, 0.04], [-0.22, -0.067, 0.016, 0.025], [-0.226, -0.069, 0.002, 0.002]];
    S.beide(ma, laengs(OB, 18, 14), "fussR", gFuss); S.beide(ma, laengs(OB.map(([z, , , b]) => [z < -0.2 ? z - 0.004 : z > 0.06 ? z + 0.004 : z, -0.0885, b < 0.003 ? 0.001 : 0.0095, b < 0.003 ? 0.002 : b + 0.005, 5]), 18, 10), "fussR", gFuss);
    const FF = laengsForm(OB), rist = (U, o, an) => S.beide(pl, platte(FF, U, { h: 0.006, b: 0.003, ...o }), "fussR", an); rist([[-70, -0.152], [0, -0.146], [70, -0.152], [62, -0.196], [0, -0.213], [-62, -0.196]], { w: 0.002 }, "zehR"); for (const [z, w] of [[-0.028, 58], [-0.062, 62], [-0.096, 66]]) rist([[-w, z], [0, z + 0.012], [w, z], [w, z - 0.026], [0, z - 0.017], [-w, z - 0.026]], { h: 0.007 }, "fussR");
  }

  Object.assign(BM2, { mat, einmal, relief, laengs, laengsForm, schlauch, setzen, klinge, hand, ruestung, ZEICHEN, RUMPF, ARM, BEIN, gRumpf, gArm, gBein });
}

// ---------- Kopf ----------
// Das Gesicht ist ein Abstandsfeld aus runden Grundkoerpern (Hirnschaedel, Kiefer, Jochbein, Nase, Lippen ...), weich verschmolzen bzw. abgezogen; Strahlen von der Kopfmitte finden die Oberflaeche.
// Masse hier in Millimetern: x zur Seite, y ab der Kinnunterkante, f nach vorne ab dem Ohr. Bruce und Batman haben dasselbe Gesicht. BM2.kp rechnet in Meter am Gelenk "kopf" um.
{
  const { sin, cos, PI, abs, hypot, max, min, atan2, sqrt } = Math, G = PI / 180, { einmal, naht, schlauch } = BM2;
  const kp = (x, y, f) => [x / 1000, y / 1000 - 0.055, -0.005 - f / 1000];
  // Ellipsoid, Kegelstumpf mit runden Enden, weiches Vereinigen und Abziehen (k = Breite der Kehle)
  const el = (x, y, f, a, b, c, p, q, r) => { x = (x - a) / p; y = (y - b) / q; f = (f - c) / r; const k = hypot(x, y, f), l = hypot(x / p, y / q, f / r); return l ? k * (k - 1) / l : -min(p, q, r); };
  const kg = (x, y, f, a, b, c, r, d, e, g, s) => { const u = d - a, v = e - b, w = g - c, t = max(0, min(1, ((x - a) * u + (y - b) * v + (f - c) * w) / (u * u + v * v + w * w))); return hypot(x - a - u * t, y - b - v * t, f - c - w * t) - r - (s - r) * t; };
  const zu = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; }, ab = (a, b, k) => -zu(-a, b, k);

  const AUGE = [32, 116.5, 72.5, 12];   // Mitte und Halbmesser des Augapfels
  function gesicht(x, y, f) { x = abs(x);
    let d = el(x, y, f, 0, 150, -4, 73.5, 85, 97);                                                                  // Hirnschaedel
    d = zu(d, el(x, y, f, 0, 96, 18, 64, 46, 73), 14); d = zu(d, el(x, y, f, 0, 50, 24, 52, 40, 64), 14);            // Mittelgesicht, Mundpartie
    d = zu(d, kg(x, y, f, 56, 92, 14, 8, 50, 50, 8, 11.5), 14);                                                        // Kaumuskel
    d = zu(d, kg(x, y, f, 50, 46, 8, 11.5, 18, 17, 74, 12.5), 12); d = zu(d, kg(x, y, f, 0, 15.5, 81.5, 13.5, 11, 16.5, 80, 13), 6);   // Unterkiefer, kantiges Kinn
    d = zu(d, kg(x, y, f, 40, 98, 66, 7, 61, 103, 26, 6), 18); d = zu(d, el(x, y, f, 40, 76, 52, 17, 20, 24), 16); d = zu(d, el(x, y, f, 27, 62, 63, 17, 20, 18), 14);   // Jochbein, Wange
    d = ab(d, el(x, y, f, 31, 118, 101, 20, 12, 17), 9); d = zu(d, kg(x, y, f, 7, 136, 88.5, 7, 43, 141, 75, 6.5), 9);  // Augenhoehle, Brauenbogen
    d = zu(d, el(x, y, f, AUGE[0], AUGE[1], AUGE[2], 13.7, 13.7, 13.7), 3);                                          // Lider liegen auf dem Augapfel
    d = zu(d, kg(x, y, f, 0, 125, 86, 5.4, 0, 87, 105.5, 6.8), 9); d = zu(d, el(x, y, f, 0, 82, 107.5, 8.4, 7.4, 8.8), 6); d = zu(d, el(x, y, f, 11, 78.6, 96.5, 6.6, 6.4, 9), 6);   // Nase: Ruecken, Spitze, Fluegel
    d = ab(d, el(x, y, f, 6.4, 71, 101, 3, 2.6, 4.6), 2);                                                             // Nasenloecher
    d = zu(d, el(x, y, f, 0, 60, 76, 26, 13, 18.6), 8); d = ab(d, kg(x, y, f, 0, 69, 99.5, 1.4, 0, 60, 99.8, 2), 3);    // Partie ueber der Oberlippe mit Rinne
    d = zu(d, kg(x, y, f, 3, 54.2, 91.8, 2.8, 22, 53.2, 81.5, 1.5), 3); d = zu(d, kg(x, y, f, 0, 46.4, 91, 4, 18, 50, 82.3, 1.9), 3);   // Lippen
    d = ab(d, kg(x, y, f, 0, 50.4, 97, 1.1, 25.5, 53.2, 82.4, 1), 1.8); d = ab(d, el(x, y, f, 0, 34, 100, 15, 5, 6), 6);  // Mundspalte, Kerbe unter der Unterlippe
    return d; }

  // Oberflaeche in Richtung (Azimut a, Hoehenwinkel e) von der Kopfmitte aus, von aussen gesucht (die aeusserste Flaeche gilt); Normale aus dem Feld
  const MITTE = [0, 108, 0];
  const strahl = (F, a, e, r1 = 150) => { const x = sin(a) * cos(e), y = sin(e), f = cos(a) * cos(e); let r = r1; for (let i = 0; i < 40; i++) { const d = F(x * r, MITTE[1] + y * r, f * r); if (d < 0.04) break; r -= max(0.04, d * 0.92); } return [x * r, MITTE[1] + y * r, f * r]; };
  const feldNormale = (F, [x, y, f], e = 0.35) => { const a = F(x + e, y, f) - F(x - e, y, f), b = F(x, y + e, f) - F(x, y - e, f), c = F(x, y, f + e) - F(x, y, f - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
  // Gitter rund um den Kopf: vorne und zwischen Kinn und Brauen dicht, sonst grob. uv = fn(x, y, f)
  const winkel = (vorn, weit, fein, grob, nase = fein) => { const L = []; for (let a = 0; a < vorn; a += a < 17 ? nase : fein) L.push(a); const n = Math.ceil((weit - vorn) / grob); for (let i = 0; i <= n; i++) L.push(vorn + (weit - vorn) * i / n); return [...L.slice(1).reverse().map(a => -a), ...L]; };
  function kopfNetz(F, uv, { A = winkel(58, 180, 2.8, 13, 1.55), E = [-89, -76, -65, ...mbLin(-56, -26, 13), ...mbLin(-24.6, -8, 17), ...mbLin(-6, 24, 13), 32, 42, 53, 65, 77, 89.5], teil = null } = {}) { const n = A.length, P = [], N = [], U = [], I = [];
    for (const e of E) for (const a of A) { const p = strahl(F, a * G, e * G), q = feldNormale(F, p), m = kp(...p), u = uv(...p); P.push(...m); N.push(q[0], q[1], -q[2]); U.push(u[0], u[1]); }
    for (let i = 0; i < E.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return teil ? schneiden(g, teil).geo : g; }

  // ---- Schneiden: Dreiecke, wo weg(x, y, z) > 0 ist, fallen weg, an der Grenze wird sauber getrennt. Rueckgabe: Netz und Schnittkanten ----
  function schneiden(g, weg) { const P = [...g.attributes.position.array], N = [...g.attributes.normal.array], U = [...g.attributes.uv.array], X = g.index.array, I = [], K = [], neu = new Map(), n = P.length / 3, S = Array.from({ length: n }, (_, i) => weg(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]));
    const teil = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; if (neu.has(k)) return neu.get(k); const t = S[a] / (S[a] - S[b]), i = P.length / 3; for (let c = 0; c < 3; c++) { P.push(P[a * 3 + c] + (P[b * 3 + c] - P[a * 3 + c]) * t); N.push(N[a * 3 + c] + (N[b * 3 + c] - N[a * 3 + c]) * t); } for (let c = 0; c < 2; c++) U.push(U[a * 2 + c] + (U[b * 2 + c] - U[a * 2 + c]) * t); neu.set(k, i); return i; };
    for (let i = 0; i < X.length; i += 3) { const T = [X[i], X[i + 1], X[i + 2]], L = []; let ein = -1, aus = -1; for (let j = 0; j < 3; j++) { const a = T[j], b = T[(j + 1) % 3]; if (S[a] <= 0) L.push(a); if (S[a] <= 0 !== S[b] <= 0) { const m = teil(a, b); L.push(m); if (S[a] <= 0) aus = m; else ein = m; } } for (let j = 1; j < L.length - 1; j++) I.push(L[0], L[j], L[j + 1]); if (aus >= 0 && ein >= 0) K.push([aus, ein]); }
    const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); o.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); o.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); o.setIndex(I); return { geo: o, kanten: K }; }
  // Dicke an den Schnittkanten: Streifen von der Kante um tief nach innen (gegen die Normale), dazu quer versetzt um nach
  function rand({ geo, kanten }, tief) { const p = geo.attributes.position, q = geo.attributes.normal, P = [], I = [], M = new Map(), u = []; const ecke = i => { if (!M.has(i)) { M.set(i, P.length / 3); const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = hypot(q.getX(i), q.getY(i), q.getZ(i)) || 1; P.push(x, y, z, x - q.getX(i) / l * tief, y - q.getY(i) / l * tief, z - q.getZ(i) / l * tief); u.push(0, 0, 0, 1); } return M.get(i); };
    for (const [a, b] of kanten) { const i = ecke(a), j = ecke(b); I.push(i, i + 1, j, j, i + 1, j + 1); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }

  // ---- Augen: Lidspalte als Mandel in der Ansicht von vorne; > 0 innerhalb. eng = Oberlid tiefer (Batman blickt schmal) ----
  const spalte = (eng = 0) => { const oben = mbKurve([[17.5, 114.6], [22, 118.2], [29, 120.7 - eng], [36, 120.6 - eng], [42, 118.6 - eng * 0.5], [46.8, 116.4]]), unten = mbKurve([[17.5, 114.4], [23, 112.7], [30, 111.3], [37, 111.5], [42.5, 113.3], [46.8, 116.2]]);
    return (x, y, z) => { const a = abs(x) * 1000, h = (y + 0.055) * 1000; if (a < 17.5 || a > 46.8 || z > -0.04) return -1; return min(oben(a) - h, h - unten(a)) * 0.001; }; };

  // ---- Bild fuer die Haut (von vorne aufgelegt, 6 Punkte je mm) ----
  const BB = 170, BH = 255, hautUV = (x, y, f = 50) => [0.5 + (f < 0 ? (x < 0 ? -1 : 1) * max(abs(x), min(80, 74 - f * 0.4)) : x) / BB, (y + 15) / BH];   // hinter dem Ohr nur Haut
  function hautBild(art) { return einmal("haut:" + art, () => { const r = rng(4711), t = canvasTex(1024, 1536, (c, W, H) => { const q = W / BB, X = x => W / 2 + x * q, Y = y => H - (y + 15) / BH * H, bat = art === "bat";
    c.fillStyle = "#d7ab8d"; c.fillRect(0, 0, W, H);
    const fleck = (farbe, s, x, y, rx, ry) => { c.save(); c.translate(X(x), Y(y)); c.scale(rx * q, ry * q); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${farbe},${s})`); g.addColorStop(0.5, `rgba(${farbe},${s * 0.55})`); g.addColorStop(1, `rgba(${farbe},0)`); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); };
    for (const s of [-1, 1]) { fleck("196,92,70", 0.15, s * 42, 86, 26, 20); fleck("120,64,48", 0.22, s * 30, 124, 22, 12); fleck("128,78,84", 0.18, s * 31, 107, 17, 6); fleck("190,120,88", 0.3, s * 62, 118, 16, 40); } fleck("204,96,74", 0.16, 0, 82, 17, 13); fleck("232,190,150", 0.25, 0, 162, 46, 22);
    // Bartschatten: weicher Ton und viele kurze Stoppeln an Kiefer, Kinn und Oberlippe
    for (const [x, y, a, b] of [[0, 18, 34, 24], [-34, 32, 30, 26], [34, 32, 30, 26], [-54, 48, 18, 30], [54, 48, 18, 30]]) fleck("84,68,66", 0.17, x, y, a, b); fleck("84,66,62", 0.17, 0, 62, 25, 8);
    for (let i = 0; i < 7000; i++) { const x = (r() - 0.5) * 128, y = -8 + r() * 76, w = abs(x), im = y < 66 && (w < 27 && y > 56.5 ? y < 67 : w < 25 && y > 40 ? 0 : y < 30 + w * 0.55); if (!im) continue; c.strokeStyle = `rgba(60,44,38,${0.08 + r() * 0.15})`; c.lineWidth = 1 + r() * 0.8; c.beginPath(); c.moveTo(X(x), Y(y)); c.lineTo(X(x) + (r() - 0.5) * 3, Y(y) + 2 + r() * 4); c.stroke(); }
    // Lippen und Mundspalte
    const linie = L => { c.beginPath(); L.forEach((p, i) => p.length === 2 ? c[i ? "lineTo" : "moveTo"](X(p[0]), Y(p[1])) : c.bezierCurveTo(X(p[0]), Y(p[1]), X(p[2]), Y(p[3]), X(p[4]), Y(p[5]))); };
    c.filter = "blur(2px)"; c.fillStyle = "rgba(170,98,84,.66)"; linie([[-25.4, 53.4], [-17, 55, -9, 57.2, -4, 57.3], [-2, 56.5, 2, 56.5, 4, 57.3], [9, 57.2, 17, 55, 25.4, 53.4], [16, 44.6, 7, 41.6, 0, 41.6], [-7, 41.6, -16, 44.6, -25.4, 53.4]]); c.fill(); c.filter = "none"; fleck("240,190,176", 0.3, 0, 45, 11, 3);
    c.filter = "blur(1px)"; c.strokeStyle = "rgba(70,24,22,.85)"; c.lineWidth = 4; linie([[-26.4, 53.7], [-14, 52, -6, 49.6, 0, 50.5], [6, 49.6, 14, 52, 26.4, 53.7]]); c.stroke(); c.filter = "none"; for (const s of [-1, 1]) { fleck("90,40,34", 0.45, s * 27.4, 53.6, 4, 3); fleck("52,18,14", 0.85, s * 6.8, 71.2, 4, 2.6); }
    // Lidfalte und Wimpernrand, Brauen aus einzelnen Haaren
    for (const s of [-1, 1]) { c.filter = "blur(1.2px)"; c.strokeStyle = "rgba(92,48,38,.7)"; c.lineWidth = 4; linie([[s * 18.5, 118.5], [s * 25, 126.2, s * 38, 126.4, s * 48, 118.6]]); c.stroke(); c.strokeStyle = "rgba(34,18,14,.9)"; c.lineWidth = 7; linie([[s * 17.4, 114.8], [s * 25, 124.2, s * 38, 123.6, s * 47.4, 116.2]]); c.stroke(); c.strokeStyle = "rgba(120,60,52,.6)"; c.lineWidth = 4; linie([[s * 17.6, 114.2], [s * 27, 110, s * 38, 109.8, s * 47, 115.8]]); c.stroke(); c.filter = "none";
      for (let i = 0; i < 330; i++) { const u = r(), x = 10 + u * 41, m = 135 + 5 * sin(min(1, u / 0.7) * PI / 2) - (u > 0.7 ? (u - 0.7) * 19 : 0), b = 2.9 * (1 - 0.72 * u ** 1.6) * min(1, 0.45 + u * 5), y = m + (r() - 0.5) * 2 * b, w = (1.15 - u * 1.25) + (r() - 0.5) * 0.35, l = 5 + r() * 4; c.strokeStyle = `rgba(${38 + r() * 18},${25 + r() * 12},${18 + r() * 9},${0.42 + r() * 0.36})`; c.lineWidth = 1.6 + r() * 1.3; c.beginPath(); c.moveTo(X(s * x), Y(y)); c.quadraticCurveTo(X(s * (x + cos(w) * l * 0.5)), Y(y + sin(w) * l * 0.62), X(s * (x + cos(w) * l)), Y(y + sin(w) * l * 0.8)); c.stroke(); } }
    c.filter = "blur(7px)"; c.lineWidth = 9; c.strokeStyle = "rgba(120,66,50,.16)"; for (const s of [-1, 1]) { linie([[s * 18, 77], [s * 25, 70, s * 29.5, 62, s * 31, 53]]); c.stroke(); } c.lineWidth = 5; c.strokeStyle = "rgba(120,70,54,.1)"; for (const y of [158, 167]) { linie([[-30, y], [-12, y + 4, 12, y + 4, 30, y]]); c.stroke(); } c.filter = "none";
    // Batman: schwarze Schminke um die Augen
    if (bat) for (const s of [-1, 1]) { c.filter = "blur(6px)"; c.fillStyle = "rgba(10,9,10,.96)"; c.beginPath(); c.ellipse(X(s * 32), Y(118), 27 * q, 19 * q, 0, 0, 7); c.fill(); c.filter = "none"; }
    for (let i = 0; i < 12000; i++) { const v = r() < 0.5; c.fillStyle = v ? "rgba(120,70,50,.05)" : "rgba(255,225,200,.05)"; c.fillRect(r() * W, r() * H, 1 + r() * 2.5, 1 + r() * 2.5); } }); t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; }); }
  const augenBild = () => einmal("auge", () => canvasTex(256, 256, (c, w) => { const r = rng(99), m = w / 2, q = m / 12, g = c.createRadialGradient(m, m, 0, m, m, m); g.addColorStop(0, "#f1ece6"); g.addColorStop(0.62, "#e9e1da"); g.addColorStop(1, "#c79a90"); c.fillStyle = g; c.fillRect(0, 0, w, w);
    const i = c.createRadialGradient(m, m, 1.6 * q, m, m, 6 * q); i.addColorStop(0, "#5d6f7c"); i.addColorStop(0.7, "#466074"); i.addColorStop(0.93, "#1d2a35"); i.addColorStop(1, "rgba(29,42,53,0)"); c.fillStyle = i; c.beginPath(); c.arc(m, m, 6.2 * q, 0, 7); c.fill();
    for (let k = 0; k < 110; k++) { const a = r() * 6.283, l = 2.4 + r() * 1.2; c.strokeStyle = `rgba(${150 + r() * 70},${170 + r() * 50},${180 + r() * 40},${0.1 + r() * 0.22})`; c.lineWidth = 1; c.beginPath(); c.moveTo(m + cos(a) * l * q, m + sin(a) * l * q); c.lineTo(m + cos(a) * 5.4 * q, m + sin(a) * 5.4 * q); c.stroke(); }
    c.fillStyle = "#08080a"; c.beginPath(); c.arc(m, m, 2.4 * q, 0, 7); c.fill(); }));
  const hautMat = art => einmal("m:haut:" + art, () => { const t = hautBild(art); return mbMat(0xffffff, { map: t, roughness: 0.58, emissive: 0xff8a66, emissiveMap: t, emissiveIntensity: 0.05 }, 0.22); });
  const lidMat = art => art === "bat" ? BM2.mat("matt") : einmal("m:lid", () => { const m = mbMat(0x7a4a3c, { roughness: 0.7 }); m.userData.ohneSchatten = true; return m; }), augMat = () => einmal("m:auge", () => { const m = mbMat(0xffffff, { map: augenBild(), roughness: 0.06 }, 0.55); m.userData.ohneSchatten = true; return m; });

  // Augapfel (vordere Haelfte), Bild von vorne aufgelegt
  function augapfel() { const g = new THREE.SphereGeometry(AUGE[3] / 1000, 16, 7, 0, PI * 2, 0, PI * 0.42).rotateX(-PI / 2), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, 0.5 + P.getX(i) / 0.024, 0.5 + P.getY(i) / 0.024); return g; }
  // Lid fuer den Lidschlag: Schale zwischen Augapfel und Haut, in der Grundstellung zu; offen dreht es sich nach oben unter die Haut
  const lidschale = () => mbGitter(6, 10, (i, j) => { const e = lerp(42, -34, i / 6) * G, a = lerp(-66, 66, j / 10) * G, r = 0.01295; return [r * sin(a) * cos(e), r * sin(e), -r * cos(a) * cos(e), 0.86, 0.72]; });
  // Ohr: Rueckseite, eingerollter Rand, Gegenleiste, Muschel und Laeppchen; hinten steht es weiter ab als vorne
  function ohr() { const um = [[-2, -30], [4, -28], [8, -20], [12, -8], [16, 5], [17, 17], [13, 27], [4, 31], [-6, 29], [-11, 21], [-12, 11], [-10, 1], [-9, -10], [-9, -20], [-7, -27]], K = new THREE.CatmullRomCurve3(um.map(([a, b]) => new THREE.Vector3(a, b, 0)), true), n = 24, q = new THREE.Vector3();
    const R = [[0.5, -9], [0.8, -5], [0.97, -1.5], [1.03, 1.5], [1, 4], [0.92, 4.6], [0.84, 3.2], [0.77, 1], [0.68, 2], [0.6, 3.4], [0.5, 2.4], [0.4, -2.5], [0.2, -5], [0, -5]];
    return naht(mbGitter(R.length - 1, n, (i, j) => { K.getPointAt((j % n) / n, q); const [s, h] = R[i], a = q.x * s - 3 * (1 - s), b = q.y * s - 5 * (1 - s), lap = q.y < -16 && i > 4 ? 0.35 : 1; return [...kp(69 + h * lap + (a + 11) * 0.45, 100 + b, -a * 0.92 - 6), 0.95, 0.6]; }), n); }

  // ---- Bruce: Haar mit Scheitel links (-x) ----
  // Eine duenne Schale mit Straehnen liegt auf dem Kopf, darueber einzelne Straehnen, die einer Fliessrichtung folgen: vom Scheitel ueber den Kopf nach rechts hinten, links kurz nach unten, vorne mit Stand
  const ANSATZ_V = mbKurve([[0, 190], [15, 191.5], [28, 195], [40, 191], [52, 178], [62, 164]]), ANSATZ_S = mbSanft([[-115, 38], [-70, 43], [-45, 56], [-32, 80], [-26, 106], [-19, 127], [-8, 134], [4, 131], [10, 119], [14, 101], [20, 97], [27, 103], [34, 130], [42, 157], [49, 168]]);
  const ansatz = (x, y, f) => { const a = abs(x), l = f > 49 ? ANSATZ_V(min(62, a)) : ANSATZ_S(f); return l + 1.6 * sin(x * 1.9 + f * 1.3) + 1.1 * sin(x * 4.1 - f * 2.7) - y; };   // > 0: unter dem Haaransatz, dort ist Haut
  const haarMat = () => einmal("m:haar", () => { const r = rng(31), t = canvasTex(128, 256, (c, w, h) => { c.fillStyle = "#6e6a66"; c.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { const v = 40 + r() * 190; c.strokeStyle = `rgba(${v},${v * 0.96},${v * 0.9},.38)`; c.lineWidth = 0.7 + r() * 1.6; const x = r() * w; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + (r() - 0.5) * 9, h * 0.3, x + (r() - 0.5) * 9, h * 0.7, x + (r() - 0.5) * 5, h); c.stroke(); } });
    return mbMat(0x33241b, { map: t, bumpMap: t, bumpScale: 1.1, roughness: 0.56, side: THREE.DoubleSide }, 0.2); });
  function straehne(P, fluss, lang, hoch, breit, n = 7, q = 3) { let p = P.slice(); const L = [];
    for (let i = 0; i <= n; i++) { for (let k = 0; k < 2; k++) { const d = gesicht(...p), m = feldNormale(gesicht, p, 1.5); p = p.map((v, c) => v - m[c] * d); } const m = feldNormale(gesicht, p, 3), D = fluss(p, i / n), s = D[0] * m[0] + D[1] * m[1] + D[2] * m[2], T = D.map((v, c) => v - m[c] * s), l = hypot(...T) || 1; T.forEach((v, c) => { T[c] = v / l; });
      const Q = [m[1] * T[2] - m[2] * T[1], m[2] * T[0] - m[0] * T[2], m[0] * T[1] - m[1] * T[0]]; L.push([p, m, Q, hoch(i / n)]); p = p.map((v, c) => v + T[c] * lang / n); }
    return mbGitter(n, q, (i, j) => { const [o, m, Q, h] = L[i], t = i / n, u = j / q * 2 - 1, b = breit * 0.5 * min(1, 0.55 + t * 3) * (1 - 0.9 * t ** 3.2), w = h + breit * 0.24 * (1 - u * u) - (1 - abs(u) < 0.01 ? 1.2 : 0); return [...kp(o[0] + Q[0] * b * u + m[0] * w, o[1] + Q[1] * b * u + m[1] * w, o[2] + Q[2] * b * u + m[2] * w), j / q * 0.22 + (o[0] * 0.013) % 1, t * lang / 90]; }); }
  function haare(S) { const m = haarMat(), r = rng(2207), an = (g) => S.put(m, g, "kopf", "kopf"), z = (a, b) => a + r() * (b - a);
    const dick = (x, y, f) => 2 + 5.5 * sst(120, 215, y) - 1.6 * (1 - sst(-6, 7, -ansatz(x, y, f))), F = (x, y, f) => gesicht(x, y, f) - dick(x, y, f) - 0.5 * sin(x * 0.9 + f * 0.35) * sst(150, 190, y);
    const schale = kopfNetz(F, (x, y, f) => [atan2(x, f) * 1.6, y / 90], { A: mbLin(-180, 180, 72), E: [...mbLin(-48, 24, 24), ...mbLin(29, 80, 9), 89.5] }); an(schneiden(schale, (x, y, zz) => ansatz(x * 1000, (y + 0.055) * 1000, -(zz + 0.005) * 1000) / 1000).geo);
    const seite = x => sst(8, 62, x), nachRechts = (p, t) => [1, -0.12 - 1.5 * seite(p[0]), -0.34 - 0.35 * t], nachLinks = (p, t) => [-0.62, -0.75, -0.42 - 0.3 * t], stand = (p, t) => t < 0.3 ? [0.3, 1, -0.55] : [0.95, -0.05 - 1.3 * seite(p[0]), -0.62], kurz = p => [p[0] * 0.004, -0.8, -0.62];
    // vom Scheitel ueber den Kopf (hinten nach vorne, die vorderen liegen oben), dann der Stand ueber der Stirn
    for (let k = 0; k < 44; k++) { const s = k / 43, f = lerp(-62, 66, s) + z(-3, 3), h = lerp(7, 13, s) + z(-1.5, 2.5); an(straehne([-28 + z(-3, 2), 220, f], nachRechts, lerp(118, 104, s) + z(-10, 10), t => 5 + h * sin(min(1, t * 1.5) * PI * 0.72) * (1 - 0.8 * t * t), z(12, 17))); }
    for (let k = 0; k < 26; k++) { const s = k / 25, x = lerp(48, -26, s) + z(-2, 2); an(straehne([x, ANSATZ_V(abs(x)) + z(-1, 3), 80], stand, lerp(74, 104, s) + z(-8, 8), t => 1 + (16 + z(0, 4)) * sin(min(1, 0.08 + t * 1.35) * PI * 0.62) * (1 - 0.86 * t * t), z(10, 14))); }
    for (let k = 0; k < 30; k++) { const s = k / 29, f = lerp(-58, 66, s) + z(-3, 3); an(straehne([-32 + z(-2, 2), 218, f], nachLinks, z(44, 58), t => 3.4 + 5 * sin(min(1, 0.1 + t * 1.3) * PI * 0.7) * (1 - t * 0.75), z(11, 15), 6)); }
    // Seiten und Hinterkopf kurz
    for (let k = 0; k < 150; k++) { const a = z(-180, 180), e = z(-24, 34), p = strahl(gesicht, a * G, e * G); if (ansatz(...p) > -11 || (p[2] > 30 && p[1] > 175) || (p[2] > -30 && p[1] < 152)) continue; an(straehne(p, kurz, z(24, 34), t => 2 + 3.4 * sin(min(1, 0.15 + t) * PI * 0.75), z(9, 13), 3, 2)); }
  }

  // ---- Batman: Maske mit Ohren ----
  // Die Maske folgt dem Gesicht mit Abstand; scharfer Brauenwulst, Nasenkeil, Wangenkante. Ausgeschnitten: Augen und Mundpartie bis unter das Kinn, mit dicker Kante
  function maskeFeld(x, y, f) { x = abs(x); let d = gesicht(x, y, f) - 5; d = zu(d, el(x, y, f, 0, 150, -4, 79, 91, 102), 6); d = zu(d, max(kg(x, y, f, 0, 86, -34, 64, 0, -6, -22, 70), -14 - y), 16);   // Nacken: die Maske reicht hinten bis zur Halsberge
    d = zu(d, kg(x, y, f, 3, 128, 103, 5.5, 52, 151, 77, 7), 5); d = zu(d, kg(x, y, f, 0, 130, 101, 6, 0, 85, 120, 6.4), 7); d = zu(d, el(x, y, f, 0, 86, 104, 18, 15, 15), 7);
    d = zu(d, kg(x, y, f, 19, 94, 97, 4.5, 47, 56, 68, 5.5), 8); return zu(d, kg(x, y, f, 60, 150, 48, 5, 54, 204, 8, 11), 16); }
  const MUND = mbSanft([[-40, 36], [2, 38], [18, 40.5], [34, 39.5], [50, 35], [60, 29], [67, 20], [71.5, 10], [73.5, 1], [75, -4]]), AUGE_O = mbSanft([[13, 116], [17, 119], [34, 124.5], [50, 130.5], [54, 128]]), AUGE_U = mbSanft([[13, 115.8], [18, 111], [28, 107.4], [42, 109], [50, 116], [54, 127.6]]);
  const offenMund = (x, y, f) => f > 18 ? min(MUND(max(-40, min(75, y))) - abs(x), 75 - y) : -9, offenAuge = (x, y, f) => { const a = abs(x); return f < 40 || a < 13 || a > 54 ? -9 : min(AUGE_O(a) - y, y - AUGE_U(a)); };
  const alsMm = fn => (x, y, z) => fn(x * 1000, (y + 0.055) * 1000, -(z + 0.005) * 1000) / 1000;
  function fledermausohr() { const n = 9, m = 16; return naht(mbGitter(n, m, (i, j) => { const t = i / n, w = j / m * 2 * PI, c = cos(w), s = sin(w), d = 1 - t, bx = 15 * d ** 0.85 + 0.5, bf = 21 * d ** 0.95 + 0.5, hohl = s > 0 ? 1 - 0.72 * Math.exp(-((c / 0.5) ** 2)) * sst(0, 0.2, t) * sst(1, 0.75, t) : 1; return [...kp(51 + 5 * t - 7 * t * t + bx * c, 194 + 82 * t, 8 - 5 * t + bf * s * hohl), w * 0.02, t * 0.09]; }, true), m); }
  function kopfBat(S) { const h = hautMat("bat"), ms = einmal("m:maske", () => mbMat(0x1a1c21, { roughness: 0.5, metalness: 0.38, bumpMap: mbTex("leder", 18, 18), bumpScale: 0.22 }, 0.7)), innen = BM2.mat("matt");
    const haut = kopfNetz(gesicht, hautUV, { A: winkel(60, 180, 3, 20), E: [-89, -76, -65, ...mbLin(-56, -26, 11), ...mbLin(-24, 24, 20), 50, 89.5] }), teil = schneiden(haut, alsMm((x, y, f) => -max(offenMund(x, y, f) + 9, offenAuge(x, y, f) + 7))), c = schneiden(teil.geo, spalte(2.2)); S.put(h, c.geo, "kopf", "kopf"); S.put(lidMat("bat"), rand(c, 0.0022), "kopf", "kopf"); S.beide(augMat(), augapfel(), "augeR", "augeR"); S.beide(innen, lidschale(), "lidR", "lidR");
    const m = schneiden(kopfNetz(maskeFeld, (x, y, f) => [atan2(x, f) * 0.08, y / 1000], { A: winkel(60, 180, 3, 11, 1.9), E: [-89, -76, -64, ...mbLin(-55, -25, 11), ...mbLin(-23, 24, 22), 30, 38, 47, 57, 68, 79, 89.5] }), alsMm((x, y, f) => max(offenMund(x, y, f), offenAuge(x, y, f)))); S.put(ms, m.geo, "kopf", "kopf"); S.put(innen, rand(m, 0.007), "kopf", "kopf"); S.beide(ms, fledermausohr(), "kopf", "kopf"); }
  function kopfBruce(S) { const h = hautMat("bruce"), c = schneiden(kopfNetz(gesicht, hautUV), spalte(0.4)); S.put(h, c.geo, "kopf", "kopf"); S.put(lidMat("bruce"), rand(c, 0.0022), "kopf", "kopf"); S.beide(augMat(), augapfel(), "augeR", "augeR"); S.beide(h, lidschale(), "lidR", "lidR"); S.beide(h, ohr(), "kopf", "kopf"); haare(S); }

  Object.assign(BM2, { kopfBat, kopfBruce, haare, maskeFeld, fledermausohr });
  Object.assign(BM2, { kp, el, kg, zu, ab, AUGE, gesicht, strahl, feldNormale, kopfNetz, winkel, schneiden, rand, spalte, hautUV, hautMat, lidMat, augMat, augapfel, ohr, KM: MITTE });
}

// ---------- Bruce Wayne: Anzug mit Weste ----------
// Offenes Sakko mit Revers und Kragen, Weste mit sechs Knoepfen, Hemd mit offenem Kragen, Hose mit Buegelfalte, Uhr links, Lederschuhe. Alles sitzt auf denselben runden Formen wie die Ruestung,
// das Sakko schwingt unten mit den Beinen mit (halbes Hueftgelenk).
{
  const { sin, cos, PI, abs, hypot, max, min } = Math, { form, haut, platte, reif, naht, scharnier, mat, einmal, relief, laengs, setzen, hand, RUMPF, gRumpf, hautMat, kp } = BM2, reihe = mbLin;
  const koeper = () => relief("koeper", 64, 64, 0.012, 0.012, (c, w, h) => { c.fillStyle = "#707070"; c.fillRect(0, 0, w, h); for (let i = -8; i < 16; i++) { c.strokeStyle = i % 2 ? "#a2a2a2" : "#4c4c4c"; c.lineWidth = 4; c.beginPath(); c.moveTo(i * 8, h); c.lineTo(i * 8 + h, 0); c.stroke(); } });
  // Tuch mit hauchduennen Nadelstreifen (alle 15 mm)
  const tuch = (n, farbe) => einmal("m:" + n, () => { const t = canvasTex(256, 64, (c, w, h) => { const r = rng(5); c.fillStyle = "#e6e6e6"; c.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { const v = 205 + r() * 50; c.fillStyle = `rgba(${v},${v},${v},.5)`; c.fillRect(r() * w, r() * h, 1 + r() * 2, 2 + r() * 5); } c.fillStyle = "rgba(255,255,255,.75)"; for (let k = 0; k < 4; k++) c.fillRect(k * 64 + 31, 0, 1.6, h); }, 1 / 0.06, 1 / 0.015); t.anisotropy = 8; return mbMat(farbe, { map: t, roughness: 0.88, bumpMap: koeper(), bumpScale: 0.5, side: THREE.DoubleSide }, 0.1); });
  const B = { hemd: () => mbMat(0xe9ebee, { roughness: 0.82, bumpMap: koeper(), bumpScale: 0.25, side: THREE.DoubleSide }, 0.08), schuh: () => mbMat(0x20120b, { roughness: 0.2, metalness: 0.05 }, 0.85), knopf: () => mbMat(0x0d0e11, { roughness: 0.3, metalness: 0.2 }, 0.7), nagel: () => mbMat(0xe6bfa6, { roughness: 0.3 }, 0.35), stahl: () => mbMat(0xc9ced4, { roughness: 0.2, metalness: 0.95 }, 1),
    blatt: () => mbMat(0xffffff, { roughness: 0.25, map: canvasTex(128, 128, (c, w) => { const m = w / 2; c.fillStyle = "#10141c"; c.fillRect(0, 0, w, w); c.strokeStyle = "#e8ecf2"; for (let k = 0; k < 12; k++) { const a = k * PI / 6; c.lineWidth = k % 3 ? 3 : 6; c.beginPath(); c.moveTo(m + sin(a) * 42, m - cos(a) * 42); c.lineTo(m + sin(a) * 56, m - cos(a) * 56); c.stroke(); } c.lineCap = "round"; for (const [a, l, b] of [[-0.95, 28, 6], [1.05, 42, 4]]) { c.lineWidth = b; c.beginPath(); c.moveTo(m, m); c.lineTo(m + sin(a) * l, m - cos(a) * l); c.stroke(); } }) }, 0.4) };
  const st = n => n === "sohle" ? st("knopf") : einmal("m:b:" + n, () => { const m = B[n](); if (n === "stahl" || n === "blatt") m.userData.ohneSchatten = true; return m; });
  // Stoffbahn von der Vorderkante kante(y) (x in m) bis zur Rueckennaht, unten(Anteil) = Saumhoehe; die Kante ist nach innen umgeschlagen
  const bahn = (F, Y, n, kante, { d = 0, saum = null } = {}) => mbGitter(Y.length - 1, n, (i, j) => { const t = max(0, (j - 1) / (n - 1)), y0 = Y[i], a0 = F.vorn(kante(y0), y0), a = a0 + (PI - a0) * t ** 1.25, u = i / (Y.length - 1), y = saum ? y0 + saum(a) * sst(0.55, 1, u) : y0, p = F.p(a, y, typeof d === "function" ? d(a, y) : d + (j ? 0 : -0.006)); return [...p, a * 0.17, y]; });
  // Leiste zwischen zwei Kurven (Kragen): K = [[innen, aussen], ...] als Punkte; w = Woelbung
  function kragen(K, n, q, w) { const k = [0, 1].map(e => new THREE.CatmullRomCurve3(K.map(p => new THREE.Vector3(...p[e])), false, "centripetal")), a = new THREE.Vector3(), b = new THREE.Vector3(), m = new THREE.Vector3();
    return mbGitter(n, q, (i, j) => { k[0].getPoint(i / n, a); k[1].getPoint(i / n, b); const t = j / q, h = w * sin(PI * min(1, t * 1.15)); m.set(a.x, 0, a.z - 0.01).normalize(); return [a.x + (b.x - a.x) * t + m.x * h, a.y + (b.y - a.y) * t + h * 0.5, a.z + (b.z - a.z) * t + m.z * h, i / n * 0.2, t * 0.04]; }); }

  function anzug(S) {
    const jt = tuch("anzug", 0x2f3644), wt = tuch("weste", 0x3a4252), hs = jt, he = st("hemd"), kn = st("knopf"), ha = hautMat("bruce"), eben = geo => { const U = geo.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, 0.86, 0.72); return geo; };
    const weit = (d, k = 2.2) => form(RUMPF.map(([y, b, v, h, m, e]) => [y, b + d, v + d, h + d, m, e ?? k]));
    // Haut: Hals und Ausschnitt
    const HA = form([[1.5, 0.082, 0.07, 0.082, 0.02], [1.535, 0.068, 0.062, 0.072, 0.017], [1.57, 0.063, 0.06, 0.067, 0.011], [1.62, 0.062, 0.058, 0.066, 0.005], [1.69, 0.063, 0.052, 0.066, 0.004]], (a, y) => 0.004 * Math.exp(-(((abs(a) - 0.75) / 0.25) ** 2)) * sst(1.68, 1.54, y) + 0.003 * Math.exp(-((a / 0.2) ** 2)) * Math.exp(-(((y - 1.6) / 0.012) ** 2)));
    S.put(ha, eben(haut(HA, reihe(1.69, 1.5, 18), 32)), "", (x, y) => { const a = sst(1.535, 1.61, y), b = sst(1.61, 1.67, y); return [["rumpf", 1 - a], ["hals", a * (1 - b)], ["kopf", a * b]]; }); S.put(ha, eben(haut(weit(0.001), reihe(1.56, 1.4, 12), 16, { a0: -0.9, a1: 0.9 })), "", "rumpf");
    // Hemd: offen bis zum zweiten Knopf, Kragen mit Schenkeln
    const HF = weit(0.006), hKante = mbSanft([[1.24, -0.012], [1.43, -0.01], [1.455, 0.004], [1.5, 0.026], [1.56, 0.046]]); S.beide(he, bahn(HF, reihe(1.545, 1.24, 14), 14, hKante), "", "rumpf"); S.put(kn, setzen(HF, new THREE.CylinderGeometry(0.0055, 0.0055, 0.003, 12).rotateX(PI / 2), 0, 1.405, 0.003), "", "rumpf");
    S.beide(he, kragen([[[0.036, 1.532, -0.062], [0.06, 1.467, -0.122]], [[0.052, 1.55, -0.046], [0.074, 1.505, -0.088]], [[0.07, 1.57, 0.004], [0.081, 1.542, 0.002]], [[0.05, 1.582, 0.056], [0.057, 1.555, 0.066]], [[0, 1.586, 0.075], [0, 1.556, 0.084]]], 16, 4, 0.004), "", "rumpf"); S.beide(he, kragen([[[0.036, 1.532, -0.062], [0.032, 1.512, -0.066]], [[0.052, 1.55, -0.046], [0.056, 1.52, -0.05]], [[0.07, 1.57, 0.004], [0.074, 1.53, 0.006]], [[0.05, 1.582, 0.056], [0.054, 1.54, 0.062]], [[0, 1.586, 0.075], [0, 1.54, 0.082]]], 14, 2, 0), "", "rumpf");
    // Weste: V-Ausschnitt, Spitzen unten, sechs Knoepfe, Taschenleisten
    const WE = weit(0.013), wKante = mbSanft([[1.03, -0.011], [1.285, -0.011], [1.3, -0.004], [1.38, 0.044], [1.45, 0.07], [1.53, 0.088]]); S.beide(wt, bahn(WE, [...reihe(1.53, 1.3, 10), ...reihe(1.285, 1.055, 12)], 16, wKante, { saum: a => 0.03 * sst(0.75, 0.25, abs(a)) * -1 }), "", gRumpf);
    for (let i = 0; i < 6; i++) S.put(kn, setzen(WE, new THREE.CylinderGeometry(0.0068, 0.0074, 0.0045, 14).rotateX(PI / 2), 0, 1.272 - i * 0.041, 0.003), "", i < 3 ? "rumpf" : "taille"); S.beide(wt, platte(WE, [[0.062, 1.176], [0.112, 1.19], [0.112, 1.202], [0.062, 1.188]], { vorn: true, h: 0.003, b: 0.001, r: 0.002, n: 1 }), "", "rumpf");
    // Sakko
    const JA = form([[0.79, 0.207, 0.145, 0.16, 0.012, 2.3], [0.86, 0.206, 0.143, 0.16, 0.012, 2.3], [0.93, 0.202, 0.139, 0.154, 0.012, 2.3], [1, 0.195, 0.135, 0.142, 0.012, 2.3], [1.07, 0.183, 0.131, 0.124, 0.01, 2.25], [1.13, 0.175, 0.129, 0.115, 0.008, 2.25], [1.2, 0.178, 0.133, 0.117, 0.007, 2.25], [1.28, 0.189, 0.141, 0.125, 0.007, 2.3], [1.35, 0.202, 0.149, 0.133, 0.009, 2.4], [1.405, 0.21, 0.147, 0.135, 0.012, 2.45], [1.455, 0.217, 0.133, 0.132, 0.016, 2.5], [1.492, 0.219, 0.11, 0.122, 0.018, 2.6], [1.514, 0.206, 0.092, 0.11, 0.02, 2.5], [1.532, 0.168, 0.077, 0.098, 0.02, 2.3], [1.548, 0.122, 0.069, 0.087, 0.02, 2.1], [1.562, 0.086, 0.065, 0.078, 0.018]],
      (a, y) => 0.0022 * sin(y * 46 + a * 2.2) * sst(1.02, 1.14, y) * sst(1.32, 1.18, y) + 0.004 * sin(abs(a) * 7 + 0.6) * sst(1.0, 0.8, y));
    const jKante = mbSanft([[0.79, 0.128], [0.82, 0.102], [0.88, 0.084], [1, 0.07], [1.1, 0.062], [1.2, 0.058], [1.3, 0.06], [1.4, 0.069], [1.5, 0.079], [1.56, 0.08]]);
    const gJacke = (x, y, z) => { if (y < 1.015) { const k = 0.85 * sst(1.0, 0.8, y), r = sst(-0.07, 0.07, x); return [["huefte", 1 - k], ["leisteR", k * r], ["leisteL", k * (1 - r)]]; } const q = 0.55 * Math.exp(-((hypot(abs(x) - 0.2, y - 1.475) / 0.055) ** 2)); if (q > 0.02) return [["rumpf", 1 - q], [x > 0 ? "achselR" : "achselL", q]]; return gRumpf(x, y); };
    S.beide(jt, bahn(JA, [...reihe(1.56, 1.48, 9), ...reihe(1.46, 0.79, 27)], 25, jKante), "", gJacke);
    S.beide(jt, platte(JA, [[0.056, 1.19], [0.058, 1.25], [0.061, 1.33], [0.069, 1.42], [0.075, 1.47], [0.101, 1.43], [0.128, 1.421], [0.12, 1.37], [0.1, 1.3], [0.078, 1.24]], { vorn: true, h: 0.0085, b: 0.0025, r: 0.0025, t: 0.002 }), "", "rumpf");   // Revers
    { const v = (x, y, d) => JA.p(JA.vorn(x, y), y, d); S.beide(jt, kragen([[v(0.074, 1.468, 0.009), v(0.118, 1.449, 0.0085)], [v(0.079, 1.515, 0.0095), v(0.12, 1.497, 0.0085)], [[0.084, 1.56, 0.0], [0.122, 1.53, 0.01]], [[0.06, 1.578, 0.066], [0.082, 1.533, 0.094]], [[0, 1.582, 0.086], [0, 1.53, 0.117]]], 18, 4, 0.005), "", "rumpf"); }
    S.beide(jt, platte(JA, [[44, 0.985], [80, 0.975], [82, 0.93], [46, 0.94]], { h: 0.005, b: 0.0015, r: 0.004 }), "", "huefte"); S.put(jt, platte(JA, [[-0.142, 1.36], [-0.092, 1.35], [-0.092, 1.368], [-0.142, 1.378]], { vorn: true, h: 0.004, b: 0.0012, r: 0.002 }), "", "rumpf");
    S.put(he, platte(JA, [[-0.137, 1.374], [-0.132, 1.402], [-0.12, 1.383], [-0.112, 1.404], [-0.102, 1.38], [-0.096, 1.392], [-0.095, 1.364]], { vorn: true, h: 0.003, b: 0.001, r: 0.0015 }), "", "rumpf"); S.put(kn, setzen(JA, new THREE.CylinderGeometry(0.0095, 0.0105, 0.005, 16).rotateX(PI / 2), 32, 1.12, 0.003), "", "taille"); S.put(kn, platte(JA, [[-0.071, 1.1212], [-0.092, 1.1212], [-0.092, 1.1188], [-0.071, 1.1188]], { vorn: true, h: 0.0012, b: 0.0004, r: 0, n: 0 }), "", "taille");
    // Aermel mit Falten am Ellbogen, Manschette, vier Knoepfe
    const AE = form([[0.034, 0.004], [0.031, 0.034, 0.038], [0.02, 0.054, 0.061], [-0.008, 0.066, 0.073], [-0.06, 0.069, 0.075], [-0.14, 0.064, 0.07], [-0.22, 0.058, 0.064], [-0.305, 0.055, 0.06, 0.062], [-0.38, 0.053, 0.058, 0.056], [-0.47, 0.047, 0.051, 0.05], [-0.548, 0.043, 0.046]], (a, y) => 0.0034 * sin(y * 150 + abs(a) * 1.6) * Math.exp(-(((y + 0.3) / 0.075) ** 2)) * (0.45 + 0.55 * cos(a)) + 0.0014 * sin(y * 70 + a * 3) * sst(-0.05, -0.15, y));
    const gA = (x, y) => { if (y > -0.05) { const k = 0.6 * sst(-0.05, 0.045, y); return [["armR", 1 - k], ["achselR", k]]; } return scharnier(y, -0.305, 0.075, "armR", "ellR", "unterarmR"); };
    S.beide(jt, haut(AE, [0.034, 0.031, 0.024, 0.012, ...reihe(-0.004, -0.548, 31)], 18), "armR", gA); S.beide(jt, naht(mbGitter(1, 18, (i, j) => [...AE.p(-PI + 2 * PI * j / 18, -0.548 + i * 0.01, i * -0.008), 0, 0]), 18), "armR", "unterarmR");
    const MA = form([[-0.24, 0.033, 0.036], [-0.262, 0.032, 0.035]]); S.beide(he, reif(MA, -0.259, -0.236, { h: 0.003, t: 0.006, n: 24 }), "unterarmR"); { const E = form([[-0.17, 0.047, 0.051, 0.05], [-0.245, 0.043, 0.046]]); for (let i = 0; i < 4; i++) S.beide(kn, setzen(E, new THREE.CylinderGeometry(0.0055, 0.006, 0.004, 12).rotateX(PI / 2), 138, -0.196 - i * 0.0125, 0.002), "unterarmR"); }
    // Haende, Uhr am linken Handgelenk
    { const h = { put: (m, g, a, w, s) => S.put(m, eben(g), a, w, s), beide: (m, g, a, w) => S.beide(m, m === ha ? eben(g) : g, a, w) }; hand(h, ha, 0, st("nagel")); } { const U = form([[0.02, 0.0235, 0.0305], [-0.012, 0.0215, 0.0325], [-0.03, 0.021, 0.036]]), l = (m, g) => S.put(m, g, "handR", "unterarmR", true); l(st("schuh"), reif(U, -0.021, -0.006, { h: 0.0035, b: 0.001, t: 0.002, n: 28 })); l(st("stahl"), setzen(U, new THREE.CylinderGeometry(0.019, 0.0198, 0.0085, 32).rotateX(PI / 2), 90, -0.0135, 0.005)); l(st("blatt"), setzen(U, new THREE.CircleGeometry(0.0165, 28).rotateY(PI), 90, -0.0135, 0.0098)); l(st("stahl"), setzen(U, new THREE.CylinderGeometry(0.0028, 0.0028, 0.006, 10).rotateZ(PI / 2).translate(0.021, 0, 0), 90, -0.0135, 0.005)); }
    // Hose: Becken und Beine mit Buegelfalte, unten leichter Knick auf dem Schuh
    S.put(hs, haut(form([[0.842, 0.03, 0.03, 0.035, 0.012], [0.856, 0.11, 0.075, 0.1, 0.012], [0.885, 0.158, 0.1, 0.125, 0.012, 2.1], [0.915, 0.176, 0.107, 0.135, 0.012, 2.2], [0.955, 0.184, 0.112, 0.138, 0.012, 2.2], [1, 0.183, 0.115, 0.127, 0.012, 2.2], [1.05, 0.172, 0.115, 0.109, 0.01, 2.2], [1.1, 0.159, 0.113, 0.099, 0.008, 2.2]]), reihe(1.075, 0.842, 14), 32), "", gRumpf);
    const HO = form([[0.07, 0.004], [0.06, 0.055, 0.066, 0.076], [0.02, 0.089, 0.101, 0.112], [-0.05, 0.096, 0.104, 0.115], [-0.15, 0.093, 0.1, 0.104], [-0.25, 0.086, 0.093, 0.096], [-0.35, 0.078, 0.086], [-0.445, 0.072, 0.08, 0.078], [-0.55, 0.068, 0.076, 0.079], [-0.65, 0.066, 0.074, 0.077], [-0.75, 0.064, 0.073, 0.075], [-0.82, 0.064, 0.076, 0.077], [-0.872, 0.066, 0.08, 0.081]], (a, y) => (0.007 * Math.exp(-((a / 0.13) ** 2)) + 0.005 * Math.exp(-(((abs(a) - PI) / 0.13) ** 2))) * sst(-0.04, -0.16, y) + 0.004 * sin(y * 95 + a * 2) * Math.exp(-(((y + 0.82) / 0.045) ** 2)) * (0.5 + 0.5 * cos(a)) + 0.003 * sin(y * 110 + a * 3) * Math.exp(-(((y + 0.45) / 0.06) ** 2)) * (0.5 - 0.5 * cos(a)));
    const gB = (x, y) => { if (y > -0.06) { const k = 0.6 * sst(-0.06, 0.05, y); return [["beinR", 1 - k], ["leisteR", k]]; } return scharnier(y, -0.445, 0.085, "beinR", "kehleR", "knieR"); };
    S.beide(hs, haut(HO, [0.07, 0.064, 0.052, 0.035, ...reihe(0.015, -0.872, 35)], 24), "beinR", gB); S.beide(hs, naht(mbGitter(1, 24, (i, j) => [...HO.p(-PI + 2 * PI * j / 24, -0.872 + i * 0.012, i * -0.01), 0, 0]), 24), "beinR", "knieR");
    // Schuhe: Oxford mit Rahmen, Absatz, Kappennaht und Schnuerung
    const gF = (x, y, z) => { const k = sst(-0.105, -0.145, z); return [["fussR", 1 - k], ["zehR", k]]; }, OB = [[0.079, -0.05, 0.002, 0.002], [0.073, -0.048, 0.031, 0.022], [0.05, -0.034, 0.047, 0.035], [0.02, -0.022, 0.06, 0.039], [-0.02, -0.026, 0.056, 0.039], [-0.06, -0.041, 0.042, 0.041], [-0.1, -0.052, 0.032, 0.046], [-0.14, -0.059, 0.026, 0.046], [-0.18, -0.063, 0.0225, 0.038], [-0.21, -0.066, 0.0185, 0.027], [-0.228, -0.068, 0.012, 0.014], [-0.233, -0.07, 0.002, 0.002]].map(q => [...q, 2.9]);
    S.beide(st("schuh"), laengs(OB, 26, 20), "fussR", gF); S.beide(st("sohle"), laengs(OB.map(([z, , , b]) => [z < -0.2 ? z - 0.0015 : z, -0.0875, b < 0.003 ? 0.001 : 0.0045, b < 0.003 ? 0.002 : b * 0.97 + 0.0005, 5]), 22, 10), "fussR", gF); S.beide(st("sohle"), laengs([[0.079, -0.091, 0.001, 0.002], [0.074, -0.091, 0.0068, 0.021], [0.05, -0.091, 0.0068, 0.0335], [0.022, -0.091, 0.0068, 0.0365], [0.014, -0.091, 0.0068, 0.035], [0.012, -0.091, 0.001, 0.03]].map(q => [...q, 5]), 10, 14), "fussR");
    for (let i = 0; i < 4; i++) { const z = -0.052 - i * 0.012, y = 0.0125 - i * 0.0095; S.beide(kn, mbRohr([[-0.013, y - 0.004, z], [0, y, z - 0.001], [0.013, y - 0.004, z]], 0.0013, 6, 5), "fussR"); } S.beide(kn, mbRohr(mbLin(-1, 1, 10).map(u => [0.0455 * u, -0.0602 + 0.0255 * max(0, 1 - abs(u) ** 2.9) ** (1 / 2.9) + 0.0004, -0.147 + 0.006 * (1 - u * u)]), 0.0011, 20, 4), "fussR", gF);
  }

  Object.assign(BM2, { anzug });
}

// ---------- Umhang ----------
// Verlet-Gitter (NC x NR Punkte) in Weltlage: haengt schwer, zieht beim Laufen nach, hebt sich im Sprung und spannt sich beim Gleiten zu Fluegeln. Die ersten drei Reihen liegen fest auf Halsberge und
// Schultern. Gegen Dehnen haelt jede Spalte eine Hoechstlaenge ab der Schulter; Rumpf und Beine schieben immer nach hinten, darum kommt er nie zwischen den Beinen durch. Gezeichnet wird eine feinere,
// weich gerechnete Flaeche mit gezacktem Saum.
{
  const { sin, cos, PI, abs, hypot, sqrt, max, min, ceil } = Math, { ORT, mat, einmal } = BM2;
  const NC = 23, NR = 16, FEST = 2, LANG = 1.42, DL = LANG / (NR - 1 - FEST), ZACKEN = 7, FC = ZACKEN * 8, FR = 26, WEITE = 2.05, OBEN = 0.58, N = NC * NR;
  const breite = j => OBEN + (WEITE - OBEN) * ((j - FEST) / (NR - 1 - FEST)) ** 1.05;   // Stoffbreite je Reihe: unten viel mehr als der Platz, daraus werden die Falten
  // feste Reihen (Lage in der Grundstellung): Halsausschnitt von Schliesse zu Schliesse, Schulterlinie, Schulterblaetter; je Stuetzpunkte u 0 (Mitte hinten) .. 1 (rechts)
  const KANTE = [[[0, 0, 1.566, 0.127], [0.45, 0.1, 1.56, 0.1], [0.75, 0.136, 1.546, 0.018], [1, 0.136, 1.52, -0.06]], [[0, 0, 1.515, 0.15], [0.45, 0.112, 1.524, 0.13], [0.75, 0.168, 1.53, 0.08], [1, 0.192, 1.529, 0.03]], [[0, 0, 1.452, 0.152], [0.45, 0.13, 1.462, 0.142], [0.75, 0.21, 1.466, 0.113], [1, 0.264, 1.462, 0.086]]]
    .map(R => { const k = [1, 2, 3].map(c => mbSanft(R.map(q => [q[0], q[c]]))); return u => { const a = abs(u); return [Math.sign(u) * k[0](a), k[1](a), k[2](a)]; }; });
  const FESTE = Float64Array.from({ length: NC * (FEST + 1) * 3 }, (_, i) => { const n = Math.floor(i / 3); return KANTE[Math.floor(n / NC)]((n % NC) / (NC - 1) * 2 - 1)[i % 3]; });
  // Zwangslaengen: laengs, quer, schraeg, dazu weiche Biegung ueber zwei Felder: [Punkt a, Punkt b, Laenge, Steife]
  const ZWANG = (() => { const A = [], q = j => breite(max(FEST, j)) / (NC - 1), id = (i, j) => j * NC + i; for (let j = FEST; j < NR; j++) for (let i = 0; i < NC; i++) { if (j > FEST && i < NC - 1) A.push([id(i, j), id(i + 1, j), q(j), 1]);
      if (j < NR - 1) { A.push([id(i, j), id(i, j + 1), DL, 1]); const d = hypot(DL, (q(j) + q(j + 1)) / 2); if (i < NC - 1) A.push((i + j) % 2 ? [id(i, j), id(i + 1, j + 1), d, 0.45] : [id(i + 1, j), id(i, j + 1), d, 0.45]); } if (j < NR - 2) A.push([id(i, j), id(i, j + 2), DL * 2, 0.12]); } return A; })();
  const ZA = Int32Array.from(ZWANG, z => z[0]), ZB = Int32Array.from(ZWANG, z => z[1]), ZL = Float64Array.from(ZWANG, z => z[2]), frei = i => i < NC * (FEST + 1) ? 0 : 1, ZKA = Float64Array.from(ZWANG, z => z[3] * frei(z[0]) / (frei(z[0]) + frei(z[1]) || 1)), ZKB = Float64Array.from(ZWANG, z => z[3] * frei(z[1]) / (frei(z[0]) + frei(z[1]) || 1)), ZN = ZWANG.length;
  // Koerper als Kapseln: [Gelenk a, Gelenk b, Halbmesser a, b, nur nach hinten?]; Rumpf als zwei Kapseln nebeneinander (Punkte in der Grundstellung)
  const KAPSELN = [["bein", "knie", 0.108, 0.09, 1], ["knie", "fuss", 0.094, 0.08, 1], ["fuss", "zeh", 0.07, 0.06, 1], ["arm", "unterarm", 0.108, 0.078, 0], ["unterarm", "hand", 0.082, 0.062, 0]].flatMap(k => ["R", "L"].map(s => [k[0] + s, k[1] + s, k[2], k[3], k[4]]));
  const RUMPFK = [[0.078, 1.14, 0.012, 0.125], [0.09, 1.4, 0.014, 0.138]], BECKEN = [[0.1, 0.945, 0.052, 0.138], [0.1, 1.07, 0.034, 0.142]];   // Becken und Guertel samt Taschen: quer liegende Kapseln
  // Zeichengitter: Lage jedes Punkts im groben Gitter, Saum gezackt (Spitzen in voller Laenge, dazwischen Boegen)
  const zacke = u => 0.075 * abs(sin(PI * ZACKEN * (u + 1) / 2)) ** 0.75, cr = t => [((-t + 2) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, (t - 1) * t * t / 2];
  const klemm = (v, n) => max(0, min(n - 1, v)), stelle = (x, n) => { const i = min(n - 2, Math.floor(x)); return [[-1, 0, 1, 2].map(k => klemm(i + k, n)), cr(x - i)]; };
  const SPALTE = Array.from({ length: FC + 1 }, (_, i) => stelle(i / FC * (NC - 1), NC)), ZEILE = Array.from({ length: (FC + 1) * (FR + 1) }, (_, k) => { const i = k % (FC + 1), r = Math.floor(k / (FC + 1)) / FR; return stelle(r * (NR - 1) * (1 - zacke(i / FC * 2 - 1) * r), NR); });
  const ZI = Int32Array.from(ZEILE.flatMap(z => z[0])), ZW = Float64Array.from(ZEILE.flatMap(z => z[1]));

  const stoff = () => einmal("m:umhang", () => { const t = canvasTex(512, 512, (c, w, h) => { const r = rng(77); c.fillStyle = "#c9c9c9"; c.fillRect(0, 0, w, h); for (let i = 0; i < 7000; i++) { const v = 175 + r() * 70; c.fillStyle = `rgba(${v},${v},${v},.35)`; c.fillRect(r() * w, r() * h, 1 + r() * 2, 2 + r() * 6); }
      c.strokeStyle = "rgba(60,62,68,.55)"; c.lineWidth = 1.6; for (let k = 1; k < ZACKEN; k++) { c.beginPath(); c.moveTo(k / ZACKEN * w, h * 0.16); c.lineTo(k / ZACKEN * w, h); c.stroke(); } c.strokeStyle = "rgba(235,235,240,.35)"; c.lineWidth = 1; for (let k = 1; k < ZACKEN; k++) { c.beginPath(); c.moveTo(k / ZACKEN * w + 2, h * 0.16); c.lineTo(k / ZACKEN * w + 2, h); c.stroke(); } });
    const env = mbUmgebung(), m = new THREE.MeshPhysicalMaterial({ color: 0x2a2e35, map: t, roughness: 0.72, metalness: 0.04, side: THREE.DoubleSide, bumpMap: mbTex("leder", 26, 26), bumpScale: 0.12, envMap: env, envMapIntensity: 0.3, sheen: 0.7, sheenColor: 0x5a6675, sheenRoughness: 0.42 }); m.userData.env0 = 0.3; return m; });
  function umhangBauen(g, K) { const n = (FC + 1) * (FR + 1), geo = new THREE.BufferGeometry(), P = new Float32Array(n * 3), Q = new Float32Array(n * 3), U = new Float32Array(n * 2), I = []; for (let k = 0; k < n; k++) { U[k * 2] = (k % (FC + 1)) / FC; U[k * 2 + 1] = 1 - Math.floor(k / (FC + 1)) / FR; }
    for (let j = 0; j < FR; j++) for (let i = 0; i < FC; i++) { const a = j * (FC + 1) + i, b = a + FC + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    geo.setAttribute("position", new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute("normal", new THREE.BufferAttribute(Q, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute("uv", new THREE.BufferAttribute(U, 2)); geo.setIndex(I); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0.3), 2.3);
    const mesh = new THREE.Mesh(geo, stoff()); mesh.name = "Umhang"; mesh.castShadow = mesh.receiveShadow = true; mesh.onBeforeRender = mbLicht; g.add(mesh);
    return { mesh, K, p: new Float64Array(N * 3), q: new Float64Array(N * 3), n: new Float64Array(N * 3), a0: new Float64Array(FESTE.length), a1: new Float64Array(FESTE.length), spalten: new Float64Array((FC + 1) * NR * 3), t: Math.random() * 20, weit: 0, da: false, kap: KAPSELN.map(() => new Float64Array(8)).concat([0, 1, 2, 3].map(() => new Float64Array(8))) }; }

  const M = new THREE.Matrix4(), MI = new THREE.Matrix4(), MB = new THREE.Matrix4(), V = new THREE.Vector3(), RV = new THREE.Vector3();
  const lage = (K, n) => { const e = K[n].matrixWorld.elements; return [e[12], e[13], e[14]]; }, bind = n => MB.makeTranslation(-ORT[n][0], -ORT[n][1], -ORT[n][2]);
  // Feste Reihen und Kapseln aus der Haltung (Welt)
  function lesen(C, g) { const K = C.K, R = new THREE.Matrix4().multiplyMatrices(K.rumpf.matrixWorld, bind("rumpf")), A = { R: new THREE.Matrix4().multiplyMatrices(K.achselR.matrixWorld, bind("achselR")), L: new THREE.Matrix4().multiplyMatrices(K.achselL.matrixWorld, bind("achselL")) };
    C.a0.set(C.a1); for (let k = 0; k < FESTE.length; k += 3) { const i = (k / 3) % NC, j = Math.floor(k / 3 / NC), u = i / (NC - 1) * 2 - 1, w = 0.55 * sst(0.55, 1, abs(u)) * j / FEST; V.set(FESTE[k], FESTE[k + 1], FESTE[k + 2]).applyMatrix4(R); if (w > 0) V.lerp(RV.set(FESTE[k], FESTE[k + 1], FESTE[k + 2]).applyMatrix4(A[u > 0 ? "R" : "L"]), w); C.a1[k] = V.x; C.a1[k + 1] = V.y; C.a1[k + 2] = V.z; }
    KAPSELN.forEach(([a, b, r, s, h], k) => { const p = lage(K, a), q = lage(K, b), c = C.kap[k]; c[0] = p[0]; c[1] = p[1]; c[2] = p[2]; c[3] = q[0]; c[4] = q[1]; c[5] = q[2]; c[6] = r; c[7] = s; });
    const H = new THREE.Matrix4().multiplyMatrices(K.huefte.matrixWorld, bind("huefte")); [1, -1].forEach((s, k) => { const c = C.kap[KAPSELN.length + k], [a, b] = RUMPFK; V.set(s * a[0], a[1], a[2]).applyMatrix4(H); c[0] = V.x; c[1] = V.y; c[2] = V.z; V.set(s * b[0], b[1], b[2]).applyMatrix4(R); c[3] = V.x; c[4] = V.y; c[5] = V.z; c[6] = a[3]; c[7] = b[3]; });
    BECKEN.forEach(([x, y, z, r], k) => { const c = C.kap[KAPSELN.length + 2 + k]; for (const s of [0, 1]) { V.set(s ? x : -x, y, z).applyMatrix4(H); c[s * 3] = V.x; c[s * 3 + 1] = V.y; c[s * 3 + 2] = V.z; } c[6] = c[7] = r; }); }
  // Anfangslage: haengt hinter der Figur, schon in Falten gelegt
  function legen(C) { const g = C.mesh.parent; C.a0.set(C.a1); for (let j = 0; j < NR; j++) for (let i = 0; i < NC; i++) { const k = (j * NC + i) * 3; if (j <= FEST) { for (let c = 0; c < 3; c++) C.p[k + c] = C.a1[k + c]; continue; } const u = i / (NC - 1) * 2 - 1, t = (j - FEST) / (NR - 1 - FEST), o = (FEST * NC + i) * 3;
      V.set(C.a1[o], C.a1[o + 1], C.a1[o + 2]); g.worldToLocal(V); V.x += u * 0.16 * t; V.y -= LANG * t * 0.985; V.z += 0.02 + 0.03 * t + 0.075 * t * cos(u * PI * 4) - 0.03 * u * u * t; g.localToWorld(V); C.p[k] = V.x; C.p[k + 1] = V.y; C.p[k + 2] = V.z; } C.q.set(C.p); C.da = true; }

  // Fluegel beim Gleiten: Faecher ab der Schulterlinie, Vorderkante entlang der Arme, zwischen den Rippen leicht aufgeblaeht (in der Lage des Rumpfs: +y Richtung Kopf, +z Ruecken)
  function fluegel(u, s, aus, zeit) { const a = abs(u), w = a * 1.8, r = (1.36 - 0.27 * a ** 1.5) * s, o = KANTE[FEST](u), welle = 0.02 * sin(zeit * 11 - s * 7 + u * 5) * s; aus[0] = o[0] + Math.sign(u) * sin(w) * r; aus[1] = o[1] - cos(w) * r + 0.05 * a * s; aus[2] = o[2] + 0.1 * sin(PI * s) * (0.35 + 0.65 * a) - 0.13 * a * a * s * s + 0.045 * abs(sin(PI * ZACKEN * (u + 1) / 2)) * s + welle; return aus; }

  // Ein Bild weiter. o: gleit = Fluegel, luft = kein Boden, wind = [x, z] Fahrtwind im Raum der Figur in m/s (Laufband), boden = Hoehe in der Welt, lehne = so weit nach hinten darf er (Sitz), mit = der Stoff faehrt mit (Zweirad), der Fahrtwind kommt aus wind
  const T3 = [0, 0, 0], WB = new Float64Array(N * 3);
  function umhang(g, dt, o = {}) { const C = g.userData.cape; if (!C || dt <= 0) return; g.updateWorldMatrix(true, true); lesen(C, g); C.t += dt; const { p, q, n } = C;
    { const k = (FEST * NC + (NC >> 1)) * 3, d = hypot(C.a1[k] - C.a0[k], C.a1[k + 1] - C.a0[k + 1], C.a1[k + 2] - C.a0[k + 2]); if (!C.da) legen(C); else if (d > 1.2 || o.mit) { const v = [0, 1, 2].map(c => C.a1[k + c] - C.a0[k + c]); for (let i = 0; i < N * 3; i++) { p[i] += v[i % 3]; q[i] += v[i % 3]; } C.a0.set(C.a1); } }
    C.weit += ((o.gleit ? 1 : 0) - C.weit) * (1 - Math.exp(-dt * (o.gleit ? 7 : 5))); if (C.weit < 0.004) C.weit = 0; const F = C.weit, E = g.matrixWorld.elements, bx = E[8], bz = E[10], bl = hypot(bx, bz) || 1, hx = bx / bl, hz = bz / bl;   // h = nach hinten (Welt)
    const boden = o.luft || F > 0.3 ? -1e9 : (o.boden ?? E[13]) + 0.014, wl = o.wind || [0, 0], w0 = [E[0] * wl[0] + E[8] * wl[1] + 0.3 * sin(C.t * 0.7), 0, E[2] * wl[0] + E[10] * wl[1] + 0.25 * sin(C.t * 0.53 + 1)];
    // Normalen des groben Gitters fuer den Winddruck
    for (let j = FEST; j < NR; j++) for (let i = 0; i < NC; i++) { const k = (j * NC + i) * 3, a = (j * NC + max(0, i - 1)) * 3, b = (j * NC + min(NC - 1, i + 1)) * 3, c = (max(FEST, j - 1) * NC + i) * 3, d = (min(NR - 1, j + 1) * NC + i) * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[d] - p[c], vy = p[d + 1] - p[c + 1], vz = p[d + 2] - p[c + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = hypot(x, y, z) || 1; n[k] = x / l; n[k + 1] = y / l; n[k + 2] = z / l; const r = C.t * 7 - j * 0.6; WB[k] = sin(r + i * 0.9); WB[k + 1] = 0.5 * sin(r * 1.3 + i * 0.5); WB[k + 2] = cos(r * 0.8 - i * 0.7); }   // und Wirbel, die den Stoff hinunterlaufen
    C.schwer = (C.schwer ?? 15) + ((o.luft ? 21.5 : 15) - (C.schwer ?? 15)) * (1 - Math.exp(-dt * (o.luft ? 30 : 6)));   // schwerer Stoff; in der Luft faellt er so schnell wie die Figur (Schwerkraft im Spiel 22)
    const S = max(1, min(6, ceil(dt * 120))), h = dt / S, g9 = C.schwer * (1 - F), zieh = 1 - Math.exp(-h * 26 * F), fest = 1 - 0.97 * F; if (F > 0) M.multiplyMatrices(C.K.rumpf.matrixWorld, bind("rumpf"));
    for (let s = 1; s <= S; s++) { const t = s / S; for (let k = 0; k < FESTE.length; k++) { p[k] = C.a0[k] + (C.a1[k] - C.a0[k]) * t; q[k] = p[k]; }
      // Traegheit, Schwere, Luft (waechst staerker als das Tempo, vor allem quer zum Stoff)
      for (let j = FEST + 1; j < NR; j++) for (let i = 0; i < NC; i++) { const k = (j * NC + i) * 3; let vx = (p[k] - q[k]) / h, vy = (p[k + 1] - q[k + 1]) / h, vz = (p[k + 2] - q[k + 2]) / h; const v = hypot(vx, vy, vz); if (v > 26) { vx *= 26 / v; vy *= 26 / v; vz *= 26 / v; }
        let wx = w0[0] - vx, wy = -vy, wz = w0[2] - vz; const w = sqrt(wx * wx + wy * wy + wz * wz), b = 0.16 * w; wx += b * WB[k]; wy += b * WB[k + 1]; wz += b * WB[k + 2]; const d = (wx * n[k] + wy * n[k + 1] + wz * n[k + 2]) * 1.12 * sqrt(w), e = 0.02 * w + 0.4;
        q[k] = p[k]; q[k + 1] = p[k + 1]; q[k + 2] = p[k + 2];  p[k] += (vx + (d * n[k] + e * wx) * h) * h; p[k + 1] += (vy + (d * n[k + 1] + e * wy - g9) * h) * h; p[k + 2] += (vz + (d * n[k + 2] + e * wz) * h) * h; }
      for (let it = 0; it < 4; it++) { for (let z = 0; z < ZN; z++) { const a = ZA[z] * 3, b = ZB[z] * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], zz = p[b + 2] - p[a + 2], l = sqrt(x * x + y * y + zz * zz) + 1e-9, d = (l - ZL[z]) / l * fest, fa = d * ZKA[z], fb = d * ZKB[z]; p[a] += x * fa; p[a + 1] += y * fa; p[a + 2] += zz * fa; p[b] -= x * fb; p[b + 1] -= y * fb; p[b + 2] -= zz * fb; }
        if (it === 1 || it === 3) { stossen(C, boden, hx, hz, F); if (o.lehne) for (let k = NC * (FEST + 1) * 3; k < N * 3; k += 3) { const d = (p[k] - E[12]) * hx + (p[k + 2] - E[14]) * hz - o.lehne; if (d > 0) { p[k] -= hx * d; p[k + 2] -= hz * d; } } } }
      // Hoechstlaenge ab der Schulter (gegen Dehnen)
      for (let j = FEST + 1; j < NR; j++) for (let i = 0; i < NC; i++) { const k = (j * NC + i) * 3, o2 = (FEST * NC + i) * 3, x = p[k] - p[o2], y = p[k + 1] - p[o2 + 1], z = p[k + 2] - p[o2 + 2], l = hypot(x, y, z), m = (j - FEST) * DL * (1 + 0.6 * F); if (l > m) { const f = 1 - (1 - m / l) * fest; p[k] = p[o2] + x * f; p[k + 1] = p[o2 + 1] + y * f; p[k + 2] = p[o2 + 2] + z * f; } }
      if (F > 0) for (let j = FEST + 1; j < NR; j++) for (let i = 0; i < NC; i++) { const k = (j * NC + i) * 3; fluegel(i / (NC - 1) * 2 - 1, (j - FEST) / (NR - 1 - FEST), T3, C.t); V.set(T3[0], T3[1], T3[2]).applyMatrix4(M); const x = (V.x - p[k]) * zieh, y = (V.y - p[k + 1]) * zieh, z = (V.z - p[k + 2]) * zieh; p[k] += x; p[k + 1] += y; p[k + 2] += z; q[k] += x * F; q[k + 1] += y * F; q[k + 2] += z * F; } }
    zeichnen(C, g); }
  // Aus Kapseln und Boden schieben. Rumpf und Beine: Richtung immer mit Anteil nach hinten
  function stossen(C, boden, hx, hz, F) { const p = C.p, K = C.kap, m = K.length; for (let c = 0; c < m; c++) { const a = K[c], hinten = c >= KAPSELN.length || KAPSELN[c][4]; if (F > 0.5 && !hinten) continue; const ux = a[3] - a[0], uy = a[4] - a[1], uz = a[5] - a[2], uu = ux * ux + uy * uy + uz * uz || 1, R = max(a[6], a[7]);
      const x0 = min(a[0], a[3]) - R, x1 = max(a[0], a[3]) + R, y0 = min(a[1], a[4]) - R, y1 = max(a[1], a[4]) + R, z0 = min(a[2], a[5]) - R, z1 = max(a[2], a[5]) + R;
      for (let k = NC * (FEST + 1) * 3; k < N * 3; k += 3) { const x = p[k], y = p[k + 1], z = p[k + 2]; if (x < x0 || x > x1 || y < y0 || y > y1 || z < z0 || z > z1) continue; const t = max(0, min(1, ((x - a[0]) * ux + (y - a[1]) * uy + (z - a[2]) * uz) / uu)), cx = a[0] + ux * t, cy = a[1] + uy * t, cz = a[2] + uz * t, r = a[6] + (a[7] - a[6]) * t; let dx = x - cx, dy = y - cy, dz = z - cz, l = sqrt(dx * dx + dy * dy + dz * dz); if (l >= r) continue; if (l < 1e-5) { dx = hx; dy = 0; dz = hz; l = 1; } dx /= l; dy /= l; dz /= l;
        if (hinten) { const b = dx * hx + dz * hz; if (b < 0.3) { dx += hx * (0.3 - b); dz += hz * (0.3 - b); const e = hypot(dx, dy, dz) || 1; dx /= e; dy /= e; dz /= e; } } p[k] = cx + dx * r; p[k + 1] = cy + dy * r; p[k + 2] = cz + dz * r; } }
    if (boden > -1e8) for (let k = NC * (FEST + 1) * 3; k < N * 3; k += 3) if (p[k + 1] < boden) { p[k + 1] = boden; C.q[k] += (p[k] - C.q[k]) * 0.4; C.q[k + 2] += (p[k + 2] - C.q[k + 2]) * 0.4; } }
  // Feine Flaeche: erst je feine Spalte alle Reihen, dann laengs; Normalen aus den Nachbarn
  function zeichnen(C, g) { MI.copy(g.matrixWorld).invert(); const e = MI.elements, p = C.p, S = C.spalten, P = C.mesh.geometry.attributes.position, Q = C.mesh.geometry.attributes.normal, A = P.array, B = Q.array, W = FC + 1;
    for (let i = 0; i <= FC; i++) { const [I, w] = SPALTE[i]; for (let j = 0; j < NR; j++) { let x = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { const o = (j * NC + I[k]) * 3; x += p[o] * w[k]; y += p[o + 1] * w[k]; z += p[o + 2] * w[k]; } const o = (j * W + i) * 3; S[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; S[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; S[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } }
    for (let v = 0; v < W * (FR + 1); v++) { const i = v % W; let x = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { const o = (ZI[v * 4 + k] * W + i) * 3, w = ZW[v * 4 + k]; x += S[o] * w; y += S[o + 1] * w; z += S[o + 2] * w; } A[v * 3] = x; A[v * 3 + 1] = y; A[v * 3 + 2] = z; }
    for (let j = 0; j <= FR; j++) for (let i = 0; i <= FC; i++) { const v = (j * W + i) * 3, a = (j * W + max(0, i - 1)) * 3, b = (j * W + min(FC, i + 1)) * 3, c = (max(0, j - 1) * W + i) * 3, d = (min(FR, j + 1) * W + i) * 3, ux = A[b] - A[a], uy = A[b + 1] - A[a + 1], uz = A[b + 2] - A[a + 2], vx = A[d] - A[c], vy = A[d + 1] - A[c + 1], vz = A[d + 2] - A[c + 2]; let x = uz * vy - uy * vz, y = ux * vz - uz * vx, z = uy * vx - ux * vy; x = -x; y = -y; z = -z; const l = hypot(x, y, z) || 1; B[v] = x / l; B[v + 1] = y / l; B[v + 2] = z / l; }
    P.needsUpdate = Q.needsUpdate = true; }

  Object.assign(BM2, { umhangBauen, umhang, KAPSELN });
}

// ---------- Bewegung ----------
// BM2.haltung(F, dt, o): stellt nur Gelenke und Huefte, nie den Ort der Figur. Jede Haltung (stehen, gehen/laufen/rennen, springen, gleiten, hocken, sitzen) liefert Huefte, Fuesse und Winkel, gemischt
// wird mit weichen Gewichten; die Beine rechnet zum Schluss immer eine Zwei-Gelenk-Kette zu den Fuessen. o: tempo (m/s), richtung (Laufrichtung gegen den Blick, + = rechts), luft, vy, gleit, hocken,
// ducken (0..1: holt zum Sprung aus), sitzen ("auto", "motorrad", "stuhl"), telefon, halten ("ding", "pistole", "gewehr"), zielen (Neigung in rad oder null), blick [neigen, drehen], boden (Hoehe), wind (Laufband: Fahrtwind in m/s).
{
  const { sin, cos, PI, abs, hypot, sqrt, max, min, atan2, acos, floor, exp } = Math, { ORT } = BM2;
  const OB = 0.445, UN = 0.442, LMAX = OB + UN - 0.004, KN = 0.098, ARM_O = 0.305, ARM_U = 0.265, HUEFTE = 0.985;
  const nah = (x, ziel, rate, dt) => x + (ziel - x) * (1 - exp(-dt * rate)), kl = v => max(-1, min(1, v)), wickel = a => atan2(sin(a), cos(a));

  // ---- Gang nach Tempo: Doppelschritt sl, Anteil am Boden beta, Aufsetzen xv vor der Huefte, Fussneigung beim Aufsetzen und Abstossen, Ferse hebt ab sr, Hoehe und Hub der Huefte, Knie und Schenkel im Schwung ... ----
  const TAB = { v: [0.6, 1.6, 2.6, 4.6, 9], sl: [0.95, 1.5, 2.15, 3.1, 4.4], beta: [0.66, 0.61, 0.44, 0.29, 0.21], xv: [0.23, 0.37, 0.36, 0.33, 0.3], auf: [0.16, 0.33, 0.2, 0.1, -0.08], ab: [-0.75, -1.05, -1.1, -1.14, -1.2], sr: [0.5, 0.5, 0.42, 0.38, 0.3],
    hoch: [0.972, 0.958, 0.945, 0.928, 0.918], hub: [0.008, 0.017, -0.012, -0.034, -0.03], ob: [0.36, 0.47, 0.64, 0.9, 1.25], so: [0.62, 0.65, 0.62, 0.6, 0.58], kn: [0.85, 1.08, 1.45, 1.88, 2.2], sk: [0.36, 0.34, 0.35, 0.36, 0.36], ke: [0.12, 0.12, 0.32, 0.52, 0.72],
    neig: [0.02, 0.05, 0.1, 0.18, 0.3], dreh: [0.05, 0.09, 0.1, 0.13, 0.17], gegen: [0.04, 0.07, 0.1, 0.16, 0.2], arm: [0.18, 0.37, 0.46, 0.66, 0.96], armv: [0.02, 0.02, -0.05, -0.14, -0.08], ell: [0.24, 0.3, 0.85, 1.5, 1.62], ells: [0.06, 0.16, 0.2, 0.22, 0.28], seit: [0.088, 0.078, 0.062, 0.05, 0.04], schwank: [0.022, 0.022, 0.014, 0.008, 0.005], kipp: [0.03, 0.045, 0.05, 0.05, 0.045] };
  const GANG = Object.entries(TAB).filter(([k]) => k !== "v").map(([k, w]) => [k, mbSanft(TAB.v.map((v, i) => [v, w[i]]))]), gangart = v => { const P = {}; for (const [k, f] of GANG) P[k] = f(v); return P; };
  // Fuss mit Neigung phi, flach laege der Knoechel bei X vor der Huefte: + dreht um die Ferse, - ueber den Ballen, danach ueber die Zehenspitze. -> [vor, Knoechelhoehe, phi, Zehen]
  function fuss(X, phi) { if (phi >= 0) return [X - 0.07 + 0.07 * cos(phi) - KN * sin(phi), 0.07 * sin(phi) + KN * cos(phi), phi, 0]; const p = -phi, z = min(p, 0.62), e = p - z, gx = X + 0.225 - 0.1 * cos(e) + 0.023 * sin(e), gy = 0.023 * cos(e) + 0.1 * sin(e); return [gx - 0.125 * cos(p) + 0.075 * sin(p), gy + 0.125 * sin(p) + 0.075 * cos(p), phi, z]; }
  const standfuss = (s, P) => fuss(P.xv - P.beta * P.sl * s, P.auf * (1 - sst(0, 0.16, s)) + P.ab * max(0, (s - P.sr) / (1 - P.sr)) ** 1.6), hueftHoehe = (u, P) => P.hoch + P.hub * cos(4 * PI * (u - P.beta / 2));
  // Weiche Kurve durch Stuetzpunkte mit vorgegebenen Endsteigungen
  function kurve(q, K, m0, m1) { const n = K.length, M = K.map((k, i) => { if (!i) return m0; if (i === n - 1) return m1; const a = (k[1] - K[i - 1][1]) / (k[0] - K[i - 1][0]), b = (K[i + 1][1] - k[1]) / (K[i + 1][0] - k[0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }); let i = 0; while (i < n - 2 && q > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], t = (q - K[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * K[i][1] + (t3 - 2 * t2 + t) * h * M[i] + (3 * t2 - 2 * t3) * K[i + 1][1] + (t3 - t2) * h * M[i + 1]; }
  // Ein Bein im Doppelschritt (u 0 = setzt auf): am Boden wandert der Fuss gleichmaessig nach hinten, im Schwung laufen Schenkel, Knie und Knoechel durch ihre Hoechstwerte. -> [vor, Hoehe, phi, Zehen, am Boden]
  function schritt(u, P) { u -= floor(u); if (u < P.beta) return [...standfuss(u / P.beta, P), 1]; const q = (u - P.beta) / (1 - P.beta), e = 0.02;
    const w = s => { const [x, y, phi, z] = standfuss(s, P), h = hueftHoehe(s * P.beta, P) - y, l = min(hypot(x, h), LMAX), k = PI - acos(kl((OB * OB + UN * UN - l * l) / (2 * OB * UN))), t = atan2(x, h) + acos(kl((OB * OB + l * l - UN * UN) / (2 * OB * l))); return [t, k, phi - (t - k), z]; };
    const a = w(1), a1 = w(1 - e), b = w(0), b1 = w(e), f = (1 - P.beta) / (P.beta * e), m = (x, y, g) => max(-g, min(g, (x - y) * f)), t = kurve(q, [[0, a[0]], [P.so, P.ob], [1, b[0]]], m(a[0], a1[0], 3), m(b1[0], b[0], 2.5)), k = max(0.04, kurve(q, [[0, a[1]], [P.sk, P.kn], [0.86, P.ke], [1, b[1]]], m(a[1], a1[1], 7), m(b1[1], b[1], 3))), y = kurve(q, [[0, a[2]], [0.3, -0.3], [0.72, 0.04], [1, b[2]]], 0, 0);
    const phi = t - k + y, zeh = a[3] * (1 - sst(0, 0.3, q)), g = 0.125 * sin(phi) - 0.075 * cos(phi) - 0.023 * cos(phi + zeh), tief = min(-0.07 * sin(phi) - KN * cos(phi), g, g + 0.1 * sin(phi + zeh)), hoch = hueftHoehe(u, P) - OB * cos(t) - UN * cos(t - k);
    return [OB * sin(t) + UN * sin(t - k), max(hoch, 0.026 * sst(0, 0.12, q) * sst(1, 0.88, q) - tief), phi, zeh, 0]; }   // Ferse, Ballen und Spitze bleiben im Schwung ueber dem Boden

  // ---- Rechnen mit Drehungen ----
  const Q = () => new THREE.Quaternion(), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), EU = new THREE.Euler(), euler = (q, x, y, z, o = "XYZ") => q.setFromEuler(EU.set(x, y, z, o)), BX = V(), BY = V(), BZ = V(), BM = new THREE.Matrix4(), D = V(), PO = V(), UO = V(), W = V();
  // Kette aus zwei Gliedern (a, b) von 0 nach ziel, Knick Richtung pol. knie: Unterschenkel klappt nach hinten, sonst Unterarm nach vorne. Schreibt die Drehung des oberen Glieds nach q, Rueckgabe = Beugung
  function kette(ziel, pol, a, b, knie, q) { const l = max(0.1, min(a + b - 0.003, ziel.length())); D.copy(ziel).normalize(); PO.copy(pol).addScaledVector(D, -pol.dot(D)).normalize(); const c = kl((a * a + l * l - b * b) / (2 * a * l)); UO.copy(D).multiplyScalar(c).addScaledVector(PO, sqrt(1 - c * c)).normalize(); W.copy(D).addScaledVector(UO, -D.dot(UO)); if (W.lengthSq() < 1e-8) W.copy(PO).multiplyScalar(-1); W.normalize();
    BY.copy(UO).multiplyScalar(-1); BZ.copy(W).multiplyScalar(knie ? 1 : -1); BX.crossVectors(BY, BZ); q.setFromRotationMatrix(BM.makeBasis(BX, BY, BZ)); return PI - acos(kl((a * a + b * b - l * l) / (2 * a * b))); }

  const neu = (F, art) => ({ art, t: Math.random() * 20, phase: Math.random(), v: 0, ri: 0, geh: 0, w: { luft: 0, gleit: 0, hock: 0, sitz: 0, tel: 0, halt: 0, ziel: 0, lauf: 0 }, feder: 0, fv: 0, warLuft: false, vorn: 0, y0: null, vy: 0, fuesse: [null, null], blick: [0, 0], seh: [0, 0], wechsel: 1, faust: 0.4, still: 0 });
  // Masse, nach denen die Haltung rechnet. Andere Figuren (koloss.js) bringen eigene in userData.mass mit: hb halbe Hueftbreite, ao / au Ober- und Unterarm, arm Schulter ab Brustgelenk, rp Brustgelenk ab Huefte, breit / aus Stand,
  // seit Fuesse beim Gehen weiter aussen, weg Arme weiter vom Koerper, buckel nach vorne gebeugt, faust so weit zu im Stehen. Beine und Fuesse sind in Figur-Einheiten bei allen gleich lang, F.scale macht die ganze Figur groesser
  const STD = { hb: 0.092, ao: ARM_O, au: ARM_U, arm: [ORT.armR[0], ORT.armR[1] - ORT.rumpf[1], ORT.armR[2] - ORT.rumpf[2]], rp: [0, ORT.rumpf[1] - HUEFTE, ORT.rumpf[2]], seit: 0, weg: 0, buckel: 0 }, RP = V();
  const q1 = Q(), q2 = Q(), q3 = Q(), qH = Q(), qR = Q(), qA = Q(), p1 = V(), p2 = V(), p3 = V(), pol = V(), WELT = V(), GRIFF_Q = euler(Q(), -PI / 2, 0, 0);

  // Augen: springen ab und zu ein wenig, alle paar Sekunden ein Lidschlag (auch fuer den Fahrer, sitzen.js)
  // Finger einer Hand (n = "L" / "R") schliessen: q 0 = gestreckt, 1 = Faust
  function faust(K, n, q) { const s = n === "R" ? 1 : -1; K["finger" + n].rotation.set(0, 0, -s * (0.12 + 1.3 * q)); K["kuppe" + n].rotation.set(0, 0, -s * (0.2 + 1.55 * q)); K["daumen" + n].rotation.set(-0.25 * q, s * 0.5 * q, -s * (0.1 + 0.62 * q)); }
  function augen(F, dt) { const U = F.userData, K = U.K, Z = U.zustand ??= neu(F, U.bm2);
    Z.auge = (Z.auge ?? 1) - dt; if (Z.auge < 0) { Z.auge = 0.6 + Math.random() * 2.2; Z.sicht = [(Math.random() - 0.5) * 0.14, (Math.random() - 0.5) * 0.34]; } Z.lid = (Z.lid ?? 2) - dt; if (Z.lid < -0.16) Z.lid = Math.random() < 0.15 ? 0.12 : 1.8 + Math.random() * 3.6; const zu2 = Z.lid < 0 ? sin(PI * min(1, -Z.lid / 0.16)) : 0, [ey, ex] = Z.sicht || [0, 0]; Z.ax = nah(Z.ax || 0, ex, 28, dt); Z.ay = nah(Z.ay || 0, ey, 28, dt);
    for (const n of ["L", "R"]) { K["auge" + n].rotation.set(Z.ay, Z.ax, 0, "YXZ"); K["lid" + n].rotation.x = 1.1 * (1 - zu2) + Z.ay * 0.4; } }
  function haltung(F, dt, o = {}) { const U = F.userData, K = U.K, Z = U.zustand ??= neu(F, U.bm2), bat = Z.art === "bat", w = Z.w, MA = U.mass || STD, gross = F.scale.y || 1; dt = min(0.1, max(1e-4, dt)); Z.t += dt; RP.set(...MA.rp);
    const { tempo: vw = 0, luft = false, gleit = false, hocken = false, sitzen = null, telefon = false, halten = null, zielen = null } = o, tempo = vw / gross;
    // ---- Zustand glaetten ----
    F.updateWorldMatrix(true, false); const E = F.matrixWorld.elements, wy = E[13]; if (o.vy !== undefined) Z.vy = o.vy / gross; else if (Z.y0 !== null) Z.vy = nah(Z.vy, max(-25, min(25, (wy - Z.y0) / dt / gross)), 30, dt); Z.y0 = wy;
    Z.v = nah(Z.v, tempo, tempo > Z.v ? 11 : 13, dt); if (Z.v < 0.02) Z.v = 0; const bewegt = tempo > 0.15 && !luft && !gleit && !sitzen; const gehVor = Z.geh; Z.geh = nah(Z.geh, bewegt ? 1 : 0, bewegt ? 13 : 9, dt); if (Z.geh < 0.003) Z.geh = 0;
    let ri = o.richtung || 0; const rueck = abs(ri) > 1.8; if (rueck) ri = wickel(ri + PI); Z.ri = nah(Z.ri, bewegt ? max(-1.2, min(1.2, ri)) : 0, 9, dt);
    w.gleit = nah(w.gleit, gleit ? 1 : 0, gleit ? 6 : 8, dt); w.luft = nah(w.luft, luft && !gleit ? 1 : 0, luft ? 17 : 15, dt); w.hock = nah(w.hock, hocken && !luft ? 1 : 0, 8, dt); w.sitz = nah(w.sitz, sitzen ? 1 : 0, 12, dt); w.tel = nah(w.tel, telefon ? 1 : 0, 6, dt); w.halt = nah(w.halt, halten ? 1 : 0, 9, dt); w.ziel = nah(w.ziel, zielen !== null ? 1 : 0, 12, dt); w.lauf = sst(2, 4.2, Z.v);
    const P = gangart(max(0.6, Z.v)), H = w.hock, S = w.sitz, G = w.gleit, L = w.luft * (1 - G), geh = Z.geh, st = 1 - geh;
    if (bewegt) { if (gehVor < 0.05 && !Z.warLuft) Z.phase = floor(Z.phase * 2) / 2 + P.beta; Z.phase += (rueck ? -1 : 1) * dt * Z.v / (P.sl * (1 - 0.3 * H)); }
    // Sprung: Schwungbein voran; beim Landen geht der Lauf genau dort weiter, die Huefte federt
    if (luft && !Z.warLuft) { const uL = Z.phase - floor(Z.phase); Z.vorn = uL > P.beta * 0.6 && uL < 0.5 + P.beta * 0.6 ? 0 : 1; Z.sprint = Z.v > 2; Z.fall = 0; } if (luft) Z.fall = min(Z.fall ?? 0, Z.vy);
    if (!luft && Z.warLuft) { const a = min(11, -(Z.fall || 0)); Z.fv -= a * (Z.v > 2 ? 0.26 : 0.46); if (Z.v > 1) Z.phase = Z.vorn ? 0.5 : 0; } Z.warLuft = luft;
    Z.fv += (-190 * Z.feder - 19 * Z.fv) * dt; Z.feder = max(-0.42, min(0.05, Z.feder + Z.fv * dt)); const fed = (Z.feder - 0.2 * (o.ducken || 0)) * (1 - L) * (1 - G);
    // Umsehen und Gewicht verlagern im Stehen
    Z.wechsel -= dt; if (Z.wechsel < 0) { Z.wechsel = 2.5 + Math.random() * 4; Z.blick = Math.random() < 0.35 ? [0, 0] : [(Math.random() - 0.6) * 0.16, (Math.random() - 0.5) * 1.1]; } const ruhe = o.ruhig ? 0 : st * (1 - L) * (1 - G) * (1 - 0.6 * S); for (const i of [0, 1]) Z.seh[i] = nah(Z.seh[i], o.blick ? o.blick[i] : Z.blick[i] * ruhe * (1 - w.ziel), 3.2, dt);
    const atem = sin(Z.t * 1.5), last = o.ruhig ? 0 : sst(-0.6, 0.6, sin(Z.t * 0.42)) * 2 - 1, uL = Z.phase, uR = Z.phase + 0.5, sR = cos(2 * PI * uR), mR = cos(2 * PI * (uR - P.beta / 2)), ge = geh * (1 - 0.35 * H);

    // ---- Huefte: Lage und Drehung ----
    const hh = hueftHoehe(uL, P), tief = lerp(0.47, 0.62, geh); let hx = P.schwank * mR * geh + 0.02 * last * st * (1 - H) * (1 - S), hy = lerp(lerp(HUEFTE - 0.012 - 0.004 * abs(last), hh, geh), tief, H) + fed, hz = 0.02 * H; const neig = P.neig * geh * (rueck ? -0.3 : 1);
    let rx = -neig * 0.45 - 0.34 * H + fed * 0.9, ry = P.dreh * sR * ge - Z.ri * 0.75, rz = P.kipp * mR * ge - 0.028 * last * st * (1 - H);
    // sinken lassen, solange ein Standbein sonst zu lang waere
    const beine = [["L", uL, -1], ["R", uR, 1]].map(([n, u, s]) => [n, s, schritt(u, P)]); if (geh > 0) { let zu = 0; for (const [, , [x, y, , , b]] of beine) if (b) { const m = y + sqrt(max(0, (LMAX - 0.012) ** 2 - x * x)); zu = max(zu, hh - m); } Z.zu = nah(Z.zu || 0, zu, 40, dt); hy -= Z.zu * geh * (1 - H); }
    // Luft und Gleiten: Huefte bleibt auf Standhoehe ueber der Figur, beim Gleiten liegt der Koerper
    hy = lerp(hy, HUEFTE, L); hy = lerp(hy, HUEFTE, S); hy = lerp(hy, 1.12, G); hz = lerp(hz, 0.05, G); hx *= (1 - L) * (1 - G) * (1 - S); rx = lerp(lerp(rx, Z.sprint ? -0.1 : -0.04, L), sitzen === "motorrad" ? -0.5 : 0.1, S); rx = lerp(rx, -1.38, G); ry *= (1 - 0.8 * L) * (1 - G) * (1 - S); rz *= (1 - L) * (1 - G) * (1 - S);
    euler(qH, rx, ry, rz, "YXZ"); K.huefte.position.set(hx, hy, hz); K.huefte.quaternion.copy(qH);

    // ---- Fuesse: Ziel des Knoechels im Raum der Figur, Neigung, Auswaertsdrehung ----
    const breit = MA.breit ?? (bat ? 0.142 : 0.108), aus = MA.aus ?? (bat ? 0.24 : 0.17), auf = min(1.3, max(-1.3, Z.vy / 5)), zieh = exp(-((auf / 0.75) ** 2));
    for (const [n, s, [x, y, phi, zeh]] of beine) { const i = s < 0 ? 0 : 1, vorn = Z.vorn === i;
      // Gang entlang der Laufrichtung
      const c = cos(Z.ri), si = sin(Z.ri), seit = s * (lerp(P.seit, 0.1, H) + MA.seit), xx = x * (1 - 0.3 * H); let fx = seit * c + xx * si, fy = y, fz = -xx * c + seit * si, fp = phi, fz2 = zeh, fd = Z.ri * 0.75 + s * 0.07 * (1 - w.lauf);
      // Stehen: Fuesse bleiben in der Welt stehen; dreht oder schiebt sich die Figur zu weit, folgt ein Schritt
      if (st > 0) { const hx0 = s * lerp(breit, 0.15 + MA.seit, H), hz0 = H * (s < 0 ? -0.17 : 0.15), M = F.matrixWorld; WELT.set(hx0, 0, hz0).applyMatrix4(M); const yw = atan2(E[8], E[10]) - s * aus; let f = Z.fuesse[i]; if (!f || geh > 0.4 || L > 0.3 || G > 0.3 || S > 0.3 || hypot(f.x - WELT.x, f.z - WELT.z) > 0.8) f = Z.fuesse[i] = { x: WELT.x, z: WELT.z, w: yw, t: 1 };
        const weg = hypot(f.x - WELT.x, f.z - WELT.z), dreh = abs(wickel(yw - f.w)), and = Z.fuesse[1 - i]; if (f.t >= 1 && (weg > 0.07 || dreh > 0.35) && (!and || and.t >= 1)) Object.assign(f, { t: 0, ax: f.x, az: f.z, aw: f.w }); if (f.t < 1) { f.t = min(1, f.t + dt / 0.26); const k = sst(0, 1, f.t); f.x = lerp(f.ax, WELT.x, k); f.z = lerp(f.az, WELT.z, k); f.w = f.aw + wickel(yw - f.aw) * k; }
        const hub = 0.055 * sin(PI * min(1, f.t)); p1.set(f.x, wy, f.z).applyMatrix4(BM.copy(M).invert()); const ferse = H * (s > 0 ? 0.62 : 0) + 0.12 * max(0, last * -s) * (1 - H), Y = fuss(0, -ferse), k = geh, bogen = 0.05 * sin(PI * k) * min(1, hypot(fx - p1.x, fz - p1.z) / 0.2);
        fx = lerp(p1.x, fx, k); fz = lerp(p1.z - Y[0], fz, k); fy = lerp(Y[1] + hub, fy, k) + (bewegt ? 0 : bogen); fp = lerp(-ferse - hub * 2, fp, k); fz2 = lerp(Y[3], fz2, k); fd = lerp(-wickel(f.w - atan2(E[8], E[10])), fd, k); }
      // Haltungen ohne Boden: Schenkel t, Knie k, abgespreizt a, Fussneigung zum Schienbein
      const frei = (t, k, a, y2, g) => { if (g < 0.002) return; euler(q1, t, 0, s * a, "ZXY"); p1.set(0, -OB, 0).applyQuaternion(q1); euler(q2, t - k, 0, s * a, "ZXY"); p2.set(0, -UN, 0).applyQuaternion(q2); p1.add(p2); p1.x += s * MA.hb; p1.applyQuaternion(qH).add(p3.set(hx, hy, hz)); fx = lerp(fx, p1.x, g); fy = lerp(fy, p1.y, g); fz = lerp(fz, p1.z, g); fp = lerp(fp, rx + t - k + y2, g); fz2 = lerp(fz2, 0, g); fd = lerp(fd, s * 0.08, g); };
      if (L > 0) { if (Z.sprint) { const ab = sst(0.3, -1, auf); vorn ? frei(lerp(1.12, 0.62, ab), lerp(0.85, 0.3, ab), 0.03, 0.05, L) : frei(lerp(-0.5, -0.18, ab), lerp(0.75, 1.15, ab), 0.04, -0.45, L); } else frei((vorn ? 0.95 : 0.55) * zieh + (auf > 0 ? -0.04 : 0.3) * (1 - zieh), (vorn ? 1.35 : 1.25) * zieh + (auf > 0 ? 0.12 : 0.55) * (1 - zieh), 0.08, auf > 0 ? -0.55 * (1 - 0.6 * zieh) : -0.2, L); }
      if (S > 0) sitzen === "motorrad" ? frei(1.45, 1.75, 0.2, 0.1, S) : sitzen === "stuhl" ? frei(1.52, 1.5, 0.1, 0.02, S) : frei(1.36, 1.02, 0.1, -0.12, S); if (G > 0) frei(-0.06 + 0.03 * s, 0.24 - 0.07 * s, 0.07, -0.75, G);
      // Kette Huefte - Knie - Knoechel im Raum der Huefte
      q1.copy(qH).invert(); p1.set(fx, fy, fz).sub(p2.set(hx, hy, hz)).applyQuaternion(q1); p1.x -= s * MA.hb; const ausw = fd + s * lerp(0.1, 0.42, H * st); pol.set(sin(ausw), 0, -cos(ausw)).applyQuaternion(q1); if (G + L > 0.5 || S > 0.5) pol.set(s * 0.1, 0, -1); const kb = kette(p1, pol, OB, UN, true, K["bein" + n].quaternion); K["knie" + n].rotation.set(-kb, 0, 0);
      euler(q2, fp, -fd, 0, "YXZ"); q3.copy(qH).multiply(K["bein" + n].quaternion).multiply(K["knie" + n].quaternion).invert().multiply(q2); K["fuss" + n].quaternion.copy(q3); K["zeh" + n].rotation.set(fz2, 0, 0); }

    // ---- Oberkoerper ----
    const ziehT = -P.gegen * sR * ge, tx = -neig * 0.55 - 0.42 * H + fed * 1.3 + 0.007 * atem * st + (bat ? 0.02 : 0) * st - MA.buckel; let bx = tx, by = ziehT - P.dreh * sR * ge + Z.ri * 0.75 + Z.seh[1] * 0.18 * ruhe, bz = -rz * 1.15;
    bx = lerp(bx, Z.sprint ? -0.12 : -0.06 - 0.12 * zieh, L); bx = lerp(bx, sitzen === "motorrad" ? -0.3 : 0.02, S); bx = lerp(bx, 0.16, G); by = lerp(by, w.ziel > 0.01 && halten === "gewehr" ? -0.35 : by, w.ziel); by *= (1 - G); bz *= (1 - G); K.rumpf.rotation.set(bx, by, bz, "YXZ"); qR.copy(qH).multiply(K.rumpf.quaternion);
    const kopfX = -(rx + bx) * lerp(0.9, 0.62, G) + Z.seh[0] + (zielen || 0) * w.ziel * 0.6 + 0.02 * w.tel, kopfY = -(ry + by) * 0.9 + Z.seh[1]; K.kopf.rotation.set(max(-0.7, min(0.95, kopfX)), max(-1.2, min(1.2, kopfY)), -(rz + bz) * 0.8 + 0.1 * w.tel, "YXZ");

    augen(F, dt);

    // ---- Arme: erst Winkel, dann nach Bedarf zu einem Ziel ----
    const schwung = ge * (rueck ? -0.6 : 1); for (const [n, s, S1] of [["L", -1, -sR], ["R", 1, sR]]) { const a = K["arm" + n], ua = K["unterarm" + n], h = K["hand" + n];
      let ax = lerp(0.04 + (bat ? 0 : 0.03), P.armv, geh) - P.arm * S1 * schwung, ay = lerp(bat ? 0.1 : 0.22, lerp(0.2, 0.42, w.lauf), geh), az = lerp(bat ? 0.24 : 0.13, lerp(bat ? 0.2 : 0.12, bat ? 0.24 : 0.17, w.lauf), geh) + 0.008 * atem * st + MA.weg, el = lerp(bat ? 0.36 : 0.26, P.ell - P.ells * S1, geh), hz2 = 0;
      // Hocken, Landen, Sprung, Gleiten, Sitzen
      ax = lerp(ax, 0.55, H * (1 - 0.5 * geh)); el = lerp(el, 0.9, H * (1 - 0.5 * geh)); ax -= fed * 1.6; az -= fed * 0.9; el -= fed * 1.5; if (L > 0) { const vorn = (Z.vorn === 0) === (s > 0); if (Z.sprint) { ax = lerp(ax, vorn ? 1.05 : -0.95, L); el = lerp(el, vorn ? 1.35 : 0.8, L); az = lerp(az, vorn ? 0.15 : 0.45, L); ay = lerp(ay, 0.3, L); } else { ax = lerp(ax, 0.3 * zieh + (auf > 0 ? 0.5 : 0.1) * (1 - zieh), L); az = lerp(az, 0.75 + (auf > 0 ? 0 : 0.35) * (1 - zieh), L); el = lerp(el, 0.6, L); ay = lerp(ay, 0.15, L); } }
      if (G > 0) { ax = lerp(ax, -0.16, G); ay = lerp(ay, 0, G); az = lerp(az, 1.7, G); el = lerp(el, 0.12, G); } if (S > 0) { ax = lerp(ax, 0.5, S); el = lerp(el, 0.8, S); az = lerp(az, 0.15, S); }
      euler(qA, ax, s * ay, s * az); let beuge = el; const ruf = (ziel, p, g) => { if (g < 0.003) return; p1.copy(ziel); p1.x -= s * MA.arm[0]; p1.y -= MA.arm[1]; p1.z -= MA.arm[2]; const b = kette(p1, p, MA.ao, MA.au, false, q1); qA.slerp(q1, g); beuge = lerp(beuge, b, g); }, inRumpf = (x, y, z) => p2.set(x, y, z).sub(p3.set(hx, hy, hz)).applyQuaternion(q3.copy(qH).invert()).sub(RP).applyQuaternion(q3.copy(K.rumpf.quaternion).invert());
      let hx3 = 0, hy3 = 0; const hoch = H * st * (1 - w.ziel);
      if (hoch > 0.003) { if (s < 0) ruf(inRumpf(-0.24, 0.13, -0.33), pol.set(-0.9, 0.1, 0.4), hoch); else ruf(inRumpf(0.2, 0.56, -0.24), pol.set(0.9, -0.2, 0.5), hoch); hx3 = (s < 0 ? 0.5 : 0.1) * hoch; }
      if (S > 0) { if (sitzen === "stuhl") ruf(p2.set(s * 0.13, -0.06, -0.33), pol.set(s, -0.4, 0.5), S); else if (sitzen === "motorrad") ruf(p2.set(s * 0.3, 0.13, -0.5), pol.set(s, -0.3, 0.2), S); else ruf(p2.set(s * 0.165, 0.2, -0.43), pol.set(s * 0.8, -0.8, 0.1), S); hx3 = lerp(hx3, sitzen === "stuhl" ? 0.2 : 0.35, S); }
      // Handy am rechten Ohr; Gegenstand tragen; zielen mit Pistole (beide Haende) oder Gewehr (Schaft an der Schulter)
      if (s > 0 && w.tel > 0) { ruf(p2.set(0.135, 0.585, -0.055).applyAxisAngle(BY.set(0, 1, 0), K.kopf.rotation.y * 0.7), pol.set(0.75, -0.5, -0.35), w.tel); hy3 = lerp(hy3, -0.35, w.tel); hz2 = lerp(hz2, 0.12, w.tel); }
      const neigung = zielen || 0, tr = w.halt * (1 - w.ziel) * (1 - w.tel), zl = w.ziel; if (halten || w.halt > 0.01) { const lang = halten === "gewehr"; if (s > 0) ruf(lang ? p2.set(0.17, 0.16, -0.2) : p2.set(0.21, 0.1, -0.29), pol.set(0.7, -0.6, 0.5), tr * (halten === "ding" ? 0.85 : 1) * (1 - 0.5 * w.lauf * geh)); else if (lang) ruf(p2.set(-0.1, 0.07, -0.4), pol.set(-0.7, -0.7, 0.2), tr); }
      if (zl > 0.003) { const lang = halten === "gewehr", c = cos(neigung), si = sin(neigung), z = lang ? (s > 0 ? [0.125, 0.335, 0.27] : [0.095, 0.345, 0.55]) : [s > 0 ? 0.03 : -0.005, s > 0 ? 0.43 : 0.405, s > 0 ? 0.46 : 0.45]; if (halten !== "ding" || s > 0) ruf(p2.set(z[0], z[1] + si * z[2], -z[2] * c).applyAxisAngle(BY.set(0, 1, 0), -by * 0.9), pol.set(s * 0.6, -0.8, 0.1), zl); hz2 = lerp(hz2, 0, zl); }
      a.quaternion.copy(qA); ua.rotation.set(beuge, 0, 0); const laufRuhe = -0.1 * w.lauf; h.rotation.set(lerp(hx3 + laufRuhe, 0, zl), s * hy3, s * hz2);
      // Schusswaffe: Lauf beim Zielen genau in Blickrichtung, getragen schraeg nach links unten; Handgelenk und Griff gleichen den Unterarm aus
      if (s < 0) Z.gw = nah(Z.gw || 0, halten === "pistole" || halten === "gewehr" ? 1 : 0, 10, dt); if (Z.gw > 0.003 && (s > 0 || halten === "gewehr")) { const lang = halten === "gewehr"; q3.copy(qR).multiply(qA).multiply(euler(q1, beuge, 0, 0)).invert(); euler(q1, lang ? -0.3 : -0.55, lang ? 0.8 : 0.3, 0, "YXZ").premultiply(qR).slerp(euler(q2, neigung, 0, 0), zl);
        q2.copy(q3).multiply(q1); if (s < 0) q2.multiply(euler(qA, 0, 0, 1.25)); h.quaternion.slerp(q2.multiply(euler(qA, PI / 2, 0, 0)), 0.85 * Z.gw); if (s > 0 && U.griff) U.griff.quaternion.copy(GRIFF_Q).slerp(q2.copy(h.quaternion).invert().multiply(q3).multiply(q1), Z.gw); } else if (s > 0 && U.griff) U.griff.quaternion.copy(GRIFF_Q);
      // Finger: locker, Faust beim Laufen (Batman immer etwas), um den Griff
      const griff = s > 0 ? max(w.halt, w.tel * 0.7) : max(halten === "gewehr" ? w.halt : 0, halten === "pistole" ? zl : 0), f = max(griff * 0.92, G * 0.95, S * (sitzen && sitzen !== "stuhl" ? 0.85 : 0.25), (1 - G) * max(MA.faust ?? (bat ? 0.45 : 0.24), geh * (bat ? 0.9 : lerp(0.35, 0.8, w.lauf)), L * 0.7)) * (s < 0 ? 1 - 0.8 * hoch : 1 - 0.4 * hoch); const k = "faust" + n; Z[k] = nah(Z[k] ?? f, f, 10, dt); const q = Z[k]; faust(K, n, q); }
    // Umhang
    if (U.cape && !o.ohneUmhang) BM2.umhang(F, dt, { gleit, luft, boden: sitzen && sitzen !== "motorrad" ? wy + HUEFTE - 0.13 : o.boden, lehne: sitzen && sitzen !== "motorrad" ? 0.2 : 0, wind: o.wind ? [0, o.wind] : null }); }

  // Wie figurPose in figur.js: tempo m/s, sprung = true in der Luft. Weitere Angaben (gleit, hocken, telefon, halten ...) aus F.userData.soll
  const pose = (F, dt, tempo = 0, sprung = false) => haltung(F, dt, { ...F.userData.soll, tempo, luft: sprung === true });
  // Beim Hinsetzen, Teleport oder nach einer Pause: Zustand und Umhang neu
  const frisch = F => { F.userData.zustand = null; if (F.userData.cape) F.userData.cape.da = false; };

  // ---- Fertige Figur: art "bat" oder "bruce". Netze werden je Art einmal gebaut, jede Figur bekommt ihr eigenes Skelett ----
  const VORLAGE = {}, GRIFF_AB = [-0.012, -0.072, -0.012];   // Griff in der rechten Hand: Lauf (-z) entlang der Finger
  function netze(art) { if (!VORLAGE[art]) { const S = BM2.sammler(); if (art === "bat") { BM2.ruestung(S); BM2.kopfBat(S); } else { BM2.anzug(S); BM2.kopfBruce(S); } VORLAGE[art] = S.backen(); } return VORLAGE[art]; }
  function holen(art = "bat") { const g = new THREE.Group(), { gelenke: K, skel } = BM2.skelett(g); BM2.anziehen(g, netze(art), skel); const griff = new THREE.Group(); griff.position.set(...GRIFF_AB); griff.rotation.x = -PI / 2; K.handR.add(griff);
    g.name = art === "bat" ? "Batman 2" : "Bruce Wayne 2"; const alt = {}; for (const n of ["kopf", "rumpf", "armL", "armR", "unterarmL", "unterarmR", "beinL", "beinR", "knieL", "knieR"]) alt[n] = K[n];
    g.userData = { ...alt, phase: 0, bm2: art, K, griff, augen: 1.72, groesse: 1.86 }; if (art === "bat") g.userData.cape = BM2.umhangBauen(g, K); haltung(g, 1 / 60, { ruhig: true, ohneUmhang: true }); return g; }

  Object.assign(BM2, { haltung, pose, frisch, netze, holen, gangart, schritt, kette, HUEFTE, augen, faust });
}
