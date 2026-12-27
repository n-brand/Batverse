// Batverse - ermittelt fuer den Showroom, welche Dateien jedes Fahrzeug und jeder Raum braucht, und schreibt showroom/teile.js. So laedt das Handy nur das gewaehlte Modell (rund 0,5 statt 3 MB).
//   node tools/showroom-teile.js        nach jedem neuen Fahrzeug, danach node tools/offline-liste.js
// Quellen: katalog/liste.js (alle Fassungen), die Modell-Liste der Werkstatt (werkstatt/werkstatt.js, MODELLE: Baufunktion und Farbe) und die Ladeliste in werkstatt/index.html (Reihenfolge).
// Eine Datei braucht eine andere, wenn sie einen ihrer Namen aus der obersten Ebene benutzt. Lieber eine zu viel als eine zu wenig.
"use strict";
const fs = require("fs"), path = require("path"), W = path.resolve(__dirname, "..") + path.sep, lies = f => fs.readFileSync(W + f, "utf8");
const html = lies("werkstatt/index.html"), alle = JSON.parse("[" + html.match(/for \(const f of \[([^\]]+)\]/)[1] + "]").map(f => f.startsWith("../") ? f.slice(3) : "werkstatt/" + f);
const D = ["js/gotham/geraete-bau.js", ...alle.slice(0, alle.indexOf("werkstatt/werkstatt.js")).filter(f => /^js\/(fahrzeuge|kern)\/|flug-shim/.test(f)), ...["js/fahrzeuge/yacht.js", "js/fahrzeuge/boote2.js"].filter(f => fs.existsSync(W + f)), "js/gelaende/felsen.js", "js/gelaende/wald2.js", "showroom/raum-wald.js", "showroom/raum-wald-leicht.js"], IMMER = ["js/kern/basis.js", "showroom/raeume.js"], OHNE = ["js/fahrzeuge/motorton.js"];   // OHNE: der Showroom hat keinen Ton (ENG_PROFILES steht leer in raeume.js)
// Fluggeraete und Boote stehen nicht mit Baufunktion in MODELLE
const EXTRA = { "The Bat": "buildTheBat()", "The Bat 2": "buildTheBat2()", "Cougar": "buildCougar(1.55)", "Cougar 2": "buildCougar2(1.55)", "Schulungshelikopter": "buildSchulHeli(1)", "Schulungshelikopter 2": "buildSchulheli2(1)", "Polizei-Helikopter": "buildPolizeiHeli()", "Polizei-Helikopter 2": "buildPolizeiHeli2()",
  "Kampfhubschrauber": "buildKampfheli(1.4)", "Kampfhubschrauber 2": "buildKampfheli2(1.4)", "Privathelikopter": "buildPrivatheli(1)", "Kampfjet": "buildJet()", "Kampfjet 2": "buildJet2()", "Boot": "bauBoot()", "Schnellboot": "bauSchnellboot()", "U-Boot": "bauUBoot()", "Boot 2": "buildBoot2()", "Schnellboot 2": "buildSchnellboot2()", "U-Boot 2": "buildUBoot2()", "Wayne Yacht": "buildYacht()" };
const rein = s => s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1").replace(/"(?:[^"\\\n]|\\.)*"/g, '""').replace(/'(?:[^'\\\n]|\\.)*'/g, "''");
// Namen der obersten Ebene: function / class am Zeilenanfang, const / let mit allen Namen der Liste
function namen(s) { const N = new Set(); for (const m of s.matchAll(/^(?:async )?(?:function|const|let|class|var)\b[^\n]*/gm)) { const z = m[0], f = z.match(/^(?:async )?(?:function\s*\*?|class)\s*([\w$]+)/); if (f) { N.add(f[1]); continue; } const r = s.slice(m.index + z.search(/\s/)); let d = 0, neu = true; for (let k = 0; k < r.length; k++) { const c = r[k];
    if ("([{".includes(c)) { if (neu && c === "{") { const e = r.indexOf("}", k); for (const q of r.slice(k + 1, e).split(",")) { const n = q.split(":").pop().split("=")[0].trim(); if (/^[\w$]+$/.test(n)) N.add(n); } neu = false; } d++; } else if (")]}".includes(c)) d--; else if (d === 0 && c === ";") break; else if (d === 0 && c === ",") neu = true; else if (neu && /[A-Za-z_$]/.test(c)) { const n = r.slice(k).match(/^[\w$]+/)[0]; N.add(n); neu = false; k += n.length - 1; } } } return N; }
