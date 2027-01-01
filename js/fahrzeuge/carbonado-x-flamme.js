// Batverse - Mansory Carbonado X: tuerkise Flamme aus dem Auspuff beim Nitro (Nicolas 2026-12-31: "eine spezielle flamme fuer den mansory auspuff auch in tuerkis", "er soll auch nitro bekommen").
// Klassisches Skript nach kern/basis.js, modellbau.js, rolls2.js (kb2Ecken), flamme2.js (Uhr, Boden, Rauschwuerfel, Lichtfleck) und carbonado-x-heck.js (CX_AU = Lage der drei Kammern), vor carbonado-x.js.
// Vertrag: cxfFlamme(g) -> { jetM, flame } wie beim Nachtfalken. fahren.js und werkstatt.js setzen an jetM nur emissiveIntensity (Glut in den Kammern) und an flame nur visible und scale.z (0 .. 1.15), der Rest laeuft
// mit jedem Bild von selbst. Dazu gehoert boost: true in der SPEC.
// Aufbau: aus jeder Kammer schiesst ein flacher Strahl, die drei werden nach hinten rund und laufen in einer Spitze zusammen, mit hellen Knoten hintereinander (Stossrauten). Der Shader geht in Schritten durch eine
// Huelle hinter dem Auspuff und sammelt Licht (additiv, dazu etwas Deckung, sonst bleicht das Tuerkis vor hellem Boden aus); so gibt es von keiner Seite eine Kante. Dazu Glut in den Kammern, ein Lichthof und ein weicher
// Schein am Boden, kein echtes Licht. Ohne Nitro ist alles aus, nur beim Gaswegnehmen ueber 90 km/h schlagen kurz zwei, drei kleine Flammen heraus (CXF.stoesse).
"use strict";
const CXF = { schein: 0x34d8cf, laenge: [1.12, 1.02], knoten: 0.2, zu: 0.05, stoesse: true, bildzeit: () => document.timeline.currentTime / 1000 };   // Farbe von Hof und Boden, Laenge der Strahlen oben / unten und Abstand der Knoten in m, Rest des Abstands zur Mitte an der Spitze, kleine Flammen beim Gaswegnehmen, Zeit des Bildes (dieselbe wie in der Bildschleife)

