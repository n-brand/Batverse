// Batverse – Schusswaffen zu Fuss (Nicolas 2026-11-16: "3D-Maschinengewehr und 3D-Pistole, 2D-Ansichten fuers Inventar, in der Hand die 3D-Variante, noch eine Sniper und eine Schrotflinte").
// Klassisches Skript nach spieler/waffen.js (Spiel und Werkstatt). Vier Waffen als Gegenstaende (Art "Waffe", inventar.js): pistole, mg, sniper, schrotflinte, dazu Munition.
// In der Hand: 3D-Modell in eigener Szene (GUN.scene), nach dem Hauptbild ueber alles gezeichnet (gunRender aus schleife.js / werkstatt.js, Tiefe geloescht: keine Waende im Gewehr).
// Schiessen: Linksklick (MG haelt Dauerfeuer), Treffer per shotSeg vom Auge aus (Streuung, Schrot 8 Kugeln), Funken/Staub am Treffer, Leuchtspur, Muendungsfeuer, Rueckstoss.
// Rechts halten = zielen (Waffe leicht zur Mitte und tiefer, die Bildmitte bleibt frei – Nicolas 2026-11-17; Sniper: Zielfernrohr 6-fach). Magazin, R laedt nach (leer: automatisch), Stand im Browser (wm-guns).
"use strict";
const GUN_SPEC = {
  pistole: { name: "Pistole", dmg: 10, ammo: "munition", mag: 12, rate: 0.16, auto: false, pellets: 1, spread: 0.012, spreadAim: 0.003, range: 90, zoom: 1.5, kick: 0.018, reload: 1.3, snd: [0.55, 0.16, 2600], hip: [0.14, -0.14, -0.42], ads: [0.1, -0.2, -0.44] },
  mg: { name: "Maschinengewehr", dmg: 7, ammo: "munition", mag: 40, rate: 0.085, auto: true, pellets: 1, spread: 0.022, spreadAim: 0.007, range: 160, zoom: 1.8, kick: 0.01, reload: 2.2, snd: [0.6, 0.14, 1900], hip: [0.17, -0.2, -0.38], ads: [0.12, -0.25, -0.42] },
  sniper: { name: "Scharfschützengewehr", dmg: 70, ammo: "gewehrmunition", mag: 5, rate: 1.1, auto: false, pellets: 1, spread: 0.03, spreadAim: 0, range: 420, zoom: 6, kick: 0.05, reload: 2.6, snd: [0.95, 0.38, 1400], hip: [0.19, -0.25, -0.46], ads: [0, -0.15, -0.3], scope: true },
  // EMP-Gewehr (Nicolas 2026-11-17, Filmbild "wie nennt man diese Waffe" -> "bau es jetzt"): keine Munition, 3 Ladungen, je 5 s Aufladen; der Puls legt Fahrzeuge und Busse
  // im Umkreis empR fuer empT Sekunden lahm (Motor aus). Wirkung in emp-Teil unten (empFire), Fahrzeuge pruefen v.empT (fahren.js carStep, Werkstatt fahren).
  emp: { name: "EMP-Gewehr", dmg: 0, ammo: null, emp: true, mag: 3, recharge: 5, rate: 0.9, auto: false, pellets: 1, spread: 0, spreadAim: 0, range: 120, zoom: 1.6, kick: 0.03, reload: 0, snd: [0.7, 0.55, 500], hip: [0.18, -0.21, -0.42], ads: [0.12, -0.25, -0.46], empR: 9, empT: 15 },
  // Weitere Waffen (Nicolas 2026-11-18, N51: "G36, G36C (Karabiner), AKM, MP7, MG34, weitere Maschinengewehre und Maschinenpistolen"); vereinfachte eigene Modelle
  g36: { name: "Sturmgewehr G36", dmg: 12, ammo: "sturmmunition", mag: 30, rate: 0.08, auto: true, pellets: 1, spread: 0.016, spreadAim: 0.003, range: 300, zoom: 3, kick: 0.012, reload: 2.4, snd: [0.7, 0.16, 1700], hip: [0.17, -0.2, -0.38], ads: [0.1, -0.27, -0.44] },
  g36c: { name: "Karabiner G36C", dmg: 11, ammo: "sturmmunition", mag: 30, rate: 0.075, auto: true, pellets: 1, spread: 0.018, spreadAim: 0.005, range: 200, zoom: 1.8, kick: 0.012, reload: 2.2, snd: [0.68, 0.15, 1800], hip: [0.16, -0.19, -0.36], ads: [0.11, -0.25, -0.4] },
  akm: { name: "Sturmgewehr AKM", dmg: 14, ammo: "sturmmunition", mag: 30, rate: 0.1, auto: true, pellets: 1, spread: 0.022, spreadAim: 0.006, range: 250, zoom: 1.8, kick: 0.016, reload: 2.5, snd: [0.8, 0.17, 1450], hip: [0.17, -0.2, -0.38], ads: [0.12, -0.26, -0.42] },
  mp7: { name: "Maschinenpistole MP7", dmg: 6, ammo: "munition", mag: 40, rate: 0.06, auto: true, pellets: 1, spread: 0.02, spreadAim: 0.007, range: 120, zoom: 1.6, kick: 0.007, reload: 1.8, snd: [0.5, 0.12, 2300], hip: [0.15, -0.17, -0.36], ads: [0.1, -0.22, -0.38] },
  mp5: { name: "Maschinenpistole MP5", dmg: 7, ammo: "munition", mag: 30, rate: 0.075, auto: true, pellets: 1, spread: 0.02, spreadAim: 0.006, range: 130, zoom: 1.6, kick: 0.008, reload: 2.0, snd: [0.55, 0.13, 2100], hip: [0.16, -0.18, -0.37], ads: [0.11, -0.24, -0.4] },
  mg34: { name: "Maschinengewehr MG34", dmg: 14, ammo: "gewehrmunition", mag: 50, rate: 0.067, auto: true, pellets: 1, spread: 0.03, spreadAim: 0.01, range: 350, zoom: 1.6, kick: 0.016, reload: 4.0, snd: [0.95, 0.15, 1300], hip: [0.2, -0.24, -0.46], ads: [0.14, -0.28, -0.5] },
  schrotflinte: { name: "Schrotflinte", dmg: 6, ammo: "schrot", mag: 6, rate: 0.8, auto: false, pellets: 9, spread: 0.07, spreadAim: 0.05, range: 45, zoom: 1.4, kick: 0.045, reload: 2.4, snd: [1, 0.3, 1100], hip: [0.17, -0.2, -0.38], ads: [0.12, -0.25, -0.42] },
};
const GUN = { scene: new THREE.Scene(), models: {}, cur: null, g: null, mag: {}, cd: 0, trig: false, rel: 0, kick: 0, flashT: 0, ads: 0, fx: [], audio: null,
  v: new THREE.Vector3(), d: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), q: new THREE.Quaternion() };
