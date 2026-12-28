// Batverse – Fahrzeuge nah und fern (Nicolas 2026-12-26: "Alle Fahrzeuge – alle 39 ersetzen, mit einfacher Fassung fuer die Ferne"). Klassisches Skript, nur im Spiel (nach schiessen.js, handy.js).
// In der Naehe steht die zweite, feine Fassung (70 000 bis 140 000 Dreiecke), weiter weg die bisherige einfache (3 000 bis 28 000). Gilt fuer alle Fahrzeuge (VEH), Fluggeraete (FLYS), Kampfjets (JETS)
// und die fahrenden und stehenden Busse und Transporter (GBUS). Stufen in den Einstellungen (Fahrzeuge einfach / mittel / fein, wm-nah), auf dem Handy einfach.
//
// Laden: die Dateien der feinen Fassungen (NAH_DATEIEN, zusammen rund 2 MB) kommen erst nach dem Ladebildschirm, eine nach der anderen; der Start bleibt gleich schnell.
// Bauen: ein Modell braucht 0,1 bis 0,7 s. Die Bauplaene sind darum Generatoren (mbStuecke, modellbau.js) und laufen je Bild nur ein paar ms weiter (nahBauen), die Reliefkarten rechnet ein
// Hintergrundprozess (ofRelief, kern/oberflaechen.js), Shader uebersetzt die Grafikkarte nebenher, Bilder und Netze gehen einzeln auf die Karte. Erst wenn alles bereit ist, wird getauscht.
// Teilen: je Typ gibt es ein Original (V.b) und bei Bedarf Kopien fuer weitere gleiche Fahrzeuge (Taxidepot, Parkhaeuser): gemeinsame Netze und Materialien, nur Lack und Leuchten eigen. Am Original haengen
// Lenkrad, Tacho, Ketten, Heckfluegel und Flammen; darum bekommt das gefahrene Fahrzeug immer das Original (nahOriginal), eine Kopie steht nur da.
// Tauschen (nahTausch): die Felder des Fahrzeugs (g, wheels, turret, beacon ...) zeigen danach auf das andere Modell; Lage, Schaden und Scheiben ziehen mit.
"use strict";
const NAH_DATEIEN = ["kern/oberflaechen", ..."flamme2 spectre2 panzer2 jet2 tumbler2 tumbler3 tumbler4 batpod2 nachtfalke2 motorrad2 rolls2 concept2 aventador2 delorean2 gklasse2 streetfighter2 aventador3 terzo4 mclaren-artura urus the-bat2 cougar2 schulheli2 polizei2 polizei-van3 polizei-pickup3 f150 polizeimotorrad2 polizeiheli2 feuerwehr2 feuerwehrkran2 nutzfahrzeuge2 geldtransporter4 abschleppwagen3 boote2 bus2 kipper2 piranha2 duro2 minotaurus2 kampfheli2".split(" ").map(f => "fahrzeuge/" + f)];
// Vorgabe: Handy einfach, wenig Arbeitsspeicher (unter 8 GB, soweit der Browser es verraet) mittel, sonst fein
function nahVorgabe() { return TILES.mobile ? 0 : (navigator.deviceMemory || 8) < 8 ? 1 : 2; }
// R = Umkreis in m fuer ein Auto (laengere Fahrzeuge weiter), MAX = so viele feine Modelle gleichzeitig, VORRAT = so viele Typen bleiben im Speicher (je Typ 3 bis 12 MB Punkte und bis 30 MB Bilder)
const NAH = { STUFEN: [{ n: "einfach", R: 0, MAX: 0, VORRAT: 0 }, { n: "mittel", R: 28, MAX: 5, VORRAT: 6 }, { n: "fein", R: 42, MAX: 9, VORRAT: 10 }],
  stufe: (() => { try { const v = localStorage.getItem("wm-nah"); if (v === "0" || v === "1" || v === "2") return +v; } catch (e) {} return nahVorgabe(); })(),
  da: false, laedt: false, typen: new Map(), vorlagen: new Map(), an: new Set(), job: null, warten: [], tick: 0, eingabe: 0, gebaut: 0 };
for (const e of ["keydown", "mousemove", "wheel", "touchmove"]) addEventListener(e, () => { NAH.eingabe = performance.now(); }, { passive: true });

if (NAH.stufe) { mbUmgebung(); mbUmgebung(renderer, "studio"); }   // Umgebung fuer die Spiegelungen schon beim Laden (rund 0,4 s), sonst haengt das Spiel beim ersten feinen Fahrzeug

