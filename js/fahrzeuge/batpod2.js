// Batverse – Batpod, Version 2 (Nicolas 2026-12-25: "alle durcharbeiten - in der werkstatt"). Klassisches Skript nach modellbau.js und modelle.js, nur in der Werkstatt geladen (werkstatt/index.html).
// Gleicher Vertrag wie die anderen Modelle: buildBatpod2() -> { g, wheels }, Werte in SPEC_BATPOD2. Der bisherige bleibt unveraendert.
"use strict";
function buildBatpod2() { return buildBatpod(); }
const SPEC_BATPOD2 = { ...SPEC_BATPOD, name: "Batpod 2" };
ENG_PROFILES[SPEC_BATPOD2.name] = ENG_PROFILES[SPEC_BATPOD.name]; ARMOR[SPEC_BATPOD2.name] = ARMOR[SPEC_BATPOD.name];
