// Realistisches Casino in der Werkstatt (Nicolas 2026-11-18, N31: "Neues, realistisches Casino in der Werkstatt nach Recherche echter Casinos (Groesse, Aufteilung, Aussehen)").
// Klassisches Skript nach gotham-shim.js (dkAdd, gates), spielautomat-modell.js, ../js/ui/casino-spiele.js und bankautomat.js. Halle 64 x 44 m, 5,5 m hoch, Mitte bei x 0 / z 240,
// Eingang vorne (-z, zur Strecke). Aufteilung nach typischen Merkmalen echter Casinos (Wissensstand, nicht nachrecherchiert): Eingang mit Sicherheitspult und Bankautomaten;
// Automatenfeld auf ca. zwei Dritteln der Flaeche in Reihen (links und rechts); Tischspiel-Bereich ("Pit") in der Mitte um ein Aufsichtspult (Roulette, Blackjack, Craps, Baccarat);
// abgetrennter High-Limit-Raum mit Glaswand; Kasse ("Cage") hinten in der Mitte (man geht durch den Saal); Bar hinten links, kleine Buehne davor; Toiletten vorne rechts;
// keine Fenster und Uhren, gemusterter Teppich, niedrige Decke mit vielen Einbauleuchten, Kronleuchter ueber dem Pit, Kamerakuppeln ("eye in the sky").
// Die Decke ist nur von innen sichtbar (von oben schaut man hinein). Kollision ueber dkAdd (Waende, Tische, Theken, Automatenreihen), Rechtsklick-Ziele ueber gates.
// Seit 2026-11-23 gebaut von ../js/gotham/casino-v2.js (gemeinsam mit dem Spiel), hier nur aufgestellt.
const CASINO2 = { x: 0, z: 0, y: 0, rot: 0, W: 58, D: 44, H: 5.5, g: null };
function wkCasino2() { const vor = new Set(scene.children); buildCasino2(CASINO2); const g = new THREE.Group(); for (const o of [...scene.children]) if (!vor.has(o) && !o.userData.platte && !o.isLight) g.add(o);
  return { g, schritt: () => { if (typeof casinoStep === "function") casinoStep(); }, mitte: [0, 0], breit: 64, sicht: { ziel: [0, 1, 0], breite: 70, von: [0.45, 0.85, -1], licht: 46 }, fuss: { x: 0, y: 0.05, z: -26, yaw: Math.PI }, text: "Halle 58 x 44 m, 5,5 m hoch: Automatenfeld, Pit mit Roulette, Blackjack und Craps, High-Limit-Raum, Kasse, Bar, Toiletten. Eingang vorne." }; }
