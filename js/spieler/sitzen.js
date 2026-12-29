// Batverse – Sitzen in Fahrzeugen (Nicolas 2026-12-26: "npc oder generell koerper mal in die fahrzeuge setzt und pro fahrzeug einzeln die sitzposition etc anpasst - damit es ueberall gut aussieht").
// Klassisches Skript nach figur.js (Spiel und Werkstatt). SITZE: je Fahrzeug die Haltung in Fahrzeugkoordinaten (x rechts, y hoch, vorne = -z, Meter), am Modell ausgemessen und im Bild geprueft:
//   po = Hueftgelenk, q = Massstab der Figur (sie ist 2,03 m hoch, Autos sind echt gross: meist 0,7 bis 0,86), n = Neigung des Oberkoerpers (+ = zurueckgelehnt), hl / hr = linke / rechte Hand, fl / fr = Fuesse,
//   ks = Kopfgroesse (Vorgabe 1; zu Fuss 1,18), k = Neigung des Kopfs gegen den Oberkoerper (ohne Angabe schaut er geradeaus), a = Ellbogen nach aussen (0 .. 1), b = Knie nach aussen (0 .. 1), rad = Haende am Lenkrad (drehen mit),
//   steh = linker Fuss am Boden, wenn das Zweirad steht, cape = Umhang weht (sonst ist er im Fahrzeug nicht zu sehen), turm = die Figur haengt am Turm (Panzer)
// Schluessel = Name der Fassung wie in der Werkstatt ("Tumbler 2" = feine, "Tumbler" = einfache Fassung); null = niemand zu sehen (unbemannt oder schwarze Scheiben). Ohne Eintrag schaetzt sitzGeschaetzt aus dem Augenpunkt.
// Neues Fahrzeug: eine Zeile hier; Hueftgelenk 0,1 q ueber dem Kissen, z und n so, dass der Ruecken (0,14 q hinter der Achse) hoechstens 2 cm in der Lehne steckt, q so, dass der Scheitel ((0,7 cos n + 0,31) q ueber der Huefte) 2 cm unter dem Dach bleibt. Ansehen: Werkstatt, Knopf "Fahrer hineinsetzen".
"use strict";
const SITZ_MASS = { rumpf: 0.95, arm: 0.33, hand: 0.36, bein: 0.44, fuss: 0.45 };   // Gelenkabstaende der Figur (figur.js)
// Auto: x, y, z der Huefte, q, n, Lenkrad [Hoehe, z, Griffweite, Mitte x], Fuesse [Hoehe, z], sonst noch o
const sitzAuto = (x, y, z, q, n, [ly, lz, lr = 0.17, lx = x], [fy, fz], o) => ({ po: [x, y, z], q, n, hl: [lx - lr, ly, lz], hr: [lx + lr, ly, lz], fl: [x - 0.1, fy, fz], fr: [x + 0.1, fy, fz], rad: true, ...o });
// Zweirad: Huefte y, z, Neigung n, Griffe [x, y, z], Rasten [x, y, z]
const sitzRad = (y, z, n, [gx, gy, gz], [rx, ry, rz], o) => ({ po: [0, y, z], q: 0.84, n, hl: [-gx, gy, gz], hr: [gx, gy, gz], fl: [-rx, ry, rz], fr: [rx, ry, rz], a: 0.5, b: 0.35, cape: true, steh: [-rx - 0.14, 0.08, z - 0.05], ...o });
const SITZE = {
  "Tumbler 2": sitzAuto(-0.3, 0.735, 0.215, 0.79, 0.28, [1, -0.388, 0.172], [0.495, -0.542]),
  "Tumbler 3": sitzAuto(-0.27, 0.455, 0.115, 0.84, 0.36, [0.795, -0.36, 0.155], [0.35, -0.84]),
  "Tumbler 4": sitzAuto(-0.27, 0.455, 0.115, 0.84, 0.36, [0.795, -0.36, 0.155], [0.35, -0.84]),
  "Tumbler 5": sitzAuto(-0.27, 0.455, 0.115, 0.84, 0.36, [0.795, -0.36, 0.155], [0.35, -0.84]),
  "Nachtfalke 2": sitzAuto(-0.36, 0.443, 0.078, 0.76, 0.16, [0.87, -0.29], [0.285, -0.392]),
  "Rolls-Royce 2": sitzAuto(-0.41, 0.708, 0.478, 0.845, 0.23, [0.975, -0.205, 0.185], [0.376, -0.331]),
  "Wayne Limousine": sitzAuto(-0.41, 0.655, -0.155, 0.8, 0.29, [0.93, -0.765, 0.18], [0.36, -0.93]),
  "Rolls-Royce Spectre 2": sitzAuto(-0.42, 0.702, 0.528, 0.76, 0.21, [0.95, -0.225, 0.182, -0.41], [0.375, -0.257]),
  "Rolls-Royce Cullinan": sitzAuto(-0.39, 0.9, -0.135, 0.86, 0.34, [1.165, -0.36, 0.175, -0.385], [0.475, -0.78]),
  "BMW 7er": sitzAuto(-0.39, 0.605, -0.06, 0.86, 0.32, [0.945, -0.51, 0.17], [0.35, -0.8]),
  "Ford F-150": sitzAuto(-0.41, 1.115, -0.12, 0.79, 0.24, [1.26, -0.56, 0.18], [0.755, -0.93]),
  "Ford F-150 Raptor 6x6": sitzAuto(-0.41, 1.115, -0.12, 0.79, 0.24, [1.26, -0.56, 0.18], [0.755, -0.93]),
  "Gotham Police Pickup 4": sitzAuto(-0.41, 1.037, -0.12, 0.79, 0.24, [1.182, -0.56, 0.18], [0.677, -0.93]),
  "Mercedes-Benz G-Klasse 2": sitzAuto(-0.4, 0.971, 0.168, 0.86, 0.23, [1.1, -0.36, 0.182], [0.517, -0.659]),
  "Aventador LP 700-4 2": sitzAuto(-0.38, 0.445, 0.076, 0.654, 0.41, [0.795, -0.464, 0.166, -0.36], [0.23, -0.526]),
  "Lamborghini Aventador LP 700-4 (3)": sitzAuto(-0.36, 0.386, 0.062, 0.725, 0.49, [0.651, -0.427, 0.16], [0.235, -0.605]),
  "Lamborghini Revuelto": sitzAuto(-0.36, 0.405, 0.077, 0.72, 0.49, [0.661, -0.427, 0.16], [0.235, -0.591]),
  "Lamborghini Revuelto 2": sitzAuto(-0.36, 0.341, -0.038, 0.78, 0.46, [0.715, -0.4, 0.16], [0.235, -0.72]),
  "Gotham Police Revuelto": sitzAuto(-0.36, 0.341, -0.038, 0.78, 0.46, [0.715, -0.4, 0.16], [0.235, -0.72]),
  "Batman Revuelto": sitzAuto(-0.36, 0.341, -0.038, 0.78, 0.46, [0.715, -0.4, 0.16], [0.235, -0.72]),
  "Lamborghini Terzo Millennio 2": sitzAuto(-0.3, 0.42, -0.006, 0.6, 0.43, [0.668, -0.515, 0.166], [0.217, -0.531]),
  "Lamborghini Terzo Millennio 3": sitzAuto(-0.33, 0.348, -0.348, 0.72, 0.49, [0.62, -0.66, 0.15], [0.2, -0.923]),
  "Lamborghini Terzo Millennio 4": sitzAuto(-0.325, 0.351, -0.15, 0.665, 0.5, [0.605, -0.555, 0.163], [0.2, -0.74]),
  "BMW i8": sitzAuto(-0.36, 0.406, 0.154, 0.825, 0.37, [0.774, -0.391, 0.175], [0.235, -0.549]),
  "BMW i8 2": sitzAuto(-0.36, 0.367, -0.082, 0.84, 0.42, [0.775, -0.385, 0.172], [0.235, -0.7]),
  "BMW M4": sitzAuto(-0.37, 0.465, 0.09, 0.85, 0.36, [0.825, -0.35, 0.165], [0.33, -0.76]),
  "McLaren Artura Spider": sitzAuto(-0.345, 0.307, 0.181, 0.86, 0.24, [0.65, -0.439, 0.171], [0.22, -0.532]),
  "McLaren Artura Spider 2": sitzAuto(-0.365, 0.4, -0.185, 0.78, 0.42, [0.715, -0.565, 0.17], [0.225, -0.84]),
  "Bugatti Centodieci": sitzAuto(-0.37, 0.358, -0.108, 0.785, 0.45, [0.665, -0.425, 0.165], [0.235, -0.79]),
  "Lykan HyperSport": sitzAuto(-0.36, 0.365, 0.162, 0.73, 0.31, [0.755, -0.421, 0.173], [0.225, -0.491]),
  "Lykan HyperSport 2": sitzAuto(-0.36, 0.395, 0.03, 0.731, 0.42, [0.736, -0.405, 0.171], [0.205, -0.621]),
  "Lamborghini Huracán Sterrato": sitzAuto(-0.36, 0.44, -0.166, 0.726, 0.42, [0.802, -0.603, 0.166], [0.256, -0.812]),
  "Lamborghini Huracán Sterrato 2 (Heckflügel)": sitzAuto(-0.36, 0.44, -0.166, 0.726, 0.42, [0.802, -0.603, 0.166], [0.256, -0.812]),
  "Lamborghini Urus": sitzAuto(-0.37, 0.747, 0.074, 0.845, 0.35, [1.004, -0.505, 0.182], [0.344, -0.678]),
  "DeLorean (Zeitmaschine) 2": sitzAuto(-0.38, 0.436, -0.038, 0.68, 0.49, [0.816, -0.464, 0.166], [0.313, -0.68]),
  "Gemini Concept GT 2": sitzAuto(-0.35, 0.445, 0.019, 0.695, 0.47, [0.779, -0.484, 0.166], [0.24, -0.625]),
  "ChatGPT GPT-6 Concept GT 2": sitzAuto(0, 0.446, -0.081, 0.71, 0.47, [0.772, -0.584, 0.166], [0.24, -0.748]),
  "DeepSeek Concept Car 2": sitzAuto(-0.34, 0.432, 0.343, 0.7, 0.49, [0.808, -0.155, 0.166], [0.24, -0.275]),
  "Gürteltier": sitzAuto(-0.36, 0.76, 0.013, 0.82, 0.36, [1.007, -0.451, 0.157], [0.546, -0.675]),
  // Polizei, Taxi, Feuerwehr, Nutzfahrzeuge
  "Gotham Police 2": sitzAuto(-0.4, 0.63, -0.043, 0.685, 0.24, [0.832, -0.43, 0.182], [0.313, -0.697]),
  "Gotham Taxi 2": sitzAuto(-0.4, 0.627, -0.042, 0.657, 0.23, [0.832, -0.43, 0.182], [0.313, -0.661]),
  "Gotham Police Pickup 2": sitzAuto(-0.427, 1.046, -0.549, 0.86, 0.29, [1.247, -0.85, 0.182], [0.61, -1.303]),
  "Gotham Police Pickup 3": sitzAuto(-0.41, 1.07, -0.2, 0.845, 0.25, [1.175, -0.585, 0.18], [0.64, -0.945]),
  "Gotham Police Van 2": sitzAuto(-0.45, 1.196, -1.298, 0.86, 0.23, [1.292, -1.59, 0.182], [0.6, -1.959]),
  "Gotham Police Van 3": sitzAuto(-0.45, 1.144, -1.052, 0.86, 0.22, [1.262, -1.345, 0.172], [0.74, -1.63]),
  "Gotham Fire Chief 2": sitzAuto(-0.38, 0.654, 0.174, 0.685, 0.24, [0.88, -0.26, 0.185], [0.345, -0.404]),
  "Gotham Fire Engine 2": sitzAuto(-0.7, 1.946, -3.53, 0.86, 0.17, [1.97, -4.04, 0.224], [1.35, -4.253]),
  "Gotham Fire Ladder 2": sitzAuto(-0.66, 1.626, -2.95, 0.86, 0.17, [1.87, -3.35, 0.214], [0.95, -3.506]),
  "Gotham Fire Crane 2": sitzAuto(-0.64, 2.056, -3.84, 0.86, 0.17, [2.32, -4.19, 0.219], [1.4, -4.406]),
  "Gotham Towing 2": sitzAuto(-0.55, 1.65, -1.01, 0.86, 0.14, [1.65, -1.47, 0.2], [1.19, -1.651]),
  "Gotham Towing 3": sitzAuto(-0.52, 1.637, -1.02, 0.86, 0.14, [1.68, -1.47, 0.205], [1.115, -1.62]),
  "Gotham Construction 2": sitzAuto(-3.45, 5.336, -4.299, 0.86, 0.14, [5.321, -5.125, 0.221], [4.77, -5.099]),
  "Gotham Secure 2 (Geldtransporter)": sitzAuto(-0.55, 1.404, -0.819, 0.86, 0.14, [1.49, -1.27, 0.2], [0.97, -1.593]),
  "Gotham Secure 3 (Geldtransporter)": sitzAuto(-0.5, 1.484, -0.62, 0.86, 0.14, [1.52, -1.07, 0.195], [1.02, -1.39]),
  "Gotham Secure 4 (Geldtransporter)": sitzAuto(-0.56, 1.58, -0.385, 0.86, 0.15, [1.69, -0.84, 0.21], [1.12, -1.155]),
  "Gotham Transit 2": sitzAuto(-0.6, 1.306, -4.96, 0.86, 0.14, [1.35, -5.45, 0.21], [0.85, -5.556]),
  // Militaer: im Panzer steht der Kommandant in der rechten Turmluke, im Piranha schaut der Fahrer aus seiner Luke, der Minotaurus faehrt ohne Besatzung
  "Duro IIIP 2": sitzAuto(-0.47, 1.357, -0.892, 0.86, 0.2, [1.55, -1.52, 0.19], [1.021, -1.725]),
  "Panzer 2": { po: [0.62, 2.22, 0.1], q: 0.86, n: 0, hl: [0.42, 2.55, -0.2], hr: [0.82, 2.55, -0.2], fl: [0.52, 1.45, 0.1], fr: [0.72, 1.45, 0.1], turm: true },
  "Piranha I Kommandofahrzeug 2": sitzAuto(-0.55, 1.27, -1.66, 0.86, -0.2, [1.45, -1.96, 0.19], [0.75, -2]),
  "Minotaurus 2 (Drohnenpanzer)": null,
  // Zweiraeder: fein, dann einfach. Auf dem Batpod liegt man
  "Batpod 2": sitzRad(0.95, 0.12, -1.05, [0.345, 1.03, -0.865], [0.3, 0.52, 0.95], { k: 0.78, a: 0.8, b: 0.6, steh: null }),
  "Motorrad 2": sitzRad(0.92, 0.3, -0.5, [0.33, 1.035, -0.32], [0.21, 0.455, 0.31]),
  "Boxer-Streetfighter 2": sitzRad(0.956, 0.3, -0.62, [0.335, 1, -0.462], [0.23, 0.605, 0.55]),
  "Gotham Police Motorrad 2": sitzRad(0.905, 0.42, -0.12, [0.39, 1.065, -0.095], [0.27, 0.405, 0.06]),
  "BMW R 1300 Titan": sitzRad(0.865, 0.22, -0.78, [0.3, 0.845, -0.475], [0.27, 0.5, 0.575]),
  "Hornisse": sitzRad(0.95, 0.25, -0.42, [0.3, 1, -0.305], [0.21, 0.455, 0.31]),
  "Steinbock": sitzRad(1.035, 0.27, -0.3, [0.388, 1.25, -0.215], [0.24, 0.455, 0.115], { b: 0.9, steh: null }),
  "Rabe": sitzRad(0.815, 0.48, -0.9, [0.312, 0.838, -0.325], [0.285, 0.4, 0.36]),
  "Nashorn": sitzRad(0.776, -0.153, -0.5, [0.4, 1.014, -0.826], [0.325, 0.415, -0.457], { b: 1, steh: null }),
  "Rotmilan": sitzRad(1.012, 0.3, -0.62, [0.285, 0.945, -0.365], [0.2, 0.41, 0.185]),
  "Axolotl": sitzRad(0.915, 0.3, -0.68, [0.305, 0.895, -0.425], [0.2, 0.36, 0.155]),
  "Triumph Rocket 3": sitzRad(0.862, 0.34, -0.3, [0.375, 1.105, -0.27], [0.285, 0.33, -0.035]),
  "Honda V4 Concept": sitzRad(0.9, 0.29, -0.5, [0.25, 0.98, -0.31], [0.205, 0.425, 0.154]),
  "Batpod": sitzRad(0.97, 0.12, -1.05, [0.345, 1.06, -0.86], [0.27, 0.5, 0.95], { k: 0.78, a: 0.8, b: 0.6, steh: null }),
  "Motorrad": sitzRad(1.04, 0.2, -0.45, [0.36, 1.05, -0.48], [0.22, 0.45, 0.3]),
  "Boxer-Streetfighter": sitzRad(0.9, 0.3, -0.6, [0.37, 1.02, -0.455], [0.22, 0.46, 0.15]),
  "Gotham Police Motorrad": sitzRad(1.04, 0.25, -0.25, [0.34, 1.06, -0.5], [0.24, 0.45, 0.2]),
  // Boote (nur im Spiel)
  "Boot": sitzAuto(0, 1.036, 1.6, 0.86, -0.2, [1.4, 0.85, 0.2], [0.62, 1.08]),
  "Schnellboot": sitzAuto(0.45, 1.416, 0.62, 0.86, -0.12, [1.53, 0.02], [0.93, 0.2]),
  "Boot 2": sitzAuto(0, 0.953, 0.935, 0.86, 0.06, [1.07, 0.365, 0.165], [0.34, 0.6], { fl: [-0.25, 0.34, 0.62], fr: [0.25, 0.34, 0.62], b: 0.45 }),
  "Schnellboot 2": sitzAuto(0.45, 0.663, 0.29, 0.86, 0.22, [0.89, -0.19, 0.175], [0.23, -0.47]),
  "U-Boot 2": sitzAuto(-0.47, -0.384, -5.91, 0.86, 0.22, [-0.06, -6.5, 0.14], [-0.83, -6.65]),   // Pilot hinter den Bugfenstern
  // Fluggeraete: fein (rechte Hand am Knueppel, linke am Hebel), dann einfach
  "The Bat 2": { po: [0, 0.93, -3.35], q: 0.86, n: 0.1, hl: [-0.42, 1.02, -3.6], hr: [0, 1, -3.74], fl: [-0.13, 0.66, -3.98], fr: [0.13, 0.66, -3.98] },
  "Cougar 2": { po: [0.47, 1.5, -3.3], q: 0.86, n: 0.2, hl: [0.17, 1.42, -3.6], hr: [0.47, 1.62, -3.77], fl: [0.37, 1.08, -4.12], fr: [0.57, 1.08, -4.12] },
  "Schulungshelikopter 2": { po: [0.36, 1.1, -1.02], q: 0.8, n: 0.18, hl: [0.12, 1.08, -1.35], hr: [0.36, 1.25, -1.52], fl: [0.26, 0.8, -1.9], fr: [0.46, 0.8, -1.9] },
  "Polizei-Helikopter 2": { po: [0.36, 1.1, -0.98], q: 0.8, n: 0.18, hl: [0.12, 1.08, -1.25], hr: [0.36, 1.25, -1.33], fl: [0.26, 0.8, -1.7], fr: [0.46, 0.8, -1.7] },
  "Kampfhubschrauber 2": { po: [0, 2.15, -0.58], q: 0.85, n: 0.2, hl: [-0.3, 2.1, -0.9], hr: [0, 2.16, -1.09], fl: [-0.1, 1.76, -1.4], fr: [0.1, 1.76, -1.4] },
  "Privathelikopter": { po: [0.37, 1.18, -1.4], q: 0.79, n: 0.18, hl: [0.12, 1.15, -1.72], hr: [0.37, 1.34, -1.9], fl: [0.27, 0.84, -2.2], fr: [0.47, 0.84, -2.2] },
  "Kampfjet 2": { po: [0, 0.351, -4.87], q: 0.86, n: 0.29, hl: [-0.33, 0.55, -5.5], hr: [0.33, 0.62, -5.55], fl: [-0.12, 0.02, -5.7], fr: [0.12, 0.02, -5.7] },
  "The Bat": sitzAuto(0, 0.886, -3.346, 0.86, 0.1, [1.08, -3.8, 0.15], [0.6, -4.05]),
  "Transporthelikopter Cougar": sitzAuto(0.62, 1.95, -2.55, 0.86, 0.1, [2.22, -3.02, 0.15], [1.4, -3.2]),
  "Schulungshelikopter": sitzAuto(0.33, 1.25, -1.19, 0.7, 0.05, [1.4, -1.64, 0.12], [0.95, -1.8]),
  "Polizei-Helikopter": sitzAuto(0.33, 1.275, -1.2, 0.66, 0.05, [1.42, -1.62, 0.12], [1.05, -1.75]),
  "Kampfhubschrauber": sitzAuto(0, 1.855, -0.76, 0.74, 0.12, [2, -1.3, 0.16], [1.4, -1.4]),
  "Kampfjet": sitzAuto(0, 0.36, -5.13, 0.8, 0.12, [0.78, -5.62, 0.16], [0.2, -5.7])
};
SITZE["Piranha I Sanitätsfahrzeug 2"] = SITZE["Panzerjäger 90 2"] = SITZE["Piranha I Kommandofahrzeug 2"];
// einfache Fassungen mit schwarzen Scheiben und ohne Innenraum: niemand zu sehen
for (const n of "Tumbler|Nachtfalke|Aventador LP 700-4|Rolls-Royce Spectre|Rolls-Royce|Mercedes-Benz G-Klasse|Gotham Police|Gotham Taxi|Gotham Police Van|Gotham Police Pickup|Piranha I Kommandofahrzeug|Piranha I Sanitätsfahrzeug|Panzerjäger 90|Duro IIIP|Minotaurus (Drohnenpanzer)|Gotham Secure (Geldtransporter)|Gotham Fire Engine|Gotham Fire Ladder|Gotham Fire Chief|Gotham Fire Crane|Gotham Towing|Gotham Transit|Gotham Construction|Panzer|Gemini Concept GT|ChatGPT GPT-6 Concept GT|DeepSeek Concept Car|Lamborghini Terzo Millennio|DeLorean (Zeitmaschine)".split("|")) SITZE[n] = null;

