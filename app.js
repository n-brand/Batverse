// Batverse – App (PWA): Offline-Dienst anmelden (sw.js), Stand zeigen, ohne Netz die reinen Online-Bereiche ausgrauen. In Uebersicht, Katalog und Showroom geladen.
// Auf dem eigenen Rechner (localhost) nur mit ?sw, sonst saehe man beim Entwickeln alte Dateien
"use strict";
{ const hier = document.currentScript.src, wurzel = document.documentElement, netz = () => wurzel.classList.toggle("offline", !navigator.onLine); netz(); addEventListener("online", netz); addEventListener("offline", netz);
  const lokal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !new URLSearchParams(location.search).has("sw"), alsApp = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  if ("serviceWorker" in navigator && !lokal) { const S = navigator.serviceWorker, stand = t => { const o = document.getElementById("app-stand"); if (o) { o.textContent = t; o.hidden = !t; } };
    S.addEventListener("message", e => { const m = e.data || {}; if (m.art === "bilder" && alsApp) stand(m.da < m.alle ? "Offline-Speicher: " + Math.round(m.da / m.alle * 100) + " %" : "Offline bereit");
      // neue Fassung im Hintergrund geladen: kurz nach dem Oeffnen einmal von selbst neu laden, spaeter nicht mehr stoeren
      if (m.art === "neu" && performance.now() < 9000) { let vor = 0; try { vor = +sessionStorage.getItem("bv-neu") || 0; sessionStorage.setItem("bv-neu", Date.now()); } catch (x) { return; } if (Date.now() - vor > 60000) setTimeout(() => location.reload(), 700); } });
    addEventListener("load", () => S.register(new URL("sw.js", hier)).then(() => S.ready).then(r => { if (alsApp) { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); r.active.postMessage("bilder"); } }).catch(e => console.warn("Offline-Dienst:", e))); } }
