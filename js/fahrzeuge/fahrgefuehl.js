// Batverse – Fahrgefuehl: Federung, Fliehkraft und Kamera in der Kurve (Nicolas 2026-12-28: "da soll die kamera perspektive leicht in die richtung mitdrehen in die man steuert", "ich will beim steuern die
// zentrifugalkraft sehen koennen, reifen sollen bumper haben, also so wackeln abfedern koennen, muss nicht sichtbar als spirale eingebaut werden", "auch bei boot und flugzeug").
// Klassisches Skript nach modelle.js, gemeinsam fuer Spiel (fahren.js, boot.js, the-bat.js, jet.js) und Werkstatt (werkstatt.js). Nur Optik: Fahren, Kollision und Zielen rechnen weiter mit der Lage ohne Federung.
//   feder       ein Feder-Daempfer-Schritt fuer einen Wert
//   federStep   Karosserie an einer gedachten Feder ueber den Raedern: y = Hub (m), p = Nicken (+ = Nase hoch), r = Rollen (+ = rechts hoch); angeregt von Fliehkraft, Gas, Bremse, Boden, Landung, Aufprall
//   federPose   setzt Gruppe und Raeder: die Raeder bleiben am Boden, ihre Lenkachse (piv) bekommt die Gegenbewegung
//   legenStep   Zweirad legt sich in die Kurve
//   blickStep, blickAuf   Kamera: schwenkt in die Richtung, in die man steuert, kippt leicht hinein und laeuft der Drehung einen Hauch hinterher
//   blickFolge  Verfolgerkamera: gleitet hinter das Fahrzeug, rueckwaerts davor, und waehlt beim Wechsel die Seite mit dem kuerzeren Weg
"use strict";
// Staerke: 1 = normal, 0 = aus; schwenk, kipp, nach = hoechster Winkel der Kamera in rad
const GEFUEHL = { neigen: 1, nicken: 1, legen: 1, schwenk: 0.14, kipp: 0.024, nach: 0.055 };
const FG = { q: new THREE.Quaternion(), i: new THREE.Quaternion(), e: new THREE.Euler(), v: new THREE.Vector3(), oben: new THREE.Vector3(0, 1, 0), seite: -1 }, fgK = (v, m) => Math.max(-m, Math.min(m, v));

// Wert F[k] an einer Feder zum Ziel: w = Eigenfrequenz (rad/s), d = Daempfung (1 = kommt ohne Nachschwingen an). Das Tempo steht in F[k + "v"]
function feder(F, k, ziel, w, d, dt) { const u = k + "v", n = dt > 0.02 ? 2 : 1, h = dt / n; let x = F[k] || 0, v = F[u] || 0; for (let i = 0; i < n; i++) { v += (w * w * (ziel - x) - 2 * d * w * v) * h; x += v * h; } F[k] = x; F[u] = v; return x; }

