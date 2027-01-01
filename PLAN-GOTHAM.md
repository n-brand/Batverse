# Batverse – Plan 2: Gotham City und Ausbau (Stand 2026-11-11)

Sammelt alle Wünsche von Nicolas vom 2026-11-11. **Karte zum Plan:** `gotham/index.html` (im Browser `sachen/batverse/gotham/`), Daten in `gotham/daten.js`.
Die Karte ist ein Entwurf: Lage, Grösse und Namen dort ändern (Zahlen in `daten.js`), dann gilt die Karte. Später liest der 3D-Aufbau dieselbe Datei.

Koordinaten wie im Spiel: Meter, Rondell = 0/0, **Norden = -z (oben)**, Osten = +x. Gotham liegt im **Westen** (x ca. -3700..-950, z ca. -1450..1390), die bestehende Hauptstrasse wird zum Gotham Highway nach Westen verlängert.

**Regeln für alles hier:** stilisiert, eigene Entwürfe, keine Logos/Marken/Film-Nachbauten. Die bestehende Welt (Wald, Gelände, Strassen) wird **nur nach Rückfrage** verändert. Jeder Schritt wird einzeln gebaut, getestet, committet. Gebäude von Gotham sind **innen leer**, ausser wo hier ausdrücklich ein Innenraum steht.

---

## Phase 0 – Technik zuerst (ohne die geht Gotham nicht)

Gotham ist ca. 2,7 x 2,8 km gross, die Welt endet heute bei ca. 700 m. Darum zuerst (ausführlich in **`PLAN-KACHELN.md`**, Schritte K1-K8):

| Nr | Was | Inhalt |
|----|-----|--------|
| T1 ✅ | Bildrate-Anzeige (K1) | FPS und Zeichenaufrufe einblendbar (`?debug` und Einstellungen), Messwerte PC und Handy vorher/nachher |
| T2 (läuft: K2-K5 und Fernring fertig, K8 offen) | **Kacheln 128 m** | Welt in 128-m-Kacheln (Gelände, Bäume, Gebäude, Kollision je Kachel). Nur Kacheln im Umkreis werden gebaut/angezeigt, weiter weg vereinfacht (LOD), ganz weit weg entladen. Laden verteilt über mehrere Bilder (kein Ruckeln). Antwort zur Frage „sieht die Welt dann noch normal aus?“: ja, die Grenzen sieht man nicht, wenn Gelände und Bäume an den Kachelrändern aus derselben Formel kommen |
| T3 ✅ | **Einstellungen** (K6) | Menü „Einstellungen“: Ladeweite (z. B. 2-8 Kacheln = 256 m bis 1 km), Lautstärke (gibt es schon als Regler im T-Menü), Grafikstufe. Gespeichert im Browser (`localStorage`, wirkt wie ein Cookie, wird aber nicht an einen Server geschickt; Lautstärke ist dort schon gespeichert) |
| T4 ✅ | **Ladescreen** (K7) | Eigener Ladebildschirm, getrennt für PC (breit, Tastenbelegung als Tipps) und Handy (hochkant/quer, Touch-Tipps), mit Fortschritt der echten Ladeschritte |
| T5 ✅ | **Teststrecke für Bauteile** (`werkstatt/`, 2026-11-12) | Eigene Testseite ausserhalb der Welt (`werkstatt/`): lädt ein einzelnes Modell (Fahrzeug, Gebäude-Vorlage) auf eine leere Fläche mit Piste, ohne die Welt zu ändern. Werkzeug: VS Code mit Live Server reicht (wie heute); Vite, CodeSandbox oder StackBlitz bringen hier wenig, weil das Projekt ohne Build läuft – Empfehlung: nicht einführen |
| T6 (fertig 2026-11-15) | Gotham-Karte im Spiel | Die 2D-Karte (`gotham/`) auch im Spiel als Kartenansicht (Taste) mit eigener Position |

## Phase 1 – Gotham: Grundgerüst

| Nr | Was | Inhalt |
|----|-----|--------|
| G1 | Gelände und Wasser | **Hauptinsel nach der Skizze von Nicolas (2026-11-12):** frei gezeichneter Umriss (`insel.umriss` in `daten.js`), oben breit mit Einbuchtung, Nordosten am höchsten, unten zur Spitze schmaler und mit der Spitze im Meer (Hafen dort). Die Flüsse liegen als Band um die Insel: **Westfluss** 400 m, **Ostfluss** 440 m (wie der East River bei der Williamsburg Bridge), **Nordkanal** 180 m, im Süden offenes Meer (schliesst an die bestehende Küste im Südosten an), Arkham-Insel im Südwesten vor der Küste. **Strassenebene der Stadt = Fahrbahn der Brücken**, 22 m über dem Wasser (Welt-y -12, Wasser -34; Nicolas 2026-11-12: um 4 m angehoben, vorher -16, damit unter der Strasse Decken und Reserve zum Wasser Platz haben (Fahrbahnplatte 1 m, Decken und Bodenplatten 0,5 m, in der Seitenansicht eingetragen); Nicolas: Schichten herausgeschnitten, Tiefgaragen-Etagen 5,5 m wie bei Wayne Manor, Tiefgaragen des Wayne Towers neben den Turm, geheimer Wayne-Stock direkt unter den Turm und alles darunter mit hoch): hohe Kaimauern rundum; am Mauerfuss ein Streifen Kies/Sand knapp über dem Wasser, dann wird der Fluss weich tiefer (keine senkrechte Kante unter Wasser). **Rückfrage erledigt (Nicolas 2026-11-12):** Berge weichen nur auf der Gotham-Fläche (Insel, Flüsse, Uferstreifen), dahinter bleiben sie; Festland gegenüber fällt natürlich zum Wasser ab (Hügel, Wald, Kies am Ufer). **Schritte:** G1a Höhenformel und Wasserflächen (fertig 2026-11-12), G1b feines Gelände-Raster für Gotham (befahrbar, fertig 2026-11-12), G1c Weltgrenze ca. 4,3 km und Teleport „Gotham“ (fertig 2026-11-12), G1d Kaimauern mit Kiesstreifen (fertig 2026-11-12: Brüstung 1,1 m, Kai 12 m breit; Lücken für Brücken mit G2). |
| G2 | **Strassennetz** | Kein starres Gitter (Nicolas 2026-11-11): frei gezogene, geschwungene Hauptstrassen (Ring um den Wayne Tower, Diagonale „Old Broadway“, Crosstown Expressway, Uferstrassen …) und je Bezirk ein eigenes, gedrehtes und verzogenes Nebenstrassennetz mit Lücken (Narrows: enge Gassen). **Zweistöckige Strassen in der Stadt** (Park Row, Uferstrasse Ost): oben normaler Verkehr, 5,5 m darunter auf Höhe der Tiefgarage 1 (ca. 4,5 m licht) die untere Strasse (Lower Level) mit Obdachlosen und dem Eingang zum Club des Pinguins. **Hängebrücken** im Stil Williamsburg/Manhattan Bridge (Türme an den Ufern, ca. 62 m über der Fahrbahn, Tragseile), Fahrbahn auf Strassenhöhe: 3 über den Ostfluss (Highway, Nord, Süd), 2 über den Westfluss, 1 über den Nordkanal nach Norden (bei x -2424, Nicolas 2026-11-12, mit Zufahrt Norden); nach Arkham keine Brücke, sondern die **Arkham-Fähre** (Nicolas 2026-11-12) vom Fähranleger in den Narrows. Füllbauten stehen automatisch an den Strassen und in den Blöcken (nie auf einer Strasse) |
| G3 ✅ (2026-11-16) | **Gebäude-Vorlagen** | **Geschosshöhe immer mindestens 4,7 m** (wie das Erdgeschoss von Wayne Manor; Nicolas 2026-11-11), höher nur für Hallen wie Empfang/Lobby (Wayne Tower EG 9,4 m → ca. 67 Stockwerke). Wenige Vorlagen, mehrfach eingesetzt: Wolkenkratzer (Glas/Stein, Höhe nach Wohlstand), Bürohaus, Mehrfamilienhaus (Ziegel, Feuertreppen), Laden mit Wohnung darüber, Fabrikhalle, Lagerhalle. Innen leer |
| G4 ✅ (2026-11-16) | **Wohlstand reich → arm** | Jede Fläche bekommt einen Wohlstand 0..1 (Bezirke in der Karte, weich überblendet): Uptown/Zentrum hohe Türme, Westseite/Südstadt gemischt, Fabrikviertel, **The Narrows am Hafen** arm (kleine Häuser, Fabriken). Sinnvoll so: Armenviertel am Hafen ist typisch (Industrie, Lärm, billiger Boden) |
| G5 ✅ (2026-11-16) | **Seitengassen** | Im armen Viertel dichtes Gassennetz: Müllcontainer, Säcke, Wäscheleinen, Feuertreppen, Pfützen, Dampf aus Gullys |
| G6 ✅ (2026-11-16) | **Baustellen als Lückenfüller** | Nicolas 2026-11-12: Baustellen füllen die Lücken zwischen den Füllbauten (kein Rohbau, kein Kran): Erde mit Spuren, darauf Material (Kies, Sand, Ziegel auf Paletten, Betonplatten, Bohlen), ein paar Metallstangen (Bewehrung aus Fundamentstreifen, Bündel, Gerüstrohre), Baucontainer und Toilette, rundum Bauzaun-Gitter mit Tor und Absperrbaken. Vorlage `buildBaustelle` in `js/gotham/fuellbau.js` (beliebige Grösse), Beispiel in der Werkstatt. Dazu die 8 Plätze in der Karte; später nach und nach durch Gebäude ersetzbar |

### Brücken-Analyse Südbrücke (Harbor), 2026-11-12

- **Vorher:** bei z 1050 über den Ostfluss. Dort war der Fluss schon Meer, das Ostende lag im offenen Wasser, am Ostufer ging keine Strasse weiter. Auch die Nordbrücke endete am Ostufer ohne Strasse.
- **Jetzt:** Südbrücke bei z 800, ca. 440 m über dem Ostfluss, landet auf der Festland-Zunge südlich vom Highway. Die neue **East Shore Road** verbindet am Ostufer die Enden von Nord-, Highway- und Südbrücke. Die Harbor Road führt von der Südbrücke quer durch die Narrows bis zum Fähranleger der Arkham-Fähre.
- Der Hafen liegt an der Inselspitze direkt am Meer, Schiffe müssen unter keiner Brücke durch. Die Durchfahrtshöhe von 18 m bleibt deshalb unkritisch (die echte Williamsburg Bridge hat ca. 41 m).
- Abstand zur Highway-Brücke ca. 500 m.

## Phase 2 – Verkehr

| Nr | Was | Inhalt |
|----|-----|--------|
| V1 | **U-Bahn: 4 Ringlinien** | Nicolas 2026-11-12: **ein Zentrumsring** um den Wayne Tower und **drei Ringe drumherum** in den Lappen der Insel (Uptown im Nordosten, Westseite, Süden mit Südstadt/Narrows/Hafen). Jeder Ring ist eine Ringlinie mit **zwei Gleisen** (Züge im und gegen den Uhrzeigersinn, Vorbild Yamanote-Linie in Tokio). Jeder äussere Ring kreuzt den Zentrumsring an zwei **Umsteigestationen** (6 insgesamt). An jeder Umsteigestation **Gleisverbindungen mit Weichen** (4 Verbindungskurven): Züge fahren nicht nur im Kreis, sondern können dort auf den anderen Ring wechseln, in beide Richtungen (Nicolas 2026-11-12). So lassen sich auch Linien quer über mehrere Ringe fahren. Stationen auf der Höhe der Tiefgarage 2 (Bahnsteig 11 m unter der Strasse), Strecken dazwischen dürfen tiefer liegen. **Hauptbahnhof** am Zentrumsring (Osten, nahe Busbahnhof) mit **Abstellanlage**. Fahrende Züge. Graffitis in den Tunneln, eines „NBR“ |
| V2 ✅ (2026-11-16) | **Bus** | Bushaltestellen zwischen den U-Bahn-Stationen, 3 Linien (Ring innen, Nord-Süd, Manor-Express), ein fahrender Bus, **Busbahnhof** |
| V3 | **Taxi-Depot** | Halle/Hof, in dem die Taxis stehen, die nicht fahren (das bestehende Gotham Taxi als Vorlage) |
| V4 | Parken | Tiefgaragen-Etagen 5,5 m hoch wie bei Wayne Manor (Nicolas 2026-11-11). Tiefgaragen bei vielen grossen Gebäuden (Einfahrt als Rampe, innen nur bei ausgewählten befahrbar), 5 Parkhäuser |

## Phase 3 – Gebäude mit Bedeutung

Lage siehe Karte. Alle zuerst als leere Hülle (Vorlage + Schild), Innenräume nur wo genannt.

