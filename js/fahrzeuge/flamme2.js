// Batverse – Flammen, Version 2: Nitro, Sprungduese und Nachbrenner (Nicolas 2026-12-26: "nitro und boost animation - flamme die hinten rauskommt auch noch ueberarbeiten"). Klassisches Skript nach
// kern/basis.js; Werkstatt (werkstatt/index.html) und Spiel (mit den feinen Fassungen, nahfern.js). Die bisherigen Kegel in modelle.js und jet.js gehoeren zur einfachen Fassung fuer die Ferne.
// flamme2(par, { art, r, l, pos, q, duesen, kraft }) -> unsichtbare Gruppe mit demselben Vertrag wie die alte flame: fahren.js, werkstatt.js und jet.js setzen daran nur visible und scale.z, das Bild daneben folgt.
//   art = "nitro" (blau mit Stossrauten) | "schub" (kurzer Feuerstoss beim Sprung) | "brenner" (Nachbrenner des Jets); r = Halbmesser der Duese, l = Laenge bei voller Kraft, pos = Mitte der Duese in par (+z = hinten),
//   q = [breit, hoch] Querschnitt, duesen = [[x, y, z, Massstab], ...] weitere Duesen neben pos, kraft(steuer) -> 0 .. 1
// Das Feuer ist ein Volumen: der Shader geht in Schritten durch einen Kasten hinter der Duese und sammelt Licht und Dichte; das Rauschen darin stroemt mit dem Strahl nach hinten. Dazu Zuendblitz, Schein an der
// Duese und am Boden, Funken und Rauch (bleiben in der Welt zurueck, wenn das Fahrzeug wegfaehrt), beim Abstellen knallt es noch zwei-, dreimal nach.
"use strict";
const FLA2 = { jetzt: () => performance.now() / 1000, boden: (x, z, y) => (typeof werkBoden === "function" ? werkBoden(x, z, y) : 0) || 0, teile: null, bilder: {},
  // Farben Rand / Mitte / Kern (linear), wirbel = Unruhe hinten, rauten = Staerke der Stossrauten, abstand = deren Laenge in Halbmessern, bauch = Ausbauchung, deck = wie stark das Feuer den Hintergrund zudeckt,
  // hell = Leuchtkraft, funken / rauch = Teilchen je Sekunde, knall = Funken beim Zuenden, ton = Helligkeit des Rauchs, nach = Nachknallen beim Abstellen
  ARTEN: { nitro: { rand: [0.13, 0.07, 1.0], mitte: [0.05, 0.36, 1.0], kern: [0.72, 0.9, 1.0], wirbel: 0.42, rauten: 1, abstand: 2.5, bauch: 0.1, deck: 0.62, hell: 1.25, schein: 0x3f78ff, funken: 14, rauch: 7, knall: 26, ton: 0.8, nach: true },
    schub: { rand: [0.75, 0.07, 0.004], mitte: [1.0, 0.3, 0.02], kern: [1.0, 0.82, 0.42], wirbel: 1.0, rauten: 0.12, abstand: 2.2, bauch: 0.62, deck: 0.8, hell: 1.35, schein: 0xff7a22, funken: 60, rauch: 30, knall: 60, ton: 0.34, nach: false },
    brenner: { rand: [0.95, 0.2, 0.035], mitte: [1.0, 0.42, 0.16], kern: [0.7, 0.8, 1.0], wirbel: 0.3, rauten: 0.9, abstand: 2.7, bauch: 0.05, deck: 0.45, hell: 0.95, schein: 0xff9a55, funken: 0, rauch: 0, knall: 0, ton: 0.6, nach: false } } };
