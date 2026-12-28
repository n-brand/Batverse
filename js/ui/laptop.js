// Batverse – Laptops (Nicolas 2026-11-17, Notizen N5: "in der Werkstatt einen Laptop platzieren, aehnlich wie der Bankautomat, nur mit anderem UI und anderen Funktionen;
// direkt daneben einen zweiten mit anderem Hardware-Design; Software gleich, aber nicht jeder PC hat jede App; Benutzername schon drin; entsperrt / ohne Passwort / mit Passwort;
// Apps Web (angeheftete Seiten wie GTA V, ueberall angemeldet), Kontakte (Polizei, Taxi, Krankenwagen, Feuerwehr), E-Mail, Karten"). Plan: PLAN-LAPTOP.md.
// Klassisches Skript fuer Werkstatt (vor werkstatt.js) und spaeter das Spiel. Beim Laden nur Daten und Funktionen; Oberflaeche und Stile entstehen beim ersten Oeffnen.
// 3D: buildLaptop(id), buildLaptopTisch() (Tisch mit A und B; Gruppen tragen userData.kind "laptop" und userData.id). Oeffnen: laptopOpen(id), Schliessen: laptopClose().
// Gespeichert (localStorage): wm-boerse (Kurse, Verlauf, Depot), wm-immo (eigene Immobilien), wm-mail (Kaufbestaetigungen). Konto, Inventar: konto.js, inventar.js.
"use strict";
const LAPTOP_DEF = {
  A: { name: "Wayne Book", user: "Bruce Wayne", lock: "offen", pw: "", apps: ["web", "kontakte", "mail", "karten", "einst"], hw: "silber", wp: 0 },
  B: { name: "Nightfall X17", user: "Bruce Wayne", lock: "passwort", pw: "gotham", hint: "Die Stadt, klein geschrieben", apps: ["web", "mail", "karten", "einst"], hw: "schwarz", wp: 1 },
};
// lock: "offen" = entsperrt, "ohne" = kein Passwort (Anmelden per Klick), "passwort" = Passwort noetig
const LT = { cur: null, el: null, locked: {}, off: {}, sleep: {}, boot: null, pmenu: false, app: null, web: "start", hist: [], mail: 0, call: null, err: "", tick: 0, map: null, screens: {} };

const LT_APPS = {
  web: ["Web", "#2f7de1", '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'],
  kontakte: ["Kontakte", "#2fa36b", '<circle cx="12" cy="9" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>'],
  mail: ["E-Mail", "#e0a32f", '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'],
  einst: ["Einstellungen", "#6b7380", '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'],
  karten: ["Karten", "#d1453b", '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>'],
};
// Symbole der Oberflaeche (Linien wie die App-Symbole; Nicolas 2026-11-17: "Icons muessen verschoenert werden")
const LT_IC = { back: '<path d="M15 5l-7 7 7 7"/>', home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v9h4v-5h4v5h4v-9"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', go: '<path d="M5 12h14M13 6l6 6-6 6"/>', power: '<path d="M12 3v8M6.5 6.5a8 8 0 1 0 11 0"/>',
  mond: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>', neu: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/>' };
const ltSvg = (p, s = 24) => '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + p + "</svg>";
const ltEsc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const ltFmt = n => typeof kontoFmt === "function" ? kontoFmt(n) : Math.round(n).toLocaleString("de-CH") + " $";
const ltLoad = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v || d; } catch (e) { return d; } };
const ltSave = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

// ---- Web-Seiten (angeheftet, ueberall angemeldet) ----
const LT_SITES = [
  ["budget", "Budget Cars", "budgetcars.gotham", "#f2b134", "Gebrauchtwagen, Fabrikviertel"],
  ["prestige", "Prestige Motors", "prestige-motors.gotham", "#b8954a", "Luxusfahrzeuge, Uptown"],
  ["defense", "Defense Supply", "defense-supply.gotham", "#6f8a45", "Ausgemustertes Militärgerät"],
  ["guns", "Guns & Ammo", "gunsandammo.gotham", "#d8443a", "Pistolen, Flinten, Munition"],
  ["arms", "Gotham Arms", "gotham-arms.gotham", "#7d8c50", "Schweres Gerät"],
  ["boerse", "Gotham Stock Exchange", "gse.gotham", "#1f9d6b", "Aktien und Depot"],
  ["bank", "Gotham City Bank", "gothamcitybank.gotham", "#2f6fd6", "Konto, Bargeld, Buchungen"],
  ["immo", "Gotham Estates", "gotham-estates.gotham", "#8a5bd6", "Immobilien kaufen, eigene Objekte"],
];
// Einstellungen je Laptop (App "Einstellungen", Nicolas 2026-11-17): Hintergrund, Helligkeit, Sperre/Passwort, Cookies (Anmeldungen auf Websites), Verlauf. localStorage wm-laptops.
const LTS = (() => { try { return JSON.parse(localStorage.getItem("wm-laptops") || "null") || {}; } catch (e) { return {}; } })();
const ltSaveCfg = () => { try { localStorage.setItem("wm-laptops", JSON.stringify(LTS)); } catch (e) {} };
function ltD(id) { const D = LAPTOP_DEF[id]; if (!D) return null; const S = LTS[id] || (LTS[id] = {});
  if (!S.cookies) S.cookies = LT_SITES.map(x => x[0]); if (!S.verlauf) S.verlauf = []; if (S.hell === undefined) S.hell = 1;
  return { ...D, ...S, apps: D.apps }; }
const ltSet = (id, k, v) => { ltD(id); LTS[id][k] = v; ltSaveCfg(); };
for (const id in LAPTOP_DEF) LT.locked[id] = ltD(id).lock !== "offen";
// Kataloge: im Spiel aus handy.js (HANDY_SHOPS), sonst (Werkstatt) diese Kopie der Namen und Preise
const LT_SHOPMAP = { budget: "billig", prestige: "teuer", defense: "militaer", guns: "waffen", arms: "arms" };
const LT_CARS = { budget: [["Motorrad", 9000], ["Streetfighter", 14000], ["Gotham Taxi", 18000], ["Abschleppwagen", 45000], ["DeLorean", 65000], ["Nachtfalke (Auto)", 120000]],
  prestige: [["G-Klasse", 180000], ["Aventador", 420000], ["Spectre", 430000], ["Rolls-Royce", 460000], ["Terzo Millennio", 2500000]],
  defense: [["Muldenkipper", 900000], ["Panzer", 3500000], ["Duro IIIP", 650000], ["Piranha I Kommandofahrzeug", 1200000], ["Piranha I Sanitätsfahrzeug", 1100000], ["Panzerjäger 90", 2500000], ["Minotaurus (Drohnenpanzer)", 1800000], ["Tumbler", 5000000]] };
const LT_WAREN = { guns: [["pistole", 2500, 1], ["schrotflinte", 6500, 1], ["munition", 150, 32], ["schrot", 180, 16]], arms: [["mg", 18000, 1], ["sniper", 24000, 1], ["g36", 22000, 1], ["g36c", 19000, 1], ["akm", 15000, 1], ["mp7", 16000, 1], ["mp5", 14000, 1], ["mg34", 30000, 1], ["sturmmunition", 450, 30], ["munition", 150, 32], ["gewehrmunition", 400, 20]] };

// ---- Boerse: Kurse laufen zufaellig weiter (je 4 s ein Schritt, verpasste Zeit beim Oeffnen bis 60 Schritte) ----
const LT_STOCKS = [["WYNE", "Wayne Enterprises", 412], ["PMG", "Prestige Motors Group", 88], ["BGC", "Budget Cars", 14.5], ["ACE", "Ace Chemicals", 37], ["KANE", "Kane Textiles", 22], ["GARM", "Gotham Arms", 64], ["GCB", "Gotham City Bank", 129], ["GTRN", "Gotham Transit", 9.8]];
const LTB = ltLoad("wm-boerse", null) || { p: {}, h: {}, d: {}, t: Date.now() };
for (const [s, , p0] of LT_STOCKS) { if (!LTB.p[s]) LTB.p[s] = p0; if (!LTB.h[s]) LTB.h[s] = [p0]; }
function ltStockStep(n) { for (let k = 0; k < n; k++) for (const [s, , p0] of LT_STOCKS) { const p = LTB.p[s], drift = (p0 - p) / p0 * 0.01, q = Math.max(0.5, p * (1 + drift + (Math.random() - 0.5) * 0.03)); LTB.p[s] = Math.round(q * 100) / 100; const h = LTB.h[s]; h.push(LTB.p[s]); if (h.length > 48) h.shift(); }
  LTB.t = Date.now(); ltSave("wm-boerse", LTB); }
function ltStockCatchUp() { const n = Math.min(60, Math.floor((Date.now() - (LTB.t || Date.now())) / 4000)); if (n > 0) ltStockStep(n); }

// ---- Immobilien (Bruce besitzt Manor und Tower; Angebote kaufbar, Wert steigt langsam mit der Spielzeit) ----
const LT_IMMO = [
  { id: "manor", name: "Wayne Manor", ort: "Anwesen ausserhalb der Stadt", preis: 85000000, eigen: true, map: null },
  { id: "tower", name: "Wayne Tower", ort: "Zentrum, Wayne Circle", preis: 1200000000, eigen: true, map: [-2050, -100] },
  { id: "penthouse", name: "Penthouse Uptown", ort: "Uptown, 48. Stock", preis: 4200000, map: [-1700, -1200] },
  { id: "loft", name: "Loft in den Narrows", ort: "Narrows, Fabrikgebäude", preis: 380000, map: [-2650, 1050] },
  { id: "diner", name: "Diner East End", ort: "East End, mit Wohnung darüber", preis: 240000, map: [-1450, 600] },
  { id: "halle", name: "Lagerhalle am Hafen", ort: "Hafen, 1 200 m²", preis: 650000, map: [-3050, 1500] },
  { id: "garage", name: "Tiefgaragenplatz Midtown", ort: "Midtown", preis: 95000, map: [-2250, 300] },
  { id: "wohnung", name: "Wohnung Midtown", ort: "Midtown, 3 Zimmer", preis: 820000, map: [-2350, 200] },
];
const LTI = ltLoad("wm-immo", null) || { own: {} };
for (const o of LT_IMMO) if (o.eigen && !LTI.own[o.id]) LTI.own[o.id] = { preis: o.preis, t: Date.now() - 10 * 20 * 60000 };   // seit 10 Spieltagen im Besitz
const ltImmoWert = id => { const o = LTI.own[id]; if (!o) return 0; const tage = (Date.now() - o.t) / (20 * 60000); return Math.round(o.preis * (1 + 0.001 * tage) / 1000) * 1000; };   // +0,1 % je Spieltag (20 min)

// ---- E-Mails ----
const LT_MAILS = [
  { von: "Gotham City Bank", betreff: "Willkommen im Online-Banking", text: "Hallo Bruce Wayne,\n\nIhr Online-Banking ist eingerichtet. Kontostand und Buchungen finden Sie jederzeit unter gothamcitybank.gotham.\n\nFreundliche Grüsse\nGotham City Bank" },
  { von: "Gotham Estates", betreff: "Wertschätzung Ihrer Immobilien", text: "Sehr geehrter Herr Wayne,\n\ndie aktuelle Wertschätzung Ihrer Objekte finden Sie in Ihrem Konto unter gotham-estates.gotham. Wayne Manor und Wayne Tower sind erfasst.\n\nGotham Estates" },
  { von: "Gotham Gazette", betreff: "Newsletter: Neues Casino in Uptown eröffnet", text: "Art déco in Schwarz und Gold: das neue Casino in Uptown hat seine Türen geöffnet. Neonbuchstaben, Roulette auf dem Dach, Suchscheinwerfer in der Nacht.\n\nGotham Gazette" },
  { von: "Gotham Stock Exchange", betreff: "Ihr Depot ist bereit", text: "Sie können ab sofort Aktien von Wayne Enterprises und weiteren Gotham-Firmen handeln. Kurse aktualisieren sich laufend.\n\nGSE" },
];
const LTM = ltLoad("wm-mail", null) || { list: [] };
function ltMailAdd(von, betreff, text) { LTM.list.unshift({ t: Date.now(), von, betreff, text }); LTM.list.length = Math.min(LTM.list.length, 30); ltSave("wm-mail", LTM); }
function ltMails() { const log = typeof KONTO !== "undefined" ? KONTO.log.slice(0, 5).map(b => ({ t: b.t, von: "Gotham City Bank", betreff: "Kontobewegung: " + (b.n > 0 ? "+" : "") + ltFmt(b.n), text: "Buchung: " + b.grund + "\nBetrag: " + ltFmt(b.n) + "\nZeit: " + new Date(b.t).toLocaleString("de-CH") })) : [];
  return [...LTM.list, ...log, ...LT_MAILS.map((m, i) => ({ ...m, t: 0, fest: i }))]; }

// ---- Kontakte ----
const LT_KONTAKTE = [
  ["polizei", "Polizei (GCPD)", "911", "#2f5fd6", "Gotham City Police Department, Notruf. Ein Streifenwagen ist unterwegs zu Ihrem Standort."],
  ["taxi", "Gotham Cab Co.", "555-0199", "#e8b400", "Gotham Cab Co., guten Tag. Ein Taxi ist in wenigen Minuten bei Ihnen."],
  ["kranken", "Krankenwagen", "911", "#d9343b", "Rettungsdienst Gotham General. Ein Krankenwagen ist auf dem Weg."],
  ["feuerwehr", "Feuerwehr", "911", "#e2622b", "Gotham Fire Department. Ein Löschfahrzeug ist alarmiert."],
];

// ---- 3D-Modelle ----
function ltCanvas(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
// Eigenes Hintergrundbild (Nicolas 2026-11-18, N41: "eigenes Hintergrundbild fuer Handy und Laptop hochladen, stark verpixelt gespeichert, um Speicher zu sparen"):
// Bild auf w x h Pixel verkleinern (Ausschnitt wie cover), als JPEG-dataURL (ca. 1-3 KB); angezeigt mit image-rendering: pixelated.
function ltPixel(file, w, h) { return new Promise((ok, no) => { if (!file || !String(file.type).startsWith("image/")) return no(new Error("kein Bild")); const u = URL.createObjectURL(file), im = new Image();
  im.onload = () => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), k = Math.max(w / im.width, h / im.height); x.imageSmoothingQuality = "high";
    x.drawImage(im, (w - im.width * k) / 2, (h - im.height * k) / 2, im.width * k, im.height * k); URL.revokeObjectURL(u); ok(c.toDataURL("image/jpeg", 0.85)); };
  im.onerror = () => { URL.revokeObjectURL(u); no(new Error("Bild nicht lesbar")); }; im.src = u; }); }
