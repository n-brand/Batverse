// Batverse – Schulungshelikopter, Version 2 (Nicolas 2026-12-25: "alle durcharbeiten - in der werkstatt"). Klassisches Skript nach modellbau.js, the-bat.js, heli.js und militaer.js, nur in der Werkstatt geladen. Der bisherige bleibt unveraendert.
"use strict";
function buildSchulheli2(k = 1.0) { return buildSchulHeli(k); }
const SCHULHELI2 = flyAdd("Schulungshelikopter 2", buildSchulheli2(1.0), 1.0, { spec: SCHULHELI.spec });
