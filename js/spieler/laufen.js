// Batverse – Laufmodus und Geist: Spieler, Kollision, Boden, Wasser, Begehen/Orbit
// Teil der Seite sachen/batverse/ (klassisches Skript, Reihenfolge in index.html; gemeinsame Namen ueber den globalen Bereich)
"use strict";

// ===================== Laufmodus =====================
const touch = matchMedia("(pointer: coarse)").matches;
document.body.classList.toggle("touch", touch);
const EYE = 1.62, BODY = 1.8, RADIUS = 0.3, STEP = 0.45, WALK = 4.6, RUN = 9, JUMP = 6.4, GRAVITY = 22, LIMIT = WELT_R;   // Insel-Welt (I2): bis hinter die Inselkueste
const START = { x: 22, z: 0, yaw: Math.PI / 2 };                        // Blick nach Westen auf das Rondell (Ostrand des Plateaus)
const player = { pos: new THREE.Vector3(START.x, 0, START.z), vy: 0, yaw: START.yaw, pitch: 0.05, onGround: true, jump: false };
const keys = new Set();
let walking = false, dragging = false, jumpHeld = false, downHeld = false;
// Geistmodus (01): fliegen ohne Kollision und Schwerkraft, 20-mal Gehtempo, Aufzug/Tore reagieren nicht
let ghost = false;
const GHOST = WALK * 20, hintEl = document.getElementById("hint"), HINT_WALK = hintEl.innerHTML;
const orbitView = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
function pushOut(p, feet, nurWelt = 0) {   // nurWelt: ohne Fahrzeuge (Aufruf aus sich selbst, siehe unten)
  const [nS, nC] = collNear(p.x - 2, p.x + 2, p.z - 2, p.z + 2);   // K2: nur Hindernisse in der Naehe (Kreise bis r 1,7)
  for (const s of nS) {
    if (!s.on || s.y1 <= feet + STEP || s.y0 >= feet + BODY) continue;
    const cx = Math.max(s.x0, Math.min(p.x, s.x1)), cz = Math.max(s.z0, Math.min(p.z, s.z1));
    const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= RADIUS * RADIUS) continue;
    if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + dx / d * RADIUS; p.z = cz + dz / d * RADIUS; }
    else {
      const out = [[p.x - s.x0, -1, 0], [s.x1 - p.x, 1, 0], [p.z - s.z0, 0, -1], [s.z1 - p.z, 0, 1]].sort((a, b) => a[0] - b[0])[0];
      p.x += out[1] * (out[0] + RADIUS); p.z += out[2] * (out[0] + RADIUS);
    }
  }
  // Kreise mehrmals aufloesen (Kreisketten an Waenden: genau zwischen zwei Kreisen schob einer Durchgang fast nur seitlich, beim Rennen rutschte man durch; Untergrund-Pruefung 2026-11-16)
  let rmTop; const roomTop = () => rmTop ?? (rmTop = typeof dkInRoom === "function" ? (dkInRoom(p.x, feet + 0.5, p.z) || { y1: Infinity }).y1 : Infinity);   // Decke des Raums unter der Erde, in dem man steht
  for (let it = 0; it < 4; it++) { let moved = false;
  for (const c of nC) { if (c.fz) continue; const [cx, cz, r, top, unten] = c;   // c.fz: Fahrzeug, dessen genaue Form gilt (fahrzeugstoss.js)
    if (top !== undefined && (feet >= top || (unten !== undefined ? feet + BODY <= unten : feet < top - 8) || roomTop() < top - 1.5)) continue;   // Hindernis mit Hoehe gilt nur auf seiner Ebene; nicht in einem Raum darunter (U-Bahn-Gang unter Laternen, 2026-11-20)
    const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz), min = r + RADIUS;
    if (d < min - 1e-4 && d > 1e-6 && (top !== undefined || circHat([cx, cz, r], feet))) { p.x = cx + dx / d * min; p.z = cz + dz / d * min; moved = true; }
  }
  if (!moved) break; }

  dkPush(p, feet + STEP, feet + BODY, RADIUS);                             // gedrehte Kollision (kern/drehkoll.js)
  if (!nurWelt && typeof fzStoss === "function") { for (let i = 0; i < 3 && fzStoss(p, feet) > 1e-3; i++) pushOut(p, feet, 1); fzHalt(p, player.pos, feet); }   // Karosserie und Tueren, danach nochmals die Waende (fahrzeugstoss.js, Nicolas 2026-12-31)
  const far = Math.hypot(p.x, p.z);
  if (far > LIMIT) { p.x *= LIMIT / far; p.z *= LIMIT / far; }
}
// Boden ohne Quader: unter der Erde in der Garage (Boden dort aus Quadern), sonst Gelaende
// gedrehte Teile und Hohlraeume (kern/drehkoll.js) ueber dem bisherigen Boden
function groundAt(x, z, feet = 0) { return dkGround(x, z, feet, groundAt0(x, z, feet)); }
function groundAt0(x, z, feet = 0) {
  { const g = gothamBridgeAt(x, z, feet); if (g !== null) return g; }      // Gotham-Bruecken (G2c): Fahrbahn fuer wen oben ist
  { const g = gothamRoadAt(x, z, feet); if (g !== null) return g; }      // Gotham-Festlandstrassen (G2d)
  if (GSTR.walkAt && feet > GOT.STR - 1 && feet < GOT.STR + 3 && inGothamG0(x, z) && GSTR.walkAt(x, z)) return GOT.STR + GSTR.RAISE;   // Gotham-Gehsteige 15 cm hoch
  { const g = gothamDeckAt(x, z, feet); if (g !== null) return g; }      // zweistoeckige Strassen (G2e): oben Fahrbahn, unten Lower Level, Rampen
  const sn = serpNear(x, z, SERP_W / 2);                                  // Boden auf Strassen: yf = glatt zwischen den 1-m-Proben (vorher Stufen, Zittern)
  if (GRAMP.inF(x, z) && feet > GY + HILL - 2) return GRAMP.y(z);          // Garagenrampe: Klappe (Hoehe je nach Stellung), Wendeplatz unter der Decke
  if (feet < HILL - 1 && GRAMP.inP(x, z)) return GY + HILL;
  if (feet > HILL - 3 && Math.hypot(x - RON.x, z - RON.z) < RON.r - 0.3) { const fd = Math.hypot(x - FOUNT.x, z - FOUNT.z); return fd < FOUNT.r - 0.4 ? FOUNT.floor + HILL : fd < FOUNT.r ? FOUNT.rim + HILL : HILL + 0.05; }   // Rondell eben wie der Kiesbelag (Nicolas: Rolls stand schief, Serpentinen-Anfang/Angleichung)
  if (sn && feet > sn.y - 2) return sn.yf + 0.07;                         // Serpentine (A5)
  // Portalkopf Westweg (Nicolas 2026-11-11: Loch oben auf dem Tunnel): ueber der Tunneldecke traegt das Gelaendestueck ueber dem Tunnelmund
  // (gleiche Formel wie in aufzuege/autoaufzug.js), nicht die Kiesstrasse darunter
  { const cap = hfCap(x, z); if (cap !== null && feet > (x > HF_XP ? HF_Y + 5.3 : cap - 2)) return Math.max(terrainH(x, z), cap) + 0.04; }
  for (const R of [...ROADS2, HFR]) { const rn = roadNear(R, x, z, R.w / 2); if (rn && feet > rn.y - 2 && (R !== HFR || feet < rn.y + 4)) return rn.yf + 0.12; }   // Hauptstrasse, Zufahrt (E4), Westweg
  if (inSilo(x, z)) return BED - 20;                                       // Flugzeug-Silo: kein Gelaende (Klappen und Boden sind Quader)
  if (inHfTun(x, z, feet) || (feet < HILL - 1 && inRect(CSH_OUT, x, z))) return BED - 20;   // A3: Tunnel und Autoaufzug-Schacht
  if (feet < 3 && inRect(WF_PORTAL, x, z)) { const w = wfNear(x, z, WF_HW + 1); if (w) return w.yf + 0.07; }   // Portalöffnung: Gelaende ist dort ausgeschnitten, es gilt die Fahrbahn
  if (feet < terrainH(x, z) - 1.5) { const w = wfInTunnel(x, z); if (w) return w.yf + 0.07; }
  { const w = wfNear(x, z, 3); if (w && w.s > WFT.sG1 && feet > w.y - 2) return w.yf + 0.14; }   // Kiesstrasse am Westufer (Sackgasse)   // A8: Waterfall-Exit-Tunnel: glatt nach dem Strassenverlauf (15 %, Quader waeren Stufen)
  if (feet < -20 && waterCaveAt(x, z)) return BED;                          // E2: Grund in den Wasserhoehlen
  if (inPoly(HOUSE, x, z)) return BED - 20;                              // im Haus traegt nur der Boden (Quader), darunter Garage/Schacht
  if (unterTage(x, z, feet)) return BED - 20;                            // unter der Erde: Boden nur aus Quadern
  if (feet > HILL - 3) {                                                 // Becken: Brunnen (Rand begehbar) und Pool (auf dem Plateau)
    const fd = Math.hypot(x - FOUNT.x, z - FOUNT.z);
    if (fd < FOUNT.r - 0.4) return FOUNT.floor + HILL;
    if (fd < FOUNT.r) return FOUNT.rim + HILL;
    if (inPool(x, z)) return POOL.floor + HILL;
  }
  return terrainH(x, z);
}
function supportAt(p, feet) {
  let top = groundAt(p.x, p.z, feet);
  for (const s of collNear(p.x - 0.1, p.x + 0.1, p.z - 0.1, p.z + 0.1)[0]) {
    if (!s.on || s.y1 > feet + STEP || s.y1 <= top) continue;
    if (p.x > s.x0 - 0.05 && p.x < s.x1 + 0.05 && p.z > s.z0 - 0.05 && p.z < s.z1 + 0.05) top = s.y1;
  }
  return top;
}
// Wasseroberflaeche an (x, z) oder null: Pool, Brunnen, Hoehle/Meer (gleiche Hoehe), Seen
function waterAt(x, z) {
  { const w = wfNear(x, z, 3.3); if (w && !WFT.inGap(w.s)) return null; }   // A8: Tunnel und Strasse trocken, ueber dem Teich Wasser
  if (inPool(x, z)) return POOL.water + HILL;
  if (Math.hypot(x - FOUNT.x, z - FOUNT.z) < FOUNT.r - 0.4) return FOUNT.water + HILL;
  const c = caveAt(x, z);
  if (c === 2 || c === 4 || c === 3) return SEA_Y;
  if (waterCaveAt(x, z)) return SEA_Y;                                    // E2: Wasserhoehlen
  if (inGothamG(x, z)) return GOT.water(x, z) ? SEA_Y : null;             // Gotham (G1c): Fluesse und Hafenbecken, Insel und Ufer trocken
  if (c !== 1 && seaD(x, z) > -0.5) return SEA_Y;
  for (const L of LAKES) if (lakeD(L, x, z) < 1) return WATER_Y;
  return null;
}
// Klippenkante: Schritt nach (nx, nz) verboten, wenn er naeher als m Meter an die Kuestenlinie fuehrt und nicht landeinwaerts geht
const coastEdge = (nx, nz, x0, z0, m) => { if (inGothamG(nx, nz)) return false; const s1 = seaD(nx, nz); return s1 > -m && s1 > seaD(x0, z0) - 0.01; };   // Gotham hat eigene Ufer (G1c)
// unter der Erde (Garage, Hoehlen): Boden nur aus Quadern, das Gelaende darueber zaehlt weder als Boden noch als Hang
const unterTage = (x, z, feet) => { if (feet < HILL - 1 && inPoly(GARAGE, x, z)) return true; if (feet >= -1) return false; const ca = caveAt(x, z); return ca === 1 || ca === 2 || ca === 4 || !!caveUpAt(x, z); };
// Schneller als 25 cm je Bild (Rennen, Gleiten, Fallen bei wenig Bildern): in Teilschritten, sonst springt man durch duenne Waende (Review 2026-12-24)
function updatePlayer(dt, moveX, moveZ, run, speedOv) { const v = Math.max(Math.hypot(moveX, moveZ) > 0.01 ? speedOv || (run ? RUN : WALK) : 0, typeof GLEIT !== "undefined" && GLEIT.on ? GLEIT.v : 0), n = Math.max(1, Math.min(8, Math.ceil(v * dt / 0.25)));
  if (typeof fzBild === "function") fzBild(dt, player.pos, player.pos.y, q => pushOut(q, player.pos.y));   // Fahrzeuge schieben, Tueren warten (fahrzeugstoss.js)
  for (let i = 0; i < n; i++) schrittZuFuss(dt / n, moveX, moveZ, run, speedOv); }