// ---- Federung der Bodenfahrzeuge ----
// Kurve (Nicolas 2026-12-30: "auch wenn ich lange scharf lenke ist es aussen ziemlich starr", nach dem Lenken schaukelte es "kein bisschen"): flache Autos neigen sich rund 6, grosse 6,5 Grad und pendeln danach schwach gedaempft (dr) zwei-, dreimal nach. hebt = Anteil, um den
// die Karosserie dabei steigt: aussen sinkt sie nur 4 bis 6 cm (sonst stossen die Reifen durch die Kotfluegel), innen kommt sie dafuer hoch
// Werte aus Hoehe, Spur, Radstand und Radgroesse: flache Sportwagen straff mit 5 cm Weg (ueber ihren Reifen sind nur 0 bis 6 cm Luft), Gelaendewagen weicher, Laster weich und weit. spec.feder = { weg, roll, nick, w, d } geht vor
function federWerte(C, sp) { const h = sp.bike ? 1.2 : sp.bodyH || 1.4, r = C.wheels && C.wheels[0] ? C.wheels[0].r : 0.35, E = sp.feder || {}, k = sp.tracks ? 0.7 : 1, weg = E.weg ?? Math.min(0.3 * r, 0.05 + 0.04 * Math.max(0, h - 1.15)) * k;
  return { weg, tief: Math.min(2 * weg, 0.3 * r), quer: (sp.track || 0) / 2 + 0.15, laengs: sp.pts ? Math.max(...sp.pts.map(Math.abs)) + (sp.R || 1) : (sp.wb || 2.7) / 2 + 0.9, roll: sp.bike ? 0 : E.roll ?? (sp.tracks ? 0.6 * Math.min(0.125, 2 * weg / (sp.track || 1.6)) : Math.min(0.115, 3.6 * weg / (sp.track || 1.6))), hebt: sp.bike || sp.tracks ? 0 : 0.45, nick: E.nick ?? Math.min(0.05, 1.6 * weg / (sp.wb || 2.7)), w: E.w ?? Math.max(4.6, 13 - 2.2 * h), d: E.d ?? Math.max(0.27, Math.min(0.45, 0.5 - 0.07 * h)), dr: sp.tracks ? 0.4 : 0.2 }; }
const federNeu = C => ({ y: 0, p: 0, r: 0, yv: 0, pv: 0, rv: 0, al: 0, aq: 0, v0: C.v || 0, y0: C.y || 0, vb: 0, p0: C.pitch || 0, pb: 0, r0: C.roll || 0, rb: 0, W: null, wach: true });
// Ruck von aussen (Einsteigen, Schuss des Panzers): Tempo der Federung in m/s bzw. rad/s
function federStoss(C, y = 0, p = 0, r = 0) { const F = C.fe || (C.fe = federNeu(C)); F.yv += y; F.pv += p; F.rv += r; F.wach = true; }
// Rad kennenlernen: Ruhelage, Platz im Fahrzeug, haengt die Lenkachse direkt an der Gruppe (sonst wird ihr Traeger nur verschoben: Klappraeder des DeLorean)
function fgRad(C, w) { if (w.p0) return; let T = w.piv; while (T.parent && T.parent !== C.g) T = T.parent; w.p0 = w.piv.position.clone(); w.s0 = w.spin.position.clone(); w.hub = 0; w.frei = T === w.piv; w.tr = T; w.t0 = T.position.clone(); const a = w.spin.parent === w.piv ? T : w.spin; w.ort = a.position.clone(); }
// Raeder zurueck in die Ruhelage (Modell getauscht, Wrack, ausgefedert)
function federRuhe(L, boden) { for (const w of L || []) if (w.p0) { w.spin.position.copy(w.s0); w.tr.position.copy(w.t0); if (w.frei) w.piv.rotation.set(0, w.piv.rotation.y, 0, "ZXY"); w.hub = 0; } for (const o of boden || []) { o.position.set(0, 0, 0); o.quaternion.identity(); } }
function federAus(C) { federRuhe(C.wheels, C.amBoden); C.fe = null; }

