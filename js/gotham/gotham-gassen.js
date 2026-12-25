// Batverse – Gotham: Seitengassen der Narrows ausstatten (G5, Nicolas 2026-11-16 "mach weiter naechster Schritt"; PLAN-GOTHAM G5:
// "Muellcontainer, Saecke, Waescheleinen, Feuertreppen, Pfuetzen, Dampf aus Gullys"). Klassisches Skript nach gotham-gebaeude.js.
// Gassen = Strassen bis 6,5 m Breite (GSTR.roads, nur Narrows). Alles nur Optik (keine Kollision), fester Zufall je Gasse.
// Feuertreppen kommen von den Mietshaeusern (G3). Netze je Material ueber gsplit (768-m-Zellen, normale Ausblendung), Dampf als ein Punktwolken-Objekt.
"use strict";
const GGAS = { done: false, vents: [], steam: null, n: 0 };
// naechste Hauswand (Fuellbauten) ab (x, z) in Richtung (nx, nz), hoechstens max m weit: { t, b, i, u } (Hausseite i, u = Anteil ab deren Anfang) oder null
function ggasWand(x, z, nx, nz, max) {
  const ci = Math.floor(x / GGEB.CC), ck = Math.floor(z / GGEB.CC); let best = null;
  for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (const b of GGEB.cells.get(ggebCKey(ci + p, ck + q)) || []) {
    const lim = max + b.F.L1 + b.F.L2; if (Math.abs(b.cx - x) > lim || Math.abs(b.cz - z) > lim) continue;
    for (let i = 0; i < 4; i++) { const A = b.poly[i], B = b.poly[(i + 1) % 4], ex = B[0] - A[0], ez = B[1] - A[1], D = nx * ez - nz * ex; if (Math.abs(D) < 1e-9) continue;
      const t = ((A[0] - x) * ez - (A[1] - z) * ex) / D, u = ((A[0] - x) * nz - (A[1] - z) * nx) / D; if (t > 0 && t < (best ? best.t : max) && u >= 0 && u <= 1) best = { t, b, i, u }; } }
  return best;
}
// Haken fuer die Waescheleine: naechster Mauerpfeiler zwischen zwei Fensterachsen (alle 3 m ab der Hausecke, gebaeude-vorlagen.js), null an zu kurzen Seiten
function ggasPfeiler(w) { const A = w.b.poly[w.i], B = w.b.poly[(w.i + 1) % 4], len = Math.hypot(B[0] - A[0], B[1] - A[1]), nMax = Math.floor((len - 0.4) / 3); if (nMax < 1) return null;
  const q = Math.max(1, Math.min(nMax, Math.round(w.u * len / 3))) * 3 / len; return [A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q]; }
