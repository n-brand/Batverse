// Batverse – Zusammenfassen, Start der Schleife, ?debug
// Teil der Seite sachen/batverse/ (klassisches Skript, Reihenfolge in index.html; gemeinsame Namen ueber den globalen Bereich)
"use strict";

// Statische Quader/Zylinder je Material zu einem Netz zusammenfassen (weniger Zeichenaufrufe)
const UNDERGROUND = [];
{ const tM = performance.now();                                         // Messung (Leistung 2026-11-15): LOADT.merge
  for (const m of mergeWorldStatic(scene)) if (m.name === "Untergrund") UNDERGROUND.push(m);   // mergeWorldStatic: kern/bereiche.js
  if (window.LOADT) LOADT.merge = Math.round(performance.now() - tM); }
// Untergrund oben ausblenden (Nicolas 2026-11-13: "wenn man oben ist, Hoehlen/Batcave entladen"): sichtbar nur, wenn die Kamera unter dem Gelaende ist,
// "Von unten" an ist oder die Kamera naeher als 150 m und tiefer als 60 m ueber dem Boden bzw. Meer an einem Zugang ist (Waterfall Exit, Westweg-Tunnel, Silo, Garagenrampe, Meerestunnel; sonst saehe man
// durch die Oeffnung ins Leere). Spart oben ca. 0,2-0,8 ms und 50-120 Zeichenaufrufe.
// auch bewegliche Gruppen ganz unter der Erde (Drehscheibe, Tore und Geraete der Batcave; Fahrzeuge regelt fahren.js). The Bat und die Boote stehen am Anfang in der Hoehle, kommen aber hinaus:
// sie zaehlen nach ihrem Ort (UG_FAHRT). Review 2026-12-24: sie waren draussen unsichtbar, ebenso alle Helikopter nach einem Besuch in der Hoehle (die stehen beim Start noch bei 0/0/0, ihre
// Sichtbarkeit setzen heliPolizei und heliStand)
const UG_FAHRT = [];
{ const bb = new THREE.Box3(), c = new THREE.Vector3(); for (const o of scene.children) { if (!o.userData.dynamic || VEH.some(v => v.g === o) || FLYS.some(F => F !== BAT_FLY && F.g === o)) continue; bb.setFromObject(o); if (bb.isEmpty()) continue; bb.getCenter(c); if (bb.max.y < terrainH(c.x, c.z) - 1.5 && seaD(c.x, c.z) < -40) (o === BAT_FLY.g || BOATS.some(b => b.g === o) ? UG_FAHRT : UNDERGROUND).push(o); } }
const UG_PORTALS = [[-107, -186], [HF_XP, HF_CZ], [SILO.x, SILO.z], ...SEA_TUNNEL.slice(-2)];   // Meerestunnel nur am Ausgang zur Bucht   // Garagenrampe nur, solange ihre Klappe offen ist (GRAMP.f)
let ugVis = true, siloTor = null;
scene.onBeforeRender = (r, sc, cam) => { const p = cam.position, boden = terrainH(p.x, p.z), ab = Math.max(boden, SEA_Y); gHideStep(cam);   // Gotham-Zellen weit weg aus (gotham-gelaende.js)
  siloTor ??= gates.find(t => t.name === "Rasenklappe (Silo)");
  const want = belowView || p.y < boden - 0.5 || (typeof inGothamG === "function" && p.y < GOT.STR - 2 && inGothamG(p.x, p.z) && !!dkInRoom(p.x, p.y, p.z)) ||   // Gotham: Raum unter Strassenhoehe zaehlt auch, wo das Gelaende ausgeschnitten ist (Geheimbasis unter dem Strassengraben)
    (p.y < ab + 60 && (GRAMP.f > 0.01 && (p.x - 15.5) ** 2 + (p.z - 30) ** 2 < 22500 || UG_PORTALS.some(([x, z]) => (p.x - x) ** 2 + (p.z - z) ** 2 < 22500))) ||   // nur nah (150 m) und tief (bis 60 m ueber Boden oder Meer)
    (!!siloTor && siloTor.open > 0.01 && (p.x - SILO.x) ** 2 + (p.z - SILO.z) ** 2 < 160000);   // offenes Silo: auch beim Wegfliegen darueber (400 m)
  if (want !== ugVis) { ugVis = want; for (const m of UNDERGROUND) m.visible = want; }
  for (const o of UG_FAHRT) { const q = o.position; o.visible = ugVis || q.y > terrainH(q.x, q.z) - 1.5; } };