- **Wayne Tower** im Zentrum (ca. 320 m, logisch ca. 80 Stockwerke à 4 m). Befahrbare Tiefgarage (2 Ebenen) **neben dem Turm**; **direkt unter dem Turm ein geheimer Stock** (0 bis -8 m) (Vorbild `karten/planung/wayne-geheimstock-vorbild.png`: weite niedrige Halle, viele runde Pfeiler, runde Deckenlampen) mit dem Tumbler, weiteren Prototypen und Gadgets; darunter der Kanal-Hub (-3, siehe Phase 4).
- **Polizeipräsidium** mit Batsignal auf dem Dach (leuchtet nachts, schaltbar).
- **Arkham Asylum**: nach „Später“ verschoben (Nicolas 2026-11-12).
- **Hafen** mit Containerterminal, Kränen, Lagerhallen.
- Gericht, Kathedrale/Kirche, **Eventgebäude** (Spendengala, Hochzeit), 2 Museen.
- 3 Krankenhäuser, 2 Kinderheime, 3 Kinderkrippen.
- **American-Football-Stadion**, oben offen (kein Dach). Tribünen 3 Stockwerke hoch (14,1 m), Sitzreihen wie auf dem Foto von Nicolas: 0,4 m Stufenhöhe, 0,8 m tief, Kunststoff-Sitzschalen in Blautönen (Seitenansicht).
- **Wohnhaus mit Laden im Erdgeschoss** (Nicolas 2026-11-11): z. B. unten eine Pizzeria, darüber normale Wohnungen (alle Geschosse 4,7 m). Gilt genauso für Bäckerei, Kiosk, Waschsalon usw.
- **Banken:** 3 Grossbanken mit Tresorkellern (voller Tresore; Tresorkeller auf der Höhe der Tiefgarage 1, direkt daneben), 4 kleine Banken mit nur 3 Automaten, 12 Bankautomaten in der Stadt.
- **Hotels:** 2 Luxushotels, 3 Billighotels.
- **Läden:** 3 Juweliere, 2 Massschneider (teuer), 2 normale und 3 billige Kleiderläden, 2 Waffenläden.
- **Essen:** 6 Bars/Restaurants, 4 Billig-Fast-Food im armen Viertel.
- **Club des Pinguins**: Eingang an der unteren Strasse (-5,5 m) (Lower Level) der zweistöckigen Uferstrasse Ost, geht über mehrere Ebenen nach unten (Bar auf Höhe der Tiefgarage 1 direkt am Eingang, darunter Tanzfläche (-13,5 m) und Keller/VIP (-17,5 m); siehe Seitenansicht `gotham/schnitt.html`).
- 4 **geheime Drogenverstecke** im armen Viertel.
- **Freigegebene Ideen (Nicolas 2026-11-12, Details in `ideen.md`, noch nicht in der Karte):** Chemiefabrik, Feuerwehr (Wachen), Café, Bäckerei, Rathaus, Universität, Bibliothek, Wasserturm/Wasserwerk, Müllverbrennung und Schrottplatz, Blackgate-Gefängnis, Alte Oper/Theater, Zirkus/Rummelplatz, Zeitungsredaktion, Tankstellen mit Shop, Waschsalon/Pfandleihe/Tattoo/Barbier, Fitnessstudio/Boxclub, Tierheim, **Friedhof (Nicolas: unbedingt)**, Skatepark/Basketballplätze, Gewächshaus, Heliport, Lagerhäuser/Kühlhaus, Brauerei/Stahlwerk, Notunterkunft/Suppenküche.
- **Autohäuser** (echte Filialen der Fahrzeug-Kette aus dem Computer-Shop, Phase 7): billig (Fabrikviertel), teuer (Uptown), Militär (am Stützpunkt, vorerst weggelassen).

## Phase 4 – Untergrund

| Nr | Was | Inhalt |
|----|-----|--------|
| U1 | **Abwasserkanäle** | Ein zusammenhängendes Netz nur unter ausgewählten Hauptstrassen (nicht unter jeder Strasse; Liste `kanal.hauptsammler` in der Karte), begehbar, ca. 6 m hoch, Sohle 17 m unter der Strasse, gleicher Boden wie der Kanal-Hub; führt neben Club und U-Bahn vorbei, Rinne mit fliessendem Wasser, Stege. Wo ein Sammler die Insel verlässt, fällt er in einem Absturzschacht auf Wasserhöhe: **Auslass wie im Foto von Nicolas, nur grösser** (Nische in der Kaimauer): Betonstirnwand mit rundem Rohr (6 m) und Gitter davor (rostiger Stahlrahmen, quadratisches Gitter wie im ersten Foto), trichterförmige Flügelwände aus Pflastersteinen (14 m an der Wand, 36 m am Wasser, 24 m tief), gepflasterte Sohle bis ins Wasser, Betontreppe an einer Flügelwand |
| U1b | **Gullideckel und Nebensammler** | Unter den Gullideckeln liegen **Nebensammler**: beginnen direkt unter dem Gullideckel (Scheitel ca. 1,2 m unter der Strasse), 3 m hoch, damit man **zu Fuss und mit dem Batpod** überall durchkommt, fallen im Bogen mit höchstens ca. 12 % Gefälle und münden seitlich auf Bodenhöhe in den Hauptsammler – das Wasser fliesst dorthin (Nicolas 2026-11-11, Skizze). Nicht unter jeder Strasse: nur unter Nebenstrassen, die an einem Hauptsammler enden, davon jede zweite, und nur die letzten 150 m vor der Einmündung (`kanal.neben`). Gullideckel alle ca. 70 m auf Haupt- und Nebensammlern, öffnen nur mit **Spezialwerkzeug (Gullihaken)** aus dem Inventar (S1), darunter Leiter. Detailbild in der Seitenansicht |
| U2 | Übergänge | Von den U-Bahn-Tunneln kommt man an 4 Stellen in die Kanäle |
| U3 | **Kanal-Hub unter dem Wayne Tower** | Grösster Teil des Netzes, **direkt unter dem geheimen Wayne-Stock** (der Tumbler steht genau darüber); dort die **Basis der Bösen** als runde, hohe Halle (Vorbilder `karten/planung/schurkenbasis-vorbild-*`: Pfeiler rundum, Stahlstege auf mehreren Ebenen, Wasserfall aus Abwasser in einen gemauerten Kanal): Waffen unter Planen, herumliegende Waffen, Tisch mit Computer, Boxsack, Gitterboden, teils mit fliessendem Abwasser darunter |

## Phase 5 – Geheimbasis im Container

Ein ganz normaler 20-Fuss-Seecontainer am Ostufer (Nicolas 2026-11-12: x -1470 / z 181) (Foto von Nicolas: blau, Wellblech, zweiflügelige Tür mit Verriegelungsstangen, **keine Fenster**; 6,06 x 2,44 x 2,59 m, innen ca. 5,9 m lang) ist ein **Aufzug** (fährt samt Auto hinunter). Unten eine flache, weite **Halle** auf Höhe der Tiefgarage 1 (Boden 5,5 m unter der Strasse, ca. 4,7 m hoch), Vorbild Foto von Nicolas: Sichtbetonwände, **die ganze Decke ein Raster aus Lichtpaneelen**, glatter Betonboden, hinten Reifenstapel und Werkbank.
Batmobil in der Mitte, **Anzug fährt aus dem Boden**, **Motorrad und Batpod fahren aus der Wand**, Decke aus Lampen, Computer, **aufklappbare Wand** mit Waffen und Gadgets, **Geheimwand mit Tresor** (Goldbarren, Bargeld). Alle Mechanismen als Tore nach der Regel „Tore anzielen“.

## Phase 6 – Militär (vorerst weggelassen)

Nicolas 2026-11-12: Für die Planung jetzt nicht wichtig, aus der Karte entfernt (Stützpunkt, Zufahrt, Nordkanal-Brücke, Militär-Autohaus). Später wieder aufnehmen:

- **Militärstützpunkt ausserhalb der Stadt** (nördlich, über eine Zufahrt erreichbar): Kaserne, Hangars, Fahrzeughalle, Militär-Autohaus.
- Zufahrt über die Nordkanal-Brücke (Verlängerung der Uptown Avenue).
- Militärfahrzeuge und weitere Waffen aus den Notizen 18.11.2026: siehe Phase 11, N51 und N52.

## Später (vorgemerkt, noch nicht in der Karte)

- **Arkham-Insel** (**geplant 2026-11-23** auf der Planungskarte: bei ca. -3450 / 1900, ca. 840 x 600 m, 1,1 km vor den Narrows, Asylum mit Hauptbau, Hochsicherheit, Verwaltung, Werkstatt und Mauer, Autofähre von der Harbor Road; Daten `GOTHAM.arkham`, `arkhamFaehre`; im Spiel noch nicht) (Nicolas 2026-11-12: wie die Militärinsel erst später, aus der Karte entfernt): Arkham Asylum auf eigener Insel vor der Küste, nur mit der **Arkham-Fähre** erreichbar (Autofähre, Anleger in den Narrows und auf Arkham; vorher Insel bei ca. -3340 / 1800).
- **Militärinsel im Osten** (**geplant 2026-11-23** auf der Planungskarte als "Fort Graystone" (Name Vorschlag): nach Nicolas Zeichnung im Meer südöstlich von Gotham (x -950..4110, z 3600..6640), ca. 5 x 3 km mit Bucht nach Südwesten, Landebahn 2,6 km, Rollweg, vier Hangars, Tower, Hafen mit Pier; Daten `GOTHAM.militaerinsel`; im Spiel noch nicht) (Nicolas 2026-11-11: erst später, vorerst weglassen): im Meer, per Boot/Flug, Landebahn, Hangars, Hafen. Der Kampfjet bekommt dort seinen Platz (statt Hauptstrasse; entschieden, Nicolas 2026-11-12).
- **Kameras (S5)**: später (Nicolas 2026-11-12).

## Phase 7 – Wayne Manor und Batcave

- Batcave: weitere geheime Dinge (Vorschläge zur Auswahl vor dem Bau), **Hangar-Fläche vergrössern**.
- **U-Boot** in der Cave, **Meer tiefer** machen (damit U-Boot und grössere Boote passen; betrifft Höhlenwasser, Wassertunnel, Küste – Rückfrage), **Schnellboot**.
  - Stand 2026-11-11 (Nicolas: Meeresgrund bei Wayne Manor wird für U-Boote später ohnehin tiefer): Meer und Höhlenwasser Welt -34, Meeresgrund am Fuss der Manor-Klippe Welt -38 (nur ca. 4 m Wasser), weiter draussen ca. -47; Gotham-Flussgrund 12 m unter dem Wasser (Welt -46, im Schnitt -43 m unter der Strasse). Beim Vertiefen Meer, Bucht, Wassertunnel, Höhlensee und Gotham-Flüsse zusammen planen (U-Boot soll von der Batcave bis in die Flüsse kommen); Zieltiefe noch offen.
- **Inneneinrichtung der Mansion** (Raum für Raum).
- **Klavier mit Geheimcode**: richtige Tonfolge spielen → geheimer Aufzug öffnet sich.

## Phase 8 – Fahrzeuge

- **Tumbler 2.0** – drei eigene Entwürfe, inspiriert von den Stilrichtungen „Affleck“, „Pattinson“ und „Arkham“ (Muscle-Car-Panzer, Strassen-Muscle-Car, futuristisch) – **keine Film-Nachbauten** (eigene Regel).
- **Corvette** (Nicolas 2026-11-12: mit „Chevrollette co“ war einfach eine Corvette gemeint; stilisiert, ohne Logos) – nicht dringend, irgendwann oder ganz am Ende.
- Bus, U-Bahn-Zug, U-Boot, Schnellboot (siehe oben), **Autofähre** nach Arkham.

## Phase 9 – Spielsysteme

| Nr | Was | Inhalt |
|----|-----|--------|
| S1 | **Inventar mit Hotbar** | Leiste unten (wie Minecraft/Schedule I), Tasten 1-9, Plätze für Gegenstände, Waffen, Kleider, Goldbarren, **Munition** (stapelbar) |
| S2 | **Zielfunktion bei Waffen** | Rechte Maustaste zielen (Kamera näher, Fadenkreuz). Entschieden: mit Waffe in der Hand öffnet Rechtsklick keine Tore und steigt nicht ein (Slot wechseln). Linksklick wird frei für Aktionen (statt Maus fangen). |
| S3 | **Kontostand** | Geld als eigener Zustand (lokal gespeichert), Schnittstelle so gebaut, dass er **später mit Supabase** verbunden werden kann (Anmeldung und Datenbank erst dann; Datenschutz/Kosten vorher klären) |
| S4 | **Computer/Handy-Browser** | Wie das Handy-Internet in GTA V: Bildschirm im Spiel mit Seiten, darunter der **Fahrzeug-Shop** mit drei Händlern (billig, teuer, Militär). Gekauftes Fahrzeug wird geliefert; die Händler gibt es auch als Gebäude in Gotham |
| S5 | **Kameras** | **Später** (Nicolas 2026-11-12). Noch unklar: Überwachungskameras in der Stadt (auf dem Batcomputer ansehen) oder Kamera-Ansichten für den Spieler. |
| S6 | **Eigene Figuren** | Später: personalisierbare Spielfigur, Kleider wirklich anziehen (braucht ein Figurenmodell mit Skelett; grosser eigener Schritt) |

## Stand der alten Notizen (2026-11-17)

