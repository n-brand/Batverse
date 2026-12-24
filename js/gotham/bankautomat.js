// Batverse – Bankautomat als eigenes Modell (Nicolas 2026-11-16, PLAN-BANKAUTOMAT.md Schritt A4; Vorbild: Schraegbild von Nicolas, "noch zu blockig").
// Freistehend, vorne = -z, Boden y 0, ca. 0,92 x 0,8 x 2,35 m. Aufbau wie im Vorbild:
// - zwei blaue Seitenwangen (abgerundet, weisse Zierkante vorne), blaues Dach, darueber ein Schildkasten (grau, blaue Leuchtfront ATM, ragt seitlich etwas ueber)
// - oben eine Nische: graue Bildschirmplatte, ca. 20 Grad nach hinten geneigt, mit Bildschirm in dunklem Rahmen, je vier Seitentasten, links Karten- und Belegschlitz
// - schraeges dunkles Pult mit Tastenfeld (12 helle Tasten) und drei Farbtasten (rot, gelb, gruen)
// - unten Front mit weisser Rahmenkante und eingelassener Klappe, Ausgabeschacht
// Genutzt in der Werkstatt (aktuelles Umbauprojekt); im Spiel stehen noch die einfachen Saeulen aus gotham-orte.js.
"use strict";
// Bildschirm des Automaten = aktuelle Seite des Bankfensters (index.html #bank, style.css .atm*; Nicolas 2026-11-16 "genau diese Screens"): gleiche Koordinaten
// wie das HTML (640 x 504, Kopfzeile 62). Seite aus ATM (konto.js): start, betrag, ok; nach dem Schliessen haelt konto.js die letzte Seite ATM_HOLD ms.
const ATM_SCREENS = [], ATM_FONT = '"Segoe UI", Arial, sans-serif';
function atmScreenDraw(c, w, h) {
  const K = typeof KONTO !== "undefined" ? KONTO : null, A = typeof ATM !== "undefined" ? ATM : { page: "start" }, F = typeof atmFmt === "function" ? atmFmt : n => n + " $";
  c.save(); c.scale(w / 640, h / 504);
  const font = (wt, px) => c.font = wt + " " + px + "px " + ATM_FONT;
  const txt = (t, x, y, wt, px, col, al) => { font(wt, px); c.fillStyle = col || "#fff"; c.textAlign = al || "center"; c.fillText(t, x, y); };
  const rr = (x, y, bw, bh, r, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + bw, y, x + bw, y + bh, r); c.arcTo(x + bw, y + bh, x, y + bh, r); c.arcTo(x, y + bh, x, y, r); c.arcTo(x, y, x + bw, y, r); c.closePath(); c.fill(); };
  const btn = (x, y, bw, bh, col, t, px, off) => { c.globalAlpha = off ? 0.45 : 1; rr(x, y, bw, bh, 7, col); txt(t, x + bw / 2, y + bh / 2 + px * 0.36, "800", px); c.globalAlpha = 1; };
  c.textBaseline = "alphabetic";
  c.fillStyle = "#0b55d0"; c.fillRect(0, 0, 640, 504); c.fillStyle = "#093c99"; c.fillRect(0, 0, 640, 62);
  txt("ATM", 18, 41, "bold", 30, "#fff", "left");
  const rest = K && typeof kontoLimitRest === "function" ? kontoLimitRest() : 1, lim = typeof atmLimTxt === "function" ? atmLimTxt() : "0 $ / 10 000 $";
  for (const [l, v, col, x] of [["Einzahl-Limit (Woche)", lim, rest <= 0 ? "#ff4d4d" : "#fff", 150], ["Kontostand", F(K ? K.stand : 0), "#35d6ff", 380], ["Bargeld", F(K ? K.bar : 0), "#39f06a", 520]]) {
    txt(l, x, 23, "600", 13, "#fff", "left"); txt(v, x, 49, "bold", 21, col, "left"); }
  const Y = 62;
  if (A.page === "betrag") {
    const ok = typeof atmOk === "function" ? atmOk() : true, dep = A.mode === "ein";
    txt(dep ? "Betrag zum Einzahlen wählen" : "Betrag zum Abheben wählen", 320, Y + 93, "bold", 22);
    const fine = [["-100", 90], ["-10", 146], ["-1", 202], ["+1", 388], ["+10", 444], ["+100", 500]];
    for (const [t, x] of fine) { rr(x, Y + 120, 50, 36, 7, "#17c8f2"); txt(t, x + 25, Y + 145, "bold", 19); }
    rr(264, Y + 120, 112, 36, 18, "#0a3a96"); txt(F(A.amt), 320, Y + 145, "800", 20, ok ? "#fff" : "#ff8a7a");
    const q = [[20, 0, 0], [500, 1, 0], [50, 0, 1], [1000, 1, 1], [100, 0, 2], [5000, 1, 2]];
    for (const [v, col, row] of q) { const x = 80 + col * 248, y = Y + 186 + row * 56; rr(x, y, 232, 44, 7, "#17c8f2");
      if (v === A.amt) { c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.roundRect ? c.roundRect(x + 1.5, y + 1.5, 229, 41, 6) : c.rect(x + 1.5, y + 1.5, 229, 41); c.stroke(); }
      txt(F(v), x + 116, y + 29, "bold", 19); }
    btn(80, Y + 366, 232, 46, "#ff6533", "ABBRECHEN", 18); btn(328, Y + 366, 232, 46, "#1ee865", (dep ? "EINZAHLEN " : "ABHEBEN ") + F(A.amt), 18, !ok);
    const e = typeof atmErr === "function" ? atmErr() : ""; if (e) txt(e, 320, Y + 431, "600", 12, "#ffd0c8");
  } else if (A.page === "ok") {
    txt("Erfolgreich!", 320, Y + 103, "bold", 22); txt(A.msg || "", 320, Y + 128, "600", 14);
    c.fillStyle = "#0a3a96"; c.beginPath(); c.arc(320, Y + 190, 30, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#fff"; c.lineWidth = 5; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); c.moveTo(307, Y + 190); c.lineTo(316, Y + 199); c.lineTo(334, Y + 180); c.stroke();
    btn(96, Y + 300, 216, 46, "#17c8f2", "ZURÜCK ZUM MENÜ", 18); btn(328, Y + 300, 216, 46, "#1ee865", "FERTIG", 18);
  } else {
    font("bold", 24); const a1 = "Hallo, ", wa = c.measureText(a1).width; font("400", 24); const wb = c.measureText("Bruce").width, x0 = 320 - (wa + wb) / 2;
    txt(a1, x0, Y + 126, "bold", 24, "#fff", "left"); txt("Bruce", x0 + wa, Y + 126, "400", 24, "#fff", "left");
    txt("Was möchtest du tun?", 320, Y + 155, "600", 15);
    btn(192, Y + 180, 256, 50, "#b4bde8", "EINZAHLEN", 18, K && (K.bar <= 0 || rest <= 0)); txt("ODER", 320, Y + 258, "bold", 13); btn(192, Y + 275, 256, 50, "#1ee865", "ABHEBEN", 18, K && K.stand <= 0);
  }
  c.restore();
}
function atmScreenTex() { if (ATM_SCREENS[0]) return ATM_SCREENS[0]; const t = canvasTex(640, 504, (c, w, h) => atmScreenDraw(c, w, h)); t.anisotropy = 8; ATM_SCREENS.push(t); return t; }   // ein Bildschirm fuer alle Automaten (zeigen dasselbe; vorher je Automat 1,3 MB und eigenes Neuzeichnen)
function atmScreensUpdate() { for (const t of ATM_SCREENS) { const cv = t.image, cx = cv.getContext("2d"); cx.clearRect(0, 0, cv.width, cv.height); atmScreenDraw(cx, cv.width, cv.height); t.needsUpdate = true; } }
// o (optional, Jeton-Automat in jetons.js, Nicolas 2026-11-17: "Design lieber mehr Richtung Bankautomat, groesserer Bildschirm"): Farben { body, trim, panel, panelH, front },
// Schild { text, c0, c1, ink }, screen() = eigene Bildschirm-Textur (dann grosser Bildschirm ohne Seitentasten), extra(g, D) fuer Zusatzteile
// ---- Bankautomat aufbrechen (Nicolas 2026-11-18, N18: "beim Beschuss mit einer Waffe ca. 20 s ununterbrochen Geldscheine aus dem Schlitz (Animation), dazu eine zerstoerte 3D-Variante") ----
// Jeder Bankautomat (nicht der Jeton-Automat) steht in ATM_BRK.list. Treffer aus schusswaffen.js (atmShot) zaehlen Schaden; ab ATM_BRK.hp ist er zerstoert:
// Bildschirm gesprungen und dunkel, Schild aus, Geldklappe aufgerissen, Einschussloecher, Funken. Dann 20 s lang Geldscheine aus der Geldausgabe (flattern, bleiben liegen);
// darueberlaufen sammelt sie ein (je ATM_BRK.wert Bargeld). Nach ATM_BRK.heil s ist er wieder heil (Scheine am Boden verschwinden nach 2 min). Nicht gespeichert.
const ATM_BRK = { list: [], hp: 150, dauer: 20, rate: 12, wert: 50, heil: 180, notes: [], im: null, max: 700, sum: 0, sumT: 0 };
function atmRegister(g, screen, sign, cash, flap) { const A = { g, screen, sign, cash, flap, dmg: 0, broken: false, t: 0, emit: 0, box: null, holes: [] }; g.userData.atmBrk = A; ATM_BRK.list.push(A); g.traverse(o => { if (o.isMesh) o.userData.keep = true; }); return A; }
function atmBox(A) { if (!A.box) { A.g.updateMatrixWorld(true); A.box = new THREE.Box3().setFromObject(A.g).expandByScalar(0.4); } return A.box; }
let ATM_CRACK = null;
function atmCrackTex() { if (ATM_CRACK) return ATM_CRACK; ATM_CRACK = canvasTex(320, 252, (c, w, h) => { c.fillStyle = "#05070b"; c.fillRect(0, 0, w, h); c.fillStyle = "rgba(40,90,200,.35)"; c.fillRect(w * 0.55, h * 0.1, w * 0.4, h * 0.35);
  c.strokeStyle = "rgba(220,230,255,.75)"; c.lineWidth = 1.4; const cx = w * 0.42, cy = h * 0.46; let r = 7; for (let k = 0; k < 14; k++) { r = (r * 9301 + 49297) % 233280; const a = k / 14 * Math.PI * 2 + r / 233280, L = 60 + (r % 120);
    c.beginPath(); c.moveTo(cx, cy); let x = cx, y = cy; for (let s = 0; s < 4; s++) { x += Math.cos(a + (s % 2 ? 0.3 : -0.25)) * L / 4; y += Math.sin(a + (s % 2 ? 0.3 : -0.25)) * L / 4; c.lineTo(x, y); } c.stroke(); }
  for (const rr of [14, 30, 52]) { c.beginPath(); c.arc(cx, cy, rr, 0, Math.PI * 2); c.stroke(); } c.fillStyle = "#000"; c.beginPath(); c.arc(cx, cy, 6, 0, Math.PI * 2); c.fill(); }); return ATM_CRACK; }