// ---- Laden ----
async function nahLaden() { NAH.laedt = true;
  const holen = f => new Promise(ok => { const s = document.createElement("script"); s.src = "js/" + f + ".js?v=" + Date.now(); s.onload = () => ok(true); s.onerror = () => { s.remove(); ok(false); }; document.body.appendChild(s); });
  for (const f of NAH_DATEIEN) { let da = false; for (let n = 0; n < 4 && !da; n++) { if (n) await new Promise(r => setTimeout(r, 400 * n)); da = await holen(f); } if (!da) { console.warn("Feine Fahrzeuge: " + f + " nicht geladen, es bleibt bei der einfachen Fassung"); return; } await new Promise(r => setTimeout(r, 0)); }
  nahTypen(); NAH.da = true; }
// Typen: Werte im Spiel, Werte der feinen Fassung, Bauplan (Generator, c = Farbe), farbe: 1 = Lackfarbe des Fahrzeugs uebernehmen (Material mit userData.lack), 2 = eigene Vorlage je Farbe (Tarnmuster steckt im Bild),
// ton(c) = Lackfarbe aus der Fahrzeugfarbe. Die Werte (Raeder, Sitz, Kollision) gelten danach fuer nah und fern, Name und Hinweistext bleiben
function nahTypen() { const T = (spec, fein, bau, farbe = 0, ton = c => new THREE.Color(c)) => { for (const [k, v] of Object.entries(fein)) if (k !== "name" && k !== "msg") spec[k] = v; const t = { name: spec.name, sitz: fein.name, spec, bau, farbe, ton, L: 2 * Math.max(...spec.pts.map(Math.abs)) + 2 * spec.R }; NAH.typen.set(spec, t); return t; };
  T(SPEC_TUMBLER, SPEC_TUMBLER4, c => buildTumbler4.T(c), 1, tu3Ton); T(SPEC_BATPOD, SPEC_BATPOD2, () => buildBatpod2.T()); T(SPEC_NACHTFALKE, SPEC_NACHTFALKE2, c => buildNachtfalke2.T(c), 1); T(SPEC_BIKE, SPEC_BIKE2, c => buildBike2.T(c), 1); T(SPEC_STREETFIGHTER, SPEC_STREETFIGHTER2, () => buildStreetfighter2.T());
  T(SPEC_ROLLS, SPEC_ROLLS2, c => buildRolls2.T(c), 1); T(SPEC_SPECTRE, SPEC_SPECTRE2, c => buildSpectre2.T(c), 1); T(SPEC_GCLASS, SPEC_GKLASSE2, c => buildGKlasse2.T(c), 1); T(SPEC_AVENTADOR, SPEC_AVENTADOR3, c => buildAventador3.T(c), 1, av3Ton); T(SPEC_TERZO, SPEC_TERZO4, () => buildTerzo4.T()); T(SPEC_DELOREAN, SPEC_DELOREAN2, () => buildDelorean2.T());
  T(SPEC_GEMINI, SPEC_GEMINI2, () => buildGemini2.T()); T(SPEC_CHATGPT, SPEC_CHATGPT2, () => buildChatGPT2.T()); T(SPEC_DEEPSEEK, SPEC_DEEPSEEK2, () => buildDeepSeek2.T());
  T(SPEC_POLICE, SPEC_POLICE2, () => buildPolice2.T()); T(SPEC_TAXI, SPEC_TAXI2, () => buildTaxi2.T()); T(SPEC_POLIZEIMOTORRAD, SPEC_POLIZEIMOTORRAD2, () => buildPolizeiMotorrad2.T()); T(SPEC_POLIZEIPICKUP, SPEC_F150_POLIZEI, () => buildF150.T("polizei")); NAH.van = T(SPEC_POLIZEIVAN, SPEC_POLIZEIVAN3, () => buildPolizeiVan3.T());
  T(SPEC_FIRE_ENGINE, SPEC_FIRE_ENGINE2, () => buildFireTruck2.T("engine")); T(SPEC_FIRE_LADDER, SPEC_FIRE_LADDER2, () => buildFireTruck2.T("ladder")); T(SPEC_FIRE_CHIEF, SPEC_FIRE_CHIEF2, () => buildFireChief2.T()); T(SPEC_FIRE_CRANE, SPEC_FIRE_CRANE2, () => buildFireCrane2.T());
  T(SPEC_TOW, SPEC_TOW3, () => buildAbschlepp3.T()); T(SPEC_HAUL, SPEC_HAUL2, () => buildHaulTruck2.T()); NAH.geld = T(SPEC_GELDTRANSPORTER, SPEC_GELDTRANSPORTER4, () => buildGeldtransporter4.T()); NAH.bus = T(SPEC_BUS, SPEC_BUS2, () => buildBus2.T());
  T(SPEC_TANK, SPEC_PANZER2, c => buildPanzer2.T(c), 2); T(SPEC_PIRANHA_K, SPEC_PIRANHA_K2, () => buildPiranha2.T("kommando")); T(SPEC_PIRANHA_S, SPEC_PIRANHA_S2, () => buildPiranha2.T("sanitaet")); T(SPEC_PZJ90, SPEC_PZJ90_2, () => buildPiranha2.T("pzj90")); T(SPEC_DURO, SPEC_DURO2, () => buildDuro2.T()); T(SPEC_MINOTAURUS, SPEC_MINOTAURUS2, () => buildMinotaurus2.T());
  // Boote (boot.js, boote.js): seat = Blick des Fahrers in der feinen Fassung; die Motoren schwenken mit dem Ruder, die Schrauben drehen mit der Fahrt
  const B = (name, bau, seat, L) => { const b = BOATS.find(q => q.name === name); if (!b) return; let w = 0; b.spec.seat = seat; NAH.typen.set(b, { name, sitz: name + " 2", bau, farbe: 0, L, spin: q => dt => { w += ((b.on ? b.st || 0 : 0) - w) * Math.min(1, dt * 4); q.ruder(w); q.schraube(dt * b.v * 2); } }); };
  B("Boot", () => buildBoot2.T(), [0.93, 0.82], 6.6); B("Schnellboot", () => buildSchnellboot2.T(), [0.29, 0.53], 8.3); B("U-Boot", () => buildUBoot2.T(), [-5.75, -0.48], 16.5);
  for (const v of VEH) if (v.circ && v.circ.length !== v.spec.pts.length) { for (const c of v.circ) c[2] = 0; v.circ = null; }   // Kollisionskreise neu anlegen, wenn die feine Fassung mehr oder weniger davon hat
  NAH.jet = { name: "Kampfjet", sitz: "Kampfjet 2", bau: () => buildJet2.T(), farbe: 0, L: 19 };
  FLA2.boden = (x, z, y) => { const g = groundAt(x, z, y); return Number.isFinite(g) ? g : y - 2; }; }
