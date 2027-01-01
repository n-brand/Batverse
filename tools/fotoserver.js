// Batverse - lokaler Server zum Fotografieren im Showroom (Nicolas 2026-12-27: Fahrzeugkatalog mit Fotos). Nur zum Fotografieren auf dem eigenen Rechner:
//   node tools/fotoserver.js      -> http://localhost:4205/showroom/ oeffnen, in der Konsole: SHOW.fotografieren(["aventador-v3"])
//   node tools/fotoserver.js 4186 -> anderer Port. Zum Testen besser als python -m http.server: der Browser fragt jedes Mal nach und zeigt nie eine alte liste.js oder teile.js (Nicolas 2026-12-31: "warum ist der mansory nicht im showroom")
// Liefert die Dateien des Projekts aus und nimmt Bilder und Masse entgegen: POST /foto?name=<id>-<nr>.webp -> katalog/bilder/, POST /masse -> katalog/daten.js.
// POST /netz?aus=60 stellt den Server so viele Sekunden tot: so laesst sich der Offline-Betrieb der App pruefen (Seite mit ?sw oeffnen, siehe app.js).
// Haengt nur an 127.0.0.1, schreibt nur diese zwei Orte, Namen sind auf a-z, 0-9 und - begrenzt.
"use strict";
const http = require("http"), fs = require("fs"), path = require("path");
const WURZEL = path.resolve(__dirname, ".."), BILDER = path.join(WURZEL, "katalog", "bilder"), DATEN = path.join(WURZEL, "katalog", "daten.js"), PORT = +process.argv[2] || +process.env.PORT || 4205;
// Windows sperrt eine eben geschriebene Datei manchmal kurz (Virenscanner, Suche): dann warten und nochmal, nicht aufgeben und vor allem nicht mit leeren Daten weiterschreiben
const nochmal = async f => { for (let v = 0; ; v++) try { return f(); } catch (e) { if (v > 11 || !/^(UNKNOWN|EBUSY|EPERM|EACCES)$/.test(e.code || "")) throw e; await new Promise(r => setTimeout(r, 150)); } };
const ART = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".md": "text/plain; charset=utf-8", ".mp3": "audio/mpeg", ".glb": "model/gltf-binary" };
// Kennung einer Fassung: Pruefsumme ihrer Fotos, steht als stand in katalog/daten.js und haengt an der Bildadresse. Nur mit dem Datum zeigte der Browser nach dem zweiten Foto am selben Tag das alte (Nicolas 2026-12-31: "ich meine das titelbild")
const kennung = (k, fotos) => { const h = require("crypto").createHash("sha1"); for (let n = 1; n <= fotos; n++) for (const e of ["", "k"]) { const f = path.join(BILDER, k + "-" + n + e + ".webp"); if (fs.existsSync(f)) h.update(fs.readFileSync(f)); } return h.digest("hex").slice(0, 8); };
const datenLesen = () => fs.existsSync(DATEN) ? JSON.parse(fs.readFileSync(DATEN, "utf8").replace(/^[\s\S]*?= /, "").replace(/;\s*$/, "")) : {};
const datenSchreiben = alt => fs.writeFileSync(DATEN, "// Fahrzeugkatalog: am Modell gemessene Masse und Anzahl Fotos, geschrieben vom Showroom (tools/fotoserver.js), nicht von Hand aendern\nconst KATALOG_DATEN = {\n" + Object.keys(alt).sort().map(k => "  " + JSON.stringify(k) + ": " + JSON.stringify(alt[k])).join(",\n") + "\n};\n");
// node tools/fotoserver.js --stand rechnet nur die Kennungen neu und hoert auf
if (process.argv.includes("--stand")) { const alt = datenLesen(); let n = 0; for (const [k, v] of Object.entries(alt)) { const s = kennung(k, v.fotos); if (v.stand !== s) { v.stand = s; n++; } } datenSchreiben(alt); console.log(n + " Kennungen neu"); process.exit(0); }
const lesen = (q, max) => new Promise((ok, nein) => { const T = []; let n = 0; q.on("data", d => { n += d.length; if (n > max) { nein(new Error("zu gross")); q.destroy(); } else T.push(d); }); q.on("end", () => ok(Buffer.concat(T))); q.on("error", nein); });
let tot = 0;
http.createServer(async (q, a) => {
  if (Date.now() < tot) return q.socket.destroy();
  const u = new URL(q.url, "http://localhost"), ende = (code, text) => { a.writeHead(code, { "Content-Type": "text/plain; charset=utf-8" }); a.end(text); };
  try {
    if (q.method === "POST") {
      const h = q.headers.origin; if (h && !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(h)) return ende(403, "nur vom eigenen Rechner");
      if (u.pathname === "/foto") { const n = u.searchParams.get("name") || ""; if (!/^[a-z0-9-]{1,60}\.(webp|jpg)$/.test(n)) return ende(400, "Name"); const d = await lesen(q, 4e6); fs.mkdirSync(BILDER, { recursive: true }); await nochmal(() => fs.writeFileSync(path.join(BILDER, n), d)); return ende(200, String(d.length)); }
      if (u.pathname === "/masse") { const neu = JSON.parse((await lesen(q, 1e6)).toString("utf8")), alt = await nochmal(datenLesen);
        for (const [k, v] of Object.entries(neu)) if (/^[a-z0-9-]{1,60}$/.test(k)) alt[k] = { ...v, stand: await nochmal(() => kennung(k, v.fotos)) };
        await nochmal(() => datenSchreiben(alt)); return ende(200, String(Object.keys(alt).length)); }
      if (u.pathname === "/netz") { tot = Date.now() + Math.min(300, +u.searchParams.get("aus") || 0) * 1000; return ende(200, "aus"); }
      return ende(404, "unbekannt");
    }
    let f = path.normalize(path.join(WURZEL, decodeURIComponent(u.pathname))); if (f !== WURZEL && !f.startsWith(WURZEL + path.sep)) return ende(403, "verboten");
    if (/[\\/]\.git([\\/]|$)/.test(f)) return ende(403, "verboten");
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) { if (!u.pathname.endsWith("/")) { a.writeHead(301, { Location: u.pathname + "/" + u.search }); return a.end(); } f = path.join(f, "index.html"); }
    if (!fs.existsSync(f)) return ende(404, "fehlt");
    a.writeHead(200, { "Content-Type": ART[path.extname(f).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-cache" }); fs.createReadStream(f).on("error", () => a.destroy()).pipe(a);
  } catch (e) { ende(500, String(e.message || e)); }
}).listen(PORT, "127.0.0.1", () => console.log("Fotoserver: http://localhost:" + PORT + "/werkstatt/"));
