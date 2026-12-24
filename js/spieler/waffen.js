// Batverse – S2 Zielen und Waffen zu Fuss (PLAN-GOTHAM Phase 9, Nicolas 2026-11-16 "Ja, S2").
// Waffe = Gegenstand der Art "Waffe" im gewaehlten Hotbar-Platz (inventar.js): Batarang, Rauchbombe, Greifhaken.
// Rechte Maustaste halten = zielen (Ansicht zoomt 1,8-fach, Zielkreis, Maus feiner). Mit Waffe in der Hand oeffnet Rechtsklick keine Tore und
// steigt nicht ein (zum Bedienen einen leeren Platz oder ein anderes Werkzeug waehlen). Linksklick bei gefangener Maus = Waffe benutzen.
// Handy: Knoepfe "Zielen" (an/aus) und "Werfen" bzw. "Haken". Treffer ueber shotAt/shotSeg (fahrzeuge/schiessen.js).
"use strict";
const AIM = { on: false, z: 1, cd: 0, proj: [], smoke: [], grap: null };
const weaponHeld = () => { const id = typeof invHeld === "function" ? invHeld() : null; return id && INV_ITEMS[id].art === "Waffe" ? id : null; };
const onFoot = () => walking && !ghost && !document.body.classList.contains("drive");
// Maus beim Zielen feiner: im Verhaeltnis zur Vergroesserung, beim Scharfschuetzengewehr mit dem Mausrad-Zoom zusaetzlich staerker (Nicolas 2026-11-19: "je mehr man zoomt, desto weniger soll die Maussensitivitaet sein")
const aimK = () => AIM.z * (AIM.on && typeof GUN_SZ !== "undefined" && typeof weaponHeld === "function" && weaponHeld() === "sniper" ? Math.sqrt(GUN_SZ.k) : 1);
const AIM_V = new THREE.Vector3(), AIM_D = new THREE.Vector3(), AIM_ray = new THREE.Raycaster();
// Modelle: Batarang (flach, schwarz), Rauchbombe (Kugel), Rauch (weiche Sprites), Seil
const AIM_M = (() => {
  // Batarang neu (Nicolas 2026-11-16 "ueberarbeiten"): 34 cm Spannweite, abgeschraegte Kanten,
  // dunkles Metall mit Kante in Stahl (zwei Materialien: Flaechen / Seiten). Halbe Kontur rechts (x >= 0, y nach vorne), gespiegelt.
  // Form genau wie die Fledermaus des Batsignals (BAT_SIGNAL_PTS, gotham-polizei.js; Nicolas 2026-11-16), Canvas-y nach unten -> Form-y nach vorne
  // Form und Farbe wie die Metall-Batarangs im Film (BATARANG_PTS, inventar.js; Nicolas 2026-11-17): gebuerstetes champagnerfarbenes Metall, hellere Fase
  // Spitzen spitz und sauber (Nicolas 2026-11-17: "die Kanten an den Spitzen aussen sind nicht clean", "Spitzen sollen spitz sein", Bild: Oberkante und Fasenlinie parallel, Spitze schraeg nach oben):
  // eigene Fase statt ExtrudeGeometry-bevel (der kappt die Gehrung an spitzen Ecken -> Zacken). Innenlinie der Fase mit voller Gehrung, darum laeuft die Fase genau in die Spitze.
  // Haken und Unterkante als weiche Kurve (SplineCurve). Gruppe 0 = Flaechen oben/unten, Gruppe 1 = Fase und Rand.
  // Oberflaeche (Nicolas 2026-12-24 "Tisch mit ... Batarang ... ueberarbeiten"): Umriss und Fase wie bisher, die Flaechen innen durch eine feine Rille abgesetzt (Gruppe 2), Metall gebuerstet und spiegelnd.
  const S = 0.17, P = (() => { const B = BATARANG_PTS, it = B.findIndex(p => p[0] >= 1), ic = B.findIndex((p, i) => i > it && p[1] >= 0.35), V = (x, y) => new THREE.Vector2(x, y);
    const hook = new THREE.SplineCurve(B.slice(it, ic + 1).map(([x, y]) => V(x, y))).getPoints(28), low = new THREE.SplineCurve(B.slice(ic).map(([x, y]) => V(x, y))).getPoints(30);
    return [...B.slice(0, it), ...hook.map(v => [v.x, v.y]), ...low.slice(1).map(v => [v.x, v.y])]; })();
  const bat = (() => { const O = P.map(([x, y]) => [x * S, -y * S]); for (let i = P.length - 2; i > 0; i--) O.push([-P[i][0] * S, -P[i][1] * S]);
    let ar = 0; O.forEach((p, i) => { const q = O[(i + 1) % O.length]; ar += p[0] * q[1] - q[0] * p[1]; }); if (ar < 0) O.reverse();   // gegen den Uhrzeigersinn
    const n = O.length, d = 0.0045, nrm = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; };   // Normale nach aussen
    const segD = (q, A, Bq) => { const ex = Bq[0] - A[0], ey = Bq[1] - A[1], t = Math.max(0, Math.min(1, ((q[0] - A[0]) * ex + (q[1] - A[1]) * ey) / (ex * ex + ey * ey || 1))); return Math.hypot(q[0] - A[0] - ex * t, q[1] - A[1] - ey * t); };
    // Innenlinie der Fase: Mittelpunkt des Kreises (Radius r <= d), der beide Nachbarkanten beruehrt und keine andere Kante schneidet. In schmalen Stellen (Spitzen) liegt sie damit
    // genau auf der Mittellinie: die Fasen beider Seiten treffen sich als Grat und laufen sauber in die Spitze.
    const innen = d => O.map((p, i) => { const n1 = nrm(O[(i + n - 1) % n], p), n2 = nrm(p, O[(i + 1) % n]), sx = n1[0] + n2[0], sy = n1[1] + n2[1], l = Math.hypot(sx, sy); if (l < 1e-6) return p.slice();
      const u = [-sx / l, -sy / l], c = Math.sqrt(Math.max((1 + n1[0] * n2[0] + n1[1] * n2[1]) / 2, 1e-6)), ctr = r => [p[0] + u[0] * r / c, p[1] + u[1] * r / c];
      const ok = r => { const q = ctr(r); for (let e = 0; e < n; e++) { if (e === i || (e + 1) % n === i) continue; if (segD(q, O[e], O[(e + 1) % n]) < r * 0.999) return false; } return true; };
      let lo = 0, hi = d; if (ok(d)) lo = d; else for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; } return ctr(lo); }), I = innen(d);
    const zB = -0.0035, z0 = -0.0005, z1 = 0.0035, zT = 0.0065, pos = [], tief = 0.0006;
    function ShapeUtils_tri(pts) { return THREE.ShapeUtils.triangulateShape(pts.map(([x, y]) => new THREE.Vector2(x, y)), []); }
    const T = (A, Bp, C) => pos.push(...A, ...Bp, ...C);
    // Innenflaeche: Umriss ohne Kopf und Ohren, dicht abgetastet und um r nach innen versetzt; Punkte, die einer anderen Kante naeher kommen, fallen weg (gibt saubere Ecken)
    const feld = (() => { const k = P.findIndex(p => p[1] >= 0.168), Q = [[0, P[k][1]], ...P.slice(k)].map(([x, y]) => [x * S, -y * S]), R = [...Q, ...Q.slice(1, -1).reverse().map(([x, y]) => [-x, y])], D = []; let fl = 0; R.forEach((p, i) => { const q = R[(i + 1) % R.length]; fl += p[0] * q[1] - q[0] * p[1]; }); if (fl < 0) R.reverse();
      R.forEach((p, i) => { const q = R[(i + 1) % R.length], m = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.0016)); for (let j = 0; j < m; j++) D.push([p[0] + (q[0] - p[0]) * j / m, p[1] + (q[1] - p[1]) * j / m]); }); const N = D.length;
      return r => D.map((p, i) => { const n1 = nrm(D[(i + N - 1) % N], p), n2 = nrm(p, D[(i + 1) % N]), sx = n1[0] + n2[0], sy = n1[1] + n2[1], l = Math.hypot(sx, sy), c = Math.sqrt(Math.max((1 + n1[0] * n2[0] + n1[1] * n2[1]) / 2, 1e-6)), q = [p[0] - sx / l * r / c, p[1] - sy / l * r / c]; for (let e = 0; e < N; e++) if (segD(q, D[e], D[(e + 1) % N]) < r * 0.995) return null; return q; }).filter(Boolean); })();
    const J = feld(0.0092), L = feld(0.0102), V2 = A => A.map(([x, y]) => new THREE.Vector2(x, y)), IJ = [...I, ...J], ring = THREE.ShapeUtils.triangulateShape(V2(I), [V2(J).reverse()]), rj = i => i < n ? IJ[i] : J[J.length - 1 - (i - n)];
    const nor = [], flach = (z, s, pts, tri) => { for (const [a, b, c] of tri) { const A = pts(a), B = pts(b), C = pts(c), um = ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) * s < 0; T([...A, z], [...(um ? C : B), z], [...(um ? B : C), z]); nor.push(0, 0, s, 0, 0, s, 0, 0, s); } };
    const triL = ShapeUtils_tri(L), triI = ShapeUtils_tri(I); for (const [z, s] of [[zT, 1], [zB, -1]]) { flach(z, s, rj, ring); flach(z - s * tief, s, i => L[i], triL); }
    const g0 = pos.length / 3, kn = O.map((p, i) => nrm(p, O[(i + 1) % n])), an = (i, k) => { const a = kn[(i + n - 1) % n], b = kn[i]; if (a[0] * b[0] + a[1] * b[1] < 0.88) return kn[k]; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };   // Normale am Punkt i fuer die Kante k (an Knicken je Kante, sonst weich)
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, oi = O[i], oj = O[j], ii = I[i], ij = I[j], ni = an(i, i), nj = an(j, i), F = (A, B, C, D, a, b) => { T(A, B, C); T(A, C, D); for (const q of [ni, nj, nj, ni, nj, ni]) nor.push(q[0] * a, q[1] * a, b); };
      F([...oi, z1], [...oj, z1], [...ij, zT], [...ii, zT], 0.555, 0.832);   // Fase oben
      F([...oi, z0], [...oj, z0], [...oj, z1], [...oi, z1], 1, 0);   // Rand
      F([...oj, z0], [...oi, z0], [...ii, zB], [...ij, zB], 0.555, -0.832); }   // Fase unten
    const g1 = pos.length / 3; for (const [z, s] of [[zT, 1], [zB, -1]]) flach(z - s * (tief + 0.0002), s, i => I[i], triI);   // dunkler Grund der Rille
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.addGroup(0, g0, 0); g.addGroup(g0, g1 - g0, 1); g.addGroup(g1, pos.length / 3 - g1, 2);
    { const U = new Float32Array(pos.length / 3 * 2); for (let i = 0; i < U.length / 2; i++) { U[i * 2] = pos[i * 3] / 0.16; U[i * 2 + 1] = pos[i * 3 + 1] / 0.09; } g.setAttribute("uv", new THREE.BufferAttribute(U, 2)); }
    g.rotateX(-Math.PI / 2); return g; })();
  const smokeT = canvasTex(64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, "rgba(200,200,205,0.9)"); g.addColorStop(0.6, "rgba(170,172,178,0.45)"); g.addColorStop(1, "rgba(150,150,155,0)"); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0x222222 })); rope.visible = false; rope.frustumCulled = false; scene.add(rope);
  return { bat, batM: [mbMat(0xc9bda2, { metalness: 0.85, roughness: 0.6, roughnessMap: mbTex("buerste", 1, 1), bumpMap: mbTex("buerste", 1, 1), bumpScale: 0.1 }, 1.1), mbMat(0xefe7d4, { metalness: 0.9, roughness: 0.17 }, 1.25), mbMat(0x3b342a, { metalness: 0.6, roughness: 0.5 }, 0.4)], bomb: new THREE.SphereGeometry(0.09, 10, 8), bombM: new THREE.MeshStandardMaterial({ color: 0x4a4e55, roughness: 0.6 }), smokeT, rope };
})();
const batNetz = () => { const m = new THREE.Mesh(AIM_M.bat, AIM_M.batM); m.onBeforeRender = mbLicht; return m; };   // Batarang als Netz (Spiegelung nachts gedimmt)
// Blickstrahl aus der Bildmitte: erster Treffer bis max m -> { p, hit } oder null
function aimHit(max) { AIM_ray.setFromCamera({ x: 0, y: 0 }, camera); const o = AIM_ray.ray.origin, d = AIM_ray.ray.direction, a = o.clone().addScaledVector(d, 0.6), b = new THREE.Vector3();
  for (let s = 0.6; s < max; s += 3) { b.copy(o).addScaledVector(d, Math.min(max, s + 3)); const h = shotSeg(a, b, null, 0.25); if (h) return h; a.copy(b); } return null; }