// Fluggeraete melden sich beim Laden ihrer Datei selbst (cougar2.js cg2Spaeter, the-bat2.js, kampfheli2.js, polizeiheli2.js): F = Geraet im Spiel, [f, ...a] = Baufunktion, o = Abweichungen (Kamera, Kollision),
// felder(b) = Teile fuer F, pose = Bewegung der feinen Fassung (die einfache behaelt ihre). Rueckgabe F
function nahFlug(F, [f, ...a], { pose, spec, ...o }, felder, L = 13) { Object.assign(F, o); NAH.typen.set(F, { name: F.name, sitz: F.name.replace("Transporthelikopter ", "") + " 2", bau: () => f.T(...a), farbe: 0, L, pose, felder }); return F; }

// ---- Modelle: Vorlage je Typ, Kopien ----
const nahNix = () => {};
const nahStoff = m => { const k = m.clone(); for (const f of ["onBeforeCompile", "customProgramCacheKey"]) if (Object.hasOwn(m, f)) k[f] = m[f]; return k; };
const nahNetze = (g, f) => g.traverse(o => { if (o.isMesh || o.isSprite) f(o); });
// Anzielen (tore.js, 14 m) rechnet mit der einfachen Fassung: 100 000 Dreiecke je Bild waeren zu viel
function nahStrahl(g, o) { nahNetze(g, m => { m.raycast = nahNix; }); g.raycast = (R, T) => { const f = o.nah && o.nah.fern && o.nah.fern.g; if (!f) return; f.position.copy(g.position); f.quaternion.copy(g.quaternion); f.updateMatrixWorld(true); const h = R.intersectObject(f, true)[0]; if (h) T.push({ ...h, object: g }); }; }
// Kopie des Originals: Netze gemeinsam, Lack und Leuchten eigen, Ruhelage; ohne Flammen, Lenkrad und Anzeigen stehen still
function nahKopie(V) { const A = V.b, tot = !!A.g.userData.kohle, gaeste = [], glut = A.glut ? A.glut.k : 0; if (glut) A.glut(0);   // Terzo: die Kopie steht, ihre Raeder gluehen nicht
  if (tot) vehKohle(A.g, false); A.g.traverse(o => { if (o.userData.gast) gaeste.push([o, o.parent]); }); for (const [o] of gaeste) o.removeFromParent();   // wer im Original sitzt (sitzen.js), sitzt nicht auch in der Kopie
  const g = A.g.clone(true), P = new Map(), Ms = new Map(), eigen = m => Ms.get(m) || Ms.set(m, nahStoff(m)).get(m); (function paar(a, b) { P.set(a, b); a.children.forEach((c, i) => paar(c, b.children[i])); })(A.g, g);
  const neu = x => !x || typeof x !== "object" ? x : x.isObject3D ? P.get(x) || x : x.isMaterial ? eigen(x) : Array.isArray(x) ? x.map(neu) : Object.getPrototypeOf(x) === Object.prototype ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, neu(v)])) : x, b = {};
  for (const [k, v] of Object.entries(A)) if (typeof v !== "function" && k !== "flame" && k !== "flames") b[k] = neu(v); for (const m of [...V.lack, ...(V.licht ? V.licht.M : []), ...(V.glut ? V.glut.M : [])]) eigen(m);
  for (const [a, k] of P) { if (!a.material) continue; const licht = m => m.userData.env0 || m.userData.em; if (Object.hasOwn(a, "onBeforeRender") && a.onBeforeRender !== mbLicht) [].concat(a.material).forEach(eigen); k.material = Array.isArray(a.material) ? a.material.map(m => Ms.get(m) || m) : Ms.get(a.material) || a.material; if ([].concat(a.material).some(licht)) k.onBeforeRender = mbLicht; }
  for (const [a, p, q, s, v] of V.ruhe) { const k = P.get(a); k.position.copy(p); k.quaternion.copy(q); k.scale.copy(s); k.visible = v; } for (const f of V.flammen) for (const o of [f, f.bild]) P.get(o).removeFromParent();
  if (A.flames) b.flames = []; for (const n of NAH_TUER) if (A[n]) b[n] = k => { A[n](k); for (const a of V.tuerTeile[n]) { const c = P.get(a); c.position.copy(a.position); c.quaternion.copy(a.quaternion); } const h = V.S.halter; A[n](!h ? 0 : n === "heckTuer" ? (h.raub ? h.raub.auf : 0) : nahWeich(h.tuerK)); };   // Kopie: das Original kurz stellen, Lage uebernehmen, zurueck
  if (V.licht) b.licht = nahLichtKopie(V, P, Ms); if (glut) A.glut(glut);
  for (const [o, p] of gaeste) p.add(o); if (tot) vehKohle(A.g, true); return { b, V, kopie: true, halter: null, lack: V.lack.map(m => Ms.get(m)), lichtK: V.S.lichtK }; }