const T = [...IMMER, ...D.filter(f => !IMMER.includes(f))].map(f => { const s = rein(lies(f)); return { f, s, N: namen(s) }; }), wo = new Map(); for (const t of T) for (const n of t.N) if (!wo.has(n)) wo.set(n, t);
for (const t of T) { t.B = new Set(); for (const m of t.s.matchAll(/[A-Za-z_$][\w$]*/g)) { const q = wo.get(m[0]); if (!q || q === t || OHNE.includes(q.f) || t.N.has(m[0]) || (t.s[m.index - 1] === "." && t.s.slice(m.index - 3, m.index) !== "...")) continue; t.B.add(q); } }
const huelle = L => { const S = new Set(L), Q = [...L]; while (Q.length) for (const q of Q.pop().B) if (!S.has(q)) { S.add(q); Q.push(q); } return T.filter(t => S.has(t) && !IMMER.includes(t.f)); };
// Fahrzeuge: Name (SPEC.name) -> Aufruf und SPEC
const SPEC = new Map(); for (const t of T) for (const m of lies(t.f).matchAll(/\b(SPEC_\w+)\s*=\s*\{[^{}]*?\bname:\s*(?:(SPEC_\w+)\.name \+ )?("(?:[^"\\]|\\.)*")/g)) SPEC.set(m[1], (m[2] ? SPEC.get(m[2]) : "") + JSON.parse(m[3]));
const BAU = new Map(Object.entries(EXTRA).map(([n, a]) => [n, [a, null]])); for (const m of lies("werkstatt/werkstatt.js").matchAll(/spec: (SPEC_\w+), bau: \(\) => (\w+\([^\n]*?\)) \}/g)) if (SPEC.has(m[1])) BAU.set(SPEC.get(m[1]), [m[2], m[1]]);
const K = new Function(lies("katalog/liste.js").replace('"use strict";', "") + "; return KATALOG;")(), nr = new Map(), Z = [], fehlt = []; let gross = 0;
for (const e of K) for (const w of e.werk) { const b = BAU.get(w); if (!b) { fehlt.push(w); continue; } const [, f, a] = b[0].match(/^(\w+)\((.*)\)$/), t = wo.get(f), s = b[1] && wo.get(b[1]); if (!t) { fehlt.push(w + " (" + f + ")"); continue; } const H = huelle([t, ...(s ? [s] : [])]); for (const h of H) if (!nr.has(h.f)) nr.set(h.f, 0); gross = Math.max(gross, H.reduce((x, h) => x + h.s.length, 0)); Z.push([w, H, f, a, b[1]]); }
const raum = f => { const H = huelle([T.find(t => t.f === f)]); for (const h of H) nr.set(h.f, 0); return H; }, wald = raum("showroom/raum-wald.js"), leicht = raum("showroom/raum-wald-leicht.js"); T.filter(t => nr.has(t.f)).forEach((t, i) => nr.set(t.f, i)); const idx = H => "[" + H.map(h => nr.get(h.f)).join(", ") + "]";
if (fehlt.length) { console.error("Ohne Baufunktion: " + fehlt.join(", ")); process.exitCode = 1; }
fs.writeFileSync(W + "showroom/teile.js", `// Showroom: welche Dateien ein Fahrzeug bzw. ein Raum braucht (d = Nummern in dateien, in dieser Reihenfolge laden), f = Baufunktion, a = ihre Werte, s = SPEC. Erzeugt von tools/showroom-teile.js, nicht von Hand aendern
"use strict";
const TEILE = { immer: ${JSON.stringify(IMMER)}, dateien: ${JSON.stringify(T.filter(t => nr.has(t.f)).map(t => t.f), null, 1).replace(/\n\s*/g, " ")},
  raum: { wald: ${idx(wald)}, waldLeicht: ${idx(leicht)} },
  fahrzeug: {
${Z.map(([w, H, f, a, s]) => `    ${JSON.stringify(w)}: { d: ${idx(H)}, f: () => ${f}, a: [${a}]${s ? `, s: () => ${s}` : ""} }`).join(",\n")}
  } };
`);
console.log(Z.length + " Fassungen, " + nr.size + " Dateien, groesstes Fahrzeug " + Math.round(gross / 1024) + " KB (ohne Kommentare)");
