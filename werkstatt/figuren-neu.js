// Werkstatt – Figuren alt und neu (Nicolas 2026-12-25: "im casino tycoon wurden die npcs überarbeitet kannst du auf sie zugreifen", zum Vergleichen in die Werkstatt, das Spiel bleibt gleich).
// Nach werkstatt.js, person.js, serpentinen.js (werkZahl, werkTafel, schauLicht, WKB, werkKreis), ../js/gotham/gebaeude2.js (g2Bau), ../js/gotham/gotham-casino.js (FIG_PERSONAL) und
// ../js/spieler/figur2*.js (FIG2, aus dem Casino Tycoon uebernommen). Drei Plaetze nebeneinander oestlich der Strecke, die Gesichter nach Sueden in die Sonne: "paar" = je Rolle links alt,
// rechts neu, davor zwei Gehpaare; "alle" = alle neuen auf Stufen, nach Gruppen; "platz" = sie gehen herum und weichen einander, den Baenken und einem selbst aus. Gebaut wird ein Platz erst
// beim Auswaehlen, bewegt nur, wenn man in der Naehe ist (nah), gezeichnet bis fern. Der alte Eintrag "Spielfiguren" (werkstatt.js) bleibt, wie er ist.
"use strict";
const FIGW = { z: -76, x: { paar: 190, alle: 224, platz: 258 }, nah: 70, fern: 110, da: {}, schilder: new Map() };
const figwNr = (name, L, ab = 1) => L.map((o, i) => [name + " " + (i + ab), o]);
// Reihen von vorne nach hinten, abwechselnd 10 und 11 Plaetze, damit jeder in der Luecke der Reihe davor steht (der Diamant-VIP mit seinem Umhang braucht zwei): [[Schild, Angaben], ...]
const FIGW_REIHEN = [[...figwNr("VIP", FIG2.VIPS.slice(0, 4)), ["Diamant-VIP", FIG2.DIAMANT], ...figwNr("VIP", FIG2.VIPS.slice(4), 5)],
  [...figwNr("Croupier", FIG2.PERSONAL.croupier), ...figwNr("Kasse", FIG2.PERSONAL.kasse), ...figwNr("Security", FIG2.PERSONAL.security), ...figwNr("Putzkraft", FIG2.PERSONAL.putzkraft)],
  [...figwNr("Leibwächter", FIG2.LEIBWAECHTER), ...figwNr("Geldeintreiber", FIG2.GELDEINTREIBER), ...figwNr("Gast", FIG2.GAESTE.slice(0, 3))], figwNr("Gast", FIG2.GAESTE.slice(3, 14), 4), figwNr("Gast", FIG2.GAESTE.slice(14), 15)];
const FIGW_ZAHL = FIGW_REIHEN.reduce((n, L) => n + L.length, 0);
const FIGW_NAME = { paar: "Figuren: alt und neu nebeneinander", alle: "Figuren 2: alle " + FIGW_ZAHL, platz: "Figuren 2: unterwegs" };
// Passanten: alt mit Farben aus gotham/gotham-fussgaenger.js (dort gewuerfelt), daneben ein aehnlicher neuer Gast
const FIGW_PASSANT = [[{ oberteil: 0x4a6a8a, hose: 0x2a2c30 }, 0], [{ haut: 0xf0cca8, haar: 0xc9a640, oberteil: 0xd8d0c0, hose: 0x2a3a5a, schuhe: 0xeeeeee, frisur: 1, schulter: 0.88, groesse: 0.94 }, 5],
  [{ haut: 0x5a3a24, haar: 0x0e0a08, oberteil: 0x7a4a8a, hose: 0x2a3a5a, schuhe: 0xeeeeee, frisur: 2, schulter: 0.9 }, 3], [{ haut: 0xe0b48c, haar: 0xd8d8d8, oberteil: 0xe07a1a, hose: 0x6a5a48, frisur: 3, bart: true, bauch: 1.3, schulter: 1.05 }, 2]];