const LT_IMG = {};   // geladene eigene Bilder fuer den 3D-Bildschirm
function ltWpStyle(D) { return D.wp === 3 && D.bild ? "background:#000 url(" + D.bild + ") center/cover;image-rendering:pixelated;" : ""; }
function ltWallpaper(c, w, h, wp, bild) {
  if (wp === 3 && bild) { let im = LT_IMG[bild]; if (!im) { im = LT_IMG[bild] = new Image(); im.onload = () => { for (const id in LT.screens) ltScreenDraw(id); }; im.src = bild; }
    c.fillStyle = "#000"; c.fillRect(0, 0, w, h); if (im.complete && im.naturalWidth) { c.imageSmoothingEnabled = false; c.drawImage(im, 0, 0, w, h); c.imageSmoothingEnabled = true; } return; }
  const g = c.createLinearGradient(0, 0, w * 0.4, h);
  if (wp === 1) { g.addColorStop(0, "#2a0608"); g.addColorStop(0.55, "#120405"); g.addColorStop(1, "#050505"); }
  else if (wp === 2) { g.addColorStop(0, "#0f2e2a"); g.addColorStop(0.6, "#2c6e63"); g.addColorStop(1, "#e8c07a"); }
  else { g.addColorStop(0, "#0d1b3d"); g.addColorStop(0.6, "#3b2a6b"); g.addColorStop(1, "#c76b4a"); }
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = wp === 1 ? "rgba(255,40,50,.18)" : "rgba(255,230,190,.85)"; c.beginPath(); c.arc(w * 0.78, h * 0.22, h * 0.07, 0, Math.PI * 2); c.fill();
  c.fillStyle = wp === 1 ? "#0a0203" : wp === 2 ? "#08201c" : "#0b0f1f"; let x = 0, r = 7; while (x < w) { r = (r * 9301 + 49297) % 233280; const bw = w * (0.03 + r / 233280 * 0.05), bh = h * (0.12 + ((r * 7) % 100) / 100 * 0.3); c.fillRect(x, h - bh, bw, bh); x += bw + w * 0.004; }
}
function ltScreenDraw(id) {
  const T = LT.screens[id]; if (!T) return; const cv = T.image, c = cv.getContext("2d"), w = cv.width, h = cv.height, D = ltD(id);
  if (LT.off[id] || LT.sleep[id] || (LT.boot && LT.cur === id)) { c.fillStyle = "#000"; c.fillRect(0, 0, w, h); if (!LT.off[id] && !LT.sleep[id]) { c.fillStyle = D.hw === "silber" ? "#e9ecef" : "#ff2a36"; c.textAlign = "center"; c.font = "bold " + h * 0.16 + "px Georgia, serif"; c.fillText(D.hw === "silber" ? "W" : "NIGHTFALL", w / 2, h * 0.55); } T.needsUpdate = true; return; }   // aus bzw. startet
  ltWallpaper(c, w, h, D.wp, D.bild); c.textAlign = "center"; c.fillStyle = "#fff";
  const now = ltTime();
  if (LT.locked[id]) { c.font = "300 " + h * 0.2 + "px Segoe UI, Arial"; c.fillText(now, w / 2, h * 0.36); c.beginPath(); c.fillStyle = "rgba(255,255,255,.2)"; c.arc(w / 2, h * 0.56, h * 0.08, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#fff"; c.font = "600 " + h * 0.06 + "px Segoe UI, Arial"; c.fillText(D.user, w / 2, h * 0.76); }
  else { c.fillStyle = "rgba(10,12,18,.75)"; c.fillRect(0, h * 0.92, w, h * 0.08); for (const [k, a] of D.apps.entries()) { c.fillStyle = LT_APPS[a][1]; c.fillRect(w * 0.03, h * (0.05 + k * 0.13), h * 0.09, h * 0.09); }
    if (LT.cur === id && LT.app) { c.fillStyle = "#f4f5f7"; c.fillRect(w * 0.06, h * 0.06, w * 0.88, h * 0.8); c.fillStyle = "#e3e6ea"; c.fillRect(w * 0.06, h * 0.06, w * 0.88, h * 0.06); c.fillStyle = "#333"; c.font = "600 " + h * 0.04 + "px Segoe UI, Arial"; c.textAlign = "left"; c.fillText(LT_APPS[LT.app][0], w * 0.08, h * 0.105); } }
  T.needsUpdate = true;
}
// Neu modelliert (Nicolas 2026-12-24 "Tisch mit Tasche, Batarang, Koffer, Laptops, Muelleimer und Waffen ueberarbeiten"): beide Laptops mit einzelnen beschrifteten Tasten (Schweizer Belegung),
// Trackpad, Anschluessen, Scharnier, Glasrahmen mit Kamera und Fuessen. Masse, Deckelwinkel und Bildschirm (LT.screens[id]) wie bisher. Sitzplatz ist vorne (-z): links = +x.
const LT_TASTEN = [
  [["esc"], ["F1"], ["F2"], ["F3"], ["F4"], ["F5"], ["F6"], ["F7"], ["F8"], ["F9"], ["F10"], ["F11"], ["F12"], ["entf", 1.5]],
  [["§"], ["1"], ["2"], ["3"], ["4"], ["5"], ["6"], ["7"], ["8"], ["9"], ["0"], ["'"], ["^"], ["←", 1.5]],
  [["tab", 1.5], ["Q"], ["W"], ["E"], ["R"], ["T"], ["Z"], ["U"], ["I"], ["O"], ["P"], ["Ü"], ["¨"], ["↵"]],
  [["caps", 1.75], ["A"], ["S"], ["D"], ["F"], ["G"], ["H"], ["J"], ["K"], ["L"], ["Ö"], ["Ä"], ["$"], ["↵", 0.75]],
  [["⇧", 1.25], ["<"], ["Y"], ["X"], ["C"], ["V"], ["B"], ["N"], ["M"], [","], ["."], ["-"], ["⇧", 2.25]],
  [["fn"], ["ctrl"], ["alt"], ["cmd", 1.25], ["", 5], ["cmd", 1.25], ["alt"], ["◀"], ["▲"], ["▶"]],
];
const LT_BLOCK = [["num", "/", "*", "-"], ["7", "8", "9", "+"], ["4", "5", "6", "="], ["1", "2", "3", "↵"], ["0", "00", ",", "↵"]];
// Tasten (Sammler S, Mitte x/z, Breite, Tiefe, Hoehe der Handballenauflage y) und durchsichtige Schrift darueber; block = Ziffernblock rechts
function ltTasten(S, g, m, x0, z0, B, T, y, farbe, block, leucht) {
  const ein = block ? 18.9 : 14.5, u = B / ein, rh = T / 5.6, P = []; let z = z0 + T / 2;
  LT_TASTEN.forEach((R, r) => { const h = r ? rh : rh * 0.6; let k = 0; for (const [s, w = 1] of R) { P.push([s, x0 + B / 2 - (k + w / 2) * u, z - h / 2, w * u, h]); k += w; } z -= h; });
  if (block) { ["druck", "einfg", "pos1", "ende"].forEach((s, k) => P.push([s, x0 + B / 2 - (15.4 + k) * u, z0 + T / 2 - rh * 0.3, u, rh * 0.6])); S.put(block, mbQuader(0.4 * u, 0.0012, T + 0.002, 0.0003), x0 + B / 2 - 14.7 * u, y + 0.0005, z0); }
  if (block) LT_BLOCK.forEach((R, r) => R.forEach((s, k) => P.push([s, x0 + B / 2 - (15.4 + k) * u, z0 + T / 2 - rh * 0.6 - (r + 0.5) * rh, u, rh])));
  for (const [, x, zz, w, h] of P) S.put(m, mbQuader(w - 0.0022, 0.0018, h - 0.0022, 0.0004), x, y + 0.0011, zz);
  const px = 1024, py = Math.round(px * T / B), t = ltCanvas(px, py, c => { c.fillStyle = farbe; c.textAlign = "center"; c.textBaseline = "middle"; for (const [s, x, zz, w, h] of P) { if (!s) continue; const f = Math.min(s.length > 1 ? 13 : 25, h / T * py * 0.62); c.font = "600 " + f + "px Segoe UI, Arial"; c.fillText(s, (x0 + B / 2 - x) / B * px, (z0 + T / 2 - zz) / T * py); } });
  const sm = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, depthWrite: false, ...(leucht ? { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: leucht } : {}) });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(B, T).rotateX(-Math.PI / 2).rotateY(Math.PI), sm); pl.position.set(x0, y + 0.00215, z0); g.add(pl);
}
function buildLaptop(id) {
  const D = ltD(id), sil = D.hw === "silber", g = new THREE.Group(), W = sil ? 0.31 : 0.37, Dp = sil ? 0.215 : 0.26, t = sil ? 0.014 : 0.028, lt = sil ? 0.006 : 0.011, S = mbSammler(), K = mbSammler(), Q = mbQuader, rot = 0xff2a36;
  const body = sil ? mbMat(0xc7ccd2, { metalness: 0.9, roughness: 0.36 }, 0.75) : mbMat(0x1d1f23, { metalness: 0.6, roughness: 0.42 }, 0.45), taste = mbMat(sil ? 0x1f2125 : 0x17181b, { roughness: 0.55 }, 0.12), dunkel = mbMat(0x08090a, { roughness: 0.75 }), glas = mbMat(0x050608, { roughness: 0.07, metalness: 0.1 }, 0.55), gummi = mbMat(0x0c0c0d, { roughness: 0.95 }), hell = mbMat(sil ? 0xe9edf1 : 0x3a3d43, { metalness: 0.95, roughness: 0.18 }, 0.9), glut = new THREE.MeshBasicMaterial({ color: rot });
  const F = 0.0016;   // Fuesse
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.put(gummi, new THREE.CylinderGeometry(0.0065, 0.0065, F * 1.4, 16), sx * (W / 2 - 0.025), F * 0.7, sz * (Dp / 2 - 0.025));
  if (sil) {
    S.put(body, mbRahmen([W, Dp, 0.011], null, t - F, 0.0018), 0, F, 0);
    const kz = Dp / 2 - 0.02 - 0.047, kb = 0.268; S.put(dunkel, Q(kb + 0.003, 0.0004, 0.097, 0.0001), 0, t + 0.0001, kz); ltTasten(S, g, taste, 0, kz, kb, 0.094, t, "#e9ecef", false, 0.25);
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 26; j++) S.put(dunkel, new THREE.CircleGeometry(0.00055, 6).rotateX(-Math.PI / 2), sx * (0.1405 + i * 0.0026), t + 0.00012, kz - 0.0425 + j * 0.0034);   // Lautsprecher
    S.put(dunkel, mbRahmen([0.1166, 0.0686, 0.0055], null, 0.0002), 0, t, -0.0665); S.put(body, mbRahmen([0.1156, 0.0676, 0.005], null, 0.0003), 0, t, -0.0665); S.put(dunkel, mbRahmen([0.05, 0.004, 0.0019], null, 0.0003), 0, t - 0.0001, -Dp / 2 + 0.0024);   // Trackpad, Griffmulde
    for (const [sx, z, w, h] of [[1, 0.078, 0.0135, 0.0034], [1, 0.057, 0.0088, 0.003], [1, 0.042, 0.0088, 0.003], [-1, 0.07, 0.0135, 0.0045], [-1, 0.05, 0.0088, 0.003], [-1, 0.026, 0.024, 0.0022]]) S.put(dunkel, Q(0.0012, h, w, 0.0005), sx * (W / 2 - 0.0002), F + 0.0062, z); S.put(dunkel, new THREE.CylinderGeometry(0.0018, 0.0018, 0.001, 14).rotateZ(Math.PI / 2), W / 2 - 0.0001, F + 0.0062, 0.029);   // Anschluesse links und rechts
    S.put(gummi, new THREE.CylinderGeometry(0.0052, 0.0052, W * 0.82, 20).rotateZ(Math.PI / 2), 0, t - 0.0012, Dp / 2 - 0.0035);
  } else {
    S.put(body, mbPlatte([[-W / 2 + 0.024, Dp / 2], [W / 2 - 0.024, Dp / 2], [W / 2, Dp / 2 - 0.034], [W / 2, -Dp / 2 + 0.022], [W / 2 - 0.016, -Dp / 2], [-W / 2 + 0.016, -Dp / 2], [-W / 2, -Dp / 2 + 0.022], [-W / 2, Dp / 2 - 0.034]], F, t, 0.003));
    const kz = 0.0345, kb = 0.336; S.put(mbMat(0x2a0609, { emissive: rot, emissiveIntensity: 0.16, roughness: 0.8 }), Q(kb + 0.002, 0.0004, 0.107, 0.0001), 0, t + 0.0001, kz); ltTasten(S, g, taste, 0, kz, kb, 0.104, t, "#ff4a55", body, 1.1);
    S.put(dunkel, mbRahmen([0.1116, 0.0626, 0.004], null, 0.0002), 0.026, t, -0.0805); S.put(mbMat(0x202227, { roughness: 0.4, metalness: 0.3 }, 0.3), mbRahmen([0.11, 0.061, 0.0034], null, 0.0004), 0.026, t, -0.0805); S.put(glut, Q(0.108, 0.0005, 0.0008, 0.0002), 0.026, t + 0.0003, -0.1122);   // Trackpad mit Leuchtkante
    S.put(dunkel, Q(W * 0.74, 0.0006, 0.018, 0.0002), 0, t + 0.0002, Dp / 2 - 0.0225); for (let k = 0; k < 46; k++) S.put(body, Q(0.0022, 0.0016, 0.0195, 0.0004), (k - 22.5) * 0.006, t + 0.0006, Dp / 2 - 0.0225, 0, 0.5); S.put(hell, new THREE.CylinderGeometry(0.0062, 0.0062, 0.0016, 6), -W * 0.42, t + 0.0006, Dp / 2 - 0.022); S.put(glut, new THREE.TorusGeometry(0.0046, 0.0006, 6, 20).rotateX(Math.PI / 2), -W * 0.42, t + 0.0016, Dp / 2 - 0.022);   // Lueftungsgitter oben, Einschalttaste
    for (const sx of [-1, 1]) { S.put(dunkel, Q(0.0012, 0.013, 0.062, 0.0004), sx * (W / 2 - 0.0002), F + 0.0135, 0.045); for (let k = 0; k < 11; k++) S.put(body, Q(0.0026, 0.0135, 0.0022, 0.0005), sx * (W / 2 - 0.0002), F + 0.0135, 0.0175 + k * 0.0055); for (const [z, w, h, c] of [[-0.018, 0.0135, 0.0056, 1], [-0.038, 0.0135, 0.0056, 1], [-0.056, 0.009, 0.0032, 0]]) { S.put(dunkel, Q(0.0012, h, w, 0.0004), sx * (W / 2 - 0.0002), F + 0.0125, z); if (c) S.put(glut, Q(0.0008, 0.0016, w * 0.82, 0.0003), sx * (W / 2 + 0.0003), F + 0.0125, z); } }   // seitliche Lueftung, USB
    S.put(dunkel, Q(W * 0.84, 0.0125, 0.0012, 0.0004), 0, F + 0.013, Dp / 2 - 0.0002); for (let k = 0; k < 44; k++) S.put(k % 11 === 5 ? glut : body, Q(0.0019, 0.0125, 0.0026, 0.0005), (k - 21.5) * 0.007, F + 0.013, Dp / 2 - 0.0002);   // Auslass hinten
    S.put(glut, Q(W * 0.84, 0.0022, 0.0016, 0.0006), 0, F + 0.0065, -Dp / 2 - 0.0002); for (let k = 0; k < 3; k++) S.put(k ? hell : glut, Q(0.004, 0.0009, 0.0012, 0.0003), W * 0.3 + k * 0.008, t - 0.0062, -Dp / 2 - 0.0002);   // Leuchtleiste vorne, Anzeigen
    for (const sx of [-1, 1]) S.put(body, new THREE.CylinderGeometry(0.0085, 0.0085, 0.062, 20).rotateZ(Math.PI / 2), sx * W * 0.3, t + 0.0015, Dp / 2 - 0.006);
  }
  S.fertig(g);
  // Deckel (Scharnier hinten), ca. 108 Grad offen
  const piv = new THREE.Group(); piv.position.set(0, t, Dp / 2); piv.rotation.x = 0.32; g.add(piv);   // nach hinten geneigt (vorher -0,32: Deckel kippte ueber die Tastatur, Nicolas 2026-11-17)
  const platte = (w, h, r, d, b) => mbRahmen([w, h, r], null, d, b).rotateX(Math.PI / 2);   // stehend: Dicke nach hinten (z)
  K.put(body, platte(W, Dp - 0.003, sil ? 0.011 : 0.007, lt, sil ? 0.0014 : 0.0024), 0, Dp / 2 + 0.0015, -lt / 2); K.put(glas, platte(W - 0.006, Dp - 0.009, sil ? 0.0085 : 0.005, 0.0009, 0.0003), 0, Dp / 2 + 0.0015, -lt / 2 - 0.0005);
  const scr = ltCanvas(1024, 640, () => {}); LT.screens[id] = scr;
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.92, Dp * 0.86), mbMat(0xffffff, { map: scr, emissive: 0xffffff, emissiveMap: scr, emissiveIntensity: 0.75, roughness: 0.14 }, 0.22));
  sm.position.set(0, Dp / 2 + (sil ? 0.004 : 0.006), -lt / 2 - 0.0009); sm.rotation.y = Math.PI; sm.onBeforeRender = mbLicht; piv.add(sm);
  K.put(hell, new THREE.TorusGeometry(0.0013, 0.0003, 6, 18), 0, Dp - 0.0068 + (sil ? 0 : 0.0032), -lt / 2 - 0.0007); K.put(glut, new THREE.CircleGeometry(0.0005, 8).rotateY(Math.PI), -0.006, Dp - 0.0068 + (sil ? 0 : 0.0032), -lt / 2 - 0.0008);   // Kamera
  const nam = ltCanvas(512, 48, (c, w, h) => { c.fillStyle = sil ? "#b9bec5" : "#ff4a55"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = (sil ? "600 30px Georgia, serif" : "italic 800 30px Segoe UI, Arial"); c.fillText(sil ? D.name : "N I G H T F A L L", w / 2, h / 2 + 2); }), np = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.0084).rotateY(Math.PI), new THREE.MeshStandardMaterial({ map: nam, transparent: true, depthWrite: false, roughness: 0.4, ...(sil ? {} : { emissive: 0xffffff, emissiveMap: nam, emissiveIntensity: 0.7 }) })); np.position.set(0, sil ? 0.0105 : 0.0148, -lt / 2 - 0.0009); piv.add(np);   // Schriftzug unter dem Bildschirm
  const form = (P, k) => { const s = new THREE.Shape(); P.forEach(([x, y], i) => i ? s.lineTo(x * k, y * k) : s.moveTo(x * k, y * k)); return new THREE.ExtrudeGeometry(s, { depth: 0.0004, bevelEnabled: true, bevelThickness: 0.0002, bevelSize: 0.0002, bevelSegments: 1 }); };
  if (sil) K.put(hell, form([[-1, 0.7], [-0.62, 0.7], [-0.38, -0.18], [-0.13, 0.55], [0.13, 0.55], [0.38, -0.18], [0.62, 0.7], [1, 0.7], [0.55, -0.7], [0.24, -0.7], [0, 0.02], [-0.24, -0.7], [-0.55, -0.7]], 0.022), 0, Dp / 2, lt / 2);   // poliertes W
  else { K.put(glut, form([[-1, -0.72], [0, 0.72], [1, -0.72], [0.74, -0.72], [0, 0.34], [-0.74, -0.72]], 0.036), 0, Dp / 2, lt / 2); K.put(glut, form([[-0.5, -0.72], [0, 0], [0.5, -0.72], [0.26, -0.72], [0, -0.34], [-0.26, -0.72]], 0.036), 0, Dp / 2, lt / 2);   // leuchtendes Zeichen
    for (const sx of [-1, 1]) { K.put(body, mbPlatte([[0.052 * sx, 0.012], [0.16 * sx, 0.05], [0.16 * sx, 0.062], [0.052 * sx, 0.022]].concat().sort(() => 0), 0, 0.0012, 0.0004).rotateX(Math.PI / 2), 0, Dp / 2, lt / 2); K.put(glut, Q(0.1, 0.0011, 0.0012, 0.0004), sx * 0.106, Dp / 2 - 0.0405, lt / 2 + 0.0004, 0, 0, sx * -0.338); K.put(dunkel, Q(0.09, 0.0018, 0.0012, 0.0004), sx * 0.106, Dp / 2 + 0.062, lt / 2 + 0.0003, 0, 0, sx * 0.338); } }
  K.fertig(piv); g.userData.kind = "laptop"; g.userData.id = id; g.name = "Laptop " + D.name; ltScreenDraw(id); return g;
}
// Tisch (neu 2026-12-24): vier Nussbaum-Bohlen auf einem Stahlgestell mit Stellfuessen, Kabeldurchlass mit Netzkabeln, Steckerleiste in der Kabelwanne, Tasse mit Henkel auf Untersetzer, Maus auf Mauspad.
// Platte 3,0 x 0,8 m, Oberkante 0,76 m, x -1,35 .. 1,65 (Nicolas 2026-11-17 links fuer das Batarang-Etui, 2026-11-20 rechts fuer die Sporttasche verlaengert)
function buildLaptopTisch() {
  const g = new THREE.Group(), S = mbSammler(), Q = mbQuader, X = 0.15, Y = 0.76, holzT = mbHolz(0x94633c, 0x4a2c19, 0.85, 1.3, 11), holz = mbMat(0xffffff, { map: holzT, roughness: 0.44, bumpMap: holzT, bumpScale: 0.25 }, 0.2), stahl = mbMat(0x25282c, { metalness: 0.75, roughness: 0.4 }, 0.5), messing = mbMat(0xc79c4a, { metalness: 0.95, roughness: 0.25 }, 0.85), gummi = mbMat(0x0d0d0e, { roughness: 0.9 }), kabel = mbMat(0x121314, { roughness: 0.6 }, 0.1);
  for (let k = 0; k < 4; k++) { const b = mbRahmen([3.0, 0.1994, 0.004], null, 0.036, 0.002), U = b.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, (k % 2 ? -1 : 1) * U.getX(i) + k * 0.71, U.getY(i) + k * 0.313); S.put(holz, b, X, Y - 0.036, -0.3 + k * 0.2); }
  // Gestell: Rahmen links und rechts, zwei Laengstraeger, Querstrebe hinten
  for (const x of [X - 1.4, X + 1.4]) { S.put(stahl, Q(0.06, 0.04, 0.7, 0.003), x, Y - 0.056, 0); S.put(stahl, Q(0.06, 0.036, 0.74, 0.003), x, 0.034, 0);
    for (const sz of [-1, 1]) { S.put(stahl, Q(0.05, 0.645, 0.036, 0.003), x, 0.363, sz * 0.318, -sz * 0.045); S.put(stahl, mbVielflach([[[-0.004, 0, 0], [-0.004, -0.09, 0], [-0.004, 0, -sz * 0.09]], [[0.004, 0, 0], [0.004, -0.09, 0], [0.004, 0, -sz * 0.09]], [[-0.004, 0, 0], [0.004, 0, 0], [0.004, -0.09, 0], [-0.004, -0.09, 0]], [[-0.004, 0, 0], [0.004, 0, 0], [0.004, 0, -sz * 0.09], [-0.004, 0, -sz * 0.09]], [[-0.004, -0.09, 0], [0.004, -0.09, 0], [0.004, 0, -sz * 0.09], [-0.004, 0, -sz * 0.09]]]), x, Y - 0.076, sz * 0.288);   // Pfosten, Knotenblech
      S.put(gummi, mbDreh([[0, 0], [0.024, 0], [0.026, 0.003], [0.022, 0.009], [0.008, 0.012], [0.008, 0.02], [0, 0.02]], "y", 20), x, 0, sz * 0.33); for (const y of [0.1, 0.62]) S.put(messing, new THREE.CylinderGeometry(0.0062, 0.0062, 0.005, 6).rotateZ(Math.PI / 2), x + (x < X ? -1 : 1) * 0.0265, y, sz * lerp(0.33, 0.306, y / 0.7)); } }
  for (const sz of [-1, 1]) S.put(stahl, Q(2.76, 0.05, 0.028, 0.003), X, Y - 0.061, sz * 0.25); S.put(stahl, Q(2.76, 0.036, 0.024, 0.003), X, 0.2, 0.325);
  // Kabelwanne mit Steckerleiste, Durchlass, Netzkabel
  S.put(stahl, Q(1.2, 0.003, 0.1, 0.001), 0, 0.655, 0.335); for (const z of [0.286, 0.384]) S.put(stahl, Q(1.2, 0.04, 0.003, 0.001), 0, 0.674, z); S.put(gummi, Q(0.34, 0.036, 0.05, 0.004), 0.02, 0.675, 0.335); for (let k = 0; k < 5; k++) S.put(messing, new THREE.CylinderGeometry(0.0022, 0.0022, 0.002, 8), -0.11 + k * 0.06, 0.6935, 0.335);
  S.put(kabel, mbDreh([[0.026, 0], [0.032, 0], [0.032, 0.0022], [0.029, 0.0034], [0.026, 0.0022]], "y", 28), 0, Y, 0.335); S.put(gummi, new THREE.CircleGeometry(0.027, 24).rotateX(-Math.PI / 2), 0, Y + 0.0006, 0.335);
  for (const P of [[[-0.262, 0.77, 0.092], [-0.235, 0.768, 0.1], [-0.2, Y + 0.003, 0.14], [-0.13, Y + 0.003, 0.25], [-0.05, Y + 0.004, 0.305], [-0.008, Y + 0.01, 0.33], [-0.006, 0.735, 0.335], [-0.03, 0.697, 0.335]], [[0.36, 0.775, 0.128], [0.345, 0.772, 0.165], [0.29, Y + 0.0035, 0.22], [0.19, Y + 0.0035, 0.27], [0.07, Y + 0.004, 0.3], [0.012, Y + 0.011, 0.332], [0.01, 0.735, 0.335], [0.03, 0.697, 0.335]]]) S.put(kabel, mbRohr(P, 0.0026, 60, 8));
  S.put(kabel, mbRohr([[0.19, 0.675, 0.335], [0.4, 0.662, 0.335], [0.62, 0.64, 0.34], [1.3, 0.25, 0.352], [1.42, 0.06, 0.36], [1.36, 0.005, 0.5], [1.2, 0.005, 0.62]], 0.0038, 60, 8));
  // Tasse auf Untersetzer, Henkel nach rechts, Fledermaus
  { const mx = 0.02, mz = 0.18, y = Y + 0.004, porz = mbMat(0xf4f1ea, { roughness: 0.22 }, 0.3), leder = mbMat(0x3a2416, { roughness: 0.65, bumpMap: mbTex("leder", 2, 2), bumpScale: 0.5 }), kaffee = mbMat(0x1d0e06, { roughness: 0.08 }, 0.5); S.put(leder, mbDreh([[0, 0], [0.052, 0], [0.053, 0.002], [0.051, 0.004], [0, 0.004]], "y", 36), mx, Y, mz);
    S.put(porz, mbDreh([[0, 0.002], [0.027, 0.002], [0.029, 0], [0.032, 0.001], [0.036, 0.008], [0.04, 0.03], [0.041, 0.09], [0.0405, 0.0945], [0.039, 0.0952], [0.0376, 0.0938], [0.0372, 0.03], [0.03, 0.01], [0, 0.009]], "y", 40), mx, y, mz); S.put(kaffee, new THREE.CircleGeometry(0.0374, 32).rotateX(-Math.PI / 2), mx, y + 0.08, mz);
    S.put(porz, mbRohr([[-0.038, 0.076, 0], [-0.052, 0.079, 0], [-0.066, 0.07, 0], [-0.0695, 0.05, 0], [-0.062, 0.031, 0], [-0.049, 0.024, 0], [-0.037, 0.026, 0]], 0.0052, 30, 10), mx, y, mz, 0, 0.5);
    if (typeof BATARANG_PTS !== "undefined") { const T = ltCanvas(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = "#17181a"; const L = [...BATARANG_PTS, ...BATARANG_PTS.slice(1, -1).reverse().map(([a, b]) => [-a, b])]; c.beginPath(); L.forEach(([a, b], i) => c[i ? "lineTo" : "moveTo"](w / 2 + a * 116, 20 + b * 170)); c.fill(); }), d = new THREE.Mesh(mbGitter(10, 1, (i, j) => { const a = Math.PI + (i / 10 - 0.5) * 1.15; return [Math.sin(a) * 0.0414, 0.038 + j * 0.024, Math.cos(a) * 0.0414, i / 10, j]; }, true), new THREE.MeshStandardMaterial({ map: T, transparent: true, depthWrite: false, roughness: 0.3 })); d.position.set(mx, y, mz); g.add(d); } }
  // Mauspad mit roter Naht, Maus mit Rad und Seitentasten (Vorderseite nach hinten zum Tisch)
  { const px = 0.735, pz = -0.05, pad = mbMat(0x15161a, { roughness: 0.95, bumpMap: mbTex("stoff", 9, 8), bumpScale: 0.2 }), naht = mbMat(0xa31c26, { roughness: 0.8 }), haut = mbMat(0x141518, { roughness: 0.36 }, 0.3), griff = mbMat(0x0b0b0c, { roughness: 0.85, bumpMap: mbTex("leder", 3, 3), bumpScale: 0.4 }), rad = new THREE.MeshBasicMaterial({ color: 0xff2a36 }); S.put(naht, mbRahmen([0.23, 0.25, 0.014], null, 0.0026, 0.0008), px, Y, pz); S.put(pad, mbRahmen([0.224, 0.244, 0.011], null, 0.0032, 0.0006), px, Y, pz);
    const L = 0.12, M = mbSammler(), m = new THREE.Group(), h = u => 0.0385 * (1 - Math.abs(2 * u - 0.86) ** 2.6 * (u < 0.43 ? 0.95 : 0.62)), e = u => (1 - Math.abs(2 * u - 1) ** 3.4) ** 0.5, p = (u, a) => [0.0315 * e(u) * (1 - 0.13 * Math.sin(u * Math.PI)) * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7, Math.max(0.0012, h(Math.min(0.999, Math.max(0.001, u))) * Math.sin(a) ** 0.62 * Math.min(1, e(u) * 1.6)), (u - 0.5) * L];
    M.put(haut, mbGitter(40, 28, (i, j) => p(0.5 - 0.5 * Math.cos(i / 40 * Math.PI), j / 28 * Math.PI))); for (const s of [0, 1]) M.put(griff, mbGitter(14, 5, (i, j) => { const q = p(0.2 + i / 14 * 0.5, s ? Math.PI - 0.12 - j / 5 * 0.42 : 0.54 - j / 5 * 0.42); return [q[0] * 1.012 + (s ? -0.0003 : 0.0003), q[1], q[2]]; }, !s));   // seitliche Griffflaechen
    M.put(griff, mbRohr(Array.from({ length: 9 }, (_, i) => { const q = p(0.56 + i / 8 * 0.42, Math.PI / 2); return [0, q[1] + 0.0002, q[2]]; }), 0.0007, 30, 6)); for (const s of [-1, 1]) M.put(griff, mbRohr(Array.from({ length: 9 }, (_, i) => { const q = p(0.56, Math.PI / 2 - s * i / 8 * 1.05); return [q[0], q[1] + 0.0001, q[2]]; }), 0.0005, 24, 6)); { const q = p(0.8, Math.PI / 2); M.put(griff, new THREE.CylinderGeometry(0.0108, 0.0108, 0.0066, 26).rotateZ(Math.PI / 2), 0, q[1] - 0.0072, q[2]); for (const s of [-1, 1]) M.put(rad, new THREE.TorusGeometry(0.0106, 0.0005, 6, 28).rotateY(Math.PI / 2), s * 0.0034, q[1] - 0.0072, q[2]); }
    for (const u of [0.52, 0.68]) { const q = p(u, 0.62); M.put(griff, Q(0.0042, 0.006, 0.0165, 0.0018), q[0] - 0.0012, q[1] + 0.001, q[2]); } M.put(rad, Q(0.0008, 0.0016, 0.05, 0.0004), 0.0268, 0.0044, -0.006); M.put(rad, Q(0.0008, 0.0016, 0.05, 0.0004), -0.0268, 0.0044, -0.006); M.fertig(m); m.position.set(px + 0.012, Y + 0.0032, pz + 0.01); m.rotation.y = -0.16; g.add(m); }
  S.fertig(g);
  const A = buildLaptop("A"), B = buildLaptop("B"); A.position.set(-0.42, Y, 0.02); A.rotation.y = 0.08; B.position.set(0.42, Y, 0.0); B.rotation.y = -0.08; g.add(A, B);
  g.userData.kind = "tisch"; g.name = "Laptop-Tisch"; return g;
}

