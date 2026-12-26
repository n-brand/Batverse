// Batverse – Privathelikopter (Nicolas 2026-12-26: "mach noch einen privathelikopter"). Klassisches Skript nach modellbau.js, heli.js, militaer.js und cougar2.js (Bausatz cg2...), bisher nur in der Werkstatt geladen (werkstatt/index.html).
"use strict";
function buildPrivatheli(k = 1.0) { return buildSchulheli2(k); }
const PRIVATHELI = cg2Spaeter("Privathelikopter", 1, [10.22, 4.01, 12.24], [0, 2, 0.96], () => buildPrivatheli(1.0), { spec: { ...SCHULHELI.spec }, cockpit: [-1.08, 1.78], pose: cg2Pose,
  pts: [[0, 0.9, -2.7], [0, 0.9, 1.4], [-0.85, 1.4, -1], [0.85, 1.4, -1], [-0.85, 1.4, 0.9], [0.85, 1.4, 0.9], [0, 3.35, 0], [-4.9, 3.1, 0], [4.9, 3.1, 0], [0, 2.8, -4.9], [0, 3.2, 4.8], [0, 1.7, 4], [-1.4, 1.9, 4.8], [1.4, 1.9, 4.8], [0, 1.1, 6.1], [0, 3.5, 6.9]],
  feet: [[-1, -1.95], [1, -1.95], [-1, 1.4], [1, 1.4]], circPts: [[0, -1.9], [0, -0.7], [0, 0.6], [0, 1.6]], circR: 1.0, circH: 2.9, exitPts: [[2.2, 0], [-2.2, 0], [2.2, -1.4], [-2.2, -1.4], [0, -4]] });