const FIGW_PAARE = [[...[0, 1, 2].map(i => ["Croupier " + (i + 1), FIG_PERSONAL.croupier[i], FIG2.PERSONAL.croupier[i]]), ...[0, 1].map(i => ["Kasse " + (i + 1), FIG_PERSONAL.kasse[i], FIG2.PERSONAL.kasse[i]])],
  [...[0, 1].map(i => ["Polizei " + (i + 1), FIG_PERSONAL.polizei[i], FIG2.PERSONAL.security[i]]), ...FIGW_PASSANT.map(([o, k], i) => ["Passant " + (i + 1), o, FIG2.GAESTE[k]])]];

// ---------- Figuren hinstellen ----------
// Eintrag fuer FIG2.haltung. Croupiers ohne Tisch und die Kasse stehen wie Personal da
function figwNeu(G, o, x, y, z, dreh = Math.PI) { const g = FIG2.figurHolen(o), r = g.userData.merkmale.rolle; g.position.set(x, y, z); g.rotation.y = dreh; G.add(g); return { g, gelenke: FIG2.gelenkeVon(g), art: r === "croupier" ? "personal" : r || "stehen", mopp: !!o.mopp, t: Math.random() * 6 }; }
function figwAlt(G, o, x, y, z, dreh = Math.PI) { const g = buildFigur(o); g.position.set(x, y, z); g.rotation.y = dreh; g.userData.phase = Math.random() * 6; G.add(g); return { g, alt: true }; }
const FIGW_FARBE = { alt: "#c9ced6", neu: "#b9ef5c", "": "#ffffff" }, FIGW_SCHRIFT = "system-ui, -apple-system, \"Segoe UI\", sans-serif";
// Schild zeichnen, so breit wie der Text: T = [[Text, "alt" | "neu" | ""], ...], u = Mitte. Ohne Zeichnen: nur die Breite
function figwMalen(c, T, H, u, nur) { c.font = "700 " + Math.round(H * 0.68) + "px " + FIGW_SCHRIFT; c.textBaseline = "middle"; const q = H * 0.32, b = T.map(([s]) => c.measureText(s).width), ges = b.reduce((n, w) => n + w + q, q); if (nur) return ges; u -= ges / 2; c.fillStyle = "#14171d"; c.fillRect(u, 0, ges, H); T.forEach(([s, a], i) => { c.fillStyle = FIGW_FARBE[a]; c.fillText(s, u += q, H * 0.54); u += b[i]; }); return ges; }
// Schilder an der Stirn einer Stufe (verdecken niemanden), ein Bild je Stufe: L = [[x, T], ...], y = Mitte
function figwLeiste(G, B, y, z, L, h = 0.21) { const W = 4096, H = Math.round(W * h / (2 * B)), t = canvasTex(W, H, c => { for (const [x, T] of L) figwMalen(c, T, H, (x + B) / (2 * B) * W); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * B, h), new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5 })); m.position.set(0, y, z + 0.014); G.add(m); return m; }
// Rueckwand als ruhiger Hintergrund, oben der Titel
function figwWand(G, B, z, hoch, titel, unten, neu) { const b = g2Bau(64); b.wuerfel(b.M.steinGrau, -B, B, 0, hoch, z - 0.2, z, 1.75); b.fertig(G); const t = canvasTex(2048, 128, (c, w, h) => { c.fillStyle = neu ? "#143a24" : "#2a2d33"; c.fillRect(0, 0, w, h); c.textBaseline = "middle"; c.font = "800 84px " + FIGW_SCHRIFT; c.fillStyle = "#fff"; const a = c.measureText(titel).width; c.font = "600 56px " + FIGW_SCHRIFT; const e = c.measureText(unten).width, x = (w - a - e - 60) / 2; c.fillStyle = neu ? "#d3f3a4" : "#c9ced6"; c.fillText(unten, x + a + 60, h / 2 + 5); c.font = "800 84px " + FIGW_SCHRIFT; c.fillStyle = "#fff"; c.fillText(titel, x, h / 2 + 3); }),
    m = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 0.65), new THREE.MeshBasicMaterial({ map: t })); m.position.set(0, hoch - 0.5, z + 0.02); G.add(m);
  dkAdd({ cx: G.position.x, cy: hoch / 2, cz: G.position.z + z - 0.1, ux: 1, uz: 0, hl: B, hw: 0.1, hh: hoch / 2, m: 0.05 }); }
