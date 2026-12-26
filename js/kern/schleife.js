// Batverse – Bildschleife und Plateau-Anheben (liftPlateau)
// Teil der Seite sachen/batverse/ (klassisches Skript, Reihenfolge in index.html; gemeinsame Namen ueber den globalen Bereich)
"use strict";

// ===================== Schleife =====================
const clock = new THREE.Clock();
// Messanzeige (Plan K1, 2026-11-11): Taste F3 oder ?perf, gemerkt in localStorage wm-perf. Bilder/s, Rechenzeit pro Bild (JS + Abschicken an die Grafik),
// laengstes Bild der letzten halben Sekunde, Zeichenaufrufe, Dreiecke, Geometrien/Texturen, Kollision (Eintraege gesamt / Zellen), JS-Speicher (nur Chrome)
const PERF = { on: (() => { try { return /[?&]perf/.test(location.search) || localStorage.getItem("wm-perf") === "1"; } catch (e) { return false; } })(), el: null, n: 0, sum: 0, max: 0, t0: performance.now() };
function perfToggle(on = !PERF.on) { PERF.on = on; try { localStorage.setItem("wm-perf", on ? "1" : "0"); } catch (e) {} if (PERF.el) PERF.el.hidden = !on; }
function perfFrame(ms) {
  if (!PERF.on) return;
  if (!PERF.el) { PERF.el = document.createElement("pre"); PERF.el.id = "perf"; document.body.appendChild(PERF.el); }
  PERF.n++; PERF.sum += ms; PERF.max = Math.max(PERF.max, ms);
  const now = performance.now(), span = now - PERF.t0; if (span < 500) return;
  const r = renderer.info, mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) + " MB" : "-";
  PERF.el.textContent = (PERF.n * 1000 / span).toFixed(0) + " FPS   " + (PERF.sum / PERF.n).toFixed(1) + " ms (max " + PERF.max.toFixed(1) + ")\n" +
    r.render.calls + " Aufrufe   " + (r.render.triangles / 1e6).toFixed(2) + " Mio. Dreiecke\n" + r.memory.geometries + " Geom.   " + r.memory.textures + " Tex.   " + mem + "\n" +
    "Kollision " + (solids.length + circles.length) + " / " + COLL.cells.size + " Zellen\n" +
    "Kacheln " + tilesLoaded() + " geladen, " + TILES.queue.length + " warten, Ladeweite " + TILES.range + " (" + TILES.range * TILE + " m)\n" +
    "Gelaende " + TERR.detail + ": " + (TERR.tris / 1e3).toFixed(0) + " Tsd. Dreiecke, " + TERR.queue.length + " warten";
  PERF.n = 0; PERF.sum = 0; PERF.max = 0; PERF.t0 = now;
}
addEventListener("keydown", e => { if (e.code === "F3") { e.preventDefault(); perfToggle(); } });
let shadowTick = 0;
// Ein Fehler in einem Schritt haelt das Spiel nicht an (Review 2026-12-24, E7: das naechste Bild wurde erst am Ende angefordert, ein einziger Fehler liess alles einfrieren).
// Jeder Schritt laeuft einzeln abgesichert; gemeldet wird je Schritt einmal (Konsole und Hinweis), danach nur gezaehlt (SCHRITT_F)
const SCHRITT_F = new Map();
function schritt(name, f, a) { try { return f(a); } catch (e) { const n = (SCHRITT_F.get(name) || 0) + 1; SCHRITT_F.set(name, n);
  if (n === 1) { console.error("Fehler im Schritt " + name + ":", e); if (typeof toast === "function") toast("Fehler in „" + name + "“, das Spiel läuft weiter"); } } }