// Ladebildschirm, bis die ganze Stadt steht (Nicolas 2026-11-15: bis die Baustellen stehen; Review 2026-12-24, E2: er ging nach 30 s weg, die Stadt war erst nach ca. 70 s da).
// Solange er steht, wird nichts gezeichnet: der Aufbau laeuft in Stuecken von 90 ms am laufenden Band (statt je Bild ein paar ms), waehrenddessen uebersetzt die Grafikkarte im
// Hintergrund die Materialien (compileAsync). Nach LADEN_MAX geht er trotzdem weg, der Rest baut sich wie bisher in den Bildern auf.
const STADT_TEILE = [["Straßen", GSTR], ["Gebäude", GGEB], ["Baustellen", GBST], ["U-Bahn", UB], ["Gassen", GGAS], ["Kanalisation", KAN], ["Casino, Läden und Museen", GORT], ["Börse", GBOE], ["Polizeipräsidium", GCPD], ["Hafen", GHAF], ["Marina", GMAR], ["Parkhäuser", GPK], ["Buslinien", GBUS], ["Geheimbasis", GCB]];
const stadtFertig = () => STADT_TEILE.every(t => t[1].done);
const LADEN_MAX = 60000;
{ const t0 = performance.now(), st = document.querySelector("#loading .ld-step"), bar = document.querySelector("#loading .ld-bar i"), bereit = ms => renderer.compileAsync ? Promise.race([Promise.resolve(renderer.compileAsync(scene, camera)).catch(() => {}), new Promise(r => setTimeout(r, ms))]) : Promise.resolve();
  hoehlenLicht(0); if (bar) bar.style.width = "48%";
  const lauf = () => { const t = performance.now(), da = STADT_TEILE.filter(q => q[1].done).length, next = STADT_TEILE.find(q => !q[1].done);
    if (!next || t - t0 > LADEN_MAX) return ende(); if (st) st.textContent = "Gotham: " + next[0] + " …"; if (bar) bar.style.width = Math.round(48 + 50 * da / STADT_TEILE.length) + "%";
    schritt("Welt nachladen", () => { do tilesUpdate(); while (performance.now() - t < 90 && !stadtFertig()); }); if ($("loading")) setTimeout(lauf, 0); };
  const ende = async () => { if (st) st.textContent = "Grafik vorbereiten …"; if (bar) bar.style.width = "100%"; if (window.LOADT) LOADT.stadt = Math.round(performance.now() - t0); await bereit(8000); frame(); const L = $("loading"); if (L) L.remove(); if (window.LOADT) LOADT.spiel = Math.round(performance.now() - LOADT.t0); };
  if ($("loading")) { tilesUpdate(); if (renderer.compileAsync) Promise.resolve(renderer.compileAsync(scene, camera)).catch(() => {}); setTimeout(lauf, 0); } }
if (!$("loading")) frame();   // ohne Ladebildschirm sofort (sonst startet ihn das Ende des Ladens)

// ?debug: Spieler und Umrechnung von aussen steuerbar (fuer Tests im Browser)
if (location.search.includes("debug")) {
  window.manorDebug = { TERR, setTerrainDetail, TILES, tilesUpdate, setTileRange, perfToggle, collNear, COLL, pushOut, supportAt, player, update: updatePlayer, setWalk, startWalk, startGhost, ghostStep, isGhost: () => ghost, terrainH, genH, forestD, LAKES, HOUSE, LIFT, updateLift, useLift, MAPS, showMap, seaD, groundAt, supportAt, SERP, serpNear, carLift: () => CAR_LIFT, WATER_CAVES, SEA_STACKS, waterCaveAt, GARAGE, HILL, plateauH, plateauSD, STOPS, caveAt, caveUpAt, toCave, LY, UY, STW, pickStop, stepStop, BOAT, useBoat, boatStep, boatReturn, WFT, MAIN, ZUF, roadNear, VEH, get CAR() { return CAR; }, ENGINE, useCar, carStep, carFrame, carReset, boatFree, waterAt, gates, toggleGate, findAimedGate, updateGates, solids, circles, camera, controls, renderer, scene, mp, mapMesh };
}