// Haltung fuer das Fahrzeug C: im Spiel die der feinen Fassung, wenn sie gerade steht (nahfern.js), sonst die der einfachen; in der Werkstatt nach dem Namen des Modells
function sitzVon(C) { const H = C.nah, n = (C.spec && C.spec.name) || C.name || ""; return SITZE[H && H.S ? H.typ.sitz : typeof NAH !== "undefined" ? n.replace(/ 2$/, "") : n]; }
// Fahrzeug ohne Eintrag: S = { x, y, z (Augen), bike, dach } aus fahrerSitz (figur.js)
function sitzGeschaetzt(S) { const kis = S.y - 0.66, q = S.dach ? Math.min(0.86, (S.dach - 0.03 - kis) / 1.12) : 0.86; return S.bike ? sitzRad(kis + 0.09, S.z + 0.05, -0.42, [0.33, kis + 0.2, S.z - 0.62], [0.21, kis - 0.42, S.z + 0.05]) : sitzAuto(S.x, kis + 0.1 * q, S.z + 0.12, q, 0.2, [kis + 0.4, S.z - 0.5], [kis - 0.3, S.z - 0.65]); }

// ---- Haltung rechnen ----
const sitzV = Array.from({ length: 7 }, () => new THREE.Vector3()), SITZ_K = new THREE.Vector3(), sitzQ = new THREE.Quaternion(), SITZ_AB = new THREE.Vector3(0, -1, 0);
// Glied laengen: Netze der beiden Knochen und der Abstand des unteren Gelenks mal f
function sitzLang(ober, unter, l1, f) { for (const g of [ober, unter]) for (const o of g.children) { if (o === unter) continue; const b = o.userData.sitz0 || (o.userData.sitz0 = [o.scale.y, o.position.y]); o.scale.y = b[0] * f; o.position.y = b[1] * f; } unter.position.y = -l1 * f; }
// Glied aus zwei Knochen (unter haengt l1 unter ober) auf den Punkt ziel richten, Knick nach knick, hoechstens um fm laenger (die Figur hat kurze Arme); alles im Rahmen des Oberkoerpers
function sitzGlied(ober, unter, ziel, l1, l2, knick, fm) { const [d, u, p, e, r] = sitzV, von = ober.position; d.copy(ziel).sub(von); { const f = Math.max(1, Math.min(fm, d.length() / ((l1 + l2) * 0.915))); sitzLang(ober, unter, l1, f); l1 *= f; l2 *= f; } const L = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.004, d.length())); u.copy(d).normalize(); const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  p.copy(knick).addScaledVector(u, -knick.dot(u)).normalize(); e.copy(u).multiplyScalar(a).addScaledVector(p, h); ober.quaternion.setFromUnitVectors(SITZ_AB, r.copy(e).normalize()); r.copy(u).multiplyScalar(L).sub(e).normalize().applyQuaternion(sitzQ.copy(ober.quaternion).invert()); unter.quaternion.setFromUnitVectors(SITZ_AB, r); }
// Punkt des Fahrzeugs im Rahmen des Oberkoerpers der Figur
function sitzLokal(F, D, [x, y, z]) { const q = F.userData.sitzQ, n = D.n || 0, c = Math.cos(n), s = Math.sin(n), Y = (y - D.po[1]) / q, W = (z - D.po[2]) / q; return sitzV[5].set((x - D.po[0]) / q, Y * c + W * s, W * c - Y * s); }
function sitzArm(F, D, sd, p) { if (sitzBm(F)) return sitzArm2(F, D, sd, p); const U = F.userData, m = SITZ_MASS; sitzGlied(sd < 0 ? U.armL : U.armR, sd < 0 ? U.unterarmL : U.unterarmR, sitzLokal(F, D, p), m.arm, m.hand, SITZ_K.set(sd * (0.35 + (D.a ?? 0.2)), -1, 0.25), 1.45); }
function sitzBein(F, D, sd, p) { if (sitzBm(F)) return sitzBein2(F, D, sd, p); const U = F.userData, m = SITZ_MASS; sitzGlied(sd < 0 ? U.beinL : U.beinR, sd < 0 ? U.knieL : U.knieR, sitzLokal(F, D, p), m.bein, m.fuss, SITZ_K.set(sd * (D.b ?? 0.12), 1, -0.45), 1.25); }
// Figur F (buildFigur, buildBatman) hinsetzen; k = Massstab der Fahrzeuggruppe, T = Turm, an dem sie haengt. Batman wird unter einem Dach etwas kleiner (die Ohren)
function sitzPose(F, D, k = 1, T = null) { if (sitzBm(F)) return sitzPose2(F, D, k, T); const U = F.userData, n = D.n || 0, q = U.sitzQ = (D.q || 1) * (U.cape && !D.cape && !D.turm ? 0.955 : 1);
  F.scale.setScalar(q / k); F.position.set(D.po[0] / k, (D.po[1] - SITZ_MASS.rumpf * q) / k, D.po[2] / k); if (T) F.position.sub(T.position); F.rotation.set(0, 0, 0); U.rumpf.position.y = SITZ_MASS.rumpf; U.rumpf.rotation.set(n, 0, 0); U.kopf.rotation.set(D.k ?? -n * 0.85, 0, 0); U.kopf.scale.setScalar(D.ks || 1);
  sitzArm(F, D, -1, D.hl); sitzArm(F, D, 1, D.hr); sitzBein(F, D, -1, D.fl); sitzBein(F, D, 1, D.fr); if (U.cape) U.cape.halt.visible = !!D.cape; }

