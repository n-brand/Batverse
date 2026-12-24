// Batverse – Tag und Nacht, unter der Erde
// Teil der Seite sachen/batverse/ (klassisches Skript, Reihenfolge in index.html; gemeinsame Namen ueber den globalen Bereich)
"use strict";

// ===================== Tag und Nacht =====================
let night = 0, nightTarget = 0, under = 0;                                   // under: 1 = unter der Erde (Tiefgarage), Sonne/Himmel aus, Kunstlicht an
const SUN_DAYC = new THREE.Color(0xfff2d6), SUN_NIGHTC = new THREE.Color(0x7f9ce8);
let daemmer = 1;   // 0 bei Sonnenauf- und -untergang: Sonne und Mond stehen sich gegenueber, das gerichtete Licht wechselt dort ausgeblendet die Seite (tageszeit.js; sprang vorher in einem Bild um 163 Grad)
function applyNight() {
  scene.background.copy(SKY_DAY).lerp(SKY_NIGHT, night);
  scene.fog.color.copy(scene.background);
  sun.color.copy(SUN_DAYC).lerp(SUN_NIGHTC, night);
  const aus = typeof LICHT_AUS !== "undefined" ? LICHT_AUS.k : 0;   // Stromausfall unten (N15, gotham-unterstrasse.js): nur solange man in einer unteren Strasse ist (k > 0)
  sun.intensity = lerp(2.4, 0.5, night) * (1 - under) * (1 - 0.9 * aus) * daemmer;
  hemi.intensity = lerp(1.0, 0.16, night) * (1 - 0.8 * under) * (1 - 0.85 * aus);
  cave.intensity = 1.1 * under * (1 - 0.9 * aus);
  mat.facade.emissiveIntensity = night * 1.2;
  if (mat.gateLamp) mat.gateLamp.emissiveIntensity = 0.15 + night * 2.6;
}
applyNight();
// Hoehlenlichter (Review 2026-12-24, A11): three.js rechnet jedes Punktlicht der Szene fuer jeden Bildpunkt mit, auch bei Staerke 0; die 28 Lichter der Hoehlen, Garagen und Tunnel
// kosteten darum auch draussen 27 % der Bildzeit. Sie sind jetzt nur noch Vorlagen ausserhalb der Szene (caveLights: Ort, Farbe, Reichweite, userData.I). LP.N echte Lichter bleiben immer
// in der Szene (gleiche Zahl, sonst uebersetzt three.js alle Materialien neu) und stehen an den naechsten Vorlagen; beim Wechsel blendet das alte aus und das neue ein.
// 9 = alle Lichter der unteren Batcave-Ebene (mit 7 blieb die hintere Wand dunkel); gemessen am Manor: 28 Lichter ca. 31 ms je Bild, 9 ca. 20 ms, 0 ca. 18,5 ms
const LP = { N: TILES.mobile ? 5 : 9, L: null, war: new THREE.Vector3(1e9, 0, 0) };
function hoehlenLicht(dt) {
  if (!LP.L) LP.L = Array.from({ length: LP.N }, () => { const l = new THREE.PointLight(0xffffff, 0, 20, 1.6); l.userData.v = null; l.userData.k = 0; scene.add(l); return l; });
  for (const l of caveLights) if (l.parent) { l.userData.P = l.getWorldPosition(new THREE.Vector3()); l.parent.remove(l); }   // auch spaeter gebaute (Bereiche)
  if (under < 0.001) { for (const q of LP.L) q.intensity = 0; return; }
  const c = camera.position, sprung = LP.war.distanceTo(c) > 25; LP.war.copy(c);
  for (const l of caveLights) l.userData.w = l.userData.P.distanceTo(c) - l.distance * 0.6 + (Math.abs(l.userData.P.y - c.y) > 6.5 ? 14 : 0) - (LP.L.some(q => q.userData.v === l) ? 5 : 0);   // eigenes Geschoss zuerst; wer schon leuchtet, bleibt bis 5 m laenger
  const wahl = [...caveLights].sort((a, b) => a.userData.w - b.userData.w).slice(0, LP.N), frei = wahl.filter(l => !LP.L.some(q => q.userData.v === l));
  for (const q of LP.L) { const u = q.userData; if (!wahl.includes(u.v)) { u.k = sprung ? 0 : Math.max(0, u.k - dt / 0.4); if (u.k <= 0) { u.v = frei.shift() || null; u.k = u.v && sprung ? 1 : 0; } } else u.k = Math.min(1, u.k + dt / 0.4);
    const v = u.v; if (!v) { q.intensity = 0; continue; } q.position.copy(v.userData.P); q.color.copy(v.color); q.distance = v.distance; q.decay = v.decay; q.intensity = v.userData.I * under * u.k; }
}
