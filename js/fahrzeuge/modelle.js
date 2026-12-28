// Batverse – Fahrzeuge: Modelle (Tumbler, Rolls-Royce, G-Klasse, Nachtfalke, Motorrad, Batpod, Gemini, ChatGPT GPT-6, DeepSeek), Werte (Aufstellung in der Welt: aufstellung.js)
// Teil der Seite sachen/batverse/ (klassisches Skript, Reihenfolge in index.html; gemeinsame Namen ueber den globalen Bereich)
"use strict";

// ===================== Fahrzeuge (D1, erweitert 2026-11-08) =====================
// Mehrere fahrbare Fahrzeuge mit gemeinsamer Steuerung: Tumbler (Garage-Platz 1, mit Sprung), Rolls-Royce (Plaetze 3, 4, 6, 7, 9, je eigene
// Farbe), schwarzer Tumbler und Motorrad auf der drehenden Tiefgarage in der Batcave (drehen mit, auch beim Fahren), Batpod beim Batcomputer.
// E in der Naehe = ins naechste Fahrzeug einsteigen, im Fahrzeug E = aussteigen. W/S Gas/Bremse (rueckwaerts), A/D lenken,
// Leertaste = Sprung mit Schub (nur Tumbler, ab 50 km/h), V = Kamera hinten/Fahrersicht, R = zuruecksetzen, L = Autoaufzug rufen/fahren,
// 1-3 = Halt im Autoaufzug. Kollision wie beim Laufen (Quader, Kreise, Tore, Leitplanken), Kreise fuer die Karosserie (je Fahrzeug).
// Das aktive Fahrzeug ist CAR; die Hilfsfunktionen arbeiten auf CAR (fuer geparkte Fahrzeuge wird CAR in carFrame kurz umgesetzt).
const speedEl = (() => { const d = document.createElement("div"); d.id = "car-speed"; d.hidden = true;
  d.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:6;padding:6px 14px;border-radius:999px;background:rgba(10,12,16,.72);color:#f4f4f0;font:600 15px system-ui,sans-serif;pointer-events:none";
  document.body.appendChild(d); return d; })();
// Nitro-Leiste (Nachtfalke, Nicolas 2026-11-09): zeigt den Vorrat, laedt sichtbar nach (orange solange gesperrt), nur im Auto (body.car)
const nitroEl = (() => { const d = document.createElement("div"); d.id = "car-nitro"; d.hidden = true; d.innerHTML = "<span>NITRO</span><i><b></b></i>"; document.body.appendChild(d); return d; })();
const VEH = [];
let CAR = null;
// Profil in (vorne, hoch) -> Netz: Breite entlang x, vorne = -z
const prismIn = (g, pts, w, m, x = 0) => {
  const sh = new THREE.Shape(); pts.forEach(([f, y], i) => i ? sh.lineTo(f, y) : sh.moveTo(f, y));
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x - w / 2, 0, 0), m);
  g.add(mesh); return mesh;
};
const boxIn = (g, x0, x1, y0, y1, z0, z1, m) => B(Math.min(x0, x1), Math.max(x0, x1), Math.min(y0, y1), Math.max(y0, y1), Math.min(z0, z1), Math.max(z0, z1), m, false, g);   // Grenzen in beliebiger Reihenfolge (sonst Innenseiten sichtbar, Review 2026-12-24)
// Fensterglas (dunkel, deckend) mit Kennzeichen: in der Fahrersicht (V) blendet scheibenAus die eigenen Scheiben aus (vorher sah man bei 18 Fahrzeugen nur Schwarz, Review 2026-12-24)
const Glas = (color, o = {}) => { const m = M(color, o); m.userData.glas = 1; return m; };
function scheibenAus(C, aus) { if (!!C.scheibenWeg === aus) return; C.scheibenWeg = aus; C.g.traverse(o => { if (o.isMesh && o.material && o.material.userData && o.material.userData.glas) o.visible = !aus; }); }
// Steht jemand bei (x, z) neben den Tueren des Fahrzeugs A (spec.tuerHeck: hinter den Hecktueren)? Spiel (nahfern.js) und Werkstatt (tuerStep)
const tuerNah = (A, x, z) => { const dx = x - A.x, dz = z - A.z, c = Math.cos(A.h), n = Math.sin(A.h), q = Math.abs(dx * c - dz * n), l = dx * n + dz * c; return A.spec && A.spec.tuerHeck ? q < 1.6 && l > 2.4 && l < 5 : q > 0.8 && q < 2.7 && l > -1.8 && l < 1.5; };
const meshIn = (g, geo, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); return o; };
// Feste Teile eines Fahrzeugs je Material zu einem Netz zusammenfassen (Fahrzeuge sind "dynamisch" und werden sonst nicht zusammengefasst). Gleich aussehende Materialien
// (nicht leuchtend, nicht durchsichtig) zaehlen als eines, weil viele Teile ihr Material selbst anlegen (Review 2026-12-24: 19 Fahrzeuge brauchten 1893 Zeichenaufrufe)
const matArt = m => !m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.transparent || m.emissive.getHex() ? m.uuid : [m.color.getHex(), m.roughness, m.metalness, m.flatShading, m.side, m.map ? m.map.uuid : 0, m.normalMap ? m.normalMap.uuid : 0, m.userData.glas || 0, m.polygonOffset ? m.polygonOffsetFactor : 0, m.vertexColors, m.alphaTest].join();
// Netze einer drehenden Gruppe (Rad mit Kappe, Muttern, Speichen) je Material zusammenfassen: 2 bis 5 statt bis zu 13 Netze je Rad
function radBuendeln(spin) { spin.updateMatrixWorld(true); const inv = spin.matrixWorld.clone().invert(), by = new Map(), P = []; spin.traverse(o => { if (o.isMesh) P.push(o); });
  for (const o of P) { const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(inv.clone().multiply(o.matrixWorld)); for (const k of Object.keys(q.attributes)) if (!["position", "normal", "uv"].includes(k)) q.deleteAttribute(k);
    if (!q.attributes.uv) q.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); q.clearGroups(); const a = matArt(o.material), e = by.get(a) || by.set(a, { m: o.material, L: [], s: false }).get(a); e.L.push(q); e.s = e.s || o.castShadow; }
  spin.clear(); for (const { m, L, s } of by.values()) { const o = new THREE.Mesh(mergeGeometries(L, false), m); o.castShadow = s; spin.add(o); } }
function mergeStatic(g) {
  const byMat = new Map(), keep = [];
  for (const o of [...g.children]) {
    if (!o.isMesh) { keep.push(o); continue; }
    o.updateMatrix();
    const gg = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); gg.applyMatrix4(o.matrix);
    for (const k of Object.keys(gg.attributes)) if (!["position", "normal", "uv"].includes(k)) gg.deleteAttribute(k);
    if (!gg.attributes.uv) gg.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(gg.attributes.position.count * 2), 2));
    gg.clearGroups();
    const art = matArt(o.material); if (!byMat.has(art)) byMat.set(art, { m: o.material, L: [] }); byMat.get(art).L.push(gg);
  }
  g.clear(); for (const o of keep) g.add(o);
  for (const { m, L } of byMat.values()) { const mm = new THREE.Mesh(mergeGeometries(L, false), m); mm.castShadow = true; mm.receiveShadow = true; g.add(mm); }
}
// Reifen mit runden Schultern (Nicolas 2026-11-08: "von vorne runder", gilt fuer alle und kuenftige Fahrzeuge): Profil (Radius, Achse)
// von der Flanke (0,6 r) ueber eine Viertelkreis-Schulter zur Laufflaeche und zurueck, um die Achse gedreht. Achse entlang x.
function roundTireGeo(r, w, seg = 24) {
  const sh = Math.min(w * 0.3, r * 0.3), hw = w / 2, prof = [new THREE.Vector2(r * 0.6, -hw + 0.01)];
  for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2; prof.push(new THREE.Vector2(r - sh + sh * Math.sin(a), -hw + sh - sh * Math.cos(a))); }
  for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2; prof.push(new THREE.Vector2(r - sh + sh * Math.cos(a), hw - sh + sh * Math.sin(a))); }
  prof.push(new THREE.Vector2(r * 0.6, hw - 0.01));
  return new THREE.LatheGeometry(prof, Math.max(16, seg)).rotateZ(Math.PI / 2);
}
// ---- Abgestellte Motorraeder lehnen auf dem Seitenstaender (Nicolas 2026-12-28: "sollen sie leicht in die seite geneigt sein auf der das abstell bein ist - ausnahmen sind moderne motoraeder welche kein abstellbein
// haben und die die ganz dicke reifen haben zb nashorn rabe und batpod"): spec.staender = Schraeglage nach links in rad, ohne Angabe steht es gerade. Der Staender ist eine Gruppe mit userData.staender
// (1 = klappt das Modell selbst, 2 = einfacher von hier, klappt in fahrgefuehl.js). bikeStand kuerzt ihn einmal so, dass sein Fuss bei dieser Schraeglage auf dem Boden steht
const parkLage = sp => sp && sp.bike && sp.staender || 0;
function bikeStand(g, sp) { if (g.userData.stand !== undefined) return g.userData.stand; let S = null; g.traverse(o => { if (!S && o.userData.staender) S = o; }); g.userData.stand = S; const w = parkLage(sp); if (!S || !w) return S; S.updateMatrix(); const v = new THREE.Vector3(), M = new THREE.Matrix4(); let y = 9, x = 0; S.traverse(o => { if (!o.isMesh) return; M.identity(); for (let q = o; q !== S.parent; q = q.parent) { q.updateMatrix(); M.premultiply(q.matrix); } const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); if (v.y < y) { y = v.y; x = v.x; } } });
  const k = g.scale.y || 1, ziel = (0.002 + Math.abs(x * k) * Math.tan(w) - 0.006) / k; S.scale.y = Math.max(0.6, Math.min(1.25, (S.position.y - ziel) / (S.position.y - y))); return S; }
// Einfacher Seitenstaender: Gelenk p = [x, y, z] links am Rahmen, Fuss weit m neben der Mitte und vor m weiter vorne
function bikeStaender(g, p, weit, mat, vor = -0.09) { const S = new THREE.Group(), a = new THREE.Vector3(), b = new THREE.Vector3(-weit - p[0], 0.02 - p[1], vor), l = b.length(), st = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0115, l, 10).translate(0, l / 2, 0), mat), fu = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.008, 0.075), mat); st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().normalize()); fu.position.copy(b).add(a.set(-0.012, -0.006, 0)); for (const o of [st, fu]) { o.castShadow = true; S.add(o); } S.position.set(...p); S.userData.staender = 2; g.add(S); return S; }
// Rad: Reifen (+ Stollen) als ein Netz, Felge extra; piv lenkt (Vorderrad), spin dreht
function addWheel(g, x, z, r, w, front, tireM, rimM, lugs = 0, seg = 16) {
  const piv = new THREE.Group(); piv.position.set(x, r, z); g.add(piv);
  const spin = new THREE.Group(); piv.add(spin);
  const parts = [(q => q.index ? q.toNonIndexed() : q)(roundTireGeo(r, w, seg))];
  for (let k = 0; k < lugs; k++) { const a = k / lugs * Math.PI * 2, b = new THREE.BoxGeometry(w * 0.82, 0.07, r * 0.25).rotateX(-a).translate(0, Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97).toNonIndexed(); parts.push(b); }   // Stollen nur auf der Laufflaeche
  for (const p of parts) { for (const k of Object.keys(p.attributes)) if (!["position", "normal", "uv"].includes(k)) p.deleteAttribute(k); p.clearGroups(); }
  const t = new THREE.Mesh(mergeGeometries(parts, false), tireM); t.castShadow = true; spin.add(t);
  spin.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.64, r * 0.64, w + 0.02, 24).rotateZ(Math.PI / 2), rimM));   // Felge rund (Nicolas: bei 8 Ecken sah man neben der Felge den Boden)
  return { piv, spin, r, front };
}
// ---- Tumbler: schwarz, kantig, breite Front mit Vorderraedern unter Kotfluegeln, sehr grosse Hinterraeder, Duesen hinten ----
function buildTumbler(bodyCol, armorCol) {
  const g = new THREE.Group();
  const body = M(bodyCol, { roughness: 0.62, metalness: 0.3, flatShading: true }), armor = M(armorCol, { roughness: 0.85, metalness: 0.2, flatShading: true });
  const tireM = M(0x101010, { roughness: 0.95, flatShading: true }), rimM = M(0x2b2e33, { metalness: 0.6, roughness: 0.45, flatShading: true });
  const glassM = Glas(0x07090c, { roughness: 0.08, metalness: 0.7 }), jetM = M(0x3a1a08, { emissive: 0xff6a10, emissiveIntensity: 0 }), nozM = M(0x2a2c30, { metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide });
  prismIn(g, [[2.35, 0.42], [2.45, 0.72], [2.15, 0.98], [1.0, 1.16], [0.35, 1.56], [-0.95, 1.62], [-1.95, 1.38], [-2.4, 1.12], [-2.45, 0.55], [-2.05, 0.32], [1.95, 0.32]], 1.3, body);   // Rumpf
  prismIn(g, [[0.4, 1.575], [0.35, 1.6], [-0.95, 1.66], [-1.2, 1.5], [0.2, 1.42]], 0.9, armor);                                  // Dachpanzer, endet an der Frontscheibe (lag vorher zu 80 % darueber; Review 2026-12-24)
  for (const [x, w] of [[0, 0.05], [-0.54, 0.08], [0.54, 0.08]]) prismIn(g, [[1.1, 1.18], [0.38, 1.59], [0.34, 1.54], [1.02, 1.13]], w, armor, x);   // Mittelsteg und Rahmen der Frontscheibe
  for (const sd of [-1, 1]) {
    prismIn(g, [[2.4, 0.5], [2.42, 0.86], [2.0, 1.04], [1.25, 1.02], [1.08, 0.62]], 0.5, body, sd * 1.0);                    // Kotfluegel vorne
    prismIn(g, [[2.3, 0.86], [1.95, 1.0], [1.3, 0.99], [1.6, 0.88]], 0.52, armor, sd * 1.0);
    boxIn(g, sd > 0 ? 0.62 : -0.78, sd > 0 ? 0.78 : -0.62, 0.62, 0.78, -2.05, -1.2, armor);                                // Querlenker zum Rumpf
    prismIn(g, [[0.9, 0.38], [0.9, 0.98], [-0.6, 1.08], [-1.0, 0.95], [-0.85, 0.38]], 0.22, armor, sd * 0.72);              // Seitenkasten
    boxIn(g, sd > 0 ? 0.645 : -0.66, sd > 0 ? 0.66 : -0.645, 1.2, 1.38, -0.75, 0.15, glassM);                             // Seitenfenster
    boxIn(g, sd * 1.0 - 0.22, sd * 1.0 + 0.22, 0.8, 0.88, -2.44, -2.41, mat.glow);                                         // Scheinwerfer
    boxIn(g, sd * 0.45 - 0.14, sd * 0.45 + 0.14, 0.95, 1.05, 2.42, 2.46, mat.glowRed);                                     // Ruecklicht
    boxIn(g, sd * 0.92 - 0.35, sd * 0.92 + 0.35, 1.12, 1.2, 0.9, 2.15, armor);                                              // Kotfluegel hinten (Panzerplatte)
  }
  boxIn(g, -1.3, 1.3, 0.3, 0.52, -2.62, -2.2, armor);                                                                      // breite Frontschuerze
  meshIn(g, new THREE.BoxGeometry(1.05, 0.03, 0.74), glassM, 0, 1.38, -0.68, -0.56);                                       // Frontscheibe
  for (const [x, y, r] of [[0, 0.95, 0.27], [-0.42, 0.62, 0.14], [0.42, 0.62, 0.14]]) {                                   // Duesen (gluehen beim Sprung)
    meshIn(g, new THREE.CylinderGeometry(r, r * 1.15, 0.4, 14, 1, true).rotateX(Math.PI / 2), nozM, x, y, 2.55);
    meshIn(g, new THREE.CircleGeometry(r * 0.95, 14), jetM, x, y, 2.45);
  }
  mergeStatic(g);
  // Raeder: vorne r 0,46 / 0,4 breit, hinten r 0,74 / 0,56 breit (Spur passt auf die Hebebuehne)
  const wheels = [addWheel(g, -1.0, -1.75, 0.46, 0.4, true, tireM, rimM, 7, 14), addWheel(g, 1.0, -1.75, 0.46, 0.4, true, tireM, rimM, 7, 14), addWheel(g, -0.95, 1.55, 0.74, 0.56, false, tireM, rimM, 7, 14), addWheel(g, 0.95, 1.55, 0.74, 0.56, false, tireM, rimM, 7, 14)];
  return { g, wheels, jetM };
}
// ---- Rolls-Royce (Stil Phantom): lange Haube, hoher Chromgrill, aufrechte Front, kurzer Hecküberhang, grosse Raeder ----
function buildRolls(col) {
  const g = new THREE.Group();
  const paint = M(col, { metalness: 0.55, roughness: 0.3 }), chrome = M(0xe8eaec, { metalness: 0.95, roughness: 0.12 }), glass = Glas(0x0b0e13, { roughness: 0.06, metalness: 0.8 });
  const tireM = M(0x141414, { roughness: 0.92 }), dark = M(0x1b1c1f, { roughness: 0.6, metalness: 0.3 }), rimM = M(0xdfe2e5, { metalness: 0.9, roughness: 0.2 });
  const grilleT = canvasTex(64, 64, (c, w, h) => { c.fillStyle = "#dfe2e5"; c.fillRect(0, 0, w, h); c.fillStyle = "#24262a"; for (let x = 2; x < w; x += 5) c.fillRect(x, 0, 3, h); }); grilleT.repeat.set(1, 1);
  const grille = M(0xffffff, { map: grilleT, metalness: 0.85, roughness: 0.25 });
  // Oberer Aufbau (volle Breite ab 0,76 m), unten schmaler Kern; Schweller und Ueberhaenge seitlich, Radhaeuser bleiben offen
  prismIn(g, [[3.05, 0.76], [2.98, 1.06], [1.2, 1.12], [0.45, 1.58], [-1.5, 1.63], [-2.3, 1.22], [-2.98, 1.08], [-3.05, 0.76]], 1.98, paint);
  boxIn(g, -0.7, 0.7, 0.3, 0.77, -3.0, 3.0, paint);
  for (const sd of [-1, 1]) {
    const x0 = sd > 0 ? 0.7 : -0.99, x1 = sd > 0 ? 0.99 : -0.7;
    for (const [z0, z1] of [[-3.04, -2.27], [-1.27, 1.27], [2.27, 3.04]]) boxIn(g, x0, x1, 0.34, 0.77, z0, z1, paint);
    boxIn(g, sd * 0.993 - 0.007, sd * 0.993 + 0.007, 1.17, 1.5, -0.42, 1.45, glass);                                   // Seitenfenster
    boxIn(g, sd * 0.996 - 0.005, sd * 0.996 + 0.005, 1.1, 1.13, -2.95, 2.95, chrome);                                  // Zierleiste
    boxIn(g, sd * 0.86 - 0.17, sd * 0.86 + 0.17, 0.8, 0.93, -3.08, -3.02, mat.glow);                                   // Scheinwerfer
    boxIn(g, sd * 0.82 - 0.12, sd * 0.82 + 0.12, 0.74, 1.02, 3.02, 3.08, mat.glowRed);                                 // Ruecklicht
    boxIn(g, sd * 1.07 - 0.08, sd * 1.07 + 0.08, 1.13, 1.25, -0.62, -0.44, paint);                                     // Spiegel
    boxIn(g, sd * 0.999 - 0.01, sd * 0.999 + 0.01, 0.98, 1.01, -0.1, 0.12, chrome);                                    // Tuergriffe
    boxIn(g, sd * 0.999 - 0.01, sd * 0.999 + 0.01, 0.98, 1.01, 1.05, 1.27, chrome);
  }
  meshIn(g, new THREE.BoxGeometry(1.8, 0.02, 0.88), glass, 0, 1.36, -0.83, -0.55);                                           // Frontscheibe
  meshIn(g, new THREE.BoxGeometry(1.7, 0.02, 0.9), glass, 0, 1.43, 1.9, 0.47);                                               // Heckscheibe
  boxIn(g, -0.36, 0.36, 0.5, 1.04, -3.13, -3.05, grille);                                                                    // Grill (Pantheon)
  boxIn(g, -0.41, 0.41, 1.04, 1.1, -3.14, -2.98, chrome); boxIn(g, -0.41, -0.36, 0.48, 1.04, -3.14, -3.03, chrome); boxIn(g, 0.36, 0.41, 0.48, 1.04, -3.14, -3.03, chrome);
  meshIn(g, new THREE.CylinderGeometry(0.018, 0.024, 0.07, 8), chrome, 0, 1.135, -3.0); meshIn(g, new THREE.BoxGeometry(0.03, 0.09, 0.07), chrome, 0, 1.2, -2.99, 0.5);   // Kuehlerfigur
  boxIn(g, -1.0, 1.0, 0.36, 0.47, -3.14, -3.02, chrome); boxIn(g, -1.0, 1.0, 0.36, 0.47, 3.02, 3.12, chrome);                // Stossstangen
  boxIn(g, -0.95, 0.95, 0.2, 0.34, -2.8, 2.8, dark);                                                                         // Unterboden
  mergeStatic(g);
  const wheels = [[-0.86, -1.78, true], [0.86, -1.78, true], [-0.86, 1.78, false], [0.86, 1.78, false]].map(([x, z, f]) => addWheel(g, x, z, 0.43, 0.3, f, tireM, rimM, 0, 22));
  return { g, wheels };
}
// ---- Motorrad: sportliches Naked Bike (Tank, Sitzbank, Motorblock, Auspuff, Gabel, Lenker, Scheinwerfer) ----
function buildBike(col) {
  const g = new THREE.Group();
  const paint = M(col, { metalness: 0.5, roughness: 0.32 }), black = M(0x141517, { roughness: 0.7 }), metal = M(0x8d9298, { metalness: 0.85, roughness: 0.3 }), chrome = M(0xe8eaec, { metalness: 0.95, roughness: 0.12 });
  const tireM = M(0x121212, { roughness: 0.9 }), rimM = M(0x2a2c30, { metalness: 0.6, roughness: 0.4 });
  prismIn(g, [[0.42, 0.72], [0.36, 0.97], [0.0, 1.0], [-0.22, 0.92], [-0.18, 0.72]], 0.36, paint);                           // Tank
  prismIn(g, [[-0.15, 0.86], [-0.2, 0.92], [-0.7, 0.92], [-0.95, 1.02], [-1.0, 0.96], [-0.7, 0.84]], 0.28, black);            // Sitzbank
  prismIn(g, [[-0.85, 0.9], [-1.05, 1.02], [-1.12, 0.98], [-0.9, 0.82]], 0.22, paint);                                       // Heckbuerzel
  prismIn(g, [[0.55, 0.62], [0.45, 0.78], [-0.65, 0.88], [-0.75, 0.74], [0.35, 0.5]], 0.14, metal);                         // Rahmen
  prismIn(g, [[0.38, 0.28], [0.42, 0.62], [-0.2, 0.7], [-0.3, 0.3]], 0.42, metal);                                           // Motorblock
  meshIn(g, new THREE.CylinderGeometry(0.055, 0.065, 0.85, 10).rotateX(Math.PI / 2), chrome, 0.2, 0.36, 0.42);               // Auspuff
  for (const sd of [-1, 1]) meshIn(g, new THREE.CylinderGeometry(0.03, 0.03, 0.8, 8), chrome, sd * 0.1, 0.66, -0.6, 0.38);   // Gabel
  boxIn(g, -0.38, 0.38, 1.02, 1.05, -0.5, -0.46, black);                                                                     // Lenker
  meshIn(g, new THREE.CylinderGeometry(0.1, 0.1, 0.08, 14).rotateX(Math.PI / 2), mat.glow, 0, 0.93, -0.62); meshIn(g, new THREE.CylinderGeometry(0.075, 0.106, 0.13, 14).rotateX(Math.PI / 2), black, 0, 0.93, -0.545);   // Scheinwerfer mit Gehaeuse an der Gabel
  boxIn(g, -0.07, 0.07, 0.98, 1.02, 1.1, 1.13, mat.glowRed);                                                                // Ruecklicht
  { const bogen = (r, a) => [0.72 + Math.cos(a) * r, 0.31 + Math.sin(a) * r], W = Array.from({ length: 9 }, (_, k) => 0.75 + k * 0.23); prismIn(g, [...W.map(a => bogen(0.355, a)), ...W.slice().reverse().map(a => bogen(0.33, a))], 0.16, paint); }   // Kotfluegel vorne: Bogen ueber dem Rad (steckte vorher darin; Review 2026-12-24)
  for (const sd of [-1, 1]) { boxAt(g, 0.035, 0.06, 0.5, metal, sd * 0.125, 0.375, 0.485, 0.21); meshIn(g, new THREE.CylinderGeometry(0.02, 0.02, 0.46, 8), chrome, sd * 0.13, 0.6, 0.46, 0.2); }   // Schwinge vom Motor zur Hinterradnabe, Federbeine
  meshIn(g, new THREE.CylinderGeometry(0.018, 0.018, 0.3, 8).rotateZ(Math.PI / 2), chrome, 0, 0.32, 0.72); meshIn(g, new THREE.CylinderGeometry(0.018, 0.018, 0.24, 8).rotateZ(Math.PI / 2), chrome, 0, 0.31, -0.72);   // Achsen
  mergeStatic(g);
  const wheels = [addWheel(g, 0, -0.72, 0.31, 0.12, true, tireM, rimM, 0, 20), addWheel(g, 0, 0.72, 0.32, 0.18, false, tireM, rimM, 0, 20)];
  bikeStaender(g, [-0.13, 0.3, 0.04], 0.3, black);
  return { g, wheels };
}
// ---- Batpod (Nicolas 2026-11-08, nach Fotos): zwei gleich grosse, sehr breite Stollenraeder weit auseinander, Schwingen links und rechts
// vom Rad (Nabenlenkung), duenner geschwungener Rahmen aus Rohren statt Block, kleiner Motor unten, Verkleidung ("Tank") steigt nach vorne an,
// Fahrer liegt flach, KEINE Platte ueber dem Vorderrad, Kanonengehaeuse neben dem Vorderrad mit langen Rohren weit nach vorne,
// Sitz hinten, offene Mechanik. Ganz schwarz, keine Duesen.
function buildBatpod() {
  const g = new THREE.Group();
  const body = M(0x111214, { metalness: 0.55, roughness: 0.38, flatShading: true }), matte = M(0x0a0b0c, { roughness: 0.85, flatShading: true });
  const gun = M(0x1e2024, { metalness: 0.75, roughness: 0.3, flatShading: true }), seatM = M(0x070708, { roughness: 0.95 });
  const tireM = M(0x0d0d0d, { roughness: 0.95, flatShading: true }), rimM = M(0x18191c, { metalness: 0.6, roughness: 0.4, flatShading: true });
  // Masse nach Fotos und Original (Nicolas: ca. 3,80 m lang): Radstand 2,36 m, Raeder r 0,42 und 0,56 breit,
  // Kanonen reichen ca. 1 m vor die Vorderradnabe -> von der Muendung bis hinter das Hinterrad 3,80 m
  const WZ = 1.18, WR = 0.42, TW = 0.56;
  // Rohr von p nach q (lokal: x quer, y hoch, z hinten)
  const tube = (p, q, r, m, seg = 8) => {
    const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), len = d.length();
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), m); o.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(o); return o;
  };
  const path = (pts, r, m) => { for (let k = 0; k < pts.length - 1; k++) { tube(pts[k], pts[k + 1], r, m); meshIn(g, new THREE.SphereGeometry(r, 8, 6), m, ...pts[k + 1]); } };
  // Rahmen: Mittelrohr geschwungen (vorne hoch, Mitte, hinten tief), zwei duenne Unterzuege
  path([[0, 0.62, -0.62], [0, 0.84, -0.25], [0, 0.8, 0.15], [0, 0.62, 0.45], [0, 0.5, 0.66]], 0.055, gun);
  for (const sd of [-1, 1]) path([[sd * 0.12, 0.5, -0.62], [sd * 0.13, 0.38, -0.2], [sd * 0.13, 0.36, 0.2], [sd * 0.12, 0.44, 0.66]], 0.032, matte);
  prismIn(g, [[0.25, 0.32], [0.3, 0.56], [-0.2, 0.6], [-0.32, 0.36]], 0.26, matte);                                    // kleiner Motor unten
  prismIn(g, [[0.62, 0.8], [0.95, 1.02], [0.76, 1.1], [0.1, 0.98], [-0.12, 0.93], [-0.2, 0.8], [-0.02, 0.76]], 0.36, body);   // Verkleidung ("Tank"), endet vor dem Sattel
  // Sattel (Nicolas, Foto): schmales flaches Polster hinter der Verkleidung, hinten leicht hochgezogen, auf einer Stuetze; ueber dem Hinterrad nichts
  prismIn(g, [[-0.14, 0.9], [-0.5, 0.92], [-0.6, 0.97], [-0.57, 1.0], [-0.48, 0.97], [-0.14, 0.96]], 0.24, seatM);
  tube([0, 0.78, 0.18], [0, 0.91, 0.36], 0.03, gun);
  for (const sd of [-1, 1]) {
    // Schwingen beidseits der Raeder (Nabenlenkung): vorne schraeg hoch zum Rahmen, hinten flach
    // Proportionen nach der Frontansicht (Nicolas): Reifen sehr breit (TW), Schwingen und Naben aussen daneben, Kanonen weit aussen
    const SA = sd * (TW / 2 + 0.06), GX = sd * (TW / 2 + 0.25);
    tube([SA, WR, -WZ], [sd * 0.2, 0.8, -0.42], 0.05, gun); tube([SA, WR - 0.06, -WZ + 0.1], [sd * 0.16, 0.5, -0.6], 0.03, matte);
    tube([SA, WR, WZ], [sd * 0.18, 0.56, 0.5], 0.05, gun); tube([SA, WR - 0.08, WZ - 0.1], [sd * 0.14, 0.4, 0.62], 0.03, matte);
    meshIn(g, new THREE.CylinderGeometry(0.12, 0.12, 0.09, 12).rotateZ(Math.PI / 2), gun, SA, WR, -WZ);                 // Nabendeckel
    meshIn(g, new THREE.CylinderGeometry(0.12, 0.12, 0.09, 12).rotateZ(Math.PI / 2), gun, SA, WR, WZ);
    // Kanonen: Achsstummel von der Nabe nach aussen, kantiges Gehaeuse, zwei lange Rohre schraeg nach vorne unten (mit Muendung)
    tube([SA, WR, -WZ], [GX, WR, -WZ], 0.06, gun);
    prismIn(g, [[0.85, 0.36], [0.95, 0.72], [1.5, 0.7], [1.6, 0.52], [1.5, 0.34]], 0.17, gun, GX);
    for (const [dx, y, r, l, dn] of [[0, 0.58, 0.04, 0.6, 0], [sd * -0.02, 0.4, 0.03, 0.42, 0]]) {   // Rohre waagrecht (Nicolas: zeigten nach unten)
      const p = [GX + dx, y, -1.55], q = [GX + dx, y - dn, -1.55 - l];
      tube(p, q, r, gun, 10);
      const e = 0.14 / l; tube([q[0] - (q[0] - p[0]) * e, q[1] - (q[1] - p[1]) * e, q[2] - (q[2] - p[2]) * e], [q[0] + (q[0] - p[0]) * e * 0.3, q[1] + (q[1] - p[1]) * e * 0.3, q[2] + (q[2] - p[2]) * e * 0.3], r * 1.7, gun, 10);   // Muendung
    }
    boxIn(g, GX - 0.05, GX + 0.05, 0.62, 0.66, -1.62, -1.59, mat.glow);                                                   // Scheinwerfer vorne am Gehaeuse
    // Griffe (Nicolas, Foto; keine Rueckspiegel): kurzer Ausleger vorne seitlich an der Verkleidung, Griff steht schraeg nach oben, Hebel davor
    tube([sd * 0.16, 0.98, -0.86], [sd * 0.32, 0.98, -0.9], 0.025, gun);
    tube([sd * 0.32, 0.94, -0.9], [sd * 0.37, 1.16, -0.84], 0.035, matte, 10);
    tube([sd * 0.34, 1.1, -0.9], [sd * 0.4, 1.0, -1.02], 0.008, gun);
    // offene Mechanik: Leitungen und Federbein an der Seite (bleiben vor dem Hinterrad)
    path([[sd * 0.18, 0.62, -0.5], [sd * 0.22, 0.55, -0.05], [sd * 0.2, 0.5, 0.4]], 0.016, matte);
    tube([sd * 0.16, 0.48, 0.3], [sd * 0.2, 0.72, 0.56], 0.04, gun);
  }
  mergeStatic(g);
  // Ballonreifen (runde Schultern kommen aus addWheel) mit feinem Blockprofil als Textur (Nicolas, Frontfoto); Felge kleiner, sitzt im Innern
  const wheels = [addWheel(g, 0, -WZ, WR, TW, true, tireM, rimM, 0, 40), addWheel(g, 0, WZ, WR, TW, false, tireM, rimM, 0, 40)];
  const tread = canvasTex(64, 64, (c, w, h) => { c.fillStyle = "#1a1a1a"; c.fillRect(0, 0, w, h); c.fillStyle = "#0a0a0a"; for (let k = 0; k < 4; k++) { c.fillRect(k * 16, 0, 2, h); c.fillRect(0, k * 16, w, 2); } });
  tread.repeat.set(44, 6);
  const balloonM = M(0x8a8a8a, { map: tread, roughness: 0.9 });
  for (const wh of wheels) { const [tire, rim] = wh.spin.children; tire.material = balloonM; rim.scale.set(0.85, 0.95, 0.95); }   // Felge schmaler als der Reifen, aber bis an den Reifen (vorher 5 cm Ring offen; Review 2026-12-24)
  return { g, wheels };
}

// Erste Fassung des heutigen BMW R 1300 Titan (Nicolas 2026-12-28; zweite: streetfighter2.js, neueste: titan.js), im Katalog unter "titan"
// ---- Boxer-Streetfighter (Nicolas 2026-11-10, Fotos Seite/schraeg; stilisiert, ohne Logos und Schriftzuege): Umriss nach dem Seitenfoto
// (1 px = 1,6 mm, Radstand 1,52 m): hoher flacher Tank in Carbon mit weissen Schraegstreifen, vorne schraeg abfallend, kleine Lampenmaske, flacher Sitz,
// kurzes hohes Heck, Boxermotor mit Zylindern seitlich heraus, zwei Endtoepfe links schraeg nach oben, blaue Gabel, dickes Hinterrad mit blauer
// 5-Speichen-Felge, Vorderrad schwarz. Profil-Koordinaten [f vorne, y hoch], vorne = -z
const SF_K = 1.15;
function buildStreetfighter() {
  const g = new THREE.Group();
  const carbon = M(0x1b1d21, { metalness: 0.5, roughness: 0.35, flatShading: true }), white = M(0xe9ecef, { roughness: 0.45 }), black = M(0x0e0f11, { roughness: 0.7 }), seatM = M(0x09090a, { roughness: 0.95 });
  const eng = M(0x5f646b, { metalness: 0.75, roughness: 0.35, flatShading: true }), blue = M(0x1f6fd8, { metalness: 0.75, roughness: 0.25 }), ti = M(0xb08a4a, { metalness: 0.85, roughness: 0.3 }), steel = M(0xb9bdc2, { metalness: 0.9, roughness: 0.22 });
  const tireM = M(0x111111, { roughness: 0.9 }), WF = 0.76, RF = 0.33, RR = 0.33;   // beide Raeder gleich gross (Nicolas)
  const tube = (p, q, r, m, seg = 10) => { const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), len = d.length(), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), m); o.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(o); return o; };
  const path = (pts, r, m) => { for (let k = 0; k < pts.length - 1; k++) { tube(pts[k], pts[k + 1], r, m); meshIn(g, new THREE.SphereGeometry(r, 10, 8), m, ...pts[k + 1]); } };
  const chai = (p, n = 2) => { for (let k = 0; k < n; k++) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]]; }); return p; };   // Ecken abrunden (Nicolas: zu eckig)
  const rp = (pts, w, m, b = 0.04) => { const sh = new THREE.Shape(); chai(pts).forEach(([f, y], i) => i ? sh.lineTo(f, y) : sh.moveTo(f, y)); const o = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: w - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.5, bevelSegments: 4 }).rotateY(Math.PI / 2).translate(-(w - 2 * b) / 2, 0, 0), m); g.add(o); return o; };   // Profil rund, Seitenkanten gerundet
  const P = (x, f, y) => [x, y, -f];                                                                                           // Punkt aus (quer, vorne, hoch)
  const tT = tabF([[0.61, 0.67], [0.5, 0.72], [0.42, 0.79], [0.33, 0.88], [0.22, 0.935], [0.1, 0.93], [0, 0.89], [-0.1, 0.82], [-0.22, 0.765]]), tW = tabF([[0.61, 0.08], [0.54, 0.17], [0.4, 0.225], [0.15, 0.235], [-0.1, 0.21], [-0.22, 0.15]]), tB = tabF([[0.61, 0.6], [0.4, 0.69], [-0.22, 0.6]]);   // Bauch steigt nach vorne steil an (Nicolas)   // Masse aus dem Seitenfoto; Oberlinie: Mulde am Sitz, Hoechstpunkt in der Tankmitte, vor dem Lenker schon unten (Nicolas, Skizze)   // Tank rund (Nicolas, Skizze/Foto)
  const tank = loftIn(g, Array.from({ length: 28 }, (_, k) => { const ff = 0.61 - k * 0.03, w = tW(ff), yt = tT(ff), yb = tB(ff), h = yt - yb; return [ff, [[0, yb], [w * 0.8, yb], [w, yb + 0.25 * h], [w, yb + 0.58 * h], [w * 0.88, yb + 0.84 * h], [w * 0.55, yt - 0.01], [0, yt]]]; }), carbon);
  { const rc = new THREE.Raycaster(), q = [], hit = (o, d, e) => { rc.set(o, d); const h = rc.intersectObject(tank)[0]; return h ? [h.point.x - d.x * e, h.point.y - d.y * e, h.point.z - d.z * e] : null; };   // weisse Streifen liegen auf der Woelbung
    const quad = (a, b, c, d) => { if (a && b && c && d) q.push(...a, ...b, ...c, ...a, ...c, ...d); };
    for (let k = 0; k < 7; k++) { const f0 = -0.1 + k * 0.09, N = 8;
      for (const sd of [-1, 1]) { const S = (t, u) => { const ff = f0 + u * 0.045 + t * 0.17, y = tT(f0) - 0.035 - t * (tT(f0) - tB(f0 + t * 0.17) - 0.06); return hit(new THREE.Vector3(sd, y, -ff), new THREE.Vector3(-sd, 0, 0), 0.004); };   // Seite: schraeg nach vorne unten
        for (let n = 0; n < N; n++) { const a = S(n / N, 0), b = S(n / N, 1), c = S((n + 1) / N, 1), d = S((n + 1) / N, 0); sd > 0 ? quad(a, d, c, b) : quad(a, b, c, d); } }
      const T = (t, u) => { const ff = f0 + u * 0.045, x = (t * 2 - 1) * tW(ff) * 0.86; return hit(new THREE.Vector3(x, 2, -ff), new THREE.Vector3(0, -1, 0), 0.004); };   // oben quer ueber den Tank
      for (let n = 0; n < N; n++) quad(T(n / N, 0), T((n + 1) / N, 0), T((n + 1) / N, 1), T(n / N, 1)); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(q, 3)); geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, M(0xe9ecef, { roughness: 0.45, side: THREE.DoubleSide }))); }
  rp([[0.3, 0.55], [0.5, 0.56], [0.56, 0.66], [0.34, 0.66]], 0.42, white, 0.04);                                            // weisse Seitenteile vorne unter dem Tank
  rp([[0.55, 0.69], [0.74, 0.71], [0.71, 0.78], [0.57, 0.84], [0.5, 0.82]], 0.22, carbon, 0.04);                             // Lampenmaske
  boxIn(g, -0.06, 0.06, 0.72, 0.755, -0.747, -0.74, mat.glow);                                                                 // Scheinwerfer (Schlitz)
  rp([[-0.18, 0.765], [-0.26, 0.74], [-0.34, 0.755], [-0.39, 0.8], [-0.37, 0.77], [-0.26, 0.71], [-0.18, 0.725]], 0.27, seatM, 0.035);   // Sitz: tief vorne, nach hinten schraeg hoch (Nicolas)                        // Sitz flach
  rp([[-0.2, 0.62], [-0.36, 0.58], [-0.5, 0.66], [-0.6, 0.77], [-0.6, 0.83], [-0.42, 0.855], [-0.37, 0.8], [-0.25, 0.75], [-0.2, 0.77]], 0.22, carbon, 0.05);   // Heck steigt nach hinten an                          // kurzes hohes Heck
  boxIn(g, -0.05, 0.05, 0.79, 0.815, 0.63, 0.637, mat.glowRed);                                                              // Ruecklicht
  rp([[-0.32, 0.22], [0.0, 0.19], [0.1, 0.24], [0.2, 0.36], [0.3, 0.52], [0.38, 0.64], [0.4, 0.7], [0.3, 0.7], [-0.2, 0.6], [-0.38, 0.54], [-0.34, 0.32]], 0.36, eng, 0.05);   // vorne im Bogen weggeschnitten, Vorderrad frei (Nicolas)   // Kasten (Motor, Seitenteile) genau im Umriss des Fotos (Nicolas): vorne senkrecht, unten flach, hinten schraeg hoch
  rp([[-0.22, 0.38], [0.06, 0.36], [0.16, 0.6], [-0.24, 0.6]], 0.39, black, 0.03);                                       // schwarze Seitenteile (Luftfilter)
  for (const sd of [-1, 1]) {
    meshIn(g, new THREE.CylinderGeometry(0.1, 0.11, 0.07, 16).rotateZ(Math.PI / 2), eng, sd * 0.2, 0.45, -0.22);            // Boxer-Zylinder, nur knapp seitlich (Nicolas: von oben nichts breit)
    boxAt(g, 0.04, 0.19, 0.24, black, sd * 0.25, 0.46, -0.23);      // Zylinderkopf, Deckel
    for (let k = 0; k < 4; k++) boxAt(g, 0.004, 0.012, 0.12, eng, sd * 0.202, 0.45 + k * 0.035, 0.03);                        // Gitter am Seitenteil
    tube(P(sd * 0.2, 0.42, 0.93), P(sd * 0.2, 0.564, 0.55), 0.03, blue); tube(P(sd * 0.2, 0.564, 0.55), P(sd * 0.2, 0.66, 0.33), 0.024, black);   // Gabel blau, unten schwarz
    meshIn(g, new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), blue, sd * 0.2, 0.95, -0.42);                                  // Gabelkappe
    tube(P(sd * 0.2, 0.44, 0.87), P(sd * 0.32, 0.41, 0.865), 0.021, black); tube(P(sd * 0.3, 0.415, 0.865), P(sd * 0.45, 0.39, 0.86), 0.03, seatM, 12); tube(P(sd * 0.3, 0.44, 0.875), P(sd * 0.43, 0.47, 0.87), 0.007, steel);   // Lenkerstummel, Griffe (14 cm, Nicolas: groesser), Hebel   // Lenkerstummel, Griff
  }
  meshIn(g, new THREE.BoxGeometry(0.48, 0.05, 0.12), black, 0, 0.91, -0.43);                                                   // obere Gabelbruecke
  path([P(-0.24, 0.15, 0.45), P(-0.2, 0.27, 0.3), P(-0.17, 0.24, 0.22), P(-0.16, 0.06, 0.2), P(-0.16, -0.17, 0.21), P(-0.17, -0.3, 0.27), P(-0.18, -0.32, 0.48), P(-0.19, -0.34, 0.6)], 0.032, ti);   // Auspuff nur links (Nicolas, Foto): vom Zylinderkopf nach vorne unten, unter dem Motor nach hinten, vor dem Hinterrad hoch
  tube(P(-0.19, -0.34, 0.6), P(-0.195, -0.37, 0.63), 0.04, ti); tube(P(-0.195, -0.37, 0.63), P(-0.195, -0.57, 0.78), 0.058, steel, 16); tube(P(-0.195, -0.57, 0.78), P(-0.195, -0.59, 0.795), 0.05, black, 16);   // ein Endtopf knapp unter und neben dem Sattel (Nicolas)
  tube(P(0.17, -0.1, 0.36), P(0.17, -WF, RR), 0.055, black); tube(P(0.17, -0.1, 0.36), P(0.1, 0.1, 0.4), 0.04, black);         // Einarm-Schwinge rechts
  { const X = -0.2, N = [[-0.08, 0.52], [-0.08, 0.36], [-0.24, 0.49], [-0.24, 0.35], [-0.38, 0.45], [-0.38, 0.33], [-0.54, 0.41], [-0.54, 0.31]], Q = ([f, y]) => P(X, f, y);   // flache Fachwerk-Strebe links vom Motor zur Hinterachse (Nicolas, Foto)
    for (const [u, v] of [[0, 2], [2, 4], [4, 6], [1, 3], [3, 5], [5, 7], [0, 1], [6, 7], [1, 2], [3, 4], [5, 6]]) tube(Q(N[u]), Q(N[v]), 0.016, black, 6);
    tube(Q(N[6]), P(X, -WF, RR + 0.04), 0.02, black, 6); tube(Q(N[7]), P(X, -WF, RR - 0.03), 0.02, black, 6);   // zur Achse
    boxAt(g, 0.03, 0.09, 0.12, steel, X - 0.01, 0.42, 0.62); meshIn(g, new THREE.CylinderGeometry(0.018, 0.018, 0.1, 8).rotateZ(Math.PI / 2), steel, X - 0.06, 0.43, 0.5); meshIn(g, new THREE.SphereGeometry(0.022, 8, 6), M(0xd0202a, { roughness: 0.4 }), X - 0.02, 0.36, 0.6); }   // Bremssattel-Halter, Fussraste, rote Schraube
  tube(P(0, 0.43, 0.8), P(0, 0.36, 0.56), 0.04, black); tube(P(0, -0.2, 0.7), P(0, -0.1, 0.4), 0.035, black);               // Rahmen
  mergeStatic(g); for (const o of g.children) o.scale.x = 0.82;                                                             // etwas duenner (Nicolas)
  const wheels = [addWheel(g, 0, -0.66, RF, 0.26, true, tireM, black, 0, 28), addWheel(g, 0, WF, RR, 0.26, false, tireM, black, 0, 28)];
  const discM = M(0xa9adb3, { metalness: 0.85, roughness: 0.3, side: THREE.DoubleSide });
  for (const [w, rimC, wd, discs] of [[wheels[0], black, 0.26, [-1, 1]], [wheels[1], blue, 0.26, [-1]]]) { w.spin.remove(w.spin.children[1]); const r = w.r;   // Felgen offen (Nicolas: man sieht durch): keine volle Scheibe
    w.spin.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.6, r * 0.6, wd - 0.02, 32, 1, true).rotateZ(Math.PI / 2), M(rimC.color.getHex(), { metalness: 0.75, roughness: 0.3, side: THREE.DoubleSide })));   // Felgenbett
    for (const sx of discs) { const d = new THREE.Mesh(new THREE.RingGeometry(r * 0.22, r * (discs.length > 1 ? 0.5 : 0.42), 28).rotateY(Math.PI / 2), discM); d.position.x = sx * 0.06; w.spin.add(d); }   // Bremsscheibe als Ring
    for (const sx of [-1, 1]) {                // je Seite: 5 Speichen, Ring, Nabe
    const F = new THREE.Group(); F.position.x = sx * (wd / 2 + 0.006); w.spin.add(F);
    F.add(new THREE.Mesh(new THREE.TorusGeometry(r * 0.6, 0.02, 6, 32).rotateY(Math.PI / 2), rimC));
    for (let k = 0; k < 5; k++) { const sp = new THREE.Group(); sp.rotation.x = k / 5 * Math.PI * 2; sp.add(new THREE.Mesh(new THREE.BoxGeometry(0.02, r * 0.52, 0.045).translate(sx * 0.01, r * 0.33, 0), rimC)); F.add(sp); }
    F.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 16).rotateZ(Math.PI / 2), rimC)); } }
  for (const w of wheels) { w.spin.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.32, 10).rotateZ(Math.PI / 2), black)); radBuendeln(w.spin); w.r *= SF_K; }   // Achse; r wie das vergroesserte Rad (drehte sonst 15 % zu schnell)
  g.scale.setScalar(SF_K);                                                                                                   // alles 15 % groesser (Nicolas: neben dem Spectre zu klein)
  bikeStaender(g, [-0.13, 0.24, 0.02], 0.27, new THREE.MeshStandardMaterial({ color: 0x141517, roughness: 0.6, metalness: 0.4 }));
  return { g, wheels };
}
// Quader quer zur Fahrtrichtung zwischen zwei x-Werten in beliebiger Reihenfolge (fuer Teile mit sd * ..., sonst negative Breite = unsichtbar)
const sideBox = (g, xa, xb, y0, y1, z0, z1, m) => boxIn(g, Math.min(xa, xb), Math.max(xa, xb), y0, y1, z0, z1, m);
// Quader aus Mittelpunkt und Groesse (x quer, y hoch, z hinten), optional um die Querachse geneigt
const boxAt = (g, sx, sy, sz, m, x, y, z, rx = 0) => meshIn(g, new THREE.BoxGeometry(sx, sy, sz), m, x, y, z, rx);
// Rundstab von p nach q
const stabIn = (g, p, q, r, m, seg = 8) => { const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), seg), m); o.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(o); return o; };
// Quader (Mitte x, Breite w) mit runden Radausschnitten von unten: W = [[z der Achse, Radius] ...] (Review 2026-12-24: bei Loeschfahrzeug, Ruestwagen und Abschleppwagen steckten die Raeder oben in der Seitenwand)
const kastenRad = (g, x, w, y0, y1, z0, z1, m, W, luft = 0.09) => { const a = polArch(W.map(([z, r]) => [-z, r]), y0, luft), P = [[-z0, y1], [-z1, y1]], n = Math.ceil((z1 - z0) / 0.05); for (let k = 0; k <= n; k++) { const f = -z1 + (z1 - z0) * k / n; P.push([f, Math.min(y1 - 0.015, a(f))]); } return prismIn(g, P, w, m, x); };
// ---- Mercedes-Benz G-Klasse (Nicolas 2026-11-09, nach Seiten- und Frontfoto; stilisiert, ohne Stern): Kastenaufbau, hohe gerade Haube (Gurtlinie
// 1,22 m), drei Seitenfenster mit Saeulen, Tuerfugen, Zierleiste, aufgesetzte schwarze Kotfluegelverbreiterungen, runde Scheinwerfer mit Chromring,
// Blinker oben auf den Kotfluegeln, Grill mit senkrechten Streben, Trittbretter, Reserverad mit Chromdeckel. 4,66 x 1,86 x 2,0 m, Raeder r 0,43
function buildGClass(col = 0x17191c) {
  const g = new THREE.Group();
  const paint = M(col, { metalness: 0.55, roughness: 0.3, flatShading: true }), dark = M(0x0e0f11, { roughness: 0.75, flatShading: true }), trim = M(0x1b1d20, { roughness: 0.7, flatShading: true });
  const chrome = M(0xd5d8dc, { metalness: 0.9, roughness: 0.2 }), glass = Glas(0x0b1018, { metalness: 0.6, roughness: 0.1 }), amber = M(0xf0b060, { roughness: 0.4, emissive: 0x3a2000 });
  const tireM = M(0x111111, { roughness: 0.95 }), rimM = M(0xb6bac0, { metalness: 0.85, roughness: 0.22 }), R = 0.43;
  const arch = c => [[c - R - 0.13, 0.47], [c - R - 0.1, R + 0.2], [c - R * 0.6, 2 * R + 0.07], [c + R * 0.6, 2 * R + 0.07], [c + R + 0.1, R + 0.2], [c + R + 0.13, 0.47]];   // Radlauf (Profil nach vorne)
  boxIn(g, -0.78, 0.78, 0.45, 1.22, -2.3, 2.3, paint);                                                                    // Rumpf (innen)
  prismIn(g, [[0.9, 1.2], [0.9, 1.3], [0.6, 1.98], [-2.14, 1.98], [-2.26, 1.6], [-2.3, 1.3], [-2.3, 1.2]], 1.86, paint);                             // Kastenaufbau, Frontscheibe schraeg, Heck oben leicht eingezogen (Nicolas: weniger eckig)
  prismIn(g, [[2.27, 1.2], [2.27, 1.23], [0.9, 1.3], [0.9, 1.2]], 1.52, paint);                                           // Haube, steigt zur Scheibe leicht an
  for (const sd of [-1, 1]) {
    prismIn(g, [[2.3, 0.47], [2.3, 1.22], [-2.3, 1.22], [-2.3, 0.47], ...arch(-1.45), ...arch(1.45)], 0.15, paint, sd * 0.855);   // Seitenwand mit Radlaeufen
    for (const c of [-1.45, 1.45]) prismIn(g, [[c + R + 0.24, 0.52], [c + R + 0.2, R + 0.24], [c + R * 0.62, 2 * R + 0.16], [c - R * 0.62, 2 * R + 0.16], [c - R - 0.2, R + 0.24], [c - R - 0.24, 0.52],
      [c - R - 0.155, 0.52], [c - R - 0.115, R + 0.21], [c - R * 0.6 - 0.005, 2 * R + 0.085], [c + R * 0.6 + 0.005, 2 * R + 0.085], [c + R + 0.115, R + 0.21], [c + R + 0.155, 0.52]], 0.16, trim, sd * 0.99);   // Kotfluegelverbreiterung (innen 1,5 cm hinter dem Radlauf, sonst deckungsgleich)
    sideBox(g, sd * 0.76, sd * 0.93, 1.12, 1.23, -2.3, -0.9, paint);                                                     // Kotfluegel vorne (Kante)
    for (const [z0, z1] of [[-0.78, 0.12], [0.3, 1.18], [1.36, 2.16]]) prismIn(g, z0 < 0 ? [[0.62, 1.9], [0.84, 1.34], [-0.12, 1.34], [-0.12, 1.9]] : [[-z0, 1.9], [-z0, 1.34], [-z1, 1.34], [-z1 + (z1 > 2 ? 0.1 : 0), 1.9]], 0.02, glass, sd * 0.935);   // drei Seitenfenster (vorne schraeg)
    for (const z of [0.2, 1.26]) sideBox(g, sd * 0.93, sd * 0.935, 0.52, 1.96, z, z + 0.02, dark); sideBox(g, sd * 0.93, sd * 0.935, 0.52, 1.3, -0.88, -0.86, dark);               // Tuerfugen
    sideBox(g, sd * 0.93, sd * 0.945, 1.06, 1.09, -2.25, 2.28, chrome);                                                  // Zierleiste
    for (const z of [0.0, 1.06]) sideBox(g, sd * 0.93, sd * 0.955, 1.15, 1.19, z, z + 0.15, chrome);                    // Tuergriffe
    sideBox(g, sd * 0.93, sd * 1.13, 1.42, 1.56, -0.86, -0.74, paint);                                                  // Spiegel
    sideBox(g, sd * 0.88, sd * 1.06, 0.37, 0.43, -0.85, 0.95, dark);                                                    // Trittbrett
    sideBox(g, sd * 0.86, sd * 0.95, 1.98, 2.03, -0.6, 2.15, chrome);                                                    // Dachrinne
    meshIn(g, new THREE.CylinderGeometry(0.15, 0.15, 0.05, 20), mat.glow, sd * 0.64, 0.97, -2.33, Math.PI / 2);         // runde Scheinwerfer
    meshIn(g, new THREE.TorusGeometry(0.16, 0.025, 8, 24), chrome, sd * 0.64, 0.97, -2.355);
    sideBox(g, sd * 0.8, sd * 0.9, 1.23, 1.29, -2.26, -2.12, amber);                                                     // Blinker oben auf dem Kotfluegel
    sideBox(g, sd * 0.7, sd * 0.86, 0.82, 1.18, 2.3, 2.33, mat.glowRed);                                                // Rueckleuchten (hochkant)
  }
  prismIn(g, [[0.93, 1.31], [0.88, 1.31], [0.6, 1.93], [0.65, 1.93]], 1.6, glass); prismIn(g, [[-2.3, 1.36], [-2.33, 1.36], [-2.18, 1.88], [-2.15, 1.88]], 1.24, glass);              // Front-, Heckscheibe
  boxIn(g, -0.94, 0.94, 1.98, 2.02, -0.62, 2.16, dark);                                                                   // Dach
  boxIn(g, -0.44, 0.44, 0.7, 1.13, -2.33, -2.3, dark); for (let x = -0.36; x <= 0.37; x += 0.12) boxIn(g, x - 0.018, x + 0.018, 0.73, 1.1, -2.345, -2.33, chrome);   // Grill mit Streben
  meshIn(g, new THREE.CylinderGeometry(0.11, 0.11, 0.03, 18), chrome, 0, 0.92, -2.36, Math.PI / 2);                      // rundes Emblem
  boxIn(g, -1.0, 1.0, 0.43, 0.68, -2.46, -2.28, dark); boxIn(g, -0.45, 0.45, 0.45, 0.53, -2.48, -2.4, chrome);             // Stossfaenger vorne, Unterfahrschutz
  boxIn(g, -1.0, 1.0, 0.43, 0.66, 2.28, 2.44, dark);                                                                      // Stossfaenger hinten
  meshIn(g, new THREE.TorusGeometry(0.37, 0.12, 10, 28), tireM, 0, 1.3, 2.46); meshIn(g, new THREE.CylinderGeometry(0.38, 0.38, 0.14, 28), chrome, 0, 1.3, 2.48, Math.PI / 2);   // Reserverad mit Chromdeckel
  boxIn(g, -0.86, 0.86, 0.28, 0.45, -1.9, 1.9, dark);                                                                     // Unterboden
  mergeStatic(g);
  const wheels = [[-0.94, -1.45, true], [0.94, -1.45, true], [-0.94, 1.45, false], [0.94, 1.45, false]].map(([x, z, f]) => addWheel(g, x, z, R, 0.3, f, tireM, rimM, 0, 24));
  return { g, wheels };
}
// ---- Gemini Concept GT (Nicolas 2026-11-09, Entwurf von Gemini): flacher Sportwagen, Glaskanzel, blaue Felgen, Splitter und Spoiler ----
function buildGemini() {
  const g = new THREE.Group();
  const bodyM = M(0x161a22, { metalness: 0.7, roughness: 0.25 }), accentM = M(0x1a2332, { metalness: 0.5, roughness: 0.4 });
  const glassM = Glas(0x05080e, { roughness: 0.05, metalness: 0.9 }), chromeM = M(0xe8eaec, { metalness: 0.95, roughness: 0.1 });
  const tireM = M(0x121212, { roughness: 0.9 }), rimM = M(0x1a8cff, { metalness: 0.8, roughness: 0.2 });
  prismIn(g, [[2.5, 0.35], [2.2, 0.75], [1.1, 1.05], [-0.8, 1.12], [-2.0, 0.85], [-2.5, 0.55], [-2.5, 0.3], [2.5, 0.3]], 1.85, bodyM);   // Seitenprofil
  prismIn(g, [[1.0, 1.06], [0.6, 1.35], [-0.8, 1.38], [-1.2, 1.1]], 1.5, glassM);                                         // Kanzel
  for (const sd of [-1, 1]) {
    boxIn(g, sd * 0.94 - 0.02, sd * 0.94 + 0.02, 0.6, 0.95, -1.8, 1.6, accentM);                                           // Seitenakzent
    boxAt(g, 0.34, 0.02, 0.05, mat.glow, sd * 0.74, 0.735, -2.215, 0.6435);                                                // LED-Streifen; Lichter liegen auf der schraegen Front (schwebten 14-37 cm davor; Review 2026-12-24)
    boxAt(g, 0.3, 0.1, 0.05, mat.glow, sd * 0.76, 0.64, -2.288, 0.6435);                                                   // Scheinwerfer
    boxIn(g, sd * 0.72 - 0.17, sd * 0.72 + 0.17, 0.43, 0.51, 2.47, 2.52, mat.glowRed);                                     // Ruecklicht
    boxIn(g, sd * 0.7 - 0.03, sd * 0.7 + 0.03, 0.7, 1.24, 2.1, 2.28, accentM);                                             // Spoilerstuetzen
  }
  boxIn(g, -1.1, 1.1, 0.28, 0.42, -2.55, -2.4, accentM); boxIn(g, -1.0, 1.0, 1.25, 1.32, 2.1, 2.4, accentM);             // Splitter, Spoiler
  meshIn(g, new THREE.BoxGeometry(2.1, 0.04, 0.45), chromeM, 0, 1.25, 2.25);
  mergeStatic(g);
  const wheels = [[-0.92, -1.5, true, 0.44, 0.36], [0.92, -1.5, true, 0.44, 0.36], [-0.92, 1.5, false, 0.46, 0.38], [0.92, 1.5, false, 0.46, 0.38]].map(([x, z, f, r, w]) => addWheel(g, x, z, r, w, f, tireM, rimM, 8, 24));
  return { g, wheels };
}
// ---- ChatGPT GPT-6 Concept GT (Nicolas 2026-11-09, Entwurf von ChatGPT): silbernes Hypercar, cyan Lichtlinien, Sechseck-Emblem, Heckfluegel ----
function buildChatGPT() {
  const g = new THREE.Group();
  const bodyM = M(0xd7e0e8, { metalness: 0.82, roughness: 0.22 }), accentM = M(0x152431, { metalness: 0.65, roughness: 0.32 }), glassM = Glas(0x050a12, { roughness: 0.045, metalness: 0.92 });
  const glowM = M(0x27d9e8, { metalness: 0.35, roughness: 0.18, emissive: 0x087d91, emissiveIntensity: 1.2 }), rearLightM = M(0xff263d, { metalness: 0.35, roughness: 0.2, emissive: 0x8c0015, emissiveIntensity: 1.0 });
  const chromeM = M(0xeaf4f7, { metalness: 0.95, roughness: 0.12 }), tireM = M(0x101317, { roughness: 0.92 }), rimM = M(0x8ecbd8, { metalness: 0.9, roughness: 0.18 });
  prismIn(g, [[2.55, 0.34], [2.28, 0.76], [1.08, 1.02], [-0.9, 1.1], [-2.05, 0.84], [-2.58, 0.52], [-2.58, 0.29], [2.55, 0.29]], 1.92, bodyM);   // Hauptkarosserie
  prismIn(g, [[1.03, 1.03], [0.58, 1.39], [-0.9, 1.42], [-1.28, 1.11]], 1.52, glassM);                                    // Cockpit
  for (const sd of [-1, 1]) {
    boxIn(g, sd * 0.965 - 0.035, sd * 0.965 + 0.035, 0.42, 0.58, -1.95, 1.7, accentM);                                     // Schweller
    boxIn(g, sd * 0.977 - 0.014, sd * 0.977 + 0.014, 0.69, 0.75, -1.75, 1.65, glowM);                                      // Seitenlicht
    boxAt(g, 0.32, 0.11, 0.05, glowM, sd * 0.78, 0.68, -2.331, 0.5714);                                                    // Scheinwerfer auf der schraegen Front (schwebten davor; Review 2026-12-24)
    boxAt(g, 0.36, 0.018, 0.045, glowM, sd * 0.76, 0.59, -2.389, 0.5714);                                                  // LED-Linie
    boxIn(g, sd * 0.74 - 0.18, sd * 0.74 + 0.18, 0.44, 0.52, 2.55, 2.6, rearLightM);                                       // Rueckleuchten
    boxIn(g, sd * 0.72 - 0.03, sd * 0.72 + 0.03, 0.7, 1.2, 2.12, 2.3, accentM);                                            // Spoilerstuetzen
    boxIn(g, sd * 0.82 - 0.045, sd * 0.82 + 0.045, 0.38, 0.62, 1.72, 2.38, accentM);                                       // Heckfinnen
  }
  boxAt(g, 0.11, 0.05, 1.05, chromeM, 0, 0.935, -1.525, -0.2134); boxAt(g, 0.044, 0.02, 0.87, glowM, 0, 0.97, -1.515, -0.2134);   // Mittelrippe, liegt auf der Haube
  for (const [r, h, m, y] of [[0.19, 0.035, chromeM, 0.965], [0.115, 0.04, glowM, 0.985], [0.055, 0.045, accentM, 1.0]]) meshIn(g, new THREE.CylinderGeometry(r, r, h, 6), m, 0, y, -1.45, -0.2134);   // Sechseck-Emblem
  boxIn(g, -1.18, 1.18, 0.27, 0.39, -2.64, -2.42, accentM); boxIn(g, -1.08, 1.08, 0.3, 0.43, 2.25, 2.55, accentM);       // Splitter, Diffusor
  boxIn(g, -0.82, -0.62, 0.31, 0.48, 2.27, 2.53, chromeM); boxIn(g, 0.62, 0.82, 0.31, 0.48, 2.27, 2.53, chromeM);         // Endrohre
  boxIn(g, -1.08, 1.08, 1.19, 1.26, 2.12, 2.42, accentM); boxIn(g, -1.02, 1.02, 1.255, 1.285, 2.16, 2.38, glowM);         // Heckspoiler
  mergeStatic(g);
  const wheels = [[-0.94, -1.5, true, 0.44, 0.36], [0.94, -1.5, true, 0.44, 0.36], [-0.94, 1.5, false, 0.46, 0.38], [0.94, 1.5, false, 0.46, 0.38]].map(([x, z, f, r, w]) => addWheel(g, x, z, r, w, f, tireM, rimM, 10, 28));
  return { g, wheels };
}
// ---- DeepSeek Concept Car (Nicolas 2026-11-09, Entwurf von DeepSeek): Hypercar in Mitternachtsblau, cyan Leuchtlinien, Heckfluegel, Diffusor.
// Der Entwurf hatte vorne auf +x und eigene Zylinderreifen; hier auf vorne = -z umgerechnet, Raeder ueber addWheel (runde Reifen).
function buildDeepSeek() {
  const g = new THREE.Group();
  const bodyM = M(0x0a1628, { metalness: 0.9, roughness: 0.18 }), darkM = M(0x050b14, { metalness: 0.8, roughness: 0.4 }), accentM = M(0x1a3a5c, { metalness: 0.65, roughness: 0.3 });
  const glassM = Glas(0x02101c, { roughness: 0.02, metalness: 0.99 }), chromeM = M(0xdce6f0, { metalness: 0.98, roughness: 0.05 }), tireM = M(0x0d0d0d, { roughness: 0.93 }), rimM = M(0x00b4ff, { metalness: 0.9, roughness: 0.12 });
  const glowM = M(0x00c8ff, { emissive: 0x00aaff, emissiveIntensity: 3.5, metalness: 0.4, roughness: 0.3 }), headM = M(0x00e5ff, { emissive: 0x00ccff, emissiveIntensity: 5.0, metalness: 0.5, roughness: 0.1 }), tailM = M(0xff2255, { emissive: 0xff0044, emissiveIntensity: 5.0, metalness: 0.5, roughness: 0.1 });
  prismIn(g, [[2.8, 0.18], [2.72, 0.38], [2.5, 0.55], [2.1, 0.72], [1.55, 0.86], [1.05, 0.98], [0.25, 1.22], [-0.6, 1.25], [-1.3, 1.1], [-1.95, 0.98], [-2.5, 0.85], [-2.75, 0.7], [-2.85, 0.45], [-2.85, 0.18]], 1.85, bodyM);   // Silhouette
  prismIn(g, [[2.65, 0.2], [2.55, 0.4], [1.6, 0.55], [0.5, 0.62], [-1.0, 0.6], [-2.0, 0.55], [-2.55, 0.45], [-2.75, 0.25]], 1.88, darkM);   // dunkler Unterteil
  prismIn(g, [[1.05, 0.96], [0.25, 1.26], [-0.6, 1.29], [-1.3, 1.12], [-1.3, 0.88], [1.05, 0.88]], 1.6, glassM);          // Glaskanzel
  boxAt(g, 1.92, 0.05, 0.55, darkM, 0, 0.17, -2.72); boxAt(g, 1.94, 0.035, 0.04, glowM, 0, 0.17, -2.98);                 // Frontsplitter mit Lichtkante
  boxAt(g, 1.7, 0.09, 0.06, tailM, 0, 0.42, 2.87); boxAt(g, 1.45, 0.02, 0.03, glowM, 0, 0.34, 2.88); boxAt(g, 1.1, 0.2, 0.03, darkM, 0, 0.27, 2.87);   // Rueckleuchten, Gitter
  boxAt(g, 1.8, 0.05, 0.55, accentM, 0, 1.22, 2.6, -0.06); boxAt(g, 1.8, 0.02, 0.03, glowM, 0, 1.2, 2.85);              // Heckfluegel
  boxAt(g, 1.8, 0.12, 0.45, darkM, 0, 0.2, 2.62); for (const x of [-0.65, -0.35, 0, 0.35, 0.65]) boxAt(g, 0.03, 0.16, 0.4, accentM, x, 0.22, 2.62);   // Diffusor
  for (const sd of [-1, 1]) {
    boxAt(g, 0.14, 0.025, 0.28, accentM, sd * 0.82, 0.28, -2.55, 0.15);                                                    // Canards
    boxAt(g, 0.38, 0.07, 0.05, headM, sd * 0.55, 0.425, -2.672, 0.913); boxAt(g, 0.42, 0.02, 0.045, glowM, sd * 0.55, 0.49, -2.588, 0.913);   // Scheinwerfer, Tagfahrlicht auf der schraegen Front (steckten in der Karosserie bzw. schwebten; Review 2026-12-24)
    boxAt(g, 0.08, 0.42, 0.08, darkM, sd * 0.65, 1.0, 2.6); boxAt(g, 0.03, 0.18, 0.5, darkM, sd * 0.88, 1.2, 2.6);         // Fluegelstuetzen, Endplatten
    boxAt(g, 0.05, 0.07, 2.8, darkM, sd * 0.925, 0.2, 0.1); boxAt(g, 0.025, 0.015, 1.8, glowM, sd * 0.935, 0.32, -0.1);    // Schweller mit Lichtlinie
    boxAt(g, 0.03, 0.2, 0.55, darkM, sd * 0.935, 0.55, 1.1, 0.12); boxAt(g, 0.18, 0.02, 0.6, darkM, sd * 0.35, 0.86, -1.7, 0.1);   // Lufteinlass, Haubenschlitz
    for (const z of [-1.6, 1.7]) { const ring = meshIn(g, new THREE.TorusGeometry(0.33, 0.02, 8, 32), glowM, sd * 1.19, 0.4, z); ring.rotation.y = Math.PI / 2; }   // Leuchtring an der Felge
  }
  meshIn(g, new THREE.CylinderGeometry(0.09, 0.09, 0.02, 24), chromeM, 0, 0.29, -2.76, -1.19); meshIn(g, new THREE.TorusGeometry(0.08, 0.01, 8, 24), glowM, 0, 0.292, -2.772, 0.38);   // Emblem
  boxAt(g, 1.15, 0.03, 0.9, darkM, 0, 1.047, 1.6, 0.183); for (let i = 0; i < 4; i++) boxAt(g, 1.05, 0.02, 0.04, accentM, 0, 1.12 - i * 0.0333, 1.3 + i * 0.18, 0.183);   // Motorabdeckung faellt mit dem Heck ab
  mergeStatic(g);
  const wheels = [[-1.02, -1.6, true], [1.02, -1.6, true], [-1.02, 1.7, false], [1.02, 1.7, false]].map(([x, z, f]) => addWheel(g, x, z, 0.4, 0.32, f, tireM, rimM, 0, 32));
  return { g, wheels };
}
// ---- Nachtfalke (Nicolas 2026-11-09, eigener Entwurf im Stil der spaeten 60er Muscle-Cars, ohne Marken): lange Haube mit Powerdome und Lufthutze,
// Kuehlergrill ueber die ganze Breite mit vier runden Scheinwerfern, Hueftschwung ueber den Hinterraedern, Dach mit Seitenfinnen bis aufs Heck und
// steiler Heckscheibe dazwischen, Entenbuerzel, Leuchtband hinten, Seitenauspuffe, Nitro-Duese unter dem Heck (Leertaste: Flamme und Schub)
function buildNachtfalke(col = 0x0f1012) {
  const g = new THREE.Group();
  const paint = M(col, { metalness: 0.55, roughness: 0.32, flatShading: true }), dark = M(0x070809, { roughness: 0.7, flatShading: true }), glass = Glas(0x06090d, { metalness: 0.7, roughness: 0.08 });
  const chrome = M(0x9aa0a6, { metalness: 0.9, roughness: 0.25 }), tireM = M(0x101010, { roughness: 0.92 }), rimM = M(0x2a2c30, { metalness: 0.8, roughness: 0.3 });
  const jetM = M(0x3a1a08, { emissive: 0xff6a10, emissiveIntensity: 0 }), nozM = M(0x2a2c30, { metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide });
  prismIn(g, [[2.58, 0.3], [2.64, 0.56], [2.6, 0.8], [2.4, 0.88], [0.7, 0.95], [-1.4, 0.98], [-2.5, 1.0], [-2.64, 1.06], [-2.68, 0.96], [-2.64, 0.42], [-2.45, 0.28], [2.3, 0.28]], 1.28, paint);   // Rumpf
  prismIn(g, [[0.75, 0.94], [0.05, 1.3], [-0.88, 1.31], [-1.15, 0.98]], 1.4, paint);                                    // Kabine
  for (const sd of [-1, 1]) {
    prismIn(g, [[2.55, 0.32], [2.62, 0.8], [2.4, 0.88], [0.7, 0.95], [-1.4, 0.98], [-2.5, 1.0], [-2.62, 0.94], [-2.6, 0.38], [-2.1, 0.38], [-2.05, 0.62], [-1.9, 0.82], [-1.55, 0.92],
      [-1.2, 0.82], [-1.05, 0.62], [-1.0, 0.36], [1.05, 0.34], [1.1, 0.58], [1.25, 0.76], [1.6, 0.84], [1.95, 0.76], [2.1, 0.58], [2.15, 0.34]], 0.24, paint, sd * 0.79);   // Seitenwand mit Radlaeufen
    prismIn(g, [[-0.85, 0.5], [-0.92, 0.9], [-1.55, 0.97], [-2.4, 0.96], [-2.5, 0.5], [-2.15, 0.5], [-2.05, 0.7], [-1.85, 0.88], [-1.55, 0.94], [-1.25, 0.88], [-1.05, 0.7], [-0.98, 0.5]], 0.1, paint, sd * 0.95);   // Hueftschwung
    prismIn(g, [[-0.86, 1.31], [-0.88, 1.31], [-2.35, 1.0], [-2.2, 1.0]], 0.1, paint, sd * 0.65);                         // Seitenfinnen bis aufs Heck
    sideBox(g, sd * 0.7, sd * 0.71, 1.0, 1.24, -0.32, 0.75, glass);                                                     // Seitenfenster
    sideBox(g, sd * 0.91, sd * 0.915, 0.86, 0.88, -2.3, 2.3, chrome);                                                   // Zierleiste
    meshIn(g, new THREE.CylinderGeometry(0.055, 0.065, 1.7, 10), chrome, sd * 0.94, 0.3, 0.02, Math.PI / 2);             // Seitenauspuff
    for (const x of [0.36, 0.6]) meshIn(g, new THREE.CylinderGeometry(0.075, 0.075, 0.04, 16), mat.glow, sd * x, 0.63, -2.68, Math.PI / 2);   // vier runde Scheinwerfer
    boxIn(g, sd * 0.25, sd * 0.9, 0.38, 0.45, 2.62, 2.72, chrome);                                                      // Stossstange hinten (Mitte frei fuer die Duese)
  }
  prismIn(g, [[2.2, 0.88], [1.9, 0.98], [0.9, 1.0], [0.75, 0.95]], 0.7, paint);                                         // Powerdome
  prismIn(g, [[1.95, 0.98], [1.8, 1.08], [1.3, 1.07], [1.2, 1.0]], 0.5, dark);                                          // Lufthutze
  boxIn(g, -0.84, 0.84, 0.48, 0.78, -2.67, -2.6, dark); for (const y of [0.53, 0.73]) boxIn(g, -0.84, 0.84, y - 0.012, y + 0.012, -2.69, -2.66, chrome);   // Kuehlergrill
  boxIn(g, -0.02, 0.02, 0.48, 0.78, -2.69, -2.66, chrome); boxIn(g, -0.92, 0.92, 0.36, 0.43, -2.74, -2.62, chrome);    // Mittelsteg, Stossstange vorne
  prismIn(g, [[0.8, 0.95], [0.76, 0.95], [0.06, 1.315], [0.1, 1.315]], 1.32, glass);                                    // Frontscheibe
  prismIn(g, [[-0.9, 1.315], [-0.93, 1.315], [-1.2, 0.975], [-1.17, 0.975]], 1.2, glass);                               // Heckscheibe zwischen den Finnen
  prismIn(g, [[-2.4, 1.0], [-2.66, 1.1], [-2.7, 1.06], [-2.5, 0.99]], 1.74, paint);                                     // Entenbuerzel
  boxIn(g, -0.9, 0.9, 0.7, 0.9, 2.6, 2.69, dark); boxIn(g, -0.86, 0.86, 0.74, 0.86, 2.68, 2.7, mat.glowRed);           // Leuchtband hinten
  meshIn(g, new THREE.CylinderGeometry(0.15, 0.18, 0.45, 18, 1, true), nozM, 0, 0.56, 2.75, Math.PI / 2);              // Nitro-Duese
  meshIn(g, new THREE.TorusGeometry(0.165, 0.025, 8, 24), chrome, 0, 0.56, 2.97); meshIn(g, new THREE.CircleGeometry(0.152, 18), jetM, 0, 0.56, 2.672);   // Glut vor dem Heckblech (lag 3 cm dahinter)
  mergeStatic(g);
  // Flamme (nicht zusammengefasst): zwei Kegel nach hinten, Laenge folgt dem Nitro (carPose)
  const flame = new THREE.Group(); flame.position.set(0, 0.56, 2.95); flame.visible = false; g.add(flame);
  for (const [r, l, c, o] of [[0.13, 1.5, 0xff6a18, 0.75], [0.07, 0.9, 0xfff0b0, 0.9]])
    flame.add(new THREE.Mesh(new THREE.ConeGeometry(r, l, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, l / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
  const wheels = [[-0.8, -1.6, true, 0.36, 0.28], [0.8, -1.6, true, 0.36, 0.28], [-0.84, 1.55, false, 0.42, 0.4], [0.84, 1.55, false, 0.42, 0.4]].map(([x, z, f, r, w]) => addWheel(g, x, z, r, w, f, tireM, rimM, 0, 24));
  return { g, wheels, jetM, flame };
}
const SPEC_NACHTFALKE = { name: "Nachtfalke", wheels: [[-0.8, -1.6], [0.8, -1.6], [-0.84, 1.55], [0.84, 1.55]], wb: 3.15, track: 1.66, pts: [-1.75, 0, 1.75], R: 1.0, circR: 0.95, enter: 3.8,
  maxN: 34, maxF: 44.4, acc: 15, steer: 0.66, jump: false, boost: true, grade: 38, camD: 8.5, camH: 1.1, seat: [-0.4, 1.15, 0.15], bodyH: 1.4, bike: false,
  exits: [[-1.9, -0.2], [1.9, -0.2], [-1.9, 1.3], [1.9, 1.3], [0, -3.8], [0, 3.8]],
  anzeige: "Nachtfalke (Auto)", msg: "Nachtfalke (Auto): W/S Gas/Bremse, A/D lenken, Leertaste halten = Nitro, V Kamera, R zurücksetzen, L Autoaufzug, Shift aussteigen" };
// ---- Aventador LP 700-4 Coupe (Nicolas 2026-11-09, stilisiert, ohne Logos; Masse und Linien nach Seiten- und Draufsicht): Karosserie als Loft
// aus Querschnitten (von oben spitz zulaufende Nase, breite Hueften, eckige Radlaeufe), Glaskanzel mit langer, flacher Frontscheibe, Dach,
// Motorabdeckung mit Lamellen, Y-Scheinwerfer, Seiten- und Schulterhutzen, Y-Rueckleuchten, Gitter mit sechseckigem Endrohr, Diffusor.
// 4,78 x 2,03 x 1,14 m, Radstand 2,70 m. f = vorne (Profil), z = -f
function buildAventador(col = 0xe07012) {
  const g = new THREE.Group();
  const paint = M(col, { metalness: 0.5, roughness: 0.28, flatShading: true }), dark = M(0x0b0c0e, { roughness: 0.6, flatShading: true }), glass = Glas(0x070a0f, { metalness: 0.7, roughness: 0.06, flatShading: true });
  const chrome = M(0x9ea3a8, { metalness: 0.9, roughness: 0.25 }), tireM = M(0x101010, { roughness: 0.92 }), rimM = M(0x1d1e21, { metalness: 0.8, roughness: 0.3 });
  const tab = T => f => { if (f >= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (f >= T[i][0]) { const [f0, a] = T[i - 1], [f1, b] = T[i]; return a + (b - a) * (f0 - f) / (f0 - f1); } return T[T.length - 1][1]; };
  // Loft: Stationen [f, Halbschnitt von unten-Mitte ueber die Seite bis oben-Mitte], gespiegelt; Enden geschlossen
  const loft = (st, m) => { const pos = [], ring = ([f, h]) => [...h, ...h.slice().reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x, y, -f]);
    const R = st.map(ring), n = R[0].length, tri = (a, b, c) => pos.push(...a, ...c, ...b);   // Reihenfolge so, dass die Flaechen nach aussen zeigen (vorher sah man hinein)
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < n; j++) { const a = R[i][j], b = R[i][(j + 1) % n], c = R[i + 1][(j + 1) % n], d = R[i + 1][j]; tri(a, d, c); tri(a, c, b); }
    for (const [k, s] of [[0, 1], [R.length - 1, -1]]) { const r = R[k], c = r.reduce((q, p) => [q[0] + p[0] / n, q[1] + p[1] / n, q[2] + p[2] / n], [0, 0, 0]); for (let j = 0; j < n; j++) s > 0 ? tri(c, r[j], r[(j + 1) % n]) : tri(c, r[(j + 1) % n], r[j]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, m)); };
  const W = [[1.35, 0.34], [-1.35, 0.36]], arch = f => { let y = 0.14; for (const [c, r] of W) { const R = r + 0.12, d = Math.abs(f - c); if (d < R + 0.06) y = Math.max(y, 0.14 + (2 * r + 0.06 - 0.14) * Math.min(1, (R + 0.06 - d) / 0.2)); } return y; };   // eckige Radlaeufe
  const hwS = tab([[2.39, 0.68], [2.2, 0.8], [1.8, 0.93], [1.35, 0.99], [0.9, 0.96], [0.2, 0.95], [-0.6, 0.99], [-1.35, 1.02], [-2.0, 1.0], [-2.39, 0.95]]);
  const yTc = tab([[2.39, 0.36], [2.2, 0.5], [1.8, 0.6], [1.14, 0.79], [0.95, 0.84], [-2.39, 0.86]]);
  const body = []; for (let f = 2.39; f > -2.4; f -= 0.08) { const ff = Math.max(-2.39, f), yb = ff > 2.25 ? 0.18 : arch(ff), hs = hwS(ff), yt = yTc(ff), ye = yt - 0.025, ys = Math.max(yb + 0.04, Math.min(ye - 0.1, 0.6));
    body.push([ff, [[0, yb], [hs - 0.1, yb], [hs, ys], [hs - 0.13, ye], [0, yt]]]); }
  loft(body, paint);                                                                                                         // Karosserie
  const gh = [[1.16, 0.79, 0.78], [0.8, 0.92, 0.8], [0.4, 1.04, 0.8], [0.09, 1.13, 0.79], [-0.26, 1.15, 0.78], [-0.58, 1.12, 0.74], [-0.95, 0.96, 0.62]];
  loft(gh.map(([f, yt, hb]) => [f, [[0, 0.8], [hb, 0.8], [hb - 0.22, yt - 0.03], [0, yt]]]), glass);                       // Glaskanzel (Front- und Seitenscheiben)
  loft([[0.06, 1.135, 0.56], [-0.26, 1.162, 0.58], [-0.62, 1.128, 0.55]].map(([f, yt, hw]) => [f, [[0, yt - 0.05], [hw, yt - 0.05], [hw - 0.04, yt], [0, yt + 0.008]]]), paint);   // Dach
  loft([[-0.5, 1.13], [-1.2, 1.03], [-1.9, 0.94], [-2.3, 0.9]].map(([f, yt]) => [f, [[0, 0.84], [0.62, 0.84], [0.5, yt], [0, yt + 0.01]]]), paint);   // Motorabdeckung
  for (let k = 0; k < 6; k++) { const z = 0.8 + k * 0.24, y = 1.13 - (z - 0.5) * 0.135 + 0.02; boxAt(g, 0.8, 0.03, 0.06, dark, 0, y, z, 0.135); }   // Lamellen
  for (const sd of [-1, 1]) {
    prismIn(g, [[-0.32, 0.34], [-0.86, 0.6], [-1.0, 0.6], [-1.0, 0.3]], 0.05, dark, sd * (hwS(-0.7) - 0.005));             // Seitenhutze vor dem Hinterrad
    sideBox(g, sd * 0.68, sd * 0.86, 0.86, 0.92, 0.62, 1.05, dark);                                                       // Schulterhutze
    sideBox(g, sd * 0.78, sd * 1.0, 0.9, 0.98, -0.82, -0.68, paint); sideBox(g, sd * 0.79, sd * 0.84, 0.78, 0.92, -0.78, -0.72, dark);   // Spiegel mit Arm
    boxAt(g, 0.36, 0.03, 0.3, dark, sd * 0.6, 0.535, -2.02, -0.245);                                                      // Scheinwerfergehaeuse (flach in der Haube)
    const y1 = boxAt(g, 0.34, 0.012, 0.035, mat.glow, sd * 0.6, 0.553, -2.06, -0.245); y1.rotation.y = -sd * 0.25;       // Y-Scheinwerfer
    const y2 = boxAt(g, 0.035, 0.012, 0.18, mat.glow, sd * 0.52, 0.56, -1.98, -0.245); y2.rotation.y = sd * 0.5;
    boxIn(g, sd > 0 ? 0.28 : -0.55, sd > 0 ? 0.55 : -0.28, 0.18, 0.3, -2.37, -2.2, dark);                                 // Lufteinlass vorne
    const r1 = boxAt(g, 0.46, 0.04, 0.03, mat.glowRed, sd * 0.6, 0.76, 2.4); r1.rotation.z = -sd * 0.12;                 // Y-Rueckleuchten
    const r2 = boxAt(g, 0.22, 0.04, 0.03, mat.glowRed, sd * 0.78, 0.66, 2.4); r2.rotation.z = sd * 0.8;
    for (let k = 0; k < 3; k++) boxAt(g, 0.03, 0.14, 0.4, dark, sd * (0.22 + k * 0.17), 0.26, 2.22);                    // Diffusor-Rippen
  }
  boxIn(g, -0.26, 0.26, 0.17, 0.26, -2.38, -2.25, dark);                                                                 // Frontsplitter Mitte
  { const wellM = M(0x0c0d0f, { roughness: 0.9 }); boxIn(g, -0.69, 0.69, 0.14, 0.79, 1.35 - 0.53, 1.35 + 0.53, wellM); prismIn(g, [[1.86, 0.14], [1.86, 0.54], [1.55, 0.63], [1.2, 0.72], [0.84, 0.75], [0.84, 0.14]], 1.4, wellM); }   // Radhaeuser geschlossen (Regel Radhaus; fehlten, Review 2026-12-24), vorne unter der flachen Haube
  boxIn(g, -0.86, 0.86, 0.3, 0.7, 2.37, 2.41, dark);                                                                     // Gitter hinten
  meshIn(g, new THREE.CylinderGeometry(0.14, 0.14, 0.12, 6), chrome, 0, 0.44, 2.44, Math.PI / 2); meshIn(g, new THREE.CylinderGeometry(0.1, 0.1, 0.13, 6), dark, 0, 0.44, 2.445, Math.PI / 2);   // Endrohr (sechseckig)
  boxAt(g, 1.0, 0.03, 0.22, dark, 0, 0.9, 2.16);                                                                         // Heckspoiler (flach)
  mergeStatic(g);
  const wheels = [[-0.84, -1.35, true, 0.34, 0.26], [0.84, -1.35, true, 0.34, 0.26], [-0.87, 1.35, false, 0.36, 0.34], [0.87, 1.35, false, 0.36, 0.34]].map(([x, z, f, r, w]) => addWheel(g, x, z, r, w, f, tireM, rimM, 0, 28));
  return { g, wheels };
}
const SPEC_AVENTADOR = { name: "Aventador LP 700-4", wheels: [[-0.84, -1.35], [0.84, -1.35], [-0.87, 1.35], [0.87, 1.35]], wb: 2.7, track: 1.7, pts: [-1.6, 0, 1.6], R: 1.0, circR: 0.95, enter: 3.8,
  maxN: 40, maxF: 61.1, acc: 12, steer: 0.68, jump: false, grade: 35, camD: 8.0, camH: 1.0, seat: [-0.38, 0.95, 0.2], bodyH: 1.15, bike: false,
  exits: [[-1.9, -0.2], [1.9, -0.2], [-1.9, 1.3], [1.9, 1.3], [0, -3.8], [0, 3.8]],
  msg: "Aventador LP 700-4: W/S Gas/Bremse, A/D lenken, V Kamera, R zurücksetzen, L Autoaufzug, Shift aussteigen" };
// ---- Limousinen-Bausatz (Nicolas 2026-11-11: Polizeiauto und Taxi realistischer wie der Spectre, Grundform bleibt): Karosserie als Loft aus
// Querschnitten alle 6 cm (von oben gerundete Ecken, Gurtlinie, Charakterlinie, runde Radlaeufe), Kabine als zweiter Loft (Saeulen in Wagenfarbe,
// Scheiben eingesetzt bzw. auf der Flaeche), Teile vorne/hinten folgen der Rundung (face), Aufkleber/Fenster/Fugen liegen auf der Flaeche (skin),
// Radhaeuser geschlossen (Regel Radhaus). o: f vorne/hinten (fF, fR), Radstellen wf, Radius r, Tabellen hw/yT/yb/roof, Scheibenfuss fw/fr.
function sedanKit(o, paint, glass, dark) {
  const g = new THREE.Group(), hw = tabF(o.hw), yT = tabF(o.yT), ybT = tabF(o.yb), roof = tabF(o.roof), R = o.r, ARCH = 2 * R + (o.archH ?? 0.08);
  const arch = f => { let y = ybT(f); for (const c of o.wf) { const d = Math.abs(f - c), RR = R + (o.archL ?? 0.16); if (d < RR) y = Math.max(y, ybT(f) + (ARCH - ybT(f)) * Math.sqrt(1 - (d / RR) ** 2)); } return y; };
  // flat (DeLorean, Nicolas 2026-11-12): Guertellinie ueber dem Radlauf, damit das Profil dort keine Falte wirft
  const sec = f => { const hs = hw(f), yb = arch(f), ye = yT(f), ys = o.flat ? Math.min(ye - 0.08, Math.max(o.ys || 0.6, yb + 0.09)) : o.ys || 0.6, p = [[0, yb], [hs - 0.08, yb], [hs - 0.01, yb + 0.07], [hs, ys], [hs - 0.03, ye - 0.06], [hs - 0.1, ye], [0, ye + 0.03]];
    for (let i = 2; i < p.length; i++) p[i][1] = Math.max(p[i][1], p[i - 1][1] + 0.015); return p; };
  const smooth = m => { if (o.flat) return m; const gg = mergeVertices(m.geometry.deleteAttribute("normal")); gg.computeVertexNormals(); m.geometry = gg; return m; };
  const FS = []; for (let f = o.fF; f > o.fR; f -= 0.06) FS.push(f); FS.push(o.fR);
  smooth(loftIn(g, FS.map(f => [f, sec(f)]), paint));                                                                          // Karosserie
  const bodyX = (f, y) => { const p = sec(f); if (y <= p[1][1]) return y < p[0][1] ? -1 : p[1][0]; for (let i = 1; i < p.length - 1; i++) { const [xa, ya] = p[i], [xb, yb] = p[i + 1]; if (y <= yb) return xa + (xb - xa) * (y - ya) / Math.max(1e-6, yb - ya); } return 0; };
  const endF = (x, y, s) => { for (let k = 0; k < 160; k++) { const f = s > 0 ? o.fF - k * 0.005 : o.fR + k * 0.005; if (bodyX(f, y) >= Math.abs(x)) return f; } return s > 0 ? o.fF - 0.8 : o.fR + 0.8; };
  // Teil vorne (s 1) oder hinten (s -1) auf der Rundung, in 2-cm-Stuecken: steht d vor, 3 cm in der Karosserie
  const face = (s, xa, xb, y0, y1, d, m) => { const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb); for (let x = x0; x < x1 - 1e-6; x += 0.02) { const xm = Math.min(x1, x + 0.02), ym = (y0 + y1) / 2,
    fz = s > 0 ? Math.max(endF(x, ym, 1), endF(xm, ym, 1)) : Math.min(endF(x, ym, -1), endF(xm, ym, -1)); s > 0 ? boxIn(g, x, xm, y0, y1, -fz - d, -fz + 0.03, m) : boxIn(g, x, xm, y0, y1, -fz - 0.03, -fz + d, m); } };
  // Haut auf einer Seitenflaeche: f von fa bis fb, y von lo(f) bis hi(f), x = xf(f, y) + off; UV u laeuft lesbar (rechts = vorne bzw. hinten)
  const skin = (sd, fa, fb, lo, hi, xf, m, off = 0.006, nf = 24, ny = 6) => { const f0 = Math.min(fa, fb), f1 = Math.max(fa, fb), q = [], uv = [], L = typeof lo === "function" ? lo : () => lo, H = typeof hi === "function" ? hi : () => hi, yA = L(f0), yZ = H(f0);
    const P = (f, y) => [sd * (xf(f, y) + off), y, -f], U = f => sd > 0 ? (f - f0) / (f1 - f0) : (f1 - f) / (f1 - f0);
    for (let i = 0; i < nf; i++) { const fa_ = f0 + (f1 - f0) * i / nf, fb_ = f0 + (f1 - f0) * (i + 1) / nf;
      for (let j = 0; j < ny; j++) { const Y = (f, k) => { const l = L(f), h = H(f); return l + (h - l) * k / ny; }, la = L(fa_), ha = H(fa_), lb = L(fb_), hb = H(fb_); if (ha - la < 0.01 || hb - lb < 0.01) continue;
        if (o.clip !== false && xf === bodyX && (Y(fa_, j) < arch(fa_) + 0.01 || Y(fb_, j) < arch(fb_) + 0.01)) continue;
        const a = P(fa_, Y(fa_, j)), b = P(fb_, Y(fb_, j)), c = P(fb_, Y(fb_, j + 1)), d = P(fa_, Y(fa_, j + 1)), va = (Y(fa_, j) - L(fa_)) / (H(fa_) - L(fa_)), vb = (Y(fa_, j + 1) - L(fa_)) / (H(fa_) - L(fa_)),
          vc = (Y(fb_, j) - L(fb_)) / (H(fb_) - L(fb_)), vd = (Y(fb_, j + 1) - L(fb_)) / (H(fb_) - L(fb_)), ua = U(fa_), ub = U(fb_);
        if (sd > 0) { q.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(ua, va, ub, vc, ub, vd, ua, va, ub, vd, ua, vb); } else { q.push(...a, ...c, ...b, ...a, ...d, ...c); uv.push(ua, va, ub, vd, ub, vc, ua, va, ua, vb, ub, vd); } } }
    if (!q.length) return null; const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(q, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals(); const me = new THREE.Mesh(geo, m); g.add(me); return me; };
  // Kabine: von der Frontscheibe (fw) bis zur Heckscheibe (fr), oben schmaler (Dachkante hw - 0,36), Seiten leicht eingezogen
  const gy0 = f => yT(f) - 0.02, gy1 = f => Math.max(roof(f) - 0.025, yT(f)), hb = f => hw(f) - 0.09, ht = f => hw(f) - 0.36;
  const glassX = (f, y) => hb(f) + (ht(f) - hb(f)) * Math.min(1, Math.max(0, (y - gy0(f)) / Math.max(0.01, gy1(f) - gy0(f))));
  const GS = []; for (let f = o.fw; f > o.fr; f -= 0.05) GS.push(f); GS.push(o.fr);
  smooth(loftIn(g, GS.map(f => [f, [[0, gy0(f)], [hb(f), gy0(f)], [ht(f), gy1(f)], [0, roof(f)]]]), paint));                  // Kabine in Wagenfarbe (Saeulen, Dach)
  const pane = (fa, fb) => { const S = []; for (let f = fa; f > fb; f -= 0.04) S.push(f); S.push(fb); loftIn(g, S.map(f => [f, [[0, gy0(f) + 0.024], [hb(f) - 0.1, gy0(f) + 0.024], [ht(f) - 0.08, Math.max(gy1(f) + 0.008, gy0(f) + 0.04)], [0, Math.max(roof(f) + 0.008, gy0(f) + 0.05)]]]), glass); };
  let pa = o.fw - 0.02, pb = o.fr + 0.02; while (roof(pa) - yT(pa) < 0.06) pa -= 0.01; while (roof(pb) - yT(pb) < 0.06) pb += 0.01; pane(pa, o.ws); pane(o.rs, pb);                                                                           // Front- und Heckscheibe mit Rahmen
  const sideGlass = glass.clone(); sideGlass.polygonOffset = true; sideGlass.polygonOffsetFactor = -3; sideGlass.polygonOffsetUnits = -3;
  const tall = f => roof(f) - yT(f) > 0.22;   // Fenster nur, wo die Kabine hoch genug ist (sonst knickt die Flaeche an der Scheibenwurzel)
  for (const [fa0, fb0] of o.win) { let fa = fa0, fb = fb0; while (fa > fb && !tall(fa)) fa -= 0.01; while (fb < fa && !tall(fb)) fb += 0.01;
    for (const sd of [-1, 1]) skin(sd, fa, fb, f => yT(f) + 0.04, f => roof(f) - 0.065, glassX, sideGlass, 0.01, 40, 3); }   // Seitenfenster
  // Radhaeuser: dunkle Wand hinter jedem Rad ueber den ganzen Radlauf (Regel Radhaus), Schale innen
  const wellM = M(0x0c0d0f, { roughness: 0.9, side: THREE.DoubleSide }), wx = o.track / 2 - o.tw / 2 - 0.01;
  for (const f of o.wf) { boxIn(g, -wx, wx, ybT(f), ARCH, -f - R - 0.16, -f + R + 0.16, wellM);
    const xo = hw(f) - 0.04; for (const sd of [-1, 1]) meshIn(g, new THREE.CylinderGeometry(R + 0.1, R + 0.1, xo - wx, 24, 1, true, 0.35, Math.PI - 0.7).rotateZ(Math.PI / 2), wellM, sd * (wx + xo) / 2, R, -f); }
  return { g, hw, yT, roof, arch, sec, bodyX, glassX, endF, face, skin, wellM };
}
// Rad mit Radkappe/Felgenblende aussen (dreht mit): Scheibe, Loecher bzw. Rippen, Nabe
function sedanCap(w, tw, rimC, capC, holes, seite = 0) {   // seite: -1 links, 1 rechts, wenn das Rad in einer Klapp-Gruppe steckt (DeLorean: x 0, die Kappe sass mitten im Rad; Review 2026-12-24)
  const F = new THREE.Group(), sx = seite || Math.sign(w.piv.position.x), r = w.r; F.position.x = sx * (tw / 2 + 0.012); w.spin.add(F);
  const rim = M(rimC, { metalness: 0.8, roughness: 0.3 }), cap = M(capC, { metalness: 0.9, roughness: 0.2 }), dk = M(0x16171a, { roughness: 0.7 });
  F.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.66, r * 0.66, 0.012, 28).rotateZ(Math.PI / 2), rim));
  for (let k = 0; k < holes; k++) { const a = k / holes * Math.PI * 2, h = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.09, r * 0.09, 0.014, 10).rotateZ(Math.PI / 2), dk); h.position.set(sx * 0.002, Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42); F.add(h); }
  const c = new THREE.Mesh(new THREE.SphereGeometry(r * 0.24, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-sx * Math.PI / 2), cap); c.position.x = sx * 0.004; F.add(c); radBuendeln(w.spin);
}
const SEDAN = { fF: 2.52, fR: -2.5, r: 0.34, wf: [1.45, -1.5], ys: 0.6, track: 1.64, tw: 0.24, fw: 1.05, fr: -1.75, ws: 0.36, rs: -1.18,
  hw: [[2.52, 0.66], [2.48, 0.8], [2.4, 0.87], [2.2, 0.9], [1.4, 0.91], [0, 0.915], [-1.5, 0.915], [-2.25, 0.9], [-2.42, 0.86], [-2.5, 0.74]],
  yT: [[2.52, 0.7], [2.47, 0.8], [2.35, 0.86], [2.0, 0.9], [1.1, 0.95], [0, 0.98], [-1.7, 0.99], [-2.2, 0.99], [-2.42, 0.95], [-2.5, 0.86]],
  yb: [[2.52, 0.42], [2.45, 0.31], [2.3, 0.25], [-2.3, 0.25], [-2.45, 0.31], [-2.5, 0.42]],
  roof: [[1.05, 0.95], [0.75, 1.13], [0.45, 1.32], [0.25, 1.39], [0, 1.41], [-0.9, 1.41], [-1.15, 1.37], [-1.45, 1.17], [-1.75, 0.99]],
  win: [[1.0, -0.31], [-0.4, -1.4]] };
// ---- Polizeiauto "Gotham Police" (Nicolas 2026-11-10, eigener Entwurf; 2026-11-11 als Loft): weisse Limousine, dunkelblaues Band, POLICE / GOTHAM CITY
// auf beiden Seiten und hinten (Canvas, auf der Flaeche), Lichtbalken rot/blau (blinkt beim Fahren), Rammschutz aus Rohr, Suchscheinwerfer, Antenne
function buildPolice() {
  const paint = M(0x16233f, { metalness: 0.45, roughness: 0.3 }), blue = M(0xeef0f2, { metalness: 0.3, roughness: 0.4 })   /* 2026-11-19 Nicolas: "Gotham Police soll auch dunkelblau werden" – Lack dunkelblau, Band weiss */, dark = M(0x0a0b0c, { roughness: 0.7 });
  const glass = Glas(0x0a0e14, { metalness: 0.65, roughness: 0.08 }), chrome = M(0xa8adb3, { metalness: 0.9, roughness: 0.25 }), tireM = M(0x111111, { roughness: 0.92 }), rimM = M(0x2a2c30, { metalness: 0.6, roughness: 0.4 });
  const red = new THREE.MeshStandardMaterial({ color: 0x5a0a0a, emissive: 0xff2020, emissiveIntensity: 0.2, transparent: true, opacity: 0.92 }), blu = new THREE.MeshStandardMaterial({ color: 0x0a1a5a, emissive: 0x2a5cff, emissiveIntensity: 0.2, transparent: true, opacity: 0.92 });
  const amber = M(0xffa020, { emissive: 0x6a3a00 });
  const text = (big, small) => { const t = canvasTex(512, 160, (c, W, H) => { c.clearRect(0, 0, W, H); c.textAlign = "center"; c.textBaseline = "middle"; const fit = (str, px, max) => { let p = px; c.font = "bold " + p + "px Arial, sans-serif"; while (c.measureText(str).width > max) { p -= 2; c.font = "bold " + p + "px Arial, sans-serif"; } };
    c.fillStyle = "#1b2c4f"; c.fillRect(0, 108, W, 52); fit(big, 96, W - 60); c.lineWidth = 6; c.strokeStyle = "#1b2c4f"; c.strokeText(big, W / 2, 56); c.fillStyle = "#e08a2c"; c.fillText(big, W / 2, 56); fit(small, 34, W - 60); c.fillStyle = "#ffffff"; c.fillText(small, W / 2, 135); });
    t.repeat.set(1, 1); return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }); };
  const k = sedanKit(SEDAN, paint, glass, dark), g = k.g, word = text("POLICE", "GOTHAM CITY");
  for (const sd of [-1, 1]) {
    k.skin(sd, -2.32, 2.36, 0.37, 0.56, k.bodyX, blue, 0.004, 60, 2);                                                   // dunkelblaues Band (setzt an den Radlaeufen aus)
    k.skin(sd, -1.02, 0.88, 0.365, 0.955, k.bodyX, word, 0.008, 30, 8);                                                  // Schriftzug
    for (const f of [1.0, -0.36]) k.skin(sd, f, f - 0.012, f => k.arch(f) + 0.03, f => k.yT(f) - 0.02, k.bodyX, dark, 0.009, 1, 6);   // Tuerfugen
    k.skin(sd, -1.15, -1.162, f => k.arch(f) + 0.03, f => k.yT(f) - 0.02, k.bodyX, dark, 0.009, 1, 6);
    for (const f of [-0.12, -1.0]) k.skin(sd, f, f - 0.16, 0.8, 0.84, k.bodyX, dark, 0.014, 2, 1);                       // Tuergriffe
    sideBox(g, sd * (k.hw(0.85) - 0.06), sd * (k.hw(0.85) + 0.1), 0.97, 1.0, -0.88, -0.8, dark); sideBox(g, sd * (k.hw(0.85) + 0.06), sd * (k.hw(0.85) + 0.2), 0.96, 1.1, -0.92, -0.78, dark);   // Spiegel
    k.face(1, sd * 0.42, sd * 0.78, 0.63, 0.74, 0.012, mat.glow); k.face(1, sd * 0.78, sd * 0.84, 0.63, 0.7, 0.012, amber);   // Scheinwerfer, Blinker
    k.face(-1, sd * 0.5, sd * 0.84, 0.72, 0.86, 0.012, mat.glowRed);                                                      // Rueckleuchten
  }
  k.face(1, -0.4, 0.4, 0.5, 0.66, 0.008, dark); for (let x = -0.36; x <= 0.37; x += 0.06) k.face(1, x - 0.008, x + 0.008, 0.51, 0.65, 0.016, chrome);   // Grill
  k.face(1, -0.86, 0.86, 0.27, 0.45, 0.055, dark); k.face(-1, -0.88, 0.88, 0.27, 0.47, 0.04, dark);                          // Stossfaenger (vorne 1,5 cm vor dem Bugabschluss, sonst deckungsgleich)
  k.face(-1, -0.22, 0.22, 0.5, 0.62, 0.008, M(0xe6e8ea, { roughness: 0.5 }));                                               // Kennzeichenfeld
  meshIn(g, new THREE.CylinderGeometry(0.06, 0.07, 0.12, 12).rotateX(Math.PI / 2), chrome, -0.88, 1.06, -0.98); meshIn(g, new THREE.CircleGeometry(0.055, 12), mat.glow, -0.88, 1.06, -1.045, Math.PI); boxIn(g, -0.86, -0.8, 0.94, 1.03, -0.99, -0.95, dark);   // Suchscheinwerfer (Fahrerseite)
  { const t = meshIn(g, new THREE.PlaneGeometry(0.9, 0.28), text("POLICE", "GOTHAM CITY"), 0, 0.76, -k.endF(0, 0.76, -1) + 0.012); }   // Schriftzug hinten
  meshIn(g, new THREE.CylinderGeometry(0.006, 0.006, 0.8, 4), dark, 0.5, 1.38, 2.05);                                     // Antenne
  // Ueberarbeitet 2026-11-19 (Nicolas: "Police normal soll ueberarbeitet werden"): flacher Lichtbalken mit 8 Segmenten (rot links, blau rechts; blinken ueber beacon),
  // weissen Frontblitzern und seitlichen Strahlern auf Fuessen; Rammschutz wie beim Van (polKit); Blitzer im Grill; Suchscheinwerfer beidseits; Wagennummer 17 auf Dach
  // und hinterem Kotfluegel; zwei weitere Antennen
  { const yb = 1.45, z = -0.38, alu = M(0x3a3d42, { metalness: 0.6, roughness: 0.35 });
    for (const sd of [-1, 1]) boxIn(g, sd * 0.52 - 0.04, sd * 0.52 + 0.04, 1.365, yb, z - 0.06, z + 0.06, dark);
    boxIn(g, -0.74, 0.74, yb, yb + 0.05, z - 0.15, z + 0.15, dark); boxIn(g, -0.72, 0.72, yb + 0.05, yb + 0.065, z - 0.14, z + 0.14, alu);
    for (let q = 0; q < 8; q++) { const x0 = -0.7 + q * 0.175; boxIn(g, x0, x0 + 0.16, yb + 0.065, yb + 0.15, z - 0.13, z + 0.13, q < 4 ? red : blu); }
    boxIn(g, -0.72, 0.72, yb + 0.15, yb + 0.165, z - 0.14, z + 0.14, alu);
    for (const sd of [-1, 1]) { boxIn(g, sd * 0.1 - 0.06, sd * 0.1 + 0.06, yb + 0.08, yb + 0.135, z - 0.135, z - 0.13, mat.glow); sideBox(g, sd * 0.72, sd * 0.735, yb + 0.08, yb + 0.135, z - 0.06, z + 0.06, mat.glow); } }
  polKit(g, { black: dark, chrome, paint }).rammschutz(-2.52, 0.3, 0.84, 0.95);
  for (const sd of [-1, 1]) k.face(1, sd * 0.14, sd * 0.26, 0.545, 0.6, 0.02, sd < 0 ? red : blu);                                  // Blitzer im Grill
  meshIn(g, new THREE.CylinderGeometry(0.06, 0.07, 0.12, 12).rotateX(Math.PI / 2), chrome, 0.88, 1.06, -0.98); meshIn(g, new THREE.CircleGeometry(0.055, 12), mat.glow, 0.88, 1.06, -1.045, Math.PI); boxIn(g, 0.8, 0.86, 0.94, 1.03, -0.99, -0.95, dark);   // zweiter Suchscheinwerfer
  { const num = new THREE.MeshStandardMaterial({ map: canvasTex(256, 160, (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#eef0f2"; c.font = "bold 130px Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("17", W / 2, H / 2 + 6); }), transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2 });
    const r = meshIn(g, new THREE.PlaneGeometry(0.75, 0.47), num, 0, 1.418, 0.45); r.rotation.set(-Math.PI / 2, 0, 0);   // von hinten lesbar
    for (const sd of [-1, 1]) k.skin(sd, -2.0, -2.31, 0.62, 0.815, k.bodyX, num, 0.008, 8, 3); }   // hinter dem Radlauf (darueber schnitt ihn der Radausschnitt weg)
  for (const x of [-0.35, 0.35]) meshIn(g, new THREE.CylinderGeometry(0.004, 0.006, 0.36, 4), dark, x, 1.59, 0.75);
  mergeStatic(g);
  const wheels = [[-0.82, -1.45, true], [0.82, -1.45, true], [-0.82, 1.5, false], [0.82, 1.5, false]].map(([x, z, f]) => addWheel(g, x, z, 0.34, 0.24, f, tireM, rimM, 0, 24));
  for (const w of wheels) sedanCap(w, 0.24, 0x2a2c30, 0xc8ccd0, 6);                                                        // schwarze Stahlfelge, Chromkappe
  return { g, wheels, beacon: [red, blu] };
}
const SPEC_POLICE = { name: "Gotham Police", wheels: [[-0.82, -1.45], [0.82, -1.45], [-0.82, 1.5], [0.82, 1.5]], wb: 2.95, track: 1.64, pts: [-1.7, 0, 1.7], R: 1.0, circR: 0.95, enter: 3.8,
  maxN: 34, maxF: 41.7, acc: 13, steer: 0.66, jump: false, grade: 36, camD: 8.5, camH: 1.2, seat: [-0.4, 1.15, 0.1], bodyH: 1.5, bike: false,
  exits: [[-1.9, -0.2], [1.9, -0.2], [-1.9, 1.3], [1.9, 1.3], [0, -3.8], [0, 3.8]],
  msg: "Gotham Police: W/S Gas/Bremse, A/D lenken, V Kamera, R zurücksetzen, L Autoaufzug, Shift aussteigen (Blaulicht blinkt beim Fahren)" };
// ---- Gotham Taxi (Nicolas 2026-11-10, eigener Entwurf, ohne Marken; 2026-11-11 als Loft): gelbe Limousine mit Stufenheck, Schachbrettband ueber den
// Radlaeufen, "GOTHAM CAB" auf den Tueren und hinten, beleuchtetes TAXI-Schild auf dem Dach, Chromstossstangen und Grill, Radkappen
function buildTaxi() {
  const paint = M(0xf2c218, { metalness: 0.35, roughness: 0.32 }), dark = M(0x0a0b0c, { roughness: 0.7 });
  const glass = Glas(0x0a0e14, { metalness: 0.65, roughness: 0.08 }), chrome = M(0xc4c8cc, { metalness: 0.9, roughness: 0.22 }), tireM = M(0x111111, { roughness: 0.92 }), rimM = M(0xc0c4c8, { metalness: 0.85, roughness: 0.25 });
  const amber = M(0xffa020, { emissive: 0x6a3a00 });
  const checker = (() => { const t = canvasTex(512, 16, (c, W, H) => { for (let i = 0; i < 64; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? "#f4f4f0" : "#111"; c.fillRect(i * 8, j * 8, 8, 8); } }); t.repeat.set(1, 1); return M(0xffffff, { map: t, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }); })();
  const text = (str, col) => { const t = canvasTex(512, 96, (c, W, H) => { c.clearRect(0, 0, W, H); c.textAlign = "center"; c.textBaseline = "middle"; let p = 76; c.font = "bold " + p + "px Arial, sans-serif"; while (c.measureText(str).width > W - 30) { p -= 2; c.font = "bold " + p + "px Arial, sans-serif"; } c.fillStyle = col; c.fillText(str, W / 2, H / 2 + 3); });
    t.repeat.set(1, 1); return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2 }); };
  const T = { ...SEDAN, wf: [1.5, -1.5], fF: 2.55, roof: [[1.05, 0.95], [0.75, 1.12], [0.45, 1.3], [0.25, 1.36], [0, 1.38], [-0.9, 1.38], [-1.12, 1.34], [-1.4, 1.15], [-1.65, 0.99]], fr: -1.65, rs: -1.1, win: [[1.0, -0.31], [-0.4, -1.32]],
    hw: [[2.55, 0.68], [2.5, 0.82], [2.42, 0.89], [2.2, 0.91], [0, 0.915], [-2.25, 0.91], [-2.42, 0.87], [-2.5, 0.76]], yT: [[2.55, 0.72], [2.5, 0.8], [2.38, 0.86], [2.0, 0.89], [1.1, 0.93], [0, 0.96], [-1.6, 0.97], [-2.3, 0.97], [-2.44, 0.93], [-2.5, 0.85]],
    yb: [[2.55, 0.42], [2.48, 0.31], [2.32, 0.25], [-2.3, 0.25], [-2.45, 0.31], [-2.5, 0.42]] };
  const k = sedanKit(T, paint, glass, dark), g = k.g, cab = text("GOTHAM CAB", "#111");
  for (const sd of [-1, 1]) {
    k.skin(sd, -2.36, 2.4, 0.79, 0.87, k.bodyX, checker, 0.006, 70, 1);                                                  // Schachbrettband ueber den Radlaeufen
    k.skin(sd, -0.95, 0.75, 0.42, 0.72, k.bodyX, cab, 0.006, 20, 4);                                                     // GOTHAM CAB auf den Tueren
    for (const f of [1.02, -0.36]) k.skin(sd, f, f - 0.012, f => k.arch(f) + 0.03, f => k.yT(f) - 0.02, k.bodyX, dark, 0.009, 1, 6);   // Tuerfugen
    k.skin(sd, -1.13, -1.142, f => k.arch(f) + 0.03, f => k.yT(f) - 0.02, k.bodyX, dark, 0.009, 1, 6);
    for (const f of [-0.12, -0.98]) k.skin(sd, f, f - 0.16, 0.74, 0.77, k.bodyX, chrome, 0.014, 2, 1);                   // Tuergriffe (Chrom)
    k.skin(sd, -2.2, 2.3, 0.33, 0.36, k.bodyX, chrome, 0.008, 50, 1);                                                    // Zierleiste unten
    sideBox(g, sd * 0.79, sd * (k.hw(0.85) + 0.1), 0.925, 0.965, -0.88, -0.8, chrome); sideBox(g, sd * (k.hw(0.85) + 0.06), sd * (k.hw(0.85) + 0.2), 0.94, 1.08, -0.92, -0.78, paint);   // Spiegel, Arm bis auf die Gurtlinie
    k.face(1, sd * 0.48, sd * 0.78, 0.6, 0.74, 0.012, mat.glow); k.face(1, sd * 0.24, sd * 0.4, 0.62, 0.72, 0.012, mat.glow); k.face(1, sd * 0.78, sd * 0.86, 0.6, 0.68, 0.012, amber);   // Scheinwerfer, Zusatz, Blinker
    k.face(-1, sd * 0.5, sd * 0.84, 0.62, 0.8, 0.012, mat.glowRed);                                                       // Rueckleuchten
  }
  k.face(1, -0.42, 0.42, 0.46, 0.6, 0.008, dark); for (let x = -0.38; x <= 0.39; x += 0.06) k.face(1, x - 0.01, x + 0.01, 0.47, 0.59, 0.016, chrome);   // Grill
  k.face(1, -0.92, 0.92, 0.28, 0.42, 0.08, chrome); k.face(-1, -0.92, 0.92, 0.28, 0.42, 0.08, chrome);                      // Stossstangen (Chrom)
  k.face(-1, -0.22, 0.22, 0.45, 0.57, 0.008, M(0xe6e8ea, { roughness: 0.5 }));                                               // Kennzeichenfeld
  { const t = meshIn(g, new THREE.PlaneGeometry(1.0, 0.18), text("GOTHAM CAB", "#111"), 0, 0.72, -k.endF(0, 0.72, -1) + 0.012); }   // Schriftzug hinten
  mergeStatic(g);
  // TAXI-Schild auf dem Dach (nicht zusammengefasst: eigene Materialien je Seite), leuchtet; Fuss in Wagenfarbe
  const lit = (() => { const t = canvasTex(256, 80, (c, W, H) => { c.fillStyle = "#fff6c8"; c.fillRect(0, 0, W, H); c.fillStyle = "#111"; c.font = "bold 62px Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("TAXI", W / 2, H / 2 + 3); }); t.repeat.set(1, 1); return new THREE.MeshBasicMaterial({ map: t }); })();
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.22, 0.24), [dark, dark, M(0xf4e6a0, { emissive: 0x6a5a20 }), dark, lit, lit]); sign.position.set(0, 1.52, 0.3); g.add(sign);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.2), dark); foot.position.set(0, 1.4, 0.3); g.add(foot);
  const wheels = [[-0.82, -1.5, true], [0.82, -1.5, true], [-0.82, 1.5, false], [0.82, 1.5, false]].map(([x, z, f]) => addWheel(g, x, z, 0.34, 0.24, f, tireM, rimM, 0, 24));
  for (const w of wheels) sedanCap(w, 0.24, 0xc4c8cc, 0xe4e7ea, 8);                                                       // Chrom-Radkappen
  return { g, wheels };
}
const SPEC_TAXI = { name: "Gotham Taxi", wheels: [[-0.82, -1.5], [0.82, -1.5], [-0.82, 1.5], [0.82, 1.5]], wb: 3.0, track: 1.64, pts: [-1.7, 0, 1.7], R: 1.0, circR: 0.95, enter: 3.8,
  maxN: 30, maxF: 36.1, acc: 11, steer: 0.68, jump: false, grade: 36, camD: 8.5, camH: 1.2, seat: [-0.4, 1.15, 0.1], bodyH: 1.65, bike: false,
  exits: [[-1.9, -0.2], [1.9, -0.2], [-1.9, 1.3], [1.9, 1.3], [0, -3.8], [0, 3.8]],
  msg: "Gotham Taxi: W/S Gas/Bremse, A/D lenken, V Kamera, R zurücksetzen, L Autoaufzug, Shift aussteigen" };
// ---- Gotham Fire Department (Nicolas 2026-11-12, eigene Entwuerfe, ohne Marken): Loeschfahrzeug "Engine 12", Drehleiter "Ladder 7" (beide Frontlenker-
// Lkw: Mannschaftskabine, Aufbau mit Rolllaeden, weisses Band, goldene Schrift GOTHAM FIRE DEPT., Lichtbalken rot/weiss, Zwillingsreifen hinten,
// Radhaeuser geschlossen) und Kommandowagen "Fire Chief" (Limousine wie das Polizeiauto, rot mit weissem Band). Ursprung = Mitte zwischen den Achsen.
const fireText = (big, small, col = "#f2c84b") => { const t = canvasTex(1024, 200, (c, W, H) => { c.clearRect(0, 0, W, H); c.textAlign = "center"; c.textBaseline = "middle";
    const fit = (str, px, max) => { let p = px; c.font = "bold " + p + "px Georgia, serif"; while (c.measureText(str).width > max) { p -= 2; c.font = "bold " + p + "px Georgia, serif"; } };
    fit(big, 110, W - 40); c.lineWidth = 10; c.strokeStyle = "#1a0606"; c.strokeText(big, W / 2, small ? 70 : H / 2); c.fillStyle = col; c.fillText(big, W / 2, small ? 70 : H / 2);
    if (small) { fit(small, 60, W - 200); c.lineWidth = 7; c.strokeText(small, W / 2, 158); c.fillStyle = "#ffffff"; c.fillText(small, W / 2, 158); } });
  t.repeat.set(1, 1); return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }); };
// Schild auf einer Seite (sd -1 links, 1 rechts) oder vorne/hinten (sd 0, fz -1 vorne / 1 hinten)
const fireSign = (g, m, w, h, x, y, z, sd, fz = 0) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.y = sd ? sd * Math.PI / 2 : fz < 0 ? Math.PI : 0; g.add(o); return o; };
// ---- Drehleiter "Ladder 7" (neu 2026-11-19, Nicolas: "alle Feuerwehrfahrzeuge nochmal ueberarbeiten"; Masse nach MASSE-FAHRZEUGE.md: ca. 10,4 x 2,5 x 3,5 m):
// Frontlenker-Kabine und Aufbau als Loft mit Radausschnitten, geschlossene Radhaeuser, grosse Frontscheibe mit Rahmen und Wischern, Grill, Scheinwerfer im Gehaeuse, Rammschutz,
// Warnstreifen an den Ecken, Kabinenfenster, Tuerfugen, Griffe, Trittstufen, Spiegel am Arm; weisses Band, Rolllaeden, Schrift; Lichtbalken mit Segmenten (rot/weiss, blinkt),
// Drehkranz mit Steuerstand, liegende Leiter aus drei Teilen mit Korb auf einer Auflage ueber der Kabine, Abstuetzungen, Heck mit Rollladen, Warnstreifen, Leuchten.
function buildFireLadder() {
  const g = new THREE.Group(), zF = -3.9, zR = 6.5, HW = 1.25, zA = -2.4, zB = 3.3, r = 0.52;
  const red = M(0xb3121a, { metalness: 0.35, roughness: 0.35, flatShading: true }), white = M(0xf2f2ee, { roughness: 0.45 }), dark = M(0x111214, { roughness: 0.75 }), chrome = M(0xc8ccd0, { metalness: 0.9, roughness: 0.22 });
  const alu = M(0xb8bcc2, { metalness: 0.7, roughness: 0.35 }), glass = Glas(0x0a0e14, { metalness: 0.65, roughness: 0.08 }), tireM = M(0x111111, { roughness: 0.92 }), rimM = M(0xd8dce0, { metalness: 0.85, roughness: 0.25 });
  const shutter = (() => { const t = canvasTex(64, 256, (c, W, H) => { c.fillStyle = "#c3c7cc"; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 8) { c.fillStyle = "#8d9196"; c.fillRect(0, y, W, 2); } }); return M(0xffffff, { map: t, metalness: 0.6, roughness: 0.35 }); })();
  const chev = (() => { const t = canvasTex(128, 128, (c, W, H) => { c.fillStyle = "#f4f4f2"; c.fillRect(0, 0, W, H); c.fillStyle = "#c8231b"; for (let k = -4; k < 6; k++) { c.beginPath(); c.moveTo(k * 32, H); c.lineTo(k * 32 + 16, H); c.lineTo(k * 32 + 16 + H, 0); c.lineTo(k * 32 + H, 0); c.fill(); } }); return M(0xffffff, { map: t, roughness: 0.5 }); })();
  const bR = new THREE.MeshStandardMaterial({ color: 0x5a0a0a, emissive: 0xff2020, emissiveIntensity: 0.2, transparent: true, opacity: 0.92 }), bW = new THREE.MeshStandardMaterial({ color: 0xbfc4cc, emissive: 0xffffff, emissiveIntensity: 0.2, transparent: true, opacity: 0.92 });
  const K = polKit(g, { black: dark, chrome, paint: red }), cab1 = -1.3, top = 2.45;
  const ybC = polArch([[2.4, r]], 0.6, 0.12), ytC = tabF([[3.9, 2.78], [3.82, 2.95], [3.65, 3.0], [1.3, 3.0]]), hwC = tabF([[3.9, 1.18], [3.82, 1.25], [1.3, 1.25]]);
  const FS = []; for (let f = 3.9; f > 1.3; f -= 0.05) FS.push(+f.toFixed(3)); FS.push(1.3);
  loftIn(g, FS.map(f => { const b = ybC(f), t = ytC(f), w = hwC(f); return [f, [[0, b], [w - 0.06, b], [w, b + 0.06], [w, t - 0.12], [w - 0.1, t], [0, t]]]; }), red);
  const ybK = polArch([[-3.3, r]], 0.6, 0.12), BS = []; for (let f = 1.22; f > -6.5; f -= 0.06) BS.push(+f.toFixed(3)); BS.push(-6.5);
  loftIn(g, BS.map(f => { const b = ybK(f); return [f, [[0, b], [HW - 0.06, b], [HW, b + 0.06], [HW, top - 0.08], [HW - 0.08, top], [0, top]]]; }), red);
  boxIn(g, -1.0, 1.0, 0.6, 2.9, cab1 - 0.02, cab1 + 0.1, dark);                                                                                 // Fuge Kabine/Aufbau
  // Front: Scheibe mit Rahmen und Wischern, weisse Front unten, Grill, Lichter, Stossfaenger, Rammschutz, Warnstreifen
  boxIn(g, -1.1, 1.1, 1.78, 2.72, zF - 0.02, zF + 0.01, glass); boxIn(g, -0.015, 0.015, 1.78, 2.72, zF - 0.035, zF, dark); for (const sd of [-1, 1]) { const w = boxAt(g, 0.8, 0.025, 0.025, dark, sd * 0.5, 1.84, zF - 0.04); w.rotation.z = sd * 0.3; }
  boxIn(g, -1.15, 1.15, 0.78, 1.2, zF - 0.04, zF + 0.01, white); for (let x = -0.75; x <= 0.76; x += 0.1) boxIn(g, x - 0.025, x + 0.025, 1.25, 1.68, zF - 0.035, zF, chrome);
  boxIn(g, -0.8, 0.8, 1.66, 1.7, zF - 0.04, zF, chrome); for (const sd of [-1, 1]) { K.lampe(sd * 0.85, 1.0, zF - 0.05, 0.26, 0.14); boxAt(g, 0.12, 0.12, 0.03, bR, sd * 1.05, 1.5, zF - 0.02); }
  boxIn(g, -1.25, 1.25, 0.5, 0.78, zF - 0.16, zF + 0.1, chrome); for (const sd of [-1, 1]) boxIn(g, sd * 1.05 - 0.2, sd * 1.05 + 0.2, 0.52, 0.76, zF - 0.17, zF - 0.16, chev);
  boxAt(g, 0.5, 0.12, 0.02, white, 0, 0.64, zF - 0.17); fireSign(g, fireText("GOTHAM", ""), 1.6, 0.26, 0, 2.86, zF - 0.02, 0, -1);
  // Seiten: Kabinenfenster, Tuerfugen, Griffe, Trittstufen, Spiegel, Band, Schrift, Rolllaeden, Verbreiterungen, Spritzlappen
  for (const sd of [-1, 1]) { const X = sd * HW;
    for (const [z0, z1] of [[zF + 0.25, zF + 1.15], [zF + 1.4, cab1 - 0.15]]) { sideBox(g, X - sd * 0.08, X + sd * 0.008, 1.85, 2.72, z0, z1, glass); sideBox(g, X, X + sd * 0.02, 0.62, 2.78, z1 + 0.06, z1 + 0.085, dark); }
    for (const z of [zF + 1.0, cab1 - 0.3]) boxAt(g, 0.04, 0.05, 0.16, chrome, X + sd * 0.02, 1.7, z); for (const y of [0.85, 1.25]) sideBox(g, X - sd * 0.2, X + sd * 0.08, y - 0.02, y + 0.02, zF + 0.35, zF + 1.0, alu);
    K.spiegel(sd, X, 2.45, zF + 0.3); K.flare(sd, sd * 1.02, zA, r); K.flare(sd, sd * 1.12, zB, r);
    sideBox(g, X, X + sd * 0.012, 1.22, 1.4, zF + 0.05, zR - 0.05, white); fireSign(g, fireText("LADDER 7", "GFD"), 1.5, 0.3, X + sd * 0.016, 1.6, zF + 1.25, sd);
    const n = 4, len = (zR - 0.3 - (cab1 + 0.2)) / n; for (let i = 0; i < n; i++) { const z0 = cab1 + 0.3 + i * len, z1 = z0 + len - 0.15; sideBox(g, X, X + sd * 0.014, 1.48, top - 0.12, z0, z1, shutter); sideBox(g, X, X + sd * 0.02, 1.44, 1.48, z0 - 0.02, z1 + 0.02, alu); }
    fireSign(g, fireText("GOTHAM FIRE DEPT.", "AERIAL LADDER"), 4.6, 0.8, X + sd * 0.022, 1.95, (cab1 + zR) / 2 + 0.3, sd);
    for (const z of [zA + 0.65, zB + 0.75]) sideBox(g, sd * 0.85, sd * 1.24, 0.15, 0.6, z, z + 0.02, M(0x161616, { roughness: 0.95 }));
    for (const z of [zA + 1.0, zR - 0.6]) { boxIn(g, Math.min(sd * HW, sd * (HW + 0.25)), Math.max(sd * HW, sd * (HW + 0.25)), 0.55, 0.85, z - 0.2, z + 0.2, dark); boxAt(g, 0.3, 0.06, 0.3, alu, sd * (HW + 0.15), 0.525, z); }   // Abstuetzungen
    boxIn(g, sd * 0.95 - 0.16, sd * 0.95 + 0.16, 0.95, 1.3, zR, zR + 0.03, dark); boxIn(g, sd * 0.95 - 0.13, sd * 0.95 + 0.13, 1.1, 1.27, zR + 0.03, zR + 0.04, mat.glowRed); boxIn(g, sd * 0.95 - 0.13, sd * 0.95 + 0.13, 0.98, 1.08, zR + 0.03, zR + 0.04, M(0xffa020, { emissive: 0x804000 }));
    boxIn(g, sd * (HW - 0.12) - 0.07, sd * (HW - 0.12) + 0.07, top - 0.14, top + 0.02, zR - 0.1, zR + 0.03, sd < 0 ? bR : bW); }
  // geschlossene Radhaeuser (Regel)
  boxIn(g, -0.84, 0.84, 0.55, 1.18, zA - 0.62, zA + 0.62, dark); boxIn(g, -0.68, 0.68, 0.55, 1.18, zB - 0.62, zB + 0.62, dark);
  // Heck: Rollladen, Warnstreifen, Trittbrett, Schild
  boxIn(g, -HW + 0.15, HW - 0.15, 1.45, top - 0.15, zR, zR + 0.015, shutter); for (const sd of [-1, 1]) boxIn(g, sd * 0.75 - 0.35, sd * 0.75 + 0.35, 0.6, 0.92, zR, zR + 0.02, chev);
  boxIn(g, -HW, HW, 0.5, 0.62, zR - 0.1, zR + 0.25, alu); fireSign(g, fireText("GFD", ""), 0.9, 0.28, 0, 1.3, zR + 0.012, 0, 1);
  // Lichtbalken auf der Kabine (vor der Leiterauflage)
  boxIn(g, -1.0, 1.0, 3.0, 3.05, zF + 0.2, zF + 0.5, dark); for (let q = 0; q < 8; q++) { const x0 = -0.96 + q * 0.24; boxIn(g, x0, x0 + 0.22, 3.05, 3.14, zF + 0.22, zF + 0.48, q < 4 ? bR : bW); }
  // Drehkranz mit Steuerstand, Leiterauflage ueber der Kabine, liegende Leiter aus drei Teilen, Korb
  meshIn(g, new THREE.CylinderGeometry(0.9, 1.0, 0.25, 24), alu, 0, top + 0.12, zR - 1.6); boxIn(g, -0.5, 0.5, top + 0.24, top + 0.62, zR - 2.2, zR - 1.0, red); boxIn(g, 0.55, 0.95, top + 0.24, top + 0.7, zR - 1.9, zR - 1.4, dark);
  for (const sd of [-1, 1]) boxIn(g, sd * 0.55 - 0.05, sd * 0.55 + 0.05, 3.0, 3.18, zF + 0.8, zF + 0.95, dark); boxIn(g, -0.6, 0.6, 3.14, 3.2, zF + 0.75, zF + 1.0, dark);
  const lg = new THREE.Group(); lg.position.set(0, top + 0.66, zR - 1.6); lg.rotation.x = Math.atan2(3.2 - (top + 0.66), zR - 1.6 - (zF + 0.9)) * -1; g.add(lg);
  for (let k = 0; k < 3; k++) { const w = 0.6 - k * 0.09, y = k * 0.11, z0 = -(zR - 1.6 - zF) - 0.3 + k * 0.4, z1 = 0.6 - k * 0.2;
    for (const sd of [-1, 1]) boxIn(lg, sd * w - 0.04, sd * w + 0.04, y, y + 0.12, z0, z1, k ? alu : white);
    for (let z = z0 + 0.15; z < z1; z += 0.35) boxIn(lg, -w, w, y + 0.03, y + 0.06, z - 0.02, z + 0.02, alu); }
  { const zk = -(zR - 1.6 - zF) - 0.75; boxIn(lg, -0.55, 0.55, -0.05, 0.05, zk - 0.4, zk + 0.4, alu); for (const sd of [-1, 1]) boxIn(lg, sd * 0.55 - 0.03, sd * 0.55 + 0.03, 0.05, 0.6, zk - 0.4, zk + 0.4, alu); boxIn(lg, -0.55, 0.55, 0.57, 0.62, zk - 0.4, zk + 0.4, alu); for (const sd of [-1, 1]) boxIn(lg, sd * 0.49, sd * 0.55, 0.0, 0.1, zk + 0.36, zk + 0.62, alu); }   // Korb an der Leiterspitze befestigt
  mergeStatic(lg);
  mergeStatic(g);
  const tw = 0.34, wheels = [];
  for (const sd of [-1, 1]) wheels.push(addWheel(g, sd * 1.02, zA, r, tw, true, tireM, rimM, 0, 24));
  for (const sd of [-1, 1]) for (const x of [0.86, 1.2]) wheels.push(addWheel(g, sd * x, zB, r, tw, false, tireM, rimM, 0, 24));
  for (const w of wheels) sedanCap(w, tw, 0xd8dce0, 0xe8ebee, 8);
  return { g, wheels, beacon: [bR, bW] };
}
function buildFireTruck(kind) {
  if (kind === "engine") return buildFireEngine();
  if (kind === "ladder") return buildFireLadder();                       // neu 2026-11-19 (Loft, Radausschnitte, 3,5 m hoch)                       // Nicolas 2026-11-12: Loeschfahrzeug neu nach Foto (Flughafen-Loeschfahrzeug)
  const ladder = kind === "ladder", g = new THREE.Group(), L = ladder ? 10.4 : 8.6, zF = -2.4 - 1.5, zR = zF + L, HW = 1.25;
  const red = M(0xb3121a, { metalness: 0.35, roughness: 0.35 }), white = M(0xf2f2ee, { roughness: 0.45 }), dark = M(0x111214, { roughness: 0.75 }), chrome = M(0xc8ccd0, { metalness: 0.9, roughness: 0.22 });
  const alu = M(0xb8bcc2, { metalness: 0.7, roughness: 0.35 }), glass = Glas(0x0a0e14, { metalness: 0.65, roughness: 0.08 }), tireM = M(0x111111, { roughness: 0.92 }), rimM = M(0xd8dce0, { metalness: 0.85, roughness: 0.25 });
  const shutter = (() => { const t = canvasTex(64, 256, (c, W, H) => { c.fillStyle = "#c3c7cc"; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 8) { c.fillStyle = "#8d9196"; c.fillRect(0, y, W, 2); } }); t.repeat.set(1, 1); return M(0xffffff, { map: t, metalness: 0.6, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -1 }); })();
  const bR = new THREE.MeshStandardMaterial({ color: 0x5a0a0a, emissive: 0xff2020, emissiveIntensity: 0.2, transparent: true, opacity: 0.92 }), bW = new THREE.MeshStandardMaterial({ color: 0xbfc4cc, emissive: 0xffffff, emissiveIntensity: 0.2, transparent: true, opacity: 0.92 });
  const cab0 = zF, cab1 = zF + 2.6, body0 = cab1 + 0.08;
  boxIn(g, -0.55, 0.55, 0.5, 0.82, zF + 0.4, zR - 0.3, dark);                                                                  // Rahmen
  // Kabine: Frontlenker mit Mannschaftsraum
  boxIn(g, -HW, HW, 0.8, 2.95, cab0, cab1, red); boxIn(g, -HW + 0.06, HW - 0.06, 2.95, 3.05, cab0 + 0.15, cab1 - 0.05, red);
  boxIn(g, -HW + 0.1, HW - 0.1, 1.85, 2.75, cab0 - 0.02, cab0 + 0.02, glass);                                                 // Frontscheibe
  boxIn(g, -HW + 0.1, HW - 0.1, 0.8, 1.15, cab0 - 0.06, cab0 + 0.02, white);                                                  // weisse Front unten
  for (let x = -0.8; x <= 0.81; x += 0.1) boxIn(g, x - 0.025, x + 0.025, 1.22, 1.72, cab0 - 0.05, cab0, chrome);              // Kuehlergrill
  boxIn(g, -HW - 0.05, HW + 0.05, 0.62, 0.86, cab0 - 0.18, cab0 + 0.1, chrome);                                                 // Stossstange
  for (const sd of [-1, 1]) {
    boxIn(g, sd * 0.78 - 0.18, sd * 0.78 + 0.18, 0.95, 1.12, cab0 - 0.05, cab0, mat.glow);                                     // Scheinwerfer
    boxIn(g, sd * (HW - 0.12) - 0.06, sd * (HW - 0.12) + 0.06, 1.85, 2.0, cab0 - 0.05, cab0, sd < 0 ? bR : bW);                // Warnlicht vorne
    for (const [z0, z1] of [[cab0 + 0.25, cab0 + 1.15], [cab0 + 1.4, cab1 - 0.15]]) sideBox(g, sd * (HW - 0.02), sd * (HW + 0.02), 1.85, 2.7, z0, z1, glass);   // Seitenfenster
    sideBox(g, sd * (HW - 0.02), sd * (HW + 0.03), 0.85, 1.05, cab0 + 0.4, cab0 + 1.0, alu);                                   // Trittstufe
    sideBox(g, sd * (HW + 0.02), sd * (HW + 0.35), 2.2, 2.6, cab0 + 0.1, cab0 + 0.18, dark);                                  // Spiegel
    sideBox(g, sd * HW, sd * (HW + 0.01), 1.18, 1.42, cab0 + 0.05, zR - 0.05, white);                                         // weisses Band
    fireSign(g, fireText(ladder ? "LADDER 7" : "ENGINE 12", "GFD"), 1.5, 0.3, sd * (HW + 0.012), 1.55, cab0 + 1.25, sd);       // Tuer
  }
  // Lichtbalken auf der Kabine (rot/weiss, blinkt beim Fahren wie das Blaulicht der Polizei)
  boxIn(g, -1.0, 1.0, 3.05, 3.1, cab0 + 0.35, cab0 + 0.6, dark);
  for (const sd of [-1, 1]) { const b = meshIn(g, new THREE.CapsuleGeometry(0.09, 0.62, 4, 12).rotateZ(Math.PI / 2), sd < 0 ? bR : bW, sd * 0.5, 3.2, cab0 + 0.48); b.scale.z = 1.2; }
  fireSign(g, fireText("GOTHAM", ""), 1.6, 0.28, 0, 2.86, cab0 - 0.03, 0, -1);                                                  // vorne ueber der Scheibe
  // Aufbau mit Rolllaeden
  const bodyTop = ladder ? 2.55 : 2.95;
  boxIn(g, -HW, HW, 0.82, bodyTop, body0, zR, red);
  for (const sd of [-1, 1]) {
    const n = ladder ? 4 : 3, len = (zR - 0.3 - body0) / n;
    for (let i = 0; i < n; i++) { const z0 = body0 + 0.15 + i * len, z1 = z0 + len - 0.15; sideBox(g, sd * HW, sd * (HW + 0.015), 1.48, bodyTop - 0.15, z0, z1, shutter); }
    fireSign(g, fireText("GOTHAM FIRE DEPT.", ladder ? "AERIAL LADDER" : "RESCUE  ·  PUMPER"), Math.min(5.2, zR - body0 - 0.4), 0.95, sd * (HW + 0.02), bodyTop - 0.62, (body0 + zR) / 2, sd);
    boxIn(g, sd * (HW - 0.12) - 0.06, sd * (HW - 0.12) + 0.06, bodyTop - 0.12, bodyTop + 0.02, zR - 0.1, zR + 0.02, sd < 0 ? bR : bW);   // Warnlicht hinten oben
    boxIn(g, sd * 0.85 - 0.15, sd * 0.85 + 0.15, 1.0, 1.25, zR, zR + 0.03, mat.glowRed);                                       // Rueckleuchten
  }
  boxIn(g, -HW + 0.15, HW - 0.15, 1.45, bodyTop - 0.15, zR, zR + 0.015, shutter);                                               // Rollladen hinten
  boxIn(g, -HW, HW, 0.62, 0.82, zR - 0.1, zR + 0.15, alu);                                                                     // Heck-Trittbrett
  fireSign(g, fireText("GFD", ""), 0.9, 0.28, 0, 1.3, zR + 0.03, 0, 1);
  // Radhaeuser geschlossen (Regel): dunkle Wand je Achse von Radinnenseite zu Radinnenseite, ab Wagenboden
  const zA = -2.4, zB = ladder ? 3.3 : 2.1; for (const z of [zA, zB]) boxIn(g, -0.98, 0.98, 0.55, 1.15, z - 0.62, z + 0.62, dark);
  if (ladder) {
    // Drehkranz, Leiterpark (drei Teile ineinander, Holme und Sprossen), liegt nach vorne ueber der Kabine, Korb vorne
    meshIn(g, new THREE.CylinderGeometry(0.9, 1.0, 0.35, 24), alu, 0, bodyTop + 0.17, zR - 1.6);
    boxIn(g, -0.5, 0.5, bodyTop + 0.34, bodyTop + 0.9, zR - 2.2, zR - 1.0, red);
    const lg = new THREE.Group(); lg.position.set(0, bodyTop + 0.95, zR - 1.6); lg.rotation.x = -0.03; g.add(lg);
    for (let k = 0; k < 3; k++) { const w = 0.62 - k * 0.1, y = k * 0.14, z0 = -10.6 + k * 0.4, z1 = 0.6 - k * 0.2;
      for (const sd of [-1, 1]) boxIn(lg, sd * w - 0.04, sd * w + 0.04, y, y + 0.14, z0, z1, k ? alu : white);
      for (let z = z0 + 0.15; z < z1; z += 0.35) boxIn(lg, -w, w, y + 0.03, y + 0.06, z - 0.02, z + 0.02, alu); }
    boxIn(lg, -0.55, 0.55, 0.0, 0.5, -11.0, -10.55, alu);
    for (const sd of [-1, 1]) for (const z of [zA + 1.0, zR - 0.6]) boxIn(g, sd * HW, sd * (HW + 0.25), 0.55, 0.85, z - 0.2, z + 0.2, dark);   // Abstuetzungen eingefahren
  } else {
    // Loeschfahrzeug: Dachleiter, Saugschlaeuche, Pumpenstand mit Anschluessen, Wasserwerfer
    for (const sd of [-1, 1]) boxIn(g, sd * 0.85 - 0.04, sd * 0.85 + 0.04, bodyTop + 0.05, bodyTop + 0.13, body0 + 0.3, zR - 0.3, alu);
    for (let z = body0 + 0.5; z < zR - 0.4; z += 0.4) boxIn(g, -0.85, 0.85, bodyTop + 0.07, bodyTop + 0.11, z - 0.02, z + 0.02, alu);
    for (const sd of [-1, 1]) meshIn(g, new THREE.CylinderGeometry(0.11, 0.11, zR - body0 - 1.2, 12).rotateX(Math.PI / 2), dark, sd * 0.45, bodyTop + 0.2, (body0 + zR) / 2);
    for (const sd of [-1, 1]) { sideBox(g, sd * HW, sd * (HW + 0.03), 0.9, 1.45, body0 + 0.2, body0 + 1.2, alu);
      for (const z of [body0 + 0.45, body0 + 0.95]) meshIn(g, new THREE.CylinderGeometry(0.07, 0.07, 0.14, 12).rotateZ(Math.PI / 2), chrome, sd * (HW + 0.08), 1.18, z); }
    meshIn(g, new THREE.CylinderGeometry(0.06, 0.06, 0.6, 10), chrome, 0.6, bodyTop + 0.45, body0 + 0.6); meshIn(g, new THREE.CylinderGeometry(0.035, 0.05, 0.7, 10).rotateX(Math.PI / 2.4), chrome, 0.6, bodyTop + 0.78, body0 + 0.35);
  }
  mergeStatic(g);
  const r = 0.52, tw = 0.34, wheels = [];
  for (const sd of [-1, 1]) wheels.push(addWheel(g, sd * 1.02, zA, r, tw, true, tireM, rimM, 0, 24));
  for (const sd of [-1, 1]) for (const x of [0.86, 1.2]) wheels.push(addWheel(g, sd * x, zB, r, tw, false, tireM, rimM, 0, 24));   // Zwillingsreifen
  for (const w of wheels) sedanCap(w, tw, 0xd8dce0, 0xe8ebee, 8);
  return { g, wheels, beacon: [bR, bW] };
}
const SPEC_FIRE_ENGINE = { name: "Gotham Fire Engine", wheels: [[-1.22, -3.0], [1.22, -3.0], [-1.22, 2.4], [1.22, 2.4]], wb: 5.4, track: 2.44, pts: [-3.6, -1.6, 0.4, 2.4, 4.1], R: 1.55, circR: 1.5, enter: 5.5,
  maxN: 24, maxF: 30.6, acc: 5.5, steer: 0.55, jump: false, grade: 32, camD: 16, camH: 2.6, seat: [-0.7, 2.45, -3.9], bodyH: 3.3, bike: false, brake: 20,
  exits: [[-2.6, -3.6], [2.6, -3.6], [-2.6, 0.5], [2.6, 0.5], [0, -6.5], [0, 6.5]],
  msg: "Gotham Fire Engine: W/S Gas/Bremse, A/D lenken, V Kamera, R zurücksetzen, Shift aussteigen (Blinklicht beim Fahren)" };
const SPEC_FIRE_LADDER = { ...SPEC_FIRE_ENGINE, name: "Gotham Fire Ladder", wheels: [[-1.02, -2.4], [1.02, -2.4], [-1.2, 3.3], [1.2, 3.3]], wb: 5.7, track: 2.1, pts: [-3.2, -1.1, 1.1, 3.3, 5.0], R: 1.3, circR: 1.25, enter: 5, acc: 4.5, maxF: 27.8, steer: 0.55, camD: 15, camH: 2.4, seat: [-0.6, 2.35, -3.3], bodyH: 3.0,
  exits: [[-2.3, -3.2], [2.3, -3.2], [-2.3, 1.0], [2.3, 1.0], [0, -9.5], [0, 7.2]],
  msg: "Gotham Fire Ladder: W/S Gas/Bremse, A/D lenken, V Kamera, R zurücksetzen, Shift aussteigen (Blinklicht beim Fahren)" };
// Kommandowagen: Limousine wie das Polizeiauto (sedanKit), rot, weisses Band mit Schrift, Lichtbalken rot/weiss
function buildFireChief() {
  const paint = M(0xb3121a, { metalness: 0.4, roughness: 0.32 }), white = M(0xf2f2ee, { roughness: 0.45 }), dark = M(0x0a0b0c, { roughness: 0.7 });
  const glass = Glas(0x0a0e14, { metalness: 0.65, roughness: 0.08 }), chrome = M(0xa8adb3, { metalness: 0.9, roughness: 0.25 }), tireM = M(0x111111, { roughness: 0.92 }), rimM = M(0x2a2c30, { metalness: 0.6, roughness: 0.4 });
  const bR = new THREE.MeshStandardMaterial({ color: 0x5a0a0a, emissive: 0xff2020, emissiveIntensity: 0.2, transparent: true, opacity: 0.92 }), bW = new THREE.MeshStandardMaterial({ color: 0xbfc4cc, emissive: 0xffffff, emissiveIntensity: 0.2, transparent: true, opacity: 0.92 });
  const k = sedanKit(SEDAN, paint, glass, dark), g = k.g, word = fireText("FIRE CHIEF", "GOTHAM FIRE DEPT.");
  for (const sd of [-1, 1]) {
    k.skin(sd, -2.32, 2.36, 0.4, 0.55, k.bodyX, white, 0.004, 60, 2);                                                    // weisses Band
    k.skin(sd, -1.02, 0.88, 0.58, 0.95, k.bodyX, word, 0.008, 30, 8);                                                    // Schriftzug
    for (const f of [1.0, -0.36]) k.skin(sd, f, f - 0.012, f => k.arch(f) + 0.03, f => k.yT(f) - 0.02, k.bodyX, dark, 0.009, 1, 6);   // Tuerfugen
    sideBox(g, sd * (k.hw(0.85) - 0.06), sd * (k.hw(0.85) + 0.1), 0.97, 1.0, -0.88, -0.8, dark); sideBox(g, sd * (k.hw(0.85) + 0.06), sd * (k.hw(0.85) + 0.2), 0.96, 1.1, -0.92, -0.78, paint);   // Spiegel
    k.face(1, sd * 0.42, sd * 0.78, 0.63, 0.74, 0.012, mat.glow); k.face(-1, sd * 0.5, sd * 0.84, 0.72, 0.86, 0.012, mat.glowRed);
  }
  k.face(1, -0.4, 0.4, 0.5, 0.66, 0.008, dark); for (let x = -0.36; x <= 0.37; x += 0.06) k.face(1, x - 0.008, x + 0.008, 0.51, 0.65, 0.016, chrome);   // Grill
  k.face(1, -0.86, 0.86, 0.27, 0.45, 0.055, dark); k.face(-1, -0.88, 0.88, 0.27, 0.47, 0.04, dark);
  meshIn(g, new THREE.PlaneGeometry(0.9, 0.18), fireText("GOTHAM FIRE DEPT.", ""), 0, 0.76, -k.endF(0, 0.76, -1) + 0.012);   // hinten
  { const yb = 1.45, z = -0.38, alu = M(0x3a3d42, { metalness: 0.6, roughness: 0.35 });   // 2026-11-19 wie das Polizeiauto
    for (const sd of [-1, 1]) boxIn(g, sd * 0.52 - 0.04, sd * 0.52 + 0.04, 1.365, yb, z - 0.06, z + 0.06, dark); boxIn(g, -0.74, 0.74, yb, yb + 0.05, z - 0.15, z + 0.15, dark); boxIn(g, -0.72, 0.72, yb + 0.05, yb + 0.065, z - 0.14, z + 0.14, alu);
    for (let q = 0; q < 8; q++) { const x0 = -0.7 + q * 0.175; boxIn(g, x0, x0 + 0.16, yb + 0.065, yb + 0.15, z - 0.13, z + 0.13, q < 4 ? bR : bW); } boxIn(g, -0.72, 0.72, yb + 0.15, yb + 0.165, z - 0.14, z + 0.14, alu);
    polKit(g, { black: dark, chrome, paint }).rammschutz(-2.52, 0.3, 0.84, 0.95); for (const sd of [-1, 1]) k.face(1, sd * 0.14, sd * 0.26, 0.545, 0.6, 0.02, sd < 0 ? bR : bW);
    for (const sd of [-1, 1]) { meshIn(g, new THREE.CylinderGeometry(0.06, 0.07, 0.12, 12).rotateX(Math.PI / 2), chrome, sd * 0.88, 1.06, -0.98); meshIn(g, new THREE.CircleGeometry(0.055, 12), mat.glow, sd * 0.88, 1.06, -1.045, Math.PI); sideBox(g, sd * 0.8, sd * 0.86, 0.94, 1.03, -0.99, -0.95, dark); }
    const num = new THREE.MeshStandardMaterial({ map: canvasTex(256, 160, (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#f2f2ee"; c.font = "bold 120px Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("C1", W / 2, H / 2 + 6); }), transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2 });
    const rn = meshIn(g, new THREE.PlaneGeometry(0.75, 0.47), num, 0, 1.418, 0.45); rn.rotation.set(-Math.PI / 2, 0, 0); for (const x of [-0.35, 0.35]) meshIn(g, new THREE.CylinderGeometry(0.004, 0.006, 0.36, 4), dark, x, 1.59, 0.75); }
  mergeStatic(g);
  const wheels = [[-0.82, -1.45, true], [0.82, -1.45, true], [-0.82, 1.5, false], [0.82, 1.5, false]].map(([x, z, f]) => addWheel(g, x, z, 0.34, 0.24, f, tireM, rimM, 0, 24));
  for (const w of wheels) sedanCap(w, 0.24, 0x2a2c30, 0xc8ccd0, 6);
  return { g, wheels, beacon: [bR, bW] };
}
const SPEC_FIRE_CHIEF = { ...SPEC_POLICE, name: "Gotham Fire Chief", msg: "Gotham Fire Chief: W/S Gas/Bremse, A/D lenken, V Kamera, R zurücksetzen, L Autoaufzug, Shift aussteigen (Blinklicht beim Fahren)" };
// Dezente Beschriftung (Nicolas 2026-11-12: "nicht zu werbemaessig"): weisse Schrift ohne Rand, schlicht
const fireLabel = (str, px = 80) => { const t = canvasTex(1024, 160, (c, W, H) => { c.clearRect(0, 0, W, H); c.textAlign = "left"; c.textBaseline = "middle"; let p = px; c.font = "600 " + p + "px Arial, sans-serif"; while (c.measureText(str).width > W - 20) { p -= 2; c.font = "600 " + p + "px Arial, sans-serif"; } c.fillStyle = "#f4f4f2"; c.fillText(str, 10, H / 2 + 2); });
  t.repeat.set(1, 1); return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }); };
// Wappen: weisser Schild mit rotem Rand und GFD
const fireShield = () => { const t = canvasTex(160, 192, (c, W, H) => { c.clearRect(0, 0, W, H); const sh = () => { c.beginPath(); c.moveTo(12, 12); c.lineTo(W - 12, 12); c.lineTo(W - 12, 100); c.quadraticCurveTo(W - 14, 160, W / 2, 182); c.quadraticCurveTo(14, 160, 12, 100); c.closePath(); };
    sh(); c.fillStyle = "#f4f4f2"; c.fill(); c.lineWidth = 9; c.strokeStyle = "#8f0e14"; c.stroke(); c.fillStyle = "#8f0e14"; c.font = "bold 50px Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("GFD", W / 2, 88); });
  t.repeat.set(1, 1); return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }); };
// ---- Loeschfahrzeug "Engine 12" (Nicolas 2026-11-12, nach Foto eines Flughafen-Loeschfahrzeugs, eigene Form ohne Marken): vorne eine, hinten zwei
// Achsen mit grossen Einzelreifen, Panorama-Kabine vor der Vorderachse (Scheiben bis weit nach unten, schraege Front), Aufbau rot mit dunklen
// Geraeteraeumen, Dachreling, dezente Schrift "Gotham Fire Dept." mit Wappen und Nummer; Wasserwerfer auf dem Kabinendach dreht und neigt sich
// zum Ziel (built.monitor: yaw-Gruppe, pitch-Gruppe, Duesenspitze lokal 0/0/-1,15 in pitch).
function buildFireEngine() {
  const g = new THREE.Group(), zF = -4.75, zC = -2.0, zR = 5.0;
  const red = M(0xd0281f, { metalness: 0.35, roughness: 0.32 }), dark = M(0x3a3e44, { metalness: 0.35, roughness: 0.45 }), black = M(0x0d0e10, { roughness: 0.7 }), alu = M(0xb8bcc2, { metalness: 0.75, roughness: 0.3 });
  const glass = Glas(0x1a1f26, { metalness: 0.7, roughness: 0.08 }), tireM = M(0x121212, { roughness: 0.92 }), rimM = M(0x1c1d20, { metalness: 0.5, roughness: 0.45 });
  const bR = new THREE.MeshStandardMaterial({ color: 0x5a0a0a, emissive: 0xff2020, emissiveIntensity: 0.2, transparent: true, opacity: 0.92 }), bW = new THREE.MeshStandardMaterial({ color: 0xbfc4cc, emissive: 0xffffff, emissiveIntensity: 0.2, transparent: true, opacity: 0.92 });
  const shutter = (() => { const t = canvasTex(64, 256, (c, W, H) => { c.fillStyle = "#4a4e54"; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 8) { c.fillStyle = "#33363b"; c.fillRect(0, y, W, 2); } }); t.repeat.set(1, 1); return M(0xffffff, { map: t, metalness: 0.5, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -1 }); })();
  // Runder Querschnitt (von unten Mitte ueber die Seite nach oben Mitte): Breite hw, Unterkante yb, Oberkante yt, Radius oben r, unten rb
  const sec = (hw, yb, yt, r, rb = 0.08) => { const p = [[0, yb], [hw - rb, yb]];
    for (let k = 1; k <= 3; k++) { const a = -Math.PI / 2 + k / 3 * Math.PI / 2; p.push([hw - rb + rb * Math.cos(a), yb + rb + rb * Math.sin(a)]); }
    for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2; p.push([hw - r + r * Math.cos(a), yt - r + r * Math.sin(a)]); }
    p.push([0, yt]); return p; };
  const loftS = (st, m) => { const o = loftIn(g, st.map(([z, h]) => [-z, h]), m); const geo = mergeVertices(o.geometry); geo.computeVertexNormals(); o.geometry = geo; return o; };   // weich schattiert, Stationen in z
  // Kabine: gewoelbtes dunkles Glas, schraege Nase; darunter rote Front mit Stossfaenger
  loftS([[zF + 0.05, sec(1.18, 1.35, 1.75, 0.3)], [zF + 0.3, sec(1.38, 1.35, 2.45, 0.42)], [zF + 0.65, sec(1.47, 1.35, 2.95, 0.5)], [zF + 1.1, sec(1.5, 1.35, 3.18, 0.5)], [zC, sec(1.5, 1.35, 3.22, 0.5)]], glass);
  // Stationen [z, Breite, unten, oben, Radius] alle 7 cm mit Radausschnitten (vorher steckten die Raeder oben in der Seitenwand; Review 2026-12-24)
  const bogen = polArch([[3.0, 0.66], [-1.6, 0.66], [-3.2, 0.66]], 0, 0.08), mitRad = S => { const Z = new Set(S.map(q => q[0])); for (let z = S[0][0] + 0.07; z < S[S.length - 1][0]; z += 0.07) Z.add(+z.toFixed(3));
    return [...Z].sort((a, b) => a - b).map(z => { let i = 1; while (i < S.length - 1 && S[i][0] < z) i++; const [a, b] = [S[i - 1], S[i]], t = (z - a[0]) / (b[0] - a[0]), [hw, yb, yt, r] = [1, 2, 3, 4].map(k => a[k] + (b[k] - a[k]) * t), p = sec(hw, Math.max(yb, bogen(-z)), yt, r); for (let k = 1; k < p.length; k++) p[k][1] = Math.max(p[k][1], p[k - 1][1]); return [z, p]; }); };
  loftS(mitRad([[zF - 0.15, 1.2, 0.78, 1.4, 0.18], [zF + 0.15, 1.42, 0.75, 1.48, 0.2], [zF + 0.6, 1.5, 0.75, 1.5, 0.2], [zC, 1.5, 0.75, 1.5, 0.2]]), red);
  // Aufbau: rot, oben runde Kanten, faellt nach hinten ab, hinten abgerundet
  const AB = [[zC + 0.02, 1.5, 0.75, 3.3, 0.55], [zC + 1.0, 1.52, 0.75, 3.34, 0.55], [zR - 1.2, 1.52, 0.75, 3.05, 0.55], [zR - 0.35, 1.5, 0.75, 2.98, 0.55], [zR - 0.05, 1.38, 0.82, 2.85, 0.5], [zR + 0.08, 1.15, 0.95, 2.6, 0.4]], dach = tabF(AB.map(q => [-q[0], q[3]]));   // dach(-z): Dachhoehe
  loftS(mitRad(AB), red);
  for (const sd of [-1, 1]) {
    // dunkle Rolllaeden unten und Geraeteraum vorne bis oben (wie im Foto), grosse Nummer, dezente Schrift
    sideBox(g, sd * 1.52, sd * 1.535, 0.9, 2.95, zC + 0.25, zC + 1.75, shutter);
    sideBox(g, sd * 1.515, sd * 1.535, 0.9, 1.44, zC + 1.95, 0.8, shutter); sideBox(g, sd * 1.515, sd * 1.535, 1.5, 1.95, zC + 1.95, zR - 1.2, shutter);   // vor bzw. ueber den Radausschnitten
    for (const [za, zb] of [[zC + 0.1, 0.8], [3.98, zR - 0.4]]) sideBox(g, sd * 1.49, sd * 1.535, 0.82, 0.9, za, zb, dark);   // Schweller
    fireSign(g, fireLabel("12", 150), 0.9, 0.62, sd * 1.545, 2.25, zC + 1.0, sd);                                             // Nummer auf dem Rollladen
    fireSign(g, fireLabel("Gotham Fire Dept.", 80), 2.2, 0.34, sd * 1.53, 2.45, zC + 3.4, sd);                               // dezente Schrift
    fireSign(g, fireShield(), 0.42, 0.5, sd * 1.53, 2.4, zR - 1.0, sd);
    for (const z of [zC + 0.4, zC + 2.6, zR - 0.8]) sideBox(g, sd * 1.1, sd * 1.25, dach(-z) - 0.1, dach(-z) + 0.05, z - 0.12, z + 0.12, black);  // Umfeldleuchten oben
    boxIn(g, sd * 1.3 - 0.04, sd * 1.3 + 0.04, 2.6, 2.75, zC - 0.04, zC + 0.04, mat.glow);
    // Spiegel an Buegeln vorne
    boxIn(g, sd * 1.4, sd * 1.95, 2.55, 2.6, zF + 0.55, zF + 0.6, black); boxIn(g, sd * 1.92 - 0.06, sd * 1.92 + 0.06, 2.1, 2.7, zF + 0.5, zF + 0.62, black);
    boxIn(g, sd * 0.95 - 0.22, sd * 0.95 + 0.22, 0.95, 1.08, zF - 0.17, zF - 0.12, mat.glow);                               // Scheinwerfer
    boxIn(g, sd * 1.05 - 0.2, sd * 1.05 + 0.2, 1.62, 1.68, zF - 0.02, zF + 0.04, bR);
    boxIn(g, sd * 1.15 - 0.15, sd * 1.15 + 0.15, 1.05, 1.3, zR + 0.06, zR + 0.115, mat.glowRed);                             // Rueckleuchten
    sideBox(g, sd * 1.5, sd * 1.56, 0.9, 1.05, zF + 1.0, zF + 1.6, alu);                                                   // Trittstufe
  }
  // Frontstossfaenger mit rot-weissen Warnstreifen an den Ecken
  const chev = (() => { const t = canvasTex(128, 128, (c, W, H) => { c.fillStyle = "#f4f4f2"; c.fillRect(0, 0, W, H); c.fillStyle = "#c8231b"; for (let k = -4; k < 6; k++) { c.beginPath(); c.moveTo(k * 32, H); c.lineTo(k * 32 + 16, H); c.lineTo(k * 32 + 16 + H, 0); c.lineTo(k * 32 + H, 0); c.fill(); } }); t.repeat.set(1, 1); return M(0xffffff, { map: t, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }); })();
  for (const sd of [-1, 1]) boxIn(g, sd * 1.05 - 0.2, sd * 1.05 + 0.2, 0.8, 0.98, zF - 0.27, zF - 0.12, chev);
  boxIn(g, -1.1, 1.1, 0.65, 0.8, zF - 0.25, zF + 0.3, black);
  boxIn(g, -0.8, 0.8, 3.15, 3.24, zF + 1.2, zF + 1.45, black);                                                                  // Lichtbalken
  for (const sd of [-1, 1]) { const b = meshIn(g, new THREE.CapsuleGeometry(0.06, 0.45, 4, 10).rotateZ(Math.PI / 2), sd < 0 ? bR : bW, sd * 0.45, 3.295, zF + 1.32); b.scale.z = 1.1; }
  boxIn(g, -1.0, 1.0, 2.94, 3.04, zR - 0.6, zR - 0.4, black); for (const sd of [-1, 1]) boxIn(g, sd * 0.8 - 0.2, sd * 0.8 + 0.2, 3.04, 3.12, zR - 0.56, zR - 0.44, sd < 0 ? bR : bW);   // auf dem Heckdach (schwebte 25 cm darueber)
  // Radhaeuser geschlossen (Regel), drei Achsen, dunkle Kotfluegel-Kanten
  const axles = [-3.0, 1.6, 3.2];
  for (const z of axles) boxIn(g, -1.0, 1.0, 0.6, 1.4, z - 0.72, z + 0.72, black);
  // Wasserwerfer am langen Knickarm (Nicolas 2026-11-12, Fotos): Drehsockel hinter der Kabine, Unterarm 3,2 m, Oberarm mit Teleskop bis vor die
  // Kabine, Duesenkopf. Eingeklappt liegt er auf dem Dach, der Kopf ueber der Kabinenfront; beim Spritzen richtet er sich auf (monitorPose).
  const armM = M(0x34383d, { metalness: 0.55, roughness: 0.4 });
  const mon = new THREE.Group(); mon.position.set(0, 3.32, zC + 0.7); g.add(mon);
  meshIn(mon, new THREE.CylinderGeometry(0.42, 0.48, 0.2, 20), armM, 0, 0.1, 0);
  const yaw = new THREE.Group(); yaw.position.y = 0.2; mon.add(yaw);
  boxIn(yaw, -0.32, 0.32, 0, 0.3, -0.3, 0.3, armM);
  const low = new THREE.Group(); low.position.y = 0.25; yaw.add(low);
  for (const sd of [-1, 1]) boxIn(low, sd * 0.13 - 0.07, sd * 0.13 + 0.07, 0, 3.2, -0.12, 0.12, armM);
  for (let y = 0.4; y < 3.1; y += 0.45) boxIn(low, -0.13, 0.13, y, y + 0.06, -0.05, 0.05, armM);
  boxIn(low, -0.06, 0.06, 0.5, 2.8, 0.1, 0.22, alu); for (const sd of [-1, 1]) boxIn(low, sd * 0.175, sd * 0.205, 2.95, 3.38, -0.48, 0.12, armM);   // Laschen zum Gelenk des Oberarms
  const up = new THREE.Group(); up.position.set(0, 3.2, -0.32); low.add(up);
  meshIn(up, new THREE.CylinderGeometry(0.16, 0.16, 0.42, 14).rotateZ(Math.PI / 2), alu, 0, 0, 0);
  boxIn(up, -0.17, 0.17, -0.15, 0.15, -2.8, 0.25, armM);
  const tel = new THREE.Group(); tel.position.z = -2.2; up.add(tel); boxIn(tel, -0.12, 0.12, -0.11, 0.11, -2.4, 0, armM);
  const head = new THREE.Group(); head.position.z = -2.4; tel.add(head);
  boxIn(head, -0.2, 0.2, -0.25, 0.22, -0.55, 0.05, armM); boxIn(head, -0.205, 0.205, -0.05, 0.18, -0.45, -0.1, chev);
  meshIn(head, new THREE.CylinderGeometry(0.09, 0.12, 0.5, 14).rotateX(Math.PI / 2), alu, 0, -0.08, -0.8);
  meshIn(head, new THREE.TorusGeometry(0.1, 0.025, 6, 16), black, 0, -0.08, -1.04);
  meshIn(head, new THREE.BoxGeometry(0.18, 0.14, 0.2), black, 0.26, 0.05, -0.55);
  meshIn(head, new THREE.TorusGeometry(0.2, 0.045, 6, 14, Math.PI), black, 0, 0.175, 0.03, Math.PI / 2);                         // Schlauchbogen
  { const K = polKit(g, { black, chrome: alu, paint: red });   // 2026-11-19: Ergaenzungen
    for (const sd of [-1, 1]) { for (const z of [-3.0, 1.6, 3.2]) K.flare(sd, sd * 1.47, z, 0.63); for (const z of [-3.0 + 0.8, 3.2 + 0.85]) sideBox(g, sd * 1.0, sd * 1.5, 0.15, 0.75, z, z + 0.02, M(0x161616, { roughness: 0.95 }));
      for (const z of [zC + 0.3, zR - 1.2]) stabIn(g, [sd * 1.1, dach(-z) - 0.08, z], [sd * 1.1, 3.52, z], 0.02, alu, 6); meshIn(g, new THREE.CylinderGeometry(0.02, 0.02, zR - 1.2 - zC - 0.3, 6).rotateX(Math.PI / 2), alu, sd * 1.1, 3.52, (zC + 0.3 + zR - 1.2) / 2); }
    for (const sd of [-1, 1]) boxIn(g, sd * 0.5 - 0.03, sd * 0.5 + 0.03, 1.0, 3.3, zR + 0.12, zR + 0.16, alu); for (let y = 1.15; y < 3.25; y += 0.3) boxIn(g, -0.5, 0.5, y - 0.02, y + 0.02, zR + 0.12, zR + 0.16, alu); for (const sd of [-1, 1]) for (const y of [1.15, 2.4]) boxIn(g, sd * 0.48, sd * 0.52, y - 0.02, y + 0.02, zR + 0.04, zR + 0.13, alu);   // Heckleiter mit Haltern
    for (const sd of [-1, 1]) boxIn(g, sd * 0.95 - 0.3, sd * 0.95 + 0.3, 0.95, 1.2, zR + 0.06, zR + 0.095, chev);
    meshIn(g, new THREE.CylinderGeometry(0.27, 0.27, 0.3, 18).rotateZ(Math.PI / 2), black, 0.82, 1.9, zR + 0.26); for (const x of [0.65, 0.99]) meshIn(g, new THREE.CylinderGeometry(0.32, 0.32, 0.03, 18).rotateZ(Math.PI / 2), alu, x, 1.9, zR + 0.26); }   // Schlauchhaspel aussen am Heck (lag unsichtbar im Aufbau)
  g.remove(mon); mergeStatic(g); g.add(mon); for (const q of [mon, yaw, low, up, tel, head]) mergeStatic(q);
  low.rotation.x = Math.PI / 2; up.rotation.x = -Math.PI / 2;                                                                // eingeklappt (Start)
  const wheels = [];
  for (const [i, z] of axles.entries()) for (const sd of [-1, 1]) wheels.push(addWheel(g, sd * 1.22, z, 0.66, 0.55, i === 0, tireM, rimM, 14, 28));   // grosse Gelaendereifen mit Stollen
  for (const w of wheels) sedanCap(w, 0.55, 0x1c1d20, 0x3a3d42, 8);
  return { g, wheels, beacon: [bR, bW], monitor: { yaw, low, up, tel, head, tip: new THREE.Vector3(0, -0.08, -1.08), k: 0, idle: 99 } };
}
// ---- Ruestwagen mit Kran "Rescue 5" (Nicolas 2026-11-12, nach Foto, eigene Form ohne Marken): Frontkabine, Kran hinter der Kabine (Knickarm, Haken
// am Seil), Aufbau mit teils offenen Geraeteraeumen (Ausruestung sichtbar), vorne eine, hinten zwei Achsen, dezente Schrift
function buildFireCrane() {
  const g = new THREE.Group(), HW = 1.27, zF = -4.75, zC = -2.75, zR = 4.55;
  const red = M(0xc8231b, { metalness: 0.3, roughness: 0.38 }), dark = M(0x26292d, { metalness: 0.35, roughness: 0.5 }), black = M(0x0d0e10, { roughness: 0.7 }), alu = M(0xb8bcc2, { metalness: 0.75, roughness: 0.3 });
  const glass = Glas(0x0b1016, { metalness: 0.7, roughness: 0.06 }), tireM = M(0x121212, { roughness: 0.92 }), rimM = M(0xc8ccd0, { metalness: 0.8, roughness: 0.3 }), white = M(0xf2f2ee, { roughness: 0.45 });
  const bR = new THREE.MeshStandardMaterial({ color: 0x5a0a0a, emissive: 0xff2020, emissiveIntensity: 0.2, transparent: true, opacity: 0.92 }), bW = new THREE.MeshStandardMaterial({ color: 0xbfc4cc, emissive: 0xffffff, emissiveIntensity: 0.2, transparent: true, opacity: 0.92 });
  const shutter = (() => { const t = canvasTex(64, 256, (c, W, H) => { c.fillStyle = "#b9bdc2"; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 8) { c.fillStyle = "#8a8e93"; c.fillRect(0, y, W, 2); } }); t.repeat.set(1, 1); return M(0xffffff, { map: t, metalness: 0.6, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -1 }); })();
  boxIn(g, -0.55, 0.55, 0.55, 0.85, zF + 0.4, zR - 0.3, black);                                                                // Rahmen
  // Kabine: senkrechte Front, unten weiss, Grill, grosse Frontscheibe
  const RAD = [[-3.75, 0.56], [1.75, 0.56], [3.25, 0.56]];   // Achsen, Radius: Radausschnitte unten in Kabine und Aufbau (Review 2026-12-24)
  kastenRad(g, 0, 2 * HW, 1.0, 1.35, zF, zC, red, RAD, 0.08); boxIn(g, -HW, HW, 1.35, 3.3, zF, zC, red); boxIn(g, -HW + 0.05, HW - 0.05, 3.3, 3.45, zF + 0.15, zC - 0.05, red);
  boxIn(g, -HW + 0.05, HW - 0.05, 0.75, 1.45, zF - 0.06, zF + 0.4, white);                                                    // weisse Front unten
  for (let y = 1.55; y < 2.15; y += 0.12) boxIn(g, -0.6, 0.6, y, y + 0.05, zF - 0.03, zF, black);                              // Grill
  boxIn(g, -HW + 0.1, HW - 0.1, 2.25, 3.1, zF - 0.02, zF + 0.02, glass);
  boxIn(g, -HW, HW, 0.62, 0.85, zF - 0.15, zF + 0.3, black);
  for (const sd of [-1, 1]) {
    boxIn(g, sd * (HW - 0.3) - 0.2, sd * (HW - 0.3) + 0.2, 1.05, 1.2, zF - 0.07, zF - 0.03, mat.glow);
    sideBox(g, sd * (HW - 0.02), sd * (HW + 0.02), 2.2, 3.05, zF + 0.3, zC - 0.25, glass);                                  // Seitenfenster
    sideBox(g, sd * (HW + 0.02), sd * (HW + 0.38), 2.3, 2.85, zF + 0.25, zF + 0.32, black);
    sideBox(g, sd * HW, sd * (HW + 0.01), 1.7, 1.8, zF + 0.05, zC - 0.05, white);                                           // weisses Band
    fireSign(g, fireLabel("Gotham Fire Dept."), 1.4, 0.24, sd * (HW + 0.013), 1.55, (zF + zC) / 2, sd);
  }
  boxIn(g, -0.8, 0.8, 3.45, 3.52, zF + 0.3, zF + 0.55, black);
  for (const sd of [-1, 1]) meshIn(g, new THREE.CapsuleGeometry(0.07, 0.42, 4, 10).rotateZ(Math.PI / 2), sd < 0 ? bR : bW, sd * 0.42, 3.6, zF + 0.42);
  // Kran: Drehsaeule hinter der Kabine, Hauptarm schraeg hoch, Knickarm nach vorne ueber die Kabine, Seil mit Haken
  const cz = zC + 0.55; boxIn(g, -HW, HW, 0.85, 1.6, zC + 0.05, zC + 1.1, dark); meshIn(g, new THREE.CylinderGeometry(0.42, 0.48, 0.5, 18), dark, 0, 1.85, cz);
  boxIn(g, -0.3, 0.3, 2.1, 3.45, cz - 0.3, cz + 0.3, red);                                                                      // Saeule (2026-11-19 niedriger: Kran liegt nach hinten auf dem Aufbau)
  const arm = (x0, y0, z0, x1, y1, z1, w, h, m) => { const d = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0), L = d.length(), o = new THREE.Mesh(new THREE.BoxGeometry(w, h, L), m);
    o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.lookAt(x1, y1, z1); g.add(o); return o; };
  arm(0, 3.42, cz, 0, 3.48, zR - 1.2, 0.5, 0.42, red);                                                                             // Hauptarm nach hinten auf dem Aufbau
  arm(0, 3.85, zR - 1.2, 0, 3.85, cz + 0.6, 0.36, 0.34, dark); arm(0, 3.85, cz + 0.6, 0, 3.85, cz + 0.1, 0.26, 0.24, dark);   // Knickarm zurueckgeklappt, Ausschub
  meshIn(g, new THREE.CylinderGeometry(0.16, 0.16, 0.56, 14).rotateZ(Math.PI / 2), alu, 0, 3.66, zR - 1.2);                   // Gelenk
  arm(0, 3.3, cz + 0.6, 0, 3.55, cz + 2.4, 0.14, 0.14, alu);                                                                     // Hydraulikzylinder
  for (const z of [cz + 2.0, zR - 1.8]) boxIn(g, -0.35, 0.35, 3.2, 3.24, z - 0.12, z + 0.12, dark);                               // Auflagen
  meshIn(g, new THREE.CylinderGeometry(0.012, 0.012, 0.35, 4), black, 0, 3.55, cz + 0.12);                                      // Seil
  meshIn(g, new THREE.TorusGeometry(0.12, 0.035, 6, 14, Math.PI * 1.4), alu, 0, 3.32, cz + 0.12);                              // Haken (eingehaengt)
  // Aufbau: Rolllaeden, zwei Raeume offen mit Ausruestung, Stuetzen
  const HI = HW - 0.45, zB = zC + 1.15;   // Kern, Boden mit Radausschnitten und Dachstreifen; die Seiten stehen als Felder davor, offene Felder bleiben frei (vorher steckten die Geraeteraeume im geschlossenen Aufbau)
  boxIn(g, -HI, HI, 1.3, 3.0, zB, zR, red); kastenRad(g, 0, 2 * HW, 0.95, 1.3, zB, zR, red, RAD, 0.08); boxIn(g, -HW, HW, 3.0, 3.15, zB, zR, red); boxIn(g, -HW, HW, 3.15, 3.2, zB, zR, white);
  const col = [0xffd43b, 0x2f6fd8, 0xe07012, 0x3aa35a, 0xd23a3a].map(c => M(c, { roughness: 0.6 }));
  for (const sd of [-1, 1]) {
    const n = 3, len = (zR - 0.2 - (zC + 1.3)) / n; let zVoll = zB; const feld = z => { if (z - zVoll > 0.01) sideBox(g, sd * HI, sd * HW, 1.3, 3.0, zVoll, z, red); };
    for (let i = 0; i < n; i++) { const z0 = zC + 1.3 + i * len, z1 = z0 + len - 0.12, open = sd > 0 ? i !== 1 : i === 0;
      if (open) { feld(z0); zVoll = z1; sideBox(g, sd * HI, sd * (HI + 0.02), 1.3, 3.0, z0, z1, dark);                                    // offener Raum: Rueckwand, Regale, Geraete
        for (const y of [1.6, 2.3]) sideBox(g, sd * HI, sd * (HW - 0.02), y, y + 0.04, z0, z1, alu);
        for (let k = 0; k < 4; k++) sideBox(g, sd * (HW - 0.4), sd * (HW - 0.12), 1.64 + (k % 2) * 0.7, 1.64 + (k % 2) * 0.7 + 0.35 + (k % 3) * 0.1, z0 + 0.1 + k * (len - 0.3) / 4, z0 + 0.1 + k * (len - 0.3) / 4 + 0.22, col[(k + i) % 5]); }
      else sideBox(g, sd * (HW - 0.01), sd * (HW + 0.012), 1.36, 2.96, z0, z1, shutter); }
    feld(zR); sideBox(g, sd * (HW - 0.01), sd * (HW + 0.012), 1.24, 1.29, zB, zR, alu);
    boxIn(g, sd * (HW - 0.35) - 0.18, sd * (HW - 0.35) + 0.18, 1.05, 1.3, zR, zR + 0.035, mat.glowRed);
    boxIn(g, sd * (HW - 0.15), sd * (HW + 0.3), 0.72, 1.0, zC + 1.2, zC + 1.45, alu); boxAt(g, 0.26, 0.05, 0.3, alu, sd * (HW + 0.16), 0.7, zC + 1.325);   // Abstuetzung mit Fuss
  }
  for (const sd of [-1, 1]) fireSign(g, fireLabel("Rescue 5", 90), 0.9, 0.26, sd * (HW + 0.01), 1.1, zC + 1.75, sd);
  boxIn(g, -HW + 0.2, HW - 0.2, 1.3, 3.0, zR, zR + 0.012, shutter);
  const axles = [-3.75, 1.75, 3.25]; for (const z of axles) boxIn(g, -0.95, 0.95, 0.55, 1.35, z - 0.66, z + 0.66, black);
  { const K = polKit(g, { black, chrome: alu, paint: red });   // 2026-11-19: Verbreiterungen, Spritzlappen, Tuerfugen, Griffe, Lichtbalken mit Segmenten, Warnstreifen hinten, geschlossene Radhaeuser bleiben
    for (const sd of [-1, 1]) { for (const z of [-3.75, 1.75, 3.25]) K.flare(sd, sd * (HW - 0.03), z, 0.54); for (const z of [-3.75 + 0.7, 3.25 + 0.75]) sideBox(g, sd * 0.85, sd * 1.25, 0.15, z < 0 ? 1.02 : 0.97, z, z + 0.02, M(0x161616, { roughness: 0.95 }));
      for (const z of [zF + 1.0]) sideBox(g, sd * HW, sd * (HW + 0.015), 1.0, 3.25, z - 0.012, z + 0.012, black); boxAt(g, 0.04, 0.05, 0.16, alu, sd * (HW + 0.02), 1.9, zF + 0.85);
      for (const y of [0.75, 1.05]) sideBox(g, sd * (HW - 0.2), sd * (HW + 0.08), y - 0.02, y + 0.02, zF + 0.05, zF + 0.32, alu); }
    const chv = canvasTex(128, 128, (c, W, H) => { c.fillStyle = "#f4f4f2"; c.fillRect(0, 0, W, H); c.fillStyle = "#c8231b"; for (let k = -4; k < 6; k++) { c.beginPath(); c.moveTo(k * 32, H); c.lineTo(k * 32 + 16, H); c.lineTo(k * 32 + 16 + H, 0); c.lineTo(k * 32 + H, 0); c.fill(); } });
    for (const sd of [-1, 1]) boxIn(g, sd * 0.7 - 0.4, sd * 0.7 + 0.4, 0.95, 1.25, zR, zR + 0.02, M(0xffffff, { map: chv, roughness: 0.5 }));   
    for (let q = 0; q < 8; q++) { const x0 = -0.78 + q * 0.195; boxIn(g, x0, x0 + 0.18, 3.52, 3.6, zF + 0.32, zF + 0.53, q < 4 ? bR : bW); } }
  mergeStatic(g);
  const wheels = [];
  for (const [i, z] of axles.entries()) for (const sd of [-1, 1]) wheels.push(addWheel(g, sd * 1.05, z, 0.56, 0.42, i === 0, tireM, rimM, 0, 28));
  for (const w of wheels) sedanCap(w, 0.42, 0xc8ccd0, 0xe2e5e8, 10);
  return { g, wheels, beacon: [bR, bW] };
}
// Arm-Wasserwerfer bewegen (Spiel und Werkstatt): k 0 = eingeklappt auf dem Dach, 1 = aufgerichtet; active = Leertaste gehalten (klappt nach 4 s
// ohne Spritzen wieder ein). yawRel = Blickrichtung relativ zum Fahrzeug, el = Neigung der Duese. Rueckgabe: Duesenspitze in Weltkoordinaten
// und ob er bereit ist (ganz aufgerichtet).
function monitorPose(g, mon, yawRel, el, dt, active) {
  mon.idle = active ? 0 : mon.idle + dt;
  const want = mon.idle < 4 ? 1 : 0; mon.k += Math.max(-dt / 1.8, Math.min(dt / 1.8, want - mon.k));
  const k = mon.k * mon.k * (3 - 2 * mon.k), lowX = Math.PI / 2 + (0.2 - Math.PI / 2) * k;
  mon.low.rotation.x = lowX; mon.up.rotation.x = -lowX; mon.tel.position.z = -2.2;   // Teleskop immer ausgefahren (eingeklappt liegt der Kopf ueber der Kabinenfront, Foto)
  mon.yaw.rotation.y = yawRel * k; mon.up.rotation.x = -lowX + el * 0.8 * k; mon.head.rotation.x = el * 0.2 * k;   // vorderer Armteil neigt sich mit (Nicolas 2026-11-12)
  g.updateMatrixWorld(true); return { tip: mon.head.localToWorld(mon.tip.clone()), ready: mon.k > 0.97 };
}
// Kamera auf dem vorderen Armteil (Nicolas 2026-11-12: beim Spritzen weiter oben, auf dem Arm beim Gelenk, nicht vorne an der Duese); schaut
// weich zum Auftreffpunkt. Aktiv ab halb aufgerichtetem Arm. Rueckgabe: true, wenn sie die Kamera gesetzt hat.
function monitorCamera(mon, impact, dt) {
  if (mon.k < 0.6) { mon.camT = null; return false; }
  camera.position.copy(mon.up.localToWorld(new THREE.Vector3(2.0, 2.6, 2.4)));   // hoch, hinter und neben dem Gelenk: Blick am Arm vorbei aufs Ziel (Nicolas: Kran verdeckte die Sicht)
  if (!mon.camT) mon.camT = impact.clone(); else mon.camT.lerp(impact, Math.min(1, dt * 6));
  camera.up.set(0, 1, 0); camera.lookAt(mon.camT); return true;
}
// ---- Stadt- und Baufahrzeuge (Nicolas 2026-11-12, eigene Entwuerfe ohne Marken): Abschleppwagen "Gotham Towing", Stadtbus "Gotham Transit",
// Baustellen-Lader mit Schaufel vorne und offener Mulde voller Steine hinten (schiebt mit der Schaufel andere Fahrzeuge, spec.push). Vorne = -z.
const lightBar = (g, y, z, w, cA, cB) => { boxIn(g, -w / 2, w / 2, y, y + 0.06, z - 0.12, z + 0.12, M(0x111214, { roughness: 0.7 }));
  const a = new THREE.MeshStandardMaterial({ color: cA, emissive: cA, emissiveIntensity: 0.2, transparent: true, opacity: 0.92 }), b = new THREE.MeshStandardMaterial({ color: cB, emissive: cB, emissiveIntensity: 0.2, transparent: true, opacity: 0.92 });
  for (const sd of [-1, 1]) meshIn(g, new THREE.CapsuleGeometry(0.065, w * 0.32, 4, 10).rotateZ(Math.PI / 2), sd < 0 ? a : b, sd * w * 0.25, y + 0.13, z); return [a, b]; };
// Abschleppwagen: Haubenkabine, Heckausleger mit Seil und Haken, Unterfahrlift, orange Warnlichter, gelb mit schwarzer Schuerze
function buildTowTruck() {
  const g = new THREE.Group(), HW = 1.2, zF = -3.7, zR = 3.9;
  const paint = M(0xf2b705, { metalness: 0.3, roughness: 0.35 }), black = M(0x141516, { roughness: 0.7 }), chrome = M(0xc8ccd0, { metalness: 0.9, roughness: 0.22 }), steel = M(0x4a4e54, { metalness: 0.6, roughness: 0.4 });
  const glass = Glas(0x0b1016, { metalness: 0.7, roughness: 0.06 }), tireM = M(0x121212, { roughness: 0.92 }), rimM = M(0xc8ccd0, { metalness: 0.8, roughness: 0.3 });
  boxIn(g, -0.5, 0.5, 0.5, 0.78, zF + 0.3, zR - 0.2, black);                                                                   // Rahmen
  const RAD = [[-2.2, 0.48], [2.0, 0.48]];   // Radausschnitte (Review 2026-12-24)
  kastenRad(g, 0, 2 * HW - 0.2, 0.78, 1.25, zF, zF + 1.6, paint, RAD); boxIn(g, -HW + 0.1, HW - 0.1, 1.25, 1.55, zF, zF + 1.6, paint); boxIn(g, -HW + 0.12, HW - 0.12, 1.55, 1.62, zF + 0.1, zF + 1.6, paint);   // Haube
  for (let y = 0.95; y < 1.45; y += 0.1) boxIn(g, -0.62, 0.62, y, y + 0.05, zF - 0.03, zF, chrome);                            // Grill
  boxIn(g, -HW, HW, 0.55, 0.82, zF - 0.18, zF + 0.1, chrome);                                                                   // Stossstange
  kastenRad(g, 0, 2 * HW, 0.78, 1.25, zF + 1.6, zF + 3.4, paint, RAD); boxIn(g, -HW, HW, 1.25, 2.75, zF + 1.6, zF + 3.4, paint); boxIn(g, -HW + 0.08, HW - 0.08, 1.75, 2.6, zF + 1.58, zF + 1.62, glass);   // Kabine, Frontscheibe
  for (const sd of [-1, 1]) { sideBox(g, sd * (HW - 0.02), sd * (HW + 0.02), 1.75, 2.55, zF + 1.75, zF + 3.2, glass);
    boxIn(g, sd * 0.8 - 0.18, sd * 0.8 + 0.18, 1.2, 1.38, zF - 0.03, zF, mat.glow); sideBox(g, sd * (HW + 0.02), sd * (HW + 0.3), 2.0, 2.45, zF + 1.7, zF + 1.78, black);
    kastenRad(g, sd * (HW + 0.004), 0.016, 0.78, 1.08, zF + 1.6, zR, black, RAD); kastenRad(g, sd * (HW - 0.096), 0.016, 0.78, 1.08, zF + 0.1, zF + 1.6, black, RAD);   // schwarze Schuerze, an der schmaleren Haube entsprechend weiter innen
    fireSign(g, fireLabel("Gotham Towing · 24h", 70), 1.55, 0.26, sd * (HW + 0.012), 1.5, zF + 2.5, sd);
    boxIn(g, sd * (HW - 0.3) - 0.15, sd * (HW - 0.3) + 0.15, 1.0, 1.2, zR, zR + 0.02, mat.glowRed); }
  const tow = lightBar(g, 2.75, zF + 2.5, 1.7, 0xff9a10, 0xff9a10);
  // Heck: Pritsche mit Kasten, A-Ausleger mit Seil und Haken, Unterfahrlift
  kastenRad(g, 0, 2 * HW, 0.78, 1.15, zF + 3.45, zR, steel, RAD);
  for (const sd of [-1, 1]) boxIn(g, sd * (HW - 0.05) - 0.05, sd * (HW - 0.05) + 0.05, 1.15, 1.6, zF + 3.45, zR - 1.2, steel);
  const arm = (x0, y0, z0, x1, y1, z1, w, m) => { const d = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0), o = new THREE.Mesh(new THREE.BoxGeometry(w, w, d.length()), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.lookAt(x1, y1, z1); g.add(o); };
  for (const sd of [-1, 1]) arm(sd * 0.7, 1.15, zR - 2.2, sd * 0.15, 3.2, zR - 0.3, 0.16, paint);                                // A-Rahmen
  arm(0, 3.2, zR - 0.3, 0, 2.6, zR + 0.6, 0.18, paint); meshIn(g, new THREE.CylinderGeometry(0.012, 0.012, 1.4, 4), black, 0, 1.9, zR + 0.6);
  meshIn(g, new THREE.TorusGeometry(0.1, 0.03, 6, 12, Math.PI * 1.4), chrome, 0, 1.15, zR + 0.6);
  for (const z of [-2.2, 2.0]) boxIn(g, -0.95, 0.95, 0.5, 1.2, z - 0.6, z + 0.6, black);                                        // Radhaeuser
  mergeStatic(g);
  // Unterfahrlift (beweglich, hebt beim Abschleppen an): Ausleger, Querholm, zwei Radgabeln (Abstand Spur eines Autos)
  const lift = new THREE.Group(); g.add(lift);
  boxIn(lift, -0.12, 0.12, 0.45, 0.6, zR - 0.4, zR + 1.0, steel); boxIn(lift, -1.1, 1.1, 0.42, 0.56, zR + 0.85, zR + 1.06, steel);
  for (const sd of [-1, 1]) { boxIn(lift, sd * 0.8 - 0.04, sd * 0.8 + 0.04, 0.42, 0.52, zR + 1.05, zR + 1.95, steel); boxIn(lift, sd * 1.05 - 0.04, sd * 1.05 + 0.04, 0.42, 0.52, zR + 1.05, zR + 1.95, steel); }
  boxIn(lift, -0.12, 0.12, 0.45, 0.6, zR + 1.0, zR + 1.5, steel);                                                            // Ausleger ausgefahren
  const wheels = [];
  for (const sd of [-1, 1]) wheels.push(addWheel(g, sd * 0.98, -2.2, 0.48, 0.3, true, tireM, rimM, 0, 24));
  for (const sd of [-1, 1]) for (const x of [0.82, 1.12]) wheels.push(addWheel(g, sd * x, 2.0, 0.48, 0.28, false, tireM, rimM, 0, 24));
  for (const w of wheels) sedanCap(w, 0.28, 0xc8ccd0, 0xe2e5e8, 8);
  return { g, wheels, beacon: tow, lift };
}
const SPEC_TOW = { name: "Gotham Towing", wheels: [[-0.98, -2.2], [0.98, -2.2], [-0.98, 2.0], [0.98, 2.0]], wb: 4.2, track: 1.96, pts: [-2.6, -0.8, 1.0, 2.8], R: 1.15, circR: 1.1, enter: 4.5,
  maxN: 26, maxF: 33.3, acc: 7, steer: 0.6, jump: false, grade: 32, camD: 13, camH: 2.2, seat: [-0.55, 2.2, -1.2], bodyH: 2.8, bike: false, brake: 22,
  tow: { z: 5.6 },                                                                                                              // Radgabeln des Unterfahrlifts (lokal z): dort sitzt die gegriffene Achse
  exits: [[-2.1, -1.2], [2.1, -1.2], [-2.1, 1.0], [2.1, 1.0], [0, -4.8], [0, 5.2]],
  msg: "Gotham Towing (Abschleppwagen): W/S Gas/Bremse, A/D lenken, rückwärts an ein Auto + Leertaste = abschleppen / absetzen, V Kamera, R zurücksetzen, Shift aussteigen" };
// Abschleppen (Nicolas 2026-11-13, Spiel und Werkstatt): rueckwaerts an die Vorder- oder Hinterachse eines Autos, Leertaste = der Unterfahrlift greift
// diese Achse, hebt sie an (TOW.lift) und das Auto rollt auf der anderen Achse hinterher (Anhaenger: die Rollachse wird zum Haken gezogen);
// nochmal Leertaste = absetzen. Nur Autos (keine Zweiraeder, keine Ketten, Radstand bis TOW.maxWb). Mit Last faehrt der Abschleppwagen langsamer.
const TOW = { reach: 2.0, lift: 0.5, maxWb: 3.6, slow: 0.7 };
function towHitch(T) { const z = T.spec.tow.z; return [T.x + z * Math.sin(T.h), T.z + z * Math.cos(T.h)]; }
function towAxles(v) { const zs = v.spec.wheels.map(w => w[1]); return [Math.min(...zs), Math.max(...zs)]; }
// naechstes Auto mit einer Achse am Haken: { v, az (gegriffene Achse, lokal z), oz (Rollachse) } oder Grund als Text
function towFind(T, list) {
  const [hx, hz] = towHitch(T); let best = null, bd = TOW.reach, why = "";
  for (const v of list) { if (v === T || v.on || v.dead) continue;
    for (const az of towAxles(v)) { const d = Math.hypot(v.x + az * Math.sin(v.h) - hx, v.z + az * Math.cos(v.h) - hz); if (d >= bd) continue;
      if (v.spec.bike || v.spec.tracks || !v.spec.track || v.spec.wb > TOW.maxWb) { why = v.label || v.name || v.spec.name; continue; }
      const [a, b] = towAxles(v); best = { v, az, oz: az === a ? b : a }; bd = d; } }
  return best || why;
}
// Lage des gezogenen Autos aus dem Haken: Rollachse bleibt am Boden und wird nachgezogen, gegriffene Achse sitzt in der Radgabel; liefert die Neigung
function towFollow(T, t) {
  const v = t.v, [hx, hz] = towHitch(T), D = Math.abs(t.az - t.oz), sg = Math.sign(t.az - t.oz);
  const gx = v.x + t.oz * Math.sin(v.h), gz = v.z + t.oz * Math.cos(v.h), dx = hx - gx, dz = hz - gz, l = Math.hypot(dx, dz) || 1;
  v.h = Math.atan2(sg * dx / l, sg * dz / l); v.x = hx - t.az * Math.sin(v.h); v.z = hz - t.az * Math.cos(v.h);
  return -sg * Math.atan2(TOW.lift, D);                                                                                          // vorne gegriffen (sg < 0) = Nase hoch
}
// Stadtbus "Gotham Transit" (ueberarbeitet 2026-11-19, Nicolas: "Bus auch ueberarbeiten – vor allem die Ausscherung fuer die Reifen"): Niederflur, 12 m. Karosserie als Loft
// mit ausgeschnittenen Radlaeufen (vorher steckten die Raeder in einem durchgehenden Kasten), schwarze Radlauf-Kanten, Schuerze zwischen den Achsen; Fensterband mit
// Streben, cremefarbenes Dachband, runde Dachkanten; Front mit grosser Scheibe, Wischern, Zielanzeige, Scheinwerfern im Gehaeuse, Blinkern, Stossfaenger, Kennzeichen, Logo,
// Spiegel an gebogenen Armen; zwei Doppeltueren rechts mit Rahmen, Gummi und Griffstangen, Liniennummer an der Seite, Werbeflaeche links; Heck mit Motorgitter, Heckscheibe,
// Leuchten, Liniennummer; Dach mit Klimaanlage (Gitter), Akkukasten, zwei Dachluken. Hinten Zwillingsreifen. Vorne = -z, Ursprung Mitte.
function buildBus() {
  const g = new THREE.Group(), HW = 1.27, zF = -6.0, zR = 6.0, H = 3.05;
  const paint = M(0x1f4f8f, { metalness: 0.3, roughness: 0.35, flatShading: true }), cream = M(0xf0ece0, { roughness: 0.45 }), black = M(0x101113, { roughness: 0.7 }), grey = M(0x8a8e94, { metalness: 0.4, roughness: 0.45 });
  const glass = Glas(0x0b1016, { metalness: 0.7, roughness: 0.06 }), tireM = M(0x121212, { roughness: 0.92 }), rimM = M(0xb8bcc2, { metalness: 0.7, roughness: 0.35 }), gummi = M(0x1a1a1a, { roughness: 0.95 }), chrome = M(0xc8ccd0, { metalness: 0.9, roughness: 0.22 });
  const yb = polArch([[3.6, 0.5], [-2.4, 0.5]], 0.32, 0.1), hw = tabF([[6.0, 1.16], [5.92, 1.25], [5.8, 1.27], [-5.85, 1.27], [-6.0, 1.2]]), yt = tabF([[6.0, 2.85], [5.85, 3.0], [5.6, 3.05], [-5.8, 3.05], [-6.0, 2.95]]);
  const FS = []; for (let f = 6.0; f > -6.0; f -= 0.06) FS.push(+f.toFixed(3)); FS.push(-6.0);
  loftIn(g, FS.map(f => { const b = yb(f), w = hw(f), t = yt(f); return [f, [[0, b], [w - 0.05, b], [w, b + 0.05], [w, t - 0.18], [w - 0.06, t - 0.06], [w - 0.18, t], [0, t]]]; }), paint);
  // Radlauf-Kanten (schwarz), Schuerze unten
  for (const sd of [-1, 1]) for (const z of [-3.6, 2.4]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 6, 20, Math.PI), black); t.rotation.y = Math.PI / 2; t.position.set(sd * (HW + 0.005), 0.5, z); g.add(t); }
  for (const sd of [-1, 1]) for (const [z0, z1] of [[-5.85, -4.25], [-2.95, 1.75], [3.05, 5.85]]) sideBox(g, sd * (HW - 0.02), sd * (HW + 0.01), 0.3, 0.42, z0, z1, black);
  // Fensterband, Streben, Dachband
  for (const sd of [-1, 1]) { const X = sd * HW;
    sideBox(g, X, X + sd * 0.012, 1.12, 2.5, sd > 0 ? -4.3 : -5.4, sd > 0 ? -0.75 : 5.6, glass); if (sd > 0) { sideBox(g, X, X + sd * 0.012, 1.12, 2.5, 0.8, 5.6, glass); }
    for (let z = -5.2; z < 5.7; z += 1.45) sideBox(g, X, X + sd * 0.02, 1.1, 2.52, z - 0.05, z + 0.05, black);
    sideBox(g, X, X + sd * 0.016, 2.52, 2.98, -5.75, 5.85, cream); sideBox(g, X, X + sd * 0.02, 1.08, 1.12, -5.75, 5.85, black); sideBox(g, X, X + sd * 0.016, 0.82, 0.95, -5.7, 5.8, cream);
    sideBox(g, X, X + sd * 0.03, 0.6, 0.7, -5.84, -5.62, M(0xffa020, { emissive: 0x804000 })); }
  // Tueren rechts: je zwei Fluegel mit Rahmen, Gummi in der Mitte, Griffstangen, Trittlicht
  for (const [z0, z1] of [[-5.55, -4.35], [-0.65, 0.65]]) { const X = HW, zm = (z0 + z1) / 2;
    sideBox(g, X - 0.01, X + 0.02, 0.32, 2.6, z0 - 0.04, z1 + 0.04, black); sideBox(g, X + 0.005, X + 0.022, 0.4, 2.5, z0, z1, glass); sideBox(g, X + 0.02, X + 0.03, 0.4, 2.5, zm - 0.03, zm + 0.03, gummi);
    for (const z of [z0 + 0.12, z1 - 0.12]) sideBox(g, X + 0.02, X + 0.06, 1.0, 1.9, z - 0.015, z + 0.015, chrome); sideBox(g, X + 0.005, X + 0.03, 0.34, 0.37, z0, z1, M(0xfff2c0, { emissive: 0x806020 })); }
  // Liniennummer seitlich, Schrift, Werbeflaeche links
  { const lin = canvasTex(256, 64, (c, W, Hh) => { c.fillStyle = "#111"; c.fillRect(0, 0, W, Hh); c.fillStyle = "#ffb020"; c.font = "bold 46px Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("12", W / 2, Hh / 2 + 2); });
    fireSign(g, new THREE.MeshBasicMaterial({ map: lin }), 0.5, 0.18, HW + 0.025, 2.38, -3.9, 1); fireSign(g, new THREE.MeshBasicMaterial({ map: lin }), 0.6, 0.2, 0, 2.7, zR + 0.012, 0, 1); }
  for (const sd of [-1, 1]) fireSign(g, fireLabel("Gotham Transit", 80), 2.0, 0.3, sd * (HW + 0.02), 0.66, sd > 0 ? 3.2 : -1.5, sd);
  { const ad = canvasTex(512, 128, (c, W, Hh) => { const gr = c.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, "#151515"); gr.addColorStop(1, "#3a2a0a"); c.fillStyle = gr; c.fillRect(0, 0, W, Hh); c.fillStyle = "#e8c547"; c.font = "bold 40px Georgia, serif"; c.textAlign = "center"; c.fillText("GOTHAM ROYAL CASINO", W / 2, 60); c.fillStyle = "#ddd"; c.font = "26px Arial"; c.fillText("Uptown · 24 h geöffnet", W / 2, 104); });
    fireSign(g, new THREE.MeshBasicMaterial({ map: ad }), 3.6, 0.9, -(HW + 0.032), 1.65, 2.6, -1); }   // vor den Fensterstreben
  // Front: Scheibe mit Rahmen und Wischern, Zielanzeige, Scheinwerfer im Gehaeuse, Blinker, Stossfaenger, Kennzeichen, Logo
  boxIn(g, -1.12, 1.12, 1.0, 2.5, zF - 0.015, zF + 0.02, glass); boxIn(g, -1.16, 1.16, 2.5, 2.55, zF - 0.02, zF + 0.02, black); boxIn(g, -0.015, 0.015, 1.0, 2.5, zF - 0.03, zF, black);
  for (const sd of [-1, 1]) { const w = boxAt(g, 0.9, 0.03, 0.03, black, sd * 0.5, 1.15, zF - 0.04); w.rotation.z = sd * 0.35; }
  { const t = canvasTex(512, 64, (c, W, Hh) => { c.fillStyle = "#111"; c.fillRect(0, 0, W, Hh); c.fillStyle = "#ffb020"; c.font = "bold 44px Arial, sans-serif"; c.textBaseline = "middle"; c.fillText("12  DOWNTOWN", 16, Hh / 2 + 2); }); t.repeat.set(1, 1);
    const z = meshIn(g, new THREE.PlaneGeometry(1.9, 0.24), new THREE.MeshBasicMaterial({ map: t }), 0, 2.72, zF - 0.035); z.rotation.set(0, Math.PI, 0); boxIn(g, -1.0, 1.0, 2.58, 2.86, zF - 0.03, zF + 0.05, black); }
  for (const sd of [-1, 1]) { boxAt(g, 0.5, 0.2, 0.08, black, sd * 0.8, 0.66, zF + 0.02); for (const dx of [-0.12, 0.12]) meshIn(g, new THREE.CircleGeometry(0.075, 14), mat.glow, sd * 0.8 + dx, 0.66, zF - 0.025, Math.PI);
    boxAt(g, 0.1, 0.1, 0.03, M(0xffa020, { emissive: 0x804000 }), sd * 1.12, 0.66, zF - 0.01); }
  boxIn(g, -1.24, 1.24, 0.25, 0.48, zF - 0.1, zF + 0.1, black); boxAt(g, 0.5, 0.12, 0.02, M(0xeeeeea, { roughness: 0.5 }), 0, 0.37, zF - 0.105); boxAt(g, 0.5, 0.12, 0.02, chrome, 0, 0.88, zF - 0.01);
  // Spiegel an gebogenen Armen (Bus-Spiegel nach vorne)
  for (const sd of [-1, 1]) { const P = [[HW - 0.05, 2.4, 0.3], [HW + 0.14, 2.5, 0.14], [HW + 0.3, 2.42, 0.0], [HW + 0.32, 2.2, -0.02]].map(([x, y, z]) => [sd * x, y, zF + z]); for (let k = 0; k < 3; k++) stabIn(g, P[k], P[k + 1], 0.02, black);   // Arm von der Dachkante zum Spiegel (hing vorher 28 cm daneben)
    boxAt(g, 0.12, 0.42, 0.18, black, sd * (HW + 0.32), 2.05, zF - 0.02); boxAt(g, 0.1, 0.36, 0.02, M(0x9ab0c0, { metalness: 0.9, roughness: 0.05 }), sd * (HW + 0.32), 2.05, zF + 0.075); }
  // Heck: Motorgitter, Heckscheibe, Leuchten, Stossfaenger, Kennzeichen
  boxIn(g, -1.05, 1.05, 1.6, 2.5, zR - 0.02, zR + 0.015, glass); boxIn(g, -1.05, 1.05, 0.55, 1.45, zR - 0.01, zR + 0.02, black); for (let y = 0.6; y < 1.42; y += 0.08) boxIn(g, -0.98, 0.98, y, y + 0.03, zR + 0.02, zR + 0.035, grey);
  for (const sd of [-1, 1]) { boxIn(g, sd * (HW - 0.18) - 0.1, sd * (HW - 0.18) + 0.1, 0.6, 1.4, zR, zR + 0.04, black); boxIn(g, sd * (HW - 0.18) - 0.08, sd * (HW - 0.18) + 0.08, 1.0, 1.35, zR + 0.04, zR + 0.05, mat.glowRed); boxIn(g, sd * (HW - 0.18) - 0.08, sd * (HW - 0.18) + 0.08, 0.68, 0.95, zR + 0.04, zR + 0.05, M(0xffa020, { emissive: 0x804000 })); }
  boxIn(g, -1.24, 1.24, 0.25, 0.48, zR - 0.1, zR + 0.1, black); boxAt(g, 0.5, 0.12, 0.02, M(0xeeeeea, { roughness: 0.5 }), 0, 0.37, zR + 0.105);
  // Dach: Klimaanlage mit Gittern, Akkukasten, Dachluken, Dachband creme
  boxIn(g, -1.1, 1.1, H - 0.01, H + 0.005, -5.6, 5.7, cream);
  boxIn(g, -0.85, 0.85, H, H + 0.32, 1.5, 4.0, grey); for (const sd of [-1, 1]) for (let z = 1.7; z < 3.9; z += 0.12) boxIn(g, sd * 0.85 - 0.01, sd * 0.85 + 0.01, H + 0.06, H + 0.26, z, z + 0.05, black);
  boxIn(g, -0.75, 0.75, H, H + 0.22, -3.5, -1.8, grey); for (const z of [-3.4, -1.9]) boxIn(g, -0.76, 0.76, H + 0.2, H + 0.23, z, z + 0.04, black);
  for (const z of [-0.6, 0.8]) { boxIn(g, -0.4, 0.4, H, H + 0.06, z - 0.35, z + 0.35, M(0xdcdcd4, { roughness: 0.5 })); boxIn(g, -0.32, 0.32, H + 0.06, H + 0.08, z - 0.27, z + 0.27, glass); }
  boxIn(g, -0.89, 0.89, 0.32, 1.08, -3.6 - 0.6, -3.6 + 0.6, M(0x0c0d0f, { roughness: 0.9 })); boxIn(g, -0.7, 0.7, 0.32, 1.08, 2.4 - 0.6, 2.4 + 0.6, M(0x0c0d0f, { roughness: 0.9 }));   // geschlossene Radhaeuser
  mergeStatic(g);
  const wheels = [];
  for (const sd of [-1, 1]) wheels.push(addWheel(g, sd * 1.05, -3.6, 0.5, 0.3, true, tireM, rimM, 0, 24));
  for (const sd of [-1, 1]) for (const x of [0.84, 1.1]) wheels.push(addWheel(g, sd * x, 2.4, 0.5, 0.25, false, tireM, rimM, 0, 24));
  for (const w of wheels) sedanCap(w, 0.28, 0xb8bcc2, 0xdfe2e6, 10);
  return { g, wheels };
}
const SPEC_BUS = { name: "Gotham Transit", wheels: [[-1.05, -3.6], [1.05, -3.6], [-1.05, 2.4], [1.05, 2.4]], wb: 6.0, track: 2.1, pts: [-4.8, -2.4, 0, 2.4, 4.8], R: 1.3, circR: 1.25, enter: 5,
  maxN: 20, maxF: 25, acc: 4, steer: 0.62, jump: false, grade: 28, camD: 17, camH: 2.4, seat: [-0.6, 2.0, -5.3], bodyH: 3.1, bike: false, brake: 18,
  exits: [[2.2, -5.0], [2.2, 0], [-2.2, -5.0], [-2.2, 0], [0, -7.5], [0, 7.5]],
  msg: "Gotham Transit (Bus): W/S Gas/Bremse, A/D lenken, V Kamera, R zurücksetzen, Shift aussteigen" };
// Grossmuldenkipper "Gotham Construction" (Nicolas 2026-11-12: statt des Laders, echte Groesse, eigener Entwurf ohne Marke; Vorbild Bergbau-Muldenkipper
// der 360-t-Klasse): ca. 14,5 x 9,7 x 7,4 m, Reifen 4 m Durchmesser (hinten Zwillingsreifen), Oberdeck ueber dem riesigen Kuehlergrill mit
// Fahrerhaus links und schraeger Treppe vorne, Mulde mit Schutzdach ueber dem Fahrerhaus, voller Steine. Leertaste halten kippt die Mulde
// (built.dump, Drehpunkt hinten); der Stossfaenger schiebt Fahrzeuge (spec.push). Vorne = -z, Ursprung zwischen den Achsen.
function buildHaulTruck() {
  const g = new THREE.Group(), zF = -6.9, zR = 8.3;   // Mulde ragt hinten ueber das Tandem (Foto)
  const yel = M(0xe8a80c, { metalness: 0.25, roughness: 0.5 }), black = M(0x141516, { roughness: 0.75 }), steel = M(0x55595f, { metalness: 0.5, roughness: 0.5 }), dirt = M(0x7d6a52, { roughness: 0.95 });
  const bodyM = M(0xe8b20e, { metalness: 0.25, roughness: 0.55 }),   // Mulde gelb wie im Foto (Nicolas 2026-11-12)
    bodyM0 = M(0x8f8a80, { metalness: 0.35, roughness: 0.7 }), glass = Glas(0x0b1016, { metalness: 0.7, roughness: 0.06 }), tireM = M(0x151515, { roughness: 0.96 }), rimM = M(0xe8a80c, { metalness: 0.3, roughness: 0.5 });
  const rail = M(0xf2c12e, { roughness: 0.5 });
  // Rahmen und Achsen
  boxIn(g, -1.4, 1.4, 1.9, 3.1, zF + 1.0, zR - 1.6, yel);
  boxIn(g, -3.0, 3.0, 1.7, 2.3, -4.6, -3.6, steel); for (const z of [1.7, 5.4]) boxIn(g, -2.6, 2.6, 1.6, 2.4, z - 0.5, z + 0.5, steel);   // Vorderachse, zwei Hinterachsen (Tandem)
  // Front: grosser Kuehler mit Gitter, Stossfaenger (schiebt), Oberdeck mit Gelaender, Treppe schraeg ueber die Front
  boxIn(g, -2.0, 2.0, 1.5, 4.35, zF + 0.6, zF + 2.2, yel);
  for (let y = 1.9; y < 4.1; y += 0.22) boxIn(g, -1.75, 1.75, y, y + 0.1, zF + 0.55, zF + 0.6, black);                           // Kuehlergrill
  boxIn(g, -4.6, 4.6, 1.2, 1.8, zF, zF + 0.7, yel);                                                                            // Stossfaenger
  boxIn(g, -4.85, 4.85, 4.35, 4.55, zF + 0.3, -1.9, yel);                                                                       // Oberdeck
  for (const sd of [-1, 1]) { boxIn(g, sd * 4.8 - 0.04, sd * 4.8 + 0.04, 4.55, 5.6, zF + 0.3, -1.9, rail); }
  boxIn(g, -4.85, 4.85, 5.55, 5.62, zF + 0.27, zF + 0.35, rail);                                                                // Gelaender vorne
  for (let x = -4.8; x <= 4.81; x += 1.2) boxIn(g, x - 0.04, x + 0.04, 4.55, 5.6, zF + 0.27, zF + 0.35, rail);
  for (let k = 0; k < 11; k++) { const x = 4.4 - k * 0.42, y = 1.2 + k * 0.3; boxIn(g, x - 0.22, x + 0.22, y, y + 0.05, zF - 0.15, zF + 0.45, steel); }   // schraege Treppe vorne
  for (const z of [zF - 0.15, zF + 0.45]) boxAt(g, 5.7, 0.2, 0.05, steel, 2.24, 2.74, z).rotation.z = -Math.atan2(3.0, 4.2);   // Treppenwangen bis ans Deck (Stufen schwebten; Review 2026-12-24)
  boxIn(g, -1.2, 1.2, 4.55, 5.6, -4.2, -2.4, yel);                                                                             // Motorabdeckung auf dem Deck
  // Fahrerhaus links oben
  boxIn(g, -4.6, -2.3, 4.55, 7.0, zF + 0.9, -3.0, yel);
  boxIn(g, -4.5, -2.4, 5.6, 6.8, zF + 0.88, zF + 0.92, glass); for (const x of [-4.62, -2.28]) sideBox(g, x, x + (x < -3 ? -0.02 : 0.02), 5.6, 6.8, zF + 1.1, -3.3, glass);
  boxIn(g, -4.6, -2.3, 7.0, 7.12, zF + 0.85, -2.95, black);
  for (const sd of [-1, 1]) { boxIn(g, sd * 3.2 - 0.36, sd * 3.2 + 0.36, 3.64, 4.36, zF + 0.34, zF + 0.6, black); boxIn(g, sd * 3.2 - 0.3, sd * 3.2 + 0.3, 3.7, 4.05, zF + 0.3, zF + 0.34, mat.glow); boxIn(g, sd * 1.4 - 0.3, sd * 1.4 + 0.3, 3.7, 4.05, zF + 0.5, zF + 0.6, mat.glow); }   // Scheinwerfer, die aeusseren im Gehaeuse unter dem Deck
  for (const sd of [-1, 1]) { boxIn(g, sd * 4.79, sd * 4.85, 3.7, 4.36, -5.95, -2.45, yel); fireSign(g, fireLabel("Gotham Construction", 70), 3.2, 0.5, sd * 4.865, 4.02, -4.2, sd); }   // Schrift auf der Deckschuerze
  const lb = lightBar(g, 7.12, -4.3, 1.6, 0xff9a10, 0xff9a10);
  for (const sd of [-1, 1]) boxIn(g, sd * 4.0 - 0.4, sd * 4.0 + 0.4, 2.3, 2.7, zR - 0.3, zR - 0.25, mat.glowRed);              // Rueckleuchten
  boxIn(g, -4.4, 4.4, 2.32, 2.68, zR - 0.55, zR - 0.3, steel); for (const sd of [-1, 1]) { boxIn(g, sd * 1.2 - 0.16, sd * 1.2 + 0.16, 2.3, 2.7, zR - 1.7, zR - 0.5, steel);   // Hecktraeger fuer die Leuchten
    boxIn(g, sd * 1.15 - 0.2, sd * 1.15 + 0.2, 3.1, 4.4, zR - 1.75, zR - 1.05, yel); boxIn(g, sd * 1.15 - 0.2, sd * 1.15 + 0.2, 3.1, 4.14, -2.3, -1.8, yel); }   // Kipplager und Auflage der Mulde
  // Radhaeuser (Regel): dunkle Waende hinter den Raedern
  for (const z of [-4.1, 1.7, 5.4]) for (const sd of [-1, 1]) sideBox(g, sd * 1.5, sd * 1.85, 1.6, 4.3, z - 2.0, z + 2.0, black);
  mergeStatic(g);
  // Mulde (dreht hinten um den Kipppunkt): Boden steigt nach vorne an, hohe Seitenwaende, Schutzdach ueber Fahrerhaus und Deck
  const dump = new THREE.Group(); dump.position.set(0, 3.7 + 0.75, zR - 1.4); g.add(dump);   // 0,75 m hoeher: die Raeder (Oberkante 4,0 m) ragten 30-60 cm in die Mulde (Review 2026-12-24)
  const D = (x0, x1, y0, y1, z0, z1, m) => boxIn(dump, x0, x1, y0 - 3.7, y1 - 3.7, z0 - (zR - 1.4), z1 - (zR - 1.4), m);
  D(-4.0, 4.0, 3.4, 3.7, -2.6, zR - 0.4, bodyM);                                                                               // Boden
  for (const sd of [-1, 1]) { D(sd * 4.0 - 0.15, sd * 4.0 + 0.15, 3.4, 6.5, -2.6, zR - 0.2, bodyM); D(sd * 4.15, sd * 4.75, 6.2, 6.55, -2.6, zR - 0.2, bodyM);   // Seitenwaende, Oberkante breit
    for (let z = -1.6; z < zR - 0.6; z += 1.6) D(sd * 4.15, sd * 4.35, 3.6, 6.4, z - 0.1, z + 0.1, steel); }                  // Rippen aussen
  D(-4.0, 4.0, 3.4, 7.2, -2.8, -2.5, bodyM);                                                                                    // Stirnwand
  D(-4.8, 4.8, 7.0, 7.3, zF + 0.1, -2.5, bodyM);                                                                                // Schutzdach
  for (let x = -4.4; x <= 4.41; x += 1.1) D(x - 0.08, x + 0.08, 6.6, 7.0, zF + 0.2, -2.6, steel);                              // Dachtraeger
  { const rr = rng(97), rock = M(0x8a857c, { roughness: 1, flatShading: true }), parts = [];
    for (let i = 0; i < 70; i++) { const s = 0.5 + rr() * 0.7, geo = new THREE.IcosahedronGeometry(s, 0); geo.scale(1, 0.75, 1); geo.rotateY(rr() * 6);
      const z = -2.0 + rr() * (zR - 2.6), hz = 1 - Math.abs(z - (zR - 4.2)) / 6; geo.translate((rr() - 0.5) * 6.6, 3.8 + rr() * (1.6 + 1.6 * hz) + s * 0.4 - 3.7, z - (zR - 1.4)); parts.push(geo); }
    for (const p of parts) for (const k of Object.keys(p.attributes)) if (!["position", "normal"].includes(k)) p.deleteAttribute(k);
    dump.add(new THREE.Mesh(mergeGeometries(parts, false), rock)); }
  mergeStatic(dump);
  // Raeder: vorne einzeln, hinten Zwillinge, 4 m Durchmesser
  const wheels = [];
  // sechs grosse Einzelreifen (Foto): vorne eine Achse, hinten Tandem
  for (const [i, z] of [-4.1, 1.7, 5.4].entries()) for (const sd of [-1, 1]) wheels.push(addWheel(g, sd * 3.3, z, 2.0, 1.4, i === 0, tireM, rimM, 22, 32));
  for (const w of wheels) sedanCap(w, 1.4, 0xe8a80c, 0x9a7008, 10);
  return { g, wheels, beacon: lb, dump };
}
const SPEC_HAUL = { name: "Gotham Construction", wheels: [[-3.3, -4.1], [3.3, -4.1], [-3.3, 3.55], [3.3, 3.55]], wb: 7.65, track: 6.6, pts: [-3.6, -1.0, 2.0, 4.8], R: 3.4, circR: 3.4, enter: 9,   // vorderer Kreis endet hinter dem Stossfaenger (sonst blockiert er vor dem Schieben)
  maxN: 15, maxF: 17.8, acc: 2.2, steer: 0.55, jump: false, grade: 25, camD: 28, camH: 5, seat: [-3.45, 6.0, -4.6], bodyH: 8, bike: false, brake: 10,
  push: { z: -7.25, w: 4.4 },                                                                                                      // Stossfaenger (lokal) und halbe Breite: schiebt Fahrzeuge
  dump: true,
  exits: [[-6.2, -4.5], [6.2, -4.5], [-6.2, 1.0], [6.2, 1.0], [0, -9.5], [0, 10]],
  msg: "Gotham Construction (Grossmuldenkipper): W/S Gas/Bremse, A/D lenken, Leertaste halten = Mulde kippen, Stossfaenger schiebt Fahrzeuge, V Kamera, R zurücksetzen, Shift aussteigen" };
// Mulde kippen (Spiel und Werkstatt): k 0..1 in ca. 5 s, Winkel bis 0,85 rad
function dumpPose(dump, st, held, dt) { st.k = Math.max(0, Math.min(1, (st.k || 0) + (held ? 1 : -1) * dt / 5)); const k = st.k * st.k * (3 - 2 * st.k); dump.rotation.x = 0.85 * k; }
// ---- Panzer (Nicolas 2026-11-10, eigener Entwurf; 2026-11-11 realistischer, Grundform und Masse bleiben): Wanne mit schraegem Bug, Ketten aus
// einzelnen Gliedern (laufen um Treibrad vorne mit Zaehnen und Leitrad hinten, oben auf Stuetzrollen), 6 Laufrollen je Seite mit Naben,
// Schuerzen in Segmenten mit Schrauben und Gummilappen, Kotfluegel, Staukisten, Fahrerluke mit Winkelspiegeln, Motordeck mit Lamellen,
// Abgasgitter, Abschlepphaken; Turm facettiert mit Hecküberhang, Staukorb, Kommandantenkuppel mit MG, Zielgeraet, Nebelwerfer (Antennen entfernt, Nicolas 2026-11-11);
// Kanone mit Blende, Rauchabsauger, Waermeschutzhuelle, Muendung. Ca. 6,8 x 3,5 x 2,5 m (Rohr ragt ca. 3 m vor)
function buildTank(col = 0x4d5a36) {
  const g = new THREE.Group();
  const paint = M(col, { roughness: 0.8, metalness: 0.2, flatShading: true }), dark = M(0x2a2e24, { roughness: 0.85, flatShading: true }), track = M(0x232323, { roughness: 0.9, metalness: 0.4, flatShading: true });
  const steel = M(0x5a5f63, { metalness: 0.6, roughness: 0.5, flatShading: true }), rubber = M(0x161616, { roughness: 0.95 }), tireM = M(0x161616, { roughness: 0.9 }), rimM = M(0x4a5532, { roughness: 0.7, metalness: 0.2 });
  const paint2 = M(new THREE.Color(col).multiplyScalar(0.82).getHex(), { roughness: 0.85, metalness: 0.15, flatShading: true }), canvasM = M(0x5b5a3e, { roughness: 1 }), glassM = Glas(0x10161c, { metalness: 0.7, roughness: 0.1 });
  prismIn(g, [[3.4, 0.7], [3.0, 1.35], [-2.9, 1.45], [-3.3, 1.2], [-3.3, 0.6], [-2.9, 0.45], [2.9, 0.45]], 2.3, paint);     // Wanne
  prismIn(g, [[3.38, 0.72], [3.02, 1.3], [2.98, 1.3], [3.34, 0.72]], 2.32, paint2);                                       // Schweissnaht Bugplatte
  // Kette: Glieder entlang einer Schleife (unten gerade, hinten um das Leitrad, oben gerade auf den Stuetzrollen, vorne um das Treibrad)
  const loop = []; const arc = (cz, cy, r, a0, a1) => { for (let k = 0; k <= 12; k++) { const a = a0 + (a1 - a0) * k / 12; loop.push([cz + r * Math.cos(a), cy + r * Math.sin(a)]); } };
  loop.push([-2.25, 0.035], [2.25, 0.035]); arc(2.75, 0.55, 0.39, -2.1, Math.PI / 2); arc(-2.75, 0.55, 0.45, Math.PI / 2, 4.19); loop.push(loop[0]);
  const LINK = 0.155, links = []; { let carry = 0; for (let i = 0; i < loop.length - 1; i++) { const [z0, y0] = loop[i], [z1, y1] = loop[i + 1], L = Math.hypot(z1 - z0, y1 - y0); let s = carry;
    for (; s < L; s += LINK) { const u = s / L; links.push([z0 + (z1 - z0) * u, y0 + (y1 - y0) * u, Math.atan2(-(y1 - y0), z1 - z0)]); } carry = s - L; } }
  const linkG = new THREE.BoxGeometry(0.62, 0.05, LINK - 0.02), cleatG = new THREE.BoxGeometry(0.58, 0.035, 0.035).translate(0, -0.04, 0), hornG = new THREE.BoxGeometry(0.06, 0.07, 0.07).translate(0, 0.055, 0);
  for (const sd of [-1, 1]) {
    const X = sd * 1.4;
    for (const [z, y, a] of links) { meshIn(g, linkG, track, X, y, z, a); meshIn(g, cleatG, track, X, y, z, a); meshIn(g, hornG, steel, X, y, z, a); }   // Glied, Greifsteg aussen, Fuehrungszahn innen
    // Treibrad vorne: zwei Zahnkraenze, Nabe; Leitrad hinten; Stuetzrollen oben
    for (const dx of [-0.18, 0.18]) { meshIn(g, new THREE.CylinderGeometry(0.4, 0.4, 0.1, 18).rotateZ(Math.PI / 2), steel, X + dx, 0.55, -2.75);
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; meshIn(g, new THREE.BoxGeometry(0.1, 0.08, 0.09), steel, X + dx, 0.55 + Math.sin(a) * 0.43, -2.75 + Math.cos(a) * 0.43, -a); } }
    meshIn(g, new THREE.CylinderGeometry(0.16, 0.2, 0.5, 12).rotateZ(Math.PI / 2), dark, X, 0.55, -2.75);
    for (const dx of [-0.17, 0.17]) meshIn(g, new THREE.CylinderGeometry(0.36, 0.36, 0.12, 18).rotateZ(Math.PI / 2), steel, X + dx, 0.55, 2.75);
    meshIn(g, new THREE.CylinderGeometry(0.12, 0.12, 0.52, 10).rotateZ(Math.PI / 2), dark, X, 0.55, 2.75);
    for (const z of [-1.4, 0, 1.4]) meshIn(g, new THREE.CylinderGeometry(0.09, 0.09, 0.3, 10).rotateZ(Math.PI / 2), steel, X, 0.88, z);
    // Kotfluegel, Schuerzen in 5 Segmenten (Fugen, Schrauben, Gummilappen unten), Schmutzfaenger vorne
    sideBox(g, sd * 1.12, sd * 1.78, 1.04, 1.1, -3.25, 3.2, paint);
    for (let k = 0; k < 5; k++) { const z0 = -3.1 + k * 1.24, z1 = z0 + 1.2; sideBox(g, sd * 1.72, sd * 1.77, 0.6, 1.04, z0, z1, paint); sideBox(g, sd * 1.73, sd * 1.76, 0.44, 0.6, z0, z1, rubber);
      for (let b = 0; b < 4; b++) meshIn(g, new THREE.CylinderGeometry(0.022, 0.022, 0.02, 6).rotateZ(Math.PI / 2), dark, sd * 1.775, 0.98, z0 + 0.12 + b * 0.32); }
    boxIn(g, Math.min(sd * 1.12, sd * 1.78), Math.max(sd * 1.12, sd * 1.78), 0.62, 1.06, -3.3, -3.26, rubber);
    // Staukisten hinten auf dem Kotfluegel, Werkzeug (Spaten, Brechstange) vorne
    sideBox(g, sd * 1.22, sd * 1.7, 1.1, 1.33, 1.6, 2.9, paint2); sideBox(g, sd * 1.2, sd * 1.72, 1.29, 1.31, 1.58, 2.92, paint);
    sideBox(g, sd * 1.3, sd * 1.36, 1.1, 1.14, -2.9, -1.6, M(0x6b4a2a, { roughness: 0.9 })); sideBox(g, sd * 1.5, sd * 1.54, 1.1, 1.13, -2.8, -1.2, steel);
    // Scheinwerfer mit Schutzbuegel, Ruecklicht, Abschlepphaken
    boxAt(g, 0.36, 0.22, 0.2, dark, sd * 0.85, 1.42, -2.95); boxAt(g, 0.26, 0.12, 0.03, mat.glow, sd * 0.85, 1.43, -3.06);
    for (const dx of [-0.2, 0.2]) boxAt(g, 0.03, 0.3, 0.03, steel, sd * 0.85 + dx, 1.42, -3.12); boxAt(g, 0.43, 0.03, 0.03, steel, sd * 0.85, 1.56, -3.12);
    boxAt(g, 0.18, 0.12, 0.04, mat.glowRed, sd * 0.9, 1.25, 3.31);
    for (const z of [-3.42, 3.33]) { boxAt(g, 0.08, 0.2, 0.14, steel, sd * 0.55, 0.78, z); boxAt(g, 0.22, 0.06, 0.14, steel, sd * 0.55, 0.68, z); }
  }
  // Fahrerluke mit drei Winkelspiegeln; Motordeck mit Lamellen; Abgasgitter und Ersatzglieder am Heck
  meshIn(g, new THREE.CylinderGeometry(0.3, 0.32, 0.08, 16), paint2, 0, 1.41, -2.35); for (const dx of [-0.22, 0, 0.22]) boxAt(g, 0.14, 0.07, 0.08, glassM, dx, 1.42, -2.68);
  boxAt(g, 1.6, 0.25, 0.9, dark, 0, 1.55, 2.4); for (let z = 2.0; z <= 2.81; z += 0.09) boxAt(g, 1.5, 0.03, 0.04, steel, 0, 1.685, z);
  for (const sd of [-1, 1]) { boxIn(g, sd * 0.35, sd * 1.0, 0.85, 1.15, 3.3, 3.34, dark); for (let y = 0.88; y < 1.13; y += 0.05) boxIn(g, Math.min(sd * 0.37, sd * 0.98), Math.max(sd * 0.37, sd * 0.98), y, y + 0.015, 3.34, 3.36, steel); }
  for (const dx of [-0.16, 0.16]) boxAt(g, 0.62, 0.05, 0.14, track, dx, 0.68, 3.32);
  mergeStatic(g);
  // Turm (eigene Gruppe, dreht): facettierter Loft (vorne keilfoermig, Hecküberhang), Querschnitt mit schraegen Seiten
  const turret = new THREE.Group(); turret.position.set(0, 1.58, 0.35); g.add(turret);
  const T = new THREE.Group(); turret.add(T);
  const tsec = (w, yb, yt) => [[0, yb], [w - 0.14, yb], [w, yb + 0.14], [w - 0.07, yt - 0.07], [w - 0.2, yt], [0, yt]];
  loftIn(T, [[1.3, tsec(0.48, 0.1, 0.42)], [1.05, tsec(0.84, 0.0, 0.58)], [0.3, tsec(0.96, 0.0, 0.64)], [-0.95, tsec(0.96, 0.0, 0.66)], [-1.2, tsec(0.92, 0.04, 0.66)], [-1.62, tsec(0.86, 0.14, 0.62)], [-1.78, tsec(0.76, 0.18, 0.56)]], paint);
  meshIn(T, new THREE.CylinderGeometry(1.0, 1.05, 0.16, 24), dark, 0, -0.06, 0);                                          // Drehkranz
  // Staukorb am Heck: Rahmen aus Stangen, darin Planen und Kisten
  for (const x of [-0.8, 0.8]) boxIn(T, x - 0.02, x + 0.02, 0.2, 0.55, 1.78, 2.3, steel); boxIn(T, -0.82, 0.82, 0.53, 0.56, 2.27, 2.31, steel); boxIn(T, -0.82, 0.82, 0.2, 0.23, 2.27, 2.31, steel);
  for (const x of [-0.8, 0.8]) boxIn(T, x - 0.02, x + 0.02, 0.53, 0.56, 1.78, 2.3, steel);
  meshIn(T, new THREE.CylinderGeometry(0.15, 0.15, 1.2, 10).rotateZ(Math.PI / 2), canvasM, -0.1, 0.38, 2.02); boxIn(T, 0.4, 0.75, 0.22, 0.48, 1.82, 2.22, paint2);
  // Kommandantenkuppel mit Winkelspiegeln, Lukendeckel und MG; Ladeschuetzenluke; Zielgeraet; Nebelwerfer; Antennen
  meshIn(T, new THREE.CylinderGeometry(0.38, 0.42, 0.18, 18), paint, -0.45, 0.74, 0.3);
  for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; boxAt(T, 0.1, 0.07, 0.06, glassM, -0.45 + Math.sin(a) * 0.4, 0.75, 0.3 + Math.cos(a) * 0.4).rotation.y = a; }
  meshIn(T, new THREE.CylinderGeometry(0.3, 0.3, 0.05, 16), paint2, -0.45, 0.86, 0.3);
  boxAt(T, 0.08, 0.2, 0.08, steel, -0.12, 0.9, 0.1); boxAt(T, 0.12, 0.12, 0.42, dark, -0.12, 1.02, 0.0); meshIn(T, new THREE.CylinderGeometry(0.025, 0.025, 0.8, 8), dark, -0.12, 1.03, -0.55, Math.PI / 2);   // MG
  meshIn(T, new THREE.CylinderGeometry(0.3, 0.3, 0.06, 14), paint2, 0.5, 0.7, 0.5);                                      // Ladeschuetzenluke
  boxAt(T, 0.36, 0.28, 0.4, paint, 0.52, 0.8, -0.65); boxAt(T, 0.3, 0.2, 0.02, glassM, 0.52, 0.82, -0.86);                 // Zielgeraet (Richtschuetze)
  for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { const tb = meshIn(T, new THREE.CylinderGeometry(0.05, 0.05, 0.28, 8), dark, sd * (0.86 - k * 0.0), 0.36 + k * 0.08, -0.55 - k * 0.05, -0.9); tb.rotation.z = sd * 0.5; }   // Nebelwerfer
  mergeStatic(T);
  // Kanone als eigene Gruppe mit Drehpunkt an der Blende (Nicolas 2026-11-11: Rohr in der Hoehe verstellbar, bleibt in Weltlage)
  const gun = new THREE.Group(); gun.position.set(0, 0.32, -1.3); T.add(gun);
  prismIn(gun, [[0.42, -0.24], [0.42, 0.2], [0.05, 0.28], [-0.25, 0.28], [-0.25, -0.28], [0.05, -0.28]], 0.72, paint);   // Blende (keilfoermig)
  boxAt(gun, 0.08, 0.08, 0.06, dark, 0.22, 0.05, -0.43);                                                                   // Koaxial-MG
  meshIn(gun, new THREE.CylinderGeometry(0.115, 0.13, 1.2, 14), steel, 0, 0, -0.95, Math.PI / 2);                            // Rohr hinten
  meshIn(gun, new THREE.CylinderGeometry(0.18, 0.18, 0.6, 14), paint2, 0, 0, -1.85, Math.PI / 2);                            // Rauchabsauger
  for (let k = 0; k < 3; k++) meshIn(gun, new THREE.CylinderGeometry(0.125, 0.125, 0.6, 14), paint, 0, 0, -2.5 - k * 0.62, Math.PI / 2);   // Waermeschutzhuelle in Segmenten
  meshIn(gun, new THREE.CylinderGeometry(0.1, 0.115, 0.6, 14), steel, 0, 0, -4.25, Math.PI / 2);                              // Rohrende
  meshIn(gun, new THREE.CylinderGeometry(0.14, 0.12, 0.2, 14), dark, 0, 0, -4.65, Math.PI / 2);                              // Muendung
  mergeStatic(gun); for (const o of gun.children) o.castShadow = true;
  for (const o of [...T.children]) o.castShadow = true;
  // Laufrollen (6 je Seite, drehen mit), rund ueber addWheel; aussen Nabe mit Schrauben
  const wheels = [];
  for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) { const w = addWheel(g, sd * 1.4, -2.0 + k * 0.8, 0.36, 0.48, false, tireM, rimM, 0, 16), F = new THREE.Group(); F.position.x = sd * 0.25; w.spin.add(F);
    F.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.04, 12).rotateZ(Math.PI / 2), dark));
    for (let b = 0; b < 6; b++) { const a = b / 6 * Math.PI * 2, bo = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 6).rotateZ(Math.PI / 2), steel); bo.position.set(0, Math.cos(a) * 0.17, Math.sin(a) * 0.17); F.add(bo); }
    radBuendeln(w.spin); wheels.push(w); }
  // Rohr darf nie in die Wanne (Nicolas 2026-11-11): tiefster Rohrwinkel je Turmdrehung (1-Grad-Schritte), aus der Oberkante der Wanne
  // (Deck, Bug-Schraege, Motordeck, Scheinwerferkaesten, Kettenbleche) und Punkten entlang des Rohrs (Radius 0,15 + 3 cm Luft)
  const top = (x, z) => {                                                  // Oberkante der Wanne an (x, z), lokal, -1 = nichts
    let h = -1, ax = Math.abs(x);
    if (ax <= 1.15 && z >= -3.4 && z <= 3.3) h = z < -3.0 ? 0.7 + (z + 3.4) / 0.4 * 0.65 : 1.35 + (z + 3.0) / 5.9 * 0.1;
    if (ax > 1.12 && ax <= 1.75 && Math.abs(z) <= 3.2) h = Math.max(h, 1.12);
    if (ax <= 0.8 && z >= 1.95 && z <= 2.85) h = Math.max(h, 1.675);
    if (ax >= 0.6 && ax <= 1.1 && z >= -3.15 && z <= -2.85) h = Math.max(h, 1.58);
    if (ax <= 0.35 && z >= -2.75 && z <= -2.05) h = Math.max(h, 1.46);                      // Fahrerluke, Winkelspiegel
    if (ax > 1.2 && ax <= 1.72 && z >= 1.58 && z <= 2.92) h = Math.max(h, 1.33);            // Staukisten
    if (ax <= 0.8 && z >= 1.95 && z <= 2.85) h = Math.max(h, 1.7);                          // Lamellen Motordeck
    return h;
  };
  const gunMin = new Float32Array(360);
  for (let a = 0; a < 360; a++) {
    const psi = a * Math.PI / 180, sn = Math.sin(psi), cs = Math.cos(psi), px = -1.3 * sn, pz = 0.35 - 1.3 * cs, py = 1.58 + 0.32;
    let p = -0.45;
    for (; p < 0.6; p += 0.005) {
      let ok = true;
      for (let t = 0.4; t <= 4.75 && ok; t += 0.1) { const x = px - sn * Math.cos(p) * t, z = pz - cs * Math.cos(p) * t, y = py + Math.sin(p) * t; if (y - 0.18 < top(x, z)) ok = false; }
      if (ok) break;
    }
    gunMin[a] = p;
  }
  // Glatter Verlauf (Nicolas 2026-11-11: Rohr zitterte beim Drehen an Kanten): erst Maximum ueber +-6 Grad, dann Mittel ueber +-6 Grad.
  // Das Mittel der Maxima ist an jeder Stelle mindestens so hoch wie der echte Mindestwinkel, das Rohr kommt also nie tiefer als erlaubt.
  { const W = 6, mx = gunMin.map((_, a) => { let m = -9; for (let d = -W; d <= W; d++) m = Math.max(m, gunMin[(a + d + 360) % 360]); return m; });
    for (let a = 0; a < 360; a++) { let t = 0; for (let d = -W; d <= W; d++) t += mx[(a + d + 360) % 360]; gunMin[a] = t / (2 * W + 1); } }
  return { g, wheels, turret, gun, gunMin };
}
const SPEC_TANK = { name: "Panzer", turretSpeed: 40, gunSpeed: 20, wheels: [[-1.4, -2.4], [1.4, -2.4], [-1.4, 2.4], [1.4, 2.4]], wb: 4.8, track: 2.8, pts: [-2.3, 0, 2.3], R: 1.7, circR: 1.7, enter: 4.5,
  maxN: 14, maxF: 18, revMax: 18, acc: 6, steer: 0.95, jump: false, grade: 75, tracks: true, hull: [-1.6, 0, 1.6].flatMap(x => [-3.3, -1.6, 0, 1.6, 3.3].map(z => [x, 0.05, z])), camD: 11, camH: 2.0, seat: [0, 2.6, 0.3], bodyH: 2.5, bike: false,
  exits: [[-2.6, 0], [2.6, 0], [-2.6, 1.5], [2.6, 1.5], [0, -4.5], [0, 4.5]],
  msg: "Panzer: W/S Gas/Bremse, A/D lenken, Maus dreht den Turm, V Kamera, R zurücksetzen, Shift aussteigen" };
// Glatter Koerper aus Querschnitten (wie beim Aventador): Stationen [f, Halbschnitt von unten-Mitte ueber die Seite bis oben-Mitte], gespiegelt, Enden zu
function loftIn(g, st, m) {
  const pos = [], ring = ([f, h]) => [...h, ...h.slice().reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x, y, -f]);
  const R = st.map(ring), n = R[0].length, tri = (a, b, c) => pos.push(...a, ...c, ...b);
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < n; j++) { const a = R[i][j], b = R[i][(j + 1) % n], c = R[i + 1][(j + 1) % n], d = R[i + 1][j]; tri(a, d, c); tri(a, c, b); }
  for (const [k, s] of [[0, 1], [R.length - 1, -1]]) { const r = R[k], c = r.reduce((q, p) => [q[0] + p[0] / n, q[1] + p[1] / n, q[2] + p[2] / n], [0, 0, 0]); for (let j = 0; j < n; j++) s > 0 ? tri(c, r[j], r[(j + 1) % n]) : tri(c, r[(j + 1) % n], r[j]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); const o = new THREE.Mesh(geo, m); o.castShadow = !(m && m.transparent); g.add(o); return o;   // Lofts werfen Schatten (2026-11-19: Kampfheli-Rumpf fehlte im Schatten)
}
// Glatter Loft (gemeinsame Punkte, weiche Normalen; Nicolas 2026-11-20 "zu eckig"): st = [[f, Profil]], Profil = halber Querschnitt von unten Mitte nach oben Mitte (x >= 0),
// wird gespiegelt. offen = Profil ist schon der ganze Bogen (z. B. Kanzel von Bruestung links ueber oben nach rechts), ohne Schliessen und ohne Deckel.
function loftGlatt(par, st, m, offen) { const rows = st.map(([f, h]) => offen ? h.map(([x, y]) => [x, y, -f]) : [...h, ...h.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x, y, -f]));
  const n = rows[0].length, pos = rows.flat(2), idx = [];
  for (let r = 0; r < rows.length - 1; r++) for (let j = 0; j < (offen ? n - 1 : n); j++) { const A = r * n + j, B = r * n + (j + 1) % n, C = (r + 1) * n + (j + 1) % n, Dd = (r + 1) * n + j; idx.push(A, C, Dd, A, B, C); }
  if (!offen) for (const [r, sg] of [[0, 1], [rows.length - 1, -1]]) { const c = pos.length / 3, R0 = rows[r]; pos.push(...R0.reduce((q, v) => [q[0] + v[0] / n, q[1] + v[1] / n, q[2] + v[2] / n], [0, 0, 0])); const b0 = pos.length / 3; pos.push(...R0.flat());
    for (let j = 0; j < n; j++) sg > 0 ? idx.push(c, b0 + (j + 1) % n, b0 + j) : idx.push(c, b0 + j, b0 + (j + 1) % n); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const o = new THREE.Mesh(geo, m); o.castShadow = !m.transparent; o.receiveShadow = !m.transparent; par.add(o); return o; }
// Halber Bogen (Bruestung aussen -> oben Mitte) zu ganzem Bogen (links -> oben -> rechts)
const bogenVoll = A => [...A.map(([x, y]) => [-x, y]), ...A.slice(0, -1).reverse()];
// Kanzelglas: getoent, klar lackiert (Spiegelung), durchsichtig, beidseitig; Farbe je Fluggeraet
const glasKanzel = (c = 0x1d2c38, op = 0.55) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.2, roughness: 0.04, transparent: true, opacity: op, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide, depthWrite: false });
// Sitze und Instrumentenbrett unter der Kanzel: sitze = [[x, y (Boden), z]], brett = [y, z, Breite]
function cockpitInnen(par, sitze, brett) { const m = new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.75 }), mb = new THREE.MeshStandardMaterial({ color: 0x121417, roughness: 0.4 }), sch = new THREE.MeshStandardMaterial({ color: 0x0b2a3a, emissive: 0x06202c, roughness: 0.3 });
  const box = (w, h, d, x, y, z, rx = 0, mm = m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mm); o.position.set(x, y, z); o.rotation.x = rx; par.add(o); return o; };
  for (const [x, y, z] of sitze) { box(0.44, 0.1, 0.44, x, y + 0.32, z); box(0.44, 0.6, 0.1, x, y + 0.62, z + 0.24, -0.15); box(0.24, 0.16, 0.08, x, y + 0.98, z + 0.28, -0.15); box(0.3, 0.27, 0.36, x, y + 0.13, z); }   // Sitzflaeche, Lehne, Kopfstuetze, Sockel
  if (brett) { const [y, z, w] = brett; box(w, 0.2, 0.08, 0, y, z, -0.5, mb); for (const dx of [-w / 4, w / 4]) box(w * 0.3, 0.13, 0.01, dx, y + 0.01, z - 0.045, -0.5, sch); } }   // Brett mit zwei Bildschirmen
const tabF = T => f => { if (f >= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (f >= T[i][0]) { const [f0, a] = T[i - 1], [f1, b] = T[i]; return a + (b - a) * (f0 - f) / (f0 - f1); } return T[T.length - 1][1]; };
// ---- Rolls-Royce Spectre (Nicolas 2026-11-10, Fotos vorne und oben; stilisiert, ohne Logos/Schriftzug): grosses Coupe mit einer Tuer je Seite,
// von oben rund (schmale Nase und Heck, breite Hueften), Fastback, zweifarbig Gold mit schwarzer Haube, schwarzem Dach und schwarzem Heckdeckel,
// hoher Chromgrill, geteilte Scheinwerfer (schmales Tagfahrlicht oben), Kuehlerfigur stilisiert, Chromlinie unter den Fenstern. Profil nach Seitenfoto: Gurtlinie bis 1,22 m, Fastback bis ans Heck. Ca. 5,2 x 2,0 x 1,56 m
function buildSpectre(col = 0xd2aa3c) {
  const g = new THREE.Group();
  const paint = M(col, { metalness: 0.35, roughness: 0.3, flatShading: true }), black = M(0x0b0c0e, { metalness: 0.6, roughness: 0.18, flatShading: true }), glass = Glas(0x070a0f, { metalness: 0.7, roughness: 0.06, flatShading: true });
  const chrome = M(0xdfe2e6, { metalness: 0.95, roughness: 0.15 }), dark = M(0x111214, { roughness: 0.6, flatShading: true }), tireM = M(0x101010, { roughness: 0.92 }), rimM = M(0xb9bdc3, { metalness: 0.9, roughness: 0.2 }), silver = M(0xb4b9bf, { metalness: 0.3, roughness: 0.3 }), R = 0.45;
  const W = [[1.72, R], [-1.6, R]], arch = f => { let y = 0.16; for (const [c, r] of W) { const d = Math.abs(f - c), RR = r + 0.1; if (d < RR + 0.05) y = Math.max(y, 0.16 + (2 * r + 0.06 - 0.16) * Math.sqrt(Math.max(0, 1 - (d / (RR + 0.05)) ** 2))); } return y; };   // runde Radlaeufe
  const hwT = tabF([[2.6, 0.7], [2.44, 0.87], [2.1, 0.96], [1.7, 1.0], [0.9, 0.99], [0, 0.98], [-0.9, 1.0], [-1.6, 1.03], [-2.2, 1.0], [-2.55, 0.95], [-2.74, 0.84]]), RF0 = -2.5, RD = 0.3, W0 = hwT(RF0);
  const hw = f => f >= RF0 ? hwT(f) : W0 * Math.sqrt(Math.max(0, 1 - ((RF0 - f) / RD) ** 2)), rearFs = (t0 = 0) => Array.from({ length: 9 }, (_, k) => RF0 - RD * Math.sin(t0 + (1.45 - t0) * k / 8));   // Heck von oben leicht rund (Nicolas)
  const yT = tabF([[2.6, 1.0], [2.4, 1.08], [1.7, 1.14], [0.8, 1.2], [0, 1.22], [-1.2, 1.23], [-2.3, 1.23], [-2.6, 1.19], [-2.74, 1.04]]);   // Nicolas: mehr Volumen ueber dem Vorderrad und hinter dem Hinterrad
  const noseF = (x, y) => { for (let f = 2.6; f > 1.6; f -= 0.005) { const hs = hw(f), ye = yT(f) - 0.03, ys = Math.max(0.25, Math.min(ye - 0.14, 0.62)), w = y <= ys ? hs : hs - 0.12 * (y - ys) / (ye - ys); if (w >= Math.abs(x)) return f; } return 1.6; };
  const nose = (xa, xb, y0, y1, d, m) => { const st = 0.02, x0 = Math.min(xa, xb), x1 = Math.max(xa, xb); for (let x = x0; x < x1 - 1e-6; x += st) { const xm = Math.min(x1, x + st), fz = Math.max(noseF(x, (y0 + y1) / 2), noseF(xm, (y0 + y1) / 2)); boxIn(g, x, xm, y0, y1, -fz - d, -fz + 0.03, m); } };   // Nicolas: nichts steht seitlich heraus
  const body = [], cap = []; const FS = []; for (let f = 2.6; f > RF0; f -= 0.08) FS.push(f); FS.push(...rearFs()); for (const ff of FS) { const yb = ff < -2.4 ? Math.max(arch(ff), 0.28 + (-2.4 - ff) * 0.45) : ff > 2.45 ? 0.2 : Math.max(0.19, arch(ff)), hs = hw(ff), yt = yT(ff), ye = yt - 0.03, ys = Math.max(yb + 0.05, Math.min(ye - 0.14, 0.62));
    body.push([ff, [[0, yb], [Math.max(0, hs - 0.1), yb], [hs, ys], [Math.max(0, hs - 0.12), ye], [0, yt]]]); if ((ff > 0.78 && ff < 2.54) || ff < -2.0) { const cw = ff < 0 ? Math.max(0.02, Math.min(0.6, hs - 0.17)) : hs - 0.17; cap.push([ff, [[0, yt - 0.01], [cw, yt - 0.01], [cw, yt + 0.012], [0, yt + 0.016]]]); } }   // Heckdeckel so schmal wie das Dach, die Schultern bleiben gold (Nicolas)
  const bodyM = loftIn(g, body, paint);                                                                                                      // Karosserie gold
  loftIn(g, cap, black);                                                                                                       // Haube und Heckdeckel schwarz (Nicolas: Heck wie Foto)
  const roofY = tabF([[0.95, 1.2], [0.55, 1.43], [0.1, 1.58], [-0.5, 1.6], [-1.2, 1.52], [-1.9, 1.38], [-2.4, 1.27], [-2.62, 1.22]]), gh = [], ws = [];   // Nicolas: Dach hoeher und als langer Bogen bis ans Heck
  for (let f = 0.95; f > -2.63; f -= 0.08) { const ff = Math.max(-2.62, f), hb = hw(ff) - 0.2, yt = roofY(ff), ht = Math.min(hb, 0.66); const sec = [ff, [[0, yT(ff) - 0.02], [hb, yT(ff) - 0.02], [ht, Math.max(yt - 0.02, yT(ff))], [0, yt]]]; gh.push(sec);
    if (ff > 0.16 && ff < 0.94) ws.push([ff, [[0, yT(ff) + 0.004], [hb - 0.13, yT(ff) + 0.004], [ht - 0.11, Math.max(yt - 0.02, yT(ff)) + 0.008], [0, yt + 0.008]]]); }   // Frontscheibe eingesetzt: Rahmen und A-Saeulen bleiben in Wagenfarbe
  { const f = -2.62, hb = hw(f) - 0.2 + 0.006, yt = roofY(f) + 0.014, ht = Math.min(hb, 0.666), y0 = yT(f) - 0.03, sec = [[0, y0], [hb, y0], [ht, Math.max(yt - 0.02, yT(f))], [0, yt]]; loftIn(g, [[f + 0.004, sec], [f - 0.008, sec]], black); }   // Dachende hinten schwarz, keine goldene Kante (Nicolas)
  loftIn(g, gh, paint); loftIn(g, ws, glass);                                                                                 // Frontscheibe, Fastback-Dach gold (Seitenfenster unten)
  { const wT = tabF([[0.84, 1.26], [0.4, 1.47], [-0.4, 1.54], [-1.0, 1.46], [-1.3, 1.28]]), wB = f => 1.26 + (0.84 - f) / 2.14 * 0.02, q = [], N = 40, K = 4;   // Seitenfenster liegen auf der Dachflaeche (Nicolas: ragten heraus)
    const sx = (f, y) => { const hb = hw(f) - 0.2, y0 = yT(f) - 0.02, y1 = Math.max(roofY(f) - 0.02, yT(f)), ht = Math.min(hb, 0.66); return hb + (ht - hb) * Math.min(1, Math.max(0, (y - y0) / Math.max(0.01, y1 - y0))) + 0.006; };
    for (const sd of [-1, 1]) { const P = (f, k) => { const y = wB(f) + (wT(f) - wB(f)) * k / K; return [sd * sx(f, y), y, -f]; };
      for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const fa = 0.84 - i / N * 2.14, fb = 0.84 - (i + 1) / N * 2.14, a = P(fa, k), b = P(fb, k), c = P(fb, k + 1), d = P(fa, k + 1); q.push(...(sd < 0 ? [...a, ...b, ...c, ...a, ...c, ...d] : [...a, ...c, ...b, ...a, ...d, ...c])); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(q, 3)); geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, glass)); }
  const rf = []; for (let f = 0.14; f > -2.6; f -= 0.08) rf.push([f, [[0, roofY(f) - 0.005], [0.6, roofY(f) - 0.03], [0.6, roofY(f) - 0.01], [0, roofY(f) + 0.012]]]);
  loftIn(g, rf, black);                                                                                                        // Dach schwarz
  for (const sd of [-1, 1]) {
    const x = sd * (hw(0) - 0.01);
    { const hs = hw(0.6), ye = yT(0.6) - 0.03, ys = Math.max(0.25, Math.min(ye - 0.14, 0.62)), xg = hs - 0.12 * (1.055 - ys) / (ye - ys); sideBox(g, sd * (xg - 0.012), sd * (xg + 0.022), 1.04, 1.07, -0.78, -0.42, chrome); }   // Tuergriff auf der eingezogenen Flanke (schwebte 7 cm davor; Review 2026-12-24)
    sideBox(g, sd * 0.78, sd * 0.84, 1.22, 1.25, -0.72, 1.3, chrome);                                    // Chromlinie unter den Fenstern
    sideBox(g, sd * 0.8, sd * 0.98, 1.19, 1.23, -0.74, -0.68, paint); sideBox(g, sd * 0.94, sd * 1.12, 1.2, 1.33, -0.74, -0.6, paint);   // Spiegel: Arm auf der Gurtlinie, Gehaeuse aussen                                                     // Spiegel
    nose(sd * 0.48, sd * 0.8, 0.925, 0.945, 0.012, mat.glow);                                                                // Tagfahrlicht: schmaler Strich, folgt der Rundung
    nose(sd * 0.5, sd * 0.8, 0.72, 0.84, 0.01, dark); for (const k of [0, 1, 2]) nose(sd * (0.56 + k * 0.07), sd * (0.6 + k * 0.07), 0.76, 0.8, 0.016, mat.glow);   // Scheinwerferband mit drei Lichtern
    { // Rueckleuchte als ein Stueck um die Ecke (Nicolas): auf der runden Heckflaeche ab x 0,66 nach vorne als Keil (oben breit, unten spitz), buendig auf der Karosserie
      const surfX = (f, y) => { const hs = hw(f), ye = yT(f) - 0.03, ys = Math.max(0.25, Math.min(ye - 0.14, 0.62)); return (y <= ys ? hs : hs - 0.12 * (y - ys) / (ye - ys)) + 0.006; };
      const P = (f, y) => [sd * surfX(f, y), y, -f + 0.006], q = [], fR = RF0 - RD * Math.sqrt(1 - (0.66 / W0) ** 2), LL = -2.36 - fR;
      const tri = (a, b, c) => q.push(...(sd > 0 ? [...a, ...b, ...c] : [...a, ...c, ...b]));
      for (let i = 0; i < 16; i++) { const fa = fR + i / 16 * LL, fb = fR + (i + 1) / 16 * LL, ta = 1.0 - i / 16 * 0.06, ba = 0.8 + i / 16 * 0.14, tb = 1.0 - (i + 1) / 16 * 0.06, bb = 0.8 + (i + 1) / 16 * 0.14; tri(P(fa, ta), P(fa, ba), P(fb, tb)); tri(P(fa, ba), P(fb, bb), P(fb, tb)); }   // ein Stueck von hinten (folgt der Rundung) bis vorne spitz
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(q, 3)); geo.computeVertexNormals();
      g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xff3b30, side: THREE.DoubleSide }))); }
    sideBox(g, sd * 0.93, sd * 1.02, 0.17, 0.29, -1.12, 0.98, silver); sideBox(g, sd * 1.02, sd * 1.025, 0.24, 0.26, -1.05, 0.9, chrome);   // silberner Schweller (Nicolas, Foto)
  }
  boxIn(g, -0.45, 0.45, 0.5, 0.99, -2.66, -2.57, silver); boxIn(g, -0.39, 0.39, 0.55, 0.94, -2.67, -2.65, M(0xd3d7dc, { roughness: 0.35 }));   // hoher Grill silbern wie das Unterteil
  for (let x = -0.35; x <= 0.36; x += 0.035) boxIn(g, x - 0.008, x + 0.008, 0.56, 0.93, -2.68, -2.67, silver);            // dichte senkrechte Streben
  meshIn(g, new THREE.CylinderGeometry(0.018, 0.024, 0.07, 8), silver, 0, 1.075, -2.5); meshIn(g, new THREE.BoxGeometry(0.03, 0.09, 0.07), silver, 0, 1.14, -2.49, 0.5);   // Kuehlerfigur (stilisiert), silbern
  nose(-0.86, 0.86, 0.17, 0.25, 0.04, silver);                                                                           // silberne Frontlippe (folgt der Nase)
  nose(-0.82, 0.82, 0.27, 0.44, 0.01, dark); for (const y of [0.3, 0.4]) nose(-0.78, 0.78, y, y + 0.015, 0.018, silver);   // Lufteinlass mit zwei silbernen Leisten
  { const st = []; for (let f = -2.3; f > RF0; f -= 0.04) st.push(f); st.push(...rearFs(), rearFs()[8] - 0.012); loftIn(g, st.map(f => { const yb = 0.18 + Math.max(0, -2.4 - f) * 0.45, w = Math.min(hw(Math.max(f, -2.797)) + 0.012, 1.0); return [f, [[0, yb], [w, yb], [w, yb + 0.15], [0, yb + 0.15]]]; }), silver); }   // Diffusor silbern, steigt nach hinten schraeg an, folgt dem runden Heck
  { const bot = x => 0.92 + 0.15 * (x / 0.62) ** 2, q = [], NX = 48, NY = 16;   // Heckblende schwarz unter der Scheibe bis zum Bogen, Punkte liegen auf dem runden Heck (Nicolas, Skizze)
    const rc = new THREE.Raycaster(), PM = new Map(), P = (x, y) => { const k = x.toFixed(5) + "," + y.toFixed(5); let r = PM.get(k); if (r) return r; rc.set(new THREE.Vector3(x, y, 4), new THREE.Vector3(0, 0, -1)); const h = rc.intersectObject(bodyM)[0]; r = [x, y + 0.01, h.point.z + 0.01]; PM.set(k, r); return r; };   // Punkte direkt auf der Karosserie; jeder Punkt nur einmal (Leistung 2026-11-13: 3072 -> 833 Strahlen)
    for (let i = 0; i < NX; i++) { const xa = -0.62 + i / NX * 1.24, xb = xa + 1.24 / NX, Y = (x, k) => bot(x) + (1.1 - bot(x)) * k / NY;
      for (let k = 0; k < NY; k++) { const a0 = P(xa, Y(xa, k)), b0 = P(xb, Y(xb, k)), b1 = P(xb, Y(xb, k + 1)), a1 = P(xa, Y(xa, k + 1)); q.push(...a0, ...b0, ...b1, ...a0, ...b1, ...a1); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(q, 3)); geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, M(0x0b0c0e, { metalness: 0.6, roughness: 0.18 }))); }
  for (let x = -0.7; x < 0.699; x += 0.035) { const xm = Math.max(Math.abs(x), Math.abs(x + 0.035)) - 0.012, fz = RF0 - RD * Math.sqrt(Math.max(0, 1 - (Math.min(xm, W0) / W0) ** 2)); boxIn(g, x, x + 0.035, 0.44, 0.46, -fz - 0.03, -fz + 0.012, chrome); }   // Chromleiste folgt dem runden Heck
  boxIn(g, -0.22, 0.22, 0.62, 0.7, 2.782, 2.802, dark);   // Kennzeichenfeld (leer)
  const wellM = M(0x0c0d0f, { roughness: 0.9, side: THREE.DoubleSide });                                                          // Radhaeuser (Nicolas: man sah hinter den Reifen durch)
  for (const z of [-1.72, 1.6]) for (const sd of [-1, 1]) { meshIn(g, new THREE.CylinderGeometry(R + 0.08, R + 0.08, 0.3, 28, 1, true, -0.3, Math.PI + 0.6).rotateZ(Math.PI / 2), wellM, sd * 0.71, R, z);   // schmaler, bleibt hinter der Karosserie (Nicolas: von aussen sichtbar)
    meshIn(g, new THREE.CircleGeometry(R + 0.08, 28, -0.3, Math.PI + 0.6).rotateY(Math.PI / 2), wellM, sd * 0.56, R, z); }
  for (const z of [-1.72, 1.6]) boxIn(g, -0.72, 0.72, 0.19, 2 * R + 0.08, z - R - 0.17, z + R + 0.17, dark);   // Wand hinter jedem Rad ab Wagenboden, ueber den ganzen Radlauf: kein Durchblick (Nicolas)
  mergeStatic(g);
  const wheels = [[-0.9, -1.72, true], [0.9, -1.72, true], [-0.9, 1.6, false], [0.9, 1.6, false]].map(([x, z, f]) => addWheel(g, x, z, R, 0.3, f, tireM, rimM, 0, 28));
  // Felgen-Design (Nicolas, Foto): dunkle Scheibe mit sieben breiten hellen Speichen als geschwungene Blaetter, dunkle Nabe mit Silberring, aussen
  const faceM = M(0x15161a, { metalness: 0.7, roughness: 0.3 }), bladeM = M(0xe4e7eb, { metalness: 0.25, roughness: 0.3, emissive: 0x2a2c30, side: THREE.DoubleSide });
  for (const w of wheels) { const sx = Math.sign(w.piv.position.x), ox = sx * 0.165, F = new THREE.Group(); F.position.x = ox; w.spin.add(F);
    F.add(new THREE.Mesh(new THREE.CylinderGeometry(R * 0.63, R * 0.63, 0.012, 32).rotateZ(Math.PI / 2), faceM));
    for (let k = 0; k < 7; k++) { const sh = new THREE.Shape(); sh.moveTo(0.06, -0.02); sh.lineTo(R * 0.6, -0.05); sh.lineTo(R * 0.6, 0.06); sh.lineTo(0.06, 0.03); sh.closePath();
      const b = new THREE.Mesh(new THREE.ShapeGeometry(sh), bladeM); b.rotation.y = sx * Math.PI / 2; const piv = new THREE.Group(); piv.rotation.x = k / 7 * Math.PI * 2; piv.position.x = sx * 0.008; piv.add(b); b.rotation.z = 0.25; F.add(piv); }
    F.add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 20).rotateZ(Math.PI / 2), faceM)); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.008, 6, 24).rotateY(Math.PI / 2), bladeM); ring.position.x = sx * 0.016; F.add(ring); radBuendeln(w.spin); }
  return { g, wheels };
}
const SPEC_SPECTRE = { name: "Rolls-Royce Spectre", wheels: [[-0.9, -1.72], [0.9, -1.72], [-0.9, 1.6], [0.9, 1.6]], wb: 3.32, track: 1.8, pts: [-1.85, 0, 1.85], R: 1.05, circR: 1.0, enter: 3.8,
  maxN: 30, maxF: 44.4, acc: 27, steer: 0.62, jump: false, grade: 36, camD: 9.5, camH: 1.2, seat: [-0.45, 1.2, 0.3], bodyH: 1.6, bike: false,
  exits: [[-2.0, -0.2], [2.0, -0.2], [-2.0, 1.3], [2.0, 1.3], [0, -4.0], [0, 4.0]],
  msg: "Rolls-Royce Spectre: W/S Gas/Bremse, A/D lenken, V Kamera, R zurücksetzen, L Autoaufzug, Shift aussteigen" };
const SPEC_GCLASS = { name: "Mercedes-Benz G-Klasse", wheels: [[-0.94, -1.45], [0.94, -1.45], [-0.94, 1.45], [0.94, 1.45]], wb: 2.9, track: 1.88, pts: [-1.6, 0, 1.6], R: 1.05, circR: 1.0, enter: 3.8,
  maxN: 22, maxF: 30.6, acc: 10, steer: 0.58, jump: false, grade: 38, camD: 9.0, camH: 1.4, seat: [-0.42, 1.55, 0.15], bodyH: 2.05, bike: false,
  exits: [[-2.2, -0.2], [2.2, -0.2], [-2.2, 1.3], [2.2, 1.3], [0, -3.8], [0, 3.8]],
  msg: "Mercedes-Benz G-Klasse: W/S Gas/Bremse, A/D lenken, V Kamera, R zurücksetzen, L Autoaufzug, Shift aussteigen" };
const SPEC_GEMINI = { name: "Gemini Concept GT", wheels: [[-0.92, -1.5], [0.92, -1.5], [-0.92, 1.5], [0.92, 1.5]], wb: 3.0, track: 1.84, pts: [-1.6, 0, 1.6], R: 1.1, circR: 1.05, enter: 3.8,
  maxN: 35, maxF: 44.4, acc: 16, steer: 0.7, jump: true, grade: 45, camD: 8.5, camH: 1.2, seat: [0, 1.2, 0.1], bodyH: 1.6, bike: false,
  exits: [[-1.9, -0.2], [1.9, -0.2], [-1.9, 1.3], [1.9, 1.3], [0, -3.8], [0, 3.8]],
  msg: "Gemini Concept GT: W/S Gas/Bremse, A/D lenken, Leertaste Sprung (ab 50 km/h), V Kamera, R zurücksetzen, L Autoaufzug, Shift aussteigen" };
const SPEC_CHATGPT = { name: "ChatGPT GPT-6 Concept GT", wheels: [[-0.94, -1.5], [0.94, -1.5], [-0.94, 1.5], [0.94, 1.5]], wb: 3.0, track: 1.88, pts: [-1.65, 0, 1.65], R: 1.08, circR: 1.02, enter: 3.8,
  maxN: 38, maxF: 47.2, acc: 17, steer: 0.68, jump: false, grade: 42, camD: 8.8, camH: 1.35, seat: [0, 1.2, 0.05], bodyH: 1.5, bike: false,
  exits: [[-2.0, -0.2], [2.0, -0.2], [-2.0, 1.3], [2.0, 1.3], [0, -3.8], [0, 3.8]],
  msg: "ChatGPT GPT-6 Concept GT: W/S Gas/Bremse, A/D lenken, V Kamera, R zurücksetzen, L Autoaufzug, Shift aussteigen" };
const SPEC_DEEPSEEK = { name: "DeepSeek Concept Car", wheels: [[-1.02, -1.6], [1.02, -1.6], [-1.02, 1.7], [1.02, 1.7]], wb: 3.3, track: 2.04, pts: [-1.9, 0, 1.9], R: 1.1, circR: 1.05, enter: 3.8,
  maxN: 38, maxF: 47.2, acc: 18, steer: 0.68, jump: true, grade: 45, camD: 8.8, camH: 1.2, seat: [0, 1.1, 0.1], bodyH: 1.3, bike: false,
  exits: [[-2.0, -0.2], [2.0, -0.2], [-2.0, 1.3], [2.0, 1.3], [0, -4.0], [0, 4.0]],
  msg: "DeepSeek Concept Car: W/S Gas/Bremse, A/D lenken, Leertaste Sprung (ab 50 km/h), V Kamera, R zurücksetzen, L Autoaufzug, Shift aussteigen" };
const SPEC_TUMBLER = { name: "Tumbler", wheels: [[-1.0, -1.75], [1.0, -1.75], [-0.95, 1.55], [0.95, 1.55]], wb: 3.3, track: 1.95, pts: [-1.45, 0, 1.45], R: 1.25, circR: 1.15, enter: 3.8,
  maxN: 24, maxF: 30.6, acc: 14, steer: 0.72, jump: true, grade: 40, camD: 8.5, camH: 1.3, seat: [0, 1.42, 0.2], bodyH: 1.9, bike: false,
  exits: [[-2.2, -0.3], [2.2, -0.3], [-2.4, 1.2], [2.4, 1.2], [0, -3.6], [0, 3.6]],
  msg: "Tumbler: W/S Gas/Bremse, A/D lenken, Leertaste Sprung (ab 50 km/h), V Kamera, R zurücksetzen, L Autoaufzug, Shift aussteigen" };
const SPEC_ROLLS = { name: "Rolls-Royce", wheels: [[-0.86, -1.78], [0.86, -1.78], [-0.86, 1.78], [0.86, 1.78]], wb: 3.56, track: 1.72, pts: [-1.95, 0, 1.95], R: 1.05, circR: 1.0, enter: 3.8,
  maxN: 30, maxF: 36.1, acc: 10, steer: 0.62, jump: false, grade: 35, camD: 9.5, camH: 1.2, seat: [-0.45, 1.32, 0.1], bodyH: 1.8, bike: false,
  exits: [[-1.9, -0.2], [1.9, -0.2], [-1.9, 1.3], [1.9, 1.3], [0, -4.0], [0, 4.0]],
  msg: "Rolls-Royce: W/S Gas/Bremse, A/D lenken, V Kamera, R zurücksetzen, L Autoaufzug, Shift aussteigen" };
const SPEC_BIKE = { name: "Motorrad", staender: 0.13, wheels: [[0, -0.72], [0, 0.72]], wb: 1.44, track: 0, pts: [-0.55, 0.55], R: 0.42, circR: 0.4, enter: 2.5,
  maxN: 32, maxF: 38.9, acc: 13, steer: 0.6, jump: false, grade: 45, camD: 5.5, camH: 1.0, seat: [0, 1.42, 0.25], bodyH: 1.7, bike: true,
  exits: [[-1.0, 0], [1.0, 0], [-1.1, 0.6], [1.1, 0.6], [0, -1.8], [0, 1.8]],
  msg: "Motorrad: W/S Gas/Bremse, A/D lenken, V Kamera, R zurücksetzen, L Autoaufzug, Shift absteigen" };
const SPEC_STREETFIGHTER = { name: "Boxer-Streetfighter", staender: 0.13, wheels: [[0, -0.66 * SF_K], [0, 0.76 * SF_K]], wb: 1.42 * SF_K, track: 0, pts: [-0.7, 0.7], R: 0.46, circR: 0.45, enter: 2.6,
  maxN: 34, maxF: 50, acc: 16, steer: 0.6, jump: false, grade: 45, camD: 5.5, camH: 1.0, seat: [0, 1.42, 0.41], bodyH: 1.75, bike: true,
  exits: [[-1.0, 0], [1.0, 0], [-1.1, 0.6], [1.1, 0.6], [0, -1.9], [0, 1.9]],
  msg: "Boxer-Streetfighter: W/S Gas/Bremse, A/D lenken, V Kamera, R zurücksetzen, L Autoaufzug, Shift absteigen" };
const SPEC_BATPOD = { name: "Batpod", wheels: [[0, -1.18], [0, 1.18]], wb: 2.36, track: 0, pts: [-0.95, 0, 0.95], R: 0.5, circR: 0.5, enter: 2.8,
  maxN: 34, maxF: 41.7, acc: 15, steer: 0.55, jump: true, grade: 45, camD: 6.5, camH: 1.0, seat: [0, 1.25, 0.15], bodyH: 1.4, bike: true,
  exits: [[-1.1, 0], [1.1, 0], [-1.2, 0.8], [1.2, 0.8], [0, -2.5], [0, 2.5]],
  msg: "Batpod: W/S Gas/Bremse, A/D lenken, Leertaste Sprung (ab 50 km/h), V Kamera, R zurücksetzen, L Autoaufzug, Shift absteigen" };
// built darf auch eine Funktion sein (Leistung 2026-11-13): dann steht zuerst nur eine leere Gruppe in der Welt, das Modell wird erst gebaut, wenn die
// Kamera nahe kommt oder man es braucht (vehReal; Aufgabe in aufstellung.js, ein Fahrzeug je Bild)
function addVehicle(spec, built, x, z, y, h, label = spec.name, color = 0x16181b) {
  const lazy = typeof built === "function" ? built : null; if (lazy) built = { g: new THREE.Group(), wheels: [] };
  built.g.userData.dynamic = true; built.g.userData.noLift = true; scene.add(built.g);
  const C = { spec, g: built.g, wheels: built.wheels, jetM: built.jetM || null, flame: built.flame || null, beacon: built.beacon || null, monitor: built.monitor || null, dumpG: built.dump || null, towed: null, towBy: null, turret: built.turret || null, gun: built.gun || null, gunMin: built.gunMin || null, wheelGlow: built.wheelGlow || null, folds: built.folds || null, glowM: built.glowM || null, amBoden: built.amBoden || null, fold: 0, elev: 0, x, z, y, h, v: 0, vy: 0, air: false, wet: false, on: false, view: 0, steer: 0, jet: 0, lean: 0,
    pitch: 0, roll: 0, circ: null, safe: null, safeT: 0, msgT: 0, settled: false, spun: false, home: { x, z, y, h }, idx: VEH.length, label, color };
  C.leave = () => { if (C.on) { C.on = false; C.v = 0; if (C.fe) C.fe.v0 = 0; scheibenAus(C, false); speedEl.hidden = true; engineStop(); if (C.slip) { C.h += C.slip; C.slip = 0; }   // aus dem Drift: steht so, wie man es sieht
    if (C.flying) Object.assign(C, { flying: false, hoverWant: false, fold: 0, lowT: 0, roll: 0, pitch: 0, settled: false }); } };   // DeLorean im Flug verlassen: Raeder unten, sinkt auf den Boden
  C.lazy = lazy; VEH.push(C); return C;
}
// Modell eines spaet gebauten Fahrzeugs jetzt bauen und die leere Gruppe ersetzen (Lage, Drehung, Sichtbarkeit bleiben)
function vehReal(C) {
  if (!C || !C.lazy) return C; const b = C.lazy(); C.lazy = null;
  b.g.userData.dynamic = true; b.g.userData.noLift = true; b.g.position.copy(C.g.position); b.g.quaternion.copy(C.g.quaternion); b.g.visible = C.g.visible;
  scene.remove(C.g); scene.add(b.g); C.g = b.g; C.wheels = b.wheels;
  for (const [k, f] of [["jetM", "jetM"], ["flame", "flame"], ["beacon", "beacon"], ["monitor", "monitor"], ["dumpG", "dump"], ["turret", "turret"], ["gun", "gun"], ["gunMin", "gunMin"], ["wheelGlow", "wheelGlow"], ["folds", "folds"], ["glowM", "glowM"], ["amBoden", "amBoden"]]) C[k] = b[f] || null;
  return C;
}// ===================== Kurvenphysik (Nicolas 2026-11-12, alle Bodenfahrzeuge; gilt im Spiel (fahren.js) und in der Werkstatt) =====================
// 1 Haftgrenze: Querbeschleunigung hoechstens spec.mu x g (Vorgabe Auto 1,5, Zweirad 2,0, Panzer 1,0; spielerisch, echte Werte waeren 0,9 / 1,0 / 0,5); zu eng gelenkt ->
//   der Bogen wird weiter (Untersteuern). 2 Kurvenwiderstand: die Seitenkraft der schraeg laufenden Reifen zeigt etwas nach hinten,
//   Bremsung = Querbeschl. x (Schraeglaufwinkel bis ca. 2 Grad + 0,2 x Lenkwinkel); Motorraeder die Haelfte. 3 Radieren: was ueber der
//   Haftgrenze verlangt wird, bremst zu 12 % mit (hoechstens 0,2 x mu x g). 4 Kammscher Kreis: Antrieb braucht Haftung, mit Gas bleibt weniger
//   Seitenhaftung; Ketten (spec.tracks): Lenken kostet Antrieb und bremst mit der Drehrate (Ketten rutschen seitlich ueber den Boden).
// Rueckgabe: k = Kruemmung (1/m, Drehung = v * k), dec = Bremsung (m/s², gegen die Fahrtrichtung), thF = Faktor fuer den Antrieb.
const KURVE_G = 9.81;
// AUS (Nicolas 2026-11-12: Fahren wurde dadurch extrem langsamer und weniger spassig). Code bleibt fuer spaeter; true = wieder an.
const KURVEN_PHYSIK = false;
// Gemeinsame Fahrbausteine (Leistung/Pflege 2026-11-13): Spiel (fahren.js carStep) und Werkstatt (werkstatt.js fahren) rufen dieselben Funktionen auf,
// vorher stand der Code doppelt da. Die Welt (Hang, Kollision, Wasser) bleibt in fahren.js, die Werkstatt hat ebenen Boden.
// Lenken mit Anlaufzeit (Nicolas 2026-11-11): kurz tippen lenkt nur leicht, erst gehalten voller Einschlag (25 % -> 100 % in 0,45 s, weich); bei Tempo weniger Einschlag
// Drift (Nicolas 2026-11-18, N47: "Drift fuer Landfahrzeuge"): Q halten bei mehr als 25 km/h und Lenken -> das Heck bricht aus (Karosserie dreht bis ca. 35 Grad in die Kurve,
// C.slip, nur Optik und engere Kurve: Kurvenradius ca. 1,6-fach enger), das Auto verliert Tempo; Reifenspuren auf dem Boden (bis 600, die aeltesten verschwinden) und Qualm an den
// Hinterraedern. Loslassen: Heck faengt sich in ca. 0,3 s. Nicht fuer Motorraeder und Kettenfahrzeuge. Gemeinsam fuer Spiel (fahren.js) und Werkstatt (werkstatt.js).
const DRIFT = { marks: null, i: 0, smoke: [], tex: null, M: new THREE.Matrix4(), Q: new THREE.Quaternion(), E: new THREE.Euler(), S: new THREE.Vector3(1, 1, 1), P: new THREE.Vector3() };
function driftStep(C, sp, st, held, dt, y = C.y || 0) {
  const av = Math.abs(C.v), ok = held && !sp.bike && !sp.tracks && !sp.hover && av > 7 && !C.air && !C.wet;
  const want = ok ? st * 0.6 * Math.min(1, (av - 7) / 8) : 0; C.slip = C.slip || 0; C.slip += (want - C.slip) * Math.min(1, dt * (ok ? 3 : 5));
  if (ok) C.v -= Math.sign(C.v) * (2 + Math.abs(st) * 3) * dt;                                         // Reibung beim Rutschen
  if (Math.abs(C.slip) > 0.1 && av > 3) driftSpur(C, sp, y, dt);
  driftRauch(dt); return ok && st ? 1.6 : 1; }
function driftSpur(C, sp, y, dt) { const D = DRIFT;
  if (!D.marks) { D.marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 0.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 600);
    D.marks.count = 0; D.marks.frustumCulled = false; D.marks.userData.dynamic = true; scene.add(D.marks); }
  const h = C.h + C.slip, s = Math.sin(h), c = Math.cos(h);
  for (const [wx, wz] of (sp.wheels || []).filter(w => w[1] > 0)) { const px = C.x + wx * c + wz * s, pz = C.z - wx * s + wz * c; const len = Math.max(0.5, Math.abs(C.v) * dt * 1.15), tx = -Math.sin(C.h), tz = -Math.cos(C.h); D.E.set(0, C.h, 0); D.Q.setFromEuler(D.E); D.P.set(px - tx * len / 2, y + 0.03, pz - tz * len / 2); D.S.set(1, 1, len / 0.5);   // Spur entlang der Fahrtrichtung, so lang wie die Strecke seit dem letzten Bild
    D.marks.setMatrixAt(D.i % 600, D.M.compose(D.P, D.Q, D.S)); D.i++; D.marks.count = Math.min(600, D.i);
    if (Math.random() < dt * 14) { if (!D.tex) { const cv = document.createElement("canvas"); cv.width = cv.height = 64; const x = cv.getContext("2d"), gr = x.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, "rgba(230,230,232,.7)"); gr.addColorStop(1, "rgba(230,230,232,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); D.tex = new THREE.CanvasTexture(cv); }
      const sm = new THREE.Sprite(new THREE.SpriteMaterial({ map: D.tex, transparent: true, depthWrite: false, opacity: 0.6 })); sm.position.set(px, y + 0.4, pz); sm.scale.setScalar(0.8); sm.userData.t = 0; scene.add(sm); D.smoke.push(sm); } }
  D.marks.instanceMatrix.needsUpdate = true; }
function driftRauch(dt) { const L = DRIFT.smoke; for (let i = L.length - 1; i >= 0; i--) { const s = L[i]; s.userData.t += dt; s.position.y += dt * 0.8; s.scale.multiplyScalar(1 + dt * 1.4); s.material.opacity = Math.max(0, 0.6 - s.userData.t * 0.4);
  if (s.userData.t > 1.5) { scene.remove(s); s.material.dispose(); L.splice(i, 1); } } }
function lenkStep(C, sp, st, dt) {
  if (st && Math.sign(st) === C.stDir) C.stHold = (C.stHold || 0) + dt; else { C.stHold = 0; C.stDir = Math.sign(st); }
  const hk = Math.min(1, C.stHold / 0.45), stF = st ? 0.25 + 0.75 * hk * hk * (3 - 2 * hk) : 0;
  C.steer += (st * stF * sp.steer / (1 + Math.abs(C.v) / 14) - C.steer) * Math.min(1, dt * 8);
}
// Gas, Bremse (100 km/h -> ca. 13 m), rueckwaerts (spec.revMax wie vorwaerts), Ausrollen, dann Kurvenwiderstand KP.dec; grip < 1 = Raeder drehen am Hang durch
function antriebStep(C, sp, th, max, KP, grip, dt) {
  const brk = (sp.brake || 28) + Math.abs(C.v) * 0.2;
  if (th > 0) C.v += (C.v < -0.2 ? brk : sp.acc * (1 - Math.max(0, C.v) / (max + 8)) * KP.thF) * grip * dt;
  else if (th < 0) C.v -= (C.v > 0.2 ? brk : sp.revMax ? sp.acc * (1 - Math.max(0, -C.v) / (sp.revMax + 8)) : 6) * dt;
  else C.v -= Math.sign(C.v) * Math.min(Math.abs(C.v), (3 + Math.abs(C.v) * 0.06) * dt);
  C.v -= Math.sign(C.v) * Math.min(Math.abs(C.v), KP.dec * dt);
}
// Nitro-Vorrat (Nicolas 2026-11-09): beim Schub ca. 4 s Vorrat, nach dem Loslassen 2 s Pause, dann alle 0,6 s ein Zehntel nachladen
function nitroStep(C, boosting, dt) {
  if (C.boostE === undefined) { C.boostE = 1; C.boostT = 0; }
  if (boosting) { C.boostE = Math.max(0, C.boostE - dt / 4); C.boostT = -2; C.jet = Math.max(C.jet || 0, 0.5); }
  else if (C.boostE < 1) { C.boostT += dt; if (C.boostT >= 0.6) { C.boostT -= 0.6; C.boostE = Math.min(1, Math.floor(C.boostE * 10 + 1e-6) / 10 + 0.1); } }
  C.boostLock = C.boostE <= 0;
}
function kurvenPhysik(sp, v, steer, gas, vmax) {
  const av = Math.abs(v), kWant = Math.tan(steer) / sp.wb;
  if (!KURVEN_PHYSIK || av < 2) return { k: kWant, dec: 0, thF: 1 };                         // langsam: wie bisher (Rangieren, Aufzuege)
  const mu = sp.mu || (sp.tracks ? 1.0 : sp.track ? 1.5 : 2.0), muG = mu * KURVE_G;   // Nicolas 2026-11-12: spielerischer (vorher 0,5 / 0,9 / 1,0: bremste zu stark, Batpod zu weite Kurven)
  const aLong = gas > 0 && v > 0 ? sp.acc * Math.max(0, 1 - v / ((vmax || sp.maxF || 30) + 8)) : 0, x = Math.min(0.3, aLong / muG);
  const aMax = muG * Math.sqrt(1 - x * x), aWant = v * v * Math.abs(kWant), aLat = Math.min(aWant, aMax);
  const k = aWant > 1e-6 ? kWant * aLat / aWant : kWant, d = Math.abs(Math.atan(k * sp.wb));
  let dec = aLat * (0.04 * aLat / aMax + 0.2 * d) * (sp.track ? 1 : 0.5);
  if (aWant > aMax) dec += Math.min(0.2 * muG, (aWant - aMax) * 0.12);
  let thF = Math.sqrt(Math.max(0.15, 1 - (aLat / muG) ** 2));               // Kammscher Kreis andersherum: Querhaftung belegt, weniger Antrieb
  if (sp.tracks) { const w = Math.abs(v * k); dec += 1.5 * w; thF = 1 - 0.35 * Math.min(1, Math.abs(steer) / (sp.steer || 0.6)); }
  return { k, dec, thF };
}
// Schutzstufen: Treffer bis kaputt (Nicolas 2026-11-11; genutzt in schiessen.js und in der Werkstatt)
const ARMOR = { "Gotham Taxi": 1, "Aventador LP 700-4": 1, "Gemini Concept GT": 1, "ChatGPT GPT-6 Concept GT": 1, "DeepSeek Concept Car": 1, "Motorrad": 1, "Boxer-Streetfighter": 1,
  "Gotham Police": 2, "Gotham Fire Chief": 2, "Gotham Fire Engine": 3, "Gotham Fire Ladder": 3, "Gotham Fire Crane": 3, "Gotham Towing": 3, "Gotham Transit": 3, "Gotham Construction": 4, "Rolls-Royce": 2, "Rolls-Royce Spectre": 2, "Nachtfalke": 2, "Batpod": 2, "Mercedes-Benz G-Klasse": 3, "Tumbler": 4, "Panzer": 4 };
// ===================== Tempo-Gefuehl (Nicolas 2026-11-12: 150 km/h fuehlten sich wie 80 an; Anzeige und Bewegung stimmen, 42 m/s) =====================
// Wie in Rennspielen: mit dem Tempo weitet sich das Sichtfeld (70 -> 82 Grad), die Verfolgerkamera rueckt naeher und tiefer an das Fahrzeug
// (mehr Boden bewegt sich durchs Bild). Vibrieren wieder aus (sh = 0). Wirkt ab ca. 20 km/h, voll ab ca. 160 km/h.
// Genutzt in fahren.js (carCamera) und in der Werkstatt; Fahrzeuge mit Turm behalten 70 Grad (Zielen, Zoom).
function tempoGefuehl(v, t) {
  const x = Math.min(1, Math.max(0, (Math.abs(v) - 5.5) / 39)), k = x * x * (3 - 2 * x), sh = 0;   // Vibrieren aus (Nicolas 2026-11-12: Batpod-Fahrt zitterte; vorher 0,04 x k²)
  return { k, fov: 70 + 12 * k, dK: 1 - 0.22 * k, hK: -0.45 * k,
    sx: sh * (Math.sin(t * 61) + 0.6 * Math.sin(t * 97)), sy: sh * (Math.sin(t * 73 + 1) + 0.5 * Math.sin(t * 131)) };
}
// ===================== Wasserwerfer (Nicolas 2026-11-12: beim Loeschfahrzeug wie beim Panzer, aber Wasser spritzen) =====================
// Gemeinsam fuer Spiel (schiessen.js wasserFrame) und Werkstatt: Tropfen als ein InstancedMesh, Wurfbahn mit Luftwiderstand (WASSER.V/K, Schwerkraft), am Boden
// oder an einem Ziel kurzer Spruehnebel. spec.water = Duese [x, y, z] lokal (vorne -z). Gezielt wird mit der Blickrichtung (Bogen etwas nach oben).
// Luftwiderstand (Nicolas 2026-11-12): Duese 46 m/s, Bremsung K x |v| x v; gerechnet aus 7,5 m Duesenhoehe: waagrecht ca. 46 m, 20 Grad ca. 80 m,
// groesste Weite ca. 88 m bei 36 Grad; der Strahl steigt flach und faellt am Ende steiler (vorher 28 m/s ohne Luftwiderstand, Wurfparabel)
const WASSER = { V: 46, K: 0.012, n: 0, max: 1200, drops: [], mist: [], acc: 0, mesh: null, mistMesh: null, o: new THREE.Object3D(), v: new THREE.Vector3() };
function wasserInit() {
  if (WASSER.mesh) return;
  const m = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.75, roughness: 0.1, metalness: 0.1, depthWrite: false });
  WASSER.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 4), m, WASSER.max); WASSER.mesh.count = 0; WASSER.mesh.frustumCulled = false; WASSER.mesh.userData.dynamic = true; WASSER.mesh.userData.noLift = true; scene.add(WASSER.mesh);
  WASSER.mistMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.35, 6, 4), new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.35, depthWrite: false }), 200); WASSER.mistMesh.count = 0; WASSER.mistMesh.frustumCulled = false; WASSER.mistMesh.userData.dynamic = true; WASSER.mistMesh.userData.noLift = true; scene.add(WASSER.mistMesh);
}
// Duese in Weltkoordinaten (Fahrzeug x, y, z, h; spec.water), Richtung aus Blick (yaw, pitch)
function wasserDuese(x, y, z, h, w) { const s = Math.sin(h), c = Math.cos(h); return new THREE.Vector3(x + w[0] * c + w[2] * s, y + w[1], z - w[0] * s + w[2] * c); }
function wasserSpritzen(dt, from, yaw, pitch) {
  wasserInit(); WASSER.acc += dt * 220;
  const el = Math.max(-0.15, Math.min(1.0, pitch + 0.32)), ce = Math.cos(el);
  while (WASSER.acc >= 1) { WASSER.acc--; if (WASSER.drops.length >= WASSER.max) WASSER.drops.shift();
    const sp = WASSER.V * (0.95 + Math.random() * 0.1), j = 0.025;
    const dx = -Math.sin(yaw) * ce + (Math.random() - 0.5) * j, dy = Math.sin(el) + (Math.random() - 0.5) * j, dz = -Math.cos(yaw) * ce + (Math.random() - 0.5) * j;
    WASSER.drops.push({ p: from.clone().addScaledVector(new THREE.Vector3(dx, dy, dz), Math.random() * 0.4), v: new THREE.Vector3(dx * sp, dy * sp, dz * sp), t: 0 }); }
}
// ground(x, z, y) -> Bodenhoehe; hit(p) -> true, wenn ein Tropfen dort etwas trifft (Ziel, Feuer); danach Nebel
function wasserStep(dt, ground, hit) {
  if (!WASSER.mesh) return;
  const W = WASSER, o = W.o;
  for (let i = W.drops.length - 1; i >= 0; i--) { const d = W.drops[i], sv = d.v.length(); d.v.multiplyScalar(Math.max(0, 1 - W.K * sv * dt)); d.v.y -= 9.81 * dt; d.p.addScaledVector(d.v, dt); d.t += dt;
    const g = ground(d.p.x, d.p.z, d.p.y + 0.5), hHit = hit && hit(d.p);
    if (d.p.y <= g || hHit || d.t > 6) { if (W.mist.length < 200 && Math.random() < 0.35) W.mist.push({ p: d.p.clone().setY(Math.max(d.p.y, g + 0.1)), t: 0 }); W.drops.splice(i, 1); } }
  W.mesh.count = W.drops.length; W.drops.forEach((d, i) => { o.position.copy(d.p); o.scale.setScalar(1); o.updateMatrix(); W.mesh.setMatrixAt(i, o.matrix); }); W.mesh.instanceMatrix.needsUpdate = true;
  for (let i = W.mist.length - 1; i >= 0; i--) { const m = W.mist[i]; m.t += dt; m.p.y += dt * 0.6; if (m.t > 0.9) W.mist.splice(i, 1); }
  W.mistMesh.count = W.mist.length; W.mist.forEach((m, i) => { o.position.copy(m.p); o.scale.setScalar(0.6 + m.t * 2); o.updateMatrix(); W.mistMesh.setMatrixAt(i, o.matrix); }); W.mistMesh.instanceMatrix.needsUpdate = true;
}
SPEC_FIRE_ENGINE.water = true;   // Arm-Wasserwerfer (built.monitor, monitorPose)
const SPEC_FIRE_CRANE = { ...SPEC_FIRE_ENGINE, name: "Gotham Fire Crane", water: undefined, wheels: [[-1.05, -3.75], [1.05, -3.75], [-1.05, 2.5], [1.05, 2.5]], wb: 6.25, track: 2.1, pts: [-4.0, -2.0, 0, 2.0, 3.8], R: 1.35, circR: 1.3,
  acc: 5, maxF: 27.8, steer: 0.55, camD: 15, camH: 2.6, seat: [-0.6, 2.6, -4.0], bodyH: 3.4,
  msg: "Gotham Fire Crane (Rüstwagen mit Kran): W/S Gas/Bremse, A/D lenken, V Kamera, R zurücksetzen, Shift aussteigen (Blinklicht beim Fahren)" };
SPEC_FIRE_ENGINE.msg = "Gotham Fire Engine: W/S Gas/Bremse, A/D lenken, Leertaste halten = Wasser spritzen (Maus zielt), V Kamera, R zurücksetzen, Shift aussteigen";
// Wasserwerfer-Ziel (Nicolas 2026-11-12: eigenes Ziel-Ding, anders als beim Panzer, zoombar): Auftreffpunkt der Wurfbahn vorausrechnen
// (gleiche Werte wie wasserSpritzen: WASSER.V, Luftwiderstand WASSER.K, Schwerkraft), auf den Bildschirm legen; Zoom per Mausrad 1x bis 4x (Sichtwinkel 70 / Zoom).
const WZOOM = { z: 1, t: 1 };
function wasserZiel(from, yaw, el, ground) {
  const ce = Math.cos(el), V = WASSER.V, v = new THREE.Vector3(-Math.sin(yaw) * ce * V, Math.sin(el) * V, -Math.cos(yaw) * ce * V), p = from.clone(), h = 0.02, bahn = WASSER_BOGEN.path; bahn.length = 0; let k = 0;
  for (let t = 0; t < 6; t += h) { v.multiplyScalar(Math.max(0, 1 - WASSER.K * v.length() * h)); v.y -= 9.81 * h; p.addScaledVector(v, h); if (++k % 4 === 0) bahn.push(p.clone()); if (p.y <= ground(p.x, p.z, p.y + 0.5)) { bahn.push(p.clone()); return p; } }   // gleiche Rechnung wie wasserStep (mit Luftwiderstand); Bahnpunkte fuer die Zielhilfe
  return p;
}
// Zielhilfe des Loeschfahrzeugs in 3D (Nicolas 2026-11-18, N45: "Zielhilfe wie bei der Rauchbombe, wie weit der Strahl reicht"): Bahn des Strahls als blaue Punkte
// (alle 0,08 s, aus wasserZiel), am Auftreffpunkt ein gelber Ring auf dem Boden (wie bei der Rauchbombe); sichtbar, solange der Bildschirm-Ring (#water-sight) sichtbar ist (wasserBogen(ws) nach dem Ring).
const WASSER_BOGEN = { path: [], dots: null, ring: null, M: new THREE.Matrix4() };
function wasserBogen(ws) { const W = WASSER_BOGEN, show = !!ws && !ws.hidden && W.path.length > 1;
  if (!W.dots) { if (!show) return; W.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0x1f8fff, transparent: true, opacity: 0.85, depthWrite: false }), 80);
    W.ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.3, 36), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })); W.ring.rotation.x = -Math.PI / 2;
    for (const o of [W.dots, W.ring]) { o.frustumCulled = false; o.userData.dynamic = true; o.renderOrder = 5; scene.add(o); } }
  W.dots.visible = W.ring.visible = show; if (!show) return;
  const n = Math.min(80, W.path.length - 1); for (let i = 0; i < n; i++) W.dots.setMatrixAt(i, W.M.makeTranslation(W.path[i].x, W.path[i].y, W.path[i].z)); W.dots.count = n; W.dots.instanceMatrix.needsUpdate = true;
  const e = W.path[W.path.length - 1]; W.ring.position.set(e.x, e.y + 0.06, e.z); }
// Ring auf den Bildschirm (el = Element mit position fixed), versteckt hinter der Kamera
function wasserZielZeigen(el, p) { if (!el) return; camera.updateMatrixWorld(); const q = p.clone().project(camera);
  el.hidden = q.z > 1; el.style.left = (q.x + 1) / 2 * innerWidth + "px"; el.style.top = (1 - q.y) / 2 * innerHeight + "px"; }
function wasserZoomStep(dt) { WZOOM.z += (WZOOM.t - WZOOM.z) * Math.min(1, dt * 10); if (WZOOM.z > 1.001) { const fov = camera.fov / WZOOM.z; camera.fov = fov; camera.updateProjectionMatrix(); } }
// ---- DeLorean als Zeitmaschine, fliegend (Nicolas 2026-11-12, zwei Fotos: von hinten und schwebend mit eingeklappten Raedern; stilisiert, ohne Logos,
// Schriftzug und Kennzeichen-Text): Keilform aus Edelstahl (gebuerstet, kantig, flach schattiert ueber sedanKit flat), schwarzes Band unten, Fluegeltueren
// (Fugen), Lamellen auf der Heckscheibe, eckige Doppelscheinwerfer, schwarze Lamellen-Rueckleuchten; Umbau: zwei Lamellen-Kaesten hinten, weisser
// Reaktor auf dem Heckdeck, Stangen und Kaesten auf dem Motordeck, gerippte Leitungen an den Flanken bis zu den Vorderraedern, Duesen unter dem Heck.
// Raeder sitzen in Klapp-Gruppen (built.folds): Leertaste klappt sie flach (Achse senkrecht), unten leuchten sie blau; dann schwebt das Auto (fahren.js hoverStep).
function buildDelorean() {
  const brushed = canvasTex(256, 64, (c, w, h) => { c.fillStyle = "#b9bdc0"; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const y = Math.random() * h, l = 20 + Math.random() * 80, k = Math.random(); c.fillStyle = k < 0.5 ? "#c9cdd0" : "#a9adb0"; c.fillRect(Math.random() * w, y, l, 1); } });
  const paint = new THREE.MeshStandardMaterial({ map: brushed, color: 0xd0d3d5, metalness: 0.75, roughness: 0.38, flatShading: true });
  const glass = Glas(0x0f151b, { metalness: 0.6, roughness: 0.08 }), dark = M(0x1a1b1d, { roughness: 0.7 }), black = M(0x0c0c0d, { roughness: 0.6 });
  const chrome = M(0xc8ccd0, { metalness: 0.9, roughness: 0.25 }), tireM = M(0x121212, { roughness: 0.92 }), rimM = M(0xc4c6c8, { metalness: 0.8, roughness: 0.3 });
  const amber = M(0xff9a20, { emissive: 0x6a3600 }), red = M(0x9a1010, { emissive: 0x5a0000 }), white = M(0xf0f0ec, { roughness: 0.5 }), grey = M(0x8a8f94, { metalness: 0.5, roughness: 0.5 });
  const D = { fF: 2.1, fR: -2.1, r: 0.32, wf: [1.17, -1.24], ys: 0.56, track: 1.6, tw: 0.24, fw: 0.72, fr: -1.62, ws: 0.2, rs: -0.78, flat: true, clip: true, archL: 0.07, archH: 0.035,   // Radlaeufe enger am Reifen (Nicolas 2026-11-12: waren zu gross)
    hw: [[2.1, 0.8], [2.04, 0.88], [1.9, 0.92], [0, 0.93], [-1.9, 0.93], [-2.05, 0.9], [-2.1, 0.84]],
    yT: [[2.1, 0.58], [2.02, 0.64], [0.72, 0.84], [-1.6, 0.9], [-2.0, 0.9], [-2.1, 0.86]],
    yb: [[2.1, 0.38], [2.0, 0.24], [-2.0, 0.24], [-2.1, 0.36]],
    roof: [[0.72, 0.84], [0.15, 1.14], [-0.72, 1.14], [-1.62, 0.9]], win: [[0.6, -0.68]] };
  const k = sedanKit(D, paint, glass, dark), g = k.g;
  for (const sd of [-1, 1]) {
    k.skin(sd, -2.06, 2.06, 0.26, 0.4, k.bodyX, black, 0.004, 60, 2);                                                   // schwarzes Band unten
    for (const f of [0.62, -0.7]) k.skin(sd, f, f - 0.012, f => k.arch(f) + 0.03, f => k.yT(f) - 0.02, k.bodyX, black, 0.008, 1, 6);   // Tuerfugen (Fluegeltuer)
    k.skin(sd, -0.45, -0.62, 0.74, 0.77, k.bodyX, black, 0.012, 2, 1);                                                   // Tuergriff
    sideBox(g, sd * (k.hw(0.55) - 0.13), sd * (k.hw(0.55) + 0.12), k.yT(0.55) - 0.03, k.yT(0.55) + 0.025, -0.62, -0.52, black); sideBox(g, sd * (k.hw(0.55) + 0.06), sd * (k.hw(0.55) + 0.2), 0.84, 0.98, -0.66, -0.5, black);   // Spiegel
    for (const [xa, xb] of [[0.42, 0.62], [0.64, 0.84]]) k.face(1, sd * xa, sd * xb, 0.47, 0.57, 0.012, mat.glow);    // Doppelscheinwerfer eckig
    k.face(1, sd * 0.5, sd * 0.84, 0.3, 0.36, 0.014, amber);                                                            // Blinker im Stossfaenger
    k.face(-1, sd * 0.2, sd * 0.84, 0.5, 0.72, 0.012, black); for (let y = 0.53; y < 0.71; y += 0.045) k.face(-1, sd * 0.24, sd * 0.8, y, y + 0.02, 0.02, red);   // Lamellen-Rueckleuchten
    // Leitung an der Flanke (Seitenfoto, Nicolas 2026-11-12): vom vorderen Stossfaenger ueber den vorderen Radlauf, hinter dem Vorderrad hinunter, am Schweller
    // entlang und vor dem Hinterrad wieder hinauf zum Motorraum (geripptes Rohr)
    const P = [[2.02, 0.46], [1.72, 0.66], [1.3, 0.74], [0.85, 0.5], [0.6, 0.3], [-0.6, 0.3], [-0.82, 0.48], [-0.9, 0.72], [-0.98, 0.86]].map(([f, y]) => new THREE.Vector3(sd * (k.bodyX(f, Math.max(y, k.arch(f) + 0.02)) + 0.04), y, -f));
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 60, 0.035, 8, false); meshIn(g, tube, grey, 0, 0, 0);
    for (let i = 1; i < 30; i++) { const q = new THREE.CatmullRomCurve3(P).getPointAt(i / 30); meshIn(g, new THREE.SphereGeometry(0.045, 8, 6), grey, q.x, q.y, q.z); }   // Rippen
  }
  // Grosser Chrombogen (Seitenfoto): vom Motorraum hinter der Tuer waagrecht nach hinten, hinter dem Hinterrad hinunter bis unter das Heck
  for (const sd of [-1, 1]) { const C = [[-0.95, 0.98, 0.84], [-1.4, 0.98, 0.86], [-1.72, 0.9, 0.88], [-1.85, 0.62, 0.9], [-1.98, 0.36, 0.86], [-2.12, 0.22, 0.78]].map(([f, y, x]) => new THREE.Vector3(sd * x, y, -f));
    meshIn(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(C), 40, 0.05, 10, false), chrome, 0, 0, 0); }
  k.face(1, -0.4, 0.4, 0.42, 0.58, 0.01, black); k.face(1, -0.9, 0.9, 0.24, 0.44, 0.04, dark); k.face(-1, -0.92, 0.92, 0.24, 0.48, 0.05, dark);   // Grill, Stossfaenger
  // Offener Motorraum statt Heckscheibe (Fotos von oben und von der Seite): schwarzer Boden, gerippter Silberblock, Chromrohre, rote Spulen, gruener Kasten
  for (let f = -0.82; f > -1.62; f -= 0.08) { const y = k.roof(f) - 0.01, w = k.hw(f) - 0.2; boxIn(g, -w, w, y, y + 0.03, -f - 0.045, -f + 0.045, black); }
  { const yB = f => k.roof(f) + 0.02, orange = M(0xc8401a, { roughness: 0.5 }), green = M(0x2f8a5a, { roughness: 0.5 }), blue = M(0x2a4fa0, { roughness: 0.5 });
    boxIn(g, -0.16, 0.16, yB(-1.05), yB(-1.05) + 0.14, 0.9, 1.25, chrome); for (let z = 0.94; z < 1.24; z += 0.05) boxIn(g, -0.165, 0.165, yB(-1.05) + 0.02, yB(-1.05) + 0.12, z, z + 0.012, dark);   // Silberblock, Rippen
    for (const sd of [-1, 1]) {
      for (let i = 0; i < 3; i++) meshIn(g, new THREE.CylinderGeometry(0.04, 0.04, 0.12, 10), i % 2 ? blue : orange, sd * (0.3 + i * 0.09), yB(-1.0) + 0.06, 1.0);   // Spulen
      const T = [[0.22, -0.9, 0.02], [0.4, -1.05, 0.12], [0.55, -1.25, 0.1], [0.42, -1.45, 0.04]].map(([x, f, dy]) => new THREE.Vector3(sd * x, yB(f) + dy, -f));
      meshIn(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(T), 24, 0.03, 8, false), chrome, 0, 0, 0); }                           // Chromrohre
    boxIn(g, 0.48, 0.74, 0.62, 0.74, 1.35, 1.75, green); boxIn(g, -0.74, -0.5, yB(-1.4), yB(-1.4) + 0.08, 1.3, 1.5, M(0xb02020, { roughness: 0.5 })); }   // gruener Kasten (Flanke), rotes Teil
  // Umbau hinten: Lueftungs-Trichter an den Ecken, Reaktor, Duesen unter dem Heck
  for (const sd of [-1, 1]) { const x = sd * 0.6;
    // Lueftungs-Trichter (Nicolas 2026-11-12, Fotos von hinten und der Seite): Keil aus schwarzem Blech, vorne schmal und flach schraeg im Heckdeck versenkt
    // (z 1.3, y 0.9), nach hinten hoch und offen. Das hintere Ende ist von der Seite ein Knick wie ">" (Skizze Nicolas): oben weiter vorne (z 2.04),
    // im unteren Drittel die Spitze ganz hinten (z 2.26), unten wieder etwas vorne (z 2.2); unten knapp ueber den Rueckleuchten (y 0.74), oben 1.22.
    // Innen 1 senkrechte und 2 waagrechte Trennwaende (2 x 3 Zellen), entlang der Oeffnung ein Rand.
    { const W = 0.27, Wf = 0.2, zF = 1.3, yF = 0.9, yb = 0.74, yt = 1.22, vm = 0.3, zBot = 2.2, zMid = 2.26, zTop = 2.04, pos = [], ventM = M(0x0b0b0c, { roughness: 0.85, metalness: 0.05, flatShading: true, side: THREE.DoubleSide });
      const P = (dx, y, z) => [x + dx, y, z], quad = (A, B, C, D) => pos.push(...A, ...B, ...C, ...A, ...C, ...D);
      const rear = v => [yb + (yt - yb) * v, v < vm ? zBot + (zMid - zBot) * v / vm : zMid + (zTop - zMid) * (v - vm) / (1 - vm)], front = v => [yF - 0.03 + 0.06 * v, zF], wd = u => Wf + (W - Wf) * u;
      const at = (dx, v, u) => { const [y0, z0] = front(v), [y1, z1] = rear(v); return P(dx * wd(u), y0 + (y1 - y0) * u, z0 + (z1 - z0) * u); };
      quad(at(-1, 1, 0), at(1, 1, 0), at(1, 1, 1), at(-1, 1, 1)); quad(at(-1, 0, 0), at(1, 0, 0), at(1, 0, 1), at(-1, 0, 1));   // oben, unten
      for (const [v0, v1] of [[0, vm], [vm, 1]]) { for (const sx of [-1, 1]) quad(at(sx, v0, 0), at(sx, v1, 0), at(sx, v1, 1), at(sx, v0, 1));   // Seiten (zwei Teile wegen des Knicks)
        quad(at(0, v0, 0), at(0, v1, 0), at(0, v1, 0.98), at(0, v0, 0.98)); }                                                    // Trennwand senkrecht
      quad(at(-1, 0, 0), at(1, 0, 0), at(1, 1, 0), at(-1, 1, 0));                                                                // vorne zu
      for (const v of [1 / 3, 2 / 3]) quad(at(-1, v, 0.1), at(1, v, 0.1), at(1, v, 0.98), at(-1, v, 0.98));                     // Trennwaende waagrecht
      { const yD = 0.915, zD = 2.115; quad(P(-W, yD, zF + 0.2), P(W, yD, zF + 0.2), P(W, yD, zD), P(-W, yD, zD)); quad(P(-W, yb, zD), P(W, yb, zD), P(W, yD, zD), P(-W, yD, zD)); }   // schwarzer Boden und Wand, wo der Keil ins Heck taucht (sonst Karosserie grau sichtbar)
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, ventM));
      // Rand entlang des Knicks: oben und unten quer, an den Seiten je zwei schraege Leisten
      const rim = (y, z, h) => boxIn(g, x - W - 0.03, x + W + 0.03, y - h, y + h, z - 0.03, z + 0.03, ventM); rim(...rear(0), 0.025); rim(...rear(1), 0.025);
      for (const [v0, v1] of [[0, vm], [vm, 1]]) { const [ya, za] = rear(v0), [yc, zc] = rear(v1);
        for (const sx of [-1, 1]) meshIn(g, new THREE.BoxGeometry(0.05, Math.hypot(yc - ya, zc - za) + 0.05, 0.06), ventM, x + sx * (W + 0.005), (ya + yc) / 2, (za + zc) / 2, Math.atan2(zc - za, yc - ya)); } }
    meshIn(g, new THREE.CylinderGeometry(0.07, 0.09, 0.3, 12).rotateX(Math.PI / 2), black, sd * 0.45, 0.2, 2.18); meshIn(g, new THREE.CylinderGeometry(0.05, 0.05, 0.02, 12).rotateX(Math.PI / 2), amber, sd * 0.45, 0.2, 2.33); }   // Duesen unter dem Heck
  meshIn(g, new THREE.CylinderGeometry(0.16, 0.16, 0.2, 16), black, 0, 1.0, 1.66); meshIn(g, new THREE.CylinderGeometry(0.1, 0.12, 0.3, 16), white, 0, 1.25, 1.66); meshIn(g, new THREE.CylinderGeometry(0.07, 0.07, 0.04, 16), black, 0, 1.42, 1.66);   // Reaktor (weiss)
  boxIn(g, -0.18, 0.18, 1.14, 1.24, 0.55, 0.75, grey); boxIn(g, -0.16, 0.16, 1.24, 1.3, 0.62, 0.7, black);                 // Geraet auf dem Dach hinten
  boxIn(g, -0.25, 0.25, 0.4, 0.52, -2.2, -2.12, grey);
  { const B = [[-0.9, -1.85], [-0.92, -2.12], [-0.7, -2.24], [0, -2.26], [0.7, -2.24], [0.92, -2.12], [0.9, -1.85]].map(([x, z]) => new THREE.Vector3(x, 0.36, z));
    meshIn(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(B), 40, 0.025, 8, false), chrome, 0, 0, 0); }                 // Rohrbuegel um die Nase                                                                    // Kasten vorne am Stossfaenger
  mergeStatic(g);
  // Raeder in Klapp-Gruppen (Achse waagrecht -> senkrecht), darunter je eine blaue Leuchtscheibe (nur im Flug sichtbar)
  const glowM = new THREE.MeshBasicMaterial({ color: 0x66c8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const wheels = [], folds = [];
  for (const [x, z, f, r] of [[-0.79, -1.17, true, 0.31], [0.79, -1.17, true, 0.31], [-0.8, 1.24, false, 0.33], [0.8, 1.24, false, 0.33]]) {
    const w = addWheel(g, x, z, r, 0.24, f, tireM, rimM, 0, 24), fg = new THREE.Group(); fg.position.copy(w.piv.position); g.add(fg); w.piv.position.set(0, 0, 0); fg.add(w.piv);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(r * 0.92, 24).rotateY(Math.PI / 2), glowM); disc.position.set(Math.sign(x) * 0.15, 0, 0); fg.add(disc);   // Aussenseite: eingeklappt unten
    sedanCap(w, 0.24, 0xc4c6c8, 0x2a2c30, 10, Math.sign(x)); wheels.push(w); folds.push({ g: fg, sd: Math.sign(x), y0: fg.position.y }); }
  return { g, wheels, folds, glowM };
}
const SPEC_DELOREAN = { name: "DeLorean (Zeitmaschine)", wheels: [[-0.79, -1.17], [0.79, -1.17], [-0.8, 1.24], [0.8, 1.24]], wb: 2.41, track: 1.6, pts: [-1.4, 0, 1.4], R: 0.98, circR: 0.93, enter: 3.6,
  maxN: 30, maxF: 38.9, acc: 9, steer: 0.66, jump: false, hover: true, grade: 35, camD: 8, camH: 1.1, seat: [-0.38, 0.95, 0.1], bodyH: 1.15, bike: false,
  exits: [[-1.9, -0.2], [1.9, -0.2], [-1.9, 1.3], [1.9, 1.3], [0, -3.6], [0, 3.6]],
  msg: "DeLorean: W/S Gas/Bremse, A/D lenken, Leertaste Räder einklappen und abheben (auch beim Fahren; dann Leertaste hoch, C runter; landen: Leertaste doppelt tippen oder C unten halten), V Kamera, R zurücksetzen, Shift aussteigen" };
// ---- Lamborghini Terzo Millennio (Nicolas 2026-11-12; Konzeptstudie, stilisiert, ohne Logos und Schriftzug): sehr flacher, langer Keil in Mattgrau;
// die Vorderraeder sitzen unter schlanken Kotfluegel-Klingen links und rechts der schmalen Nase (Luecke dazwischen), lange tropfenfoermige Glaskanzel
// weit nach vorne gezogen, breite Hueften, Seitenkanal, tiefer Einlass mit schraegen Lamellen vor dem Hinterrad, flaches langes Heck (kein hoher Fluegel)
// mit roter Leuchtlinie, Y-foermige Leuchten (rot) vorne und hinten, grosser Diffusor, Felgen kupfer-orange mit schwarzen Speichen, duenne Kupferlinie
// am Schweller. Abgeglichen mit Fotos vom Festival automobile international 2018 (Wikimedia Commons), Nicolas 2026-11-12.
// Elektrisch (Ton wie der Spectre). Ca. 4,96 x 2,08 x 1,06 m, Radstand 2,9.
function buildTerzo() {
  const g = new THREE.Group();
  const paint = M(0x5a5e63, { metalness: 0.45, roughness: 0.5, flatShading: true }), carbon = M(0x1b1d20, { metalness: 0.3, roughness: 0.5, flatShading: true }), copper = M(0xc8642a, { metalness: 0.6, roughness: 0.35 });
  const glass = Glas(0x06080b, { metalness: 0.75, roughness: 0.05, flatShading: true }), red = new THREE.MeshBasicMaterial({ color: 0xff2a1a }), white = new THREE.MeshBasicMaterial({ color: 0xf2f6ff }), redM = M(0xb3121a, { metalness: 0.4, roughness: 0.35, flatShading: true });
  const tireM = M(0x101010, { roughness: 0.92 }), rimM = M(0x17181b, { metalness: 0.8, roughness: 0.3 });
  const tab = tabF, R = [[1.45, 0.36], [-1.45, 0.38]];
  const arch = f => { let y = 0.13; for (const [c, r] of R) { const RR = r + 0.12, d = Math.abs(f - c); if (d < RR + 0.06) y = Math.max(y, 0.13 + (2 * r + 0.07 - 0.13) * Math.min(1, (RR + 0.06 - d) / 0.2)); } return y; };
  // Rumpf: vorne schmal (Nase zwischen den Radschalen), ab der Kabine voll breit mit Hueften
  const hw = tab([[2.48, 0.32], [2.2, 0.46], [1.6, 0.52], [1.0, 0.62], [0.6, 0.86], [0.1, 0.94], [-0.8, 1.0], [-1.45, 1.04], [-2.1, 1.0], [-2.42, 0.9]]);
  const yT = tab([[2.48, 0.32], [2.2, 0.44], [1.4, 0.56], [0.9, 0.66], [0.3, 0.74], [-1.0, 0.8], [-2.0, 0.84], [-2.42, 0.78]]);
  const body = []; for (let f = 2.48; f > -2.43; f -= 0.06) { const ff = Math.max(-2.42, f), yb = ff > 2.3 ? 0.17 : ff < -1 || ff < 0.6 ? arch(ff) : 0.15, hs = hw(ff), yt = yT(ff), ys = Math.max(yb + 0.04, Math.min(yt - 0.12, 0.42));
    body.push([ff, [[0, yb], [hs - 0.08, yb], [hs, ys], [hs - 0.16, yt - 0.03], [0, yt]]]); }
  loftIn(g, body, paint);
  // Vordere Kotfluegel (Nicolas 2026-11-12: "die vorderen Teile bei den Raedern", Foto): je eine Schale um das Vorderrad, eigener Koerper aussen
  // (offener Kanal zur Nase). Vor und hinter dem Rad reicht sie bis y 0.28 hinunter, ueber dem Rad ist ein Radlauf ausgeschnitten (Bogen 0,08 m ueber dem
  // Reifen); oben ein Bogen bis 0,88 m, vorne flach auslaufend zur Spitze mit der Y-Leuchte, hinten fliesst sie bei f 0.6 in die Flanke.
  for (const sd of [-1, 1]) { const S = [], RA = 0.36 + 0.08, ZC = 1.45;
    for (let f = 2.36; f > 0.55; f -= 0.04) { const d = Math.abs(f - ZC), u = (2.36 - f) / 1.81;
      const top = f > ZC ? 0.6 + 0.28 * Math.sin(Math.min(1, (2.36 - f) / (2.36 - ZC)) * Math.PI / 2) : 0.88 - 0.16 * (ZC - f) / (ZC - 0.55);   // vorne hoch und stumpf (Frontfoto)
      const bot = d < RA ? 0.36 + Math.sqrt(RA * RA - d * d) : f > ZC ? Math.min(0.22 + (f - ZC - RA) * 0.15, top - 0.1) : 0.28, w = 0.17 + 0.08 * Math.sin(Math.min(1, u * 1.4) * Math.PI / 2);
      S.push([f, [[0, bot], [w, bot], [w + 0.01, Math.max(bot + 0.02, top - 0.12)], [w * 0.55, top], [0, top - 0.02]]]); }
    const fe = loftIn(new THREE.Group(), S, paint).geometry.translate(sd * 0.86, 0, 0); g.add(new THREE.Mesh(fe, paint));
    // Radlauf innen dunkel (sonst sieht man durch den Ausschnitt in die Schale)
    const arcP = []; for (let k = 0; k <= 16; k++) { const t = Math.PI * k / 16, z = -ZC + Math.cos(t) * RA, y = 0.36 + Math.sin(t) * RA; arcP.push(new THREE.Vector3(sd * 0.86, y, z)); }
    meshIn(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcP), 24, 0.02, 6, false), carbon, 0, 0, 0);                       // Kante am Radlauf
    // Lichter vorne (Frontfoto, Nicolas 2026-11-12): weisse Lichtlinien als V auf der stumpfen Front der Schale (unten quer, schraeg nach innen oben),
    // eine weisse Linie an der Nasenkante, unten aussen ein kleines rotes Licht
    { const zf = -2.385, c = sd * 0.86; const l1 = boxAt(g, 0.36, 0.025, 0.02, white, c, 0.36, zf); l1.rotation.z = sd * 0.12;
      const l2 = boxAt(g, 0.3, 0.025, 0.02, white, c - sd * 0.07, 0.47, zf); l2.rotation.z = -sd * 0.75;
      const l3 = boxAt(g, 0.025, 0.2, 0.02, white, sd * 0.3, 0.3, -2.5); l3.rotation.z = sd * 0.5;                                 // Nasenkante
      boxAt(g, 0.06, 0.05, 0.02, red, c + sd * 0.08, 0.26, zf); }
    sideBox(g, sd * (hw(0.3) - 0.02), sd * (hw(0.3) + 0.01), 0.22, 0.42, -0.1, 1.2, carbon);                              // langer Seitenkanal
    sideBox(g, sd * (hw(-0.8) - 0.04), sd * (hw(-0.8) + 0.004), 0.24, 0.6, 0.5, 1.02, carbon);                            // tiefer Einlass vor dem Hinterrad
    for (let k = 0; k < 4; k++) meshIn(g, new THREE.BoxGeometry(0.05, 0.03, 0.5), paint, sd * (hw(-0.8) - 0.005), 0.42, 0.6 + k * 0.12, 0.75);   // schraege Lamellen
    sideBox(g, sd * (hw(0) - 0.01), sd * (hw(0) + 0.006), 0.2, 0.218, -1.0, 1.05, copper);                               // Kupferlinie am Schweller
    // Y-Rueckleuchten und offene Kanaele am Heck
    const r1 = boxAt(g, 0.5, 0.035, 0.03, red, sd * 0.6, 0.66, 2.43); r1.rotation.z = -sd * 0.18; const r2 = boxAt(g, 0.26, 0.035, 0.03, red, sd * 0.86, 0.54, 2.43); r2.rotation.z = sd * 0.9;
    boxIn(g, Math.min(sd * 0.25, sd * 0.75), Math.max(sd * 0.25, sd * 0.75), 0.36, 0.6, 2.2, 2.44, carbon);               // Kanal (dunkel)
    for (let k = 0; k < 4; k++) boxAt(g, 0.025, 0.2, 0.5, carbon, sd * (0.18 + k * 0.2), 0.22, 2.2);                      // Diffusor-Rippen
    sideBox(g, sd * (hw(0.5) - 0.1), sd * (hw(0.5) + 0.05), 0.72, 0.75, -0.56, -0.44, carbon); }                          // Spiegel (Kamera)
  // Glaskanzel weit vorne, Dach-Grat, Heckfluegel, Frontsplitter
  // Glaskanzel: lang und tropfenfoermig, vorne flach bis fast an die Nase (Foto), Unterkante folgt dem Rumpf
  const gh = [[1.75, 0.55, 0.06], [1.5, 0.62, 0.2], [1.2, 0.72, 0.38], [0.9, 0.84, 0.54], [0.5, 0.98, 0.66], [0.1, 1.05, 0.64], [-0.35, 1.03, 0.6], [-0.8, 0.95, 0.52], [-1.3, 0.87, 0.42], [-1.75, 0.85, 0.28]];
  loftIn(g, gh.map(([f, yt, hb]) => { const b = Math.min(0.62, yT(f) - 0.02); return [f, [[0, b], [hb, b], [hb * 0.62, Math.max(b + 0.03, yt - 0.03)], [0, Math.max(b + 0.04, yt)]]]; }), glass);   // vorne schmal und spitz (Tropfen)
  loftIn(g, [[0.6, 1.0], [0.1, 1.07], [-0.4, 1.05], [-1.2, 0.89], [-2.1, 0.87]].map(([f, yt]) => [f, [[0, yt - 0.05], [0.06, yt - 0.05], [0.04, yt], [0, yt + 0.008]]]), carbon);   // Mittelgrat (dezent)
  // Heck: flaches, langes Blatt ueber dem offenen Heck (statt hohem Fluegel), darunter eine rote Leuchtlinie quer
  boxIn(g, -0.92, 0.92, 0.84, 0.875, 1.85, 2.62, paint); boxIn(g, -0.86, 0.86, 0.805, 0.83, 2.57, 2.6, red);
  boxIn(g, -1.06, 1.06, 0.1, 0.14, -2.62, -2.2, carbon); boxIn(g, -0.28, 0.28, 0.18, 0.3, -2.5, -2.4, carbon);           // breiter Frontsplitter ueber die ganze Breite (Frontfoto), Lufteinlass
  mergeStatic(g);
  const wheels = [[-0.86, -1.45, true, 0.36, 0.3], [0.86, -1.45, true, 0.36, 0.3], [-0.9, 1.45, false, 0.38, 0.36], [0.9, 1.45, false, 0.38, 0.36]].map(([x, z, f, r, w]) => addWheel(g, x, z, r, w, f, tireM, rimM, 0, 28));
  // Felgen wie auf den Fotos: leuchtender orange-roter Ring aus vielen radialen Lamellen (Nicolas 2026-11-12: "die Reifen sollen leuchten ... beim Fahren"),
  // darueber fuenf schwarze, leicht verdrehte Speichen und eine schwarze Nabe. Das Leuchten (wheelGlow.emissiveIntensity) folgt dem Tempo: im Stand
  // schwach glimmend, ab ca. 70 km/h voll (fahren.js carPose bzw. werkstatt.js folgeKamera).
  const spokeM = M(0x101113, { metalness: 0.5, roughness: 0.4 });
  const ringTex = canvasTex(256, 256, (c, w, h) => { const cx = w / 2, cy = h / 2; c.fillStyle = "#000"; c.fillRect(0, 0, w, h);
    const gr = c.createRadialGradient(cx, cy, w * 0.18, cx, cy, w * 0.5); gr.addColorStop(0, "#ff2a10"); gr.addColorStop(0.6, "#ff6a1a"); gr.addColorStop(1, "#ffb060"); c.fillStyle = gr;
    c.beginPath(); c.arc(cx, cy, w * 0.5, 0, Math.PI * 2); c.arc(cx, cy, w * 0.2, 0, Math.PI * 2, true); c.fill();
    c.strokeStyle = "#1a0600"; c.lineWidth = 2.2; for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2; c.beginPath(); c.moveTo(cx + Math.cos(a) * w * 0.2, cy + Math.sin(a) * w * 0.2); c.lineTo(cx + Math.cos(a) * w * 0.5, cy + Math.sin(a) * w * 0.5); c.stroke(); } });
  const wheelGlow = new THREE.MeshStandardMaterial({ map: ringTex, emissiveMap: ringTex, color: 0x6a2c12, emissive: 0xffffff, emissiveIntensity: 0.04, roughness: 0.5, metalness: 0.2 });
  for (const w of wheels) { const tw = w.front ? 0.3 : 0.36, sx = Math.sign(w.piv.position.x), r = w.r, F = new THREE.Group(); F.position.x = sx * (tw / 2 + 0.012); w.spin.add(F);
    F.add(new THREE.Mesh(new THREE.CircleGeometry(r * 0.8, 40).rotateY(sx * Math.PI / 2), wheelGlow));                    // leuchtender Lamellen-Ring
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, sp = new THREE.Mesh(new THREE.BoxGeometry(0.02, r * 0.66, r * 0.12), spokeM); sp.position.set(sx * 0.006, Math.cos(a) * r * 0.33, Math.sin(a) * r * 0.33); sp.rotation.x = a + 0.12; F.add(sp); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.16, r * 0.16, 0.03, 16).rotateZ(Math.PI / 2), spokeM); hub.position.x = sx * 0.01; F.add(hub); radBuendeln(w.spin); }
  // Radhaeuser (Regel): dunkle Wand hinter jedem Rad
  const wellM = M(0x0c0d0f, { roughness: 0.9 }); boxIn(g, -0.68, 0.68, 0.15, 2 * 0.38 - 0.01, 1.45 - 0.38 - 0.14, 1.45 + 0.38 + 0.14, wellM);   // Oberkante unter der Haube (0,77 m; ragte 5 cm heraus)
  for (const sd of [-1, 1]) boxIn(g, Math.min(sd * 0.56, sd * 0.68), Math.max(sd * 0.56, sd * 0.68), 0.15, 0.56, -1.45 - 0.5, -1.45 + 0.5, wellM);   // vorne nur schmale Wand innen neben dem Rad (vorher ragte ein Kasten ueber die flache Nase)
  return { g, wheels, wheelGlow };
}
const SPEC_TERZO = { name: "Lamborghini Terzo Millennio", wheels: [[-0.86, -1.45], [0.86, -1.45], [-0.9, 1.45], [0.9, 1.45]], wb: 2.9, track: 1.76, pts: [-1.7, 0, 1.7], R: 1.02, circR: 0.97, enter: 3.8,
  maxN: 40, maxF: 66.7, acc: 15, steer: 0.68, jump: false, grade: 35, camD: 8.2, camH: 0.95, seat: [-0.36, 0.8, 0.1], bodyH: 1.06, bike: false,
  exits: [[-1.9, -0.2], [1.9, -0.2], [-1.9, 1.3], [1.9, 1.3], [0, -3.9], [0, 3.9]],
  msg: "Lamborghini Terzo Millennio: W/S Gas/Bremse, A/D lenken, V Kamera, R zurücksetzen, L Autoaufzug, Shift aussteigen" };

// ===================== Dienstfahrzeuge (Nicolas 2026-11-17: "ich will ausserdem Geldtransporter, Polizei-Van und Polizei-Motorrad"; eigene Entwuerfe, ohne Marken) =====================
// Front nach -z, Ursprung = Mitte zwischen den Achsen, Boden y 0 (wie die anderen Modelle). Blaulicht/Warnlicht ueber beacon (blinkt beim Fahren, fahren.js).
// Geldtransporter "Gotham Secure" (ueberarbeitet 2026-11-19, Nicolas: "Geldtransporter auch ueberarbeiten"): gepanzerter Kastenwagen, dunkles Stahlblau mit goldenem Band.
// Haube und Kabine als Loft mit Radausschnitt, gepanzerter Kasten als Loft mit gefasten Kanten und Radausschnitt ueber der Zwillingsachse (vorher steckten die Raeder in Kaesten);
// schraege Panzerglas-Scheibe mit dickem Rahmen und Wischern, vergitterte Kabinenfenster, Tuerfugen, Griffe, Trittstufen, Spiegel am Arm, Grill mit Rahmen, Scheinwerfer im Gehaeuse,
// Rammschutz mit Blitzern (polKit), Kotfluegelverbreiterungen, Tank; Kasten mit schwerer Seitentuer (drei Scharniere, Schloss), runden Schiessscharten, Nietreihen,
// Hecktueren mit Scharnieren, Verriegelungsstange, kleinem Gitterfenster, Trittstossstange, Kennzeichen, Anhaengerkupplung; Dach mit Luke, Kameras, Antennen, oranger Warnbalken.
function buildGeldtransporter() {
  const g = new THREE.Group(), zF = -3.3, zR = 3.5, HW = 1.22;
  const paint = M(0x22324a, { metalness: 0.55, roughness: 0.3, flatShading: true }), steel = M(0x3a4048, { metalness: 0.75, roughness: 0.35 }), black = M(0x111214, { roughness: 0.7 }), gold = M(0xd4a640, { metalness: 0.9, roughness: 0.3 });
  const glass = Glas(0x0b1016, { metalness: 0.7, roughness: 0.06 }), chrome = M(0xc8ccd0, { metalness: 0.9, roughness: 0.22 }), tireM = M(0x121212, { roughness: 0.92 }), rimM = M(0x3a3e44, { metalness: 0.7, roughness: 0.35 }), gummi = M(0x161616, { roughness: 0.95 });
  const K = polKit(g, { black, chrome, paint });
  // Haube und Kabine
  const ybV = polArch([[2.0, 0.46]], 0.45, 0.12), ytV = tabF([[3.3, 1.08], [3.22, 1.38], [3.1, 1.5], [2.05, 1.58], [2.0, 1.62], [1.55, 2.45], [1.45, 2.55], [0.4, 2.6]]), hwV = tabF([[3.3, 1.0], [3.2, 1.1], [3.0, 1.14], [0.4, 1.14]]);
  const FS = []; for (let f = 3.3; f > 0.4; f -= 0.05) FS.push(+f.toFixed(3)); FS.push(0.4);
  loftIn(g, FS.map(f => { const b = ybV(f), t = ytV(f), w = hwV(f), s = Math.min(1.62, t - 0.05); return [f, [[0, b], [w - 0.06, b], [w, b + 0.06], [w, s], [w - (t > 1.7 ? 0.1 : 0.05), t], [0, t]]]; }), paint);
  // gepanzerter Kasten
  const ybK = polArch([[-1.9, 0.46]], 0.45, 0.12), BS = []; for (let f = 0.42; f > -3.5; f -= 0.05) BS.push(+f.toFixed(3)); BS.push(-3.5);
  loftIn(g, BS.map(f => { const b = ybK(f), e = f > 0.35 || f < -3.43 ? 0.03 : 0; return [f, [[0, b], [HW - 0.06 - e, b], [HW - e, b + 0.08], [HW - e, 2.8 - e], [HW - 0.1 - e, 2.95 - e], [0, 2.95 - e]]]; }), paint);
  boxIn(g, -HW - 0.03, HW + 0.03, 2.93, 2.99, -0.42, zR + 0.02, steel);                                                                                  // Dachkante
  // Frontscheibe (Panzerglas, dicker Rahmen), Wischer
  { const sl = Math.atan2(0.83, 0.45), ws = boxAt(g, 1.86, 0.92, 0.04, glass, 0, 2.04, -1.79); ws.rotation.x = Math.PI / 2 - sl;
    for (const sd of [-1, 1]) { const p = boxAt(g, 0.12, 0.98, 0.07, steel, sd * 0.99, 2.04, -1.8); p.rotation.x = Math.PI / 2 - sl; const w = boxAt(g, 0.6, 0.025, 0.025, black, sd * 0.4, 1.66, -2.03); w.rotation.z = sd * 0.25; }
    const o = boxAt(g, 2.0, 0.08, 0.08, steel, 0, 2.47, -1.56); }
  // Grill mit Rahmen, Scheinwerfer, Stossfaenger, Rammschutz, Kennzeichen
  boxIn(g, -0.62, 0.62, 0.7, 1.32, zF - 0.02, zF + 0.02, black); for (let y = 0.76; y < 1.28; y += 0.08) boxIn(g, -0.58, 0.58, y, y + 0.04, zF - 0.035, zF, steel); boxIn(g, -0.65, 0.65, 1.3, 1.34, zF - 0.04, zF + 0.01, chrome); boxIn(g, -0.65, 0.65, 0.68, 0.72, zF - 0.04, zF + 0.01, chrome);
  for (const sd of [-1, 1]) K.lampe(sd * 0.83, 1.12, zF + 0.025, 0.24, 0.15);
  boxIn(g, -1.14, 1.14, 0.42, 0.68, zF - 0.14, zF + 0.1, black); K.rammschutz(zF - 0.12, 0.42, 1.32, 1.7); boxAt(g, 0.5, 0.12, 0.02, M(0xeeeeea, { roughness: 0.5 }), 0, 0.82, zF - 0.37);
  // Kabine seitlich: Fenster mit Gitter, Tuerfugen, Griff, Trittstufen, Spiegel, Tank, Verbreiterungen
  for (const sd of [-1, 1]) { const X = sd * 1.14;
    sideBox(g, X - sd * 0.1, X + sd * 0.005, 1.72, 2.3, -1.45, -0.6, glass); for (let z = -1.4; z < -0.62; z += 0.11) sideBox(g, X, X + sd * 0.03, 1.72, 2.3, z, z + 0.025, steel); sideBox(g, X, X + sd * 0.035, 1.68, 1.72, -1.5, -0.55, steel); sideBox(g, X, X + sd * 0.035, 2.3, 2.34, -1.5, -0.55, steel);
    for (const z of [-1.55, -0.45]) sideBox(g, X, X + sd * 0.015, 0.8, 2.45, z - 0.012, z + 0.012, black); boxAt(g, 0.04, 0.05, 0.18, chrome, X + sd * 0.02, 1.5, -0.62);
    for (const y of [0.45, 0.75]) sideBox(g, X - sd * 0.25, X + sd * 0.1, y - 0.02, y + 0.02, -1.45, -0.6, steel);
    K.spiegel(sd, X - sd * 0.07, 2.15, -1.6); K.flare(sd, sd * 1.06, -2.0, 0.46);
    for (const sd2 of [1]) sideBox(g, sd * 0.85, sd * 1.12, 0.12, 0.5, -1.45 - 0.02, -1.45, gummi); }
  boxIn(g, -1.16, -0.7, 0.2, 0.5, -0.3, 0.4, steel); for (const z of [-0.14, 0.24]) boxIn(g, -1.18, -0.69, 0.185, 0.5, z - 0.02, z + 0.02, black);   // Tank unter dem Kasten (steckte unsichtbar darin)
  // Kasten: goldenes Band, Schrift, Seitentuer rechts (schwer), Schiessscharten, Nietreihen, Verbreiterungen
  for (const sd of [-1, 1]) { const X = sd * HW;
    sideBox(g, X, X + sd * 0.015, 1.6, 1.74, -0.35, zR - 0.05, gold); sideBox(g, sd * 1.14, sd * 1.162, 1.6, 1.74, -1.5, -0.42, gold);
    fireSign(g, fireLabel("GOTHAM SECURE · Geldtransport", 72), 3.2, 0.36, X + sd * (sd > 0 ? 0.036 : 0.015), 2.25, 1.75, sd);   // rechts vor der Seitentuer (lag in deren Ebene)
    for (const z of [0.25, 2.9]) { milCylG(g, 0.09, 0.1, 0.06, steel, X + sd * 0.03, 1.32, z); milCylG(g, 0.035, 0.035, 0.07, black, X + sd * 0.05, 1.32, z); }
    for (const y of [0.78, 2.72]) for (let z = -0.3; z < zR - 0.1; z += 0.32) milCylG(g, 0.018, 0.018, 0.02, steel, X + sd * 0.012, y, z);
    K.flare(sd, sd * 1.12, 1.9, 0.46); sideBox(g, sd * 0.85, sd * 1.2, 0.12, 0.5, 2.55, 2.57, gummi); }
  { const X = HW; sideBox(g, X, X + 0.02, 0.85, 2.7, 0.55, 1.45, steel); for (const z of [0.52, 1.48]) sideBox(g, X, X + 0.025, 0.85, 2.7, z - 0.012, z + 0.012, black);
    for (const y of [1.0, 1.75, 2.5]) boxAt(g, 0.06, 0.16, 0.1, steel, X + 0.05, y, 0.55); boxAt(g, 0.05, 0.12, 0.1, chrome, X + 0.04, 1.55, 1.38); milCylG(g, 0.03, 0.03, 0.04, gold, X + 0.06, 1.42, 1.38); }   // Seitentuer
  // Heck: Doppeltuer, Scharniere, Verriegelungsstange, Gitterfenster, Leuchten, Trittstossstange, Kennzeichen, Kupplung, Schrift
  boxIn(g, -0.015, 0.015, 0.8, 2.85, zR - 0.01, zR + 0.03, black);
  for (const sd of [-1, 1]) { for (const y of [1.0, 1.85, 2.6]) boxAt(g, 0.14, 0.14, 0.08, steel, sd * 1.12, y, zR + 0.03);
    boxIn(g, sd * (HW - 0.15) - 0.1, sd * (HW - 0.15) + 0.1, 0.9, 1.5, zR - 0.01, zR + 0.04, black); boxIn(g, sd * (HW - 0.15) - 0.08, sd * (HW - 0.15) + 0.08, 1.15, 1.45, zR + 0.04, zR + 0.05, mat.glowRed); boxIn(g, sd * (HW - 0.15) - 0.08, sd * (HW - 0.15) + 0.08, 0.95, 1.12, zR + 0.04, zR + 0.05, M(0xffa020, { emissive: 0x804000 })); }
  meshIn(g, new THREE.CylinderGeometry(0.03, 0.03, 1.4, 8).rotateZ(Math.PI / 2), steel, 0, 1.6, zR + 0.07); for (const x of [-0.55, 0.55]) boxAt(g, 0.08, 0.12, 0.08, steel, x, 1.6, zR + 0.05); boxAt(g, 0.12, 0.2, 0.08, gold, 0, 1.6, zR + 0.07);
  boxIn(g, -0.25, 0.25, 2.1, 2.45, zR - 0.01, zR + 0.02, glass); for (let x = -0.22; x < 0.24; x += 0.09) boxIn(g, x, x + 0.02, 2.1, 2.45, zR + 0.02, zR + 0.04, steel);
  boxIn(g, -HW, HW, 0.45, 0.68, zR - 0.05, zR + 0.22, black); for (let x = -1.05; x < 1.08; x += 0.14) boxIn(g, x - 0.04, x + 0.04, 0.68, 0.685, zR + 0.02, zR + 0.21, steel);
  boxAt(g, 0.5, 0.12, 0.02, M(0xeeeeea, { roughness: 0.5 }), 0, 0.78, zR + 0.03); boxAt(g, 0.12, 0.08, 0.3, steel, 0, 0.5, zR + 0.32); meshIn(g, new THREE.SphereGeometry(0.045, 10, 8), chrome, 0, 0.58, zR + 0.45);
  { const t = meshIn(g, new THREE.PlaneGeometry(1.8, 0.3), fireLabel("GOTHAM SECURE", 90), 0, 2.72, zR + 0.035); }
  // Dach: Luke, Kameras, Antennen, Warnbalken
  milCylG(g, 0.32, 0.34, 0.06, steel, 0, 3.0, 1.8, "y"); boxAt(g, 0.12, 0.05, 0.08, chrome, 0.26, 3.05, 1.8);
  for (const [x, z] of [[-1.0, -0.3], [1.0, -0.3], [-1.0, 3.35], [1.0, 3.35]]) { meshIn(g, new THREE.SphereGeometry(0.07, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), black, x, 2.99, z); }
  for (const [x, z, h] of [[0.7, 2.8, 0.7], [-0.7, 0.2, 0.45]]) meshIn(g, new THREE.CylinderGeometry(0.005, 0.009, h, 4), black, x, 2.99 + h / 2, z);
  const warn = lightBar(g, 2.55, -1.1, 1.5, 0xff9a10, 0xff9a10);
  boxIn(g, -0.82, 0.82, 0.45, 1.02, -2.0 - 0.56, -2.0 + 0.56, M(0x0c0d0f, { roughness: 0.9 })); boxIn(g, -0.68, 0.68, 0.45, 1.02, 1.9 - 0.56, 1.9 + 0.56, M(0x0c0d0f, { roughness: 0.9 }));   // geschlossene Radhaeuser
  mergeStatic(g);
  const wheels = [];
  for (const sd of [-1, 1]) wheels.push(addWheel(g, sd * 0.98, -2.0, 0.46, 0.3, true, tireM, rimM, 0, 24));
  for (const sd of [-1, 1]) for (const x of [0.82, 1.1]) wheels.push(addWheel(g, sd * x, 1.9, 0.46, 0.26, false, tireM, rimM, 0, 24));
  for (const w of wheels) sedanCap(w, 0.27, 0x3a3e44, 0x9aa0a6, 8);
  return { g, wheels, beacon: warn };
}
// Zylinder als Helfer fuer den Geldtransporter (Achse x, oder y)
const milCylG = (g, r0, r1, len, m, x, y, z, ax = "x") => { const geo = new THREE.CylinderGeometry(r0, r1, len, 12); if (ax === "x") geo.rotateZ(Math.PI / 2); return meshIn(g, geo, m, x, y, z); };
const SPEC_GELDTRANSPORTER = { name: "Gotham Secure (Geldtransporter)", wheels: [[-0.98, -2.0], [0.98, -2.0], [-0.98, 1.9], [0.98, 1.9]], wb: 3.9, track: 1.96, pts: [-2.6, -0.8, 1.0, 2.8], R: 1.2, circR: 1.15, enter: 4.5,
  maxN: 24, maxF: 30.6, acc: 6.5, steer: 0.58, jump: false, grade: 32, camD: 12, camH: 2.1, seat: [-0.55, 2.0, -1.0], bodyH: 3.0, bike: false, brake: 22, mass: 30,
  exits: [[-2.1, -1.0], [2.1, -1.0], [-2.1, 1.0], [2.1, 1.0], [0, -4.6], [0, 4.8]],
  msg: "Gotham Secure (Geldtransporter): W/S Gas/Bremse, A/D lenken, V Kamera, R zurücksetzen, Shift aussteigen (Warnlicht blinkt beim Fahren)" };
// Gemeinsam fuer Polizei-Van und -Pickup (2026-11-19, Nicolas: "bei den Polizeifahrzeugen auch" – detaillierter wie der Panzer): Karosserie als Loft mit ausgeschnittenen
// Radlaeufen, Kotfluegelverbreiterungen, Scheinwerfer im Gehaeuse, Rammschutz aus Rohren, Spiegel am Arm, Tuerfugen und Griffe
const polArch = (W, base, luft = 0.12) => f => { let y = base; for (const [c, r] of W) { const d = Math.abs(f - c), R = r + luft; if (d < R) y = Math.max(y, r + Math.sqrt(R * R - d * d)); } return y; };
function polKit(g, o) { const { black, chrome, paint } = o;
  // Rammschutz: zwei senkrechte Rohre, zwei Querrohre, Gummiauflagen, Push-Platte
  const rammschutz = (zF, y0, y1, w) => { for (const sd of [-1, 1]) { meshIn(g, new THREE.CylinderGeometry(0.045, 0.045, y1 - y0, 10), black, sd * w * 0.45, (y0 + y1) / 2, zF - 0.22); meshIn(g, new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8).rotateX(Math.PI / 2), black, sd * w * 0.45, y0 + 0.12, zF - 0.11);
      boxAt(g, 0.1, (y1 - y0) * 0.7, 0.04, M(0x1a1a1a, { roughness: 0.95 }), sd * w * 0.45, (y0 + y1) / 2, zF - 0.27); }
    for (const y of [y0 + 0.12, y1 - 0.08]) meshIn(g, new THREE.CylinderGeometry(0.035, 0.035, w * 0.9, 10).rotateZ(Math.PI / 2), black, 0, y, zF - 0.22);
    boxAt(g, w * 0.55, 0.18, 0.04, black, 0, y0 + 0.24, zF - 0.24); for (const sd of [-1, 1]) { boxAt(g, 0.12, 0.08, 0.04, M(0x5a0a0a, { emissive: 0xff2020, emissiveIntensity: 0.4 }), sd * w * 0.17, y1 - 0.08, zF - 0.27); } };
  // Scheinwerfer im dunklen Gehaeuse mit Tagfahrlicht-Streifen und Blinker
  const lampe = (x, y, z, w, h, dir = -1) => { boxAt(g, w + 0.06, h + 0.06, 0.08, black, x, y, z); boxAt(g, w, h, 0.02, mat.glow, x, y, z + dir * 0.045); boxAt(g, w, 0.025, 0.02, M(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }), x, y + h / 2 + 0.02, z + dir * 0.046);
    boxAt(g, 0.07, h * 0.8, 0.02, M(0xffa020, { emissive: 0x804000 }), x + Math.sign(x) * (w / 2 + 0.05), y, z + dir * 0.045); };
  // Spiegel am Arm mit Spiegelglas
  const spiegel = (sd, x, y, z) => { meshIn(g, new THREE.CylinderGeometry(0.015, 0.015, 0.22, 6).rotateZ(Math.PI / 2), black, x + sd * 0.11, y - 0.12, z); boxAt(g, 0.06, 0.3, 0.16, black, x + sd * 0.24, y, z); boxAt(g, 0.02, 0.26, 0.13, M(0x9ab0c0, { metalness: 0.9, roughness: 0.05 }), x + sd * 0.24, y, z + 0.085); };
  // Radlauf-Verbreiterung als Bogen (Torus-Ausschnitt), schwarz
  const flare = (sd, x, z, r) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r + 0.13, 0.06, 6, 18, Math.PI), black); t.scale.set(1, 1, 1.6); t.rotation.y = Math.PI / 2; t.position.set(x, r, z); g.add(t); };
  return { rammschutz, lampe, spiegel, flare }; }

// Polizei-Van "GCPD" (Gefangenentransport): hoher Kastenwagen mit kurzer Haube, Marineblau mit weissem Band und POLICE · GCPD. Karosserie als Loft (abgerundete Kanten,
// Radlaeufe ausgeschnitten), schraege Frontscheibe mit Rahmen und Wischern, Fahrer- und Beifahrertuer mit Fugen und Griffen, Schiebetuer mit Schiene und Trittstufe,
// vergitterte Fenster im Laderaum, Hecktueren mit Scharnieren, Gitterfenstern und Griff, Trittstossstange, Dachreling mit Lichtbalken, Arbeitsscheinwerfer, Suchscheinwerfer,
// Antennen, Rammschutz mit Blitzern, Kotfluegelverbreiterungen, Spritzlappen, Kennzeichen, Auspuff.
function buildPolizeiVan() {
  const g = new THREE.Group(), zF = -2.95, zR = 2.95;
  const paint = M(0x141c2e, { metalness: 0.45, roughness: 0.32, flatShading: true }), white = M(0xeef0f2, { roughness: 0.4 }), black = M(0x0c0d0e, { roughness: 0.7 }), chrome = M(0xc8ccd0, { metalness: 0.9, roughness: 0.22 });
  const glass = Glas(0x0a0e14, { metalness: 0.65, roughness: 0.08 }), tireM = M(0x111111, { roughness: 0.92 }), rimM = M(0x2a2c30, { metalness: 0.6, roughness: 0.4 }), stahl = M(0x6a6f74, { metalness: 0.6, roughness: 0.4 });
  const K = polKit(g, { black, chrome, paint }), yb = polArch([[1.9, 0.38], [-1.9, 0.38]], 0.4);
  const yt = tabF([[2.95, 1.08], [2.9, 1.16], [2.75, 1.2], [2.1, 1.26], [2.05, 1.3], [1.5, 2.5], [1.35, 2.58], [-2.85, 2.6], [-2.95, 2.55]]), hw = tabF([[2.95, 0.9], [2.85, 1.0], [2.6, 1.03], [-2.95, 1.03]]);
  const FS = []; for (let f = 2.95; f > -2.95; f -= 0.05) FS.push(+f.toFixed(3)); FS.push(-2.95);
  loftIn(g, FS.map(f => { const b = yb(f), t = yt(f), w = hw(f); return [f, [[0, b], [w - 0.06, b], [w, b + 0.06], [w, t - 0.1], [w - 0.08, t], [0, t]]]; }), paint);
  // Frontscheibe mit Rahmen, Wischer; Grill mit Rahmen und GCPD-Schild
  { const sl = Math.atan2(1.2, 0.55); const ws = boxAt(g, 1.8, 1.25, 0.03, glass, 0, 1.92, -1.78); ws.rotation.x = Math.PI / 2 - sl;
    for (const sd of [-1, 1]) { const p = boxAt(g, 0.08, 1.32, 0.06, paint, sd * 0.94, 1.92, -1.79); p.rotation.x = Math.PI / 2 - sl; const w = boxAt(g, 0.55, 0.025, 0.025, black, sd * 0.35, 1.35, -2.06); w.rotation.z = sd * 0.25; } }
  boxIn(g, -0.62, 0.62, 0.6, 1.0, zF - 0.02, zF + 0.02, black); for (let x = -0.54; x <= 0.55; x += 0.09) boxIn(g, x - 0.015, x + 0.015, 0.64, 0.96, zF - 0.035, zF, chrome); boxIn(g, -0.64, 0.64, 0.98, 1.02, zF - 0.04, zF + 0.01, chrome); boxIn(g, -0.64, 0.64, 0.58, 0.62, zF - 0.04, zF + 0.01, chrome);
  for (const sd of [-1, 1]) K.lampe(sd * 0.8, 0.95, zF + 0.02, 0.24, 0.13);
  boxIn(g, -1.06, 1.06, 0.32, 0.56, zF - 0.12, zF + 0.1, black); for (const sd of [-1, 1]) boxAt(g, 0.16, 0.08, 0.04, mat.glow, sd * 0.75, 0.44, zF - 0.13);   // Stossfaenger mit Nebelscheinwerfern
  K.rammschutz(zF - 0.12, 0.35, 1.15, 1.6);
  boxAt(g, 0.5, 0.12, 0.02, white, 0, 0.44, zF - 0.135);                                                                                              // Kennzeichen vorne
  for (const sd of [-1, 1]) { const X = sd * 1.03;
    sideBox(g, X, X + sd * 0.012, 1.55, 2.3, -1.45, -0.7, glass);                                                                                  // Fahrer-/Beifahrerfenster
    for (const z of [-1.5, -0.62]) sideBox(g, X, X + sd * 0.01, 0.55, 2.4, z - 0.012, z + 0.012, black);                                          // Tuerfugen vorne
    boxAt(g, 0.04, 0.04, 0.18, chrome, X + sd * 0.02, 1.45, -0.78);                                                                               // Tuergriff
    sideBox(g, X, X + sd * 0.012, 0.95, 1.3, -2.85, 2.85, white); fireSign(g, fireLabel("POLICE · GCPD", 96), 2.6, 0.42, X + sd * 0.016, 1.72, 0.85, sd);   // weisses Band, Schrift
    for (const z of [-0.5, 1.05]) sideBox(g, X, X + sd * 0.01, 0.55, 2.4, z - 0.012, z + 0.012, black); sideBox(g, X, X + sd * 0.04, 2.38, 2.42, -0.5, 2.5, stahl); boxAt(g, 0.04, 0.04, 0.2, chrome, X + sd * 0.02, 1.45, -0.35);   // Schiebetuer, Schiene, Griff
    sideBox(g, X, X + sd * 0.012, 1.75, 2.25, 1.35, 2.5, glass); for (let z = 1.45; z < 2.45; z += 0.12) sideBox(g, X + sd * 0.012, X + sd * 0.03, 1.75, 2.25, z - 0.015, z + 0.015, stahl);   // Gitterfenster Laderaum
    sideBox(g, X - sd * 0.1, X + sd * 0.12, 0.38, 0.42, -0.45, 0.95, stahl);                                                                       // Trittstufe
    K.spiegel(sd, X, 2.0, -1.55); K.flare(sd, sd * 1.0, -1.9, 0.38); K.flare(sd, sd * 1.0, 1.9, 0.38);
    for (const z of [-1.4, 2.42]) sideBox(g, sd * 0.85, sd * 1.06, 0.12, 0.5, z, z + 0.02, M(0x161616, { roughness: 0.95 }));                    // Spritzlappen
    boxAt(g, 0.02, 0.06, 0.1, M(0xffa020, { emissive: 0x804000 }), X + sd * 0.01, 1.05, -2.3); }                                                   // Seitenblinker
  // Heck: zwei Tueren mit Scharnieren, Gitterfenstern, Griff, Leuchten, Trittstossstange, Kennzeichen, Auspuff
  boxIn(g, -0.012, 0.012, 0.5, 2.48, zR - 0.01, zR + 0.02, black);
  for (const sd of [-1, 1]) { for (const y of [0.85, 1.6, 2.25]) meshIn(g, new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8), stahl, sd * 1.0, y, zR + 0.02);
    sideBox(g, sd * 0.15, sd * 0.8, 1.75, 2.3, zR - 0.01, zR + 0.015, glass); for (let x = 0.24; x < 0.8; x += 0.11) boxIn(g, sd * x - 0.015, sd * x + 0.015, 1.75, 2.3, zR + 0.015, zR + 0.03, stahl);
    boxIn(g, sd * 0.86 - 0.09, sd * 0.86 + 0.09, 0.85, 1.55, zR, zR + 0.03, black); boxIn(g, sd * 0.86 - 0.07, sd * 0.86 + 0.07, 1.15, 1.5, zR + 0.03, zR + 0.04, mat.glowRed); boxIn(g, sd * 0.86 - 0.07, sd * 0.86 + 0.07, 0.95, 1.12, zR + 0.03, zR + 0.04, M(0xffa020, { emissive: 0x804000 })); }
  boxAt(g, 0.16, 0.05, 0.05, chrome, 0.22, 1.35, zR + 0.02); boxIn(g, -1.04, 1.04, 0.3, 0.52, zR - 0.05, zR + 0.22, black); for (let x = -0.9; x < 0.95; x += 0.12) boxIn(g, x - 0.04, x + 0.04, 0.52, 0.525, zR + 0.02, zR + 0.21, stahl);
  boxAt(g, 0.5, 0.12, 0.02, white, 0, 0.62, zR + 0.03); meshIn(g, new THREE.CylinderGeometry(0.035, 0.035, 0.25, 8).rotateX(Math.PI / 2), stahl, -0.6, 0.3, zR + 0.05);
  { const t = meshIn(g, new THREE.PlaneGeometry(1.2, 0.28), fireLabel("POLICE", 110), 0, 2.45, zR + 0.04); }
  // Dach: Reling, Lichtbalken, Arbeitsscheinwerfer, Antennen, Lueftung, Suchscheinwerfer
  for (const sd of [-1, 1]) { meshIn(g, new THREE.CylinderGeometry(0.02, 0.02, 3.6, 6).rotateX(Math.PI / 2), black, sd * 0.85, 2.7, 0.8); for (const z of [-0.9, 0.8, 2.5]) meshIn(g, new THREE.CylinderGeometry(0.02, 0.02, 0.1, 6), black, sd * 0.85, 2.64, z);
    boxAt(g, 0.22, 0.12, 0.1, black, sd * 0.6, 2.67, 2.75); boxAt(g, 0.18, 0.08, 0.02, mat.glow, sd * 0.6, 2.67, 2.81); }
  boxAt(g, 0.55, 0.12, 0.5, M(0x1a1c20, { roughness: 0.7 }), 0, 2.66, 1.0); for (let k = 0; k < 5; k++) boxAt(g, 0.5, 0.02, 0.02, chrome, 0, 2.73, 0.8 + k * 0.1);
  for (const [x, z, h] of [[0.55, 0.0, 0.8], [-0.55, 1.6, 0.5]]) meshIn(g, new THREE.CylinderGeometry(0.006, 0.01, h, 4), black, x, 2.6 + h / 2, z);
  meshIn(g, new THREE.CylinderGeometry(0.07, 0.08, 0.13, 12).rotateX(Math.PI / 2), chrome, -1.05, 2.15, -1.5); meshIn(g, new THREE.CircleGeometry(0.06, 12), mat.glow, -1.05, 2.15, -1.57, Math.PI);
  const bar = lightBar(g, 2.6, -1.0, 1.6, 0xff2020, 0x2a5cff);
  for (const z of [-1.9, 1.9]) boxIn(g, -0.74, 0.74, 0.4, 0.86, z - 0.48, z + 0.48, M(0x0c0d0f, { roughness: 0.9 }));   // geschlossene Radhaeuser
  mergeStatic(g);
  const wheels = [[-0.88, -1.9, true], [0.88, -1.9, true], [-0.88, 1.9, false], [0.88, 1.9, false]].map(([x, z, f]) => addWheel(g, x, z, 0.38, 0.26, f, tireM, rimM, 0, 24));
  for (const w of wheels) sedanCap(w, 0.26, 0x2a2c30, 0xc8ccd0, 6);
  return { g, wheels, beacon: bar };
}
const SPEC_POLIZEIVAN = { name: "Gotham Police Van", wheels: [[-0.88, -1.9], [0.88, -1.9], [-0.88, 1.9], [0.88, 1.9]], wb: 3.8, track: 1.76, pts: [-2.3, -0.8, 0.8, 2.3], R: 1.05, circR: 1.0, enter: 4.2,
  maxN: 30, maxF: 36.1, acc: 9, steer: 0.62, jump: false, grade: 34, camD: 10, camH: 1.8, seat: [-0.45, 1.75, -1.45], bodyH: 2.7, bike: false, mass: 12,
  exits: [[-1.9, -1.4], [1.9, -1.4], [-1.9, 1.2], [1.9, 1.2], [0, -4.0], [0, 4.0]],
  msg: "Gotham Police Van: W/S Gas/Bremse, A/D lenken, V Kamera, R zurücksetzen, Shift aussteigen (Blaulicht blinkt beim Fahren)" };
// Polizei-Motorrad (ueberarbeitet 2026-11-19, Nicolas: "Police-Motorrad soll ueberarbeitet werden"): Tourer in Weiss auf Basis von buildBike. Gerundete Verkleidung (Loft) mit
// blauem Band, Doppelscheinwerfer und Wappen, gebogenes Windschild mit Rahmen, Spiegel an Stielen, Blitzer rot/blau an der Verkleidung, Sirene, Tankstreifen, Sturzbuegel
// vorne und hinten, Trittbretter, abgerundete Seitenkoffer (Deckelfuge, POLICE, Schloss, Rueckstrahler, blauer Streifen), Lichtbuegel hinten mit Blaulichtern,
// Funkkasten, Antenne. Vorne = -z (Vorderrad z -0,72, Hinterrad z 0,72).
function buildPolizeiMotorrad() {
  const b = buildBike(0xeef0f2), g = b.g, white = M(0xeef0f2, { metalness: 0.45, roughness: 0.3 }), blue = M(0x1b2c4f, { metalness: 0.3, roughness: 0.4 }), black = M(0x141517, { roughness: 0.7 }), chrome = M(0xe8eaec, { metalness: 0.95, roughness: 0.12 });
  const red = new THREE.MeshStandardMaterial({ color: 0x5a0a0a, emissive: 0xff2020, emissiveIntensity: 0.2 }), blu = new THREE.MeshStandardMaterial({ color: 0x0a1a5a, emissive: 0x2a5cff, emissiveIntensity: 0.2 });
  const shield = new THREE.MeshStandardMaterial({ color: 0xbfd4e8, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
  // Verkleidung als Loft, blaues Band als etwas groesserer Ring darueber
  const w = tabF([[0.96, 0.08], [0.88, 0.2], [0.74, 0.28], [0.55, 0.31], [0.4, 0.27]]), yb = tabF([[0.96, 0.84], [0.86, 0.72], [0.72, 0.66], [0.4, 0.6]]), yt = tabF([[0.96, 0.95], [0.86, 1.05], [0.72, 1.12], [0.52, 1.15], [0.4, 1.08]]);
  const FS = [0.96, 0.92, 0.88, 0.82, 0.76, 0.7, 0.62, 0.55, 0.47, 0.4], sec = (f, s = 1, a = 0, z = 1) => { const B = yb(f), T = yt(f), H = T - B, W = w(f) * s, y0 = B + a * H, y1 = B + z * H;
    return [[0, y0], [W * 0.75, y0], [W, Math.min(y1, B + 0.45 * H)], [W * 0.82, Math.min(y1, B + 0.85 * H)], [0, y1]]; };
  loftIn(g, FS.map(f => [f, sec(f)]), white); loftIn(g, FS.slice(1, -1).map(f => [f, sec(f, 1.02, 0.18, 0.36)]), blue);
  for (const sd of [-1, 1]) { meshIn(g, new THREE.CylinderGeometry(0.055, 0.055, 0.05, 14).rotateX(Math.PI / 2), black, sd * 0.07, 0.9, -0.92); meshIn(g, new THREE.CircleGeometry(0.045, 14), mat.glow, sd * 0.07, 0.9, -0.947, Math.PI);   // Doppelscheinwerfer
    boxAt(g, 0.02, 0.05, 0.12, sd < 0 ? red : blu, sd * 0.3, 0.8, -0.62); boxAt(g, 0.06, 0.03, 0.04, M(0xffa020, { emissive: 0x804000 }), sd * 0.24, 0.96, -0.84); }   // Blitzer seitlich, Blinker
  { const bd = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#c9a640"; c.beginPath(); c.moveTo(64, 8); c.lineTo(116, 28); c.quadraticCurveTo(112, 92, 64, 122); c.quadraticCurveTo(16, 92, 12, 28); c.closePath(); c.fill();
      c.fillStyle = "#1b2c4f"; c.font = "bold 30px Arial"; c.textAlign = "center"; c.fillText("GCPD", 64, 74); }), transparent: true, roughness: 0.4 });
    for (const sd of [-1, 1]) { const o = meshIn(g, new THREE.PlaneGeometry(0.13, 0.13), bd, sd * 0.29, 0.98, -0.5); o.rotation.y = sd * Math.PI / 2; } }
  // Windschild gebogen (Ebene mit nach hinten gebogenen Seiten), Rahmen, Spiegel
  { const geo = new THREE.PlaneGeometry(0.44, 0.34, 10, 1), pp = geo.attributes.position; for (let q = 0; q < pp.count; q++) pp.setZ(q, (pp.getX(q) / 0.22) ** 2 * 0.08); geo.computeVertexNormals();
    const ws = new THREE.Mesh(geo, shield); ws.position.set(0, 1.28, -0.64); ws.rotation.x = -0.5; g.add(ws); const rf = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.02, 0.03), black); rf.position.set(0, 1.135, -0.72); rf.rotation.x = -0.5; rf.scale.x = 0.88; g.add(rf); }
  for (const sd of [-1, 1]) { const st = meshIn(g, new THREE.CylinderGeometry(0.01, 0.01, 0.22, 6), black, sd * 0.33, 1.1, -0.55); st.rotation.z = -sd * 0.6; boxAt(g, 0.13, 0.08, 0.03, black, sd * 0.42, 1.2, -0.55); boxAt(g, 0.11, 0.065, 0.01, M(0x9ab0c0, { metalness: 0.9, roughness: 0.05 }), sd * 0.42, 1.2, -0.535); }
  meshIn(g, new THREE.CylinderGeometry(0.06, 0.05, 0.1, 12).rotateX(Math.PI / 2), chrome, -0.16, 0.6, -0.72); meshIn(g, new THREE.CircleGeometry(0.045, 12), black, -0.16, 0.6, -0.772, Math.PI);   // Sirene
  prismIn(g, [[0.41, 0.82], [0.38, 0.9], [-0.2, 0.86], [-0.2, 0.8]], 0.37, blue);                                               // Tankstreifen
  // Sturzbuegel vorne (je zwei Boegen) und hinten, Trittbretter
  for (const sd of [-1, 1]) { for (const [r, y, z] of [[0.2, 0.46, -0.22], [0.14, 0.62, -0.28]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.018, 6, 14, Math.PI), chrome); t.rotation.set(0, Math.PI / 2, Math.PI / 2); t.position.set(sd * 0.3, y, z); g.add(t); }
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.016, 6, 14, Math.PI), chrome); h.rotation.set(0, Math.PI / 2, Math.PI / 2); h.position.set(sd * 0.36, 0.5, 0.62); g.add(h);
    boxAt(g, 0.12, 0.025, 0.3, black, sd * 0.27, 0.38, 0.0); for (let q = 0; q < 4; q++) boxAt(g, 0.12, 0.012, 0.02, M(0x3a3c40, { roughness: 0.8 }), sd * 0.27, 0.395, -0.11 + q * 0.07); }
  // Seitenkoffer abgerundet: Seitenprofil als Form mit Rundungen, quer extrudiert
  { const sh = new THREE.Shape(), R = 0.07, z0 = 0.46, z1 = 1.06, y0 = 0.46, y1 = 0.9; sh.moveTo(-(z0 + 0.06), y0 + R); sh.lineTo(-z0, y1 - R); sh.quadraticCurveTo(-z0, y1, -(z0 + R), y1); sh.lineTo(-(z1 - R), y1); sh.quadraticCurveTo(-z1, y1, -z1, y1 - R);
    sh.lineTo(-z1, y0 + R); sh.quadraticCurveTo(-z1, y0, -(z1 - R), y0); sh.lineTo(-(z0 + 0.06 + R), y0); sh.quadraticCurveTo(-(z0 + 0.06), y0, -(z0 + 0.06), y0 + R);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3 }).rotateY(Math.PI / 2);
    const lab = (() => { const m = fireLabel("POLICE", 120); m.color = new THREE.Color(0x1b2c4f); return m; })();
    for (const sd of [-1, 1]) { const x = sd > 0 ? 0.2 : -0.38; const k = new THREE.Mesh(geo, white); k.position.x = x; g.add(k); const X = sd * 0.4;
      boxAt(g, 0.012, 0.015, 0.6, black, X + sd * 0.012, 0.8, 0.76); boxAt(g, 0.012, 0.05, 0.56, blue, X + sd * 0.012, 0.6, 0.76); fireSign(g, lab, 0.4, 0.11, X + sd * 0.02, 0.7, 0.76, sd);
      boxAt(g, 0.02, 0.04, 0.05, chrome, X + sd * 0.015, 0.78, 0.5); boxAt(g, 0.02, 0.05, 0.06, M(0xc02020, { emissive: 0x400808 }), X + sd * 0.012, 0.64, 1.06); } }
  // Lichtbuegel hinten mit Blaulichtern, Funkkasten, Antenne
  for (const sd of [-1, 1]) { meshIn(g, new THREE.CylinderGeometry(0.014, 0.014, 0.42, 6), chrome, sd * 0.2, 1.12, 1.0); boxAt(g, 0.09, 0.07, 0.07, sd < 0 ? red : blu, sd * 0.2, 1.36, 1.0); boxAt(g, 0.1, 0.02, 0.08, black, sd * 0.2, 1.31, 1.0); }
  meshIn(g, new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6).rotateZ(Math.PI / 2), chrome, 0, 1.2, 1.0); boxAt(g, 0.26, 0.14, 0.2, black, 0, 1.02, 0.95); boxAt(g, 0.22, 0.02, 0.01, M(0x30ff60, { emissive: 0x108020 }), 0, 1.05, 0.845);
  meshIn(g, new THREE.CylinderGeometry(0.004, 0.007, 0.9, 4), black, -0.12, 1.5, 1.04);
  for (const sd of [-1, 1]) { meshIn(g, new THREE.SphereGeometry(0.04, 10, 8), sd < 0 ? red : blu, sd * 0.325, 0.62, -0.14); }   // Blitzer am vorderen Buegel
  boxAt(g, 0.5, 0.035, 0.05, black, 0, 0.872, 0.56); boxAt(g, 0.5, 0.03, 0.05, black, 0, 0.89, 0.98); boxAt(g, 0.16, 0.1, 0.12, black, 0, 0.94, 0.95);   // Koffertraeger unter der Sitzbank und am Buerzel (Koffer und Lichtbuegel hingen frei; Review 2026-12-24)
  mergeStatic(g);
  return { g, wheels: b.wheels, beacon: [red, blu] };
}
const SPEC_POLIZEIMOTORRAD = { ...SPEC_BIKE, name: "Gotham Police Motorrad", maxN: 36, maxF: 44.4, acc: 14,
  msg: "Gotham Police Motorrad: W/S Gas/Bremse, A/D lenken, V Kamera, R zurücksetzen, Shift absteigen (Blaulicht blinkt beim Fahren)" };
// Polizei-Pickup (Nicolas 2026-11-18, N46; ueberarbeitet 2026-11-19): gelaendegaengiger Pickup mit Doppelkabine, dunkelblau mit weissen Tueren und POLICE · GCPD.
// Haube und Kabine als Loft (Radlaeufe ausgeschnitten, Dachkanten eingezogen), schraege Frontscheibe mit Rahmen und Wischern, vier Tueren mit Fugen und Griffen, Grill mit Rahmen,
// Scheinwerfer im Gehaeuse, Stossfaenger mit Seilwinde, Rammschutz mit Blitzern, Kotfluegelverbreiterungen, Trittrohre, offene Ladeflaeche mit Radkaesten, Bordwaenden mit
// Abdeckleiste und Zurroesen, Heckklappe mit Griff, Ueberrollbuegel aus Rohren mit Lichtbalken und Arbeitsscheinwerfern, Anhaengerkupplung, Antenne, Suchscheinwerfer.
function buildPolizeiPickup() {
  const g = new THREE.Group(), zF = -2.75, zR = 2.75;
  const paint = M(0x16233f, { metalness: 0.45, roughness: 0.32, flatShading: true }), white = M(0xeef0f2, { roughness: 0.4 }), black = M(0x0c0d0e, { roughness: 0.7 }), chrome = M(0xc8ccd0, { metalness: 0.9, roughness: 0.22 });
  const glass = Glas(0x0a0e14, { metalness: 0.65, roughness: 0.08 }), tireM = M(0x111111, { roughness: 0.95 }), rimM = M(0x2a2c30, { metalness: 0.6, roughness: 0.4 }), bed = M(0x1d1f23, { roughness: 0.85 }), stahl = M(0x6a6f74, { metalness: 0.6, roughness: 0.4 });
  const K = polKit(g, { black, chrome, paint }), yb = polArch([[1.75, 0.44], [-1.75, 0.44]], 0.5);
  const yt = tabF([[2.75, 1.12], [2.68, 1.26], [2.5, 1.33], [1.3, 1.37], [1.25, 1.4], [0.9, 2.05], [0.8, 2.1], [-0.42, 2.1], [-0.5, 2.02]]), hw = tabF([[2.75, 0.9], [2.65, 0.98], [2.45, 1.0], [-2.75, 1.0]]);
  const FS = []; for (let f = 2.75; f > -0.5; f -= 0.05) FS.push(+f.toFixed(3)); FS.push(-0.5);
  loftIn(g, FS.map(f => { const b = yb(f), t = yt(f), w = hw(f), s = Math.min(1.4, t - 0.05); return [f, [[0, b], [w - 0.06, b], [w, b + 0.06], [w, s], [w - (t > 1.5 ? 0.12 : 0.06), t], [0, t]]]; }), paint);
  const BS = []; for (let f = -0.5; f > -2.75; f -= 0.05) BS.push(+f.toFixed(3)); BS.push(-2.75);
  loftIn(g, BS.map(f => { const b = Math.min(0.83, yb(f)), w = hw(f); return [f, [[0, b], [w - 0.06, b], [w, b + 0.06], [w, 0.9], [0, 0.9]]]; }), paint);   // Ladeflaeche unten, Radausschnitt bleibt unter dem Boden
  // Frontscheibe, Wischer, Heckscheibe der Kabine
  { const sl = Math.atan2(0.65, 0.35), ws = boxAt(g, 1.66, 0.72, 0.03, glass, 0, 1.73, -1.06); ws.rotation.x = Math.PI / 2 - sl;
    for (const sd of [-1, 1]) { const p = boxAt(g, 0.07, 0.76, 0.05, paint, sd * 0.86, 1.73, -1.07); p.rotation.x = Math.PI / 2 - sl; const w = boxAt(g, 0.5, 0.025, 0.025, black, sd * 0.32, 1.43, -1.27); w.rotation.z = sd * 0.25; } }
  boxIn(g, -0.72, 0.72, 1.45, 1.92, 0.5, 0.515, glass);
  // Grill mit Rahmen, Scheinwerfer, Stossfaenger mit Seilwinde, Rammschutz, Kennzeichen
  boxIn(g, -0.58, 0.58, 0.72, 1.18, zF - 0.02, zF + 0.02, black); for (let x = -0.5; x <= 0.51; x += 0.125) boxIn(g, x - 0.035, x + 0.035, 0.76, 1.14, zF - 0.04, zF, chrome);
  for (const y of [0.7, 1.2]) boxIn(g, -0.6, 0.6, y - 0.02, y + 0.02, zF - 0.045, zF + 0.01, chrome);
  for (const sd of [-1, 1]) K.lampe(sd * 0.76, 1.02, zF + 0.02, 0.22, 0.14);
  boxIn(g, -1.04, 1.04, 0.42, 0.68, zF - 0.15, zF + 0.1, black); meshIn(g, new THREE.CylinderGeometry(0.1, 0.1, 0.5, 12).rotateZ(Math.PI / 2), stahl, 0, 0.55, zF - 0.2); meshIn(g, new THREE.TorusGeometry(0.05, 0.015, 6, 10), chrome, 0, 0.455, zF - 0.29);
  K.rammschutz(zF - 0.12, 0.45, 1.25, 1.5); boxAt(g, 0.5, 0.12, 0.02, white, 0, 0.75, zF - 0.385);
  // Seiten: weisse Tueren, Fenster, Fugen, Griffe, Spiegel, Trittrohre, Verbreiterungen, Spritzlappen, Schrift
  for (const sd of [-1, 1]) { const X = sd * 1.0;
    sideBox(g, X, X + sd * 0.012, 0.68, 1.38, -1.2, 0.45, white); fireSign(g, fireLabel("POLICE · GCPD", 96), 1.6, 0.28, X + sd * 0.022, 1.0, -0.38, sd);
    sideBox(g, X - sd * 0.08, X + sd * 0.005, 1.45, 1.95, -1.0, -0.25, glass); sideBox(g, X - sd * 0.08, X + sd * 0.005, 1.45, 1.95, -0.15, 0.38, glass);
    for (const z of [-1.2, -0.2, 0.45]) sideBox(g, X, X + sd * 0.016, 0.65, 2.0, z - 0.012, z + 0.012, black); for (const z of [-0.42, 0.25]) boxAt(g, 0.04, 0.04, 0.16, chrome, X + sd * 0.02, 1.32, z);
    K.spiegel(sd, X - sd * 0.06, 1.72, -1.0); K.flare(sd, sd * 0.98, -1.75, 0.44); K.flare(sd, sd * 0.98, 1.75, 0.44);
    meshIn(g, new THREE.CylinderGeometry(0.045, 0.045, 2.1, 10).rotateX(Math.PI / 2), black, sd * 1.12, 0.48, -0.4); for (const z of [-1.2, 0.4]) boxAt(g, 0.14, 0.04, 0.06, black, sd * 1.06, 0.5, z);
    for (const z of [-1.15, 2.3]) sideBox(g, sd * 0.82, sd * 1.04, 0.15, 0.55, z, z + 0.02, M(0x161616, { roughness: 0.95 }));
    boxAt(g, 0.02, 0.06, 0.1, M(0xffa020, { emissive: 0x804000 }), X + sd * 0.01, 1.1, -2.2); }
  // Ladeflaeche: Boden mit Rippen, Radkaesten, Bordwaende mit Abdeckleiste und Zurroesen, Stirnwand, Heckklappe
  boxIn(g, -0.92, 0.92, 0.9, 0.92, 0.55, zR - 0.08, bed); for (let x = -0.75; x < 0.8; x += 0.25) boxIn(g, x - 0.03, x + 0.03, 0.92, 0.94, 0.6, zR - 0.1, bed);
  for (const sd of [-1, 1]) { sideBox(g, sd * 0.6, sd * 0.92, 0.92, 1.12, 1.15, 2.35, bed); sideBox(g, sd * 0.92, sd * 1.0, 0.9, 1.35, 0.55, zR, paint); sideBox(g, sd * 0.9, sd * 1.03, 1.35, 1.39, 0.52, zR + 0.01, black);
    for (const z of [0.8, 2.5]) meshIn(g, new THREE.TorusGeometry(0.04, 0.01, 6, 10), stahl, sd * 0.9, 1.25, z).rotation.y = Math.PI / 2; }
  boxIn(g, -0.92, 0.92, 0.9, 1.35, 0.5, 0.58, paint); boxIn(g, -1.0, 1.0, 1.35, 1.39, 0.5, 0.6, black);
  boxIn(g, -1.0, 1.0, 0.9, 1.35, zR - 0.08, zR, paint); boxIn(g, -1.02, 1.02, 1.35, 1.39, zR - 0.1, zR + 0.01, black); boxAt(g, 0.22, 0.05, 0.04, black, 0, 1.28, zR + 0.02); boxIn(g, -0.94, 0.94, 0.9, 0.92, zR - 0.01, zR + 0.02, black);
  { const t = meshIn(g, new THREE.PlaneGeometry(1.0, 0.24), fireLabel("POLICE", 110), 0, 1.1, zR + 0.012); }
  for (const sd of [-1, 1]) { boxIn(g, sd * 0.88 - 0.08, sd * 0.88 + 0.08, 0.95, 1.32, zR, zR + 0.03, black); boxIn(g, sd * 0.88 - 0.06, sd * 0.88 + 0.06, 1.12, 1.3, zR + 0.03, zR + 0.04, mat.glowRed); boxIn(g, sd * 0.88 - 0.06, sd * 0.88 + 0.06, 0.98, 1.1, zR + 0.03, zR + 0.04, M(0xffa020, { emissive: 0x804000 })); }
  boxIn(g, -1.02, 1.02, 0.45, 0.65, zR - 0.05, zR + 0.15, black); boxAt(g, 0.5, 0.12, 0.02, white, 0, 0.75, zR + 0.01); boxAt(g, 0.12, 0.08, 0.3, stahl, 0, 0.5, zR + 0.25); meshIn(g, new THREE.SphereGeometry(0.045, 10, 8), chrome, 0, 0.58, zR + 0.38);
  // Ueberrollbuegel aus Rohren mit Streben, Lichtbalken, Arbeitsscheinwerfer (2026-11-19 Nicolas, Bild: "Lichter zu hoch, der ganze Rahmen": Querrohr auf Dachhoehe 2,08 statt 2,25 m)
  for (const sd of [-1, 1]) { meshIn(g, new THREE.CylinderGeometry(0.045, 0.045, 0.73, 10), black, sd * 0.85, 1.715, 0.75); const d = meshIn(g, new THREE.CylinderGeometry(0.035, 0.035, 1.04, 10), black, sd * 0.85, 1.715, 1.12); d.rotation.x = -0.792;
    boxAt(g, 0.16, 0.1, 0.1, black, sd * 0.96, 2.08, 0.78); boxAt(g, 0.12, 0.07, 0.02, mat.glow, sd * 0.96, 2.08, 0.84); }   // Arbeitsscheinwerfer seitlich an den Ecken, nach hinten
  meshIn(g, new THREE.CylinderGeometry(0.045, 0.045, 1.75, 10).rotateZ(Math.PI / 2), black, 0, 2.08, 0.75);
  meshIn(g, new THREE.CylinderGeometry(0.006, 0.01, 0.9, 4), black, 0.6, 2.55, -0.2); meshIn(g, new THREE.CylinderGeometry(0.06, 0.07, 0.11, 12).rotateX(Math.PI / 2), chrome, -1.02, 1.7, -1.15); meshIn(g, new THREE.CircleGeometry(0.05, 12), mat.glow, -1.02, 1.7, -1.21, Math.PI);
  const bar = lightBar(g, 2.11, 0.75, 1.7, 0xff2020, 0x2a5cff);
  for (const [z, y] of [[-1.75, 0.98], [1.75, 0.89]]) boxIn(g, -0.76, 0.76, 0.48, y, z - 0.54, z + 0.54, M(0x0c0d0f, { roughness: 0.9 }));   // geschlossene Radhaeuser, hinten unter dem Ladeboden (ragte 6 cm heraus; Review 2026-12-24)
  mergeStatic(g);
  const wheels = [[-0.92, -1.75, true], [0.92, -1.75, true], [-0.92, 1.75, false], [0.92, 1.75, false]].map(([x, z, f]) => addWheel(g, x, z, 0.44, 0.3, f, tireM, rimM, 14, 24));
  for (const w of wheels) sedanCap(w, 0.3, 0x2a2c30, 0xc8ccd0, 5);
  return { g, wheels, beacon: bar };
}
const SPEC_POLIZEIPICKUP = { name: "Gotham Police Pickup", wheels: [[-0.92, -1.75], [0.92, -1.75], [-0.92, 1.75], [0.92, 1.75]], wb: 3.5, track: 1.84, pts: [-2.2, -0.7, 0.7, 2.2], R: 1.05, circR: 1.0, enter: 4.0,
  maxN: 34, maxF: 44.4, acc: 11, steer: 0.62, jump: false, grade: 42, camD: 9.5, camH: 1.7, seat: [-0.45, 1.6, -0.9], bodyH: 2.3, bike: false, mass: 8,
  exits: [[-1.9, -0.9], [1.9, -0.9], [-1.9, 1.2], [1.9, 1.2], [0, -3.8], [0, 3.8]],
  msg: "Gotham Police Pickup: W/S Gas/Bremse, A/D lenken, V Kamera, R zurücksetzen, Shift aussteigen (Blaulicht blinkt beim Fahren)" };

// ---- Massstab je Modell (Nicolas 2026-11-19: "Ja, mit Feuerwehr" zum Vorschlag in MASSE-FAHRZEUGE.md): Modell und Fahrdaten zusammen skalieren, damit nichts auseinanderlaeuft.
// massSpec(spec, k) skaliert in place: Raeder, Radstand, Spur, Kollisionspunkte, Radius, Einstiegsweite, Kamera, Sitz, Hoehe, Ausstiege, Rumpfpunkte (Tempo bleibt).
// massBau(bau, k) liefert einen Bau, der die Gruppe skaliert und den Radradius anpasst (Drehung der Raeder). Muendung und Visier eines Turms sind lokal und skalieren mit.
function massSpec(sp, k) { const s = v => Array.isArray(v) ? v.map(s) : typeof v === "number" ? v * k : v;
  for (const key of ["wheels", "wb", "track", "pts", "R", "circR", "enter", "camD", "camH", "seat", "bodyH", "exits", "hull"]) if (sp[key] !== undefined) sp[key] = s(sp[key]); sp.massstab = k; return sp; }
function massBau(bau, k) { return (...a) => { const b = bau(...a); b.g.scale.multiplyScalar(k); for (const w of b.wheels || []) w.r *= k; return b; }; }
// Korrekturen nach MASSE-FAHRZEUGE.md (Abweichung vorher -> nachher, Laenge / Karosseriehoehe)
massSpec(SPEC_GCLASS, 0.95); buildGClass = massBau(buildGClass, 0.95);                       // G-Klasse 5,05 -> 4,80 m (echt 4,66), Hoehe 1,93 (1,97)
massSpec(SPEC_ROLLS, 0.95); buildRolls = massBau(buildRolls, 0.95);                          // Rolls-Royce (grau) 6,26 -> 5,95 m (echt 5,76)
massSpec(SPEC_POLIZEIPICKUP, 0.95); buildPolizeiPickup = massBau(buildPolizeiPickup, 0.95);  // Pickup 6,33 -> 6,0 m (echt 5,9), Dach 2,0
massSpec(SPEC_TANK, 1.06); buildTank = massBau(buildTank, 1.06);                             // Panzer 9,10 -> 9,65 m (echt 9,97 mit Rohr), Hoehe 2,84
// Laenge und Breite getrennt (Proportionen falsch, Raeder bleiben rund): Karosserie in einer inneren Gruppe gestreckt, Radlager nur verschoben (2026-11-19)
function massSpecXZ(sp, kx, kz) { const xz = v => [v[0] * kx, v[1] * kz]; sp.wheels = sp.wheels.map(xz); if (sp.exits) sp.exits = sp.exits.map(xz); sp.wb *= kz; sp.track *= kx; sp.pts = sp.pts.map(v => v * kz); sp.R *= kx; sp.circR *= kx; if (sp.seat) sp.seat = [sp.seat[0] * kx, sp.seat[1], sp.seat[2] * kz]; sp.massstabXZ = [kx, kz]; return sp; }
function massBauXZ(bau, kx, kz) { return (...a) => { const b = bau(...a), g = b.g, wp = new Set((b.wheels || []).map(w => w.piv)), inner = new THREE.Group(); inner.scale.set(kx, 1, kz); inner.name = "Karosserie";
  for (const c of [...g.children]) { if (wp.has(c)) { c.position.x *= kx; c.position.z *= kz; } else inner.add(c); } g.add(inner); return b; }; }
massSpecXZ(SPEC_TUMBLER, 1.08, 0.86); buildTumbler = massBauXZ(buildTumbler, 1.08, 0.86);   // Tumbler 5,37 x 2,60 -> ca. 4,6 x 2,8 m (Film ca. 4,6 x 2,8 x 1,5; MASSE-FAHRZEUGE.md)
