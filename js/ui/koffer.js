// Koffer (Nicolas 2026-11-18, N25: "Die Kiste mit den Batarangs soll ein Koffer werden, den man mit der Kreisanimation aufnehmen kann; schwarzer Aktenkoffer/Geldkoffer;
// eine zweite Variante mit Geld; als Item in der Hand zu; im Inventar beim Hovern keine Hinweise zum Inhalt"). Spiel und Werkstatt, nach inventar.js, konto.js, gotham/tresor.js.
// Gegenstand "koffer" (Stapel 1): der Platz traegt zusaetzlich k = Kennung des Koffers; der Inhalt liegt im Behaelter "koffer-<k>" (inventar.js invBox, mit Bargeld B.cash).
// In der Welt: kofferWelt(parent, k, pos, rotY, { offen, inhalt, cash }) -> Rechtsklick oeffnet (nur von vorne), linke Maus 0,8 s halten nimmt ihn auf (Fortschrittskreis).
// In der Hand: 3D-Koffer zu (HAND3D.koffer), Rechtsklick oeffnet ihn. Ein Koffer kann nicht in sich selbst gelegt werden.
const KOFFER = { welt: [], hold: null };
// Neu modelliert (Nicolas 2026-12-24: "Tisch mit Tasche, Batarang, Koffer, Laptops, Muelleimer und Waffen ueberarbeiten"): genarbtes Leder mit runden Ecken, Aluminiumrahmen, Zahlenschloesser,
// Ledergriff an Buegeln, Eckkappen, Deckelstuetzen, Dokumentenfach. Masse, Scharnier (userData.hinge) und Einlage (userData.inn) wie bisher.
function buildKoffer(o = {}) {
  const g = mbVorlage(["koffer", !!o.offen, o.offen && o.inhalt || "", typeof AIM_M !== "undefined", typeof buildGeldbuendel === "function"].join(), () => kofferBau(o)); g.userData = { hinge: g.getObjectByName("Deckel"), inn: g.getObjectByName("Einlage") }; return g;
}
function kofferBau(o) {
  const g = new THREE.Group(), L = 0.46, D = 0.34, HB = 0.065, HL = 0.045, R = 0.026, T = 0.007, G = mbSammler(), K = mbSammler(), Q = mbQuader;
  const leder = mbMat(0x17181a, { roughness: 0.58, bumpMap: mbTex("leder", 9, 9), bumpScale: 0.6 }, 0.35), alu = mbMat(0xc6cad0, { metalness: 0.95, roughness: 0.26 }, 0.9), chrom = mbMat(0xe2e5e9, { metalness: 1, roughness: 0.12 }, 1), futter = mbMat(0x24262b, { roughness: 0.95, bumpMap: mbTex("stoff", 6, 6), bumpScale: 0.3 }), schaum = mbMat(0x141518, { roughness: 1 }), dunkel = mbMat(0x0b0b0c, { roughness: 0.6 });
  // Unterschale: Boden mit runder Kante, Wand, Rahmen, Eckkappen, Fuesse
  G.put(leder, mbRahmen([L, D, R], null, T, 0.003)); G.put(leder, mbRahmen([L, D, R], [L - 2 * T, D - 2 * T, R - T], HB - 0.007), 0, 0.003, 0); G.put(alu, mbRahmen([L + 0.004, D + 0.004, R + 0.002], [L - 2 * T - 0.004, D - 2 * T - 0.004, R - T - 0.002], 0.008, 0.0015), 0, HB - 0.0065, 0);
  const ecken = (S, y, um) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const a0 = sx > 0 ? (sz > 0 ? 0 : Math.PI / 2) : (sz > 0 ? Math.PI * 1.5 : Math.PI), sh = new THREE.Shape(); sh.absarc(0, 0, R + 0.0022, 0, Math.PI / 2); sh.absarc(0, 0, R - 0.001, Math.PI / 2, 0, true); S.put(chrom, new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0012, bevelSegments: 2, curveSegments: 8 }).rotateX(Math.PI / 2).translate(0, um ? 0 : 0.0215, 0), sx * (L / 2 - R), y, sz * (D / 2 - R), 0, a0); } };
  ecken(G, 0, false); for (const sx of [-1, 1]) for (const sz of [-1, 1]) G.put(chrom, mbDreh([[0.007, 0], [0.007, -0.002], [0.004, -0.004], [0, -0.004]].reverse(), "y", 14), sx * 0.19, 0.003, sz * 0.13);
  // Griff: gebogenes Leder an zwei Buegeln
  G.put(leder, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.05, 0.006], [-0.052, -0.022], [-0.036, -0.043], [0, -0.049], [0.036, -0.043], [0.052, -0.022], [0.05, 0.006]].map(([x, z]) => new THREE.Vector3(x, HB - 0.012, -D / 2 - 0.004 + z))), 40, 0.0085, 10)); G.put(leder, mbDreh([[0.0085, -0.03], [0.011, -0.024], [0.0115, 0], [0.011, 0.024], [0.0085, 0.03]], "x", 14), 0, HB - 0.012, -D / 2 - 0.0525);
  for (const sx of [-1, 1]) { G.put(chrom, Q(0.02, 0.026, 0.006, 0.002), sx * 0.05, HB - 0.014, -D / 2 - 0.002); G.put(chrom, new THREE.TorusGeometry(0.0095, 0.0024, 8, 20), sx * 0.05, HB - 0.012, -D / 2 - 0.007, 0, Math.PI / 2);
    // Schloss: Grundplatte, Schieber, drei Zahlenraedchen; Riegel am Deckel
    G.put(chrom, Q(0.046, 0.022, 0.005, 0.0018), sx * 0.142, HB - 0.02, -D / 2 - 0.0015); G.put(alu, Q(0.014, 0.012, 0.005, 0.0015), sx * 0.155, HB - 0.02, -D / 2 - 0.0045); for (let k = 0; k < 3; k++) { G.put(dunkel, new THREE.CylinderGeometry(0.0046, 0.0046, 0.0036, 14).rotateZ(Math.PI / 2), sx * 0.133 + (k - 1) * 0.0048, HB - 0.02, -D / 2 - 0.003); G.put(chrom, new THREE.BoxGeometry(0.0009, 0.0026, 0.0004), sx * 0.133 + (k - 1) * 0.0048, HB - 0.02, -D / 2 - 0.0077); }
    K.put(chrom, Q(0.03, 0.02, 0.005, 0.0018), sx * 0.142, 0.007, -D - 0.0025); K.put(alu, Q(0.022, 0.008, 0.004, 0.001), sx * 0.142, -0.0015, -D - 0.005);
    G.put(chrom, new THREE.CylinderGeometry(0.0048, 0.0048, 0.05, 12).rotateZ(Math.PI / 2), sx * 0.15, HB, D / 2 + 0.003); }
  if (o.offen) for (const sx of [-1, 1]) { G.put(chrom, mbStab([sx * (L / 2 - 0.012), HB - 0.004, 0.05], [sx * (L / 2 - 0.012), HB + 0.103, D / 2 + 0.04], 0.0022, 8)); for (const [y, z] of [[HB - 0.004, 0.05], [HB + 0.103, D / 2 + 0.04]]) G.put(chrom, new THREE.CylinderGeometry(0.005, 0.005, 0.005, 12).rotateZ(Math.PI / 2), sx * (L / 2 - 0.012), y, z); }   // Deckelstuetzen
  G.fertig(g);
  // Einlage: Schaumstoff mit Aussparungen bzw. Geld unter Gummibaendern
  const inn = new THREE.Group(), E = mbSammler(); inn.name = "Einlage"; g.add(inn); E.put(o.inhalt === "batarang" ? schaum : futter, mbRahmen([L - 2 * T, D - 2 * T, R - T], null, 0.006, 0.002), 0, HB - 0.024, 0);
  if (o.inhalt === "batarang" && typeof AIM_M !== "undefined") { AIM_M.bat.computeBoundingBox(); const bc = (AIM_M.bat.boundingBox.min.z + AIM_M.bat.boundingBox.max.z) / 2, tief = new THREE.MeshBasicMaterial({ color: 0x030304 });
    for (let k = 0; k < 3; k++) { const z = -0.1 + k * 0.1, c = new THREE.Mesh(AIM_M.bat, tief); c.scale.set(1.24, 0.12, 1.38); c.rotation.y = Math.PI; c.position.set(0, HB - 0.0175, z + bc * 1.38); inn.add(c); const b = batNetz(); b.scale.setScalar(1.15); b.rotation.y = Math.PI; b.position.set(0, HB - 0.0145, z + bc * 1.15); inn.add(b); } }   // drei Batarangs, Spitze nach vorne, halb in der Aussparung
  if (o.inhalt === "geld") { const schein = mbMat(0x6f9a62, { roughness: 0.8 }), band = mbMat(0xf2efe4, { roughness: 0.7 });
    for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) for (let h = 0; h < 2; h++) { const x = -0.105 + i * 0.21, z = -0.12 + j * 0.08, y = 0.012 + h * 0.022; if (typeof buildGeldbuendel === "function") { const b = buildGeldbuendel(100, 200); b.position.set(x, y, z); inn.add(b); continue; } E.put(schein, new THREE.BoxGeometry(0.155, 0.02, 0.068), x, y + 0.01, z); E.put(band, new THREE.BoxGeometry(0.03, 0.021, 0.07), x, y + 0.01, z); }   // Geldbuendel mit Banderole (wertsachen.js, N24)
    for (const x of [-0.105, 0.105]) E.put(dunkel, Q(0.02, 0.0016, D - 2 * T - 0.004, 0.0006), x + 0.045, 0.0585, 0); }
  E.fertig(inn, () => false);
  // Deckel am Scharnier hinten oben: Schale, Rahmen, Futter mit Dokumentenfach und Stiftschlaufen
  const hinge = new THREE.Group(); hinge.name = "Deckel"; hinge.position.set(0, HB, D / 2); g.add(hinge); const zu = geo => geo.translate(0, 0, -D / 2);
  K.put(leder, zu(mbRahmen([L, D, R], null, T, 0.003)), 0, HL - T, 0); K.put(leder, zu(mbRahmen([L, D, R], [L - 2 * T, D - 2 * T, R - T], HL - 0.005)), 0, 0.002, 0); K.put(alu, zu(mbRahmen([L + 0.004, D + 0.004, R + 0.002], [L - 2 * T - 0.004, D - 2 * T - 0.004, R - T - 0.002], 0.006, 0.0015)), 0, 0.0015, 0);
  { const Z = mbSammler(); ecken(Z, 0, true); const q = new THREE.Group(); Z.fertig(q); for (const m of q.children) K.put(m.material, m.geometry, 0, HL, -D / 2); }
  K.put(futter, zu(mbRahmen([L - 2 * T, D - 2 * T, R - T], null, 0.003)), 0, HL - T - 0.0035, 0); K.put(futter, Q(L - 0.05, 0.004, 0.2, 0.0015), 0, HL - T - 0.007, -0.2); K.put(dunkel, Q(L - 0.05, 0.006, 0.012, 0.002), 0, HL - T - 0.0085, -0.1); for (let k = 0; k < 3; k++) K.put(leder, Q(0.016, 0.007, 0.03, 0.002), 0.13 + k * 0.024, HL - T - 0.008, -0.06); K.put(chrom, new THREE.CylinderGeometry(0.0035, 0.0035, 0.12, 12).rotateX(Math.PI / 2), 0.154, HL - T - 0.014, -0.072);
  K.fertig(hinge); hinge.rotation.x = o.offen ? 1.85 : 0; inn.visible = !!o.offen; g.name = "Koffer"; return g;
}
// Inventar: Koffer mit Kennung hinzufuegen (eigener Platz, Stapel 1)
function kofferGive(k, id = "koffer") { for (let i = 0; i < 36; i++) if (!INV.slots[i]) { INV.slots[i] = { id, n: 1, k }; invSave(); invRender(); return true; } toast("Kein Platz im Inventar für " + INV_ITEMS[id].name); return false; }
function kofferBox(k, init, cash) { const B = invBox("koffer-" + k, "Koffer", 12, init || [], 6); if (cash && B.cash === undefined) B.cash = cash; if (B.cash === undefined) B.cash = 0; B.self = k; return B; }
function kofferActions(B) { const K = typeof KONTO !== "undefined" ? KONTO : null, a = [];
  if (B.cash > 0) a.push({ label: "Bargeld nehmen (" + kontoFmt(B.cash) + ")", fn: () => { kontoBar(B.cash, "Aus dem Koffer"); B.cash = 0; B.save(); B.actions = kofferActions(B); invRender(); } });
  a.push({ label: "1 000 $ hineinlegen", fn: K && K.bar >= 1000 ? () => { kontoBar(-1000, "In den Koffer"); B.cash += 1000; B.save(); B.actions = kofferActions(B); invRender(); } : null });
  if (!(B.cash > 0)) a.unshift({ label: "Kein Bargeld darin", fn: null }); return a; }