const NAH_TUER = ["tueren", "heckTuer"];   // Baufunktionen liefern tueren(k) (gehen zu Fuss auf) oder heckTuer(k) (Geldtransporter, nur beim Ueberfall)
const nahWeich = (k = 0) => k * k * (3 - 2 * k);
// Hoehe der Dachunterseite ueber dem Fahrersitz (Strahl vom Augenpunkt nach oben) oder null: nur fuer Fahrzeuge ohne Eintrag in SITZE (sitzen.js)
function nahDach(g, [x, y, z]) { const R = new THREE.Raycaster(new THREE.Vector3(x, y - 0.02, z), new THREE.Vector3(0, 1, 0), 0, 1.3); let d = null; g.updateMatrixWorld(true); nahNetze(g, o => { if (!o.isMesh || o.isInstancedMesh || !o.visible || o.material.isShaderMaterial) return; const M = [].concat(o.material), s = M.map(m => m.side), H = []; for (const m of M) m.side = THREE.DoubleSide; o.raycast(R, H); M.forEach((m, i) => { m.side = s[i]; }); for (const h of H) if (d === null || h.distance < d) d = h.distance; }); return d === null ? null : y - 0.02 + d; }
// Vorlage fertig: Ruhelage merken, Lack und Tuerteile suchen
function nahVorlage(key, typ, b) { const V = { key, typ, b, kopien: [], lack: [], ruhe: [], flammen: [b.flame, ...(b.flames || [])].filter(f => f && f.bild), tuerTeile: {}, t: performance.now() }; const L = new Set(); b.g.traverse(o => { V.ruhe.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone(), o.visible]); for (const m of [].concat(o.material || [])) if (m.userData.lack) L.add(m); }); V.lack = [...L];
  for (const n of NAH_TUER) if (b[n]) { b[n](1); V.tuerTeile[n] = V.ruhe.filter(([o, p, q]) => !o.position.equals(p) || !o.quaternion.equals(q)).map(r => r[0]); b[n](0); }
  if (typeof b.licht === "function") V.licht = nahStellt(b, b.licht); if (b.glut) { V.glut = nahStellt(b, b.glut); b.glut(0); }
  if (typ.spec && typ.spec.seat && !typ.spec.bike && SITZE[typ.sitz] === undefined) V.dach = nahDach(b.g, typ.spec.seat); V.S = { b, V, kopie: false, halter: null, lack: V.lack, lichtK: 1 }; return V; }
