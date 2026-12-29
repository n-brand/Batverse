// Batverse – Koloss: gemeinsame Grundlage fuer Hulk und She-Hulk (Nicolas 2026-12-29: "kannst du 2 neue figuren machen hulk und she hulk - mach auch verschiedene kleidungsversionen - besonders bei she hulk - und fuege einen
// button hinzu rot gruen - also dass man bei allen zwischen der red und green variante wechseln kann"). Klassisches Skript nach kern/feldnetz.js, fahrzeuge/modellbau.js (mbUmgebung) und spieler/batman2.js: die Bewegung kommt von
// BM2.haltung, darum heissen die Gelenke gleich. Koerper, Gesicht, Haare und Kleidung stehen in hulk.js und shehulk.js. Beim Laden wird nichts gebaut.
//   Einheit: Die Beine sind so lang wie bei Bruce (Hueftgelenk auf 0,985), die fertige Figur wird als Ganzes mit M.gross multipliziert. Blick nach -z, rechts = +x, Fuesse auf y 0.
//   MODELLIERHALTUNG: Arme um M.arm Grad und Beine um M.bein Grad abgespreizt, Handflaechen zum Koerper, Daumen nach vorne (-z), Fuesse flach. In dieser Haltung entstehen Koerper und Kleidung; das Skelett ist darin gebunden.
//   KOLOSS.MASSE.hulk / .she   Vorschlag fuer die Masse M; .lage(M) -> { armR: [x, y, z], unterarmR, handR, fingerR, kuppeR, daumenR, beinR, knieR, fussR, zehR, huefte, rumpf, kopf, ..., armD, beinD: Richtung } in der Modellierhaltung
//   .gewichte(M) -> fn(x, y, z) = [[Gelenk, Anteil], ...] fuer jeden Punkt des Koerpers (danach FELDNETZ.weichen) | .namen(M) -> Map Gelenk -> Nummer (fuer FELDNETZ.geo)
//   .haut({ gruen: [Grund, Tiefe, Hell], rot: [...], ... }) Haut, die zwischen Gruen und Rot wechselt; braucht FELDNETZ.geo(..., { ruhe: true }) und die Reihe ton = [Furche, Hell, Ader] je Punkt (0 .. 1)
//   .zweifarbig(gruen, rot, o) gewoehnliches Material, das mitwechselt (Haare, Brauen, Lippen) | .hoehlung(L, x, y, z, nx, ny, nz, r) wie tief ein Punkt in einer Furche liegt (0 frei .. 1 eng)
//   .figur({ art, name, M, teile, kleider, posen, augen }) -> fertige Figur F; .arm(F, "R", ziel, pol, g, o) Arm in einer Pose fuehren; .ort(F, text) -> Eintrag fuer die Werkstatt mit den Knoepfen Farbe, Kleidung, Pose
"use strict";
const KOLOSS = (() => {
  const { sin, cos, PI, abs, hypot, min, max, exp } = Math, GR = PI / 180, da = new Map(), einmal = (k, f) => { if (!da.has(k)) da.set(k, f()); return da.get(k); }, nah = (x, ziel, rate, dt) => x + (ziel - x) * (1 - exp(-dt * rate)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

  // ---------- Masse und Skelett ----------
  // gross Groesse, arm / bein Abspreizung beim Modellieren (Grad), hb halbe Hueftbreite, rumpf Brustgelenk ab Huefte [y, z], hals Kopfgelenk ab Brustgelenk [y, z], schulter ab Brustgelenk, ao / au Ober- und Unterarm, finger Laenge der
  // Hand bis zum Grundgelenk und des ersten Glieds, daumen / zeh / auge ab ihrem Elterngelenk. R = Halbmesser fuer die Gewichte. h = Haltung (siehe STD in batman2.js). mehr = weitere Gelenke [Name, Eltern, x, y, z] (Haare, Rock, Kiefer ...)
  const MASSE = {
    hulk: { gross: 1.275, arm: 42, bein: 9, hb: 0.15, rumpf: [0.135, 0.02], hals: [0.575, -0.05], schulter: [0.33, 0.44, 0], ao: 0.36, au: 0.33, finger: [0.125, 0.062], daumen: [-0.012, -0.04, -0.045], zeh: [-0.075, -0.15], auge: [0.042, 0.085, -0.1],
      R: { schulter: 0.17, ober: 0.145, ell: 0.105, unter: 0.125, hand: 0.09, hals: 0.12, knie: 0.1 }, h: { breit: 0.24, aus: 0.3, seit: 0.1, weg: 0.34, buckel: 0.1, faust: 0.62 } },
    she: { gross: 1.093, arm: 42, bein: 6, hb: 0.1, rumpf: [0.12, 0.015], hals: [0.53, -0.012], schulter: [0.185, 0.385, 0], ao: 0.3, au: 0.262, finger: [0.09, 0.044], daumen: [-0.008, -0.03, -0.03], zeh: [-0.075, -0.125], auge: [0.031, 0.062, -0.078],
      R: { schulter: 0.085, ober: 0.06, ell: 0.045, unter: 0.05, hand: 0.045, hals: 0.055, knie: 0.07 }, h: { breit: 0.125, aus: 0.18, seit: 0.012, weg: 0.06, buckel: 0, faust: 0.3 } },
  };
  function knochen(M) { const seiten = L => L.flatMap(([n, e, x, y, z]) => ["R", "L"].map(s => [n + s, e.replace("*", s), s === "R" ? x : -x, y, z])), S = M.schulter;
    return [["huefte", "", 0, 0.985, 0], ["taille", "huefte", 0, ...M.rumpf], ["rumpf", "huefte", 0, ...M.rumpf], ["hals", "rumpf", 0, ...M.hals], ["kopf", "rumpf", 0, ...M.hals],
      ...seiten([["achsel", "rumpf", ...S], ["arm", "rumpf", ...S], ["ell", "arm*", 0, -M.ao, 0], ["unterarm", "arm*", 0, -M.ao, 0], ["hand", "unterarm*", 0, -M.au, 0], ["finger", "hand*", 0, -M.finger[0], 0], ["kuppe", "finger*", 0, -M.finger[1], 0], ["daumen", "hand*", ...M.daumen],
        ["leiste", "huefte", M.hb, 0, 0], ["bein", "huefte", M.hb, 0, 0], ["kehle", "bein*", 0, -0.445, 0], ["knie", "bein*", 0, -0.445, 0], ["fuss", "knie*", 0, -0.442, 0], ["zeh", "fuss*", 0, ...M.zeh], ["auge", "kopf", ...M.auge], ["lid", "kopf", ...M.auge]]), ...(M.mehr || [])]; }
  // Hilfsgelenke drehen von selbst halb so weit wie ihr Ziel (wie BM2)
  const HALB = { taille: "rumpf", hals: "kopf", achsel: "arm", ell: "unterarm", leiste: "bein", kehle: "knie" }, namen = M => new Map(knochen(M).map(([n], i) => [n, i]));
  function geruest(M) { const KN = knochen(M), NR = namen(M), B = KN.map(([n, , x, y, z]) => { const b = new THREE.Bone(); b.name = n; b.position.set(x, y, z); return b; }), K = Object.fromEntries(B.map(b => [b.name, b]));
    KN.forEach(([n, e], i) => { if (e) B[NR.get(e)].add(B[i]); const [, art, s] = /^(.*?)([LR]?)$/.exec(n), z = HALB[art]; if (!z || !K[z + s]) return; const ziel = K[z + s]; B[i].updateMatrix = function () { this.quaternion.identity().slerp(ziel.quaternion, 0.5); THREE.Object3D.prototype.updateMatrix.call(this); }; }); return { K, B, KN }; }
  const spreizen = (K, M) => { for (const [n, s] of [["R", 1], ["L", -1]]) { K["arm" + n].rotation.z = s * M.arm * GR; K["bein" + n].rotation.z = s * M.bein * GR; K["fuss" + n].rotation.z = -s * M.bein * GR; } };
  // Matrizen aller Gelenke in der Modellierhaltung
  const bindung = M => { const { K, B, KN } = geruest(M); spreizen(K, M); K.huefte.updateMatrixWorld(true); return { B, KN, W: B.map(b => b.matrixWorld.clone()) }; };
  function lage(M) { const { KN, W } = bindung(M), J = {}; KN.forEach(([n], i) => { const e = W[i].elements; J[n] = [e[12], e[13], e[14]]; }); const zu = (a, b) => { const d = b.map((v, i) => v - a[i]), l = hypot(...d) || 1; return d.map(v => v / l); }; J.armD = zu(J.armR, J.unterarmR); J.beinD = zu(J.beinR, J.knieR); return J; }
  function skelett(g, M) { const { W } = bindung(M), { K, B } = geruest(M); g.add(K.huefte); return { K, skel: new THREE.Skeleton(B, W.map(w => w.clone().invert())) }; }

  // ---------- Gewichte ----------
  // Scharnier: t = Weg ueber das Gelenk hinaus, r = halbe Laenge des Uebergangs
  const gelenk = (t, r, oben, halb, unten) => { const k = abs(t) >= r ? 1 : sst(0, 1, abs(t) / r), a = t > 0 ? unten : oben; return k >= 1 ? [[a, 1]] : [[a, k], [halb, 1 - k]]; }, zwei = (t, r, oben, unten) => { const e = sst(-r, r, t); return e <= 0 ? [[oben, 1]] : e >= 1 ? [[unten, 1]] : [[oben, 1 - e], [unten, e]]; };
  function gewichte(M) { const J = lage(M), R = M.R, A = J.armR, D = J.armD, B = J.beinR, E = J.beinD, KO = J.kopf, l0 = M.ao, l1 = l0 + M.au, l2 = l1 + M.finger[0], l3 = l2 + M.finger[1], nx = D[0] * 0.75 + 0.65, ny = D[1] * 0.75, nl = hypot(nx, ny), DA = J.daumenR;
    const dick = t => t < l0 * 0.5 ? lerp(R.schulter, R.ober, sst(-0.05, l0 * 0.5, t)) : t < l0 ? lerp(R.ober, R.ell, sst(l0 * 0.5, l0, t)) : t < l0 + M.au * 0.35 ? lerp(R.ell, R.unter, sst(l0, l0 + M.au * 0.35, t)) : lerp(R.unter, R.hand, sst(l0 + M.au * 0.35, l1, t));
    return (x, y, z) => { const a = abs(x), s = x < 0 ? "L" : "R", aus = [], dazu = (L, w, sn = s) => { if (w > 0) for (const [n, v] of L) aus.push([n + sn, v * w]); };
      // Arm
      const t = (a - A[0]) * D[0] + (y - A[1]) * D[1] + (z - A[2]) * D[2], rad = hypot(a - A[0] - D[0] * t, y - A[1] - D[1] * t, z - A[2] - D[2] * t); let rest = 1; const am = t > l0 * 0.45 && rad < dick(t) * 1.7 ? 1 : sst(1.6, 1.05, rad / dick(t));
      if (am > 0 && t > -R.schulter) { const u = ((a - A[0]) * nx + (y - A[1]) * ny) / nl, r = R.schulter * 0.6; if (t < l0 * 0.5) { const k = u <= -r ? 1 : sst(0, 1, abs(u) / r); if (u <= -r) { /* Brust */ } else if (u < 0) { aus.push(["achsel" + s, am * (1 - k)]); rest -= am * (1 - k); } else { aus.push(["achsel" + s, am * (1 - k)], ["arm" + s, am * k]); rest -= am; } }
        else { const dd = t > l1 && hypot(a - DA[0], y - DA[1], z - DA[2]) < R.hand * 1.05 && z < DA[2] - R.hand * 0.1; if (dd) dazu(zwei(DA[2] - z, R.hand * 0.25, "hand", "daumen"), 1); else dazu(t < l0 + M.au * 0.5 ? gelenk(t - l0, R.ell * 0.8, "arm", "ell", "unterarm") : t < l1 + M.finger[0] * 0.5 ? zwei(t - l1, R.hand * 0.4, "unterarm", "hand") : t < l2 + M.finger[1] * 0.5 ? zwei(t - l2, 0.014, "hand", "finger") : zwei(t - l3, 0.011, "finger", "kuppe"), 1); return aus; } }
      // Bein: in der Mitte teilen sich rechts und links die Naht
      const tb = (a - B[0]) * E[0] + (y - B[1]) * E[1] + (z - B[2]) * E[2], re = tb > 0.3 ? (x > 0 ? 1 : 0) : sst(-0.035, 0.035, x), bein = (L, w) => { dazu(L, w * re, "R"); dazu(L, w * (1 - re), "L"); };
      if (tb > 0.14 && y < 0.95) { bein(tb < 0.66 ? gelenk(tb - 0.445, R.knie, "bein", "kehle", "knie") : z < J.zehR[2] + 0.02 && tb > 0.86 ? zwei(J.zehR[2] - z, 0.018, "fuss", "zeh") : zwei(tb - 0.88, 0.03, "knie", "fuss"), rest); return aus; }
      if (tb > -0.1 && y < 1.1) { const k = sst(0, 1, abs(tb - 0.02) / 0.12), w = rest * lerp(0.35 + 0.65 * sst(0, 0.05, a), 1, sst(0.04, 0.12, tb)); if (tb > 0.02) { bein([["bein", k], ["leiste", 1 - k]], w); aus.push(["huefte", rest - w]); } else { bein([["leiste", 1 - k]], w); aus.push(["huefte", rest - w * (1 - k)]); } return aus; }
      // Rumpf, Hals, Kopf: wer weit aussen liegt (Nackenmuskel), gehoert laenger zum Rumpf
      const h = y - KO[1] - max(0, a - R.hals) * 0.8 - max(0, z - KO[2] - R.hals * 0.6) * 0.5; for (const [n, v] of h > -0.07 ? gelenk(h, 0.06, "rumpf", "hals", "kopf") : gelenk(y - J.rumpf[1], 0.14, "huefte", "taille", "rumpf")) aus.push([n, v * rest]); return aus; }; }

  // ---------- Haut und Farben ----------
  // Ein Schalter fuer alle: uRot 0 = gruen, 1 = rot. Alle Materialien von haut() und zweifarbig() haengen daran und wechseln zusammen
  const ROT = { value: 0 }, SCHALTER = { ziel: 0 }, farbe = c => new THREE.Color(c);
  // Hautfeld: feines Netz aus Linien und Poren, kachelbar (nur Helligkeit)
  const poren = () => einmal("poren", () => { const S = 256, [k, d] = ofBild(S, S), I = d.createImageData(S, S), zu = (i, j, s) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1440662683)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const zell = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9; for (let q = -1; q < 2; q++) for (let w = -1; w < 2; w++) { const ci = ((i + q) % p + p) % p, cj = ((j + w) % p + p) % p, dx = i + q + zu(ci, cj, s) - x, dy = j + w + zu(ci, cj, s + 1) - y, e = dx * dx + dy * dy; if (e < a) { b = a; a = e; } else if (e < b) b = e; } return [Math.sqrt(a), Math.sqrt(b) - Math.sqrt(a)]; };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S, [, f1] = zell(u * 22, v * 22, 22, 3), [p1] = zell(u * 30, v * 30, 30, 9), [m] = zell(u * 5, v * 5, 5, 21), h = 0.62 + 0.3 * sst(0, 0.22, f1) - 0.34 * sst(0.2, 0.05, p1) + 0.16 * (m - 0.45), o = (y * S + x) * 4; I.data[o] = I.data[o + 1] = I.data[o + 2] = 255 * clamp01(h); I.data[o + 3] = 255; } d.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; return t; });
  // o: gruen / rot = [Grund, Tiefe (Furchen), Hell (Handflaechen, vorstehende Stellen)], rau, glanz (Spiegelung der Umgebung), relief (Poren 0 .. 1), ader = Abdunklung der Adern
  function haut({ gruen = [0x5f8f3e, 0x23401a, 0x8fb866], rot = [0xa8281e, 0x4a0d0a, 0xd2604a], rau = 0.52, glanz = 0.4, relief = 1, ader = 0.25 } = {}) { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: rau, metalness: 0, envMap: mbUmgebung(renderer, "aussen"), envMapIntensity: glanz }), U = { uRot: ROT, uG: { value: gruen.map(farbe) }, uR: { value: rot.map(farbe) }, tPo: { value: poren() }, uRe: { value: relief * 0.0016 }, uAd: { value: ader } };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 ruhe; attribute vec3 ruheN; attribute vec3 ton; varying vec3 vRu; varying vec3 vRn; varying vec3 vTon;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRu = ruhe; vRn = ruheN; vTon = ton;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
