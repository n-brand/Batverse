---
name: modell-bauen
description: Use when im Batverse (oder in der Werkstatt von random) ein Ort, Gebäude, Gelände, Gewässer, Wald, Tier, Gehege, Gerät oder eine Figur gebaut oder geändert werden soll, also alles ausser Fahrzeugen, bei "mach ein Modell von ...", "eine Höhle mit ...", "das Tier ist zu klein", "kommt aus dem Boden", "man kann hindurchlaufen".
---

# Modell bauen

Jedes Modell ist genau **ein** Eintrag in `WK_ORTE` (`werkstatt/orte.js`) und eine eigene Datei, die beim Laden nichts baut. Regeln in `CLAUDE.md`, Vertrag oben in `orte.js`, danach Skill `fotos-machen`.

## Eintrag

Der Name in der Liste ist der Schlüssel, `w` = Dateien mit dem Bauplan, `bau()` liefert die Gruppe und den Blick:

```js
"Leuchtturm": { w: ["js/gelaende/leuchtturm.js"], bau: () => { const T = LEUCHTTURM.bau(); werkKreis(0, 0, 3.2, 18);   // x, z, Halbmesser, Oberkante
  return { g: T.g, schritt: T.schritt, sicht: { ziel: [0, 8, 0], breite: 30, von: [0.6, 0.35, 1] }, fuss: { x: 0, y: 0.05, z: 12, yaw: 0 }, text: "18 m hoch." }; } },
```

| Feld | wirkt |
|---|---|
| `tier: true` / `figur: true` / nichts | Liste Tiere / Figuren / Modelle |
| `fahrt: true`, `start: { x, z, h }` | "Hier fahren" |
| `platte: false` / `loch: [x, z, r]` | eigener Boden / Loch in der Bodenplatte |

Danach `node tools/showroom-teile.js`: rechnet aus, welche Dateien nötig sind. Vorher die neue Datei in `WK_DATEIEN` (`werkstatt/liste.js`) eintragen, nach allem, was sie benutzt.

## Wiederverwenden statt neu bauen

| Für | Baustein |
|---|---|
| Felsen, Klippen, Höhlen, Wasserfall | `js/gelaende/fels2.js`, `klippe2.js` (`wand`, `hoehle`, `narbe`, `kiesweg`) |
| Bäume, Schnee, Palmen | `wald2.js` (`WALD2.schnee(k)`), `palme.js` |
| Tier auf vier Beinen | `js/tiere/vierbeiner.js`, Körper aus `js/kern/feldnetz.js`, Vorbild `fuchs.js`, `baer.js` |
| Boden und Wand der Batcave | `js/hoehle/basaltboden.js` (Sechsecke, keine glatten Flächen) |
| Metall, Holz, Beton | `js/kern/oberflaechen.js` |

## Prüfpunkte (alle schon einmal falsch gewesen)

1. **Grösse neben der Figur** (1,85 m) in der dritten Person ansehen. Tiere als grosse, ausgewachsene Exemplare. Ganzes Gehege grösser: `wkTier(k, bau)`, das Tier rechnet in seinen eigenen Metern weiter.
2. **Hindernisse** mit `werkKreis` / `werkWand` eintragen, bei Fels deutlich innerhalb der sichtbaren Fläche. Was sich bewegt, bewegt sein Hindernis mit (Rückgabe von `werkKreis`, Feld 3 = Oberkante).
3. **Was fährt oder klappt:** feste Masse, nichts strecken; zuerst Platz machen, dann bewegen; wartet, wenn jemand darauf steht; vor und zurück prüfen.
4. **Körper im Wasser und am Hang:** Füsse auf `boden(x, z)`, Schwimmer nicht dem Grund folgen lassen.
5. **Spalte** an Übergängen (Hang zu Fels, Ufer zu Wasser) von tief unten ansehen.
6. **Muster** wiederholen sich sichtbar: Lage und Drehung je Stück mischen.
7. **Schritt** je Bild höchstens 2 ms, Bau in Stücken (`yield`), viele gleiche Teile als `InstancedMesh`.

## Vor "fertig"

`FOTO.ort(name)`, Nahaufnahmen der Übergänge, jede Stufe einer Bewegung, einmal zu Fuss gegen alles laufen, `FOTO.fehler` leer. Doku: `docs/AENDERUNGEN-BATVERSE.md`, `PLAN-GOTHAM.md`; Entscheidungen, die Nicolas treffen muss, nach `OFFENE-FRAGEN.md` mit "Bis dahin".
