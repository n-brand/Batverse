// Batverse – Oberflaechen mit Relief (Nicolas 2026-12-24: zweite Version von Serpentinen und Gebaeuden, zum Vergleichen in der Werkstatt)
// Klassisches Skript nach kern/basis.js (canvasTex, rng, lerp, sst). Jede Oberflaeche wird einmal gezeichnet, zwei Bilder zugleich: Farbe und Hoehe. Aus der Hoehe entsteht die
// Normalenkarte (Licht faengt sich an Fugen, Steinen und Rissen), dazu eine Rauheitskarte. Masse in Metern: ofHol(name).m = Kachelgroesse, UV der Netze in Metern (Wiederholung 1 / m).
// Benutzt von strassen/serpentine2.js, gotham/gebaeude2.js und den zweiten Fassungen der Fahrzeuge, nur bei Bedarf gebaut (nichts beim Laden).
"use strict";
const OF = new Map();
// Rechenwege fuer Normalenkarte (Bilddaten D in Graustufen, nahtlos; k = Staerke) und Rauheit (rau = [Grundrauheit, Einfluss der Hoehe]), Ergebnis nach E. Beide ohne Zugriff auf anderes:
// ihr Text laeuft auch im Hintergrundprozess (ofHinten)
function ofNormalPx(D, E, w, h, k) {
  for (let y = 0; y < h; y++) { const a = ((y + h - 1) % h) * w, b = ((y + 1) % h) * w, m = y * w; for (let x = 0; x < w; x++) { const l = (x + w - 1) % w, r = (x + 1) % w, dx = (D[(m + r) * 4] - D[(m + l) * 4]) / 255 * k, dy = (D[(b + x) * 4] - D[(a + x) * 4]) / 255 * k, n = 1 / Math.sqrt(dx * dx + dy * dy + 1), q = (m + x) * 4;
    E[q] = (-dx * n * 0.5 + 0.5) * 255; E[q + 1] = (dy * n * 0.5 + 0.5) * 255; E[q + 2] = (n * 0.5 + 0.5) * 255; E[q + 3] = 255; } } }
function ofRauPx(D, E, rau) { for (let i = 0; i < E.length; i += 4) { const v = Math.max(0.05, Math.min(1, rau[0] + rau[1] * (D[i] / 255 - 0.5) * 2)) * 255; E[i] = E[i + 1] = E[i + 2] = v; E[i + 3] = 255; } }
// Normalenkarte aus einer Hoehenzeichnung (Bilddaten D) als Bild
function ofNormal(D, w, h, k) { const [o, g] = ofBild(w, h), I = g.createImageData(w, h); ofNormalPx(D, I.data, w, h, k); g.putImageData(I, 0, 0); return o; }
// Normalenkarte und (mit rau) Rauheitskarte aus der gezeichneten Hoehe d (2D-Kontext): [normal, rauheit]. Zuruecklesen und Rechnen dauern bei 1024 x 1024 rund 85 ms. Baut das Spiel nebenbei ein
// Fahrzeug (OF_HINTEN.an, fahrzeuge/nahfern.js), macht das ein Hintergrundprozess und die Bilder fuellen sich etwas spaeter (OF_HINTEN.offen zaehlt sie); sonst stehen sie sofort da
const OF_HINTEN = { an: false, offen: 0, nr: 0, w: null, warten: new Map() };
function ofRelief(d, w, h, k, rau = null) { const A = OF_HINTEN.an && ofHinten(d, w, h, k, rau); if (A) return A;
  const D = d.getImageData(0, 0, w, h).data, n = ofNormal(D, w, h, k); if (!rau) return [n];
  const [cr, g] = ofBild(w, h), I = g.createImageData(w, h); ofRauPx(D, I.data, rau); g.putImageData(I, 0, 0); return [n, cr]; }
