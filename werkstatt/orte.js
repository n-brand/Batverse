// Werkstatt – Orte, Haeuser und Figuren, jeder Eintrag genau ein Objekt (Umbau Nicolas 2026-12-28: "vergleichs platten mit alt und neu werden nicht benoetigt, ich will nur einzelne in der liste haben").
// Beim Laden nur Namen und Bauplaene; gebaut wird erst beim Auswaehlen (ortZeigen in werkstatt.js). Neuer Ort = ein Eintrag in WK_ORTE, danach node tools/showroom-teile.js (rechnet aus, welche Dateien er braucht).
//   w = Dateien, in denen der Bauplan steht (was die wiederum brauchen, findet das Werkzeug); bau() -> { g, schritt(dt), sicht: { ziel, breite, von, licht }, fuss: { x, y, z, yaw }, mitte, breit, platte: false = eigener Boden, text }
// Die Dateien der frueheren Vergleichsplaetze (manor-fassade.js, strasse-neu.js ...) melden sich weiter mit neuPlatz an (schau.js); hier wird davon nur der gewuenschte Teil gebaut und gezeigt.
"use strict";
let WK_SCHRITT = null;   // Bewegung des gezeigten Orts, je Bild aus der Schleife (werkstatt.js)
// Ersatz fuer den Teil, den man nicht sehen will: baut nichts, gibt aber alles zurueck, wonach die Dateien fragen
const wkLeer = () => new Proxy({ g: new THREE.Group(), waende: [], kreise: [], lampen: [], boden: () => null, schritt() {} }, { get: (o, k) => k in o ? o[k] : typeof k === "symbol" || k === "then" ? undefined : k === "listen" ? new Proxy({}, { get: () => [] }) : 0 });
// Teil "alt" oder "neu" eines angemeldeten Platzes
function wkPlatz(art, id, teil, o = {}) { const P = SCHAU_DA[art], D = P.bauen(id), weg = teil === "neu" ? D.alt : D.neu, da = teil ? D[teil] : D.g; if (teil && weg && weg !== D.g) weg.removeFromParent(); SCHAU_DA[art].D[id] = D; const [ox, oz, or] = P.ort[id], f = (P.fuss[id] || [])[0];
  return { g: D.g, D, mitte: [ox, oz], breit: or * 2, sicht: P.sicht[id], schritt: dt => { if (P.schritt) P.schritt(D, dt, id); schauLampen(D.lampen, dt); }, fuss: f && f[1], text: (P.text[id] || "").replace(/<button[\s\S]*?<\/button>/g, "").trim(), teil: da, ...o }; }
// Haus ohne Innenraum: nicht hindurchlaufen
const wkMauer = (b, r = 0.15) => { const [x0, x1, z0, z1, h] = [b.min.x, b.max.x, b.min.z, b.max.z, b.max.y]; werkWand(x0, z0, x1, z0, r, h); werkWand(x1, z0, x1, z1, r, h); werkWand(x1, z1, x0, z1, r, h); werkWand(x0, z1, x0, z0, r, h); };
// Masse eines Orts: nur feste, sichtbare Teile (ohne Lichtkegel des Batsignals, Schilder im Himmel, Schein)
function wkKasten(g) { const B = new THREE.Box3(), b = new THREE.Box3(); g.updateMatrixWorld(true); g.traverseVisible(o => { if (!o.isMesh || !o.geometry) return; const m = [].concat(o.material)[0]; if (m && (m.blending === THREE.AdditiveBlending || (m.transparent && !m.depthWrite))) return; if (o.isInstancedMesh) { o.computeBoundingBox(); b.copy(o.boundingBox); } else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox); } if (!b.isEmpty()) B.union(b.applyMatrix4(o.matrixWorld)); }); return B.isEmpty() ? B.setFromObject(g) : B; }
// Haus der zweiten Fassung (gebaeude2-haeuser.js) bzw. der ersten (gebaeude-vorlagen.js): Front nach Westen
function wkHaus2(t) { const S = buildHaus2(t); S.g.rotation.y = Math.PI / 2; S.g.updateMatrixWorld(true); const b = wkKasten(S.g); S.g.position.set(-(b.min.x + b.max.x) / 2, 0, -(b.min.z + b.max.z) / 2); S.g.updateMatrixWorld(true); wkMauer(wkKasten(S.g)); return { g: S.g, sicht: { von: [-1, 0.24, 0.42] }, fuss: { x: b.min.x - 9, y: 0.05, z: 0, yaw: -Math.PI / 2 } }; }
const WK_HAUS1 = { kratzer: [34, 32, 120], buero: [28, 22, 42], laden: [12, 14, 9.4], miet: [24, 18, 28.2], fabrik: [40, 30, 10], lager: [36, 28, 8] };
function wkHaus1(t) { const [L1, L2, h] = WK_HAUS1[t], i = GBV.TYPES.indexOf(t), halle = t === "fabrik" || t === "lager", N = halle ? 1 : Math.round(h / GBV.GH), out = new Map(), o = { P0: [-L2 / 2, -L1 / 2], e1: [0, 1], e2: [1, 0], L1, L2, front: 0, type: t, N, H: halle ? h : N * GBV.GH, glas: true, seed: 11 + i, fire: [false, false, false, false], y: 0 };
  gbvPick({ h, area: 0, wohl: 0.5, bezirk: "", id: "GBV-" + i }); gbvShell(o, out); gbvDetails(o, out); const g = new THREE.Group(); g.add(gbvMesh(out)); wkMauer(wkKasten(g)); return { g, sicht: { von: [-1, 0.24, 0.42] }, fuss: { x: -L2 / 2 - 9, y: 0.05, z: 0, yaw: -Math.PI / 2 } }; }