function weaponUse() {
  const id = weaponHeld(); if (id && typeof GUN_SPEC !== "undefined" && GUN_SPEC[id]) { if (onFoot() && !AIM.grap) gunTrigger(true); return; }   // Schusswaffen (schusswaffen.js)
  if (!id || !onFoot() || AIM.cd > 0 || AIM.grap) return;
  AIM_ray.setFromCamera({ x: 0, y: 0 }, camera); const d = AIM_ray.ray.direction.clone(), o = camera.position.clone().addScaledVector(d, 0.5); o.y -= 0.15;
  if (id === "batarang" || id === "rauchbombe" || id === "granate") {
    if (!invTake(id, 1)) return; AIM.cd = 0.35; const bat = id === "batarang", m = id === "granate" ? buildGranate() : bat ? batNetz() : new THREE.Mesh(AIM_M.bomb, AIM_M.bombM);
    m.position.copy(o); if (bat) m.position.addScaledVector(new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw)), 0.25);   // aus der rechten Hand
    m.userData.dynamic = true; scene.add(m); const v = d.clone().multiplyScalar(bat ? 30 : 17); if (!bat) v.y += 3.5;
    // Batarang als Bumerang: fliegt hinaus (beim Zielen gerade bis zum Zielpunkt, sonst im Linksbogen ca. 22 m), kehrt dann in die Hand zurueck
    const ah = bat && AIM.on ? aimHit(45) : null, tgt = bat && AIM.on ? (ah?.p || o.clone().addScaledVector(d, 45)) : null;   // trifft das Ziel eine Flaeche: weiter bis zum Aufprall (prallt ab)
    if (bat && !tgt) { const a = 0.65, ca = Math.cos(a), sa = Math.sin(a), vx = v.x, vz = v.z; v.x = vx * ca - vz * sa; v.z = vx * sa + vz * ca; }   // ohne Zielen ca. 37 Grad rechts vom Ziel los (Nicolas 2026-11-16)
    AIM.proj.push({ id, m, v, t: 0, stuck: 0, out: true, tgt, tgtHit: !!ah, range: tgt ? o.distanceTo(tgt) + (ah ? 3 : 0) : 22, o: o.clone() }); if (!invHas(id)) toast(INV_ITEMS[id].name + ": der letzte (kommt zurück)");
  } else if (id === "greifhaken") {
    AIM.cd = 0.6; const h = aimHit(70); if (!h) { grapShot(AIM_ray.ray.origin.clone().addScaledVector(d, 70), null, "Greifhaken: nichts in Reichweite (70 m)"); return; }   // Haken fliegt trotzdem hinaus und kommt zurueck
    let to = h.p.clone(); const dir = d.clone().setY(0).normalize();
    // Decke von unten (Nicolas 2026-11-17: "mit dem Greifhaken komme ich durch die untere Decke auf die zweite Etage"): unter dem Treffer frei, darueber fest -> kein Halt
    // Probe knapp vor dem Treffer: darueber fest und geradeaus frei = Unterseite einer Decke (Fassaden: geradeaus fest)
    const pq = h.p.clone().addScaledVector(d, -0.3);
    if (d.y > 0.15 && shotAt(pq.x, pq.y + 0.45, pq.z) && !shotAt(pq.x + dir.x * 0.45, pq.y, pq.z + dir.z * 0.45)) { grapShot(h.p.clone(), null, "Greifhaken: an der Decke kein Halt"); return; }
    const wand = h.hit === "solid" || shotAt(pq.x + dir.x * 0.45, pq.y, pq.z + dir.z * 0.45);   // senkrechte Flaeche voraus (auch Gebaeude-Quader, die als Boden zaehlen)
    if (wand) { const out = h.p.clone().addScaledVector(dir, -0.45); let ok = false;   // Spalte vor der Wand: muss bis zur Kante frei sein (sonst Decke/Ueberhang dazwischen)
      for (let k = 0.25; k <= 5; k += 0.25) { if (shotAt(out.x, h.p.y + k + 0.3, out.z)) break; const q = h.p.clone().addScaledVector(dir, 0.5); q.y = h.p.y + k;
        if (!shotAt(q.x, q.y + 0.3, q.z) && !shotAt(q.x, q.y + 1.5, q.z)) { to = q.addScaledVector(dir, 0.6); to.y = h.p.y + k; ok = true; break; } }   // auf die Kante hinauf (oben Platz fuer den Koerper)
      if (!ok) { to = out.clone(); to.y = Math.max(h.p.y - 1.4, player.pos.y); } }   // keine Kante: vor die Wand ziehen (danach faellt man)
    grapShot(h.p.clone(), to);
  }
}
// Greifhaken mit sichtbarem Seil und Haken (Nicolas 2026-11-18, N44: "Zielhilfe wie bei der Rauchbombe, schiesst ein Seil mit 3D-Haken und zieht es wieder ein"):
// Phasen von AIM.grap: "aus" Haken fliegt mit 90 m/s von der Hand zum Treffer (Seil haengt daran), "zug" der Spieler fliegt am Seil hin (wie bisher), "ein" Haken loest sich und kommt
// mit 60 m/s zur Hand zurueck (Seil wird eingezogen). Ohne Halt (nichts in Reichweite, Decke) geht der Haken hinaus und kommt gleich zurueck, mit Meldung.
function grapHand() { const q = camera.quaternion; return camera.position.clone().add(new THREE.Vector3(0.22, -0.2, -0.55).applyQuaternion(q)); }
function grapHookMesh() { if (AIM_M.hook) return AIM_M.hook; const g = new THREE.Group(), gr = new THREE.MeshStandardMaterial({ color: 0x3a3f46, metalness: 0.5, roughness: 0.35 }), st = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: 0.6, roughness: 0.25 });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.05, 14), gr); cup.rotation.x = Math.PI / 2; g.add(cup);
  for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2, c = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.09, 6), st); c.position.set(Math.cos(a) * 0.024, Math.sin(a) * 0.024, -0.05); c.rotation.set(-Math.PI / 2 + Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); g.add(c); }   // Kralle
  const sp = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.05, 10), st); sp.rotation.x = -Math.PI / 2; sp.position.z = -0.05; g.add(sp); g.scale.setScalar(1.6); g.visible = false; g.userData.dynamic = true; scene.add(g); AIM_M.hook = g; return g; }