function kofferOpen(k) { const B = kofferBox(k); B.actions = kofferActions(B); invBoxOpen(B); }
// in der Welt
function kofferWelt(parent, k, pos, rotY = 0, o = {}) {
  try { if (localStorage.getItem("wm-koffer-weg-" + k)) { kofferBox(k, o.init, o.cash); return null; } } catch (e) {}   // schon aufgenommen
  const g = buildKoffer({ offen: o.offen, inhalt: o.inhalt }); g.position.copy(pos); g.rotation.y = rotY; parent.add(g); const B = kofferBox(k, o.init, o.cash);
  const W = { k, g, B, gate: null }; KOFFER.welt.push(W); g.updateMatrixWorld(true); const p = g.getWorldPosition(new THREE.Vector3());
  if (typeof gates !== "undefined") { W.gate = { name: "Koffer", g, call: () => { if (typeof invBoxFront === "function" && !invBoxFront(g, 2.4)) return; kofferOpen(k); }, verbs: ["öffnen · linke Maus halten: aufnehmen", "öffnen · linke Maus halten: aufnehmen"], a: [p.x, p.z], b: [p.x, p.z], near: 2.5 }; gates.push(W.gate); }
  return W; }
function kofferNehmen(W) { if (!kofferGive(W.k, W.id)) return; W.g.parent && W.g.parent.remove(W.g); KOFFER.welt.splice(KOFFER.welt.indexOf(W), 1); if (W.gate && typeof gates !== "undefined") { const i = gates.indexOf(W.gate); if (i >= 0) gates.splice(i, 1); }
  try { localStorage.setItem("wm-koffer-weg-" + W.k, "1"); } catch (e) {} toast((W.id === "sporttasche" ? "Sporttasche" : "Koffer") + " aufgenommen"); }
