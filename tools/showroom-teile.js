// Batverse - ermittelt, welche Dateien jedes Fahrzeug, jeder Raum und jeder Ort braucht, und schreibt showroom/teile.js und werkstatt/teile.js. So laedt nur, was man gewaehlt hat (rund 0,5 statt 3 bzw. 7 MB).
//   node tools/showroom-teile.js        nach jedem neuen Fahrzeug, danach node tools/offline-liste.js
// Quellen: katalog/liste.js (alle Fassungen, Namen), werkstatt/liste.js (Reihenfolge der Dateien, Baufunktion und Farbe je Fahrzeug, Pakete), werkstatt/orte.js und geraete.js (Orte), werkstatt/index.html (Kern).
// Eine Datei braucht eine andere, wenn sie einen ihrer Namen aus der obersten Ebene benutzt. Lieber eine zu viel als eine zu wenig.
"use strict";
const fs = require("fs"), path = require("path"), W = path.resolve(__dirname, "..") + path.sep, lies = f => fs.readFileSync(W + f, "utf8");
const KERN = JSON.parse("[" + lies("werkstatt/index.html").match(/await holen\(\[([^\]]+)\]\)/)[1] + "]"), wl = lies("werkstatt/liste.js").replace(/^const WK_FAHRZEUGE = \[[\s\S]*?^\];/m, ""), { WK_DATEIEN, WK_FLUG, WK_PAKETE } = new Function(wl.replace('"use strict";', "") + "; return { WK_DATEIEN, WK_FLUG, WK_PAKETE };")();
const D = ["js/gotham/geraete-bau.js", ...[...KERN, ...WK_DATEIEN].filter(f => /^js\/(fahrzeuge|kern)\/|flug-shim/.test(f) && f !== "js/kern/kontext.js"), "js/gelaende/felsen.js", "js/gelaende/wald2.js", "showroom/raum-wald.js", "showroom/raum-wald-leicht.js"], IMMER = ["js/kern/basis.js", "showroom/raeume.js"], OHNE = ["js/fahrzeuge/motorton.js"];   // OHNE: der Showroom hat keinen Ton (ENG_PROFILES steht leer in raeume.js)
// Fluggeraete stehen nicht mit Baufunktion in MODELLE
const EXTRA = { "The Bat": "buildTheBat()", "The Bat 2": "buildTheBat2()", "Cougar": "buildCougar(1.55)", "Cougar 2": "buildCougar2(1.55)", "Schulungshelikopter": "buildSchulHeli(1)", "Schulungshelikopter 2": "buildSchulheli2(1)", "Polizei-Helikopter": "buildPolizeiHeli()", "Polizei-Helikopter 2": "buildPolizeiHeli2()",
  "Kampfhubschrauber": "buildKampfheli(1.4)", "Kampfhubschrauber 2": "buildKampfheli2(1.4)", "Privathelikopter": "buildPrivatheli(1)", "Kampfjet": "buildJet()", "Kampfjet 2": "buildJet2()" };
const rein = s => s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1").replace(/"(?:[^"\\\n]|\\.)*"/g, '""').replace(/'(?:[^'\\\n]|\\.)*'/g, "''");
// Namen der obersten Ebene: function / class am Zeilenanfang, const / let mit allen Namen der Liste
function namen(s) { const N = new Set(); for (const m of s.matchAll(/^(?:async )?(?:function|const|let|class|var)\b[^\n]*/gm)) { const z = m[0], f = z.match(/^(?:async )?(?:function\s*\*?|class)\s*([\w$]+)/); if (f) { N.add(f[1]); continue; } const r = s.slice(m.index + z.search(/\s/)); let d = 0, neu = true; for (let k = 0; k < r.length; k++) { const c = r[k];
    if ("([{".includes(c)) { if (neu && c === "{") { const e = r.indexOf("}", k); for (const q of r.slice(k + 1, e).split(",")) { const n = q.split(":").pop().split("=")[0].trim(); if (/^[\w$]+$/.test(n)) N.add(n); } neu = false; } d++; } else if (")]}".includes(c)) d--; else if (d === 0 && c === ";") break; else if (d === 0 && c === ",") neu = true; else if (neu && /[A-Za-z_$]/.test(c)) { const n = r.slice(k).match(/^[\w$]+/)[0]; N.add(n); neu = false; k += n.length - 1; } } } return N; }
