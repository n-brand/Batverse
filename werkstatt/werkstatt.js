// Batverse – Werkstatt: genau ein Objekt auf einer flachen Platte (Umbau Nicolas 2026-12-28: "stellt immer nur genau ein werkstatt objekt dar, wenn man etwas anderes auswaehlt soll das vorherige wieder entladen werden").
// Beim Oeffnen laedt nur dieser Kern (WK_KERN in liste.js). Ein Objekt holt beim Auswaehlen genau seine Dateien (teile.js, erzeugt von tools/showroom-teile.js), wird gebaut und beim Wechsel wieder weggeworfen:
// Netze, Bilder und Materialien von der Grafikkarte, das Modell aus dem Speicher. Orte und Haeuser haben viel eigenen Zustand, nach ihnen laedt die Seite mit dem neuen Objekt frisch.
// Klassisches Skript nach ../js/kern/basis.js, ../js/fahrzeuge/modelle.js, flug-shim.js, motorton.js, boden.js, liste.js, teile.js, orte.js (gemeinsamer globaler Bereich: scene, camera, controls, renderer, sun, M ...).
// Fahren hier bewusst einfach (Einspurmodell auf ebenem Boden): zum Ansehen der Modelle in Bewegung, Raeder, Lenkung, Groesse.
"use strict";
// ---------- Szene ----------
scene.fog = new THREE.Fog(SKY_DAY.clone(), 250, 900);
camera.far = 1500; camera.updateProjectionMatrix();
controls.maxDistance = 400; controls.minDistance = 1;
const PERSON = Object.assign(player, { vy: 0, pitch: -0.08, ground: true, aim: null, EYE: 1.62, R: 0.3 });   // dasselbe player-Objekt wie im Spiel (person.js, waffen.js); hier, weil auch Orte danach fragen
const PROJEKT = { x: 0, z: 0, h: 0 }; let projektG = new THREE.Group();   // Geraet, das gerade dasteht (geraete.js): Automaten, Tresore, Tisch; Ziel fuer Rechtsklick und Stoss in person.js
const gates = []; let night = 0, ghost = false;
// Alle Objekte: Fahrzeuge bringen ihren Bauplan in teile.js mit, Orte und Geraete in orte.js und geraete.js
const OBJEKTE = WKT.objekte.map(([name, art, d, bau, spec]) => ({ name, art, d: d.map(i => WKT.dateien[i]), ...(art === "flug" ? { flug: bau } : bau ? { bau, spec } : { bau: WK_ORTE[name].bau, vor: WK_ORTE[name].vor }) })).sort((a, b) => a.name.localeCompare(b.name, "de", { numeric: true, sensitivity: "base" }));
const istJet = F => typeof JETS !== "undefined" && JETS.includes(F);

// ---------- Fluggeraete ----------
const FLUG = { jet: () => JETS[0], jet2: () => JETS[1], bat: () => BAT_FLY, bat2: () => BAT2, heli: () => HELI, cougar: () => COUGAR, cougar2: () => COUGAR2, schulheli: () => SCHULHELI, schulheli2: () => SCHULHELI2, privatheli: () => PRIVATHELI, kampfheli: () => KAMPFHELI, kampfheli2: () => KAMPFHELI2, heli2: () => HELI2 };
function flugReset(F) { if (istJet(F)) return jetReset(F); Object.assign(F, { ...F.home, vx: 0, vy: 0, vz: 0, pitch: 0, roll: 0, pitchv: 0, rollv: 0, gearT: 0 }); player.yaw = F.h; batPose(F, 0); toast(F.name + " zurück am Start"); }

// the-bat.js, militaer.js, heli.js und jet.js stellen ihre Geraete schon beim Laden an den Platz im Spiel. Mit dem Fahrer oder der Person kamen sie mit, The Bat lag danach bei jedem Objekt unter der Platte
// (Nicolas 2026-12-28: "warum wenn ich auf baustelle bin ist unter der platte das flug batmobil the bat?"). Darum nach jedem Laden: nur das gewaehlte Geraet darf in der Szene stehen
function fremdesWeg(F = AKT && AKT.F) { for (const q of [...(typeof FLYS !== "undefined" ? FLYS : []), ...(typeof JETS !== "undefined" ? JETS : [])]) if (q !== F) { if (q.g.parent) q.g.removeFromParent(); for (const c of q.circ || []) c[2] = 0; } }   // samt Kollisionskreisen: beide Jets stehen auf der Plattenmitte, der nicht gewaehlte hielt den anderen fest
{ const laden = window.paket; window.paket = n => laden(n).then(r => { fremdesWeg(); return r; }); }

// ---------- Objekt laden und entladen ----------
const START = { x: 0, z: 0, h: -Math.PI / 2 };   // Mitte der Platte, Front nach Osten (+x)
let AKT = null;   // { m, g, wheels, spec, x, z, h, v, steer, size }; bei Orten und Geraeten { m, g, ort: D, size }
const $info = $("info"), $speed = $("speed"), $nitro = $("nitro"), fmt = v => String(Math.round(v * 100) / 100).replace(".", ",");
const note = t => "<div class=\"note\">" + t + "</div>", masse = s => `<tr><td>Länge</td><td>${fmt(s.z)} m</td></tr><tr><td>Breite</td><td>${fmt(s.x)} m</td></tr><tr><td>Höhe</td><td>${fmt(s.y)} m</td></tr>`;
// Alles aus dem Speicher der Grafikkarte: Netze, Bilder (ausser den gemeinsamen Spiegelungen) und Materialien. Gemeinsam benutzte Vorlagen legt three.js beim naechsten Gebrauch selbst wieder an
function wegwerfen(g) { const M = new Set(), T = new Set(); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); for (const m of [].concat(o.material || [])) M.add(m); if (o.isLight && o.shadow && o.shadow.map) o.shadow.dispose(); });
  for (const m of M) { for (const k in m) if (m[k] && m[k].isTexture && k !== "envMap" && !m[k].isRenderTargetTexture) T.add(m[k]); m.dispose(); } for (const t of T) t.dispose(); }
function weg() { innenAus(); $nitro.hidden = true; world.userData.car.leave(); if (typeof fahrerWeg === "function") fahrerWeg(); if (!AKT) return; engineStop(true); scene.remove(AKT.g); wegwerfen(AKT.g); AKT = null; WK_SCHRITT = null; gates.length = 0; }
const WAHL = { nr: 0, name: "", laeuft: null }, WK_HANDY = matchMedia("(max-width: 680px), (max-height: 500px) and (pointer: coarse)");   // WK_HANDY: das Menue ist zugeklappt (index.html), darum kommen Ladehinweise als Meldung
const wkFinde = n => OBJEKTE.find(o => o.name === n) || (n && OBJEKTE.find(o => o.name.startsWith(n + " ("))) || null;   // "Rabe" findet auch "Rabe (Motorrad)"
// Objekt zeigen: alten Inhalt weg, Dateien holen, bauen, Infotafel, Kamera. Nach einem Ort laedt die Seite neu (dann ist auch dessen Speicher ganz frei)
async function zeigen(name, { still = false } = {}) { const O = wkFinde(name) || (GRUPPEN.find(g => g.b === name) || GRUPPEN.find(g => g.b === "Tumbler")).neu.O, nr = ++WAHL.nr, war = modus; auswahl(O); merken(O.name);
  if (AKT && AKT.aufOrt) ortZurueck(); if (AKT && AKT.ort && AKT.m !== O) { try { sessionStorage.setItem("wk-modus", war === "drive" ? "orbit" : war); } catch (e) {} location.reload(); return null; }
  if (war === "drive" || war === "spin") setModus("orbit"); weg(); $info.innerHTML = note("Wird geladen …"); if (WK_HANDY.matches) { toast(O.name + " wird geladen …"); clearTimeout(toast.t); } const t0 = performance.now(); await malen();
  try { if (O.vor) O.vor(); await holen(O.d); fremdesWeg(null); if (nr !== WAHL.nr) return null; const t1 = performance.now(); $info.innerHTML = note("Wird gebaut …"); await malen(); if (nr !== WAHL.nr) return null;
    if (O.art === "ort" || O.art === "geraet") await ortZeigen(O); else if (O.art === "flug") flugZeigen(O); else autoZeigen(O);
    WAHL.ms = [Math.round(t1 - t0), Math.round(performance.now() - t1)]; if (WK_HANDY.matches) $("toast").hidden = true; } catch (e) { console.error(O.name + ":", e); if (WK_HANDY.matches) toast(O.name + " lässt sich nicht bauen"); weg(); plattenLegen(); $info.innerHTML = note(O.name + " lässt sich nicht bauen: " + String(e.message || e)); return null; }
  if (modus === "person" && typeof personStart === "function") personStart(); if (!still) tonAn(); return AKT; }