// ---- Licht (Nicolas 2026-12-28: "auch mit licht an und aus, in zukunft alle neuen fahrzeuge mit lichtfunktion") ----
// Die Baufunktion liefert licht(k), k = 1 an, 0 aus. Im Spiel an, solange jemand faehrt, geparkt aus; beim Fahren schaltet Taste O um (bedienung.js). Busse und Transporter im Verkehr fahren immer mit Licht.
// nahStellt sucht einmal heraus, welche Materialien und Teile fn(k) stellt (licht, beim Terzo auch glut): Kopien bekommen davon eigene, sonst ginge am parkierten Zwilling das Licht mit an
const nahStand = m => [m.visible, m.opacity, m.emissiveIntensity, m.envMapIntensity, m.color && m.color.toArray(), m.emissive && m.emissive.toArray(), m.userData.em].join();
function nahStellt(b, fn) { const M = new Set(), T = []; b.g.traverse(o => { T.push(o); for (const m of [].concat(o.material || [])) M.add(m); }); const L = [...M], s = k => { fn(k); return [L.map(nahStand), T.map(o => o.visible)]; }, a = s(0), e = s(1); return { M: L.filter((m, i) => a[0][i] !== e[0][i]), T: T.filter((o, i) => a[1][i] !== e[1][i]) }; }
// Licht einer Kopie: das Original kurz stellen, Leuchten uebernehmen, zurueck
const nahLichtKopie = (V, P, Ms) => k => { V.b.licht(k); for (const m of V.licht.M) { const c = Ms.get(m); for (const f of ["visible", "opacity", "emissiveIntensity", "envMapIntensity"]) if (f in m) c[f] = m[f]; if (m.color) c.color.copy(m.color); if (m.emissive) c.emissive.copy(m.emissive); if (m.userData.em) c.userData.em = [...m.userData.em]; } for (const o of V.licht.T) P.get(o).visible = o.visible; V.b.licht(V.S.lichtK); };
const nahHatLicht = o => !!(o && o.nah && o.nah.S && typeof o.nah.S.b.licht === "function");
function nahLichter() { for (const o of NAH.an) { if (!nahHatLicht(o)) continue; const S = o.nah.S; if (!o.on) o.lichtAus = false; const k = o.nah.art === "bus" || (!o.dead && !o.lichtAus && (o.on || Math.abs(o.v || 0) > 0.5)) ? 1 : 0; if (S.lichtK !== k) { S.lichtK = k; S.b.licht(k); } }
  const da = nahHatLicht(CAR && CAR.on ? CAR : BOAT.on ? BOAT : null); if (da !== NAH.lichtDa) document.body.classList.toggle("licht", NAH.lichtDa = da); }   // Handy: Knopf "Licht" nur, wenn es etwas zu schalten gibt
function nahLichtTaste(o) { if (!nahHatLicht(o)) return toast(NAH.stufe ? "Bei diesem Fahrzeug lässt sich das Licht nicht schalten" : "Licht schalten geht nur mit feinen Fahrzeugen (Einstellungen, Fahrzeuge in der Nähe)"); o.lichtAus = !o.lichtAus; toast(o.lichtAus ? "Licht aus" : "Licht an"); }
// Vorrat begrenzen: am laengsten nicht gebrauchte Vorlagen ohne Fahrzeug weggeben
function nahAufraeumen() { const L = [...NAH.vorlagen.values()].filter(V => !V.S.halter && !V.kopien.some(k => k.halter)).sort((a, b) => a.t - b.t); while (NAH.vorlagen.size > NAH.STUFEN[NAH.stufe].VORRAT && L.length) { const V = L.shift(); NAH.vorlagen.delete(V.key); const noch = new Set(); for (const W of NAH.vorlagen.values()) nahNetze(W.b.g, o => [].concat(o.material).forEach(m => noch.add(m)));
  nahNetze(V.b.g, o => { if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material)) if (!noch.has(m)) { for (const k in m) if (m[k] && m[k].isTexture && k !== "envMap") m[k].dispose(); m.dispose(); } }); for (const S of V.kopien) nahNetze(S.b.g, o => { for (const m of [].concat(o.material)) if (!noch.has(m)) m.dispose(); }); } }

