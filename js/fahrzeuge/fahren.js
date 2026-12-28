// Batverse – Fahrzeuge: Fahrphysik, Kollision, Ein-/Aussteigen, Holen, Kamera, Bildschleifen-Teil
// Teil der Seite sachen/batverse/ (klassisches Skript, Reihenfolge in index.html; gemeinsame Namen ueber den globalen Bereich)
"use strict";

const CAR_STEP = 0.6, CAR_G = 14, SLOPE_G = 9.81, WALL_TAN = Math.tan(65 * Math.PI / 180);   // Hangabtrieb, ab 65 Grad gilt Gelaende als Wand
const carW = (lx, lz) => { const s = Math.sin(CAR.h), c = Math.cos(CAR.h); return [CAR.x + lx * c + lz * s, CAR.z - lx * s + lz * c]; };
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
// Nur Hindernisse im Umkreis von 14 m pruefen (einmal pro Bild gefiltert), sonst kostet ein Fahrzeug ca. 1 ms pro Bild
let nearS = solids, nearC = circles;
function carNear() {
  const x = CAR.x, z = CAR.z, R = 14;
  [nearS, nearC] = collNear(x - R, x + R, z - R, z + R);                    // K2: Kollisions-Raster statt alle durchsehen
}
function carSupport(x, z, feet) {
  let top = groundAt(x, z, feet);
  for (const s of nearS) { if (!s.on || s.y1 > feet + CAR_STEP || s.y1 <= top) continue; if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) top = s.y1; }   // Rand zaehlt mit: genau auf der Naht zweier Bodenplatten war sonst kein Boden (ein Wagen in der Batcave stand senkrecht, 2026-12-26)
  return top;
}
// Wie pushOut, aber mit Radius R, Stufe 0,6 m, Fahrzeughoehe; die eigenen Parkkreise zaehlen nicht
function carPush(p, feet, R) {
  const body = CAR.spec.bodyH;
  for (const s of nearS) {
    if (!s.on || s.y1 <= feet + CAR_STEP || s.y0 >= feet + body) continue;
    const cx = Math.max(s.x0, Math.min(p.x, s.x1)), cz = Math.max(s.z0, Math.min(p.z, s.z1)), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= R * R) continue;
    if (inSilo(cx, cz, 1)) { const tg = terrainH(cx, cz); if (feet > tg - 3 && s.y1 <= tg + 0.5) continue; }   // Silo-Wandkrone und Rasenklappe liegen buendig im Rasen (nur hier, Stuetzmauern sperren weiter; Nicolas 2026-11-11: Panzer kam am Hang nicht drauf, gemessen wird ab der Fahrzeugmitte)
    if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + dx / d * R; p.z = cz + dz / d * R; }
    else { const out = [[p.x - s.x0, -1, 0], [s.x1 - p.x, 1, 0], [p.z - s.z0, 0, -1], [s.z1 - p.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; p.x += out[1] * (out[0] + R); p.z += out[2] * (out[0] + R); }
  }
  for (const c of nearC) {
    if (CAR.circ && CAR.circ.includes(c)) continue;
    const [cx, cz, r, top, unten] = c;
    if (r <= 0 || (top !== undefined && (feet + CAR_STEP >= top || (unten !== undefined ? feet + body <= unten : feet < top - 8)))) continue;
    const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz), min = r + R;
    if (d < min && d > 1e-6 && (top !== undefined || circHat(c, feet))) { p.x = cx + dx / d * min; p.z = cz + dz / d * min; }
  }
  dkPush(p, feet + CAR_STEP, feet + CAR.spec.bodyH, R, true);                    // gedrehte Kollision (kern/drehkoll.js: Brueckenteile, Wayne Tower)
}
// Karosserie (Kreise entlang der Laengsachse) aus Hindernissen schieben; je Durchgang hoechstens die Strecke dieses Schritts + 35 cm (Review 2026-12-24: an Bauzaeunen reichte
// ein Stueck das Fahrzeug ans naechste weiter, das Taxi sprang 3 m, der Aventador 14 m in einem Bild)
function carSchieben(C, sp, nx, nz, weg) { const s = Math.sin(C.h), c = Math.cos(C.h), max = weg + 0.35;
  for (let it = 0; it < 2; it++) { let sx = 0, sz = 0; for (const lz of sp.pts) { const px = nx + lz * s, pz = nz + lz * c, q = { x: px, z: pz }; carPush(q, C.y, sp.R); sx += q.x - px; sz += q.z - pz; }
    const l = Math.hypot(sx, sz); if (l < 1e-6) break; const k = l > max ? max / l : 1; nx += sx * k; nz += sz * k; }
  return [nx, nz]; }
