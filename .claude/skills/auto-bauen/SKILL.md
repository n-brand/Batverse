---
name: auto-bauen
description: Use when im Batverse (oder in der Werkstatt von random) ein Fahrzeug neu gebaut, eine Fassung ersetzt oder ein bestehendes Auto geändert werden soll, bei "bau einen ...", "die Radläufe sind nicht rund", "da sieht man durch", "die Tür hat Fehler", "Kofferraum öffnen", "Licht an und aus", oder wenn Räder, Innenraum, Fugen, Türen oder Heckdeckel eines Autos anstehen.
---

# Auto bauen

Haut aus wenigen grossen Splineflächen durch gemessene Punkte, alles andere wird daraus geschnitten. So laufen Spiegelungen über jede Fuge. Vorbilder: `js/fahrzeuge/bmw7.js` und `bmw-m4.js` (neu), `cullinan.js` (Baukasten `cul...`).

**Vorher lesen:** Regeln in `CLAUDE.md` (feine Fahrzeuge, Licht, Extras, Radhaus, Katalog). **Nachher:** Skill `fotos-machen`.

## Aufbau

- Fotos nach `karten/planung/<id>/` (in `.git/info/exclude`, Repo ist öffentlich). Masse aus den Fotos, Massstab = Radstand. f = vorne (z = -f), y ab Boden, x rechts, rechts bauen, links spiegeln.
- **Viele Fotos:** Kameras aller Fotos gemeinsam zurückrechnen, dann Kanten aus je zwei Fotos als Raumlinien messen und Foto und Modell aus derselben Kamera nebeneinander ansehen. Werkzeug (nur lokal): `karten/planung/soft-kit/pruef/` mit `kamera.mjs`, `raum.mjs`, `kurve.mjs` und `neben.js`, Anleitung in `AUFTRAG.md` daneben. So passte der Mansory Soft Kit auf 3 bis 8 mm.
- Dateien: `<auto>.js` aussen, `<auto>-innen.js`, `<auto>-rad.js`. Jeder Name der obersten Ebene bekommt ein eigenes Kürzel (`m4...`), sonst "already been declared".
- Baufunktion: `function* buildXT()` mit `yield` (kein Schritt über 15 ms), `const buildX = mbStuecke(buildXT)`, liefert `{ g, wheels, tueren(k), licht(k), kofferraum(k), schirm(k), innen: [Auge, Ziel] }`, dazu `SPEC_X`.
- **Oberste Ebene ruft keine Funktion aus einer anderen Datei auf** (`culTab(...)` erst beim Bauen): Die Werkstatt lädt in Listenreihenfolge.

| Wofür | Baustein |
|---|---|
| Flächen, Ausschnitte, Leisten | `culNetz`, `culSchnitt` + `culTeil`, `culLeiste`, `culBlatt` (`cullinan.js`) |
| Schächte, Kanten, Böden | `av2Wand`, `av2Boden` (`aventador2.js`), `av3Boden` (`aventador3.js`) |
| Sammler, Wulst, Quader, Prisma | `kb2Auto`, `kb2Wulst` (`rolls2.js`), `mbQuader`, `mbPrisma` (`modellbau.js`) |
| Material | `av3Mat(mbUmgebung())`, Lack mit `userData.lack` |
| Räder und Reifen | Bausatz `rf...` aus `reifen.js`: `rfKit` (Fenster zeichnen, `platte`, `band`), `rfScheibe`, `rfZange`, `rfRad` hängt alles über `addWheel` an. Vorbilder `lykan2-rad.js` (gleiche Fenster), `centodieci-rad.js` (gedreht), `sf90-rad.js` (Klingen) |
| Kofferraum innen | `kofferT(A, W, M)` aus `kofferraum.js`, Deckel wie in `bmw7.js`; grosse Heckklappe mit Scheibe und Gasdruckfedern wie in `urus-koffer.js` |
| Licht innen, im Koffer- und Motorraum | `ilSatz`, `ilLeiste`, `ilFleck`, `ilSchalter` aus `innenlicht.js` (Anleitung im Kopf), Vorbild `carbonado-x.js` |
| Sichtcarbon gewebt, Lochblech, Waben | `sokCarbon` (`soft-kit-carbon.js`) und `sohLochblech` (`soft-kit-aussen-heck.js`): das Muster rechnet der Werkstoff aus der Lage, ohne Bild und UV |
| Anbauteile aus Platten mit runder Kante und farbiger Linie | `sohWerk` (`platte`, `gelb`), Vorbild `soft-kit-aussen-heck.js` |
| Innenraum, Türen innen | Vorbild `urus-innen.js`: Bild aller Anzeigen, Steppung als Relief, Sitze aus Querschnitten, Verkleidung `uriTuerT` |
| Sternenhimmel | `sterneBau` aus `sternenhimmel.js`, Stoff fast schwarz |

