# Plan: Basaltrechner 2 (Höhlencomputer)

Wunsch von Nicolas (2026-12-29): "kannst du hier den basaltrechner noch so anpassen dass der stuhl, der tisch, und der tisch mit dem 3d modell auch aus dem boden kommt - aber realistisch".
**Stand: freigegeben und gebaut am 2026-12-29** (`js/hoehle/basaltrechner2.js`, Werkstatt). Fassung 1 bleibt als ältere Version wählbar. Kleine Abweichung: Die Deckel über den Tastenfeldern gleiten nach hinten vom Tisch weg statt unter die Nachbarplatten, dort liegen die anderen Tastenfelder. Um den Kolben des Sessels schliesst sich eine eigene Messingplatte, sonst hätte die Steinplatte in der Mitte ein Loch.

## Grundsatz

- Ausgeschaltet ist nur noch der ebene Sechseckboden da, ohne sichtbare Klappen.
- Nichts wird gestreckt oder eingeblendet: Jedes Teil hat seine feste Grösse und fährt aus einem echten Schacht (1,3 m tief, mit Führungsschienen und Kolben aus Messing). Auch die Wandsäulen schieben sich als ganze Stücke hoch, in Fassung 1 werden sie gestreckt.
- Alle Deckel sind Platten des Bodenrasters (Sechseck, 0,34 m Halbmesser).

## Ablauf beim Einschalten, rund 8 s

1. **Vorwarnung:** Die Fugen der Platten, die sich gleich bewegen, glühen auf, ein kurzer Ruck, Staub rieselt.
2. **Wand und Schirme:** wie bisher, aber als feste Säulen.
3. **Tisch:** Neun Bodenplatten im Bogen fahren als Säulen auf 80 cm hoch, ihre Oberseiten sind die Tischplatte. Schmale Steinzungen schieben sich seitlich heraus und schliessen die Lücken. Bei den mittleren drei teilt sich der Deckel, die Hälften gleiten unter die Nachbarn, darunter heben sich die Tastenfelder.
4. **Lichttisch:** Sieben Platten (eine Mitte, sechs rundum) steigen als Block auf 70 cm. Die mittlere öffnet sich in sechs Segmenten wie eine Blende, dann baut sich das Gelände aus Licht auf.
5. **Sessel:** Eine Platte vor dem Tisch teilt sich, der Sessel fährt auf einem Kolben hoch, die Lehne liegt dabei auf dem Sitz. Oben klappen Lehne und Armstützen aus, die Plattenhälften schliessen sich um den Kolben.

Ausschalten läuft rückwärts. Steht jemand auf einer bewegten Platte, wartet sie. Hindernisse gelten nur, solange die Teile oben sind.

## Umsetzung

- Boden, Säulen und Wandverkleidung kommen in einen eigenen Bausatz `js/hoehle/basaltboden.js`, damit die Batcave (N126) später dieselben Platten benutzt.
- `js/hoehle/basaltrechner2.js` mit gleichem Vertrag wie Fassung 1: `an(k)`, `schritt(dt)`.
- Prüfen: jede Stufe von nah, nichts durchdringt sich, vorwärts und rückwärts, zu Fuss daneben.
