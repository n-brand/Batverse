// Batverse – Schnellboot, U-Boot, Laufsteg und Schwimmsteg im Hoehlensee (Nicolas 2026-11-16, Phase 7: "Schnellboot und U-Boot", Liegeplatz "am Steg im See")
// Klassisches Skript nach fahrzeuge/boot.js (BOATS, BOAT_BLOCKS) und gotham/gotham-schiffe.js (shipHull, shipRBox, shipMat: Rumpf als Loft, Regel fuer Schiffe).
// - Laufsteg: verlaengert den linken Arm des U-Stegs nach Osten und biegt nach Sueden zu einem Schwimmsteg (16 x 1,5 m) mitten im See; begehbar (solids).
// - Schnellboot (8 m, schwarz mit Goldstreifen, zwei Aussenborder) neben dem Laufsteg (Verlaengerung des linken Arms), Bug nach Sueden zum offenen See; schnell (24 m/s), wendig.
// - U-Boot (16 m, Durchmesser 3 m, Turm, Tiefenruder, Kreuzleitwerk, Schraube) aufgetaucht suedlich des Schwimmstegs. Taucht bis knapp ueber den Grund
//   (12 m Wasser, Grund -46): Leertaste hoch, C runter; getaucht hoechstens 7 m/s, unter Stegen und Schwimmsteg durch. Aussteigen nur aufgetaucht.
// - Stege (U-Steg, Laufsteg, Schwimmsteg) sperren jetzt alle Boote (BOAT_BLOCKS); vorher fuhr das Boot durch den U-Steg.
"use strict";
{
  const STEG = SEA_Y + 0.5, Y0 = SEA_Y - 0.6;
  const plankT = canvasTex(128, 128, (c, w, h) => { c.fillStyle = "#6b5236"; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#735a3c" : "#63492f"; c.fillRect(0, i * 16, w, 15); c.fillStyle = "#3e2e1e"; c.fillRect(0, i * 16 + 15, w, 1); } });
  plankT.wrapS = plankT.wrapT = THREE.RepeatWrapping;
  const woodM = new THREE.MeshStandardMaterial({ map: plankT, roughness: 0.85 }), floatM = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.7 }), ironM = new THREE.MeshStandardMaterial({ color: 0x2a2c30, metalness: 0.6, roughness: 0.4 });
  const deck = (x0, x1, z0, z1) => { const w = x1 - x0, d = z1 - z0, g = new THREE.BoxGeometry(w, 0.18, d), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 2, uv.getY(i) * d / 2);
    const m = new THREE.Mesh(g, woodM); m.position.set((x0 + x1) / 2, STEG - 0.09, (z0 + z1) / 2); m.receiveShadow = m.castShadow = true; m.userData.noLift = true; scene.add(m);
    const f = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 0.5, d - 0.3), floatM); f.position.set((x0 + x1) / 2, STEG - 0.42, (z0 + z1) / 2); f.userData.noLift = true; scene.add(f);   // Schwimmkoerper
    solids.push({ x0, x1, z0, z1, y0: Y0, y1: STEG, on: true }); BOAT_BLOCKS.push({ x0: x0 - 0.3, x1: x1 + 0.3, z0: z0 - 0.3, z1: z1 + 0.3, deep: 0.7 }); };
  // U-Steg (B4, hoehle-unten.js) als Sperre fuer Boote: Querbalken, linker Arm, rechter Block (Weltkoordinaten aus der Hoehlenkarte)
  for (const [x0, x1, z0, z1] of [[-23, -21.9, 21.3, 28.7], [-23, -16.2, 27.2, 28.7], [-21.9, -18.2, 21.3, 23]]) BOAT_BLOCKS.push({ x0: x0 - 0.3, x1: x1 + 0.3, z0: z0 - 0.3, z1: z1 + 0.3, deep: 2 });
  deck(-16.2, -4.5, 27.2, 28.7);                                            // Laufsteg nach Osten (verlaengert den linken Arm)
  deck(-6, -4.5, 28.7, 33);                                                 // nach Sueden
  deck(-6, 10, 33, 34.5);                                                   // Schwimmsteg
  for (const [x, z] of [[-4.9, 34.1], [2, 34.1], [9.4, 34.1]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.5, 10), ironM); p.position.set(x, STEG + 0.25, z); p.userData.noLift = true; scene.add(p); circles.push([x, z, 0.2, STEG + 0.5]); }   // Poller
  for (const [x, z] of [[-5.25, 28.9], [9.6, 33.3]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.4, 8), ironM); l.position.set(x, STEG + 1.2, z); l.userData.noLift = true; scene.add(l);
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.26), mat.glowOrange); k.position.set(x, STEG + 2.5, z); k.userData.noLift = true; scene.add(k); circles.push([x, z, 0.12, STEG + 2.4]); }
  { const L = new THREE.PointLight(0xffd59a, 0, 22, 1.6); L.position.set(2, STEG + 4, 33.8); L.userData.I = 24; scene.add(L); caveLights.push(L); }

  // Bauplaene: bauSchnellboot, bauUBoot (boote-bau.js, auch in der Werkstatt)
  const add = (name, g, x, z, h, spec, y) => { g.position.set(x, y ?? SEA_Y, z); g.rotation.y = h; g.userData.dynamic = true; g.userData.noLift = true; scene.add(g);
    const b = { name, g, x, z, h, v: 0, on: false, y: y ?? SEA_Y, spec, home: { x, z, h, y: y ?? SEA_Y } }; BOATS.push(b); return b; };
  add("Schnellboot", bauSchnellboot(), -11, 33.6, Math.PI, { name: "Schnellboot", max: 24, acc: 9, rev: 4, turn: 1.25, enter: 4.5, trim: 0.14, camD: 9, camH: 1.6, seat: [0.6, 0.9], engine: "Boot",
    hull: [[0, -4], [0, 3.8], [-1.15, -1.5], [1.15, -1.5], [-1.15, 3.5], [1.15, 3.5]] });
  { const S = bauUBoot(), top = SEA_Y - 0.35, b = add("U-Boot", S.g, 2, 36.4, -Math.PI / 2, { name: "U-Boot", max: 10, acc: 3, rev: 2, turn: 0.55, enter: 6, trim: 0.03, rock: 0.4, camD: 17, camH: 3, seat: [1.6, 3.2], engine: "Boot", exitR: 2,
      hull: [[0, -7.6], [0, 7.8], [-1.5, -4], [1.5, -4], [-1.5, 4], [1.5, 4], [-1.5, 0], [1.5, 0]], sub: { r: 1.5, top, climb: 1.4, vUnder: 7 } }, top);
    b.spin = dt => { S.prop.rotation.z += dt * b.v * 1.2; }; }
}