try { const d = JSON.parse(localStorage.getItem("wm-guns") || "null"); if (d) GUN.mag = d; } catch (e) {}
const gunSave = () => { try { localStorage.setItem("wm-guns", JSON.stringify(GUN.mag)); } catch (e) {} };
for (const id in GUN_SPEC) if (GUN.mag[id] === undefined) GUN.mag[id] = GUN_SPEC[id].mag;
// Licht der Hand-Szene (eigene Szene, folgt nicht dem Tag: Waffe immer gut sichtbar, nachts etwas dunkler)
GUN.hemi = new THREE.HemisphereLight(0xdfe8ff, 0x3a3328, 1.1); GUN.sun = new THREE.DirectionalLight(0xffffff, 2.2); GUN.sun.position.set(0.7, 1, 0.4); GUN.fill = new THREE.DirectionalLight(0xbcd4ff, 0.9); GUN.fill.position.set(-1, 0.3, -0.6); GUN.scene.add(GUN.hemi, GUN.sun, GUN.sun.target, GUN.fill, GUN.fill.target);

// ---- Modelle: spieler/waffenmodelle.js (gunBuild) ----
const GUN_FLASH_TEX = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,230,1)"); gr.addColorStop(0.3, "rgba(255,190,80,.9)"); gr.addColorStop(1, "rgba(255,120,0,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  x.strokeStyle = "rgba(255,230,160,.9)"; x.lineWidth = 3; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; x.beginPath(); x.moveTo(32, 32); x.lineTo(32 + Math.cos(a) * 31, 32 + Math.sin(a) * 31); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const gunModel = id => GUN.models[id] || (GUN.models[id] = gunBuild(id));

// ---- Inventar: Gegenstaende, Symbole (Seitenansicht, Lauf nach rechts), Beschreibungen ----
const GUN_SVG = {
  pistole: '<path d="M3 6.6H22.4Q23.2 6.6 23.2 7.4V10Q23.2 10.6 22.4 10.6H3Q2.4 10.6 2.4 10V7.2Q2.4 6.6 3 6.6Z" fill="#2a2d32" stroke="#8b9198" stroke-width=".5"/><path d="M4.4 7.4v2.4M5.5 7.4v2.4M6.6 7.4v2.4" stroke="#5a5f66" stroke-width=".5"/><rect x="9.6" y="10.6" width="12" height="1.3" fill="#22252a" stroke="#8b9198" stroke-width=".4"/><path d="M3.4 10.6H10.8L10.4 12.2L8.9 21.2Q8.7 22.2 7.7 22.2H3.6Q2.6 22.2 2.8 21.2L3.6 13.2Q3.7 11.6 3.4 10.6Z" fill="#22252a" stroke="#8b9198" stroke-width=".5" stroke-linejoin="round"/><path d="M4.6 14.4h3.6M4.4 16.2h3.6M4.2 18h3.6M4 19.8h3.6" stroke="#3c4046" stroke-width=".5"/><path d="M10.4 12.2H14.6Q15.3 12.2 15.1 13Q14.6 15.1 12.2 15.2H9.9" fill="none" stroke="#8b9198" stroke-width=".8" stroke-linecap="round"/><path d="M12.3 12.4Q12.9 13.6 12.2 14.4" fill="none" stroke="#8b9198" stroke-width=".7" stroke-linecap="round"/><rect x="2.6" y="21.6" width="6.4" height="1" rx=".4" fill="#4a4f56"/><rect x="21.2" y="5.8" width=".9" height=".9" fill="#8b9198"/><rect x="3.4" y="5.8" width="1.6" height=".9" fill="#8b9198"/><rect x="23.2" y="7.8" width=".5" height="1.2" fill="#111"/>',   // Pistole neu gezeichnet (Nicolas 2026-11-17: Griff sah falsch aus): Griff schraeg nach hinten, Abzugsbuegel, Magazinboden
  mg: '<path d="M1 11.5 L5.5 10.6 H14.5 V9.4 H16 V10.6 H19.6 V11.4 H25 V12.6 H19.6 V14 H13.6 L12.6 18.8 H10.6 L11 14 H9.4 L8.6 16.6 H6.8 L7.4 13.8 L5.5 13.6 L1 15 Z" fill="#26292d" stroke="#8b9198" stroke-width=".5" stroke-linejoin="round"/><rect x="14.2" y="11.2" width="4.6" height="2.2" fill="#3c4148"/>',
  sniper: '<path d="M1 12 L6 11 H15.5 V11.6 H25 V12.5 H15.5 V13.6 H10.6 L9.8 16.6 H8.2 L8.6 13.8 L6 13.8 L1 15.4 Z" fill="#4a5236" stroke="#9aa184" stroke-width=".5" stroke-linejoin="round"/><rect x="8.6" y="7.6" width="7.6" height="2" rx=".9" fill="#1c1e22" stroke="#8b9198" stroke-width=".4"/><path d="M10 9.6 V11 M14.6 9.6 V11" stroke="#8b9198" stroke-width=".6"/>',
  emp: '<path d="M1 12 L4 10.4 H13 V9 H15 V8.4 H22.6 Q24.4 8.4 24.4 10.2 V15.6 Q24.4 17.4 22.6 17.4 H15 V15.2 H11.4 L10.4 19.2 H8.4 L8.8 15.2 H4 L1 14.4 Z" fill="#16181c" stroke="#7f8a96" stroke-width=".5" stroke-linejoin="round"/><path d="M5 9.6V8M6.2 9.6V8M7.4 9.6V8" stroke="#7f8a96" stroke-width=".6"/><rect x="22.4" y="9.2" width="1.6" height="7.4" rx=".8" fill="#8ff0ff"/><rect x="16.4" y="11.4" width="4.6" height=".8" fill="#8ff0ff"/><rect x="16.4" y="13.2" width="4.6" height=".8" fill="#8ff0ff"/><rect x="9.6" y="11.8" width=".8" height=".8" fill="#8ff0ff"/><rect x="11" y="11.8" width=".8" height=".8" fill="#8ff0ff"/>',
  schrotflinte: '<path d="M1 12.6 L7 11 H11.6 V11.4 H25 V12.4 H11.6 V13.6 L9.4 13.7 L8.4 16.4 H6.8 L7.2 13.8 L1 16 Z" fill="#6e4526" stroke="#b08a63" stroke-width=".5" stroke-linejoin="round"/><rect x="7" y="10.9" width="4.8" height="2.9" fill="#26292d"/><rect x="13" y="13.2" width="11" height="1.1" fill="#26292d"/><rect x="14.6" y="12.7" width="4.6" height="2.1" rx=".8" fill="#8a5a33"/>',
};
const GUN_AMMO = {
  sturmmunition: { name: "Sturmgewehr-Munition", art: "Munition", stack: 60, svg: '<g fill="#b98b3a" stroke="#5e461a" stroke-width=".4"><path d="M6 21 V10 L7.3 6.5 L8.6 10 V21 Z"/><path d="M10.4 21 V10 L11.7 6.5 L13 10 V21 Z"/><path d="M14.8 21 V10 L16.1 6.5 L17.4 10 V21 Z"/><path d="M19.2 21 V10 L20.5 6.5 L21.8 10 V21 Z"/></g><rect x="5" y="17" width="17.8" height="4.6" rx=".6" fill="#3a4a2a"/><text x="13.9" y="20.6" font-size="3" font-family="Arial" font-weight="bold" text-anchor="middle" fill="#d8d0a0">5,56</text>' },
  gewehrmunition: { name: "Gewehrpatronen", art: "Munition", stack: 40, svg: '<g fill="#c9a14a" stroke="#6b5422" stroke-width=".4"><path d="M7 21 V9 L8.5 5 L10 9 V21 Z"/><path d="M12 21 V9 L13.5 5 L15 9 V21 Z"/><path d="M17 21 V9 L18.5 5 L20 9 V21 Z"/></g><path d="M7 9 H10 M12 9 H15 M17 9 H20" stroke="#8a6b2c"/>' },
  schrot: { name: "Schrotpatronen", art: "Munition", stack: 32, svg: '<g stroke="#5a1414" stroke-width=".4"><rect x="6" y="6" width="4.4" height="13" rx="1" fill="#b3262b"/><rect x="11" y="6" width="4.4" height="13" rx="1" fill="#b3262b"/><rect x="16" y="6" width="4.4" height="13" rx="1" fill="#b3262b"/></g><g fill="#c9a14a"><rect x="6" y="17" width="4.4" height="3.2"/><rect x="11" y="17" width="4.4" height="3.2"/><rect x="16" y="17" width="4.4" height="3.2"/></g>' },
};
const GUN_DESC = {
  pistole: "Halbautomatische 9-mm-Pistole, 12 Schuss. Linksklick schiesst, rechts halten zielt über Kimme und Korn, R lädt nach (9-mm-Munition).",
  mg: "Maschinengewehr mit 40-Schuss-Magazin. Linksklick halten für Dauerfeuer, rechts halten zielt über das Rotpunktvisier. Braucht 9-mm-Munition, R lädt nach.",
  sniper: "Repetier-Scharfschützengewehr mit 6-fach-Zielfernrohr, 5 Schuss, Reichweite über 400 m. Rechts halten blickt durchs Zielfernrohr. Braucht Gewehrpatronen.",
  emp: "EMP-Gewehr: schiesst einen elektromagnetischen Puls. Fahrzeuge und Busse im Umkreis von ca. 9 m am Einschlag bleiben 15 Sekunden stehen (Motor aus). 3 Ladungen, laedt sich selbst wieder auf (je 5 s), keine Munition.",
  schrotflinte: "Vorderschaft-Schrotflinte, 6 Patronen, je Schuss 9 Schrotkugeln. Stark auf kurze Entfernung. Braucht Schrotpatronen.",
  gewehrmunition: "Patronen für das Scharfschützengewehr.",
  g36: "Sturmgewehr G36: 30 Schuss, Dauerfeuer, 3-fach-Optik im Tragegriff (rechts halten). Braucht Sturmgewehr-Munition.",
  g36c: "Karabiner G36C: kurze Version des G36, 30 Schuss, Dauerfeuer, Schiene statt Tragegriff. Braucht Sturmgewehr-Munition.",
  akm: "Sturmgewehr AKM mit Holzschaft: 30 Schuss, Dauerfeuer, kräftig, etwas ungenauer. Braucht Sturmgewehr-Munition.",
  mp7: "Maschinenpistole MP7: kompakt, 40 Schuss, sehr schnelles Dauerfeuer, kurze Reichweite. Braucht 9-mm-Munition.",
  mp5: "Maschinenpistole MP5: 30 Schuss, Dauerfeuer, ruhig zu schiessen. Braucht 9-mm-Munition.",
  mg34: "Maschinengewehr MG34 mit Gurttrommel (50 Schuss) und Zweibein: sehr schnelles Dauerfeuer, Nachladen dauert 4 s. Braucht Gewehrpatronen.",
  sturmmunition: "Sturmgewehr-Munition für G36, G36C und AKM (30er-Packung).",
  schrot: "Schrotpatronen für die Schrotflinte.",
};
// Langwaffen schraeg und groesser, damit sie das Feld fuellen wie die Pistole (Nicolas 2026-11-17)
Object.assign(GUN_SVG, {
  g36: '<path d="M1 11.8 L3 10.6 H6.4 V11 H12 V9 H16.4 V10.4 H20.6 V11.2 H24.6 V12.2 H20.6 V13.4 H12 L11 17 H9.4 L9.8 13.4 H7 L1 14.6 Z" fill="#1b1d21" stroke="#8b9198" stroke-width=".5" stroke-linejoin="round"/><path d="M12.6 13.4 L12.2 18 H14.4 L14.6 13.4" fill="#2a3138" fill-opacity=".85" stroke="#8b9198" stroke-width=".4"/><circle cx="16.4" cy="9.6" r=".6" fill="#3a7fc0"/>',
  g36c: '<path d="M3 11.8 L5 10.8 H8.4 V11 H12 V9.8 H17 V10.4 H19.6 V11.2 H22.6 V12.2 H19.6 V13.4 H12 L11 17 H9.4 L9.8 13.4 H8.6 L3 14.6 Z" fill="#1b1d21" stroke="#8b9198" stroke-width=".5" stroke-linejoin="round"/><path d="M12.6 13.4 L12.2 18 H14.4 L14.6 13.4" fill="#2a3138" fill-opacity=".85" stroke="#8b9198" stroke-width=".4"/>',
  akm: '<path d="M1 12.6 L7.6 11 H12 V10.2 H19 V11 H23.6 V12 H19 V13.4 H12 L11 16.6 H9.4 L9.8 13.4 H7.6 L1 15.8 Z" fill="#30343a" stroke="#8b9198" stroke-width=".5" stroke-linejoin="round"/><path d="M1 12.6 L7.6 11 V13.4 L1 15.8 Z" fill="#6e4526"/><rect x="14" y="10.6" width="5" height="2.8" fill="#6e4526"/><path d="M12.4 13.4 Q12.6 16.6 14.6 18.4 L16 17.6 Q14.4 16 14.4 13.4 Z" fill="#30343a" stroke="#8b9198" stroke-width=".4"/>',
  mp7: '<path d="M4 12 H7 V10 H18 V11.4 H21 V12.4 H18 V14 H16.4 L16.6 15.6 H15 L14.8 14 H12.4 L11.6 19.4 H9.6 L10.4 14 H7 V13.2 H4 Z" fill="#1b1d21" stroke="#8b9198" stroke-width=".5" stroke-linejoin="round"/><rect x="7.4" y="9.2" width="10" height=".8" fill="#5a6068"/>',
  mp5: '<path d="M2 12 L7 11 H10 V10 H19.6 V10.8 H22.4 V11.8 H19.6 V13.2 H11.4 L10.6 16.4 H9 L9.4 13.2 H7 L2 14.4 Z" fill="#26292d" stroke="#8b9198" stroke-width=".5" stroke-linejoin="round"/><path d="M12.4 13.2 Q12.4 15.6 13.8 17.6 L15.2 17 Q14 15.2 14.2 13.2 Z" fill="#26292d" stroke="#8b9198" stroke-width=".4"/>',
  mg34: '<path d="M1 12.4 L6 11 H10.6 V10.6 H25 V11.8 H10.6 V13.4 H9.8 L9 16 H7.6 L8 13.4 H6 L1 15.4 Z" fill="#26292d" stroke="#8b9198" stroke-width=".5" stroke-linejoin="round"/><g fill="#0e0f12"><circle cx="13" cy="11.2" r=".35"/><circle cx="15" cy="11.2" r=".35"/><circle cx="17" cy="11.2" r=".35"/><circle cx="19" cy="11.2" r=".35"/><circle cx="21" cy="11.2" r=".35"/></g><circle cx="9.6" cy="14.6" r="2" fill="#5a6068" stroke="#8b9198" stroke-width=".4"/><path d="M20 11.8 L18.6 15.6 M20 11.8 L21.4 15.6" stroke="#8b9198" stroke-width=".6"/>',
});   // Symbole der neuen Waffen (N51)
for (const id of ["mg", "sniper", "schrotflinte", "emp", "g36", "g36c", "akm", "mp5", "mg34"]) GUN_SVG[id] = '<g transform="translate(13 13) rotate(-38) scale(1.1) translate(-13 -12.8)">' + GUN_SVG[id] + "</g>";
for (const id in GUN_SPEC) INV_ITEMS[id] = { name: GUN_SPEC[id].name, art: "Waffe", stack: 1, svg: GUN_SVG[id] };
Object.assign(INV_ITEMS, GUN_AMMO); Object.assign(INV_DESC, GUN_DESC);
INV_DESC.munition = "9-mm-Patronen für Pistole und Maschinengewehr.";
if (typeof INV_TEST_ALLE !== "undefined" && INV_TEST_ALLE) { for (const id of [...Object.keys(GUN_SPEC), ...Object.keys(GUN_AMMO)]) if (!invHas(id)) invAdd(id, INV_ITEMS[id].stack); }
invRender();

// ---- Anzeige: Munition, Zielfernrohr ----
const GUN_UI = (() => {
  const am = Object.assign(document.createElement("div"), { id: "gun-ammo" }); am.style.cssText = "position:fixed;right:max(3%,24px);bottom:calc(env(safe-area-inset-bottom,0px) + 250px);z-index:6;padding:4px 10px;border-radius:8px;background:rgba(12,14,18,.72);color:#fff;font:700 18px system-ui,sans-serif;pointer-events:none;text-shadow:0 1px 2px #000";
  am.hidden = true; document.body.appendChild(am);
  const sc = Object.assign(document.createElement("div"), { id: "gun-scope" }); sc.hidden = true;
  sc.style.cssText = "position:fixed;inset:0;z-index:3;pointer-events:none;background:radial-gradient(circle at 50% 50%, transparent 0, transparent min(38vh,38vw), #000 calc(min(38vh,38vw) + 2px))";
  sc.innerHTML = '<div style="position:absolute;left:0;right:0;top:50%;height:1px;background:rgba(0,0,0,.85)"></div><div style="position:absolute;top:0;bottom:0;left:50%;width:1px;background:rgba(0,0,0,.85)"></div>' +
    '<div style="position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:#e33"></div>';
  document.body.appendChild(sc); return { am, sc };
})();
function gunAmmoText() { const id = GUN.cur; if (!id) return ""; const S = GUN_SPEC[id]; if (S.emp) return "EMP-Ladung " + GUN.mag[id] + " / " + S.mag + (GUN.mag[id] < S.mag ? "  ·  lädt " + Math.ceil(S.recharge - (GUN.empT || 0)) + " s" : ""); return (GUN.rel > 0 ? "lädt …" : GUN.mag[id] + " / " + S.mag) + "  ·  " + invCount(S.ammo); }

// ---- Ton (eigener Audio-Kontext, entsteht beim ersten Schuss = Mausklick) ----
function gunSound(id, empty) {
  try { const A = GUN.audio || (GUN.audio = new (window.AudioContext || window.webkitAudioContext)()); if (A.state === "suspended") A.resume();
    const vol = (typeof ENGINE !== "undefined" && ENGINE.vol !== undefined ? ENGINE.vol : 0.7) * (typeof ENGINE !== "undefined" && ENGINE.muted ? 0 : 1); if (vol <= 0) return;
    const [v, len, f] = empty ? [0.25, 0.04, 3000] : GUN_SPEC[id].snd, n = Math.floor(A.sampleRate * len), buf = A.createBuffer(1, n, A.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, empty ? 1 : 2.6);
    const src = A.createBufferSource(), lp = A.createBiquadFilter(), g = A.createGain(), t = A.currentTime; src.buffer = buf; lp.type = "lowpass"; lp.frequency.setValueAtTime(f, t); lp.frequency.exponentialRampToValueAtTime(120, t + len);
    g.gain.value = v * vol; src.connect(lp); lp.connect(g); g.connect(A.destination); src.start(t);
    if (!empty) { const o = A.createOscillator(), og = A.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15); og.gain.setValueAtTime(v * vol * 0.8, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(og); og.connect(A.destination); o.start(t); o.stop(t + 0.2); }
  } catch (e) {} }

// ---- Treffer-Effekte (Hauptszene) ----
const GUN_FX = { spark: new THREE.SpriteMaterial({ map: GUN_FLASH_TEX, color: 0xffe0a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  dust: new THREE.SpriteMaterial({ color: 0x8a8476, transparent: true, opacity: 0.6, depthWrite: false }),
  tracer: new THREE.LineBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.7, depthWrite: false }) };
function gunFx(kind, a, b) { let o;
  if (kind === "tracer") { o = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a.clone(), b.clone()]), GUN_FX.tracer); o.userData.life = 0.05; }
  else { o = new THREE.Sprite(kind === "spark" ? GUN_FX.spark : GUN_FX.dust.clone()); o.position.copy(a); o.scale.setScalar(kind === "spark" ? 0.25 : 0.35); o.userData.life = kind === "spark" ? 0.08 : 0.6; o.userData.grow = kind === "dust"; }
  o.userData.dynamic = true; o.userData.t = 0; o.frustumCulled = false; scene.add(o); GUN.fx.push(o); }