// Aufnehmen: linke Maus auf einem Koffer halten (Bildmitte, bis 2,5 m), Kreis in der Mitte; Loslassen oder Wegschauen bricht ab
const KOFFER_RC = new THREE.Raycaster();
function kofferZiel(n = null) { if (!KOFFER.welt.length) return null; KOFFER_RC.setFromCamera(n || { x: 0, y: 0 }, camera); KOFFER_RC.far = typeof griffWeite === "function" ? griffWeite(2.5) : 2.5; const h = KOFFER_RC.intersectObjects(KOFFER.welt.map(w => w.g), true)[0]; if (!h) return null; let o = h.object; while (o && !KOFFER.welt.some(w => w.g === o)) o = o.parent; return KOFFER.welt.find(w => w.g === o) || null; }
function kofferHoldStart(W, n = null) { const el = holdRingEl(); KOFFER.hold = { W, n, t: 0, el }; el.querySelector("span").textContent = "Aufnehmen …"; el.hidden = false; }
function kofferHoldEnd(done) { const H = KOFFER.hold; if (!H) return; H.el.hidden = true; KOFFER.hold = null; if (done) kofferNehmen(H.W); }
function kofferStep(dt) { const H = KOFFER.hold; if (!H) return; if (kofferZiel(H.n) !== H.W) return kofferHoldEnd(false); H.t += dt; H.el.querySelector(".hr-fg").style.strokeDashoffset = String(100 - Math.min(100, H.t / 0.8 * 100)); if (H.t >= 0.8) kofferHoldEnd(true); }
addEventListener("mousedown", e => { if (e.button === 0 && document.pointerLockElement && (typeof onFoot !== "function" || onFoot()) && !(typeof weaponHeld === "function" && weaponHeld())) { const W = kofferZiel(); if (W) kofferHoldStart(W); }
  if (e.button === 2 && document.pointerLockElement && typeof invHeld === "function" && (invHeld() === "koffer" || invHeld() === "sporttasche")) { const S = INV.slots[INV.sel]; if (S && !S.k) { S.k = "k" + Date.now().toString(36); invSave(); }   // Koffer ohne Kennung bekommt eine (leer)
    if (S && S.k) { e.preventDefault(); e.stopImmediatePropagation(); if (document.pointerLockElement) document.exitPointerLock(); S.id === "sporttasche" ? tascheOpen(S) : kofferOpen(S.k); } } }, true);