function* ggasGen() {
  while (!GSTR.done || !GGEB.done) yield "wait";
  const mats = gbvInit(), out = new Map(), Y = GOT.STR, alleys = GSTR.roads.filter(r => r.w <= 6.5 && r.pts && r.pts.length > 1);
  const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  const puddle = new THREE.MeshStandardMaterial({ color: 0x15191d, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.5, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const M = { ...mats, waesche: cloth, pfuetze: puddle };
  let ai = 0;
  for (const r of alleys) {
    const rnd = gbvRand(++ai * 977 + 13), P = r.pts, off = r.w / 2 + r.walk;
    // Abschnitte entlang der Gasse (alle 4 m ein Punkt mit Richtung)
    const S = []; for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az); if (!L) continue; const ux = (bx - ax) / L, uz = (bz - az) / L; for (let s = 0; s < L; s += 4) S.push([ax + ux * s, az + uz * s, ux, uz]); }
    const frameAt = (x, z, ux, uz) => gbvFrame({ P0: [x, z], e1: [ux, uz], e2: [-uz, ux], L1: 1, L2: 1 });   // lokal s laengs, t quer (+ = links)
    // Waescheleine von Haus zu Haus ueber die Gasse (6,7-9,9 m hoch) mit Waeschestuecken. Review 2026-12-24: vorher fest 9,6 m lang, alle Enden hingen frei vor den Haeusern; jetzt nur,
    // wo beidseits ein Haus mit mindestens zwei Geschossen steht, an Haken auf den Mauerpfeilern, unter oder ueber dem Treppenlauf der Feuertreppen (7,7-8,2 m)
    let lA = null, lB = null;                                                 // Haken der letzten Leine
    const leine = (x, z, ux, uz) => { const wa = ggasWand(x, z, -uz, ux, 10.5), wb = wa && ggasWand(x, z, uz, -ux, 10.5), A = wb && ggasPfeiler(wa), B = A && ggasPfeiler(wb), Hm = B ? Math.min(wa.b.H, wb.b.H) : 0; if (Hm < 9) return;
      const D = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / D, dz = (B[1] - A[1]) / D; if (Math.abs(dx * uz - dz * ux) < 0.94) return;   // zu schraeg
      if (lA && Math.hypot(A[0] - lA[0], A[1] - lA[1]) < 1 && Math.hypot(B[0] - lB[0], B[1] - lB[1]) < 1) return; lA = A; lB = B;                            // gleiche Haken wie die letzte
      const h = Y + (rnd() < 0.5 ? 6.7 + rnd() * 0.9 : 8.35 + rnd() * Math.min(1.55, Hm - 8.85)), f = frameAt(A[0], A[1], dz, -dx);                     // lokal t von Haken zu Haken
      for (let t = 0.6; t < D - 0.5; t++) { const p = f.W(0, t, h); if (bautAt(p[0], h, p[2])) return; }                                                   // ein Haus dazwischen
      gbvBox(out, "eisen", f, 0, D / 2, 0.03, D + 0.06, h, h + 0.03); for (const tt of [0.05, D - 0.05]) gbvBox(out, "eisen", f, 0, tt, 0.12, 0.14, h - 0.09, h + 0.12);
      const o = gbvBucket(out, "waesche"); for (let tt = 1.7; tt < D - 2.6; tt += 0.9 + rnd() * 0.8) { if (rnd() < 0.25) continue; const w = 0.5 + rnd() * 0.5, hh = 0.5 + rnd() * 0.6, col = [[0.85, 0.85, 0.82], [0.7, 0.2, 0.2], [0.25, 0.35, 0.6], [0.8, 0.7, 0.3], [0.4, 0.55, 0.4]][Math.floor(rnd() * 5)];
        gbvQuad(o, f.W(-0.01, tt, h), f.W(-0.01, tt + w, h), f.W(-0.01, tt + w, h - hh), f.W(-0.01, tt, h - hh), f.dirW(-1, 0), [[0, 0], [1, 0], [1, 1], [0, 1]], col); } };
    for (let k = 2; k < S.length - 2; k++) { const [x, z, ux, uz] = S[k], f = frameAt(x, z, ux, uz), v = rnd();
      // Muell nur ganz auf dem Gehsteig (Review 2026-12-24: an Einmuendungen lagen 406 Teile auf der Fahrbahn der anderen Strasse, 5 in Haeusern)
      const platz = (s, t, hs, ht) => [[0, 0], [-hs, -ht], [hs, -ht], [hs, ht], [-hs, ht]].every(([a, b]) => { const p = f.W(s + a, t + b, Y); return GSTR.walkAt(p[0], p[2]) && !bautAt(p[0], Y + 1, p[2]); });
      for (const side of [-1, 1]) { if (rnd() > 0.38) continue; const t = side * (off - 0.7), q = rnd(), frei = platz(0, t - side * 0.125, 1.5, 0.78);   // ganzer Haufen frei: keine Einzelpruefung
        if (q < 0.3) { const col = rnd() < 0.5 ? [0.16, 0.36, 0.22] : [0.15, 0.25, 0.45]; if (!frei && !platz(0, t, 1, 0.65)) continue;   // Muellcontainer mit Deckel
          gbvBox(out, "farbe", f, 0, t, 1.9, 1.1, Y, Y + 1.15, col); gbvBox(out, "farbe", f, 0, t + side * -0.05, 2.0, 1.25, Y + 1.15, Y + 1.25, col.map(c => c * 0.7)); }
        else if (q < 0.7) { for (let b = 0, n = 2 + Math.floor(rnd() * 4); b < n; b++) { const ss = (rnd() - 0.5) * 2.2, tt = t - side * rnd() * 0.6, s = 0.35 + rnd() * 0.25, c = 0.05 + rnd() * 0.08;   // Muellsaecke
            if (frei || platz(ss, tt, s * 0.65, s / 2)) gbvBox(out, "farbe", f, ss, tt, s * 1.3, s, Y, Y + s * 1.1, [c, c, c + 0.02]); } }
        else { for (let b = 0, n = 1 + Math.floor(rnd() * 3); b < n; b++) { const s = 0.4 + rnd() * 0.4, c = 0.45 + rnd() * 0.15, ss = (rnd() - 0.5) * 2, tt = t - side * rnd() * 0.5; if (frei || platz(ss, tt, s / 2, s / 2)) gbvBox(out, "farbe", f, ss, tt, s, s, Y + b * 0.05, Y + s + b * 0.05, [c, c * 0.75, c * 0.45]); } }   // Kartons
      }
      // Pfuetze auf der Fahrbahn
      if (v < 0.22) { const o = gbvBucket(out, "pfuetze"), rr = 0.5 + rnd() * 1.0, t0 = (rnd() - 0.5) * (r.w - 2 * rr), n = 10, c = f.W(0, t0, Y + 0.075);
        for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, w0 = rr * (0.75 + 0.25 * Math.sin(a0 * 3 + ai)), w1 = rr * (0.75 + 0.25 * Math.sin(a1 * 3 + ai));
          gbvTri(o, c, f.W(Math.cos(a0) * w0 * 1.4, t0 + Math.sin(a0) * w0, Y + 0.075), f.W(Math.cos(a1) * w1 * 1.4, t0 + Math.sin(a1) * w1, Y + 0.075), [0, 1, 0], [0.5, 0.5], [0, 0], [1, 0]); } }
      if (rnd() < 0.8) leine(x, z, ux, uz);
      // Gully mit Dampf (Deckel + Punktwolke)
      if (k % 9 === 4) { const t0 = (rnd() - 0.5) * 1.2; gbvCyl(out, "eisen", f, 0, t0, 0.35, Y + 0.02, Y + 0.08, 10); const [vx, , vz] = f.W(0, t0, Y); GGAS.vents.push([vx, vz]); }
    }
    GGAS.n++; yield;
  }
  for (const [key, o] of out) { if (!o.p.length) continue; const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(o.uv, 2));
    if (o.c.length) g.setAttribute("color", new THREE.Float32BufferAttribute(o.c, 3));
    gsplit(g, M[key], "Gotham-Gassen " + key, { cast: false }); yield; }
  // Dampf: je Gully 8 Punkte, steigen 0-4 m und blassen aus (Groesse waechst), eine Punktwolke fuer alle
  const NV = GGAS.vents.length, PP = 8, pos = new Float32Array(NV * PP * 3);
  const tex = canvasTex(64, 64, (c, w, h) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, "rgba(255,255,255,0.9)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 2.6, map: tex, transparent: true, opacity: 0.32, depthWrite: false, color: 0xd8dde2, sizeAttenuation: true }));
  pts.name = "Gotham-Gassen Dampf"; pts.frustumCulled = false; pts.userData.keep = true; pts.userData.noLift = true; scene.add(pts); GGAS.steam = pts;
}
TILES.tasks.push({ gen: null, plan() {}, step() { if (GGAS.done || TILES.startup || TILES.loading()) return false;
  if (!this.gen) this.gen = ggasGen(); const t0 = performance.now();
  while (performance.now() - t0 < 3) { const r = this.gen.next(); if (r.done) { GGAS.done = true; this.gen = null; return false; } if (r.value === "wait") return false; }
  return false; } });
function ggasBuild() { for (const _ of ggasGen()); GGAS.done = true; }   // Tests
// je Bild (schleife.js): Dampf steigen lassen, nur wenn ein Gully naeher als 300 m an der Kamera ist
function ggasStep() {
  const S = GGAS.steam; if (!S) return; const p = camera.position, V = GGAS.vents; let near = false;
  for (const [x, z] of V) if (Math.abs(x - p.x) < 300 && Math.abs(z - p.z) < 300) { near = true; break; }
  S.visible = near; if (!near) return;
  const a = S.geometry.attributes.position.array, t = performance.now() / 1000, Y = GOT.STR, PP = 8;
  for (let i = 0; i < V.length; i++) for (let j = 0; j < PP; j++) { const q = (i * PP + j) * 3, ph = (t * 0.35 + j / PP + i * 0.37) % 1;
    a[q] = V[i][0] + Math.sin(ph * 5 + j) * 0.5 * ph; a[q + 1] = Y + 0.2 + ph * 4; a[q + 2] = V[i][1] + Math.cos(ph * 4 + j) * 0.5 * ph; }
  S.geometry.attributes.position.needsUpdate = true;
}