// Orte in Gotham, zweite Fassung (gebaeude2-orte.js)
function wkOrt2(id) { const S = buildOrt2(id); S.g.rotation.y = Math.PI / 2; S.g.updateMatrixWorld(true); const b = wkKasten(S.g); S.g.position.set(-(b.min.x + b.max.x) / 2, 0.02, -(b.min.z + b.max.z) / 2); return { g: S.g, sicht: { von: [-1, 0.26, 0.4] }, fuss: { x: b.min.x - 9, y: 0.05, z: 0, yaw: -Math.PI / 2 } }; }
// Orte in Gotham wie im Spiel: gebaeude.js baut aus den unveraenderten Spieldateien nur den einen, den WK_GOTHAM nennt (vor dem Laden gesetzt)
const WK_GOTHAM = { nur: null };
function wkGotham(id) { const T = wgBauen(id); return { g: T.g, schritt: T.schritt, mitte: [0, 0], sicht: { von: [WG_FRONT[id][0] * 0.9 - WG_FRONT[id][1] * 0.35, 0.42, WG_FRONT[id][1] * 0.9 + WG_FRONT[id][0] * 0.35] }, fuss: T.fuss, text: "Aus den unveränderten Spieldateien gebaut." }; }
// Figur allein auf der Platte
function wkFigur(g, schritt) { const G = new THREE.Group(); G.add(g); g.rotation.y = Math.PI; return { g: G, schritt, sicht: { ziel: [0, 1, 0], breite: 2.6, von: [0.35, 0.14, 1], licht: 8 }, fuss: { x: 0, y: 0.05, z: 3, yaw: 0 } }; }
const WK_BRUCE = { schulter: 1.22, oberteil: 0x1c1f26, hose: 0x23262c, schuhe: 0x0e0f12, haar: 0x1a120c, frisur: 0 };
const WK_FIGUREN = [["Bruce Wayne", WK_BRUCE], ["Bauarbeiter", { schulter: 1.15, bauch: 1.25, haut: 0xc68a60, haar: 0x0e0a08, oberteil: 0xe07a1a, hose: 0x3a4a6a, schuhe: 0x5a3a1a, frisur: 3, bart: true }],
  ["Ärztin", { schulter: 0.88, groesse: 0.96, haut: 0xf0cca8, haar: 0x6a3a1a, oberteil: 0xf2f2f2, hose: 0x5a8aa0, schuhe: 0xf2f2f2, frisur: 1 }], ["Polizist", { schulter: 1.1, oberteil: 0x1b2c4f, hose: 0x1b2c4f, schuhe: 0x0b0b0c, frisur: 0 }],
  ["Studentin", { schulter: 0.86, groesse: 0.94, haut: 0x8a5a3a, haar: 0x1a1a1a, oberteil: 0x8a3a8a, hose: 0x2a3a5a, schuhe: 0xe8e8e8, frisur: 2 }], ["Rentner", { schulter: 0.95, bauch: 1.4, groesse: 0.97, haut: 0xf0d0b0, haar: 0xd8d8d8, oberteil: 0x6a6a5a, hose: 0x4a4038, frisur: 3, bart: true }],
  ["Croupière", { schulter: 0.9, groesse: 0.97, haut: 0xd8a880, haar: 0xb03a20, oberteil: 0x111111, hose: 0x111111, schuhe: 0x111111, frisur: 1 }], ["Feuerwehrmann", { schulter: 1.18, groesse: 1.03, haut: 0xb07850, haar: 0x2a1a10, oberteil: 0x8a2020, hose: 0x2a2a2a, frisur: 0, bart: true }]];