Gebaut: Gotham mit Polizei und Batsignal, Hafen, Wayne Tower mit geheimem Stock, Container-Geheimbasis (Tumbler, Anzug aus dem Boden, Motorrad und Batpod aus der Wand, Lichtdecke, Computer, Waffenwand, Tresor), Kanalnetz mit Schurkenbasis unter dem Wayne Tower, U-Bahn mit Graffiti NBR und Abstellanlage, Bus und Busbahnhof, Taxi-Depot, Parkhäuser und Tiefgaragen, Baustellen-Vorlage, Seitengassen, Casino, Kirche, Gericht, Stadion, Krankenhäuser, Krippen, Bankautomaten; S1 Inventar mit Hotbar und Munition, S2 Zielen und Waffen, S3 Kontostand (Supabase später), S4 Handy-Browser mit Fahrzeug- und Waffenläden; Tag-Nacht; U-Boot, Schnellboot, Meer tiefer.
Als Gebäude (innen leer) stehen auch: Club des Pinguins, Grand Ballroom (Events), 3 grosse und 4 kleine Banken, Hotels teuer und billig, Juweliere, Massschneider, Kleiderläden, Bars, Restaurants, Fast Food, Fabriken, Museen, Waffenläden, Autohäuser. Ladeweite und Lautstärke werden schon gespeichert (localStorage wm-range, wm-vol). Noch offen aus den alten Notizen: Tumbler 2.0 (drei Entwürfe), Corvette, Arkham-Insel mit Fähre, Militärstützpunkt und -insel, Klavier mit Geheimcode, Inneneinrichtung der Mansion, weitere geheime Dinge und grösserer Hangar in der Cave, Kameras (S5), eigene Figuren (S6), Obdachlosenlager unter der Brücke und Drogenverstecke (in der Karte, noch nicht gebaut), Tresorkeller in den grossen Banken und 3 Automaten in den kleinen, coolerer Ladebildschirm getrennt für Handy und PC, Bankautomaten-Modell an allen 24 Standorten (PLAN-BANKAUTOMAT A4). Nicht Batverse: "Rampe und Polytrack game", "VS Code mit Live Server, Vite, CodeSandbox/StackBlitz zum Testen von Bauteilen" (Werkzeuge).

## Phase 10 – Notizen 17.11.2026

| Nr | Was | Stand |
|----|-----|-------|
| N1 | ✅ Gebäude 2026-11-19 (BS-01, Handelssaal begehbar) · **Börse**, Aktienhandel (Wayne Enterprises, Autohauskette usw.). Vorlage für einen begehbaren Handelssaal (Nicolas 2026-11-17, Filmbild): `karten/planung/boerse-vorbild-handelssaal.webp` – grosser Saal mit Säulen, achteckige Handelsposten mit Bildschirm-Kränzen und Leuchtdach, Händlertische mit vielen Monitoren, Kurstafeln oben an den Wänden, Gedränge, Papier am Boden. Bild nur lokal (Filmstandbild, nicht ins öffentliche Repo) | offen – braucht Kursmodell und Seite im Web (Kurse im Laptop schon da) |
| N2 | **Geldwäsche**: bargeldintensive Betriebe, Immobilien, Kunst, Gold, Luxusgüter, Kryptowährungen | offen – Idee, Ablauf mit Nicolas klären |
| N3 | **Geld- und Gefangenentransporte** (fahrende Transporter) | ✅ fahren 2026-11-19 (2 Geld, 1 Gefangene, auf Buslinien-Wegen); Überfall gebaut 2026-11-19 (Brechstange/Sprenggas); Polizei offen |
| N4 | Casinos | ein Casino steht (BS-02); weitere offen |
| N5 | **Laptops in der Werkstatt**: wie der Bankautomat, aber anderes UI. Zwei Laptops nebeneinander mit verschiedenem Gehäuse, gleiche Software; nicht jeder hat jede App. Benutzername schon eingetragen; manche entsperrt, manche ohne, manche mit Passwort. Apps: **Web** (Browser mit angehefteten Seiten wie GTA V: Autohändler, Waffen, Börse, Bank, Immobilien – überall schon angemeldet; eigene Immobilien mit Wert), **Kontakte** (Polizei, Taxi, Krankenwagen, Feuerwehr anrufen), **E-Mail**, **Karten**; weitere Apps später | **gebaut 2026-11-17** in der Werkstatt (PLAN-LAPTOP.md L1-L3); im Spiel aufstellen offen |
| N6 | **Granaten** als Werkzeug | gebaut 2026-11-19 (Handgranate, Gotham Arms) |
| N7 | **Autoschlüssel**: im Autohaus hinten in einem Schlüsseltresor | offen |
| N8 | Jeder Gegenstand: **2D im Inventar, 3D in der Hand und ausserhalb** | ✅ 2026-11-19: alle Gegenstände 3D in der Hand (tresor.js HAND3D); 3D ausserhalb (liegend in der Welt) noch offen |
| N9 | **Generalschlüssel/Hacktool** für Batman: jede Tür öffnen, jedes Fahrzeug stehlen | teilweise 2026-11-19: GateBreaker-Stick hackt Tresore; Türen/Fahrzeuge offen (hängt an N7) |
| N10 | Batarang flog durch Gebäude, soll abprallen (Gebäude, Fahrzeug, Baum) | **gebaut 2026-11-17** |
| N11 | Bankautomat direkt beim Wayne Tower | **gebaut 2026-11-17** (neues Modell auf dem Vorplatz) |
| N12 | Item zum Ein-/Ausschalten des Batsignals (Bat-Knopf) | **gebaut 2026-11-17** |
| N13 | ✅ gebaut 2026-11-19 (Präsidium-Zufahrt) · **Keilsperren** (hydraulische Strassensperren, engl. *wedge barrier* / Road Blocker; Nicolas 2026-11-17, Filmbild Wall Street, Vorlage `karten/planung/keilsperre-vorbild.webp`): Stahlkeile im Boden quer über die Fahrbahn, fahren hoch (z. B. vor Börse, Grossbank, Gericht, Polizei). Schräge Vorderseite = Rampe: mit Motorrad/Batpod springt man darüber, Autos prallen an der steilen Kante ab (Stoss, Schaden, stehen bleiben), schwere Fahrzeuge (Tumbler, Panzer) kommen evtl. drüber. Dazu Absperrböcke und Pylonen. Idee: ein-/ausfahrbar (Rechtsklick, Alarm, Polizeieinsatz) | offen |
| N14 | **Abfahrt in eine untere Strasse unter einer Hochstrasse** (Nicolas 2026-11-17, Filmbild, Vorlage `karten/planung/unterstrasse-abfahrt-vorbild.webp`): breite Strasse unter einem Hochstrassen-Deck auf Betonpfeilern; die Decke ist dunkel mit Reihen von Leuchtstoffröhren (grünlich-weiss), an der Kreuzung Ampeln und Fussgängersignale; der linke Fahrstreifen taucht als Rampe nach links in eine untere Ebene ab, rechts geht es ebenerdig weiter ins Helle. Abgleich mit dem Bestand: zweistöckige Strassen und Rampen gibt es schon (gotham-unterstrasse.js, Wayne Circle, Park Row); fehlt: Leuchtröhren unter dem Deck, Ampeln/Fussgängersignale, Kreuzung unter der Hochstrasse, die Rampe seitlich als Abzweig statt mittig | teilweise 2026-11-19: Leuchtröhren und Ampeln gebaut; Rampe seitlich vorerst weggelassen (Nicolas 2026-11-20) |
| N15 | **Lichter aus und Nachtsichtbrille** (Nicolas 2026-11-17, nur als Idee): Batman kann in Tunneln, Kanälen, U-Bahn, Tiefgaragen und Gebäuden alle Lampen eines Bereichs ausschalten (z. B. Gadget im Inventar oder Rechtsklick an einem Sicherungskasten; Lampen-Materialien und Lichter dunkel, nach einer Zeit wieder an). Dazu eine Nachtsichtbrille als Gegenstand (Taste oder Hotbar): grünliches, helleres Bild mit Rauschen und Vignette (Nachbearbeitung oder Nebel/Belichtung anpassen), Wärmequellen/Personen heben sich ab. Zusammen: Gegner sehen im Dunkeln nichts, Batman schon | teilweise 2026-11-19: Sicherungskästen in den unteren Strassen (Strom 90 s aus); Kanäle, U-Bahn, Tiefgaragen offen |

## Phase 11 – Notizen 18.11.2026

Die alten Notizen in derselben Liste sind gegen "Stand der alten Notizen" und Phase 10 abgeglichen: neu sind nur die Punkte unten. Rückfragen dazu: `OFFENE-FRAGEN.md` 33–42.

**Gegenstände und Behälter**

| Nr | Was | Stand |
|----|-----|-------|
| N16 | **Bat-Knopf in 3D** in der Hand, eher wie ein Funkgerät oder eine Fernbedienung mit einem Knopf | gebaut 2026-11-18 |
| N21 | **Aufnehmen mit Kreis**: linke Maus auf einem Gegenstand halten, ein Kreis um den Zielpunkt füllt sich, voll = aufgenommen (Geld, Goldbarren, Koffer). Für Behälter ersetzt durch N22 | ✅ Koffer (2026-11-18); Geld und Goldbarren am Boden 2026-11-19 (beuteAdd) |
| N22 | **Behälter-Inventar per Rechtsklick** (Tresore, Koffer, Waffenwand): öffnet ein Fenster mit den 2D-Plätzen des Behälters, Gegenstände einfach hinein- und herausziehen wie im Inventar. Nur von vorne, nur aus der Nähe, nur wenn offen (zu = kein Zugriff) | **gebaut 2026-11-18** (inventar.js `invBox`); Tresore, Koffer, Mülleimer folgen |
| N23 | **Tresore**: verschliessbar, mehrere Sicherheitsstufen und Varianten (verschieden gross, sehr sichere mit grösserer Tür, aber nicht riesig), aufbrechen oder aufsprengen je nach Stufe. Werkzeuge als Gegenstände 2D/3D: Brechstange, explosives Gas, Feuerzeug. In der Werkstatt einen Tresor beim Tisch mit den Laptops. Vorschlag der Stufen siehe `OFFENE-FRAGEN.md` 34 | **gebaut 2026-11-18** in der Werkstatt (5 Stufen, `gotham/tresor.js`); im Spiel: Casino (Stufe 3) und Geheimbasis (Stufe 5) **2026-11-18**; Banken offen (innen leer, Tresorkeller eigener Schritt) |
| N24 | **Goldbarren und Geldstapel in 3D** überarbeiten (eigener Schritt) | gebaut 2026-11-18 (auch einzelne Scheine) |
| N25 | **Batarang-Etui wird ein Koffer**: schwarzer Akten-/Geldkoffer, aufnehmbar (Kreis), zweite Variante mit Geld. Als Gegenstand in der Hand zu; im Inventar zeigt der Tooltip keinen Inhalt. 2D und 3D | **gebaut 2026-11-18** (koffer.js; Bargeld im Koffer als Betrag) |
| N26 | **Mülleimer** in der Werkstatt: öffentlicher Mülleimer, Papierkorb, evtl. eine dritte Variante (z. B. Container). Wie man Gegenstände loswird und ob man sie bis zur Leerung wieder herausnehmen kann: brainstormen (`OFFENE-FRAGEN.md` 35) | **gebaut 2026-11-18** in der Werkstatt (muell.js); im Spiel 2026-11-20 (22 Eimer bei Bankautomaten, Fast Food, Bars) |
| N27 | **Waffenwand in der Werkstatt** (hinter dem Tisch) mit allen bisherigen Waffen, Rechtsklick = Behälter-Inventar (N22) | **gebaut 2026-11-18** |
| N28 | **Nachtsichtbrille** (Militär) als Gegenstand 2D/3D; anziehen (Ausrüstungsplatz wie in Minecraft?) -> grüne Sicht mit Rauschen. Ersetzt die Brille aus der Idee N15 | **gebaut 2026-11-18** (nachtsicht.js, Platz Kopf, Taste B) |
| N33 | **Zigaretten** als Gegenstand | gebaut 2026-11-18 |
| N34 | **Skateboard** wie in Schedule I: Rechtsklick halten, bis der Kreis um die Maus voll ist, dann Wechsel in die Ansicht von hinten auf dem Board; W beschleunigt, deutlich schneller als zu Fuss | **gebaut 2026-11-18** (skateboard.js, Ersatzfigur bis N35) |
| N36 | **Fidget Spinner** als Gegenstand, Rechtsklick dreht ihn | gebaut 2026-11-18 |
| N39 | **USB-Sticks**, zuerst 3 verschieden aussehende, mit eigener Software/Daten; in Computer, Laptop oder Server einstecken | Laptop gebaut 2026-11-18 (Computer/Server offen) |

**Bankautomat, Casino, Werkstatt**

