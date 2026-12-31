// Batverse – Bausatz fuer fein modellierte Fahrzeuge und Gegenstaende (Spectre 2, Panzer 2, Kampfjet 2, Tisch-Gegenstaende, Waffen): glatte Kurven, Spiegelung,
// Teile sammeln und je Material zu einem Netz zusammenfassen, Quader mit Fase, konvexe Koerper, Profile, Drehteile, Staebe und Rohre, Tarnmuster (Nicolas 2026-12-24)
// Teil der Seite Batverse (klassisches Skript nach kern/basis.js, Reihenfolge in spiel.html und werkstatt/index.html; gemeinsame Namen ueber den globalen Bereich)
// Koordinaten wie ueberall: x rechts, y hoch, vorne = -z (f = vorne, z = -f).
"use strict";

// ---- Bauen in Stuecken ----
// Ein Bauplan als Generator (function* ...T, yield = hier darf eine Pause sein) laeuft auf zwei Arten: mbLauf baut ihn in einem Zug fertig (Werkstatt, Vorschaubilder), das Spiel baut ihn ueber
// viele Bilder verteilt (fahrzeuge/nahfern.js), damit nichts stockt. mbStuecke macht aus dem Generator die gewohnte Baufunktion; der Generator bleibt als .T daran
const mbLauf = G => { let r = G.next(); while (!r.done) r = G.next(); return r.value; };
const mbStuecke = T => Object.assign((...a) => mbLauf(T(...a)), { T });

// ---- Kurven ----
// Kubischer B-Spline mit festen Enden (n Punkte, Parameter u 0 .. n - 3): schreibt die 4 Gewichte nach N, Rueckgabe = erster beteiligter Punkt.
// Flaechen daraus sind kruemmungsstetig (keine Kanten in den Spiegelungen).
function mbBasis(u, n, N) {
  const k = Math.max(0, Math.min(n - 4, Math.floor(u))), e = n - 3; N[0] = 1;
  for (let j = 1; j <= 3; j++) { let sv = 0;
    for (let r = 0; r < j; r++) { const R = Math.min(e, k + r + 1) - u, L = u - Math.max(0, k + 1 - j + r), t = N[r] / (R + L); N[r] = sv + R * t; sv = L * t; }
    N[j] = sv; }
  return k;
}
// Natuerlicher kubischer Spline durch Stuetzpunkte [[x, y] ...] (x steigend oder fallend)
function mbKurve(T) {
  const P = T.slice().sort((a, b) => a[0] - b[0]), n = P.length, h = [], a = [], c = new Array(n).fill(0), l = [1], mu = [0], z = [0], b = [], d = [];
  for (let i = 0; i < n - 1; i++) h[i] = P[i + 1][0] - P[i][0];
  for (let i = 1; i < n - 1; i++) { a[i] = 3 * ((P[i + 1][1] - P[i][1]) / h[i] - (P[i][1] - P[i - 1][1]) / h[i - 1]); l[i] = 2 * (P[i + 1][0] - P[i - 1][0]) - h[i - 1] * mu[i - 1]; mu[i] = h[i] / l[i]; z[i] = (a[i] - h[i - 1] * z[i - 1]) / l[i]; }
  for (let i = n - 2; i >= 0; i--) { c[i] = (z[i] || 0) - (mu[i] || 0) * c[i + 1]; b[i] = (P[i + 1][1] - P[i][1]) / h[i] - h[i] * (c[i + 1] + 2 * c[i]) / 3; d[i] = (c[i + 1] - c[i]) / (3 * h[i]); }
  return x => { let i = 0; while (i < n - 2 && x > P[i + 1][0]) i++; const t = Math.max(P[0][0], Math.min(P[n - 1][0], x)) - P[i][0]; return P[i][1] + t * (b[i] + t * (c[i] + t * d[i])); };
}
// Nullstelle einer monotonen Funktion durch Halbieren
const mbNull = (fn, a, b, k = 20) => { const sa = Math.sign(fn(a)) || 1; for (let i = 0; i < k; i++) { const m = (a + b) / 2; if (Math.sign(fn(m)) === sa) a = m; else b = m; } return (a + b) / 2; };
const mbLin = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