// ---- Schiessen ----
function gunTrigger(on) { const id = weaponHeld(); if (!GUN_SPEC[id]) return; if (on && (GUN.cd > 0 || GUN.rel > 0)) { GUN.trig = !touch && GUN_SPEC[id].auto; return; } GUN.trig = on && !touch && GUN_SPEC[id].auto; if (on) gunFire(id); }
function gunReload(id) { const S = GUN_SPEC[id]; if (!S || S.emp || GUN.rel > 0 || GUN.mag[id] >= S.mag) return; if (!invHas(S.ammo)) { toast("Keine " + INV_ITEMS[S.ammo].name + " mehr"); return; } GUN.rel = S.reload; GUN.relId = id; }
function gunFire(id) {
  const S = GUN_SPEC[id]; if (S.emp) return empFire(id, S); if (GUN.mag[id] <= 0) { gunSound(id, true); GUN.cd = 0.25; if (invHas(S.ammo)) gunReload(id); else toast("Keine " + INV_ITEMS[S.ammo].name + " – Magazin leer"); return; }
  GUN.mag[id]--; gunSave(); GUN.cd = S.rate; GUN.kick = 1; GUN.flashT = 0.05; gunSound(id);
  if (id === "schrotflinte" || id === "sniper") GUN.cycle = 1;                         // Pumpe bzw. Kammer nachladen (Animation)
  camera.updateMatrixWorld(); const o = GUN.a.copy(camera.position), fwd = camera.getWorldDirection(GUN.d).clone(), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), rt = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const sp = AIM.on ? S.spreadAim : S.spread, mz = gunModel(id).userData.muzzle.clone(); gunPose(); if (GUN.g) GUN.g.updateMatrixWorld(true); const mw = GUN.g ? GUN.g.localToWorld(mz) : o.clone();
  for (let k = 0; k < S.pellets; k++) {
    const r = sp * Math.sqrt(Math.random()), a = Math.random() * Math.PI * 2, dir = fwd.clone().addScaledVector(rt, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize();
    const st = o.clone().addScaledVector(dir, 0.35), end = o.clone().addScaledVector(dir, S.range), h = shotSeg(st, end, null, S.range > 200 ? 0.6 : 0.4), p = h ? h.p : end;
    if (h) { gunFx("spark", p); gunFx("dust", p); if (h.hit && h.hit.veh) gunDamage(h.hit.veh, p, S.dmg); if (typeof atmShot === "function") atmShot(p, S.dmg); }   // Bankautomat aufbrechen (bankautomat.js, N18)
    if (typeof scheibeShot === "function") scheibeShot(st, p);   // Schiessstand-Scheiben (gotham-orte.js)
    if (k === 0 && (id === "mg" || id === "sniper" || Math.random() < 0.3)) gunFx("tracer", mw, p); }
  const kp = S.kick * (AIM.on ? 0.6 : 1); player.pitch = Math.min(1.5, player.pitch + kp); player.yaw += (Math.random() - 0.5) * kp * 0.4;   // Rueckstoss
  if (GUN.mag[id] === 0 && invHas(S.ammo)) gunReload(id);
}
// Schaden an Fahrzeugen (Nicolas 2026-11-17 "weiter"): Treffer sammeln Punkte, je 100 Punkte kostet ein Panzerungs-Treffer (vehHit, schiessen.js: kleine Explosion,
// bei 0 Wrack). Normales Auto (Panzerung 1) also ca. 10 Pistolen-, 15 MG-, 2 Sniper-Schuss.
function gunDamage(v, p, dmg) { if (typeof vehHit !== "function" || v.dead) return; v.bdmg = (v.bdmg || 0) + dmg; if (v.bdmg >= 100) { v.bdmg -= 100; vehHit(v, p.clone()); } }
// Lage der Hand-Waffe vor der Kamera (Hueftanschlag bzw. Zielen), Rueckstoss, Nachladen
function gunPose() { const id = GUN.cur, g = GUN.g; if (!id || !g) return; const S = GUN_SPEC[id], a = GUN.ads, h = S.hip, d = S.ads;
  const x = h[0] + (d[0] - h[0]) * a, y = h[1] + (d[1] - h[1]) * a, z = h[2] + (d[2] - h[2]) * a + GUN.kick * 0.045, rl = GUN.rel > 0 ? Math.sin(Math.min(1, (S.reload - GUN.rel) / S.reload) * Math.PI) : 0;
  g.position.copy(camera.position); g.quaternion.copy(camera.quaternion); g.translateX(x); g.translateY(y - rl * 0.12); g.translateZ(z);
  g.rotateX(GUN.kick * 0.08 + rl * 0.6); g.rotateY((1 - a) * 0.06); g.rotateZ(rl * 0.3); }
