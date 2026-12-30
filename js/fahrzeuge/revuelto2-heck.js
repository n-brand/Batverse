// Batverse – Heck des Lamborghini Revuelto 2 (Nicolas 2026-12-30: "dieser schwarze teil bei uns hinten das horizontale dass soll komplett horizontal sein dazwischen soll es zwei leicht schraege haben die das mittlere teil erhoehen", "die scheiben hinten
// senkrecht gehen nicht bis an den orangenen teil", "ich will bei unserem auch dieses ding einfach ohne die lamborghini schrift"). Klassisches Skript nach modellbau.js, rolls2.js (kb2...), aventador3.js (av3...) und vor dem ersten Bau von revuelto2.js.
// Vertrag: rv2HeckT({ A, W, lack, reflex, haut, stab, eben }) ist ein Generator und legt alles in den Sammler A der Karosserie. Rechts gebaut, links gespiegelt. Die Fassung vom 27.12. (alt = true, Polizei und Batman) behaelt ihr altes Heck in revuelto2.js.
// Die Lagen sind aus dem Foto heck-01 (gelber Wagen schraeg von hinten) zurueckgerechnet, Kamera ueber Raeder, Endrohre und Leuchtenfeld; geprueft am Seitenfoto heck-05 und am Bild genau von hinten heck-07.
"use strict";

// ==== Leitlinien, rechte Seite von aussen zur Mitte: [x, y, f] in m, viertes Feld 1 = Knick ====
const RVH = {
  // Blech unter den Leuchten: Unterkante des Leuchtenfelds, Lippe unter dem Schlitz, Knick, Unterkante am Absatz. Spalte 0 = Wagenecke (gemeinsam mit dem Kotfluegel), 1 = Falte unter der Leuchtenspitze, 6 = Falte unter dem Endrohr
  FU: [[0.886, 0.75, -2.005], [0.845, 0.718, -2.04, 1], [0.7, 0.781, -2.13, 1], [0.6, 0.782, -2.175], [0.505, 0.783, -2.215], [0.364, 0.782, -2.262, 1], [0.25, 0.733, -2.288, 1], [0.17, 0.733, -2.293], [0.08, 0.733, -2.298], [0, 0.733, -2.3]],
  FL: [[0.893, 0.68, -2.018], [0.856, 0.675, -2.043], [0.71, 0.713, -2.135], [0.605, 0.714, -2.18], [0.51, 0.715, -2.217], [0.374, 0.716, -2.262], [0.272, 0.697, -2.281], [0.19, 0.7, -2.286], [0.09, 0.702, -2.29], [0, 0.702, -2.292]],
  FK: [[0.898, 0.61, -2.015], [0.866, 0.615, -2.026], [0.735, 0.643, -2.094], [0.622, 0.645, -2.133], [0.52, 0.647, -2.172], [0.392, 0.648, -2.231], [0.3, 0.65, -2.252], [0.218, 0.662, -2.266], [0.106, 0.665, -2.274], [0, 0.665, -2.276]],
  RU: [[0.9, 0.545, -2.008], [0.876, 0.554, -2.0, 1], [0.76, 0.554, -2.02], [0.64, 0.554, -2.045], [0.53, 0.554, -2.08], [0.41, 0.554, -2.125, 1], [0.335, 0.58, -2.17], [0.262, 0.606, -2.222, 1], [0.13, 0.606, -2.236], [0, 0.606, -2.24]],
  // Aussenkante des Absatzes: vom Radlauf um die Ecke, aussen waagrecht, Schraege, Mittelteil waagrecht und 5 cm hoeher
  K: [[0.99, 0.468, -1.79], [0.962, 0.528, -1.95], [0.925, 0.552, -2.04, 1], [0.769, 0.552, -2.131], [0.651, 0.552, -2.203], [0.534, 0.552, -2.275], [0.421, 0.552, -2.345, 1], [0.292, 0.604, -2.385, 1], [0.15, 0.604, -2.385], [0, 0.604, -2.385]],
  // dieselben Spalten 3 cm unter dem Blech
  KJ: [[0.955, 0.482, -1.76], [0.918, 0.516, -1.895], [0.885, 0.552, -1.975, 1], [0.765, 0.552, -1.99], [0.645, 0.552, -2.015], [0.532, 0.552, -2.05], [0.408, 0.552, -2.095, 1], [0.26, 0.604, -2.192, 1], [0.13, 0.604, -2.206], [0, 0.604, -2.21]],
};
// Wagenecke hinten: letzte Spalte des hinteren Kotfluegels (RV2_KH), damit beide Felder an derselben Linie enden
const RVH_ECKE = [RVH.FU, RVH.FL, RVH.FK, RVH.RU].map((z, i) => i ? z[0] : [...z[0], 1]);

