# Batverse – Regeln und wichtige Infos

Eigene Datei für das Batverse (Nicolas 2026-11-18: "eine eigene md für das Batverse, da das Projekt relativ gross wird").
Gilt zusätzlich zu `C:\Source\CLAUDE.md`.

**Eigenes Repo seit 2026-12-12:** `C:\Source\Spiele\Batverse` (https://github.com/n-brand/Batverse, Live: https://n-brand.github.io/Batverse/), vorher `Web/random/sachen/batverse`. Mitgenommen: `desktop/` (Electron-App), `docs/` (Änderungsprotokoll, superpowers-Pläne), `shared/orbit-pick.js` (Kopie aus random), `icon.svg`. Pfade unten, die noch `sachen/batverse/` nennen, meinen jetzt den Repo-Ordner.

## Arbeitsregeln (Nicolas 2026-11-18)

- **Immer den Stand sagen**, wenn ein Auftrag erledigt ist oder sich etwas ändert.
- **Rückfragen nicht stellen, sondern aufschreiben**: in `OFFENE-FRAGEN.md`, jeweils mit "Bis dahin: …" (was gilt, bis Nicolas antwortet). Nicolas schaut sie später an.
- **Wichtige Infos aufschreiben**, die Nicolas später noch wissen muss (z. B. mit welcher Taste man driftet): im Abschnitt "Tasten und Bedienung" unten. Nicolas überfliegt die Stand-Antworten oft nur.
- **Fragt Nicolas "was ist offen?"** oder nach Infos aus einer md: bei Rückfragen höchstens die **ersten 10** nennen und sagen, **wie viele es insgesamt** sind.
- **Ideen** dürfen alle auf einmal genannt werden.
- Neue Notizlisten von Nicolas kommen als eigene Phase in `PLAN-GOTHAM.md` (Nummern N…), mit Stand je Punkt.
- Vor jeder Umsetzung prüfen, ob sie nur fürs Spiel gilt oder auch für die Werkstatt (siehe "Regeln aus dem Verlauf" unten).
- Neue Einträge zum Stand (was gebaut wurde) kommen oben in **`docs/AENDERUNGEN-BATVERSE.md`** (Repo-Ordner `docs/`, Abschnitt "Ab 2026-11-17"). Diese CLAUDE.md bleibt klein (nur Regeln, Tasten, Grundlagen, Verweise); das Protokoll wächst nicht mehr hier.

- **Neue Fahrzeuge immer mit schaltbarem Licht** (Nicolas 2026-12-28: "in zukunft alle neuen fahrzeuge mit lichtfunktion"): Die Baufunktion liefert `licht(k)`, k = 1 an, 0 aus (Scheinwerfer, Tagfahrlicht, Rückleuchten, Anzeigen). Die Lampe im Showroom und der Knopf in der Werkstatt erscheinen dann von selbst.
- **Offline (App am Handy, seit 2026-12-27):** Übersicht, Katalog und Showroom, sonst nichts (Nicolas: "batverse und werkstatt sollen nicht offline in pwa funktionieren - wäre sonst zu viel"). `sw.js` hält die Dateien aus `offline-liste.js` vor. **Nach Änderungen an diesen drei Seiten oder an Fahrzeugen `node tools/offline-liste.js` laufen lassen** (bei neuen Fahrzeugen vorher `node tools/showroom-teile.js`). Auf localhost ist der Dienst aus, `?sw` schaltet ihn zum Testen ein; `POST /netz?aus=60` am Fotoserver stellt das Netz ab.

## Wichtige Dateien

| Datei | Inhalt |
|-------|--------|
| `PLAN-GOTHAM.md` | Gesamtplan mit Phasen, Notizen 17.11. (Phase 10) und 18.11. (Phase 11) |
| `OFFENE-FRAGEN.md` | Rückfragen an Nicolas mit "Bis dahin" |
| `BILDER-OFFEN.md` | Änderungen an Fahrzeugen, deren Katalogbilder noch den alten Stand zeigen |
| `IDEEN-CASINO.md` | Ideen für Casino-Spiele |
| `IDEEN-AKTE.md` | Ideen für die Personalakte (Lizenzen, Strafregister, Fahrausweis) |
| `PLAN-BANKAUTOMAT.md`, `PLAN-LAPTOP.md`, `PLAN-SPIELAUTOMAT.md` | Pläne einzelner Bauschritte |
| `PLAN.md` | ursprünglicher Bauplan Wayne Manor |
| `katalog/liste.js` | Fahrzeugkatalog: alle Fahrzeuge mit ihren Fassungen und Texten (Bilder und `daten.js` schreibt der Fotoserver) |
| `werkstatt/` | Werkstatt: `werkstatt.js` (Kern), `boden.js` (Platten), `liste.js` (Dateien und Fahrzeuge, nur fürs Werkzeug), `orte.js` und `geraete.js` (Orte, Figuren, Geräte), `fahrorte.js` (an Orten fahren, reiten), `person.js` (zu Fuss), `batman-ich.js` (neuste Figur zu Fuss), `teile.js` (erzeugt) |
| `showroom/` | 3D-Showroom: `raeume.js` (Kulissen), `buehne.js` (Fahrzeug, Licht, Kamera, Fotos), `seite.js` (Bedienung), `teile.js` (erzeugt) |

## Tasten und Bedienung (Stand 2026-11-18)

| Was | Taste |
|-----|-------|
| Inventar | E oder I (zu Fuss) |
| Meine Akte | **J** (überall beim Begehen, im Fahrzeug, in der Werkstatt), J oder Esc schliesst |
| Hotbar wählen | 1–9, Mausrad (auch Bargeld und Karte rechts daneben) |
| Zielen / benutzen | rechte Maus halten / linke Maus |
| Nachladen | R |
| Greifhaken | rechte Maus halten = Zielhilfe (Punkte zum Ziel, gelber Ring = Halt in Reichweite, rot = nichts bis 70 m); Linksklick = Haken schiessen, er zieht dich hin, danach wird das Seil eingezogen |
| Scharfschützengewehr-Zoom | beim Zielen (rechte Maus) Mausrad: 6× bis 24×, bleibt bis zum Waffenwechsel |
| Handy | P oder Handy in der Hand + Rechtsklick (braucht ein Handy im Inventar); Pfeiltasten + Enter wählen Apps, Rücktaste zurück, Esc/P weglegen; im Hochformat weiter laufen (WASD, Shift, Leertaste) und Klick ins Bild = umschauen, Querformat (Browser) hält das Spiel an |
| Karte gross | K oder M; Minikarte an/aus: Umschalt+K |
| Geist (fliegen) | G (Spiel und Werkstatt), in der Werkstatt auch 5 |
| Tore, Türen, Automaten, Tische | Rechtsklick (zu Fuss), im Fahrzeug auch E |
| Ton an/aus im Fahrzeug | N |
| Licht an/aus im Auto | **O** (Handy: Knopf "Licht"); beim Einsteigen geht es an, beim Aussteigen aus |
| Container-Aufzug im Auto | L |
| Seilwinde (Cougar) | im Flug **H** = Haken ablassen; über ein Fahrzeug fliegen, es wird eingehängt und mitgenommen; **H** nochmals = absetzen |
| Kampfhubschrauber | fliegt wie The Bat; im Flug **Linksklick oder Q** = Kanone (halten), **Rechtsklick oder X** = Rakete (alle 0,6 s), **Mausrad** = Zoom 1× bis 6×; Kanone zielt auf die Bildmitte (Kreis), Raketen auf die rote Raute (Kurs des Hubschraubers, Höhe mit der Maus hoch/runter) |
| Polizei-Helikopter | wie The Bat: Rechtsklick einsteigen, W/S vor/zurück, A/D drehen, Leertaste steigen, C sinken, V Kamera/Cockpit, Shift aussteigen (gelandet); im Flug **Linksklick** = Suchscheinwerfer an/aus, er schwenkt auf die Bildmitte |
| Keilsperre (Präsidium) | **Rechtsklick** auf die Steuersäule neben der Zufahrt = hochfahren / einfahren (rot = oben, grün = unten) |
| Gleitumhang | zu Fuss im Fall (mehr als 3 m über dem Boden) **Leertaste** = Umhang auf, Maus lenkt, nach unten schauen = Sturzflug; Leertaste nochmal oder Landen = zu |
| Drift | im Auto **Q** halten und lenken (ab ca. 25 km/h): Heck bricht aus, Reifenspuren und Qualm; nicht bei Motorrädern und Panzern |
| Panzer schiessen | **Linksklick** (bei gefangener Maus) oder Leertaste; Mausrad Zoom; Maus frei mit Esc |
| Tumbler-Sprung | im Tumbler, 10 s Abklingzeit |
| Behälter (Waffenwand, später Tresore, Koffer, Mülleimer) | Rechtsklick davor (nur von vorne, aus der Nähe); im Fenster ziehen, Shift+Klick = Behälter ↔ Inventar |
| Tresor | Rechtsklick davor: zu = Tastenfeld (Ziffern, Enter, Rücktaste; Standard-Code **0000**, 3 x falsch = 10 s gesperrt), offen = Inhalt mit "Schliessen und verriegeln" und "Code ändern" |
| Tresor aufbrechen / sprengen | Brechstange in der Hand + Rechtsklick, stehen bleiben bis der Kreis voll ist (Stufe 1–2); Sprenggas in der Hand + Rechtsklick bringt Ladung an, Feuerzeug + Rechtsklick zündet (4 s, Stufe 3–4) |
| Koffer | Rechtsklick davor oder in der Hand: öffnen (Inhalt + Bargeld nehmen/hineinlegen); linke Maus auf dem Koffer halten (0,8 s, Kreis): aufnehmen |
| Mülleimer | Rechtsklick: Fenster, hineinlegen und bis zur Leerung wieder herausnehmen (keine eigene Taste zum Leeren: Knopf "Jetzt leeren" im Fenster mit Rückfrage, oder Neuladen) |
| Nachtsichtbrille | aufsetzen: im Inventar auf den Platz "Kopf" ziehen oder Shift+Klick, oder in der Hand Linksklick; **B** = an/aus |
| Casino-Spiele (Crash, Mines, Glücksrad) | Rechtsklick auf Automat bzw. Rad; Einsatz mit den Jeton-Knöpfen, Leertaste = Starten/Auszahlen, Esc schliesst (nicht während einer Runde) |
| Skateboard | in der Hand linke Maus halten (0,6 s, Kreis) = aufsteigen; W anschieben (Shift schneller), S bremsen, A/D und Maus lenken, Leertaste Ollie, Linksklick absteigen |
| Bat-Knopf | in der Hand Linksklick = Batsignal an/aus (rote LED am Gerät leuchtet, solange es an ist) |
| Eigenes Hintergrundbild | Handy: App Einstellungen > Eigenes Bild hochladen; Laptop: Einstellungen > Personalisierung > Eigenes Bild hochladen |
| Bankautomat aufbrechen | Brechstange in der Hand + Rechtsklick, stehen bleiben bis der Kreis voll ist (8 s); oder Sprenggas in der Hand + Rechtsklick (Zündung nach 3 s, Abstand halten); oder mit einer Schusswaffe darauf schiessen (ca. 15 Pistolentreffer); danach fliegen 20 s Geldscheine heraus, darüberlaufen sammelt sie (je 50 $ Bargeld); nach 3 min wieder heil |
| Crash | zwei Einsätze (je "dabei", − / + Betrag), STARTEN zahlt beide; jeder hat seinen eigenen AUSZAHLEN-Knopf, Leertaste = starten bzw. nächsten Einsatz auszahlen; nach dem letzten Auszahlen fliegt das Flugzeug bis zum Absturzpunkt weiter |
| Handgranate | in der Hand: rechte Maus = Wurfbahn, Linksklick = werfen; explodiert nach 2,5 s |
| Zigaretten | in der Hand Linksklick = anzünden (braucht ein Feuerzeug im Inventar), brennt ca. 40 s; nochmal Linksklick = ausdrücken; jede angezündete ist verbraucht |
| USB-Stick | im Laptop: Taskleiste USB-Symbol > einstecken/auswerfen, App "USB-Laufwerk" zeigt die Dateien; Sperrbildschirm: "USB-Stick einstecken" (schwarzer Stick) umgeht das Passwort |
| Fidget Spinner | in der Hand linke Maus halten = beschleunigen (bis ca. 6 U/s), loslassen = läuft ca. 20 s aus, kurzer Linksklick = stoppt |
| Sporttasche | auf dem Werkstatt-Tisch: linke Maus halten (0,8 s) = aufnehmen, Rechtsklick = öffnen; in der Hand: Rechtsklick öffnen, Linksklick umhängen; im Inventar Platz "Rücken" (hinziehen oder Shift+Klick): "wechseln" = Schulter / Rücken, "öffnen" = Inhalt |
| Batsuit anziehen | im Inventar auf den Platz "Körper" ziehen oder Shift+Klick; in der dritten Person (V) ist man dann Batman mit Umhang |
| Dritte Person zu Fuss | **V** (Spiel und Werkstatt-Person): Kamera hinter der Figur über die rechte Schulter, nochmal V = Ich-Sicht; bleibt gespeichert |
| Autotüren im Spiel | zu Fuss daneben stehen: Aventador und Terzo Millennio (Flügeltüren), Police Pickup; gehen beim Weggehen zu |
| Feine Fahrzeuge | Einstellungen > "Fahrzeuge in der Nähe": Einfach, Mittel, Fein (nah die feine Fassung, fern die einfache; am Handy Einfach) |
| U-Bahn | zu Fuss die Treppe neben dem U-Schild hinunter; auf dem Bahnsteig an eine offene Tür gehen = einsteigen; im Zug WASD gehen, Maus schauen; an einer offenen Tür zum Bahnsteig hinausgehen = aussteigen; wer beim Schliessen in der Tür steht, hält sie auf (Verspätung) |
| Showroom | ziehen = drehen, Mausrad oder zwei Finger = Zoom, Pfeiltasten links/rechts = nächstes Fahrzeug, Leiste unten = Katalog, oben rechts automatisch drehen; Lampe = Licht an/aus, Tür-Knopf = Türen öffnen/schliessen, Raketen-Knopf (Tumbler 5) = Werfer aus- und einfahren, ebenso Dachbildschirm (BMW 7er), Kofferraum (BMW M4 und 7er, Urus, Ferrari SF90, Revuelto, Polizei-Revuelto, Aventador SVJ), Trennscheibe (Cullinan), Dach (Aventador SVJ Roadster) und Spoiler (Lykan, Revuelto) |
| Werkstatt-Modi | 1 Ansehen, 2 Fahren, 3 Drehteller, 4 Person, 5 Geist, Z Zeichnen |
| Werkstatt: Objekt wählen | vier Listen: "Tiere", "Fahrzeuge" (auch Fluggeräte), "Modelle" (Häuser, Landschaft, Geräte) und "Figuren", alle alphabetisch und nur mit der neusten Fassung; gibt es ältere, erscheint darunter "Version". Es steht immer genau ein Objekt da, beim Wechsel wird das alte entladen. Direkt per Adresse: `werkstatt/#Name`. Die Tastenliste steht unten eingeklappt ("Bedienung") |
| Werkstatt am Handy | oben rechts der kleine Knopf öffnet das ganze Menü über den Bildschirm, nach einer Wahl oder mit X geht es zu |
| Werkstatt: an einem Ort fahren | bei Serpentinen und "Höhleneingang Wasserfall 2": Knopf "Hier fahren" oder **2**, das zuletzt gewählte Fahrzeug steht dann dort; **R** zurück an den Start, **F** oder **1** bringt es wieder weg |
| Werkstatt: auf Tieren reiten | Tiger, Krokodil oder Bärenhöhle wählen, dann **2** oder **F**: W/S schneller und bremsen, A/D lenken, **Leertaste** springen, V Sicht des Reiters, R zurück an den Start, F oder 1 absteigen |
| Werkstatt: Licht | **O** oder Knopf in der Infotafel |
| Werkstatt: bewegliche Extras | Knopf in der Infotafel: Raketenwerfer (Tumbler 5), Dachbildschirm (BMW 7er, dazu "Innen ansehen") und Spoiler (Lykan ab 80 km/h, Revuelto ab 90 km/h auch von selbst) gehen auch im Fahren; Dach (Aventador SVJ Roadster) geht auch im Fahren; Trennscheibe (Cullinan) geht auch im Fahren; Kofferraum (BMW M4, 7er und Urus hinten, Ferrari SF90, Revuelto, Polizei-Revuelto und Aventador SVJ vorne) nur im Stand, zu Fuss auch vor dem Kofferraum mit **Rechtsklick oder F** |
| Werkstatt: Knöpfe an Orten | in der Infotafel: Fuchsbau "In den Bau schauen" (nochmal = zurück), Hebebühne 2 "Hochfahren / Absenken", Basaltrechner und Basaltrechner 2 "Ein- / Ausschalten", Basaltplatten "Fugenlicht an / aus", Schneewald "Schneefall an / aus", Biberteich "Baum fällen / aufstellen" |
| Werkstatt: Autotüren öffnen | Knopf "Türen öffnen" in der Infotafel, oder zu Fuss daneben stehen |
| Werkstatt: Fahrer ansehen | Knopf "Fahrer hineinsetzen" in der Infotafel; nochmal = Batman, nochmal = leer. Beim Öffnen sitzt niemand drin, auch nicht beim Fahren; die Wahl gilt, bis die Seite neu geladen wird |
| Werkstatt: Nummernschild | Knopf "Nummernschild ausblenden / einblenden" in der Infotafel (Vorgabe: eingeblendet); der Showroom zeigt nie Schilder |
| Werkstatt: Geheimgang (Wayne Manor innen 2) | in der Bibliothek vor der Standuhr stehen bleiben, sie gleitet zur Seite |
| Werkstatt: zu Fuss als neuster Bruce oder Batman | gilt seit 2026-12-28 immer bei 4 Person (mit angezogenem Batsuit Batman, sonst Bruce); V = dritte Person, C = hocken. "Batman 2" und "Bruce Wayne 2" legen die Figur fest, bei "Batman" und "Bruce Wayne" läuft die alte |
| Werkstatt-Teleport und Einsteigen | **T** = Liste aller Objekte (als Person); vor dem Fahrzeug **Rechtsklick oder F** = einsteigen, im Fahrzeug **F oder E** (Fluggeräte Shift) = aussteigen, du stehst wieder als Person daneben |

Neue Tasten (z. B. Drift) hier eintragen, sobald sie gebaut sind.


## Grundlagen

### Batverse (`sachen/batverse/`, frueher "Wayne Manor 3D" in `sachen/wayne-manor/`, in Arbeit, schrittweise)
- **Umbenannt** (Nicolas 2026-11-12: das Projekt ist mehr als die Manor): Ordner `sachen/batverse/`, Titel "Batverse" (Startseite, Seitentitel, Ladebildschirm, Links der Planungsseiten und der Werkstatt). Die Villa im Spiel heisst weiter Wayne Manor, interne Namen (`manorDebug`, localStorage `wm-...`) bleiben. **Offline:** die 3D-Welt ist absichtlich nicht im Offline-Speicher (zu gross): nicht in `ASSETS`, und `isWorld()` in sw.js laesst ihre Abrufe am Cache vorbei; die Startseiten-Karte hat `onlineOnly` und ist offline ausgeblendet. Werkstatt (mit ihren Skripten basis.js, modelle.js, motorton.js, the-bat.js, jet.js, fuellbau.js), Planungsseiten (gotham/) und das Vorschaubild bleiben offline (`BV_KEEP`). Neue Welt-Dateien also NICHT in ASSETS eintragen; neue Werkstatt-Abhaengigkeiten in ASSETS und `BV_KEEP`.
- Neues Projekt nach den Karten in `karten/` (Exterior Grounds, Auxiliary Floors, Upper/Lower Level der Höhle, Fassadenfoto). Bauplan mit neun Schritten in `PLAN.md`; **jeder Schritt wird einzeln gebaut, getestet, committet und auf localhost angesehen** (Wunsch von Nicolas, wegen Tokens).
- Orientierung nach dem Kompass der Karten: Norden = -z, Osten = +x (Hausfront und Hauptzufahrt zeigen nach Osten); Karte oben = Westen, rechts = Norden. Massstab **1 Kartenpixel = 0,2 m** (Nicolas, 2026-11-05: 0,4 war doppelt zu gross, Rampe wäre 14 m breit gewesen), Nullpunkt = Karte 500/995, `mp(px, py) -> [x, z]` im Code. Haus ca. x -61..6, z -29..61 (65 x 90 m). Alles Kartenbezogene wird über `mp()` gerechnet; feste Masse (Türen, Treppe, Aufzug, Strassenbreiten) bleiben in Metern.
- **Aufbau (seit 2026-11-08, Nicolas: „aufteilen, auch in Ordner“):** `spiel.html` (bis 2026-12-12 `index.html`, jetzt Startseite) enthält nur noch HTML; CSS in `style.css`; der Code liegt in 30 klassischen Skripten unter `js/` in Ordnern (`kern/`, `gelaende/`, `strassen/`, `haus/`, `aussen/`, `aufzuege/`, `hoehle/`, `spieler/`, `ui/`, `fahrzeuge/`). Das Modul in `spiel.html` importiert three.js (importmap), legt `THREE`, `OrbitControls`, `installOrbitPick`, `mergeGeometries`, `mergeVertices` auf `window` und hängt die Skripte in der Liste `FILES` mit `async = false` an (Reihenfolge = Ausführungsreihenfolge). Alle obersten `const`/`let`/`function` teilen sich den globalen Bereich (wie vorher im einen Modul), jede Datei beginnt mit `"use strict"`. **Reihenfolge beachten:** Eine Datei darf beim Laden nur Namen aus früheren Dateien benutzen (Funktionen aus späteren Dateien nur zur Laufzeit, z. B. in Ereignissen/Bildschleife). Neue Datei = in `FILES` (spiel.html) eintragen (seit der Umbenennung in Batverse nicht mehr in `ASSETS`, ausser die Werkstatt braucht sie). Aufgeteilt wurde rein mechanisch an den Abschnittsüberschriften (ohne Codeänderung); geprüft: lädt ohne Fehler, alle 39 Teleport-Ziele, Garage → Autoaufzug → Batcave, Röhre → Sprung, Boot, Bild unverändert.

## Regeln aus dem Verlauf (wörtlich aus dem Protokoll hierher verschoben)

- **Regel (Nicolas 2026-11-16): vor jeder Umsetzung überlegen, ob sie nur fürs Spiel (Gotham/Manor) gilt oder auch für die Werkstatt** (`werkstatt/`: Person-Modus mit Konto, Inventar, Gegenständen; Umbauprojekt; Gotham-Gebäude aus den Spieldateien). Gilt sie auch dort, gleich mitbauen und in der Werkstatt prüfen (Ersatzschichten `werkstatt/flug-shim.js`, `gotham-shim.js`, `person.js`; kopierte Stile in `person.css` nachziehen; neue Werkstatt-Abhängigkeiten in ASSETS und BV_KEEP).
- **Regel (Nicolas, 2026-11-08):** Barrieren, unsichtbare Wände, Kollision und Kameragrenzen bei unregelmässigem Gelände/Fels immer **deutlich weiter innen** als die sichtbare Fläche ansetzen (vom tiefsten/innersten Punkt plus Abstand, nicht vom Nennwert).
- **Regel: Reifen immer rund** (Nicolas, 2026-11-08: "von vorne runder, auch fuer kuenftige direkt so"): `addWheel` baut den Reifen mit `roundTireGeo(r, w, seg)` (Drehprofil: Flanke ab 0,6 r, Viertelkreis-Schultern mit Radius min(0,3 w, 0,3 r), flache Laufflaeche) statt als Zylinder; Stollen sitzen nur auf der Laufflaeche (0,82 w). Gilt automatisch fuer alle Fahrzeuge (Tumbler, Rolls-Royce, Motorrad, Batpod) und jedes neue, das `addWheel` nutzt. Neue Fahrzeuge immer ueber `addWheel` bauen, keine eigenen Zylinder-Reifen.
- **Regel: feine Fahrzeuge** (seit 2026-12-26): Bau-Funktion als Generator `function* buildX2T()` mit `yield` nach jeder grösseren Anweisung (kein Abschnitt über ca. 15 ms) und `const buildX2 = mbStuecke(buildX2T)`; Reliefkarten über `ofRelief`; Lack mit `userData.lack`, wenn es das Fahrzeug in mehreren Farben gibt. Ins Spiel kommt sie mit einer Zeile in `nahTypen()` und der Datei in `NAH_DATEIEN` (`js/fahrzeuge/nahfern.js`), nicht über `FILES` in spiel.html. Dazu gehört eine Zeile in `SITZE` (`js/spieler/sitzen.js`): so sitzt der Fahrer, Name wie in der Werkstatt; beim Motorrad bekommt die Lenkergruppe `userData.lenker = true`.
- **Regel: Räder neuer Autos** (seit 2026-12-29): Reifen mit Profil und Schrift, Bremsen und Felgen aus dem Bausatz `js/fahrzeuge/reifen.js` (eigene Datei `<auto>-rad.js`, Anleitung im Skill `auto-bauen`). Schrift und Zeichen immer erfunden, keine echten Hersteller.
- **Regel: was das Batverse nicht braucht, kommt nach random** (Nicolas 2026-12-29): `C:\Source\Web\random\sachen\werkstatt` ist eine kleine Werkstatt mit gleicher Bedienung; dort stehen die drei Concept Cars, Anleitung in der CLAUDE.md von random.
- **Regel: Nummernschilder** (Nicolas 2026-12-30): Neue Fahrzeuge bekommen Schilder vorne und hinten über `mbNummer(A, text, { x, y, f, w, ry, vorn, b, hoch, halter, streifen, zier })` aus `js/fahrzeuge/modellbau.js` (`x`, `ry` = seitlich versetzt und gedreht, `hoch` = Höhe zu Breite, `streifen: 0` = ohne blaue Streifen), Text neutral ("GC 0090"), nie echte Nummern von Fotos. `ohneSchild: true` in der SPEC = in der Werkstatt zuerst ohne, der Knopf blendet es ein (BMW M4). Eigene Schilder kennzeichnen: Werkstoff mit `mbSchild(m)`, Halter und Rahmen mit `mbHalter(m)`; nur so lassen sie sich ausblenden und fehlen im Showroom.
- **Regel: Zeichen auf der Haube** (Nicolas 2026-12-30): nie echte Logos. Runde glatte Kappe oder, wo Nicolas es wünscht, die Schildform `mbWappen(A, p, n, h)` aus `modellbau.js` (schwarz mit goldenem Rand, ohne Zeichen); andere Farben über `stoffe = [Rand, Feld]` (LaFerrari: ganz gelb).
- **Regel: bewegliche Extras** (seit 2026-12-29): Die Baufunktion liefert `waffe(k)`, `schirm(k)`, `kofferraum(k)`, `dach(k)`, `trennwand(k)` (Scheibe zwischen vorne und hinten) oder `fluegel(k)` (k = 0 zu .. 1 offen; `kofferVorne: true` = der Kofferraum liegt unter der Haube vorne), Knöpfe in Werkstatt und Showroom erscheinen dann von selbst; Texte und Zeiten stehen in `EXTRAS` (`werkstatt/werkstatt.js`) und `EXTRA` (`showroom/seite.js`). `innen: [[Auge], [Ziel]]` in Fahrzeugkoordinaten gibt den Knopf "Innen ansehen". Kofferraum für weitere Autos: Wanne, Licht und Tasche kommen aus `kofferT(A, W, M)` (`js/fahrzeuge/kofferraum.js`, Masse je Auto), Deckel, Falz und Dichtung nach dem Vorbild in `bmw7.js`.
- **Regel: Sternenhimmel** (seit 2026-12-30): Dachhimmel mit Sternen kommen aus `sterneBau({ traeger, x, f, n, bilder, schnuppen, ... })` in `js/fahrzeuge/sternenhimmel.js` (Vertrag im Kopf der Datei), Stoff fast schwarz, `licht(k)` weiterreichen. Bewegliche Teile im Dach sind eigene `traeger`, ihre Sterne fahren mit (Vorbild BMW 7er).
- **Regel: Fahrgefühl** (seit 2026-12-28, `js/fahrzeuge/fahrgefuehl.js`, Spiel und Werkstatt): Neue Fahrzeuge federn und neigen sich von selbst, wenn ihre Räder über `addWheel` direkt in der Fahrzeuggruppe hängen. Federweg und Neigung kommen aus `bodyH`, Spur, Radstand und Radgrösse; `spec.feder = { weg, roll, nick, w, d }` geht vor (z. B. bei sehr tiefen Autos). Teile, die mit den Rädern am Boden bleiben müssen (Ketten), liefert die Baufunktion als `amBoden: [...]`. Stärke für alle: `GEFUEHL`.
- **Regel: Bruce und Batman immer in der neuesten Fassung** (Nicolas 2026-12-28): neue Fassung oben in `FIGUR_FASSUNGEN` (`js/spieler/figur.js`) eintragen, die Sitzhaltung rechnet `js/spieler/sitzen.js`.
- **Regel: Motorräder lehnen auf dem Ständer** (Nicolas 2026-12-28: "wenn motoräder abgestellt sind sollen sie leicht in die seite geneigt sein auf der das abstell bein ist - ausnahmen sind moderne motoräder welche kein abstellbein haben und die die ganz dicke reifen haben zb nashorn rabe und batpod"): `staender: 0.13` (Neigung in rad) in die SPEC, der Ständer selbst bekommt `userData.staender = 1` (er klappt beim Fahren weg); fehlt er am Modell, baut `bikeStaender()` einen. Ohne `staender` steht das Motorrad gerade.
- **Regel: Tiernamen mit Art dahinter** (Nicolas 2026-12-28): Fahrzeuge mit Tiernamen heissen überall "Rabe (Motorrad)", "Gürteltier (Auto)", "The Bat (Fluggerät)". Im Katalog steht der ganze Name in `name`, im Spiel in `spec.anzeige`; `spec.name` bleibt ohne Zusatz (Spielstand, `SITZE`).
- **Regel: neue Tiere auf vier Beinen** über `js/tiere/vierbeiner.js` bauen (Skelett, Gang, Haltungen, Fell ohne gemaltes Bild; Vorbild `fuchs.js` und `baer.js`), der Körper kommt aus `js/kern/feldnetz.js`.
- **Regel: neue Orte und Tiere in der Werkstatt** kommen in `WK_ORTE` (`werkstatt/orte.js`): `fahrt: true` mit `start` = befahrbar, `tier: true` = Liste "Tiere", lässt sich reiten (Vertrag in `werkstatt/fahrorte.js`), `figur: true` = Liste "Figuren", ohne beides "Modelle". Felsen, Höhlen, Wasser und Wasserfälle aus `js/gelaende/fels2.js` und `klippe2.js` (`wand`, `hoehle`, `narbe`, `kiesweg`), Bäume aus `wald2.js` (`WALD2.schnee(k)` = verschneit) und Palmen aus `palme.js` wiederverwenden.
- **Regel: Batcave aus Basalt-Sechsecken** (Nicolas 2026-12-29: "vermerke dass die batcave mit denen gebaut werden soll als boden und auch als wandverkleidung"): Neue Böden und Wände der Höhle bekommen die Sechseckplatten des Basaltrechners (0,34 m Halbmesser, dunkler Basalt, Licht in den Fugen), keine glatten Flächen mehr. Bausatz: `BASALTBODEN.boden(...)`, `.wand(...)`, `.koerper(...)` und `.stein()` in `js/hoehle/basaltboden.js`, Muster in der Werkstatt unter "Basaltplatten (Boden und Wand)".
- **Regel: Grössen neben der Figur prüfen** (Nicolas 2026-12-29: "warum ist der tieger im verhältnis zum mensch so klein"): Die Figur ist 1,85 m gross und stimmt. Tiere immer als grosse, ausgewachsene Exemplare bauen (Jungtiere nur, wenn sie als solche zu erkennen sind) und zu Fuss in der dritten Person daneben ansehen, dort wirkt alles hinter der Figur rund ein Viertel kleiner. Ein Gehege als Ganzes grösser zeigen: `wkTier(k, bau)` in `werkstatt/orte.js`; Tiere rechnen in den Koordinaten ihrer Gruppe (`boden(x, z)` in Metern des Geheges).
- **Regel: jedes neue Fahrzeug kommt in den Katalog und in den Showroom** (Nicolas 2026-12-27: "fahrzeugkatalog ... auf der alle fahrzeuge fortlaufend mit bildern eingefügt werden"): (0) für die Werkstatt Datei in `WK_DATEIEN` und Zeile in `WK_FAHRZEUGE` (`werkstatt/liste.js`), (1) eine Zeile in `katalog/liste.js` (neue Fassung: Name hinten an `werk` anhängen), (2) `node tools/showroom-teile.js` (schreibt `showroom/teile.js` und `werkstatt/teile.js`, die Liste der Werkstatt sortiert sich selbst), (3) `node tools/fotoserver.js`, `http://localhost:4205/showroom/` öffnen und in der Konsole `SHOW.fotografieren(["id-v1"])` (Bilder und Masse landen in `katalog/`), (4) `node tools/offline-liste.js`.
- **Regel: Katalogbilder nur auf Ansage neu machen** (Nicolas 2026-12-31: "bilder nur neu wenn ich es sage"): nach Änderungen an einem Modell bleiben sie stehen, nur ein ganz neues Fahrzeug bekommt von selbst erste Bilder. **Jede sichtbare Änderung kommt solange in `BILDER-OFFEN.md`** (Fahrzeug, Kennung, was sich geändert hat), nach dem Fotografieren die Zeile streichen. Jedes Foto trägt eine eigene Kennung (`stand` in `katalog/daten.js`, Prüfsumme aus `tools/fotoserver.js`), sonst zeigt der Browser das alte.
- **Regel: Luxus-SUVs drinnen fotografieren** (Nicolas 2026-12-31: "luxus suv sollen nicht draussen fotografiert werden"): Urus, Cullinan, G-Klasse und neue in der Art bekommen in `katalog/liste.js` `raum: "studio"`; Pickups und Geländewagen für die Wildnis bleiben draussen.
- **Regel: Radhaus geschlossen** (Nicolas, 2026-11-10, Foto eines Autos ohne Rad): Hinter jedem Rad liegt das **Radhaus** (innen mit der Radhausschale/Radkastenverkleidung ausgekleidet) als geschlossene dunkle Wand. Sie fuellt den ganzen Radlauf aus und reicht unten bis zur Unterkante der Karosserie (Wagenboden), nicht bis zum Boden. Durch den Radlauf darf man weder unter das Auto noch auf die andere Seite sehen. Vorbild: Spectre (dunkler Quader je Achse von Radinnenseite zu Radinnenseite, ab Wagenboden bis knapp ueber das Rad, so lang wie der Radlauf). Gilt fuer alle neuen Fahrzeuge; bestehende bei Gelegenheit nachruesten.
- **Regel: Tore anzielen** (Nicolas 2026-11-10, gilt fuer alle kuenftigen Tueren, Tore, Rampen, Klappen): angezielt ist ein Tor, wenn man auf das Tor selbst ODER auf seine Flaeche im geschlossenen Zustand schaut (Box `gateBox` beim ersten Aufruf, alle Tore starten zu), offen also auch auf die Oeffnung. Hinweis und Funktion (Rechtsklick/E) erst in der Naehe: Abstand des Spielers zur Box hoechstens `t.near` (Vorgabe 8 m, `gateNear` in kern/tore.js; Felstore ueber Wasser 30 m). Neue Tore einfach mit `gates.push` und bei Bedarf `near` eintragen.
- **Regel Geschosshoehe Gotham** (Nicolas 2026-11-11, Bild vom Manor-Erdgeschoss): jedes Geschoss neuer Gebaeude in Gotham mindestens 4,7 m (wie das EG von Wayne Manor, Boden 0,6 -> 5,3), hoeher nur fuer Hallen wie Empfang/Lobby (`eg` im Schnitt).

## Weitere Dateien

- Änderungsprotokoll (alles, was gebaut wurde, mit Prüfungen): `docs\AENDERUNGEN-BATVERSE.md` (ab 2026-11-17 neueste zuerst; 2026-11-08 bis 11-16 älteste zuerst). Ältere Einträge vor dem Batverse: `C:\Source\random\docs\AENDERUNGEN.md`.
- Review vom 2026-12-24 (Fehlerliste nach Schwere, mit Prüf-Ausdrücken): `docs\REVIEW-2026-12-24.md`.
- Offene Fragen: `OFFENE-FRAGEN.md`. Pläne: `PLAN.md`, `PLAN-GOTHAM.md` und die übrigen `PLAN-*.md`. Ideen: `IDEEN-*.md`.
