// Batverse – verlorener Grafikkontext (Review 2026-12-24, E8)
// Nimmt das System dem Browser die Grafikkarte weg (Treiber neu gestartet, zu viele Fenster, Ruhezustand), blieb das Bild fuer immer stehen. Jetzt wird der Stand gesichert und ein
// Hinweis gezeigt. three.js legt nach der Rueckgabe Netze, Texturen und Programme selbst neu an, nur die vorgerechneten Spiegelungen (mbUmgebung, gbEnv) muessen neu gerechnet und in
// die Materialien gesetzt werden. Kommt die Karte nicht zurueck, hilft "Seite neu laden" ("Weiter, wo du warst" setzt einen an dieselbe Stelle). Am Handy sind Punktdaten der Strassen
// nach dem Hochladen freigegeben (gsplit in gotham-gelaende.js), dort laedt die Seite von selbst neu. Spiel und Werkstatt.
"use strict";
function spiegelungNeu() { const W = new Map();
  if (typeof MB_ENV !== "undefined" && MB_ENV.has(renderer)) { const E = MB_ENV.get(renderer); for (const art of Object.keys(E)) { const alt = E[art]; delete E[art]; W.set(alt, mbUmgebung(renderer, art)); } }
  if (typeof GB !== "undefined" && GB.env) { const alt = GB.env; GB.env = null; W.set(alt, gbEnv()); }
  if (!W.size) return; const setz = m => { if (m && m.envMap && W.has(m.envMap)) { m.envMap = W.get(m.envMap); m.needsUpdate = true; } };
  scene.traverse(o => [].concat(o.material || []).forEach(setz)); if (typeof GB !== "undefined") for (const m of GB.m.values()) setz(m); }
{ let box = null; const C = renderer.domElement;
  C.addEventListener("webglcontextlost", e => { e.preventDefault(); if (typeof standSave === "function") try { standSave(false); } catch (q) {} if (box) return;
    box = document.createElement("div"); box.id = "kontext-weg"; box.setAttribute("role", "alert");
    box.style.cssText = "position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:rgba(8,10,14,.82);color:#e9e3cf;font:600 1rem/1.5 system-ui,sans-serif;text-align:center;padding:24px";
    box.innerHTML = "<div><p>Die Verbindung zur Grafikkarte ist unterbrochen.<br>Sie wird wiederhergestellt …</p><button type=\"button\" style=\"margin-top:12px;padding:10px 18px;border:0;border-radius:10px;background:#ffd43b;color:#183153;font:800 1rem system-ui,sans-serif;cursor:pointer\">Seite neu laden</button></div>";
    box.querySelector("button").addEventListener("click", () => location.reload()); document.body.appendChild(box); if (document.pointerLockElement) document.exitPointerLock(); });
  const leer = a => a && a.isBufferAttribute && !a.array;
  C.addEventListener("webglcontextrestored", () => { let weg = false; scene.traverse(o => { const g = o.geometry; if (g && !weg && (leer(g.index) || Object.values(g.attributes).some(leer))) weg = true; }); if (weg) return location.reload();
    try { spiegelungNeu(); } catch (q) { console.error("Spiegelung nach Kontextverlust:", q); } renderer.shadowMap.needsUpdate = true; if (box) { box.remove(); box = null; } if (typeof toast === "function") toast("Grafik wiederhergestellt"); }); }