// ---- Neue Figur (batman2.js, userData.bm2; Nicolas 2026-12-28: immer die neueste Bruce-Fassung ans Steuer) ----
// 1,86 m gross mit echten Proportionen und eigenem Skelett: Oberkoerper und Beine haengen beide an der Huefte, dazu Handgelenk, Finger und Fuss. Aus denselben Werten in SITZE gerechnet: sie sitzt SITZ_NEU.k mal so gross wie q,
// also gleich hoch im Auto. Reichen die Arme nicht bis zum Lenkrad, rutscht sie bis 9 cm nach vorne, streckt die Arme (bis 9 %) und lehnt sich vor (sitzNeig2)
const SITZ_NEU = { k: 1.1, huefte: 0.985, arm: 0.305, hand: 0.337, bein: 0.445, fuss: 0.442, rumpf: [0.115, 0.015], schulter: [0.2, 0.382, -0.003] }, SITZ_X = new THREE.Vector3(1, 0, 0), sitzQ2 = Array.from({ length: 4 }, () => new THREE.Quaternion());
const sitzBm = F => !!F.userData.bm2 && typeof BM2 !== "undefined";
// Punkt des Fahrzeugs im Raum der Figur, gemessen ab der Huefte
function sitzZu2(F, p, out) { const S = F.userData.sitz2; return out.set((p[0] - S.h[0]) / S.q, (p[1] - S.h[1]) / S.q, (p[2] - S.h[2]) / S.q); }
// Schulter (Seite s) bei Neigung n des Oberkoerpers, ab der Huefte
function sitzSchulter2(S, s, n, out) { const [ry, rz] = SITZ_NEU.rumpf, [x, y, z] = SITZ_NEU.schulter, a = Math.cos(S.hn), b = Math.sin(S.hn), c = Math.cos(n), d = Math.sin(n); return out.set(s * x, ry * a - rz * b + y * c - z * d, ry * b + rz * a + y * d + z * c); }
// Neigung: so weit zurueckgelehnt wie vorgesehen, aber beide Haende muessen ankommen
function sitzNeig2(F, D) { const S = F.userData.sitz2, z0 = S.h[2], [a, b] = [sitzV[0], sitzV[1]]; let n = D.n || 0; for (let i = 0; i < 30; i++, n -= 0.02) { const t = Math.min(1, i / 8); S.lang = 1 + 0.09 * t; S.h[2] = z0 - (S.rad ? 0 : 0.09 * t); S.hn = S.rad ? Math.max(-0.75, n * 0.75) : n * 0.55 + 0.03;
    const l = (SITZ_NEU.arm * S.lang + SITZ_NEU.hand + 0.265 * (S.lang - 1)) * 0.98; if ([-1, 1].every(s => sitzZu2(F, s < 0 ? D.hl : D.hr, a).distanceTo(sitzSchulter2(S, s, n, b)) < l)) break; } S.n = n; }