// ---- Oberflaeche ----
function ltTime() { if (typeof DAY !== "undefined") { const m = Math.floor(((DAY.t + 0.25) % 1) * 1440); return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); } const d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }
const LT_CSS = `
#laptop{position:fixed;inset:0;z-index:42;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);font-family:"Segoe UI",system-ui,sans-serif}
#laptop[hidden]{display:none}
.lt-dev{display:flex;flex-direction:column;align-items:center;transform-origin:center}
.lt-lid{position:relative;padding:16px 16px 22px;border-radius:16px 16px 4px 4px}
.lt-silber .lt-lid{background:linear-gradient(#dfe3e8,#b7bcc4);box-shadow:inset 0 0 0 1px #8d939b,0 20px 60px rgba(0,0,0,.6)}
.lt-schwarz .lt-lid{background:linear-gradient(#1d1f23,#0d0e10);box-shadow:inset 0 0 0 1px #3a0d10,0 0 24px rgba(255,40,54,.25),0 20px 60px rgba(0,0,0,.7);padding:12px 12px 28px}
.lt-cam{position:absolute;top:6px;left:50%;width:6px;height:6px;margin-left:-3px;border-radius:50%;background:#22262c}
.lt-brand{position:absolute;bottom:4px;left:0;right:0;text-align:center;font-size:11px;letter-spacing:.2em;font-weight:700}
.lt-silber .lt-brand{color:#6c727a}.lt-schwarz .lt-brand{color:#ff3a46;text-shadow:0 0 6px #ff2a36}
.lt-base{height:18px;border-radius:0 0 22px 22px;width:calc(100% + 80px)}
.lt-silber .lt-base{background:linear-gradient(#cfd3d9,#979ca3)}.lt-schwarz .lt-base{background:linear-gradient(#202226,#0b0c0e);border-bottom:3px solid #ff2a36;box-shadow:0 3px 12px rgba(255,42,54,.5)}
.lt-scr{position:relative;width:960px;height:600px;overflow:hidden;color:#fff;border-radius:3px;background:#000}
.lt-wp0{background:linear-gradient(160deg,#0d1b3d,#3b2a6b 60%,#c76b4a)}
.lt-wp2{background:linear-gradient(160deg,#0f2e2a,#2c6e63 60%,#e8c07a)}
.lt-wp1{background:radial-gradient(circle at 75% 25%,#5a0d12,#120607 55%,#050505)}
.lt-sky{position:absolute;left:0;right:0;bottom:0;height:38%;pointer-events:none;opacity:.95}
.lt-lock{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center}
.lt-clock{font-size:84px;font-weight:300;line-height:1}.lt-date{font-size:16px;opacity:.85;margin-bottom:26px}
.lt-ava{width:96px;height:96px;border-radius:50%;background:rgba(255,255,255,.18);display:grid;place-items:center;font-size:34px;font-weight:700;border:2px solid rgba(255,255,255,.35)}
.lt-user{font-size:22px;font-weight:600}
.lt-pwrow{display:flex;gap:6px}.lt-pw{width:230px;padding:9px 12px;border-radius:8px;border:1px solid rgba(255,255,255,.45);background:rgba(0,0,0,.35);color:#fff;font-size:15px;outline:none}
.lt-btn{display:inline-flex;align-items:center;justify-content:center;padding:9px 18px;border-radius:8px;border:0;background:rgba(255,255,255,.22);color:#fff;font-size:15px;cursor:pointer;font-family:inherit}.lt-btn:hover{background:rgba(255,255,255,.32)}
.lt-err{color:#ffb4b4;min-height:18px;font-size:13px}.lt-hint{font-size:12px;opacity:.7}
.lt-shake{animation:lt-shake .35s}@keyframes lt-shake{20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}
.lt-icons{position:absolute;left:16px;top:16px;display:grid;gap:12px}
.lt-ic{width:86px;display:flex;flex-direction:column;align-items:center;gap:6px;background:none;border:0;color:#fff;cursor:pointer;font:12px "Segoe UI",sans-serif;text-shadow:0 1px 3px #000;padding:6px;border-radius:8px}.lt-ic:hover{background:rgba(255,255,255,.12)}
.lt-ic i{width:50px;height:50px;border-radius:12px;display:grid;place-items:center;color:#fff;box-shadow:0 2px 6px rgba(0,0,0,.4)}
.lt-bar{position:absolute;left:0;right:0;bottom:0;height:44px;background:rgba(10,12,18,.78);display:flex;align-items:center;gap:4px;padding:0 10px}
.lt-tb{width:36px;height:36px;border-radius:8px;border:0;background:transparent;color:#fff;cursor:pointer;display:grid;place-items:center}.lt-tb:hover,.lt-tb.on{background:rgba(255,255,255,.16)}
.lt-tb.on{box-shadow:inset 0 -2px 0 #6ab0ff}
.lt-pmenu{position:absolute;right:6px;bottom:52px;background:rgba(20,12,14,.42);backdrop-filter:blur(22px) saturate(1.5);-webkit-backdrop-filter:blur(22px) saturate(1.5);border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:6px;box-shadow:0 12px 32px rgba(0,0,0,.45);display:flex;flex-direction:column;min-width:250px;z-index:3}   /* wie Nicolas' Bild (2026-11-17) */
.lt-pmenu button{display:flex;align-items:center;gap:18px;padding:10px 16px;border:0;background:none;color:#fff;font:17px "Segoe UI",sans-serif;border-radius:6px;cursor:pointer;text-align:left}.lt-pmenu button svg{stroke-width:1.5}.lt-pmenu button:hover{background:rgba(255,255,255,.1)}
.lt-sleep{cursor:pointer}
.lt-boot{position:absolute;inset:0;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;font-size:15px;color:#bbb}
.lt-logo{font:700 64px Georgia,serif;color:#e9ecef;letter-spacing:.08em}
.lt-spin{width:34px;height:34px;border:3px solid rgba(255,255,255,.2);border-top-color:#fff;border-radius:50%;animation:lt-spin 1s linear infinite}@keyframes lt-spin{to{transform:rotate(360deg)}}
.lt-offbtn{width:72px;height:72px;border-radius:50%;border:2px solid #3a3d44;background:#0d0e10;color:#9aa0a8;display:grid;place-items:center;cursor:pointer}.lt-offbtn:hover{color:#fff;border-color:#6ab0ff;box-shadow:0 0 14px rgba(106,176,255,.5)}
.lt-leave{position:absolute;top:14px;right:18px;display:flex;align-items:center;gap:8px;padding:8px 14px;border:0;border-radius:999px;background:rgba(20,22,28,.85);color:#fff;font:600 14px "Segoe UI",sans-serif;cursor:pointer;z-index:2}.lt-leave small{opacity:.6;font-weight:400}.lt-leave:hover{background:rgba(40,44,54,.95)}
.lt-einst{display:grid;grid-template-columns:200px 1fr;height:100%}.lt-enav{padding:12px 8px;background:rgba(127,127,127,.08);display:flex;flex-direction:column;gap:2px}
.lt-enav button{text-align:left;padding:9px 14px;border:0;border-radius:6px;background:none;color:inherit;font:14px "Segoe UI",sans-serif;cursor:pointer}.lt-enav button:hover{background:rgba(127,127,127,.15)}.lt-enav button.on{background:rgba(47,125,225,.18);box-shadow:inset 3px 0 0 #2f7de1;font-weight:600}
.lt-ebody{padding:18px 24px;overflow:auto}.lt-ebody h2{margin:0 0 10px}.lt-ebody .lt-row span{opacity:.75}
.lt-hx{background:#0b0e13;min-height:100%;padding:10px 6px;box-sizing:border-box}.lt-hx>.dg{max-width:420px;margin:0 auto}.lt-upl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:12px}.lt-upl label{cursor:pointer}.lt-upl span{flex-basis:100%;font-size:12px;opacity:.65}.lt-usbmenu{right:auto;left:120px}.lt-wps{display:flex;gap:12px}.lt-wps button{width:140px;height:88px;border-radius:8px;border:3px solid transparent;cursor:pointer}.lt-wps button.on{border-color:#2f7de1}
.lt-hell{width:280px}
.lt-opt{display:grid;grid-template-columns:22px 1fr;column-gap:10px;align-items:center;width:100%;max-width:420px;text-align:left;padding:10px 12px;margin-bottom:6px;border:1px solid rgba(127,127,127,.3);border-radius:8px;background:none;color:inherit;cursor:pointer;font:14px "Segoe UI",sans-serif}
.lt-opt i{grid-row:span 2;width:16px;height:16px;border-radius:50%;border:2px solid #8a9099}.lt-opt.on{border-color:#2f7de1}.lt-opt.on i{border:5px solid #2f7de1}.lt-opt span{font-size:12px;opacity:.7}
.lt-pwset{display:flex;gap:8px;flex-wrap:wrap}.lt-pwset input{padding:8px 10px;border-radius:7px;border:1px solid rgba(127,127,127,.4);background:transparent;color:inherit;font-size:14px}
.lt-err2{color:#d6343b;font-size:13px;min-height:18px;margin-top:6px}
.lt-card{display:flex;flex-direction:column;gap:6px;align-items:flex-start;padding:14px 16px;margin-bottom:12px;border:1px solid rgba(127,127,127,.3);border-radius:10px}.lt-card span{font-size:13px;opacity:.75}
.lt-confirm{display:flex;flex-direction:column;gap:8px;font-size:14px;font-weight:600}.lt-confirm div{display:flex;gap:8px}
.lt-chk{display:flex;align-items:center;gap:8px;font-size:13px;margin:4px 0 2px;cursor:pointer}
.lt-login{max-width:380px;display:flex;flex-direction:column;gap:6px}.lt-login h3{margin:0}.lt-login label{font-size:12px;opacity:.7;margin-top:6px}.lt-field{padding:9px 12px;border-radius:7px;border:1px solid rgba(127,127,127,.35);font-size:14px}.lt-field small{opacity:.6}.lt-login .lt-buy{margin-top:10px;align-self:flex-start}
.lt-time{margin-left:auto;font-size:13px;text-align:right;line-height:1.2;padding-right:4px}
.lt-win{position:absolute;left:30px;top:20px;right:30px;bottom:60px;background:#f4f5f7;color:#1c1f24;border-radius:10px;box-shadow:0 18px 50px rgba(0,0,0,.55);display:flex;flex-direction:column;overflow:hidden}
.lt-wt{height:36px;flex:none;display:flex;align-items:center;gap:8px;padding:0 4px 0 14px;background:#e3e6ea;font-weight:600;font-size:13px}
.lt-x{margin-left:auto;width:40px;height:30px;border:0;border-radius:6px;background:transparent;cursor:pointer;color:inherit;display:grid;place-items:center}.lt-x:hover{background:#e0464f;color:#fff}
.lt-wc{flex:1;overflow:auto;position:relative}
.lt-schwarz .lt-win{background:#17191d;color:#e6e8eb}.lt-schwarz .lt-wt{background:#0f1012}.lt-schwarz .lt-row{border-color:rgba(255,255,255,.08)}.lt-schwarz .lt-addr{background:#101114;border-color:#222}.lt-schwarz .lt-url{background:#1f2125;color:#ddd}.lt-schwarz .lt-mi.sel{background:#2a1416}.lt-schwarz .lt-mlist{border-color:#222}
.lt-addr{display:flex;gap:6px;align-items:center;padding:6px 10px;background:#fff;border-bottom:1px solid #dde}
.lt-nav{width:32px;height:32px;border:0;border-radius:50%;background:transparent;cursor:pointer;color:inherit;display:grid;place-items:center;opacity:.8}.lt-nav:hover{background:rgba(127,127,127,.18);opacity:1}
.lt-url{flex:1;display:flex;align-items:center;padding:6px 14px;border-radius:999px;background:#eef0f3;font-size:13px;color:#333}.lt-lockic{color:#2fa36b;margin-right:6px;display:inline-flex}
.lt-fav{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;padding:22px}
.lt-tile{border:0;border-radius:12px;padding:16px;text-align:left;color:#fff;cursor:pointer;min-height:92px;background:var(--c);font-family:inherit;display:flex;flex-direction:column;gap:6px;box-shadow:0 3px 10px rgba(0,0,0,.18)}
.lt-tile b{font-size:16px}.lt-tile span{font-size:12px;opacity:.9}.lt-tile:hover{filter:brightness(1.08)}
.lt-page{padding:18px 24px}.lt-page h2{margin:0 0 4px;font-size:24px}.lt-sub{margin:0 0 14px;font-size:13px;opacity:.7}
.lt-hero{background:var(--c);color:#fff;padding:18px 24px}.lt-hero h2{margin:0;font-size:26px}.lt-hero span{font-size:13px;opacity:.9}
.lt-logo{flex:none;border-radius:10px}.lt-aklink{cursor:pointer}.lt-aklink:hover{text-decoration:underline}.lt-akkopf{display:flex;align-items:center;gap:16px;margin-bottom:14px}.lt-kz{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.lt-kz div{padding:8px 10px;border-radius:8px;background:rgba(127,127,127,.1)}.lt-kz small{display:block;opacity:.6;font-size:11px}.lt-kz b{font-size:14px}
.lt-row{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid rgba(0,0,0,.08);font-size:14px}.lt-row b{flex:1}.lt-row small{opacity:.65}
.lt-price{font-weight:700;min-width:110px;text-align:right}
.lt-buy{padding:7px 14px;border-radius:7px;border:0;background:var(--c,#2f6fd6);color:#fff;cursor:pointer;font-family:inherit;font-weight:600}.lt-buy:disabled{opacity:.4;cursor:default}.lt-buy.sell{background:#7a7f87}
.lt-big{font-size:34px;font-weight:700;margin:6px 0 2px}
.lt-up{color:#1f9d55}.lt-dn{color:#d6343b}
.lt-ware{width:40px;height:40px;flex:none;background:rgba(0,0,0,.08);border-radius:6px}
.lt-call{display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:12px;text-align:center;padding:20px}
.lt-call i{width:90px;height:90px;border-radius:50%;display:grid;place-items:center;color:#fff}.lt-hang{background:#d6343b}
.lt-mail{display:grid;grid-template-columns:300px 1fr;height:100%}.lt-mlist{border-right:1px solid #dde;overflow:auto}
.lt-mi{padding:10px 14px;border-bottom:1px solid rgba(0,0,0,.06);cursor:pointer;font-size:13px}.lt-mi b{display:block;font-size:13px}.lt-mi span{opacity:.75}.lt-mi.sel{background:#e3edfb}
.lt-mread{padding:18px 22px;overflow:auto;white-space:pre-wrap;font-size:14px;line-height:1.5}.lt-mread h3{margin:0 0 4px;white-space:normal}
.lt-map{position:absolute;left:0;top:0;width:100%;height:100%;display:block;cursor:grab;background:#1c3550}
.lt-mapui{position:absolute;left:12px;top:12px;display:flex;flex-direction:column;gap:6px;width:250px}
.lt-mapui input{padding:8px 12px;border-radius:8px;border:0;box-shadow:0 2px 8px rgba(0,0,0,.3);font-size:14px}
.lt-mapres{background:#fff;color:#222;border-radius:8px;max-height:220px;overflow:auto;box-shadow:0 2px 8px rgba(0,0,0,.3)}.lt-mapres button{display:block;width:100%;text-align:left;border:0;background:none;padding:7px 12px;cursor:pointer;font:13px "Segoe UI",sans-serif}.lt-mapres button:hover{background:#eef3fb}
.lt-zoom{position:absolute;right:12px;bottom:12px;display:flex;flex-direction:column;gap:4px}.lt-zoom button{width:34px;height:34px;border-radius:8px;border:0;font-size:18px;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.3)}
`;
function ltEnsure() {
  if (LT.el) return LT.el; const st = document.createElement("style"); st.textContent = LT_CSS; document.head.appendChild(st);
  const el = document.createElement("div"); el.id = "laptop"; el.hidden = true; document.body.appendChild(el); LT.el = el;
  el.addEventListener("click", ltClick); el.addEventListener("contextmenu", e => e.preventDefault());
  el.addEventListener("change", e => { if (!e.target.classList.contains("lt-file")) return; const id = LT.cur;
    ltPixel(e.target.files[0], 96, 60).then(u => { ltSet(id, "bild", u); ltSet(id, "wp", 3); ltRender(); ltScreenDraw(id); toast("Hintergrundbild gesetzt"); }).catch(er => toast("Bild: " + er.message)); });
  el.addEventListener("input", e => { if (e.target.classList.contains("lt-search")) { LT.mapQ = e.target.value; ltMapResults(); }
    if (e.target.classList.contains("lt-mitEinst")) LT.mitEinst = e.target.checked;
    if (e.target.classList.contains("lt-hell")) { ltSet(LT.cur, "hell", +e.target.value); const sc = LT.el.querySelector(".lt-scr"); if (sc) sc.style.filter = "brightness(" + e.target.value + ")"; } });
  addEventListener("keydown", e => { if (!laptopIsOpen()) return;                                   // solange offen: Tasten nicht ans Spiel (Tippen geht trotzdem ins Feld)
    if (LT.cur && LT.sleep[LT.cur] && e.key !== "Escape") { ltPower("wach"); e.preventDefault(); }   // Taste weckt
    else if (e.key === "Escape") { e.preventDefault(); if (LT.pmenu) { LT.pmenu = false; ltRender(); } else if (LT.app) { LT.app = null; LT.call = null; ltRender(); } else laptopClose(); }
    else if (e.key === "Enter" && e.target.classList?.contains("lt-pw")) ltLogin(e.target.value);
    e.stopImmediatePropagation(); }, true);
  addEventListener("keyup", e => { if (laptopIsOpen()) e.stopImmediatePropagation(); }, true);
  addEventListener("resize", () => { if (laptopIsOpen()) ltFit(); });
  return el;
}
function ltFit() { const d = LT.el.querySelector(".lt-dev"); if (!d) return; d.style.transform = ""; const k = Math.min(1, (innerWidth - 30) / (d.offsetWidth + 10), (innerHeight - 30) / (d.offsetHeight + 10)); d.style.transform = k < 1 ? "scale(" + k.toFixed(3) + ")" : ""; }
const laptopIsOpen = () => !!(LT.el && !LT.el.hidden);
function laptopOpen(id) { const D = LAPTOP_DEF[id]; if (!D) return; ltEnsure();
  if (typeof dragging !== "undefined" && dragging) { dragging = false; document.body.classList.remove("looking"); } if (document.pointerLockElement) document.exitPointerLock(); if (typeof keys !== "undefined" && keys.clear) keys.clear();
  LT.cur = id; LT.app = null; LT.call = null; LT.err = ""; LT.pmenu = false; LT.web = "start"; LT.hist = []; LT.el.hidden = false; ltStockCatchUp(); ltRender();
  clearInterval(LT.tick); LT.tick = setInterval(() => { ltStockStep(1); if (LT.app === "web" && LT.web === "boerse") ltRender(); else { const t = LT.el.querySelector(".lt-time b"); if (t) t.textContent = ltTime(); } }, 4000); }
