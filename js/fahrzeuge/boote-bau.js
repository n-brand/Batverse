// Batverse - Bauplaene der Boote (aus hoehle/hoehle-unten.js, fahrzeuge/boote.js und gotham/gotham-schiffe.js herausgeloest, 2026-12-27: der Showroom der Werkstatt fotografiert sie auch). Nur Funktionen, nichts wird beim Laden gebaut.
// Alle Boote: Wasserlinie auf y 0, vorne = -z. bauBoot() und bauSchnellboot() -> Gruppe, bauUBoot() -> { g, prop } (Schraube dreht mit der Fahrt)
"use strict";
// Rumpf als Loft aus Querschnitten wie beim Spectre (Nicolas 2026-11-16 "Schiffe zu eckig - Regel wie beim Rolls Spectre"): Stationen alle L/80,
// Querschnitt mit runder Kimm, Bug spitz zulaufend (Wurzelkurve) mit hochgezogenem Vorfuss, Heck abgerundet; weich schattiert (mergeVertices). Vorne = -z, y relativ zur Wasserlinie.
// o: { L, W, keel (y Kiel), split (y Farbwechsel), deck (y Deck), bow (Laenge Bugzulauf), stern (Laenge Heckrundung), sheer (Deckanstieg am Bug), lower, upper (Materialien) }
function shipHull(g, o) {
  const hw = f => { const ub = Math.max(0, (f - (o.L / 2 - o.bow)) / o.bow), us = Math.max(0, ((-o.L / 2 + o.stern) - f) / o.stern); return Math.max(0.25, o.W / 2 * Math.sqrt(Math.max(0, 1 - ub ** 1.6)) * Math.sqrt(1 - 0.45 * us * us)); };
  const keel = f => { const ub = Math.max(0, (f - (o.L / 2 - o.bow)) / o.bow); return o.keel + (o.split - o.keel) * 0.85 * ub * ub; };
  const dk = f => { const ub = Math.max(0, (f - (o.L / 2 - o.bow * 1.4)) / (o.bow * 1.4)); return o.deck + o.sheer * ub * ub; };
  const n = 80, st = [], up = [];
  for (let i = 0; i <= n; i++) { const f = -o.L / 2 + o.L * i / n, h = hw(f), yb = keel(f), rb = Math.min(h * 0.9, (o.split - o.keel) * 0.6, o.W * 0.12), p = [[0, yb]];
    for (let k = 0; k <= 5; k++) { const a = -Math.PI / 2 + k / 5 * Math.PI / 2; p.push([h - rb + rb * Math.cos(a), yb + rb + rb * Math.sin(a)]); }
    p.push([h, o.split - 0.6], [h, o.split]); st.push([f, p]);
    const yd = dk(f); const e = Math.min(0.25, h * 0.2); up.push([f, [[0, o.split - 0.01], [h - e, o.split - 0.01], [h, o.split + 0.25], [h, o.split + 0.8], [h + 0.02, yd - 0.8], [h + 0.02, yd - 0.25], [h - e, yd], [0, yd]]]); }   // Zwischenpunkte an den Kanten: sonst mittelt mergeVertices die ganze Seite mit Boden/Deck (grauer Streifen)
  for (const [S, m] of [[st, o.lower], [up, o.upper]]) { const mesh = loftIn(g, S.slice().reverse(), m),   /* Reihenfolge umgedreht: sonst zeigen die Flaechen nach innen (Nicolas: man konnte von unten hineinschauen) */ geo = mergeVertices(mesh.geometry); geo.computeVertexNormals(); mesh.geometry = geo; mesh.castShadow = true; mesh.receiveShadow = true; }
  return { hw, dk };
}
// Quader mit runden Kanten (Grundriss gerundet, oben gefast) fuer Aufbauten; Mitte unten bei (x, y, z)
function shipRBox(g, m, x, y, z, w, h, d, r = 1) {
  const sh = new THREE.Shape(), a = w / 2 - r, b = d / 2 - r; sh.moveTo(-a, -d / 2); sh.lineTo(a, -d / 2); sh.quadraticCurveTo(w / 2, -d / 2, w / 2, -b); sh.lineTo(w / 2, b); sh.quadraticCurveTo(w / 2, d / 2, a, d / 2);
  sh.lineTo(-a, d / 2); sh.quadraticCurveTo(-w / 2, d / 2, -w / 2, b); sh.lineTo(-w / 2, -b); sh.quadraticCurveTo(-w / 2, -d / 2, -a, -d / 2);
  const bv = Math.min(r * 0.5, h * 0.2), geo = new THREE.ExtrudeGeometry(sh, { depth: h - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv * 0.8, bevelSegments: 3, curveSegments: 6 });
  geo.rotateX(-Math.PI / 2); geo.translate(x, y + bv, z); const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = true; g.add(o); return o;
}
const shipMat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.2, ...o });