const malen = () => new Promise(r => { let da = false; const f = () => { if (!da) { da = true; r(); } }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 60); });   // einmal zeichnen lassen, bevor es rechnet
function merken(n) { WAHL.name = n; try { localStorage.setItem("werkstatt-objekt", n); } catch (e) {} history.replaceState(null, "", "#" + encodeURIComponent(n)); document.title = n + " – Werkstatt"; }
const schatten = g => g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
function kameraAuf(x, y, z, s) { controls.target.set(x, y, z); camera.position.set(x + s.z * 0.95 + 1.3, s.y + 1.1 + s.z * 0.12, z + s.z * 1.1 + 1.3); controls.update(); }
// Nummernschilder: Vorgabe eingeblendet, der Knopf gilt auch fuer die naechsten Fahrzeuge, bis die Seite neu geladen wird (Kennzeichnung mbSchild in modellbau.js; der Showroom zeigt nie welche)
let SCHILD_AN = true;
// Fahrzeug oder Motorrad
function autoMachen(O) { const r = O.bau(), b = r.isObject3D ? { g: r } : r, s = O.spec ? O.spec() : {}; schatten(b.g); scene.add(b.g); b.g.rotation.set(0, 0, 0); b.g.position.set(0, 0, 0); b.g.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(b.g), size = box.getSize(new THREE.Vector3());
  const A0 = { m: O, g: b.g, wheels: b.wheels || [], spec: s, x: START.x, z: START.z, h: START.h, v: 0, steer: 0, size, lean: parkLage(s), turret: b.turret && b.gun ? b.turret : null, gun: b.gun, gunMin: b.gunMin, beacon: b.beacon || null, monitor: b.monitor || null, dumpG: b.dump || null,
    y: 0, vy: 0, air: false, pitch: 0, roll: 0, wheelGlow: b.wheelGlow || null, folds: b.folds || null, glowM: b.glowM || null, amBoden: b.amBoden || null, fold: 0, hoverWant: false, flying: false, hPrev: false, jetM: b.jetM || null, flame: b.flame || null, jet: 0, boostE: 1, boostT: 0, boostOn: false, spPrev: false, licht: b.licht || null, tueren: b.tueren || null, tuerAuf: false, tuerK: 0, extras: extrasVon(b), kofferVorne: !!b.kofferVorne, innen: b.innen || null };   // Sprung/Nitro wie im Spiel
  A0.schildAn = SCHILD_AN && !s.ohneSchild; A0.schilder = mbSchilder(b.g, A0.schildAn);   // ohneSchild in der SPEC: steht zuerst ohne da (BMW M4)
  if (A0.gun) A0.gun.userData.z0 = A0.gun.position.z;
  A0.foldPose = () => { const A = AKT; if (!A.folds) return; const f = A.fold, e = f * f * (3 - 2 * f); for (const q of A.folds) q.g.rotation.z = -q.sd * Math.PI / 2 * e; if (A.glowM) A.glowM.opacity = e * (0.55 + 0.2 * Math.sin(performance.now() / 1000 * 9)); };
  return [A0, b]; }
function autoZeigen(O) { const [A, b] = autoMachen(O), s = A.spec, size = A.size; AKT = A; try { localStorage.setItem("werkstatt-auto", O.name); } catch (e) {}   // dieses Auto faehrt auch an Orten (fahrorte.js)
  kYaw = START.h; kPitch = -0.12; ZOOM.z = ZOOM.t = 1; if (modus === "drive") { camera.fov = 70; camera.updateProjectionMatrix(); }
  setze(); sicht(); plattenLegen(0, 0, Math.max(size.x, size.z));
  $info.innerHTML = `<table>
    ${masse(size)}
    <tr><td>Radstand</td><td>${fmt(s.wb)} m</td></tr><tr><td>Spur</td><td>${s.track ? fmt(s.track) + " m" : "Zweirad"}</td></tr>
    <tr><td>Höchstgeschw.</td><td>${Math.round((s.maxF || s.maxN) * 3.6)} km/h</td></tr><tr><td>Beschleunigung</td><td>${fmt(s.acc)} m/s²</td></tr></table>${b.licht ? `<div class="note"><button type="button" data-licht>Licht aus</button></div>` : ""}${b.tueren ? `<div class="note"><button type="button" data-tuer>Türen öffnen</button> Zu Fuss gehen sie auf, wenn du daneben stehst.</div>` : ""}${Object.keys(AKT.extras).map(n => `<div class="note"><button type="button" data-extra="${n}">${EXTRAS[n][0]}</button></div>`).join("")}${b.innen ? `<div class="note"><button type="button" data-innen>Innen ansehen</button></div>` : ""}${AKT.schilder ? `<div class="note"><button type="button" data-schild>${schildText()}</button></div>` : ""}` + sitzNote(s.name);   // offene Punkte je Modell
  kameraAuf(AKT.x, size.y * 0.45, AKT.z, size); }
// Hubschrauber, Jet, The Bat: nur das gewaehlte Geraet steht da (die Dateien legen beim Laden auch ihre Geschwister an, die bleiben draussen)
function flugZeigen(O) { const F = FLUG[O.flug](), jet = istJet(F); fremdesWeg(F); if (!F.g.parent) scene.add(F.g); F.g.visible = true; schatten(F.g);
  if (jet) { Object.assign(F, { x: 0, z: 0, h: START.h }); if (F.home) Object.assign(F.home, { x: 0, z: 0, h: START.h }); if (F.safe) Object.assign(F.safe, { x: 0, z: 0, h: START.h }); jetReset(F); } else heliStand(F, 0, 0, 0, START.h);
  const r = F.g.rotation.clone(); F.g.rotation.set(0, 0, 0); F.g.updateMatrixWorld(true); const size = new THREE.Box3().setFromObject(F.g).getSize(new THREE.Vector3()); F.g.rotation.copy(r); F.g.updateMatrixWorld(true);
  AKT = { m: O, flug: O.flug, F, g: F.g, size, spec: {} }; sicht(); plattenLegen(0, 0, Math.max(size.x, size.z));
  $info.innerHTML = `<table>${masse(size)}
    ${jet ? `<tr><td>Abheben ab</td><td>${Math.round(JET_VS * 1.15 * 3.6)} km/h</td></tr><tr><td>Steuerung</td><td>W/S Schub, A/D rollen, Maus Nase</td></tr>` : `<tr><td>Höchstgeschw.</td><td>252 km/h</td></tr><tr><td>Steuerung</td><td>W/S, A/D, Leertaste/C</td></tr>`}</table>` + note("Flugphysik, Kamera und Ton wie im Spiel. V Kamera, R zurück an den Start.") + sitzNote(F.name);
  controls.target.set(0, 1, 0); camera.position.set(size.z * 0.9 + 6, size.y + 6, size.z * 1.1 + 6); controls.update(); }
// Ort, Haus, Figur oder Geraet (orte.js, geraete.js): bau() -> { g, schritt(dt), ziel, breite, von, licht, fuss, platte: false = eigener Boden, text }
async function ortZeigen(O) { const D = await O.bau(); if (!D.g.parent) scene.add(D.g); const box = wkKasten(D.g), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), Z = werkZahl(D.g);
  AKT = { m: O, g: D.g, ort: D, size, spec: {}, x: c.x, z: c.z, h: 0, v: 0, wheels: [] }; WK_SCHRITT = D.schritt || null; sicht(); plattenLegen(D.mitte ? D.mitte[0] : c.x, D.mitte ? D.mitte[1] : c.z, D.breit ?? Math.max(size.x, size.z), D.platte !== false, D.loch);
  const S = { ziel: [c.x, size.y > Math.max(size.x, size.z) ? c.y : Math.min(c.y, 12), c.z], breite: Math.max(size.x, size.z, size.y * 1.05) * 1.18, von: [0.3, 0.32, 1], ...D.sicht }, feld = innerWidth > 680 ? 344 : 0, d = S.breite / (0.828 * Math.max(0.55, (innerWidth - feld) / innerHeight)), v = new THREE.Vector3(...S.von).normalize(), T = new THREE.Vector3(...S.ziel);
  T.addScaledVector(new THREE.Vector3(v.z, 0, -v.x).normalize(), -0.414 * d * feld / innerHeight); if (!feld) T.y += 0.19 * d;   // so weit weg, dass "breite" Meter rechts neben dem Bedienfeld Platz haben; am Handy liegt es oben
  if (O.art === "ort") schauLicht(new THREE.Vector3(...S.ziel), S.licht || Math.max(14, Math.min(90, S.breite * 0.62))); controls.target.copy(T); camera.position.copy(T).addScaledVector(v, Math.max(1.6, d)); controls.update();
  $info.innerHTML = `<table>${masse(size)}<tr><td>Netze</td><td>${Z.netze}</td></tr><tr><td>Dreiecke</td><td>${Z.dreiecke >= 1e4 ? Math.round(Z.dreiecke / 1000) + " Tsd." : Z.dreiecke}</td></tr></table>` + note((D.text || "") + " <button type=\"button\" data-fuss>Zu Fuss hin</button>" + (D.fahrt || D.tier ? " <button type=\"button\" data-fahrt>" + (D.tier ? "Reiten" : "Hier fahren") + "</button>" : "") + (D.knoepfe || []).map((k, i) => ` <button type="button" data-knopf="${i}">${k.t}</button>`).join("")) + ortWahl(D); }