function laptopClose() { if (!laptopIsOpen()) return; LT.el.hidden = true; clearInterval(LT.tick); const id = LT.cur; LT.app = null; LT.call = null; LT.cur = null; ltScreenDraw(id); if (typeof grabMouse === "function") grabMouse(); }
// Ein/Aus (Nicolas 2026-11-17: der Ein/Aus-Knopf soll nicht direkt ausschalten): Menue Sperren / Neu starten / Herunterfahren
function ltBoot(id, text, then) { LT.boot = text; LT.pmenu = false; LT.app = null; LT.call = null; ltRender(); ltScreenDraw(id); setTimeout(() => { if (LT.boot !== text) return; LT.boot = null; then(); if (LT.cur === id) ltRender(); ltScreenDraw(id); }, 1800); }
function ltPower(what) { const id = LT.cur, D = ltD(id);
  if (what === "lock") { LT.pmenu = false; LT.locked[id] = true; LT.app = null; LT.call = null; ltRender(); ltScreenDraw(id); }
  else if (what === "schlaf") { LT.pmenu = false; LT.app = null; LT.call = null; LT.sleep[id] = true; ltRender(); ltScreenDraw(id); }
  else if (what === "wach") { LT.sleep[id] = false; LT.locked[id] = D.lock !== "offen"; ltRender(); ltScreenDraw(id); }
  else if (what === "neu") ltBoot(id, "Wird neu gestartet …", () => { LT.locked[id] = D.lock !== "offen"; });
  else if (what === "aus") ltBoot(id, "Wird heruntergefahren …", () => { LT.off[id] = true; LT.locked[id] = D.lock !== "offen"; });
  else if (what === "an") { LT.off[id] = false; ltBoot(id, "", () => { LT.locked[id] = D.lock !== "offen"; }); } }
