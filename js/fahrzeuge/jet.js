// Batverse – Kampfjet im Stil eines F-22 (stilisiert, ohne Hoheitszeichen, Logos und Schrift): Modell, Flug mit Tragflaechen, Kamera
// Teil der Seite sachen/batverse/ (klassisches Skript, Reihenfolge in index.html; gemeinsame Namen ueber den globalen Bereich)
"use strict";

// Auftrag 2026-11-10: fliegt wie ein Flugzeug (nicht senkrecht wie The Bat): Startrollen, Abheben ab JET_VS, Landen auf Strasse/Flaeche.
// Steuerung: Rechtsklick einsteigen, Shift aussteigen (nur am Boden und fast still), W/S Schub (bleibt stehen wie ein Gashebel; am Boden
// S bei Schub 0 = Bremse, im Stand langsam rueckwaerts), A/D rollen (am Boden Bugrad lenken), Maus hoch/runter oder Pfeil hoch/runter =
// Nase hoch/runter, V Kamera hinten/Cockpit, N Ton. Eigenes System wie FLY (nicht in VEH). Ursprung der Gruppe = Rumpfmitte (Drehpunkt
// und Kameraziel), die Raeder liegen JET_Y darunter. Vorne = -z. Masse ungefaehr wie das Vorbild: 18,9 m lang, 13,6 m Spannweite, 5 m hoch.
const JET_Y = 2.0, JET_VS = 42, JET_VR = 34, JET_LIM = 1400;           // Drehpunkt ueber Radunterkante, Abhebe-/Rotiertempo (m/s), Flugraum
function buildJet() {
  const g = new THREE.Group(), body = new THREE.Group(); body.position.y = -JET_Y; g.add(body);     // body: Modell mit Radunterkante bei y 0
  const paint = M(0x7d848b, { metalness: 0.3, roughness: 0.6, flatShading: true }), panel = M(0x636a71, { metalness: 0.3, roughness: 0.65, flatShading: true });
  const black = M(0x08090b, { roughness: 0.8 }), nozM = M(0x3a3c40, { metalness: 0.6, roughness: 0.45, flatShading: true }), glass = glasKanzel(0x6a5418, 0.5);   // goldgetoent, klar lackiert (2026-11-20)
  const tireM = M(0x121212, { roughness: 0.9 }), rimM = M(0xb8bcc2, { metalness: 0.8, roughness: 0.3 }), glowM = M(0x141414, { emissive: 0xff7a20, emissiveIntensity: 0 });
  const flat = (pts, d, m, y, par = body) => { const sh = new THREE.Shape(); pts.forEach(([x, f], i) => i ? sh.lineTo(x, f) : sh.moveTo(x, f)); const bv = Math.min(0.05, d * 0.4);   // Fase: Kanten duenn und rund wie ein Profil (2026-11-11)
    return meshIn(par, new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.01, d - 2 * bv), bevelEnabled: true, bevelThickness: bv, bevelSize: bv * 0.9, bevelSegments: 2 }).rotateX(-Math.PI / 2).translate(0, bv, 0), m, 0, y, 0); };   // Platte in (x, vorne), Dicke nach oben
  // Rumpf als Loft (f = vorne): spitze Nase, Kante (Chine) seitlich, oben schmaler als unten, hinten flach zwischen den Duesen
  const hw = tabF([[9.45, 0.04], [8.6, 0.38], [7.4, 0.62], [6, 0.8], [4.5, 0.9], [2.5, 1.15], [0, 1.6], [-3, 1.75], [-6, 1.6], [-8, 1.4], [-8.7, 1.3]]);
  const yb = tabF([[9.45, 1.98], [8, 1.6], [6.5, 1.38], [4, 1.3], [-6, 1.3], [-8.7, 1.55]]), yt = tabF([[9.45, 2.02], [8, 2.35], [6.5, 2.62], [4, 2.78], [0, 2.75], [-4, 2.65], [-8.7, 2.35]]);
  const st = []; for (let f = 9.45; f > -8.71; f -= 0.3) { const w = hw(f), b = yb(f), t = yt(f); st.push([f, [[0, b], [w * 0.7, b + 0.05], [w, 1.95], [w * 0.55, t - 0.05], [0, t]]]); }
  loftIn(body, st, paint);
  // Glaskanzel (goldgetoent), Sitz darunter
  meshIn(body, new THREE.SphereGeometry(1, 28, 16).scale(0.58, 0.56, 2.4), glass, 0, 2.7, -5.5); boxIn(body, -0.3, 0.3, 2.4, 2.75, -5.0, -4.2, black); boxIn(body, -0.2, 0.2, 2.75, 3.1, -4.45, -4.25, black);   // Kanzel, Sitz mit Kopfstuetze
  boxIn(body, -0.35, 0.35, 2.55, 2.8, -6.6, -6.2, black);                                                                  // Instrumentenhutze
  { const fr = M(0x2c2f33, { metalness: 0.4, roughness: 0.5 }); meshIn(body, new THREE.TorusGeometry(0.565, 0.03, 6, 24, Math.PI).scale(1.02, 1, 1), fr, 0, 2.7, -5.6); meshIn(body, new THREE.TorusGeometry(0.565, 0.03, 6, 24, Math.PI), fr, 0, 2.7, -3.9).scale.set(0.77, 0.76, 1); }   // Kanzelrahmen (Boegen)
  // Lufteinlaesse seitlich am Cockpit: schraeger Rand (oben weiter vorne), dunkle Oeffnung
  for (const sd of [-1, 1]) { prismIn(body, [[4.6, 2.45], [3.9, 1.3], [-1, 1.3], [-1, 2.45]], 0.85, paint, sd * 1.25); prismIn(body, [[4.58, 2.37], [3.98, 1.38], [3.95, 1.38], [4.55, 2.37]], 0.7, black, sd * 1.25); }
  // Tragflaechen rautenfoermig (Vorderkante stark gepfeilt, Hinterkante leicht nach vorne), dunklere Vorderkante
  for (const sd of [-1, 1]) { flat([[sd * 1.2, 2.6], [sd * 6.78, -2.15], [sd * 6.78, -3.9], [sd * 1.2, -5.6]], 0.16, paint, 1.86); flat([[sd * 1.2, 2.62], [sd * 6.795, -2.135], [sd * 6.6, -2.32], [sd * 1.2, 2.25]], 0.18, panel, 1.85); }
  // Schubduesen eckig (je zwei Platten oben/unten und Seiten), innen Gluehen; Heckplatte dazwischen
  for (const sd of [-1, 1]) { const x = sd * 0.62; boxIn(body, x - 0.48, x + 0.48, 2.3, 2.42, 8.2, 9.5, nozM); boxIn(body, x - 0.48, x + 0.48, 1.58, 1.7, 8.2, 9.4, nozM); boxIn(body, x - 0.48, x - 0.38, 1.7, 2.3, 8.2, 9.45, nozM); boxIn(body, x + 0.38, x + 0.48, 1.7, 2.3, 8.2, 9.45, nozM); boxIn(body, x - 0.38, x + 0.38, 1.7, 2.3, 8.6, 8.7, glowM); for (let k = 0; k < 5; k++) { boxIn(body, x - 0.46 + k * 0.19, x - 0.3 + k * 0.19, 2.39, 2.43, 9.45, 9.75, nozM); boxIn(body, x - 0.46 + k * 0.19, x - 0.3 + k * 0.19, 1.57, 1.61, 9.4, 9.7, nozM); } }
  boxIn(body, -0.12, 0.12, 1.88, 2.0, 8.4, 9.7, paint);
  { const navR = new THREE.MeshBasicMaterial({ color: 0xff3030 }), navG = new THREE.MeshBasicMaterial({ color: 0x30ff60 }), form = M(0x9cff9c, { emissive: 0x2a6a2a });
    boxIn(body, -6.84, -6.74, 1.88, 2.06, 2.2, 2.6, navR); boxIn(body, 6.74, 6.84, 1.88, 2.06, 2.2, 2.6, navG); boxIn(body, -0.06, 0.06, 1.9, 2.0, 9.7, 9.76, mat.glow);
    for (const sd of [-1, 1]) boxIn(body, sd * 4.2 - 0.3, sd * 4.2 + 0.3, 2.02, 2.04, 1.6, 1.7, form); }   // Positions- und Formationslichter
  for (const sd of [-1, 1]) for (const [f0, f1] of [[-1.5, 2.5], [3.5, 5.5]]) boxIn(body, sd * 1.2 - 0.01, sd * 1.2 + 0.01, 2.0, 2.02, f0, f1, black);   // Wartungsklappen-Fugen
  // Seitenleitwerke: zwei, schraeg nach aussen gekippt (28 Grad), Vorderkante gepfeilt, Hinterkante nach vorne
  for (const sd of [-1, 1]) { const tg = new THREE.Group(); tg.position.set(sd * 1.25, 2.55, 0); tg.rotation.z = -sd * 0.49; body.add(tg); prismIn(tg, [[-3.4, -0.3], [-3.4, 0], [-5.35, 2.75], [-6.7, 2.75], [-7.9, 0], [-7.9, -0.6]], 0.14, paint); prismIn(tg, [[-3.38, -0.3], [-3.38, 0], [-5.33, 2.765], [-5.5, 2.765], [-3.65, 0], [-3.65, -0.3]], 0.165, panel); }   // Fuss reicht in den Rumpf (schwebte 17-51 cm darueber; Review 2026-12-24)
  // Militaerischer (2026-11-19, Nicolas: "Jet soll mehr nach Militaer aussehen"): Splitter-Tarnung auf Fluegeln, Lenkwaffen an Pylonen, Waffenschacht-Fugen,
  // Staurohr, Antennen, Luftbetankungsklappe, unauffaellige Kennung an den Seitenleitwerken (kein echtes Hoheitszeichen)
  const tarnA = M(0x5f666d, { metalness: 0.3, roughness: 0.65, flatShading: true }), tarnB = M(0x9aa1a8, { metalness: 0.3, roughness: 0.6, flatShading: true });
  for (const sd of [-1, 1]) { flat([[sd * 1.6, 1.4], [sd * 3.6, -0.9], [sd * 3.1, -3.4], [sd * 1.6, -2.6]], 0.012, tarnA, 2.03); flat([[sd * 4.0, -1.4], [sd * 6.2, -2.3], [sd * 6.5, -3.6], [sd * 4.6, -3.9]], 0.012, tarnA, 2.03);
    flat([[sd * 3.4, -3.6], [sd * 4.4, -2.0], [sd * 4.9, -4.2]], 0.012, tarnB, 2.035); flat([[sd * 1.6, -3.4], [sd * 2.6, -3.6], [sd * 2.2, -5.0], [sd * 1.6, -5.2]], 0.012, tarnB, 2.035); }
  const stahl = M(0x9aa0a6, { metalness: 0.7, roughness: 0.35 }), weiss = M(0xdedfdc, { roughness: 0.5 }), gelbB = M(0xc8a02a, { roughness: 0.5 });
  const rakete = (x, f, y, L = 3.0, r = 0.075) => { const z = -f; meshIn(body, new THREE.CylinderGeometry(r, r, L, 12).rotateX(Math.PI / 2), weiss, x, y, z); meshIn(body, new THREE.ConeGeometry(r, 0.35, 12).rotateX(-Math.PI / 2), M(0x5a5f63, { roughness: 0.4 }), x, y, z - L / 2 - 0.17);
    meshIn(body, new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.06, 12).rotateX(Math.PI / 2), gelbB, x, y, z - L / 2 + 0.4);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; for (const [dz, s] of [[L / 2 - 0.25, 0.22], [-L / 2 + 0.55, 0.12]]) { const fin = meshIn(body, new THREE.BoxGeometry(0.01, s, s * 1.2), weiss, x + Math.cos(a) * (r + s / 2), y + Math.sin(a) * (r + s / 2), z + dz); fin.rotation.z = a - Math.PI / 2; } } };
  for (const sd of [-1, 1]) for (const [x, f] of [[3.0, -1.6], [4.7, -2.4]]) { boxIn(body, sd * x - 0.04, sd * x + 0.04, 1.62, 1.86, -f - 1.0, -f + 0.9, panel); boxIn(body, sd * x - 0.03, sd * x + 0.03, 1.55, 1.62, -f - 0.8, -f + 0.7, stahl); rakete(sd * x, f, 1.485); }
  for (const sd of [-1, 1]) { boxIn(body, sd * 6.78 - 0.05, sd * 6.78 + 0.05, 1.8, 1.9, 1.2, 3.6, stahl); rakete(sd * 6.9, -2.3, 1.85, 2.6, 0.06); }   // Schienen an den Fluegelspitzen
  for (const [x0, x1, f0, f1] of [[-0.75, 0.75, 3.0, -2.5], [-1.45, -1.0, 1.5, -1.0], [1.0, 1.45, 1.5, -1.0]]) { boxIn(body, x0, x1, 1.285, 1.295, -f0, -f0 + 0.03, black); boxIn(body, x0, x1, 1.285, 1.295, -f1 - 0.03, -f1, black);
    boxIn(body, x0, x0 + 0.03, 1.285, 1.295, -f0, -f1, black); boxIn(body, x1 - 0.03, x1, 1.285, 1.295, -f0, -f1, black); }   // Waffenschacht-Klappen am Bauch
  meshIn(body, new THREE.CylinderGeometry(0.02, 0.03, 1.2, 8).rotateX(Math.PI / 2), stahl, 0, 2.0, -10.0);                                     // Staurohr an der Nase
  for (const [x, f, h] of [[0, -1.5, 0.3], [0, 2.0, 0.22], [0.5, -6.5, 0.18]]) { const a = boxIn(body, x - 0.015, x + 0.015, yt(f) - 0.08, yt(f) + h, -f - 0.12, -f + 0.12, black); }   // Antennenschwerter auf dem Ruecken
  boxIn(body, -0.25, 0.25, 2.755, 2.765, -0.5, 0.2, black); boxIn(body, -0.2, 0.2, 2.766, 2.77, -0.4, 0.1, tarnA);                               // Luftbetankungsklappe
  { const kenn = canvasTex(256, 128, (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#4e545a"; c.font = "bold 58px Arial"; c.textAlign = "center"; c.fillText("GC", W / 2, 58); c.font = "bold 40px Arial"; c.fillText("01-022", W / 2, 110); });
    const km = new THREE.MeshBasicMaterial({ map: kenn, transparent: true });
    for (const sd of [-1, 1]) { const tg = new THREE.Group(); tg.position.set(sd * 1.25, 2.55, 0); tg.rotation.z = -sd * 0.49; body.add(tg); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55), km); p.position.set(s * 0.08, 1.3, 6.0); p.rotation.y = s * Math.PI / 2; tg.add(p); } } }
  mergeStatic(body);
  // Hoehenleitwerke (Pendelruder, drehen mit der Nase-Eingabe)
  const stabs = [-1, 1].map(sd => { const sg = new THREE.Group(); sg.position.set(0, 1.95, 7.8); body.add(sg); flat([[sd * 1.0, 1.8], [sd * 4.45, -1.1], [sd * 4.45, -2.0], [sd * 1.0, -1.8]], 0.12, paint, -0.06, sg); return sg; });
  // Fahrwerk: Bugrad und zwei Hauptraeder (addWheel, rund), Federbeine, Klappen; faehrt in den Rumpf ein (Gruppe gear)
  const gear = new THREE.Group(); body.add(gear);
  const wheels = [addWheel(gear, 0, -6.4, 0.33, 0.22, true, tireM, rimM), addWheel(gear, -1.65, 1.0, 0.42, 0.3, false, tireM, rimM), addWheel(gear, 1.65, 1.0, 0.42, 0.3, false, tireM, rimM)];
  boxIn(gear, -0.05, 0.05, 0.33, 1.4, -6.45, -6.35, rimM); for (const sd of [-1, 1]) boxIn(gear, sd * 0.3 - 0.02, sd * 0.3 + 0.02, 0.85, 1.4, -7.0, -6.0, panel);   // Bugrad-Klappen
  // Hauptfahrwerk: Federbeine und Klappen (standen hinter dem Kommentar und fehlten; Review 2026-12-24)
  for (const sd of [-1, 1]) { boxIn(gear, sd * 1.65 - 0.06, sd * 1.65 + 0.06, 0.42, 1.35, 0.95, 1.05, rimM); boxIn(gear, sd * 2.0 - 0.03, sd * 2.0 + 0.03, 0.75, 1.32, 0.2, 1.8, panel); }
  // Nachbrenner-Flammen (ab viel Schub)
  const flameM = new THREE.MeshBasicMaterial({ color: 0xff9a40, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const flames = [-1, 1].map(sd => { const f = new THREE.Mesh(new THREE.ConeGeometry(0.34, 3, 14, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 1.5), flameM); f.position.set(sd * 0.62, 2.0, 9.45); f.visible = false; body.add(f); return f; });
  return { g, stabs, gear, wheels, flames, glowM };
}
// Pruefpunkte (lokal zum Drehpunkt): Nase, Kanzel, Fluegelspitzen und -vorderkanten, Hoehenleitwerke, Seitenleitwerke oben, Duesen, Bauch
const JET_PTS = [[0, 0, -9.4], [0, 1.35, -5.6], [-6.75, -0.05, 3.0], [6.75, -0.05, 3.0], [-4, -0.05, -0.2], [4, -0.05, -0.2], [-4.45, -0.05, 9.3], [4.45, -0.05, 9.3],
  [-2.54, 2.98, 6.0], [2.54, 2.98, 6.0], [-0.62, -0.4, 9.4], [0.62, -0.4, 9.4], [0, -0.7, -4], [0, -0.7, 3], [-1.6, -0.7, -2], [1.6, -0.7, -2]];
const JET_WH = [[0, -JET_Y, -6.4], [-1.65, -JET_Y, 1.0], [1.65, -JET_Y, 1.0]];   // Bugrad, Hauptraeder links/rechts (Aufstandspunkte)
// Ein Jet: Modell b, Standplatz x, z, Boden y, Richtung h. Der aktive ist JET (wie FLY bei den Fluggeraeten), alle stehen in JETS (Nicolas 2026-12-24: Kampfjet 2)
function jetNeu(b, name, x, y, z, h) {
  const J = { name, g: b.g, stabs: b.stabs, gear: b.gear, wheels: b.wheels, flames: b.flames, glowM: b.glowM, klappen: b.klappen || null, ruder: b.ruder || null, x, z, y: y + JET_Y, h, pitch: 0, roll: 0, v: 0, vyE: 0, thr: 0, rot: 0,
    ground: true, gearT: 0, on: false, view: 0, st: 0, pin: 0, circ: [], safeT: 0, warnT: 0 };
  J.home = { x: J.x, y: J.y, z: J.z, h }; J.safe = { ...J.home };
  b.g.userData.dynamic = true; b.g.userData.noLift = true; scene.add(b.g);
  for (let k = 0; k < 5; k++) J.circ.push(circDyn());        // Fussgaenger: Rumpf und Fluegel
  return J;
}
// Abstellplatz neben der Hauptstrasse (JETPLATZ in strassen/hauptstrasse.js): Betonplatten mit Rolllinien, Kollision in Stuecken im Gefaelle der Strasse; nur im Spiel
if (typeof JETPLATZ !== "undefined") { const P = JETPLATZ, n = 27, pos = [], uv = [], idx = [], T = canvasTex(512, 512, (c, w, h) => { const r = rng(71); c.fillStyle = "#9b9a94"; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 110 + r() * 80; c.fillStyle = `rgba(${v},${v},${v - 4},.35)`; c.fillRect(r() * w, r() * h, 2, 2); } for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(40,38,34,${0.05 + r() * 0.09})`; c.beginPath(); c.ellipse(r() * w, r() * h, 14 + r() * 50, 8 + r() * 26, r() * 3, 0, 7); c.fill(); } c.strokeStyle = "rgba(40,40,38,.75)"; c.lineWidth = 4; for (const q of [0, w / 2]) { c.beginPath(); c.moveTo(q, 0); c.lineTo(q, h); c.moveTo(0, q); c.lineTo(w, q); c.stroke(); } });
  for (let i = 0; i <= n; i++) { const s = lerp(P.s0, P.s1, i / n), y = P.y(s) + 0.02; for (const [o, d] of [[P.o0, -0.5], [P.o0, 0], [P.aus(s), 0], [P.aus(s), -2.6]]) { const [x, z] = P.at(s, o); pos.push(x, y + d, z); uv.push(s / 10, (o + d) / 10); } if (i) for (let k = 0; k < 3; k++) { const a = (i - 1) * 4 + k; idx.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); const m = new THREE.Mesh(f, M(0xffffff, { map: T, roughness: 0.92, side: THREE.DoubleSide })); m.receiveShadow = true; m.userData.noLift = true; scene.add(m);
  for (let i = 0; i < 18; i++) { const a = lerp(P.s0, P.s1, i / 18), b = lerp(P.s0, P.s1, (i + 1) / 18), w = P.aus((a + b) / 2), o = (P.o0 + w) / 2, [x, z] = P.at((a + b) / 2, o), ya = P.y(a) + 0.02, yb = P.y(b) + 0.02; if (w > P.o0 + 0.6) dkAdd({ cx: x, cy: (ya + yb) / 2 - 0.25, cz: z, ux: P.t[0], uz: P.t[1], hl: (b - a) / 2, hw: (w - P.o0) / 2, hh: 0.25, g: (yb - ya) / (b - a), m: 0 }); }
  // Rolllinien: je Jet von der Bugradmarke im Bogen auf die Strassenmitte, Randlinie zur Fahrbahn gestrichelt
  const L = [], band = (S, b) => { for (let i = 1; i < S.length; i++) { const [p, q] = [S[i - 1], S[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l * b / 2, nz = (q[0] - p[0]) / l * b / 2, H = v => P.y(P.lage(v[0], v[1])[0]) + 0.032, A = [p[0] + nx, H(p), p[1] + nz], B = [p[0] - nx, H(p), p[1] - nz], C = [q[0] - nx, H(q), q[1] - nz], D = [q[0] + nx, H(q), q[1] + nz]; L.push(...A, ...B, ...C, ...A, ...C, ...D); } };
  for (const k of [0, 1]) { const J = P.stand(k), v = [-Math.sin(J.h), -Math.cos(J.h)], S = []; for (let i = -14; i <= 110; i++) { const x = J.x + v[0] * i * 0.7, z = J.z + v[1] * i * 0.7; if (P.lage(x, z)[1] < P.o0 + 0.1) break; S.push([x, z]); } band(S, 0.16); const q = [J.x - v[0] * 1.5, J.z - v[1] * 1.5]; band([[q[0] + v[1] * 1.4, q[1] - v[0] * 1.4], [q[0] - v[1] * 1.4, q[1] + v[0] * 1.4]], 0.2); } for (let s = P.s0 + 0.5; s < P.s1 - 1; s += 3) band([P.at(s, P.o0 + 0.35), P.at(s + 1.6, P.o0 + 0.35)], 0.14); band(Array.from({ length: 27 }, (_, i) => { const s = lerp(P.s0 + 0.4, P.s1 - 4, i / 26); return P.at(s, P.aus(s) - 0.5); }), 0.14);
  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(L, 3)); lg.computeVertexNormals(); const lm = new THREE.Mesh(lg, M(0xe3b21c, { roughness: 0.7, side: THREE.DoubleSide })); lm.receiveShadow = true; lm.userData.noLift = true; scene.add(lm); }
let JET = (() => {
  if (typeof JETPLATZ !== "undefined") { const p = JETPLATZ.stand(0); return jetNeu(buildJet(), "Kampfjet", p.x, p.y, p.z, p.h); }
  // Werkstatt: 12. Punkt der Startbahn (flug-shim.js), Nase laengs. Im Spiel frueher am Suedwest-Ende der Hauptstrasse, Nase nach Nordosten: dort ca. 100 m gerade, dann ein
  // sanfter Bogen, leichtes Gefaelle, Gelaende neben der Fahrbahn hoechstens 0,9 m hoeher (nach der Kreuzung stehen Boeschungen bis 1,5 m: Fluegel)
  const S = MAIN.samples, i = 12, p = S[i], q = S[i + 5], h = Math.atan2(-(q[0] - p[0]), -(q[1] - p[1]));
  return jetNeu(buildJet(), "Kampfjet", p[0], MAIN.y(p[2]) + 0.12, p[1], h);
})();
const JETS = [JET];
const jetE = new THREE.Euler(), jetMx = new THREE.Matrix4(), jetV = new THREE.Vector3();
function jetMat(x, y, z, h, p, r) { jetMx.makeRotationFromEuler(jetE.set(p, h, r, "YXZ")); jetMx.setPosition(x, y, z); return jetMx; }
function jetNear(J) { const R = 45; const [a, b] = collNear(J.x - R - 2, J.x + R + 2, J.z - R - 2, J.z + R + 2); nearS = a.filter(s => s.x1 > J.x - R && s.x0 < J.x + R && s.z1 > J.z - R && s.z0 < J.z + R); nearC = b.filter(c => !J.circ.includes(c) && !FLY.circ.includes(c) && Math.abs(c[0] - J.x) < R + c[2] && Math.abs(c[1] - J.z) < R + c[2]); }
// Punkt frei? Quader, Kreise (Baumstaemme ohne Hoehe nur bis r * 22 ueber dem Gelaende, etwas unter der Baumspitze (Laubbaum ca. 9,4 s, Nadelbaum 12,6 s hoch)), Gelaende, Wasser
function jetAir(x, y, z) {
  if (dkIn(x, y, z, 0.5)) return false;                                 // feste Brueckenteile
  for (const s of nearS) if (s.on && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && y > s.y0 && y < s.y1) return false;
  for (const c of nearC) if (c[2] > 0 && (x - c[0]) ** 2 + (z - c[1]) ** 2 < c[2] * c[2] && circHat(c, y)) return false;
  const w = waterAt(x, z); if (w !== null && y < w + 0.2) return false;
  return y >= terrainH(x, z) + 0.2;
}
function jetFree(J, x, y, z, h, p, r) {
  const m = jetMat(x, y, z, h, p, r);
  for (const [a, b, c] of JET_PTS) { jetV.set(a, b, c).applyMatrix4(m); if (!jetAir(jetV.x, jetV.y, jetV.z)) return false; }
  return Math.hypot(x, z) < JET_LIM && y < 900;
}
// Boden unter den Raedern: [Bugrad, links, rechts] (Hoehe der Oberflaeche), feet = Raeder plus Spielraum
function jetWheels(x, y, z, h, p, r, up = 1.0) {
  const m = jetMat(x, y, z, h, p, r);
  return JET_WH.map(([a, b, c]) => { jetV.set(a, b, c).applyMatrix4(m); const wy = jetV.y, gr = supportAt(new THREE.Vector3(jetV.x, wy + up, jetV.z), wy + up), w = waterAt(jetV.x, jetV.z); const wet = w !== null && w > gr; return { y: wy, g: wet ? w : gr, wet }; });   // Wasser: Oberflaeche zaehlt, ist aber kein Rollfeld (wet)
}
function jetPose(J, dt) {
  // Federbeine (Nicolas 2026-12-28): beim Aufsetzen taucht der Rumpf ein und schwingt aus, das Fahrwerk bleibt am Boden
  if (dt > 0) { feder(J, "hub", J.ground && J.on ? -0.05 * Math.min(1, Math.abs(J.v) / 40) * (0.6 + 0.4 * Math.sin(J.x * 0.7 + J.z * 0.5)) : 0, 8, 0.32, dt); if (J.hub < -0.3) { J.hub = -0.3; if (J.hubv < 0) J.hubv = 0; } }
  const hub = J.ground ? J.hub || 0 : 0; J.g.position.set(J.x, J.y + hub, J.z); J.g.rotation.set(J.pitch, J.h, J.roll, "YXZ");
  J.gear.position.y = J.gearT * 0.95 - hub; J.gear.visible = J.gearT < 0.97;
  for (const s of J.stabs) s.rotation.x += (-J.pin * 0.35 - s.rotation.x) * Math.min(1, dt * 6);
  // Klappen (Kampfjet 2): Querruder gegenlaeufig beim Rollen, Hinterkante beim Starten und Landen etwas nach unten, Seitenruder mit der Kurve
  if (J.klappen) for (const k of J.klappen) { const w = k.art === "quer" ? J.st * k.s * 0.35 : (J.ground ? 0.12 : J.gearT < 0.5 ? 0.3 : 0) + J.st * k.s * 0.12; k.g.rotation.x += (w - k.g.rotation.x) * Math.min(1, dt * 6); }
  if (J.ruder) for (const r of J.ruder) r.rotation.y += (J.st * 0.3 - r.rotation.y) * Math.min(1, dt * 6);
  for (const w of J.wheels) { if (J.ground) w.spin.rotation.x -= J.v * dt / w.r; if (w.front) w.piv.rotation.y = J.ground ? J.st * 0.5 : 0; }
  J.glowM.emissiveIntensity = 0.2 + J.thr * 2.4;
  for (const f of J.flames) { f.visible = J.on && J.thr > 0.8; f.scale.set(1, 1, 0.5 + (J.thr - 0.8) * 5 * (0.9 + 0.1 * Math.random())); }
  const pts = [[0, -6], [0, 0], [0, 6], [-4.2, 1.5], [4.2, 1.5]]; J.circ.forEach((c, i) => { const s = Math.sin(J.h), co = Math.cos(J.h), [lx, lz] = pts[i]; c[0] = J.x + lx * co + lz * s; c[1] = J.z - lx * s + lz * co; c[2] = J.on ? 0 : i < 3 ? 1.7 : 2.0; c[3] = J.y + 1.2; c[4] = J.y - 2.5; });
}
// Kamera schwenkt in die Kurve und rollt zu einem Drittel mit (fahrgefuehl.js, Nicolas 2026-12-28 "auch bei boot und flugzeug")
function jetCamera(J, dt = 0) { const K = blickStep(J.blick || (J.blick = {}), J.gier || 0, 0, dt);
  player.pos.set(J.x, J.y - JET_Y, J.z);
  if (J.view === 1) { jetV.set(0, 1.05, -5.3).applyMatrix4(jetMat(J.x, J.y, J.z, J.h, J.pitch, J.roll)); camera.position.copy(jetV); camera.quaternion.setFromEuler(jetE.set(J.pitch, player.yaw, J.roll, "YXZ")); return; }
  // hinter dem Jet (Regeln wie bei The Bat): Kamera nie naeher als DMIN (sonst Blick aus dem Rumpf), statt naeher zu ruecken hebt sie sich an
  const D = 30, DMIN = 17, tx = J.x, ty = J.y + 1.2, tz = J.z;
  for (let e = Math.max(-0.9, Math.min(1.45, 0.17 - J.pitch * 0.75)); ; e = Math.min(1.45, e + 0.1)) {
    const dx = Math.sin(player.yaw) * Math.cos(e) * D, H = Math.sin(e) * D, dz = Math.cos(player.yaw) * Math.cos(e) * D;
    let k = 1; for (let t = 0.1; t <= 1.0001; t += 0.04) if (!jetAir(tx + dx * t, ty + H * t, tz + dz * t)) { k = t - 0.05; break; }
    if (k * D >= DMIN || e >= 1.45) { k = Math.max(k, DMIN / D); camera.position.set(tx + dx * k, ty + H * k, tz + dz * k); break; } }
  camera.lookAt(tx, ty, tz); blickAuf(K, J.ground ? 0 : J.roll * 0.33);
}
function jetLand(J) {            // auf den Boden setzen (Hoehe aus den Hauptraedern, Neigung aus Bug-/Hauptraedern)
  const w = jetWheels(J.x, J.y, J.z, J.h, J.pitch, 0, 1.5), gm = (w[1].g + w[2].g) / 2, gp = Math.atan2(w[0].g - gm, 7.4);
  J.gp = gp; J.pitch = gp + J.rot; J.roll = Math.atan2(w[2].g - w[1].g, 3.3);
  J.y = gm + JET_Y * Math.cos(J.pitch) + Math.sin(J.pitch); return w;
}
function jetCrash(J, msg) {
  Object.assign(J, { x: J.safe.x, y: J.safe.y, z: J.safe.z, h: J.safe.h, v: 0, vyE: 0, thr: 0, rot: 0, pitch: 0, roll: 0, ground: true, gearT: 0 }); jetNear(J); jetLand(J);
  player.yaw = J.h; toast(msg + " – Jet steht wieder am letzten sicheren Platz");
}
// Taste R (Nicolas 2026-11-10): zurueck an den Standplatz an der Hauptstrasse (Respawn), auch aus der Luft
function jetReset(J = JET) {
  Object.assign(J, { x: J.home.x, y: J.home.y, z: J.home.z, h: J.home.h, v: 0, vyE: 0, thr: 0, rot: 0, pitch: 0, roll: 0, ground: true, gearT: 0 }); J.safe = { ...J.home }; jetNear(J); jetLand(J);
  player.yaw = J.h; jetPose(J, 0); toast(J.name + " zurück am Standplatz");
}
function useJet() {
  if (!walking || ghost) return false;
  const J = JET, p = player.pos;
  if (J.on) {
    if (!J.ground || Math.abs(J.v) > 1.5) { toast(J.ground ? "Zum Aussteigen anhalten (S bremst)" : "Zum Aussteigen landen und anhalten"); return true; }
    const m = jetMat(J.x, J.y, J.z, J.h, 0, 0);
    for (const [a, c] of [[-3.4, -6], [3.4, -6], [0, -12], [-8, 1.5], [8, 1.5]]) {
      jetV.set(a, -JET_Y + 1.5, c).applyMatrix4(m); const q = jetV.clone(), top = supportAt(q, q.y);
      if (Math.abs(top - (J.y - JET_Y)) > 1.5) continue;
      J.on = false; J.v = J.vyE = 0; J.thr = 0; engineStop(); jetPose(J, 0);
      player.pos.set(q.x, top, q.z); player.vy = 0; player.pitch = -0.1; speedEl.hidden = true; toast("Ausgestiegen"); return true;
    }
    toast("Hier ist kein Platz zum Aussteigen"); return true;
  }
  if (Math.hypot(p.x - J.x, p.z - J.z) > 13 || Math.abs(p.y - (J.y - JET_Y)) > 4) return false;
  if (world.userData.car) world.userData.car.leave();
  J.on = true; J.view = 0; J.thr = 0; J.blick = null; J.gier = 0; keys.clear(); player.yaw = J.h; player.pitch = 0;
  toast(J.name + ": W/S Schub, A/D rollen (am Boden lenken), Maus oder Pfeile hoch/runter = Nase, ab " + Math.round(JET_VS * 1.15 * 3.6) + " km/h abheben, V Kamera, R zurück zum Standplatz, Shift aussteigen (am Boden)");
  engineStart("Kampfjet"); speedEl.hidden = false; return true;
}
function jetStep(dt) {
  const J = JET, h0 = J.h; jetNear(J);
  let th = 0, st = 0, pin = 0;
  if (keys.has("KeyW") || jumpHeld) th += 1;
  if (keys.has("KeyS") || downHeld) th -= 1;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) st += 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) st -= 1;
  if (keys.has("ArrowUp")) pin += 1;
  if (keys.has("ArrowDown")) pin -= 1;
  st -= moveStick.x; pin -= moveStick.y; look(lookStick.x * 2.6 * dt, 0);
  const mouse = player.pitch * 0.8; player.pitch = 0;                                          // Maus hoch/runter = Nase (direkt, nicht Blick)
  J.pin = Math.max(-1, Math.min(1, pin + mouse / Math.max(dt, 1e-3) / 2));
  J.st += (st - J.st) * Math.min(1, dt * 5);
  J.thr = clamp01(J.thr + th * 1.2 * dt);
  const lift = clamp01((J.v / (JET_VS * 1.25)) ** 2);                                            // voller Auftrieb erst ab 1,25 x Abhebetempo: darunter sinkt er langsam (Landeanflug)
  let a = J.thr * (J.ground ? 22 : 14) - 0.0009 * J.v * Math.abs(J.v);   // am Boden mehr Schub (Nicolas 2026-11-10: schneller beschleunigen)
  if (J.ground) {
    // ---- am Boden: rollen, Bugrad lenkt, Bremse, ab JET_VR Nase hoch, ab JET_VS abheben ----
    a -= 9.81 * Math.sin(J.gp || 0) + (Math.abs(J.v) > 0.2 ? 0.25 * Math.sign(J.v) : 0);
    if (th < 0 && J.thr === 0) { if (J.v > 0.3) a -= 9; else J.v = Math.max(-3, J.v - 2 * dt); }
    J.v += a * dt; if (th >= 0 && J.thr === 0 && Math.abs(J.v) < 0.3) J.v = 0;
    J.h = wrapA(J.h + st * dt * 0.55 * Math.min(1, Math.abs(J.v) / 3) / (1 + Math.abs(J.v) / 20) * Math.sign(J.v || 1));
    const autoRot = J.v > JET_VS * 1.1 && J.thr > 0.5 && J.pin >= 0;                                  // mit viel Schub rotiert er von selbst (sonst "klebt" er am Boden)
    J.rot = J.v > JET_VR && (J.pin > 0 || autoRot) ? Math.min(0.14, J.rot + Math.max(J.pin, autoRot ? 0.5 : 0) * 0.5 * dt + mouse * 0.6) : Math.max(0, J.rot - 0.5 * dt);
    if (J.v > JET_VR && J.v - a * dt <= JET_VR) toast("Nase hoch (Maus oder Pfeil hoch) zum Abheben");
    const ox = J.x, oz = J.z, oy = J.y, op = J.pitch, orr = J.roll, oh = J.h;
    J.x -= Math.sin(J.h) * J.v * dt; J.z -= Math.cos(J.h) * J.v * dt;
    const w = jetLand(J);
    if (!jetFree(J, J.x, J.y, J.z, J.h, J.pitch, J.roll) || w.some(q => q.wet || q.g - q.y > 1.0)) {   // Hindernis, Stufe (ueber 1 m) oder Wasser
      Object.assign(J, { x: ox, z: oz, y: oy, pitch: op, roll: orr, h: oh }); if (Math.abs(J.v) > 8) toast("Hindernis!"); J.v = 0;
    } else if (Math.max(w[1].y, w[2].y) - Math.max(w[1].g, w[2].g) > 1.0 || (J.rot > 0.1 && J.v >= JET_VS * 1.15)) {   // abgehoben (oder ueber eine Kante gerollt); Querneigung der Strasse bleibt erst
      J.ground = false; J.vyE = 0; if (J.rot > 0.1) toast("Abgehoben");
    }
    J.safeT += dt; if (J.safeT > 1 && Math.abs(J.v) > 0.5 && Math.abs(J.v) < 15 && Math.abs(J.gp) < 0.15 && Math.abs(J.roll) < 0.1) { J.safeT = 0; J.safe = { x: J.x, y: J.y, z: J.z, h: J.h }; }   // nur beim langsamen Rollen auf ebener Flaeche
    J.gearT = Math.max(0, J.gearT - dt);
  } else {
    // ---- in der Luft: Tragflaechen-Auftrieb, Rollen = Kurve, Nase hoch/runter, Stroemungsabriss unter JET_VS ----
    J.pitch = Math.max(-1.25, Math.min(1.25, J.pitch + pin * 0.8 * dt + mouse));
    if (st) J.roll = Math.max(-1.35, Math.min(1.35, J.roll + st * 2.2 * dt)); else J.roll -= J.roll * Math.min(1, 1.6 * dt);
    if (J.v < JET_VS) J.pitch -= (1 - J.v / JET_VS) * 2.5 * dt;                                         // zu langsam: Nase faellt
    J.h = wrapA(J.h + Math.sin(J.roll) * 0.95 * Math.max(0.3, Math.min(1, J.v / 50)) * dt);
    { const r = Math.hypot(J.x, J.z); if (r > JET_LIM - 250) { const want = Math.atan2(J.x, J.z); J.h = wrapA(J.h + Math.max(-1, Math.min(1, wrapA(want - J.h))) * 0.7 * dt); if ((J.warnT -= dt) < 0) { J.warnT = 4; toast("Grenze – der Jet dreht um"); } } }
    a -= 9.81 * Math.sin(J.pitch) + (th < 0 && J.thr === 0 ? 0.0025 * J.v * J.v : 0); J.v = Math.max(0, J.v + a * dt);   // S bei Schub 0 = Luftbremse
    J.vyE = (J.vyE - 9.81 * (1 - lift) * dt) * Math.exp(-1.2 * lift * dt);
    const cp = Math.cos(J.pitch), vx = -Math.sin(J.h) * cp * J.v, vy = Math.sin(J.pitch) * J.v + J.vyE, vz = -Math.cos(J.h) * cp * J.v;
    const nx = J.x + vx * dt, nz = J.z + vz * dt; let ny = J.y + vy * dt;
    let w = jetWheels(nx, ny, nz, J.h, J.pitch, J.roll, 1.5);
    if (vy > 0.3) { const d = Math.max(...w.map(q => q.g + 0.03 - q.y)); if (d > 0 && d < 0.6) { ny += d; w = jetWheels(nx, ny, nz, J.h, J.pitch, J.roll, 1.5); } }   // steigend: Rad streift nur (Querneigung, Kuppe) -> anheben statt landen
    if (w.some(q => q.y < q.g + 0.02)) {                                                           // Aufsetzen
      if (w.some(q => q.wet)) jetCrash(J, "Im Wasser gelandet");
      else if (J.gearT < 0.3 && vy > -7.5 && J.pitch > -0.15 && J.pitch < 0.45 && Math.abs(J.roll) < 0.35) {
        J.x = nx; J.z = nz; J.ground = true; J.rot = Math.max(0, Math.min(0.14, J.pitch)); J.vyE = 0; J.v *= Math.max(0.6, cp); jetLand(J);
        J.hub = 0; J.hubv = Math.max(-2.6, vy * 0.45);
        if (!jetFree(J, J.x, J.y, J.z, J.h, J.pitch, J.roll)) jetCrash(J, "Bruchlandung"); else toast(vy < -4 ? "Harte Landung" : "Gelandet");
      } else jetCrash(J, J.gearT >= 0.3 ? "Ohne Fahrwerk aufgesetzt" : vy <= -7.5 ? "Zu hart aufgesetzt" : "Bruchlandung");
    } else if (!jetFree(J, nx, ny, nz, J.h, J.pitch, J.roll)) jetCrash(J, "Absturz");
    else { J.x = nx; J.y = ny; J.z = nz; }
    if (!J.ground) { const agl = J.y - JET_Y - Math.max(terrainH(J.x, J.z), waterAt(J.x, J.z) ?? -1e9); J.gearT = clamp01(J.gearT + (agl > 30 ? 1 : agl < 24 ? -1 : 0) * 0.8 * dt); }
  }
  // Kamera gleitet hinter den Jet (Maus links/rechts schaut kurz zur Seite)
  if (J.view === 0 && (Math.abs(J.v) > 3 || !J.ground)) player.yaw += wrapA(J.h - player.yaw) * Math.min(1, dt * 2);   // vorher 1,4: im engen Bogen hing die Kamera 37 Grad hinterher
  J.gier = dt > 0 ? wrapA(J.h - h0) / dt : 0; jetPose(J, dt); jetCamera(J, dt);
  const agl = Math.max(0, Math.round(J.y - JET_Y - Math.max(terrainH(J.x, J.z), waterAt(J.x, J.z) ?? -1e9)));
  speedEl.textContent = Math.round(J.v * 3.6) + " km/h · " + (J.ground ? "am Boden" : agl + " m über Boden") + " · Schub " + Math.round(J.thr * 100) + " %" + (!J.ground && J.v < JET_VS ? " · ZU LANGSAM" : "");
  engineUpdate({ v: J.v, throttle: J.thr, air: !J.ground, wet: false });
}
// T-Menue: zum Jet gehen (er ist zu gross, um ihn zu holen): Spieler neben das Cockpit links
function goToJet(J = JET) {
  if (JET.on) return toast("Du sitzt schon im " + JET.name);
  JET = J;
  jetV.set(-3.6, -JET_Y + 1.5, -6).applyMatrix4(jetMat(J.x, J.y, J.z, J.h, 0, 0));
  if (belowView) $("btn-below").click();
  startWalk(jetV.x, jetV.z, J.h - Math.PI / 2); player.pos.set(jetV.x, jetV.y, jetV.z); player.pos.y = supportAt(player.pos, jetV.y); player.vy = 0;
  updatePlayer(0.001, 0, 0, false); toast("Beim " + J.name + " (Rechtsklick einsteigen)");
}
if (typeof JETPLATZ !== "undefined") { const p = JETPLATZ.stand(1); JETS.push(jetNeu(buildJet(), "Kampfjet 2", p.x, p.y, p.z, p.h)); }   // zweiter Jet, 30 m hinter dem ersten, naeher an der Fahrbahn (Review 2026-12-24); die feine Fassung beider kommt aus jet2.js (nahfern.js)
for (const J of JETS) { jetNear(J); jetLand(J); J.home.y = J.safe.y = J.y; jetPose(J, 0); }
// Verlassen (Esc, Geist, anderes Fahrzeug): Jet bleibt, wo er ist (in der Luft: zurueck an den letzten sicheren Platz)
{ const prev = world.userData.car.leave; world.userData.car.leave = () => { prev(); const J = JET; if (J.on) { J.on = false; if (!J.ground) jetCrash(J, "Verlassen"); J.v = J.vyE = 0; J.thr = 0; engineStop(); speedEl.hidden = true; jetPose(J, 0); } }; }