// Rauschwuerfel 32 x 32 x 32, nahtlos (linear gefiltert und wiederholt)
function fl2Rauschen() { if (FLA2.rausch) return FLA2.rausch; const n = 32, r = rng(77), D = new Uint8Array(n * n * n); for (let i = 0; i < D.length; i++) D[i] = r() * 256; const t = new THREE.Data3DTexture(D, n, n, n); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return FLA2.rausch = t; }
// Weicher Fleck (Schein), Stern (Zuendblitz) und Rauchballen
function fl2Bild(art) { return FLA2.bilder[art] || (FLA2.bilder[art] = canvasTex(128, 128, (c, w) => { const m = w / 2, kreis = (r, S) => { const v = c.createRadialGradient(m, m, 0, m, m, r); S.forEach(([a, f]) => v.addColorStop(a, f)); c.fillStyle = v; c.fillRect(0, 0, w, w); }; c.clearRect(0, 0, w, w);
  if (art === "hof") kreis(m, [[0, "rgba(255,255,255,1)"], [0.18, "rgba(255,255,255,.62)"], [0.45, "rgba(255,255,255,.2)"], [0.75, "rgba(255,255,255,.05)"], [1, "rgba(255,255,255,0)"]]);
  else if (art === "stern") { kreis(m * 0.8, [[0, "rgba(255,255,255,1)"], [0.2, "rgba(255,255,255,.75)"], [0.5, "rgba(255,255,255,.22)"], [1, "rgba(255,255,255,0)"]]); c.globalCompositeOperation = "lighter"; for (let k = 0; k < 6; k++) { c.save(); c.translate(m, m); c.rotate(k * Math.PI / 3 + 0.25); const l = m * (k % 2 ? 0.7 : 0.98), v = c.createLinearGradient(0, 0, l, 0); v.addColorStop(0, "rgba(255,255,255,.4)"); v.addColorStop(0.4, "rgba(255,255,255,.12)"); v.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = v; c.beginPath(); c.moveTo(0, -2); c.lineTo(l, 0); c.lineTo(0, 2); c.fill(); c.restore(); } }
  else { const r = rng(9); for (let i = 0; i < 46; i++) { const a = r() * 7, d = Math.sqrt(r()) * m * 0.52, q = m * (0.16 + r() * 0.26), x = m + Math.cos(a) * d, y = m + Math.sin(a) * d, v = c.createRadialGradient(x, y, 0, x, y, q), s = 150 + r() * 105 | 0; v.addColorStop(0, `rgba(${s},${s},${s},.3)`); v.addColorStop(1, `rgba(${s},${s},${s},0)`); c.fillStyle = v; c.fillRect(0, 0, w, w); } } })); }