function schrittZuFuss(dt, moveX, moveZ, run, speedOv) {   // speedOv: eigene Geschwindigkeit (Skateboard, skateboard.js)
  const len = Math.hypot(moveX, moveZ);
  if (len > 1) { moveX /= len; moveZ /= len; }
  const surf = waterAt(player.pos.x, player.pos.z), swim = surf !== null && player.pos.y < surf - 0.3;
  const speed = swim ? 2.8 : speedOv || (run ? RUN : WALK), sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
  const next = player.pos.clone();
  next.x += (-sin * moveZ + cos * moveX) * speed * dt;
  next.z += (-cos * moveZ - sin * moveX) * speed * dt;
  pushOut(next, player.pos.y);
  // Steilkueste: oben an der Kante nicht hinunterfallen (Seen im Inland darf man betreten)
  if (player.pos.y > -3 && seaD(next.x, next.z) > -40 && terrainH(next.x, next.z) < WATER_Y - 0.5 && supportAt(next, player.pos.y) < WATER_Y - 0.5) { next.x = player.pos.x; next.z = player.pos.z; }
  // Klippenkante weiter innen (Nicolas): das Gelaende faellt 4-5 m vor der Kuestenlinie ab, davor steht die Felswand; 5 m Abstand, landeinwaerts geht immer
  if (player.pos.y > -3 && !swim && coastEdge(next.x, next.z, player.pos.x, player.pos.z, 5)) { next.x = player.pos.x; next.z = player.pos.z; }
  // Steile Haenge sperren: nur das Gelaende zaehlt (Stufen wie der Brunnenrand regelt supportAt)
  const PY = player.pos.y, bau = (x, z) => gothamBridgeAt(x, z, PY) ?? gothamDeckAt(x, z, PY);   // Gotham-Bruecken (G2c), zweistoeckige Strassen
  const slopeG0 = (x, z) => GRAMP.inF(x, z) ? GRAMP.y(z) : hfCap(x, z) !== null && PY > (x > HF_XP ? HF_Y + 5.3 : hfCap(x, z) - 2) ? Math.max(terrainH(x, z), hfCap(x, z)) + 0.04 : (PY < HILL - 0.2 && GRAMP.inP(x, z)) || inHfTun(x, z, PY) || (PY < HILL - 3 && inRect(CSH_OUT, x, z)) || (PY < terrainH(x, z) - 1.5 && wfInTunnel(x, z)) || (PY < 3 && inRect(WF_PORTAL, x, z)) || (PY < -20 && waterCaveAt(x, z)) || (PY < -8 && caveUpAt(x, z)) || inSilo(x, z, 0.5) || unterTage(x, z, PY) ? -100 : terrainH(x, z);   // im Tunnel zaehlt der Hang darueber nicht
  const slopeG = (x, z) => dkSlope(x, z, PY, bau(x, z) ?? slopeG0(x, z)), g0 = slopeG(player.pos.x, player.pos.z);
  // auch im Sprung: liegt der Boden voraus mehr als 1 m ueber den Fuessen, ist es eine Wand (Nicolas 2026-11-12: vom Kies mit Springen auf den Kai). Gebaute Stufen (Bordstein unten, Treppen,
  // Kanalrinne) bis STEP sind kein Hang (Review 2026-12-24: bei 60 Bildern/s kam man gehend auf keinen 15-cm-Bordstein, weil je Bild nur 8 cm Anstieg erlaubt waren)
  const zu = (x, z) => { const g1 = slopeG(x, z), moved = Math.hypot(x - player.pos.x, z - player.pos.z); if (moved <= 1e-6 || g1 - g0 <= 1.1 * moved || (PY >= g0 + 0.15 && g1 <= PY + 1)) return false; return !(g1 <= PY + STEP && (dkInRoom(x, PY + 0.5, z) || bau(x, z) !== null)); };
  if (zu(next.x, next.z)) {   // gesperrt: an Wand oder Hang entlanggleiten statt stehen bleiben (kleinste Abweichung zuerst, langsamer je schraeger)
    const mx = next.x - player.pos.x, mz = next.z - player.pos.z, q = new THREE.Vector3(); let ok = false;
    for (const w of [0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.3, -1.3]) { const c = Math.cos(w), sn = Math.sin(w), k = c * 0.95; q.set(player.pos.x + (mx * c - mz * sn) * k, PY, player.pos.z + (mx * sn + mz * c) * k); pushOut(q, PY);
      if (!zu(q.x, q.z) && (q.x - player.pos.x) * mx + (q.z - player.pos.z) * mz > 0 && !(PY > -3 && !swim && coastEdge(q.x, q.z, player.pos.x, player.pos.z, 5))) { next.x = q.x; next.z = q.z; ok = true; break; } }
    if (!ok) { next.x = player.pos.x; next.z = player.pos.z; } }
  player.pos.x = next.x; player.pos.z = next.z;
  const wasGround = player.onGround && !swim;
  if (swim) {
    if (typeof GLEIT !== "undefined" && GLEIT.on) gleitAus();              // ins Wasser geglitten: Umhang zu
    // Schwimmen wie im Pool der Villa: langsam sinken, Leertaste halten = auftauchen, an der Oberflaeche hinausspringen
    const up = player.jump || jumpHeld || keys.has("Space");
    if (up && player.pos.y > surf - 0.8) player.vy = Math.max(player.vy, 5.6);
    else { player.vy -= 5 * dt; if (up) player.vy = 2.4; player.vy = Math.max(player.vy, -2); }
  } else {
    if (player.jump && player.onGround) { player.vy = JUMP; player.onGround = false; }
    player.vy -= GRAVITY * dt;
    if (typeof gleitUpdate === "function") gleitUpdate(dt, player, wasGround, supportAt(player.pos, player.pos.y), p => pushOut(p, player.pos.y));   // Gleitumhang (spieler/gleiten.js)
  }
  // B1 (Uebergang bis Treppen/Steg in B4): an der Uferkante in der Hoehle mit gehaltener Leertaste hochklettern
  if ((keys.has("Space") || jumpHeld) && player.pos.y < LY - 0.05 && player.pos.y > SEA_Y - 1.5) {
    let edge = false;
    for (let k = 0; k < 8 && !edge; k++) { const a = k / 8 * Math.PI * 2; edge = caveAt(player.pos.x + Math.cos(a) * 1.1, player.pos.z + Math.sin(a) * 1.1) === 1; }
    if (edge) player.vy = Math.max(player.vy, 3.2);
  }
  player.jump = false;
  const yAlt = player.pos.y; player.pos.y += player.vy * dt;
  const support = supportAt(player.pos, Math.max(yAlt, player.pos.y));   // Boden ab der alten Fusshoehe suchen (Review 2026-12-24: schnell fallend sprang man in einem Bild durch Daecher und Strassen)
  if (player.pos.y <= support || (wasGround && player.vy <= 0 && player.pos.y - support < 0.35)) { player.pos.y = support; player.vy = 0; player.onGround = true; } else player.onGround = false;
  for (const s of collNear(player.pos.x - 1, player.pos.x + 1, player.pos.z - 1, player.pos.z + 1)[0]) {
    if (!s.on || s.y0 <= player.pos.y + STEP || s.y0 >= player.pos.y + BODY) continue;
    const cx = Math.max(s.x0, Math.min(player.pos.x, s.x1)), cz = Math.max(s.z0, Math.min(player.pos.z, s.z1));
    if ((player.pos.x - cx) ** 2 + (player.pos.z - cz) ** 2 >= (RADIUS * 0.7) ** 2) continue;
    player.pos.y = s.y0 - BODY; player.vy = Math.min(player.vy, 0);
  }
  camera.position.set(player.pos.x, player.pos.y + EYE, player.pos.z);
  camera.rotation.set(player.pitch, player.yaw, 0, "YXZ");
}
const look = (dx, dy) => { player.yaw -= dx; player.pitch = Math.max(-1.5, Math.min(1.5, player.pitch - dy)); };
function stopDrag() {
  dragging = false;
  document.body.classList.remove("looking");
  if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
}
// Begehen startet auf dem Vorplatz vor dem Wayne Tower, Blick zum Turm (Nicolas 2026-11-15; vorher Rondell der Manor = START)
const WALK_START = (() => { if (typeof WTO === "undefined" || !WTO.vorplatz) return START; const [ax, az] = WTO.toW(0, 0), d = WTO.vorplatz.dir;
  const [x, z] = WTO.toW(d[0] * (35 + WTO.vorplatz.tiefe / 2), d[1] * (35 + WTO.vorplatz.tiefe / 2)); return { x, z, yaw: Math.atan2(-(ax - x), -(az - z)) }; })();