// Schild ueber den Koepfen. Jedes Bild nur einmal
function figwSchild(G, T, x, y, z, h = 0.2) { const S = FIGW.schilder, k = JSON.stringify(T); if (!S.has(k)) { const c = document.createElement("canvas"), q = c.getContext("2d"); c.width = Math.ceil(figwMalen(q, T, 64, 0, true)); c.height = 64; figwMalen(q, T, 64, c.width / 2); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; S.set(k, [new THREE.SpriteMaterial({ map: m }), c.width / 64]); }
  const [m, b] = S.get(k), s = new THREE.Sprite(m); s.scale.set(h * b, h, 1); s.position.set(x, y, z); G.add(s); return s; }
// Stufen aus Beton: S = [Hoehe, vorne z, hinten z], von vorne nach hinten; Kante als heller Streifen. Boden zum Hinaufgehen gleich dazu
function figwStufen(G, k, B, S) { const b = g2Bau(61), M = b.M, X = FIGW.x[k], Z = FIGW.z; for (const [y, v, h] of S) { b.wuerfel(M.beton, -B, B, 0, y, h, v, 0.9); b.wuerfel(M.steinGrau, -B - 0.02, B + 0.02, y - 0.06, y + 0.012, v - 0.07, v + 0.02); } b.fertig(G);
  WKB.felder.push({ boden: (x, z) => { const a = x - X, c = z - Z; if (Math.abs(a) > B) return null; for (const [y, v, h] of S) if (c <= v && c > h) return y; return null; } }); }

// ---------- Platz 1: alt und neu ----------
function figwPaar(G) { const D = { L: [], paare: [] }; const B = 7.7; figwStufen(G, "paar", B, [[0.3, 0, -1.5], [0.65, -1.5, -2.05], [1.0, -2.05, -3.7]]); figwWand(G, B, -3.75, 4.4, "FIGUREN", "links alt, rechts neu", false);
  FIGW_PAARE.forEach((R, r) => { const X = R.map((_, i) => (i - (R.length - 1) / 2) * 2.55), y = r ? 1.0 : 0.3, z = r ? -2.85 : -1.05, T = R.map(([name], i) => [X[i], [["alt", "alt"], [name, ""], ["neu", "neu"]]]); R.forEach(([, a, n], i) => D.L.push(figwAlt(G, a, X[i] - 0.43, y, z), figwNeu(G, n, X[i] + 0.43, y, z)));
    if (r) T.forEach(([x, t]) => figwSchild(G, t, x, y + 2.25, z)); else figwLeiste(G, B, y - 0.17, 0, T); });
  // Gehpaare: hintereinander, damit man beide von der Seite sieht, mit 1,4 m/s auf und ab (die Passanten im Spiel gehen 1,1 bis 1,6 m/s)
  for (const [z, a, n, s] of [[1.5, FIGW_PASSANT[0][0], FIG2.GAESTE[0], -4.4], [3.0, FIGW_PASSANT[1][0], FIG2.GAESTE[1], 3.6]]) { const P = { z, s, dir: 1, v: 0, halt: 0, a: figwAlt(G, a, 0, 0, z), n: figwNeu(G, n, 0, 0, z) }; for (const [f, t] of [[P.a, "alt"], [P.n, "neu"]]) { f.g.rotation.y = -Math.PI / 2; figwSchild(f.g, [[t, t]], 0, 2.14, 0, 0.17); } D.paare.push(P); }
  return D; }