addEventListener("mouseup", e => { if (e.button === 0 && KOFFER.hold) kofferHoldEnd(false); });
// in der Hand: Koffer zu, am Griff gehalten
if (typeof HAND3D !== "undefined") HAND3D.koffer = () => { const g = new THREE.Group(), m = buildKoffer({ offen: false }); m.rotation.set(Math.PI / 2, 0.25, 0); m.position.set(0, -0.05, 0.05); m.scale.setScalar(0.8); g.add(m); g.position.y = -0.1; return g; };

// ---- Sporttasche (Nicolas 2026-11-20: "mach auf den Tisch eine Tasche in der Werkstatt – eine längliche Sporttasche – kann man in Hand, Schulter oder sogar über Rücken anziehen").
// Gegenstand "sporttasche" (Stapel 1, Kennung k wie der Koffer, Inhalt im Behaelter "tasche-<k>", 18 Plaetze). In der Welt: tascheWelt(parent, k, pos, rotY, { init }) – Rechtsklick
// oeffnet (von allen Seiten), linke Maus 0,8 s halten nimmt sie auf (wie der Koffer). Tragen: in der Hand (gewaehlter Hotbar-Platz, am Griff), oder auf dem Ausruestungsplatz
// "Ruecken" (inventar.js INV.equip.ruecken, Feld trag = "schulter" | "ruecken"): ueber der linken Schulter (Gurt, Tasche an der Huefte) bzw. quer auf dem Ruecken (zwei Gurte
// ueber die Schultern). Sichtbar an der Figur in der dritten Person (figur.js dpStep -> tascheTrag). In der Hand: Rechtsklick oeffnet, Linksklick haengt sie um.
// Neu modelliert (2026-12-24): weicher Stoffkoerper mit flachem Boden, Falten und eingezogenen Gurten, Kedern an den Enden, Reissverschluss mit Zaehnen, Vortasche mit Schild, zwei Tragegriffe
// mit Lederwickel, Ringe an Laschen. Laenge, Hoehe (userData.H) und Lage der Griffe wie bisher (Hand, Schulter, Ruecken).
function buildSporttasche() { const g = mbVorlage("sporttasche", tascheBau); g.userData.H = 0.276; return g; }
function tascheBau() { const g = new THREE.Group(), L = 0.64, H = 0.276, S = mbSammler(), Q = mbQuader;
  const stoff = mbMat(0x1f232a, { roughness: 0.9, bumpMap: mbTex("stoff", 10, 14), bumpScale: 0.5 }), ende = mbMat(0x343a44, { roughness: 0.82, bumpMap: mbTex("stoff", 3, 3), bumpScale: 0.5 }), gold = mbMat(0xc9a23a, { roughness: 0.5, metalness: 0.35 }, 0.4), gurt = mbMat(0x101115, { roughness: 0.72, bumpMap: mbTex("stoff", 2, 24), bumpScale: 0.6 }), leder = mbMat(0x4a2f1c, { roughness: 0.6, bumpMap: mbTex("leder", 2, 2), bumpScale: 0.6 }), met = mbMat(0xc4c8ce, { roughness: 0.22, metalness: 0.95 }, 0.9);
  // Querschnitt an der Stelle x: rundlicher Kasten, an den Gurten eingezogen, zu den Enden schmaler, oben leichte Falten; a = Winkel (0 vorne, PI/2 oben)
  const P = (x, a, off = 0) => { const u = Math.abs(x) / (L / 2), e = 1 - 0.09 * u ** 7 - 0.035 * Math.exp(-(((Math.abs(x) - 0.13) / 0.02) ** 2)), c = Math.cos(a), s = Math.sin(a), k = v => Math.sign(v) * Math.abs(v) ** 0.78, f = 0.0035 * Math.sin(x * 61 + s * 5) * Math.max(0, s) + 0.003 * Math.sin(x * 37 + a * 4) * (1 - u * u);
    const ry = H / 2 * e + f + off, rz = 0.12 * e + f * 0.7 + off; return [x, Math.max(off > 0 ? 0.0005 : 0.002, H / 2 + ry * k(s)), -rz * k(c)]; };
  const mantel = (m, x0, x1, a0, a1, nx, na, off) => S.put(m, mbGitter(nx, na, (i, j) => { const x = lerp(x0, x1, i / nx), a = lerp(a0, a1, j / na), p = P(x, a, off); return [...p, x / 0.12, a / 1.2]; }));
  mantel(stoff, -L / 2 + 0.03, L / 2 - 0.03, 0, Math.PI * 2, 64, 40, 0); for (const sx of [-1, 1]) { const q = [[0.03, 0], [0.012, 0], [0.002, -0.006], [-0.006, -0.03], [-0.011, -0.07], [-0.012, -0.12]]; S.put(ende, mbGitter(q.length - 1, 40, (i, j) => { const p = P(sx * (L / 2 - 0.012), j / 40 * Math.PI * 2, q[i][1]); return [sx * (L / 2 - Math.max(q[i][0], -0.012)), p[1], p[2], j / 40 * 3, i / 5]; }, sx < 0));   // Endkappen mit weicher Kante
    const ring = (x, r, m, off) => S.put(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 28 }, (_, i) => new THREE.Vector3(...P(sx * x, i / 28 * Math.PI * 2, off))), true), 72, r, 7, true)); ring(L / 2 - 0.03, 0.0045, gurt, 0.001); ring(L / 2 - 0.006, 0.0038, gurt, -0.002);   // Keder
    mantel(gold, sx * (L / 2 - 0.082), sx * (L / 2 - 0.082) + 0.014, 0, Math.PI * 2, 1, 40, 0.0018); mantel(gurt, sx * 0.13 - 0.018, sx * 0.13 + 0.018, 0, Math.PI * 2, 2, 44, 0.0026);
    S.put(gurt, Q(0.012, 0.034, 0.026, 0.003), sx * (L / 2 + 0.009), H * 0.74, 0); S.put(met, new THREE.TorusGeometry(0.017, 0.0032, 8, 22, Math.PI), sx * (L / 2 + 0.013), H * 0.79, 0, 0, Math.PI / 2); S.put(met, new THREE.CylinderGeometry(0.0032, 0.0032, 0.036, 8).rotateX(Math.PI / 2), sx * (L / 2 + 0.013), H * 0.79, 0);   // Laschen und Ringe fuer den Schultergurt
  }
  // Reissverschluss oben: Band, Zaehne, Schieber mit Zipper
  S.put(gurt, mbGitter(44, 4, (i, j) => { const x = lerp(-0.255, 0.255, i / 44), a = Math.PI / 2 + (0.5 - j / 4) * 0.36, p = P(x, a, 0.0022); return [...p, x / 0.05, j / 4]; })); for (let k = 0; k < 64; k++) { const x = -0.246 + k * 0.0078; S.put(met, new THREE.BoxGeometry(0.0042, 0.0024, 0.0085), x, P(x, Math.PI / 2, 0.0034)[1], (k % 2 - 0.5) * 0.0026); }
  { const y = P(0.17, Math.PI / 2, 0.004)[1]; S.put(met, Q(0.02, 0.008, 0.013, 0.002), 0.17, y + 0.003, 0); S.put(met, Q(0.03, 0.0025, 0.009, 0.001), 0.195, y + 0.004, 0.006, 0.25, 0.35, -0.12); S.put(leder, Q(0.034, 0.003, 0.012, 0.0012), 0.222, y + 0.001, 0.014, 0.2, 0.35, -0.16); }
  // Vortasche mit eigenem Reissverschluss und Schild
  const vor = (x, y, off) => { const s = Math.max(-0.999, Math.min(0.999, (y - H / 2) / (H / 2))), a = Math.asin(Math.sign(s) * Math.abs(s) ** (1 / 0.78)), p = P(x, a, off); return p; };
  S.put(stoff, mbGitter(12, 10, (i, j) => { const u = i / 12, v = j / 10, r = Math.min(1, Math.min(u, 1 - u) * 9, Math.min(v, 1 - v) * 9), p = vor(lerp(-0.1, 0.1, u), lerp(0.045, 0.185, v), 0.001 + 0.013 * Math.sqrt(r)); return [...p, u * 2, v * 1.4]; }, true));
  for (const y of [0.17]) { S.put(gurt, mbGitter(16, 1, (i, j) => vor(lerp(-0.088, 0.088, i / 16), y + (j - 0.5) * 0.013, 0.0158), true)); for (let k = 0; k < 26; k++) { const x = -0.082 + k * 0.0066, p = vor(x, y, 0.0166); S.put(met, new THREE.BoxGeometry(0.0034, 0.0056, 0.0016), p[0], p[1] + (k % 2 - 0.5) * 0.0018, p[2]); } const p = vor(0.075, y, 0.019); S.put(met, Q(0.012, 0.01, 0.004, 0.0012), ...p); S.put(met, Q(0.005, 0.022, 0.002, 0.0008), p[0], p[1] - 0.014, p[2]); }
  { const p = vor(0, 0.105, 0.0165); S.put(gold, Q(0.108, 0.038, 0.004, 0.0015), 0, p[1], p[2]); S.put(gurt, Q(0.096, 0.027, 0.001, 0.0004), 0, p[1], p[2] - 0.0021); S.put(gold, Q(0.09, 0.0022, 0.0012, 0.0004), 0, p[1] + 0.0085, p[2] - 0.0024); S.put(gold, Q(0.09, 0.0022, 0.0012, 0.0004), 0, p[1] - 0.0085, p[2] - 0.0024);
    if (typeof BATARANG_PTS !== "undefined") { const sh = new THREE.Shape(), B = BATARANG_PTS, k = 0.026; B.forEach(([x, y], i) => sh[i ? "lineTo" : "moveTo"](x * k, -(y - 0.27) * k)); for (let i = B.length - 2; i > 0; i--) sh.lineTo(-B[i][0] * k, -(B[i][1] - 0.27) * k); S.put(gold, new THREE.ShapeGeometry(sh).rotateY(Math.PI), 0, p[1], p[2] - 0.003); } }   // Schild vorne mit Fledermaus
  // Griffe: vorne und hinten je eine Schlaufe von Gurt zu Gurt, oben im Lederwickel zusammengefasst; Naehkreuze an den Ansaetzen
  for (const sz of [-1, 1]) { const y0 = P(0.13, Math.PI / 2 - 0.62, 0.004), pt = [[-0.13, y0[1] - 0.012, 1], [-0.128, H + 0.004, 0.86], [-0.1, H + 0.03, 0.42], [-0.05, H + 0.041, 0.16], [0, H + 0.043, 0.12], [0.05, H + 0.041, 0.16], [0.1, H + 0.03, 0.42], [0.128, H + 0.004, 0.86], [0.13, y0[1] - 0.012, 1]].map(([x, y, k]) => new THREE.Vector3(x, y, sz * k * Math.abs(y0[2]))), kv = new THREE.CatmullRomCurve3(pt);
    S.put(gurt, mbGitter(46, 6, (i, j) => { const u = i / 46, p = kv.getPoint(u), t = kv.getTangent(u), n = new THREE.Vector3(0, 0, sz), b = new THREE.Vector3().crossVectors(t, n).normalize(), a = j / 6 * Math.PI * 2; n.crossVectors(b, t); return [p.x + b.x * Math.cos(a) * 0.0125 + n.x * Math.sin(a) * 0.0028, p.y + b.y * Math.cos(a) * 0.0125 + n.y * Math.sin(a) * 0.0028, p.z + b.z * Math.cos(a) * 0.0125 + n.z * Math.sin(a) * 0.0028, u * 9, j / 6]; }, sz < 0)); }
  S.put(leder, mbDreh([[0.0135, -0.056], [0.0175, -0.052], [0.0182, 0], [0.0175, 0.052], [0.0135, 0.056]], "x", 18), 0, H + 0.042, 0); for (const x of [-0.034, 0.034]) S.put(met, new THREE.CylinderGeometry(0.0042, 0.0042, 0.003, 12), x, H + 0.0605, 0);
  S.fertig(g); g.name = "Sporttasche"; return g; }