function ofHinten(d, w, h, k, rau) { const H = OF_HINTEN; if (H.w === false) return null;
  if (!H.w) try { H.w = new Worker(URL.createObjectURL(new Blob([ofNormalPx + "\n" + ofRauPx + `
onmessage = e => { const { nr, b, k, rau } = e.data; try { const w = b.width, h = b.height, g = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true }); g.drawImage(b, 0, 0); b.close(); const D = g.getImageData(0, 0, w, h).data, N = new ImageData(w, h), R = rau && new ImageData(w, h);
  ofNormalPx(D, N.data, w, h, k); if (R) ofRauPx(D, R.data, rau); postMessage({ nr, N, R }, R ? [N.data.buffer, R.data.buffer] : [N.data.buffer]); } catch (f) { postMessage({ nr }); } };`], { type: "text/javascript" })));
    H.w.onmessage = e => ofFertig(e.data.nr, e.data.N, e.data.R); H.w.onerror = () => { H.w = false; for (const nr of [...H.warten.keys()]) ofFertig(nr); }; } catch (e) { H.w = false; return null; }
  const nr = ++H.nr, [n, gn] = ofBild(w, h), [r, gr] = rau ? ofBild(w, h) : []; H.offen++; H.warten.set(nr, { d, gn, gr, w, h, k, rau });
  createImageBitmap(d.canvas).then(b => H.w ? H.w.postMessage({ nr, b, k, rau }, [b]) : ofFertig(nr)).catch(() => ofFertig(nr)); return [n, r]; }
// Ergebnis eintragen; ohne N (kein OffscreenCanvas, Fehler im Hintergrund) hier rechnen
function ofFertig(nr, N, R) { const H = OF_HINTEN, A = H.warten.get(nr); if (!A) return; H.warten.delete(nr); H.offen--; if (!N) { const D = A.d.getImageData(0, 0, A.w, A.h).data; N = A.gn.createImageData(A.w, A.h); ofNormalPx(D, N.data, A.w, A.h, A.k); if (A.rau) ofRauPx(D, (R = A.gr.createImageData(A.w, A.h)).data, A.rau); }
  A.gn.putImageData(N, 0, 0); if (A.gr) A.gr.putImageData(R, 0, 0); }
