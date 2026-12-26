// Batverse – Transporthelikopter Cougar, Version 2 (Nicolas 2026-12-25: "alle durcharbeiten - in der werkstatt"). Klassisches Skript nach modellbau.js, the-bat.js, heli.js und militaer.js, nur in der Werkstatt geladen. Der bisherige bleibt unveraendert.
"use strict";
function buildCougar2(k = 1.55) { return buildCougar(k); }
const COUGAR2 = flyAdd("Cougar 2", buildCougar2(1.55), 1.55, { spec: COUGAR.spec, pts: COUGAR.pts, feet: COUGAR.feet });