function tascheBox(k, init) { const B = invBox("tasche-" + k, "Sporttasche", 18, init || [], 6); B.self = k; return B; }
function tascheOpen(S) { if (!S.k) { S.k = "t" + Date.now().toString(36); invSave(); } invBoxOpen(tascheBox(S.k)); }
function tascheWelt(parent, k, pos, rotY = 0, o = {}) {
  try { if (localStorage.getItem("wm-koffer-weg-" + k)) { tascheBox(k, o.init); return null; } } catch (e) {}   // schon aufgenommen
  const g = buildSporttasche(); g.position.copy(pos); g.rotation.y = rotY; parent.add(g); tascheBox(k, o.init);
  const W = { k, g, id: "sporttasche", gate: null }; KOFFER.welt.push(W); g.updateMatrixWorld(true); const p = g.getWorldPosition(new THREE.Vector3());
  if (typeof gates !== "undefined") { W.gate = { name: "Sporttasche", g, call: () => tascheOpen({ k }), verbs: ["öffnen · linke Maus halten: aufnehmen", "öffnen · linke Maus halten: aufnehmen"], a: [p.x, p.z], b: [p.x, p.z], near: 2.5 }; gates.push(W.gate); }
  return W; }
// in der Hand: am Griff, Tasche haengt darunter (Laenge nach vorne); Ich-Sicht kleiner und weiter unten
if (typeof HAND3D !== "undefined") HAND3D.sporttasche = () => { const g = new THREE.Group(), m = buildSporttasche(), dp = typeof dpAn === "function" && dpAn(), H = m.userData.H;
  m.rotation.y = Math.PI / 2; m.position.y = -(H + 0.13); if (dp) { m.position.y -= 0.02; g.add(m); return g; } const w = new THREE.Group(); w.add(m); w.scale.setScalar(0.42); w.position.set(0.02, -0.02, 0.05); w.rotation.set(0.15, -0.5, 0.05); g.add(w); return g; };