function ltLogin(pw) { const id = LT.cur, D = ltD(id);
  if (D.lock === "passwort" && pw !== D.pw) { LT.err = pw ? "Falsches Passwort" : "Passwort eingeben"; ltRender(); const r = LT.el.querySelector(".lt-pwrow"); if (r) { r.classList.add("lt-shake"); } const f = LT.el.querySelector(".lt-pw"); if (f) f.focus(); return; }
  LT.locked[id] = false; LT.err = ""; ltRender(); ltScreenDraw(id); }
function ltClick(e) {
  { const xb = e.target.closest("[data-x]"); if (xb && LT.app && typeof HANDY_EXTRA !== "undefined") { const [app, ...r] = xb.dataset.x.split(":"); if (HANDY_EXTRA[app]) { e.stopPropagation(); HANDY_EXTRA[app].click(r.join(":"), xb); ltRender(); return; } } }   // Klicks in Handy-Apps
  const b = e.target.closest("[data-a]"); if (!b) { if (LT.pmenu) { LT.pmenu = false; ltRender(); } return; } const a = b.dataset.a, v = b.dataset.v; e.stopPropagation(); b.blur?.();
  if (a === "power") { LT.pmenu = !LT.pmenu; return ltRender(); }
  if (a.startsWith("usb") && typeof usbClick === "function" && usbClick(a, v)) { ltRender(); ltScreenDraw(LT.cur); return; }   // USB-Sticks (ui/usb.js)
  if (a === "pw") return ltPower(v);
  if (LT.pmenu) LT.pmenu = false;
  if (a === "login") return ltLogin((LT.el.querySelector(".lt-pw") || {}).value || "");
  if (a === "lock") { LT.locked[LT.cur] = true; LT.app = null; LT.call = null; ltRender(); ltScreenDraw(LT.cur); return; }
  if (a === "aus") return laptopClose();
  if (a === "app") { LT.app = v; LT.call = null; if (v === "web") { LT.web = "start"; LT.hist = []; } ltRender(); ltScreenDraw(LT.cur); return; }
  if (a === "zu") { LT.app = null; LT.call = null; ltRender(); ltScreenDraw(LT.cur); return; }
  if (a === "go") { LT.aktie = null; if (LT.web !== v) LT.hist.push(LT.web); LT.web = v; const V = ltD(LT.cur).verlauf; V.unshift({ s: v, t: Date.now() }); V.length = Math.min(V.length, 40); ltSet(LT.cur, "verlauf", V); return ltRender(); }
  if (a === "est") { LT.est = v; LT.confirm = null; LT.err2 = ""; return ltRender(); }
  if (a === "bildweg") { const D = ltD(LT.cur); ltSet(LT.cur, "bild", null); if (D.wp === 3) ltSet(LT.cur, "wp", 0); ltRender(); ltScreenDraw(LT.cur); return; }
  if (a === "cfg") { const [k, x] = v.split(":"); if (k === "lock" && x === "passwort" && !ltD(LT.cur).pw) { LT.err2 = "Zuerst unten ein Passwort festlegen"; return ltRender(); } ltSet(LT.cur, k, k === "wp" ? +x : x); LT.err2 = ""; ltRender(); ltScreenDraw(LT.cur); return; }
  if (a === "setpw") { const p = (LT.el.querySelector(".lt-newpw") || {}).value || "", hn = (LT.el.querySelector(".lt-newhint") || {}).value || ""; if (p.length < 3) { LT.err2 = "Passwort mit mindestens 3 Zeichen"; return ltRender(); } ltSet(LT.cur, "pw", p); ltSet(LT.cur, "hint", hn); ltSet(LT.cur, "lock", "passwort"); LT.err2 = ""; toast("Passwort festgelegt"); return ltRender(); }
  if (a === "frage") { LT.confirm = v; return ltRender(); }
  if (a === "nein") { LT.confirm = null; return ltRender(); }
  if (a === "loeschen") { if (v === "cookies") return ltResetAll(!!LT.mitEinst); else { ltSet(LT.cur, "verlauf", []); toast("Verlauf gelöscht"); } LT.confirm = null; return ltRender(); }
  if (a === "back") { LT.web = LT.hist.pop() || "start"; return ltRender(); }
  if (a === "home") { LT.hist = []; LT.web = "start"; return ltRender(); }
  if (a === "car") return ltBuyCar(v);
  if (a === "ware") return ltBuyWare(v);
  if (a === "aktie") return ltTrade(v);
  if (a === "akinfo") { LT.aktie = v; return ltRender(); }
  if (a === "akzu") { LT.aktie = null; return ltRender(); }
  if (a === "immo") return ltBuyImmo(v);
  if (a === "call") { const K = LT_KONTAKTE.find(k => k[0] === v); LT.call = { k: K, t: 0 }; ltRender(); setTimeout(() => { if (LT.call && LT.call.k === K) { LT.call.t = 1; ltRender(); } }, 1600); return; }
  if (a === "hang") { LT.call = null; return ltRender(); }
  if (a === "mail") { LT.mail = +v; return ltRender(); }
  if (a === "mapz") { const M = LT.map; if (M) { M.s *= v === "+" ? 1.4 : 1 / 1.4; ltMapDraw(); } return; }
  if (a === "mapgo") { const o = ltOrteAlle()[+v]; if (o && LT.map) { LT.map.cx = o.x; LT.map.cz = o.z; LT.map.s = Math.max(LT.map.s, 0.9); LT.map.hl = o; ltMapDraw(); } return; }
}
// Kaeufe
function ltBuyCar(v) { const [site, i] = v.split(":"), it = ltCarList(site)[+i]; if (!it) return;
  if (typeof handyBuy === "function" && it.key) { handyBuy(LT_SHOPMAP[site], it.key); ltMailAdd(ltSiteName(site), "Bestellung: " + it.name, "Vielen Dank für Ihren Kauf: " + it.name + " für " + ltFmt(it.preis) + ".\nLieferung wie gewählt."); return ltRender(); }
  toast("Fahrzeuge werden nur im Spiel geliefert (Werkstatt: nur ansehen)"); }
function ltBuyWare(v) { const [site, i] = v.split(":"), [id, pr, n] = ltWaren(site)[+i] || []; if (!id || typeof INV_ITEMS === "undefined" || !INV_ITEMS[id]) return toast("Diese Ware gibt es hier nicht");
  if (!kontoKann(pr)) return toast("Nicht genug Guthaben"); const put = invAdd(id, n); if (!put) return toast("Kein Platz im Inventar");
  const p = Math.round(pr * put / n); kontoAus(p, ltSiteName(site) + ": " + INV_ITEMS[id].name + (put > 1 ? " (" + put + ")" : "")); ltMailAdd(ltSiteName(site), "Bestellung: " + INV_ITEMS[id].name, "Vielen Dank für Ihren Kauf: " + put + " × " + INV_ITEMS[id].name + " für " + ltFmt(p) + ".\nDie Ware liegt in Ihrem Inventar.");
  toast(INV_ITEMS[id].name + (put > 1 ? " × " + put : "") + " gekauft – im Inventar"); ltRender(); }
function ltTrade(v) { const [s, n] = v.split(":"), k = +n, p = LTB.p[s]; LTB.d[s] = LTB.d[s] || 0;
  if (k > 0) { const sum = Math.round(p * k); if (!kontoKann(sum)) return toast("Nicht genug Guthaben"); kontoAus(sum, "GSE: " + k + " × " + s); LTB.d[s] += k; }
  else { const q = Math.min(-k, LTB.d[s]); if (!q) return toast("Keine " + s + "-Aktien im Depot"); kontoEin(Math.round(p * q), "GSE: Verkauf " + q + " × " + s); LTB.d[s] -= q; }
  ltSave("wm-boerse", LTB); ltRender(); }