// ---------- Boot (Bootsbox in der Batcave): Rumpf mit Spitze, Kabine, Frontscheibe, Lichter ----------
function bauBoot() { const g = new THREE.Group(), q = (x0, x1, y0, y1, z0, z1, m, wirft = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = wirft; o.receiveShadow = true; g.add(o); return o; };
  const hull = new THREE.Shape(); hull.moveTo(-1.1, 3.0); hull.lineTo(1.1, 3.0); hull.lineTo(1.15, -1.6); hull.lineTo(0, -3.6); hull.lineTo(-1.15, -1.6); hull.closePath();
  const hm = new THREE.Mesh(new THREE.ExtrudeGeometry(hull, { depth: 0.9, bevelEnabled: false }).rotateX(Math.PI / 2), mat.bat); hm.position.y = 0.5; hm.castShadow = true; g.add(hm);
  q(-0.95, 0.95, 0.5, 0.56, -1.4, 2.8, mat.dark, false); q(-0.8, 0.8, 0.56, 1.35, -0.4, 1.0, mat.bat);                                             // Deck, Kabine
  const ws = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.6, 0.06), mat.glass); ws.position.set(0, 1.0, -0.62); ws.rotation.x = -0.5; g.add(ws);
  q(-0.5, 0.5, 0.56, 0.95, 1.4, 2.0, mat.dark); for (const sx of [-0.7, 0.7]) q(sx - 0.12, sx + 0.12, 0.62, 0.72, -2.55, -2.45, mat.glow, false); q(-0.25, 0.25, 0.75, 0.85, 2.98, 3.02, mat.glowRed, false);   // Sitz, Lichter vorne und hinten
  return g; }