// Linksklick mit der Tasche in der Hand: umhaengen (auf den Platz Ruecken, eine umgehaengte kommt in die Hand)
addEventListener("mousedown", e => { if (e.button !== 0 || !document.pointerLockElement || typeof invHeld !== "function" || invHeld() !== "sporttasche" || (typeof onFoot === "function" && !onFoot()) || kofferZiel()) return;
  const S = INV.slots[INV.sel], alt = INV.equip.ruecken; INV.equip.ruecken = S; INV.slots[INV.sel] = alt || null; invSave(); invRender(); toast("Sporttasche umgehängt (" + (S.trag === "ruecken" ? "Rücken" : "Schulter") + ") – wechseln im Inventar, Platz Rücken"); });
// umgehaengt an der Figur (dritte Person): an den Rumpf gehaengt, neu gebaut nur bei Wechsel
function tascheTrag(F) { const S = typeof INV !== "undefined" && INV.equip ? INV.equip.ruecken : null, U = F.userData, mode = S ? (S.trag === "ruecken" ? "ruecken" : "schulter") : null;
  if (U.taschMode === mode) return; U.taschMode = mode; if (U.taschG) U.rumpf.remove(U.taschG); U.taschG = null; if (!mode) return;
  const g = new THREE.Group(), t = buildSporttasche(), H = t.userData.H, gm = new THREE.MeshStandardMaterial({ color: 0x0e0f12, roughness: 0.7 }), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const band = (A, C, w = 0.045) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, A.distanceTo(C), 0.012), gm); m.position.copy(A).add(C).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), C.clone().sub(A).normalize()); m.castShadow = true; g.add(m); };
  if (mode === "ruecken") { t.rotation.y = Math.PI; t.position.set(0, 0.17, 0.28); g.add(t);   // quer auf dem Ruecken, Schild nach aussen
    for (const sx of [-1, 1]) { const top = V(sx * 0.11, 0.17 + H - 0.02, 0.22), sh = V(sx * 0.13, 0.6, 0.02), vo = V(sx * 0.14, 0.52, -0.17), un = V(sx * 0.17, 0.22, -0.15), se = V(sx * 0.22, 0.2, 0.08), bo = V(sx * 0.2, 0.2, 0.2);
      band(top, sh); band(sh, vo); band(vo, un); band(un, se); band(se, bo); } }
  else { t.rotation.y = Math.PI / 2; t.position.set(-0.36, -0.12, 0.06); g.add(t);   // ueber der linken Schulter, Tasche an der Huefte (Laenge nach vorne)
    const sh = V(-0.2, 0.62, 0), vo = V(-0.36, -0.12 + H * 0.8, -0.26), hi = V(-0.36, -0.12 + H * 0.8, 0.38); band(vo, V(-0.25, 0.5, -0.16)); band(V(-0.25, 0.5, -0.16), sh); band(sh, V(-0.25, 0.5, 0.15)); band(V(-0.25, 0.5, 0.15), hi); }
  U.rumpf.add(g); U.taschG = g; }