function* rv2HeckT({ A, W, lack, reflex, haut, stab, eben }) {
  const { FU, FL, FK, RU, K, KJ } = RVH, { geoZu } = A, { schwarz, matt, kohle, dunkel, phy } = W, teil = (R, a, b) => R.map(z => z.slice(a, b + 1)), mm = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t));
  // Absatzkante als Zahl: f an der Stelle x; Rueckwand darunter: neigt sich nach unten zum Wagen hin, innen flacher als aussen
  const fK = x => { for (let i = 1; i < K.length; i++) if (x >= K[i][0]) { const a = K[i - 1], b = K[i]; return mm(b[2], a[2], (x - b[0]) / (a[0] - b[0])); } return K[K.length - 1][2]; }, wandF = (x, y) => fK(x) + mm(0.5, 0.76, (x - 0.425) / 0.22) * (0.544 - y);

  // ---- Blech unter den Leuchten: Ecke, Flanke bis zur Falte unter dem Endrohr, Mitte. Harte Falten = eigene Gruppen ----
  const R4 = [FU, FL, FK, RU], blech = (n, a, b, ni) => haut(A, lack, n, teil(R4, a, b), ni, 14, { nach: [0, 0, -1], wand: "u", t: 0.075, wm: schwarz }); const F1 = blech("hba", 0, 1, 4), F2 = blech("hbb", 1, 6, 30), F3 = blech("hbc", 6, 9, 12); yield;
  // Luftschlitz unter den Leuchten: Lage auf dem Blech aus (u, v) der Flanke, aussen spitz; oben Schattenkante, unten eine Lippe
  const auf = (x, y, off = 0.003) => { const [p] = rv2Auf([x > 0.856 ? F1 : F2], 2, x, y, off); return [p[0], p[1], -p[2]]; };
  { const o = rv2Ort(teil(R4, 1, 6)), zug = (P, k = 0) => P.slice(1).flatMap((q, i) => mbLin(0, 1, 9).slice(i ? 1 : 0).map(t => { const p = o(lerp(P[i][0], q[0], t), lerp(P[i][1], q[1], t)); return [p[0], p[1], p[2] - k]; })), oben = [[0.075, 0.05], [0.24, 0.105], [0.745, 0.105]], unten = [[0.075, 0.06], [0.2, 0.2], [0.775, 0.225]];
    haut(A, dunkel, "hsl", [zug(oben), zug(unten)], 32, 6, { nach: [0, 0, -1], off: 0.0045 }); haut(A, lack, "hsm", [zug(unten, 0.004), zug([[0.085, 0.062], [0.205, 0.235], [0.785, 0.262]], 0.0075), zug([[0.085, 0.066], [0.21, 0.29], [0.8, 0.32]], -0.001)], 32, 5, { nach: [0, 0.2, -1] }); } yield;

  // ---- Absatz: ebene Platte vom Blech bis zur Kante, darunter ein schmaler heller Rand ----
  const KU = K.map(p => [p[0], p[1] - 0.008, p[2], p[3]]); for (const [n, a, b, ni] of [["hka", 0, 2, 8], ["hkb", 2, 6, 20], ["hkc", 6, 7, 5], ["hkd", 7, 9, 8]]) { haut(A, kohle, n, teil([KJ, K], a, b), ni, 3, { nach: [0, 1, 0] }); haut(A, kohle, n + "r", teil([K, KU], a, b), ni, 1, { nach: [a ? 0 : 1, 0, a ? -1 : -0.2] }); } yield;
  // Rueckwand aussen (zwischen Seitenplatte und innerer Finne), Naht, Unterseite bis vor den Reifen
  const X = [0.925, 0.85, 0.769, 0.651, 0.534, 0.425], zeile = y => X.map(x => [x, y, wandF(x, y)]), KW = KU.slice(2, 7), unten = zeile(0.345); haut(A, matt, "hwa", [zeile(0.544), zeile(0.415)], 25, 4, { nach: [0, 0, -1] }); haut(A, matt, "hwb", [zeile(0.4135).map(p => [p[0], p[1], p[2] + 0.004]), unten], 25, 3, { nach: [0, 0, -1] });
  haut(A, dunkel, "hwc", [unten, unten.map(p => [p[0], 0.352, Math.max(p[2] + 0.02, -1.84)])], 25, 1, { nach: [0, -1, 0] });

  // ---- Mittelteil: Blende unter der Kante, Mulde mit Wabengitter neben dem Schild, Lippe ----
  const M1 = [[0.421, 0.486, -2.322, 1], [0.285, 0.534, -2.36, 1], [0.15, 0.537, -2.36], [0, 0.537, -2.36]], M2 = M1.map((p, i) => [p[0], p[1] + 0.006, -2.268, p[3]]), LI = [[0.421, 0.379, -2.32], [0.3, 0.379, -2.335], [0.15, 0.38, -2.337], [0, 0.38, -2.337]], LU = [[0.421, 0.345, -2.262], [0.3, 0.343, -2.29], [0.15, 0.343, -2.292], [0, 0.343, -2.292]];
  haut(A, matt, "hma", teil([KU, M1.map((p, i) => p)], 0, 3).map((z, i) => i ? z : KU.slice(6)), 15, 3, { nach: [0, -0.3, -1] }); haut(A, dunkel, "hmb", [M1, M2], 15, 1, { nach: [0, -1, 0] }); haut(A, dunkel, "hmc", [M2, M2.map(p => [p[0], 0.386, -2.274])], 9, 1, { nach: [0, 0, -1] });
  haut(A, matt, "hmd", [M2.map(p => [p[0], 0.386, -2.274]), LI.map(p => [p[0], p[1] + 0.004, p[2] + 0.004])], 9, 1, { nach: [0, 1, 0] }); haut(A, kohle, "hme", [LI.map(p => [p[0], p[1] + 0.004, p[2] + 0.004]), LI, LU], 9, 4, { nach: [0, 0, -1] });
  { const b = 0.84, h = 0.152, w = new THREE.PlaneGeometry(b, h), U = w.attributes.uv; for (let i = 0; i < 4; i++) U.setXY(i, U.getX(i) * b, U.getY(i) * h); geoZu(W.wabe, w.rotateY(Math.PI).translate(0, 0.461, 2.281)); } yield;
  // Boden: Diffusor zwischen den aeusseren Finnen, zwei Stege unter der Mitte
  { const B = [[0.64, 0.345, wandF(0.64, 0.345)], [0.534, 0.345, wandF(0.534, 0.345)], ...LU]; haut(A, matt, "hda", [B, B.map(p => [Math.min(0.62, p[0]), 0.215, -1.8]), B.map(p => [Math.min(0.6, p[0] * 0.95), 0.125, -1.45])], 15, 6, { nach: [0, -1, -0.3] }); }

  // ---- Finnen: oben ein dreieckiger Kamm von der Absatzkante bis ins Blech, unter der Kante die lange Klinge in den Diffusor ----
  const pr = (P, x0, x1, m = kohle, b = 0.004) => geoZu(m, mbPrisma(P, x0, x1, b), 2), bl = (x, y) => auf(x, y, 0)[2];
  for (const [x, oben] of [[0.425, 0.644], [0.645, 0.634]]) { const f = bl(x, oben), f0 = fK(x) + 0.009; pr([[f0, 0.549], [lerp(f0, f, 0.93), lerp(0.549, oben, 0.945)], [f - 0.003, oben], [f + 0.006, oben + 0.001], [bl(x, oben - 0.02) + 0.022, oben - 0.02], [bl(x, 0.59) + 0.022, 0.59], [bl(x, 0.558) + 0.022, 0.549]], x - 0.009, x + 0.009); }
  pr([[-2.352, 0.545], [-2.388, 0.505], [-2.391, 0.478], [-2.356, 0.412], [-2.3, 0.329], [-2.243, 0.255], [-2.191, 0.23], [-2.006, 0.174], [-1.72, 0.15], [-1.72, 0.19], [-2.03, 0.3], [-2.17, 0.35], [-2.2, 0.45], [-2.24, 0.545]], 0.416, 0.434);
  pr([[-2.212, 0.545], [-2.257, 0.487], [-2.244, 0.455], [-2.176, 0.364], [-2.098, 0.255], [-2.073, 0.238], [-1.924, 0.197], [-1.68, 0.16], [-1.68, 0.2], [-1.92, 0.3], [-1.99, 0.37], [-2.04, 0.45], [-2.1, 0.545]], 0.636, 0.654); yield;
  for (const x of [0.17, 0.05]) pr([[-2.26, 0.35], [-2.2, 0.3], [-1.85, 0.17], [-1.6, 0.14], [-1.6, 0.2], [-1.9, 0.33]], x - 0.005, x + 0.005, matt, 0.002);

  // ---- Seitenplatte hinter dem Rad: haengt an der Absatzkante, laeuft nach unten schmal zu ----
  { const S = [[[0.925, 0.545, -2.04], [0.93, 0.437, -2.035], [0.935, 0.357, -2.0], [0.94, 0.286, -1.948]], [[0.962, 0.521, -1.95], [0.952, 0.42, -1.938], [0.948, 0.335, -1.925], [0.945, 0.268, -1.912]], [[0.99, 0.461, -1.79], [0.974, 0.377, -1.834], [0.96, 0.305, -1.862], [0.95, 0.257, -1.876]]]; haut(A, matt, "hpa", S, 8, 8, { nach: [1, 0, -0.2], wand: "lruo", t: 0.016 }); haut(A, dunkel, "hpb", S.map(z => z.map(p => [p[0] - 0.016, p[1], p[2]])), 8, 6, { nach: [-1, 0, 0] }); } yield;

  // ---- Kleinteile: Rueckstrahler zwischen den Finnen, Oese, Sensoren, Kamera ----
  { const y = 0.4615, P = [0.44, 0.54, 0.632].map(x => [x, y, wandF(x, y) - 0.001]); stab(A, schwarz, P, [0.35, 0.3, -1], 0.036, 0.004, 1); stab(A, reflex, P, [0.35, 0.3, -1], 0.027, 0.007); }
  const knopf = (m, x, y, f, r, gier, nick, t = 0.004) => geoZu(m, mbDreh([[r, 0], [r * 0.9, t], [0, t * 1.1]], "z", 18).rotateX(nick).rotateY(gier).translate(x, y, -f), 2); knopf(schwarz, 0.785, 0.497, wandF(0.785, 0.497), 0.02, 0.5, 0.5); knopf(dunkel, 0.785, 0.497, wandF(0.785, 0.497) - 0.003, 0.012, 0.5, 0.5); knopf(schwarz, 0.345, 0.545, -2.363, 0.0085, 0.25, 0.25);
  geoZu(schwarz, mbQuader(0.026, 0.02, 0.012, 0.004).clone().translate(0, 0.572, 2.376));

  // ---- Plakette ohne Schrift auf schwarzem Sockel, mittig auf dem Absatz (Nicolas: "ohne die lamborghini schrift") ----
  { const s = [0.13, 0.605, -2.346], t = [0.092, 0.6475, -2.314], h = [0.105, 0.656, -2.25], w = [0.19, 0.603, -2.23], sp = p => [-p[0], p[1], p[2]]; eben(A, kohle, [s, t, sp(t), sp(s)], [0, 0.6, -1], 1); eben(A, kohle, [t, h, sp(h), sp(t)], [0, 1, 0], 1); eben(A, kohle, [s, t, h, w], [1, 0.8, 0]);
    const silber = phy(0xa9acb1, { metalness: 0.85, roughness: 0.34, clearcoat: 0.4 }, 0.75), feld = phy(0x8b8e94, { metalness: 0.75, roughness: 0.5 }, 0.6), L = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0.8, -0.6), new THREE.Vector3(0, 0.6, 0.8)).setPosition(0, 0.627, 2.3305), trapez = (b0, b1, h0, d, k) => new THREE.ExtrudeGeometry(new THREE.Shape([[-b0, -h0], [b0, -h0], [b1, h0], [-b1, h0]].map(p => new THREE.Vector2(...p))), { depth: d, bevelEnabled: true, bevelThickness: k, bevelSize: k, bevelOffset: -k, bevelSegments: 2 });
    geoZu(silber, trapez(0.122, 0.086, 0.02, 0.005, 0.0012).applyMatrix4(L), 1); geoZu(feld, trapez(0.1155, 0.0835, 0.0165, 0.0008, 0.0004).translate(0, 0, 0.0056).applyMatrix4(L), 1); } yield;
}