const CXF_VS = `uniform vec3 uM0, uM1; varying vec3 vP;
#include <common>
#include <logdepthbuf_pars_vertex>
void main() { vP = mix(uM0, uM1, position); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0);
#include <logdepthbuf_vertex>
}`;
// uA = Mitte x, y und halbe Breite x, y je Strahl; uB = Halbmesser, Laenge; uZ = Abstand der Knoten; uG, uV = Huelle links, rechts, oben, unten: Weite vorne und Zunahme je Meter
const CXF_FS = `precision highp sampler3D;
uniform sampler3D uN; uniform vec3 uKam, uM0, uM1; uniform vec4 uA[3], uG, uV; uniform vec2 uB[3], uBieg; uniform float uT, uK, uD, uZ; varying vec3 vP;
#include <common>
#include <logdepthbuf_pars_fragment>
void main() {
#include <logdepthbuf_fragment>
  // Weg des Blicks durch die Huelle (vorne und hinten gerade, seitlich nach hinten enger)
  vec3 rd = normalize(vP - uKam); float za = -uKam.z / rd.z, zb = (uM1.z - uKam.z) / rd.z, t0 = max(0.0, min(za, zb)), t1 = max(za, zb);
  vec4 N = vec4(-rd.x, rd.x, rd.y, -rd.y) - uV * rd.z, T = (uG + uV * uKam.z - vec4(-uKam.x, uKam.x, uKam.y, -uKam.y)) / N, st = step(0.0, N), hi = mix(vec4(1e5), T, st), lo = mix(T, vec4(-1e5), st);
  t1 = min(t1, min(min(hi.x, hi.y), min(hi.z, hi.w))); t0 = max(t0, max(max(lo.x, lo.y), max(lo.z, lo.w))); if (t1 <= t0) discard;
  float n = clamp(ceil((t1 - t0) / 0.011), 10.0, float(SCHRITTE)), h = (t1 - t0) / n, j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + fract(uT * 9.7));
  float laengs = rd.z * rd.z, kraft = uK * mix(1.0, 0.5, laengs * laengs) * h / 0.05, A = 0.0; vec3 p = uKam + rd * (t0 + h * j), C = vec3(0.0);
  for (int i = 0; i < SCHRITTE; i++, p += rd * h) { if (float(i) >= n) break;
    // Wirbel ziehen mit dem Strahl nach hinten: grosse Ballen biegen ihn, kleine fransen den Rand aus
    vec3 s = vec3(p.xy * 1.1, p.z * 0.5 - uT * 2.2);
    float n1 = texture(uN, s).r - 0.5, n2 = texture(uN, s.yxz + vec3(0.31, 0.57, 0.13)).r - 0.5, n3 = texture(uN, vec3(p.xy * 2.6, p.z * 0.9 - uT * 4.4) + 0.37).r - 0.5;
    float x = p.z / uZ + 0.02, c = fract(x) - 0.5, eng = 1.0 + 0.16 * cos(6.2832 * x) * exp(-0.3 * x); vec3 f = vec3(0.0); float o = 0.0;
    for (int k = 0; k < 3; k++) { vec4 S = uA[k]; vec2 B = uB[k]; float z = p.z / B.y; if (z <= 0.0 || z >= 1.0) continue;
      float w = smoothstep(0.22, 1.0, z), aus = 1.0 - pow(z, 2.4); vec2 halb = S.zw * (1.0 - smoothstep(0.0, 0.55, z)), q = p.xy - S.xy * mix(1.0, ${CXF.zu.toFixed(3)}, smoothstep(0.0, 0.9, z)) - uBieg * z * z + (vec2(n1, n2) * 0.1 + vec2(n3, -n3) * 0.035) * (0.06 + w);
      float d = length(q - halb * clamp(dot(q, halb) / max(dot(halb, halb), 1e-6), -1.0, 1.0)), R = B.x * (0.7 + 0.62 * smoothstep(0.0, 0.16, z)) * (1.0 - 0.72 * z) * eng, e = d / R; if (e > 3.0) continue;
      float mantel = exp(-1.4 * e * e) * clamp(1.0 + 2.2 * n3 * (0.6 + 0.9 * w), 0.0, 2.4) * aus, hof = pow(1.0 - e / 3.0, 3.0) * aus, kern = exp(-7.0 * e * e) * smoothstep(0.85, 0.0, z);
      // Knoten: rautenfoermiger Glanz, vorne steil, nach hinten lang; dazwischen kreuzen sich die Stosslinien vom Rand zur Mitte
      float ab = exp(-0.16 * x) * smoothstep(0.86, 0.45, z), m = abs(c) / (c < 0.0 ? 0.17 : 0.34) + e * 0.95, kn = exp(-2.2 * m * m) * ab * (1.0 + 0.22 * sin(uT * 57.0 + floor(x) * 2.3)), li = e - 2.3 * abs(c); li = exp(-34.0 * li * li - 1.3 * e * e) * ab;
      f += mix(vec3(0.03, 0.67, 0.6), vec3(0.0, 0.52, 0.55), z) * mantel * 0.74 + vec3(0.0, 0.16, 0.2) * hof + vec3(0.08, 1.0, 0.9) * (kern * 0.46 + li * 0.42) + vec3(0.64, 1.0, 0.98) * kn * 6.0; o += mantel * (0.55 - 0.28 * z) + hof * 0.1 + kern * 0.3 + li * 0.2 + kn * 1.5; }
    C += (1.0 - A) * f * kraft; A += (1.0 - A) * (1.0 - exp(-o * kraft)); if (A > 0.985) break; }
  if (A < 0.002) discard;
  gl_FragColor = vec4(1.0 - exp(-C * 1.6), A * uD);
#include <colorspace_fragment>
}`;