const ofBild = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); return [c, g]; };
function ofTextur(c, m, farbe) { const t = new THREE.CanvasTexture(c); t.colorSpace = farbe ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(1 / m[0], 1 / m[1]); return t; }
// Zeichnet f an der Stelle und noch einmal jenseits des Randes, wenn das Element (Halbmesser r) darueber ragt: so bleibt die Kachel nahtlos
const ofRand = (w, h, x, y, r, f) => { for (const a of [0, -w, w]) for (const b of [0, -h, h]) if (x + a + r > 0 && x + a - r < w && y + b + r > 0 && y + b - r < h) f(x + a, y + b); };
const ofGrau = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
// Bauplaene: m = Kachel in Metern, px = Bildgroesse, k = Relief, rau = [Grundrauheit, Einfluss der Hoehe], z(farbe, hoehe, w, h, r); mit Stern (*z) darf das Zeichnen Pausen machen (ofHolT)
const OF_BAU = {
  // Schweizer Passstrasse: Splitt, Fahrspuren, Flickstellen, vergossene Risse. Ohne Markierung (die liegt als eigenes Netz darauf)
  asphalt: { m: [8, 16], px: [1024, 2048], k: 2.2, rau: [0.93, -0.16], z(c, d, w, h, r) {
    c.fillStyle = "#5a5c5f"; c.fillRect(0, 0, w, h); d.fillStyle = "#808080"; d.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, a = 30 + r() * 120, b = 40 + r() * 190, v = r() < 0.5 ? 46 : 128; c.fillStyle = `rgba(${v},${v},${v + 4},${0.02 + r() * 0.035})`; ofRand(w, h, x, y, 190, (X, Y) => { c.beginPath(); c.ellipse(X, Y, a, b, 0, 0, 7); c.fill(); }); }
    for (const x of [0.19, 0.36, 0.62, 0.79]) { const q = c.createLinearGradient((x - 0.055) * w, 0, (x + 0.055) * w, 0); q.addColorStop(0, "rgba(34,35,38,0)"); q.addColorStop(0.5, "rgba(34,35,38,.2)"); q.addColorStop(1, "rgba(34,35,38,0)"); c.fillStyle = q; c.fillRect((x - 0.055) * w, 0, 0.11 * w, h); }
    for (let i = 0; i < 90000; i++) { const x = r() * w, y = r() * h, s = 1 + r() * 2.4, v = 70 + r() * 100; c.fillStyle = `rgba(${v},${v},${v + 3},${0.18 + r() * 0.34})`; c.fillRect(x, y, s, s); if (i % 3 === 0) { d.fillStyle = ofGrau(60 + r() * 150, 0.55); d.fillRect(x, y, s, s); } }
    for (let i = 0; i < 9; i++) { const pw = 70 + r() * 230, ph = 90 + r() * 420, x = r() * (w - pw), y = r() * (h - ph), v = 60 + r() * 26; c.fillStyle = `rgba(${v},${v + 1},${v + 4},.72)`; c.fillRect(x, y, pw, ph); d.fillStyle = ofGrau(150, 0.45); d.fillRect(x, y, pw, ph);   // Flickstellen: etwas hoeher, Rand vergossen
      for (let q = 0; q < pw * ph / 26; q++) { const u = 56 + r() * 74; c.fillStyle = `rgba(${u},${u},${u},.34)`; c.fillRect(x + r() * pw, y + r() * ph, 1.6, 1.6); } c.strokeStyle = "rgba(26,26,28,.62)"; c.lineWidth = 3.4; c.strokeRect(x, y, pw, ph); d.strokeStyle = ofGrau(70, 0.6); d.lineWidth = 3; d.strokeRect(x, y, pw, ph); }
    const riss = (n, breit, f, hf) => { for (let i = 0; i < n; i++) { let x = r() * w, y = r() * h, a = r() < 0.65 ? Math.PI / 2 + (r() - 0.5) * 0.5 : (r() - 0.5) * 0.7; const P = [[x, y]]; for (let q = 0, m = 10 + r() * 30; q < m; q++) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * (6 + r() * 14); y += Math.sin(a) * (6 + r() * 14); P.push([x, y]); }
      for (const [g, st, lw] of [[c, f, breit * (0.7 + r() * 0.6)], [d, hf, breit]]) { g.strokeStyle = st; g.lineWidth = lw; g.lineJoin = "round"; g.beginPath(); P.forEach(([X, Y], q) => q ? g.lineTo(X, Y) : g.moveTo(X, Y)); g.stroke(); } } };
    riss(30, 1.5, "rgba(24,24,26,.62)", ofGrau(30, 0.7)); riss(9, 7, "rgba(30,30,33,.78)", ofGrau(158, 0.6)); } },
  // Bruchsteinmauer (Zyklopenmauerwerk in Lagen): unregelmaessige Steine, tiefe Fugen, Flechten und Moos
  bruchstein: { m: [4, 4], px: [1024, 1024], k: 5.5, rau: [0.95, -0.1], z(c, d, w, h, r) {
    c.fillStyle = "#4b473f"; c.fillRect(0, 0, w, h); d.fillStyle = "#1c1c1c"; d.fillRect(0, 0, w, h); const L = []; for (let y = 0; y < h - 1;) { const q = Math.min(h - y, 62 + r() * 54); L.push([y, h - y - q < 46 ? h - y : q]); y += L[L.length - 1][1]; }
    for (const [y0, hh] of L) { const v0 = r() * 120; for (let x = v0; x < w + v0 - 1;) { let b = 74 + r() * 150; if (w + v0 - x - b < 60) b = w + v0 - x; const teil = hh > 90 && r() < 0.35 ? [[0, 0.5], [0.5, 0.5]] : [[0, 1]];
      for (const [ty, th] of teil) { const f = 4 + r() * 3, X = x + f, Y = y0 + ty * hh + f, B = b - 2 * f, H = th * hh - 2 * f, e = Math.min(B, H) * 0.24, T = [[126, 121, 112], [142, 134, 120], [112, 109, 104], [150, 145, 135], [121, 108, 92], [133, 130, 126]][Math.floor(r() * 6)], hk = 0.82 + r() * 0.34, J = Array.from({ length: 8 }, () => (r() - 0.5) * 9);
        const pfad = (g, X, k = 0) => { g.beginPath(); g.moveTo(X + e + J[0], Y + k); g.lineTo(X + B - e + J[1], Y + k + J[2] * 0.3); g.quadraticCurveTo(X + B - k, Y + k, X + B - k, Y + e + J[3]); g.lineTo(X + B - k, Y + H - e + J[4]); g.quadraticCurveTo(X + B - k, Y + H - k, X + B - e + J[5], Y + H - k); g.lineTo(X + e + J[6], Y + H - k); g.quadraticCurveTo(X + k, Y + H - k, X + k, Y + H - e + J[7]); g.lineTo(X + k, Y + e); g.quadraticCurveTo(X + k, Y + k, X + e + J[0], Y + k); g.closePath(); };
        for (const a of [0, -w]) { if (X + a + B < 0) continue; c.fillStyle = `rgb(${T.map(v => v * hk | 0).join()})`; pfad(c, X + a); c.fill(); c.save(); c.clip(); const sr = rng(Math.floor(x * 7 + y0 * 13 + ty * 99));
          for (let q = 0; q < B * H / 34; q++) { const v = sr() < 0.5 ? 30 : 215; c.fillStyle = ofGrau(v, 0.05 + sr() * 0.1); c.beginPath(); c.arc(X + a + sr() * B, Y + sr() * H, 0.6 + sr() * 2.6, 0, 7); c.fill(); }
          if (sr() < 0.28) { c.fillStyle = sr() < 0.5 ? "rgba(168,166,120,.4)" : "rgba(96,110,62,.42)"; for (let q = 0; q < 9; q++) { c.beginPath(); c.arc(X + a + sr() * B, Y + sr() * H, 3 + sr() * 9, 0, 7); c.fill(); } }
          const q = c.createLinearGradient(0, Y, 0, Y + H); q.addColorStop(0, "rgba(255,250,238,.17)"); q.addColorStop(0.3, "rgba(255,250,238,0)"); q.addColorStop(1, "rgba(0,0,0,.24)"); c.fillStyle = q; c.fillRect(X + a, Y, B, H); c.restore();
          for (let s = 0; s < 4; s++) { d.fillStyle = ofGrau(70 + s * 42 + r() * 14); pfad(d, X + a, s * 2.4); d.fill(); } d.save(); pfad(d, X + a, 5); d.clip(); for (let q = 0; q < B * H / 160; q++) { d.fillStyle = ofGrau(sr() < 0.5 ? 120 : 245, 0.2); d.beginPath(); d.arc(X + a + sr() * B, Y + sr() * H, 2 + sr() * 7, 0, 7); d.fill(); } d.restore(); } } x += b; } } } },
  // Quadermauerwerk (Kalkstein, neutral grau: Farbe kommt vom Material); 0,6 m hohe Lagen, schmale Fugen, Regenspuren
  quader: { m: [4.8, 4.8], px: [1024, 1024], k: 2.6, rau: [0.86, -0.08], z(c, d, w, h, r) {
    c.fillStyle = "#8d8a84"; c.fillRect(0, 0, w, h); d.fillStyle = "#3a3a3a"; d.fillRect(0, 0, w, h); const n = 8, hh = h / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) { const b = w / 4, x = i * b + (j % 2) * b / 2, y = j * hh, v = 196 + r() * 38, t = r() * 8; for (const a of [0, -w]) { if (x + a + b < 0) continue; c.fillStyle = `rgb(${v | 0},${v - t * 0.5 | 0},${v - 6 - t | 0})`; c.fillRect(x + a + 1.6, y + 1.6, b - 3.2, hh - 3.2); d.fillStyle = "#b4b4b4"; d.fillRect(x + a + 1.5, y + 1.5, b - 3, hh - 3); d.fillStyle = "#cfcfcf"; d.fillRect(x + a + 4, y + 4, b - 8, hh - 8); } }
    for (let i = 0; i < 22000; i++) { const x = r() * w, y = r() * h, s = 0.8 + r() * 2.2, v = r() < 0.55 ? 70 : 250; c.fillStyle = ofGrau(v, 0.03 + r() * 0.07); c.fillRect(x, y, s, s); if (i % 4 === 0) { d.fillStyle = ofGrau(v, 0.16); d.fillRect(x, y, s, s); } }
    for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, l = 60 + r() * 320, b = 3 + r() * 14; ofRand(w, h, x, y + l / 2, l, (X, Y) => { const q = c.createLinearGradient(0, Y - l / 2, 0, Y + l / 2); q.addColorStop(0, "rgba(60,56,50,.13)"); q.addColorStop(1, "rgba(60,56,50,0)"); c.fillStyle = q; c.fillRect(X, Y - l / 2, b, l); }); } } },
  // Backstein im Laeuferverband (20,3 x 5,7 cm, Fuge 1 cm): 12 Steine x 36 Lagen, neutral (Farbe vom Material), jeder Stein anders gebrannt
  ziegel: { m: [2.556, 2.412], px: [1024, 1024], k: 3.2, rau: [0.93, -0.12], z(c, d, w, h, r) {
    c.fillStyle = "#a59c8f"; c.fillRect(0, 0, w, h); d.fillStyle = "#2c2c2c"; d.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = ofGrau(r() < 0.5 ? 90 : 215, 0.12); c.fillRect(r() * w, r() * h, 1.5, 1.5); }
    const nx = 12, ny = 36, b = w / nx, hh = h / ny, fx = 0.047 * b * 1.0, fy = 0.075 * hh;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = i * b + (j % 2) * b / 2, y = j * hh, q = r(), v = 150 + (r() - 0.5) * 62, t = (r() - 0.5) * 26, dunkel = q < 0.09 ? 0.62 : q > 0.93 ? 1.18 : 1;
      for (const a of [0, -w]) { if (x + a + b < 0) continue; c.fillStyle = `rgb(${Math.min(255, (v + 24 + t) * dunkel) | 0},${Math.min(255, (v - 4) * dunkel) | 0},${Math.min(255, (v - 14 - t) * dunkel) | 0})`; c.fillRect(x + a + fx, y + fy, b - 2 * fx, hh - 2 * fy);
        c.fillStyle = "rgba(255,240,225,.12)"; c.fillRect(x + a + fx, y + fy, b - 2 * fx, 2); c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(x + a + fx, y + hh - fy - 2, b - 2 * fx, 2); const e = 175 + r() * 60; d.fillStyle = ofGrau(e - 55); d.fillRect(x + a + fx, y + fy, b - 2 * fx, hh - 2 * fy); d.fillStyle = ofGrau(e); d.fillRect(x + a + fx + 2, y + fy + 2, b - 2 * fx - 4, hh - 2 * fy - 4); } }
    for (let i = 0; i < 26000; i++) { const x = r() * w, y = r() * h, v = r() < 0.6 ? 40 : 230, s = 0.8 + r() * 1.8; c.fillStyle = ofGrau(v, 0.05 + r() * 0.12); c.fillRect(x, y, s, s); if (i % 5 === 0) { d.fillStyle = ofGrau(v, 0.25); d.fillRect(x, y, s, s); } } } },
  // Sichtbeton: Schaltafeln 2 x 1 m, Ankerloecher, Schlieren
  beton: { m: [4, 4], px: [1024, 1024], k: 1.8, rau: [0.9, -0.1], z(c, d, w, h, r) {
    c.fillStyle = "#a8a7a2"; c.fillRect(0, 0, w, h); d.fillStyle = "#a0a0a0"; d.fillRect(0, 0, w, h);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { const v = 150 + r() * 26; c.fillStyle = ofGrau(v, 0.35); c.fillRect(i * w / 2, j * h / 4, w / 2, h / 4); }
    for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, a = 14 + r() * 70; ofRand(w, h, x, y, a, (X, Y) => { c.fillStyle = ofGrau(r() < 0.5 ? 90 : 214, 0.05); c.beginPath(); c.ellipse(X, Y, a, a * 0.7, 0, 0, 7); c.fill(); }); }
    for (let i = 0; i < 9000; i++) { const x = r() * w, y = r() * h, s = 0.7 + r() * 2; c.fillStyle = ofGrau(r() < 0.6 ? 70 : 225, 0.1); c.fillRect(x, y, s, s); if (r() < 0.12) { d.fillStyle = ofGrau(40, 0.6); d.beginPath(); d.arc(x, y, 1 + r() * 2.6, 0, 7); d.fill(); c.fillStyle = "rgba(40,40,40,.4)"; c.beginPath(); c.arc(x, y, 1 + r() * 2, 0, 7); c.fill(); } }
    for (const g of [c, d]) { g.strokeStyle = g === c ? "rgba(70,70,68,.5)" : ofGrau(60, 0.8); g.lineWidth = 2.4; for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(0, j * h / 4 + 1); g.lineTo(w, j * h / 4 + 1); g.stroke(); } for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(i * w / 2 + 1, 0); g.lineTo(i * w / 2 + 1, h); g.stroke(); } }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = (i + 0.5) * w / 4, y = (j + 0.5) * h / 4; c.fillStyle = "rgba(48,48,46,.75)"; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); d.fillStyle = "#101010"; d.beginPath(); d.arc(x, y, 5.5, 0, 7); d.fill(); } } },
  // Fels (neutral grau, Farbe vom Material oder von Punktfarben): Schichten, Bruchkanten, Risse
  fels: { m: [6, 6], px: [1024, 1024], k: 6, rau: [0.96, -0.08], *z(c, d, w, h, r) {
    c.fillStyle = "#a3a19c"; c.fillRect(0, 0, w, h); d.fillStyle = "#808080"; d.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) { const x = r() * w, y = r() * h, a = 24 + r() * 130, b = 8 + r() * 38, w0 = (r() - 0.5) * 0.5, v = r(); ofRand(w, h, x, y, a, (X, Y) => { c.fillStyle = ofGrau(v < 0.5 ? 74 : 214, 0.07); c.beginPath(); c.ellipse(X, Y, a, b, w0, 0, 7); c.fill(); d.fillStyle = ofGrau(v < 0.5 ? 36 : 224, 0.12); d.beginPath(); d.ellipse(X, Y, a, b, w0, 0, 7); d.fill(); }); if (i % 70 === 69) yield; }
    for (let i = 0; i < 230; i++) { const x = r() * w, y = r() * h, n = 4 + Math.floor(r() * 3), R = 14 + r() * 62, P = Array.from({ length: n }, (_, k) => { const t = k / n * 6.283 + r() * 0.7; return [Math.cos(t) * R * (0.6 + r() * 0.6), Math.sin(t) * R * (0.35 + r() * 0.5)]; }), v = r();   // Bruchflaechen
      ofRand(w, h, x, y, R * 1.3, (X, Y) => { for (const [g, f] of [[c, ofGrau(v < 0.5 ? 84 : 206, 0.12)], [d, ofGrau(v < 0.5 ? 40 : 226, 0.28)]]) { g.fillStyle = f; g.beginPath(); P.forEach(([a, b], k) => k ? g.lineTo(X + a, Y + b) : g.moveTo(X + a, Y + b)); g.closePath(); g.fill(); } }); if (i % 60 === 59) yield; }
    for (let i = 0; i < 80; i++) { let x = r() * w, y = r() * h, a = r() < 0.7 ? (r() - 0.5) * 0.5 : 1.57 + (r() - 0.5) * 0.7; const P = [[x, y]]; for (let q = 0, m = 5 + r() * 18; q < m; q++) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * (8 + r() * 22); y += Math.sin(a) * (8 + r() * 22); P.push([x, y]); } const lw = 1 + r() * 3.4;
      for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) for (const [g, f] of [[c, "rgba(38,36,34,.42)"], [d, ofGrau(8, 0.75)]]) { g.strokeStyle = f; g.lineWidth = lw; g.beginPath(); P.forEach(([X, Y], k) => k ? g.lineTo(X + ox, Y + oy) : g.moveTo(X + ox, Y + oy)); g.stroke(); } if (i % 20 === 19) yield; }
    for (let i = 0; i < 24000; i++) { const x = r() * w, y = r() * h, s = 0.8 + r() * 2.6, v = r() < 0.5 ? 60 : 240; c.fillStyle = ofGrau(v, 0.05 + r() * 0.12); c.fillRect(x, y, s, s); if (i % 2 === 0) { d.fillStyle = ofGrau(v, 0.16); d.fillRect(x, y, s, s); } if (i % 1500 === 1499) yield; } } },
  // Bergwiese (neutral gruen, Farbe gemischt vom Gelaende)
  gras: { m: [4, 4], px: [512, 512], k: 2.4, rau: [1, 0], z(c, d, w, h, r) {
    c.fillStyle = "#6f8a45"; c.fillRect(0, 0, w, h); d.fillStyle = "#606060"; d.fillRect(0, 0, w, h);
    for (let i = 0; i < 13000; i++) { const x = r() * w, y = r() * h, l = 3 + r() * 10, a = -1.57 + (r() - 0.5) * 1.5, v = 0.62 + r() * 0.62, T = r() < 0.12 ? [168, 160, 96] : r() < 0.5 ? [104, 138, 62] : [126, 154, 78]; ofRand(w, h, x, y, 13, (X, Y) => { for (const [g, f] of [[c, `rgba(${T.map(q => Math.min(255, q * v) | 0).join()},.62)`], [d, ofGrau(90 + v * 110, 0.6)]]) { g.strokeStyle = f; g.lineWidth = 1.3; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); } }); } } },
  // Schotter und Kies
  kies: { m: [2, 2], px: [512, 512], k: 4.5, rau: [0.98, 0], *z(c, d, w, h, r) {
    c.fillStyle = "#6d665b"; c.fillRect(0, 0, w, h); d.fillStyle = "#303030"; d.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) { const x = r() * w, y = r() * h, s = 1.4 + r() ** 2.4 * 9, w0 = r() * 3, v = 0.72 + r() * 0.52, T = [[142, 136, 126], [122, 116, 106], [156, 146, 128], [112, 108, 104]][Math.floor(r() * 4)]; ofRand(w, h, x, y, s, (X, Y) => { c.fillStyle = "rgba(30,28,24,.35)"; c.beginPath(); c.ellipse(X + 0.8, Y + 1.2, s, s * 0.74, w0, 0, 7); c.fill(); c.fillStyle = `rgb(${T.map(q => q * v | 0).join()})`; c.beginPath(); c.ellipse(X, Y, s, s * 0.74, w0, 0, 7); c.fill();
      for (const [f, g] of [[90, 1], [160, 0.72], [230, 0.4]]) { d.fillStyle = ofGrau(f); d.beginPath(); d.ellipse(X, Y, s * g, s * 0.74 * g, w0, 0, 7); d.fill(); } }); if (i % 200 === 199) yield; } } },
  // Dach: Bitumenbahnen mit Kies, Naehte alle 1 m
  dachpappe: { m: [4, 4], px: [512, 512], k: 1.6, rau: [0.97, 0], z(c, d, w, h, r) {
    c.fillStyle = "#4a4946"; c.fillRect(0, 0, w, h); d.fillStyle = "#808080"; d.fillRect(0, 0, w, h); for (let i = 0; i < 15000; i++) { const v = 50 + r() * 90, x = r() * w, y = r() * h; c.fillStyle = `rgba(${v},${v - 2},${v - 6},.4)`; c.fillRect(x, y, 1.6, 1.6); d.fillStyle = ofGrau(v * 1.6, 0.4); d.fillRect(x, y, 1.6, 1.6); }
    for (let j = 0; j < 4; j++) { const y = j * h / 4; c.fillStyle = "rgba(24,24,24,.55)"; c.fillRect(0, y, w, 3); d.fillStyle = "#c8c8c8"; d.fillRect(0, y, w, 6); } for (let i = 0; i < 24; i++) { const x = r() * w, y = r() * h, a = 14 + r() * 46; ofRand(w, h, x, y, a, (X, Y) => { c.fillStyle = r() < 0.5 ? "rgba(26,26,26,.13)" : "rgba(130,124,110,.1)"; c.beginPath(); c.ellipse(X, Y, a, a * 0.6, r(), 0, 7); c.fill(); }); } } },
  // Trapezblech senkrecht (Periode 0,2 m) mit Rostlaeufern, neutral hell
  blech: { m: [2, 4], px: [512, 1024], k: 5, rau: [0.5, 0.1], z(c, d, w, h, r) {
    const n = 10, b = w / n; for (let i = 0; i < n; i++) { const q = d.createLinearGradient(i * b, 0, (i + 1) * b, 0); for (const [t, v] of [[0, 40], [0.18, 40], [0.34, 220], [0.68, 220], [0.84, 40], [1, 40]]) q.addColorStop(t, ofGrau(v)); d.fillStyle = q; d.fillRect(i * b, 0, b + 1, h); }
    c.fillStyle = "#c3c6c6"; c.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { c.fillStyle = "rgba(0,0,0,.1)"; c.fillRect(i * b - b * 0.16, 0, b * 0.32, h); }
    for (let i = 0; i < 80; i++) { const x = r() * w, y = r() * h, l = 30 + r() * 260, s = 1.5 + r() * 5; ofRand(w, h, x, y + l / 2, l, (X, Y) => { const q = c.createLinearGradient(0, Y - l / 2, 0, Y + l / 2); q.addColorStop(0, "rgba(120,66,32,.42)"); q.addColorStop(1, "rgba(120,66,32,0)"); c.fillStyle = q; c.fillRect(X, Y - l / 2, s, l); }); }
    for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) * b, y = (j + 0.5) * h / 4; c.fillStyle = "rgba(60,60,62,.8)"; c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); d.fillStyle = "#ffffff"; d.beginPath(); d.arc(x, y, 3, 0, 7); d.fill(); } } },
  // Glatter Putz bzw. Werkstein, neutral
  putz: { m: [3, 3], px: [512, 512], k: 1.1, rau: [0.92, 0], z(c, d, w, h, r) {
    c.fillStyle = "#d2cec6"; c.fillRect(0, 0, w, h); d.fillStyle = "#808080"; d.fillRect(0, 0, w, h); for (let i = 0; i < 16000; i++) { const x = r() * w, y = r() * h, s = 0.8 + r() * 1.8, v = r() < 0.5 ? 90 : 245; c.fillStyle = ofGrau(v, 0.05 + r() * 0.06); c.fillRect(x, y, s, s); d.fillStyle = ofGrau(v, 0.2); d.fillRect(x, y, s, s); }
    for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, a = 14 + r() * 60; ofRand(w, h, x, y, a, (X, Y) => { c.fillStyle = ofGrau(r() < 0.5 ? 110 : 250, 0.045); c.beginPath(); c.ellipse(X, Y, a, a * 0.8, 0, 0, 7); c.fill(); }); } } },
};
// Oberflaeche holen: { map, normalMap, roughnessMap, m }; ofHolT dasselbe in Stuecken (mbLauf, modellbau.js)
const ofHol = name => OF.get(name) || mbLauf(ofHolT(name));
function* ofHolT(name) { if (OF.has(name)) return OF.get(name); const B = OF_BAU[name], [w, h] = B.px, [cc, c] = ofBild(w, h), [, d] = ofBild(w, h), z = B.z(c, d, w, h, rng(name.length * 131 + name.charCodeAt(0))); if (z) yield* z;
  const [cn, cr] = ofRelief(d, w, h, B.k, B.rau), o = { map: ofTextur(cc, B.m, true), normalMap: ofTextur(cn, B.m, false), roughnessMap: ofTextur(cr, B.m, false), m: B.m }; OF.set(name, o); return o; }