| Nr | Was | Stand |
|----|-----|-------|
| N17 | **Bankautomat 3D**: die zwei schwarzen Striche links neben dem Bildschirm sind falsch, gemeint sind Kartenschlitz und Geldausgabe. Bildschirm grösser, die Schlitze darunter | gebaut 2026-11-18 |
| N18 | **Bankautomat aufbrechen**: beim Beschuss mit einer Waffe ca. 20 s ununterbrochen Geldscheine aus dem Schlitz (Animation), dazu eine zerstörte 3D-Variante. Später aufbrechen, zerstören, manipulieren | Beschuss gebaut 2026-11-18; mit Werkzeug 2026-11-20 (Brechstange, Sprenggas); manipulieren offen |
| N19 | **Jeton-Automat einzeln in der Werkstatt** (Bargeld gegen Jetons) | gebaut 2026-11-18 |
| N20 | **Spielautomaten grösser** (wirken zu klein) | gebaut 2026-11-18 |
| N29 | **Neue Casino-Automaten**, alle mit Jetons, Knöpfe im Jeton-Design: **Crash** (Flugzeug steigt, Faktor wächst, rechtzeitig auszahlen, sonst Absturz = Einsatz weg), **Mines** (ca. 30 verdeckte Felder mit Diamanten und Bomben, Einsatz und Anzahl Bomben selbst wählen, jeder Diamant erhöht den Gewinn, mehr Bomben = mehr Wert je Diamant, Bombe = verloren), **Daily Spin Wheel** (Glücksrad einmal am Tag, wie GTA V). Roulette bleibt. Weitere Ideen: `IDEEN-CASINO.md` | **gebaut 2026-11-18** in der Werkstatt und im Casino (casino-spiele.js) |
| N30 | **Börse auf dem Laptop** wie in GTA V | teilweise – "Gotham Stock Exchange" mit 8 Aktien, Depot, Kauf/Verkauf ist im Laptop gebaut (2026-11-17); Ausbau offen (`OFFENE-FRAGEN.md` 36) |
| N31 | **Neues, realistisches Casino in der Werkstatt** nach Recherche echter Casinos (Grösse, Aufteilung, Aussehen) | gebaut 2026-11-18 (werkstatt/casino-real.js) |
| N37 | **Waffenshop in der Werkstatt** grösser, direkt daneben ein viel grösserer | gebaut 2026-11-18 (nur Werkstatt) |
| – | Regel: alles, was neu einzeln gebaut wird, beim Tisch in der Werkstatt aufstellen, wo jetzt die Laptops stehen | Regel |

**Handy und Apps**

| Nr | Was | Stand |
|----|-----|-------|
| N32 | **Zwei Handys** (Gaming-Handy von Wayne Enterprises, Büro-Handy einer anderen Firma), als Gegenstand 2D/3D. In der Hand Rechtsklick = Handy unten rechts (wie GTA V, Fenster wie beim Laptop), Pfeiltasten und Enter wählen Apps. Browser: Handy dreht quer und füllt den Bildschirm; andere Apps (Kontakte usw.) bleiben hochkant unten rechts | **gebaut 2026-11-18** (handy.js, Spiel und Werkstatt) |
| N40 | **Dating-App** auf dem Handy (Aufbau echter Apps recherchieren, eigene bauen) | gebaut 2026-11-18 (Gotham Hearts) |
| N41 | **Eigenes Hintergrundbild** für Handy und Laptop hochladen, stark verpixelt gespeichert (Speicher sparen) | gebaut 2026-11-18 |
| N49 | **Musik-App** wie Spotify (ohne Werbung) mit eigenen Songs von Nicolas; Handy weg = kleine Anzeige mit vor, zurück, Pause, schliessen | offen – wartet auf die Dateien (`OFFENE-FRAGEN.md` 40) |

**Waffen, Fahrzeuge, Bewegung**

| Nr | Was | Stand |
|----|-----|-------|
| N44 | **Greifhaken**: cooleres 2D-Symbol, neuer Name (`OFFENE-FRAGEN.md` 39), 3D-Modell, nur Batman (in keinem Laden; ist es auch heute nicht). Zielhilfe wie bei der Rauchbombe (wie weit er reicht), schiesst ein Seil mit 3D-Haken und zieht es wieder ein | gebaut 2026-11-18 (Symbol, 3D, Zielhilfe, Seil mit Haken); Name offen (Frage 39) |
| N45 | **Löschfahrzeug**: Zielhilfe wie bei der Rauchbombe (wie weit der Strahl reicht) | gebaut 2026-11-18 |
| N46 | **Polizei-Helikopter** und **Polizei-Jeep** (Pickup mit offener Ladefläche) | gebaut 2026-11-18 |
| N47 | **Drift** für Landfahrzeuge (Taste in `CLAUDE.md` eintragen) | gebaut 2026-11-18 (Taste Q) |
| N48 | **Gleitumhang**: Batman gleitet nach einem Sprung in die Tiefe in einem bestimmten Winkel | gebaut 2026-11-18 |
| N50 | **Batarang-Flugbahn**: in der Mitte steigt er plötzlich viel höher, dann kommt er zurück – korrigieren | **behoben 2026-11-18** |
| N51 | **Weitere Waffen**: G36, G36C (Karabiner), AKM, MP7, MG34, weitere Maschinengewehre und Maschinenpistolen | gebaut 2026-11-18 (G36, G36C, AKM, MP7, MP5, MG34) |
| N52 | **Militärfahrzeuge** (zu Phase 6): Kampfpanzer Leopard (gibt es), Transporthelikopter Cougar, leichter Transport- und Schulungshelikopter, Kommandofahrzeug Piranha I, Sanitätsfahrzeug Piranha I, geschütztes Mannschaftstransportfahrzeug Duro IIIP, Panzerjäger 90 (Piranha I), offensiver Drohnen-Panzer (Nicolas: "Minotaurus"), Aufklärungsdrohne Northrop Grumman RQ-4 | gebaut 2026-11-18/19: Piranha I (Kommando, Sanität, Panzerjäger 90), Duro IIIP, Cougar, Schulungshelikopter, Minotaurus (eigener Entwurf), Aufklärungsdrohne (kreist über Gotham); erledigt 2026-11-19: Minotaurus zielt bis 60° hoch (`gunMax`); vorher: (Nicolas 2026-11-19: "soll auch leicht höher zielen können usw." – Rohr heute für alle Türme fest auf höchstens 0,6 rad ≈ 34° nach oben begrenzt, fahren.js und Werkstatt; Vorschlag: eigene Grenze je Spec, z. B. `gunMax`), Hubschrauber-Standort im Spiel (Frage 52), Drohne steuern (Frage 54) |

**Figuren, Akten, Ideen**

| Nr | Was | Stand |
|----|-----|-------|
| N35 | **Spielfiguren** anfangen, einfach gebaut wie in Schedule I. Grosse Aufgabe: Fahrzeuge und Gebäude müssen evtl. an die Figurengrösse angepasst werden | Plan `PLAN-FIGUREN.md`, F1 (Modell, Animation) gebaut 2026-11-18 |
| N38 | **Personalakte** des Spielers: Waffenlizenzen in Stufen, Strafregister, Fahrausweis usw. Online-Datenbank-Software nur auf Computern der Polizei und bei Batman; die eigene Akte jederzeit ohne Gegenstand ansehen. Später Personen mit Akten (auch Joker, Bane, Pinguin). Ideen: `IDEEN-AKTE.md` | eigene Akte gebaut 2026-11-18 (Taste J); Datenbank-Software und Personen offen |
| N42 | Idee: **Innenräume erst beim Betreten laden**, Module (z. B. gleiche Hotelzimmer), hinter geschlossenen Türen weniger laden | Idee |
| N43 | Idee: **eigene Geräusche in Gebäuden** (z. B. im Casino Spielgeräusche und Klingeln) | teilweise 2026-11-19: Casino (ui/geraeusche.js); 2026-11-20 Garagen, Basen, Kanal, Waffenläden |

## Phase 12 – Notizen 20.11.2026

| Nr | Was | Stand |
|----|-----|-------|
| N53 | **(geplant 2026-11-23: grosse Häfen jetzt Port Westfield und Eastport Harbor, in Gotham nur die Gotham Marina, in 3D gebaut – siehe Häfen und Flughäfen unten)** **Hafen neu planen, viel grösser, mit Docks** (Nicolas 2026-11-20: "Hafen will ich später nochmal anpassen und neu planen – soll viel grösser werden mit Docks"; Luftbild eines grossen Containerhafens als Vorbild, nur im Chat): mehrere Hafenbecken mit langen Kais, viele Containerbrücken je Kai, grosse Containerlager in Blöcken, Bahngleise mit Güterzügen am Rand, Lkw-Abfertigung, Lagerhallen, mehrere Schiffe am Kai | offen – zuerst auf der Planungskarte planen (hängt an N54) |
| N54 | **Ganze Welt als riesige Insel** (Nicolas 2026-11-20: "das Ganze soll eine riesige Insel werden (auch Festland); Festland soll nach oben hin schon mal ohne Bäume einfach mal so in Kacheln gebaut werden und drumherum Wasser – erst aber in der Planungskarte planen"): Gotham und das Festland zusammen als eine Insel mit Meer rundherum; das Festland nach Norden erweitern, zuerst nur Gelände in Kacheln (ohne Bäume); Umriss, Grösse und Küste zuerst auf der Planungskarte (gotham/index.html, daten.js) festlegen | Entwurf auf der Planungskarte 2026-11-20 (gotham/daten.js `welt`, Ebene "Insel-Welt"): ca. 24,2 x 16,0 km, ca. 177 km² (nach Nicolas 2026-11-20 in der Mitte waagrecht geschnitten und 3 km höher gezogen, dann links und rechts je 3 km breiter, abgerundet, dann nach dem Vorbild Madagaskar mit Buchten, Kaps, Inselchen und Flachwasser-Saum natürlicher und dann zackiger gemacht, dann nach Skizze im Südosten erweitert; im Kreis der heutigen Welt gilt die Spiel-Küste, das Meer südöstlich der Manor bleibt als grosse Bucht); Südküste wie heute, neue Küste im Westen, Norden und Osten so, dass die ganze heutige Spielwelt (Kreis 4,3 km um die Manor) drin liegt; neu ist das Land ausserhalb (schraffiert), vor allem Festland Nord über dem Westkanal. Bauschritte siehe unten "Insel-Welt", Fragen OFFENE-FRAGEN 59 |

### Insel-Welt: Bauschritte (Vorschlag, N54)

| Schritt | Was |
|---------|-----|
| I1 | Planung auf der Planungskarte (Umriss, Grösse) – **Entwurf steht**, wartet auf Nicolas (OFFENE-FRAGEN 59) |
| I2 | **gebaut 2026-11-23** – Spielwelt grösser: `LIMIT_WORLD` und Kachel-Reichweite bis an die neue Küste, Meer rundherum bis zum Weltrand (Wasserfläche, Meeresgrund), Küste als Strand bzw. Steilufer |
| I3 | **gebaut 2026-11-23** (Berge nur in Gebirgszügen, Küste Steilufer oder Sandstrand) – Festland Nord, West und Ost: nur Gelände in Kacheln (gleiche Höhenformel wie heute, an der Kreisgrenze nahtlos), ohne Bäume, ohne Strassen und Gebäude; Brücken über den Westkanal kommen später |
| I4 | später: Strassen, Orte, Bäume; Hafen neu (N53) an der Südspitze bzw. an der neuen Küste |

### 2. Militärbasis, Zugnetz, Panzer-Transport (Nicolas 2026-11-23, Punkt 6096/3866)

"Hier soll eine 2te kleinere Militärbasis hin, die an ein Zugnetz angekoppelt ist, welches über die ganze Insel geht – mit Transporthelikoptern soll man dann von der Insel Panzer nach dort und zurückfliegen können und auch Panzer mithilfe von Zügen über die Insel transportieren können."

Entwurf auf der Planungskarte steht (gotham/daten.js `militaerbasis2`, `zugnetz`; Ebene "Zugnetz"). Im Spiel noch nichts. Schritte:

| Schritt | Was |
|---------|-----|
| M1 | **Planung 2026-11-23** – Camp Ironwood (1,3 x 0,76 km an der Südostküste gegenüber Fort Graystone): 4 Heliplätze, Heli-Hangar, Werkstatt, Panzerhalle mit Abstellplatz, Kasernen, Kommando, Tanklager, Wachturm, Verladebahnhof mit 2 Ladegleisen und Kopframpe. Zugnetz "Gotham Island Railway": Hauptlinie Westfield – Northgate – Eastport – Southcliff (ca. 22 km), Stichstrecke in die Basis (ca. 4,4 km), Zweig Gotham North Junction am Rand der heutigen Welt (ca. 2,8 km); Strecken per Wegsuche über Land, ausserhalb der Manor-Welt |
| M2 | Fort Graystone und Camp Ironwood im Spiel bauen (Gelände eben, Gebäude, Heliplätze, Panzer und Cougar abgestellt) – **Gelände von Fort Graystone (und Arkham) gebaut 2026-11-23**, Gebäude noch nicht |
| M3 | Panzer per Heli: gibt es schon (Cougar, Seilwinde H hängt jedes Fahrzeug ein); prüfen, ob der Cougar den Panzer tragen darf (Gewicht/Tempo), Heliplätze als Landepunkte |
| M3b | **Zugnetz neu nach Nicolas' Zeichnungen (2026-11-23, Planungskarte):** Nord- und Südlinie, Kane-Tunnel (2,3 km) mit Weichen ohne Bahnhof, Hafenschleife Eastport, Strecke Camp Ironwood – Southcliff Harbor – Nordlinie; Gebirge **Kane Range** (im Spiel als Gelände gebaut 2026-11-23) |
| M4 | Gleise im Spiel: Bahndamm, Schienen, Schwellen, Bahnhöfe, Brücken/Einschnitte im Festland-Gelände (Kacheln) |
| M5 | Güterzug: Lok und Flachwagen fahren nach Fahrplan (wie die U-Bahn, gotham-ubahn.js), Halt an allen Bahnhöfen |
| M6 | Panzer verladen: über die Kopframpe auf einen Flachwagen fahren, dort festmachen (fährt mit dem Zug mit), am Ziel wieder herunter; selbst mitfahren wie in der U-Bahn |