function figwPaarStep(D, dt) { for (const f of D.L) figwSteht(f, dt);
  for (const P of D.paare) { // anhalten, umdrehen, weiter; Anfahren und Bremsen weich
    if (P.halt > 0) { const vor = P.halt; P.halt -= dt; if (vor > 1 && P.halt <= 1) P.dir = -P.dir; } else if (P.s * P.dir > 4.6) P.halt = 2.2;
    P.v += Math.max(-dt * 5, Math.min(dt * 5, (P.halt > 0 ? 0 : 1.4) - P.v)); P.s += P.dir * P.v * dt;
    for (const [f, o] of [[P.a, 0.85], [P.n, -0.85]]) { figwDreh(f.g, P.dir > 0 ? -Math.PI / 2 : Math.PI / 2, dt); f.g.position.x = P.s + o; if (f.alt) figurPose(f.g, dt, P.v); else FIG2.haltung(f, dt, { laeuft: P.v, art: "stehen" }); } } }
function figwDreh(g, soll, dt) { const u = Math.atan2(Math.sin(soll - g.rotation.y), Math.cos(soll - g.rotation.y)); g.rotation.y += Math.max(-dt * 6.5, Math.min(dt * 6.5, u * Math.min(1, dt * 9))); }   // weich in die neue Richtung
// Stehen: alt wie das Personal im Spiel (atmet, dreht den Kopf), neu mit Gesten, die Putzkraft wischt zwischendurch
function figwSteht(f, dt) { if (f.alt) { figurPose(f.g, dt, 0); const U = f.g.userData; U.kopf.rotation.y = Math.sin((U.t || 0) * 0.35 + U.phase) * 0.45; return; } f.t += dt; f.wischt = f.mopp && f.t % 9 < 5.5; FIG2.haltung(f, dt, { art: f.art }); }

// ---------- Platz 2: alle auf Stufen ----------
function figwAlle(G) { const D = { L: [] }, B = 7.4, T = 1.4, S = FIGW_REIHEN.map((_, k) => [0.3 + k * 0.42, -k * T, -(k + 1) * T]); figwStufen(G, "alle", B, S); figwWand(G, B, -FIGW_REIHEN.length * T - 0.05, 4.95, "FIGUREN 2", "alle " + FIGW_ZAHL + ", aus dem Casino Tycoon", true);
  FIGW_REIHEN.forEach((R, k) => { const [y, v] = S[k], breit = o => o.umhang ? 2 : 1, n = R.reduce((a, [, o]) => a + breit(o), 0), L = []; let platz = 0; for (const [name, o] of R) { const x = (platz + breit(o) / 2 - n / 2) * 1.35; platz += breit(o); D.L.push(figwNeu(G, o, x, y, v - 0.96)); L.push([x, [[name, ""]]]); } figwLeiste(G, B, y - (k ? 0.23 : 0.17), v, L, 0.19); });
  return D; }
const figwAlleStep = (D, dt) => { for (const f of D.L) figwSteht(f, dt); };