// Knopfreihen eines Orts: D.wahl = [{ name, L: [Texte], f: [Farbpunkte] oder leer, nr() = gewaehlt, nimm(k) }], D.knoepfe = [{ t, tu() }]
const ortWahl = D => (D.wahl || []).map((q, i) => `<div class="wahl"><b>${q.name}</b><div role="group" aria-label="${q.name}">${q.L.map((t, k) => `<button type="button" data-wahl="${i}" data-nr="${k}" aria-pressed="${k === q.nr()}">${q.f ? `<i style="background:${q.f[k]}"></i>` : ""}${t}</button>`).join("")}</div></div>`).join("");
$info.addEventListener("click", e => { const D = AKT && AKT.ort, b = e.target.closest?.("[data-wahl], [data-knopf]"); if (!D || !b) return; if (b.dataset.knopf) return D.knoepfe[+b.dataset.knopf].tu(); const q = D.wahl[+b.dataset.wahl]; q.nimm(+b.dataset.nr); for (const c of b.parentNode.children) c.setAttribute("aria-pressed", String(+c.dataset.nr === q.nr())); });
$info.addEventListener("click", e => { if (e.target.closest?.("[data-fuss]")) setModus("person"); if (e.target.closest?.("[data-fahrt]") && AKT && AKT.ort) setModus("drive"); });
// Fahrer ins Modell setzen (Nicolas 2026-12-26: Sitzposition je Fahrzeug): niemand, Bruce, Batman; bleibt beim Modellwechsel. Haltung aus sitzen.js, beim Fahren sitzt immer jemand am Steuer
const SITZ_WER = ["Fahrer hineinsetzen", "Batman hineinsetzen", "Fahrer herausnehmen"]; let SITZ_SCHAU = 0; try { localStorage.removeItem("werkstatt-fahrer"); } catch (e) {}   // beim Oeffnen sitzt niemand im Fahrzeug, erst nach dem Knopf (Nicolas 2026-12-30: "per default keine person drinsitzen - nur wenn man auf den button klickt")
const sitzNote = n => `<div class="note">${typeof SITZE !== "undefined" && SITZE[n] === null ? "Ohne Fahrer: " + (/Minotaurus/.test(n) ? "fährt unbemannt." : "die Scheiben sind undurchsichtig.") : `<button type="button" data-sitz>${SITZ_WER[SITZ_SCHAU]}</button>`}</div>`;
$info.addEventListener("click", e => { const b = e.target.closest?.("[data-sitz]"); if (!b) return; SITZ_SCHAU = (SITZ_SCHAU + 1) % 3; if (SITZ_SCHAU) paket("figur"); b.textContent = SITZ_WER[SITZ_SCHAU]; });
// Fluegeltueren (BMW i8, Nicolas 2026-12-26): der Bauplan liefert tueren(k), k = 0 zu .. 1 offen. Knopf in der Infotafel; zu Fuss gehen sie auf, wenn man daneben steht; beim Fahren sind sie zu
function tuerStep(dt) { const A = AKT; if (!A || !A.tueren) return; let s = A.tuerAuf ? 1 : 0; if (modus === "drive") s = 0;
  else if (modus === "person" && typeof PERSON !== "undefined" && tuerNah(A, PERSON.pos.x, PERSON.pos.z)) s = 1;
  if (A.tuerK === s) return; A.tuerK = s > A.tuerK ? Math.min(1, A.tuerK + dt / 1.5) : Math.max(0, A.tuerK - dt / 1.2); A.tueren(A.tuerK * A.tuerK * (3 - 2 * A.tuerK)); }
// Licht an und aus (Nicolas 2026-12-27, Revuelto 2: "licht kann an und aus sein"): Baufunktion liefert licht(k), k = 1 an, 0 aus
const schildText = () => "Nummernschild " + (AKT.schildAn ? "ausblenden" : "einblenden"); $info.addEventListener("click", e => { const b = e.target.closest?.("[data-schild]"); if (!b || !AKT || !AKT.g) return; SCHILD_AN = AKT.schildAn = !AKT.schildAn; mbSchilder(AKT.g, AKT.schildAn); b.textContent = schildText(); });
$info.addEventListener("click", e => { const b = e.target.closest?.("[data-licht]"); if (!b || !AKT || !AKT.licht) return; AKT.lichtAus = !AKT.lichtAus; AKT.licht(AKT.lichtAus ? 0 : 1); b.textContent = AKT.lichtAus ? "Licht an" : "Licht aus"; });
// Bewegliche Extras: der Bauplan liefert waffe(k) (Raketenboxen im Dach, Tumbler), luke(k) (Schiebedach als Tuer, Tumbler), schirm(k) (Bildschirm im Dachhimmel, BMW 7er) kofferraum(k) (BMW M4 und 7er; mit kofferVorne: true liegt er unter der Haube vorne, Ferrari SF90), haube(k) (zweiter Kofferraum vorne neben kofferraum(k) hinten, Porsche Cayman), motor(k) (Motorhaube hinten, Mansory Carbonado X), dach(k) (Roadster), trennwand(k) (Scheibe als Sichtschutz zwischen vorne und hinten, Cullinan) oder fluegel(k) (Spoiler, faehrt beim schnellen Fahren auch von selbst aus), k = 0 zu .. 1 offen. Knopf in der Infotafel, geht auch im Fahren;
// [Text auf, Text zu, Sekunden auf, zu, nur im Stand]: der Kofferraum schliesst beim Losfahren von selbst. Zu Fuss: hinter dem Auto Rechtsklick oder F (person.js)
const EXTRAS = { waffe: ["Raketenboxen hochfahren", "Raketenboxen herunterfahren", 2.6, 2.2], luke: ["Dach öffnen", "Dach schliessen", 3.6, 3.3, true, "Im Fahren bleibt das Dach zu"], schirm: ["Dachbildschirm ausklappen", "Dachbildschirm einklappen", 2.6, 2.2], kofferraum: ["Kofferraum öffnen", "Kofferraum schliessen", 1.6, 1.4, true], haube: ["Kofferraum vorne öffnen", "Kofferraum vorne schliessen", 1.6, 1.4, true], motor: ["Motorhaube öffnen", "Motorhaube schliessen", 1.8, 1.6, true, "Im Fahren bleibt die Motorhaube zu"], fluegel: ["Spoiler hochfahren", "Spoiler einfahren", 1.4, 1.2], dach: ["Dach aufsetzen", "Dach abnehmen", 2.4, 2.2], trennwand: ["Trennscheibe hochfahren", "Trennscheibe herunterfahren", 3, 2.6], kran: ["Kran ausfahren", "Kran einfahren", 7, 6, true, "Im Fahren bleibt der Kran eingefahren"] };
// nieZugleich: [Namen] aus dem Bauplan = nie zusammen offen (Nicolas 2026-12-31, Dach und Boxen des Tumbler): Was aufgehen soll, schickt das andere zu und wartet, bis es ganz zu ist
const extrasVon = b => Object.fromEntries(Object.keys(EXTRAS).filter(n => b[n]).map(n => [n, { f: b[n], an: false, k: 0, nie: (b.nieZugleich || []).includes(n) ? b.nieZugleich.filter(q => q !== n) : [] }]));
function extraStep(dt) { const A = AKT; if (!A || !A.extras) return; for (const n in A.extras) { const X = A.extras[n], [, , auf, zu, steht] = EXTRAS[n]; if (steht && X.an && modus === "drive") extraSchalten(n, false); const z = X.an ? 1 : 0; if (X.k === z || z && X.nie.some(q => A.extras[q] && A.extras[q].k > 0)) continue; X.k = z > X.k ? Math.min(1, X.k + dt / auf) : Math.max(0, X.k - dt / zu); X.f(X.k); } }
function extraSchalten(n, an) { const X = AKT && AKT.extras && AKT.extras[n]; if (!X) return; if (EXTRAS[n][4] && modus === "drive" && an !== false) { toast(EXTRAS[n][5] || "Im Fahren bleibt der Kofferraum zu"); return; } X.an = an ?? !X.an; if (X.an) for (const q of X.nie) if (AKT.extras[q] && AKT.extras[q].an) extraSchalten(q, false); const b = $info.querySelector(`[data-extra="${n}"]`); if (b) b.textContent = EXTRAS[n][X.an ? 1 : 0]; }
$info.addEventListener("click", e => { const b = e.target.closest?.("[data-extra]"); if (b) extraSchalten(b.dataset.extra); });
// Blick in den Innenraum: der Bauplan nennt innen = [[Auge x, y, z], [Ziel x, y, z]] in Fahrzeugkoordinaten; nochmal = zurueck
let INNEN = null;
function innenAus() { if (!INNEN) return; controls.minDistance = INNEN.m; camera.near = INNEN.n; INNEN = null; const b = $info.querySelector("[data-innen]"); if (b) b.textContent = "Innen ansehen"; }
$info.addEventListener("click", e => { const b = e.target.closest?.("[data-innen]"), A = AKT; if (!b || !A || !A.innen) return; if (modus !== "orbit") setModus("orbit"); if (INNEN && INNEN.A === A) { camera.position.copy(INNEN.p); controls.target.copy(INNEN.t); innenAus(); } else { INNEN = { A, p: camera.position.clone(), t: controls.target.clone(), m: controls.minDistance, n: camera.near }; A.g.updateMatrixWorld(true); controls.minDistance = 0.05; camera.near = 0.03; camera.position.copy(A.g.localToWorld(new THREE.Vector3(...A.innen[0]))); controls.target.copy(A.g.localToWorld(new THREE.Vector3(...A.innen[1]))); b.textContent = "Aussen ansehen"; } camera.updateProjectionMatrix(); controls.update(); });
$info.addEventListener("click", e => { const b = e.target.closest?.("[data-tuer]"); if (!b || !AKT || !AKT.tueren) return; if (modus === "drive") { toast("Im Fahren bleiben die Türen zu"); return; } AKT.tuerAuf = !AKT.tuerAuf; b.textContent = AKT.tuerAuf ? "Türen schliessen" : "Türen öffnen"; });
// Ton wie im Spiel (Nicolas 2026-11-12: in der Werkstatt sollen alle Sounds gehen): Motorton aus motorton.js (Profil nach spec.name), an beim Fahren,
// aus beim Ansehen/Drehteller und beim Modellwechsel; Jet und The Bat starten ihren Ton selbst (jet.js / the-bat.js). M = Ton an/aus, Lautstaerke wie im Spiel.
function tonAn() { if (modus === "drive" && AKT && !AKT.flug && AKT.spec.name) engineStart(AKT.spec.name); else if (!(AKT && AKT.flug && modus === "drive")) engineStop(); }
function flugStart() { const F = AKT.F, j = istJet(F); if (j) JET = F; else FLY = F; player.pos.set(F.x, j ? F.y - JET_Y : F.y, F.z); if (!(j ? useJet() : useFly())) toast("Einsteigen ging nicht"); }   // aktives Fluggeraet (The Bat oder Helikopter)
function setze() { const A = AKT; if (A.flug || A.ort) return; federPose(A, A.h + (A.slip || 0), A.spec.track ? (A.roll || 0) : A.lean); }   // mit Federung, wie carPose im Spiel (fahrgefuehl.js)
// Nicolas 2026-11-17 (Bild Ansehen): Teleport ausser im Fahren immer als Person (4) an den Punkt, nicht das Fahrzeug
window.werkstattTeleport = p => { if (modus !== "drive") { const d = camera.getWorldDirection(new THREE.Vector3()), yaw = modus === "geist" ? GEIST.yaw : modus === "person" ? PERSON.yaw : Math.atan2(-d.x, -d.z); if (modus !== "person") setModus("person");   // wie im Spiel: Teleport im Geist = Begehen am Punkt (Nicolas 2026-11-17)
    PERSON.pos.set(p.x, p.y + 0.05, p.z); PERSON.yaw = yaw; PERSON.pitch = -0.05; PERSON.vy = 0; toast("Teleportiert – Begehen"); return; }
  if (!AKT || AKT.flug || AKT.ort) return; AKT.x = p.x; AKT.z = p.z; AKT.v = 0; setze(); };