function gunStep(dt) {
  empStep(dt);
  const id = weaponHeld(), on = !!GUN_SPEC[id] && onFoot();
  if (GUN.cur !== (on ? id : null)) { if (GUN.g) GUN.scene.remove(GUN.g); GUN.cur = on ? id : null; GUN.g = on ? gunModel(id) : null; if (GUN.g) GUN.scene.add(GUN.g); GUN.trig = false; GUN.rel = 0; GUN.ads = 0; }
  GUN.cd = Math.max(0, GUN.cd - dt); GUN.kick = Math.max(0, GUN.kick - dt * 9); GUN.cycle = Math.max(0, (GUN.cycle || 0) - dt * 2.2);
  for (let i = GUN.fx.length - 1; i >= 0; i--) { const o = GUN.fx[i]; o.userData.t += dt; const k = o.userData.t / o.userData.life; if (o.userData.grow) { o.scale.setScalar(0.35 + k * 0.8); o.material.opacity = 0.6 * (1 - k); }
    if (k >= 1) { scene.remove(o); if (o.isLine) o.geometry.dispose(); else if (o.userData.grow) o.material.dispose(); GUN.fx.splice(i, 1); } }
  const scopeOn = on && GUN_SPEC[id].scope && AIM.on && GUN.ads > 0.9;
  GUN_UI.sc.hidden = !scopeOn; GUN_UI.am.hidden = !on; const ar = document.getElementById("aim-ring"); if (ar) ar.style.visibility = scopeOn ? "hidden" : ""; if (!on) return;
  GUN_UI.am.textContent = gunAmmoText();
  if (GUN.rel > 0) { GUN.rel -= dt; if (GUN.rel <= 0) { const S = GUN_SPEC[GUN.relId], need = S.mag - GUN.mag[GUN.relId], have = Math.min(need, invCount(S.ammo)); if (have > 0 && invTake(S.ammo, have)) GUN.mag[GUN.relId] += have; GUN.rel = 0; gunSave(); } }
  if (GUN.trig && GUN.cd <= 0 && GUN.rel <= 0) gunFire(id);
  GUN.ads += ((AIM.on ? 1 : 0) - GUN.ads) * Math.min(1, dt * 14);
  { const U = GUN.g.userData; if (U.pumpe) U.pumpe.position.z = -0.36 + Math.sin(GUN.cycle * Math.PI) * 0.06; if (U.ladung) U.ladung.children.forEach((q, k) => q.material = k < GUN.mag.emp ? gunMat().glut : gunMat().matt); }   // Pumpe beim Repetieren, Ladeanzeige des EMP-Gewehrs
  GUN.g.userData.flash.visible = GUN.flashT > 0; if (GUN.flashT > 0) { GUN.flashT -= dt; GUN.g.userData.flash.material.rotation = Math.random() * 6; }
  GUN.g.visible = !scopeOn;
  const n = typeof night !== "undefined" ? night : 0; GUN.hemi.intensity = 1.1 - n * 0.6; GUN.sun.intensity = 2.2 - n * 1.4; GUN.fill.intensity = 0.9 - n * 0.5;
}
// nach dem Hauptbild: Hand-Waffe ueber alles (eigene Tiefe)
function gunRender() { if (!GUN.cur || !GUN.g || (typeof dpAn === "function" && dpAn())) return; gunPose(); const ac = renderer.autoClear; renderer.autoClear = false; renderer.clearDepth(); renderer.render(GUN.scene, camera); renderer.autoClear = ac; }
// Zielfernrohr des Scharfschuetzengewehrs: Mausrad zoomt weiter auf den Zielpunkt (Nicolas 2026-11-18: "beim Zielen mit dem Scharfschuetzengewehr soll man mit dem Mausrad noch auf den roten Punkt reinzoomen koennen, aehnlich wie beim Panzer"): Faktor 1-4 auf die 6-fache Vergroesserung (bis 24-fach), Maus wird mit feiner; bleibt bis zum Waffenwechsel.
const GUN_SZ = { k: 1, id: null };
const gunZoom = () => { const id = weaponHeld(); if (GUN_SZ.id !== id) { GUN_SZ.id = id; GUN_SZ.k = 1; } return GUN_SPEC[id] ? GUN_SPEC[id].zoom * (id === "sniper" ? GUN_SZ.k : 1) : 1.8; };
addEventListener("wheel", e => { if (typeof AIM === "undefined" || !AIM.on || weaponHeld() !== "sniper") return; e.preventDefault(); e.stopImmediatePropagation();   // nicht die Hotbar wechseln
  GUN_SZ.k = Math.max(1, Math.min(4, GUN_SZ.k * (e.deltaY < 0 ? 1.25 : 0.8))); if (GUN_SZ.k < 1.05) GUN_SZ.k = 1; if (typeof invName === "function") invName("Zielfernrohr " + Math.round(GUN_SPEC.sniper.zoom * GUN_SZ.k) + "×"); }, { capture: true, passive: false });
