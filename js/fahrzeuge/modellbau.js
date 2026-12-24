// Batverse – Bausatz fuer fein modellierte Fahrzeuge (Panzer 2, Kampfjet 2): Teile sammeln und je Material zu einem Netz zusammenfassen,
// Quader mit Fase, konvexe Koerper, Profile, Drehteile, Staebe und Rohre, Tarnmuster (Nicolas 2026-12-24)
// Teil der Seite Batverse (klassisches Skript nach modelle.js, Reihenfolge in spiel.html und werkstatt/index.html; gemeinsame Namen ueber den globalen Bereich)
// Koordinaten wie ueberall: x rechts, y hoch, vorne = -z (f = vorne, z = -f).
"use strict";

const mbE = new THREE.Euler(), mbQ = new THREE.Quaternion(), mbM = new THREE.Matrix4(), mbP = new THREE.Vector3(), mbS = new THREE.Vector3(1, 1, 1), mbY = new THREE.Vector3(0, 1, 0);
// Sammler: put(material, geometrie, x, y, z, rx, ry, rz) legt ein Teil ab, fertig(gruppe) macht je Material ein Netz.
// material.userData.tarn = { k, y0 }: Tarnmuster ueber alle Teile gelegt (k = Kachel in m, Flaechen je nach Richtung) und unten Staub (y0 = Hoehe der Gruppe ueber dem Boden)
function mbSammler() {
  const T = new Map();
  const put = (m, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const o = geo.index ? geo.toNonIndexed() : geo.clone(); if (!o.attributes.normal) o.computeVertexNormals();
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
      if (m.userData.env0 || m.userData.em) o.onBeforeRender = sp2Licht; par.add(o); out.push(o); }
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
// Profil in (vorne, hoch) quer ueber x0 .. x1, mit Fase
function mbPrisma(pts, x0, x1, b = 0.012) { const sh = new THREE.Shape(); pts.forEach(([f, y], i) => i ? sh.lineTo(f, y) : sh.moveTo(f, y));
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
function mbTarnung(grund, flecken, seed = 7, N = 256) {
  const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), img = g.createImageData(N, N), D = img.data, r = rng(seed), hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
  const feld = R => { const V = Float32Array.from({ length: R * R }, () => r()), w = t => t * t * (3 - 2 * t); return (x, y) => { const X = x / N * R, Y = y / N * R, i = Math.floor(X), j = Math.floor(Y), a = w(X - i), b = w(Y - j), q = (p, s) => V[((s + R) % R) * R + (p + R) % R]; return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); }; };
  const L = flecken.map(([f, s, R]) => { const A = feld(R), B = feld(R * 2), C = feld(R * 5); return { f: hex(f), s, n: (x, y) => A(x, y) * 0.62 + B(x, y) * 0.28 + C(x, y) * 0.1 }; }), G = hex(grund), fein = feld(64);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let q = G; const o = (y * N + x) * 4, k0 = 0.9 + 0.12 * fein(x, y) + 0.05 * r(); q = [q[0], q[1], q[2]];
    for (const l of L) { const a = sst(l.s - 0.012, l.s + 0.012, l.n(x, y)); for (let k = 0; k < 3; k++) q[k] += (l.f[k] - q[k]) * a; } for (let k = 0; k < 3; k++) D[o + k] = q[k] * k0; D[o + 3] = 255; }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// Gitter aus Punkten fn(i, j) -> [x, y, z, u, v] als glatte Flaeche (gemeinsame Punkte, weiche Normalen); um = andere Seite sichtbar
function mbGitter(ni, nj, fn, um = false) { const P = [], U = [], I = [], w = nj + 1;
  for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { const p = fn(i, j); P.push(p[0], p[1], p[2]); U.push(p[3] ?? i / ni, p[4] ?? j / nj); }
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = i * w + j, b = a + w; um ? I.push(a, b + 1, a + 1, a, b, b + 1) : I.push(a, a + 1, b + 1, a, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