// ---- Nummernschilder ----
// Nicolas 2026-12-30: "die Option haben Nummernschilder auszubenden - und wieder einzublenden - im Schowroom ... nur ohne nummernschild - in der werkstatt per default einblenden". Schild und Halter tragen userData.schild am Werkstoff, dadurch sind sie
// eigene Netze: mbSchild(m) kennzeichnet einen eigenen Werkstoff, mbHalter(m) liefert den gekennzeichneten Zwilling eines gemeinsamen, mbSchilder(g, an) blendet sie ein oder aus und liefert ihre Anzahl
const MB_HALTER = new WeakMap(), MB_NUMMER = new Map(), mbSchild = m => { m.userData.schild = 1; return m; };
const mbHalter = m => { let k = MB_HALTER.get(m); if (!k) { const u = m.userData; m.userData = {}; k = m.clone(); m.userData = u; k.userData = { ...u, schild: 1 }; MB_HALTER.set(m, k); } return k; };   // userData flach uebernehmen: clone() macht aus Verweisen auf andere Werkstoffe und Bilder sonst tote Kopien
const mbSchilder = (g, an) => { let n = 0; g.traverse(o => { if (o.isMesh && o.material.userData && o.material.userData.schild) { o.visible = an; n++; } }); return n; };
// Fertiges Schild fuer neue Fahrzeuge: weiss mit blauem Streifen links (streifen 2 = beidseitig), Mitte (x, y, f), w = Neigung (Oberkante zum Wagen hin), ry = Drehung um die Hochachse, hoch = Hoehe / Breite, vorn = schaut nach vorne, b = Breite, halter = Werkstoff des Rahmens dahinter, zier = silberne Tafel mit schraeger Schrift und gruen-weiss-roter Linie statt Nummer. Aufschrift neutral, keine echten Kennzeichen
function mbNummer(A, text, { x = 0, y, f, w = 0, ry = 0, vorn = false, b = 0.52, hoch = 0.213, halter, streifen = 1, zier = false }) { const key = text + streifen + zier + hoch; if (!MB_NUMMER.has(key)) MB_NUMMER.set(key, mbSchild(M(0xffffff, { roughness: 0.42, map: canvasTex(1024, Math.round(1024 * hoch), (c, W, H) => { c.fillStyle = zier ? "#d4d3d0" : "#eceeef"; c.fillRect(0, 0, W, H); if (zier) { c.fillStyle = "#1a1b1e"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "italic 800 104px Arial, Helvetica, sans-serif"; const b2 = c.measureText(text).width; c.fillText(text, W / 2, H / 2 - 10); ["#1f8a4c", "#f4f4f2", "#c8242b"].forEach((q, i) => { c.fillStyle = q; c.fillRect(W / 2 - b2 / 2 + b2 * i / 3, H / 2 + 50, b2 / 3, 9); }); return; } c.textAlign = "center"; c.textBaseline = "middle"; if (streifen) { c.fillStyle = "#1c4fb8"; c.fillRect(0, 0, 78, H); if (streifen > 1) c.fillRect(W - 78, 0, 78, H); c.fillStyle = "#f2f5fa"; c.font = "800 44px Arial, Helvetica, sans-serif"; c.fillText("GC", 39, H - 44); }
    c.strokeStyle = "#1a1c20"; c.lineWidth = 6; c.strokeRect(5, 5, W - 10, H - 10); const x0 = streifen ? 96 : 20, x1 = W - (streifen > 1 ? 96 : 20); c.fillStyle = "#15171b"; c.font = `800 ${Math.round(H * 0.77)}px 'Arial Narrow', Arial, Helvetica, sans-serif`; const k = Math.min(1, (x1 - x0 - 40) / c.measureText(text).width); c.translate((x0 + x1) / 2, H / 2 + 8); c.scale(k, 1); c.fillText(text, 0, 0); }) })));
  const h = b * hoch, drehen = o => (vorn ? o.rotateX(w) : o.rotateX(-w)).rotateY(ry).translate(x, y, -f); A.geoZu(MB_NUMMER.get(key), drehen(vorn ? new THREE.PlaneGeometry(b, h).rotateY(Math.PI) : new THREE.PlaneGeometry(b, h))); if (halter) A.geoZu(mbHalter(halter), drehen(mbQuader(b + 0.014, h + 0.014, 0.012, 0.004).clone().translate(0, 0, vorn ? 0.0075 : -0.0075))); }