function grapShot(ziel, to, fehler) { const hook = grapHookMesh(), p = grapHand(); hook.position.copy(p); hook.lookAt(ziel); hook.rotateY(Math.PI); hook.visible = true;
  AIM.grap = { phase: "aus", hookPos: p, ziel: ziel.clone(), to, fehler, t: 0 }; shotSound?.(0.15, 0.1); }
function grapRope(a, b) { let m = AIM_M.ropeM; if (!m) { m = AIM_M.ropeM = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.8 })); m.frustumCulled = false; m.userData.dynamic = true; scene.add(m); }   // Seil als duenner Zylinder (eine Linie war aus der Ferne unsichtbar)
  const L = a.distanceTo(b), r = 0.012 + L * 0.0004; m.position.copy(a); m.lookAt(b); m.scale.set(r, r, L); m.visible = true; }
// Zielhilfe des Greifhakens beim Zielen (rechte Maus): Punkte auf der Linie zum Treffer, Ring am Treffer (gelb = Halt in Reichweite), sonst rote Punkte bis 70 m
function grapAim() { if (!ARC.dots) aimArcInit(); const h = aimHit(70), a = grapHand(), d = AIM_ray.ray.direction, b = h ? h.p : AIM_ray.ray.origin.clone().addScaledVector(d, 70), L = a.distanceTo(b), n = Math.min(48, Math.floor(L / 1.5));
  for (let i = 0; i < n; i++) { const p = a.clone().lerp(b, (i + 1) / (n + 1)), k = 0.6 + p.distanceTo(camera.position) / 18; ARC.dots.setMatrixAt(i, ARC.M.makeScale(k, k, k).setPosition(p)); }   // Punkte wachsen mit der Entfernung ARC.dots.count = n; ARC.dots.instanceMatrix.needsUpdate = true; ARC.dots.visible = true;
  ARC.dots.material.color.setHex(h ? 0xffffff : 0xff5a5a); ARC.ring.material.color.setHex(h ? 0xffe08a : 0xff5a5a); ARC.ring.visible = true; ARC.ring.position.copy(b); ARC.ring.lookAt(camera.position); ARC.ring.scale.setScalar(Math.max(1, L / 16)); }