// ---------- Auswahl und Ansicht ----------
// Eine Liste von A bis Z (Nicolas 2026-12-28: "Liste soll klar Alphabetisch sortiert sein, und neue projekte kommen genauso auch alphabetisch in die liste"): alles aus teile.js (Fahrzeuge) und orte.js, hier sortiert
// In der Liste steht je Objekt nur die neueste Fassung ("Wald 2"), darunter waehlt man die Version (Nicolas 2026-12-28: "in der liste sind nur die neusten versionen zb wald 2 ... unten dann ein weiteres dropdown geben mit
// version ... das ganze bei allen objekten die mehr als eine version haben"). Gruppen kommen aus den Namen: "X" und "X 2", "X (Auto)" und "X 2 (Auto)", "X – Serie" und "X – Schwarz", "Casino" und "Casino (offen)"
const ver = $("ver"), GRUPPEN = (() => { const da = new Set(OBJEKTE.map(o => o.name)), G = new Map(); for (const O of OBJEKTE) { let b = O.name, v = 1, t = "", m; if ((m = /^(.+) – (.+)$/.exec(b))) { b = m[1]; t = m[2]; } else if ((m = /^(.+?) (\d+)(?: \((.+)\))?$/.exec(b)) && (da.has(m[1]) || (m[3] && da.has(m[1] + " (" + m[3] + ")")))) { b = da.has(m[1]) ? m[1] : m[1] + " (" + m[3] + ")"; v = +m[2]; t = da.has(m[1]) && m[3] ? m[3] : ""; } else if ((m = /^(.+) \((.+)\)$/.exec(b)) && da.has(m[1])) { b = m[1]; t = m[2]; }
    if (!G.has(b)) G.set(b, []); G.get(b).push({ O, v, t }); }
  return [...G].map(([b, L]) => { L.sort((a, c) => a.v - c.v || a.t.localeCompare(c.t, "de")); const N = L[L.length - 1], neu = L.find(q => q.v === N.v && (q.t === "Serie" || !q.t)) || L.find(q => q.v === N.v), mehr = L.length > 1 && L.every(q => q.v === 1); return { b, L, neu, text: neu.t ? b + (neu.v > 1 ? " " + neu.v : "") : neu.O.name, name: q => mehr ? q.t ? q.t[0].toUpperCase() + q.t.slice(1) : "Standard" : "Version " + q.v + (q.t ? ", " + q.t : "") + (q.v === N.v && !q.t ? " (neuste)" : "") }; }).sort((a, c) => a.text.localeCompare(c.text, "de", { numeric: true, sensitivity: "base" })); })();
// Zwei Listen (Nicolas 2026-12-28: "ich moechte dass fahrzeuge (tiere auch dazugehoerig) und modelle (also bauten, und land etc) getrennte dropdowns in der werkstatt sind"). Tiere sind Orte, auf denen man reiten kann: WK_ORTE mit tier: true
// Vier Listen: Tiere, Fahrzeuge (auch Fluggeraete), Modelle (Haeuser, Landschaft, Geraete), Figuren. Tiere und Figuren sind Orte mit tier bzw. figur (orte.js)
const WK_ARTEN = [["tiere", "Tiere"], ["fahrzeuge", "Fahrzeuge"], ["modelle", "Modelle"], ["figuren", "Figuren"]], LISTEN = Object.fromEntries(WK_ARTEN.map(([k]) => [k, $("w-" + k)]));
const wkArt = O => { if (O.art === "auto" || O.art === "flug") return "fahrzeuge"; const w = WK_ORTE[O.name] || {}; return w.tier ? "tiere" : w.figur ? "figuren" : "modelle"; };
for (const p of Object.values(LISTEN)) { const o = document.createElement("option"); o.value = ""; o.textContent = "– wählen –"; o.hidden = true; p.appendChild(o); } for (const G of GRUPPEN) { const o = document.createElement("option"); o.value = G.b; o.textContent = G.text; LISTEN[wkArt(G.neu.O)].appendChild(o); }
function auswahl(O) { const G = GRUPPEN.find(g => g.L.some(q => q.O === O)), art = wkArt(O); for (const k in LISTEN) { LISTEN[k].value = k === art ? G.b : ""; LISTEN[k].classList.toggle("leer", k !== art); } $("fassung").hidden = G.L.length < 2; ver.replaceChildren(...[...G.L].reverse().map(q => { const o = document.createElement("option"); o.value = q.O.name; o.textContent = G.name(q); return o; })); ver.value = O.name; }
for (const p of Object.values(LISTEN)) p.onchange = () => { p.blur(); zeigen(GRUPPEN.find(g => g.b === p.value).neu.O.name); }; ver.onchange = () => { ver.blur(); zeigen(ver.value); };
addEventListener("hashchange", () => { const n = decodeURIComponent(location.hash.slice(1)); if (n && n !== WAHL.name && wkFinde(n)) zeigen(n); });
let modus = "orbit";
let setModus = m => {   // let: person.js haengt das Aussteigen als Person an
  if (m === "person" && !(PAKETE.person && PAKETE.batman)) { toast("Person wird geladen …"); paket("person").then(() => paket("batman")).then(() => setModus("person")); return; }   // Inventar, Handy, Waffen und die neuste Figur (batman-ich.js): erst, wenn man zu Fuss geht
  if (modus === "drive" && m !== "drive" && AKT) { if (AKT.aufOrt) ortZurueck(); else if (AKT.ort) rittEnde(); }   // Auto wieder weg, Tier laeuft wieder von selbst (fahrorte.js)
  if (m === "drive" && AKT && AKT.ort && !AKT.ort.tier) { if (AKT.ort && AKT.ort.fahrt) ortFahrt(); else toast("Hier gibt es nichts zu fahren"); return; }
  if (m === "drive") paket("figur");   // am Steuer sitzt jemand (figur.js, sitzen.js)
  const war = modus; modus = m; if (m !== "orbit") innenAus(); if (m !== "orbit" && !(AKT && AKT.ort)) schauLicht(null);
  if (AKT && AKT.g && !AKT.flug) scheibenAus(AKT, false);   // Scheiben nach der Fahrersicht wieder da (modelle.js)
  if (AKT && AKT.flug && war === "drive" && m !== "drive") world.userData.car.leave(); for (const [id, k] of [["m-orbit", "orbit"], ["m-drive", "drive"], ["m-spin", "spin"], ["m-person", "person"], ["m-geist", "geist"]]) $(id)?.setAttribute("aria-pressed", String(m === k));
  if (war === "person" && m !== "person" && typeof personEnd === "function") personEnd(); if (war === "geist" && m !== "geist" && typeof geistEnd === "function") geistEnd(); walking = m === "drive" || m === "person";   // Person-Modus (person.js)
  document.body.classList.toggle("drive", m === "drive"); if (m !== "drive") $nitro.hidden = true; controls.enabled = m !== "drive" && m !== "person" && m !== "geist"; $speed.hidden = m !== "drive";
  if (m !== "drive" && m !== "person" && m !== "geist" && document.pointerLockElement) document.exitPointerLock();
  if (m === "drive" && AKT && AKT.ort) { if (war !== "drive") rittStart(); } else if (m === "drive" && AKT && !AKT.flug) { kYaw = AKT.h; kPitch = -0.12; A_view = 0; AKT.blick = null; AKT.gier = 0; if (war !== "drive") federStoss(AKT, -0.3, 0, AKT.spec.bike ? 0 : 0.22); }   // beim Einsteigen sackt es links kurz ein
  if (m === "drive" && AKT && AKT.flug && war !== "drive") flugStart();
  if (m !== "drive") { ZOOM.z = ZOOM.t = 1; ZOOM.un = 0; if (AKT && AKT.flame) { AKT.flame.visible = false; AKT.boostOn = false; AKT.jet = 0; if (AKT.jetM) AKT.jetM.emissiveIntensity = 0; } }   // Nitro und Duese gehen aus, wenn man mitten im Schub aufhoert zu fahren
  camera.fov = m === "drive" || m === "person" || m === "geist" ? 70 : 45; if (m === "drive") camera.near = 0.15; camera.updateProjectionMatrix();   // Nahgrenze wie im Spiel (startWalk), sonst fehlt in der Fahrersicht das Lenkrad
  if (m === "person" && typeof personStart === "function") personStart();
  if (m === "geist" && war !== "geist" && typeof geistStart === "function") geistStart();   // Geist-Modus (geist.js)
  if (m !== "drive" && m !== "person" && m !== "geist" && war !== "geist" && AKT) { if (AKT.flug) controls.target.set(AKT.F.x, AKT.F.y + 1, AKT.F.z); else controls.target.set(AKT.x, AKT.size.y * 0.45, AKT.z); }
  sicht(); tonAn(); };