function sitzArm2(F, D, sd, p) { const U = F.userData, K = U.K, S = U.sitz2, n = sd < 0 ? "L" : "R", z = sitzZu2(F, p, sitzV[0]).sub(sitzSchulter2(S, sd, S.n, sitzV[1])).applyQuaternion(sitzQ2[0].setFromAxisAngle(SITZ_X, -S.n)); z.x += sd * 0.012;
  const b = BM2.kette(z, S.rad ? sitzV[2].set(sd, -0.25, 0.3) : sitzV[2].set(sd * (0.45 + (D.a ?? 0.2)), -1, 0.15), SITZ_NEU.arm * S.lang, SITZ_NEU.hand + 0.265 * (S.lang - 1), false, K["arm" + n].quaternion); K["unterarm" + n].rotation.set(b, 0, 0); K["unterarm" + n].position.y = K["ell" + n].position.y = -SITZ_NEU.arm * S.lang; K["hand" + n].position.y = -0.265 * S.lang;
  K["hand" + n].rotation.set(S.rad ? 0.12 : 0.1, sd * (S.rad ? 1.25 : 0.12), 0, "YXZ"); BM2.faust(K, n, 0.8); }   // Zweirad: Handruecken nach oben, Finger um den Griff; Auto: Daumen oben, Finger um den Kranz