// Flugbahn beim Zielen mit der Rauchbombe (Nicolas 2026-11-16): gleiche Rechnung wie der Wurf (Start, 17 m/s + 3,5 m/s nach oben, Fall 9,8, shotSeg),
// Punkte alle 0,09 s bis zum Aufprall (hoechstens 4 s), Ring am Aufprallpunkt. Nur waehrend rechts gehalten wird.
const ARC = { dots: null, ring: null, M: new THREE.Matrix4(), p: new THREE.Vector3(), v: new THREE.Vector3(), b: new THREE.Vector3() };
function aimArcInit() {
  ARC.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }), 48);
  ARC.ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.48, 32), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
  ARC.ring.rotation.x = -Math.PI / 2; for (const o of [ARC.dots, ARC.ring]) { o.frustumCulled = false; o.userData.dynamic = true; o.renderOrder = 5; scene.add(o); } }
function aimArc() {
  if (AIM.on && onFoot() && weaponHeld() === "greifhaken" && !AIM.grap) return grapAim();
  const show = AIM.on && onFoot() && (weaponHeld() === "rauchbombe" || weaponHeld() === "granate") && !AIM.grap;
  if (!show) { if (ARC.dots) ARC.dots.visible = ARC.ring.visible = false; return; }
  if (!ARC.dots) aimArcInit();   // zuerst anlegen (Nicolas 2026-11-18: "Rechtsklick mit Rauchbombe stuerzt das Spiel ab" – die Farben wurden vor dem ersten Anlegen gesetzt)
  ARC.dots.material.color.setHex(0xffffff); ARC.ring.material.color.setHex(0xffe08a); ARC.ring.rotation.set(-Math.PI / 2, 0, 0); ARC.ring.scale.setScalar(1);
  AIM_ray.setFromCamera({ x: 0, y: 0 }, camera); const d = AIM_ray.ray.direction, p = ARC.p.copy(camera.position).addScaledVector(d, 0.5), v = ARC.v.copy(d).multiplyScalar(17), b = ARC.b; p.y -= 0.15; v.y += 3.5;
  const dt = 0.03; let n = 0, hit = null;
  for (let i = 0; i < 134; i++) { v.y -= 9.8 * dt; b.copy(p).addScaledVector(v, dt); const h = shotSeg(p, b, null, 0.3); if (h) { hit = h.p; break; } p.copy(b);
    if (i % 3 === 2 && n < 48) ARC.dots.setMatrixAt(n++, ARC.M.makeTranslation(p.x, p.y, p.z)); }
  ARC.dots.count = n; ARC.dots.instanceMatrix.needsUpdate = true; ARC.dots.visible = true;
  ARC.ring.visible = !!hit; if (hit) ARC.ring.position.set(hit.x, hit.y + 0.05, hit.z); }
