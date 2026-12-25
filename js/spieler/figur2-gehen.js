// Batverse - Figuren 2, Wege: wer geht wo entlang, ohne durch andere hindurchzulaufen. Reine Rechnung ohne Three.js.
// 2026-12-25 aus dem Casino Tycoon uebernommen (Repo CasinoTycoon, Commit 2f3ec83): js/teile/gehen.js (dort geprueft in test/gehen.test.js).
// Jeder Gehende bekommt eine Bahn durch Raum und Zeit: fuer jeden Takt einen Punkt. Eine neue Bahn wird so gesucht, dass sie allen Stehenden und allen schon
// vergebenen Bahnen ausweicht, mit einem kleinen Bogen oder kurzem Warten. Darum koennen sich zwei nicht festfahren, und niemand zittert hin und her.
"use strict";
{
  const ABSTAND = 0.5; // so nah kommen sich zwei Koerpermitten hoechstens, in Metern
  const TEMPO = 2.2; // Meter pro Sekunde, wenn jemand kein eigenes tempo hat
  // Abstaende fuer die Suche: SUCHE zu Gehenden, KNAPP im zweiten Anlauf, zu Stehenden RUHEND weniger, aber nie unter ENG. Was ueber ABSTAND liegt, ist Reserve fuer Kurven und schraege Schritte.
  const SUCHE = 0.58, KNAPP = 0.53, RUHEND = 0.035, ENG = 0.522;
  const KOERPER = 0.28; // so weit bleibt die Koerpermitte von Moebeln weg
  const NAH = 0.95; // wenn Platz ist, bleibt man so weit von Stehenden weg
  const KNOECHEL = 0.2, KOPFHOEHE = 1.7; // nur was dazwischen liegt, ist im Weg
  const ZELLE = 0.2, TAKT = 0.1; // Meter und Sekunden
  const ENGER = 25, EGAL = 40; // Takte ohne freien Weg, dann draengelt sich jemand durch oder geht zuletzt einfach los
  const GLEICH_WEG = 15; // Takte, bis ein Platz frei wird, dessen Besitzer schon gehen soll
  const SPRUNG = 2; // Takte Reserve, bevor jemand erscheint und nachdem jemand verschwindet

  const klemmen = (x, a, b) => (x < a ? a : x > b ? b : x);
  const laenge = (x, z) => Math.sqrt(x * x + z * z); // viel schneller als Math.hypot
  // Abstand eines Punktes zur Strecke von a nach b
  function zurStrecke(x, z, ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? klemmen(((x - ax) * dx + (z - az) * dz) / l, 0, 1) : 0;
    return laenge(ax + dx * t - x, az + dz * t - z);
  }
  // Kleinster Abstand zweier Punkte, die sich in derselben Zeit geradeaus bewegen: a nach b und c nach d
  function naechster(ax, az, bx, bz, cx, cz, dx, dz) {
    const rx = ax - cx, rz = az - cz, vx = bx - dx - rx, vz = bz - dz - rz, l = vx * vx + vz * vz, t = l ? klemmen(-(rx * vx + rz * vz) / l, 0, 1) : 0;
    return laenge(rx + vx * t, rz + vz * t);
  }

  function haufenBauen() { // kleinstes f zuerst
    const h = [];
    return {
      rein(n) {
        let i = h.push(n) - 1;
        while (i > 0) { const e = (i - 1) >> 1; if (h[e].f <= n.f) break; h[i] = h[e]; i = e; }
        h[i] = n;
      },
      raus() {
        const oben = h[0], n = h.pop();
        if (!h.length) return oben;
        let i = 0;
        for (let k = 1; k < h.length; k = 2 * i + 1) { if (k + 1 < h.length && h[k + 1].f < h[k].f) k++; if (h[k].f >= n.f) break; h[i] = h[k]; i = k; }
        h[i] = n;
        return oben;
      },
    };
  }

  // Was in einem gebauten Raum im Weg steht, von oben gesehen: alles zwischen Knoechel und Kopf als Kaestchen von 10 cm, dazu die Orte stehender Menschen
  // (userData.mensch). Liest die Three.js-Objekte nur. Neue Moebel und Deko werden dadurch von selbst umgangen.
  // Geraete aus vielen kleinen Teilen geben dafuer nur ein Rechteck an (userData.umriss: [x0, z0, x1, z1]), das geht viel schneller.
  function umgebungLesen(wurzel) {
    const felder = new Set(), steht = [], a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0];
    const feld = (x, z) => felder.add((Math.round(x * 10) + 2048) * 4096 + Math.round(z * 10) + 2048);
    wurzel.updateWorldMatrix?.(true, true);
    function netzLesen({ index, attributes: { position: p } }, e) {
      const ecke = (q, i) => {
        const k = index ? index.getX(i) : i, x = p.getX(k), y = p.getY(k), z = p.getZ(k);
        for (let r = 0; r < 3; r++) q[r] = e[r] * x + e[4 + r] * y + e[8 + r] * z + e[12 + r];
      };
      for (let i = 0, n = index ? index.count : p.count; i < n; i += 3) {
        ecke(a, i); ecke(b, i + 1); ecke(c, i + 2);
        if (Math.max(a[1], b[1], c[1]) < KNOECHEL || Math.min(a[1], b[1], c[1]) > KOPFHOEHE) continue;
        const ux = b[0] - a[0], uz = b[2] - a[2], vx = c[0] - a[0], vz = c[2] - a[2], lang = Math.max(laenge(ux, uz), laenge(vx, vz), laenge(ux - vx, uz - vz)), s = Math.max(1, Math.ceil(lang * 10));
        if (Math.abs(ux * vz - uz * vx) < lang * 0.05) { // senkrecht oder ganz schmal: von oben nur ein Strich, die Kanten genuegen
          for (let k = 0; k <= s; k++) { const f = k / s; feld(a[0] + ux * f, a[2] + uz * f); feld(a[0] + vx * f, a[2] + vz * f); feld(b[0] + (c[0] - b[0]) * f, b[2] + (c[2] - b[2]) * f); }
          continue;
        }
        for (let k = 0; k <= s; k++) for (let j = 0; j <= s - k; j++) {
          const f = k / s, h = j / s, y = a[1] + (b[1] - a[1]) * f + (c[1] - a[1]) * h;
          if (y >= KNOECHEL && y <= KOPFHOEHE) feld(a[0] + ux * f + vx * h, a[2] + uz * f + vz * h);
        }
      }
    }
    const lesen = (o) => {
      if (!o.visible) return;
      const e = o.matrixWorld.elements;
      if (o.userData.mensch) { steht.push({ x: e[12], z: e[14] }); return; }
      if (o.userData.umriss) {
        const [x0, z0, x1, z1] = o.userData.umriss, nx = Math.ceil((x1 - x0) * 10), nz = Math.ceil((z1 - z0) * 10);
        for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * k / nz; feld(e[0] * x + e[8] * z + e[12], e[2] * x + e[10] * z + e[14]); }
        return;
      }
      if (o.isMesh) netzLesen(o.geometry, e);
      o.children.forEach(lesen);
    };
    lesen(wurzel);
    return { moebel: Array.from(felder, (n) => [(Math.floor(n / 4096) - 2048) / 10, ((n % 4096) - 2048) / 10, 0.05, 0.05]), steht };
  }

  // flaeche: [x0, z0, x1, z1], nur darin wird gegangen. Ein Mensch ist ein Objekt mit ort { x, z }, auf Wunsch tempo und dreh (wohin er gerade schaut).
  // Das Modul schreibt dazu: ort, da (sichtbar im Raum), unterwegs, laeuft (Meter pro Sekunde), richtung (Drehung um y, vorne ist -z).
  function leuteBauen([x0, z0, x1, z1]) {
    const nx = Math.round((x1 - x0) / ZELLE) + 1, nz = Math.round((z1 - z0) / ZELLE) + 1, belegt = new Uint8Array(nx * nz);
    const alle = new Set();
    const zu = new Uint8Array(nx * nz), gedraenge = new Float32Array(nx * nz); // je Suche: von Stehenden belegt, Aufpreis in ihrer Naehe
    let steht = [], uhr = 0, raster = new Uint8Array(0);
    const zelle = (x, z) => { const i = Math.round((x - x0) / ZELLE), k = Math.round((z - z0) / ZELLE); return i < 0 || k < 0 || i >= nx || k >= nz ? -1 : k * nx + i; };
    const ausserhalb = (q) => laenge(Math.max(0, x0 - q.x, q.x - x1), Math.max(0, z0 - q.z, q.z - z1)); // so weit neben der Flaeche, etwa auf der Strasse
    function zellenIn(xa, xb, za, zb, tun) { // alle Zellen in einem Rechteck: Nummer, x, z
      const i0 = Math.max(0, Math.ceil((xa - x0) / ZELLE)), i1 = Math.min(nx - 1, Math.floor((xb - x0) / ZELLE)), k1 = Math.min(nz - 1, Math.floor((zb - z0) / ZELLE));
      for (let k = Math.max(0, Math.ceil((za - z0) / ZELLE)); k <= k1; k++) for (let i = i0; i <= i1; i++) tun(k * nx + i, x0 + i * ZELLE, z0 + k * ZELLE);
    }

    // ---- Bahnen: ab = erster Takt, danach ein Punkt je Takt. bleibt: steht am Ende da, sonst ist er weg. ----
    const ende = (b) => b.ab + b.x.length - 1;
    const amOrt = (b, k) => klemmen(k - b.ab, 0, b.x.length - 1);

    // Alles, worauf eine neue Bahn von m Ruecksicht nehmen muss, und zwar ab sofort, auch wenn sie erst in Takt k abbiegt.
    // d: Abstand fuer die Suche. min: was am Ende mindestens bleiben muss. Wer in Takt k schon naeher ist, darf weggehen, fuer ihn gilt sein jetziger Abstand.
    function andere(m, k, von, abstand) {
      const jetzt = Math.floor(uhr), ruhend = [], gehend = [], ziel = m.auftrag.weg.at(-1);
      const min = (x, z) => Math.min(ABSTAND, abstand, von ? laenge(von.x - x, von.z - z) - 1e-6 : ABSTAND);
      const ruht = (x, z) => ruhend.push({ x, z, d: abstand < ABSTAND ? abstand : Math.max(ENG, abstand - RUHEND), min: min(x, z) });
      for (const q of steht) ruht(q.x, q.z);
      for (const a of alle) {
        if (a === m || (!a.bahn && !a.da)) continue;
        let b = a.bahn ?? { ab: jetzt, x: [a.ort.x], z: [a.ort.z], bleibt: true };
        const x = b.x.at(-1), z = b.z.at(-1);
        // Steht jemand an meinem Ziel oder geht dorthin, soll aber schon weiter, dann ist der Platz bald frei
        if (a.auftrag && b.bleibt && laenge(ziel.x - x, ziel.z - z) < abstand) b = { ab: b.ab, x: [...b.x, ...Array(GLEICH_WEG).fill(x)], z: [...b.z, ...Array(GLEICH_WEG).fill(z)], bleibt: false };
        if (ende(b) <= jetzt) { if (b.bleibt) ruht(x, z); continue; }
        const i = amOrt(b, k), dann = b.ab <= k && (b.bleibt || k < ende(b)); // ist er in Takt k ueberhaupt da?
        gehend.push({ b, d: abstand, min: dann ? min(b.x[i], b.z[i]) : Math.min(ABSTAND, abstand) });
      }
      return { ruhend, gehend };
    }

    // Auf der Strecke durch eine Tuer zaehlen Moebel nicht
    const durchTuer = (m, x, z) => [m.durch, m.zurueck].some((s) => s.some((q, i) => i && zurStrecke(x, z, s[i - 1].x, s[i - 1].z, q.x, q.z) < ZELLE));

    // Geht in diesem Takt von p nach q (Anteile t0 bis t1 des Taktes k). Bleibt er ueberall genug auf Abstand? mass: "d" oder "min", siehe andere()
    function frei({ ruhend, gehend }, px, pz, qx, qz, k, mass, t0 = 0, t1 = 1) {
      for (const { b, [mass]: d } of gehend) {
        if (k < b.ab || (!b.bleibt && k >= ende(b))) continue;
        const i = amOrt(b, k), j = amOrt(b, k + 1), ux = b.x[j] - b.x[i], uz = b.z[j] - b.z[i];
        if (naechster(px, pz, qx, qz, b.x[i] + ux * t0, b.z[i] + uz * t0, b.x[i] + ux * t1, b.z[i] + uz * t1) < d) return false;
      }
      return ruhend.every((r) => zurStrecke(r.x, r.z, px, pz, qx, qz) >= r[mass]);
    }
    // Dasselbe fuer eine ganze gerade Strecke von a nach b, jeweils { x, z, t }
    function geradeFrei(um, a, b, mass) {
      const dt = b.t - a.t;
      for (let k = Math.floor(a.t); k < b.t || k === Math.floor(a.t); k++) {
        const t0 = Math.max(k, a.t), t1 = Math.min(k + 1, b.t), r0 = dt ? (t0 - a.t) / dt : 0, r1 = dt ? (t1 - a.t) / dt : 1;
        if (!frei(um, a.x + (b.x - a.x) * r0, a.z + (b.z - a.z) * r0, a.x + (b.x - a.x) * r1, a.z + (b.z - a.z) * r1, k, mass, t0 - k, t1 - k)) return false;
      }
      return true;
    }

    // Sucht den guenstigsten Weg von "von" (ab Takt k) zum Ziel. Ergebnis: Punkte mit Zeit t in Takten, oder null.
    // Zustand der Suche ist eine Zelle samt freiem Zeitfenster, so kostet auch langes Warten nur einen Schritt (Safe Interval Path Planning).
    function suchen(m, von, k, abstand) {
      const { weg, erscheint, verschwindet } = m.auftrag, ziel = weg.at(-1), v = (m.tempo ?? TEMPO) * TAKT, um = andere(m, k, erscheint ? null : von, abstand);
      const route = [von, ...weg], takte = um.gehend.reduce((n, a) => Math.max(n, ende(a.b) - k), 0) + 2 + SPRUNG; // der letzte Takt steht fuer "und danach"
      const tuer = (x, z) => durchTuer(m, x, z);

      // Raster: welche Zelle ist in welchem Takt belegt? Einmal fuer alle Gehenden eingetragen.
      const jeTakt = (tun) => {
        for (const a of um.gehend) {
          const { b } = a, n = b.x.length - 1;
          if (b.ab > k) tun(b.x[0], b.z[0], b.x[0], b.z[0], a, Math.max(0, b.ab - k - SPRUNG), b.ab - k); // erscheint erst noch
          for (let i = Math.max(0, b.ab - k), p = i + k - b.ab; p < n; i++, p++) tun(b.x[p], b.z[p], b.x[p + 1], b.z[p + 1], a, i, i + 1);
          const am = Math.max(0, ende(b) - k), bis = b.bleibt ? takte : ende(b) - k + SPRUNG;
          if (bis > am) tun(b.x[n], b.z[n], b.x[n], b.z[n], a, am, bis);
        }
      };
      if (raster.length < belegt.length * takte) raster = new Uint8Array(belegt.length * takte * 2); else raster.fill(0, 0, belegt.length * takte);
      jeTakt((ax, az, bx, bz, { d }, i, bis) => zellenIn(Math.min(ax, bx) - d, Math.max(ax, bx) + d, Math.min(az, bz) - d, Math.max(az, bz) + d, (c, x, z) => {
        if (zurStrecke(x, z, ax, az, bx, bz) < d) raster.fill(1, c * takte + i, c * takte + bis);
      }));
      // Dasselbe fuer alle, die stehen. Dicht an ihnen vorbei ist teurer.
      zu.fill(0);
      gedraenge.fill(0);
      for (const r of um.ruhend) zellenIn(r.x - NAH, r.x + NAH, r.z - NAH, r.z + NAH, (c, x, z) => {
        const e = laenge(r.x - x, r.z - z);
        if (e < r.d) zu[c] = 1;
        if (e < NAH) gedraenge[c] += (NAH - e) * 2;
      });
      // Freie Zeitfenster aus einer Zeile des Rasters: [von, bis, von, bis, ...]
      function fenster(voll, ab) {
        const f = [];
        for (let i = 0; i < takte; i++) if (!voll[ab + i]) { const a = i; while (i < takte && !voll[ab + i]) i++; f.push(k + a, i === takte ? Infinity : k + i); }
        return f;
      }
      function genau({ x, z }, mass) { // fuer Start und Ziel, die nicht auf dem Raster liegen
        const voll = new Uint8Array(takte);
        jeTakt((ax, az, bx, bz, a, i, bis) => { if (zurStrecke(x, z, ax, az, bx, bz) < a[mass]) voll.fill(1, i, bis); });
        return um.ruhend.some((r) => laenge(r.x - x, r.z - z) < r[mass]) ? [] : fenster(voll, 0);
      }
      // Auf dem vorgesehenen Weg kostet ein Meter 1, abseits davon und dicht an Stehenden mehr
      function meterpreis(x, z, c) {
        let d = Infinity;
        for (let i = 1; i < route.length; i++) d = Math.min(d, zurStrecke(x, z, route[i - 1].x, route[i - 1].z, route[i].x, route[i].z));
        return 1 + klemmen((d - 0.4) * 1.2, 0, 1.5) + gedraenge[c];
      }
      const zellen = new Map();
      const wert = (c) => {
        let w = zellen.get(c);
        if (w === undefined) {
          const x = x0 + (c % nx) * ZELLE, z = z0 + Math.floor(c / nx) * ZELLE, f = zu[c] || (belegt[c] && !tuer(x, z)) ? [] : fenster(raster, c * takte);
          zellen.set(c, w = f.length ? { x, z, f, p: meterpreis(x, z, c) } : null);
        }
        return w;
      };

      const zielFenster = genau(ziel, "d"), start = genau(von, "min");
      if (!erscheint && !(start[0] <= k)) start.unshift(k, k); // hier kommt gleich jemand: sofort losgehen
      if (!zielFenster.length || !start.length || (!verschwindet && zielFenster.at(-1) !== Infinity)) return null;
      const offen = haufenBauen(), beste = new Map(), warten = v * 0.6, zielnah = 0.4 + 1.3 * ausserhalb(ziel);
      const schaetzen = (x, z) => { const dx = Math.abs(ziel.x - x), dz = Math.abs(ziel.z - z); return Math.max(dx, dz) + 0.41 * Math.min(dx, dz); };
      function weiter(n, c, x, z, f, p) {
        const l = laenge(x - n.x, z - n.z), dauer = l / v;
        for (let i = 0; i < f.length; i += 2) {
          if (c < 0 && !verschwindet && f[i + 1] !== Infinity) continue; // am Ziel bleibt man stehen
          const t = Math.max(n.t + dauer, f[i]);
          if (t >= f[i + 1] || t - dauer > n.bis) continue;
          const g = n.g + l * p + (t - dauer - n.t) * warten, name = c * 64 + i;
          if (g >= (beste.get(name) ?? Infinity) - 1e-9) continue;
          if ((c === -1 || n.c === -2) && !geradeFrei(um, { x: n.x, z: n.z, t: t - dauer }, { x, z, t }, "min")) continue; // neben dem Raster genau pruefen
          beste.set(name, g);
          offen.rein({ x, z, t, bis: f[i + 1], g, f: g + (c < 0 ? 0 : schaetzen(x, z)), name, vor: n, los: t - dauer, meter: n.meter + l * p, c, p });
        }
      }
      for (let i = 0; i < start.length; i += 2) if (erscheint || start[i] <= k) offen.rein({ ...von, t: start[i], bis: start[i + 1], g: (start[i] - k) * warten, f: 0, name: null, vor: null, meter: 0, c: -2, p: 1 });

      for (let runde = 0; runde < 20000; runde++) {
        const n = offen.raus();
        if (!n) return null;
        if (n.c === -1) { // am Ziel: zurueck bis zum Anfang, mit Halten dazwischen
          const punkte = [];
          for (let q = n; q; q = q.vor) { punkte.unshift(q); if (q.vor && q.los > q.vor.t + 0.01) { if (q.vor.vor || !erscheint) punkte.unshift({ x: q.vor.x, z: q.vor.z, t: q.los, meter: q.vor.meter }); else q.vor.t = q.los; } }
          return { punkte, um, meterpreis, tuer };
        }
        if (n.name !== null && n.g > beste.get(n.name)) continue;
        if (laenge(ziel.x - n.x, ziel.z - n.z) < zielnah) weiter(n, -1, ziel.x, ziel.z, zielFenster, 1);
        if (n.c === -2) { // vom genauen Standort auf die Zellen daneben. Steckt jemand in Moebeln, darf er weiter hinaus.
          const nah = 0.4 + 1.3 * ausserhalb(von);
          let platz = false;
          for (const r of [nah, nah + 1]) if (!platz) zellenIn(n.x - r, n.x + r, n.z - r, n.z + r, (c, x, z) => {
            const w = laenge(x - n.x, z - n.z) <= r && wert(c);
            if (w) { platz = true; weiter(n, c, x, z, w.f, w.p); }
          });
          continue;
        }
        const i = n.c % nx, kk = Math.floor(n.c / nx);
        for (let dk = -1; dk <= 1; dk++) for (let di = -1; di <= 1; di++) {
          if ((!di && !dk) || i + di < 0 || i + di >= nx || kk + dk < 0 || kk + dk >= nz) continue;
          const c = (kk + dk) * nx + i + di, w = wert(c);
          if (w) weiter(n, c, w.x, w.z, w.f, (w.p + n.p) / 2);
        }
      }
      return null;
    }

    // Gerade statt Zickzack: von jedem Punkt so weit wie moeglich direkt, gleichmaessig und nie teurer als der gefundene Weg.
    function begradigen({ punkte, um, meterpreis, tuer }, v) {
      const direkt = (a, b) => {
        const l = laenge(b.x - a.x, b.z - a.z);
        if (l > 0.01 && l < (b.t - a.t) * v * 0.5) return false; // so langsam schleicht niemand, dann lieber stehen
        let meter = 0;
        for (let s = ZELLE / 2; s < l; s += ZELLE) {
          const x = a.x + (b.x - a.x) * s / l, z = a.z + (b.z - a.z) * s / l, c = zelle(x, z);
          if ((c < 0 || belegt[c]) && !tuer(x, z)) return false;
          meter += meterpreis(x, z, c) * Math.min(ZELLE, l - s + ZELLE / 2);
        }
        return meter <= (b.meter - a.meter) * 1.02 + 0.05 && geradeFrei(um, a, b, a.c === -2 || b.c === -1 ? "min" : "d");
      };
      const glatt = [punkte[0]];
      for (let i = 0; i < punkte.length - 1;) {
        let j = punkte.length - 1;
        while (j > i + 1 && !direkt(punkte[i], punkte[j])) j = i + Math.max(1, Math.floor((j - i) * 0.7));
        glatt.push(punkte[j]);
        i = j;
      }
      return glatt;
    }

    // Aus Punkten mit Zeiten wird ein Punkt je Takt, ab Takt k bis genau zum letzten
    function imTakt(punkte, k) {
      const orte = [], ziel = punkte.at(-1);
      for (let t = k, i = 0; t < ziel.t - 1e-6; t++) {
        while (punkte[i + 1].t < t) i++;
        const a = punkte[i], b = punkte[i + 1], r = b.t > a.t ? klemmen((t - a.t) / (b.t - a.t), 0, 1) : 1;
        orte.push({ x: a.x + (b.x - a.x) * r, z: a.z + (b.z - a.z) * r });
      }
      return [...orte, ziel];
    }

    // Prueft die fertige Bahn und rundet dann Ecken und Tempo Punkt fuer Punkt, soweit der Platz reicht.
    function glaetten(orte, um, ab, fest, tuer) {
      const x = orte.map((q) => q.x), z = orte.map((q) => q.z);
      const nah = { gehend: um.gehend, ruhend: um.ruhend.filter((r) => x.some((q, i) => Math.abs(q - r.x) < 1 && Math.abs(z[i] - r.z) < 1)) };
      const passt = (i, j) => frei(nah, x[i], z[i], x[j], z[j], ab + i, "min");
      for (let i = Math.max(0, fest - 1); i < x.length - 1; i++) if (!passt(i, i + 1)) return null;
      for (let runde = 0; runde < 6; runde++) for (let i = 2; i < x.length - 1; i++) { // der laufende Takt bleibt, sonst gaebe es einen Ruck
        const [ax, az] = [x[i], z[i]];
        x[i] = (x[i - 1] + 2 * ax + x[i + 1]) / 4;
        z[i] = (z[i - 1] + 2 * az + z[i + 1]) / 4;
        if (!passt(i - 1, i) || !passt(i, i + 1) || (belegt[zelle(x[i], z[i])] && !tuer(x[i], z[i]))) { x[i] = ax; z[i] = az; }
      }
      return { ab, x, z };
    }

    // Wie weit muss sich jemand drehen, bevor er losgeht? 0 = gar nicht, 1 = ganz umdrehen
    function wendung({ ort, dreh, auftrag: { weg } }) {
      const q = weg.find((w) => laenge(w.x - ort.x, w.z - ort.z) > 0.5);
      return dreh === undefined || !q ? 0 : Math.acos(klemmen(Math.cos(Math.atan2(ort.x - q.x, ort.z - q.z) - dreh), -1, 1)) / Math.PI;
    }

    // Ist jemand in Takt k zu nah an diesem Ort?
    const eng = (m, { x, z }, k) => steht.some((q) => laenge(q.x - x, q.z - z) < ABSTAND) || [...alle].some((a) => {
      const b = a.bahn, i = b && amOrt(b, k);
      return a !== m && (b ? k >= b.ab && (b.bleibt || k < ende(b)) && laenge(b.x[i] - x, b.z[i] - z) < ABSTAND : a.da && laenge(a.ort.x - x, a.ort.z - z) < ABSTAND);
    });

    function planen(m, abstand) {
      const { erscheint, verschwindet } = m.auftrag, jetzt = Math.floor(uhr), b = m.bahn, laeuft = b && ende(b) > jetzt;
      // Wer schon geht, geht noch drei Takte weiter, erst dann biegt er ab, ausser es steht dort ploetzlich jemand. Wer steht, dreht sich erst um.
      const wo = (i) => (laeuft ? { x: b.x[amOrt(b, i)], z: b.z[amOrt(b, i)] } : { x: m.ort.x, z: m.ort.z });
      let lang = erscheint ? 0 : laeuft ? 3 : 2 + Math.round(wendung(m) * 4);
      while (laeuft && lang > 1 && eng(m, wo(jetzt + lang), jetzt + lang)) lang--;
      const vorspann = Array.from({ length: lang }, (_, i) => wo(jetzt + i)), k = jetzt + lang, von = wo(k);
      const fund = suchen(m, von, k, abstand);
      if (!fund) return null;
      const punkte = begradigen(fund, (m.tempo ?? TEMPO) * TAKT), los = erscheint ? Math.floor(punkte[0].t) : k;
      punkte[0].t = Math.max(punkte[0].t, los);
      const bahn = glaetten([...vorspann, ...imTakt(punkte, los)], fund.um, los - vorspann.length, vorspann.length, fund.tuer);
      return bahn && { ...bahn, bleibt: !verschwindet };
    }

    // Letzter Ausweg: ohne Ruecksicht den vorgesehenen Weg entlang
    function geradeaus(m) {
      const punkte = [{ x: m.ort.x, z: m.ort.z, t: 0 }];
      for (const { x, z } of m.auftrag.weg) { const a = punkte.at(-1); punkte.push({ x, z, t: a.t + laenge(x - a.x, z - a.z) / ((m.tempo ?? TEMPO) * TAKT) }); }
      const orte = imTakt(punkte, 0);
      return { ab: Math.floor(uhr), x: orte.map((q) => q.x), z: orte.map((q) => q.z), bleibt: !m.auftrag.verschwindet };
    }

    function versuchen(m) {
      const a = m.auftrag, alt = uhr - a.seit;
      const bahn = planen(m, alt > ENGER ? 0.35 : a.mal++ % 2 ? KNAPP : SUCHE) ?? (alt > EGAL ? geradeaus(m) : null);
      if (!bahn) { a.wieder = uhr + 2; return; }
      if (alt > ENGER) leute.ausnahmen += 1;
      m.bahn = bahn;
      m.reise = a;
      m.auftrag = null;
    }

    function bewegen(m) {
      const b = m.bahn;
      if (!b) return;
      const u = uhr - b.ab, n = b.x.length - 1, i = Math.floor(u);
      if (u < 0) return; // wartet noch vor der Tuer
      m.da = true;
      if (u >= n) {
        m.ort.x = b.x[n];
        m.ort.z = b.z[n];
        m.bahn = null;
        m.laeuft = 0;
        if (m.auftrag) return;
        m.unterwegs = false;
        if (!b.bleibt) { m.da = false; alle.delete(m); }
        return;
      }
      const r = u - i;
      m.ort.x = b.x[i] + (b.x[i + 1] - b.x[i]) * r;
      m.ort.z = b.z[i] + (b.z[i + 1] - b.z[i]) * r;
      m.laeuft = laenge(b.x[i + 1] - b.x[i], b.z[i + 1] - b.z[i]) / TAKT;
      for (let j = Math.min(n, i + 4); j <= Math.min(n, i + 9); j++) { // schaut dorthin, wo er gleich ist, auch schon vor dem ersten Schritt
        const dx = b.x[j] - m.ort.x, dz = b.z[j] - m.ort.z;
        if (laenge(dx, dz) > 0.3) { m.richtung = Math.atan2(-dx, -dz); break; }
      }
    }

    const leute = {
      ausnahmen: 0, // so oft ging es nur mit Draengeln oder ohne Ruecksicht

      // moebel: [Mitte x, Mitte z, halbe Breite, halbe Tiefe], steht: Orte von Menschen, die nie weggehen
      einrichten({ moebel, steht: neu }) {
        const vorher = belegt.slice();
        if (neu) steht = neu;
        if (moebel) belegt.fill(0);
        for (const [mx, mz, b, t] of moebel ?? []) zellenIn(mx - b - KOERPER, mx + b + KOERPER, mz - t - KOERPER, mz + t + KOERPER, (c, x, z) => {
          if (laenge(Math.max(0, Math.abs(x - mx) - b), Math.max(0, Math.abs(z - mz) - t)) < KOERPER) belegt[c] = 1;
        });
        neuPlanen(vorher);
      },

      // Schickt jemanden ueber die Punkte in "weg" genau zum letzten. erscheint: kommt erst herein, wenn der Anfang frei ist.
      // verschwindet: ist am Ende weg. gleich: steht sofort dort. tuer: so viele Strecken am Ende fuehren durch eine Tuer, dort zaehlen Moebel nicht (auch nicht zurueck).
      schicken(m, weg, { erscheint = false, verschwindet = false, gleich = false, tuer = 0 } = {}) {
        const ziel = weg.at(-1), wartet = alle.has(m) && !m.da, draussen = erscheint || wartet;
        if (wartet && verschwindet) { leute.entfernen(m); return; } // war noch gar nicht da und soll schon wieder weg
        alle.add(m);
        m.zurueck = m.durch ?? [];
        m.durch = tuer ? [m.ort, ...weg].slice(-tuer - 1).map(({ x, z }) => ({ x, z })) : [];
        m.laeuft ??= 0;
        if (gleich) {
          Object.assign(m, { bahn: null, auftrag: null, unterwegs: false, laeuft: 0, da: !verschwindet });
          m.ort.x = ziel.x;
          m.ort.z = ziel.z;
          if (verschwindet) alle.delete(m);
          return;
        }
        m.da = !draussen;
        if (draussen) m.bahn = null;
        m.unterwegs = true;
        m.auftrag = { weg: weg.map((q) => ({ x: q.x, z: q.z })), erscheint: draussen, verschwindet, seit: uhr, wieder: 0, mal: 0 };
      },

      // Steht hier kein Moebel im Weg? Menschen zaehlen nicht.
      begehbar({ x, z }) { const c = zelle(x, z); return c >= 0 && !belegt[c]; },

      // Kann hier jemand stehen bleiben? Es zaehlen Moebel, Stehende und wohin die anderen gerade gehen.
      frei({ x, z }) {
        const c = zelle(x, z);
        if (c < 0 || belegt[c]) return false;
        const bleiben = [...alle].filter((a) => (a.auftrag ? !a.auftrag.verschwindet : a.bahn ? a.bahn.bleibt : a.da));
        return [...steht, ...bleiben.map((a) => a.auftrag?.weg.at(-1) ?? (a.bahn ? { x: a.bahn.x.at(-1), z: a.bahn.z.at(-1) } : a.ort))].every((q) => laenge(q.x - x, q.z - z) > ABSTAND + 0.05);
      },

      // Bleibt sofort stehen und ist von jetzt an fuer alle anderen im Weg
      anhalten(m) {
        alle.add(m);
        Object.assign(m, { bahn: null, auftrag: null, unterwegs: false, laeuft: 0, da: true });
        neuPlanen();
      },

      entfernen(m) { alle.delete(m); m.da = m.unterwegs = false; m.bahn = m.auftrag = null; },

      schritt(dt) {
        uhr += dt / TAKT;
        // Wer hinausgeht, macht Platz und plant deshalb zuerst. Hoechstens zwei je Bild, das haelt die Rechenzeit klein.
        const offen = [...alle].filter((m) => m.auftrag && m.auftrag.wieder <= uhr).sort((a, b) => b.auftrag.verschwindet - a.auftrag.verschwindet || a.auftrag.seit - b.auftrag.seit);
        for (const m of offen.slice(0, 2)) versuchen(m);
        for (const m of alle) bewegen(m);
      },
    };

    // Hat sich im Raum etwas geaendert, suchen sich alle eine neue Bahn, deren alte nicht mehr frei ist.
    function neuPlanen(vorher = belegt) {
      const ruhend = [...steht, ...[...alle].filter((a) => a.da && !a.bahn && !a.auftrag).map((a) => a.ort)].map(({ x, z }) => ({ x, z, min: ABSTAND }));
      for (const m of alle) if (m.bahn && !m.auftrag && !nochGut(m, { ruhend, gehend: [] }, vorher)) {
        m.auftrag = { ...m.reise, erscheint: !m.da, seit: uhr, wieder: 0, mal: 0 };
        if (!m.da) m.bahn = null;
      }
    }
    function nochGut(m, um, vorher) {
      const b = m.bahn, k = Math.max(b.ab, Math.floor(uhr));
      for (let i = k - b.ab; i < b.x.length - 1; i++) {
        if (!frei(um, b.x[i], b.z[i], b.x[i + 1], b.z[i + 1], b.ab + i, "min")) return false;
        const c = zelle(b.x[i], b.z[i]);
        if (c >= 0 && belegt[c] && !vorher[c] && !durchTuer(m, b.x[i], b.z[i])) return false;
      }
      return true;
    }
    return leute;
  }

  Object.assign(FIG2, { ABSTAND, TEMPO, umgebungLesen, leuteBauen });
}
