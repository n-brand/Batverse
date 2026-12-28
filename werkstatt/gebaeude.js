// Werkstatt – ein Gotham-Gebaeude aus den unveraenderten Spieldateien bauen (nach den Gotham-Dateien des Spiels und gotham-shim.js, das nur den gewaehlten Ort uebrig laesst).
// wgBauen(id) laesst die Bauaufgabe des Spiels (Casino, Praesidium, Orte oder Parkhaus) am Stueck laufen, sammelt alles Neue in einer Gruppe und gibt dazu die Bewegung zurueck (Neon, Batsignal, Uhr).
"use strict";
// Casino: nur die Baustelle BS-02 (gotham/stadt.js: x -1300, z -620, 60 x 50 m), statt die ganze Stadtliste zu laden
gbstList = function () { const r = [[-1330, -645], [-1270, -645], [-1270, -595], [-1330, -595]], poly = r.map(([x, z]) => GOT.toGame(x, z)), cx = poly.reduce((a, p) => a + p[0], 0) / 4, cz = poly.reduce((a, p) => a + p[1], 0) / 4;
  return [{ id: "BS-02", poly, h: 0, wohl: 0.95, bezirk: "Uptown", cx, cz, cell: 0, gate: 0 }]; };
GBST.done = true;   // Baustellen-Aufgabe laeuft hier nicht; die Orte warten sonst darauf
function wgBauen(id) { const vor = new Set(scene.children), v0 = VEH.length, [name, fertig] = { "BS-02": ["CAS", () => CAS.done], gcpd: ["GCPD", () => GCPD.done], "parkhaus-1": ["GPK", () => GPK.done] }[id] || ["GORT", () => GORT.done];
  const task = TILES.tasks.find(t => t.step.toString().includes(name + ".done")); if (!task) throw new Error("Bauaufgabe " + name + " fehlt"); for (let i = 0; i < 20000 && !fertig(); i++) task.step(); if (!fertig()) throw new Error("Bauaufgabe " + name + " wird nicht fertig");
  for (const v of VEH.slice(v0)) { if (v.lazy) vehReal(v); v.g.position.set(v.x, v.y || 0, v.z); v.g.rotation.set(0, v.h, 0); v.g.visible = true; }   // Streifenwagen, Verwahrstelle, Ausstellung
  const g = new THREE.Group(); g.name = id; for (const o of [...scene.children]) if (!vor.has(o) && !o.userData.platte && !o.isLight) g.add(o);
  const [fx, fz] = WG_FRONT[id], o = GOTHAM.orte.find(q => q.id === id), a = (o ? o.d : 50) / 2 + (id === "gcpd" ? 14 : 5);
  return { g, fuss: { x: fx * a, y: 0.05, z: fz * a, yaw: Math.atan2(fx, fz) }, schritt: () => { if (name === "CAS" && typeof casinoStep === "function") casinoStep(); if (name === "GCPD" && typeof gcpdStep === "function") gcpdStep(); } }; }