// ---- Bauen, ueber viele Bilder verteilt ----
// job: G = Generator, fertig(b) = was danach geschieht. ruhig (Maus und Tasten still) = mehr Zeit je Bild
function nahAuftrag(key, G, fertig) { NAH.job = { key, G, fertig, phase: 0 }; }
function nahBauen() { const J = NAH.job; if (!J) return; const t0 = performance.now(), zeit = t0 - NAH.eingabe > 500 ? 9 : 4;
  if (J.phase === 0) { OF_HINTEN.an = true; try { do { const r = J.G.next(); if (r.done) { J.b = r.value; J.phase = 1; break; } } while (performance.now() - t0 < zeit); } finally { OF_HINTEN.an = false; } return; }
  if (J.phase === 1) { if (OF_HINTEN.offen) return;   // Reliefkarten rechnen noch
    J.netze = []; J.bilder = new Set(); nahNetze(J.b.g, o => { if (o.isMesh) J.netze.push([o, o.visible, o.frustumCulled]); for (const m of [].concat(o.material)) for (const k in m) if (m[k] && m[k].isTexture && k !== "envMap" && !m[k].isRenderTargetTexture) J.bilder.add(m[k]); }); J.bilder = [...J.bilder]; J.phase = 2; return; }
  if (J.phase === 2) { while (J.bilder.length) { renderer.initTexture(J.bilder.pop()); if (performance.now() - t0 > zeit * 0.6) return; }
    J.szene = new THREE.Scene(); J.szene.add(J.b.g); J.phase = 3; const weiter = () => { J.phase = 4; for (const n of J.netze) { n[0].visible = false; n[0].frustumCulled = false; } }; if (renderer.compileAsync) renderer.compileAsync(J.szene, camera, scene).then(weiter, weiter); else { renderer.compile(J.szene, camera, scene); weiter(); } return; }
  if (J.phase === 4) { const teil = J.netze.splice(0, 8), rt = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, soll = renderer.shadowMap.needsUpdate; for (const n of teil) n[0].visible = true;   // Netze unsichtbar in ein 1x1-Ziel zeichnen (wie bereiche.js): laedt die Punkte auf die Karte
    renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false; J.szene.overrideMaterial = AREA_UPM; try { renderer.setRenderTarget(AREA_RT); renderer.render(J.szene, camera); } finally { renderer.setRenderTarget(rt); renderer.shadowMap.autoUpdate = auto; renderer.shadowMap.needsUpdate = soll; } (J.hoch ||= []).push(...teil); for (const n of teil) n[0].visible = false;
    if (J.netze.length) return; for (const [o, v, f] of J.hoch) { o.visible = v; o.frustumCulled = f; } J.szene.remove(J.b.g); NAH.job = null; NAH.gebaut++; J.fertig(J.b); } }
function nahBestellen(typ, key, c) { if (typ.kaputt) return; nahAuftrag(key, typ.bau(c), b => { NAH.vorlagen.set(key, nahVorlage(key, typ, b)); nahAufraeumen(); }); NAH.job.typ = typ; }