function ltBuyImmo(id) { const o = LT_IMMO.find(q => q.id === id); if (!o || LTI.own[id]) return; if (!kontoKann(o.preis)) return toast("Nicht genug Guthaben: " + ltFmt(o.preis) + " nötig");
  kontoAus(o.preis, "Gotham Estates: " + o.name); LTI.own[id] = { preis: o.preis, t: Date.now() }; ltSave("wm-immo", LTI); ltMailAdd("Gotham Estates", "Kaufvertrag: " + o.name, "Herzlichen Glückwunsch, Herr Wayne!\n\nDer Kauf von " + o.name + " (" + o.ort + ") für " + ltFmt(o.preis) + " ist abgeschlossen. Das Objekt erscheint unter 'Meine Immobilien'."); toast(o.name + " gekauft"); ltRender(); }
const ltSiteName = id => (LT_SITES.find(s => s[0] === id) || [, id])[1];
function ltCarList(site) { const H = typeof HANDY_SHOPS !== "undefined" ? HANDY_SHOPS[LT_SHOPMAP[site]] : null;
  if (H && H.items && typeof handyName === "function") return H.items.map(([k, p]) => ({ key: k, name: handyName(k), preis: p }));
  return (LT_CARS[site] || []).map(([n, p]) => ({ name: n, preis: p })); }
const ltWaren = site => (typeof HANDY_SHOPS !== "undefined" && HANDY_SHOPS[LT_SHOPMAP[site]]?.waren) || LT_WAREN[site] || [];
// Karten: alle Orte (die Werkstatt filtert GOTHAM.orte, gotham-shim.js haelt die Liste in GOTHAM_ORTE_ALLE)
const ltOrteAlle = () => typeof GOTHAM_ORTE_ALLE !== "undefined" ? GOTHAM_ORTE_ALLE : typeof GOTHAM !== "undefined" ? GOTHAM.orte : [];


// Firmen der Boerse: Logo (SVG 64 x 64), Branche, Beschreibung, Kennzahlen (erfunden; Nicolas 2026-11-19: "bei den Aktien in einer Detailansicht auch Logo der Firma usw.")
const LT_FIRMA = {
  WYNE: { br: "Mischkonzern", ceo: "Lucius Fox", sitz: "Wayne Tower, Wayne Circle", gr: 1891, ma: 182000, st: 640e6, div: 1.8, txt: "Technologie, Rüstung, Medizin und Stiftungen. Grösster Arbeitgeber Gothams, gegründet von der Familie Wayne.",
    logo: '<rect width="64" height="64" rx="12" fill="#0d1b2a"/><path d="M12 18 L21 46 L32 26 L43 46 L52 18" fill="none" stroke="#c9a640" stroke-width="5" stroke-linejoin="round"/>' },
  PMG: { br: "Autohandel (Luxus)", ceo: "Victoria Hale", sitz: "Uptown, Prestige Plaza", gr: 1958, ma: 2400, st: 85e6, div: 2.4, txt: "Luxuswagen, Sportwagen und Sonderanfertigungen. Showroom in Uptown, Kundschaft aus ganz Gotham.",
    logo: '<rect width="64" height="64" rx="12" fill="#16181c"/><circle cx="32" cy="32" r="20" fill="none" stroke="#c8ccd2" stroke-width="3"/><path d="M14 30 Q24 22 32 30 Q40 22 50 30" fill="none" stroke="#c8ccd2" stroke-width="3"/><text x="32" y="44" text-anchor="middle" font-family="Georgia" font-weight="700" font-size="16" fill="#c8ccd2">P</text>' },
  BGC: { br: "Autohandel (Gebraucht)", ceo: "Sal Moretti", sitz: "Fabrikviertel", gr: 1974, ma: 860, st: 120e6, div: 0, txt: "Günstige Gebrauchtwagen, Motorräder und Nutzfahrzeuge. Bekannt für Werbespots mit dem singenden Maskottchen.",
    logo: '<rect width="64" height="64" rx="32" fill="#f08a24"/><path d="M14 38 L18 30 Q20 26 26 26 H38 Q44 26 47 30 L50 38 Z" fill="#fff"/><circle cx="22" cy="40" r="4" fill="#3a2410"/><circle cx="42" cy="40" r="4" fill="#3a2410"/><text x="32" y="22" text-anchor="middle" font-family="Arial" font-weight="900" font-size="11" fill="#fff">BC</text>' },
  ACE: { br: "Chemie", ceo: "Dr. Harlan Price", sitz: "Ace-Werk am Fluss", gr: 1932, ma: 5400, st: 210e6, div: 3.1, txt: "Industriechemikalien, Farben und Reinigungsmittel. Das Werk am Fluss steht seit Jahren in der Kritik.",
    logo: '<rect width="64" height="64" rx="12" fill="#0f2a18"/><polygon points="32,8 53,20 53,44 32,56 11,44 11,20" fill="#2fbf5a"/><text x="32" y="39" text-anchor="middle" font-family="Arial" font-weight="900" font-size="15" fill="#0f2a18">ACE</text>' },
  KANE: { br: "Textil", ceo: "Elizabeth Kane", sitz: "Midtown, Kane Building", gr: 1902, ma: 3100, st: 95e6, div: 2.0, txt: "Stoffe, Mode und Uniformen. Altes Gotham-Familienunternehmen mit Verbindungen zur Familie Wayne.",
    logo: '<rect width="64" height="64" rx="32" fill="#3a1650"/><path d="M22 16 V48 M22 33 L42 16 M28 28 L44 48" stroke="#e8d8f4" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M10 52 Q32 44 54 52" stroke="#c48ae0" stroke-width="2" fill="none"/>' },
  GARM: { br: "Waffenhandel", ceo: "Frank Boyle", sitz: "Waffenladen Nordwest", gr: 1966, ma: 420, st: 40e6, div: 1.2, txt: "Waffen, Munition und Ausrüstung für Sicherheitsdienste und Sammler. Betreibt Gotham Arms.",
    logo: '<rect width="64" height="64" rx="12" fill="#2c3020"/><path d="M32 8 L52 16 V32 Q52 48 32 56 Q12 48 12 32 V16 Z" fill="#5b6640"/><circle cx="32" cy="32" r="10" fill="none" stroke="#e8e2c8" stroke-width="2.5"/><path d="M32 16 V48 M16 32 H48" stroke="#e8e2c8" stroke-width="2"/>' },
  GCB: { br: "Bank", ceo: "Richard Sloane", sitz: "Financial District", gr: 1873, ma: 9800, st: 300e6, div: 4.2, txt: "Gothams älteste Bank: Konten, Kredite, Tresore und die Bankautomaten der Stadt.",
    logo: '<rect width="64" height="64" rx="12" fill="#14264a"/><path d="M12 24 L32 12 L52 24 Z" fill="#d8dee8"/><g fill="#d8dee8"><rect x="16" y="27" width="5" height="18"/><rect x="26" y="27" width="5" height="18"/><rect x="36" y="27" width="5" height="18"/><rect x="45" y="27" width="5" height="18" transform="translate(-2 0)"/></g><rect x="12" y="47" width="40" height="5" fill="#d8dee8"/>' },
  GTRN: { br: "Verkehr", ceo: "Maria Okafor", sitz: "Busbahnhof Gotham", gr: 1921, ma: 6700, st: 260e6, div: 0.9, txt: "Busse und U-Bahn der Stadt Gotham, vier Buslinien und vier U-Bahn-Ringe.",
    logo: '<rect width="64" height="64" rx="32" fill="#1f4f8f"/><path d="M16 18 H48 M32 18 V40" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M14 48 H50 M18 52 H46" stroke="#9fc4ff" stroke-width="2.5"/>' },
};
const ltLogo = (s, px = 40) => '<svg class="lt-logo" width="' + px + '" height="' + px + '" viewBox="0 0 64 64">' + ((LT_FIRMA[s] || {}).logo || '<rect width="64" height="64" rx="12" fill="#444"/>') + "</svg>";
const ltZahl = (x) => x >= 1e9 ? (x / 1e9).toFixed(1).replace(".", ",") + " Mrd." : x >= 1e6 ? (x / 1e6).toFixed(1).replace(".", ",") + " Mio." : Math.round(x).toLocaleString("de-CH");
// Detailseite einer Aktie: Logo, Kennzahlen, grosser Kursverlauf, Depot, Kauf/Verkauf
function ltAktieSeite(s, h, hero) { const F = LT_FIRMA[s] || {}, row = LT_STOCKS.find(q => q[0] === s), p = LTB.p[s], hh = LTB.h[s], p0 = hh[0], ch = (p - p0) / p0 * 100, d = LTB.d[s] || 0, mn = Math.min(...hh), mx = Math.max(...hh);
  const W = 640, H = 190, X = i => 40 + i / Math.max(1, hh.length - 1) * (W - 50), Y = q => 12 + (1 - (q - mn) / ((mx - mn) || 1)) * (H - 34), pts = hh.map((q, i) => X(i).toFixed(1) + "," + Y(q).toFixed(1)).join(" "), col = ch >= 0 ? "#1f9d55" : "#d6343b";
  const chart = '<svg viewBox="0 0 ' + W + " " + H + '" style="width:100%;height:auto;display:block;background:rgba(127,127,127,.06);border-radius:10px"><defs><linearGradient id="ltg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + col + '" stop-opacity=".35"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></linearGradient></defs>' +
    [mx, (mx + mn) / 2, mn].map(q => '<line x1="40" x2="' + (W - 10) + '" y1="' + Y(q) + '" y2="' + Y(q) + '" stroke="rgba(127,127,127,.25)"/><text x="4" y="' + (Y(q) + 4) + '" font-size="11" fill="currentColor" opacity=".6">' + q.toFixed(2) + "</text>").join("") +
    '<polygon points="' + X(0) + "," + (H - 22) + " " + pts + " " + X(hh.length - 1) + "," + (H - 22) + '" fill="url(#ltg)"/><polyline points="' + pts + '" fill="none" stroke="' + col + '" stroke-width="2.4"/><text x="40" y="' + (H - 6) + '" font-size="11" fill="currentColor" opacity=".6">vor ' + Math.round((hh.length - 1) * 4) + ' s</text><text x="' + (W - 10) + '" y="' + (H - 6) + '" font-size="11" text-anchor="end" fill="currentColor" opacity=".6">jetzt</text></svg>';
  const kz = [["Kurs", p.toFixed(2) + " $"], ["Veränderung", (ch >= 0 ? "+" : "") + ch.toFixed(2) + " %"], ["Hoch / Tief", mx.toFixed(2) + " / " + mn.toFixed(2)], ["Marktwert", ltZahl(p * (F.st || 1e8)) + " $"], ["Dividende", (F.div || 0).toFixed(1).replace(".", ",") + " %"], ["Mitarbeitende", ltZahl(F.ma || 0)], ["Gegründet", F.gr || "–"], ["Sitz", F.sitz || "–"], ["CEO", F.ceo || "–"]];
  return h + hero + '<div class="lt-page lt-aktie"><button class="lt-buy" data-a="akzu" style="margin-bottom:12px">‹ Alle Aktien</button><div class="lt-akkopf">' + ltLogo(s, 84) + '<div><h2 style="margin:0">' + ltEsc(row ? row[1] : s) + '</h2><p class="lt-sub" style="margin:2px 0">' + s + " · " + ltEsc(F.br || "") + '</p><div class="lt-big" style="margin:4px 0 0">' + p.toFixed(2) + ' $ <small class="' + (ch >= 0 ? "lt-up" : "lt-dn") + '" style="font-size:16px">' + (ch >= 0 ? "+" : "") + ch.toFixed(2) + " %</small></div></div></div>" +
    chart + '<p style="margin:12px 0">' + ltEsc(F.txt || "") + '</p><div class="lt-kz">' + kz.map(([k, v]) => "<div><small>" + k + "</small><b>" + ltEsc(String(v)) + "</b></div>").join("") + "</div>" +
    '<h3 style="margin-top:16px">Mein Depot</h3><div class="lt-row"><b>' + d + " Stück<br><small>Wert " + ltFmt(Math.round(d * p)) + '</small></b><button class="lt-buy" data-a="aktie" data-v="' + s + ':1">+1</button><button class="lt-buy" data-a="aktie" data-v="' + s + ':10">+10</button><button class="lt-buy sell" data-a="aktie" data-v="' + s + ':-1"' + (d ? "" : " disabled") + '>−1</button><button class="lt-buy sell" data-a="aktie" data-v="' + s + ':-10"' + (d >= 10 ? "" : " disabled") + ">−10</button></div></div>"; }
