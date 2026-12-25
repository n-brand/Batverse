// Batverse - Figuren 2, Koepfe: Schaedel mit gemaltem Gesicht, Nase und Ohren, Frisuren, Baerte, Huete und Brillen. Masse in Metern, y 0 am Kinn, vorne ist -z.
// 2026-12-25 aus dem Casino Tycoon uebernommen (Repo CasinoTycoon, Commit 2f3ec83): js/teile/kopf.js. Nach figur2-form.js.
"use strict";
{
  const { mische, stufe, hex, ton, flaeche, rund, huelle, schnitt, teil, kugel, kasten, rohr, diamant, gelenk } = FIG2;
  const GROESSER = 1.2; // Kopf etwas groesser als echt, sonst erkennt man aus der Ferne kein Gesicht
  const SCHAEDEL = [
    [0, 0.004, 0.004, -0.05], [0.004, 0.026, 0.024, -0.05], [0.018, 0.045, 0.047, -0.036], [0.045, 0.061, 0.071, -0.018], [0.08, 0.072, 0.091, -0.003], [0.12, 0.079, 0.101, 0.004],
    [0.16, 0.082, 0.106, 0.008], [0.2, 0.077, 0.1, 0.01], [0.23, 0.062, 0.08, 0.011], [0.25, 0.038, 0.05, 0.012], [0.26, 0.002, 0.002, 0.012],
  ];
  const OBEN = 0.26, SEITE = Math.PI * 0.55; // das Gesichtsbild reicht vorne bis zu diesem Winkel, dahinter ist nur Haut
  const amKopf = (w, y) => { const [b, t, m] = schnitt(SCHAEDEL, y); return [Math.sin(w) * b, y, m - Math.cos(w) * t]; };

  // ---- Gesicht ----
  function gesichtMalen(o) {
    return canvasTex(256, 256, (c, W, H) => {
      // Meter am Kopf zu Bildpunkten, so bleiben alle Masse echte Masse
      const X = (x, y = 0.12) => W / 2 + (Math.asin(Math.max(-1, Math.min(1, x / schnitt(SCHAEDEL, y)[0]))) / SEITE) * (W / 2), Y = (y) => (1 - y / OBEN) * H;
      const bogen = ([ax, ay], [bx, by]) => c.quadraticCurveTo(X(ax, ay), Y(ay), X(bx, by), Y(by));
      const linie = (farbe, breite, von, ueber, bis) => { c.strokeStyle = farbe; c.lineWidth = breite; c.lineCap = "round"; c.beginPath(); c.moveTo(X(...von), Y(von[1])); if (bis) bogen(ueber, bis); else c.lineTo(X(...ueber), Y(ueber[1])); c.stroke(); };
      const hauch = (farbe, staerke, x, y, r, hoch = 1) => { // weicher Fleck
        const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, `rgba(${farbe},${staerke})`); g.addColorStop(1, `rgba(${farbe},0)`);
        c.save(); c.translate(X(x, y), Y(y)); c.scale(1, hoch); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); c.restore();
      };
      const kreis = (farbe, x, y, r) => { c.fillStyle = farbe; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
      c.fillStyle = hex(o.haut); c.fillRect(0, 0, W, H);
      for (const s of [-1, 1]) { hauch("70,25,10", 0.2, s * 0.031, 0.143, 27, 0.8); hauch("214,70,50", (o.frau ? 0.2 : 0.1) * new THREE.Color(o.haut).g * 1.8, s * 0.044, 0.088, 26); } // Augenhoehlen, Wangen
      hauch("70,25,10", 0.18, 0, 0.036, 26, 0.45); // Schatten unter der Unterlippe
      if (o.bart === "stoppeln") for (let x = -0.062; x <= 0.062; x += 0.0135) hauch("30,20,16", 0.26, x, 0.032 + Math.abs(x) * 0.5, 22);

      const y = 0.13, b = 0.0168, lid = "#3a2219", falte = "rgba(80,40,25,.3)";
      for (const s of [-1, 1]) {
        const x = s * 0.0315;
        c.beginPath(); c.moveTo(X(x - b, y), Y(y)); bogen([x - s * 0.002, y + 0.0175], [x + b, y]); bogen([x, y - 0.0115], [x - b, y]); c.closePath();
        c.save(); c.clip(); // nur im Auge: Weiss, Iris, Pupille, Schatten des Lids, Glanzpunkt
        c.fillStyle = "#f3efe8"; c.fillRect(0, 0, W, H);
        kreis(hex(o.augen), X(x, y), Y(y + 0.001), 7.6); kreis("#120c0a", X(x, y), Y(y + 0.001), 3.6);
        c.fillStyle = "rgba(40,20,14,.28)"; c.fillRect(0, Y(y + 0.0095), W, 4);
        kreis("#fff", X(x, y) + 2, Y(y + 0.003), 1.3);
        c.restore();
        linie(lid, o.frau ? 3.4 : 2.4, [x - b, y + 0.0004], [x - s * 0.002, y + 0.0178], [x + b, y + 0.0004]);
        if (o.frau) linie(lid, 2, [x + s * b, y], [x + s * (b + 0.004), y + 0.004]); // Wimpern
        linie("rgba(90,45,30,.4)", 1.6, [x - b * 0.8, y - 0.0085], [x, y - 0.014], [x + b * 0.8, y - 0.0085]);
        linie(hex(ton(o.haar, 0.8)), o.frau ? 3 : 4.6, [x - s * 0.016, y + 0.0215], [x + s * 0.003, y + 0.029], [x + s * 0.02, y + 0.0195]); // Brauen
        hauch("60,20,10", 0.45, s * 0.0075, 0.079, 5); // Nasenloecher
        if (!o.alter) continue;
        linie("rgba(80,40,25,.34)", 1.8, [s * 0.02, 0.083], [s * 0.031, 0.072], [s * 0.03, 0.055]);
        linie(falte, 1.6, [x - b, y - 0.011], [x, y - 0.018], [x + b, y - 0.011]);
        linie(falte, 1.5, [x + s * 0.019, y + 0.001], [x + s * 0.027, y + 0.005]);
      }
      if (o.alter) for (const h of [0.178, 0.188]) linie("rgba(80,40,25,.24)", 1.5, [-0.03, h], [0, h + 0.004], [0.03, h]);

      // Mund: Lippen, dunkle Linie dazwischen, ganz leicht laechelnd
      const m = 0.0575, mb = o.frau ? 0.021 : 0.0235;
      c.fillStyle = hex(o.lippen ?? new THREE.Color(o.haut).lerp(new THREE.Color(0x9a3a34), 0.42));
      c.beginPath(); c.moveTo(X(-mb, m), Y(m + 0.004));
      for (const [ueber, bis] of [[[-0.008, 0.0085], [0, 0.0052]], [[0.008, 0.0085], [mb, 0.004]], [[0, -0.018], [-mb, 0.004]]]) c.quadraticCurveTo(X(ueber[0], m), Y(m + ueber[1]), X(bis[0], m), Y(m + bis[1]));
      c.fill();
      linie("rgba(80,24,20,.75)", 2.2, [-mb - 0.001, m + 0.0052], [0, m - 0.0052], [mb + 0.001, m + 0.0052]);
      hauch("255,235,225", 0.25, 0, m - 0.004, 7, 0.4);
    });
  }

  // ---- Haare: eine Haube ueber dem Schaedel. rand: Unterkante je Winkel (0 vorne, PI hinten), dicke: Abstand vom Kopf, oben: Oberkante bei Halbglatze ----
  // Haaransatz vorne, dann ueber die Schlaefe zum Ohr und in den Nacken
  const ansatz = (vorne, ohr, nacken) => (w) => { const a = Math.abs(w); return a < 1 ? mische(vorne, 0.178, stufe(a, 0.45, 0.95)) : a < 1.55 ? mische(0.178, ohr, stufe(a, 1, 1.35)) : mische(ohr, nacken, stufe(a, 1.6, 2.2)); };
  const FRISUREN = {
    glatze: null,
    stoppel: { rand: ansatz(0.208, 0.12, 0.05), dicke: () => 0.004 },
    kurz: { rand: ansatz(0.205, 0.105, 0.045), dicke: (w, y) => mische(0.007, 0.02, stufe(y, 0.14, 0.23)) },
    scheitel: { rand: ansatz(0.21, 0.1, 0.04), dicke: (w, y) => mische(0.008, 0.02 + 0.014 * Math.max(0, Math.sin(w + 0.9)), stufe(y, 0.15, 0.225)) },
    tolle: { rand: ansatz(0.207, 0.11, 0.045), dicke: (w, y) => mische(0.007, 0.018 + 0.026 * Math.max(0, Math.cos(w)), stufe(y, 0.17, 0.235)) },
    kranz: { rand: ansatz(0.178, 0.095, 0.04), dicke: (w, y) => 0.012 * (1 - stufe(y, 0.16, 0.195)), oben: 0.195 },
    locken: { rand: ansatz(0.205, 0.09, 0.03), dicke: (w, y) => mische(0.022, 0.046, stufe(y, 0.08, 0.2)) + 0.007 * Math.sin(w * 6) * Math.sin(y * 90) },
    bob: { rand: (w) => mische(0.177, 0.008, stufe(Math.abs(w), 0.62, 0.95)), dicke: (w, y) => (y > 0.12 ? mische(0.027, 0.018, stufe(y, 0.12, 0.24)) : mische(0.012, 0.027, stufe(y, 0, 0.1))) },
    lang: { rand: (w) => (Math.abs(w) < 0.7 ? mische(0.216, 0.2, Math.abs(w) / 0.7) : mische(0.2, -0.15, stufe(Math.abs(w), 0.7, 1.35))), dicke: (w, y) => mische(0.012, 0.022, stufe(y, -0.1, 0.1)) + 0.004 * Math.sin(w * 7) },
    zopf: { rand: ansatz(0.21, 0.11, 0.05), dicke: () => 0.011, dazu: "zopf" },
    dutt: { rand: ansatz(0.21, 0.11, 0.05), dicke: () => 0.012, dazu: "dutt" },
  };
  const ALTE_NUMMERN = ["kurz", "zopf", "locken", "glatze"]; // so hiessen sie in Batverse
  function haareBauen(kopf, o) {
    const { rand, dicke, oben = OBEN, dazu } = FRISUREN[ALTE_NUMMERN[o.frisur] ?? o.frisur] ?? {};
    if (!rand) return;
    const spitze = rund(20).reduce((n, w) => n + dicke(w, OBEN), 0) / 21; // oben treffen sich alle Winkel in einem Punkt
    teil(kopf, flaeche([0, 0.05, 0.4, 1, 0.2, 0.222, 0.243, OBEN].map((s, r) => rund(20).map((w) => {
      const u = rand(w), y = Math.min(oben, Math.max(u + (r ? 0.003 : 0), r < 4 ? mische(u, 0.17, s) : s)), [x, , z] = amKopf(w, Math.max(y, 0.1));
      const hoch = Math.max(0, y - 0.15), l = Math.hypot(x, hoch, z - 0.01) || 1, voll = r === 7 ? spitze : dicke(w, y);
      const d = r ? (o.hut ? Math.min(0.01, voll) : voll) * mische(0.3, 1, stufe(y - u, 0, 0.035)) : -0.005; // am Ansatz duenn, sonst sieht es nach Muetze aus
      return [x + (x / l) * d, y + (hoch / l) * d, z + ((z - 0.01) / l) * d];
    })), true), o.haar);
    if (dazu === "dutt") kugel(kopf, o.haar, 0.046, 0, 0.215, 0.105, [1, 0.9, 0.9]);
    if (dazu === "zopf") {
      kugel(kopf, ton(o.haar, 0.75), 0.021, 0, 0.165, 0.125);
      teil(kopf, huelle([[-0.13, 0, 0, 0.05], [-0.1, 0.017, 0.014, 0.045], [-0.02, 0.029, 0.023, 0.03], [0.08, 0.026, 0.022, 0.012], [0.14, 0.014, 0.014, -0.005], [0.155, 0, 0, -0.01]], 8), o.haar, 0, 0.02, 0.125);
    }
  }
  // bart: "voll" (oder true), "schnauz", "stoppeln" (nur gemalt)
  function bartBauen(kopf, o) {
    const voll = o.bart === "voll" || o.bart === true;
    if (voll) {
      const spalten = Array.from({ length: 13 }, (_, i) => (i / 6 - 1) * 1.6), kante = (w) => mische(0.04, 0.125, stufe(Math.abs(w), 0.3, 1.4));
      teil(kopf, flaeche([[-0.02, 0], [-0.016, 0.01], [0.35, 0.013], [0.8, 0.009], [1, -0.002]].map(([u, d]) => spalten.map((w) => {
        const y = u < 0 ? u : mische(-0.012, kante(w), u), [x, , z] = amKopf(w, Math.max(0.012, y)), l = Math.hypot(x, z) || 1;
        return [x + (x / l) * d, y, z + (z / l) * d];
      }))), o.haar);
    }
    if (voll || o.bart === "schnauz") for (const s of [-1, 1]) kugel(kopf, o.haar, 0.01, s * 0.0125, 0.0725, -0.1, [1.5, 0.55, 0.8], 8).rotation.z = -s * 0.25;
  }

  // ---- Huete ----
  const HUETE = { // Querschnitte, dann das Band darum
    hut: [[[0.002, 0.07, 0.09], [0.002, 0.142, 0.158], [0.008, 0.143, 0.159], [0.012, 0.094, 0.116], [0.05, 0.088, 0.109], [0.088, 0.078, 0.096], [0.1, 0.05, 0.075], [0.092, 0, 0]], [[0.012, 0.0955, 0.1175], [0.034, 0.093, 0.1145]]],
    zylinder: [[[0.002, 0.07, 0.09], [0.002, 0.128, 0.146], [0.01, 0.13, 0.148], [0.013, 0.09, 0.112], [0.14, 0.098, 0.12], [0.152, 0.094, 0.116], [0.153, 0, 0]], [[0.013, 0.092, 0.114], [0.045, 0.0945, 0.1165]]],
    kappe: [[[-0.012, 0.09, 0.113], [0.02, 0.09, 0.113], [0.056, 0.074, 0.094], [0.076, 0.04, 0.052], [0.081, 0, 0]]],
    dienst: [[[-0.012, 0.09, 0.113], [0.02, 0.09, 0.113], [0.044, 0.116, 0.14], [0.054, 0.112, 0.136], [0.06, 0, 0]], [[-0.008, 0.0915, 0.1145], [0.014, 0.0915, 0.1145]]],
  };
  function hutBauen(kopf, art, farbe, band = 0x8a1a2a) {
    const g = gelenk(kopf, "hut", 0, 0.196, 0.006), dienst = art === "dienst";
    g.rotation.x = 0.05;
    if (art === "krone") { // Reif mit Zacken, auf jeder ein Diamant
      teil(g, huelle([[-0.004, 0.086, 0.108], [-0.004, 0.094, 0.117], [0.032, 0.097, 0.12], [0.032, 0.088, 0.11]], 20), farbe);
      for (let i = 0; i < 9; i++) {
        const w = (i / 9) * Math.PI * 2, x = Math.sin(w) * 0.096, z = -Math.cos(w) * 0.119, hoch = i ? 0.055 : 0.08;
        teil(g, new THREE.ConeGeometry(0.021, hoch, 4), farbe, x, 0.03 + hoch / 2, z).rotation.y = -w;
        diamant(g, i ? 0.017 : 0.032, x * 1.02, 0.04 + hoch, z * 1.02);
        diamant(g, 0.012, x * 1.03, 0.014, z * 1.03);
      }
      return;
    }
    const [form, reif] = HUETE[art];
    teil(g, huelle(form, 18), farbe);
    if (reif) teil(g, huelle(reif, 18), dienst ? 0x0c0e12 : band);
    if (dienst || art === "kappe") kugel(g, dienst ? 0x0c0e12 : ton(farbe, 0.7), 0.075, 0, -0.008, -0.112, [0.95, 0.09, 0.8], 12).rotation.x = 0.16; // Schirm
    if (dienst) kugel(g, 0xd4a640, 0.016, 0, 0.028, -0.128, [1, 1, 0.4], 8);
  }

  function kopfBauen(rumpf, o) {
    const kopf = gelenk(rumpf, "kopf", 0, 0.578, -0.004), schmal = o.frau ? 0.88 : 1;
    kopf.scale.setScalar(GROESSER);
    const geo = huelle(SCHAEDEL, 20), uv = SCHAEDEL.flatMap(([y]) => rund(20).flatMap((w) => [0.5 + Math.min(1, Math.max(-1, w / SEITE)) / 2, y / OBEN]));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    kopf.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: gesichtMalen(o), roughness: 0.75 })));
    teil(kopf, huelle([[0.0785, 0.004, 0.004], [0.081, 0.0125 * schmal, 0.0125 * schmal], [0.09, 0.0125 * schmal, 0.0165 * schmal, -0.001], [0.106, 0.0088 * schmal, 0.0125 * schmal], [0.128, 0.006, 0.0075], [0.146, 0.004, 0.002]], 8), ton(o.haut, 0.97), 0, 0, -0.0925); // Nase
    for (const s of [-1, 1]) kugel(kopf, o.haut, 0.024, s * 0.081, 0.115, 0.012, [0.42, 1.12, 0.75], 8).rotation.set(0.15, 0, -s * 0.14); // Ohren
    haareBauen(kopf, o);
    bartBauen(kopf, o);
    if (o.hut) hutBauen(kopf, o.hut, o.hutfarbe ?? o.oberteil, o.hutband);
    if (o.brille) { // "normal" oder "dunkel"
      const dunkel = o.brille === "dunkel", farbe = dunkel ? 0x0b0c0e : o.brillenfarbe ?? 0x1c1a1a;
      for (const s of [-1, 1]) {
        if (dunkel) { const glas = teil(kopf, new THREE.CylinderGeometry(0.0225, 0.0225, 0.004, 14), farbe, s * 0.0315, 0.13, -0.106); glas.rotation.x = Math.PI / 2; glas.scale.set(1.12, 1, 0.9); }
        else teil(kopf, new THREE.TorusGeometry(0.0205, 0.0022, 5, 16), farbe, s * 0.0315, 0.13, -0.107);
        kasten(kopf, farbe, 0.003, 0.005, 0.1, s * 0.07, 0.137, -0.055).rotation.y = s * 0.29; // Buegel
      }
      kasten(kopf, farbe, 0.018, 0.0035, 0.003, 0, 0.134, -0.11);
    }
    if (o.zigarre) {
      const z = gelenk(kopf, "zigarre", 0.016, 0.054, -0.1);
      z.rotation.set(0.12, -0.35, 0);
      for (const [farbe, r, l, ort] of [[0x5a3420, 0.0075, 0.07, -0.035], [0xd9d2c6, 0.0078, 0.01, -0.073], [0xff6a2a, 0.0065, 0.004, -0.08]]) rohr(z, farbe, r, l, 0, 0, ort, "z");
    }
    if (o.knopfimohr) { kugel(kopf, 0xf4f2ec, 0.011, 0.086, 0.112, -0.004, [1, 1, 1], 6); kasten(kopf, 0xe4e2dc, 0.004, 0.075, 0.004, 0.069, 0.07, 0.034, 0.3); }
    if (o.ohrringe) for (const s of [-1, 1]) kugel(kopf, o.ohrringe, 0.0085, s * 0.086, 0.083, 0.008, [1, 1.3, 1], 6);
    return kopf;
  }

  FIG2.kopfBauen = kopfBauen;
}