// ---- Tauschen ----
const NAH_VEH = { wheels: "wheels", jetM: "jetM", flame: "flame", beacon: "beacon", monitor: "monitor", dumpG: "dump", turret: "turret", gun: "gun", gunMin: "gunMin", wheelGlow: "wheelGlow", folds: "folds", glowM: "glowM", tueren: "tueren", amBoden: "amBoden" }, NAH_JET = ["stabs", "gear", "wheels", "flames", "glowM", "klappen", "ruder"], NAH_FLY = ["rotors", "fans", "legs", "gear", "thrustM", "lichter", "pose", "cg2", "tb2"];
// Felder des Halters fuer das feine Modell b
function nahFelder(H, b) { if (H.art === "bus") return { g: b.g }; if (H.art === "boot") return { g: b.g, spin: H.typ.spin(b) }; if (H.art === "veh") return Object.assign({ g: b.g }, ...Object.entries(NAH_VEH).map(([k, f]) => ({ [k]: b[f] || null }))); if (H.art === "jet") return Object.assign({ g: b.g }, ...NAH_JET.map(k => ({ [k]: b[k] || null }))); return { ...H.typ.felder(b), pose: H.typ.pose }; }
function nahHalter(o, art, typ) { const H = o.nah = { art, typ, S: null, fern: { g: o.g } }; if (art === "veh") for (const k in NAH_VEH) H.fern[k] = o[k] || null; else if (art === "jet") for (const k of NAH_JET) H.fern[k] = o[k]; else if (art === "boot") H.fern.spin = o.spin || null; else if (art === "fly") { for (const k of NAH_FLY) H.fern[k] = o[k]; if (o.licht) H.fernLicht = { sw: o.licht.sw, swP: o.licht.swP, glas: o.licht.glas }; if (o.waffen) H.fernWaffen = { turm: o.waffen.turm, rohr: o.waffen.rohr, mund: o.waffen.mund, starts: o.waffen.starts }; } return H; }
function nahTausch(o, S) { if (o.fe) federRuhe(o.wheels, o.amBoden); const H = o.nah, alt = o.g, F = S ? nahFelder(H, S.b) : H.fern, neu = F.g, dreh = (o.wheels || []).map(w => w.spin.rotation.x); if (H.S) nahFrei(H.S); H.S = S; if (S) { S.halter = o; S.V.t = performance.now(); if (H.typ.farbe === 1) for (const m of S.lack) m.color.copy(H.typ.ton(o.color ?? 0x16181b)); nahStrahl(neu, o); neu.userData.dynamic = neu.userData.noLift = true; NAH.an.add(o); } else NAH.an.delete(o);
  if (H.art === "bus") { for (const c of H.fernK) c.visible = !S; if (H.nahG) o.g.remove(H.nahG); H.nahG = S ? neu : null; if (S) { neu.position.set(0, 0, 0); neu.quaternion.identity(); neu.visible = true; o.g.add(neu); } if (o.wheels) o.wheels = S ? S.b.wheels : H.fernR; if (o.raub) gbusHeck(o); return; }
  if (alt !== neu) { neu.position.copy(alt.position); neu.quaternion.copy(alt.quaternion); neu.visible = alt.visible; const p = alt.parent; if (p) { p.remove(alt); p.add(neu); } }
  Object.assign(o, F); o.dach = S ? S.V.dach : null; (o.wheels || []).forEach((w, i) => { if (dreh[i] !== undefined) w.spin.rotation.x = dreh[i]; }); vehKohle(neu, !!o.dead); if (typeof FAHRER !== "undefined" && FAHRER.car === o) FAHRER.car = null;   // Figur setzt sich im naechsten Bild ins neue Modell
  if (H.art === "fly") { if (o.licht) Object.assign(o.licht, S ? { sw: S.b.sw, swP: S.b.swP, glas: S.b.swGlas } : H.fernLicht); if (o.waffen) Object.assign(o.waffen, S ? { turm: S.b.turm, rohr: S.b.rohr, mund: S.b.mund, starts: S.b.starts } : H.fernWaffen); batPose(o, 0); }
  else if (H.art === "jet") jetPose(o, 0); else if (H.art === "boot") boatPose(o, 0); else { if (o.scheibenWeg) { o.scheibenWeg = false; scheibenAus(o, true); } if (o.tueren && o.tuerK) o.tueren(nahWeich(o.tuerK)); if (o.dead) { o.g.updateMatrixWorld(true); return; } const c = CAR; CAR = o; carPose(0); CAR = c; } }
// Modell freigeben: heil, Scheiben sichtbar, Tueren zu, Flamme aus
function nahFrei(S) { const b = S.b; S.halter = null; S.V.t = performance.now(); vehKohle(b.g, false); nahNetze(b.g, o => { if (o.material.userData && o.material.userData.glas) o.visible = true; }); for (const n of NAH_TUER) if (b[n]) b[n](0); if (b.flame) b.flame.visible = false; for (const w of b.wheels || []) if (w.front) w.piv.rotation.y = 0; federRuhe(b.wheels, b.amBoden); }
function nahAn(o, V) { const H = o.nah; if (H.S && H.S.V === V && (!o.on || !H.S.kopie)) return; let S = null;
  if (!V.S.halter) S = V.S; else if (o.on && V.S.halter !== o) { const w = V.S.halter; nahTausch(w, nahFreieKopie(V)); S = V.S; }   // gefahren wird das Original, wer es hatte, bekommt eine Kopie
  nahTausch(o, S || nahFreieKopie(V)); }
const nahFreieKopie = V => { let S = V.kopien.find(k => !k.halter); if (!S) V.kopien.push(S = nahKopie(V)); return S; };

