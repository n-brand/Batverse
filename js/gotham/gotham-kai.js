// Batverse – Gotham: Kaimauern rund um die Insel (Plan G1, Schritt G1d, Nicolas 2026-11-12)
// Teil der Seite sachen/batverse/ (klassisches Skript, Reihenfolge in index.html; gemeinsame Namen ueber den globalen Bereich)
// Nach gotham-raster.js. Braucht GOT (Uferlinie edgePts/edgeIn, edgeSD), canvasTex, M, circles.
"use strict";

// Profil quer zur Uferlinie (d = Meter nach innen, y = Welt-y): Mauerfuss unter dem Kies (-34,6), senkrechte Wand bis zur Bruestung (1,1 m ueber
// der Strasse, 0,5 m dick), dahinter die Kai-Platte auf Strassenhoehe, 12 m breit (deckt den Abbruch des Gelaende-Rasters zu, der 6 m innen liegt).
// Davor der Kiesstreifen knapp ueber dem Wasser (Gelaende, gotham-gelaende.js). Kollision: Kreise innen an der Bruestung (r 0,45, alle 0,8 m,
// Oberkante 1,1 m ueber der Strasse: man kommt weder zu Fuss noch mit dem Auto darueber). Luecken fuer Bruecken (G2) und Kanal-Auslaesse (U1) kommen spaeter.
const KAI = { breite: 12, bruestung: 1.1, dicke: 0.5, fuss: GOT.WY - 0.6 };
{
  const P = GOT.edgePts, N = GOT.edgeIn, n = P.length, S = GOT.STR, H = S + KAI.bruestung;
  const KP = S + 0.012;   // Kai-Platte: 23 mm unter der Deckplatte der zweistoeckigen Strassen (S + 0,035; Review 2026-12-24: 5 mm flimmerten)
  const prof = [[0, KAI.fuss], [0, KP], [0, H], [KAI.dicke, H], [KAI.dicke, KP], [KAI.breite, KP], [KAI.breite, S - 1.2]], PAR = [1, 2, 3];   // Profilstuecke der Bruestung
  // Bruecken (G2c): dort hat die Bruestung eine Luecke (Fahrbahn plus Gehwege plus 1 m), auch ohne Kollision
  const BRL = GOTHAM_STADT.bruecken.map(b => { const P = b.pts.map(([x, z]) => GOT.toGame(x, z)); return { a: P[0], b: P[P.length - 1], r: b.w / 2 + 3.5 }; });
  const atBridge = (x, z) => BRL.some(q => { const dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1], L = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - q.a[0]) * dx + (z - q.a[1]) * dz) / L)); return Math.hypot(x - q.a[0] - dx * t, z - q.a[1] - dz * t) < q.r; });
  // Gotham Marina (2026-11-23): Luecke in der Bruestung oben an der Rampe zu den Stegen (gotham-marina.js nimmt denselben Punkt: Kai-Ende A + 14 m, naechster Uferpunkt)
  { const Hm = (GOTHAM.haefen || []).find(h => h.id === "gotham"); if (Hm) { const A = GOT.toGame(...Hm.kai[0]), Bk = GOT.toGame(...Hm.kai[1]), l = Math.hypot(Bk[0] - A[0], Bk[1] - A[1]), p = [A[0] + (Bk[0] - A[0]) / l * 14, A[1] + (Bk[1] - A[1]) / l * 14];
    let q = P[0]; for (const e of P) if (Math.hypot(e[0] - p[0], e[1] - p[1]) < Math.hypot(q[0] - p[0], q[1] - p[1])) q = e; KAI.marinaRampe = q; BRL.push({ a: q, b: [q[0] + 0.01, q[1]], r: 1.7 }); } }   // b leicht versetzt: bei a = b teilte die Pruefung durch 0
  KAI.atBridge = atBridge;
  // Uferkanten fuer das Netz, an den Raendern der Luecken geteilt; gap[i] = Kante i liegt in einer Luecke (Review 2026-12-24: vorher fiel die ganze Kante weg,
  // sobald ein Endpunkt in der Luecke lag: an den 6 Bruecken und der Marina fehlten so zusammen 130 m Bruestung, nur ihre Kollision war da)
  const PQ = [], NQ = [], gap = [];
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], qa = N[i], qb = N[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(l)), T = [0];
    const mix = (u, v, t) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t], at = t => atBridge(...mix(a, b, t));
    for (let j = 0, g0 = at(0); j < k; j++) { const g1 = at((j + 1) / k); if (g1 === g0) continue; let u = j / k, v = (j + 1) / k; while ((v - u) * l > 0.01) { const m = (u + v) / 2; if (at(m) === g0) u = m; else v = m; } T.push((u + v) / 2); g0 = g1; }
    T.forEach((t, j) => { PQ.push(mix(a, b, t)); NQ.push(mix(qa, qb, t)); gap.push(at((t + (T[j + 1] ?? 1)) / 2)); }); }
  const nq = PQ.length;
  // Granit-Quader (Fugen), heller Deckstein; UV in Metern
  const tex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = "#8d8a84"; c.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { const o = r % 2 ? 42 : 0, v = 120 + Math.floor(Math.random() * 40); c.fillStyle = `rgb(${v},${v - 3},${v - 8})`; c.fillRect(((k * 85 + o) % w), r * 64, 83, 62); }
    c.strokeStyle = "#5e5b56"; c.lineWidth = 2; for (let r = 0; r <= 4; r++) { c.beginPath(); c.moveTo(0, r * 64); c.lineTo(w, r * 64); c.stroke(); }
    for (let r = 0; r < 4; r++) for (let k = 0; k <= 3; k++) { const x = (k * 85 + (r % 2 ? 42 : 0)) % w; c.beginPath(); c.moveTo(x, r * 64); c.lineTo(x, r * 64 + 64); c.stroke(); }
    for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const pos = [], uv = [], idx = [];
  let L = 0; const len = [0]; for (let i = 1; i <= nq; i++) { const a = PQ[i - 1], b = PQ[i % nq]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); len.push(L); }
  for (let s = 0; s < prof.length - 1; s++) {                                // je Profilstrecke ein Band rundum
    const [d0, y0] = prof[s], [d1, y1] = prof[s + 1], vert = Math.abs(y1 - y0) > Math.abs(d1 - d0), base = pos.length / 3;
    for (let i = 0; i <= nq; i++) { const p = PQ[i % nq], q = NQ[i % nq];
      for (const [d, y] of [[d0, y0], [d1, y1]]) { pos.push(p[0] + q[0] * d, y, p[1] + q[1] * d); uv.push(len[i] / 3, (vert ? y : d) / 3); } }
    for (let i = 0; i < nq; i++) { if (PAR.includes(s) && gap[i]) continue; const a = base + i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, b, d, c); }
  }
  // Stirnflaechen der Bruestung an den Luecken (sonst sieht man hinein)
  for (let i = 0; i < nq; i++) if (gap[i] !== gap[(i + nq - 1) % nq]) { const p = PQ[i], q = NQ[i], k = pos.length / 3; for (const [d, y] of [prof[1], prof[2], prof[4], prof[3]]) { pos.push(p[0] + q[0] * d, y, p[1] + q[1] * d); uv.push(d / 3, y / 3); } idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const mesh = gsplit(g, M(0xffffff, { map: tex, roughness: 0.9, side: THREE.DoubleSide }), "Gotham-Kaimauer", { free: true });   // in Zellen (Leistung)
  KAI.mesh = mesh; KAI.len = L;
  // Kollision der Bruestung (Regel: weiter innen als die sichtbare Flaeche)
  let acc = 0;
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], qa = N[i], qb = N[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (; acc < l; acc += 1.2) {   // alle 1,2 m (Leistung 2026-11-13; Luecke 0,3 m < Person)
      const t = acc / l, qx = qa[0] + (qb[0] - qa[0]) * t, qz = qa[1] + (qb[1] - qa[1]) * t; if (atBridge(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) continue; circles.push([a[0] + (b[0] - a[0]) * t + qx * 0.65, a[1] + (b[1] - a[1]) * t + qz * 0.65, 0.65, H]   /* r 0,65 alle 1,2 m: ueberlappen sich, Aussenkante wie vorher */); }
    acc -= l; }
}
// Boden am Ufer genau: auf dem Kai (innen) Strassenebene, davor 6 m Kies knapp ueber dem Wasser (das 4-m-Raster haette dort eine Rampe).
// Die ersten 0,6 m vor der Mauer gelten schon als Kai: von unten haelt man Abstand zur Wand (Nicolas 2026-11-12: man lief hinein).
{ const t0 = gothamTerrainH;
  gothamTerrainH = (x, z) => { if (Math.abs(GOT.di(x, z)) < 24) { const sd = GOT.edgeSD(x, z); if (sd < 0.6) return GOT.STR; if (sd < 6) return GOT.WY + 0.4; } return t0(x, z); }; }