function wkFigurenReihe() { const G = new THREE.Group(), L = WK_FIGUREN.map(([, o], i) => { const f = buildFigur(o); f.position.set((i - 3.5) * 1.3, 0, 0); f.rotation.y = Math.PI; f.userData.phase = i; G.add(f); return f; }); return { g: G, schritt: dt => { for (const f of L) figurPose(f, dt, 0); }, sicht: { ziel: [0, 1, 0], breite: 11, von: [0.1, 0.12, 1], licht: 12 }, fuss: { x: 0, y: 0.05, z: 5, yaw: 0 }, text: WK_FIGUREN.map(f => f[0]).join(", ") + "." }; }
// Serpentinen: "Hier fahren" stellt das zuletzt gewaehlte Fahrzeug oben auf die Strasse
async function wkSerp(k) { const S = await serpBauen(k), [mx, mz] = serpWelt(k, 66, 4), [x, z, tx, tz] = S.achse(S.len - 4), [fx, fz] = serpWelt(k, x, z), h = Math.atan2(tz, -tx);
  return { g: S.g, mitte: [mx, mz], platte: false, sicht: { ziel: [mx, 8, mz], breite: 190, von: [-0.25, 0.42, -1], licht: 95 }, fuss: { x: fx, y: werkBoden(fx, fz) + 0.05, z: fz, yaw: h }, text: Math.round(S.len) + " m lang, " + S.kehren + " Kehren." }; }