// ---- je Bild (schleife.js) ----
function nahFrame(dt) { if (!NAH.da) { if (!NAH.laedt && NAH.stufe && !$("loading") && !TILES.startup) nahLaden(); return; }
  { const J = NAH.job; try { nahBauen(); } catch (e) { console.error("Feine Fassung", J && J.key, e); if (J && J.typ) J.typ.kaputt = true; NAH.job = null; OF_HINTEN.an = false; } }   // Bau misslungen: dieser Typ bleibt einfach
  nahTueren(dt); nahLichter(); if (++NAH.tick % 8 && !(CAR && CAR.on && CAR.nah && CAR.nah.S && CAR.nah.S.kopie)) return; const Q = NAH.STUFEN[NAH.stufe], p = camera.position, L = [];
  const dazu = (o, art, typ, x, y, z) => { if (!typ || typ.kaputt) return; const H = o.nah || nahHalter(o, art, typ), d = o.on ? 0 : Math.hypot(x - p.x, z - p.z, (y - p.y) * 3) - typ.L / 2, R = Q.R * (0.7 + typ.L / 15); if (d < R + 18 || H.S) L.push({ o, H, d, R, k: d / R }); };   // Hoehe zaehlt dreifach: die Tiefgarage unter dem Rondell ist nicht nah
  if (Q.MAX) { for (const v of VEH) if (!v.lazy && v.g.visible) dazu(v, "veh", NAH.typen.get(v.spec), v.x, v.y, v.z); for (const F of FLYS) if (F.g.visible) dazu(F, "fly", NAH.typen.get(F), F.x, F.y, F.z); for (const J of JETS) dazu(J, "jet", NAH.jet, J.x, J.y - 1.5, J.z); for (const b of BOATS) if (b.g.visible) dazu(b, "boot", NAH.typen.get(b), b.x, b.y ?? SEA_Y, b.z);
    if (typeof GBUS !== "undefined") for (const b of [...GBUS.buses, ...(GBUS.stehtB || [])]) if (b.g.visible) { const g = b.g.position; if (!b.nah) { nahHalter(b, "bus", b.tr ? b.tr.name === "Gefangenentransporter" ? NAH.van : NAH.geld : NAH.bus); b.nah.fernK = b.fern; b.nah.fernR = b.wheels; } dazu(b, "bus", b.nah.typ, g.x, g.y, g.z); } }
  L.sort((a, b) => a.k - b.k); const drin = new Set(L.map(e => e.o)); for (const o of [...NAH.an]) if (!drin.has(o)) nahTausch(o, null);
  let bestellt = !!NAH.job; L.forEach((e, i) => { const { o, H, d, R } = e; if (H.S && ((d > R * 1.2 && !o.on) || i >= Q.MAX + 2)) { nahTausch(o, null); return; } const c = H.typ.farbe ? o.color ?? 0x16181b : 0, key = H.typ.name + (H.typ.farbe === 2 ? c : ""), V = NAH.vorlagen.get(key);
    if (V) { V.t = performance.now(); if (H.S ? o.on && H.S.kopie : d < R && i < Q.MAX) nahAn(o, V); } else if (!bestellt && i < Q.MAX + 2) { bestellt = true; nahBestellen(H.typ, key, c); } });
  if (!bestellt && NAH.warten.length) { const w = NAH.warten.shift(); nahAuftrag(w.key, w.G(), w.fertig); } }
// Tueren (Aventador; Police Van hinten) gehen auf, wenn man zu Fuss daneben steht, wie in der Werkstatt (tuerNah, modelle.js)
function nahTueren(dt) { for (const o of NAH.an) { if (!o.tueren || o.dead) continue; const s = !o.on && walking && !ghost && !(CAR && CAR.on) && Math.abs(player.pos.y - o.y) < 2 && tuerNah(o, player.pos.x, player.pos.z) ? 1 : 0, k = o.tuerK || 0; if (k === s) continue; o.tuerK = s > k ? Math.min(1, k + dt / 1.5) : Math.max(0, k - dt / 1.2); o.tueren(nahWeich(o.tuerK)); } }
// Bauplan fuer ein Vorschaubild ("car:<Katalogschluessel>:<Farbe>", ui/vorschau.js) oder null = einfache Fassung
function nahBild(key) { const [art, k, c] = key.split(":"); if (art !== "car" || !NAH.da || !NAH.stufe || !HANDY_CAT[k]) return null; const typ = NAH.typen.get(HANDY_CAT[k].spec()); return typ && !typ.kaputt ? typ.bau(+c) : null; }
// Einstellung; einfach = alle feinen Modelle weg
function nahStufe(n) { NAH.stufe = Math.max(0, Math.min(2, n)); try { localStorage.setItem("wm-nah", String(NAH.stufe)); } catch (e) {} if (!NAH.stufe) for (const o of [...NAH.an]) nahTausch(o, null); if (NAH.da) nahAufraeumen(); }