// ---------- Platz 3: unterwegs ----------
// Gehwegplatten 50 x 50 cm, 4 x 4 Stueck je Bild
const figwPflaster = () => { const r = rng(64), t = canvasTex(1024, 1024, (c, w) => { const q = w / 4; c.fillStyle = "#6d6a64"; c.fillRect(0, 0, w, w); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const v = 150 + r() * 26; c.fillStyle = `rgb(${v | 0},${v - 2 | 0},${v - 8 | 0})`; c.fillRect(i * q + 2.5, k * q + 2.5, q - 5, q - 5); c.fillStyle = "rgba(255,255,255,.10)"; c.fillRect(i * q + 2.5, k * q + 2.5, q - 5, 2.5); } for (let i = 0; i < 16000; i++) { c.fillStyle = r() < 0.55 ? "rgba(60,58,54,.16)" : "rgba(245,242,235,.14)"; const s = 1 + r() * 2.2; c.fillRect(r() * w, r() * w, s, s); } }, 0.5, 0.5); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92, vertexColors: true }); };
const FIGW_PLATZ = { b: 8, t: 6, y: 0.12 };
function figwPlatz(G) { const { b: B, t: T, y } = FIGW_PLATZ, b = g2Bau(62), M = b.M, r = b.r, X = FIGW.x.platz, Z = FIGW.z, D = { L: [], dinge: new THREE.Group() }, kreis = (x, z, q, h) => werkKreis(X + x, Z + z, q, h, 0);
  { const f = g2Bau(63); f.wuerfel(figwPflaster(), -B, B, 0, y, -T, T); for (const [x0, x1, z0, z1] of [[-B - 0.18, B + 0.18, T, T + 0.18], [-B - 0.18, B + 0.18, -T - 0.18, -T], [-B - 0.18, -B, -T, T], [B, B + 0.18, -T, T]]) f.wuerfel(M.steinGrau, x0, x1, 0, y + 0.02, z0, z1); f.fertig(G); }
  // Baumtrog in der Mitte, Kuebel, Baenke, Saeulen, Laternen
  const busch = (x, z, y0, q, n) => { for (let i = 0; i < n; i++) { const w = r() * 6.283, a = Math.sqrt(r()) * q, h = r(); b.put(M.laub, new THREE.IcosahedronGeometry(q * (0.26 + r() * 0.16), 1), x + Math.cos(w) * a * (1 - h * 0.4), y0 + h * q * 0.95, z + Math.sin(w) * a * (1 - h * 0.4), r() * 3, r() * 3, 0, 1, 0.62 + 0.5 * h); } };
  b.put(M.stein, mbDreh([[0.001, 0], [1.12, 0], [1.12, 0.06], [1.02, 0.1], [1.02, 0.44], [1.12, 0.48], [1.12, 0.56], [0.94, 0.56], [0.94, 0.44], [0.001, 0.44]], "y", 32), 0, y, 0); b.put(M.schwarz, new THREE.CircleGeometry(0.94, 28).rotateX(-Math.PI / 2), 0, y + 0.47, 0); busch(0, 0, y + 0.6, 0.72, 46); kreis(0, 0, 1.12, 1.4);
  for (const [x, z] of [[-6.9, -4.9], [6.9, -4.9], [-6.9, 4.9], [6.9, 4.9]]) { b.put(M.kupfer, mbDreh([[0.001, 0], [0.3, 0], [0.34, 0.05], [0.42, 0.55], [0.46, 0.58], [0.46, 0.64], [0.38, 0.64], [0.38, 0.56], [0.001, 0.56]], "y", 20), x, y, z); busch(x, z, y + 0.66, 0.36, 20); kreis(x, z, 0.46, 1.4); }
  for (const [x, z, h] of [[-3.6, -4.6, 0], [3.6, -4.6, 0], [0, 4.2, Math.PI], [-5.6, 0.2, Math.PI / 2]]) { const c = Math.cos(h), s = Math.sin(h), P = (u, w) => [x + u * c + w * s, z - u * s + w * c];   // Bank 1,7 m, Lehne hinten
    for (const u of [-0.7, 0.7]) { const [p, q] = P(u, 0); b.put(M.eisen, new THREE.BoxGeometry(0.06, 0.4, 0.42), p, y + 0.2, q, 0, h); const [p1, q1] = P(u, -0.22); b.put(M.eisen, new THREE.BoxGeometry(0.06, 0.5, 0.05), p1, y + 0.63, q1, 0, h); }
    for (const [w, hh, br, di] of [[-0.14, 0.42, 0.12, 0.035], [0, 0.42, 0.12, 0.035], [0.14, 0.42, 0.12, 0.035], [-0.185, 0.62, 0.035, 0.1], [-0.185, 0.78, 0.035, 0.1]]) { const [p, q] = P(0, w); b.put(M.holz, new THREE.BoxGeometry(1.7, di, br), p, y + hh, q, 0, h); } for (const u of [-0.55, 0, 0.55]) { const [p, q] = P(u, -0.02); kreis(p, q, 0.28, 0.95); } }
  for (const [x, z] of [[-4.3, -2.3], [4.3, -2.3]]) { b.put(M.stein, mbDreh([[0.001, 0], [0.42, 0], [0.42, 0.12], [0.34, 0.18], [0.3, 0.26], [0.27, 0.4], [0.24, 2.5], [0.27, 2.56], [0.36, 2.66], [0.36, 2.78], [0.001, 2.78]], "y", 24), x, y, z); b.put(M.bronze, new THREE.SphereGeometry(0.26, 20, 14), x, y + 3.0, z); kreis(x, z, 0.42, 3); }
  for (const x of [-7.4, 7.4]) { b.put(M.eisen, mbDreh([[0.001, 0], [0.2, 0], [0.2, 0.1], [0.12, 0.26], [0.08, 0.8], [0.05, 0.95], [0.045, 3.5], [0.08, 3.6], [0.001, 3.62]], "y", 12), x, y, 0); b.put(M.licht, new THREE.SphereGeometry(0.2, 16, 12), x, y + 3.8, 0); b.put(M.eisen, new THREE.ConeGeometry(0.17, 0.14, 12), x, y + 4.02, 0); kreis(x, 0, 0.2, 4); }
  b.fertig(D.dinge); WKB.felder.push({ boden: (px, pz) => Math.abs(px - X) < B + 0.18 && Math.abs(pz - Z) < T + 0.18 ? y : null });
  // Wege: gerechnet in den Massen des Platzes (Mitte 0/0), die Dinge liest FIG2.umgebungLesen aus den Netzen ab, darum erst danach einhaengen
  const W = D.leute = FIG2.leuteBauen([-B + 0.35, -T + 0.35, B - 0.35, T - 0.35]); W.einrichten({ moebel: FIG2.umgebungLesen(D.dinge).moebel }); G.add(D.dinge);
  const Q = FIG2, wer = [Q.DIAMANT, Q.LEIBWAECHTER[0], Q.LEIBWAECHTER[1], Q.VIPS[2], Q.VIPS[3], Q.VIPS[5], ...[1, 2, 5, 7, 11, 12, 19].map(i => Q.GAESTE[i]), Q.GELDEINTREIBER[0], Q.PERSONAL.security[0]];
  wer.forEach((o, i) => { const f = figwNeu(G, o, 0, y, 0, r() * 6.283); f.ort = figwZiel(W, r) || { x: -7 + i, z: -5.4 }; f.tempo = 1.35 * (o.tempo || 1) * (0.94 + r() * 0.12); f.warte = 0.4 + r() * 5; f.blick = f.g.rotation.y; W.schicken(f, [f.ort], { gleich: true }); f.g.position.set(f.ort.x, y, f.ort.z); D.L.push(f); });
  D.L[1].chef = D.L[2].chef = D.L[0]; D.ich = { ort: { x: 0, z: 0 } }; return D; }