// gier = Drehrate (rad/s, + = links); boden(x, z, y) = Hoehe unter einem Punkt oder null (dann ebener Boden): so folgt jedes Rad einzeln dem Bordstein oder dem Schlagloch
function federStep(C, sp, dt, gier = 0, boden = null) { if (!(dt > 0)) return; const F = C.fe || (C.fe = federNeu(C)), W = F.W = federWerte(C, sp), flug = !!C.flying || (C.fold || 0) > 0;
  // Beschleunigung laengs aus dem Tempo, quer aus Tempo mal Drehrate. Aufprall (Tempo faellt in einem Bild um mehr als 12 km/h): die Nase taucht kurz ein
  const v = C.v || 0, dv = v - F.v0; F.v0 = v; F.al += (fgK(dv / dt, 45) - F.al) * Math.min(1, dt * 10); F.aq += (fgK(v * gier, 90) - F.aq) * Math.min(1, dt * 12); if (Math.abs(dv) > 3.5) F.pv += Math.sign(dv) * Math.min(1.4, Math.abs(dv) * 0.07);
  // Boden: die Karosserie ist traege, hebt oder senkt sich das Fahrzeug ploetzlich, kommt sie erst nach (im Sprung haengen die Raeder, beim Landen taucht sie ein)
  { const y = C.y || 0, hub = y - F.y0, a = F.vb; F.y0 = y; if (Math.abs(hub) > 1.5) F.vb = 0; else { F.vb += (hub / dt - F.vb) * Math.min(1, dt * 28); if (!flug) F.yv = fgK(F.yv - (F.vb - a), 2.2); } }
  { const p = C.pitch || 0, r = C.roll || 0, a = F.pb, b = F.rb, k = Math.min(1, dt * 20); F.pb += (fgK((p - F.p0) / dt, 6) - F.pb) * k; F.rb += (fgK((r - F.r0) / dt, 6) - F.rb) * k; F.p0 = p; F.r0 = r; if (!flug) { F.pv -= (F.pb - a) * 0.5; if (!sp.bike) F.rv -= (F.rb - b) * 0.5; } }
  // Fliehkraft drueckt die Karosserie nach aussen, Gas senkt das Heck, Bremsen die Nase. Das Spiel faehrt Kurven mit bis zu 9 g, darum laufen beide in eine Grenze
  feder(F, "y", 0, W.w, W.d, dt); feder(F, "p", flug ? 0 : W.nick * GEFUEHL.nicken * Math.tanh(F.al / 20), W.w * 0.9, W.d, dt); F.t = ((F.t || 0) + dt) % 1000; const beben = 1 + 0.035 * Math.min(1, Math.abs(F.aq) / 30) * (Math.sin(F.t * 9.1) + 0.6 * Math.sin(F.t * 15.7 + 1));   // in langen Kurven arbeitet die Federung leicht weiter
  feder(F, "r", flug ? 0 : -W.roll * GEFUEHL.neigen * Math.tanh(F.aq / 14) * beben, W.w * 0.7, W.dr, dt);
  for (const [k, a, b] of [["y", -W.weg, W.weg * 0.7], ["p", -1.4 * W.nick, 1.4 * W.nick], ["r", -1.25 * W.roll, 1.25 * W.roll]]) if (F[k] < a || F[k] > b) { const u = F[k] < a; F[k] = u ? a : b; if (u ? F[k + "v"] < 0 : F[k + "v"] > 0) F[k + "v"] *= -0.15; }   // Anschlag
  const einzeln = boden && !flug && !C.air && !sp.tracks, s = Math.sin(C.h || 0), c = Math.cos(C.h || 0), g = C.g.scale.y || 1, sp2 = Math.sin(C.pitch || 0), sr = sp.bike ? 0 : Math.sin(C.roll || 0);
  for (const w of C.wheels || []) { fgRad(C, w); let z = 0; if (einzeln) { const x = w.ort.x * g, l = w.ort.z * g, h = boden(C.x + x * c + l * s, C.z - x * s + l * c, C.y || 0); z = fgK(h - ((C.y || 0) + x * sr - l * sp2), W.weg); } w.hub += (z - w.hub) * Math.min(1, dt * 22); }
  F.wach = Math.abs(F.y) + Math.abs(F.p) + Math.abs(F.r) > 0.0012 || Math.abs(F.yv) + Math.abs(F.pv) + Math.abs(F.rv) > 0.006; }