// ---- Beute am Boden (N21 "Aufnehmen mit Kreis" fuer Geld und Gold; 2026-11-19): beuteAdd(pos, id, n) legt ein 3D-Modell (Geldbuendel bzw. Goldbarren) hin; darauf zielen
// (bis 3 m, Bildmitte) und linke Maus halten: Kreis 0,6 s, dann ins Inventar (invAdd). Zum Beispiel beim Aufsprengen eines Geldtransporters (gotham-bus.js).
const BEUTE = { welt: [], hold: null, rc: new THREE.Raycaster() };
function beuteAdd(pos, id, n = 1) { const g = new THREE.Group();
  if (id === "goldbarren") { const m = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.1), new THREE.MeshStandardMaterial({ color: 0xe0b03a, metalness: 0.9, roughness: 0.25, emissive: 0x3a2a08 })); m.position.y = 0.03; g.add(m); }
  else { const m = typeof HAND3D !== "undefined" && HAND3D["geld-bar"] ? HAND3D["geld-bar"]() : new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.07), new THREE.MeshStandardMaterial({ color: 0x9ccf8a })); m.rotation.set(0, 0, 0); m.position.set(0, 0.02, 0); m.scale.setScalar(1.3); g.add(m); }
  g.position.copy(pos); g.rotation.y = Math.random() * 6.28; g.userData.beute = { id, n }; g.userData.dynamic = true; scene.add(g); BEUTE.welt.push(g); return g; }