function atmShot(p, dmg) { for (const A of ATM_BRK.list) { if (A.broken || !atmBox(A).containsPoint(p)) continue; A.dmg += dmg || 10;
    if (A.holes.length < 12) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.012 + Math.random() * 0.008, 10), new THREE.MeshBasicMaterial({ color: 0x0a0a0a })); const l = A.g.worldToLocal(p.clone()), hx = THREE.MathUtils.clamp(l.x, -0.4, 0.4), hy = THREE.MathUtils.clamp(l.y, 0.1, 1.95), innen = Math.abs(hx) < 0.36 && hy > 1.12; m.position.set(hx, hy, innen ? -0.2 + (hy - 1.1) * 0.376 : hy < 0.96 ? -0.402 : -0.432); m.rotation.set(innen ? 0.36 : 0, Math.PI, 0, "YXZ"); A.g.add(m); A.holes.push(m); }   // Einschussloch an der Front
    if (A.dmg >= ATM_BRK.hp) atmBreak(A); return true; } return false; }
function atmBreak(A, how) { A.broken = true; if (A.charge) { A.charge.parent && A.charge.parent.remove(A.charge); A.charge = null; } A.fuse = 0; A.t = 0; A.emit = 0; A.screen.userData.mat0 = A.screen.material; A.screen.material = new THREE.MeshBasicMaterial({ map: atmCrackTex() });
  if (A.sign) { A.sign.userData.mat0 = A.sign.material; A.sign.material = A.sign.material.clone(); A.sign.material.emissiveIntensity = 0.04; A.sign.material.color.setHex(0x555a66); }
  if (A.flap) { A.flap.userData.r0 = A.flap.rotation.x; A.flap.rotation.x = -1.1; A.flap.position.z -= 0.03; A.flap.rotation.z = 0.12; }   // Klappe der Geldausgabe aufgerissen
  const wie = how === "spreng" ? "gesprengt" : how === "brech" ? "aufgehebelt" : "aufgebrochen", fa = how === "spreng" ? 3 : 2;
  if (typeof toast === "function") toast("Bankautomat " + wie + " – Geld fliegt heraus!"); if (typeof akteEintrag === "function") akteEintrag("Bankautomat " + wie + " (Sachbeschädigung, Diebstahl)", "Fahndung +" + fa, fa); }