uniform float uRot, uRe, uAd; uniform vec3 uG[3]; uniform vec3 uR[3]; uniform sampler2D tPo; varying vec3 vRu; varying vec3 vRn; varying vec3 vTon; float hPo;
float feld(float s) { vec3 w = pow(abs(normalize(vRn)), vec3(4.0)); w /= w.x + w.y + w.z; return texture2D(tPo, vRu.zy * s).r * w.x + texture2D(tPo, vRu.xz * s + 0.37).r * w.y + texture2D(tPo, vRu.xy * s + 0.71).r * w.z; }`)
        .replace("#include <map_fragment>", `hPo = feld(7.0); float hGr = feld(0.9); vec3 fG = mix(mix(uG[0], uG[2], vTon.y), uG[1], vTon.x), fR = mix(mix(uR[0], uR[2], vTon.y), uR[1], vTon.x); diffuseColor.rgb = mix(fG, fR, uRot) * (0.8 + 0.3 * hPo) * (0.86 + 0.24 * hGr) * (1.0 - uAd * vTon.z);`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(roughness * (1.22 - 0.36 * hPo) + 0.12 * vTon.x, 0.08, 1.0);")
        .replace("#include <normal_fragment_maps>", `{ float h0 = hPo * uRe; vec2 dH = vec2(dFdx(h0), dFdy(h0)); vec3 sp = -vViewPosition, sx = dFdx(sp), sy = dFdy(sp), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection; normal = normalize(abs(det) * normal - sign(det) * (dH.x * r1 + dH.y * r2)); }`)
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.07 * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.5);"); };
    m.customProgramCacheKey = () => "koloss-haut"; m.userData.ohneSchatten = false; return m; }
  // Material mit eigener Farbe fuer Gruen und Rot; o = Angaben fuer MeshStandardMaterial (map wird mitgenommen)
  function zweifarbig(gruen, rot, o = {}) { const m = new THREE.MeshStandardMaterial({ roughness: 0.6, ...o, color: 0xffffff }), a = { value: farbe(gruen) }, b = { value: farbe(rot) }; m.onBeforeCompile = s => { Object.assign(s.uniforms, { uRot: ROT, uF1: a, uF2: b }); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uRot; uniform vec3 uF1; uniform vec3 uF2;").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= mix(uF1, uF2, uRot);"); }; m.customProgramCacheKey = () => "koloss-zwei"; return m; }
  const hoehlung = (L, x, y, z, nx, ny, nz, r = 0.03) => { let s = 0, w = 0; for (const [d, g] of [[r * 0.3, 1], [r * 0.6, 0.8], [r, 0.6]]) { s += g * clamp01(1 - FELDNETZ.mische(L, abs(x + nx * d), y + ny * d, z + nz * d) / d); w += g; } return s / w; };

  // ---------- Figur zusammensetzen ----------
  // teile: [{ name, geo, mat, an: ["kleid", ...] oder null = immer, je: { kleid: Geometrie } (z. B. Haut ohne verdeckte Dreiecke), schatten: false }]; Geometrien und Materialien einmal bauen und behalten, jede Figur bekommt ihr eigenes Skelett
  // kleider: [{ id, name }], das erste gilt am Anfang; posen: [{ name, dauer, stelle(F, t, g, dt) }] g 0 .. 1 blendet ein und aus; augen = Augenhoehe in Figur-Einheiten; schritt(F, dt) laeuft jedes Bild (Haare, Rock)
  const ALLE = new Set();
  function figur(o) { const M = o.M, g = new THREE.Group(), { K, skel } = skelett(g, M), T = {}; for (const t of o.teile) { const m = new THREE.SkinnedMesh(t.geo, t.mat); m.bind(skel, new THREE.Matrix4()); m.boundingSphere = new THREE.Sphere(V(0, 1.05, 0), 2.1); m.name = t.name; m.castShadow = t.schatten !== false; m.receiveShadow = true; if (t.ordnung) m.renderOrder = t.ordnung; g.add(m); T[t.name] = m; }
    const griff = new THREE.Group(); griff.position.set(-0.012, -0.8 * M.finger[0], -0.012); griff.rotation.x = -PI / 2; griff.scale.setScalar(1 / M.gross); K.handR.add(griff); g.name = o.name; g.scale.setScalar(M.gross);
    const alt = {}; for (const n of ["kopf", "rumpf", "armL", "armR", "unterarmL", "unterarmR", "beinL", "beinR", "knieL", "knieR"]) alt[n] = K[n];
    const U = g.userData = { ...alt, phase: 0, bm2: o.art, K, griff, mass: { hb: M.hb, ao: M.ao, au: M.au, arm: M.schulter, rp: [0, ...M.rumpf], ...M.h }, teile: T, kleider: o.kleider, posen: o.posen || [], augen: (o.augen || 1.75) * M.gross, groesse: M.gross, schritt: o.schritt || null };
    U.kleid = id => { const k = o.kleider.find(q => q.id === id) || o.kleider[0]; U.anhat = k.id; for (const t of o.teile) { const m = T[t.name]; m.visible = !t.an || t.an.includes(k.id); if (t.je) m.geometry = t.je[k.id] || t.geo; } }; U.kleid(gemerkt("wk-kleid-" + o.art)); BM2.haltung(g, 1 / 60, { ruhig: true }); ALLE.add(g); return g; }

  // ---------- Posen ----------
  // Arm n ("R" | "L") zu einem Punkt fuehren: ziel und pol (dorthin zeigt der Ellbogen) ab dem Brustgelenk in Figur-Einheiten, x nach aussen (fuer beide Seiten gleich), g = Anteil; o: hand [x, y, z] Drehung, dreh Unterarm um seine Achse, faust 0 .. 1
  const p1 = V(), p2 = V(), q1 = new THREE.Quaternion();
  function arm(F, n, ziel, pol, g, { hand = null, dreh = 0, faust = null } = {}) { if (g < 0.003) return; const U = F.userData, K = U.K, A = U.mass, s = n === "R" ? 1 : -1; p1.set(s * (ziel[0] - A.arm[0]), ziel[1] - A.arm[1], ziel[2] - A.arm[2]); const b = BM2.kette(p1, p2.set(s * pol[0], pol[1], pol[2]), A.ao, A.au, false, q1), u = K["unterarm" + n], h = K["hand" + n]; K["arm" + n].quaternion.slerp(q1, g); u.rotation.set(lerp(u.rotation.x, b, g), s * dreh * g, 0, "XYZ"); if (hand) h.rotation.set(lerp(h.rotation.x, hand[0], g), lerp(h.rotation.y, s * hand[1], g), lerp(h.rotation.z, s * hand[2], g)); if (faust !== null) { const k = "faust" + n, Z = U.zustand; BM2.faust(K, n, lerp(Z && Z[k] !== undefined ? Z[k] : 0.4, faust, g)); } }

  // ---------- Werkstatt ----------
  const gemerkt = (k, w) => { try { if (w !== undefined) localStorage.setItem(k, w); return localStorage.getItem(k); } catch (e) { return null; } }; SCHALTER.ziel = ROT.value = gemerkt("wk-hulk-rot") === "1" ? 1 : 0;
  const rot = k => { if (k !== undefined) { SCHALTER.ziel = k ? 1 : 0; gemerkt("wk-hulk-rot", k ? "1" : "0"); } return SCHALTER.ziel; }, farbSchritt = dt => { if (abs(ROT.value - SCHALTER.ziel) < 0.002) ROT.value = SCHALTER.ziel; else ROT.value = nah(ROT.value, SCHALTER.ziel, 3.2, dt); };
  // Figur allein auf der Platte: steht, schaut sich um, zeigt ab und zu eine Pose. wahl = Knopfreihen der Infotafel (werkstatt.js), ich = so laeuft man als diese Figur (batman-ich.js)
  function ort(F, text = "") { const g = new THREE.Group(), U = F.userData, h = U.augen * 1.07; F.rotation.y = PI; g.add(F); let warte = 4, nr = -1, p = null; const naechste = () => { if (!U.posen.length) return; nr = (nr + 1) % U.posen.length; p = { q: U.posen[nr], t: 0 }; };
    const schritt = dt => { farbSchritt(dt); BM2.haltung(F, dt, {}); if (p) { p.t += dt; p.q.stelle(F, p.t, sst(0, 0.55, p.t) * sst(p.q.dauer, p.q.dauer - 0.65, p.t), dt); if (p.t >= p.q.dauer) { p = null; warte = 5 + 6 * Math.random(); } } else if ((warte -= dt) < 0) naechste(); if (U.schritt) U.schritt(F, dt); };
    return { g, F, schritt, pose: naechste, sicht: { ziel: [0, h * 0.52, 0], breite: h * 1.3, von: [0.35, 0.1, 1], licht: 8 }, fuss: { x: 0, y: 0.05, z: 4.5, yaw: 0 }, text, ich: U.bm2,
      wahl: [{ name: "Farbe", L: ["Grün", "Rot"], f: ["#5fa03a", "#c0281c"], nr: () => rot(), nimm: k => rot(k) }, { name: "Kleidung", L: U.kleider.map(k => k.name), nr: () => U.kleider.findIndex(k => k.id === U.anhat), nimm: k => { for (const f of ALLE) if (f.userData.bm2 === U.bm2) f.userData.kleid(U.kleider[k].id); gemerkt("wk-kleid-" + U.bm2, U.anhat); } }], knoepfe: U.posen.length ? [{ t: "Pose", tu: naechste }] : [] }; }

  return { MASSE, knochen, namen, lage, skelett, gewichte, haut, zweifarbig, hoehlung, figur, arm, ort, rot, farbSchritt, ROT };
})();