// Halbe flache Breite und Schulterradius des breitesten Reifens (Zweirad): schraeg steht er auf der Kante, das Rad kommt um so viel hoeher
function fgReifen(C) { if (C.fgW === C.wheels) return C.fgB; let b = 0, r = 0.32; for (const w of C.wheels || []) { let x = 0; w.spin.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const B = o.geometry.boundingBox; if (B.max.y > w.r * 0.9 || B.max.z > w.r * 0.9) x = Math.max(x, (B.max.x - B.min.x) / 2); }); if (x > b) { b = x; r = w.r; } } b *= C.g.scale.x || 1; const q = Math.min(0.6 * b, 0.3 * r); C.fgW = C.wheels; return C.fgB = [Math.max(0, b - q), q, b]; }
// Zweirad: Schraeglage aus der Fliehkraft, bis 41 Grad, mit sehr breiten Reifen weniger
function legenStep(C, sp, dt) { if (!(dt > 0)) return; const b = fgReifen(C)[2]; feder(C, "lean", GEFUEHL.legen * Math.max(0.5, 0.74 - 0.7 * Math.max(0, b - 0.1)) * Math.tanh((C.v || 0) * (C.gier || 0) / 14), 7.5, 0.8, dt); }

// Abgestellt: Zweirad sinkt auf den Seitenstaender (parkLage, modelle.js). Rueckgabe true, wenn es ruhig steht
function abstellen(C, sp, dt) { const z = parkLage(sp); if (!sp.bike) { C.lean = C.leanv = 0; return true; } feder(C, "lean", z, 5.5, 0.7, dt); return Math.abs(C.lean - z) < 0.001 && Math.abs(C.leanv) < 0.008; }
// Lage setzen: h = Richtung (mit Driftwinkel), roll = Querneigung des Bodens bzw. Schraeglage des Zweirads
function federPose(C, h, roll) { const g = C.g, sp = C.spec, F = C.fe; g.position.set(C.x, C.y || 0, C.z); g.rotation.set(C.pitch || 0, h, roll || 0, "YXZ");
  if (sp.bike && sp.staender) { const S = bikeStand(g, sp); if (S && S.userData.staender === 2) S.rotation.x = -1.35 * clamp01(Math.abs((roll || 0) - sp.staender) / sp.staender - 0.05); }   // einfacher Staender klappt hoch, sobald es aufgerichtet ist
  if (sp.bike && roll) { const [a, q] = fgReifen(C); g.position.y += a * Math.abs(Math.sin(roll)) + q * (1 - Math.cos(roll)); }
  if (!F || !F.W) return; const k = g.scale.y || 1, W = F.W; let { y, p, r } = F;
  y += W.hebt * Math.abs(r) * W.quer;
  if (!sp.bike) { const eck = Math.abs(r) * W.quer + Math.abs(p) * W.laengs - y; if (eck > W.tief) { const f = W.tief / eck; p *= f; r *= f; if (y < 0) y *= f; } }   // Kurve, Bremsen und Bodenwelle zusammen: keine Ecke der Karosserie sinkt tiefer als W.tief (sonst schleift sie)
  if (sp.tracks && !C.amBoden) y += Math.abs(p) * (sp.wb || 3) / 2 + Math.abs(r) * (sp.track || 2) / 2;   // Ketten sind Teil der Wanne (einfache Fassung): die tiefe Seite bleibt am Boden
  g.position.add(FG.v.set(0, y, 0).applyQuaternion(g.quaternion)); g.quaternion.multiply(FG.q.setFromEuler(FG.e.set(p, 0, r, "XYZ"))); FG.i.copy(FG.q).invert();
  for (const w of C.wheels || []) { fgRad(C, w); if (sp.bike) { w.spin.position.y = w.s0.y + (w.hub - y + p * w.ort.z * k) / k; continue; }   // Zweirad: das Rad federt in Gabel und Schwinge
    if (w.frei) { w.piv.position.set(w.p0.x, w.p0.y + (w.hub - y) / k, w.p0.z).applyQuaternion(FG.i); w.piv.rotation.set(-p, w.piv.rotation.y, -r, "ZXY"); } else w.tr.position.y = w.t0.y + (w.hub - y - r * w.ort.x * k + p * w.ort.z * k) / k; }
  for (const o of C.amBoden || []) { o.position.set(0, -y / k, 0).applyQuaternion(FG.i); o.quaternion.copy(FG.i); } }   // amBoden = Teile, die mit den Raedern am Boden bleiben (Ketten)

