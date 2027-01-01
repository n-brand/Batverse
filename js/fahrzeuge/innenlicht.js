// Batverse – Licht im Innenraum, Kofferraum und Motorraum (il...), Baukasten fuer alle Autos (Nicolas 2027-01-01: "wo wuerde sich innenbeleuchtung anbieten? - innenraum, kofferaum, motor", "ja einbauen - und fuer andere autos und zukunft mal vermerken"). Klassisches Skript nach modellbau.js (mbRohr, mbGitter), vor den Autos; Vorbild carbonado-x.js.
// Leuchtende Leisten und ein weicher Schein auf den Flaechen daneben, keine echten Lichtquellen: kostet fast nichts und wirft keine Schatten.
//   const S = ilSatz({ farbe, hell, st, fleck })  ein Satz Stoffe je Bereich (hell = Leiste, st = Schein, fleck = runde Flecken), S.licht(k) schaltet alles, was damit gebaut ist (0 aus .. 1 an); S.dazu.push([Werkstoff, Tag, Nacht]) laesst vorhandene Linien mitleuchten
//   ilLeiste(A, S, P, weg, { r, seiten, ab })  Leuchtleiste entlang von P = [[x, y, f], ...], davor ein Schein, der entlang weg = [dx, dy, df] (oder je Punkt einer) auslaeuft
//   ilSchein(A, S, P, weg, { seiten, ab })     nur der Schein, zum Beispiel unter einer Zierlinie; ab = 0 .. 1 macht ihn schwaecher
//   ilFleck(A, S, [x, y, f], b, t, { seiten, lage })  runder Lichtfleck auf Boden, Matte oder Ablage, b breit und t tief in m
//   const an = ilSchalter([S.licht, ...])      an(quelle, k): mehrere Ausloeser, die hellste Stufe gilt (Licht an ODER Tuer offen)
// A = Sammler (kb2Auto), Koordinaten wie im Fahrzeug: f = vorne (z = -f), y = hoch, x = rechts; seiten 2 = auch links gespiegelt.
// Regel: Kofferraum und Motorraum gehen mit ihrer Klappe an (in kofferraum(k) und motor(k) mitrechnen), der Innenraum mit licht(k) und bei offener Tuer. Eine Farbe je Auto, passend zu Naht oder Zierlinie, sonst Weiss.
"use strict";
const IL = {};
const ilBild = (name, w, h, hell) => { if (!IL[name]) { IL[name] = canvasTex(w, h, (c, W, H) => { const B = c.createImageData(W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = 255 * hell((i + 0.5) / W, (j + 0.5) / H); B.data.set([q, q, q, 255], (j * W + i) * 4); } c.putImageData(B, 0, 0); }); IL[name].wrapS = IL[name].wrapT = THREE.ClampToEdgeWrapping; } return IL[name]; };
// Verlauf von der Leiste weg (an beiden Enden weich) und runder Fleck
const ilVerlauf = () => ilBild("verlauf", 64, 64, (u, v) => (1 - v) ** 2.4 * sst(0, 0.1, u) * sst(1, 0.9, u)), ilRund = () => ilBild("rund", 96, 96, (u, v) => { const r = Math.hypot(u * 2 - 1, v * 2 - 1); return r >= 1 ? 0 : (0.5 + 0.5 * Math.cos(Math.PI * r)) ** 0.8; });
function ilSatz({ farbe = 0xf1f6ff, hell = 2.6, st = 0.5, fleck = st * 0.4 } = {}) {
  const c = new THREE.Color(farbe), glanz = map => new THREE.MeshBasicMaterial({ color: 0, map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), stoff = (m, a, b, k) => { m.userData.em = [a * k, b * k]; m.emissiveIntensity = a * k; };
  const S = { leiste: M(0xb9c3cc, { roughness: 0.4, emissive: farbe, emissiveIntensity: 0 }), schein: glanz(ilVerlauf()), rund: glanz(ilRund()), dazu: [] };
  S.licht = k => { stoff(S.leiste, hell, hell * 1.3, k); for (const [m, q] of [[S.schein, st], [S.rund, fleck]]) { m.visible = k > 0.002; m.color.copy(c).multiplyScalar(q * k); } for (const [m, a, b] of S.dazu) stoff(m, a, b, k); }; S.licht(0); return S; }
const ilKurve = P => new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], p[1], -p[2])));
function ilSchein(A, S, P, weg, { seiten = 2, ab = 0, nv = 6 } = {}) { const W = Array.isArray(weg[0]) ? weg : P.map(() => weg), n = P.length > 2 ? Math.min(60, P.length * 4) : 8, K = ilKurve(P), q = Array.from({ length: n + 1 }, (_, i) => { const t = i / n * (P.length - 1), a = Math.min(P.length - 2, Math.floor(t)); return [K.getPoint(i / n), [0, 1, 2].map(k => lerp(W[a][k], W[a + 1][k], t - a))]; });
  A.geoZu(S.schein, mbGitter(n, nv, (i, j) => { const [p, w] = q[i], v = j / nv; return [p.x + w[0] * v, p.y + w[1] * v, p.z - w[2] * v, i / n, 1 - lerp(ab, 1, v)]; }), seiten); }
function ilLeiste(A, S, P, weg, { r = 0.0024, seiten = 2, ab = 0 } = {}) { A.geoZu(S.leiste, mbRohr(P.map(p => [p[0], p[1], -p[2]]), r, Math.max(8, P.length * 6), 6), seiten); if (weg) ilSchein(A, S, P, weg, { seiten, ab }); }
function ilFleck(A, S, [x, y, f], b, t, { seiten = 2, lage } = {}) { const g = new THREE.PlaneGeometry(b, t).rotateX(-Math.PI / 2); if (lage) g.applyMatrix4(lage); A.geoZu(S.rund, g.translate(x, y, -f), seiten); }
const ilSchalter = L => { const Q = {}; return (quelle, k) => { Q[quelle] = k; const w = Math.max(...Object.values(Q)); for (const f of L) f(w); }; };