// Alles verlassen, bevor man anderswo zu Fuss weitergeht, zum Geist wird oder in die Uebersicht wechselt (Review 2026-12-24): Fahrzeug (zuerst leave: stellt den Motor ab), U-Bahn, Skateboard,
// Gleitumhang, Figur der dritten Person
function allesAus() { if (world.userData.car) world.userData.car.leave();
  if (typeof ubAus === "function") ubAus(); if (typeof SKATE !== "undefined" && SKATE.on) skateOff(); if (typeof GLEIT !== "undefined" && GLEIT.on) gleitAus(); if (typeof DP !== "undefined" && DP.w) { DP.w.visible = false; DP.last = null; } }
function startWalk(x = WALK_START.x, z = WALK_START.z, yaw = WALK_START.yaw) {
  if (!walking) { orbitView.pos.copy(camera.position); orbitView.target.copy(controls.target); }
  walking = true; ghost = false;
  document.body.classList.add("walk"); document.body.classList.remove("ghost"); hintEl.innerHTML = HINT_WALK;
  controls.enabled = false;
  allesAus();
  player.pos.set(x, terrainH(x, z), z); player.pos.y = supportAt(player.pos, player.pos.y + 1); player.yaw = yaw; player.pitch = 0.05; player.vy = 0;
  camera.fov = 70; camera.near = 0.15; camera.updateProjectionMatrix();
  updatePlayer(0.001, 0, 0, false);
  if (typeof grabMouse === "function") grabMouse();                        // Maus automatisch fangen (Vorschlag A)
}
function setWalk(on) {
  if (on) return startWalk();
  const wasGhost = ghost;
  allesAus();
  walking = false; ghost = false;
  document.body.classList.remove("walk", "ghost"); hintEl.innerHTML = HINT_WALK;
  controls.enabled = true;
  stopDrag(); keys.clear(); downHeld = jumpHeld = false;
  camera.fov = 45; camera.near = 0.6; camera.updateProjectionMatrix();
  if (wasGhost) {
    // Orbit-Kamera bleibt, wo der Geist war, und schaut in dieselbe Richtung (Ziel 25 m voraus)
    const dir = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation);
    controls.target.copy(camera.position).addScaledVector(dir, 25); camera.lookAt(controls.target);
    // unter dem Gelaende (Hoehle, Garage): Ansicht "Von unten" einschalten, sonst schiebt die Orbit-Ansicht die Kamera nach oben
    // (Review 2026-12-24: erst, wenn die Kamera wirklich im Boden ist; als Geist auf der Wiese schaltete es auch "Von unten" ein)
    if (!belowView && camera.position.y < terrainH(camera.position.x, camera.position.z) - 0.3) {
      belowView = true; $("btn-below").setAttribute("aria-pressed", "true");
      belowSave.pos.copy(orbitView.pos); belowSave.target.copy(orbitView.target);
      controls.maxPolarAngle = Math.PI;
    }
    controls.update();
    return;
  }
  camera.position.copy(orbitView.pos); controls.target.copy(orbitView.target); camera.lookAt(orbitView.target);
}
function startGhost() {
  // aus dem Gehen: Blick bleibt, die gemerkte Uebersicht auch (vorher zeigte der Geist zum alten Orbit-Ziel und die Uebersicht stand danach mitten in der Szene, Review 2026-12-24)
  const zuFuss = walking, dir = zuFuss ? camera.getWorldDirection(new THREE.Vector3()) : controls.target.clone().sub(camera.position).normalize();
  if (!zuFuss) { orbitView.pos.copy(camera.position); orbitView.target.copy(controls.target); }
  allesAus();
  walking = true; ghost = true;
  document.body.classList.add("walk", "ghost");
  hintEl.innerHTML = "Geist &middot; WASD fliegen (waagrecht) &middot; Leertaste hoch &middot; C runter &middot; Shift schneller &middot; G Begehen hier &middot; Esc Maus frei &middot; Esc zurück";
  controls.enabled = false;
  player.pos.set(camera.position.x, camera.position.y - EYE, camera.position.z);
  player.yaw = Math.atan2(-dir.x, -dir.z); player.pitch = Math.max(-1.5, Math.min(1.5, Math.asin(Math.max(-1, Math.min(1, dir.y)))));
  player.vy = 0; keys.clear();
  camera.fov = 70; camera.near = 0.15; camera.updateProjectionMatrix();
  camera.position.set(player.pos.x, player.pos.y + EYE, player.pos.z);
  camera.rotation.set(player.pitch, player.yaw, 0, "YXZ");
  toast("Geist: durch alles fliegen, G = hier begehen, Esc führt zurück");
  if (typeof grabMouse === "function") grabMouse();
}
// Geist -> Begehen an der aktuellen Stelle (Taste G, Nicolas 2026-11-09): landet auf dem Boden unter der Geist-Position, Blick bleibt
function ghostToWalk() {
  const p = player.pos.clone(), yaw = player.yaw, pitch = player.pitch; areaEnsure(p.x, p.z);   // Bereich unter dem Geist fertig
  startWalk(p.x, p.z, yaw);
  player.pos.set(p.x, p.y + 0.3, p.z); player.pos.y = supportAt(player.pos, p.y + 0.3); player.vy = 0; player.pitch = pitch;
  updatePlayer(0.001, 0, 0, false);
  toast("Begehen (G = Geist)");
}
function ghostStep(dt) {
  let mx = 0, mz = 0, my = 0;
  if (keys.has("KeyW") || keys.has("ArrowUp")) mz += 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) mz -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) mx += 1;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) mx -= 1;
  if (keys.has("Space") || jumpHeld) my += 1;
  if (keys.has("KeyC") || downHeld) my -= 1;                                 // nur C runter (Nicolas 2026-11-09: kein Strg mehr, Strg+W schliesst sonst den Tab)
  mx += moveStick.x; mz -= moveStick.y;
  look(lookStick.x * 2.6 * dt, lookStick.y * 1.8 * dt);
  const len = Math.hypot(mx, mz);
  if (len > 1) { mx /= len; mz /= len; }
  const fast = keys.has("ShiftLeft") || keys.has("ShiftRight") ? 9 : 3;   // normal = frueheres Shift-Tempo, Shift nochmals dreimal so schnell (Nicolas 2026-11-17)
  const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw), v = GHOST * fast * dt;
  const p = player.pos;
  p.x += (-sy * mz + cy * mx) * v;                                          // nur waagrecht (Blick nach oben/unten aendert die Hoehe nicht)
  p.z += (-cy * mz - sy * mx) * v;
  p.y += my * v;
  const far = Math.hypot(p.x, p.z);
  if (far > LIMIT) { p.x *= LIMIT / far; p.z *= LIMIT / far; }
  p.y = Math.max(-200, Math.min(800, p.y));
  camera.position.set(p.x, p.y + EYE, p.z);
  camera.rotation.set(player.pitch, player.yaw, 0, "YXZ");
}
$("btn-walk-low").addEventListener("click", () => startWalk());
$("btn-ghost").addEventListener("click", e => { e.currentTarget.blur(); startGhost(); });
$("btn-walk-top").addEventListener("click", () => showMap((mapIdx + 1) % (MAPS.length + 1)));
showMap(MAPS.length);                                                     // Start ohne Karte (Wunsch von Nicolas)
$("btn-exit").addEventListener("click", () => setWalk(false));
// (Knopf "Aktion (E)" und "Menü (T)": siehe ui/bedienung.js)