// ---- Kamera ----
// K = Zustand der Kamera je Fahrzeug, gier = Drehrate (rad/s, + = links), quer = Querbeschleunigung (m/s²), f = Staerke (0 beim Zielen mit dem Turm). Danach: K.dreh (Schwenk), K.kipp, K.nach
function blickStep(K, gier, quer, dt, f = 1, kipp = 1) { if (dt > 0) { feder(K, "dreh", f * GEFUEHL.schwenk * Math.tanh(gier / 0.8), 5.5, 1, dt); feder(K, "kipp", f * kipp * GEFUEHL.kipp * Math.tanh(quer / 18), 5, 0.9, dt); K.n = ((K.n || 0) + gier * dt) * Math.max(0, 1 - dt / 0.11); } K.nach = GEFUEHL.nach ? f * GEFUEHL.nach * Math.tanh((K.n || 0) / GEFUEHL.nach) : 0; return K; }
// nach camera.lookAt bzw. camera.rotation: schwenken um die Senkrechte, kippen um die Blickachse; mehr = weiteres Kippen (Fluggeraete)
function blickAuf(K, mehr = 0) { camera.rotateOnWorldAxis(FG.oben, K.dreh || 0); camera.rotateZ((K.kipp || 0) + mehr); }
// Verfolgerkamera: gleitet ab dem Tempo ab (m/s) hinter das Fahrzeug, rueckwaerts davor. C = Fahrzeug oder Reittier mit h, v, gier, blick; folge = Anteil je Sekunde. Zurueck kommt der Schritt fuer den Blick (yaw += ...)
// Wechselt die Fahrtrichtung, liegt das Ziel eine halbe Drehung weg, und die Kamera ging immer auf derselben Seite herum (Nicolas 2026-12-30: sie soll in beide Richtungen gehen, je nachdem welcher Weg kuerzer ist).
// Bis 25 Grad neben der halben Drehung waehlt darum die letzte Eingabe: nach dem Lenken geht sie gegen die Drehung des Fahrzeugs (es dreht sich ihr entgegen, das spart Weg; rueckwaerts links gelenkt = links herum),
// nach der Maus den kuerzeren Rest, ohne beides rueckwaerts abwechselnd links und rechts (FG.seite) und vorwaerts denselben Weg zurueck. Die Seite gilt, bis die Kamera fast da ist; nur die Maus kann sie noch deutlich auf die andere drehen
function blickFolge(C, yaw, dt, ab = 3, folge = 1.2) { const K = C.blick || (C.blick = {}), rund = a => Math.atan2(Math.sin(a), Math.cos(a)), nah = 0.44, gier = C.gier || 0, r = rund(yaw - C.h), maus = K.r === undefined ? 0 : rund(r - K.r); let f = 0;
  K.maus = (K.maus || 0) + maus; if (Math.abs(gier) > 0.03) K.hin = -Math.sign(gier); else if (Math.abs(maus) > 1e-4 && Math.abs(K.maus) > 0.05) K.hin = 0;   // hin = Seite aus dem Lenken (+ = links herum), maus = Winkel, um den die Maus den Blick gerade verdreht haelt
  if (Math.abs(C.v) > ab) { const rw = C.v < 0, k = Math.min(1, dt * folge); let d = rund((rw ? Math.PI : 0) - r);
    if (rw !== !!K.rw) { K.rw = rw; K.seite = Math.abs(d) < Math.PI - nah ? Math.sign(d) : K.hin || (rw && Math.abs(K.maus) < 0.05 ? (FG.seite = -FG.seite) : Math.sign(d)); K.hin = 0; }
    if (Math.abs(d) < nah) K.seite = 0; else if (d * K.seite < 0) { if (Math.abs(d) > Math.PI - nah) d += K.seite * 2 * Math.PI; else K.seite = 0; }
    f = d * k; K.maus *= 1 - k; }
  K.r = r + f; return f; }