const T = [...IMMER, ...D.filter(f => !IMMER.includes(f))].map(f => { const s = rein(lies(f)); return { f, s, N: namen(s) }; }), wo = new Map(); for (const t of T) for (const n of t.N) if (!wo.has(n)) wo.set(n, t);
for (const t of T) { t.B = new Set(); for (const m of t.s.matchAll(/[A-Za-z_$][\w$]*/g)) { const q = wo.get(m[0]); if (!q || q === t || OHNE.includes(q.f) || t.N.has(m[0]) || (t.s[m.index - 1] === "." && t.s.slice(m.index - 3, m.index) !== "...")) continue; t.B.add(q); } }
const huelle = L => { const S = new Set(L), Q = [...L]; while (Q.length) for (const q of Q.pop().B) if (!S.has(q)) { S.add(q); Q.push(q); } return T.filter(t => S.has(t) && !IMMER.includes(t.f)); };
// Fahrzeuge: Name (SPEC.name) -> Aufruf und SPEC
const SPEC = new Map(); for (const t of T) for (const m of lies(t.f).matchAll(/\b(SPEC_\w+)\s*=\s*\{[^{}]*?\bname:\s*(?:(SPEC_\w+)\.name \+ )?("(?:[^"\\]|\\.)*")/g)) SPEC.set(m[1], (m[2] ? SPEC.get(m[2]) : "") + JSON.parse(m[3]));
const BAU = new Map(Object.entries(EXTRA).map(([n, a]) => [n, [a, null]])); for (const m of lies("werkstatt/liste.js").matchAll(/spec: (SPEC_\w+), bau: \(\) => (\w+\([^\n]*?\)) \}/g)) if (SPEC.has(m[1])) BAU.set(SPEC.get(m[1]), [m[2], m[1]]);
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

// ---------- Werkstatt: jedes Objekt einzeln, dazu Pakete (figur, person) ----------
// Gleiche Suche ueber alle Dateien der Werkstatt; was im Kern steht, ist schon da. Ein Name zaehlt nur, wenn die Datei ihn nicht selbst irgendwo als eigenen anlegt (Parameter und oertliche Werte heissen oft gleich),
// und nicht, wenn sie nur nachfragt, ob es ihn gibt (typeof X === ...): solche Teile gehen auch ohne.
{ const A = [...KERN, ...WK_DATEIEN].map(f => { const s = rein(lies(f)); return { f, s, N: namen(s), kern: KERN.includes(f), L: s.length }; }), von = new Map(), KEIN = /^(?:.|const|let|var|function|class|new|return|if|else|for|of|in|async|await|true|false|null|this)$/; for (const t of A) for (const n of t.N) if (!KEIN.test(n) && !von.has(n)) von.set(n, t);
  // Klammern von for, if und while sind keine Parameter: bei for zaehlt nur der Teil vor of / in / ;, sonst nichts (sonst galt SPEC_PIRANHA_K in "for (const [a, b] of [[..., SPEC_PIRANHA_K]]) {" als eigener Name und militaer.js fehlte)
  const klammer = (s, m) => { const v = /\b(for|if|while|switch)\s*$/.exec(s.slice(Math.max(0, m.index - 9), m.index)); return !v ? m[1] : v[1] === "for" ? m[1].split(/\bof\b|\bin\b|;/)[0] : ""; };
  const eigen = t => { const E = new Set(); for (const m of t.s.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)|[,{[]\s*([A-Za-z_$][\w$]*)\s*=(?![=>])|\bfunction\*?\s+([A-Za-z_$][\w$]*)|([A-Za-z_$][\w$]*)\s*=>/g)) E.add(m[1] || m[2] || m[3] || m[4]); for (const m of t.s.matchAll(/(?:\(|\bfunction\*?\s*[\w$]*\s*\()([^()]*)\)\s*(?:=>|\{)/g)) for (const q of klammer(t.s, m).split(/[,{}\[\]=:]/)) { const n = q.trim().replace(/^\.\.\./, ""); if (/^[A-Za-z_$][\w$]*$/.test(n)) E.add(n); } return E; };
  for (const t of A) { const E = eigen(t), frage = new Set([...t.s.matchAll(/typeof\s+([A-Za-z_$][\w$]*)/g)].map(m => m[1])); t.B = new Set(); for (const m of t.s.matchAll(/[A-Za-z_$][\w$]*/g)) { const n = m[0], q = von.get(n); if (!q || q === t || q.kern || t.N.has(n) || E.has(n) || frage.has(n) || (t.s[m.index - 1] === "." && t.s.slice(m.index - 3, m.index) !== "...") || /^\s*:(?!:)/.test(t.s.slice(m.index + n.length, m.index + n.length + 3)) && /[{,]\s*$/.test(t.s.slice(Math.max(0, m.index - 3), m.index))) continue; t.B.add(q); } }
  // Was die Suche nicht sieht: Bedienelemente aus person.js, Felsen fuer die alte Serpentine (laeuft aus einem Text) und den Waldboden
  const BRAUCHT = { "js/ui/inventar.js": "werkstatt/person.js", "js/ui/konto.js": "werkstatt/person.js", "js/ui/handy.js": "werkstatt/person.js", "js/ui/laptop.js": "werkstatt/person.js", "js/strassen/serpentine2.js": "js/gelaende/felsen.js", "js/gelaende/wald2.js": "js/gelaende/felsen.js" };
  for (const [a, b] of Object.entries(BRAUCHT)) { const x = A.find(t => t.f === a), y = A.find(t => t.f === b); if (x && y) x.B.add(y); }
  // Teile, die sich ein gemeinsames Objekt aufbauen (FIG2): wer eines davon braucht, braucht alle
  { const F2 = A.filter(t => /^js\/spieler\/figur2/.test(t.f)); for (const t of F2) for (const q of F2) if (q !== t) t.B.add(q); }
  const FZG = f => /^js\/(fahrzeuge|kern)\/|geraete-bau/.test(f), alles = (L, nur = () => true) => { const S = new Set(L), Q = [...L]; while (Q.length) { const p = Q.pop(); for (const q of p.B) if (!S.has(q) && nur(q.f, p.f)) { S.add(q); Q.push(q); } } return A.filter(t => S.has(t) && !t.kern); }, datei = f => { const t = A.find(q => q.f === f); if (!t) throw new Error("werkstatt/liste.js: " + f + " fehlt in WK_DATEIEN"); return t; }, spec = new Map(); for (const [k, v] of SPEC) spec.set(v, k);
  for (const t of A) for (const m of lies(t.f).matchAll(/\b(SPEC_\w+)\s*=\s*\{[^{}]*?\bname:\s*(?:(SPEC_\w+)\.name \+ )?("(?:[^"\\]|\\.)*")/g)) if (!SPEC.has(m[1])) SPEC.set(m[1], (m[2] ? SPEC.get(m[2]) : "") + JSON.parse(m[3]));
  const O = [], da = new Set(), paket = Object.fromEntries(Object.entries(WK_PAKETE).map(([n, L]) => [n, alles(L.map(datei))]));
  // Fahrzeuge aus dem Katalog: Name wie dort, mit der Nummer der Fassung; so stehen alle Fassungen in der Liste untereinander
  for (const e of K) e.werk.forEach((w, i) => { const name = e.titel ? e.name + " – " + e.titel[i] : i ? e.name.replace(/( \([^)]*\))?$/, k => " " + (i + 1) + k) : e.name; if (WK_FLUG[w]) { O.push([name, "flug", alles([datei(WK_FLUG[w][1])], FZG), JSON.stringify(WK_FLUG[w][0])]); return; } const b = BAU.get(w); if (!b) return; da.add(w); const f = b[0].match(/^\w+/)[0], s = b[1], t = von.get(f); if (!t) return; O.push([name, "auto", alles([t, ...(s ? [von.get(s)] : [])], FZG), "() => " + b[0], s && "() => " + s]); });
  for (const m of lies("werkstatt/liste.js").matchAll(/spec: (SPEC_\w+), bau: \(\) => (\w+\([^\n]*?\)) \}/g)) { const n = SPEC.get(m[1]); if (n && !da.has(n)) { const t = von.get(m[2].match(/^\w+/)[0]); if (t) O.push([n, "auto", alles([t, von.get(m[1])], FZG), "() => " + m[2], "() => " + m[1]]); } }   // noch nicht im Katalog
  const { WK_ORTE } = new Function("location", (lies("werkstatt/orte.js") + "\n" + lies("werkstatt/geraete.js")).replace(/"use strict";/g, "") + "; return { WK_ORTE };")({ hash: "" });
  for (const [n, e] of Object.entries(WK_ORTE)) { const H = new Set(alles(e.w.map(datei), e.autos ? (f, von) => FZG(f) || !/^js\/fahrzeuge\//.test(von) : undefined));   // autos: true = Ort mit Fahrzeugen darin; die brauchen wie einzeln nur Fahrzeug- und Kerndateien
    if (e.geraet) for (const t of paket.person) H.add(t); O.push([n, e.geraet ? "geraet" : "ort", A.filter(t => H.has(t))]); }
  const br = new Set([...O.flatMap(o => o[2]), ...Object.values(paket).flat()]), F = A.filter(t => br.has(t)), nrW = new Map(F.map((t, i) => [t, i])), ix = H => "[" + H.map(t => nrW.get(t)).join(",") + "]", kb = H => Math.round(H.reduce((x, t) => x + t.L, 0) / 1024); O.sort((a, b) => a[0].localeCompare(b[0], "de", { numeric: true, sensitivity: "base" }));
  fs.writeFileSync(W + "werkstatt/teile.js", `// Werkstatt: alle Objekte von A bis Z und welche Dateien jedes braucht (Nummern in dateien): [Name, Art, Dateien, Bauplan, Werte]. Orte und Geraete haben ihren Bauplan in orte.js bzw. geraete.js.
// Erzeugt von tools/showroom-teile.js, nicht von Hand aendern
"use strict";
const WKT = { dateien: ${JSON.stringify(F.map(t => t.f))},
  paket: { ${Object.entries(paket).map(([n, H]) => n + ": " + ix(H)).join(", ")} },
  objekte: [
${O.map(([n, a, H, b, s]) => `    [${JSON.stringify(n)}, "${a}", ${ix(H)}${b ? ", " + b : ""}${s ? ", " + s : ""}]`).join(",\n")}
  ] };
`);
  console.log("Werkstatt: " + O.length + " Objekte, Kern " + kb(A.filter(t => t.kern)) + " KB, Pakete " + Object.entries(paket).map(([n, H]) => n + " " + kb(H) + " KB (" + H.length + ")").join(", ") + ", groesste: " + O.map(o => [kb(o[2]), o[0], o[2].length]).sort((a, b) => b[0] - a[0]).slice(0, 12).map(x => x[1] + " " + x[0] + " KB/" + x[2]).join(", ")); }