function sitzBein2(F, D, sd, p) { const U = F.userData, K = U.K, S = U.sitz2, n = sd < 0 ? "L" : "R", q = sitzQ2[1].setFromAxisAngle(SITZ_X, S.hn), z = sitzZu2(F, p, sitzV[0]); z.y += 0.032; const f = S.rad ? -0.05 : Math.max(0.12, Math.min(0.6, 0.75 + z.y));   // je tiefer der Sitz, desto steiler stehen die Schuhe auf den Pedalen
  z.applyQuaternion(sitzQ2[2].copy(q).invert()); z.x -= sd * 0.092; const b = BM2.kette(z, sitzV[2].set(sd * (D.b ?? 0.14), 1, -0.45), SITZ_NEU.bein, SITZ_NEU.fuss, true, K["bein" + n].quaternion); K["knie" + n].rotation.set(-b, 0, 0);
  K["fuss" + n].quaternion.copy(q).multiply(K["bein" + n].quaternion).multiply(K["knie" + n].quaternion).invert().multiply(sitzQ2[3].setFromEuler(new THREE.Euler(f, -sd * 0.12, 0, "YXZ"))); K["zeh" + n].rotation.set(0, 0, 0); }
function sitzPose2(F, D, k, T) { const U = F.userData, K = U.K, rad = !!D.cape, q = (D.q || 1) * SITZ_NEU.k * (U.bm2 === "bat" && !rad && !D.turm ? 0.955 : 1);
  // Huefte: das neue Gesaess ist dicker (13 statt 10 cm unter dem Gelenk) und reicht weiter nach hinten
  const S = U.sitz2 = { q, rad, h: [D.po[0], D.po[1] + (0.13 * q - 0.1 * (D.q || 1)), D.po[2] - (rad || D.turm ? 0 : 0.035)], n: 0, hn: 0, lang: 1 }; sitzNeig2(F, D);
  F.scale.setScalar(q / k); F.position.set(S.h[0] / k, (S.h[1] - SITZ_NEU.huefte * q) / k, S.h[2] / k); if (T) F.position.sub(T.position); F.rotation.set(0, 0, 0);
  K.huefte.position.set(0, SITZ_NEU.huefte, 0); K.huefte.quaternion.setFromAxisAngle(SITZ_X, S.hn); K.rumpf.rotation.set(S.n - S.hn, 0, 0); K.kopf.rotation.set(D.k ?? Math.max(-0.75, -S.n * 0.9), 0, 0, "YXZ");
  for (const s of [-1, 1]) { sitzArm2(F, D, s, s < 0 ? D.hl : D.hr); sitzBein2(F, D, s, s < 0 ? D.fl : D.fr); } if (U.cape) { U.cape.mesh.visible = rad; U.cape.da = false; } }