function atmRepair(A) { A.broken = false; A.dmg = 0; A.screen.material = A.screen.userData.mat0; if (A.sign) A.sign.material = A.sign.userData.mat0;
  if (A.flap) { A.flap.rotation.x = A.flap.userData.r0; A.flap.rotation.z = 0; A.flap.position.z += 0.03; } for (const m of A.holes) A.g.remove(m); A.holes = []; }
function atmBrokenNear(x, z, r = 3) { const v = new THREE.Vector3(); return ATM_BRK.list.some(A => { if (!A.broken) return false; A.g.getWorldPosition(v); return Math.hypot(v.x - x, v.z - z) < r; }); }
function atmNoteMesh() { if (ATM_BRK.im) return ATM_BRK.im; const tex = canvasTex(96, 42, (c, w, h) => { c.fillStyle = "#cfe3c4"; c.fillRect(0, 0, w, h); c.strokeStyle = "#3f6b3a"; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, h - 4);
    c.fillStyle = "#3f6b3a"; c.beginPath(); c.ellipse(w / 2, h / 2, 11, 14, 0, 0, Math.PI * 2); c.fill(); c.font = "bold 14px Arial"; c.textAlign = "center"; c.fillText("50", 15, 17); c.fillText("50", w - 15, h - 8); });
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.156, 0.066), new THREE.MeshStandardMaterial({ map: typeof geldScheinTex === "function" ? geldScheinTex(50) : tex, side: THREE.DoubleSide, roughness: 0.9 }), ATM_BRK.max); im.count = 0; im.frustumCulled = false; im.userData.dynamic = true; scene.add(im); ATM_BRK.im = im; return im; }
const ATM_Q = new THREE.Quaternion(), ATM_E = new THREE.Euler(), ATM_M = new THREE.Matrix4(), ATM_S = new THREE.Vector3(1, 1, 1);
function atmBreakStep(dt) { const N = ATM_BRK.notes; atmFuseStep(dt);
  for (const A of ATM_BRK.list) { if (!A.broken) continue; A.t += dt;
    if (A.t < ATM_BRK.dauer) { A.emit += dt * ATM_BRK.rate; A.g.updateMatrixWorld(true); const o = A.cash.getWorldPosition(new THREE.Vector3()), q = A.g.getWorldQuaternion(new THREE.Quaternion()), fw = new THREE.Vector3(0, 0, -1).applyQuaternion(q), sd = new THREE.Vector3(1, 0, 0).applyQuaternion(q), y0 = A.g.getWorldPosition(new THREE.Vector3()).y;
      while (A.emit >= 1) { A.emit--; if (N.length >= ATM_BRK.max) N.shift(); const sp = 1.6 + Math.random() * 2.2, s = (Math.random() - 0.5) * 1.6;
        N.push({ p: o.clone(), v: fw.clone().multiplyScalar(sp).addScaledVector(sd, s).add(new THREE.Vector3(0, 1 + Math.random() * 1.6, 0)), r: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6), w: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 14), y0, rest: false, age: 0 }); }
      if (Math.random() < dt * 4 && typeof gunFx === "function") gunFx("spark", A.screen.getWorldPosition(new THREE.Vector3())); }
    if (A.t > ATM_BRK.heil) atmRepair(A); }
  if (!N.length) { if (ATM_BRK.im) ATM_BRK.im.count = 0; return; }
  const P = typeof player !== "undefined" && typeof walking !== "undefined" && walking ? player.pos : null; let got = 0;
  for (let i = N.length - 1; i >= 0; i--) { const n = N[i]; n.age += dt;
    if (!n.rest) { n.v.y -= 9.8 * dt; n.v.multiplyScalar(Math.max(0, 1 - 2.2 * dt)); if (n.v.y < -1.6) n.v.y = -1.6; n.p.addScaledVector(n.v, dt); n.r.addScaledVector(n.w, dt);   // flattert, faellt langsam
      if (n.p.y <= n.y0 + 0.01) { n.p.y = n.y0 + 0.004 + (i % 7) * 0.0012; n.rest = true; n.r.set(-Math.PI / 2, n.r.y, 0); } }
    if (P && n.age > 0.6 && Math.abs(n.p.x - P.x) < 1.2 && Math.abs(n.p.z - P.z) < 1.2 && n.p.y < P.y + 2) { N.splice(i, 1); got++; continue; }
    if (n.rest && n.age > 120) N.splice(i, 1); }
  if (got && typeof kontoBar === "function") { ATM_BRK.sum += got * ATM_BRK.wert; ATM_BRK.sumT = 0.6; kontoBar(got * ATM_BRK.wert); }
  if (ATM_BRK.sum && (ATM_BRK.sumT -= dt) <= 0) { if (typeof toast === "function") toast("Geldscheine aufgesammelt: +" + kontoFmt(ATM_BRK.sum) + " Bargeld"); ATM_BRK.sum = 0; }
  const im = atmNoteMesh(); for (let i = 0; i < N.length; i++) { const n = N[i]; ATM_E.set(n.r.x, n.r.y, n.r.z); ATM_Q.setFromEuler(ATM_E); ATM_M.compose(n.p, ATM_Q, ATM_S); im.setMatrixAt(i, ATM_M); } im.count = N.length; im.instanceMatrix.needsUpdate = true; }