const ltHausBild = id => typeof vsBild === "function" && typeof vsHaus === "function" ? vsBild("immo:" + id, () => vsHaus(id), "haus", "lt-pic haus") : "";
// Seiten des Browsers
function ltWebPage() {
  const W = LT.web, S = LT_SITES.find(s => s[0] === W), url = S ? S[2] : "gotham.web/start";
  let h = '<div class="lt-addr"><button class="lt-nav" data-a="back" title="Zurück">' + ltSvg(LT_IC.back, 18) + '</button><button class="lt-nav" data-a="home" title="Startseite">' + ltSvg(LT_IC.home, 18) + '</button><div class="lt-url"><span class="lt-lockic">' + ltSvg(LT_IC.lock, 13) + '</span>https://' + url + '</div></div>';
  if (W === "start") { const Dx = ltD(LT.cur); return h + '<div class="lt-page"><h2>Favoriten</h2><p class="lt-sub">' + "Angemeldet als Bruce Wayne" + "</p></div>" + '<div class="lt-fav" style="padding-top:0">' + LT_SITES.map(([id, n, , c, d]) => '<button class="lt-tile" style="--c:' + c + '" data-a="go" data-v="' + id + '"><b>' + n + "</b><span>" + d + "</span></button>").join("") + "</div>" + (Dx.verlauf.length ? '<div class="lt-page" style="padding-top:0"><p class="lt-sub">Zuletzt besucht: ' + [...new Set(Dx.verlauf.map(q => q.s))].slice(0, 5).map(ltSiteName).join(" · ") + "</p></div>" : ""); }
  const hero = '<div class="lt-hero" style="--c:' + S[3] + '"><h2>' + S[1] + "</h2><span>" + S[4] + " · angemeldet als Bruce Wayne · Konto " + ltFmt(KONTO.stand) + "</span></div>";
  if (LT_CARS[W]) return h + hero + '<div class="lt-page" style="--c:' + S[3] + '">' + ltCarList(W).map((it, i) => '<div class="lt-row">' + (it.key && typeof vsBild === "function" && typeof HANDY_CAT !== "undefined" && HANDY_CAT[it.key] ? vsBild("car:" + it.key + ":" + HANDY_CAT[it.key].cols[0], () => HANDY_CAT[it.key].build(HANDY_CAT[it.key].cols[0]), "schraeg", "lt-pic") : "") + '<b>' + ltEsc(it.name) + '</b><span class="lt-price">' + ltFmt(it.preis) + '</span><button class="lt-buy" data-a="car" data-v="' + W + ":" + i + '"' + (kontoKann(it.preis) ? "" : " disabled") + ">Kaufen</button></div>").join("") + "</div>";
  if (W === "guns" || W === "arms") return h + hero + '<div class="lt-page" style="--c:' + S[3] + '">' + ltWaren(W).map(([id, pr, n], i) => { const I = typeof INV_ITEMS !== "undefined" ? INV_ITEMS[id] : null; if (!I) return "";
    return '<div class="lt-row">' + ((typeof vsWare === "function" && vsWare(id, "lt-pic")) || '<svg class="lt-ware" viewBox="0 0 26 26">' + I.svg + "</svg>") + "<b>" + I.name + (n > 1 ? " × " + n : "") + "<br><small>" + I.art + (invCount(id) ? " · " + invCount(id) + " im Inventar" : "") + '</small></b><span class="lt-price">' + ltFmt(pr) + '</span><button class="lt-buy" data-a="ware" data-v="' + W + ":" + i + '"' + (kontoKann(pr) ? "" : " disabled") + ">Kaufen</button></div>"; }).join("") + "</div>";
  if (W === "bank") return h + hero + '<div class="lt-page"><p class="lt-sub">Kontostand</p><div class="lt-big">' + ltFmt(KONTO.stand) + '</div><p class="lt-sub">Bargeld: ' + ltFmt(KONTO.bar) + ' · Ein- und Auszahlen am Bankautomaten</p><h3>Letzte Buchungen</h3>' +
    (KONTO.log.slice(0, 12).map(b => '<div class="lt-row"><b>' + ltEsc(b.grund) + "<br><small>" + new Date(b.t).toLocaleString("de-CH") + '</small></b><span class="lt-price ' + (b.n < 0 ? "lt-dn" : "lt-up") + '">' + (b.n > 0 ? "+" : "") + ltFmt(b.n) + "</span></div>").join("") || '<p class="lt-sub">Noch keine Buchungen</p>') + "</div>";
  if (W === "boerse" && LT.aktie) return ltAktieSeite(LT.aktie, h, hero);
  if (W === "boerse") { let dep = 0; const rows = LT_STOCKS.map(([s, n]) => { const p = LTB.p[s], hh = LTB.h[s], p0 = hh[0], ch = (p - p0) / p0 * 100, d = LTB.d[s] || 0; dep += d * p;
      const mn = Math.min(...hh), mx = Math.max(...hh), pts = hh.map((q, i) => (i / Math.max(1, hh.length - 1) * 100).toFixed(1) + "," + (28 - (q - mn) / ((mx - mn) || 1) * 26).toFixed(1)).join(" ");
      return '<div class="lt-row">' + ltLogo(s, 40) + '<b class="lt-aklink" data-a="akinfo" data-v="' + s + '" title="Details">' + s + "<br><small>" + n + '</small></b><svg width="110" height="30" viewBox="0 0 100 30"><polyline points="' + pts + '" fill="none" stroke="' + (ch >= 0 ? "#1f9d55" : "#d6343b") + '" stroke-width="1.6"/></svg><span class="lt-price">' + p.toFixed(2) + ' $<br><small class="' + (ch >= 0 ? "lt-up" : "lt-dn") + '">' + (ch >= 0 ? "+" : "") + ch.toFixed(1) + " %</small></span><small style=\"min-width:70px;text-align:right\">Depot " + d + '</small><button class="lt-buy" data-a="aktie" data-v="' + s + ':1">+1</button><button class="lt-buy" data-a="aktie" data-v="' + s + ':10">+10</button><button class="lt-buy sell" data-a="aktie" data-v="' + s + ':-1"' + (d ? "" : " disabled") + ">−1</button></div>"; }).join("");
    return h + hero + '<div class="lt-page" style="--c:' + S[3] + '"><p class="lt-sub">Depotwert</p><div class="lt-big">' + ltFmt(dep) + '</div><p class="lt-sub">Kurse laufen alle 4 s weiter. Kauf und Verkauf über Ihr Konto.</p>' + rows + "</div>"; }
  if (W === "immo") { const eig = LT_IMMO.filter(o => LTI.own[o.id]), ang = LT_IMMO.filter(o => !LTI.own[o.id]), sum = eig.reduce((a, o) => a + ltImmoWert(o.id), 0);
    return h + hero + '<div class="lt-page" style="--c:' + S[3] + '"><h3>Meine Immobilien</h3><p class="lt-sub">Gesamtwert ' + ltFmt(sum) + "</p>" + eig.map(o => { const w = ltImmoWert(o.id), k = LTI.own[o.id].preis, d = (w - k) / k * 100;
      return '<div class="lt-row">' + ltHausBild(o.id) + '<b>' + o.name + "<br><small>" + o.ort + " · gekauft für " + ltFmt(k) + '</small></b><span class="lt-price">' + ltFmt(w) + '<br><small class="lt-up">+' + d.toFixed(1) + " %</small></span></div>"; }).join("") +
      '<h3 style="margin-top:18px">Angebote</h3>' + (ang.map(o => '<div class="lt-row">' + ltHausBild(o.id) + '<b>' + o.name + "<br><small>" + o.ort + '</small></b><span class="lt-price">' + ltFmt(o.preis) + '</span><button class="lt-buy" data-a="immo" data-v="' + o.id + '"' + (kontoKann(o.preis) ? "" : " disabled") + ">Kaufen</button></div>").join("") || '<p class="lt-sub">Alles gekauft.</p>') + "</div>"; }
  return h;
}
function ltAppBody(a) {
  if (typeof HANDY_EXTRA !== "undefined" && HANDY_EXTRA[a]) return '<div class="lt-hx">' + HANDY_EXTRA[a].render() + "</div>";   // Handy-Apps aus eigenen Dateien (Kalender, Gotham Hearts; Nicolas 2026-11-19)
  if (a === "usb" && typeof usbBody === "function") return usbBody();
  if (a === "web") return ltWebPage();
  if (a === "kontakte") { const C = LT.call;
    if (C) { const [, n, nr, col, txt] = C.k; return '<div class="lt-call"><i style="background:' + col + '">' + ltSvg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>', 40) + "</i><h2 style=\"margin:0\">" + n + "</h2><div>" + nr + "</div><p>" + (C.t ? "Verbunden<br><br><i style=\"display:block;width:auto;height:auto;background:none;color:inherit;font-style:italic\">«" + txt + "»</i>" : "Wählt …") + '</p><button class="lt-buy lt-hang" data-a="hang">Auflegen</button></div>'; }
    return '<div class="lt-page"><h2>Kontakte</h2><p class="lt-sub">Notdienste und Taxi</p>' + LT_KONTAKTE.map(([id, n, nr, col]) => '<div class="lt-row"><i style="width:36px;height:36px;border-radius:50%;background:' + col + ';display:grid;place-items:center;color:#fff">' + ltSvg('<circle cx="12" cy="9" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>', 18) + "</i><b>" + n + "<br><small>" + nr + '</small></b><button class="lt-buy" style="--c:#2fa36b" data-a="call" data-v="' + id + '">Anrufen</button></div>').join("") + "</div>"; }
  if (a === "mail") { const L = ltMails(), m = L[Math.min(LT.mail, L.length - 1)];
    return '<div class="lt-mail"><div class="lt-mlist">' + L.map((q, i) => '<div class="lt-mi' + (i === LT.mail ? " sel" : "") + '" data-a="mail" data-v="' + i + '"><b>' + ltEsc(q.von) + "</b><span>" + ltEsc(q.betreff) + "</span></div>").join("") + '</div><div class="lt-mread">' + (m ? "<h3>" + ltEsc(m.betreff) + '</h3><p class="lt-sub">Von ' + ltEsc(m.von) + (m.t ? " · " + new Date(m.t).toLocaleString("de-CH") : "") + "</p>" + ltEsc(m.text) : "") + "</div></div>"; }
  if (a === "einst") return ltEinst();
  if (a === "karten") return '<canvas class="lt-map"></canvas><div class="lt-mapui"><input class="lt-search" placeholder="Ort suchen …" value="' + ltEsc(LT.mapQ || "") + '"><div class="lt-mapres"></div></div><div class="lt-zoom"><button data-a="mapz" data-v="+">+</button><button data-a="mapz" data-v="-">−</button></div>';
  return "";
}
const LT_EST = [["system", "System"], ["bild", "Personalisierung"], ["konto", "Anmeldung"], ["daten", "Datenschutz"], ["apps", "Apps"]];
// Cookies loeschen = echte Spieldaten im Browser (Nicolas 2026-11-17: "die Cookies in echt loeschen, also dass das Inventar und das Konto zurueckgesetzt werden").
// Spielstand-Schluessel immer, Einstellungen nur mit Haken. Danach wird nichts mehr gespeichert (sonst schriebe die laufende Seite beim Verlassen den alten Stand zurueck) und neu geladen.
const LT_SPIELDATEN = [["wm-inv", "Inventar"], ["wm-konto", "Konto, Bargeld, Wochenlimit"], ["wm-guns", "Magazine der Waffen"], ["wm-gekauft", "gekaufte Fahrzeuge"], ["wm-stand", "Spielstand (Position, Modus)"], ["wm-boerse", "Börse und Depot"], ["wm-immo", "Immobilien"], ["wm-mail", "E-Mails"], ["wm-laptops", "Laptop-Einstellungen und Verlauf"],
  ["wm-tresor-*", "Tresore (Code, offen, aufgebrochen)"], ["wm-box-*", "Inhalt aller Behälter (Tresore, Waffenwand, Koffer, Mülleimer)"], ["wm-koffer-weg-*", "aufgenommene Koffer"], ["wm-gluecksrad", "Glücksrad"],
  ["wm-dating", "Dating-App"], ["wm-handy-bg", "Handy-Hintergrund"], ["wm-wegpunkt", "Wegpunkt auf der Karte"], ["wm-*", "alle übrigen Spielstände"]];   // * = alle Schluessel mit diesem Anfang (Nicolas 2026-11-18: "beim Cookies-Resetten soll es alles zuruecksetzen – Tresore, Bankautomaten, Waffenwaende usw.")
// alle Spielstand-Schluessel dieses Spiels (Werkstatt: wm-werkstatt-…, Spiel: wm-… ohne wm-werkstatt-), ohne Einstellungen (ausser mitEinst); echte Schluesselnamen
function ltSpielSchluessel(mitEinst) { const ws = typeof BV_NS !== "undefined", out = [], einst = new Set([...LT_EINSTDATEN, "wm-schlaf-min"]);
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k || !k.startsWith("wm-")) continue; const werk = k.startsWith("wm-werkstatt-"); if (werk !== ws) continue;
    const log = werk ? "wm-" + k.slice(13) : k; if (!mitEinst && einst.has(log)) continue; out.push(k); } return out; }
const LT_EINSTDATEN = ["wm-res", "wm-shadow", "wm-range", "wm-detail", "wm-auto", "wm-perf", "wm-vol", "wm-time", "wm-time-run", "wm-stand-auto", "wm-minikarte"];
const ltSpiel = () => typeof BV_NS !== "undefined" && BV_NS === "werkstatt" ? "der Werkstatt" : "von Gotham";   // Werkstatt hat eigenen Speicher (werkstatt/speicher.js)
function ltResetAll(mitEinst) {
  const keys = ltSpielSchluessel(mitEinst);   // alle Spielstaende dieses Spiels: auch Tresore, Behaelter (Waffenwand, Koffer, Muell), Gluecksrad, Dating … (Bankautomaten speichern nichts, sie sind nach dem Neuladen heil)
  try { const orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (String(k).startsWith("wm-")) return; return orig.call(this, k, v); };   // ab jetzt nichts mehr zurueckschreiben
    for (const k of keys) localStorage.removeItem(k); } catch (e) {}
  try { walking = false; } catch (e) {}                                    // sonst fragt das Spiel beim Neuladen nach (beforeunload)
  LT.el.innerHTML = '<div class="lt-dev"><div class="lt-lid" style="padding:40px 60px;color:#fff;background:#111;border-radius:14px;text-align:center;font:16px Segoe UI,sans-serif">Spieldaten ' + ltSpiel() + ' gelöscht – startet neu …</div></div>';
  setTimeout(() => location.reload(), 900); }