// ---- im Fahrzeug ----
// Figur in das Fahrzeug C setzen (g = seine Gruppe). Was sich bewegt, wird gemerkt: Lenker (Gruppe mit userData.lenker, dreht um die Lenkachse), Steuerknueppel (rechte Hand)
function sitzSetzen(F, D, C, g, k = 1) { const T = D.turm && C.turret || null, B = C.cg2 || C.tb2, kn = B && B.knueppel, H = F.userData.halt = { g, L: null, K: (Array.isArray(kn) ? kn[kn.length - 1] : kn) || null, l: null, a: 0, x: 0, z: 0, fuss: 0 }; F.userData.gast = true; (T || g).add(F); sitzPose(F, D, k, T);
  if (D.cape) g.traverse(o => { if (o.userData.lenker) H.L = o; }); if (H.K) { const r = H.K.rotation.clone(); H.K.rotation.set(0, 0, 0); g.updateMatrixWorld(true); H.l = H.K.worldToLocal(g.localToWorld(new THREE.Vector3(...D.hr).divideScalar(k))); H.K.rotation.copy(r); } }
// je Bild: Haende gehen mit Lenkrad, Lenker und Knueppel mit, der Kopf schaut in die Kurve, der linke Fuss geht im Stand auf den Boden, der Umhang weht
function sitzStep(F, D, C, k, dt) { const U = F.userData, H = U.halt, w = C.wheels && C.wheels[0] && C.wheels[0].piv, a = w && !D.turm ? w.rotation.y : 0, v = Math.abs(C.v || 0), p = sitzV[6];
  if (H.K) { const r = H.K.rotation; if (Math.abs(r.x - H.x) + Math.abs(r.z - H.z) > 0.004) { H.x = r.x; H.z = r.z; H.g.worldToLocal(H.K.localToWorld(p.copy(H.l))); sitzArm(F, D, 1, p.multiplyScalar(k).toArray()); } }
  else if (Math.abs(a - H.a) > 0.003) { H.a = a;
    if (H.L) { H.L.updateMatrix(); for (const s of [-1, 1]) sitzArm(F, D, s, p.set(...(s < 0 ? D.hl : D.hr)).divideScalar(k).applyMatrix4(H.L.matrix).multiplyScalar(k).toArray()); }
    else if (D.rad) { const e = Math.max(-0.95, Math.min(0.95, a * 1.9)), r = (D.hr[0] - D.hl[0]) / 2, x = (D.hr[0] + D.hl[0]) / 2, c = Math.cos(e) * r, s = Math.sin(e) * r; for (const sd of [-1, 1]) sitzArm(F, D, sd, [x + sd * c, D.hr[1] + sd * s * 0.88, D.hr[2] - sd * s * 0.47]); } }   // Lenkrad: Kranz rund 28 Grad nach vorne geneigt
  U.kopf.rotation.y += (Math.max(-0.55, Math.min(0.55, a)) - U.kopf.rotation.y) * Math.min(1, dt * 6);
  if (D.steh) { const z = v < 0.8 ? 1 : 0; if (H.fuss !== z) { H.fuss = z > H.fuss ? Math.min(1, H.fuss + dt * 3.5) : Math.max(0, H.fuss - dt * 3.5); const f = H.fuss * H.fuss * (3 - 2 * H.fuss); sitzBein(F, D, -1, D.fl.map((q, i) => q + (D.steh[i] - q) * f)); } }
  if (sitzBm(F)) { BM2.augen(F, dt); if (U.cape && D.cape) BM2.umhang(F, dt, { mit: true, wind: [0, Math.max(1.5, Math.min(13, v * 0.7))] }); return; }
  if (U.cape && D.cape && typeof batUmhang === "function") batUmhang(F, dt, Math.max(4.5, v), false, false); }