// ---------- Schnellboot ----------
function bauSchnellboot() {
  const g = new THREE.Group(), blk = shipMat(0x121316, { roughness: 0.3, metalness: 0.3 }), grey = shipMat(0x2e3238, { roughness: 0.6 }), gold = shipMat(0xd9b24a, { metalness: 0.7, roughness: 0.3 }), seatM = shipMat(0x3a3d42, { roughness: 0.8 }), glass = new THREE.MeshStandardMaterial({ color: 0x9fb8c8, transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.3, side: THREE.DoubleSide });
  const H = shipHull(g, { L: 8, W: 2.5, keel: -0.55, split: 0.12, deck: 0.8, bow: 3.4, stern: 0.4, sheer: 0.3, lower: grey, upper: blk });
  { const sh = new THREE.Shape(), P = []; for (let i = 0; i <= 30; i++) { const f = -4 + 8 * i / 30; P.push([H.hw(f) * 0.92, -f]); } sh.moveTo(-P[0][0], P[0][1]); for (const [x, z] of P) sh.lineTo(-x, z); for (let i = P.length - 1; i >= 0; i--) sh.lineTo(P[i][0], P[i][1]);
    const geo = new THREE.ShapeGeometry(sh); geo.rotateX(Math.PI / 2); geo.translate(0, 0.78, 0); const d = new THREE.Mesh(geo, seatM); d.material.side = THREE.DoubleSide; g.add(d); }   // Deck
  for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 5.6), gold); st.position.set(s * 1.24, 0.55, 0.3); st.rotation.y = s * 0.035; g.add(st); }   // Goldstreifen
  shipRBox(g, grey, 0, 0.78, -0.2, 1.0, 0.7, 0.6, 0.15);                  // Steuerkonsole
  const ws = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.45, 20, 1, true, -1.1, 2.2), glass); ws.position.set(0, 1.55, 0.6); ws.rotation.set(0, Math.PI, 0); ws.scale.set(1, 1, 0.7); g.add(ws);   // gebogene Scheibe
  for (const x of [-0.45, 0.45]) shipRBox(g, seatM, x, 0.78, 0.6, 0.6, 0.55, 0.6, 0.15);   // zwei Sitze
  shipRBox(g, seatM, 0, 0.78, 2.6, 2.0, 0.5, 0.8, 0.2);                  // Heckbank
  for (const x of [-0.5, 0.5]) { shipRBox(g, blk, x, 0.3, 4.15, 0.42, 1.0, 0.5, 0.12); const s = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.3), grey); s.position.set(x, -0.03, 4.2); g.add(s); }   // Aussenborder
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 6), gold); r.rotation.x = Math.PI / 2; r.position.set(s * 0.86, 1.18, -2.2); r.rotation.z = -s * 0.16; g.add(r);
    for (const z of [-3.1, -1.3]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), gold); p.position.set(s * (0.86 - (-2.2 - z) * 0.16), 0.95, z); g.add(p); } }   // Reling am Bug mit Stuetzen
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g;
}
// ---------- U-Boot ----------
function bauUBoot() {
  const g = new THREE.Group(), hullM = shipMat(0x15171a, { roughness: 0.55, metalness: 0.35 }), dark = shipMat(0x0b0c0e, { roughness: 0.6 }), glow = mat.glowOrange;
  const P = []; for (let i = 0; i <= 40; i++) { const t = i / 40, y = 8 - 16 * t; let r; if (y > 5) r = 1.5 * Math.sqrt(Math.max(0, 1 - ((y - 5) / 3) ** 2)); else if (y > -3.5) r = 1.5; else r = 0.22 + 1.28 * Math.cos((y + 3.5) / 4.5 * Math.PI / 2); P.push(new THREE.Vector2(Math.max(0.001, r), y)); } P.push(new THREE.Vector2(0.001, -8));   // Heck geschlossen (offenes Loch, man sah hinein; Review 2026-12-24)
  P.reverse(); const body = new THREE.Mesh(new THREE.LatheGeometry(P, 32), hullM); body.rotation.x = -Math.PI / 2; g.add(body);   // Spitze nach vorne (-z)
  shipRBox(g, hullM, 0, 1.1, -1.6, 0.9, 2.1, 3.4, 0.4);                   // Turm
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.07, 0.7), hullM); f.position.set(s * 1.1, 2.3, -2.2); g.add(f); }   // Tiefenruder am Turm
  for (const a of [0, 1, 2, 3]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.3, 1.1), hullM); f.position.set(0, 0, 6.6); f.rotation.z = a * Math.PI / 2; f.translateY(0.85); g.add(f); }   // Kreuzleitwerk
  const prop = new THREE.Group(); prop.position.set(0, 0, 8.1); { const nabe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.4, 12).rotateX(Math.PI / 2), dark); prop.add(nabe); } for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.75, 0.05), dark); b.position.y = 0.35; const h = new THREE.Group(); h.rotation.z = k / 5 * Math.PI * 2; b.rotation.y = 0.5; h.add(b); prop.add(h); } g.add(prop);
  for (const x of [-0.25, 0.25]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.04), glow); l.position.set(x, 2.6, -3.436); l.rotation.y = -Math.sign(x) * 0.3; g.add(l); }   // Lichter vorne am Turm (steckten darin, nie zu sehen; Review 2026-12-24)
  const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 16), dark); hatch.position.set(0, 3.25, -1.2); g.add(hatch);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return { g, prop };
}