const MODI = ["orbit", "drive", "spin", "person", "geist"];
$("m-orbit").onclick = () => setModus("orbit"); $("m-drive").onclick = () => setModus("drive"); $("m-spin").onclick = () => setModus("spin"); if ($("m-person")) $("m-person").onclick = () => setModus("person"); if ($("m-geist")) $("m-geist").onclick = () => setModus("geist");
// Visier (nur Fahren mit Turm) und Hinweis zur Maus
function sicht() { const z = modus === "drive" && AKT && AKT.turret; $("visier").hidden = !z; if (!z) $("rohr").hidden = true;
  if (!(modus === "drive" && AKT && AKT.monitor)) { $("wsicht").hidden = true; WZOOM.t = WZOOM.z = 1; if (typeof wasserBogen === "function") wasserBogen(null); } document.body.classList.toggle("waffe", !!z); maushinweis(); }
function maushinweis() { $("maus").hidden = modus !== "drive" || !!document.pointerLockElement || document.body.classList.contains("touch"); }

// ---------- Maus einfangen (Fahren): Linksklick faengt die Maus, erneuter Linksklick oder Esc gibt sie frei ----------
// Wie im Spiel (fahren.js carCamera, bedienung.js): kYaw/kPitch = player.yaw/pitch, Empfindlichkeit fest 50 %, im Panzer-Zoom feiner
let kYaw = 0, kPitch = -0.12, A_view = 0;   // A_view 1 = Fahrersicht (V)
const MOUSE_SENS = 0.0025 * 0.5, ZOOM = { z: 1, t: 1, un: 0 };
const ZOOM_SENS_GLEICH = true;   // TEST wie schiessen.js (Nicolas 2026-11-12): Maus im Zoom gleich schnell; false = durch den Zoom geteilt
renderer.domElement.addEventListener("mousedown", e => { if (e.button !== 0 || modus !== "drive") return; if (document.pointerLockElement) { if (AKT && AKT.turret) { SCHUSS.maus = true; return; } document.exitPointerLock(); } else renderer.domElement.requestPointerLock(); });   // Panzer: Linksklick schiesst (Nicolas 2026-11-18), Maus frei mit Esc
addEventListener("mouseup", e => { if (e.button === 0) SCHUSS.maus = false; });
document.addEventListener("pointerlockchange", maushinweis);
addEventListener("mousemove", e => { if (document.pointerLockElement !== renderer.domElement) return;
  if (AKT && AKT.flug) return look(e.movementX * MOUSE_SENS, e.movementY * MOUSE_SENS);   // Fluggeraete: Blick wie im Spiel (player.yaw/pitch)
  const k = ZOOM_SENS_GLEICH ? 1 : ZOOM.z; kYaw -= e.movementX * MOUSE_SENS / k; kPitch = Math.max(-1.5, Math.min(1.5, kPitch - e.movementY * MOUSE_SENS / k)); });
// Mausrad im Panzer: Zoom 1x bis 6x (wie schiessen.js)
addEventListener("wheel", e => { if (modus === "drive" && AKT && AKT.monitor) { e.preventDefault(); WZOOM.t = Math.max(1, Math.min(4, WZOOM.t * (e.deltaY < 0 ? 1.25 : 0.8))); if (WZOOM.t < 1.05) WZOOM.t = 1; return; }   // Wasserwerfer-Zoom
  if (!(modus === "drive" && AKT && AKT.turret)) return; e.preventDefault(); ZOOM.t = Math.max(1, Math.min(6, ZOOM.t * (e.deltaY < 0 ? 1.25 : 0.8))); if (ZOOM.t < 1.05) ZOOM.t = 1; }, { passive: false });
if (matchMedia("(pointer: coarse)").matches) document.body.classList.add("touch");