function ltEinst() {
  const id = LT.cur, D = ltD(id), sec = LT.est || "system", nav = '<div class="lt-enav">' + LT_EST.map(([k, n]) => '<button class="' + (k === sec ? "on" : "") + '" data-a="est" data-v="' + k + '">' + n + "</button>").join("") + "</div>";
  let b = "";
  if (sec === "system") b = "<h2>System</h2>" + [["Gerätename", D.name], ["Modell", D.hw === "silber" ? "Wayne Book 14 (Aluminium)" : "Nightfall X17 Gaming"], ["Benutzer", D.user], ["Betriebssystem", "WayneOS 3.2"], ["Speicher", D.hw === "silber" ? "412 GB frei von 1 TB" : "1,3 TB frei von 2 TB"], ["Akku", D.hw === "silber" ? "87 %" : "54 % (Netzteil)"]].map(([k, v]) => '<div class="lt-row"><b>' + k + "</b><span>" + v + "</span></div>").join("");
  else if (sec === "bild") b = "<h2>Personalisierung</h2><p class=\"lt-sub\">Hintergrund</p><div class=\"lt-wps\">" + [0, 1, 2].map(w => '<button class="lt-wp' + w + (D.wp === w ? " on" : "") + '" data-a="cfg" data-v="wp:' + w + '" title="Hintergrund ' + (w + 1) + '"></button>').join("") + (D.bild ? '<button class="lt-wp3' + (D.wp === 3 ? " on" : "") + '" data-a="cfg" data-v="wp:3" title="Eigenes Bild" style="background:#000 url(' + D.bild + ') center/cover;image-rendering:pixelated"></button>' : "") + '</div><div class="lt-upl"><label class="lt-buy">Eigenes Bild hochladen<input type="file" accept="image/*" class="lt-file" hidden></label>' + (D.bild ? '<button class="lt-buy sell" data-a="bildweg">Eigenes Bild entfernen</button>' : "") + '<span>Wird stark verpixelt gespeichert (96 x 60 Pixel), damit es wenig Speicher braucht.</span></div><p class="lt-sub" style="margin-top:18px">Helligkeit</p><input class="lt-hell" type="range" min="0.4" max="1" step="0.05" value="' + D.hell + '">';
  else if (sec === "konto") { const L = D.lock;
    b = "<h2>Anmeldung</h2><p class=\"lt-sub\">Wie der Laptop beim Sperren und Starten geschützt ist.</p>" + [["offen", "Entsperrt", "Kein Sperrbildschirm beim Start"], ["ohne", "Ohne Passwort", "Anmelden per Klick"], ["passwort", "Mit Passwort", D.pw ? "Passwort ist festgelegt" : "Noch kein Passwort"]].map(([k, n, t]) => '<button class="lt-opt' + (L === k ? " on" : "") + '" data-a="cfg" data-v="lock:' + k + '"><i></i><b>' + n + "</b><span>" + t + "</span></button>").join("") +
      '<p class="lt-sub" style="margin-top:18px">Neues Passwort</p><div class="lt-pwset"><input class="lt-newpw" type="password" placeholder="Neues Passwort" autocomplete="off"><input class="lt-newhint" placeholder="Hinweis (optional)" value="' + ltEsc(D.hint || "") + '"><button class="lt-buy" data-a="setpw">Festlegen</button></div><div class="lt-err2">' + ltEsc(LT.err2 || "") + "</div>"; }
  else if (sec === "daten") { const da = (() => { try { return ltSpielSchluessel(false); } catch (e) { return []; } })();
    const ck = '<div class="lt-card"><b>Cookies und Spieldaten ' + ltSpiel() + '</b><span>Löscht die im Browser gespeicherten Daten ' + ltSpiel() + ' (das andere Spiel bleibt unverändert): ' + LT_SPIELDATEN.map(([k, n]) => n).join(", ") + '. Danach startet das Spiel neu mit Startguthaben, Startinventar, geschlossenen Tresoren mit Code 0000 und vollen Behältern. Gespeichert sind gerade ' + da.length + ' Einträge.</span><label class="lt-chk"><input type="checkbox" class="lt-mitEinst"' + (LT.mitEinst ? " checked" : "") + '> Auch Einstellungen löschen (Grafik, Ladeweite, Lautstärke, Uhrzeit, Minikarte)</label>' +
      (LT.confirm === "cookies" ? '<div class="lt-confirm">Wirklich alles löschen? Das kann nicht rückgängig gemacht werden.<div><button class="lt-buy" style="--c:#d6343b" data-a="loeschen" data-v="cookies">Alles löschen</button><button class="lt-buy sell" data-a="nein">Abbrechen</button></div></div>' : '<button class="lt-buy" style="--c:#d6343b" data-a="frage" data-v="cookies">Cookies löschen</button>') + "</div>";
    const vl = '<div class="lt-card"><b>Browserverlauf</b><span>' + D.verlauf.length + (D.verlauf.length === 1 ? " Eintrag" : " Einträge") + "</span>" + (LT.confirm === "verlauf" ? '<div class="lt-confirm">Ganzen Verlauf löschen?<div><button class="lt-buy" style="--c:#d6343b" data-a="loeschen" data-v="verlauf">Löschen</button><button class="lt-buy sell" data-a="nein">Abbrechen</button></div></div>' : '<button class="lt-buy" style="--c:#d6343b" data-a="frage" data-v="verlauf">Verlauf löschen</button>') + "</div>";
    b = "<h2>Datenschutz</h2>" + ck + vl; }
  else if (sec === "apps") b = "<h2>Apps</h2>" + D.apps.map(a => '<div class="lt-row"><i style="width:34px;height:34px;border-radius:8px;background:' + LT_APPS[a][1] + ';display:grid;place-items:center;color:#fff">' + ltSvg(LT_APPS[a][2], 18) + "</i><b>" + LT_APPS[a][0] + "</b><span>installiert</span></div>").join("") + (LAPTOP_DEF.A.apps.length !== D.apps.length ? '<p class="lt-sub" style="margin-top:12px">Nicht installiert: ' + LAPTOP_DEF.A.apps.filter(a => !D.apps.includes(a)).map(a => LT_APPS[a][0]).join(", ") + "</p>" : "");
  return '<div class="lt-einst">' + nav + '<div class="lt-ebody">' + b + "</div></div>";
}
function ltRender() {
  const el = LT.el, id = LT.cur, D = ltD(id); if (!el || !D) return;
  const sky = '<svg class="lt-sky" viewBox="0 0 960 230" preserveAspectRatio="none"><path fill="' + (D.wp === 1 ? "#0a0203" : D.wp === 2 ? "#08201c" : "#0b0f1f") + '" d="M0 230V150h40v-30h30v50h40V90h25v-20h20v20h25v70h35V60h50v100h30v-40h40v-50h20V40h12v30h20v100h40v-60h50v110h30V80h45v30h25v60h40v-90h35v120h30v-50h40v30h50V100h30v130z"/></svg>';
  let s = "";
  const logo = D.hw === "silber" ? '<div class="lt-logo">W</div>' : '<div class="lt-logo" style="color:#ff2a36;text-shadow:0 0 12px #ff2a36">NIGHTFALL</div>';
  if (LT.sleep[id]) s = '<div class="lt-scr"><div class="lt-boot lt-sleep" data-a="pw" data-v="wach" title="Aufwecken"></div></div>';
  else if (LT.off[id]) s = '<div class="lt-scr"><div class="lt-boot"><button class="lt-offbtn" data-a="pw" data-v="an" title="Einschalten">' + ltSvg('<path d="M12 3v8M6.5 6.5a8 8 0 1 0 11 0"/>', 30) + '</button><span>Ausgeschaltet – zum Einschalten klicken</span></div></div>';
  else if (LT.boot !== null) s = '<div class="lt-scr"><div class="lt-boot">' + logo + '<div class="lt-spin"></div><span>' + ltEsc(LT.boot) + "</span></div></div>";
  else if (LT.locked[id]) { const pw = D.lock === "passwort";
    s = '<div class="lt-scr lt-wp' + D.wp + '" style="' + ltWpStyle(D) + 'filter:brightness(' + D.hell + ')">' + (D.wp === 3 && D.bild ? "" : sky) + '<div class="lt-lock"><div class="lt-clock">' + ltTime() + '</div><div class="lt-date">' + new Date().toLocaleDateString("de-CH", { weekday: "long", day: "numeric", month: "long" }) + '</div><div class="lt-ava">BW</div><div class="lt-user">' + D.user + "</div>" +
      (pw ? '<div class="lt-pwrow"><input class="lt-pw" type="password" placeholder="Passwort" autocomplete="off"><button class="lt-btn" data-a="login" title="Anmelden">' + ltSvg(LT_IC.go, 18) + '</button></div><div class="lt-err">' + ltEsc(LT.err) + '</div><div class="lt-hint">Hinweis: ' + ltEsc(D.hint || "") + "</div>" : '<button class="lt-btn" data-a="login">Anmelden</button><div class="lt-hint">Kein Passwort eingerichtet</div>') + (typeof usbLock === "function" ? usbLock() : "") + "</div></div>"; }
  else { const apps = D.apps.concat(LT.usb ? ["usb"] : []);   // USB-Laufwerk, solange ein Stick steckt (ui/usb.js, N39)
    s = '<div class="lt-scr lt-wp' + D.wp + '" style="' + ltWpStyle(D) + 'filter:brightness(' + D.hell + ')">' + (D.wp === 3 && D.bild ? "" : sky) + '<div class="lt-icons">' + apps.map(a => '<button class="lt-ic" data-a="app" data-v="' + a + '"><i style="background:' + LT_APPS[a][1] + '">' + ltSvg(LT_APPS[a][2], 28) + "</i>" + LT_APPS[a][0] + "</button>").join("") + "</div>" +
      (LT.app ? '<div class="lt-win"><div class="lt-wt">' + ltSvg(LT_APPS[LT.app][2], 16) + LT_APPS[LT.app][0] + '<button class="lt-x" data-a="zu" title="Schliessen">' + ltSvg(LT_IC.x, 16) + '</button></div><div class="lt-wc">' + ltAppBody(LT.app) + "</div></div>" : "") +
      '<div class="lt-bar"><button class="lt-tb" data-a="lock" title="Sperren">' + ltSvg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', 18) + "</button>" + apps.map(a => '<button class="lt-tb' + (LT.app === a ? " on" : "") + '" data-a="app" data-v="' + a + '" title="' + LT_APPS[a][0] + '" style="color:' + LT_APPS[a][1] + '">' + ltSvg(LT_APPS[a][2], 20) + "</button>").join("") +
      (typeof usbTaskbar === "function" ? usbTaskbar() : "") + (LT.pmenu ? '<div class="lt-pmenu">' + [["lock", LT_IC.lock, "Sperren"], ["schlaf", LT_IC.mond, "Energie sparen"], ["aus", LT_IC.power, "Herunterfahren"], ["neu", LT_IC.neu, "Neu starten"]].map(([v, ic, t]) => '<button data-a="pw" data-v="' + v + '">' + ltSvg(ic, 22) + t + "</button>").join("") + "</div>" : "") + '<div class="lt-time"><b>' + ltTime() + "</b><br>" + D.user + '</div><button class="lt-tb' + (LT.pmenu ? " on" : "") + '" data-a="power" title="Ein/Aus">' + ltSvg('<path d="M12 3v8M6.5 6.5a8 8 0 1 0 11 0"/>', 18) + "</button></div></div>"; }
  el.innerHTML = '<button class="lt-leave" data-a="aus" title="Laptop verlassen (Esc)">' + ltSvg(LT_IC.x, 16) + 'Verlassen <small>Esc</small></button><div class="lt-dev lt-' + D.hw + '"><div class="lt-lid"><div class="lt-cam"></div>' + s + '<div class="lt-brand">' + (D.hw === "silber" ? "WAYNE" : "NIGHTFALL") + '</div></div><div class="lt-base"></div></div>';
  ltFit(); const pwf = el.querySelector(".lt-pw"); if (pwf) setTimeout(() => pwf.focus(), 0);
  if (LT.app === "karten") ltMapInit();
}
// ---- Karten-App: Gotham aus den Kartendaten ----
function ltMapInit() {
  const cv = LT.el.querySelector(".lt-map"); if (!cv) return; const r = cv.getBoundingClientRect(), k = cv.offsetWidth ? 1 : 1; cv.width = cv.offsetWidth * k || 900; cv.height = cv.offsetHeight * k || 500;
  if (!LT.map) { const A = typeof GOTHAM !== "undefined" ? GOTHAM.ansicht : { x0: -4600, z0: -2100, x1: 200, z1: 2100 }; LT.map = { cx: (A.x0 + A.x1) / 2, cz: (A.z0 + A.z1) / 2, s: Math.min(cv.width / (A.x1 - A.x0), cv.height / (A.z1 - A.z0)) * 0.95 }; }
  let drag = null;
  cv.onpointerdown = e => { drag = [e.clientX, e.clientY, LT.map.cx, LT.map.cz]; cv.setPointerCapture(e.pointerId); cv.style.cursor = "grabbing"; };
  cv.onpointermove = e => { if (!drag) return; const sc = cv.width / cv.getBoundingClientRect().width; LT.map.cx = drag[2] - (e.clientX - drag[0]) * sc / LT.map.s; LT.map.cz = drag[3] - (e.clientY - drag[1]) * sc / LT.map.s; ltMapDraw(); };
  cv.onpointerup = () => { drag = null; cv.style.cursor = "grab"; };
  cv.onwheel = e => { e.preventDefault(); e.stopPropagation(); LT.map.s *= e.deltaY < 0 ? 1.18 : 1 / 1.18; ltMapDraw(); };
  ltMapDraw(); ltMapResults();
}
function ltMapDraw() {
  const cv = LT.el && LT.el.querySelector(".lt-map"); if (!cv || typeof GOTHAM === "undefined") return; const c = cv.getContext("2d"), M = LT.map, W = cv.width, H = cv.height;
  M.s = Math.max(0.05, Math.min(4, M.s)); const X = x => (x - M.cx) * M.s + W / 2, Z = z => (z - M.cz) * M.s + H / 2;
  const poly = (pts, close = true) => { c.beginPath(); if (!Array.isArray(pts)) return; pts.forEach(([x, z], i) => i ? c.lineTo(X(x), Z(z)) : c.moveTo(X(x), Z(z))); if (close) c.closePath(); };
  c.fillStyle = "#1c3550"; c.fillRect(0, 0, W, H);
  c.fillStyle = "#e8e4da"; poly(GOTHAM.insel.umriss); c.fill();
  for (const I of GOTHAM.inseln || []) if (I.umriss) { poly(I.umriss); c.fill(); }
  c.save(); poly(GOTHAM.insel.umriss); c.clip();                          // Bezirke nur auf der Insel
  for (const b of GOTHAM.bezirke) { const w = b.wohlstand ?? 0.5; c.fillStyle = "hsla(" + (20 + w * 180) + ",35%," + (78 - w * 8) + "%,.55)"; poly(b.poly); c.fill(); }
  c.restore();
  c.lineCap = "round"; c.lineJoin = "round";
  for (const r of GOTHAM.hauptstrassen) { if (!Array.isArray(r.linie)) continue; c.strokeStyle = "#fff"; c.lineWidth = Math.max(1.5, (r.w || 10) * M.s); poly(r.linie, !!r.geschlossen); c.stroke(); }
  for (const r of GOTHAM.bruecken || []) if (r.linie) { c.strokeStyle = "#c9c3b4"; c.lineWidth = Math.max(1.5, (r.w || 12) * M.s); poly(r.linie, false); c.stroke(); }
  c.font = "600 12px Segoe UI, sans-serif"; c.textAlign = "center";
  for (const b of GOTHAM.bezirke) { const n = b.poly.length, cx = b.poly.reduce((a, p) => a + p[0], 0) / n, cz = b.poly.reduce((a, p) => a + p[1], 0) / n; c.fillStyle = "rgba(40,40,50,.6)"; c.fillText(b.name.split(" (")[0], X(cx), Z(cz)); }
  const orte = ltOrteAlle(); for (const o of orte) { const big = o.typ === "wahrzeichen" || o.h > 150; if (M.s < 0.35 && !big) continue; c.fillStyle = o === M.hl ? "#ff3b30" : "#5a6a80"; c.beginPath(); c.arc(X(o.x), Z(o.z), o === M.hl ? 7 : big ? 4 : 2.5, 0, Math.PI * 2); c.fill();
    if (M.s > 0.6 || big || o === M.hl) { c.fillStyle = "#222"; c.fillText(o.name.split(" (")[0], X(o.x), Z(o.z) - 8); } }
  for (const im of LT_IMMO) if (LTI.own[im.id] && im.map) { const x = X(im.map[0]), z = Z(im.map[1]); c.fillStyle = "#8a5bd6"; c.beginPath(); c.moveTo(x, z - 16); c.lineTo(x + 8, z - 4); c.lineTo(x - 8, z - 4); c.closePath(); c.fill(); c.fillRect(x - 6, z - 5, 12, 9); c.fillStyle = "#4b2a8a"; c.font = "700 11px Segoe UI"; c.fillText(im.name, x, z + 18); c.font = "600 12px Segoe UI, sans-serif"; }
  const mm = [10, 20, 50, 100, 200, 500, 1000, 2000].find(q => q * M.s >= 60) || 2000, bw = mm * M.s; c.fillStyle = "rgba(255,255,255,.85)"; c.fillRect(10, H - 30, bw + 64, 22); c.fillStyle = "#333"; c.fillRect(18, H - 21, bw, 3); c.textAlign = "left"; c.fillText(mm + " m", bw + 24, H - 14);   // Massstab
}
function ltMapResults() { const box = LT.el && LT.el.querySelector(".lt-mapres"); if (!box) return; const q = (LT.mapQ || "").trim().toLowerCase(), orte = ltOrteAlle();
  box.innerHTML = q.length < 2 ? "" : orte.map((o, i) => [o, i]).filter(([o]) => o.name.toLowerCase().includes(q)).slice(0, 12).map(([o, i]) => '<button data-a="mapgo" data-v="' + i + '">' + ltEsc(o.name) + "</button>").join(""); }
