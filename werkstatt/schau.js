// Werkstatt – Anmeldung der Schauplaetze (manor-fassade.js, manor-innen.js, strasse-neu.js, ubahn-neu.js, wald-neu.js, flammen-neu.js) und ihre Lampen. Seit dem Umbau (2026-12-28) steht immer nur ein Objekt da:
// neuPlatz merkt sich nur die Angaben, gezeigt wird ein einzelner Teil davon ueber orte.js (wkPlatz). Angaben: art = Kuerzel; ort { id: [x, z, Halbmesser] }; bauen(id) -> D mit D.g, D.alt, D.neu,
// D.lampen = [[x, y, z, Farbe, Staerke, Weite], ...]; schritt(D, dt, id) = Bewegung je Bild; sicht { id: { ziel, breite, von, licht } }; text { id }; fuss { id: [[Knopf, { x, y, z, yaw }], ...] }
"use strict";
const SCHAU_DA = {}, SCHAU_LP = { pool: null, n: 6 };
function neuPlatz(P) { return SCHAU_DA[P.art] = { sicht: {}, text: {}, fuss: {}, D: {}, ...P }; }
// Punktlichter: feste Anzahl (jede Aenderung der Anzahl laesst alle Shader neu bauen), sie wandern zu den naechsten Lampen des Orts
function schauLampen(lampen, dt) { if (!lampen || !lampen.length) return; const c = camera.position, pool = SCHAU_LP.pool || (SCHAU_LP.pool = Array.from({ length: SCHAU_LP.n }, () => { const l = new THREE.PointLight(0xffe2b8, 0, 12, 1.6); l.userData.q = null; scene.add(l); return l; }));
  const L = lampen.map(l => [l, (l[0] - c.x) ** 2 + (l[1] - c.y) ** 2 + (l[2] - c.z) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, pool.length).map(q => q[0]), k = Math.min(1, dt * 6);
  for (const p of pool) if (p.userData.q && !L.includes(p.userData.q)) { p.intensity -= p.intensity * k + dt; if (p.intensity <= 0.05) { p.intensity = 0; p.userData.q = null; } }
  for (const l of L) { const p = pool.find(p => p.userData.q === l) || pool.find(p => !p.userData.q); if (!p) continue; if (p.userData.q !== l) { p.userData.q = l; p.position.set(l[0], l[1], l[2]); p.color.setHex(l[3]); p.distance = l[5]; } p.intensity += (l[4] - p.intensity) * k; } }