addEventListener("mouseup", e => { if (e.button === 0) GUN.trig = false; });
addEventListener("blur", () => { GUN.trig = false; });
addEventListener("keydown", e => { if (e.code === "KeyR" && !e.repeat && GUN.cur && onFoot()) gunReload(GUN.cur); });

// ---- EMP-Gewehr: Puls, Wirkung, Aufladen (Nicolas 2026-11-17) ----
// Strahl aus der Bildmitte bis 120 m (shotSeg); am Einschlag eine blaue Kugel, die auf empR waechst und verblasst, dazu ein Leuchtstrahl von der Muendung.
// Getroffen werden: das direkt getroffene Fahrzeug und alle Fahrzeuge (VEH, Werkstatt auch AKT) und Busse (GBUS) im Umkreis: v.empT = Zeitpunkt, bis zu dem der Motor aus ist.
const EMP = { fx: [], ringM: new THREE.MeshBasicMaterial({ color: 0x8ff0ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  beamM: new THREE.LineBasicMaterial({ color: 0x8ff0ff, transparent: true, opacity: 0.9 }) };
const empDead = v => !!(v && v.empT && v.empT > performance.now());
function empFire(id, S) {
  if (GUN.mag[id] <= 0) { GUN.cd = 0.3; if (typeof toast === "function") toast("EMP lädt noch …"); return; }
  GUN.mag[id]--; gunSave(); GUN.cd = S.rate; GUN.kick = 1; GUN.flashT = 0.08; gunSound(id);
  camera.updateMatrixWorld(); const o = camera.position.clone(), d = camera.getWorldDirection(new THREE.Vector3()), st = o.clone().addScaledVector(d, 0.35), end = o.clone().addScaledVector(d, S.range);
  const h = shotSeg(st, end, null, 0.6), p = h ? h.p.clone() : end;
  gunPose(); if (GUN.g) GUN.g.updateMatrixWorld(true); const mw = GUN.g ? GUN.g.localToWorld(gunModel(id).userData.muzzle.clone()) : o.clone();
  const beam = new THREE.Line(new THREE.BufferGeometry().setFromPoints([mw, p]), EMP.beamM.clone()); beam.frustumCulled = false; scene.add(beam); EMP.fx.push({ o: beam, t: 0, life: 0.25, beam: true });
  // flacher Ring waechst auf empR (zeigt den Wirkradius), kleiner Blitz bis 1,2 m (eine grosse Kugel faerbte das ganze Bild, wenn man nah stand)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 48), EMP.ringM.clone()); ring.rotation.x = Math.PI / 2; ring.position.copy(p); ring.position.y += 0.3; scene.add(ring); EMP.fx.push({ o: ring, t: 0, life: 0.7, R: S.empR });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), EMP.ringM.clone()); ball.position.copy(p); scene.add(ball); EMP.fx.push({ o: ball, t: 0, life: 0.3, R: 1.2 });
  const until = performance.now() + S.empT * 1000, hit = new Set(); let n = 0, nb = 0;
  if (h && h.hit && h.hit.veh) hit.add(h.hit.veh);
  if (typeof VEH !== "undefined") for (const v of VEH) { const q = v.g && v.g.position; if (q && Math.hypot(q.x - p.x, q.z - p.z) < S.empR && Math.abs(q.y - p.y) < S.empR) hit.add(v); }
  if (typeof AKT !== "undefined" && AKT && AKT.x !== undefined && Math.hypot(AKT.x - p.x, AKT.z - p.z) < S.empR) hit.add(AKT);
  for (const v of hit) { v.empT = until; n++; }
  if (typeof GBUS !== "undefined" && GBUS.buses) for (const b of GBUS.buses) { const q = b.g && b.g.position; if (q && Math.hypot(q.x - p.x, q.z - p.z) < S.empR + 4) { b.hold = Math.max(b.hold || 0, S.empT); b.v = 0; nb++; } }
  if (typeof toast === "function") toast(n + nb ? "EMP: " + (n ? n + " Fahrzeug" + (n > 1 ? "e" : "") : "") + (n && nb ? " und " : "") + (nb ? nb + " Bus" + (nb > 1 ? "se" : "") : "") + " lahmgelegt (" + S.empT + " s)" : "EMP: nichts Elektronisches getroffen");
  EMP.last = { p, n, nb };
}
function empStep(dt) {
  const S = GUN_SPEC.emp; if (GUN.mag.emp < S.mag) { GUN.empT = (GUN.empT || 0) + dt; if (GUN.empT >= S.recharge) { GUN.empT = 0; GUN.mag.emp++; gunSave(); } } else GUN.empT = 0;
  for (let i = EMP.fx.length - 1; i >= 0; i--) { const F = EMP.fx[i]; F.t += dt; const k = Math.min(1, F.t / F.life);
    if (F.beam) F.o.material.opacity = 0.9 * (1 - k); else { F.o.scale.setScalar(0.3 + (F.R - 0.3) * Math.sqrt(k)); F.o.material.opacity = 0.55 * (1 - k); }
    if (k >= 1) { scene.remove(F.o); F.o.geometry.dispose(); F.o.material.dispose(); EMP.fx.splice(i, 1); } }
}
// Waffenwand (Nicolas 2026-11-18, N27: "hinter den Tisch eine Waffenwand, wo alle bisherigen Waffen hängen, mit Rechtsklick das Inventar der Wand"): Lochwand mit Rahmen,
// die Waffen hängen seitlich (Lauf nach links). Front -z, Boden y 0, Breite 3 m. Inhalt = Behälter "waffenwand" (inventar.js invBox); was nicht mehr drin ist, verschwindet von der Wand (waffenwandSync). Modell: buildWaffenwand in waffenmodelle.js.
const WAFFENWAND_INHALT = [["sniper", 1], ["mg", 1], ["schrotflinte", 1], ["emp", 1], ["pistole", 1], ["greifhaken", 1], ["batarang", 6], ["rauchbombe", 4], ["munition", 64], ["gewehrmunition", 40], ["schrot", 32]];
function waffenwandSync(wall, B) { for (const id in wall.userData.items) { const n = invBoxCount(B, id); wall.userData.items[id].forEach((o, k) => o.visible = k < n); } }   // so viele Stueck sichtbar wie im Behaelter (hoechstens die gebauten)