// Modell (neu 2026-12-24, Nicolas "3D-Ueberarbeitung der Automaten"; Aufbau wie von Nicolas am 16. und 18.11. abgenommen): geschwungene Seitenwangen in Lack mit weisser Kante und
// Lichtlinie, Schildkasten mit Leuchtflaechen vorne und seitlich, geneigte Edelstahlplatte mit Bildschirm hinter Glas, Seitentasten, gruene Kartennase, Geldausgabe mit Klappe,
// Tastenfeld mit Ziffern, Tresorfront mit Schloss. Jede Sorte wird einmal gebaut (ATM_BAU), weitere Automaten teilen Netze und Materialien (ca. 17 statt 49 Netze je Automat).
const ATM_BAU = new Map(), ATM_FRONT = [[0.392, 0.03], [0.4, 0.12], [0.4, 0.8], [0.406, 0.9], [0.434, 0.995], [0.426, 1.06], [0.37, 1.135], [0.318, 1.25], [0.29, 1.45], [0.29, 1.7], [0.318, 1.88], [0.356, 1.98], [0.366, 2.05]];
function atmVorlage(o) {
  const F = o.farben || {}, sorte = o.name || "Bankautomat", big = !!o.screen, g = new THREE.Group(), K = mbSammler(), W = 0.92, T = 0.08, IW = W - 2 * T, H = 2.05, mk = (n, bau) => gbMat("atm-" + sorte + "-" + n, bau);
  const lack = mk("lack", () => gbLack(F.body ?? 0x1c4fae, { metalness: 0.3, roughness: 0.35 })), kante = F.trim ? gbM.gold() : mk("kante", () => gbLack(0xf4f7fa, { metalness: 0, roughness: 0.3 }, 0.5)), platte = F.panel ? mk("platte", () => gbStd(F.panel, { metalness: 0.6, roughness: 0.4 }, 0.9)) : gbM.stahl(), front = mk("front", () => gbStd(F.front ?? 0x99a0a8, { metalness: 0.5, roughness: 0.42 }, 0.7)), tuer = F.panelH ? mk("tuer", () => gbStd(F.panelH, { metalness: 0.5, roughness: 0.4 }, 0.8)) : gbM.stahl(), schw = gbM.schwarz();
  const linie = mk("linie", () => new THREE.MeshBasicMaterial({ color: F.trim ? 0xffc860 : 0x4db0ff })), leucht = gbMat("atm-weiss", () => new THREE.MeshBasicMaterial({ color: 0xf4f9ff })), blau = mk("glut", () => new THREE.MeshBasicMaterial({ color: F.trim ? 0xffb63a : 0x39a7ff }));
  // Seitenwangen: Umriss (vorne, hoch), aussen gerundet; davor die helle Kante, innen eine Lichtlinie
  const vorn = new THREE.CatmullRomCurve3(ATM_FRONT.map(([f, y]) => new THREE.Vector3(f, y, 0)), false, "centripetal").getPoints(44).map(p => [p.x, p.y]), um = [...vorn, [0.33, H + 0.004], [-0.34, H + 0.004], [-0.385, H - 0.03], [-0.392, H - 0.09], [-0.392, 0.03]];
  const streifen = (() => { const inn = vorn.map(([f, y], i) => { const a = vorn[Math.max(0, i - 1)], b = vorn[Math.min(vorn.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [f - (b[1] - a[1]) / l * 0.016, y + (b[0] - a[0]) / l * 0.016]; }), aus = vorn.map(([f, y], i) => { const a = vorn[Math.max(0, i - 1)], b = vorn[Math.min(vorn.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [f + (b[1] - a[1]) / l * 0.005, y - (b[0] - a[0]) / l * 0.005]; }); return [...aus, ...inn.reverse()]; })();
  for (const s of [-1, 1]) { const x = s * (W / 2 - T / 2); K.put(lack, gbGlatt(mbPrisma(um, x - T / 2, x + T / 2, 0.012))); K.put(kante, gbGlatt(mbPrisma(streifen, x - 0.024, x + 0.024, 0.003))); K.put(linie, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vorn.filter(([, y]) => y > 1.1 && y < 1.99).map(([f, y]) => new THREE.Vector3(s * (IW / 2 - 0.001), y, -(f - 0.035)))), 40, 0.004, 6)); }
  // Kern: Rueckwand mit Lueftung und Wartungstuer, Dach, Sockel mit Trittblech
  K.put(lack, gbRund(IW + 0.02, H - 0.06, 0.05, 0.012), 0, H / 2 + 0.01, 0.365); K.put(schw, gbRund(IW + 0.02, 0.06, 0.72, 0.012), 0, H - 0.028, 0.02); K.put(schw, gbRund(W - 0.03, 0.04, 0.76, 0.01), 0, 0.02, 0); K.put(tuer, gbRund(0.56, 0.95, 0.012, 0.012), 0, 0.72, 0.392); for (const y of [1.45, 1.62]) for (let k = 0; k < 6; k++) K.put(schw, gbRund(0.46, 0.012, 0.012, 0.004, 1), 0, y + k * 0.022, 0.39); K.put(gbM.chrom(), gbDreh([[0.018, 0], [0.018, 0.006], [0.012, 0.01], [0, 0.01]], "z", 20).rotateY(Math.PI), 0.22, 0.75, 0.398);
  // Schildkasten
  const S = o.schild || {};
  K.put(F.trim ? lack : mk("kasten", () => gbLack(0xe6ebf1, { metalness: 0.1, roughness: 0.32 }, 0.6)), gbRund(0.98, 0.275, 0.6, 0.05, 3), 0, H + 0.14, 0.02); K.put(gbM.chrom(), gbRahmen(0.935, 0.232, 0.89, 0.19, 0.016, 0.022, 0.004), 0, H + 0.14, -0.283); for (const s of [-1, 1]) K.put(gbM.chrom(), ((S.text || "").length > 4 ? gbRahmen(0.44, 0.118, 0.41, 0.088, 0.012, 0.018, 0.003) : gbRahmen(0.44, 0.19, 0.41, 0.16, 0.012, 0.018, 0.003)).rotateY(Math.PI / 2), s * 0.491, H + 0.14, 0.02);
  const st = canvasTex(1024, 220, (c, w, h) => { const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, S.c0 || "#4aa6ff"); v.addColorStop(1, S.c1 || "#1258c8"); c.fillStyle = v; c.fillRect(0, 0, w, h); c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(0, 0, w, h * 0.42); const t = S.text || "ATM", ink = S.ink || "#ffffff"; c.fillStyle = ink; c.font = "900 " + (t.length > 4 ? 150 : 176) + "px 'Arial Black', Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 10; c.shadowOffsetY = 5; c.fillText(t, w / 2, h / 2 + 8);
    c.shadowColor = "transparent"; if (!S.text) for (const x of [150, w - 150]) { c.lineWidth = 9; c.strokeStyle = ink; c.strokeRect(x - 62, h / 2 - 34, 124, 68); c.beginPath(); c.arc(x, h / 2, 19, 0, 7); c.stroke(); } }); st.anisotropy = 8;   // Geldschein-Zeichen neben ATM
  const signM = mk("schild", () => new THREE.MeshStandardMaterial({ color: 0xffffff, map: st, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0.8, roughness: 0.4 })), lang = (S.text || "ATM").length > 4, seite = s => { const q = lang ? new THREE.PlaneGeometry(0.41, 0.088) : new THREE.PlaneGeometry(0.41, 0.16), U = q.attributes.uv; if (!lang) for (let i = 0; i < 4; i++) U.setX(i, 0.27 + U.getX(i) * 0.46); return q.rotateY(s * Math.PI / 2).translate(s * 0.4925, H + 0.14, 0.02); };
  const sign = new THREE.Mesh(mergeGeometries([new THREE.PlaneGeometry(0.89, 0.19).rotateY(Math.PI).translate(0, H + 0.14, -0.2835), seite(1), seite(-1)], false), signM); sign.name = "schild"; g.add(sign);
  // geneigte Platte (Drehpunkt hinter dem Pult, ca. 20 Grad): eigene Gruppe, damit Klappe und Bildschirm darin liegen
  const panel = new THREE.Group(), P = mbSammler(); panel.name = "platte"; panel.position.set(0, 1.1, -0.16); panel.rotation.x = 0.36; g.add(panel); const sw = big ? 0.62 : 0.46, sh = big ? 0.47 : 0.362, sy = big ? 0.5 : 0.57;
  P.put(platte, gbRund(IW - 0.004, 0.94, 0.04, 0.018), 0, 0.46, 0.022); P.put(schw, gbRahmen(sw + 0.085, sh + 0.085, sw - 0.004, sh - 0.004, 0.046, 0.03, 0.012), 0, sy, -0.012); P.put(gbM.chrom(), gbRahmen(sw + 0.1, sh + 0.1, sw + 0.08, sh + 0.08, 0.014, 0.034, 0.003), 0, sy, -0.001); P.put(gbM.glas(), new THREE.PlaneGeometry(sw + 0.02, sh + 0.02).rotateY(Math.PI), 0, sy, -0.026);
  P.put(schw, gbDreh([[0.026, 0], [0.026, 0.008], [0.018, 0.016], [0, 0.019]], "z", 24), 0, sy + sh / 2 + 0.085, 0.0); P.put(gbM.glas(), new THREE.SphereGeometry(0.014, 16, 10), 0, sy + sh / 2 + 0.085, -0.016); P.put(gbMat("atm-kamera", () => new THREE.MeshBasicMaterial({ color: 0xff3b30 })), new THREE.SphereGeometry(0.003, 8, 6), 0.036, sy + sh / 2 + 0.085, -0.002);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh).rotateY(Math.PI), mk("bild", () => { const t = big ? o.screen() : atmScreenTex(); t.anisotropy = 8; return new THREE.MeshBasicMaterial({ map: t }); })); scr.position.set(0, sy, -0.0125); scr.name = "bild"; panel.add(scr);
  if (!big) { const taste = gbMat("atm-taste", () => gbStd(0xdfe3e8, { roughness: 0.35, metalness: 0.3 }, 0.7)), hell = gbMat("atm-pfeil", () => gbStd(0x3a4048, { roughness: 0.6 }));
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const x = s * (sw / 2 + 0.078), y = sy + 0.115 - k * 0.075; P.put(schw, gbRund(0.052, 0.034, 0.008, 0.008, 1), x, y, 0.0); P.put(taste, gbRund(0.042, 0.024, 0.018, 0.007), x, y, -0.008); P.put(hell, new THREE.BoxGeometry(0.018, 0.003, 0.001), x, y, -0.0178); }
    // unter dem Bildschirm (N17): von vorne gesehen links (+x) Karte, rechts Geld; Beleg und kontaktloses Lesen dazu
    const yS = 0.205, gruen = gbMat("atm-gruen", () => new THREE.MeshPhysicalMaterial({ color: 0x2fe07a, transparent: true, opacity: 0.6, roughness: 0.12, emissive: 0x15a34c, emissiveIntensity: 0.9, envMap: gbEnv(), envMapIntensity: 1 }));
    P.put(schw, gbRund(0.15, 0.088, 0.016, 0.016), 0.205, yS, -0.002); P.put(gruen, gbRund(0.118, 0.056, 0.05, 0.02), 0.205, yS, -0.022); P.put(schw, gbRund(0.092, 0.0075, 0.02, 0.003, 1), 0.205, yS + 0.002, -0.041);
    P.put(gbM.chrom(), gbRahmen(0.325, 0.1, 0.274, 0.044, 0.044, 0.022, 0.012), -0.09, yS, -0.008); P.put(schw, gbRund(0.28, 0.05, 0.01, 0.003, 1), -0.09, yS, 0.004); P.put(blau, gbRund(0.27, 0.005, 0.004, 0.0015, 1), -0.09, yS + 0.034, -0.0295); P.put(schw, gbRund(0.13, 0.024, 0.014, 0.006), 0.205, yS + 0.072, -0.004); P.put(leucht, gbRund(0.09, 0.0045, 0.004, 0.001, 1), 0.205, yS + 0.072, -0.0115);
    P.put(schw, gbRund(0.105, 0.062, 0.014, 0.014), 0.205, yS - 0.09, -0.004); P.put(gbMat("atm-zeichen", () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(512, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = "#eaf4ff"; c.lineCap = "round"; c.lineWidth = 13; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(186, 128, 34 + k * 32, -0.72, 0.72); c.stroke(); } }) })), new THREE.PlaneGeometry(0.088, 0.044).rotateY(Math.PI), 0.205, yS - 0.09, -0.0115);
    P.put(gbMat("atm-text", () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: (() => { const t = canvasTex(1024, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = "#20262e"; c.font = "bold 34px Arial"; c.textAlign = "center"; c.fillText("KARTE", 162, 44); c.fillText("GELDAUSGABE", 648, 44); }); t.anisotropy = 8; return t; })() })), new THREE.PlaneGeometry(0.72, 0.045).rotateY(Math.PI), 0, yS + 0.108, 0.0005);
    const klappe = new THREE.Mesh(gbRund(0.268, 0.038, 0.007, 0.003), gbM.stahl()); klappe.name = "klappe"; klappe.position.set(-0.09, yS, -0.018); panel.add(klappe); const geld = new THREE.Object3D(); geld.name = "geld"; geld.position.set(-0.09, yS + 0.004, -0.07); panel.add(geld); }   // geld: dort kommen beim Aufbrechen die Scheine heraus
  K.put(leucht, gbRund(0.62, 0.01, 0.03, 0.004, 1), 0, H - 0.062, -0.2);                                                             // Licht ueber der Platte
  // Pult mit Tastenfeld (Ziffern), Farbtasten, Handauflage
  const pult = new THREE.Group(), Q = mbSammler(); pult.position.set(0, 1.055, -0.23); pult.rotation.x = -0.32; const pm = gbMat("atm-pult", () => gbStd(0x3b4148, { metalness: 0.7, roughness: 0.38 }, 0.85));
  Q.put(F.panel ? platte : pm, gbRund(IW - 0.004, 0.036, 0.36, 0.015), 0, 0, 0); Q.put(gbM.chrom(), gbRund(IW - 0.03, 0.01, 0.012, 0.005), 0, 0.012, -0.176); const tx = 0.025, tz = -0.012, kp = 0.047; Q.put(schw, gbRund(0.262, 0.012, 0.222, 0.012), tx - 0.036, 0.018, tz); Q.put(gbM.chrom(), gbRahmen(0.272, 0.232, 0.254, 0.214, 0.01, 0.014, 0.003).rotateX(-Math.PI / 2), tx - 0.036, 0.022, tz);
  const ziff = gbMat("atm-ziffer", () => gbStd(0xe9edf1, { roughness: 0.32, metalness: 0.45 }, 0.8)), Z = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "✱", "0", "#"]; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) Q.put(ziff, gbRund(0.039, 0.016, 0.037, 0.006), tx + kp - c * kp, 0.028, tz - 0.071 + r * kp);
  Q.put(gbMat("atm-ziffern", () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: (() => { const t = canvasTex(384, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = "#1a1e24"; c.font = "bold 66px Arial"; c.textAlign = "center"; c.textBaseline = "middle"; Z.forEach((z, i) => c.fillText(z, w / 6 + (i % 3) * w / 3, h / 8 + Math.floor(i / 3) * h / 4)); }); t.anisotropy = 8; return t; })() })), new THREE.PlaneGeometry(kp * 3, kp * 4).rotateX(-Math.PI / 2).rotateY(Math.PI), tx, 0.0368, tz - 0.0005);
  [[0xe23a34, "rot"], [0xf0c928, "gelb"], [0x35c25c, "gruen2"]].forEach(([c, n], k) => Q.put(gbMat("atm-" + n, () => gbStd(c, { roughness: 0.3, emissive: c, emissiveIntensity: 0.18 }, 0.6)), gbRund(0.056, 0.016, 0.037, 0.006), tx - 0.118, 0.028, tz - 0.071 + k * kp)); gbEinbacken(K, Q, pult);
  K.put(schw, gbRund(IW, 0.02, 0.5, 0.004, 1), 0, 0.965, 0.06);
  // untere Front: Rahmen, Tresortuer mit Schloss, Firmenschild, Lueftung, Trittblech; Jeton-Automat: beleuchtetes Fenster mit Ausgabeschale (Inhalt kommt aus o.extra)
  const zf = -0.372; K.put(front, gbRund(IW - 0.004, 0.936, 0.03, 0.01), 0, 0.518, zf); K.put(kante, gbRahmen(IW - 0.03, 0.87, IW - 0.062, 0.838, 0.014, 0.022, 0.004), 0, 0.5, zf - 0.014); K.put(gbM.stahl(), gbRund(IW - 0.01, 0.09, 0.014, 0.004, 1), 0, 0.075, zf - 0.016); for (let k = 0; k < 7; k++) K.put(gbM.schwarz(), gbRund(IW - 0.16, 0.006, 0.006, 0.002, 1), 0, 0.045 + k * 0.01, zf - 0.0225);
  if (!big) { K.put(tuer, gbRund(0.6, 0.55, 0.022, 0.016), 0, 0.41, zf - 0.016); K.put(schw, gbRahmen(0.618, 0.568, 0.604, 0.554, 0.004, 0.018, 0.001), 0, 0.41, zf - 0.0155); for (const y of [0.24, 0.58]) K.put(gbM.stahl(), new THREE.CylinderGeometry(0.011, 0.011, 0.07, 16), 0.312, y, zf - 0.02);
    K.put(gbM.chrom(), gbDreh([[0.03, 0], [0.03, 0.007], [0.022, 0.013], [0.014, 0.015], [0, 0.015]], "z", 30), -0.225, 0.45, zf - 0.026); K.put(schw, gbRund(0.004, 0.014, 0.003, 0.001, 1), -0.225, 0.45, zf - 0.0415); K.put(schw, gbRund(0.026, 0.13, 0.012, 0.01), -0.225, 0.33, zf - 0.023); K.put(gbM.chrom(), gbRund(0.014, 0.115, 0.012, 0.0055), -0.225, 0.33, zf - 0.031);
    K.put(trSchild("citybank", 512, 128, (c, w, h) => { const v = c.createLinearGradient(0, 0, w, 0); v.addColorStop(0, "#123a86"); v.addColorStop(1, "#1f5fd0"); c.fillStyle = v; c.fillRect(0, 0, w, h); c.strokeStyle = "#dfe9f7"; c.lineWidth = 5; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = "#fff"; for (let k = 0; k < 4; k++) c.fillRect(38 + k * 17, 52, 9, 34); c.beginPath(); c.moveTo(28, 46); c.lineTo(68, 24); c.lineTo(108, 46); c.fill(); c.fillRect(28, 90, 80, 9); c.font = "bold 42px Georgia"; c.textAlign = "left"; c.fillText("Gotham City Bank", 128, 62, w - 152); c.font = "22px Arial"; c.fillText("24 Stunden Bargeld", 130, 96); }, { metalness: 0.2, roughness: 0.35 }), trVorne(0.36, 0.09), 0, 0.785, zf - 0.0265); K.put(gbM.chrom(), gbRahmen(0.374, 0.104, 0.358, 0.088, 0.01, 0.01, 0.002), 0, 0.785, zf - 0.024);
    K.put(trSchild("video", 256, 160, (c, w, h) => { c.fillStyle = "#f2c52b"; c.fillRect(0, 0, w, h); c.strokeStyle = "#1a1a1a"; c.lineWidth = 8; c.strokeRect(7, 7, w - 14, h - 14); c.fillStyle = "#1a1a1a"; c.fillRect(60, 34, 92, 46); c.beginPath(); c.moveTo(152, 46); c.lineTo(192, 30); c.lineTo(192, 84); c.lineTo(152, 68); c.fill(); c.font = "bold 28px Arial"; c.textAlign = "center"; c.fillText("VIDEOÜBERWACHT", w / 2, 126, w - 30); }, { metalness: 0, roughness: 0.6 }), trVorne(0.1, 0.0625), 0.2, 0.62, zf - 0.0278); }
  else { K.put(gbM.gold(), gbRahmen(0.62, 0.56, 0.56, 0.5, 0.03, 0.03, 0.008), 0, 0.41, zf - 0.016); K.put(gbMat("atm-fenster", () => new THREE.MeshBasicMaterial({ map: canvasTex(16, 128, (c, w, h) => { const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, "#ffd98a"); v.addColorStop(0.35, "#8a3a1c"); v.addColorStop(1, "#2a0a0e"); c.fillStyle = v; c.fillRect(0, 0, w, h); }) })), trVorne(0.56, 0.5), 0, 0.41, zf - 0.0155); K.put(gbM.glas(), trVorne(0.56, 0.5), 0, 0.41, zf - 0.092); for (const y of [0.155, 0.665]) K.put(gbM.gold(), gbRund(0.6, 0.016, 0.082, 0.005), 0, y, zf - 0.052); for (const s of [-1, 1]) K.put(gbM.gold(), gbRund(0.016, 0.52, 0.082, 0.005), s * 0.292, 0.41, zf - 0.052);
    K.put(gbM.gold(), gbRahmen(0.5, 0.13, 0.44, 0.08, 0.05, 0.03, 0.01), 0, 0.785, zf - 0.03); K.put(schw, gbRund(0.46, 0.1, 0.01, 0.003, 1), 0, 0.785, zf - 0.012); K.put(gbM.chrom(), gbRund(0.44, 0.012, 0.075, 0.005), 0, 0.742, zf - 0.048); }
  gbEinbacken(K, P, panel); K.fertig(g, m => m === lack || m === front || m === schw); return g;
}
function buildBankautomat(o = {}) {
  const sorte = o.name || "Bankautomat"; let v = ATM_BAU.get(sorte); if (!v) ATM_BAU.set(sorte, v = atmVorlage(o)); const g = v.clone(true); g.name = sorte;   // Netze und Materialien gehoeren allen gemeinsam
  if (o.extra) o.extra(g, 0.8, 0.76);
  if (!o.screen) { const q = n => g.getObjectByName(n); atmRegister(g, q("bild"), q("schild"), q("geld"), q("klappe")); }   // aufbrechbar (N18)
  return g;
}
// ---- Bankautomat mit Werkzeug aufbrechen (N18 "aufbrechen mit Werkzeug", 2026-11-20 "weiter mit den Bauideen aus dem Plan"): Werkzeug in der Hand, Rechtsklick am Automaten
// (konto.js kontoOpen fragt zuerst atmWerkzeug). Brechstange: Kreis ATM_BRK.brech s (Geldklappe aufhebeln, Fahndung +2). Sprenggas: Ladung an die Geldklappe, Zuendung nach 3 s
// (wie beim Geldtransporter), Explosion, Fahndung +3. Danach wie beim Beschuss: 20 s Geldscheine, nach 3 min wieder heil. Nur die neuen Automaten-Modelle (ATM_BRK.list).
ATM_BRK.brech = 8;
function atmNah(r = 2.6) { const pl = typeof player !== "undefined" ? player.pos : camera.position, v = new THREE.Vector3(); let best = null, bd = r;
  for (const A of ATM_BRK.list) { A.g.getWorldPosition(v); const d = Math.hypot(v.x - pl.x, v.z - pl.z); if (d < bd) { bd = d; best = A; } } return best; }