### Häfen und Flughäfen (Nicolas 2026-11-23, Entwurf auf der Planungskarte)

Gotham Marina (nur ein kleiner Bootshafen mit 4 Stegen neben dem heutigen Containerterminal; Nicolas 2026-11-23: "Hafen bei Gotham viel zu hässlich und zu gross … ganz klein, Harbour und Westfield grösser"), Eastport Harbor (gross: 3 Docks, 6 Kräne, Containerlager, Yachthafen mit Mole, Fähre), Southcliff Harbor (mittel, 2 Docks, Yachthafen, Kräne), Marinehafen Fort Graystone (3 Piers, Bootshalle), Corsair Ferry Terminal (Fähre nach Eastport Harbor, 10,6 km, und 3 Bootsstege), Port Westfield in einer neuen Bucht der Westküste (grösster Hafen: 5 Docks, ca. 28 Kräne, grosses Containerlager, Hafenbahn; Bucht 2026-11-23 überarbeitet: ca. 2,6 km breit, 950 m tief, weiche Schultern). Gotham International Airport (2 Pisten 3,2 und 2,6 km, Terminal, Vorfeld, Frachthalle, Tower, Parkplätze, Bahnhof der Flughafenlinie ab Westfield), Corsair Airfield (Graspiste 900 m, 3 kleine Flugzeughallen, Fliegerclub). Daten: `haefen`, `faehreCorsair`, `flughaefen` in gotham/daten.js. Im Spiel: die Bucht (Küste der Insel-Welt) und die **Gotham Marina in 3D** (2026-11-23, js/gotham/gotham-marina.js); alle anderen Häfen und Flughäfen nur auf der Planungskarte. Ersetzt die Planung von N53 (Hafen neu, viel grösser, mit Docks).

## Phase 13 – Notizen 26.12.2026 (Fahrzeuge)