// Ausgeschnittene Bilder (Blaetter, Halme, Zweige): Farbe auf vollem Grund und eigene Maske, sonst dunkle Raender in der Ferne. z(c, w, h) zeichnet auf durchsichtigem Grund
function ofSchnitt(w, h, grund, z, o = {}) { const [a, g] = ofBild(w, h), [f, k] = ofBild(w, h), [m, q] = ofBild(w, h); z(g, w, h); k.fillStyle = grund; k.fillRect(0, 0, w, h); k.drawImage(a, 0, 0); q.drawImage(a, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = "#fff"; q.fillRect(0, 0, w, h); q.globalCompositeOperation = "destination-over"; q.fillStyle = "#000"; q.fillRect(0, 0, w, h);
  const t = (c, farbe) => { const x = new THREE.CanvasTexture(c); x.colorSpace = farbe ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.anisotropy = 4; return x; }, M = new THREE.MeshStandardMaterial({ map: t(f, true), alphaMap: t(m, false), alphaTest: 0.38, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.95, ...o });
  M.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("normal *= faceDirection;", "")); };   // Rueckseite gleich beleuchtet wie die Vorderseite (sonst schwarz)
  return M; }
// Material aus einer Oberflaeche: Farbe toent, relief = Staerke der Normalenkarte
function ofMat(name, color = 0xffffff, o = {}, relief = 1) { const q = ofHol(name), m = new THREE.MeshStandardMaterial({ color, map: q.map, normalMap: q.normalMap, roughnessMap: q.roughnessMap, roughness: 1, metalness: 0, ...o }); m.normalScale.set(relief, relief); return m; }