// je Bild aus schleife.js
function weaponsStep(dt) {
  AIM.cd = Math.max(0, AIM.cd - dt);
  const can = onFoot() && !!weaponHeld(); if (!can && AIM.on) AIM.on = false;
  // ohne Zielen sofort normale Sicht und Empfindlichkeit, Zielfernrohr-Zoom zurueck (Nicolas 2026-11-19: "nach dem Zoomen oder beim Scrollen auf einen anderen Slot direkt Sensitivitaet auf normal")
  if (!AIM.on && AIM.z !== 1) { AIM.z = 1; if (onFoot()) { camera.fov = 70; camera.updateProjectionMatrix(); } } if (!AIM.on && typeof GUN_SZ !== "undefined") GUN_SZ.k = 1;
  const zt = AIM.on ? (typeof gunZoom === "function" ? gunZoom() : 1.8) : 1; if (Math.abs(AIM.z - zt) > 0.001 || (AIM.on && camera.fov !== 70 / AIM.z)) { AIM.z += (zt - AIM.z) * Math.min(1, dt * 12); if (Math.abs(AIM.z - zt) < 0.002) AIM.z = zt; if (onFoot()) { camera.fov = 70 / AIM.z; camera.updateProjectionMatrix(); } }
  document.body.classList.toggle("aiming", AIM.on); document.body.classList.toggle("armed", can);
  aimArc(); if (typeof gunStep === "function") gunStep(dt);
  // Wurfgeschosse
  for (let i = AIM.proj.length - 1; i >= 0; i--) { const P = AIM.proj[i]; P.t += dt;
    if (P.id === "batarang") { batarangStep(P, dt, i); continue; }
    if (P.id === "granate") { if (granateStep(P, dt)) AIM.proj.splice(i, 1); continue; }
    if (P.stuck) { if ((P.stuck += dt) > 6) { scene.remove(P.m); AIM.proj.splice(i, 1); } continue; }
    P.v.y -= (P.id === "batarang" ? 2.5 : 9.8) * dt; const a = P.m.position.clone(), b = a.clone().addScaledVector(P.v, dt), h = shotSeg(a, b, null, 0.3);
    if (P.id === "batarang") P.m.rotation.y += dt * 30;
    if (h || P.t > 4) { P.m.position.copy(h ? h.p : b);
      if (P.id === "rauchbombe") { aimSmoke(P.m.position); scene.remove(P.m); AIM.proj.splice(i, 1); continue; }
      P.stuck = 0.01; if (h && h.hit && h.hit.veh) toast("Batarang trifft " + (h.hit.veh.label || "das Fahrzeug")); continue; }
    P.m.position.copy(b); }
  // Rauch
  for (let i = AIM.smoke.length - 1; i >= 0; i--) { const S = AIM.smoke[i]; S.t += dt; const k = S.t / 12;
    for (const s of S.s) { s.position.addScaledVector(s.userData.v, dt); s.userData.v.multiplyScalar(1 - dt * 0.6); const sc = 1.5 + 5 * Math.min(1, S.t / 3) * s.userData.r; s.scale.set(sc, sc, 1); s.material.opacity = Math.max(0, 0.75 * (1 - k)); }
    if (k >= 1) { for (const s of S.s) { scene.remove(s); s.material.dispose(); } AIM.smoke.splice(i, 1); } }
  // Greifhaken: Spieler fliegt am Seil zum Ziel (leichter Bogen)
  const G = AIM.grap; if (G) { const hook = AIM_M.hook, hand = grapHand();
    if (G.phase === "aus") { const step = 90 * dt, rest = G.hookPos.distanceTo(G.ziel); G.hookPos.addScaledVector(G.ziel.clone().sub(G.hookPos).normalize(), Math.min(step, rest));
      if (rest <= step) { if (G.to && onFoot()) { G.phase = "zug"; G.from = player.pos.clone(); G.t = 0; G.dur = Math.max(0.35, G.from.distanceTo(G.to) / 32); } else { G.phase = "ein"; if (G.fehler) toast(G.fehler); } } }
    else if (G.phase === "zug") { G.t += dt; const u = Math.min(1, G.t / G.dur), e = u * u * (3 - 2 * u);
      player.pos.lerpVectors(G.from, G.to, e); player.pos.y += Math.sin(u * Math.PI) * Math.min(3, G.from.distanceTo(G.to) * 0.08); player.vy = 0; player.onGround = false;
      camera.position.set(player.pos.x, player.pos.y + EYE, player.pos.z); if (u >= 1 || !onFoot()) G.phase = "ein"; }
    else { const h2 = grapHand(), step = 60 * dt, rest = G.hookPos.distanceTo(h2); G.hookPos.addScaledVector(h2.clone().sub(G.hookPos).normalize(), Math.min(step, rest)); if (rest <= step + 0.05) { AIM.grap = null; AIM_M.rope.visible = false; hook.visible = false; if (AIM_M.ropeM) AIM_M.ropeM.visible = false; } }
    if (AIM.grap) { hook.position.copy(G.hookPos); grapRope(G.phase === "zug" ? new THREE.Vector3(player.pos.x, player.pos.y + 1.2, player.pos.z) : grapHand(), G.hookPos); } }
}
// Batarang-Flug: hinaus, Rueckkehr (zielt auf die Hand, wird schneller), Fang = wieder im Inventar. Trifft er etwas, faellt er zu Boden
// und bleibt liegen, bis man darueber laeuft (1,6 m, aufheben). Fliegt er nach 8 s nicht heim (weit weg/verloren), faellt er herunter.
const BAT_HAND = new THREE.Vector3();
// Abprallen (Nicolas 2026-11-17: "beim Treffen eines Gebaeudes, Fahrzeugs oder Baums abprallen"): Flaechennormale durch Proben um den Treffer (frei = Richtung nach aussen),
// Geschwindigkeit spiegeln und auf 45 % daempfen, danach faellt er (Schwerkraft) und bleibt liegen. Fahrzeuge nehmen Schaden wie von einer Pistolenkugel x 2.
const BAT_DIRS = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]].map(a => new THREE.Vector3(...a));
function batBounce(P, h) { const m = P.m, vd = P.v.clone().normalize(), p = h.p.clone().addScaledVector(vd, -0.3); let n = null, best = -2;
  for (const D of BAT_DIRS) { const q = p.clone().addScaledVector(D, 0.45); if (shotAt(q.x, q.y, q.z)) continue; const k = -vd.dot(D); if (k > best) { best = k; n = D; } }
  if (!n) n = vd.clone().negate(); const vn = P.v.dot(n); if (vn < 0) P.v.addScaledVector(n, -2 * vn); P.v.multiplyScalar(0.45); m.position.copy(p).addScaledVector(n, 0.12);
  if (h.hit && h.hit.veh && typeof gunDamage === "function") gunDamage(h.hit.veh, h.p, 20);
  P.fall = true; P.out = false; if (typeof shotSound === "function") shotSound(0.05, 0.05); }
const batTurnLeft = (v, a) => { const c = Math.cos(a), s = Math.sin(a), vx = v.x, vz = v.z; v.x = vx * c + vz * s; v.z = -vx * s + vz * c; };   // von oben gesehen gegen den Uhrzeiger
function batarangStep(P, dt, i) {
  const m = P.m, hand = BAT_HAND.set(player.pos.x, player.pos.y + EYE - 0.35, player.pos.z);
  if (P.lie) { m.rotation.y += 0; if (onFoot() && Math.hypot(m.position.x - player.pos.x, m.position.z - player.pos.z) < 1.6 && Math.abs(m.position.y - player.pos.y) < 2.2) { invAdd("batarang", 1); toast("Batarang aufgehoben"); scene.remove(m); AIM.proj.splice(i, 1); } return; }
  if (P.fall) { P.v.y -= 9.8 * dt; const a = m.position.clone(), b = a.clone().addScaledVector(P.v, dt), h = shotSeg(a, b, null, 0.15);
    if (h && !P.b2 && P.v.length() > 6 && h.hit !== "ground") { P.b2 = true; batBounce(P, h); return; }
    if (h || P.t > 12) { m.position.copy(h ? h.p : b); m.position.y += 0.02; m.rotation.set(0, m.rotation.y, 0); P.lie = true; return; } m.position.copy(b); m.rotation.y += dt * 8; return; }
  m.rotation.y += dt * 32; m.rotation.z = 0.25;                              // dreht flach, leicht gekippt
  if (P.out) { if (P.tgt && m.position.distanceTo(P.tgt) > 0.5) P.v.copy(P.tgt).sub(m.position).normalize().multiplyScalar(30);
    else { batTurnLeft(P.v, dt * 1.65); P.v.y *= Math.exp(-2.5 * dt); }   // Steigen beim Hinausfliegen abklingen lassen (Nicolas 2026-11-18: "in der Haelfte fliegt er viel hoeher"); Linksbogen: rechts hinaus, kreuzt die Mitte bei ca. 22 m (Nicolas 2026-11-16: vorher Rechtskurve)
    if (m.position.distanceTo(P.o) >= P.range - 0.5 || (P.tgt && !P.tgtHit && m.position.distanceTo(P.tgt) < 0.8)) P.out = false; }
  else { const want = hand.clone().sub(m.position), dist = want.length(), sp = Math.min(38, 22 + P.t * 6);
    if (!P.tgt && !P.home) { batTurnLeft(P.v, dt * 6); const vy = P.v.y + ((hand.y - m.position.y) * 2 - P.v.y) * Math.min(1, dt * 4), hs = Math.sqrt(Math.max(0, sp * sp - vy * vy)), hl = Math.hypot(P.v.x, P.v.z) || 1; P.v.x *= hs / hl; P.v.z *= hs / hl; P.v.y = vy; const dv = Math.hypot(P.v.x, P.v.z), dw = Math.hypot(want.x, want.z); if ((P.v.x * want.x + P.v.z * want.z) / (dv * dw || 1) > 0.7 || P.t > 4) P.home = true; }   // weiter links herum, links zurueck; beim Wenden zur Handhoehe steuern, nur waagrecht beschleunigen (vorher wuchs das Steigen mit)
    else P.v.lerp(want.normalize().multiplyScalar(sp), Math.min(1, dt * 5));
    if (dist < 1.1 || (dist < 2.5 && P.t > 0.6)) { invAdd("batarang", 1); scene.remove(m); AIM.proj.splice(i, 1); return; } }
  const a = m.position.clone(), b = a.clone().addScaledVector(P.v, dt), h = shotSeg(a, b, null, 0.25);   // ab dem Abwurf pruefen (vorher erst nach 0,05 s: nah an Wand oder Automat flog er durch, Nicolas 2026-11-17)
  if (h) { batBounce(P, h); return; }
  m.position.copy(b); if (P.t > 8) { P.fall = true; P.v.set(0, 0, 0); }
}
// ---- Handgranate (N6, Nicolas 2026-11-17 Notizen "Granaten als Werkzeug"; gebaut 2026-11-19 "Ja, weiter"): Splittergranate in Oliv mit Rillen, Kopf, Buegel und Sicherungsring.
// Wurf wie die Rauchbombe (Bogen, Zielhilfe), prallt ab (Normale grob: Boden = senkrecht, sonst waagrecht gespiegelt), rollt aus, nach 2,5 s Explosion: Blitz/Feuerball (fxBoom im Spiel,
// sonst eigener Blitz), Rauch, Knall; Fahrzeuge bis 7 m vehHit (Spiel), Bankautomat in der Naehe atmShot (Schaden 160).
function buildGranate() { const g = new THREE.Group(), oliv = new THREE.MeshStandardMaterial({ color: 0x4b5a3a, roughness: 0.75, metalness: 0.15, flatShading: true }), metall = new THREE.MeshStandardMaterial({ color: 0x8a9096, metalness: 0.6, roughness: 0.35 }), gold = new THREE.MeshStandardMaterial({ color: 0xc9a640, metalness: 0.7, roughness: 0.3 });
  const k = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), oliv); k.scale.set(1, 1.18, 1); g.add(k);
  for (const y of [-0.012, 0.012]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.0322, 0.0025, 4, 16), new THREE.MeshStandardMaterial({ color: 0x2f3826 })); r.rotation.x = Math.PI / 2; r.position.y = y; g.add(r); }
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.022, 10), metall); h.position.y = 0.044; g.add(h);
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.06, 0.012), metall); b.position.set(0.024, 0.026, 0); b.rotation.z = -0.25; g.add(b);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0018, 4, 14), gold); ring.position.set(-0.022, 0.05, 0); ring.rotation.y = Math.PI / 2; g.add(ring);
  for (const o of g.children) o.castShadow = true; g.name = "Handgranate"; return g; }