| Nr | Was | Stand |
|----|-----|-------|
| N55 | **Alle 39 Fahrzeuge im Spiel durch die feinen Fassungen ersetzen**, mit einfacher Fassung für die Ferne | fertig 2026-12-26 (`js/fahrzeuge/nahfern.js`) |
| N56 | **BMW R 1300 "Titan"** als neues Motorrad, nach zwei Fotos (Zebra-Karbontank, Boxer, blaue Hinterfelge, Titanauspuff, Lachgasflasche) | fertig 2026-12-27 in der Werkstatt (`js/fahrzeuge/titan.js`); Platz im Spiel: Frage 75 |
| N57 | **Lamborghini Terzo Millennio 3**, von Grund auf neu, nach einem Foto | fertig 2026-12-27, auch im Spiel (`js/fahrzeuge/terzo3.js`) |
| N58 | **Police Pickup 3 und Police Van 3**, komplett neu gebaut | fertig 2026-12-28, auch im Spiel (`polizei-pickup3.js`, `polizei-van3.js`) |
| N59 | **Geldtransporter 3 und Abschleppwagen 3**, komplett neu gebaut (Hecktüren und Laderaum wie beim Geldtransporter 2, `heckTuer`) | fertig 2026-12-28, auch im Spiel (`geldtransporter3.js`, `abschleppwagen3.js`) |
| N60 | **Körper in jedes Fahrzeug setzen** und je Fahrzeug einzeln Sitzposition, Haltung, Arme und Beine anpassen, damit es überall gut aussieht (auch Motorräder und Fluggeräte) | fertig 2026-12-27 (`js/spieler/sitzen.js`), dazu Fahrer in Bussen, Transportern und im Polizeihubschrauber |
| N61 | **Private Limousine** mit Wayne-Aufschrift wie beim Privathelikopter | fertig 2026-12-28 in der Werkstatt (`limousine.js`), Platz im Spiel offen (OFFENE-FRAGEN 75) |
| N62 | **Lykan HyperSport 2**, komplett neu aufgebaut nach vier Bildern (2026-12-27); der bisherige bleibt zum Vergleich | fertig 2026-12-27 in der Werkstatt (`js/fahrzeuge/lykan2.js`) |
| N63 | **Lamborghini Huracán Sterrato** (Offroad, erkennbare Geländereifen, genaue Silhouette) nach sechs Bildern, dazu eine **zweite Variante in Schwarz mit grossem Heckflügel** | fertig 2026-12-27 in der Werkstatt (`js/fahrzeuge/sterrato.js`) |
| N64 | **Lamborghini Urus**, von Grund auf nach sechs Bildern, eine Variante, genaue Silhouette | fertig 2026-12-27 in der Werkstatt (`js/fahrzeuge/urus.js`) |
| N65 | **Übersicht auffrischen und Fahrzeugkatalog** mit Fotos aus eigenen Showrooms, alle Fassungen je Fahrzeug, neue Fahrzeuge laufend ergänzen | fertig 2026-12-27 (`index.html`, `katalog/`) |
| N66 | **Showroom als eigener 3D-Ort** ausserhalb der Werkstatt: nur drehen, oben links zurück, oben rechts automatisch drehen, unten Leiste mit dem Modell, darüber der Katalog (am Handy drei je Zeile, Antippen zeigt gleich das 3D-Modell). Danach fällt die Auswahl "Showroom" in der Werkstatt weg | fertig 2026-12-27 (`showroom/`) |
| N67 | **Offline als App am Handy**: Katalog und Showroom, nicht Spiel und Werkstatt | fertig 2026-12-27 (`sw.js`, `app.js`, `tools/offline-liste.js`), auf dem echten Handy noch nicht geprüft |
| N68 | **McLaren Artura Spider 2**, von Grund auf neu nach neun Bildern | fertig 2026-12-27 in der Werkstatt (`js/fahrzeuge/artura2.js`) |
| N69 | **Bugatti Centodieci** nach acht Bildern | fertig 2026-12-27 in der Werkstatt (`js/fahrzeuge/centodieci.js`) |
| N70 | **Tumbler 3**, von Grund auf nach sieben Bildern, in Originalmassen (4,62 x 2,84 m, Hinterreifen 1,12 m), mit sichtbarer Lenkung der Vorderräder | fertig 2026-12-27, auch im Spiel (`js/fahrzeuge/tumbler3.js`) |
| N71 | **Lamborghini Revuelto 2**, von Grund auf neu nach zwölf Bildern: Licht an und aus, Spoiler über den Endrohren fährt bei hohem Tempo hoch (im Showroom unten) | fertig 2026-12-28 in der Werkstatt (`revuelto2.js`) |
| N72 | **BMW i8 2**, von Grund auf neu nach zwölf Bildern (weiss mit Blau, frei stehende Dachbögen, Flügeltüren) | fertig 2026-12-28 in der Werkstatt (`bmw-i8-2.js`) |
| N73 | **Militär-Motorrad fürs Gelände** ("cooles miliär offroad motorrad"), eigener Entwurf "Steinbock" | fertig 2026-12-28 in der Werkstatt (`steinbock.js`), Platz im Spiel offen (OFFENE-FRAGEN 75) |
| N74 | **Boot, Schnellboot und U-Boot überarbeiten** (neue Fassungen, die bisherigen bleiben im Katalog) | fertig 2026-12-28, auch im Spiel (`boote2.js`) |
| N75 | **Wayne Yacht**, eigener Entwurf: schwarz und gold, 54 m, Hubschrauberlandeplatz | fertig 2026-12-28 im Showroom (`yacht.js`), Platz im Spiel offen (OFFENE-FRAGEN 77) |
| N76 | **Lamborghini Terzo Millennio 4**, von Grund auf neu nach 16 Bildern: Licht an und aus, Räder beginnen beim Fahren zu glühen | fertig 2026-12-28 (`js/fahrzeuge/terzo4.js`) |
| N77 | **Rolls-Royce Cullinan** nach 19 Bildern, Licht an und aus, Trennwand hinten, feine Kühlerfigur | fertig 2026-12-28 (`js/fahrzeuge/cullinan.js`) |
| N78 | **Gotham Secure 4** (Geldtransporter) in Form und Massen nach vier Bildern, Farben bleiben dunkelblau | fertig 2026-12-28 (`js/fahrzeuge/geldtransporter4.js`) |
| N79 | **Ford F-150** als Polizei-Pickup und normal | fertig 2026-12-28 (`js/fahrzeuge/f150.js`) |
| N80 | **Ford F-150 Raptor mit sechs Rädern** | fertig 2026-12-28 (`js/fahrzeuge/raptor6x6.js`) |
| N81 | **Polizei-Lambo** auf Grundlage des Revuelto 2 | fertig 2026-12-28 (`js/fahrzeuge/revuelto-polizei.js`) |
| N82 | **Rotmilan** (Motorrad), nach einem Bild von links: Kandisrot, blaue Lichtlinien, Karbonschwinge | fertig 2026-12-28 (`js/fahrzeuge/rotmilan.js`) |
| N83 | **Axolotl** (Motorrad), nach einem Bild: silbern, mit Wasserbecken und schwimmendem Axolotl | fertig 2026-12-28 (`js/fahrzeuge/axolotl.js`) |
| N84 | **Rabe** (Motorrad), nach einem Bild: lang, schwarz, Glasnase, etwas Gold. Nachtrag Nicolas 2026-12-28: "reifen muss vorne genauso dick wie hinten sein - vorne noch zu dünn" | fertig 2026-12-28 (`js/fahrzeuge/rabe.js`) |
| N85 | **Triumph Rocket 3** (Motorrad), nach einem Bild, in echten Massen | fertig 2026-12-28 (`js/fahrzeuge/rocket3.js`) |
| N86 | **Honda V4 Concept** (Motorrad), nach einem Bild: rote Reifen, Räder ohne Speichen | fertig 2026-12-28 (`js/fahrzeuge/honda-v4.js`) |
| N87 | **Nashorn** (Motorrad), nach einem Bild: riesige graue Panzerreifen. Nachtrag Nicolas 2026-12-28: "muss deutlich länger sein", "habe mit mensch im spiel verglichen muss kleiner aber länger sein", "masse mehr wie bat pod" | fertig 2026-12-28 (`js/fahrzeuge/nashorn.js`) |
| N88 | **Lamborghini Revuelto im Batman-Design** ("noch eine weitere variante des revuelto diesmal aber im Batman design - gepanzert und mit nitrofunktion - Farben: schwarz und grau und alles dazwischen - innen weiss schwarz"): kantige Panzerplatten, grobe Reifen, Aufsatz auf dem Dach; Grundlage `revuelto2.js`, Nitro wie beim Nachtfalken, Licht an und aus. Vorlage: `C:\Source\Notizen\Batverse-vorlagen\revuelto-batman-seite-links.png` (nicht im Repo) | fertig 2026-12-29 (`js/fahrzeuge/revuelto-batman.js`), in Werkstatt, Katalog und Showroom |
| N89 | **Werkstatt umbauen** (Nicolas 2026-12-28: "warum lädt die werkstatt immer so lange? ich will dass alle modelle dort nur geladen werden wenn man sie in der auswahl ausgewählt hat - also auch alle häuser und die platte mit den spielautomaten - wenn man dann etwas anderes auswählt soll das vorherige wieder entladen werden", "werkstatt soll am ende einfach eine flache platte werden nicht zu gross - kann auch nur 128 mal 128 sein - wenn man fährt lädt es einfach mehr - lädt maximal 4 platten auf einmal - stellt immer nur genau ein werkstatt objekt dar - vergleichs platten mit alt und neu werden nicht benötigt - ich will nur einzelne in der liste haben - Liste soll klar Alphabetisch sortiert sein - und neue projekte kommen genauso auch alphabetisch in die liste"): (1) eine flache Platte 128 x 128 m, beim Fahren kommen weitere dazu, höchstens vier gleichzeitig; (2) immer genau ein Objekt, erst beim Auswählen geladen, beim Wechsel wieder entladen (Fahrzeuge, Häuser, Automaten, Orte); (3) keine Vergleichsplätze alt/neu mehr, jede Fassung einzeln in der Liste; (4) Liste alphabetisch, auch neue Einträge | fertig 2026-12-28 (`werkstatt/werkstatt.js`, `boden.js`, `liste.js`, `orte.js`, `geraete.js`) |
| N90 | **Weitere Ideen, damit die Werkstatt und das Spiel schneller laden** ("sag mir was man sonst noch zur optimierung machen kann") | Vorschläge: (1) das Spiel wie die Werkstatt aus `shared/three` laden und Dateien im Browser behalten, statt sie bei jedem Start neu zu holen; (2) Orte in Gotham erst laden, wenn man in ihre Nähe kommt; (3) Shader im Ladebildschirm vorab übersetzen, damit es beim ersten Blick nicht ruckelt; (4) in der Werkstatt nur neu zeichnen, wenn sich etwas bewegt (schont Akku und Lüfter). Wartet auf Nicolas |
| N91 | **Huracán Sterrato hochfahren** ("bei den offroad lamborghinis houracan - der schwarze ist ja auch offroad - kannst du da einbauen dass es per knopfdruck noch hochfahren kann also sag mir kurz wie du es verstanden hast für die freigabe") | wartet auf Freigabe |
| N92 | **Fahrgefühl verbessern** (Nicolas 2026-12-28: "fahrzeuge sollen beim lenken während dem fahren - da soll die kamera perspektive leicht in die richtung mitdrehen in die man steuert. und ich will beim steuern die zentrifugalkraft sehen können - reifen sollen bumper haben also so wackeln abfedern können - muss nicht sichtbar als spirale eingebaut werden, ich will einfach dass lehnen in die kurve sehen", "auch bei boot und flugzeug", "wenn du noch weitere ideen für besseres fahrgefühl hast lass es mich bitte wissen") | fertig 2026-12-28 (`js/fahrzeuge/fahrgefuehl.js`) |
| N93 | **Boxer-Streetfighter beim BMW R 1300 Titan** ("boxer streetfighter waren vorgängerversionen vom bmw r 1300 titan - kannst du die also bitte anhängen im fahrzeugkatalog", Hinweis im Code) | fertig 2026-12-28 (Katalog: Titan mit drei Fassungen) |
| N94 | **Am Steuer immer die neuste Fassung von Bruce und Batman** ("beim fahren - hineinsetzen in der werkstatt - setzt momentan noch die alte bruce version rein - kann das bitte generell angepasst werden dass in zukunft die neuste version drin ist") | fertig 2026-12-28 in der Werkstatt (`FIGUR_FASSUNGEN` in `js/spieler/figur.js`), Spiel: OFFENE-FRAGEN 78 |
| N95 | **Klippe 2** in der Werkstatt ("klippe v2 machen also einen teil der klippe mit wasser und oben gras") | fertig 2026-12-29: 64 m breites Stück Steilküste mit Felsnadel, Brandung, Wiese und Möwen (`js/gelaende/klippe2.js`, Fels und Wasser in `js/gelaende/fels2.js`) |
| N96 | **Höhleneingang 2 beim Wasserfall** in der Werkstatt | fertig 2026-12-29: Bach, freier Fall, Grotte mit Tropfsteinen, Furt und Kiesweg; befahrbar, der Vorhang teilt sich |
| N97 | **Höhleneingang 2 beim Meer** in der Werkstatt | fertig 2026-12-29: Meereshöhle mit Wassertunnel, Steg, Stahltor und schwachem Licht; zu Fuss begehbar |
| N98 | **Tiger** in der Werkstatt ("mach mal einen tiger", "sollen auch als echte tiere funktionieren also im ansehen mode als normale und im fahren mode als fahrzeug", "ein modell das auf dem boden liegt und ein modell welches lauft stehen bleibt und schwanz weiterhin bewegt und rennt und auch springt - alles als ein modell je tier", "beim tieger etwas grünbraune ebene mit etwas gras", "in der vegetation auch andere tiere geben zb vögel oder gazellen"): ein Eintrag; Ansehen = einer liegt, einer läuft herum; Fahren = man reitet | fertig 2026-12-29 (`js/tiere/tiger.js`), ansehen und reiten |
| N99 | **Krokodil** in der Werkstatt ("und mach mal ein krokodil danach", "beim krokodil ein flussteil etwas trüb"), sonst wie N98 | fertig 2026-12-29 (`js/tiere/krokodil.js`), ansehen, reiten und schwimmen |
| N100 | **Auswahl in der Werkstatt** ("in der liste sind nur die neusten versionen zb wald 2 - die bedienungsanleitung der teil soll eingeklappt unten sein ... unten dann ein weiteres dropdown geben mit version") | fertig 2026-12-28 |
| N101 | **Art hinter Tiernamen** ("bei fahrzeugen die als tiere bennant sind möchte ich hinten dran noch zb motorrad oder auto etc als hinweis dran haben - im katalog und werkstatt und überall"): Rabe (Motorrad), Gürteltier (Auto) ... | fertig 2026-12-28 |
| N102 | **Tumbler 4**: Tumbler 3 als Start, Front nach einem Foto leicht angepasst und detaillierter | fertig 2026-12-29 (`js/fahrzeuge/tumbler4.js`), im Spiel jetzt die feine Fassung |
| N103 | **Kanalisation** in der Werkstatt bauen ("noch weitere projekte für zukunft - erstmal notieren") | **später** (Nicolas 2026-12-28) |
| N104 | **Tiefgarage mit Autoaufzug** in der Werkstatt, Aufzug so gross wie der Garagenaufzug von Wayne Manor | **später** (Nicolas 2026-12-28) |
| N105 | **Licht und Schatten bleiben am Modell, die Kamera dreht** ("beim showroom wald fällt mir auf dass der schatten sich auf dem fahrzeug zb beim urus mitbewegt - anstatt das das modell sich drehen soll soll es ja eigentlich die kameraperspektive drehen", auch in der Werkstatt prüfen) | fertig 2026-12-28: Im Showroom wanderte das Gegenlicht mit der Kamera mit, es steht jetzt fest; der Drehteller der Werkstatt dreht die Kamera |
| N106 | **Getrennte Listen in der Werkstatt** ("ich möchte dass fahrzeuge(tiere auch dazugehörig) und modelle(also bauten, und land etc) getrennte dropdowns in der werkstatt sind") | fertig 2026-12-28 |
| N107 | **Abgestellte Motorräder lehnen auf dem Ständer** ("ausnahmen sind moderne motoräder welche kein abstellbein haben und die die ganz dicke reifen haben zb nashorn rabe und batpod") | fertig 2026-12-28 in Spiel, Werkstatt, Showroom und Katalog |
| N108 | **Weitere Ideen fürs Fahrgefühl** ("wenn du noch weitere ideen für besseres fahrgefühl hast lass es mich bitte wissen") | Vorschläge, Nicolas wählt aus. *Auto*: (1) Reifen quietschen in schnellen Kurven und beim Bremsen; (2) Fahrtwind, der mit dem Tempo lauter wird; (3) Ruck beim Schalten, Knallen aus dem Auspuff beim Gaswegnehmen; (4) durchdrehende Räder mit Qualm beim Anfahren; (5) Untergrund spüren: Kies und Gras rumpeln, Staub hinter den Rädern, Spritzwasser in der Furt; (6) Kamera fällt bei starkem Gas kurz zurück und rückt beim Bremsen heran; (7) Blick zurück auf Tastendruck; (8) Fahrmodi Strasse, Sport, Drift; (9) Gamepad mit Vibration. *Boot*: (10) Gischt am Bug und Kielwasser; (11) Klatschen beim Aufsetzen auf Wellen. *Flugzeug*: (12) Streifen an den Flügelspitzen in engen Kurven; (13) Nachbrenner drückt spürbar in Bild und Ton; (14) leichtes Rütteln dicht über dem Boden |
| N109 | **Vier Listen in der Werkstatt** ("können wir anstatt 2 dropdowns 4 machen - einmal tiere , fahrzeuge , modelle, und figuren") | fertig 2026-12-29 |
| N110 | **Autohaus Prestige Motors 3** ("genau die sollen drin sein keine weiteren - nicht schlimm wenn ein auto platz leer ist"): Lykan, Terzo Millennio, Revuelto, Cullinan, Centodieci, Urus | fertig 2026-12-29 in der Werkstatt (`js/gotham/prestige3.js`) |
| N111 | Zwei neue grosse Figuren | verworfen 2026-12-29, angefangene Dateien gelöscht ("nein löschen", "Nur löschen"); keine neuen Figuren |
| N112 | **Fuchshügel** ("mach unter werkstatt tiere - bitte einen hügel mit bäumen und dann einen fuchsbau mit füchsen") | fertig 2026-12-29: Werkstatt, `js/tiere/fuchs.js` |
| N113 | **Bärenhöhle** ("ein 2tes modell mit einer bärenhöhle mit bären - und einem fluss mit lachsen - die bären haben eine fischfang animation") | fertig 2026-12-29: Werkstatt, `js/tiere/baer.js` |
| N114 | **Bergmodell** für die geplanten Berge, Kane Range ("noch ein bergmodell - für die geplanten berge in batverse") | fertig 2026-12-29: Werkstatt, `js/gelaende/berg.js`; noch nicht im Spiel |
| N115 | **Naturstrand** der Insel oben rechts, Corsair Island ("der strand soll von menschen unberührt aussehen") | fertig 2026-12-29: Werkstatt, `js/gelaende/strand.js`; noch nicht im Spiel |
| N116 | **Hebebühne 2** der Batcave ("ein neues modell der hebebühne aus der batcave") | fertig 2026-12-29: Werkstatt, `js/hoehle/hebebuehne2.js`; noch nicht im Spiel |
| N117 | **Batcomputer 2** ("ein neues modell des batcomputers"), eigenes Design | fertig 2026-12-29: Werkstatt als "Basaltrechner", `js/hoehle/basaltrechner.js`; noch nicht im Spiel |
| N118 | **Tumbler mit ausfahrbarem Raketenwerfer** ("nimm das momentane modell als ausgangslage und verändere die farben nicht - struktur des daches sollte auch möglichst gleich bleiben - die waffe ausfahren möchte ich in der werkstatt und im showroom können"), Werfer in eigener Form | fertig 2026-12-29: Werkstatt, Katalog und Showroom, `js/fahrzeuge/tumbler5.js`; am 2027-01-01 gelöscht, abgelöst durch N163 |
| N119 | **Schneewald** ("mach ein schneewald modell") | fertig 2026-12-29: Werkstatt (Modelle), `js/gelaende/schneewald.js`; noch nicht im Spiel |
| N120 | **Palmen bei den Baumarten** ("füge die palmen bei den baumarten hinzu") | fertig 2026-12-29: Werkstatt, `js/gelaende/palme.js`, dabei auf echte Grösse gebracht (9 bis 13 m) |
| N121 | **Biberteich** ("ein modell mit Bibern und einem biberdamm, fluss und bäume abgenagte bäume etc - in die tier liste neu rein") | fertig 2026-12-29: Werkstatt (Tiere), `js/tiere/biber.js`; noch nicht im Spiel |
| N122 | **Alle Tiere und Gehege grösser**, Gazellen wie ausgewachsene ("pass nochmal die tierdimensionen und tiergehege dimensionen an - bei allen tieren") | fertig 2026-12-29: `wkTier(k, bau)` in `werkstatt/orte.js`, Masse im Änderungsprotokoll |
| N123 | **Grössen von Bäumen, Häusern und Fahrzeugen prüfen** | geprüft 2026-12-29: Fahrzeuge und Bäume stimmen, Palmen vergrössert, Haustüren eher gross (OFFENE-FRAGEN 86) |
| N124 | **BMW 7er Limousine** mit ausklappbarem Bildschirm vom Dach, die zwei Ringe der Niere leuchten mit dem Licht | fertig 2026-12-29: `js/fahrzeuge/bmw7.js`, `bmw7-innen.js`; Werkstatt, Katalog, Showroom |
| N125 | **BMW M4** mit nach unten verlängertem Kühlergrill, Kofferraum zum Öffnen und Schliessen | fertig 2026-12-29: `js/fahrzeuge/bmw-m4.js`, `bmw-m4-rad.js`, `bmw-m4-innen.js`; Werkstatt, Katalog, Showroom |
| N126 | **Batcave aus Basalt-Sechsecken**: Boden und Wandverkleidung der Höhle wie beim Basaltrechner ("beim basaltrechner gefallen mir die sechsecken als boden - vermerke dass die batcave mit denen gebaut werden soll als boden und auch als wandverkleidung") | vermerkt 2026-12-29; Bausatz ist da (`js/hoehle/basaltboden.js`: Boden, Säulen, Wandverkleidung, Fugenlicht), Muster in der Werkstatt unter "Basaltplatten (Boden und Wand)"; die Batcave selbst noch nicht begonnen |
| N127 | **Basaltrechner 2**: Stuhl, Tisch und Tisch mit dem 3D-Modell kommen auch aus dem Boden, "aber realistisch" | fertig 2026-12-29: Werkstatt, `js/hoehle/basaltrechner2.js`, Plan in `PLAN-BASALTRECHNER.md`; noch nicht im Spiel |
| N128 | **BMW 7er, Nachträge**: Uhr am Dachbildschirm in einer Zeile, hintere Türen innen wie die vorderen, Kofferraum aus dem M4 mit öffenbarem Deckel, Licht im Kofferraum auf beiden Seiten (auch beim M4) | fertig 2026-12-29, Baustein `js/fahrzeuge/kofferraum.js` |
| N129 | **Radausschnitte rund**: Lamborghini Urus und Lykan HyperSport, beim Lykan dazu die Front unten gerade ("bitte anpassen auf aktueller version ohne neue"); schwarzer Schlitz kürzer, Heckgitter blickdicht, Spoiler ab 80 km/h mit Knopf, nur das hintere Blatt und 7 cm hoch | fertig 2026-12-29 |
| N131 | **Lykan HyperSport: Räder, Reifen, Innenraum und Türen innen** nach acht Fotos (weisses und schwarzes Leder, Chrom, Karbon, blaue Anzeigen) | fertig 2026-12-29; Vorlagen in `karten/planung/lykan/` (nur lokal) |
| N132 | **Skills im Repo**: Fotos machen, Auto bauen, Modell bauen | fertig 2026-12-29: `.claude/skills/` |
| N133 | **Urus: Räder und Reifen genauer** ("beim urus die reifen auch noch detaillter bauen"): fünf Schlaufen mit gefrästem Rand, A-Streben, gelber Sattel, gelochte Scheibe, Reifen mit Profil und Schrift | fertig 2026-12-29; Vorlage in `karten/planung/urus/` (nur lokal) |
| N134 | **Bugatti Centodieci**: Fehler an der Tür (gezackte Kante, Loch vorne), Luftlöcher laufen hinter der Tür am Wagen weiter, Türen innen und Innenraum nach Fotos, Licht an und aus, Räder nach Foto | fertig 2026-12-29; Vorlagen in `karten/planung/centodieci/` (nur lokal) |
| N135 | **Lamborghini Terzo Millennio 4**: Türen und Innenraum nach fünf Bildern (Flügeltüren am Dach, orange Gurte und Lichtlinien, V-Streben) | fertig 2026-12-29; Vorlagen in `karten/planung/terzo/` (nur lokal) |
| N136 | **Ferrari SF90 Stradale** neu bauen, Kofferraum vorne zum Öffnen ("kofferaum ist hier vorne") | fertig 2026-12-30; 18 Vorlagen in `karten/planung/ferrari-sf90/` (nur lokal) |
| N137 | **Lamborghini Aventador SVJ Roadster** neu bauen (offen, Dach zum Aufsetzen) | fertig 2026-12-30; 13 Vorlagen in `karten/planung/aventador-svj/` (nur lokal) |
| N138 | **BMW 7er und M4**: Platten unter den Schürzen weg | fertig 2026-12-29 |
| N139 | **Ferrari LaFerrari** neu bauen (Türen schwenken nach vorne oben und nehmen ein Stück Dach mit) | fertig 2026-12-31; 20 Vorlagen in `karten/planung/laferrari/` (nur lokal) |
| N141 | **Nummernschilder** in der Werkstatt aus- und einblenden, im Showroom immer ohne; Fahrer in der Werkstatt nur auf Knopfdruck; Schilder für Aventador SVJ ("FUER MAX"), Ferrari SF90 und Revuelto; Front des SVJ von der Seite; Centodieci vorne, M4 ohne, Urus und Gotham Towing 3 gerichtet, Katalogfotos ohne Schild | fertig 2026-12-30 |
| N142 | **Befund Showroom am Handy, Querformat** (Nicolas 2026-12-30: "wenn ich auf mobile im showroom das handy drehe fuktioniert die bedienung der licht und tür öffnen tasten nicht - bild lokal ablegen befund notieren"): Die Knöpfe für Licht, Türen und Extras liegen unter der Fahrzeugleiste und lassen sich nicht antippen. Ursache in `showroom/index.html` Zeile 47: bei weniger als 460 px Höhe steht `.fassungen` fest rechts unten und wächst nach links unter die mittige `#leiste`, die darüber liegt. Bild in `karten/planung/showroom-handy/` (nur lokal) | behoben 2026-12-30: Leiste und Knöpfe stehen quer nebeneinander |
| N143 | **BMW 7er**: Mulde des hinteren Schilds flach ("ist komisch sehr tief drin - tiefe verringern"), Sternenhimmel, Dachbildschirm fährt weiter | fertig 2026-12-30 |
| N144 | **Lamborghini Urus**: Innenraum neu mit Sternenhimmel, Kofferraum mit Heckklappe, Licht schaltbar, aussen im Orange des Revuelto, Bremszangen orange, Heckteile schwarz, Front nach dem Seitenfoto neu, Schildform vorne; 25 Vorlagen in `karten/planung/urus/` (nur lokal) | fertig 2026-12-30 |
| N145 | **Lamborghini Revuelto 2**: Kofferraum vorne, Innenraum, Motor hinten, Räder in Schwarz mit orangen Zangen, Schildform vorne, Tafel vorne frei; 13 Vorlagen in `karten/planung/revuelto/` (nur lokal). dazu Glasscheibe über dem Motor und geschlossene Mittelkonsole. Der Batman-Revuelto bleibt, wie er ist | fertig 2026-12-30 |
| N146 | **Rolls-Royce Cullinan**: Schilder vorne und hinten, neue Räder, Lücke an der Trennwand, Vordersitze aus der Wand, normale Rückbank ohne Mittelteil, Trennscheibe auf Knopfdruck, Sternenhimmel, Türen innen, Armaturen und Lenkrad weiter vorne, Blechdach statt Glas; 17 Vorlagen in `karten/planung/cullinan/` (nur lokal). Radläufe, Rückleuchten und untere Gitter ohne Durchblick | fertig 2026-12-30 |
| N147 | **Werkstatt am Handy**: ganzes Menü zugeklappt als kleiner Knopf, beim Antippen über den ganzen Bildschirm ("nur bei mobile"); **Katalog am Handy**: Pfeile lagen unter dem X | fertig 2026-12-30 |
| N148 | **Revuelto 2, Heck nach Foto** (Nicolas 2026-12-30: "nummernschild ... leicht nach oben gerichtet", "dieses ding einfach ohne die lamborghini schrift", "dieser schwarze teil ... komplett horizontal ... dazwischen zwei leicht schräge", "die scheiben hinten senkrecht gehen nicht bis an den orangenen teil"). Befunde, gemessen am gelben Wagen (`heck-01`, Kamera zurückgerechnet): Absatz aussen waagrecht auf 0,556 m, Schräge zwischen 0,42 und 0,29 m aus der Mitte, Mittelteil waagrecht auf 0,604 m (bei uns wellig, aussen 0,51 bis 0,59 m, Mitte 0,654 m); Finnenkamm als Dreieck von der Absatzkante bis ans Blech, Spitze 0,64 m (bei uns 6 cm Spalt); Schild 16 Grad nach oben, Mitte 0,467 m; Plakette 24 cm breit unten, 17 cm oben, auf 0,61 bis 0,64 m, silbergrau ohne Schrift. 7 Bilder `heck-01` bis `heck-07` in `karten/planung/revuelto/` (nur lokal) | fertig 2026-12-30 |
| N149 | **Figur stösst an Fahrzeuge an**: nicht mehr durch das Auto und nicht durch offene Türen laufen, bei allen Modellen (Nicolas 2026-12-30: "als figur möchte ich nicht durch das auto durchlaufen können und genauso bei den türen - bei allen modellen"). Türen müssen dabei als eigene Hindernisse mitschwenken, Einsteigen mit F muss weiter gehen; Werkstatt und Spiel gleich halten. Bild `karten/planung/kollision/01-figur-in-der-tuer-sf90.webp` (nur lokal) | fertig 2026-12-31 (`js/spieler/fahrzeugstoss.js`), 105 Fahrzeuge geprüft |
| N150 | **Kamera nach dem Rückwärtsfahren**: dreht beim Anfahren immer rechts herum hinter das Fahrzeug, soll in beide Richtungen gehen, je nachdem welcher Weg kürzer ist (Nicolas 2026-12-30). Befund im Code: `werkstatt/werkstatt.js` Zeile 212 und `werkstatt/fahrorte.js` Zeile 21 rechnen den Winkel mit `wrapW`; nach geradem Rückwärtsfahren ist er genau eine halbe Drehung, dann fällt die Wahl immer auf dieselbe Seite. Idee: letzte Lenkrichtung oder Mausdrehung entscheiden lassen. Werkstatt und Spiel gleich halten | fertig 2026-12-31 (`blickFolge` in `js/fahrzeuge/fahrgefuehl.js`) |
| N151 | **Karosserie neigt sich zu wenig in der Kurve** (zu N108; Nicolas 2026-12-30: nach dem Bremsen schaukelt das ganze Fahrzeug, nach dem Lenken "kein bisschen", auch bei langem scharfem Lenken "aussen ziemlich starr"). Befund im Code: Die Neigung ist da (`js/fahrzeuge/fahrgefuehl.js`, `federWerte` und `federStep`), aber viel zu klein: flache Autos höchstens 3,4 Grad, bei normaler Kurvenfahrt (1 g) rund 1,5 Grad, das Nachpendeln beim Geradestellen ist kaum sichtbar. Ziel: in der Kurve deutlich nach aussen geneigt bleiben, beim Geradestellen sichtbar zurückpendeln wie nach dem Bremsen; Werkstatt und Spiel gleich Umgesetzt (Nicolas: "fahrgefühl jetzt"): 6 bis 6,5 Grad in der Kurve, danach zwei- bis dreimaliges Nachpendeln, aussen sinkt der Wagen nur 4 bis 6 cm, damit die Reifen nicht durch die Kotflügel stossen; an allen 104 Fahrzeugen gerechnet | fertig 2026-12-30 |
| N152 | **Polizei-Revuelto mit Innenraum, Heck und Kofferraum des Revuelto 2** in angepassten Farben (Nicolas 2026-12-30: "wenn der revuelto fertig ist - schema von innen übernehmen und beim police revuelto in angepassten farben einsetzen", "heck und kofferaum auch beim police anpassen"). Neue Fassung (`alt` weglassen) mit Innenraum, Heck, Kofferraum, Motor und Rädern, Funk und Polizeiteile bleiben | fertig 2026-12-30 |
| N153 | **Handy-Kleinigkeiten** (Nicolas 2026-12-30): Showroom-Schalter (Licht, Türen, Klappen) in eigener Zeile über den Fassungen (bei fünf Fassungen wurde die gemeinsame Leiste breiter als das Handy); Katalog und Fahrzeugauswahl quer mit fünf Fahrzeugen je Zeile; Werkstatt am Handy ohne "Zeichnen" | fertig 2026-12-30 |
| N154 | **Ferrari SF90 Stradale: Motor hinten neu** (Nicolas 2026-12-30: "motor hinten beim stradale überarbeiten"), fünf Vorlagen `motor-01` bis `motor-05` in `karten/planung/ferrari-sf90/` (nur lokal), eigene Datei `js/fahrzeuge/sf90-motor.js` | fertig 2026-12-30 |
| N155 | **Aventador SVJ Roadster**: goldenes Schild vorne auf der Nase ("beim svj will ich auch das goldige schild vorne haben", "das schild soll weiter vorne sitzen") fertig; **Mittelkonsole neu** ("svj console in der mitte überarbeiten"), fünf Vorlagen `konsole-01` bis `konsole-05` in `karten/planung/aventador-svj/` (nur lokal) | fertig 2026-12-30 |
| N156 | **Aventador SVJ Roadster: Kofferraum vorne** (Nicolas 2026-12-30: "und beim svj kofferaum wie bei revuelto ungefähr von innen bauen"): Haube schwenkt auf, Wanne, Tasche und Licht nach dem Vorbild des Revuelto 2, eigene Datei `js/fahrzeuge/svj-koffer.js` | fertig 2026-12-30 |
| N157 | **Feuerwehrkran ausfahrbar**, Dreiecke neu gezählt und im Foto-Skill, Urus und G-Klasse im Studio (Nicolas 2026-12-31) | fertig 2026-12-31 |
| N158 | **Sechzehn Fahrzeuge nach random** (Nicolas 2026-12-31: "die alle nach random verschieben - sollen in batverse und showroom und werkstatt nicht mehr drin sein", "die auch weg und nach random"): Rotmilan, Axolotl, Triumph Rocket 3, Honda V4 Concept, Rabe, Hornisse, Nashorn, Steinbock, Gürteltier, Wayne Limousine, Wayne Yacht sowie aus dem Spiel Gotham Police Van, Gotham Towing, Schnellboot, Boot und U-Boot, je mit allen Fassungen. Zuerst in die Werkstatt von `C:\Source\Web\random\sachen\werkstatt`, dann hier aus Katalog, Showroom, Werkstatt und Spiel | erledigt 2026-12-31, auch im Spiel (Nicolas: "Alle fünf raus") |
| N159 | **Rolls-Royce Cullinan: Kofferraum hinten** zum Öffnen (Nicolas 2026-12-31: "1januar liste - cullinan kofferaum hinten - ferrari la ferrari kofferaum vorne"). Klappe, Falz und Dichtung nach dem Vorbild in `bmw7.js` und `urus-koffer.js`, Wanne aus `kofferT` (`js/fahrzeuge/kofferraum.js`), Knopf erscheint über `kofferraum(k)` von selbst; die Trennscheibe im Fond bleibt. Bilder vom Kofferraum fehlen noch | geplant, ab 2027-01-01 auf Zuruf |
| N160 | **Ferrari LaFerrari: Kofferraum vorne** unter der Haube zum Öffnen (Nicolas 2026-12-31: "1januar liste - cullinan kofferaum hinten - ferrari la ferrari kofferaum vorne"). Mit `kofferVorne: true` wie bei Revuelto (`revuelto2-koffer.js`) und Aventador SVJ (`svj-koffer.js`); das gelbe Rechteck auf der Nase und der Einlass in der Haube bleiben. Bilder vom Kofferraum fehlen noch | geplant, ab 2027-01-01 auf Zuruf |
| N161 | **Porsche 718 Cayman GT4 RS**, neues Auto (Nicolas 2026-12-31: "718 cayman gt4 rs porsche - bilder sichern - dort wo das logo ist einfach goldiges schild machen", "die farbe innen beim porsche - bild ist von gklasse", "aussen schwarz und carbon"). **Farben:** aussen Schwarz und Karbon (Haube und Flügel auf ausdrücklichen Wunsch: "motorhaube und spoiler carbon", dazu Spiegel, Einlässe, Lippe, Diffusor), innen Türkis wie auf Bild 33 (Leder um `#6cc4b8`: Armaturenbrett, Türen, Sitze mit Wabennähten, Säulen, Lenkrad seitlich) mit Karbon und Schwarz. Goldenes Schild auf Nase und Lenkrad, Schriftzüge weglassen, mit `licht(k)`. **Vorlagen** lokal in `karten/planung/cayman/`: 01–16 aussen, 17–18 von oben (18 ist der normale GT4 ohne Luftöffnungen, nur für den Umriss), 19, 20, 27 Flügel, 21–22 Tür offen und innen (21 ist ein anderes Modell), 23 Heck seitlich nah, 24–26, 31 Innenraum (24 Rechtslenker), 28–30 Karbonkasten und Überrollbügel unter der Heckscheibe, 32 Seite von hinten oben, 33 Innenfarbe, 34–35 Felgen (sieben Y-Speichen; Nicolas: "die reifen", danach "reifen sollen schwarz sein mit türkisem aktzent": schwarz mit türkisem Ring und türkisen Bremssätteln), 36 und 39 Kofferraum vorne, 37–38 Kofferraum hinten. **Zwei Kofferräume zum Öffnen** (Nicolas: "Bilder für Kofferaum vorne und anscheinend hat er hinter dem motor hinten auch noch kofferaum"): vorne unter der Haube, hinten unter der Heckklappe mit Scheibe. Nummernschild vorne und hinten zum Ein- und Ausblenden, Aufschrift "NICO TBZ" (Nicolas: "NICO TBZ - grossbuchstaben ohne das blaue auf den seiten"). Darauf zu sehen: Heckflügel an zwei Haltern, die von oben greifen, mit Endplatten; darunter Bürzel mit rotem Bremslichtstreifen, schwarzes Band zwischen den Rückleuchten, Leuchten mit zwei roten Strichen, Rückstrahler unten aussen, Mulde fürs Kennzeichen, schwarzer Diffusor mit zwei runden Endrohren; Karbon-Einlass mit Wabengitter statt des hinteren Seitenfensters, hoher schwarzer Einlass hinter der Tür; Karbonhaube mit zwei Luftöffnungen, schmales Gitter vor der Haube, Schlitze oben auf den Kotflügeln, zwei schwarz gerahmte Einlässe, breite schwarze Lippe, senkrechte schwarze Flügel mit Lamellen vor den Vorderrädern; Räder mit Zentralverschluss | fertig 2026-12-31 (`js/fahrzeuge/cayman*.js`), in Werkstatt, Showroom und Katalog, fotografiert 2027-01-01 |
| N162 | **Mansory Carbonado X**, neues Auto auf Grundlage des Revuelto 2 (Nicolas 2026-12-31: "ja eine neue fassung - keine neue v sondern einfach neues automodell - für den revuelto - du könntest ja als grundlage die aktuelle v nehmen und umbauen", "ohne dass die aktuelle version verloren geht"). Der Revuelto 2 bleibt unverändert, der Umbau steht in eigenen Dateien. Vorlagen lokal in `karten/planung/carbonado-x/` (von der Webseite, 01–08 aussen, 09–12 innen): ganze Karosserie in sichtbarem marmoriertem Carbon, neue Frontschürze mit Finnen, Lamellen auf der Haube, Schweller mit Luftleitern, Dachhutze, grosser Heckflügel auf zwei Haltern, Diffusor mit vielen Finnen, schwarze Räder 21 und 22 Zoll mit dunkelgrünen Bremssätteln, innen Schwarz mit Türkis. Ohne Schriftzug und Logo | fertig 2027-01-01 (`js/fahrzeuge/carbonado-x.js` mit acht Nebendateien), in Werkstatt, Showroom und Katalog, fotografiert 2027-01-01. Dazu gekommen: Motorhaube zum Öffnen, Nitro mit türkiser Flamme, Licht innen, im Kofferraum und Motorraum |
| N163 | **Tumbler 5** (bis 2027-01-01 Tumbler 6): zwei kleine Raketenkästen mit je acht Rohren aussen am Dachrand, kippen auf Knopfdruck 30 Grad nach oben; die Dachplatte hebt sich und gleitet auf L-Stangen nach hinten, nie beides zugleich offen (Nicolas 2026-12-31: "die geschütze sollen einfach ungefähr 30 grad von der seite nach oben den winkel verändern", "dachtür soll leich nach oben gehen und dann nach hinten weggeschoben werden"). Grundlage ist der Tumbler 4 | fertig 2027-01-01 (`js/fahrzeuge/tumbler5.js`), fotografiert; die alte Fassung 5 ist gelöscht ("alte v5 vom tumbler dann löschen", "Löschen ok") |
| N164 | **Katalog**: neue Autos kommen ohne Fotos mit "Coming soon" und 3D-Knopf hinein, Sportwagen zählen auch als Luxus, Gruppen Luxus und Gelände getrennt (Nicolas 2026-12-31) | fertig 2026-12-31 |
| N165 | **Licht innen, im Kofferraum und Motorraum für die übrigen Autos** (Nicolas 2027-01-01: "ja einbauen - und für andere autos und zukunft mal vermerken"). Baukasten `js/fahrzeuge/innenlicht.js`, Vorbild Mansory Carbonado X. Je Auto: Linien an Armatur und Türen in der Farbe der Nähte, Licht in den Fussräumen (an mit dem Licht oder bei offener Tür), Leisten in Kofferraum und Motorraum, die mit der Klappe angehen. Vorher nachsehen, was schon leuchtet: Wannen aus `kofferT` haben bereits Lampen | Mansory fertig 2027-01-01, neue Autos von Anfang an (Regel in `CLAUDE.md`), bestehende auf Zuruf |
| N166 | **Sichtfeld bei Tempo und Nitro** für alle Autos: ab 100, 200, 300 und 400 km/h jeweils weich etwas breiter, Nitro gibt extra (Nicolas 2027-01-01) | fertig 2027-01-01 (`tempoGefuehl` in `js/fahrzeuge/modelle.js`), Spiel und Werkstatt |
| N167 | **Mansory Soft Kit**: offener Ferrari F8 Spider mit Carbonteilen als neues Auto, rot, innen schwarz mit roten Streifen (Nicolas 2027-01-01, 24 Bilder) | fertig 2027-01-01 (`js/fahrzeuge/soft-kit*.js`), Werkstatt, Katalog und Showroom, fotografiert |
| N168 | **Katalog mit Seiten**: 18 Fahrzeuge je Seite, unten umstellbar auf 36 oder alle (Nicolas 2027-01-01) | fertig 2027-01-01, auch am Handy |
| N140 | **Nachtfalke 3 (Auto)**, neue Fassung: "grösse von einem dodge charger ungefähr - bilder sind teilweise von einem spielzeugauto, bau es realistisch, und achte mehr auf die echten fotos - bei lücken kannst du die spielzeugauto fotos verwenden - auch erst ab 1 januar". Mattschwarzes Muscle-Car mit offenem V-Motor und Turbine im Heck, Heckflossen, Rohrstreben zum Dach, Rammstossstange mit zwei Hörnern, Lamellen auf der Haube, geschlossene Radscheiben mit Nieten, Seitenauspuff | fertig 2026-12-31 (`js/fahrzeuge/nachtfalke3.js`), in Werkstatt, Showroom und Katalog, fotografiert 2027-01-01 |
| N130 | **Werkstatt auch im Repo `random`** für alles, was das Batverse nicht braucht; die drei Concept Cars (Gemini, ChatGPT, DeepSeek) kommen dorthin und hier weg | fertig 2026-12-29: `Web/random/sachen/werkstatt`, Anleitung für weitere Fahrzeuge in der CLAUDE.md dort |