// ---------- Tasten ----------
const keys = new Set();
addEventListener("keydown", e => { if (e.target.tagName === "SELECT") return; keys.add(e.code);
  if (modus === "geist" && typeof geistKey === "function" && geistKey(e)) return;   // Geist-Modus (geist.js)
  if (modus === "person" && typeof personKey === "function" && personKey(e)) { if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault(); return; }   // Person-Modus: Inventar, Hotbar, Esc (person.js)
  if (AKT && AKT.flug) { if (modus === "drive" && !e.repeat) { const F = AKT.F;   // Fluggeraete: V Kamera, R zurueck (wie bedienung.js)
      if (e.code === "KeyV") { F.view = F.view === 1 ? 0 : 1; if (istJet(F)) player.yaw = F.h; else player.pitch = F.view ? 0 : -0.2; }
      if (e.code === "KeyR") flugReset(F);
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") { if (istJet(F) ? useJet() : useFly()) if (!F.on) setModus("orbit"); } }   // Shift aussteigen (nur gelandet, wie im Spiel)
  } else if (e.code === "KeyR" && AKT && modus !== "person" && modus !== "geist") {   // zu Fuss ist R Nachladen, das Fahrzeug bleibt stehen
    if (AKT.ort) { if (RITT.T) Object.assign(RITT, { x: AKT.ort.start ? AKT.ort.start.x : 0, z: AKT.ort.start ? AKT.ort.start.z : 0, v: 0, luft: false, vy: 0 }); return; }
    const S0 = AKT.start || START; Object.assign(AKT, { x: S0.x, z: S0.z, h: S0.h, y: AKT.start ? werkBoden(S0.x, S0.z, S0.y === undefined ? 1e9 : S0.y + 1) : AKT.y, v: 0, steer: 0, lean: modus === "drive" ? 0 : parkLage(AKT.spec), leanv: 0 }); if (AKT.fe) federAus(AKT); setze(); }
  if (e.code === "KeyV" && !e.repeat && !(AKT && AKT.flug)) A_view = A_view ? 0 : 1;
  if (e.code === "KeyO" && !e.repeat && modus !== "person") $info.querySelector("[data-licht]")?.click();   // Licht an/aus wie im Spiel (nahfern.js)
  if (e.code === "KeyM" && !e.repeat) { ENGINE.muted = !ENGINE.muted; if (ENGINE.muted) engineStop(true); else tonAn(); toast(ENGINE.muted ? "Ton aus (M)" : "Ton an (M)"); }
  if (!e.repeat && (e.code === "KeyF" || (e.code === "KeyE" && modus !== "drive"))) setModus(modus === "drive" ? "orbit" : "drive");
  if (e.code === "KeyG" && !e.repeat) { setModus(modus === "geist" ? "orbit" : "geist"); return; }   // G: Geist an/aus wie im Spiel (Nicolas 2026-11-17)
  const n = /^(Digit|Numpad)([1-5])$/.exec(e.code); if (n) setModus(MODI[+n[2] - 1]);   // 1 Ansehen, 2 Fahren, 3 Drehteller, 4 Person, 5 Geist
  if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault(); });
addEventListener("keyup", e => keys.delete(e.code));
addEventListener("blur", () => keys.clear());
for (const b of document.querySelectorAll("#touch button")) { const k = b.dataset.k;
  b.addEventListener("pointerdown", e => { e.preventDefault(); keys.add(k); }); for (const ev of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(ev, () => keys.delete(k)); }
const down = (...c) => c.some(k => keys.has(k));

// ---------- Fahren (Einspurmodell) ----------
// Verfolger-Kamera und Fahrersicht (aus fahren() herausgezogen, damit der DeLorean beim Schweben dieselbe Kamera nutzt; Nicolas 2026-11-12)
function folgeKamera(A, s, dt) {
  if (A.wheelGlow) A.wheelGlow.emissiveIntensity = 0.04 + 1.7 * Math.min(1, Math.abs(A.v) / 20);   // Terzo 1 bis 3: im Stand Kupfer, beim Fahren gluehen die Raeder (wie fahren.js)
  engineUpdate({ v: A.v, throttle: down("KeyW", "ArrowUp") ? 1 : 0, air: A.air || A.flying });   // Motorton (Drehzahl, Gaenge, in der Luft hoch)
  // Kamera wie im Spiel (fahren.js): Lenken dreht den Blick mit (ausser Panzer), ab 3 m/s gleitet er hinter das Fahrzeug (rueckwaerts davor), die Seite waehlt blickFolge (fahrgefuehl.js)
  const dh = A.h - (A.dh0 ?? A.h); A.dh0 = A.h;
  if (!A.turret) { kYaw += dh; kYaw += blickFolge(A, kYaw, dt); }
  // erst die normale Kamera (Verfolger oder Fahrersicht), danach zielt die Waffe von dort und setzt gezoomt die Zieloptik
  const camT = A.air && !A.flying ? 0 : Math.abs(A.v); A.camV = A.camV === undefined ? camT : A.camV + (camT - A.camV) * Math.min(1, dt * 2.5);   // geglaettet wie fahren.js
  const TG = tempoGefuehl(A.camV, performance.now() / 1000, nitroGefuehl(A, dt));   // Tempo-Gefuehl wie fahren.js carCamera (modelle.js)
  const fv = A_view === 1 && s.seat ? TG.fovInnen : TG.fov; if (!A.turret && Math.abs(camera.fov - fv) > 0.02) { camera.fov = fv; camera.updateProjectionMatrix(); }
  scheibenAus(A, A_view === 1 && !!s.seat);
  // Kamera dreht beim Lenken leicht mit, wie carCamera im Spiel (fahrgefuehl.js)
  const K = blickStep(A.blick || (A.blick = {}), A.gier || 0, A.v * (A.gier || 0), dt, A.turret ? 0 : 1, s.bike ? 1.8 : 1), F = A.fe;
  if (A_view === 1 && s.seat) { camera.position.set(...s.seat).applyQuaternion(A.g.quaternion).add(A.g.position); camera.rotation.set(kPitch + TG.sy * 0.15, kYaw + K.dreh * 1.2 + TG.sx * 0.1, K.kipp + (F ? F.r * 0.4 : 0) + (s.track ? 0 : A.lean * 0.35), "YXZ"); }
  else { const D = (s.camD || 8) * TG.dK, H = Math.max(0.9, Math.min(7, 2.2 - kPitch * 6)), tx = A.x, ty = (s.camH || 1.2) + (A.y || 0) + (F ? F.y : 0), tz = A.z, yaw = kYaw - K.nach;
    const ex = Math.sin(yaw) * D, ey = Math.max(0.5, H - 1.3 + 0.9 + TG.hK), ez = Math.cos(yaw) * D;
    camera.position.set(tx + ex + TG.sx, Math.max((typeof werkBoden === "function" ? werkBoden(tx + ex, tz + ez, (A.y || 0) + 4) : 0) + 0.3, ty + ey + TG.sy), tz + ez); camera.up.set(0, 1, 0); camera.lookAt(tx, ty + 0.3, tz); blickAuf(K); }
}
function fahren(dt) {
  const A = AKT, s = A.spec, vmax = s.maxF || s.maxN || 30, gas = down("KeyW", "ArrowUp"), brems = down("KeyS", "ArrowDown"), links = down("KeyA", "ArrowLeft"), rechts = down("KeyD", "ArrowRight");
  // wie im Spiel (fahren.js carStep): Gas/Bremse/Ausrollen, Lenken mit Anlaufzeit, Kurvenphysik (modelle.js); Gelaende ist hier eben
  const emp = A.empT && A.empT > performance.now(), th = emp ? 0 : gas ? 1 : brems ? -1 : 0, st = (links ? 1 : 0) - (rechts ? 1 : 0);   // EMP-Gewehr: Motor aus
  if (emp && (!A.empMsg || performance.now() - A.empMsg > 2500)) { A.empMsg = performance.now(); toast("EMP: Motor gestört – noch " + Math.ceil((A.empT - performance.now()) / 1000) + " s"); }
  lenkStep(A, s, st, dt);   // gemeinsam mit fahren.js (modelle.js)
  const KP = kurvenPhysik(s, A.v, A.steer, th, vmax); A.aLat = A.v * A.v * Math.abs(KP.k);
  { const dh = A.v * KP.k * dt * driftStep(A, s, st, down("KeyQ"), dt, A.y || 0); A.h += dh; A.gier = dt > 0 && !A.air ? dh / dt : 0; }   // Drift mit Q (modelle.js); gier = Drehrate fuer Fliehkraft und Kamera
  antriebStep(A, s, th, vmax, KP, 1, dt);   // Gas, Bremse, Ausrollen, Kurvenwiderstand: gemeinsam mit fahren.js (modelle.js)
  if (A.monitor) { const el = Math.max(-0.9, Math.min(0.9, kPitch + 0.32)), M0 = monitorPose(A.g, A.monitor, wrapW(kYaw - A.h), el, dt, down("Space"));   // Arm-Wasserwerfer (wie schiessen.js wasserFrame)
    if (down("Space") && M0.ready) wasserSpritzen(dt, M0.tip, kYaw, el - 0.32);
    A.wz = { tip: M0.tip, el, ready: M0.ready }; }
  else if (A.dumpG) dumpPose(A.dumpG, A, down("Space"), dt);   // Muldenkipper: Mulde kippen (wie fahren.js carPose)
  else if (down("Space") && !A.turret && !s.jump && !s.boost && !s.hover) A.v -= Math.sign(A.v) * Math.min(Math.abs(A.v), 14 * dt);   // Handbremse (mit Turm = schiessen, mit Sprung/Nitro = springen/Nitro)
  // DeLorean schwebt wie im Spiel (fahren.js hoverStep): Leertaste klappt die Raeder auch beim Fahren fluessig ein und hebt im gleichen Takt ab,
  // dann Leertaste hoch, C runter, C unten halten oder H landet (Raeder klappen beim Sinken aus). Boden hier eben (y 0).
  if (s.hover) { const sp2 = down("Space"), hk = down("KeyH"), tap = (sp2 && !A.hvPrev) || (hk && !A.hPrev); A.hvPrev = sp2; A.hPrev = hk;
    if (!A.flying && tap) { A.flying = true; A.hoverWant = true; A.vy = 0; A.lowT = 0; toast("Räder klappen ein – Leertaste hoch, C runter, Leertaste doppelt = landen"); }
    else if (A.flying && A.hoverWant && hk && tap) { A.hoverWant = false; toast("Landen – Räder klappen aus"); }
    else if (A.flying && A.hoverWant && tap) { const now = performance.now() / 1000; if (now - (A.tapT ?? -9) < 0.35) { A.hoverWant = false; A.tapT = -9; toast("Landen – Räder klappen aus"); } else A.tapT = now; }   // Leertaste doppelt tippen = landen
    if (A.flying) {
      if (A.hoverWant) A.fold = Math.min(1, A.fold + dt / 1.0); const e = A.fold * A.fold * (3 - 2 * A.fold), dn = down("KeyC");
      A.v += (th * 30 - A.v) * Math.min(1, dt * (th ? 0.7 : 0.25)); A.h += st * 1.3 * dt; A.gier = st * 1.3;   // Blick dreht folgeKamera mit (dh)
      A.vy += ((A.hoverWant ? (A.fold < 1 ? 0 : ((sp2 ? 1 : 0) - (dn ? 1 : 0)) * 6) : -4) - A.vy) * Math.min(1, dt * 3);
      let ny = Math.min(400, A.y + A.vy * dt);
      if (A.hoverWant) { const min = 0.6 * e; if (ny < min) { ny = Math.min(min, Math.max(ny, A.y) + 1.2 * dt + (min - Math.max(ny, A.y)) * Math.min(1, dt * 4)); if (A.vy < 0) A.vy = 0; }
        A.lowT = dn && ny <= 0.65 ? (A.lowT || 0) + dt : 0; if (A.lowT > 0.4) { A.hoverWant = false; toast("Landen – Räder klappen aus"); } }
      else { A.fold = Math.min(A.fold, Math.max(0, ny / 1.5)); if (ny <= 0.02) { ny = 0; A.vy = 0; A.fold = 0; A.flying = false; toast("Gelandet"); } }
      A.y = ny;
      A.pitch += (-th * 0.08 - A.pitch) * Math.min(1, dt * 2); A.roll += (st * 0.22 * Math.min(1, Math.abs(A.v) / 8) - A.roll) * Math.min(1, dt * 3);
      A.x -= Math.sin(A.h) * A.v * dt; A.z -= Math.cos(A.h) * A.v * dt;
      for (const w of A.wheels || []) if (w.spin) w.spin.rotation.x -= A.v * dt / w.r * (1 - A.fold);
      A.foldPose(); federStep(A, s, dt); setze(); $speed.textContent = Math.round(Math.abs(A.v) * 3.6) + " km/h" + (A.hoverWant ? (A.fold < 1 ? " · Räder klappen ein" : " · schwebt") : " · landet");
      folgeKamera(A, s, dt); return; }
    A.hoverWant = false; if (A.fold > 0) A.fold = Math.max(0, A.fold - dt / 1.0); A.roll = 0; A.foldPose(); }
  // Sprung und Nitro wie im Spiel (fahren.js carStep, Nicolas 2026-11-12: in der Werkstatt konnte man nicht springen): Sprung ab 14 m/s (50 km/h),
  // Steigtempo 7,5 m/s, +6 m/s Schub mit Duese (Tumbler) bzw. +3 ohne (Batpod), Schwerkraft 14; Nitro: Leertaste halten, 80 m/s² bis 40 km/h ueber dem Hoechsttempo, Vorrat 4 s
  const spc = down("Space"), tap = spc && !A.spPrev; A.spPrev = spc;
  const boosting = !!s.boost && spc && !A.air && th >= 0 && A.boostE > 0;
  if (s.boost) { if (boosting && !A.boostOn && typeof engineJet === "function") engineJet(); A.boostOn = boosting;
    nitroStep(A, boosting, dt);   // gemeinsam mit fahren.js (modelle.js)
    if (tap && A.boostE <= 0) toast("Nitro leer – lädt nach");
    $nitro.lastChild.firstChild.style.width = Math.round(A.boostE * 100) + "%"; $nitro.className = boosting ? "on" : A.boostE <= 0 ? "lock" : A.boostE < 1 ? "load" : ""; }   // Leiste wie im Spiel
  $nitro.hidden = !s.boost;
  if (boosting && A.v < vmax + 40 / 3.6) A.v = Math.min(vmax + 40 / 3.6, A.v + 80 * dt);
  if (s.jump && tap && !A.air && A.v >= 14) { A.air = true; A.vy = 7.5; A.v += A.jetM ? 6 : 3; A.jet = 0.9; toast("Sprung!"); if (A.jetM && typeof engineJet === "function") engineJet(); }
  if (A.air) { A.vy -= 14 * dt; A.y += A.vy * dt; const tp = Math.max(-0.12, Math.min(0.2, Math.atan2(A.vy, Math.max(8, Math.abs(A.v))) * 0.4)); A.pitch += (tp - A.pitch) * Math.min(1, dt * 2);
    const bo = A.boden || 0; if (A.y <= bo) { A.y = bo; A.vy = 0; A.air = false; } }   // Boden der Serpentinen (serpentinen.js), sonst 0
  else A.pitch += (0 - A.pitch) * Math.min(1, dt * 10);
  if (A.jetM) { A.jet = Math.max(0, A.jet - dt); A.jetM.emissiveIntensity = Math.min(2.5, A.jet * 4); }
  if (A.flame) { const k = A.boostOn ? 0.85 + 0.3 * Math.random() : Math.min(1, A.jet * 2); A.flame.visible = k > 0.02; A.flame.scale.set(0.8 + 0.3 * k, 0.8 + 0.3 * k, k); }
  A.v = Math.max(th < 0 ? -(s.revMax || 8) : -16, Math.min(vmax + (boosting ? 40 / 3.6 : 0) + (A.air ? 6 : 0), A.v));
  const ax0 = A.x, az0 = A.z; A.x -= Math.sin(A.h) * A.v * dt; A.z -= Math.cos(A.h) * A.v * dt;   // vorne = -z im Modell
  if (typeof werkAuto === "function") werkAuto(A, s, ax0, az0, dt);     // Hoehe, Neigung und Mauern der Serpentinen (serpentinen.js)
  if (!s.track) legenStep(A, s, dt);   // Zweirad legt sich in die Kurve (fahrgefuehl.js, wie im Spiel)
  if (A.beacon) { const t = performance.now() / 1000 * 6, on = Math.sin(t) > 0; A.beacon[0].emissiveIntensity = 0.2 + 2.4 * (on ? 1 : 0); A.beacon[1].emissiveIntensity = 0.2 + 2.4 * (on ? 0 : 1); }   // Blinklicht beim Fahren (wie fahren.js)
  for (const w of A.wheels) { w.spin.rotation.x -= A.v * dt / w.r * (1 - (A.fold || 0)); if (w.front) w.piv.rotation.y = A.steer; }
  federStep(A, s, dt, A.gier, typeof werkBoden === "function" ? (x, z, y) => werkBoden(x, z, y + 0.6) : null); setze();
  $speed.textContent = Math.round(Math.abs(A.v) * 3.6) + " km/h";
  folgeKamera(A, s, dt);
  if (A.turret) waffe(dt);
  if (A.monitor && A.wz) { wasserZoomStep(dt); const ws = $("wsicht");   // Wasserwerfer-Ziel und Zoom wie schiessen.js
    const imp = wasserZiel(A.wz.tip, kYaw, A.wz.el, () => 0); if (A_view !== 1) monitorCamera(A.monitor, imp, dt); wasserZielZeigen(ws, imp); if (!A.wz.ready) ws.hidden = true; if (typeof wasserBogen === "function") wasserBogen(ws);   // Ring nur bei ausgefahrenem Arm   // Kamera oben auf dem Arm
    ws.lastChild.textContent = (down("Space") ? (A.wz.ready ? "Wasser" : "Arm fährt aus …") : "Leertaste: Wasser") + (WZOOM.t > 1 ? " · " + WZOOM.t.toFixed(1).replace(".", ",") + "x" : " · Mausrad: Zoom"); }
}
const wrapW = a => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- Schiessen (Modelle mit Turm): Visier auf 36 % der Bildhoehe wie im Spiel, Granate 320 m/s gerade zum Zielpunkt ----------
const SCHUSS = { cd: 0, RELOAD: 2.2, V: 320, MUZZLE: 4.75, shells: [], fx: [], treffer: 0, schuesse: 0, rueck: 0 };
const rc = new THREE.Raycaster(), vA = new THREE.Vector3(), vB = new THREE.Vector3();
const fxGeo = new THREE.SphereGeometry(1, 12, 8), fxMat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, fog: false });
function zielpunkt() {   // Strahl durch das Visier bis zum Boden, sonst 900 m voraus
  rc.setFromCamera(new THREE.Vector2(0, 0.28), camera);
  let best = 900; const o = rc.ray.origin, dv = rc.ray.direction;
  if (dv.y < -1e-4) best = Math.min(best, -o.y / dv.y);
  return o.clone().addScaledVector(dv, best);
}
function waffe(dt) {   // wie schiessen.js: Turm zeigt in Blickrichtung, das Rohr hebt/senkt sich zum Zielpunkt im Visier
  // Zielen immer mit der normalen Kamera bei 70 Grad: der Zoom aendert nur das Bild, nicht wohin das Visier zeigt (Nicolas 2026-11-12)
  if (camera.fov !== 70) { camera.fov = 70; camera.updateProjectionMatrix(); }
  camera.updateMatrixWorld();
  const A = AKT, aim = zielpunkt(); A.aim = aim;
  // Turm und Rohr laufen dem Visier nach (wie fahren.js/schiessen.js, Variante A zum Testen): Turm spec.turretSpeed, Rohr spec.gunSpeed Grad/s
  A.g.updateMatrixWorld(true); A.turret.getWorldPosition(vA); A.gun.getWorldPosition(vB);
  A.tw = A.tw ?? A.h; const tv = (A.spec.turretSpeed || 40) * Math.PI / 180 * dt, gv = (A.spec.gunSpeed || 20) * Math.PI / 180 * dt;
  A.tw += Math.max(-tv, Math.min(tv, wrapW(Math.atan2(-(aim.x - vA.x), -(aim.z - vA.z)) - A.tw)));
  A.elev = A.elev ?? 0; A.elev += Math.max(-gv, Math.min(gv, Math.max(-0.4, Math.min((A.spec.gunMax || 0.6) - 0.05, Math.atan2(aim.y - vB.y, Math.hypot(aim.x - vB.x, aim.z - vB.z)))) - A.elev));
  A.turret.rotation.y = wrapW(A.tw - A.h);
  const ad = (((A.turret.rotation.y * 180 / Math.PI) % 360) + 360) % 360, a0 = Math.floor(ad) % 360, fr = ad - Math.floor(ad), lo = A.gunMin ? A.gunMin[a0] * (1 - fr) + A.gunMin[(a0 + 1) % 360] * fr : -0.45;
  A.gun.rotation.x = Math.max(lo, Math.min(A.spec.gunMax || 0.6, A.elev));
  // Zoom: ab mehr als 1x sitzt die Kamera in der Zieloptik oben am Turm; nach einem Schuss nach 0,35 s zurueck auf 1x (wie im Spiel, dort TEST)
  if (ZOOM.un > 0 && (ZOOM.un -= dt) <= 0) ZOOM.t = 1;
  ZOOM.z += (ZOOM.t - ZOOM.z) * Math.min(1, dt * 10); const fov = 70 / ZOOM.z; if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  // gezoomt (wie schiessen.js): Kamera auf dem Visier-Strahl der normalen Kamera neben der Zieloptik am Turm, Blick entlang des Strahls,
  // um den Visier-Winkel gesenkt: Visier zeigt wie ohne Zoom, Ansicht unabhaengig von der Zielentfernung (keine Parallaxe)
  if (ZOOM.z > 1.01) { A.turret.updateWorldMatrix(true, false); A.turret.localToWorld(A.spec.sight ? vA.set(...A.spec.sight) : vA.set(0.52, 1.25, -0.9));
    const o = rc.ray.origin, d = rc.ray.direction, t = Math.max(0, vA.sub(o).dot(d)); camera.position.copy(o).addScaledVector(d, t);
    camera.up.set(0, 1, 0); camera.lookAt(camera.position.clone().add(d)); camera.rotateX(-Math.atan(0.28 * Math.tan(fov * Math.PI / 360))); }
  SCHUSS.cd = Math.max(0, SCHUSS.cd - dt);
  if ((down("Space") || SCHUSS.maus) && SCHUSS.cd === 0) {
    SCHUSS.cd = SCHUSS.RELOAD; SCHUSS.schuesse++; SCHUSS.rueck = 1; federStoss(A, 0, 0.3 * Math.cos(A.turret.rotation.y), -0.3 * Math.sin(A.turret.rotation.y));   // der Schuss schaukelt die Wanne
    A.gun.updateWorldMatrix(true, false); A.gun.getWorldPosition(vB); const mz = A.gun.localToWorld(new THREE.Vector3(0, 0, -(A.spec.muzzle || SCHUSS.MUZZLE))), dir = mz.clone().sub(vB).normalize();   // entlang des Rohrs
    const o = new THREE.Mesh(fxGeo, fxMat(0xffe2a0)); o.scale.set(0.12, 0.12, 0.5); o.position.copy(mz); o.lookAt(mz.clone().add(dir)); scene.add(o);
    SCHUSS.shells.push({ o, p: mz.clone(), dir, s: 0 });
    fx(mz, 0xffc070, 0.6, 0.12, 4); knall(0.5); if (ZOOM.t > 1) ZOOM.un = 0.35;
  }
  rohrMarke(A, aim);
  SCHUSS.rueck = Math.max(0, SCHUSS.rueck - dt * 2.5); A.gun.position.z = A.gun.userData.z0 + Math.sin(Math.min(1, SCHUSS.rueck) * Math.PI / 2) * 0.45;
  $("visier-t").textContent = (SCHUSS.cd > 0 ? "lädt … " + SCHUSS.cd.toFixed(1).replace(".", ",") + " s" : "Linksklick oder Leertaste: schießen") + (ZOOM.t > 1 ? " · " + ZOOM.t.toFixed(1).replace(".", ",") + "x" : " · Mausrad: Zoom");
}
// Rohr-Markierung (wie gunMark in schiessen.js): Punkt entlang des Rohrs in Zielentfernung, sichtbar ab 10 px neben der Visiermitte
function rohrMarke(A, aim) {
  const el = $("rohr"); A.gun.updateWorldMatrix(true, false); A.gun.getWorldPosition(vB);
  const mz = A.gun.localToWorld(new THREE.Vector3(0, 0, -(A.spec.muzzle || SCHUSS.MUZZLE))), dir = mz.clone().sub(vB).normalize(), p = mz.addScaledVector(dir, Math.max(5, aim.distanceTo(mz)));
  camera.updateMatrixWorld(); p.project(camera);
  const x = (p.x + 1) / 2 * innerWidth, y = (1 - p.y) / 2 * innerHeight, sy = (1 - 0.28) / 2 * innerHeight;
  el.hidden = p.z > 1 || Math.hypot(x - innerWidth / 2, y - sy) < 10; el.style.left = x + "px"; el.style.top = y + "px";
}
function fx(p, c, r, life, grow) { const o = new THREE.Mesh(fxGeo, fxMat(c)); o.position.copy(p); o.scale.setScalar(r); scene.add(o); SCHUSS.fx.push({ o, r, life, grow, t: 0 }); }
function schuesseStep(dt) {
  for (let i = SCHUSS.shells.length - 1; i >= 0; i--) {
    const S = SCHUSS.shells[i], weg = SCHUSS.V * dt; let hit = null;
    for (let s = 0; s < weg && !hit; s += 0.5) {
      const p = S.p.clone().addScaledVector(S.dir, s);
      if (p.y <= 0) hit = { p };
    }
    S.p.addScaledVector(S.dir, weg); S.s += weg; S.o.position.copy(S.p);
    if (hit || S.s > 900) {
      scene.remove(S.o); S.o.material.dispose(); SCHUSS.shells.splice(i, 1);
      if (hit) { fx(hit.p, 0xffa040, 0.8, 0.35, 5); fx(hit.p, 0x8a8780, 0.6, 1.4, 3); knall(0.3); }
    }
  }
  for (let i = SCHUSS.fx.length - 1; i >= 0; i--) { const F = SCHUSS.fx[i]; F.t += dt; const k = F.t / F.life;
    if (k >= 1) { scene.remove(F.o); F.o.material.dispose(); SCHUSS.fx.splice(i, 1); continue; }
    F.o.scale.setScalar(F.r * (1 + F.grow * k)); F.o.material.opacity = 1 - k; }
}
function knall(vol) {   // kurzer Knall aus gefiltertem Rauschen (Web Audio, ohne Dateien); ueber ENGINE wie im Spiel: Lautstaerke und M gelten
  if (ENGINE.muted) return;
  try { const a = ENGINE.ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (a.state === "suspended") a.resume(); const n = a.sampleRate * 0.6, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = buf; f.type = "lowpass"; f.frequency.setValueAtTime(1800, a.currentTime); f.frequency.exponentialRampToValueAtTime(120, a.currentTime + 0.5);
    g.gain.value = vol * 0.6; s.connect(f).connect(g).connect(engineOut(a)); s.start();
    const o = a.createOscillator(), og = a.createGain(), t = a.currentTime; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.5); og.gain.setValueAtTime(vol * 1.2, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    o.connect(og).connect(engineOut(a)); o.start(t); o.stop(t + 0.6); } catch (e) {}   // tiefer Schlag wie shotSound
}

