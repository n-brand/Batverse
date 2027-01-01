# Bilder offen

Hier steht jede Änderung an einem Fahrzeug, solange seine Bilder im Katalog noch den alten Stand zeigen (Nicolas 2026-12-31: "mach einen ort im repo wo du änderungen dokumentierst solange die showroom bilder nicht gemacht wurden"). Im 3D-Showroom und in der Werkstatt sieht man die Änderung sofort, nur die Fotos sind alt.

- **Eintragen:** nach jeder sichtbaren Änderung an einem Modell, im selben Commit. Kommt beim gleichen Fahrzeug etwas dazu, die bestehende Zeile ergänzen.
- **Fotografieren:** erst, wenn Nicolas es sagt.
- **Streichen:** sobald die neuen Bilder gemacht und angesehen sind, im selben Commit wie die Bilder.

## Stand 2027-01-01: 10 Fassungen warten

| Fahrzeug | Kennung | Was sich geändert hat | Zu sehen auf | Seit |
|---|---|---|---|---|
| Ferrari LaFerrari | `laferrari-v1` | Heck neu (schwarzer Balken, roter Steg mit Ecke fürs Nummernschild, Luftschächte, Endrohre, Leuchten), Mittelkonsole nach unten geschlossen, zwei Scharniere je Tür, gelbes Schild auf den Türen, gelbes Rechteck auf der Nase | allen fünf | 2026-12-31 |
| Lamborghini Aventador, Fassung 3 | `aventador-v3` | goldenes Schild auf Radkappen und Lenkrad | allen vier | 2026-12-31 |
| Lamborghini Aventador SVJ Roadster | `svj-v1` | goldenes Schild auf Radkappen, Lenkrad und Kopflehnen | allen fünf | 2026-12-31 |
| Lamborghini Revuelto, Fassung 2 | `revuelto-v2` | goldenes Schild auf Radkappen und Lenkrad, neue Scheinwerfer mit Glas davor, Haube und Frontscheibe ohne Knick in der Mitte, Rücklicht als durchgehendes Y, kleines Glas vorne bleibt beim Öffnen der Tür am Wagen | allen fünf | 2026-12-31 |
| Gotham Police Revuelto | `police-revuelto-v1` | goldenes Schild auf Radkappen und Lenkrad, neue Scheinwerfer mit Glas davor, Haube und Frontscheibe ohne Knick in der Mitte, Rücklicht als durchgehendes Y, kleines Glas vorne bleibt beim Öffnen der Tür am Wagen | allen fünf | 2026-12-31 |
| Batman Revuelto | `batman-revuelto-v1` | Frontscheibe ohne Knick in der Mitte, kleines Glas vorne bleibt beim Öffnen der Tür am Wagen | allen vier | 2026-12-31 |
| Lamborghini Urus | `urus-v1` | goldenes Schild auf Radkappen und Lenkrad | allen vier | 2026-12-31 |
| Lamborghini Huracán Sterrato, Serie | `sterrato-v1` | goldenes Schild auf Radkappen und Lenkrad | allen vier | 2026-12-31 |
| Lamborghini Huracán Sterrato, Schwarz mit Heckflügel | `sterrato-v2` | goldenes Schild auf Radkappen und Lenkrad | allen vier | 2026-12-31 |
| Lamborghini Terzo Millennio, Fassung 4 | `terzo-v4` | goldenes Schild auf Haube und Radkappen | allen vier | 2026-12-31 |

## Alle auf einmal fotografieren

Server `batverse-foto` starten, `http://localhost:4205/showroom/` öffnen und in der Konsole:

```js
SHOW.fotografieren(["laferrari-v1", "aventador-v3", "svj-v1", "revuelto-v2", "police-revuelto-v1", "batman-revuelto-v1", "urus-v1", "sterrato-v1", "sterrato-v2", "terzo-v4"])
```

Danach `node tools/offline-liste.js`, Bilder ansehen, Zeilen hier streichen.
