// Batverse – Bausatz fuer Automaten und Tresore (Nicolas 2026-12-24: "3D-Ueberarbeitung der Automaten, Tresore etc."): Studio-Spiegelung fuer Innenraeume,
// gerundete Quader, Oberflaechen (gebuersteter Stahl, Hammerschlaglack), Schrauben, Handraeder und Zahlenschloesser.
// Teil der Seite Batverse (klassisches Skript, Reihenfolge in spiel.html und werkstatt/index.html). Beim Laden wird nichts aus anderen Dateien gebraucht;
// zur Laufzeit: canvasTex, rng, renderer (basis.js), mbSammler und Teile aus fahrzeuge/modellbau.js. Koordinaten: Front -z, Boden y 0.
"use strict";
const GB = { env: null, m: new Map(), g: new Map() };
// Spiegelung: dunkler Raum mit Leuchtfeldern an der Decke, warmen Lampen und bunten Lichtern auf Augenhoehe. Ohne Umgebung sind Chrom und Stahl fast schwarz.
function gbEnv() {
  if (GB.env) return GB.env;
  const W = 512, H = 256, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), r = rng(41);
  const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, "#6f7074"); v.addColorStop(0.4, "#a6a29a"); v.addColorStop(0.485, "#8b857c"); v.addColorStop(0.5, "#34322f"); v.addColorStop(0.6, "#4a4641"); v.addColorStop(1, "#26241f"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  g.filter = "blur(3px)"; for (const [x, y, w, h, a] of [[40, 34, 96, 40, 1], [190, 28, 60, 34, 0.9], [300, 38, 110, 36, 1], [446, 26, 54, 44, 0.85]]) { g.fillStyle = `rgba(255,250,240,${a})`; g.fillRect(x, y, w, h); }   // Leuchtfelder
  g.filter = "blur(2px)"; for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,${205 + r() * 35},${140 + r() * 50},${0.6 + r() * 0.4})`; g.beginPath(); g.arc(r() * W, 88 + r() * 22, 2 + r() * 2.5, 0, 7); g.fill(); }
  g.filter = "blur(4px)"; for (let i = 0; i < 18; i++) { g.fillStyle = ["rgba(255,120,110,.4)", "rgba(255,205,110,.6)", "rgba(120,165,255,.4)", "rgba(250,250,255,.7)"][i % 4]; g.fillRect(r() * W, 120 + r() * 10, 5 + r() * 12, 8 + r() * 14); }
  g.filter = "none"; const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer); GB.env = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose(); return GB.env;
}
// Gemeinsame Materialien (einmal je Name): ein Automat mehr kostet keine neuen Materialien
function gbMat(name, bau) { let m = GB.m.get(name); if (!m) { m = bau(); GB.m.set(name, m); } return m; }
const gbStd = (c, o = {}, e = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.2, ...(e ? { envMap: gbEnv(), envMapIntensity: e } : {}), ...o });
const gbLack = (c, o = {}, e = 0.9) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.42, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08, envMap: gbEnv(), envMapIntensity: e, ...o });
const gbM = {   // haeufige Oberflaechen
  chrom: () => gbMat("chrom", () => gbStd(0xeef0f2, { metalness: 1, roughness: 0.09 }, 1.25)), stahl: () => gbMat("stahl", () => gbStd(0xc2c6ca, { metalness: 0.95, roughness: 0.3, map: gbBuerste(), roughnessMap: gbBuerste() }, 1.15)),
  gold: () => gbMat("gold", () => gbStd(0xe9b64a, { metalness: 1, roughness: 0.2 }, 1.2)), messing: () => gbMat("messing", () => gbStd(0xc79a4b, { metalness: 0.95, roughness: 0.32 }, 1.1)),
  schwarz: () => gbMat("schwarz", () => gbStd(0x0f1012, { roughness: 0.42, metalness: 0.25 }, 0.6)), gummi: () => gbMat("gummi", () => gbStd(0x131313, { roughness: 0.95, metalness: 0 })), filz: () => gbMat("filz", () => gbStd(0x2a2d31, { roughness: 1, metalness: 0, emissive: 0x101113 })),
  glas: () => gbMat("glas", () => new THREE.MeshPhysicalMaterial({ color: 0xdfe8ee, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.13, clearcoat: 1, clearcoatRoughness: 0.02, envMap: gbEnv(), envMapIntensity: 1.4, depthWrite: false })) };
// Muster: Buerststriche (waagrecht) und Hammerschlag (Beulen als Hoehenbild)
function gbTex(name, w, h, malen, rx = 1, ry = 1) { const k = "t:" + name + rx + "," + ry; return gbMat(k, () => { const t = canvasTex(w, h, malen, rx, ry); t.anisotropy = 8; return t; }); }
function gbBuerste() { return gbTex("buerste", 128, 256, (c, w, h) => { const r = rng(9); c.fillStyle = "#ececec"; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y++) { const v = 222 + r() * 33; c.fillStyle = `rgba(${v},${v},${v},.7)`; c.fillRect(0, y, w, 1); } for (let i = 0; i < 90; i++) { const v = r() < 0.5 ? 170 : 255; c.fillStyle = `rgba(${v},${v},${v},.16)`; c.fillRect(r() * w, r() * h, 20 + r() * 70, 1); } }); }
function gbHammer(rx = 3, ry = 6) { return gbTex("hammer", 256, 256, (c, w, h) => { const r = rng(17); c.fillStyle = "#808080"; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const x = r() * w, y = r() * h, q = 4 + r() * 8; for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q); g.addColorStop(0, "rgba(225,225,225,.5)"); g.addColorStop(0.7, "rgba(120,120,120,.16)"); g.addColorStop(1, "rgba(50,50,50,0)"); c.fillStyle = g; c.fillRect(x + dx - q, y + dy - q, q * 2, q * 2); } } }, rx, ry); }
// Quader mit rundum gerundeten Kanten (Radius r, n Stufen je Rundung), gemerkt je Groesse
function gbRund(w, h, d, r = 0.01, n = 2) {
  const key = [w, h, d, r, n].map(v => (+v).toFixed(4)).join(); let g = GB.g.get(key); if (g) return g; r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  const S = 2 * n + 1, hs = 0.5 / S, bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r; g = new THREE.BoxGeometry(1, 1, 1, S, S, S).toNonIndexed(); const P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let nx = x - Math.sign(x) * hs, ny = y - Math.sign(y) * hs, nz = z - Math.sign(z) * hs; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    P.setXYZ(i, bx * Math.sign(x) + nx * r, by * Math.sign(y) + ny * r, bz * Math.sign(z) + nz * r); N.setXYZ(i, nx, ny, nz); }
  g.clearGroups(); GB.g.set(key, g); return g;
}
// Rahmen (Rechteck mit rechteckigem Loch, Ecken gerundet) in der Tiefe d, Mitte bei 0
function gbRahmen(w, h, iw, ih, d, r = 0.02, b = 0.004) { const Rr = (s, w, h, r) => { const a = w / 2, c = h / 2; s.moveTo(-a + r, -c); s.lineTo(a - r, -c); s.quadraticCurveTo(a, -c, a, -c + r); s.lineTo(a, c - r); s.quadraticCurveTo(a, c, a - r, c); s.lineTo(-a + r, c); s.quadraticCurveTo(-a, c, -a, c - r); s.lineTo(-a, -c + r); s.quadraticCurveTo(-a, -c, -a + r, -c); return s; };
  const s = Rr(new THREE.Shape(), w, h, r); s.holes.push(Rr(new THREE.Path(), iw, ih, Math.min(r, iw / 4, ih / 4) * 0.7)); return new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 5 }).translate(0, 0, -d / 2 + b); }
// Lochplatte: Rechteck w x h mit rundem Loch (Radius q), Tiefe d
function gbLochplatte(w, h, q, d, b = 0.008) { const a = w / 2, c = h / 2, s = new THREE.Shape([new THREE.Vector2(-a, -c), new THREE.Vector2(a, -c), new THREE.Vector2(a, c), new THREE.Vector2(-a, c)]), l = new THREE.Path(); l.absarc(0, 0, q, 0, Math.PI * 2, true); s.holes.push(l);
  return new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 40 }).translate(0, 0, -d / 2 + b); }
// Drehkoerper wie mbDreh, Profil [Radius, Lage] in beliebiger Richtung (LatheGeometry braucht die Lage steigend, sonst liegt die Aussenseite innen)
function gbDreh(P, achse = "z", seg = 32) { return mbDreh(P[0][1] > P[P.length - 1][1] ? P.slice().reverse() : P, achse, seg); }
// Handrad aus n Speichen mit Kugelgriffen, Achse nach vorne (-z); S = Sammler, x/y/z = Nabe, R = Laenge der Speichen
function gbHandrad(S, m, x, y, z, R, n = 5, kranz = true) { S.put(m, gbDreh([[0, 0.075], [0.026, 0.07], [0.034, 0.055], [0.034, 0.03], [0.05, 0.02], [0.058, 0], [0.058, -0.012]], "z", 28), x, y, z);
  for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + 0.3, c = Math.cos(a), s = Math.sin(a); S.put(m, mbStab([x + c * 0.02, y + s * 0.02, z - 0.045], [x + c * R, y + s * R, z - 0.062], 0.0095, 12)); S.put(m, new THREE.SphereGeometry(0.019, 16, 12), x + c * R, y + s * R, z - 0.062); }
  if (kranz) S.put(m, new THREE.TorusGeometry(R * 0.72, 0.0105, 10, 44), x, y, z - 0.057); }
// Zahlenschloss: Drehknopf mit Skala 0 bis 95 und Marke; Durchmesser 2 q
function gbZahlenschloss(S, x, y, z, q = 0.055) {
  const skala = gbMat("skala", () => gbStd(0xffffff, { map: canvasTex(256, 256, (c, w) => { c.fillStyle = "#101114"; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2); c.strokeStyle = "#f2f2ee"; c.fillStyle = "#f2f2ee"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "bold 17px Arial"; for (let k = 0; k < 100; k++) { c.save(); c.rotate(k / 100 * Math.PI * 2); c.lineWidth = k % 5 ? 1.2 : 2.6; c.beginPath(); c.moveTo(0, -122); c.lineTo(0, k % 5 ? -112 : -104); c.stroke(); if (k % 10 === 0) c.fillText(String(k), 0, -90); c.restore(); } }), metalness: 0.3, roughness: 0.35 }, 0.7));
  S.put(gbM.chrom(), gbDreh([[q * 1.18, 0], [q * 1.18, 0.01], [q * 1.08, 0.014], [q * 1.02, 0.01]], "z", 40), x, y, z); S.put(skala, new THREE.CircleGeometry(q, 40).rotateY(Math.PI), x, y, z - 0.013);
  S.put(gbM.chrom(), gbDreh([[q * 0.5, 0.012], [q * 0.5, 0.034], [q * 0.44, 0.04], [0, 0.041]], "z", 32), x, y, z); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; S.put(gbM.chrom(), new THREE.CylinderGeometry(0.0022, 0.0022, 0.022, 5).rotateX(Math.PI / 2), x + Math.cos(a) * q * 0.505, y + Math.sin(a) * q * 0.505, z - 0.024); }
  S.put(gbMat("marke", () => gbStd(0xd02a20, { roughness: 0.4 })), new THREE.CircleGeometry(0.008, 3, -Math.PI / 2).rotateY(Math.PI), x, y + q * 1.34, z - 0.002); }
// Schraube (Senkkopf) bzw. Niete, Achse nach vorne
function gbNiete(S, m, x, y, z, r = 0.008) { S.put(m, new THREE.SphereGeometry(r, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 1, 0.55), x, y, z); }