const figwZiel = (W, r = Math.random) => { for (let k = 0; k < 40; k++) { const p = { x: (r() * 2 - 1) * (FIGW_PLATZ.b - 0.7), z: (r() * 2 - 1) * (FIGW_PLATZ.t - 0.7) }; if (W.frei(p)) return p; } return null; };
function figwPlatzStep(D, dt) { const W = D.leute, P = D.L, ich = D.ich;
  // wer zu Fuss auf dem Platz ist, dem weichen sie aus
  const px = typeof PERSON !== "undefined" ? PERSON.pos.x - FIGW.x.platz : 99, pz = typeof PERSON !== "undefined" ? PERSON.pos.z - FIGW.z : 99, drin = modus === "person" && Math.abs(px) < FIGW_PLATZ.b + 0.6 && Math.abs(pz) < FIGW_PLATZ.t + 0.6;
  if (drin) { if (!ich.da || Math.hypot(ich.ort.x - px, ich.ort.z - pz) > 0.25) { ich.ort = { x: px, z: pz }; W.anhalten(ich); } } else if (ich.da) W.entfernen(ich);
  for (const f of P) { if (f.unterwegs || f.chef) continue; f.warte -= dt; if (f.warte > 0) continue; const z = figwZiel(W); f.warte = 2 + Math.random() * 7; if (!z) continue; f.blick = Math.random() * 6.283; W.schicken(f, [z]);
    P.filter(w => w.chef === f).forEach((w, i) => { const q = { x: z.x + (i ? 0.85 : -0.85), z: z.z - 0.75 }; if (W.frei(q)) { w.blick = f.blick; W.schicken(w, [q]); } }); }   // Leibwaechter gehen mit
  W.schritt(dt); for (const f of P) { f.g.position.x = f.ort.x; f.g.position.z = f.ort.z; figwDreh(f.g, f.unterwegs ? f.richtung ?? f.g.rotation.y : f.blick, dt); f.dreh = f.g.rotation.y; FIG2.haltung(f, dt, { laeuft: f.unterwegs ? f.laeuft : 0, art: f.art }); } }