// ---- Wappenform auf der Haube ----
// Nicolas 2026-12-30: "mach beim urus und beim revuelto anstatt der kreis auf der haube den umriss des lambo logo - also schildform". Nur die Form: schwarzes Feld mit goldenem Rand, bewusst ohne Zeichen und Schrift.
// mbWappen(A, p, n, h): p = Mitte auf dem Blech, n = Normale dort (beide [x, y, z]), h = Hoehe in m, stoffe = [Rand, Feld] statt Gold und Schwarz; das Schild steht entlang des Blechs aufrecht
const MB_WAPPEN = [[0, 0.497], [0.21, 0.481], [0.35, 0.45], [0.418, 0.42], [0.446, 0.385], [0.452, 0.34], [0.444, 0.24], [0.41, 0.1], [0.35, -0.06], [0.265, -0.21], [0.155, -0.35], [0.062, -0.45], [0.024, -0.482], [0, -0.49]]; let MB_GOLD = null;
function mbWappen(A, p, n, h = 0.07, stoffe) { const g = stoffe || (MB_GOLD = MB_GOLD || (() => { const e = mbUmgebung(renderer, "studio"), m = M(0xf2c04c, { metalness: 0.85, roughness: 0.3, envMap: e, envMapIntensity: 1.35, emissive: 0x6b4a10, emissiveIntensity: 0.35 }), q = new THREE.MeshPhysicalMaterial({ color: 0x08080a, metalness: 0.2, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.03, envMap: e, envMapIntensity: 0.6 }); m.userData.env0 = 1.35; q.userData.env0 = 0.6; return [m, q]; })()), Z = new THREE.Vector3(...n).normalize(), Y = new THREE.Vector3(0, 1, 0).addScaledVector(Z, -Z.y).normalize(), L = new THREE.Matrix4().makeBasis(Y.clone().cross(Z), Y, Z).setPosition(...p), ring = (k, r = 0) => { const R = [...MB_WAPPEN, ...MB_WAPPEN.slice(1, -1).reverse().map(([x, y]) => [-x, y])], c = [0, 0.06]; return R.map(([x, y]) => { const l = Math.hypot(x - c[0], y - c[1]); return [(c[0] + (x - c[0]) * (1 - r / l)) * h * k, (c[1] + (y - c[1]) * (1 - r / l)) * h * k]; }); }, V = P => P.map(q => new THREE.Vector2(...q)), aussen = new THREE.Shape(V(ring(1))), t = h * 0.045; aussen.holes.push(new THREE.Path(V(ring(1, 0.062)).reverse())); const kontur = (sh, d, b) => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 4 }); A.geoZu(g[0], kontur(aussen, t * 1.6, t * 0.35).translate(0, 0, -t).applyMatrix4(L)); A.geoZu(g[1], kontur(new THREE.Shape(V(ring(1, 0.055))), t, t * 0.2).translate(0, 0, -t * 0.75).applyMatrix4(L)); }