## Nicht Teil von Wayne Manor

- **„Rampe und Polytrack game“** – klingt nach einem eigenen Spiel (Strecke mit Rampen, Stil wie Polytrack). Vorschlag: eigenes Projekt unter `sachen/`, eigener Plan.

---

## Empfohlene Reihenfolge

Als Seite mit allen Schritten, Begründung und Abhängigkeiten: **`gotham/umsetzung.html`** (Daten in `gotham/umsetzung.js`).

`T1 → T2 → T3 → T4 → T5 → G1 → G2 → G3/G4 → G5/G6 → V1 → V2 → Phase 3 (Wayne Tower, Polizei, Hafen zuerst) → U1-U3 → Phase 5 → V3/V4 → Phase 6 → S1 → S3 → S4 → S2 → Phase 7 → Phase 8 → S6`

Begründung: Ohne Kacheln (T2) und Einstellungen (T3) wird Gotham zu langsam, besonders am Handy. Strassen vor Gebäuden, weil alles an den Strassen hängt. Untergrund nach den Gebäuden darüber, weil Eingänge oben liegen. Inventar und Geld vor Shop und Waffen.

## Entscheidungen (Nicolas 2026-11-12)

0. **Himmelsrichtungen wie bei Wayne Manor:** Die Karte ist nicht nach Norden ausgerichtet. Kompass-Stern unten rechts (drehbar wie eine Kurbel, Klick = Norden oben / zurück). Namen angepasst: Westfluss → Südfluss, Ostfluss → Nordfluss, Nordkanal → Westkanal, Westseite → Südseite, Südstadt → Oststadt, Uferstrasse Ost → Nord usw. (ältere Texte in diesem Plan nutzen teils noch die alten Namen).