// ---------- Bauen, zeigen, bewegen ----------
const FIGW_BAU = { paar: [figwPaar, figwPaarStep], alle: [figwAlle, figwAlleStep], platz: [figwPlatz, figwPlatzStep] };
function figwBauen(k) { if (FIGW.da[k]) return FIGW.da[k]; const t0 = performance.now(), G = new THREE.Group(); G.name = FIGW_NAME[k]; G.position.set(FIGW.x[k], 0, FIGW.z); G.userData.dynamic = true; scene.add(G); G.updateMatrixWorld(true); const D = FIGW_BAU[k][0](G); D.g = G; D.ms = Math.round(performance.now() - t0);
  if (k === "platz") werkTafel("FIGUREN 2", "unterwegs", FIGW.x.platz, FIGW.z - FIGW_PLATZ.t - 1.4, 0, true, 5); return FIGW.da[k] = D; }
{ const st = figurStep; figurStep = function (dt) { st(dt); for (const k in FIGW.da) { const D = FIGW.da[k], d = Math.hypot(camera.position.x - FIGW.x[k], camera.position.z - FIGW.z); D.g.visible = d < FIGW.fern; D.g.matrixWorldAutoUpdate = d < FIGW.nah; if (d < FIGW.nah) FIGW_BAU[k][1](D, dt); } }; }   // figur.js, je Bild aus tresorStep; weit weg kostet es nichts
// zu Fuss nicht durch die Leute hindurch (0,42 m Abstand)
{ const st = personStep; personStep = function (dt) { const p = PERSON.pos; for (const k in FIGW.da) { if (Math.hypot(p.x - FIGW.x[k], p.z - FIGW.z) > 14) continue; const D = FIGW.da[k]; for (const { g } of D.paare ? [...D.L, ...D.paare.flatMap(P => [P.a, P.n])] : D.L) { const x = FIGW.x[k] + g.position.x, z = FIGW.z + g.position.z, d = Math.hypot(p.x - x, p.z - z); if (d < 0.42 && d > 1e-4 && Math.abs(p.y - g.position.y) < 1.5) { p.x = x + (p.x - x) / d * 0.42; p.z = z + (p.z - z) / d * 0.42; } } } st(dt); }; }
const figwJe = (L, alt) => { const Z = L.filter(f => !!f.alt === alt).map(f => werkZahl(f.g)), m = q => Z.reduce((n, z) => n + z[q], 0) / Z.length; return [Math.round(m("netze")), String(Math.round(m("dreiecke") / 100) / 10).replace(".", ",") + " Tsd."]; };
async function figwZeigen(k) { if (modus !== "orbit") setModus("orbit"); $info.innerHTML = "<div class=\"note\">Figuren werden gebaut …</div>"; await new Promise(r => setTimeout(r, 30)); let D;
  try { D = figwBauen(k); } catch (e) { console.error("Figuren 2:", e); $info.innerHTML = "<div class=\"note\">Figuren konnten nicht gebaut werden: " + String(e.message || e) + "</div>"; return; }
  // so weit weg, dass die ganze Breite rechts neben dem Bedienfeld ins Bild passt (Bildwinkel 45 Grad: Hoehe = 0,828 x Abstand); am Handy liegt es oben, dann rutscht das Bild nach unten
  const Z = FIGW.z, feld = innerWidth > 680 ? 324 : 0, [w, y, dz, h] = { paar: [15.8, 1.75, -0.8, 3.2], alle: [15.4, 2.1, -1.6, 4.6], platz: [15.2, 0.9, 0.4, 5.4] }[k], d = Math.max(9, w / (0.828 * Math.min(1.9, Math.max(0.8, (innerWidth - feld) / innerHeight)))), X = FIGW.x[k] - 0.414 * d * feld / innerHeight, auf = feld ? 0 : 0.19 * d;
  controls.minDistance = 0.8; schauLicht(new THREE.Vector3(FIGW.x[k], 1, Z - (k === "alle" ? 3 : 0)), 14); controls.target.set(X, y + auf, Z + dz); camera.position.set(X, h + auf, Z + dz + d); controls.update();
  const neu = figwJe(D.L, false), note = t => "<div class=\"note\">" + t + " <button type=\"button\" data-figw=\"" + k + "\">Zu Fuss davor</button></div>";
  if (k === "paar") { const alt = figwJe(D.L, true); $info.innerHTML = "<table><tr><td></td><td><b>alt</b></td><td><b>neu</b></td></tr><tr><td>Teile je Figur</td><td>" + alt[0] + "</td><td>" + neu[0] + "</td></tr><tr><td>Dreiecke je Figur</td><td>" + alt[1] + "</td><td>" + neu[1] + "</td></tr><tr><td>Arten Kleidung</td><td>1</td><td>9</td></tr><tr><td>Frisuren</td><td>4</td><td>11</td></tr></table>" + note("Je Paar links alt, rechts neu (aus dem Casino Tycoon). Davor gehen zwei Paare mit 1,4 m/s auf und ab. Rennen und Springen können die neuen noch nicht."); return; }
  $info.innerHTML = "<table><tr><td>Figuren</td><td>" + D.L.length + "</td></tr><tr><td>Teile je Figur</td><td>" + neu[0] + "</td></tr><tr><td>Dreiecke je Figur</td><td>" + neu[1] + "</td></tr></table>" + note(k === "alle" ? "Von vorne nach hinten: VIPs, Personal, Leibwächter und Geldeintreiber, Gäste. Näher heran mit dem Mausrad." : "Sie weichen einander, den Bänken und dir aus. Die Leibwächter folgen dem Diamant-VIP."); }
$info.addEventListener("click", e => { const b = e.target.closest?.("[data-figw]"); if (b) figwHin(b.dataset.figw); });
function figwHin(k) { figwBauen(k); wkAlsPerson({ x: FIGW.x[k], y: 0.05, z: FIGW.z + { paar: 5.2, alle: 5.4, platz: 8.2 }[k], yaw: 0 }); }
// Auswahl oben, nach den Gebaeuden; naeher heran als bei den Fahrzeugen (die behalten 2 m)
{ const og = document.createElement("optgroup"), alt = pick.onchange; og.label = "Figuren (alt und neu)"; for (const k in FIGW_NAME) { const o = document.createElement("option"); o.value = "figw:" + k; o.textContent = FIGW_NAME[k]; og.appendChild(o); } pick.insertBefore(og, pick.children[2]); pick.onchange = () => { controls.minDistance = 2; alt(); }; }