// ---------- Schleife ----------
function groesse() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener("resize", groesse);
let last = performance.now();
// Drehteller: die Kamera faehrt ums Modell, nicht umgekehrt. So steht die Sonne fest und der Schatten bleibt, wo er ist (Nicolas 2026-12-28: "anstatt dass das modell sich drehen soll, soll es ja eigentlich die kameraperspektive drehen")
function kameraRunde(dt) { controls.autoRotate = modus === "spin"; controls.autoRotateSpeed = 4.8; controls.update(dt); }
function loop(t) {
  const dt = Math.max(0, Math.min(0.05, (t - last) / 1000)); last = t; let px = 0, pz = 0;
  if (modus === "person" && typeof personStep === "function") { personStep(dt); px = PERSON.pos.x; pz = PERSON.pos.z; }   // Person-Modus (person.js)
  else if (modus === "geist" && typeof geistStep === "function") { geistStep(dt); px = camera.position.x; pz = camera.position.z; }   // Geist-Modus (geist.js)
  else if (AKT) {
    const F = AKT.F;
    if (AKT.flug) {   // Jet / The Bat: Schritt, Kamera und Ton aus dem Spiel; Anzeige aus dessen Tempo-Text
      if (modus === "drive" && F.on) { if (istJet(F)) jetStep(dt); else flyStep(dt); $speed.textContent = speedEl.textContent; }
      else kameraRunde(dt);
    } else if (modus === "drive") { if (AKT.ort) reiten(dt); else fahren(dt); }
    else { if (AKT.fe) { AKT.v = 0; AKT.fe.v0 = 0; const ruhig = abstellen(AKT, AKT.spec, dt); federStep(AKT, AKT.spec, dt); if (!AKT.fe.wach && ruhig) federAus(AKT); setze(); }   // nach dem Fahren ausfedern
      kameraRunde(dt); }
    const rt = AKT.ort && modus === "drive"; px = F ? F.x : rt ? RITT.x : AKT.x; pz = F ? F.z : rt ? RITT.z : AKT.z; const py = F ? Math.max(0, F.y - 10) : 0;
    if (SCHAU) sunFollow(SCHAU.p, SCHAU.d); else sunFollow(new THREE.Vector3(px, py, pz), 100);   // in ganzen Schatten-Texeln (basis.js, gegen Flimmern beim schnellen Fahren)
  } else controls.update();
  plattenStep(px, pz, dt); tuerStep(dt); extraStep(dt); schuesseStep(dt); wasserStep(dt, () => 0, () => false); if (WK_SCHRITT) WK_SCHRITT(dt);
  renderer.render(scene, camera);
  if (typeof gunRender === "function") gunRender();
  if (typeof batHandRender === "function") batHandRender();   // Batarang in der Hand (../js/spieler/waffen.js)
  if (typeof tresorStep === "function") { tresorStep(); hand3dRender(); }   // Tresore, Werkzeuge in der Hand (gotham/tresor.js), ruft auch figurStep auf
  else if (typeof figurStep === "function") figurStep(dt);                  // Fahrer im Fahrzeug, Figuren (../js/spieler/figur.js)
  if (typeof jetRender === "function") jetRender();                        // Jetons in der Hand (../js/ui/jetons.js)
  requestAnimationFrame(loop);
}
groesse(); plattenLegen();
requestAnimationFrame(loop);
// Start: Objekt aus der Adresse (#Name), sonst das zuletzt gezeigte
{ let n = decodeURIComponent(location.hash.slice(1)), m = null; try { n = n || localStorage.getItem("werkstatt-objekt") || ""; m = sessionStorage.getItem("wk-modus"); sessionStorage.removeItem("wk-modus"); } catch (e) {} WAHL.laeuft = zeigen(n, { still: true }).then(() => { if (SITZ_SCHAU) paket("figur"); if (m === "person" || m === "geist") setModus(m); dispatchEvent(new Event("werkstattfertig")); }); }