// Strahlen und Rohre aus dem Auspuff: [Mitte x, y, halbe Breite x, y, Halbmesser, Laenge] ab der Mitte des Auspuffs
function cxfStrahlen() { const kiste = V => { const X = V.map(p => p[0]), Y = V.map(p => p[1]); return [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)]; }, [, x1, y0, y1] = kiste(CX_AU.V1), [u0, u1, v0, v1] = kiste(CX_AU.V2), [la, lb] = CXF.laenge, m = (y1 + v0) / 2;
  const oben = [0, lerp(y0, y1, 0.6) - m, x1 * 0.55, 0, (y1 - y0) * 0.42, la], unten = [(u0 + u1) / 2, (v0 + v1) / 2 - m, (u1 - u0) * 0.27, (v1 - v0) * 0.27, (v1 - v0) * 0.28, lb]; return { m, S: [oben, unten, [-unten[0], unten[1], unten[2], -unten[3], unten[4], lb * 0.97]] }; }

// Glut in den Kammern: im Rohr eine helle Scheibe, von dort die Waende entlang bis zum Rand auslaufend (Farbe je Ecke, additiv). Die Ringe folgen den Absaetzen der Kammer mit gut 1 mm Abstand
function cxfGlut() { const P = [], F = [], I = [], N = 52, zo = CX_AU.z[1], kern = [0.85, 1, 0.97], tk = [0.07, 0.8, 0.72], spiegel = V => V.map(([x, y]) => [-x, y]);
  // Umriss einer Kammer, um d nach innen versetzt, in N Richtungen ab der Mitte m (alle Kammern sind nach aussen gewoelbt: naechste Kante in jeder Richtung)
  const rand = (V, m, d) => { const K = V.map((p, i) => { const q = V[(i + 1) % V.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); let n = [(q[1] - p[1]) / l, (p[0] - q[0]) / l], t = n[0] * (p[0] - m[0]) + n[1] * (p[1] - m[1]); if (t < 0) { n = [-n[0], -n[1]]; t = -t; } return [n, Math.max(0.001, t - d)]; });
    return mbLin(0, 2 * Math.PI, N).map(w => { let c = Math.cos(w), s = Math.sin(w) * 0.3; const l = Math.hypot(c, s); c /= l; s /= l; const r = Math.min(...K.map(([n, t]) => { const q = n[0] * c + n[1] * s; return q > 1e-6 ? t / q : 9; })); return [m[0] + c * r, m[1] + s * r]; }); };
  const rohr = [kb2Ecken(CX_AU.T2, 0.008, 3), kb2Ecken(CX_AU.V2, 0.012, 3)]; for (const [T, V] of [[kb2Ecken(cxRing(CX_AU.T1), 0.008, 3), kb2Ecken(cxRing(CX_AU.V1), 0.012, 3)], rohr, rohr.map(spiegel)]) { const X = T.map(p => p[0]), Y = T.map(p => p[1]), m = [(Math.min(...X) + Math.max(...X)) / 2, (Math.min(...Y) + Math.max(...Y)) / 2], t = rand(T, m, 0), b = P.length / 3; P.push(...m, zo - 0.083); F.push(...kern);
    const ringe = [[t.map(p => [lerp(m[0], p[0], 0.6), lerp(m[1], p[1], 0.6)]), -0.083, 1], [t, -0.083, 0.72], ...[[0.0137, -0.082, 0.46], [0.0137, -0.0622, 0.35], [0.0097, -0.0602, 0.31], [0.0097, -0.0252, 0.14], [0.0034, -0.0222, 0.11], [0.0034, -0.001, 0]].map(([d, z, h]) => [rand(V, m, d), z, h])];
    for (const [R, z, h] of ringe) for (const p of R) { P.push(...p, zo + z); F.push(...tk.map((v, j) => lerp(v, kern[j], h * h) * h)); }
    for (let i = 0; i < N; i++) { I.push(b, b + 1 + i, b + 2 + i); for (let k = 0; k < ringe.length - 1; k++) { const q = b + 1 + k * (N + 1) + i, w = q + N + 1; I.push(q, w, q + 1, q + 1, w, w + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(F, 3)); g.setIndex(I); return g; }

// Weicher Fleck ohne helle Mitte fuer den Schein am Boden
const cxfFleck = () => CXF.fleck || (CXF.fleck = canvasTex(64, 64, (c, w) => { const m = w / 2, v = c.createRadialGradient(m, m, 0, m, m, m); for (let i = 0; i <= 16; i++) v.addColorStop(i / 16, `rgba(255,255,255,${((1 + Math.cos(Math.PI * i / 16)) / 2) ** 1.5})`); c.clearRect(0, 0, w, w); c.fillStyle = v; c.fillRect(0, 0, w, w); }));

function cxfFlamme(g) { const { m, S } = cxfStrahlen(), steuer = new THREE.Group(), bild = new THREE.Group(), v3 = (...a) => new THREE.Vector3(...a), punkt = () => new THREE.Box3(v3(), v3());   // punkt: zaehlt nicht zu den Massen (Infotafel, Podest)
  const nie = (o, folge) => { for (const k of ["castShadow", "receiveShadow"]) Object.defineProperty(o, k, { get: () => false, set() {}, configurable: true }); o.frustumCulled = false; o.renderOrder = folge; bild.add(o); return o; };   // Feuer wirft nie Schatten
  const licht = (map, o = {}) => ({ map, color: CXF.schein, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, ...o });
  steuer.name = "Flamme Steuerung"; steuer.visible = false; steuer.scale.z = 0.001; steuer.bild = bild; bild.name = "Flamme"; bild.position.set(0, m, CX_AU.z[1] - 0.004); g.add(bild, steuer);   // erst das Bild, dann die Steuerung: so rechnet schritt mit der Lage von diesem Bild
  // Feuer
  const wert = value => ({ value }), kasten = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5), M4 = new THREE.Matrix4(); kasten.boundingBox = punkt();
  const U = { uN: wert(fl2Rauschen()), uKam: wert(v3()), uM0: wert(v3()), uM1: wert(v3()), uA: wert(S.map(s => new THREE.Vector4(...s.slice(0, 4)))), uB: wert(S.map(s => new THREE.Vector2(s[4], s[5]))), uG: wert(new THREE.Vector4(0.345, 0.345, 0.185, 0.175)), uV: wert(new THREE.Vector4()), uBieg: wert(new THREE.Vector2()), uT: wert(0), uK: wert(0), uZ: wert(CXF.knoten), uD: wert(0.86) };
  const feuer = nie(new THREE.Mesh(kasten, new THREE.ShaderMaterial({ vertexShader: CXF_VS, fragmentShader: CXF_FS, defines: { SCHRITTE: matchMedia("(pointer: coarse)").matches ? 24 : 46 }, uniforms: U, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation })), 3);
  feuer.onBeforeRender = (a, b, cam) => { const K = U.uKam.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(M4.copy(feuer.matrixWorld).invert()), p = U.uM0.value, q = U.uM1.value; feuer.material.side = K.x > p.x - 0.02 && K.x < q.x + 0.02 && K.y > p.y - 0.02 && K.y < q.y + 0.02 && K.z > -0.02 && K.z < q.z + 0.02 ? THREE.BackSide : THREE.FrontSide; };   // Kamera im Feuer: Rueckseiten zeichnen
  // Glut in den Kammern, Lichthof am Heck und an der Flamme, Schein am Boden (liegt in der Welt)
  const jetM = new THREE.MeshBasicMaterial(licht(null, { color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, toneMapped: false })), glut = nie(new THREE.Mesh(cxfGlut(), jetM), 2); jetM.emissiveIntensity = 0; glut.position.set(0, -m, -bild.position.z);
  const hof = [[0.1, 0.95, 0.5], [0.42, 1.15, 0.28]].map(([z, gr, st]) => { const o = nie(new THREE.Sprite(new THREE.SpriteMaterial(licht(fl2Bild("hof")))), 3); o.scale.setScalar(0.01); return { o, z, gr, st }; });
  const boden = nie(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial(licht(cxfFleck()))), 1); boden.geometry.boundingBox = punkt(); boden.updateMatrixWorld = () => {};

  // je Bild, ohne neue Objekte. Z: k = Kraft und v = ihre Aenderung (Feder mit Ueberschwingen), neu = erste Bilder, weg / zeit / v0 / v1 = Tempo in Stuecken von 0,25 s, ruhe = bis dann keine Stoesse, stoss / wann = noch offene Stoesse
  const Z = { t: 0, tb: 0, k: 0, v: 0, an: false, blitz: 0, neu: 4, weg: 0, zeit: 0, v0: 0, v1: 0, ruhe: 0, stoss: 0, wann: 0 }, V = v3(), P = v3(), ex = v3(), ey = v3(), ez = v3(), alt = v3(), eng = (x, q) => Math.max(-q, Math.min(q, x));
  const aus = () => { Z.k = Z.v = Z.blitz = 0; bild.visible = boden.visible = Z.neu > 0; U.uK.value = jetM.opacity = boden.material.opacity = 0; U.uM0.value.setScalar(0); U.uM1.value.setScalar(0.001); for (let i = 0; i < 2; i++) { const o = hof[i].o; o.material.opacity = o.position.z = 0; o.scale.setScalar(0.01); } };   // die ersten Bilder unsichtbar mitzeichnen: so sind die Shader beim ersten Nitro schon fertig
  const schritt = () => { const t = FLA2.jetzt(), dt0 = t - Z.t, dt = Math.min(0.05, dt0); if (dt <= 0) return; const tb = CXF.bildzeit(), db = tb - Z.tb, M = bild.matrixWorld, soll = steuer.visible ? clamp01(steuer.scale.z) : 0; if (Z.neu > 0) Z.neu--;
    P.copy(V); V.setFromMatrixPosition(M); if (!Z.t || dt0 > 0.3) alt.setFromMatrixColumn(M, 2).normalize(); Z.t = t; Z.tb = tb;
    if (soll > 0.02) { Z.stoss = 0; Z.ruhe = t + 1.5; } if (soll > 0.5 && !Z.an) { Z.an = true; Z.blitz = 1; } else if (soll < 0.3) Z.an = false;
    // Gas weg bei schneller Fahrt: das Tempo war gleich oder stieg und faellt jetzt so stark wie beim Ausrollen (Vollbremsung, Anstossen und Teleport zaehlen nicht; nach einem Ruckler beginnt die Messung neu)
    if (db >= 0 && db < 0.045) { Z.weg += V.distanceTo(P); Z.zeit += db; } else Z.weg = Z.zeit = Z.v0 = Z.v1 = 0;
    if (Z.zeit > 0.25) { const v = Z.weg / Z.zeit, ab = Z.v1 - v; if (CXF.stoesse && t > Z.ruhe && Z.v1 > 25 && Z.v1 - Z.v0 > -0.9 && ab > 0.9 && ab < 4) { Z.stoss = Math.random() < 0.5 ? 2 : 3; Z.wann = t; Z.ruhe = t + 2; } Z.v0 = Z.v1; Z.v1 = v; Z.weg = Z.zeit = 0; }
    if (Z.stoss && t >= Z.wann) { Z.stoss--; Z.wann = t + 0.09 + 0.14 * Math.random(); Z.v += 6 + 4 * Math.random(); }
    if (soll < 0.02 && Z.k < 0.015 && Z.v <= 0) return aus();
    const auf = soll > Z.k; Z.v += ((soll - Z.k) * (auf ? 190 : 170) - Z.v * (auf ? 15 : 25)) * dt; Z.k = Math.max(0, Z.k + Z.v * dt); Z.blitz *= Math.exp(-dt * 11);
    const k = Z.k, k1 = 1 - (1 - Math.min(1, k)) ** 3, fl = 1 + 0.05 * Math.sin(t * 41) + 0.045 * Math.sin(t * 67 + 1.3) + 0.035 * Math.sin(t * 103 + 2.1);
    // in der Kurve biegt sich der Strahl
    ex.setFromMatrixColumn(M, 0).normalize(); ey.setFromMatrixColumn(M, 1).normalize(); ez.setFromMatrixColumn(M, 2).normalize(); alt.sub(ez).divideScalar(dt); const B = U.uBieg.value, f = Math.min(1, dt * 7); B.x += (eng(alt.dot(ex) * 0.14, 0.3) - B.x) * f; B.y += (eng(alt.dot(ey) * 0.14, 0.2) - B.y) * f; alt.copy(ez);
    // Laengen flackern je Strahl fuer sich, die Knoten ruecken mit der Kraft zusammen
    let L = 0.01; for (let i = 0; i < 3; i++) { const s = S[i], l = s[5] * (0.14 + 0.86 * k) * (fl + 0.06 * Math.sin(t * (47 + i * 9) + i * 2.4) + 0.05 * Math.sin(t * (23 + i * 5) + i)); U.uB.value[i].set(s[4] * (0.7 + 0.3 * Math.min(1.2, k)), l); if (l > L) L = l; }
    const G = U.uG.value, qx = Math.abs(B.x), qy = Math.abs(B.y), nx = qx - 0.17 / L, ny = qy - 0.05 / L; U.uV.value.set(nx, nx, ny, ny); U.uM0.value.set(-G.x - qx, -G.w - qy, 0); U.uM1.value.set(G.y + qx, G.z + qy, L);
    bild.visible = boden.visible = true; U.uT.value = t % 400; U.uK.value = k1 * fl * (1 + 0.6 * Z.blitz); U.uZ.value = CXF.knoten * (0.4 + 0.6 * k); jetM.opacity = Math.min(1, Math.max(jetM.emissiveIntensity / 2, k1) * 0.92 * fl);
    for (let i = 0; i < 2; i++) { const q = hof[i], gr = q.gr * (0.55 + 0.45 * k) * fl * (1 + 0.5 * Z.blitz); q.o.scale.set(gr, gr, 1); q.o.position.z = q.z * (0.4 + 0.6 * k); q.o.material.opacity = Math.min(1, q.st * k1 * (1 + Z.blitz)); }
    // Schein am Boden: folgt dem Gefaelle, bei Sonne schwaecher, in der Luft verschwindet er
    const w = Math.hypot(ez.x, ez.z) || 1, dx = ez.x / w, dz = ez.z / w, y0 = FLA2.boden(V.x, V.z, V.y + 0.3), st = eng((FLA2.boden(V.x + dx * 1.5, V.z + dz * 1.5, V.y + 0.3) - y0) / 1.5, 0.5), h = Math.max(0, V.y - y0), b = 2.1 + h * 0.4, l = 2.3 * (0.5 + 0.5 * k), c = L * 0.42;
    boden.matrixWorld.set(dz * b, 0, dx * l, V.x + dx * c, 0, 1, st * l, y0 + st * c + 0.03, -dx * b, 0, dz * l, V.z + dz * c, 0, 0, 0, 1); boden.material.opacity = lerp(0.5, 0.2, clamp01(sun.intensity / 2)) * k1 * fl * Math.exp(-Math.max(0, h - 0.8)); };
  const um = steuer.updateMatrixWorld; steuer.updateMatrixWorld = function (x) { um.call(this, x); schritt(); }; return { jetM, flame: steuer }; }