if (typeof HAND3D !== "undefined") HAND3D.granate = () => { const g = new THREE.Group(), m = buildGranate(); m.scale.setScalar(1.4); m.rotation.set(0.2, 0.5, -0.2); g.add(m); return g; };
function granateStep(P, dt) { P.v.y -= 9.8 * dt; const a = P.m.position.clone(), b = a.clone().addScaledVector(P.v, dt), h = shotSeg(a, b, null, 0.2);
  if (h) { const steil = P.v.y < 0 && Math.abs(P.v.y) > Math.hypot(P.v.x, P.v.z) * 0.5; if (steil) { P.v.y = -P.v.y * 0.3; P.v.x *= 0.6; P.v.z *= 0.6; } else { P.v.x *= -0.35; P.v.z *= -0.35; } P.m.position.copy(a); if (P.v.length() < 0.6) P.v.set(0, 0, 0); }
  else P.m.position.copy(b);
  P.m.rotation.x += dt * P.v.length() * 3;
  if (P.t < 2.5) return false;
  const p = P.m.position.clone(); scene.remove(P.m);
  if (typeof fxBoom === "function") fxBoom(p.clone(), false); else { const f = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false })); f.position.copy(p); f.userData.dynamic = true; scene.add(f);
    let t = 0; const iv = setInterval(() => { t += 0.03; f.scale.setScalar(1 + t * 10); f.material.opacity = Math.max(0, 1 - t * 3); if (t > 0.35) { clearInterval(iv); scene.remove(f); f.material.dispose(); } }, 30); }
  aimSmoke(p); if (typeof shotSound === "function") shotSound(0.7, 0.7);
  if (typeof VEH !== "undefined" && typeof vehHit === "function") for (const v of VEH) if (!v.dead && v.g && v.g.visible && Math.hypot(v.x - p.x, v.z - p.z) < 7) vehHit(v, p.clone());
  if (typeof atmShot === "function") for (const q of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) atmShot(new THREE.Vector3(p.x + q[0], p.y + 0.8, p.z + q[1]), 160);
  if (typeof zerstBoom === "function") zerstBoom(p);   // Jeton-/Spielautomaten, Tresore (gotham-parkautos.js)
  const pl = typeof player !== "undefined" ? player.pos : typeof PERSON !== "undefined" ? PERSON.pos : null; if (pl && pl.distanceTo(p) < 5 && typeof toast === "function") toast("Zu nah an der Explosion!");
  return true; }
function aimSmoke(p) { const S = { t: 0, s: [] }; for (let k = 0; k < 26; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: AIM_M.smokeT, transparent: true, depthWrite: false, opacity: 0.75 }));
    s.position.copy(p); s.position.y += 0.4; const a = Math.random() * 6.28, r = Math.random(); s.userData.v = new THREE.Vector3(Math.cos(a) * 3 * r, 0.6 + Math.random() * 1.6, Math.sin(a) * 3 * r); s.userData.r = 0.5 + r; s.userData.dynamic = true; scene.add(s); S.s.push(s); }
  AIM.smoke.push(S); shotSound?.(0.25, 0.4); }
// Maus: rechts halten = zielen, links (gefangen) = benutzen. Laeuft vor dem Rechtsklick in tore.js (dort wird bei Waffe abgebrochen).
renderer.domElement.addEventListener("mousedown", e => { if (touch || !onFoot() || !weaponHeld()) return;
  if (e.button === 2) { e.preventDefault(); AIM.on = true; } else if (e.button === 0 && dragging) weaponUse(); });