// Kasten x, y -1 .. 1, z 0 .. 1; die Groesse setzt der Shader (uM)
function fl2Kasten() { if (FLA2.kasten) return FLA2.kasten; const g = new THREE.BoxGeometry(2, 2, 1).translate(0, 0, 0.5); g.boundingBox = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3()); return FLA2.kasten = g; }   // leerer Kasten: die Flamme zaehlt nicht zu den Massen (Infotafel, Podest)
const FLA2_VS = `uniform vec3 uM; varying vec3 vP;
#include <common>
#include <logdepthbuf_pars_vertex>
void main() { vP = position * uM; gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0);
#include <logdepthbuf_vertex>
}`;
const FLA2_FS = `precision highp sampler3D;
uniform sampler3D uN; uniform vec3 uKam, uM, uF0, uF1, uF2; uniform vec4 uS; uniform vec2 uQ, uB; uniform float uT, uK, uR, uL, uW, uD, uH; varying vec3 vP;
#include <common>
#include <logdepthbuf_pars_fragment>
void main() {
#include <logdepthbuf_fragment>
  vec3 rd = normalize(vP - uKam), iv = 1.0 / rd, a = (vec3(-uM.xy, 0.0) - uKam) * iv, b = (uM - uKam) * iv, mi = min(a, b), ma = max(a, b);
  float t0 = max(max(mi.x, mi.y), max(mi.z, 0.0)), t1 = min(min(ma.x, ma.y), ma.z); if (t1 <= t0) discard;
  float h = (t1 - t0) / float(SCHRITTE), j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + fract(uT * 9.7)), A = 0.0;
  vec3 p = uKam + rd * (t0 + h * j), C = vec3(0.0);
  for (int i = 0; i < SCHRITTE; i++, p += rd * h) {
    float z = p.z / uL; if (z < 0.0 || z > 1.0) continue;
    vec2 q = (p.xy - uB * z * z) / uQ; float w = smoothstep(0.0, 0.7, z), rq = length(q); if (rq > uR * (2.1 + uS.w)) continue;
    // Wirbel: grosse Ballen ziehen den Strahl hin und her, kleine fransen den Rand aus
    vec3 s = vec3(q / uR * 0.075, p.z / uR * 0.034 - uT * 1.9);
    float n1 = texture(uN, s).r - 0.5, n2 = texture(uN, s.yxz + vec3(0.31, 0.57, 0.13)).r - 0.5, n3 = texture(uN, s * vec3(3.1, 3.1, 2.4) + vec3(0.71, 0.2, -uT * 0.8)).r - 0.5;
    vec2 e = q + uR * uS.x * (0.1 + 1.7 * w) * vec2(n1 + 0.6 * n3, n2 - 0.6 * n3);
    float R = uR * mix(0.86, 1.0 + uS.w, smoothstep(0.0, 0.34, z)) * pow(1.0 - z, 0.55), d = length(e) / max(R, 0.002);
    float g = smoothstep(1.0, 0.1, d); g *= clamp(1.0 + 2.6 * n3 * (0.25 + w), 0.0, 2.0);
    float kz = 1.0 - z / 0.62, ke = kz > 0.0 ? smoothstep(1.0, 0.05, length(mix(q, e, 0.6)) / (uR * 0.56 * sqrt(kz))) : 0.0;
    // Stossrauten: helle Doppelkegel in festem Abstand, nach hinten schwaecher
    float x = p.z / (uR * uS.z) + 0.12, c = fract(x), rt = smoothstep(0.0, 0.26, 0.6 * (1.0 - abs(2.0 * c - 1.0)) - rq / uR) * exp(-0.34 * x) * (1.0 - smoothstep(0.4, 0.8, z)) * uS.y;
    vec3 f = mix(uF0, uF1, smoothstep(0.12, 0.62, g * (1.15 - z))); f = mix(f, uF2, clamp(ke * 0.85 + rt * 1.2, 0.0, 1.0));
    f = mix(f, mix(vec3(0.8, 0.1, 0.01), vec3(1.0, 0.5, 0.12), g), uW);
    float o = (g * g * (1.0 - 0.55 * z) * 0.85 + ke * 1.5 + rt * 3.2) * h / uR * uK;
    C += (1.0 - A) * f * o * uH; A += (1.0 - A) * (1.0 - exp(-o * 0.75));
    if (A > 0.985) break;
  }
  if (A < 0.004) discard;
  gl_FragColor = vec4(1.0 - exp(-C * 1.55), A * uD);
#include <colorspace_fragment>
}`;
function fl2Stoff(A) { const v = a => new THREE.Vector3(...a); return new THREE.ShaderMaterial({ vertexShader: FLA2_VS, fragmentShader: FLA2_FS, defines: { SCHRITTE: matchMedia("(pointer: coarse)").matches ? 16 : 34 }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
  uniforms: { uN: { value: fl2Rauschen() }, uKam: { value: v([0, 0, 0]) }, uM: { value: v([1, 1, 1]) }, uF0: { value: v(A.rand) }, uF1: { value: v(A.mitte) }, uF2: { value: v(A.kern) }, uS: { value: new THREE.Vector4(A.wirbel, A.rauten, A.abstand, A.bauch) }, uQ: { value: new THREE.Vector2(1, 1) }, uB: { value: new THREE.Vector2() }, uT: { value: 0 }, uK: { value: 0 }, uR: { value: 0.1 }, uL: { value: 1 }, uW: { value: 0 }, uD: { value: A.deck }, uH: { value: A.hell } } }); }