1. **Lage und Grösse von Gotham:** so wie in der Karte (Inselform nach Skizze, ca. 2,7 x 2,8 km).
2. **Wayne Manor liegt bei [-323, 1318] der Karte** und ist um **62 Grad nach rechts** (im Uhrzeigersinn) gedreht: zuerst ca. 30 Grad, dann so weit, dass die Manor-Hauptstrasse ohne Knick in den Highway übergeht (Nicolas, Punkt [-505, 1437]). In der Karte umgesetzt (`daten.js`: `manorLage`, Manor-Steilküste `kuesteAlt`, Manor-Hauptstrasse und Highway-Anfang umgerechnet; das östliche Festland reicht jetzt bis zur Manor-Küste). Im Spiel bleibt die Manor bei 0 / 0: Gotham wird beim Bau mit der Umkehrung (62 Grad nach links drehen, dann verschieben) in die Spielwelt gelegt.
3. **Kameras (S5):** vorerst nach „Später“.
4. **Kampfjet:** kommt später auf die Militärinsel.
5. **Tests im Panzer** (automatisch rauszoomen, Turm läuft nach, Zoom-Maus gleich schnell): bleiben vorerst.
6. **Waffen (S2):** mit Waffe in der Hand öffnet Rechtsklick keine Tore und steigt nicht ein (zum Öffnen im Inventar auf einen leeren Platz wechseln). **Linksklick** soll künftig Aktionen auslösen statt die Maus zu fangen; die Maus wird dann anders gefangen.
7. **„Chevrollette co“** = eine Corvette; kommt irgendwann oder ganz am Ende (Phase 8).
9. **Gelände für Gotham (G1):** Berge nur auf der Gotham-Fläche abtragen, Festland gegenüber natürlich abfallend (Nicolas 2026-11-12).
8. **Klare ID für jeden Füllbau und jede Baustelle** (Nicolas 2026-11-12; seit G3/G4 stehen auf allen Füllbau-Flächen Gebäude mit derselben ID, Baustellen gibt es nur noch BS-01 … BS-08): Füllbauten `FB-0001` … (Reihenfolge, in der die Karte sie erzeugt; ändern sich Strassen oder Bezirke, verschieben sich die Nummern, deshalb vor dem Bau in G3/G4 einfrieren), Baustellen `BS-01` … (fest in `daten.js`), Muster in der Werkstatt `FB-MUSTER` / `BS-MUSTER`. Die ID steckt im 3D-Objekt (`userData.id`, `buildFuellbau`/`buildBaustelle` mit `id`): **Rechtsklick in der Orbit-Ansicht kopiert sie mit** (Zeile „ID: …“). Auf der Karte zeigt ein Klick auf einen Füllbau oder eine Baustelle die ID und kopiert sie vor dem Punkt, z. B. `FB-0187 [-2905, 673]`. So kann man in Nachrichten einfach die ID nennen.
9. **Garagen an den unteren Strassen** (Nicolas 2026-11-12): die unteren Strassen (Park Row, Uferstrasse Nord, Wayne Circle, Ebene -5,5 = Tiefgarage 1) eignen sich prima fuer Einfahrten in die Tiefgaragen der Gebaeude daneben (G3/G4: Tore in den Seitenwaenden der unteren Strasse statt Rampen von oben).

## Offene Fragen an Nicolas

Keine.
