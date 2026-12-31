// Batverse – Laufsteg und Schwimmsteg im Hoehlensee (Nicolas 2026-11-16). Verlaengert den linken Arm des U-Stegs (hoehle-unten.js) nach Osten und biegt nach Sueden
// zu einem Schwimmsteg (16 x 1,5 m) mitten im See; begehbar (solids). Die Boote dazu sind seit 2026-12-31 in der Werkstatt von random (N158).
"use strict";
{
  const STEG = SEA_Y + 0.5, Y0 = SEA_Y - 0.6;
  const plankT = canvasTex(128, 128, (c, w, h) => { c.fillStyle = "#6b5236"; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#735a3c" : "#63492f"; c.fillRect(0, i * 16, w, 15); c.fillStyle = "#3e2e1e"; c.fillRect(0, i * 16 + 15, w, 1); } });
  plankT.wrapS = plankT.wrapT = THREE.RepeatWrapping;
  const woodM = new THREE.MeshStandardMaterial({ map: plankT, roughness: 0.85 }), floatM = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.7 }), ironM = new THREE.MeshStandardMaterial({ color: 0x2a2c30, metalness: 0.6, roughness: 0.4 });
  const deck = (x0, x1, z0, z1) => { const w = x1 - x0, d = z1 - z0, g = new THREE.BoxGeometry(w, 0.18, d), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 2, uv.getY(i) * d / 2);
    const m = new THREE.Mesh(g, woodM); m.position.set((x0 + x1) / 2, STEG - 0.09, (z0 + z1) / 2); m.receiveShadow = m.castShadow = true; m.userData.noLift = true; scene.add(m);
    const f = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 0.5, d - 0.3), floatM); f.position.set((x0 + x1) / 2, STEG - 0.42, (z0 + z1) / 2); f.userData.noLift = true; scene.add(f);   // Schwimmkoerper
    solids.push({ x0, x1, z0, z1, y0: Y0, y1: STEG, on: true }); };
  deck(-16.2, -4.5, 27.2, 28.7);                                            // Laufsteg nach Osten (verlaengert den linken Arm)
  deck(-6, -4.5, 28.7, 33);                                                 // nach Sueden
  deck(-6, 10, 33, 34.5);                                                   // Schwimmsteg
  for (const [x, z] of [[-4.9, 34.1], [2, 34.1], [9.4, 34.1]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.5, 10), ironM); p.position.set(x, STEG + 0.25, z); p.userData.noLift = true; scene.add(p); circles.push([x, z, 0.2, STEG + 0.5]); }   // Poller
  for (const [x, z] of [[-5.25, 28.9], [9.6, 33.3]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.4, 8), ironM); l.position.set(x, STEG + 1.2, z); l.userData.noLift = true; scene.add(l);
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.26), mat.glowOrange); k.position.set(x, STEG + 2.5, z); k.userData.noLift = true; scene.add(k); circles.push([x, z, 0.12, STEG + 2.4]); }
  { const L = new THREE.PointLight(0xffd59a, 0, 22, 1.6); L.position.set(2, STEG + 4, 33.8); L.userData.I = 24; scene.add(L); caveLights.push(L); }
}