// ---- Fahrer in Fahrzeugen, die von selbst fahren: Busse, Geld- und Gefangenentransporter (sobald die feine Fassung mit klaren Scheiben steht) und der Polizeihubschrauber im Einsatz ----
const SITZ_LEUTE = { bus: { oberteil: 0x8fa9c4, hose: 0x20263a, schuhe: 0x121316 }, geld: { oberteil: 0x23272d, hose: 0x1a1c20, schuhe: 0x0e0f11 }, polizei: { oberteil: 0x1b2a4d, hose: 0x141c33, schuhe: 0x0e0f11 } }, SITZ_KOEPFE = [{ haut: 0xe0b48c, haar: 0x3a2414, frisur: 0 }, { haut: 0x8a5a3a, haar: 0x14100c, frisur: 2 }, { haut: 0xf0c8a4, haar: 0x7a5a2c, frisur: 1 }, { haut: 0xc99468, haar: 0x1c1712, frisur: 0, bart: true }, { haut: 0xd8a880, haar: 0x8c8c8c, frisur: 3 }];
let sitzNr = 0;
// o = Halter (Bus, Hubschrauber), g = Gruppe, D = Haltung oder null (niemand)
function sitzNpc(o, art, g, D) { let N = o.sitzNpc; if (!D) { if (N) N.F.removeFromParent(); return; } if (!N) N = o.sitzNpc = { F: buildFigur({ ...SITZ_KOEPFE[sitzNr++ % SITZ_KOEPFE.length], ...SITZ_LEUTE[art], schulter: 1.1 }), D: null }; if (N.F.parent === g && N.D === D) return; N.D = D; sitzSetzen(N.F, D, o, g); }
function sitzNpcs() { if (typeof GBUS !== "undefined") for (const b of GBUS.buses) { const H = b.nah; sitzNpc(b, !b.tr ? "bus" : b.tr.name === "Geldtransporter" ? "geld" : "polizei", b.g, H && H.S && b.g.visible ? SITZE[H.typ.sitz] : null); }
  if (typeof HELI !== "undefined" && typeof HEINS !== "undefined") sitzNpc(HELI, "polizei", HELI.g, HEINS.phase && !HELI.on && HELI.g.visible ? sitzVon(HELI) : null); }
