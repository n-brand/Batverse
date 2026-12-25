// Batverse - Figuren 2, Bewegung: wie sie sich halten (gehen, stehen, spielen, kleine Gesten). Setzt nur Gelenke und Huefte, nie den Ort der Figur. Reine Rechnung ohne Three.js.
// 2026-12-25 aus dem Casino Tycoon uebernommen (Repo CasinoTycoon, Commit 2f3ec83): js/teile/haltung.js (dort geprueft in test/haltung.test.js). Rennen, Springen und Gleiten gibt es noch nicht.
// Drehung um x nach vorne ist positiv (Knie beugen sich negativ), links ist -x. Arme: [nach vorne, Unterarm nach innen, zur Seite, Ellbogen], fuer links gespiegelt.
"use strict";
{
  const GELENKE = ["rumpf", "kopf", "armL", "armR", "unterarmL", "unterarmR", "beinL", "beinR", "knieL", "knieR"];
  // Masse der Beine in Metern: Ansatz unter der Huefte, Oberschenkel, Unterschenkel samt Schuh, Ferse hinter und Spitze vor dem Knoechel
  const MASSE = { ansatz: -0.03, schenkel: 0.43, wade: 0.49, ferse: 0.072, spitze: 0.178 };
  const BEIN = MASSE.schenkel + MASSE.wade;
  const AM_BODEN = 0.58; // so lange ist jeder Fuss am Boden, als Anteil eines Doppelschritts
  const RAUM = 0.075; // so viel Platz braucht ein Bein unter dem Rock
  const SCHWUNG = 0.25; // so stark schwingt ein Rock im Schritt mit: 0 = steht weit ab, 1 = folgt jedem Bein

  const glatt = (t) => t * t * (3 - 2 * t);
  const buckel = (u, mitte, breite) => (Math.abs(u - mitte) < breite ? 0.5 + 0.5 * Math.cos(Math.PI * (u - mitte) / breite) : 0);
  const wuerfeln = (a, b) => a + Math.random() * (b - a);

  const LOCKER = [0.03, 0.2, 0.09, 0.2], VORNE = [0.24, 0.8, 0.06, 0.78], VERSCHRAENKT = [0.62, 1.05, 0.14, 1.8];
  // Grundhaltung je Rolle: linker Arm, rechter Arm
  const ROLLEN = {
    stehen: [LOCKER, LOCKER],
    spielen: [[0.75, 0, 0, 0.35], [0.7, 0, 0, 0.35]],
    personal: [VORNE, VORNE],
    security: [VORNE, VORNE],
    eintreiber: [VERSCHRAENKT, VERSCHRAENKT],
    croupier: [[0.42, 0.3, 0.12, 0.85], [0.42, 0.3, 0.12, 0.85]],
  };
  // Wer etwas traegt, haelt es immer gleich, auch beim Gehen und Spielen: Waffe quer vor der Brust oder Wischmopp (beide Haende), Stock oder Tasche links
  const HALTEN = [[0.03, 0.74, 0.58, 2.245], [0.5, 1.3, 0.53, 1.65]], STOCK = [0.1, 0.15, 0.16, 0.52], TASCHE = [0.25, 0.55, 0.12, 1.25], MOPP = [[0.25, 0.78, 0.08, 1.53], [0.46, 0.82, 0.08, 0.74]];
  // Kleine Gesten zwischendurch: linker Arm, rechter Arm, Kopf (Neigung, Drehung). null = bleibt wie in der Grundhaltung.
  const HUEFTE = [-0.12, 1.45, 0.7, 1.6];
  const GESTEN = {
    stehen: [[null, HUEFTE], [HUEFTE, null], [HUEFTE, HUEFTE], [VERSCHRAENKT, VERSCHRAENKT], [VORNE, VORNE],
      [[0.75, 1.05, 0.1, 1.7], null, [-0.36, 0.28]], // auf die Uhr schauen
      [[0.4, 1.0, 0.04, 1.5], [0.92, 0.6, 0.02, 2.25], [-0.06, -0.1]], // Hand am Kinn
      [[0.3, 0.1, 0.16, 1.15], [0.45, 0.1, 0.16, 1.3]]], // redet mit den Haenden
    security: [[null, [0.95, 0.45, 0.5, 2.3], [-0.08, -0.2]], [VERSCHRAENKT, VERSCHRAENKT]], // hoert am Funkgeraet
    personal: [[null, HUEFTE]],
    eintreiber: [[VORNE, VORNE], [[0.75, 1.05, 0.1, 1.7], null, [-0.36, 0.28]]],
  };

  // Ein Bein im Doppelschritt, u von 0 (Ferse setzt auf) bis 1: Winkel von Huefte und Knie. Am Boden wandert der Fuss gleichmaessig nach hinten, darum rutscht er nicht.
  function schritt(u, weite) {
    u -= Math.floor(u);
    const vor = u < AM_BODEN ? 1 - 2 * u / AM_BODEN : 2 * glatt(Math.min(1, (u - AM_BODEN) / 0.36)) - 1;
    return [Math.asin(vor * Math.sin(weite)) + 0.03, -0.06 - 0.06 * weite * buckel(u, 0.13, 0.13) - (0.55 + 0.6 * weite) * buckel(u, 0.77, 0.215), u < AM_BODEN];
  }
  // So hoch muss die Huefte liegen, damit dieses Bein mit Ferse oder Spitze gerade den Boden beruehrt
  function hoehe([h, k]) {
    const s = h + k, { schenkel, wade, ferse, spitze } = MASSE;
    return schenkel * Math.cos(h) + wade * Math.cos(s) + Math.max(ferse * Math.sin(s), -spitze * Math.sin(s));
  }

  // Der Saum darf den Beinen nicht einzeln folgen, sonst steht er mal still und springt dann. Darum ist es vorne und hinten je eine einzige Schwingung mit zwei Wellen
  // je Doppelschritt, gerade so weit, dass beide Beine immer darunter bleiben: [Mitte, Anteil Kosinus, Anteil Sinus]. Gerechnet wird das nur einmal je Rock und Schrittlaenge n / 50.
  const schwingungen = new Map();
  function schwingung(saum, n) {
    const name = `${saum}/${n}`, TEILE = 24, winkel = (i) => 2 * Math.PI * i / TEILE;
    if (!schwingungen.has(name)) {
      const { ansatz, schenkel, wade } = MASSE, am = (u) => { // wie weit vorne das Bein auf Hoehe des Saums ist, ein angehobener Fuss zaehlt mit
        const [h, k] = schritt(u, n / 50), bisKnie = Math.min((ansatz - saum) / Math.cos(h), schenkel), rest = Math.min((ansatz - saum - bisKnie * Math.cos(h)) / Math.cos(h + k), wade);
        return bisKnie * Math.sin(h) + rest * Math.sin(h + k);
      };
      const beine = Array.from({ length: TEILE }, (_, i) => [am(i / TEILE / 2), am(i / TEILE / 2 + 0.5)]);
      schwingungen.set(name, [beine.map((b) => Math.max(...b) + RAUM), beine.map((b) => RAUM - Math.min(...b))].map((noetig) => {
        const [c, s] = [Math.cos, Math.sin].map((f) => noetig.reduce((summe, x, i) => summe + x * f(winkel(i)), 0) * 2 / TEILE * SCHWUNG);
        return [Math.max(...noetig.map((x, i) => x - c * Math.cos(winkel(i)) - s * Math.sin(winkel(i)))), c, s];
      }));
    }
    return schwingungen.get(name);
  }
  function rockschwung({ saum }, weite) { // fuer die Schrittlaengen dazwischen gemischt, damit beim Losgehen nichts springt
    const n = Math.floor(weite * 50), t = weite * 50 - n, mehr = schwingung(saum, n + 1);
    return schwingung(saum, n).map((welle, i) => welle.map((x, k) => x + (mehr[i][k] - x) * t));
  }

  // Was die Figur traegt, steht in figur2.js: merkmale { groesse, rock, stock, tasche, umhang, bewaffnet, mopp }. rock: { saum: Hoehe, bund: Hoehe der Naht zum Oberteil, platz: so weit reicht er im Stehen vorne und hinten }.
  const leer = (f) => ({ wer: f.g?.userData.merkmale ?? f, takt: Math.random(), gang: 0, spiel: 0, wischen: 0, uhr: Math.random() * 9, wechsel: wuerfeln(0, 4), seite: Math.random() < 0.5 ? -1 : 1, blick: [0, 0], geste: null, ist: null, weite: 0, hoch: BEIN - MASSE.ansatz });

  // f.gelenke: die Gelenke, f.bewaffnet: beide Arme halten die Waffe, f.wischt: faehrt mit dem Mopp hin und her. laeuft: Meter pro Sekunde, art: eine der ROLLEN, zug: 1 bis 0 nach jeder Runde (Hebel, Karten).
  function haltung(f, dt, { laeuft = 0, art = "stehen", zug = 0, ruhig = false } = {}) {
    const G = f.gelenke, p = f.haltung ??= leer(f), { wer } = p, bewaffnet = f.bewaffnet ?? wer.bewaffnet, geht = laeuft > 0.05, spielt = art === "spielen" && !geht;
    p.gang = Math.min(1, Math.max(0, p.gang + (geht ? dt : -dt) * 3)); // 0 = steht, 1 = geht
    p.spiel += ((spielt ? 1 : 0) - p.spiel) * (1 - Math.exp(-dt * 7));
    p.wischen += ((f.wischt && !geht && !ruhig ? 1 : 0) - p.wischen) * (1 - Math.exp(-dt * 5));
    if (!ruhig) p.uhr += dt;

    // ---- Stehen: ab und zu das Gewicht verlagern, sich umsehen, eine Geste ----
    p.wechsel -= dt;
    if (p.wechsel <= 0 && !ruhig) {
      p.wechsel = wuerfeln(2.5, 6.5);
      p.seite = wuerfeln(0, 1) < 0.6 ? -p.seite : p.seite;
      p.blick = spielt || Math.random() < 0.3 ? [0, 0] : [wuerfeln(-0.14, 0.06), wuerfeln(-0.75, 0.75)];
      const wahl = GESTEN[art] ?? [];
      p.geste = !p.geste && wahl.length && Math.random() < 0.4 ? wahl[Math.floor(Math.random() * wahl.length)] : null;
    }
    const haelt = bewaffnet ? HALTEN : wer.mopp ? MOPP : [wer.stock ? STOCK : wer.tasche ? TASCHE : null, null];
    const geste = geht || spielt || ruhig || bewaffnet ? null : p.geste, [links, rechts] = ROLLEN[art] ?? ROLLEN.stehen, last = ruhig || geht ? 0 : p.seite * (spielt ? 0.012 : 0.028);
    const [neigen, drehen] = ruhig || (geht && !bewaffnet) ? [0, 0] : geste?.[2] ?? p.blick; // wer bewacht, schaut sich auch im Gehen um
    const soll = [...(haelt[0] ?? geste?.[0] ?? links), ...(haelt[1] ?? geste?.[1] ?? rechts), neigen - (spielt ? 0.1 : 0), spielt ? drehen * 0.2 : drehen, last];
    if (!p.ist) { p.ist = soll; p.gang = geht ? 1 : 0; p.spiel = spielt ? 1 : 0; } // beim ersten Bild gleich in der richtigen Haltung
    const rate = 1 - Math.exp(-dt * (spielt ? 7 : 4.5));
    p.ist = p.ist.map((w, i) => w + Math.min(dt * 4.5, Math.max(-dt * 4.5, (soll[i] - w) * rate)));

    // ---- Gehen: Schrittlaenge nach Tempo, die Beine geben auch die Hoehe der Huefte vor ----
    const gross = wer.groesse ?? 1;
    if (geht) {
      const ziel = Math.min(!wer.rock ? 0.66 : wer.rock.saum < -0.6 ? 0.3 : 0.5, // im Rock kuerzere, dafuer schnellere Schritte
        Math.asin(Math.min(0.75, (AM_BODEN * (0.6 + 0.48 * laeuft / gross)) / (2 * BEIN))));
      p.weite += (ziel - p.weite) * (p.weite && p.gang > dt * 3 ? 1 - Math.exp(-dt * 8) : 1); // beim ersten Schritt gleich richtig
      p.takt += dt * laeuft / gross * AM_BODEN / (2 * BEIN * Math.sin(p.weite));
    }
    const { weite } = p, g = glatt(p.gang), s = 1 - g, w = p.takt * 2 * Math.PI, schwung = Math.cos(w) * g * (0.2 + weite * 0.6) * (wer.umhang ? 0.4 : 1), atmen = ruhig ? 0 : Math.sin(p.uhr * 1.6);
    const verlagert = p.ist[10], locker = Math.abs(verlagert) / 0.028 * (wer.rock ? 0.1 : 0.26); // das entlastete Bein ist leicht gebeugt
    const beine = [["L", p.takt, verlagert > 0 ? locker : 0, -1], ["R", p.takt + 0.5, verlagert < 0 ? locker : 0, 1]].map(([name, u, beugen, seite]) => {
      const [h, k, traegt] = schritt(u, weite), winkel = [h * g + beugen * 0.45 * s, k * g - beugen * s, traegt || g < 0.5], b = G[`bein${name}`].rotation;
      b.x = winkel[0];
      b.y = -seite * (0.06 + 0.1 * s); // Fussspitzen leicht nach aussen
      b.z = seite * 0.035 * s - verlagert * s / BEIN;
      G[`knie${name}`].rotation.x = winkel[1];
      return winkel;
    });
    // Nur das tragende Bein hebt die Huefte. Beim Wechsel sind beide etwa gleich lang, der Rest wird weich ausgeglichen.
    const hoch = Math.max(...beine.filter((b) => b[2]).map(hoehe)) - MASSE.ansatz;
    p.hoch += (hoch - p.hoch) * (1 - Math.exp(-dt * 60));
    G.huefte.position.y = p.hoch;
    G.huefte.position.x = verlagert * s - 0.02 * Math.sin(w) * g;
    const r = G.rumpf.rotation, k = G.kopf.rotation;
    r.x = -(0.02 + 0.028 * laeuft) * g + 0.006 * atmen * s - 0.05 * p.spiel;
    r.y = 0.11 * Math.cos(w) * g + p.ist[9] * 0.18 * s + 0.36 * Math.sin(p.uhr * 3.4) * p.wischen;
    r.z = 0.025 * Math.sin(w) * g - verlagert * 0.9 * s;
    if (G.rock) { // Der Bund bleibt an der Huefte, der Stoff darunter wird vorne und hinten weiter und pendelt leicht mit. Der Oberkoerper neigt sich um den Bund, sonst kaeme dort der Rock hervor.
      const { bund = 0 } = wer.rock;
      G.rumpf.position.x = bund * Math.sin(r.z);
      G.rumpf.position.z = -bund * Math.sin(r.x);
      rockschwung(wer.rock, weite).forEach(([mitte, c, sin], i) => { G.rock.stoff[i] = ((mitte + c * Math.cos(2 * w) + sin * Math.sin(2 * w)) / wer.rock.platz - 1) * g; });
      G.rock.rotation.z = 0.03 * Math.cos(w) * g;
    }

    // ---- Oberkoerper dreht gegen die Beine, der Kopf bleibt ruhig ----
    const umsehen = bewaffnet ? 1 : s;
    k.x = p.ist[8] * umsehen - r.x * 0.6;
    k.y = p.ist[9] * 0.82 * umsehen - r.y * g * 0.8;
    k.z = -r.z * 0.7;
    for (const [name, ab, seite] of [["L", 0, -1], ["R", 4, 1]]) {
      const a = G[`arm${name}`].rotation, [ax, ay, az, e] = p.ist.slice(ab, ab + 4), fest = haelt[ab / 4] !== null, i = fest ? 1 : s, j = fest ? 0 : g;
      const vor = seite * schwung * (!fest ? 1 : bewaffnet || wer.mopp ? 0 : 0.08), reicht = art === "croupier" && seite > 0 ? zug * s : 0;
      a.x = ax * i + vor + (seite > 0 && !fest ? zug * 0.8 * p.spiel : 0) + reicht * 0.35;
      a.y = seite * (ay * i + 0.12 * j);
      a.z = seite * (az * i + 0.1 * j + (fest ? 0 : 0.006 * atmen * s));
      G[`unterarm${name}`].rotation.x = e * i + (0.24 + 0.35 * Math.max(0, vor) + 0.15 * weite) * j - reicht * 0.5;
    }
  }

  Object.assign(FIG2, { GELENKE, MASSE, haltung });
}
