// Batverse - Figuren 2, wer was traegt: 24 Gaeste, 8 VIPs, Diamant-VIP, 4 Leibwaechter, 3 Geldeintreiber, 7 Personal, 4 Putzkraefte. Gebaut werden alle in figur2.js, dort stehen auch die moeglichen Angaben.
// 2026-12-25 aus dem Casino Tycoon uebernommen (Repo CasinoTycoon, Commit 2f3ec83): js/teile/leute.js.
// Regeln, damit man sie von weitem auseinanderhaelt: Gaeste kommen in Freizeitkleidung, nie in Anzug oder Abendkleid. VIPs sind festlich angezogen und haben immer etwas Goldenes.
// Croupiers tragen Weste und Fliege, die Kasse Bordeaux mit Namensschild, die Security eine blaue Uniform.
// Geldeintreiber sind Gangster mit Nadelstreifen und Hut, Leibwaechter tragen dunkle Anzuege, Sonnenbrille und keinen Hut.
"use strict";
{
  const JEANS = 0x3d5680, SCHWARZ = 0x17181c, WEISS = 0xf4f1e8, GOLD = 0xe0ae35;
  const BLOND = 0xc49a5a, GRAU = 0xa8a6a2, ROT = 0xa8431f, BRAUN = 0x5a3a22, DUNKELBRAUN = 0x2a1a10, RABENSCHWARZ = 0x141212;
  const HELL = 0xf0c9a4, ROSIG = 0xe7b58f, OLIV = 0xd8a880, GEBRAEUNT = 0xb07850, DUNKEL = 0x8a5a3a, SEHR_DUNKEL = 0x6a4028;

  const GAESTE = [
    { kleidung: "hemd", oberteil: 0x4f8fb8, hose: 0x2a2c30, haar: DUNKELBRAUN, frisur: "kurz", uhr: 0x9aa0a6 },
    { kleidung: "kleid", frau: true, haut: HELL, oberteil: 0xb8404c, aermel: true, muster: [WEISS], tupfen: 0.01, haar: DUNKELBRAUN, frisur: "lang", schuhart: "pumps", schuhe: 0xf1ede4, lippen: 0xb0303a },
    { kleidung: "hemd", kurzarm: true, locker: true, oberteil: 0xd9694f, muster: [0xf6e7b8, 0x3f8f6a, 0xffffff], tupfen: 0.022, shorts: true, hose: 0xb9a27a, hut: "hut", hutfarbe: 0xe0cf9f, bart: "schnauz", haar: GRAU, frisur: "kranz", bauch: 1.5, alter: true, schuhart: "turnschuh", schuhe: 0x6b4a2e, tempo: 0.88 },
    { kleidung: "pulli", frau: true, haut: SEHR_DUNKEL, oberteil: 0x7a67b5, hemdkragen: true, haar: 0x0e0a08, frisur: "locken", hose: JEANS, schuhart: "turnschuh", schuhe: 0xd8d8d4, brille: "normal", ohrringe: 0xd9d9d4 },
    { kleidung: "jacke", haut: OLIV, oberteil: 0x5c6f86, hemd: 0xe9e4d8, hose: 0x6b5a44, haar: GRAU, frisur: "scheitel", alter: true, brille: "normal", groesse: 0.98, tempo: 0.92 },
    { kleidung: "tshirt", frau: true, haut: ROSIG, oberteil: 0xf1ede4, streifen: 0x2f4a7a, hose: JEANS, haar: BLOND, frisur: "zopf", schuhart: "turnschuh", schuhe: 0xc94f4f, augen: 0x3f6f9a, groesse: 0.94, tempo: 1.08 },
    { kleidung: "jacke", oberteil: 0x3a2a22, hemd: 0x8d9096, hose: JEANS, haar: 0x7b5230, frisur: "stoppel", bart: "voll", augen: 0x3f6b4a, schulter: 1.08, schuhe: 0x3a2414 },
    { kleidung: "bluse", frau: true, oberteil: 0xf1ede4, rock: 0x3c5a44, haar: GRAU, frisur: "bob", alter: true, brille: "normal", brillenfarbe: 0x7a1f2a, kette: 0xf4f0e6, schuhart: "pumps", groesse: 0.94, tempo: 0.86 },
    { kleidung: "hemd", haut: DUNKEL, oberteil: 0xc9c2ae, kurzarm: true, hose: 0x4a3a2c, haar: 0x0e0a08, frisur: "locken", guertel: 0x5a3420, schuhe: 0x5a3420, schulter: 1.04, groesse: 1.03 },
    { kleidung: "kleid", frau: true, haut: GEBRAEUNT, oberteil: 0x2f7f86, muster: [0xf1ede4, 0xe39a7a], haar: RABENSCHWARZ, frisur: "dutt", aermel: true, schuhart: "pumps", schuhe: 0x24545a, ohrringe: 0xf1ede4, bauch: 1.2 },
    { kleidung: "pulli", haut: HELL, oberteil: 0x8a3a3a, hose: 0x2a2c30, haar: ROT, frisur: "tolle", bart: "stoppeln", augen: 0x3f6b4a, schulter: 0.95, groesse: 1.04, tempo: 1.06 },
    { kleidung: "jacke", frau: true, haut: ROSIG, oberteil: 0x4f74a6, hemd: 0xe39a7a, hose: 0x2b2d33, haar: BRAUN, frisur: "bob", schuhart: "turnschuh", schuhe: 0xf1ede4, augen: 0x3f6b4a },
    { kleidung: "hemd", locker: true, haut: ROSIG, oberteil: 0xa8323a, karo: 0x2b2d33, hose: JEANS, haar: DUNKELBRAUN, frisur: "tolle", bart: "voll", schuhe: 0x5a3420 },
    { kleidung: "tshirt", frau: true, haut: DUNKEL, oberteil: 0xb75b86, hose: 0xe4ded0, haar: RABENSCHWARZ, frisur: "lang", schuhart: "turnschuh", schuhe: 0xf1ede4, ohrringe: 0xd9d9d4 },
    { kleidung: "hemd", oberteil: 0xf1ede4, traeger: 0x7a1f2a, hose: 0x4a3a2c, haar: GRAU, frisur: "kranz", alter: true, bauch: 1.4, brille: "normal", haut: ROSIG, groesse: 0.95, tempo: 0.86 },
    { kleidung: "jacke", frau: true, haut: HELL, oberteil: 0x5b9e6b, hemd: 0xf1ede4, hose: 0x2b2d33, haar: ROT, frisur: "locken", schuhart: "turnschuh", schuhe: 0xd8d8d4, augen: 0x3f6b4a },
    { kleidung: "jacke", haut: GEBRAEUNT, oberteil: 0x5f6a3c, hemd: 0x2b2d33, hose: 0x8a7a5c, haar: RABENSCHWARZ, frisur: "scheitel", bart: "schnauz", schuhe: 0x5a3420 },
    { kleidung: "bluse", frau: true, haut: OLIV, oberteil: 0x4f8fb8, muster: [0xf1ede4], tupfen: 0.009, hose: 0x2a2c30, haar: DUNKELBRAUN, frisur: "zopf", lippen: 0xb0303a, groesse: 0.96 },
    { kleidung: "tshirt", haut: SEHR_DUNKEL, oberteil: 0x3f8f6a, hose: 0x2b2d33, haar: 0x0e0a08, frisur: "stoppel", hut: "kappe", hutfarbe: 0x2f4a7a, schuhart: "turnschuh", schuhe: 0xf1ede4, schulter: 1.12, tempo: 1.08 },
    { kleidung: "kleid", frau: true, haut: ROSIG, oberteil: 0x8fb8d8, muster: [0xffffff, 0xf0b8c0, 0xf6e7b8], tupfen: 0.02, traeger: true, hut: "hut", hutfarbe: 0xe8dcb8, hutband: 0x5f86a8, haar: BLOND, frisur: "bob", schuhe: 0xd9b48a, augen: 0x3f6f9a },
    { kleidung: "pulli", haut: OLIV, oberteil: 0x4a5a6a, hemdkragen: true, hose: 0x4a3a2c, haar: BRAUN, frisur: "glatze", bart: "stoppeln", brille: "normal", bauch: 1.25 },
    { kleidung: "pulli", frau: true, haut: ROSIG, oberteil: 0xd08a5a, rock: 0x4a3a2c, haar: GRAU, frisur: "dutt", alter: true, bauch: 1.25, schuhe: 0x3a2414, groesse: 0.92, tempo: 0.86 },
    { kleidung: "hemd", haut: HELL, oberteil: 0x3c5a44, locker: true, hose: JEANS, haar: BLOND, frisur: "scheitel", augen: 0x3f6f9a, schuhart: "turnschuh", schuhe: 0x8a8d92, groesse: 1.05 },
    { kleidung: "pulli", frau: true, haut: DUNKEL, oberteil: 0xa8cbb8, hose: 0x3a4a6a, haar: RABENSCHWARZ, frisur: "locken", schuhart: "turnschuh", schuhe: 0xf1ede4, ohrringe: 0xd9d9d4, lippen: 0x8a2030 },
  ];

  const VIPS = [
    { kleidung: "anzug", oberteil: 0xf3eee2, revers: SCHWARZ, hemd: 0xffffff, fliege: SCHWARZ, tuch: GOLD, knoepfe: GOLD, hose: SCHWARZ, schuhe: 0x0b0b0c, haar: RABENSCHWARZ, frisur: "tolle", uhr: GOLD, schulter: 1.08 },
    { kleidung: "kleid", lang: true, frau: true, haut: OLIV, oberteil: GOLD, guertel: 0xf6e08a, haar: DUNKELBRAUN, frisur: "dutt", kette: 0xf6e08a, anhaenger: true, ohrringe: 0xf6e08a, tasche: 0x5a1420, schuhart: "pumps", schuhe: 0xc9962a, lippen: 0xa81f2c, tempo: 0.72 },
    { kleidung: "anzug", haut: DUNKEL, oberteil: 0x6a2f9a, revers: 0x2c1046, hemd: WEISS, fliege: GOLD, tuch: GOLD, hose: 0x3a1a58, schuhe: 0x0b0b0c, haar: RABENSCHWARZ, frisur: "stoppel", bart: "voll", hut: "zylinder", hutfarbe: 0x3a1a58, hutband: GOLD, stock: 0x2a1a10, tempo: 0.86 },
    { kleidung: "kleid", lang: true, frau: true, haut: HELL, oberteil: 0x9c1230, guertel: GOLD, haar: RABENSCHWARZ, frisur: "lang", kette: GOLD, anhaenger: true, ohrringe: GOLD, tasche: GOLD, schuhart: "pumps", schuhe: 0x6a0c20, lippen: 0xb01c2c, tempo: 0.72 },
    { kleidung: "anzug", haut: ROSIG, oberteil: 0x21408c, revers: GOLD, hemd: 0xffffff, krawatte: GOLD, tuch: GOLD, knoepfe: GOLD, hose: 0x21408c, schuhe: 0x5a3420, haar: BLOND, frisur: "scheitel", brille: "dunkel", uhr: GOLD, schulter: 1.06 },
    { kleidung: "kleid", lang: true, frau: true, haut: ROSIG, oberteil: 0x7433a6, stola: WEISS, haar: BLOND, frisur: "dutt", kette: GOLD, ohrringe: GOLD, brille: "dunkel", guertel: GOLD, schuhart: "pumps", schuhe: GOLD, lippen: 0xb0303a, tempo: 0.72 },
    { kleidung: "anzug", haut: ROSIG, oberteil: 0xd8bd86, revers: 0xf0dfb4, hemd: 0xffffff, krawatte: 0x8a1428, tuch: 0x8a1428, knoepfe: GOLD, hose: 0xd8bd86, schuhe: 0x6b4a2e, haar: 0xd8d6d0, frisur: "kranz", alter: true, bart: "schnauz", bauch: 1.35, hut: "zylinder", hutfarbe: 0xf0e6cc, hutband: GOLD, stock: 0x5a2c18, uhr: GOLD, tempo: 0.78 },
    { kleidung: "kleid", lang: true, frau: true, haut: SEHR_DUNKEL, oberteil: 0x0f7a5c, stola: GOLD, haar: RABENSCHWARZ, frisur: "locken", kette: GOLD, anhaenger: true, ohrringe: GOLD, tasche: GOLD, schuhart: "pumps", schuhe: GOLD, lippen: 0x9a2030, tempo: 0.72 },
  ];

  // Der Diamant-Gast: aeusserst selten, ganz in Weiss und Eisblau, mit Krone und Umhang
  const DIAMANT = { kleidung: "anzug", haut: OLIV, oberteil: 0xf4f9ff, revers: 0x9ad6f4, hemd: 0xdff3fd, fliege: 0x9ad6f4, hose: 0xf4f9ff, schuhe: 0xcfe9f7, knoepfe: 0xcdefff, haar: 0xe9edf2, frisur: "scheitel", augen: 0x3f8fb8, brille: "dunkel", brillenfarbe: 0x0b1420,
    hut: "krone", hutfarbe: 0xe6edf4, umhang: 0x9ad6f4, futter: 0xf4f9ff, glitzer: [0xffffff, 0x7fd6ff, 0x4fb8f0], kette: 0xe8f7ff, anstecker: true, stock: 0xe6edf4, uhr: 0xcdefff, schulter: 1.1, groesse: 1.05, tempo: 0.7 };

  const WACHE = { rolle: "eintreiber", kleidung: "anzug", oberteil: 0x262932, revers: 0x3a3e4a, hemd: 0xffffff, krawatte: 0x101114, schmal: true, hose: 0x262932, schuhe: 0x0b0b0c, brille: "dunkel", knopfimohr: true, schulter: 1.24, groesse: 1.06 };
  const LEIBWAECHTER = [
    { ...WACHE, haut: OLIV, haar: DUNKELBRAUN, frisur: "stoppel", waffe: "mp" },
    { ...WACHE, haut: SEHR_DUNKEL, frisur: "glatze", bart: "voll", haar: 0x0e0a08, waffe: "gewehr" },
    { ...WACHE, haut: HELL, haar: BLOND, frisur: "scheitel", waffe: "mp" },
    { ...WACHE, haut: GEBRAEUNT, haar: RABENSCHWARZ, frisur: "glatze", waffe: "gewehr", bauch: 1.15 },
  ];

  const GANGSTER = { rolle: "eintreiber", kleidung: "anzug", hut: "hut", gamaschen: 0xf1ede4, schuhe: 0x17120f, haar: RABENSCHWARZ, frisur: "kurz", schulter: 1.2, groesse: 1.05 };
  const GELDEINTREIBER = [
    { ...GANGSTER, haut: OLIV, oberteil: 0x7a1a26, hose: 0x7a1a26, nadelstreifen: 0xe2b9ae, hemd: 0x1c1a1e, krawatte: WEISS, hutfarbe: 0x7a1a26, hutband: WEISS, bart: "schnauz", zigarre: true, waffe: "tommy" },
    { ...GANGSTER, haut: ROSIG, oberteil: 0x6b4426, hose: 0x6b4426, nadelstreifen: 0xdcb988, hemd: WEISS, krawatte: 0xb01c28, hutfarbe: 0x6b4426, hutband: 0xb01c28, bart: "stoppeln", bauch: 1.35, waffe: "schlaeger" },
    { ...GANGSTER, haut: DUNKEL, oberteil: 0x6a717c, hose: 0x6a717c, nadelstreifen: 0xe6e8ec, hemd: 0x1c1a1e, krawatte: 0xb01c28, hutfarbe: 0x6a717c, hutband: 0xb01c28, zigarre: true, waffe: "tommy" },
  ];

  // Personal: Farben wie im Casino in Batverse
  const FIG_PERSONAL = {
    croupier: [
      { rolle: "croupier", kleidung: "weste", oberteil: 0x15161a, hose: 0x15161a, schuhe: 0x0b0b0c, fliege: 0x15161a, haar: DUNKELBRAUN, frisur: "scheitel", schulter: 1.05 },
      { rolle: "croupier", kleidung: "weste", frau: true, haut: OLIV, oberteil: 0x15161a, hose: 0x15161a, schuhe: 0x0b0b0c, fliege: 0x15161a, haar: 0xb03a20, frisur: "zopf", lippen: 0xa83a34, augen: 0x3f6b4a, groesse: 0.96 },
      { rolle: "croupier", kleidung: "weste", haut: DUNKEL, oberteil: 0x15161a, hose: 0x15161a, schuhe: 0x0b0b0c, fliege: 0x15161a, haar: 0x1a1a1a, frisur: "locken" },
    ],
    kasse: [
      { rolle: "personal", kleidung: "anzug", frau: true, oberteil: 0x6a1420, hose: 0x15161a, haar: 0x3a2414, frisur: "dutt", lippen: 0xb0303a, schild: true, groesse: 0.96 },
      { rolle: "personal", kleidung: "anzug", haut: 0xc68a60, oberteil: 0x6a1420, hose: 0x15161a, haar: 0x0e0a08, frisur: "kurz", krawatte: 0x2a2c30, schild: true },
    ],
    putzkraft: [ // je Zimmer jemand anderes
      { rolle: "putzkraft", kleidung: "tshirt", oberteil: 0x2f8f8a, hose: 0x2b3a44, haut: OLIV, haar: DUNKELBRAUN, frisur: "kurz", bart: "schnauz", schuhart: "turnschuh", schuhe: 0xf1ede4, mopp: true, handschuhe: 0xf2c53d, tempo: 0.8 },
      { rolle: "putzkraft", kleidung: "tshirt", frau: true, oberteil: 0x2f8f8a, hose: 0x2b3a44, haut: GEBRAEUNT, haar: RABENSCHWARZ, frisur: "dutt", schuhart: "turnschuh", schuhe: 0xf1ede4, mopp: true, handschuhe: 0xf2c53d, tempo: 0.8, groesse: 0.97 },
      { rolle: "putzkraft", kleidung: "tshirt", oberteil: 0x2f8f8a, hose: 0x2b3a44, haut: DUNKEL, haar: 0x0e0a08, frisur: "stoppel", bart: "voll", schuhart: "turnschuh", schuhe: 0xf1ede4, mopp: true, handschuhe: 0xf2c53d, tempo: 0.8 },
      { rolle: "putzkraft", kleidung: "tshirt", frau: true, oberteil: 0x2f8f8a, hose: 0x2b3a44, haut: ROSIG, haar: BLOND, frisur: "zopf", schuhart: "turnschuh", schuhe: 0xf1ede4, mopp: true, handschuhe: 0xf2c53d, tempo: 0.8, groesse: 0.96 },
    ],
    security: [
      { rolle: "security", kleidung: "uniform", oberteil: 0x1b2c4f, hose: 0x1b2c4f, schuhe: 0x0b0b0c, krawatte: 0x0c0e12, haar: DUNKELBRAUN, frisur: "stoppel", hut: "dienst", schulter: 1.12 },
      { rolle: "security", kleidung: "uniform", haut: GEBRAEUNT, oberteil: 0x1b2c4f, hose: 0x1b2c4f, schuhe: 0x0b0b0c, krawatte: 0x0c0e12, haar: 0x0e0a08, frisur: "glatze", bart: "voll", hut: "dienst", schulter: 1.15 },
    ],
  };

  Object.assign(FIG2, { GAESTE, VIPS, DIAMANT, LEIBWAECHTER, GELDEINTREIBER, PERSONAL: FIG_PERSONAL });
}