// Bat-Knopf (Nicolas 2026-11-17: "ein Item, vielleicht ein Bat-Knopf, mit dem man das Batsignal an- und ausschalten kann"): in der Hand Linksklick schaltet GCPD.on
function batKnopf() { batKnopfDruck(); if (typeof GCPD === "undefined") return toast("Kein Batsignal in Reichweite"); GCPD.on = !GCPD.on; toast(GCPD.on ? "Batsignal an (leuchtet nachts über Gotham)" : "Batsignal aus"); if (typeof invRender === "function") invRender(); }
renderer.domElement.addEventListener("mousedown", e => { if (e.button === 0 && dragging && onFoot() && typeof invHeld === "function" && invHeld() === "batknopf") batKnopf(); });
document.getElementById("btn-use")?.addEventListener("click", () => { if (typeof invHeld === "function" && invHeld() === "batknopf" && onFoot()) batKnopf(); });
// Rauchbombe in 3D (Nicolas 2026-11-18: "Rauchbomben sollen in der Hand auch 3D sein"; dann "die sehen nicht gleich aus"): ein Modell fuer Hand und Waffenwand wie an der Wand –
// dunkle Kugel (r 4,5 cm) mit breitem gelbem Band, Zuenderkappe, Buegel und Sicherungsring (Metall)
function buildRauchbombe() { const g = new THREE.Group(), metall = new THREE.MeshStandardMaterial({ color: 0x8a8f96, metalness: 0.8, roughness: 0.3 });
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 14), AIM_M.bombM)); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0455, 0.0455, 0.01, 20), new THREE.MeshStandardMaterial({ color: 0xd9c23a, roughness: 0.6 })); g.add(band);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.014, 0.025, 14), metall); c.position.y = 0.05; g.add(c);
  const lv = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.05, 0.003), metall); lv.position.set(0.015, 0.04, -0.01); lv.rotation.z = -0.35; g.add(lv);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.002, 6, 16), metall); ring.position.set(-0.0175, 0.06, -0.01); g.add(ring); return g; }
if (typeof HAND3D !== "undefined") HAND3D.rauchbombe = () => { const g = new THREE.Group(), b = buildRauchbombe(); b.rotation.set(0.25, 0.6, -0.15); b.position.y = -0.01; g.add(b); return g; };
// Bat-Knopf in 3D (Nicolas 2026-11-18, N16: "eher wie ein Funkgeraet oder eine Fernbedienung mit einem Knopf"): schwarzes Gehaeuse mit Griffrillen, kurze Antenne,
// grosser gelber Knopf mit Fledermaus (BAT_SIGNAL_PTS), rote LED (leuchtet, solange das Signal an ist). Front +z (zum Spieler). Der Knopf geht beim Druecken kurz hinein.
function buildBatKnopf() { const g = new THREE.Group(), schwarz = new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.55, metalness: 0.2 }), gummi = new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.9 }),
    gelb = new THREE.MeshStandardMaterial({ color: 0xf2c21b, roughness: 0.35, emissive: 0x3a2a00 }), led = new THREE.MeshStandardMaterial({ color: 0x441010, emissive: 0x000000 });
  const W = 0.026, H = 0.06, r = 0.012, sh = new THREE.Shape(); sh.moveTo(-W + r, -H); sh.lineTo(W - r, -H); sh.quadraticCurveTo(W, -H, W, -H + r); sh.lineTo(W, H - r); sh.quadraticCurveTo(W, H, W - r, H); sh.lineTo(-W + r, H); sh.quadraticCurveTo(-W, H, -W, H - r); sh.lineTo(-W, -H + r); sh.quadraticCurveTo(-W, -H, -W + r, -H);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 3, curveSegments: 8 }); geo.translate(0, 0, -0.009); g.add(new THREE.Mesh(geo, schwarz));
  for (const sx of [-1, 1]) { const rl = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.05, 0.016), gummi); rl.position.set(sx * (W + 0.002), -0.025, 0); g.add(rl); }   // Griffleisten links und rechts
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.005, 0.045, 10), gummi); ant.position.set(W * 0.55, H + 0.024, 0); g.add(ant); const kp = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 10, 8), gummi); kp.position.set(W * 0.55, H + 0.047, 0); g.add(kp);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0195, 0.0025, 8, 32), new THREE.MeshStandardMaterial({ color: 0x8a8f99, metalness: 0.7, roughness: 0.3 })); ring.position.set(0, 0.012, 0.013); g.add(ring);
  const btn = new THREE.Group(), kn = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.018, 0.008, 32), gelb); kn.rotation.x = Math.PI / 2; btn.add(kn);
  if (typeof BAT_SIGNAL_PTS !== "undefined") { const P = BAT_SIGNAL_PTS, s = 0.0145, bs = new THREE.Shape(); P.forEach(([x, y], i) => bs[i ? "lineTo" : "moveTo"](x * s, -y * s)); for (let i = P.length - 2; i >= 0; i--) bs.lineTo(-P[i][0] * s, -P[i][1] * s);
    const bat = new THREE.Mesh(new THREE.ShapeGeometry(bs), new THREE.MeshBasicMaterial({ color: 0x111111 })); bat.position.z = 0.0042; btn.add(bat); }
  btn.position.set(0, 0.012, 0.014); g.add(btn);
  const l = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 10, 8), led); l.position.set(-W * 0.55, H - 0.012, 0.0125); g.add(l);
  const txt = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.006), new THREE.MeshBasicMaterial({ color: 0x5a5e66 })); txt.position.set(0, -0.03, 0.0125); g.add(txt);   // Typenschild
  g.userData.btn = btn; g.userData.led = led; return g; }
function batKnopfDruck() { const H = typeof HAND3D_S !== "undefined" ? HAND3D_S : null; if (!H || !H.g || H.id !== "batknopf") return; H.g.traverse(o => { if (o.userData.btn) { o.userData.btn.position.z = 0.0105; setTimeout(() => { o.userData.btn.position.z = 0.014; }, 160); } }); }
if (typeof HAND3D !== "undefined") HAND3D.batknopf = () => { const g = new THREE.Group(), k = buildBatKnopf(), led = k.userData.led; k.scale.setScalar(1.25); k.rotation.set(-0.25, -0.35, -0.12); g.add(k); g.position.set(0, 0.01, 0);
  const upd = () => { const on = typeof GCPD !== "undefined" && GCPD.on; led.emissive.setHex(on ? 0xff2020 : 0x000000); }; upd(); k.children[0].onBeforeRender = upd; return g; };   // LED folgt dem Signal