// ---- Spiegelung ----
// Kleine gemalte Umgebung (Himmel, Wolken, Waldrand, Kies) fuer Lack, Chrom und Glas; nachts gedimmt (mbLicht). Das Spiel hat sonst keine Umgebungsspiegelung,
// ohne sie wirkt Metall stumpf. Je Renderer einmal gebaut (die Vorschaubilder in ui/vorschau.js haben einen eigenen).
// art "aussen" (Fahrzeuge) oder "studio" (Gegenstaende, Waffen: neutrales Licht von oben mit hellen Flaechen, faerbt das Metall nicht blau)
const MB_ENV = new Map();
function mbUmgebung(R = renderer, art = "aussen") {
  if (!MB_ENV.has(R)) MB_ENV.set(R, {}); const E = MB_ENV.get(R); if (E[art]) return E[art];
  const W = 512, H = 256, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), r = rng(77);
  if (art === "studio") { const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, "#d9d8d4"); v.addColorStop(0.3, "#9a9b9c"); v.addColorStop(0.5, "#5d5f61"); v.addColorStop(0.56, "#4a4947"); v.addColorStop(1, "#262524"); g.fillStyle = v; g.fillRect(0, 0, W, H);
    g.filter = "blur(4px)"; for (const [x, y, w, h, a] of [[40, 34, 96, 46, 1], [196, 26, 60, 60, 0.95], [318, 38, 110, 40, 1], [462, 30, 40, 64, 0.9], [120, 96, 36, 22, 0.7], [270, 100, 44, 16, 0.6], [410, 98, 30, 22, 0.7]]) { g.fillStyle = `rgba(255,253,248,${a})`; g.fillRect(x, y, w, h); } g.filter = "none"; }
  else {
  let v = g.createLinearGradient(0, 0, 0, H / 2); v.addColorStop(0, "#2f67a8"); v.addColorStop(0.5, "#79b0df"); v.addColorStop(0.86, "#d9e9f6"); v.addColorStop(1, "#fbf6ea"); g.fillStyle = v; g.fillRect(0, 0, W, H / 2 + 1);
  g.filter = "blur(5px)"; for (let i = 0; i < 22; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.5})`; g.beginPath(); g.ellipse(r() * W, 30 + r() * 65, 20 + r() * 55, 3 + r() * 8, 0, 0, 7); g.fill(); } g.filter = "none";
  v = g.createLinearGradient(0, H / 2, 0, H); v.addColorStop(0, "#2a3823"); v.addColorStop(0.12, "#4a5a36"); v.addColorStop(0.4, "#8b8268"); v.addColorStop(1, "#6b6350"); g.fillStyle = v; g.fillRect(0, H / 2, W, H / 2);
  g.filter = "blur(2px)"; g.fillStyle = "#24351f"; g.beginPath(); g.moveTo(0, H / 2 + 3); for (let x = 0; x <= W; x += 4) g.lineTo(x, H / 2 - 5 - 2.5 * Math.sin(x * 0.0491) - 1.5 * Math.sin(x * 0.1473 + 1)); g.lineTo(W, H / 2 + 3); g.fill(); g.filter = "none";   // Waldrand, weich (Zacken saehe man im Lack)
  }
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(R), env = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose(); E[art] = env;
  return env;
}
// Tag/Nacht: haengt als onBeforeRender an jedem Netz mit Spiegelung oder Leuchten (Werkstatt hat kein night/under: dann Tag)
function mbLicht(R, S, K, geo, mat) {
  const m = mat || this.material, u = m.userData, n = typeof night === "number" ? night : 0, un = typeof under === "number" ? under : 0;
  if (u.env0) m.envMapIntensity = u.env0 * (1 - (u.ab ?? 0.88) * n) * (1 - 0.6 * un);   // u.ab = Absenkung bei Nacht
  if (u.em) m.emissiveIntensity = u.em[0] + (u.em[1] - u.em[0]) * Math.max(n, un * 0.8);
}

// ---- Teile ----
const mbE = new THREE.Euler(), mbQ = new THREE.Quaternion(), mbM = new THREE.Matrix4(), mbP = new THREE.Vector3(), mbS = new THREE.Vector3(1, 1, 1), mbY = new THREE.Vector3(0, 1, 0);
// Normalen ohne Laenge (duenne Lippen, an denen sich Ober- und Unterseite aufheben) sind auf der Grafikkarte ungueltig und werden zu weissen Flecken, zuerst gesehen in der Bodenspiegelung des Showrooms: dort gilt die Richtung der Flaeche.
// Mit Index bekommen die betroffenen Ecken eigene Punkte, die andere Seite behaelt ihre
function mbNormalenHeil(o) { const I = o.index, A = o.attributes, N = A.normal.array, P = A.position.array, leer = i => !(N[i * 3] ** 2 + N[i * 3 + 1] ** 2 + N[i * 3 + 2] ** 2 > 1e-6), n = N.length / 3; let i = 0; while (i < n && !leer(i)) i++; if (i === n) return o;
  const F = (a, b, c) => { const q = (k, j) => P[k * 3 + j] - P[a * 3 + j], x = q(b, 1) * q(c, 2) - q(b, 2) * q(c, 1), y = q(b, 2) * q(c, 0) - q(b, 0) * q(c, 2), z = q(b, 0) * q(c, 1) - q(b, 1) * q(c, 0), l = Math.hypot(x, y, z); return l > 1e-12 ? [x / l, y / l, z / l] : [0, 1, 0]; };
  if (!I) { for (; i < n; i++) if (leer(i)) { const t = i - i % 3; N.set(F(t, t + 1, t + 2), i * 3); } return o; }
  const L = Array.from(I.array), dazu = [], nor = []; for (let t = 0; t < L.length; t += 3) { const T = [L[t], L[t + 1], L[t + 2]]; if (!T.some(leer)) continue; const f = F(...T); T.forEach((k, j) => { if (leer(k)) { L[t + j] = n + dazu.length; dazu.push(k); nor.push(...f); } }); }
  for (const k in A) { const a = A[k], w = a.itemSize, z = new a.array.constructor((n + dazu.length) * w); z.set(a.array); dazu.forEach((q, j) => { for (let c = 0; c < w; c++) z[(n + j) * w + c] = k === "normal" ? nor[j * 3 + c] : a.array[q * w + c]; }); o.setAttribute(k, new THREE.BufferAttribute(z, w, a.normalized)); } o.setIndex(L); return o; }
// Sammler: put(material, geometrie, x, y, z, rx, ry, rz) legt ein Teil ab, fertig(gruppe) macht je Material ein Netz.
// material.userData.tarn = { k, y0 }: Tarnmuster ueber alle Teile gelegt (k = Kachel in m, Flaechen je nach Richtung) und unten Staub (y0 = Hoehe der Gruppe ueber dem Boden)
function mbSammler() {
  const T = new Map();
  const put = (m, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const o = geo.index ? geo.toNonIndexed() : geo.clone(); if (!o.attributes.normal) o.computeVertexNormals(); mbNormalenHeil(o);
    for (const k of Object.keys(o.attributes)) if (!["position", "normal", "uv"].includes(k)) o.deleteAttribute(k);
    if (!o.attributes.uv) o.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(o.attributes.position.count * 2), 2)); o.clearGroups();
    o.applyMatrix4(mbM.compose(mbP.set(x, y, z), mbQ.setFromEuler(mbE.set(rx, ry, rz)), mbS)); if (!T.has(m)) T.set(m, []); T.get(m).push(o); return o;
  };
  // dasselbe Teil auch links (x gespiegelt)
  const beide = (m, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = put(m, geo, x, y, z, rx, ry, rz).clone(), P = o.attributes.position, N = o.attributes.normal, U = o.attributes.uv;
    for (let i = 0; i < P.count; i++) { P.setX(i, -P.getX(i)); N.setX(i, -N.getX(i)); }
    for (let i = 0; i < P.count; i += 3) for (const A of [P, N, U]) for (let c = 0; c < A.itemSize; c++) { const a = A.array, p = (i + 1) * A.itemSize + c, q = (i + 2) * A.itemSize + c, v = a[p]; a[p] = a[q]; a[q] = v; }
    T.get(m).push(o); };
  const fertig = (par, schatten = () => true) => { const out = [];
    for (const [m, L] of T) { const geo = mergeGeometries(L, false); if (m.userData.tarn) mbTarnUV(geo, m.userData.tarn); const o = new THREE.Mesh(geo, m); o.castShadow = !m.transparent && schatten(m); o.receiveShadow = !m.transparent && !m.isMeshBasicMaterial;
      if (m.userData.env0 || m.userData.em) o.onBeforeRender = mbLicht; par.add(o); out.push(o); }
    T.clear(); return out; };
  return { put, beide, fertig };
}
// Tarnmuster-Lage (je Dreieck nach der staerksten Richtung) und Staub von unten (Punktfarben)
function mbTarnUV(geo, { k, y0 = 0, staub = [0.45, 1.5], ton = [1.25, 1.12, 0.92] }) {
  const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, C = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i += 3) { let nx = 0, ny = 0, nz = 0; for (let j = 0; j < 3; j++) { nx += N.getX(i + j); ny += N.getY(i + j); nz += N.getZ(i + j); } nx = Math.abs(nx); ny = Math.abs(ny); nz = Math.abs(nz);
    for (let j = i; j < i + 3; j++) { const x = P.getX(j), y = P.getY(j) + y0, z = P.getZ(j); ny >= nx && ny >= nz ? U.setXY(j, x / k, z / k) : nx >= nz ? U.setXY(j, z / k + 0.37, y / k) : U.setXY(j, x / k + 0.61, y / k);
      const s = 1 - sst(staub[0], staub[1], y); C[j * 3] = lerp(1, ton[0], s); C[j * 3 + 1] = lerp(1, ton[1], s); C[j * 3 + 2] = lerp(1, ton[2], s); } }
  geo.setAttribute("color", new THREE.BufferAttribute(C, 3));
}
// Konvexer Koerper aus ebenen Flaechen (je 3 und mehr Punkte [x, y, z] der Reihe nach); die Aussenseite wird vom Schwerpunkt aus bestimmt
function mbVielflach(flaechen, mitte) {
  if (!mitte) { let n = 0; mitte = [0, 0, 0]; for (const F of flaechen) for (const p of F) { n++; for (let k = 0; k < 3; k++) mitte[k] += p[k]; } mitte = mitte.map(v => v / n); }
  const pos = [];
  for (const F of flaechen) { const [a, b] = F, c = F[2], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const aus = (uy * vz - uz * vy) * (a[0] - mitte[0]) + (uz * vx - ux * vz) * (a[1] - mitte[1]) + (ux * vy - uy * vx) * (a[2] - mitte[2]) >= 0;
    for (let i = 1; i < F.length - 1; i++) aus ? pos.push(...a, ...F[i], ...F[i + 1]) : pos.push(...a, ...F[i + 1], ...F[i]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); return geo;
}
// Quader mit gefasten Kanten (b = Fase): die Kanten fangen Licht, wirkt aus Metall statt aus Pappe. Gleiche Groessen werden nur einmal gerechnet
const MB_Q = new Map();
function mbQuader(w, h, d, b = 0.012) {
  const key = [w, h, d, b].map(v => v.toFixed(4)).join(); let g = MB_Q.get(key); if (g) return g;
  b = Math.min(b, w * 0.45, h * 0.45, d * 0.45); const H = [w / 2, h / 2, d / 2], F = [];
  const p = (ax, s, u, v) => { const a1 = (ax + 1) % 3, a2 = (ax + 2) % 3, q = [0, 0, 0]; q[ax] = s * H[ax]; q[a1] = u * (H[a1] - b); q[a2] = v * (H[a2] - b); return q; };
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { F.push([p(ax, s, -1, -1), p(ax, s, 1, -1), p(ax, s, 1, 1), p(ax, s, -1, 1)]);
    const a1 = (ax + 1) % 3; for (const t of [-1, 1]) F.push([p(ax, s, t, -1), p(ax, s, t, 1), p(a1, t, 1, s), p(a1, t, -1, s)]); }   // Kante zwischen den Seiten ax/s und a1/t
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) F.push([p(0, x, y, z), p(1, y, z, x), p(2, z, x, y)]);
  g = mbVielflach(F, [0, 0, 0]); MB_Q.set(key, g); return g;
}
// Profil in (vorne, hoch) quer ueber x0 .. x1, mit Fase und Durchbruechen
function mbPrisma(pts, x0, x1, b = 0.012, loecher = []) { const sh = new THREE.Shape(); pts.forEach(([f, y], i) => i ? sh.lineTo(f, y) : sh.moveTo(f, y)); for (const L of loecher) { const q = new THREE.Path(); L.forEach(([f, y], i) => i ? q.lineTo(f, y) : q.moveTo(f, y)); sh.holes.push(q); }
  return new THREE.ExtrudeGeometry(sh, { depth: x1 - x0 - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1 }).translate(0, 0, x0 + b).rotateY(Math.PI / 2); }
// Platte in (x, vorne) zwischen y0 und y1, mit Fase
function mbPlatte(pts, y0, y1, b = 0.01) { const sh = new THREE.Shape(); pts.forEach(([x, f], i) => i ? sh.lineTo(x, f) : sh.moveTo(x, f));
  return new THREE.ExtrudeGeometry(sh, { depth: y1 - y0 - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1 }).rotateX(-Math.PI / 2).translate(0, y0 + b, 0); }
// Drehkoerper aus [Radius, Lage entlang der Achse]; achse "x" (nach rechts), "y" (hoch), "z" (Lage = vorne)
function mbDreh(P, achse = "y", seg = 24) { const o = new THREE.LatheGeometry(P.map(([r, a]) => new THREE.Vector2(r, a)), seg); return achse === "x" ? o.rotateZ(-Math.PI / 2) : achse === "z" ? o.rotateX(-Math.PI / 2) : o; }
// Rundstab von p nach q; Rohr durch Punkte
function mbStab(p, q, r, seg = 8) { const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(); return new THREE.CylinderGeometry(r, r, l, seg).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(mbY, d.normalize())).translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); }
function mbRohr(P, r, n = 24, seg = 8) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p))), n, r, seg, false); }
// Nahtlose Tarnung: Grundfarbe und Flecken [Farbe, Schwelle, Rasterweite] aus weichem Rauschen, mit feiner Koernung
const mbTarnung = (...a) => mbLauf(mbTarnungT(...a));
function* mbTarnungT(grund, flecken, seed = 7, N = 256) {
  const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), img = g.createImageData(N, N), D = img.data, r = rng(seed), hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
  const feld = R => { const V = Float32Array.from({ length: R * R }, () => r()), w = t => t * t * (3 - 2 * t); return (x, y) => { const X = x / N * R, Y = y / N * R, i = Math.floor(X), j = Math.floor(Y), a = w(X - i), b = w(Y - j), q = (p, s) => V[((s + R) % R) * R + (p + R) % R]; return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); }; };
  const L = flecken.map(([f, s, R]) => { const A = feld(R), B = feld(R * 2), C = feld(R * 5); return { f: hex(f), s, n: (x, y) => A(x, y) * 0.62 + B(x, y) * 0.28 + C(x, y) * 0.1 }; }), G = hex(grund), fein = feld(64);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (!x && y % 32 === 31) yield; let q = G; const o = (y * N + x) * 4, k0 = 0.9 + 0.12 * fein(x, y) + 0.05 * r(); q = [q[0], q[1], q[2]];
    for (const l of L) { const a = sst(l.s - 0.012, l.s + 0.012, l.n(x, y)); for (let k = 0; k < 3; k++) q[k] += (l.f[k] - q[k]) * a; } for (let k = 0; k < 3; k++) D[o + k] = q[k] * k0; D[o + 3] = 255; }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// Gitter aus Punkten fn(i, j) -> [x, y, z, u, v] als glatte Flaeche (gemeinsame Punkte, weiche Normalen); um = andere Seite sichtbar
function mbGitter(ni, nj, fn, um = false) { const P = [], U = [], I = [], w = nj + 1;
  for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { const p = fn(i, j); P.push(p[0], p[1], p[2]); U.push(p[3] ?? i / ni, p[4] ?? j / nj); }
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = i * w + j, b = a + w; um ? I.push(a, b + 1, a + 1, a, b, b + 1) : I.push(a, a + 1, b + 1, a, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
// Material fuer Gegenstaende mit Spiegelung (env = Staerke, 0 = ohne; Umgebung "studio"), nachts gedimmt
function mbMat(color, o = {}, env = 0, art = "studio") { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...(env ? { envMap: mbUmgebung(renderer, art), envMapIntensity: env } : {}), ...o }); if (env) { m.userData.env0 = env; m.userData.envArt = art; } return m; }
// Vorlage: ein Gegenstand wird je Schluessel nur einmal gebaut, danach geklont (Geometrien und Materialien gemeinsam, nichts waechst beim Wechseln in der Hand)
const MB_VORLAGE = new Map();
function mbVorlage(key, bau) { let v = MB_VORLAGE.get(key); if (!v) MB_VORLAGE.set(key, v = bau()); const g = v.clone(true); g.traverse(o => { if (o.isMesh && [].concat(o.material).some(m => m.userData.env0 || m.userData.em)) o.onBeforeRender = mbLicht; }); return g; }
// Rechteck mit runden Ecken als Form (w x d, Radius r), wahlweise mit Loch; Rahmen und Schalen daraus: mbRahmen(aussen, innen, hoehe) steht auf y 0
function mbRundeck(w, d, r, S = new THREE.Shape()) { const x = w / 2, y = d / 2; S.moveTo(-x + r, -y); S.lineTo(x - r, -y); S.absarc(x - r, -y + r, r, -Math.PI / 2, 0); S.lineTo(x, y - r); S.absarc(x - r, y - r, r, 0, Math.PI / 2); S.lineTo(-x + r, y); S.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); S.lineTo(-x, -y + r); S.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return S; }
function mbRahmen([w, d, r], innen, h, b = 0, seg = 6) { const S = mbRundeck(w, d, r); if (innen) S.holes.push(mbRundeck(...innen, new THREE.Path())); return new THREE.ExtrudeGeometry(S, { depth: h - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: seg }).rotateX(-Math.PI / 2).translate(0, b, 0); }
// Feine Oberflaechen als Relief (Graustufen): "leder" genarbt, "stoff" gewebt, "buerste" gebuerstetes Metall; je einmal gezeichnet
const MB_TEX = new Map();
function mbTex(art, rx = 1, ry = 1) { const key = art + rx + "x" + ry; if (MB_TEX.has(key)) return MB_TEX.get(key); const r = rng(art.length * 97 + 13);
  const t = canvasTex(256, 256, (c, w, h) => { c.fillStyle = "#808080"; c.fillRect(0, 0, w, h);
    if (art === "leder") for (let i = 0; i < 2600; i++) { const v = 90 + r() * 110; c.fillStyle = `rgba(${v},${v},${v},.5)`; c.beginPath(); c.ellipse(r() * w, r() * h, 1.5 + r() * 3.2, 1.2 + r() * 2.2, r() * 3, 0, 7); c.fill(); }
    else if (art === "stoff") { for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const k = ((x + y) / 4) % 2; c.fillStyle = k ? "#a8a8a8" : "#5c5c5c"; c.fillRect(x, y, 4, 4); c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(x, y, k ? 4 : 1, k ? 1 : 4); } c.fillStyle = "rgba(230,230,230,.35)"; for (let k = 0; k < w; k += 32) { c.fillRect(k, 0, 2, h); c.fillRect(0, k, w, 2); } }
    else for (let i = 0; i < 900; i++) { const v = 70 + r() * 140; c.fillStyle = `rgba(${v},${v},${v},.28)`; c.fillRect(r() * w - 60, r() * h, 60 + r() * 200, 0.6 + r()); } }, rx, ry); t.colorSpace = THREE.NoColorSpace; MB_TEX.set(key, t); return t; }
// Nahtloses weiches Rauschen mit Rasterweite Rx x Ry: fn(u, v) fuer u, v in 0 .. 1 -> 0 .. 1
function mbRauschen(Rx, Ry, r) { const V = Float32Array.from({ length: Rx * Ry }, () => r()), w = t => t * t * (3 - 2 * t), q = (i, j) => V[((j % Ry + Ry) % Ry) * Rx + (i % Rx + Rx) % Rx]; return (u, v) => { const X = u * Rx, Y = v * Ry, i = Math.floor(X), j = Math.floor(Y), a = w(X - i), b = w(Y - j); return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); }; }
// Holzmaserung (Farbe, laengs = u): Jahrringe als verzogene Baender, feine Fasern, dunkle Poren. hell/dunkel = Farben, ringe = Baender je Kachel
const mbHolz = (...a) => mbLauf(mbHolzT(...a));
function* mbHolzT(hell, dunkel, rx = 1, ry = 1, ringe = 9, seed = 5) { const key = ["holz", hell, dunkel, rx, ry, ringe, seed].join(); if (MB_TEX.has(key)) return MB_TEX.get(key);
  const N = 512, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), img = g.createImageData(N, N), D = img.data, r = rng(seed), A = mbRauschen(2, 5, r), B = mbRauschen(5, 13, r), F = mbRauschen(10, 256, r), G = mbRauschen(28, 512, r), P = mbRauschen(40, 200, r), H = [16, 8, 0].map(k => hell >> k & 255), K = [16, 8, 0].map(k => dunkel >> k & 255);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (!x && y % 32 === 31) yield; const u = x / N, v = y / N, t = (v * ringe + A(u, v) * 3.2 + B(u, v) * 0.7) % 1, ring = t < 0.8 ? t / 0.8 : (1 - t) / 0.2, f = F(u, v) * 0.6 + G(u, v) * 0.4, k = Math.min(1, Math.max(0, 0.12 + ring * ring * 0.55 + (f - 0.5) * 0.7)), po = P(u, v) > 0.86 ? 0.72 : 1, o = (y * N + x) * 4;
    for (let i = 0; i < 3; i++) D[o + i] = lerp(H[i], K[i], k) * po; D[o + 3] = 255; }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; MB_TEX.set(key, t); return t; }
// Weiche Kurve ohne Ueberschwingen durch [[x, y] ...] mit steigendem x (monotone kubische Hermite-Stuecke)
function mbSanft(P) { const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d[i] = (P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]); m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) { const a = P[i][0] - P[i - 1][0], b = P[i + 1][0] - P[i][0]; m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (a + b) / ((2 * b + a) / d[i - 1] + (b + 2 * a) / d[i]); }
  return x => { let i = 0; while (i < n - 2 && x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = Math.max(0, Math.min(1, (x - P[i][0]) / h)), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h * m[i + 1]; }; }
// Runder Koerper aus Stationen [f, Mitte, Hoehe, Breite] (weich verbunden, Querschnitt Superellipse mit Exponent k): Schaefte, Griffe. Laengs nach vorne (f = -z, Mitte = y);
// hoch = true: f nach unten (y = -f), Mitte und Hoehe entlang z (z. B. Pistolengriff). UV in Metern (laengs, rundum)
function mbLoft(T, { n = 24, m = 28, k = 2.6, hoch = false } = {}) { const K = [1, 2, 3].map(i => mbSanft(T.map(q => [q[0], q[i]]))), f0 = T[0][0], f1 = T[T.length - 1][0], e = 2 / k, pot = v => Math.sign(v) * Math.abs(v) ** e;
  const p = (f, a, r = 1) => { const x = K[2](f) / 2 * pot(Math.cos(a)) * r, v = K[0](f) + K[1](f) / 2 * pot(Math.sin(a)) * r; return hoch ? [x, -f, v] : [x, v, -f]; }, w = j => j / m * Math.PI * 2;
  return mergeGeometries([mbGitter(n, m, (i, j) => { const f = lerp(f0, f1, i / n); return [...p(f, w(j)), f, j / m * 0.28]; }, !hoch), mbGitter(1, m, (i, j) => [...p(f0, w(j), 1 - i), 0, 0], hoch), mbGitter(1, m, (i, j) => [...p(f1, w(j), 1 - i), 0, 0], !hoch)].map(g => g.toNonIndexed())); }
// Grobe Fassung fuer die Ferne: alle Netze einer Gruppe zu einem, Punkte auf ein Raster q (m) gezogen, zusammengefallene Dreiecke weg, Materialfarben als Punktfarben (userData.mittel bei Texturen)
let MB_GROB = null;
function mbGrob(o, q = 0.006) { o.updateMatrixWorld(true); const P = [], N = [], C = [], inv = o.matrixWorld.clone().invert(), M = new THREE.Matrix4(), v = new THREE.Vector3(), R = new THREE.Matrix3();
  o.traverse(m => { if (!m.isMesh || (m.material.transparent && m.material.opacity < 0.3)) return; const g = m.geometry, A = g.attributes.position, B = g.attributes.normal, ix = g.index, n = ix ? ix.count : A.count, c = m.material.userData.mittel || m.material.color; M.multiplyMatrices(inv, m.matrixWorld); R.getNormalMatrix(M);
    for (let i = 0; i < n; i += 3) { const t = []; for (let j = 0; j < 3; j++) { const k = ix ? ix.getX(i + j) : i + j; v.fromBufferAttribute(A, k).applyMatrix4(M); t.push([Math.round(v.x / q), Math.round(v.y / q), Math.round(v.z / q), k]); } const eq = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2]; if (eq(t[0], t[1]) || eq(t[1], t[2]) || eq(t[0], t[2])) continue;
      for (const [x, y, z, k] of t) { P.push(x * q, y * q, z * q); v.fromBufferAttribute(B, k).applyMatrix3(R).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); } } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  if (!MB_GROB) MB_GROB = mbMat(0xffffff, { vertexColors: true, metalness: 0.45, roughness: 0.48 }, 0.5); const e = new THREE.Mesh(geo, MB_GROB); e.onBeforeRender = mbLicht; const r = new THREE.Group(); r.add(e); return r; }
