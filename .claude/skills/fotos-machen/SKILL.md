---
name: fotos-machen
description: Use when ein Fahrzeug, Ort, Tier oder Gerät aus Werkstatt, Showroom oder Katalog angesehen, geprüft, mit einem Foto verglichen oder Nicolas gezeigt werden soll, bei "mach ein Bild", "zeig mal", "schau nochmal beim ...", "das ist nicht rund", vor jedem "fertig" an einem 3D-Modell und für neue Katalogbilder.
---

# Fotos machen

Ein Aufruf rechnet mehrere Ansichten auf **eine** Tafel, ein Screenshot zeigt sie. Nie einzeln knipsen, nie nach dem Code urteilen: erst ansehen, dann "fertig" sagen.

## Prüfen und zeigen (Werkstatt)

1. Testserver starten: `batverse-w1` (Port 4201). Auf 4186 schaut Nicolas selbst, dort nichts umblättern.
2. Seite öffnen, Name wie in der Liste (mit Nummer der Fassung). Nach jeder Codeänderung neu öffnen:
   `window.location.assign("http://localhost:4201/werkstatt/?" + Date.now() + "#BMW%20M4")`
3. In **einem** Eval warten, Werkzeug laden, Tafel rechnen, danach Screenshot:

```js
(async () => { const t = performance.now(); while (performance.now() - t < 20000 && !(typeof AKT !== "undefined" && AKT)) await new Promise(r => setTimeout(r, 200));
  await import("/.claude/skills/fotos-machen/foto.js?" + Date.now()); return await FOTO.auto("BMW M4", "raeder"); })()
```

| Satz für `FOTO.auto(name, satz)` | darauf achten |
|---|---|
| `rund` (Vorgabe) | Linie, Proportionen, beide Seiten gleich |
| `raeder` | Radlauf ein Kreis um die Radmitte, Unterkanten gerade, nichts steht vor |
| `front`, `heck` | Fugen gleich breit, hinter Gittern schwarz, Linien enden wie auf dem Foto |
| `tueren` | Stirnflächen geschlossen, keine schwebenden Streifen, Türen innen gleich |
| `kofferraum`, `waffe` | Deckel und Arme stossen nirgends an, Lampen auf beiden Seiten |
| `innen` | kein Blick in den Motorraum, Uhr und Schrift lesbar, Spiegelschrift links |
| `fahrer`, `licht` | Hände am Lenkrad, Kopf unter dem Dach; an und aus |

`licht` und `tueren` in der Rückgabe sagen nur, ob das Fahrzeug sie hat.

Eigene Blicke: `FOTO.tafel(name, [[x, y, z, zielx, ziely, zielz, winkel, { tueren: 1, licht: 0, extra: { schirm: 1 } }], ...])`. Vorne ist z negativ, rechts x positiv. Orte und Tiere: `FOTO.ort("Biberteich")`. Vorlage daneben: `FOTO.neben("/karten/planung/x/01.jpg", name, blick)`. Alles Weitere steht oben in `foto.js`.

**Durchblicke suchen:** `await FOTO.loecher(name, [[x, y, z, zielx, ziely, zielz, winkel, zustand], ...])` färbt den Hintergrund pink und zählt, wo es durchscheint (0 = dicht). Aus Augenhöhe nach unten und schräg in den Fussraum schauen, ohne Scheibe im Bild.

`FOTO.pink(name, blicke)` zeigt dieselben Blicke als Tafel, dann sieht man, wo es pink durchscheint.

**Masse aus einem Foto:** `FOTO.ueber("/karten/planung/x/04.webp", { x: 0, y: 1.23, f: -0.36, nick: 0.194, F: 830 }, { alpha: 0.55, k: 0.9, linien })` legt die Vorlage durchscheinend über das Modell. Kamera verschieben, bis bekannte Kanten (Dachrahmen, Fensterkante, Säule, Spiegel) sitzen; dann lassen sich Bildpunkte zurückrechnen. Mit `neben: true` stehen Foto und Modell nebeneinander.

**Unklares Teil im Bild?** Strahl durch den Bildpunkt schicken (`THREE.Raycaster`), Material und Lage geben die Stelle im Code.

## Katalogbilder

Nur wenn Nicolas es sagt (2026-12-31: "bilder nur neu wenn ich es sage"), auch bei einem ganz neuen Fahrzeug: das kommt ohne Fotos in den Katalog (`SHOW.messen(["id-v1"])`, Platzhalter "Coming soon"). Nach Änderungen an einem Modell bleiben die Bilder stehen: Änderung in `BILDER-OFFEN.md` eintragen (im selben Commit), nach neuen Bildern die Zeile dort streichen. So geht es: Server `batverse-foto` starten, `http://localhost:4205/showroom/` öffnen, `SHOW.fotografieren(["bmw-m4-v1"])` (id aus `katalog/liste.js` + `-v` + Fassung). Bilder und Masse landen in `katalog/`; danach `node tools/offline-liste.js`. Welche Ansichten: `posen` in `katalog/liste.js`; eine Stelle nah zeigen (Motor, Dach): `pose: { motor: { az: 205, hoch: 22, punkt: [0, 0.75, 1.95], weg: 3.2, fov: 34 } }`.

**Dreiecke neu zählen** (gehört dazu, sobald sich an einem Fahrzeug etwas geändert hat, auch ohne neue Bilder): `SHOW.fotografieren(["bmw-m4-v1"], k => {}, true)` misst nur Masse und Dreiecke, für alle: `KATALOG.flatMap(e => e.werk.map((w, i) => e.id + "-v" + (i + 1)))` (rund zwei Minuten, ohne await starten und Ergebnis abfragen). Gezählt wird im Ruhezustand: Klappen zu, Werfer unten. Fällt eine Zahl aus dem Rahmen (heute sind 280 000 bis 330 000 bei den feinsten Autos üblich), in der Werkstatt nach Gruppen aufteilen (Karosserie, Türen, Innenraum, Räder), bevor man etwas behauptet.

## Zeigen

Datei des Screenshots schicken (Pfad steht in seiner Ausgabe hinter `source:`), dazu ein Satz, was man sieht. Vorlagenbilder nie ins Repo (öffentlich), nur lokal über `.git/info/exclude`.

## Wenn etwas klemmt

| Meldung | Ursache |
|---|---|
| `AKT is not defined`, leere Listen | Seite lädt noch oder ein Abruf ging unter: neu öffnen |
| `fehlt in der Werkstatt` | Name falsch, oder `node tools/showroom-teile.js` nach neuem Eintrag vergessen |
| `Von einem Ort aus ...` | Werkstatt lädt beim Wechsel neu: Seite selbst mit `#Name` öffnen |
| Altes Aussehen | Seite nicht neu geöffnet; Klassen und Konstanten bleiben sonst geladen |
| Eval bricht ab | Grenze 30 s: Ansichten aufteilen |