function wasserAnim(dt) {   // Wasser bewegen (A7): Texturen laufen, Schaum dreht, Nebel pulsiert
  for (const [o, v, kind] of waterAnim) {
    if (kind === "spin") o.rotation.y += dt * v;
    else if (kind === "mist") { const tt = clock.elapsedTime + v; o.material.opacity = 0.35 + 0.2 * Math.sin(tt * 1.3); o.position.y += Math.sin(tt * 0.9) * dt * 0.3; }
    else o.offset.y = (o.offset.y + dt * v / 2.2) % 1;
  }
}
function drehscheibe(dt) {   // Drehende Tiefgarage: langsam (eine Runde in ca. 2 Minuten), wer darauf steht, dreht mit
  const tt = world.userData.turntable, w = dt * 0.05;
  tt.rotation.y += w;
  if (walking && !ghost && player.onGround) {
    const p = player.pos, dx = p.x - tt.position.x, dz = p.z - tt.position.z;
    if (Math.abs(p.y - LY) < 0.3 && dx * dx + dz * dz < (60 * CAVE_SC) ** 2) {
      const c = Math.cos(w), s = Math.sin(w);
      p.x = tt.position.x + dx * c + dz * s; p.z = tt.position.z - dx * s + dz * c; player.yaw += w;
    }
  }
}
function frame() {
  requestAnimationFrame(frame);
  const tF = performance.now(), dt = Math.min(clock.getDelta(), 0.05);
  if (walking) schritt("Bewegung", walkStep, dt);
  else { controls.update(); const gy = terrainH(camera.position.x, camera.position.z) + 3; if (!belowView && camera.position.y < gy) camera.position.y = gy; }
  schritt("Knöpfe", syncModeClasses);                                                         // Handy-Knoepfe je nach Modus (Fahrzeug, Boot, The Bat)
  schritt("Aufzug", updateLift, dt);
  schritt("Aufzug-Tafel", updateLiftPanel);
  schritt("Tore", updateGates, dt);
  schritt("Wasser", wasserAnim, dt);
  if (CAR_LIFT) {
    schritt("Autoaufzug", q => CAR_LIFT.update(q), dt);
    if (walking && !ghost && !CAR.on && CAR_LIFT.L.state === "moving" && CAR_LIFT.inCar(player.pos)) { player.pos.y = CAR_LIFT.L.y; player.vy = 0; player.onGround = true; camera.position.y = CAR_LIFT.L.y + EYE; }
  }
  if (FLY.landing) schritt("Landung", batLandStep, dt);                                          // The Bat landet nach dem Holen (the-bat.js), auch wenn man inzwischen Geist ist
  schritt("Fahrzeuge", carFrame, dt); if (typeof gpaFrame === "function") schritt("Parkautos", gpaFrame, dt);   // Parkautos nah echt, fern als Instanz (gotham-parkautos.js)
  if (typeof nahFrame === "function") schritt("Feine Fahrzeuge", nahFrame, dt);   // in der Naehe die feine, in der Ferne die einfache Fassung (fahrzeuge/nahfern.js)
  schritt("Schüsse", shotsStep, dt); schritt("Wasserwerfer", wasserFrame, dt);                                                             // Panzer: Schiessen, Granaten, Explosionen, Wracks (schiessen.js)
  if (typeof ggebCollStep === "function") schritt("Gebäude-Kollision", ggebCollStep);   // Gebaeude: Kollision nur in der Naehe (gotham-gebaeude.js)
  if (typeof gbstCollStep === "function") schritt("Baustellen-Kollision", gbstCollStep);                                      // Baustellen: Kollision nur in der Naehe (gotham-baustellen.js)
  if (typeof ggebNearStep === "function") schritt("Gebäude nah", ggebNearStep);                                    // Gebaeude: Anbauten und Schatten in der Naehe
  if (typeof gbusStep === "function") schritt("Bus", gbusStep);                                            // Bus (gotham-bus.js)
  if (typeof ubTrainStep === "function") schritt("U-Bahn", ubTrainStep);                                      // U-Bahn: Zuege (gotham-ubahn.js)
  if (typeof casinoStep === "function") schritt("Casino", casinoStep);
  if (typeof gboeStep === "function") schritt("Börse", gboeStep, dt);
  if (typeof gampelStep === "function") schritt("Ampeln", gampelStep);
  if (typeof heliEinsatzStep === "function") schritt("Polizeihubschrauber", heliEinsatzStep, dt);
  if (typeof gfussStep === "function") schritt("Fussgänger", gfussStep, dt);                                      // Fussgaenger (gotham-fussgaenger.js)                         // Polizeihubschrauber bei Fahndung (heli.js)                                     // Ampeln der unteren Strassen (gotham-unterstrasse.js)                                        // Boerse: Kurse, Laufband (gotham-boerse.js)                                      // Casino: Neon, Roulette, Scheinwerfer (gotham-casino.js)
  if (typeof gcpdStep === "function") schritt("Präsidium", gcpdStep);                                          // Polizeipraesidium: Batsignal, Uhr, Laternen (gotham-polizei.js)
  if (typeof ghafStep === "function") schritt("Hafen", ghafStep);                                          // Hafen: Containerbruecken, Lampen (gotham-hafen.js)
  if (typeof gortStep === "function") schritt("Orte", gortStep);                                          // Orte: Schilder nachts (gotham-orte.js)
  if (typeof kanStep === "function") schritt("Kanal", kanStep, dt);                                          // Kanalisation: Wasser fliesst (gotham-kanal.js)
  if (typeof gcbStep === "function") schritt("Geheimbasis", gcbStep, dt);                                          // Geheimbasis: Container-Aufzug (gotham-bunker.js)
  if (typeof ggasStep === "function") schritt("Gassen", ggasStep);                                            // Gassen: Dampf aus den Gullys (gotham-gassen.js)
  if (typeof ggebStep === "function") schritt("Gebäude", ggebStep);                                            // Gebaeude: Fenster nachts (gotham-gebaeude.js)
  if (typeof wtStep === "function") schritt("Wayne Tower", wtStep);                                                  // Wayne Tower: Nachtlicht (gotham-wayne-turm.js)
  if (typeof bautHoverStep === "function") schritt("Gebäude-Hinweis", bautHoverStep);                                    // Gebaeude-ID beim Hovern (Orbit/Geist, ui/bauten-hover.js)
  if (typeof overviewStep === "function") schritt("Übersicht", overviewStep);                                    // Orbit-Uebersicht: weit heraus mehr laden, Schatten aus (ui/einstellungen.js)
  if (typeof skMiniStep === "function") schritt("Minikarte", skMiniStep);                                          // T6 Minikarte (ui/stadtkarte.js)
  if (walking && !ghost && LIFT.state === "moving" && inCar(player.pos)) { player.pos.y = LIFT.y; player.vy = 0; player.onGround = true; camera.position.y = LIFT.y + EYE; }
  const pc = caveAt(player.pos.x, player.pos.z), inCave = pc === 1 || pc === 2 || pc === 4 || caveUpAt(player.pos.x, player.pos.z);
  const ut = (!walking && belowView) ? 0.6 : walking && ((player.pos.y < terrainH(player.pos.x, player.pos.z) - 2 && wfInTunnel(player.pos.x, player.pos.z)) || inHfTun(player.pos.x, player.pos.z, player.pos.y) || (player.pos.y < HILL - 2 && inRect(CSH_OUT, player.pos.x, player.pos.z)) || (player.pos.y < GY + HILL + 2 && inPoly(GARAGE, player.pos.x, player.pos.z)) || (typeof inGothamG === "function" && player.pos.y < GOT.STR - 2 && inGothamG(player.pos.x, player.pos.z) && dkInRoom(player.pos.x, player.pos.y + 0.5, player.pos.z)) || (player.pos.y < terrainH(player.pos.x, player.pos.z) - 2 && dkInRoom(player.pos.x, player.pos.y + 0.5, player.pos.z)) || (player.pos.y < -8 && inCave)) ? 1 : 0;
  for (const b of BOATS) if (!b.on) schritt("Boote", q => { boatReturn(q); boatPose(q, dt); }, b);   // alle Boote (Boot, Schnellboot, U-Boot), das aktive in boatStep
  if (typeof shipIdle === "function") schritt("Schiffe", shipIdle, dt);                                          // Schiffe schaukeln (gotham-schiffe.js)
  schritt("Drehscheibe", drehscheibe, dt);
  if (typeof weaponsStep === "function") schritt("Waffen", weaponsStep, dt);                                     // S2 Zielen, Wurfwaffen, Greifhaken (spieler/waffen.js)
  if (typeof dayStep === "function") schritt("Tageszeit", dayStep, dt);                                            // Tageszeit: Sonne, Mond, Sterne (kern/tageszeit.js)
  if (ut !== under) { under = ut > under ? Math.min(ut, under + dt * 2) : Math.max(ut, under - dt * 2); applyNight(); }
  const rn = night < nightTarget ? Math.min(nightTarget, night + dt * 0.8) : Math.max(nightTarget, night - dt * 0.8);
  if (rn !== night) { night = rn; applyNight(); }
  // Unter Wasser: blauer, dichter Nebel (wie im Pool der Villa); nach Tageszeit und Nacht, die sonst den Himmel wieder einfaerben (blitzte zweimal pro Sekunde blau, Review 2026-12-24)
  {
    const cw = walking && !ghost ? waterAt(camera.position.x, camera.position.z) : null, uw = cw !== null && camera.position.y < cw;
    if (uw) { scene.fog.color.set(0x0c3d55); scene.background.set(0x0c3d55); scene.fog.near = 0.5; scene.fog.far = 12; }
    else if (scene.fog.far < 100) { scene.fog.near = TILES.fogNear; scene.fog.far = TILES.fogFar; applyNight(); if (typeof DAY !== "undefined") DAY.last = -1; }   // K5: Nebel der Ladeweite
  }
  const focus = walking ? player.pos : controls.target;
  sunFollow(focus, 90);                                                      // in ganzen Schatten-Texeln (basis.js, gegen Flimmern)
  schritt("Welt nachladen", tilesUpdate);                                      // K3: Kacheln in der Ladeweite nachladen (Zeitbudget)
  schritt("Höhlenlicht", hoehlenLicht, dt);
  // Schatten (Leistung 2026-11-13: 108 Aufrufe, ca. 0,7 ms): nur jedes zweite Bild neu, in Fahrzeugen, Boot und Fluggeraeten jedes Bild (sonst hinkt der Schatten nach)
  renderer.shadowMap.autoUpdate = false; if ((++shadowTick & 1) === 0 || (CAR && CAR.on) || BOAT.on || FLY.on || JET.on || (typeof shipOn === "function" && shipOn())) renderer.shadowMap.needsUpdate = true;
  schritt("Zeichnen", () => renderer.render(scene, camera));
  if (typeof gunRender === "function") schritt("Waffe in der Hand", gunRender);
  if (typeof batHandRender === "function") schritt("Batarang in der Hand", batHandRender);   // Batarang in der Hand (spieler/waffen.js)
  if (typeof tresorStep === "function") { schritt("Tresore", tresorStep); schritt("Gegenstand in der Hand", hand3dRender); }   // Tresore, Werkzeuge in der Hand (gotham/tresor.js)
  if (typeof jetRender === "function") schritt("Jetons in der Hand", jetRender);                        // Jetons in der Hand (ui/jetons.js)                        // Schusswaffe in der Hand (spieler/schusswaffen.js)
  perfFrame(performance.now() - tF);
}
// A2: alles auf dem Plateau (ueber y -6, also nicht die Hoehlen) um die Plateauhoehe an seiner Mitte anheben, samt Kollision.
// Ausgenommen: Gelaende, Wald, Meer (zu gross), Teile auf dem Gelaende (ribbon) und schon in Endhoehe gebaute Teile (noLift).
{
  const bb = new THREE.Box3(), lifted = [0, 0, 0];
  const tops = [...world.children, ...scene.children.filter(o => o !== world)];
  for (const o of tops) {
    if (o.userData.noLift || o === sun || o === sun.target || o.isHemisphereLight || o.isAmbientLight) continue;
    let cx, cz, minY;
    if (o.isLight) { cx = o.position.x; cz = o.position.z; minY = o.position.y; }
    else {
      bb.setFromObject(o);
      if (bb.isEmpty() || bb.max.x - bb.min.x > 300 || bb.max.z - bb.min.z > 300) continue;
      cx = (bb.min.x + bb.max.x) / 2; cz = (bb.min.z + bb.max.z) / 2; minY = bb.min.y;
    }
    if (minY < -6) continue;
    const d = plateauH(cx, cz);
    if (d > 0.01) { o.position.y += d; lifted[0]++; }
  }
  for (const s of solids) {
    if (s.noLift || s.y0 < -6.5) continue;
    const d = plateauH((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2);
    if (d > 0.01) { s.y0 += d; s.y1 += d; lifted[1]++; }
  }
  for (const c of circles) {
    if (c[3] === undefined || c[3] < -6) continue;
    const d = plateauH(c[0], c[1]);
    if (d > 0.01) { c[3] += d; lifted[2]++; }
  }
  world.userData.lifted = lifted;
}