addEventListener("mouseup", e => { if (e.button === 2) AIM.on = false; });
document.getElementById("btn-aim")?.addEventListener("click", e => { e.currentTarget.blur(); AIM.on = !AIM.on && onFoot() && !!weaponHeld(); });
document.getElementById("btn-use")?.addEventListener("click", e => { e.currentTarget.blur(); weaponUse(); });
// Samt-Etui mit drei Batarangs (Nicolas 2026-11-17, Filmbild: "eine Samtschachtel, wie bei dem Bild drei Stueck rein"): schwarzes Etui mit Schaumstoff-Einlage,
// Deckel hinten offen, drei Batarangs in Reihen, halb in die Einlage gesenkt. Boden bei y 0, Front nach -z. Fuer die Werkstatt (Laptop-Tisch).
function buildBatarangEtui() {
  const g = new THREE.Group(), velvet = new THREE.MeshStandardMaterial({ color: 0x0b0b0e, roughness: 1 }), foam = new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.95 }), rim = new THREE.MeshStandardMaterial({ color: 0x1c1c22, roughness: 0.6, metalness: 0.2 });
  const W = 0.42, D = 0.34, H = 0.055, box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  box(W, H, D, velvet, 0, H / 2, 0); box(W + 0.006, 0.006, D + 0.006, rim, 0, H, 0); box(W - 0.02, 0.004, D - 0.02, foam, 0, H + 0.002, 0);
  const lid = new THREE.Group(); lid.position.set(0, H, D / 2); lid.rotation.x = 1.75; g.add(lid);   // Deckel hinten, aufgeklappt
  { const l = new THREE.Mesh(new THREE.BoxGeometry(W, 0.03, D), velvet); l.position.set(0, 0.015, -D / 2); lid.add(l); const p = new THREE.Mesh(new THREE.BoxGeometry(W - 0.03, 0.006, D - 0.03), foam); p.position.set(0, -0.002, -D / 2); lid.add(p); }
  AIM_M.bat.computeBoundingBox(); const bc = (AIM_M.bat.boundingBox.min.z + AIM_M.bat.boundingBox.max.z) / 2 * 1.05;   // Mitte der Form (Drehpunkt liegt am Kopf), damit die Batarangs im Etui zentriert liegen
  for (let k = 0; k < 3; k++) { const b = batNetz(); b.scale.setScalar(1.05); b.position.set(0, H + 0.002, -0.1 + k * 0.1 + bc); b.rotation.y = Math.PI; b.castShadow = true; g.add(b);   // Spitze nach vorne zum Betrachter, Ohren zum Deckel (Nicolas 2026-11-17: "sie sollen zu mir zeigen")
    const cut = new THREE.Mesh(AIM_M.bat, new THREE.MeshBasicMaterial({ color: 0x030304 })); cut.scale.set(1.12, 0.3, 1.25); cut.position.set(0, H + 0.0035, -0.1 + k * 0.1 + bc * 1.25 / 1.05); cut.rotation.y = Math.PI; g.add(cut); }   // Ausschnitt in der Einlage
  g.name = "Batarang-Etui"; return g;
}// Batarang in der Hand als 3D-Modell rechts unten (Nicolas 2026-11-17: "3D soll auch in der Hand gezeigt werden, rechts"), eigene Szene wie Jetons und Schusswaffen
function batHandRender() {
  const id = typeof invHeld === "function" ? invHeld() : null, foot = typeof onFoot === "function" ? onFoot() : true;
  if (id !== "batarang" || !foot || (typeof dpAn === "function" && dpAn()) || (typeof invIsOpen === "function" && invIsOpen()) || (AIM.cd > 0.05)) return;
  let H = AIM.hand; if (!H) { const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x404040, 1.3)); const sun = new THREE.DirectionalLight(0xffffff, 2); sun.position.set(1, 2, 1.5); sc.add(sun);
    const g = new THREE.Group(), m = batNetz(); m.rotation.set(1.2, 0, -0.35); g.add(m); const pl = new THREE.PointLight(0xffffff, 3, 0, 0); pl.position.set(-0.15, 0.25, 0.35); g.add(pl); sc.add(g); H = AIM.hand = { sc, g }; }   // schraeg in der Hand, Flaeche zum Betrachter; Licht faehrt mit der Kamera (sonst je nach Blickrichtung dunkel)
  H.g.position.copy(camera.position); H.g.quaternion.copy(camera.quaternion); H.g.scale.setScalar(1.05); { const zz = 0.45, th = Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV()) / 2); H.g.translateX(0.64 * th * camera.aspect * zz); H.g.translateY(-0.3 * th * zz); H.g.translateZ(-zz); }   // ganz rechts nach Bildschirmanteil wie das 2D-Handbild (Nicolas 2026-11-17: "Jetons und Batarang sollen auch ganz rechts sein")
  const ac = renderer.autoClear; renderer.autoClear = false; renderer.clearDepth(); renderer.render(H.sc, camera); renderer.autoClear = ac;
}
// Greifhaken als 3D-Modell (Nicolas 2026-11-18, N44: "in 3D soll sie auch noch gemacht werden"): schwarze Seilpistole, Lauf nach -z wie die Schusswaffen,
// vorne der Abschussbecher mit drei eingeklappten Krallen, seitlich die Seiltrommel, gelber Ring, schraeger Griff mit Abzugsbuegel. Laenge ca. 0,32 m.
function buildGreifhaken() {
  const g = new THREE.Group(), sw = new THREE.MeshStandardMaterial({ color: 0x17191d, metalness: 0.4, roughness: 0.45 }), gr = new THREE.MeshStandardMaterial({ color: 0x3a3f46, metalness: 0.6, roughness: 0.35 }),
    st = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: 0.9, roughness: 0.25 }), ge = new THREE.MeshStandardMaterial({ color: 0xe8b81c, metalness: 0.3, roughness: 0.4 }), seil = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.9 });
  const box = (m, w, h, l, x, y, z, rx = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); return o; };
  const cyl = (m, r, l, x, y, z, r2 = r, seg = 18) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, l, seg), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); g.add(o); return o; };
  box(sw, 0.05, 0.06, 0.2, 0, 0.09, -0.05); box(gr, 0.052, 0.012, 0.18, 0, 0.124, -0.05);           // Gehaeuse, Deckel
  cyl(sw, 0.028, 0.12, 0, 0.09, -0.2); cyl(ge, 0.03, 0.012, 0, 0.09, -0.15);                        // Abschussrohr, gelber Ring
  cyl(gr, 0.032, 0.03, 0, 0.09, -0.27, 0.028);                                                      // Becher
  for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2, c = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.07, 6), st); c.position.set(Math.cos(a) * 0.018, 0.09 + Math.sin(a) * 0.018, -0.3); c.rotation.set(-Math.PI / 2 + Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); g.add(c); }   // Krallen
  const spitze = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.04, 10), st); spitze.rotation.x = -Math.PI / 2; spitze.position.set(0, 0.09, -0.31); g.add(spitze);
  { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 20), seil); t.rotation.z = Math.PI / 2; t.position.set(0.04, 0.08, -0.02); g.add(t); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.006, 20), gr); r.rotation.z = Math.PI / 2; r.position.set(0.057, 0.08, -0.02); g.add(r); }   // Seiltrommel rechts
  box(sw, 0.034, 0.11, 0.045, 0, 0.02, 0.03, -0.3); for (let k = 0; k < 4; k++) box(gr, 0.036, 0.005, 0.03, 0, -0.01 + k * 0.022, 0.035 - k * 0.006, -0.3);   // Griff mit Rillen
  const gd = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0035, 6, 14, Math.PI), gr); gd.rotation.set(0, Math.PI / 2, Math.PI); gd.position.set(0, 0.06, -0.025); g.add(gd); box(gr, 0.005, 0.02, 0.005, 0, 0.055, -0.02, 0.3);   // Abzugsbuegel, Abzug
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.name = "Greifhaken"; return g;
}