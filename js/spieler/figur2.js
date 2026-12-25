// Batverse - Figuren 2, Koerper und Kleidung (zweite Fassung neben figur.js, vorerst nur Werkstatt: werkstatt/figuren-neu.js). FIG2.figurHolen(Angaben) -> Gruppe, FIG2.gelenkeVon(Gruppe) -> Gelenke fuer FIG2.haltung.
// 2026-12-25 aus dem Casino Tycoon uebernommen (Repo CasinoTycoon, Commit 2f3ec83): js/teile/figur.js. Einzige Aenderung: echter Schatten statt eines gemalten Flecks (figurVorlage).
// Aufbau und Gelenke stammen urspruenglich aus figur.js. Fuesse bei y 0, Blick nach -z, 1,78 m gross. Wer was traegt, steht in figur2-leute.js, wie sie sich bewegen, in figur2-haltung.js, die Koepfe in figur2-kopf.js.
"use strict";
{
  const { mische, stufe, ton, flaeche, huelle, schnitt, weiter, abschnitt, streifen, teil, kugel, kasten, rohr, diamant, gelenk, zusammenfassen, MASSE, GELENKE, kopfBauen } = FIG2;
  const NORM = { haut: 0xe0b48c, haar: 0x2a1a10, augen: 0x4a3222, oberteil: 0x22324a, hose: 0x2a2c30, schuhe: 0x15161a, hemd: 0xf1ede4, frisur: "kurz", kleidung: "anzug", schulter: 1, bauch: 1, groesse: 1 };
  const HUEFTE = MASSE.schenkel + MASSE.wade - MASSE.ansatz; // Hoehe des Drehpunkts von Rumpf und Beinen
  const STOCK_WINKEL = 0.62; // so ist der linke Unterarm mit Stock geneigt, siehe figur2-haltung.js
  const GOLD = 0xe0ae35, DUNKEL = 0x0c0e12;

  // ---- Koerper. Hoehen ab der Huefte, Arme ab der Schulter oder dem Ellbogen, Beine ab der Huefte oder dem Knie. Ringe: [Hoehe, halbe Breite, halbe Tiefe, Mitte nach hinten] ----
  const RUMPF = {
    mann: [[-0.11, 0.1, 0.07, 0.012], [-0.05, 0.16, 0.108, 0.01], [0.04, 0.164, 0.116, 0.006], [0.12, 0.158, 0.111, 0], [0.22, 0.168, 0.118, 0], [0.32, 0.186, 0.125, 0.002],
      [0.4, 0.202, 0.121, 0.008], [0.45, 0.205, 0.101, 0.014], [0.48, 0.19, 0.084, 0.018], [0.505, 0.128, 0.072, 0.018], [0.535, 0.066, 0.06, 0.014]],
    frau: [[-0.11, 0.1, 0.075, 0.014], [-0.05, 0.168, 0.116, 0.014], [0.04, 0.164, 0.115, 0.008], [0.12, 0.132, 0.097, 0.002], [0.2, 0.138, 0.102, 0], [0.28, 0.153, 0.124, -0.009], [0.34, 0.162, 0.128, -0.01],
      [0.4, 0.168, 0.109, 0.005], [0.45, 0.17, 0.089, 0.014], [0.48, 0.156, 0.075, 0.018], [0.505, 0.102, 0.065, 0.018], [0.535, 0.056, 0.053, 0.014]],
  };
  const HALS = [[0.49, 0.062, 0.06, 0.016], [0.54, 0.052, 0.052, 0.01], [0.6, 0.049, 0.052, 0.008], [0.65, 0.047, 0.05, 0.008]];
  const ARM = [[-0.32, 0, 0], [-0.31, 0.03, 0.032], [-0.28, 0.041, 0.043], [-0.21, 0.046, 0.049], [-0.12, 0.053, 0.057], [-0.05, 0.058, 0.063], [-0.005, 0.055, 0.061], [0.025, 0.04, 0.047], [0.04, 0.018, 0.022], [0.043, 0, 0]];
  const KURZARM = [[-0.15, 0.045, 0.047], [-0.152, 0.063, 0.067], [-0.05, 0.065, 0.07], [0, 0.061, 0.067], [0.031, 0.045, 0.052], [0.047, 0.019, 0.023], [0.05, 0, 0]];
  const UNTERARM = [[-0.245, 0.024, 0.027], [-0.2, 0.029, 0.032], [-0.12, 0.038, 0.04], [-0.05, 0.043, 0.045], [0, 0.04, 0.042], [0.02, 0.028, 0.03], [0.03, 0, 0]];
  const HAND = [[-0.43, 0, 0, -0.024], [-0.426, 0.012, 0.024, -0.024], [-0.4, 0.0165, 0.034, -0.017], [-0.35, 0.0185, 0.042, -0.006], [-0.305, 0.021, 0.044, 0], [-0.265, 0.022, 0.036], [-0.235, 0.024, 0.028]];
  const DAUMEN = [[-0.05, 0, 0], [-0.045, 0.008, 0.009], [-0.02, 0.0105, 0.0115], [0.01, 0.011, 0.012], [0.02, 0, 0]];
  const SCHENKEL = [[-0.475, 0, 0], [-0.465, 0.038, 0.042], [-0.43, 0.055, 0.058], [-0.36, 0.061, 0.064], [-0.24, 0.072, 0.076], [-0.12, 0.083, 0.086], [-0.04, 0.086, 0.088], [0.01, 0.074, 0.084], [0.04, 0.04, 0.05], [0.045, 0, 0]];
  const WADE = [[-0.4, 0.034, 0.038, 0.004], [-0.33, 0.034, 0.039, 0.006], [-0.22, 0.045, 0.05, 0.01], [-0.12, 0.052, 0.058, 0.01], [-0.04, 0.051, 0.055, 0.003], [0, 0.053, 0.056], [0.03, 0.036, 0.04], [0.042, 0, 0]];
  const HOSENBEIN = [[-0.425, 0.045, 0.05, 0.004], [-0.425, 0.053, 0.061, 0], [-0.3, 0.054, 0.06, 0.004], [-0.12, 0.057, 0.062, 0.006]]; // faellt gerade auf den Schuh
  const SCHUH = [[-0.078, 0, 0], [-0.072, 0.026, 0.03], [-0.045, 0.037, 0.042], [0, 0.039, 0.046], [0.05, 0.041, 0.034], [0.1, 0.045, 0.026], [0.15, 0.039, 0.021], [0.178, 0.02, 0.014], [0.184, 0, 0]]; // von hinten nach vorne
  const GAMASCHE = [[-0.06, 0, 0], [-0.055, 0.034, 0.038], [0, 0.0415, 0.0485], [0.05, 0.0435, 0.0365], [0.085, 0.044, 0.029], [0.09, 0, 0]];
  // Schultern und Bauch nach Statur
  const statur = (o) => RUMPF[o.frau ? "frau" : "mann"].map(([y, b, t, m]) => {
    const voll = Math.max(0, 1 - Math.abs(y - 0.13) / 0.25) * (o.bauch - 1), breit = o.schulter * (o.frau ? 0.97 : 1);
    return [y, b * (1 + (breit - 1) * stufe(y, 0.2, 0.42)) * (1 + 0.4 * voll), t * (1 + 0.75 * voll), m - 0.06 * voll];
  });

  // ---- Schneiderei: legt Stoff, Knoepfe und Kragen genau auf den Rumpf. d ist immer der Abstand vom Koerper. ----
  function schneiderei(rumpf, form) {
    const amRumpf = (w, y, d = 0, f = form) => { const [b, t, m] = schnitt(f, y); return [Math.sin(w) * (b + d), y, m - Math.cos(w) * (t + d)]; };
    const vorne = (x, y, d, f = form) => amRumpf(Math.asin(Math.max(-1, Math.min(1, x / (schnitt(f, y)[0] + d)))), y, d, f);
    // Stoffstueck, das dem Koerper vorne folgt: Zeilen [Hoehe, links, rechts] von unten nach oben. Auf jeder Hoehe, wo der Koerper knickt, kommt eine Zeile dazu.
    function stoff(farbe, d, zeilen, f = form) {
      const knicke = f.map(([y]) => y).filter((y) => y > zeilen[0][0] + 0.004 && y < zeilen.at(-1)[0] - 0.004 && !zeilen.some((q) => Math.abs(q[0] - y) < 0.004));
      const hoehen = [...zeilen.map(([y]) => y), ...knicke].sort((a, b) => a - b);
      return teil(rumpf, flaeche(hoehen.map((y) => { const [a, b] = schnitt(zeilen, y); return [0, 1, 2, 3, 4].map((i) => vorne(mische(a, b, i / 4), y, d, f)); })), farbe);
    }
    return {
      rumpf, form, amRumpf, vorne, stoff,
      beide(farbe, d, zeilen, f) { stoff(farbe, d, zeilen, f); stoff(farbe, d, zeilen.map(([y, a, b]) => [y, -b, -a]), f); }, // links und rechts gleich
      ring: (farbe, ringe, n = 14) => teil(rumpf, huelle(ringe, n), farbe),
      knopf: (farbe, x, y, d, r = 0.0075) => kugel(rumpf, farbe, r, ...vorne(x, y, d), [1, 1, 0.5], 6),
      kragen(farbe) {
        teil(rumpf, huelle([[0.5, 0.082, 0.076, 0.016], [0.545, 0.065, 0.065, 0.011], [0.548, 0.054, 0.054, 0.011]], 14), farbe);
        for (const s of [-1, 1]) kasten(rumpf, farbe, 0.034, 0.046, 0.007, s * 0.031, 0.503, -0.066, s * 0.55).rotation.x = 0.42;
      },
    };
  }

  // Anzug und offene Jacke
  function jackeBauen({ form, stoff, beide, ring, knopf, kragen, rumpf }, o) {
    const d = 0.013, jacke = o.kleidung === "jacke", revers = o.revers ?? ton(o.oberteil, jacke ? 0.75 : 1.5), [b, t] = schnitt(form, -0.04);
    const schnittmuster = [[-0.085, b + 0.044, t + 0.068, 0.004], [-0.03, b + 0.034, t + 0.046, 0.006], ...abschnitt(form, 0.06, 0.508, d).slice(1, -1)]; // unten weit genug fuer die Beine
    ring(o.oberteil, [[-0.085, 0.15, 0.12, 0.01], ...schnittmuster, [0.508, 0.09, 0.05, 0.018]], 16);
    if (jacke) {
      stoff(o.hemd, 0.002, [[-0.084, -0.066, 0.066], [0.04, -0.055, 0.055], [0.2, -0.05, 0.05], [0.36, -0.055, 0.055], [0.44, -0.06, 0.06], [0.5, -0.06, 0.06]], schnittmuster);
      beide(revers, d + 0.007, [[0.06, 0.05, 0.064], [0.2, 0.046, 0.068], [0.34, 0.046, 0.094], [0.4, 0.052, 0.106], [0.45, 0.056, 0.09], [0.515, 0.05, 0.074]]);
      ring(revers, [[0.488, 0.092, 0.083, 0.018], [0.55, 0.074, 0.07, 0.02], [0.552, 0.064, 0.06, 0.02]]);
      return;
    }
    if (o.frau) stoff(o.haut, d + 0.004, [[0.4, -0.003, 0.003], [0.46, -0.032, 0.032], [0.505, -0.05, 0.05]]); else kragen(o.hemd);
    stoff(o.hose, 0.002, [[-0.0845, -0.014, 0.014], [0.04, 0.002, 0.004]], schnittmuster); // unten steht das Sakko etwas offen
    stoff(o.hemd, d + 0.002, [[0.17, -0.003, 0.003], [0.25, -0.024, 0.024], [0.35, -0.043, 0.043], [0.44, -0.058, 0.058], [0.5, -0.06, 0.06]]);
    beide(revers, d + 0.007, [[0.17, 0, 0.014], [0.25, 0.021, 0.056], [0.34, 0.039, 0.095], [0.385, 0.047, 0.112], [0.392, 0.048, 0.094], [0.45, 0.056, 0.098], [0.515, 0.05, 0.078]]);
    for (const y of [0.14, 0.065]) knopf(o.knoepfe ?? ton(o.oberteil, 0.5), 0.012, y, d + 0.001, 0.009);
    if (o.tuch) stoff(o.tuch, d + 0.004, [[0.335, -0.142, -0.1], [0.358, -0.142, -0.1], [0.385, -0.134, -0.108]]);
    if (o.nadelstreifen) for (let i = 0; i < 18; i++) {
      const w = (i + 0.5) / 18 * Math.PI * 2 - Math.PI;
      teil(rumpf, streifen(schnittmuster, w, -0.082, Math.abs(w) < 0.45 ? 0.15 : 0.46, 0.006, 0.0025), o.nadelstreifen);
    }
  }
  function kleidBauen({ form, beide, ring }, o) {
    ring(o.haut, abschnitt(form, 0.38, 0.535));
    ring(o.oberteil, abschnitt(form, 0.105, o.traeger ? 0.4 : 0.455, 0.006), 16);
    if (o.traeger) beide(o.oberteil, 0.008, [[0.39, 0.075, 0.1], [0.45, 0.07, 0.095], [0.5, 0.065, 0.085]]);
    ring(o.guertel ?? ton(o.oberteil, 0.7), abschnitt(form, 0.09, 0.135, 0.014), 16);
  }
  // Hemd, Bluse, T-Shirt, Pullover, Weste, Uniform. locker: faellt ueber die Hose
  function hemdBauen({ form, amRumpf, vorne, stoff, beide, ring, knopf, kragen, rumpf }, o, art) {
    const pulli = art === "pulli", locker = pulli || art === "tshirt" || o.locker, d = pulli ? 0.013 : 0.008, unten = !locker ? 0.045 : o.rock === undefined ? -0.055 : 0.03, farbe = art === "weste" ? o.hemd : o.oberteil;
    const weit = locker ? form.map(([y, b, t, m]) => { const f = 0.02 * (1 - stufe(y, -0.03, 0.14)); return [y, b + f, t + f, m]; }) : form;
    ring(farbe, abschnitt(weit, unten, 0.525, d), 16);
    if (locker) ring(ton(farbe, 0.78), abschnitt(weit, unten - 0.003, unten + (pulli ? 0.045 : 0.012), d + 0.004), 16); // Saum
    else if (art !== "weste") { ring(o.guertel ?? 0x1c1410, abschnitt(form, 0.03, 0.068, d + 0.004), 16); kasten(rumpf, 0xcaa24a, 0.04, 0.032, 0.008, ...vorne(0, 0.049, d + 0.008)); }
    if (art === "tshirt") ring(ton(farbe, 0.82), [[0.497, 0.088, 0.08, 0.017], [0.526, 0.07, 0.066, 0.014], [0.527, 0.06, 0.056, 0.014]]);
    if (pulli) ring(ton(farbe, 0.82), [[0.49, 0.092, 0.084, 0.017], [0.53, 0.071, 0.068, 0.014], [0.531, 0.06, 0.056, 0.014]]);
    if (o.hemdkragen) kragen(o.hemd);
    if (["hemd", "bluse", "weste", "uniform"].includes(art)) {
      kragen(art === "weste" ? o.hemd : ton(farbe, 1.3));
      if (!o.krawatte && !o.fliege) stoff(o.haut, d + 0.002, [[0.43, -0.004, 0.004], [0.47, -0.02, 0.02], [0.52, -0.034, 0.034]]); // oberster Knopf offen
    }
    if (["hemd", "bluse", "uniform"].includes(art)) { // Knopfleiste
      stoff(ton(farbe, 1.25), d + 0.002, [[unten + 0.02, -0.013, 0.013], [0.25, -0.013, 0.013], [0.43, -0.013, 0.013]]);
      for (let y = 0.11; y < 0.44; y += 0.075) knopf(ton(farbe, 0.5), 0, y, d + 0.003, 0.0065);
    }
    if (art === "weste") {
      ring(o.oberteil, abschnitt(form, -0.035, 0.47, d + 0.007), 16);
      stoff(o.hemd, d + 0.0085, [[0.24, -0.003, 0.003], [0.32, -0.034, 0.034], [0.4, -0.056, 0.056], [0.475, -0.075, 0.075]]);
      for (const y of [0.2, 0.135, 0.07, 0.005]) knopf(o.knoepfe ?? 0x6a6d74, 0, y, d + 0.008, 0.0085);
    }
    if (art === "uniform") { // Abzeichen, Schulterklappen, Funkgeraet
      knopf(0xd4a640, -0.088, 0.365, d + 0.004, 0.021);
      for (const s of [-1, 1]) kasten(rumpf, DUNKEL, 0.075, 0.012, 0.045, s * 0.128 * o.schulter, 0.507, 0.016, -s * 0.42);
      kasten(rumpf, DUNKEL, 0.045, 0.1, 0.035, ...amRumpf(-1.25, 0.05, 0.028));
      kasten(rumpf, DUNKEL, 0.022, 0.05, 0.02, ...vorne(0.1, 0.4, d + 0.012));
    }
    if (o.traeger) beide(o.traeger, d + 0.004, [[0.06, 0.07, 0.092], [0.25, 0.074, 0.096], [0.4, 0.08, 0.102], [0.505, 0.082, 0.1]]);
    if (o.streifen) for (const y of [0.13, 0.23, 0.33]) ring(o.streifen, abschnitt(form, y, y + 0.045, d + 0.002).slice(1, -1), 16);
    if (o.karo) {
      for (let i = 0; i < 14; i++) teil(rumpf, streifen(weit, (i + 0.5) / 14 * Math.PI * 2, unten + 0.015, 0.46, 0.013, d + 0.005), o.karo);
      for (let y = -0.02; y < 0.42; y += 0.085) ring(o.karo, abschnitt(weit, y, y + 0.024, d + 0.004).slice(1, -1), 16);
    }
  }
  // Der Rock haengt an der Huefte, nicht am Oberkoerper, und gibt beim Gehen unten nach, damit die Beine darunter bleiben. platz: so weit reicht er im Stehen vorne und hinten dort, wo die Beine sind.
  const ROECKE = {
    kurz: { saum: -0.42, platz: 0.2, ringe: [[-0.42, 0.205, 0.202, 0.005], [-0.42, 0.242, 0.236, 0.005], [-0.408, 0.242, 0.236, 0.005], [-0.24, 0.218, 0.198, 0.008]] },
    lang: { saum: -0.82, platz: 0.265, ringe: [[-0.82, 0.215, 0.24, 0.005], [-0.82, 0.262, 0.288, 0.005], [-0.806, 0.262, 0.288, 0.005], [-0.62, 0.226, 0.238, 0.005], [-0.42, 0.2, 0.204, 0.006]] }, // endet ueber dem Schuh, sonst stoesst die Spitze beim Gehen durch den Stoff
  };
  // Oben verschwindet er deutlich unter Guertel oder Bluse: Der Oberkoerper bewegt sich beim Gehen gegen die Huefte, fast gleich weite Lagen wuerden dabei flimmern.
  const NAHT = { kleid: { bund: 0.11, oben: [[0, 0.012], [0.06, 0.008], [0.125, -0.006]] }, sonst: { bund: 0.05, oben: [[-0.02, 0.012], [0.015, 0.006], [0.035, -0.004], [0.07, -0.014]] } };
  function rockBauen(rock, form, art, farbe, naht) {
    teil(rock, huelle([...art.ringe, [-0.1, 0.19, 0.152, 0.012], ...naht.oben.map(([y, d]) => { const [b, t, m] = schnitt(form, y); return [y, b + d, t + d, m]; })], 18), farbe);
  }

  // Zwei Formen zum Ueberblenden: Saum vorne weiter und Saum hinten weiter, am Bund bewegt sich nichts. Wie stark, sagt figur2-haltung.js (gelenke.rock.stoff, 0 = haengt gerade, 1 = doppelt so weit).
  const BUND = -0.05;
  function nachgiebig(netz, saum) {
    const p = netz.geometry.attributes.position, formen = [new Float32Array(p.count * 3), new Float32Array(p.count * 3)];
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i); formen[z < 0 ? 0 : 1][i * 3 + 2] = z * Math.min(1, Math.max(0, (BUND - p.getY(i)) / (BUND - saum))); }
    netz.geometry.morphAttributes.position = formen.map((a) => new THREE.BufferAttribute(a, 3));
    netz.geometry.morphTargetsRelative = true;
    netz.updateMorphTargets();
  }

  // ---- Was man dazu traegt ----
  // Tupfen, Blumen oder Glitzer gleichmaessig verstreuen: zwei Zahlenfolgen von 0 bis 1, die sich nie zu Linien ordnen
  const streuen = (i) => [(i * 0.7549) % 1, (i * 0.5698) % 1];
  function zierdeBauen({ rumpf, form, amRumpf, vorne, stoff, knopf }, o, rock) {
    const anzug = o.kleidung === "anzug";
    if (o.muster) for (let i = 0; i < 34; i++) {
      const [u, v] = streuen(i), y = o.kleidung === "kleid" ? -0.38 + u * 0.78 : 0.06 + u * 0.38, w = v * Math.PI * 2, tief = (y + 0.42) / 0.4;
      const [x, , z] = y < -0.02 && rock ? [Math.sin(w) * mische(0.236, 0.186, tief), 0, 0.008 - Math.cos(w) * mische(0.232, 0.146, tief)] : amRumpf(w, y, 0.009);
      kugel(y < 0.02 && rock ? rock : rumpf, o.muster[i % o.muster.length], o.tupfen ?? 0.017, x, y, z, [1, 1, 0.25], 6).rotation.y = -w;
    }
    if (o.krawatte) {
      const lang = [[0.075, -0.002, 0.002], [0.11, -0.022, 0.022], [0.3, -0.018, 0.018], [0.47, -0.011, 0.011]], schmal = [[0.2, -0.007, 0.007], [0.34, -0.01, 0.01], [0.47, -0.008, 0.008]];
      stoff(o.krawatte, anzug ? 0.018 : 0.014, o.schmal ? schmal : anzug ? [[0.2, -0.015, 0.015], [0.34, -0.021, 0.021], [0.47, -0.012, 0.012]] : lang);
      kasten(rumpf, ton(o.krawatte, 0.85), 0.03, 0.026, 0.018, 0, 0.492, -0.074);
    }
    if (o.fliege) {
      kasten(rumpf, ton(o.fliege, 0.8), 0.014, 0.018, 0.016, 0, 0.497, -0.077);
      for (const s of [-1, 1]) { const k = teil(rumpf, new THREE.ConeGeometry(0.021, 0.04, 4), o.fliege, s * 0.026, 0.497, -0.076); k.rotation.z = s * Math.PI / 2; k.scale.z = 0.5; }
    }
    if (o.kette) teil(rumpf, new THREE.TorusGeometry(0.068, 0.0075, 5, 20), o.kette, 0, 0.497, -0.012).rotation.x = Math.PI / 2 - 0.42;
    if (o.anhaenger) knopf(o.kette, 0, 0.42, 0.012, 0.012);
    if (o.schild) stoff(0xf1ede4, 0.022, [[0.345, 0.07, 0.118], [0.365, 0.07, 0.118]]);
    if (o.stola) { // liegt ueber Ruecken und Oberarmen, die Enden haengen vorne herab
      const bogen = Array.from({ length: 17 }, (_, i) => 0.62 + (i / 16) * (Math.PI * 2 - 1.24));
      teil(rumpf, flaeche([[0.2, 0.262, 0.16], [0.22, 0.282, 0.178], [0.34, 0.284, 0.176], [0.43, 0.268, 0.15], [0.45, 0.245, 0.13]].map(([y, b, t]) => bogen.map((w) => [Math.sin(w) * b, y, 0.012 - Math.cos(w) * t]))), o.stola);
      for (const s of [-1, 1]) teil(rumpf, huelle([[-0.2, 0.03, 0.01], [-0.2, 0.046, 0.017], [0.1, 0.05, 0.02], [0.36, 0.052, 0.026], [0.4, 0.03, 0.02]], 8), o.stola, s * 0.142, 0, -0.142);
    }
    if (o.umhang) { // bodenlang, vorne offen, mit hellem Futter und Pelzkragen
      const bahn = [[-0.86, 0.43, 0.36], [-0.45, 0.4, 0.31], [0, 0.365, 0.25], [0.28, 0.34, 0.2], [0.42, 0.285, 0.155], [0.485, 0.17, 0.11]], bogen = (n, luecke) => Array.from({ length: n }, (_, i) => luecke + (i / (n - 1)) * (Math.PI * 2 - 2 * luecke));
      const seite = (d) => bahn.map(([y, b, t]) => bogen(19, 0.95).map((w, i) => { const falte = y < 0.3 ? 0.012 * Math.sin(i * 2.6) : 0; return [Math.sin(w) * (b - d + falte), y, 0.02 - Math.cos(w) * (t - d + falte)]; }));
      teil(rumpf, flaeche(seite(0)), o.umhang);
      teil(rumpf, flaeche(seite(0.006).map((zeile) => zeile.reverse())), o.futter);
      bogen(15, 0.75).forEach((w, i) => kugel(rumpf, i % 3 === 1 ? 0xdfe9f2 : 0xffffff, 0.05, Math.sin(w) * 0.17, 0.487 - 0.02 * Math.cos(w), 0.015 - Math.cos(w) * 0.115, [1, 0.8, 1], 7));
    }
    if (o.glitzer) for (let i = 0; i < 46; i++) {
      const [u, v] = streuen(i), y = -0.1 + u * 0.55, w = v * 2.6 - 1.3;
      teil(rumpf, new THREE.OctahedronGeometry(0.0115), o.glitzer[i % o.glitzer.length], ...amRumpf(w, y, 0.019 + (y < 0 ? 0.018 : 0))).rotation.y = -w;
    }
    if (o.anstecker) diamant(rumpf, 0.044, ...vorne(0, 0.375, 0.05));
  }
  // Waffen quer vor der Brust: Der Lauf zeigt nach links oben, die rechte Hand ist am Griff, die linke vorne. Die Arme dazu stellt figur2-haltung.js.
  function waffeBauen(rumpf, art, vor) {
    const g = gelenk(rumpf, "waffe", 0.005, 0.235, -0.215 - vor), STAHL = 0x646a75, SCHWARZ = 0x26282e, HOLZ = 0x7a4322, lang = art === "gewehr";
    const box = (farbe, b, h, t, x, y, dreh = 0) => kasten(g, farbe, b, h, t, x, y, 0, dreh), lauf = (farbe, r, l, x, y = 0.006) => rohr(g, farbe, r, l, x, y, 0);
    g.rotation.z = -0.62;
    if (art === "schlaeger") {
      teil(g, huelle([[-0.42, 0, 0], [-0.415, 0.024, 0.024], [-0.3, 0.033, 0.033], [-0.12, 0.028, 0.028], [0.1, 0.015, 0.015], [0.3, 0.012, 0.012], [0.31, 0.02, 0.02], [0.325, 0, 0]], 10), 0xd0a064).rotation.z = -Math.PI / 2;
      lauf(SCHWARZ, 0.0155, 0.17, 0.21, 0);
    } else if (art === "tommy") { // Trommelmagazin, Holzgriffe
      box(STAHL, 0.24, 0.05, 0.036, 0.02, 0); lauf(STAHL, 0.011, 0.2, -0.2, 0.008); lauf(SCHWARZ, 0.017, 0.04, -0.3, 0.008);
      box(HOLZ, 0.1, 0.036, 0.04, -0.155, -0.02); box(HOLZ, 0.026, 0.075, 0.03, 0.075, -0.055, 0.25); box(HOLZ, 0.17, 0.05, 0.034, 0.21, -0.022, -0.2);
      rohr(g, SCHWARZ, 0.056, 0.036, -0.045, -0.07, 0, "z"); rohr(g, 0x8a8d94, 0.02, 0.04, -0.045, -0.07, 0, "z");
    } else { // mp und gewehr
      box(SCHWARZ, lang ? 0.3 : 0.25, 0.058, 0.038, 0.02, 0); lauf(STAHL, 0.01, lang ? 0.26 : 0.12, lang ? -0.25 : -0.16); lauf(SCHWARZ, 0.016, lang ? 0.05 : 0.1, lang ? -0.39 : -0.25);
      box(STAHL, 0.13, 0.044, 0.042, -0.14, -0.002); box(SCHWARZ, 0.026, 0.078, 0.03, 0.09, -0.06, 0.25); box(STAHL, 0.03, lang ? 0.09 : 0.13, 0.022, 0, lang ? -0.07 : -0.09, -0.12);
      box(SCHWARZ, 0.14, 0.022, 0.026, 0.22, 0.008); box(SCHWARZ, 0.024, 0.09, 0.03, 0.29, -0.02);
      if (lang) { lauf(SCHWARZ, 0.018, 0.15, 0.02, 0.058); lauf(0x4f86a8, 0.015, 0.152, 0.02, 0.058); } else box(STAHL, 0.05, 0.026, 0.022, 0.03, 0.042); // Zielfernrohr
    }
  }

  // Wischmopp vor dem Koerper, beide Haende am Stiel. Er gehoert zum Oberkoerper: Dreht der sich beim Wischen, faehrt der Mopp ueber den Boden.
  const STIEL = [[0.05, 0.27, -0.27], [-0.02, -0.89, -0.76]]; // oben und unten, danach richten sich die Arme in figur2-haltung.js
  function moppBauen(rumpf) {
    const [oben, unten] = STIEL.map((p) => new THREE.Vector3(...p)), weg = oben.clone().sub(unten), stiel = teil(rumpf, new THREE.CylinderGeometry(0.014, 0.014, weg.length() + 0.12, 8), 0xb07a45);
    stiel.position.copy(unten).addScaledVector(weg, 0.53);
    stiel.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), weg.normalize());
    kasten(rumpf, 0x3f6f9a, 0.3, 0.035, 0.07, unten.x, unten.y + 0.03, unten.z);
    teil(rumpf, huelle([[-0.05, 0.18, 0.085], [-0.045, 0.2, 0.105], [0, 0.165, 0.05], [0.014, 0, 0]], 14), 0xe9e4d8, unten.x, unten.y, unten.z);
  }

  // ---- Arme und Beine, s = -1 links, 1 rechts ----
  const rundum = (n) => Array.from({ length: n }, (_, i) => i / n * Math.PI * 2 + 0.3);
  function armBauen(rumpf, o, art, s) {
    const n = s < 0 ? "L" : "R", dick = o.frau ? 0.86 : 1 + (o.bauch - 1) * 0.15, breit = o.schulter * (o.frau ? 0.97 : 1);
    const arm = gelenk(rumpf, `arm${n}`, s * (o.frau ? 0.164 : 0.198) * breit, 0.44, 0.012), unterarm = gelenk(arm, `unterarm${n}`, 0, -0.28);
    const lang = !o.kurzarm && !["tshirt", "kleid"].includes(art), dickerStoff = ["anzug", "jacke", "pulli"].includes(art), aermel = art === "weste" ? o.hemd : art === "kleid" && !o.aermel ? o.haut : o.oberteil;
    arm.rotation.order = "ZXY"; // erst um die eigene Achse drehen, dann schwingen, dann abspreizen
    teil(arm, huelle(weiter(ARM, dickerStoff ? 0.006 : 0, dick), 10), lang ? aermel : o.haut);
    if (lang) {
      teil(unterarm, huelle(weiter(UNTERARM.slice(1), dickerStoff ? 0.007 : 0.004, dick), 10), aermel);
      teil(unterarm, huelle([[-0.232, 0.024, 0.027], ...weiter([[-0.232, 0.032, 0.035], [-0.196, 0.0355, 0.0385]], 0, dick)], 10), art === "pulli" ? ton(aermel, 0.78) : art === "jacke" ? aermel : art === "anzug" ? o.hemd : ton(aermel, 1.3)); // Manschette
    } else {
      teil(unterarm, huelle(weiter(UNTERARM, 0, dick), 10), o.haut);
      if (aermel !== o.haut) teil(arm, huelle(weiter(KURZARM, 0, dick), 10), aermel);
    }
    teil(unterarm, huelle(weiter(HAND, o.handschuhe ? 0.004 : 0, dick), 8), o.handschuhe ?? o.haut);
    teil(unterarm, huelle(DAUMEN, 6), o.handschuhe ?? o.haut, -s * 0.006, -0.285, -0.036 * dick).rotation.x = 0.45;
    if (o.nadelstreifen) for (const w of rundum(5)) { teil(arm, streifen(weiter(ARM, 0.0085, dick), w, -0.27, 0, 0.005), o.nadelstreifen); teil(unterarm, streifen(weiter(UNTERARM, 0.0095, dick), w, -0.19, 0, 0.005), o.nadelstreifen); }
    if (s > 0) return; // Uhr, Stock und Tasche sind links, rechts wird gespielt
    if (o.uhr) teil(unterarm, huelle(weiter([[-0.232, 0.031, 0.034], [-0.216, 0.032, 0.035]], 0, dick), 10), o.uhr);
    if (o.stock !== undefined) {
      const q = gelenk(unterarm, "stock", 0, -0.345, -0.012);
      q.rotation.x = -STOCK_WINKEL;
      rohr(q, o.stock, 0.0105, 0.86, 0, -0.39, 0, "y"); kugel(q, GOLD, 0.026, 0, 0.05, 0, [1, 1, 1], 8); rohr(q, GOLD, 0.0125, 0.03, 0, -0.01, 0, "y");
    }
    if (o.tasche !== undefined) {
      const q = gelenk(unterarm, "tasche", 0.012, -0.36, -0.045);
      q.rotation.set(-0.5, 0.35, 0);
      kasten(q, o.tasche, 0.19, 0.11, 0.036, 0.03, 0, 0); kasten(q, GOLD, 0.192, 0.014, 0.04, 0.03, 0.053, 0); kugel(q, GOLD, 0.012, 0.03, 0.062, -0.012, [1, 1, 1], 6);
    }
  }
  function beinBauen(huefte, o, rock, s) {
    const n = s < 0 ? "L" : "R", dick = (o.frau ? 0.95 : 1) + (o.bauch - 1) * 0.12, bein = gelenk(huefte, `bein${n}`, s * 0.084, MASSE.ansatz), knie = gelenk(bein, `knie${n}`, 0, -MASSE.schenkel);
    if (rock) { // unter dem kurzen Rock sieht man nur die Waden, unter dem langen nur die Knoechel
      const wade = weiter(WADE, 0, dick);
      teil(knie, huelle(rock === ROECKE.lang ? [...wade.slice(0, 2), [-0.27, 0.036, 0.04, 0.008], [-0.265, 0, 0]] : [...wade.slice(0, -2), [0.05, 0.043, 0.045], [0.085, 0.03, 0.03], [0.09, 0, 0]], 12), o.haut); // ueber dem Knie schmaler, damit es unter dem Stoff bleibt
    } else if (o.shorts) {
      teil(bein, huelle(weiter(SCHENKEL, 0, dick), 12), o.haut);
      teil(knie, huelle(weiter(WADE, 0, dick), 12), o.haut);
      teil(bein, huelle([[-0.33, 0.06, 0.064], [-0.33, 0.082, 0.088], ...weiter(SCHENKEL, 0.008, dick).filter(([y]) => y > -0.3)], 12), o.hose);
    } else {
      const unten = [...HOSENBEIN, [0, 0.058 * dick, 0.061 * dick]];
      teil(bein, huelle(weiter(SCHENKEL, 0.005, dick), 12), o.hose);
      teil(knie, huelle([...unten, [0.03, 0.04, 0.044], [0.045, 0, 0]], 12), o.hose);
      if (o.nadelstreifen) for (const w of rundum(5)) { teil(bein, streifen(weiter(SCHENKEL, 0.0075, dick), w, -0.42, -0.06, 0.005), o.nadelstreifen); teil(knie, streifen(unten.slice(1), w, -0.42, 0, 0.005, 0.0025), o.nadelstreifen); }
    }
    // Schuh: Huelle von hinten nach vorne, die Sohle bleibt flach am Boden. schuhart: "turnschuh" (helle Sohle), "pumps" (flacher)
    const schuh = gelenk(knie, "schuh", 0, -MASSE.wade), schmal = o.frau ? 0.86 : 1, hoch = o.schuhart === "pumps" ? 0.75 : 1;
    const laengs = (ringe, farbe, y) => teil(schuh, huelle(ringe, 10).rotateX(-Math.PI / 2), farbe, 0, y, 0);
    laengs(SCHUH.map(([l, b, t]) => [l, b * schmal, t * hoch, t * hoch - 0.034]), o.schuhe, 0.046);
    laengs(SCHUH.map(([l, b]) => [l, b && b * schmal + 0.003, b && 0.009, 0]), o.schuhart === "turnschuh" ? 0xf1f0ec : ton(o.schuhe, 0.55), 0.009);
    if (o.gamaschen) laengs(GAMASCHE.map(([l, b, t]) => [l, b, t, t - 0.034]), o.gamaschen, 0.047);
  }

  // ---- Alles zusammen ----
  // kleidung: anzug, jacke (offen ueber dem T-Shirt), hemd, bluse, tshirt, pulli, weste, uniform, kleid (lang: true = Abendkleid). Farben: oberteil, hemd (darunter), hose oder rock, schuhe.
  // Dazu nach Wunsch, meist als Farbe: krawatte, fliege, revers, tuch, kette, stola, umhang, stock, tasche, nadelstreifen, muster, karo, streifen, guertel, traeger, uhr, hut, waffe ...
  function buildFigur(wunsch = {}) {
    const o = { ...NORM, ...(wunsch.kleidung ? {} : { krawatte: 0x8a1a2a }), ...wunsch }, art = o.kleidung, form = statur(o);
    const g = new THREE.Group(), huefte = gelenk(g, "huefte", 0, HUEFTE), rumpf = gelenk(huefte, "rumpf", 0, 0), s = schneiderei(rumpf, form);
    const rockfarbe = o.rock ?? (art === "kleid" ? o.oberteil : null), rockart = rockfarbe === null ? null : o.lang ? ROECKE.lang : ROECKE.kurz, rock = rockart && gelenk(huefte, "rock", 0, 0), naht = art === "kleid" ? NAHT.kleid : NAHT.sonst;
    teil(rumpf, huelle(HALS, 12), o.haut);
    teil(rock ?? rumpf, huelle(abschnitt(form, -0.11, rock ? 0.03 : 0.07), 14), rockfarbe ?? o.hose);
    if (rock) rockBauen(rock, form, rockart, rockfarbe, naht);
    if (art === "anzug" || art === "jacke") jackeBauen(s, o); else if (art === "kleid") kleidBauen(s, o); else hemdBauen(s, o, art);
    zierdeBauen(s, o, rock);
    if (o.waffe) waffeBauen(rumpf, o.waffe, (o.bauch - 1) * 0.07);
    if (o.mopp) moppBauen(rumpf);
    kopfBauen(rumpf, o);
    for (const seite of [-1, 1]) { armBauen(rumpf, o, art, seite); beinBauen(huefte, o, rockart, seite); }
    g.scale.setScalar(o.groesse);
    g.name = "Mensch";
    // Was figur2-haltung.js wissen muss
    g.userData = {
      rolle: o.rolle, groesse: o.groesse, tempo: o.tempo ?? 1, rock: rockart ? { saum: rockart.saum, bund: naht.bund, platz: rockart.platz } : undefined,
      bewaffnet: o.waffe ? true : undefined, mopp: o.mopp, stock: o.stock === undefined ? undefined : true, tasche: o.tasche === undefined ? undefined : true, umhang: o.umhang ? true : undefined,
    };
    return g;
  }

  // Fertige Figur: Was zu einem Gelenk gehoert, ist zu einem Netz zusammengefasst, hoechstens 12 Netze je Mensch.
  // userData.mensch: daran erkennt figur2-gehen.js, wer im Raum steht. userData.merkmale: fuer figur2-haltung.js.
  const ALLE_GELENKE = ["huefte", ...GELENKE, "rock"];
  function figurVorlage(o) {
    const f = buildFigur(o), g = new THREE.Group(), alte = gelenkeVon(f), neu = new Map();
    for (const name of ALLE_GELENKE) { // erst die Huefte, dann was daran haengt
      const alt = alte[name];
      if (!alt) continue;
      const teil = zusammenfassen(alt, { ausser: Object.values(alte).filter((j) => j && j !== alt) });
      teil.name = name;
      teil.position.copy(alt.position);
      teil.rotation.copy(alt.rotation);
      teil.scale.copy(alt.scale);
      if (name === "rock") nachgiebig(teil.children[0], f.userData.rock.saum);
      neu.set(alt, teil);
      (neu.get(alt.parent) ?? g).add(teil);
    }
    g.scale.copy(f.scale);
    g.userData = { mensch: true, merkmale: f.userData };
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); // Batverse: echter Sonnenschatten statt des gemalten runden Flecks im Original
    return g;
  }
  // Jede Figur wird nur einmal gebaut, danach kopiert: gleiche Netze, nur eigene Gelenke
  const vorlagen = new Map();
  function figurHolen(o) {
    if (!vorlagen.has(o)) vorlagen.set(o, figurVorlage(o));
    return vorlagen.get(o).clone();
  }
  function gelenkeVon(g) {
    const gelenke = Object.fromEntries(ALLE_GELENKE.map((n) => [n, g.getObjectByName(n)]));
    if (gelenke.rock) gelenke.rock.stoff = gelenke.rock.children[0].morphTargetInfluences;
    return gelenke;
  }

  Object.assign(FIG2, { STIEL, buildFigur, figurVorlage, figurHolen, gelenkeVon });
}