const carSlopeG = (x, z, y) => dkSlope(x, z, y, gothamBridgeAt(x, z, y) ?? gothamDeckAt(x, z, y) ?? carSlopeG0(x, z, y));   // dkGround: gedrehte Teile, Hohlraeume   // G2e: zweistoeckige Strassen   // Gotham-Bruecken: Fahrbahn statt Gelaende darunter (G2c)
const carSlopeG0 = (x, z, y) => GRAMP.inF(x, z) ? GRAMP.y(z) : hfCap(x, z) !== null && y > (x > HF_XP ? HF_Y + 5.3 : hfCap(x, z) - 2) ? Math.max(terrainH(x, z), hfCap(x, z)) + 0.04 : (y < HILL - 0.2 && GRAMP.inP(x, z)) || inHfTun(x, z, y) || (y < HILL - 3 && inRect(CSH_OUT, x, z)) || (y < terrainH(x, z) - 1.5 && wfInTunnel(x, z)) || (y < 3 && inRect(WF_PORTAL, x, z)) || (y < -20 && waterCaveAt(x, z)) || (y < HILL - 1 && inPoly(GARAGE, x, z)) || y < -8 ? -100 : terrainH(x, z);
// Bodenhoehe unter dem Fahrzeug: Mitte oder Mittel der Raeder (Hebebuehne: Raeder auf den Schienen), dazu Neigung
const hullE = new THREE.Euler(), hullV = new THREE.Vector3();
// Mit der tatsaechlichen (weich nachgefuehrten) Neigung nochmals pruefen, dass kein Punkt unter der Wanne im Boden steckt
function hullLift(C) { const sp = C.spec; if (!sp.hull) return; hullE.set(C.pitch, C.h, C.roll, "YXZ"); for (const [lx, ly, lz] of sp.hull) { const o = hullV.set(lx, ly, lz).applyEuler(hullE); C.y = Math.max(C.y, carSupport(C.x + o.x, C.z + o.z, C.y + o.y) - o.y); } }
function carGround(feet) {
  // unter der Erde (Silo, Hoehle, Garage) zaehlt ein Rad, das weit ueber dem Fahrzeug Halt findet, nicht: es steckt in Wand oder Fels (Nicolas 2026-11-11:
  // im Silo las das Hinterrad die Rasenhoehe draussen, der Panzer stand senkrecht). An der Oberflaeche (auch steile Haenge) unveraendert.
  const deep = feet < terrainH(CAR.x, CAR.z) - 3, hc0 = carSupport(CAR.x, CAR.z, feet);
  const sp = CAR.spec, hs = sp.wheels.map(([lx, lz]) => { const [x, z] = carW(lx, lz), h = carSupport(x, z, feet); return deep && h > feet + CAR_STEP + 0.5 ? hc0 : h; });
  const mean = f => { let t = 0, n = 0; hs.forEach((h, i) => { if (f(sp.wheels[i])) { t += h; n++; } }); return n ? t / n : 0; };
  const hc = carSupport(CAR.x, CAR.z, feet), avg = mean(() => true);
  const r = { hc, y: Math.max(hc, avg), pitch: Math.atan2(mean(([, lz]) => lz < 0) - mean(([, lz]) => lz > 0), sp.wb), roll: sp.track > 0 ? Math.atan2(mean(([lx]) => lx > 0) - mean(([lx]) => lx < 0), sp.track) : 0 };
  // spec.hull (Panzer, Nicolas 2026-11-11): Punkte unter der Wanne; liegt dort das Gelaende hoeher als die Ebene durch die Raeder (Kuppe, Kante,
  // Tunnelmund), wird das Fahrzeug so weit angehoben, dass nichts im Boden steckt
  if (sp.hull) {
    hullE.set(r.pitch, CAR.h, r.roll, "YXZ");
    for (const [lx, ly, lz] of sp.hull) { const o = hullV.set(lx, ly, lz).applyEuler(hullE); r.y = Math.max(r.y, carSupport(CAR.x + o.x, CAR.z + o.z, feet + o.y) - o.y); }
  }
  return r;
}
// Offenes Silo: Bodenfahrzeuge (nicht The Bat/Jet) halten am Rand, solange die Rasenklappe nicht ganz zu ist; Pruefpunkte = Kollisionskreise
// des Fahrzeugs (Mitte + vorne/hinten) mit Radius und 0,5 m Abstand. Wer schon drin ist (Klappe unter ihm geoeffnet), darf hinaus.
let siloGate = null;
function siloEdge(nx, nz, x0, z0, C) {
  if (siloGate === null) siloGate = gates.find(t => t.name === "Rasenklappe (Silo)") || false;
  if (!siloGate || siloGate.open < 0.01 || C.y < SILO.rim - 4) return false;
  const sp = C.spec, m = sp.R + 0.5, fx = Math.sin(C.h), fz = Math.cos(C.h), hit = (x, z) => sp.pts.some(lz => inSilo(x + fx * lz, z + fz * lz, m));
  return hit(nx, nz) && !hit(x0, z0);
}
const tankDir = new THREE.Vector3(), tankQ = new THREE.Quaternion();
function carPose(dt) {
  const C = CAR;
  federPose(C, C.h + (C.slip || 0), C.spec.bike ? C.lean : C.roll); C.g.updateMatrix();   // C.slip: Drift; Federung und Raeder am Boden (fahrgefuehl.js)
  for (const w of C.wheels) { w.spin.rotation.x -= C.v * dt / w.r * (1 - (C.fold || 0)); if (w.front) w.piv.rotation.y = C.steer; }
  if (C.wheelGlow) C.wheelGlow.emissiveIntensity = 0.04 + 1.7 * Math.min(1, Math.abs(C.v) / 20);   // Terzo (einfache Fassung): im Stand Kupfer, beim Fahren beginnen die Raeder zu gluehen (Nicolas 2026-12-28); die feine macht es selbst (terzo4.js glut)
  if (C.folds) { const f = C.fold || 0, e = f * f * (3 - 2 * f); for (const q of C.folds) q.g.rotation.z = -q.sd * Math.PI / 2 * e;   // DeLorean: Raeder flach geklappt, Aussenseite unten
    if (C.glowM) C.glowM.opacity = e * (0.55 + 0.2 * Math.sin(clock.elapsedTime * 9)); }
  // Panzerturm (Nicolas 2026-11-11): zielt in Weltrichtung (Blickrichtung), Lenken dreht nur die Wanne darunter; geparkt dreht er langsam nach vorne
  if (C.turret) {
    if (C.tw === undefined) C.tw = C.h + C.turret.rotation.y;
    // Turm dreht hoechstens spec.turretSpeed Grad/s zum Zielpunkt (C.twWant aus schiessen.js; Nicolas 2026-11-12, Variante A zum Testen: Turm laeuft nach)
    if (C.on) { const tv = (C.spec.turretSpeed || 40) * Math.PI / 180 * dt; C.tw += Math.max(-tv, Math.min(tv, wrapA((C.twWant ?? player.yaw) - C.tw))); }
    else C.tw += Math.max(-1.2 * dt, Math.min(1.2 * dt, wrapA(C.h - C.tw)));
    // Stabilisiert (Nicolas 2026-11-11): Turm-Richtung und Rohrhoehe gelten in der Welt (C.tw, C.elev), egal wie die Wanne am Hang steht.
    // Gewuenschte Richtung in den Wannen-Rahmen drehen: daraus Turmdrehung (um die Wannen-Hochachse) und Rohrwinkel (-26 bis +34 Grad, damit es auch an steilen Haengen waagrecht bleibt)
    const ce = Math.cos(C.elev), d = tankDir.set(-Math.sin(C.tw) * ce, Math.sin(C.elev), -Math.cos(C.tw) * ce).applyQuaternion(tankQ.copy(C.g.quaternion).invert());
    C.turret.rotation.y = Math.atan2(-d.x, -d.z);
    if (C.gun) { const ad = ((C.turret.rotation.y * 180 / Math.PI) % 360 + 360) % 360, a0 = Math.floor(ad) % 360, fr = ad - Math.floor(ad), lo = C.gunMin ? C.gunMin[a0] * (1 - fr) + C.gunMin[(a0 + 1) % 360] * fr : -0.45;   // zwischen den Graden weich   // nie in die Wanne: tiefster Winkel je Turmdrehung
      C.gun.rotation.x = Math.max(lo, Math.min(C.spec.gunMax || 0.6, Math.atan2(d.y, Math.hypot(d.x, d.z)))); }   // gunMax je Spec (Minotaurus hoeher, 2026-11-19)
  }
  if (C.dumpG) dumpPose(C.dumpG, C, C.on && (keys.has("Space") || jumpHeld), dt);   // Muldenkipper: Leertaste halten kippt die Mulde (modelle.js)
  if (C.beacon) { const t = clock.elapsedTime * 6, k = C.on ? 1 : 0; C.beacon[0].emissiveIntensity = 0.2 + k * 2.4 * (Math.sin(t) > 0 ? 1 : 0); C.beacon[1].emissiveIntensity = 0.2 + k * 2.4 * (Math.sin(t) > 0 ? 0 : 1); }   // Blaulicht
  if (C.jetM) { C.jet = Math.max(0, C.jet - dt); C.jetM.emissiveIntensity = Math.min(2.5, C.jet * 4); }
  if (C.flame) { const k = C.boostOn ? 0.85 + 0.3 * Math.random() : Math.min(1, C.jet * 2); C.flame.visible = k > 0.02; C.flame.scale.set(0.8 + 0.3 * k, 0.8 + 0.3 * k, k); }
}
function carCircles(on) {
  const sp = CAR.spec;
  if (!CAR.circ) CAR.circ = sp.pts.map(() => circDyn());
  sp.pts.forEach((lz, i) => { const [x, z] = carW(0, lz), c = CAR.circ[i]; c[0] = x; c[1] = z; c[2] = on ? sp.circR : 0; c[3] = CAR.y + sp.bodyH - 0.1; c[4] = CAR.y - 0.2; });
}
// Schaufel schiebt Fahrzeuge (Nicolas 2026-11-12): Punkte entlang der Schaufelkante (spec.push: z, halbe Breite w), jedes andere Bodenfahrzeug als
// Kapsel (Laengsachse, circR). Beruehrt die Kante die Kapsel, wird es um die Eindringtiefe weggeschoben, in Richtung der Beruehrnormalen (von jeder
// Seite); an einem Ende getroffen dreht es sich mit. Steht dahinter eine Wand oder ein anderes Fahrzeug, bleibt es stehen (dann blockiert es wie bisher).
// Nicolas 2026-11-16 ("Haeuser, Busse und andere Fahrzeuge: nicht durchfahren, aber beim Aufprall wird z. B. der Bus kurz abgeschoben"): jedes Fahrzeug
// schiebt mit seiner Front (rueckwaerts mit dem Heck). Verteilt nach Masse (vehMass: Laenge x Breite x Hoehe): der Gestossene weicht um k = mA / (mA + mB)
// der Eindringtiefe, den Rest halten seine Kollisionskreise (der Stossende bleibt davor stehen) und der Stossende wird je nach (1 - k) gebremst.
// Busse (gotham-bus.js) werden ebenso seitlich versetzt (gbusPush), halten kurz und kehren dann in ihre Spur zurueck. Schaufel (spec.push) wie bisher voll.
const vehMass = sp => sp.mass || (2 * Math.max(...sp.pts.map(Math.abs)) + 2 * sp.R) * 2 * sp.R * (sp.bodyH || 1.4);
function vehPushStep(C, nx, nz, dt = 1 / 60) {
  const sp = C.spec, fwd = C.v >= 0, P = sp.push || { z: fwd ? Math.min(...sp.pts) - sp.R - 0.15 : Math.max(...sp.pts) + sp.R + 0.15, w: sp.R * 0.9 }   /* Kante knapp vor dem vordersten Kollisionskreis, sonst stoppen die Kreise vor der Beruehrung */, full = !!sp.push, mA = vehMass(sp);
  const s = Math.sin(C.h), c = Math.cos(C.h); let pushed = false, brake = 0;
  if (typeof GBUS !== "undefined" && Math.abs(C.v) > 0.3) for (const b of GBUS.buses) { if (!b.g.visible || Math.abs(b.y - C.y) > 2.5 || Math.hypot(b.g.position.x - nx, b.g.position.z - nz) > 16) continue;
    const ax = -Math.sin(b.g.rotation.y), az = -Math.cos(b.g.rotation.y), L = 4.3, r = 1.45; let mx = 0, mz = 0, pmax = 0;
    for (let k = -2; k <= 2; k++) { const lx = P.w * k / 2, bx = nx + lx * c + P.z * s, bz = nz - lx * s + P.z * c, t = Math.max(-L, Math.min(L, (bx - b.g.position.x) * ax + (bz - b.g.position.z) * az)), qx = b.g.position.x + ax * t, qz = b.g.position.z + az * t, d = Math.hypot(qx - bx, qz - bz);
      if (d < r) { const pen = r - d; mx += (d > 1e-4 ? (qx - bx) / d : -s) * pen; mz += (d > 1e-4 ? (qz - bz) / d : -c) * pen; pmax = Math.max(pmax, pen); } }
    if (pmax <= 0) continue; const k = full ? 1 : mA / (mA + 40), ml = Math.hypot(mx, mz) || 1; gbusPush(b, mx / ml, mz / ml, pmax * k, Math.abs(C.v), k); brake = Math.max(brake, 1 - k); pushed = true; }
  for (const v of VEH) {
    if (v === C || v.on || v.dead || !v.g.visible || Math.abs(v.y - C.y) > 2.5) continue;
    const L = Math.max(...v.spec.pts.map(Math.abs)), r = v.spec.circR + 0.1, ax = Math.sin(v.h), az = Math.cos(v.h);
    if (Math.hypot(v.x - nx, v.z - nz) > L + r + Math.abs(P.z) + P.w + 1) continue;
    let mx = 0, mz = 0, pmax = 0, tq = 0;                                         // alle Beruehrpunkte zusammen (sonst dreht es durch die Reihenfolge)
    for (let k = -2; k <= 2; k++) {
      const lx = P.w * k / 2, bx = nx + lx * c + P.z * s, bz = nz - lx * s + P.z * c;
      const t = Math.max(-L, Math.min(L, (bx - v.x) * ax + (bz - v.z) * az)), qx = v.x + ax * t, qz = v.z + az * t, d = Math.hypot(qx - bx, qz - bz);
      if (d >= r) continue;
      const nnx = d > 1e-4 ? (qx - bx) / d : -s, nnz = d > 1e-4 ? (qz - bz) / d : -c, pen = r - d;
      mx += nnx * pen; mz += nnz * pen; pmax = Math.max(pmax, pen); tq += (nnx * -az + nnz * ax) * pen * t;
    }
    if (pmax <= 0) continue;
    const kk = full ? 1 : mA / (mA + vehMass(v.spec)); brake = Math.max(brake, 1 - kk);
    const ml = Math.hypot(mx, mz) || 1, saved = { x: v.x, z: v.z, h: v.h };
    v.x += mx / ml * pmax * kk; v.z += mz / ml * pmax * kk; v.h = wrapA(v.h + tq / (L * L + 1) * 0.35 * kk);
    const prev = CAR; CAR = v; carNear(); let ok = true;
    const vs = Math.sin(v.h), vc = Math.cos(v.h);
    for (const lz of v.spec.pts) { const q = { x: v.x + lz * vs, z: v.z + lz * vc }, qx0 = q.x, qz0 = q.z; carPush(q, v.y, v.spec.R); if (Math.hypot(q.x - qx0, q.z - qz0) > 0.05) { ok = false; break; } }
    if (ok) { v.settled = false; carCircles(true); carPose(0); pushed = true; } else Object.assign(v, saved);
    CAR = prev; carNear();
  }
  if (pushed && !full) C.v *= Math.max(0, 1 - brake * Math.min(1, dt * 8));   // schwerer Gegner bremst staerker
  return pushed;
}
// Abschleppen (modelle.js TOW/towFind/towFollow): das gezogene Auto hat keine Kollisionskreise (sonst blockiert es den Abschleppwagen), seine
// Rollachse folgt dem Gelaende, die gegriffene Achse ist TOW.lift angehoben. Geparkt bleibt es am Haken haengen.
function towToggle(C) {
  if (C.towed) { const n = C.towed.v.label; towDrop(C); return toast(n + " abgesetzt"); }
  if (Math.abs(C.v) > 3) return carMsg("Zum Anhängen anhalten");
  const t = towFind(C, VEH);
  if (!t || typeof t === "string") return carMsg(t ? t + " lässt sich nicht abschleppen (nur Autos)" : "Kein Auto am Haken – rückwärts an eine Achse fahren");
  C.towed = t; t.v.towBy = C; t.v.yG = t.v.y; const prev = CAR; CAR = t.v; carCircles(false); CAR = prev;
  toast(t.v.label + " hängt am Haken – Leertaste setzt es ab");
}
function towDrop(C) {
  const v = C.towed.v; C.towed = null; v.towBy = null; v.v = 0; v.settled = false; v.y = v.yG ?? v.y;
  const prev = CAR; CAR = v; carCircles(true); CAR = prev;
}
function towStep(C, dt) {
  const v = C.towed.v; if (C.dead || v.dead) return towDrop(C);
  const p = towFollow(C, C.towed), prev = CAR; CAR = v; carNear();
  const gr = carGround(v.yG ?? v.y); v.yG = gr.y; v.y = gr.y + TOW.lift * 0.5; v.pitch = gr.pitch + p; v.roll = gr.roll; v.air = false; v.v = C.v; carPose(dt); v.v = 0;
  CAR = prev; carNear();
}
function carMsg(t) { if (clock.elapsedTime - CAR.msgT > 2.5) { CAR.msgT = clock.elapsedTime; toast(t); } }
function useCar(want) {
  if (want && want.lazy) vehReal(want);
  if (want) areaEnsure(want.x, want.z);                                    // Bereich am Fahrzeug fertig (kern/bereiche.js)
  if (!walking || ghost) return false;
  const p = player.pos;
  if (CAR && CAR.on) {
    // Aussteigen: links (Fahrerseite), sonst rechts, sonst vorne/hinten
    const C = CAR, s = Math.sin(C.h), c = Math.cos(C.h);
    if (C.flying) { toast("Erst landen (C unten halten oder H)"); return true; }   // DeLorean in der Luft
    for (const [lx, lz] of C.spec.exits) {
      const q = new THREE.Vector3(C.x + lx * c + lz * s, C.y + 0.4, C.z - lx * s + lz * c), top = supportAt(q, C.y + 0.4);
      if (Math.abs(top - C.y) > 0.6) continue;
      q.y = top; const t2 = q.clone(); pushOut(t2, top);
      if (Math.hypot(t2.x - q.x, t2.z - q.z) > 0.05) continue;
      C.on = false; C.v = 0; speedEl.hidden = true; engineStop(); if (C.fe) C.fe.v0 = 0; federStoss(C, 0.25, 0, C.spec.bike ? 0 : -0.18);
      player.pos.copy(q); player.vy = 0; player.pitch = 0.05;
      camera.fov = 70; camera.updateProjectionMatrix();
      carCircles(true);
      toast(C.spec.bike ? "Abgestiegen" : "Ausgestiegen");
      return true;
    }
    toast("Hier ist kein Platz zum Aussteigen");
    return true;
  }
  let best = null, bd = 1e9;
  for (const v of VEH) { const d = Math.hypot(p.x - v.x, p.z - v.z); if (!v.dead && (!want || v === want) && d < v.spec.enter + (want ? 1.5 : 0) && d < bd && Math.abs(p.y - v.y) < 2) { best = v; bd = d; } }   // want: das angezielte Fahrzeug (Rechtsklick)
  if (!best) return false;
  if (best.towBy) towDrop(best.towBy);                                       // Einsteigen in ein Auto am Haken: es wird abgesetzt
  CAR = best; const C = best;
  C.on = true; C.v = 0; keys.clear(); player.yaw = C.h; player.pitch = -0.12; carCircles(false); C.blick = null; C.gier = 0; federStoss(C, -0.3, 0, C.spec.bike ? 0 : 0.22);   // beim Einsteigen sackt es links kurz ein
  toast(C.spec.msg + (nahHatLicht(C) ? ", O Licht" : "") + ", N Ton an/aus, M Karte");
  speedEl.hidden = false;
  engineStart(C.spec.name);
  return true;
}
// Fahrzeug zum Spieler holen (Teleport-Menue): vor den Spieler in Blickrichtung auf freien Boden (sonst seitlich/weiter weg)
function summonVehicle(v) {
  if (v && v.lazy) vehReal(v);
  if (!v) return false;
  if (!walking || ghost) { toast("Zuerst „Begehen“ starten, dann das Fahrzeug holen"); return false; }
  areaEnsure(player.pos.x, player.pos.z);                                  // Bereich am Spieler fertig (dort kommt das Fahrzeug hin; der alte Platz braucht nichts)
  if (CAR && CAR.on) { if (CAR === v) return toast(v.label + ": du sitzt schon drin"), false; useCar(); if (CAR.on) return false; }
  if (v.towBy) towDrop(v.towBy); if (v.towed) towDrop(v);                   // Holen loest den Haken
  const p = player.pos, yaw = player.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const len = Math.max(...v.spec.pts.map(Math.abs)) + v.spec.R, prev = CAR, saved = { x: v.x, z: v.z, y: v.y, h: v.h };
  CAR = v;
  for (const [f, r] of [[len + 1.2, 0], [len + 2.5, 0], [len + 1.2, 2], [len + 1.2, -2], [0, len + 1.2], [0, -(len + 1.2)], [len + 5, 0], [-(len + 1.2), 0]]) {
    v.x = p.x + fx * f + rx * r; v.z = p.z + fz * f + rz * r; v.h = yaw; v.y = p.y;
    carNear();
    const gr = carGround(p.y + 0.3);
    if (Math.abs(gr.y - p.y) > 1.2) continue;
    v.y = gr.y;
    const s = Math.sin(v.h), c = Math.cos(v.h);
    let ok = true;
    for (const lz of v.spec.pts) { const q = { x: v.x + lz * s, z: v.z + lz * c }, qx = q.x, qz = q.z; carPush(q, v.y, v.spec.R); if (Math.hypot(q.x - qx, q.z - qz) > 0.05) { ok = false; break; } }
    if (!ok) continue;
    const surf = waterAt(v.x, v.z); if (surf !== null && v.y < surf - 0.3) continue;
    Object.assign(v, { v: 0, vy: 0, air: false, wet: false, settled: false, steer: 0, lean: parkLage(v.spec), pitch: gr.pitch, roll: gr.roll, safe: { x: v.x, z: v.z, y: v.y, h: v.h } });
    carCircles(true); carPose(0); v.g.visible = true;
    CAR = prev;
    toast(v.label + " steht vor dir (" + (typeof touch !== "undefined" && touch ? "Tippen" : "Rechtsklick") + ": einsteigen)");
    return true;
  }
  Object.assign(v, saved); CAR = prev;
  toast("Hier ist kein Platz für " + (v.spec.anzeige || v.spec.name));
  return false;
}
function carReset() {
  const s = CAR.safe || CAR.home;
  Object.assign(CAR, { x: s.x, z: s.z, y: s.y, h: s.h, v: 0, vy: 0, air: false, wet: false, lean: 0, leanv: 0 }); federAus(CAR); player.yaw = s.h; if (CAR.flying) Object.assign(CAR, { flying: false, hoverWant: false, fold: 0, lowT: 0, roll: 0, pitch: 0 });   // DeLorean im Flug: Raeder wieder unten (Review 2026-12-24)
  toast((CAR.spec.anzeige || CAR.spec.name) + " zurückgesetzt");
}
// DeLorean schwebt (Nicolas 2026-11-12): Leertaste beim Fahren (oder im Stand) klappt die Raeder in einer fluessigen Animation (1 s) flach ein, ohne
// zu bremsen; dabei hebt er im gleichen Takt sanft ab (Schwebehoehe 0,6 m waechst mit dem Einklappen). Im Flug: W/S vor/zurueck (bis 30 m/s), A/D drehen,
// Leertaste halten hoch, C halten runter (6 m/s), sonst haelt er die Hoehe (hoechstens 400 m). Landen: Leertaste doppelt tippen (innerhalb 0,35 s), C unten halten (0,4 s am Boden) oder H; beim Sinken
// klappen die Raeder in den letzten 1,5 m wieder aus, er setzt mit seiner Geschwindigkeit auf und faehrt weiter. Aussteigen erst nach dem Landen.
// Unterkante der oberen Fahrbahn einer zweistoeckigen Strasse fuer alles, was darunter ist (sonst unendlich): Decke fuers Schweben
const gothamDeckOben = (x, z, y) => { if (typeof GDECK === "undefined" || !GDECK.roads || y > GDECK.DY - 0.2 || y < GDECK.LY - 3 || !inGothamG0(x, z)) return Infinity; const n = gdeckNear(x, z, 26); return n && n.s >= n.r.sA && n.s <= n.r.sB && n.d < gdeckHW(n.r, n.s) + 1 ? GDECK.DY : Infinity; };
function hoverStep(C, dt, th, st) {
  C.fold = C.fold || 0;
  if (!C.flying && player.jump && !C.wet) { C.hoverWant = true; C.flying = true; C.air = true; C.vy = Math.max(0, C.vy || 0); C.lowT = 0; player.jump = false; toast("Räder klappen ein – Leertaste hoch, C runter, Leertaste doppelt = landen"); }
  if (!C.flying) { C.hoverWant = false; if (C.fold > 0) C.fold = Math.max(0, C.fold - dt / 1.0); return false; }
  if (C.hoverWant && player.jump) { const now = clock.elapsedTime; if (now - (C.tapT ?? -9) < 0.35) { C.hoverWant = false; C.tapT = -9; toast("Landen – Räder klappen aus"); } else C.tapT = now; player.jump = false; }   // Leertaste doppelt tippen = landen (Nicolas 2026-11-12)
  const sp = C.spec, up = keys.has("Space") || jumpHeld ? 1 : 0, dn = keys.has("KeyC") || downHeld ? 1 : 0;
  if (C.hoverWant) C.fold = Math.min(1, C.fold + dt / 1.0);
  const e = C.fold * C.fold * (3 - 2 * C.fold);
  C.v += (th * 30 - C.v) * Math.min(1, dt * (th ? 0.7 : 0.25)); C.h += st * 1.3 * dt; player.yaw += st * 1.3 * dt;
  C.vy += ((C.hoverWant ? (C.fold < 1 ? 0 : (up - dn) * 6) : -4) - C.vy) * Math.min(1, dt * 3);
  let nx = C.x - Math.sin(C.h) * C.v * dt, nz = C.z - Math.cos(C.h) * C.v * dt;
  [nx, nz] = carSchieben(C, sp, nx, nz, Math.abs(C.v) * dt);
  const far = Math.hypot(nx, nz); if (far > LIMIT) { nx *= LIMIT / far; nz *= LIMIT / far; }
  // Wand oder Steilhang voraus (mehr als 1 m ueber dem Fahrzeug): nicht hineinfliegen, sondern davor bremsen und steigen (Review 2026-12-24: am Manor-Hang war er bis 7 m unter dem Rasen)
  const oben = gothamDeckOben(C.x, C.z, C.y), offen = oben === Infinity && C.y > terrainH(C.x, C.z) - 1.5;   // unter der oberen Strasse oder der Erde zaehlt der Boden darueber nicht
  if (offen && carSupport(nx, nz, C.y + 3) > C.y + 1) { nx = C.x; nz = C.z; C.v *= Math.exp(-6 * dt); }
  C.x = nx; C.z = nz;
  let ny = Math.min(400, C.y + C.vy * dt);
  { let cap = oben - sp.bodyH - 0.05; for (const lz of sp.pts) cap = Math.min(cap, dkCeil(C.x + lz * Math.sin(C.h), C.z + lz * Math.cos(C.h), sp.R, C.y + sp.bodyH - 0.3) - sp.bodyH - 0.05);   // Brueckenteile als Decke (Nicolas 2026-11-14: nicht durch die Fahrbahn hochfliegen)
    if (ny > cap) { ny = Math.max(cap, Math.min(ny, C.y)); if (C.vy > 0) C.vy = 0; } }
  let floor = carGround(oben < Infinity ? Math.min(Math.max(C.y, ny) + 0.3, GOT.STR - 2.6) : Math.max(C.y, ny) + 0.3).y; const grund = floor;
  { const w = waterAt(C.x, C.z); if (w !== null && C.hoverWant && C.y > w - 0.7) floor = Math.max(floor, w); }   // ueber Wasser schweben statt eintauchen; Landen setzt weiter auf dem Grund auf
  // Gelaende der naechsten 0,8 s: frueh genug steigen
  let vor = floor; if (offen) for (const t of [0.25, 0.5, 0.8]) { const g = groundAt(C.x - Math.sin(C.h) * C.v * t, C.z - Math.cos(C.h) * C.v * t, C.y + 6); if (g < C.y + 25 && g > vor) vor = g; }
  if (grund < terrainH(C.x, C.z) - 2) { vor = floor; ny = Math.min(ny, floor + 1.5); }   // unter der Erde (Garage, Tunnel, Hoehle): nur knapp ueber dem Boden schweben
  if (C.hoverWant) {
    const min = vor + 0.6 * e;                                            // Abheben im Takt der Klapp-Animation
    if (ny < min) { ny = Math.min(min, Math.max(ny, C.y) + 1.2 * dt + (min - Math.max(ny, C.y)) * Math.min(1, dt * 6)); if (C.vy < 0) C.vy = 0; }
    ny = Math.max(ny, floor + 0.05 * e);                                  // nie im Boden
    C.lowT = dn && ny <= floor + 0.65 ? (C.lowT || 0) + dt : 0;           // C unten halten = landen
    if (C.lowT > 0.4) { C.hoverWant = false; toast("Landen – Räder klappen aus"); }
  } else {
    C.fold = Math.min(C.fold, Math.max(0, (ny - floor) / 1.5));          // Raeder klappen beim Sinken wieder aus
    if (ny <= floor + 0.02) { ny = floor; C.flying = false; C.air = false; C.vy = 0; C.fold = 0; C.lowT = 0; toast("Gelandet"); }
  }
  C.y = ny;
  C.pitch += (-th * 0.08 - C.pitch) * Math.min(1, dt * 2); C.roll += (st * 0.22 * Math.min(1, Math.abs(C.v) / 8) - C.roll) * Math.min(1, dt * 3);
  if (Math.abs(C.v) > 3) player.yaw += wrapA(C.h + (C.v < 0 ? Math.PI : 0) - player.yaw) * Math.min(1, dt * 1.2);
  C.throttle = th > 0.1 ? 1 : 0; player.jump = false; C.gier = st * 1.3; federStep(C, sp, dt);
  speedEl.textContent = Math.round(Math.abs(C.v) * 3.6) + " km/h" + (C.fold < 1 && C.hoverWant ? " · Räder klappen ein" : C.hoverWant ? " · schwebt" : " · landet"); nitroEl.hidden = true;
  carPose(dt);
  return true;
}
function carStep(dt) {
  const C = CAR, sp = C.spec; carNear();
  let th = 0, st = 0;
  if (keys.has("KeyW") || keys.has("ArrowUp")) th += 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) th -= 1;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) st += 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) st -= 1;
  th -= moveStick.y; st -= moveStick.x;
  if (C.empT && C.empT > performance.now()) { th = 0; carMsg("EMP: Motor gestört – noch " + Math.ceil((C.empT - performance.now()) / 1000) + " s"); }   // EMP-Gewehr (schusswaffen.js)
  C.throttle = th > 0.1 ? 1 : 0;
  look(lookStick.x * 2.6 * dt, lookStick.y * 1.8 * dt);
  if (sp.hover && hoverStep(C, dt, th, st)) return;                         // DeLorean: einklappen / schweben
  // Nitro (Nachtfalke, Nicolas 2026-11-09: statt Sprung): Leertaste halten = Schub aus der Duese, die Leiste leert sich (ca. 4 s Vorrat);
  // nach dem Loslassen 2 s Pause, dann laedt sie Stueck fuer Stueck nach (alle 0,6 s ein Zehntel)
  if (C.boostE === undefined) { C.boostE = 1; C.boostT = 0; }
  const boostKey = player.jump || jumpHeld || keys.has("Space");   // Leertaste gedrueckt halten (Nicolas 2026-11-12: vorher nur der Moment des Drueckens)
  const boosting = !!sp.boost && boostKey && !C.air && !C.wet && th >= 0 && C.boostE > 0;
  if (sp.boost) {
    if (boosting && !C.boostOn) engineJet();
    C.boostOn = boosting;
    nitroStep(C, boosting, dt);   // Vorrat leeren / nachladen (modelle.js)
    if (boostKey && C.boostE <= 0) carMsg("Nitro leer – lädt nach");
  }
  const max = C.wet ? 0.3 : sp.maxF * (C.towed ? TOW.slow : 1) + (boosting ? 40 / 3.6 : 0);   // mit Auto am Haken langsamer   // Nitro: 40 km/h ueber dem Hoechsttempo ; sonst nur W bis zum Hoechsttempo, im Wasser steckt man fest
  // Lenken (Fahrradmodell, bei Tempo weniger Einschlag), Gas/Bremse
  // Anlaufzeit (Nicolas 2026-11-11): kurz A/D tippen lenkt nur leicht, erst gehalten voller Einschlag (25 % -> 100 % in 0,45 s, weich)
  lenkStep(C, sp, st, dt); C.gier = 0;   // Anlaufzeit und Einschlag (modelle.js, gleich wie Werkstatt); gier = Drehrate fuer Fliehkraft und Kamera
  if (!C.air) {
    const KP = C.wet ? { k: Math.tan(C.steer) / sp.wb, dec: 0, thF: 1 } : kurvenPhysik(sp, C.v, C.steer, th, max);   // Haftgrenze, Kurvenwiderstand (modelle.js)
    C.aLat = C.v * C.v * Math.abs(KP.k);
    const dh = C.v * KP.k * dt * driftStep(C, sp, st, keys.has("KeyQ"), dt);   // Drift mit Q (modelle.js)
    C.h = wrapA(C.h + dh); C.gier = dt > 0 ? dh / dt : 0; if (!C.turret) player.yaw += dh;   // Panzer: Lenken dreht nur die Wanne, Blick und Turm bleiben
    // Hang (Nicolas 2026-11-08): Hangabtrieb statt harter Sperre. Steigung aus dem Gelaende vor/hinter dem Fahrzeug (nur auf freiem
    // Gelaende; Tunnel, Hallen, Hoehle liefern -100 bzw. liegen weit weg). Bergauf bremst die Schwerkraft, bergab wird man schneller;
    // ueber der Grenzsteigung des Fahrzeugs (spec.grade) drehen die Raeder durch: kein Vortrieb mehr, man rollt mit Schwung weiter und dann zurueck.
    const hx = -Math.sin(C.h), hz = -Math.cos(C.h), gF = carSlopeG(C.x + hx * 1.2, C.z + hz * 1.2, C.y), gB = carSlopeG(C.x - hx * 1.2, C.z - hz * 1.2, C.y);
    const onTerrain = gF > -50 && gB > -50 && Math.abs(gF - C.y) < 2 && Math.abs(gB - C.y) < 2;
    const slope = onTerrain ? Math.atan2(gF - gB, 2.4) : 0, maxG = (sp.grade || 40) * Math.PI / 180;
    const grip = boosting ? 1 : th > 0 && slope > 0 ? clamp01((maxG - slope) / 0.14) : 1;   // 8 Grad Uebergang bis zum Durchdrehen
    const held = th === 0 && Math.abs(C.v) < 0.6 && slope < maxG;            // Stillstand ohne Gas: Bremse haelt
    const crawl = sp.tracks && th > 0 && slope > 0.05;                        // Ketten (Panzer, Nicolas 2026-11-11): mit Gas kein Zurueckrollen, steil nur im Kriechtempo
    if (held) C.v = 0; else if (crawl) C.v = Math.min(C.v, Math.max(1.5, max * (1 - slope / maxG))); else C.v -= SLOPE_G * Math.sin(slope) * dt;
    C.slope = slope;
    antriebStep(C, sp, th, max, KP, grip, dt);   // Gas, Bremse, Ausrollen, Kurvenwiderstand (modelle.js, gleich wie Werkstatt)
    if (boosting && C.v < max) C.v = Math.min(max, C.v + 80 * dt);                                            // Nitro 5-mal so stark (Nicolas 2026-11-09)
    if (C.v > max) C.v = Math.max(max, C.v - (C.slope < -0.05 ? 4 : 14) * dt);   // bergab darf man etwas ueber das Hoechsttempo rollen
    C.v = Math.max(th < 0 ? -(sp.revMax || 8) : -Math.max(16, sp.revMax || 0), C.v);                                     // rueckwaerts den Hang hinunter auch schneller
    // Sprung mit Schub (nur Tumbler: ohne Rampe)
    if (sp.jump && (player.jump || jumpHeld)) {
      const cd = sp.name === "Tumbler" ? 10 : 0, left = cd - (clock.elapsedTime - (C.jumpT ?? -99));   // Tumbler: Sprung nur alle 10 s (Nicolas 2026-11-16)
      if (left > 0 && C.v >= 14 && !C.wet) { if (player.jump) carMsg("Sprung lädt noch " + Math.ceil(left) + " s"); }
      else if (C.v >= 14 && !C.wet) { C.jumpT = clock.elapsedTime; C.air = true; C.vy = 7.5; C.v += C.jetM ? 6 : 3; C.jet = 0.9; toast("Sprung!"); if (C.jetM) engineJet(); }   // Batpod: Sprung ohne Duese/Schub
      else if (player.jump) carMsg("Für den Sprung schneller fahren (ab 50 km/h)");
    }
  }
  if (sp.tow && player.jump) towToggle(C);                                     // Abschleppwagen: Leertaste = Auto anhaengen / absetzen
  player.jump = false;
  // Bewegen mit Kollision (Kreise entlang der Karosserie)
  const fx = -Math.sin(C.h), fz = -Math.cos(C.h), x0 = C.x, z0 = C.z;
  let nx = C.x, nz = C.z;
  if (vehPushStep(C, nx + fx * C.v * dt, nz + fz * C.v * dt, dt) && sp.push) C.v *= Math.max(0, 1 - dt * 1.2);           // jedes Fahrzeug schiebt nach Masse; Schaufel mit etwas Widerstand
  // in Teilschritten von hoechstens einem halben Kollisionsradius (Review 2026-12-24: mit 30 Bildern/s fuhr man mit 150 km/h durch das geschlossene Einfahrtstor)
  for (let t = 0, n = Math.max(1, Math.min(12, Math.ceil(Math.abs(C.v) * dt / (sp.R * 0.5)))), d = C.v * dt / n; t < n; t++) [nx, nz] = carSchieben(C, sp, nx + fx * d, nz + fz * d, Math.abs(d));
  const moved = Math.hypot(nx - x0, nz - z0);
  if (!C.air) {
    const g0 = carSlopeG(x0, z0, C.y), g1 = carSlopeG(nx, nz, C.y);
    const wallT = CAR.spec.tracks ? Math.tan(80 * Math.PI / 180) : WALL_TAN;   // Ketten: erst ab 80 Grad Wand
    if (!boosting && moved > 1e-6 && g1 - g0 > wallT * moved && C.y < g0 + 0.3) {   // mit Nitro kommt man jede Gelaendewand hoch
      // Echte Wand (ueber ca. 65 Grad): nicht hart stoppen, sondern entlang der Hoehenlinie abgleiten (Anteil bergauf entfernen)
      const e = 0.4, gx = carSlopeG(x0 + e, z0, C.y) - carSlopeG(x0 - e, z0, C.y), gz = carSlopeG(x0, z0 + e, C.y) - carSlopeG(x0, z0 - e, C.y), gl = Math.hypot(gx, gz);
      let mx = nx - x0, mz = nz - z0;
      if (gl > 1e-6 && Math.abs(gx) < 50 && Math.abs(gz) < 50) { const ux = gx / gl, uz = gz / gl, up = mx * ux + mz * uz; if (up > 0) { mx -= ux * up; mz -= uz * up; } }
      const sx = x0 + mx * 0.9, sz = z0 + mz * 0.9;
      if (carSlopeG(sx, sz, C.y) - g0 <= wallT * Math.hypot(mx, mz) + 0.02) { nx = sx; nz = sz; } else { nx = x0; nz = z0; }
    }
    if (C.y > -3 && seaD(nx, nz) > -40 && terrainH(nx, nz) < WATER_Y - 0.5 && carSupport(nx, nz, C.y) < WATER_Y - 0.5) { nx = x0; nz = z0; }   // Steilkueste
  }
  if (C.y > -3 && coastEdge(nx, nz, x0, z0, 6)) { nx = x0; nz = z0; if (!C.air) C.v *= 0.3; }   // Klippenkante: Fahrzeuge halten 6 m vor der Kuestenlinie (auch im Flug)
  if (siloEdge(nx, nz, x0, z0, C)) { nx = x0; nz = z0; if (!C.air) C.v *= 0.3; }                 // offenes Silo: am Rand anhalten (Nicolas 2026-11-11)
  const far = Math.hypot(nx, nz); if (far > LIMIT) { nx *= LIMIT / far; nz *= LIMIT / far; }
  C.x = nx; C.z = nz;
  if (dt > 0) { const along = ((nx - x0) * fx + (nz - z0) * fz) / dt; if (Math.abs(along) < Math.abs(C.v) - 0.5) C.v = C.air ? along * 0.9 : along; }   // an Hindernissen abbremsen
  // Hoehe: am Boden haften, ueber Kanten abheben, im Flug Schwerkraft
  // Kippschutz (Nicolas 2026-11-11, Panzer stand senkrecht im Silo): liegt der Boden unter der Mitte mehr als 35 % des Radstands (mind. 0,6 m) unter der Ebene der Raeder und
  // steht das Fahrzeug schraeg, haengt es ueber einer Kante (kein Hang): dann faellt es (Flug mit begrenzter Neigung) bis die Mitte aufsetzt
  const overEdge = q => q.hc < q.y - Math.max(0.6, 0.35 * sp.wb) &&   // Schwelle mit dem Radstand (Nicolas 2026-11-11: am Hangfuss zuckte der Panzer, eine Mulde ist keine Kante)
    Math.max(Math.abs(q.pitch), Math.abs(q.roll)) > 0.35;
  const gr = carGround(C.y);
  if (!C.air) {
    if (gr.y >= C.y - 0.5 && !overEdge(gr)) { const lim = ((sp.grade || 40) + 10) * Math.PI / 180, cg = v => Math.max(-lim, Math.min(lim, v));   // Neigung hoechstens Steigvermoegen + 10 Grad (Kante statt Hang)
      C.y = gr.y; C.vy = 0; C.pitch += (cg(gr.pitch) - C.pitch) * Math.min(1, dt * 10); C.roll += (cg(gr.roll) - C.roll) * Math.min(1, dt * 10); hullLift(C); }
    else { C.air = true; C.vy = 0; }
  } else {
    const yAlt = C.y; C.vy -= CAR_G * dt; C.y += C.vy * dt;
    const g2 = carGround(Math.max(yAlt, C.y)), e2 = overEdge(g2), land = e2 ? g2.hc : g2.y, cl = v => e2 ? Math.max(-0.35, Math.min(0.35, v)) : v;
    if (C.y <= land) { C.y = land; C.air = false; C.vy = 0; C.pitch = cl(g2.pitch); C.roll = cl(g2.roll); if (!e2) hullLift(C); }
    if (C.y <= land + 0.01 && e2) {   // haengt nach dem Fallen noch an der Kante: zur tieferen Seite schieben (in 25-cm-Schritten, hoechstens 6 m), bis es ganz aufsetzt
      const a = -Math.sign(g2.pitch), b = Math.abs(g2.roll) > 0.1 ? -Math.sign(g2.roll) : 0, n = Math.hypot(a, b) || 1, dx = (-Math.sin(C.h) * a + Math.cos(C.h) * b) / n, dz = (-Math.cos(C.h) * a - Math.sin(C.h) * b) / n;
      for (let k = 0; k < 24; k++) { C.x += dx * 0.25; C.z += dz * 0.25; const g3 = carGround(C.y); if (!overEdge(g3)) { C.y = Math.max(C.y, g3.y); C.pitch = g3.pitch; C.roll = g3.roll; break; } } }
    else { const tp = Math.max(-0.12, Math.min(0.2, Math.atan2(C.vy, Math.max(8, Math.abs(C.v))) * 0.4));   // im Flug nur leicht neigen (Nicolas: nach tiefen Spruengen kippte die Nase stark nach vorne)
      C.pitch += (tp - C.pitch) * Math.min(1, dt * 2); C.roll *= 0.95; }
  }
  if (sp.bike) legenStep(C, sp, dt);   // Motorrad legt sich in die Kurve (fahrgefuehl.js)
  // Wasser: Teich, See, Meer
  const surf = waterAt(C.x, C.z), wet = surf !== null && C.y < surf - 0.6;
  if (wet && !C.wet) toast((sp.anzeige || sp.name) + " steckt im Wasser – R setzt zurück");
  C.wet = wet;
  if (wet) C.v *= Math.pow(0.15, dt);
  // steht es trotzdem lange sehr steil (Raupen ab 80, sonst ab 60 Grad), zurueck an den letzten sicheren Punkt
  C.tipT = Math.max(Math.abs(C.pitch), Math.abs(C.roll)) > (sp.tracks ? 1.4 : 1.05) ? (C.tipT || 0) + dt : 0;
  if (C.tipT > 1.5) { C.tipT = 0; carReset(); return; }
  // sicheren Punkt merken (fuer R)
  C.safeT += dt;
  if (C.safeT > 0.5 && !C.air && !C.wet) { C.safeT = 0; C.safe = { x: C.x, z: C.z, y: C.y, h: C.h }; }
  // Blick folgt dem Kurs; rueckwaerts schwenkt die Kamera nach vorne und schaut nach hinten (Nicolas 2026-11-10)
  if (Math.abs(C.v) > 3 && !C.air && !C.turret) player.yaw +=   // Panzer: Kamera bleibt beim Turm (Maus zielt)
    wrapA(C.h + (C.v < 0 ? Math.PI : 0) - player.yaw) * Math.min(1, dt * 1.2);
  speedEl.textContent = Math.round(Math.abs(C.v) * 3.6) + " km/h";
  nitroEl.hidden = !C.spec.boost;
  if (C.spec.boost) { const b = nitroEl.lastChild.firstChild; b.style.width = Math.round((C.boostE ?? 1) * 100) + "%"; nitroEl.className = C.boostOn ? "on" : C.boostLock ? "lock" : (C.boostE ?? 1) < 1 ? "load" : ""; }
  federStep(C, sp, dt, C.gier, (x, z, y) => carSupport(x, z, y));   // Karosserie federt, jedes Rad folgt einzeln dem Boden
  carPose(dt);
}
// Kamera: hinter dem Fahrzeug (stoesst nicht durch Waende/Gelaende) oder Fahrersicht
const camBlocked = (x, y, z) => {
  if (dkIn(x, y, z, 0.2)) return true;                                    // gedrehte Kollision (Brueckenteile, Wayne Tower)
  if (y < terrainH(x, z) + 0.2 && dkInRoom(x, y, z)) return false;       // Hohlraum unter der Erde (Wayne Tower: Tiefgaragen, Gang, geheimer Stock)
  { const b = gothamDeckCam(x, y, z); if (b !== undefined) return b; }   // zweistoeckige Strassen (G2e): Platte und Waende
  for (const s of nearS) if (s.on && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && y > s.y0 && y < s.y1) return true;
  for (const c of nearC) if (c[2] > 0 && (x - c[0]) ** 2 + (z - c[1]) ** 2 < c[2] * c[2] && circHat(c, y)) return true;
  if (y >= terrainH(x, z) + 0.2) return false;                           // ueber dem Gelaende frei
  // unter der Erde nur in Hohlraeumen: Garage, Hangfuss-Tunnel, Schacht, Haus, Waterfall-Exit-Roehre, Hoehlen
  // Garage: nur in Garagenhoehe und mind. 1,2 m vom Rand (der Umriss schliesst die Waende ein; Nicolas: man sah durch die Wand)
  if (y < HILL - 0.6 && y > GY + HILL - 0.5 && [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]].every(([a, b]) => inPoly(GARAGE, x + a, z + b))) return false;
  if (y < HILL - 0.6 && y > GY + HILL - 0.5 && GRAMP.inP(x, z, -1.2)) return false;   // Garagenrampe: Wendeplatz
  if (GRAMP.door && GRAMP.door.open > 0.9 && x > 2 && x < 7.5 && z > GRAMP.D0 + 0.8 && z < GRAMP.D1 - 0.8 && y > GY + HILL - 0.5 && y < GY + HILL + 3) return false;   // durchs offene Rampentor
  if (GRAMP.inF(x, z, -0.5) && y > GRAMP.y(z) + 0.3) return false;                  // ueber der (offenen) Klappe frei bis zum Himmel (Nicolas: Kamera wackelte)
  if (y > HF_Y - 0.5 && (inHfTun(x, z, y) || (y < HILL - 0.6 && inRect(CSH_OUT, x, z)))) return false;
  if (inSilo(x, z, -0.8) && y > UY - 1) return false;
  if (y > UY - 1 && y < UY + UH + 1.2 && (axtIn(x, z, -1.2) || inRect(HGX, x, z, -1.2))) return false;   // Gang und Hangar-Erweiterung (hoehere Decke)                     // Flugzeug-Silo (offene Klappen; geschlossen sperren ihre Quader)
  if (inPoly(HOUSE, x, z) && y > HILL + FL0 + 0.3) return false;                   // Haus nur ueber dem Plateau (darunter Garage/Hoehle)
  // Grenzen bewusst weiter innen als die sichtbaren Flaechen (Decken sind unregelmaessig; Nicolas: lieber weiter innen)
  const w = wfNear(x, z, WF_HW - 0.8); if (w && y > w.y - 0.5 && y < w.y + 4.8) return false;
  if (y > LY - 1 && y < LY + 5.4 && caveAt(x, z) !== 0 && caveAt(x + 0.9, z) !== 0 && caveAt(x - 0.9, z) !== 0 && caveAt(x, z + 0.9) !== 0 && caveAt(x, z - 0.9) !== 0) return false;   // Hoehlendecke hängt bis ca. 3,8 m tiefer als LY+LH
  if (y > UY - 1 && y < UY + UH - 1.8 && caveUpAt(x, z)) return false;
  if (y > SEA_Y + 0.3 && y < SEA_Y + 8.5 && [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].every(([a, b]) => { const c = caveAt(x + a, z + b); return c === 2 || c === 4 || c === 3; })) return false;   // ueber dem Hoehlenwasser (Boot-Kamera)
  return true;
};
function carCamera(dt = 1 / 60) {
  const C = CAR, sp = C.spec; scheibenAus(C, C.view === 1);
  player.pos.set(C.x, C.y + 0.6, C.z);
  // Tempo-Gefuehl (modelle.js): Sichtfeld, Kamera naeher/tiefer, Vibrieren; nicht mit Turm (Zielen/Zoom setzen den Sichtwinkel)
  // Kamera-Tempo geglaettet (Nicolas 2026-11-12: beim Abheben/Landen des DeLorean sprang die Kamera): Sichtfeld, Abstand und Hoehe gleiten in ca. 0,4 s;
  // in der Luft zaehlt 0 (Sprung), Schweben zaehlt als Fahrt
  const camT = C.air && !C.flying ? 0 : Math.abs(C.v); C.camV = C.camV === undefined ? camT : C.camV + (camT - C.camV) * Math.min(1, dt * 2.5);
  const TG = tempoGefuehl(C.camV, clock.elapsedTime);
  if (!C.turret && Math.abs(camera.fov - TG.fov) > 0.05) { camera.fov = TG.fov; camera.updateProjectionMatrix(); }
  // Kamera dreht beim Lenken leicht mit (Nicolas 2026-12-28; fahrgefuehl.js), ausser beim Zielen mit dem Turm
  const K = blickStep(C.blick || (C.blick = {}), C.gier || 0, C.v * (C.gier || 0), dt, C.turret ? 0 : 1, sp.bike ? 1.8 : 1), F = C.fe;
  if (C.view === 1) {   // Fahrersicht: der Kopf sitzt im Fahrzeug und geht mit Neigung, Federung und Schraeglage mit
    camera.position.set(...sp.seat).applyQuaternion(C.g.quaternion).add(C.g.position);
    camera.rotation.set(player.pitch + TG.sy * 0.15, player.yaw + K.dreh * 1.2 + TG.sx * 0.1, K.kipp + (F ? F.r * 0.4 : 0) + (sp.bike ? C.lean * 0.35 : 0), "YXZ");
    return;
  }
  const D = sp.camD * TG.dK, H = Math.max(0.9, Math.min(7, 2.2 - player.pitch * 6)), tx = C.x, ty = C.y + (F ? F.y : 0) + sp.camH, tz = C.z, yaw = player.yaw - K.nach;   // F.y: ueber Bordsteine und nach Spruengen federt die Kamera mit, statt zu springen
  const dx = Math.sin(yaw) * D, dy = Math.max(0.5, H - 1.3 + 0.9 + TG.hK), dz = Math.cos(yaw) * D;
  let k = 1;
  for (let t = 0.12; t <= 1.0001; t += 0.06) if (camBlocked(tx + dx * t, ty + dy * t, tz + dz * t)) { k = Math.max(0.12, t - 0.08); break; }
  camera.position.set(tx + dx * k + TG.sx, ty + dy * k + TG.sy, tz + dz * k);
  camera.lookAt(tx, ty + 0.3, tz); blickAuf(K);
}
// Jede Bildschleife: Drehscheibe und Autoaufzug mitnehmen, geparkte Fahrzeuge am Boden halten (Hebebuehne), Kreise, Sichtbarkeit, Kamera
let vehFrame = 0;
function carFrame(dt) {
  const active = VEH.find(v => v.on) || null, L = CAR_LIFT && CAR_LIFT.L, tt = world.userData.turntable, ttR = 60 * CAVE_SC, w = dt * 0.05, bay = world.userData.liftBay;
  vehFrame++;
  const prev = CAR; if (DRIFT.smoke.length && (!active || active.air || active.flying)) driftRauch(dt);   // Reifenqualm verzieht sich auch, wenn niemand faehrt
  for (const v of VEH) {
    v.g.visible = v.on || (Math.hypot(camera.position.x - v.x, camera.position.z - v.z) + Math.abs(camera.position.y - v.y) * 0.5 < 160 && (ugVis || v.y > terrainH(v.x, v.z) - 1.5));   // weit weg ausblenden; unter der Erde (Garage, Batcave) nur, wenn der Untergrund sichtbar ist (start.js)
    v.spun = Math.abs(v.y - LY) < 0.5 && Math.hypot(v.x - tt.position.x, v.z - tt.position.z) < ttR;
    if (v.spun && dt > 0) {                                                // Drehscheibe: mitdrehen (wie der Spieler)
      const c = Math.cos(w), s = Math.sin(w), dx = v.x - tt.position.x, dz = v.z - tt.position.z;
      v.x = tt.position.x + dx * c + dz * s; v.z = tt.position.z - dx * s + dz * c; v.h += w; if (v.on) player.yaw += w;
    }
    if (v.fe && !v.on) { if (v.towBy || v.windeBy || v.windeFall || v.dead) federAus(v); else { v.v = 0; const ruhig = abstellen(v, v.spec, dt); federStep(v, v.spec, dt); CAR = v; carPose(0); if (!v.fe.wach && ruhig) federAus(v); } }   // nach dem Aussteigen ausfedern
    if (v.on || v.towBy || v.windeBy || v.windeFall) continue;   // am Haken (Abschleppwagen) bzw. an der Seilwinde des Cougar (militaer.js)                                         // am Haken: Lage kommt aus towStep
    if (areaPending(v.x, v.z)) { const P = walking ? player.pos : camera.position; if (Math.hypot(P.x - v.x, P.z - v.z) < 80) areaEnsure(v.x, v.z); else continue; }   // Bereich noch nicht gebaut (kern/bereiche.js): warten, nah sofort bauen
    if (v.warten && v.warten()) continue;                                 // steht auf einem Deck, das noch gebaut wird (gekaufte Autos, ui/handy.js)
    const lifting = L && L.state === "moving" && CAR_LIFT.inCar({ x: v.x, y: v.y, z: v.z }), atBay = (bay && Math.hypot(v.x - bay.x, v.z - bay.z) < 4) || GRAMP.inF(v.x, v.z, 1.5);   // Hebebuehne, Garagenrampe: jedes Bild
    let run = lifting || atBay || !v.settled || (vehFrame + v.idx) % 15 === 0;
    if (run && !lifting && v.settled && Math.hypot(player.pos.x - v.x, player.pos.z - v.z) > 80) run = false;   // geparkt und weit weg
    if (!run && !v.spun) continue;
    CAR = v;
    if (lifting) { v.y = L.y; v.air = false; v.vy = 0; v.settled = false; }
    else if (run) {
      carNear();
      const gr = carGround(v.y);
      if (gr.y >= v.y - 0.8 && gr.y <= v.y + CAR_STEP) { v.settled = Math.abs(gr.y - v.y) < 0.005; v.y = gr.y; v.pitch = gr.pitch; v.roll = gr.roll; }
      else if (gr.y < v.y) { v.settled = false; v.y = Math.max(gr.y, v.y - 9 * dt); }
      else v.settled = true;
    }
    v.v = 0; if (!v.fe) { v.lean = parkLage(v.spec); v.leanv = 0; } carCircles(true); carPose(dt);
  }
  CAR = active || prev;
  if (active) {
    if (L && L.state === "moving" && CAR_LIFT.inCar({ x: active.x, y: active.y, z: active.z })) { active.y = L.y; active.air = false; active.vy = 0; }
    if (active.towed) towStep(active, dt);
    if (walking) { carNear(); carPose(0); carCamera(dt); engineUpdate(active); }
  }
}