const WK_ORTE = {
  "Autohaus Budget Cars": { w: ["werkstatt/gebaeude.js"], vor: () => { WK_GOTHAM.nur = "auto-billig"; }, bau: () => wkGotham("auto-billig") }, "Autohaus Budget Cars 2": { w: ["js/gotham/gebaeude2-orte.js"], bau: () => wkOrt2("auto-billig") },
  "Autohaus Prestige Motors": { w: ["werkstatt/gebaeude.js"], vor: () => { WK_GOTHAM.nur = "auto-teuer"; }, bau: () => wkGotham("auto-teuer") }, "Autohaus Prestige Motors 2": { w: ["js/gotham/gebaeude2-orte.js"], bau: () => wkOrt2("auto-teuer") },
  "Baumarten": { w: ["werkstatt/wald-neu.js"], bau: () => wkPlatz("wald", "arten", null) },
  "Baustelle": { w: ["js/gotham/fuellbau.js"], bau: () => { const g = new THREE.Group(); g.add(buildBaustelle({ breite: 18, tiefe: 20, seed: 5, id: "BS-MUSTER" })); return { g }; } },
  "Batman": { w: ["js/spieler/figur.js"], bau: () => { const f = buildBatman(); return wkFigur(f, dt => { figurPose(f, dt, 0); if (f.userData.cape) batUmhang(f, dt, 0, false, false); }); } },
  "Batman 2": { w: ["js/spieler/batman2.js"], bau: () => { const f = BM2.holen("bat"); return wkFigur(f, dt => BM2.haltung(f, dt, {})); } },
  "Bruce Wayne": { w: ["js/spieler/figur.js"], bau: () => { const f = buildFigur(WK_BRUCE); return wkFigur(f, dt => figurPose(f, dt, 0)); } },
  "Bruce Wayne 2": { w: ["js/spieler/batman2.js"], bau: () => { const f = BM2.holen("bruce"); return wkFigur(f, dt => BM2.haltung(f, dt, {})); } },
  "Bürohaus": { w: ["js/gotham/gebaeude-vorlagen.js"], bau: () => wkHaus1("buero") }, "Bürohaus 2": { w: ["js/gotham/gebaeude2-haeuser.js"], bau: () => wkHaus2("buero") },
  "Casino": { w: ["werkstatt/gebaeude.js", "js/gotham/casino-v2.js"], vor: () => { WK_GOTHAM.nur = "BS-02"; }, bau: () => wkGotham("BS-02") },
  "Casino (offen, innen begehbar)": { w: ["werkstatt/casino-real.js"], bau: () => wkCasino2() },
  "Fabrik": { w: ["js/gotham/gebaeude-vorlagen.js"], bau: () => wkHaus1("fabrik") }, "Fabrik 2": { w: ["js/gotham/gebaeude2-haeuser.js"], bau: () => wkHaus2("fabrik") },
  "Figuren": { w: ["js/spieler/figur.js"], bau: () => wkFigurenReihe() },
  "Figuren 2 (alle)": { w: ["werkstatt/figuren-neu.js"], bau: () => figwOrt("alle") }, "Figuren 2 (unterwegs)": { w: ["werkstatt/figuren-neu.js"], bau: () => figwOrt("platz") },
  "Flamme Nachbrenner": { w: ["werkstatt/flammen-neu.js"], bau: () => wkPlatz("flamme", "brenner", "alt") }, "Flamme Nachbrenner 2": { w: ["werkstatt/flammen-neu.js"], bau: () => wkPlatz("flamme", "brenner", "neu") },
  "Flamme Nitro": { w: ["werkstatt/flammen-neu.js"], bau: () => wkPlatz("flamme", "nitro", "alt") }, "Flamme Nitro 2": { w: ["werkstatt/flammen-neu.js"], bau: () => wkPlatz("flamme", "nitro", "neu") },
  "Flamme Sprungschub": { w: ["werkstatt/flammen-neu.js"], bau: () => wkPlatz("flamme", "schub", "alt") }, "Flamme Sprungschub 2": { w: ["werkstatt/flammen-neu.js"], bau: () => wkPlatz("flamme", "schub", "neu") },
  "Laden mit Wohnung": { w: ["js/gotham/gebaeude-vorlagen.js"], bau: () => wkHaus1("laden") }, "Laden mit Wohnung 2": { w: ["js/gotham/gebaeude2-haeuser.js"], bau: () => wkHaus2("laden") },
  "Lagerhalle": { w: ["js/gotham/gebaeude-vorlagen.js"], bau: () => wkHaus1("lager") }, "Lagerhalle 2": { w: ["js/gotham/gebaeude2-haeuser.js"], bau: () => wkHaus2("lager") },
  "Mietshaus": { w: ["js/gotham/gebaeude-vorlagen.js"], bau: () => wkHaus1("miet") }, "Mietshaus 2": { w: ["js/gotham/gebaeude2-haeuser.js"], bau: () => wkHaus2("miet") },
  "Park 2": { w: ["werkstatt/strasse-neu.js"], bau: () => wkPlatz("strasse", "park", null) },
  "Parkhaus": { w: ["werkstatt/gebaeude.js"], vor: () => { WK_GOTHAM.nur = "parkhaus-1"; }, bau: () => wkGotham("parkhaus-1") }, "Parkhaus 2": { w: ["js/gotham/gebaeude2-orte.js"], bau: () => wkOrt2("parkhaus-1") },
  "Polizeipräsidium": { w: ["werkstatt/gebaeude.js"], vor: () => { WK_GOTHAM.nur = "gcpd"; }, bau: () => wkGotham("gcpd") }, "Polizeipräsidium 2": { w: ["js/gotham/gebaeude2-orte.js"], bau: () => wkOrt2("gcpd") },
  "Serpentinen": { w: ["werkstatt/serpentinen.js"], bau: () => wkSerp("alt") }, "Serpentinen 2": { w: ["werkstatt/serpentinen.js"], bau: () => wkSerp("neu") },
  "Strasse in Gotham": { w: ["werkstatt/strasse-neu.js"], bau: () => { const A = strnTeil("alt"); return { g: A.g, sicht: { von: [0.2, 0.45, 1] } }; } }, "Strasse in Gotham 2": { w: ["werkstatt/strasse-neu.js"], bau: () => wkPlatz("strasse", "neu", null) },
  "U-Bahn-Station": { w: ["werkstatt/ubahn-neu.js"], bau: () => { ubnBauen(); UBN.neu.g.removeFromParent(); return { g: UBN.g, mitte: [UBN.x, UBN.zAlt], breit: 200, sicht: { ziel: [UBN.x, 3, UBN.zAlt], breite: 78, von: [0.25, 0.5, 1] }, fuss: { x: UBN.x - 20, y: UBN.y + 1.2, z: UBN.zAlt, yaw: -Math.PI / 2 } }; } }, "U-Bahn-Station 2": { w: ["werkstatt/ubahn-neu.js"], bau: () => { const D = wkPlatz("ubahn", "station", null); UBN.alt.g.removeFromParent(); return D; } },
  "Waffenladen Gotham Arms": { w: ["werkstatt/gebaeude.js", "js/ui/handy.js"], vor: () => { WK_GOTHAM.nur = "waffen-2"; }, bau: () => wkGotham("waffen-2") }, "Waffenladen Gotham Arms 2": { w: ["js/gotham/gebaeude2-orte.js"], bau: () => wkOrt2("waffen-2") },
  "Waffenladen Guns & Ammo": { w: ["werkstatt/gebaeude.js", "js/ui/handy.js"], vor: () => { WK_GOTHAM.nur = "waffen-1"; }, bau: () => wkGotham("waffen-1") }, "Waffenladen Guns & Ammo 2": { w: ["js/gotham/gebaeude2-orte.js"], bau: () => wkOrt2("waffen-1") },
  "Wald": { w: ["werkstatt/wald-neu.js"], bau: () => { const A = wnTeil("alt"); return { g: A.g, sicht: { von: [-0.2, 0.42, 1] } }; } }, "Wald 2": { w: ["werkstatt/wald-neu.js"], bau: () => wkPlatz("wald", "neu", null) },
  "Wayne Manor Fassade": { w: ["werkstatt/manor-fassade.js"], bau: () => { buildManorFassade2 = wkLeer; return wkPlatz("mfass", "alt", "alt", { mitte: MANORF.alt, breit: 80 }); } },
  "Wayne Manor Fassade 2": { w: ["werkstatt/manor-fassade.js"], bau: () => { manorfAlt = wkLeer; return wkPlatz("mfass", "neu", "neu", { mitte: MANORF.neu, breit: 80 }); } },
  "Wayne Manor innen": { w: ["werkstatt/manor-innen.js"], bau: () => { const A = manoriAlt(), k = new THREE.Vector3(); return { g: A.g, schritt: () => manoriAltSicht(A, k.copy(camera.position), modus === "person"), sicht: { von: [0.3, 0.5, 1] } }; } },
  "Wayne Manor innen 2": { w: ["werkstatt/manor-innen.js"], bau: () => { manoriAlt = wkLeer; manoriAltSicht = () => {}; return wkPlatz("minnen", "halle", "neu", { mitte: MANORI.neu, breit: 60 }); } },
  "Wohn- und Geschäftshaus": { w: ["js/gotham/fuellbau.js"], bau: () => { const g = new THREE.Group(), f = buildFuellbau({ breite: 24, tiefe: 20, geschosse: 7, seed: 11, id: "FB-MUSTER" }); f.rotation.y = -Math.PI / 2; g.add(f); wkMauer(wkKasten(g)); return { g, sicht: { von: [-1, 0.24, 0.42] } }; } },
  "Wolkenkratzer": { w: ["js/gotham/gebaeude-vorlagen.js"], bau: () => wkHaus1("kratzer") }, "Wolkenkratzer 2": { w: ["js/gotham/gebaeude2-haeuser.js"], bau: () => wkHaus2("kratzer") }
};