function atmWerkzeug() { const held = typeof invHeld === "function" ? invHeld() : null; if (held !== "brechstange" && held !== "sprenggas") return false; const A = atmNah(); if (!A) return false;
  if (A.broken) { toast("Der Automat ist schon aufgebrochen"); return true; } if (A.fuse > 0) { toast("Zündung läuft – weg da!"); return true; }
  if (held === "brechstange") { if (typeof tresorHold === "function") tresorHold(null, ATM_BRK.brech, "Geldklappe aufhebeln", () => atmBreak(A, "brech")); else atmBreak(A, "brech"); return true; }
  if (!invTake("sprenggas", 1)) return true; const m = typeof TRESOR_M !== "undefined" ? TRESOR_M.gas : new THREE.MeshStandardMaterial({ color: 0xc8331f }), c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 14), m);
  c.rotation.z = Math.PI / 2; if (A.flap) { c.position.copy(A.flap.position); c.position.y -= 0.06; c.position.z -= 0.05; A.flap.parent.add(c); } else { c.position.set(0, 0.9, -0.48); A.g.add(c); } A.charge = c; A.fuse = 3;
  toast("Gasladung an der Geldklappe – Zündung in 3 s, Abstand halten!"); return true; }
function atmFuseStep(dt) { for (const A of ATM_BRK.list) { if (!(A.fuse > 0)) continue; A.fuse -= dt; if (A.charge && typeof TRESOR_M !== "undefined") A.charge.material = Math.floor(A.fuse * 6) % 2 ? TRESOR_M.gas : TRESOR_M.gelb;
  if (A.fuse > 0) continue; const p = (A.charge || A.g).getWorldPosition(new THREE.Vector3()); if (typeof fxBoom === "function") fxBoom(p.clone(), false); if (typeof aimSmoke === "function") aimSmoke(p.clone()); if (typeof shotSound === "function") shotSound(0.9, 0.8);
  const pl = typeof player !== "undefined" ? player.pos : null; if (pl && Math.hypot(pl.x - p.x, pl.z - p.z) < 3) toast("Viel zu nah an der Explosion!"); atmBreak(A, "spreng"); } }