function beuteZiel(n = null) { if (!BEUTE.welt.length) return null; BEUTE.rc.setFromCamera(n || { x: 0, y: 0 }, camera); BEUTE.rc.far = typeof griffWeite === "function" ? griffWeite(3.2) : 3.2; const h = BEUTE.rc.intersectObjects(BEUTE.welt, true)[0]; if (!h) return null; let o = h.object; while (o && !o.userData.beute) o = o.parent; return o; }
function beuteStep(dt) { const H = BEUTE.hold; if (!H) return; if (beuteZiel(H.n) !== H.g) { H.el.hidden = true; BEUTE.hold = null; return; } H.t += dt; H.el.querySelector(".hr-fg").style.strokeDashoffset = String(100 - Math.min(100, H.t / 0.6 * 100));
  if (H.t < 0.6) return; H.el.hidden = true; BEUTE.hold = null; const B = H.g.userData.beute, put = invAdd(B.id, B.n); if (!put) return toast("Kein Platz im Inventar");
  if (put < B.n) { B.n -= put; toast(INV_ITEMS[B.id].name + " × " + put + " aufgenommen (kein Platz für den Rest)"); return; } scene.remove(H.g); BEUTE.welt.splice(BEUTE.welt.indexOf(H.g), 1); toast(B.id === "bargeld" ? B.n.toLocaleString("de-CH") + " $ Bargeld aufgenommen" : INV_ITEMS[B.id].name + (B.n > 1 ? " × " + B.n : "") + " aufgenommen"); }
addEventListener("mousedown", e => { if (e.button !== 0 || !document.pointerLockElement || (typeof onFoot === "function" && !onFoot()) || (typeof weaponHeld === "function" && weaponHeld()) || KOFFER.hold) return; const g = beuteZiel(); if (g) beuteHoldStart(g); }, true);
function beuteHoldStart(g, n = null) { const el = holdRingEl(); el.querySelector("span").textContent = "Aufnehmen …"; el.hidden = false; BEUTE.hold = { g, n, t: 0, el }; }
// Handy: Finger ruhig auf dem Koffer, der Tasche oder der Beute halten, gleicher Kreis wie mit der Maus (Review 2026-12-24: am Handy konnte man nichts aufnehmen)
{ let T = null; const aus = e => { if (!T || e.pointerId !== T.id) return; T = null; if (KOFFER.hold) kofferHoldEnd(false); if (BEUTE.hold) { BEUTE.hold.el.hidden = true; BEUTE.hold = null; } };
  renderer.domElement.addEventListener("pointerdown", e => { if (e.pointerType !== "touch" || T || KOFFER.hold || BEUTE.hold || (typeof onFoot === "function" && !onFoot()) || (typeof weaponHeld === "function" && weaponHeld())) return; const r = renderer.domElement.getBoundingClientRect(), n = { x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, W = kofferZiel(n), g = W ? null : beuteZiel(n); if (!W && !g) return; T = { id: e.pointerId, x: e.clientX, y: e.clientY }; W ? kofferHoldStart(W, n) : beuteHoldStart(g, n); });
  addEventListener("pointermove", e => { if (T && e.pointerId === T.id && Math.hypot(e.clientX - T.x, e.clientY - T.y) > 14) aus(e); }); for (const t of ["pointerup", "pointercancel"]) addEventListener(t, aus); }
addEventListener("mouseup", e => { if (e.button === 0 && BEUTE.hold) { BEUTE.hold.el.hidden = true; BEUTE.hold = null; } });