// ---------- Teilchen in der Welt: Funken (Striche, prallen am Boden ab) und Rauch (Ballen, die aufgehen und steigen) ----------
function fl2Teile() { if (FLA2.teile) { if (!FLA2.teile.g.parent) scene.add(FLA2.teile.g); return FLA2.teile; }
  const g = new THREE.Group(), NF = 220, NR = 70, F = [], R = []; g.name = "Funken und Rauch"; scene.add(g);
  const netz = (n, felder, vs, fs, o) => { const G = new THREE.InstancedBufferGeometry(), A = {}; G.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); G.setIndex([0, 1, 2, 0, 2, 3]); for (const [k, w] of felder) { A[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * w), w).setUsage(THREE.DynamicDrawUsage); G.setAttribute(k, A[k]); } G.instanceCount = 0;
    const m = new THREE.Mesh(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...o, vertexShader: "#include <common>\n#include <logdepthbuf_pars_vertex>\n" + vs + "\n#include <logdepthbuf_vertex>\n}", fragmentShader: "#include <common>\n#include <logdepthbuf_pars_fragment>\n" + fs + "\n#include <colorspace_fragment>\n}" })); m.frustumCulled = false; m.visible = false; g.add(m); return { m, G, A }; };
  const nf = netz(NF, [["aO", 3], ["aV", 3], ["aC", 4]], "attribute vec3 aO, aV; attribute vec4 aC; varying vec4 vC; varying vec2 vU; void main() { vC = aC; vU = position.xy * 2.0; vec4 mv = viewMatrix * vec4(aO + aV * position.y, 1.0); vec2 d = (viewMatrix * vec4(aV, 0.0)).xy, n = normalize(vec2(-d.y, d.x) + 1e-5); mv.xy += n * position.x * max(0.012, -mv.z * 0.0022); gl_Position = projectionMatrix * mv;",
    "varying vec4 vC; varying vec2 vU; void main() {\n#include <logdepthbuf_fragment>\nfloat k = (1.0 - vU.x * vU.x) * (1.0 - vU.y * vU.y); gl_FragColor = vec4(vC.rgb * (0.4 + 1.6 * k), vC.a * k);", { blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const nr = netz(NR, [["aO", 4], ["aC", 4], ["aD", 1]], "attribute vec4 aO, aC; attribute float aD; varying vec4 vC; varying vec2 vU; void main() { vC = aC; vU = position.xy + 0.5; float c = cos(aD), s = sin(aD); vec4 mv = viewMatrix * vec4(aO.xyz, 1.0); mv.xy += mat2(c, s, -s, c) * position.xy * aO.w; gl_Position = projectionMatrix * mv;",
    "uniform sampler2D uP; varying vec4 vC; varying vec2 vU; void main() {\n#include <logdepthbuf_fragment>\nvec4 t = texture2D(uP, vU); gl_FragColor = vec4(vC.rgb * t.rgb, vC.a * t.a); if (gl_FragColor.a < 0.004) discard;", { uniforms: { uP: { value: fl2Bild("rauch") } } });
  nr.m.renderOrder = 2; nf.m.renderOrder = 4; let zt = 0;
  const schritt = () => { const t = FLA2.jetzt(), dt = Math.min(0.05, t - zt); if (dt <= 0) return; zt = t; if (!F.length && !R.length) { nf.m.visible = nr.m.visible = false; return; }
    for (let i = F.length - 1; i >= 0; i--) { const f = F[i]; if ((f.t += dt) > f.l) { F.splice(i, 1); continue; } f.v[1] -= 9.8 * dt; const b = 1 - 1.1 * dt; for (let k = 0; k < 3; k++) { f.v[k] *= b; f.p[k] += f.v[k] * dt; } if (f.p[1] < f.b + 0.01 && f.v[1] < 0) { f.p[1] = f.b + 0.01; f.v[1] *= -0.38; f.v[0] *= 0.72; f.v[2] *= 0.72; } }
    F.forEach((f, i) => { const u = f.t / f.l, h = 1 - u * u, s = 0.028; nf.A.aO.setXYZ(i, ...f.p); nf.A.aV.setXYZ(i, f.v[0] * s, f.v[1] * s + 0.004, f.v[2] * s); nf.A.aC.setXYZW(i, 1, lerp(f.f[0], 0.18, u), lerp(f.f[1], 0.02, Math.min(1, u * 1.6)), h); });
    for (let i = R.length - 1; i >= 0; i--) { const q = R[i]; if ((q.t += dt) > q.l) { R.splice(i, 1); continue; } const b = 1 - 2.2 * dt; for (let k = 0; k < 3; k++) { q.v[k] *= b; q.p[k] += q.v[k] * dt; } q.p[1] += (0.25 + 0.5 * q.t) * dt; }
    const hell = typeof sun === "undefined" ? 1 : 0.16 + 0.84 * clamp01(sun.intensity / 2); R.forEach((q, i) => { const u = q.t / q.l, s = q.ton * hell; nr.A.aO.setXYZW(i, ...q.p, lerp(q.g, q.g * 4.6, Math.sqrt(u))); nr.A.aC.setXYZW(i, s, s, s * 1.03, q.a * sst(0, 0.08, u) * (1 - u) * (1 - u)); nr.A.aD.setX(i, q.d + u * q.w); });
    for (const [N, L] of [[nf, F], [nr, R]]) { N.m.visible = L.length > 0; N.G.instanceCount = L.length; for (const k in N.A) N.A[k].needsUpdate = true; } };
  const um = g.updateMatrixWorld; g.updateMatrixWorld = function (x) { schritt(); um.call(this, x); };   // je Bild aus dem Renderer, ohne eigenen Haken in der Bildschleife
  return FLA2.teile = { g, funke: (p, v, f, l) => { if (F.length < NF) F.push({ p: [p.x, p.y, p.z], v, f, l, t: 0, b: FLA2.boden(p.x, p.z, p.y + 0.4) }); }, rauch: (p, v, gr, l, ton, a) => { if (R.length >= NR) R.shift(); R.push({ p: [p.x, p.y, p.z], v, g: gr, l, ton, a, t: 0, d: Math.random() * 7, w: (Math.random() - 0.5) * 1.6 }); } }; }

// ---------- Die Flamme ----------
function flamme2(par, { art = "nitro", r = 0.17, l = 2.4, pos = [0, 0, 0], q = [1, 1], duesen = [], kraft = s => s.visible ? Math.min(1, s.scale.z) : 0 } = {}) {
  const A = FLA2.ARTEN[art], steuer = new THREE.Group(), bild = new THREE.Group(), nie = o => { for (const k of ["castShadow", "receiveShadow"]) Object.defineProperty(o, k, { get: () => false, set() {}, configurable: true }); return o; };   // Feuer wirft nie Schatten (Werkstatt und Podest schalten ihn sonst fuer alle Netze ein)
  steuer.name = "Flamme Steuerung"; steuer.visible = false; steuer.scale.z = 0.001; bild.name = "Flamme"; bild.position.set(...pos); par.add(bild, steuer);   // erst das Bild, dann die Steuerung: so rechnet schritt mit der Lage von diesem Bild (bei 200 km/h sonst ein bis zwei Meter hinterher)
  const punkt = (karte, o = {}) => new THREE.Sprite(new THREE.SpriteMaterial({ map: fl2Bild(karte), color: A.schein, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, ...o }));
  const M4 = new THREE.Matrix4(), V = new THREE.Vector3(), W = new THREE.Vector3(), ex = new THREE.Vector3(), ey = new THREE.Vector3(), ez = new THREE.Vector3();
  const S = [[0, 0, 0, 1], ...duesen].map(([x, y, z, m]) => { const o = nie(new THREE.Mesh(fl2Kasten(), fl2Stoff(A))), U = o.material.uniforms, hof = punkt("hof"); o.position.set(x, y, z); o.frustumCulled = false; o.renderOrder = 3; hof.position.set(x, y, z + r * m * 0.5); hof.renderOrder = 3; bild.add(o, hof); U.uQ.value.set(...q);
    o.onBeforeRender = (a, b, cam) => { const K = U.uKam.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(M4.copy(o.matrixWorld).invert()), m = U.uM.value; o.material.side = Math.abs(K.x) < m.x + 0.02 && Math.abs(K.y) < m.y + 0.02 && K.z > -0.02 && K.z < m.z + 0.02 ? THREE.BackSide : THREE.FrontSide; };   // Kamera im Feuer: Rueckseiten zeichnen
    return { o, U, hof, m, R: r * m, L: l * m, ph: x * 7 + y * 3 }; });
  const blitz = punkt("stern", { color: 0xffffff }); blitz.position.z = r * 0.6; blitz.renderOrder = 5; bild.add(blitz);
  // Lichtschein am Boden: liegt in der Welt, nicht am Fahrzeug (im Sprung bleibt er unten und wird schwaecher)
  const boden = nie(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: fl2Bild("hof"), color: A.schein, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))); boden.geometry.boundingBox = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3()); boden.frustumCulled = false; boden.updateMatrixWorld = () => {}; bild.add(boden);
  const Z = { t: 0, k: 0, v: 0, an: false, blitz: 0, warm: 0, p: new THREE.Vector3(), d: new THREE.Vector3(), tempo: new THREE.Vector3(), bx: 0, by: 0, fu: 0, ra: 0, nach: [], neu: 4 };
  const zuf = (a, b) => a + Math.random() * (b - a), wurf = (n, wucht) => { const T = fl2Teile(); for (let i = 0; i < n; i++) { const s = S[i % S.length], v = zuf(5, 15) * wucht, a = Math.random() * 6.283, e = zuf(0.4, 3.2); V.set(Math.cos(a) * s.R * 0.6, Math.sin(a) * s.R * 0.6, zuf(0, 0.25)).applyMatrix4(s.o.matrixWorld); T.funke(V, [0, 1, 2].map(k => Z.tempo.getComponent(k) * 0.55 + ez.getComponent(k) * v + ex.getComponent(k) * Math.cos(a) * e + ey.getComponent(k) * (Math.sin(a) * e + 0.8)), art === "nitro" ? [0.85, 0.9] : [0.72, 0.3], zuf(0.25, 0.85)); } };
  const qualm = (n, st) => { const T = fl2Teile(); for (let i = 0; i < n; i++) { const s = S[i % S.length], z = s.L * zuf(0.3, 0.85) * Math.max(0.35, Z.k); V.set(zuf(-1, 1) * s.R, zuf(-0.6, 1) * s.R, z).applyMatrix4(s.o.matrixWorld); T.rauch(V, [0, 1, 2].map(k => Z.tempo.getComponent(k) * 0.3 + ez.getComponent(k) * zuf(2, 5)), s.R * zuf(1.3, 2.2), zuf(0.7, 1.5), A.ton * zuf(0.85, 1.1), st); } };
  const schritt = () => { const t = FLA2.jetzt(), dt = Math.min(0.05, t - Z.t); if (dt <= 0) return; const erst = !Z.t; Z.t = t; const soll = clamp01(kraft(steuer)), M = bild.matrixWorld; if (Z.neu > 0) Z.neu--;   // die ersten Bilder unsichtbar klein mitzeichnen: so ist der Shader beim ersten Schub schon fertig
    if (!Z.an && soll < 0.02 && Z.k < 0.004 && Z.blitz < 0.01 && !Z.nach.length) { Z.k = Z.v = 0; bild.visible = Z.neu > 0; if (bild.visible) for (const s of S) { s.U.uK.value = 0; s.U.uM.value.setScalar(0.001); s.hof.material.opacity = 0; } blitz.material.opacity = boden.material.opacity = 0; Z.p.setFromMatrixPosition(M); Z.tempo.set(0, 0, 0); return; }
    // Lage, Tempo und Drehung aus der letzten Lage: der Strahl biegt sich in der Kurve
    M.extractBasis(ex, ey, ez); ex.normalize(); ey.normalize(); ez.normalize(); V.setFromMatrixPosition(M); if (erst || V.distanceTo(Z.p) > 6) { Z.tempo.set(0, 0, 0); Z.d.copy(ez); } else { Z.tempo.lerp(W.copy(V).sub(Z.p).divideScalar(dt), Math.min(1, dt * 12)); W.copy(ez).sub(Z.d).divideScalar(dt); const f = Math.min(1, dt * 7); Z.bx += (Math.max(-0.4, Math.min(0.4, -W.dot(ex) * 0.16)) - Z.bx) * f; Z.by += (Math.max(-0.3, Math.min(0.3, -W.dot(ey) * 0.16)) - Z.by) * f; } Z.p.copy(V); Z.d.copy(ez);
    // Zuenden mit Ueberschwingen, Abstellen mit Nachknallen
    if (soll > 0.5 && !Z.an) { Z.an = true; Z.blitz = 1; Z.warm = 0; Z.nach.length = 0; wurf(A.knall, 1); if (A.rauch) qualm(art === "schub" ? 12 : 5, art === "schub" ? 0.6 : 0.3); } else if (soll < 0.12 && Z.an) { Z.an = false; if (A.nach) Z.nach = [t + zuf(0.12, 0.2), t + zuf(0.3, 0.42), ...(Math.random() < 0.6 ? [t + zuf(0.55, 0.75)] : [])]; }
    if (Z.nach.length && t >= Z.nach[0]) { Z.nach.shift(); Z.v += 7.5; Z.warm = 1; Z.blitz = 0.5; wurf(7, 0.55); }
    Z.v += ((soll - Z.k) * (soll > Z.k ? 190 : 80) - Z.v * (soll > Z.k ? 15 : 17)) * dt; Z.k = Math.max(0, Z.k + Z.v * dt); Z.blitz *= Math.exp(-dt * 13); Z.warm += ((Z.an ? 0 : A.nach ? 1 : 0) - Z.warm) * Math.min(1, dt * (Z.an ? 14 : 5));
    const eil = Math.min(1, Z.tempo.length() / 50), fl = 1 + 0.05 * Math.sin(t * 41) + 0.045 * Math.sin(t * 67 + 1.3) + 0.035 * Math.sin(t * 103 + 2.1), k1 = Math.min(1, Z.k * 1.5); bild.visible = Z.k > 0.008 || Z.blitz > 0.02;
    for (const s of S) { const U = s.U, L = s.L * (0.16 + 0.84 * Z.k) * (1 + 0.18 * eil) * (fl + 0.05 * Math.sin(t * 53 + s.ph)), R = s.R * (0.74 + 0.26 * Math.min(1.15, Z.k)), bx = Z.bx * L, by = Z.by * L; U.uT.value = t % 400 + s.ph; U.uK.value = k1 * fl; U.uR.value = R; U.uL.value = L; U.uW.value = Z.warm; U.uB.value.set(bx, by); const w = R * (1.55 + 0.75 * A.wirbel + A.bauch); U.uM.value.set(w * q[0] + Math.abs(bx), w * q[1] + Math.abs(by), L);
      const g = s.R * (7 + 5 * Z.blitz) * (0.6 + 0.4 * Z.k) * fl; s.hof.scale.set(g * q[0], g * Math.max(0.7, q[1]), 1); s.hof.material.opacity = Math.min(1, 0.5 * k1 + 0.5 * Z.blitz); s.hof.material.color.setHex(A.schein).lerp(FLA2.glutfarbe, Z.warm); }
    { const g = r * (6.5 + 3 * (1 - Z.blitz)); blitz.scale.set(g, g, 1); blitz.material.opacity = Math.min(1, Z.blitz * 1.1); blitz.material.rotation = Z.bx + (Z.an ? 0 : 0.6); blitz.visible = Z.blitz > 0.02; }
    { const L = l * (0.3 + 0.7 * Z.k), y0 = FLA2.boden(V.x, V.z, V.y + 0.3), h = Math.max(0, V.y - y0), f = Math.exp(-h * 0.9), w = Math.hypot(ez.x, ez.z) || 1; W.set(ez.x / w, 0, ez.z / w); const b = 1.5 + r * 9 + h * 1.2; boden.matrixWorld.set(W.z * b, 0, W.x * L * 2.1, V.x + W.x * L * 0.42, 0, 1, 0, y0 + 0.03, -W.x * b, 0, W.z * L * 2.1, V.z + W.z * L * 0.42, 0, 0, 0, 1); boden.material.opacity = Math.min(0.9, (0.62 * k1 + 0.6 * Z.blitz) * f * fl * 1.5); boden.material.color.copy(S[0].hof.material.color); boden.visible = boden.material.opacity > 0.01; }
    if (Z.an) { Z.fu += A.funken * dt * soll; while (Z.fu >= 1) { Z.fu--; wurf(1, 0.8); } Z.ra += A.rauch * dt * soll; while (Z.ra >= 1) { Z.ra--; qualm(1, art === "schub" ? 0.42 : 0.16); } } };
  steuer.bild = bild;   // nahfern.js nimmt beides aus Kopien geparkter Fahrzeuge heraus
  const um = steuer.updateMatrixWorld; steuer.updateMatrixWorld = function (x) { um.call(this, x); schritt(); };   // laeuft mit jedem Bild mit, solange das Fahrzeug in der Szene ist
  return steuer; }
FLA2.glutfarbe = new THREE.Color(0xff6a18);