## Prüfpunkte (alle schon einmal falsch gewesen)

1. **Radlauf:** Kreis um die Radmitte, aus Winkeln gerechnet (Beispiele: `rundB` in `urus.js`, `kreis` in `lykan2.js`). Blech, Verkleidung und Radhaus nehmen dieselben Punkte. Unterkante davor und dahinter gerade auf einer Höhe.
2. **Fuge:** Beide Teile an derselben Linie schneiden, die Fläche läuft 2 cm unter das Nachbarteil. Durch enge Ecken eigene Rasterlinien legen.
3. **Falte oder Kante im Blech:** Abstand mit Vorzeichen rechnen, Raster halb so fein wie der Übergang, sonst Zacken und helle Flecken.
4. **Rest an gemeinsamer Kante:** Ein Ausschnitt, der genau auf der Fensterkante endet, lässt einen Hauch Blech mit tiefem Rand stehen. Bedingung dort 1 cm zurücknehmen.
5. **Türen:** Stirnfläche vom Blech bis zur Verkleidung schliessen. Vorne und hinten dieselbe Vorlage. Haut und Rahmen `DoubleSide` mit `shadowSide: BackSide`.
6. **Durchblicke:** hinter jedes Gitter nach 1 cm schwarzer Grund; Stirnwand unter der Frontscheibe; keine Wand quer durch den Kofferraum.
7. **Schächte matt**, glänzendes Schwarz spiegelt im Studio weiss.
8. **Beide Seiten:** Lampen, Leuchten und Schrift links nachsehen (Schrift nicht gespiegelt). Uhren zeigen dieselbe Zeit.
9. **Linien enden wie auf dem Foto**, nicht an der nächsten Kante.
10. **Unterboden:** vorne und hinten an der Unterkante der Schürze abschneiden, nie als Rechteck. Von hinten aus 1,5 m Höhe ansehen, sonst schauen Ecken heraus.
11. **Zahlen:** `culNetz` braucht mindestens 4 x 4 Punkte, sonst entstehen ungültige Ecken; die Infotafel zeigt dann "Länge NaN m". Vor "fertig" einmal hinsehen.
12. **Öffnungen in der Front von der Seite ansehen:** Eine leere Öffnung wirkt wie ein Maul. Gitter 4 bis 6 cm hinter die Kante, dahinter dunkel, Klingen und Lippen matt (glänzendes Schwarz spiegelt den Himmel hell).
13. **Nummernschilder** immer mit `mbNummer(...)`, vorne und hinten, Text neutral.
14. **Teil, das sich bewegt** (Spoiler, Haube): am Foto nachsehen, wo es wirklich anfängt und wie weit es geht, darunter eine geschlossene Mulde in Wagenfarbe.
15. **Teile hinter dünnem Blech** (Griffmulde, Verkleidung der Klappe): Innenseite mit Abstand zur tiefsten Mulde aussen, sonst drückt sie durch. Geschlossene Klappe von aussen ansehen.
16. **Blech über die Wagenmitte:** Kurven ab x = 0 mit gespiegelten Punkten rechnen (`uruMitte` in `urus.js`), sonst steht in der Mitte eine Kante im Licht.
17. **Unter und neben den Sitzen:** von der Seite durch die offene Tür schauen, Sockel, Wangen und Schweller schliessen (`FOTO.pink`).

## Eintragen

`werkstatt/liste.js` (`WK_DATEIEN` vor dem Auto, `WK_FAHRZEUGE`), `js/spieler/sitzen.js` (`SITZE`: Kissen, Lehne, Dach mit Strahlen messen), `katalog/liste.js` (Felder stehen oben in der Datei, Nachbarzeile als Muster), dann `node tools/showroom-teile.js`, Masse mit `SHOW.messen(["id-v1"])` im Showroom (Port 4205; **keine Fotos**, der Katalog zeigt "Coming soon" und den 3D-Knopf), `node tools/offline-liste.js`. Doku: `docs/AENDERUNGEN-BATVERSE.md`, `PLAN-GOTHAM.md`; sichtbare Änderung ohne neue Katalogbilder: Zeile in `BILDER-OFFEN.md`. Ins Spiel nur auf Wunsch: `nahTypen()` und `NAH_DATEIEN` in `js/fahrzeuge/nahfern.js`.

## Vor "fertig"

Sätze `rund`, `raeder`, `front`, `heck`, `tueren`, `kofferraum`, `innen`, `fahrer`, `licht` ansehen; fahren (`setModus("drive")`, `FOTO.taste("KeyW")`, `FOTO.bilder(200)`), Kofferraum zu Fuss mit F, `FOTO.fehler` leer.

## Mehrere Helfer

Aussen, innen, Räder getrennt, je Datei nur einer. Nach jedem Teil ins Repo speichern: Wer an seine Längengrenze kommt, hinterlässt sonst nichts.
