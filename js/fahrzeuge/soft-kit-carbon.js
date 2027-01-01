// Batverse – Sichtcarbon des Mansory Soft Kit: fein gewebt (Leinwandbindung, Faden 1,6 mm, abgelesen auf den Fotos 09 und 16) unter glaenzendem Klarlack. Ein Stoff fuer alle Teile: t.W.carbon (js/fahrzeuge/soft-kit.js).
// Klassisches Skript nach soft-kit-masse.js. Das Gewebe rechnet der Werkstoff selbst aus der Lage am Bauteil (Meter), ohne Bild und ohne UV: ueberall gleich gross, nirgends gezogen. Aus der Ferne blendet es in den Mittelwert ueber, darum flimmert nichts.
"use strict";
// Spiegelung: dunkler Raum, oben gedaempft hell, drei weiche Leuchtfelder (der Showroom setzt seine eigene)
const sokRaum = () => rvrSpiegelung("softkit-carbon", (a, e, feld) => e > 0 ? lerp(0.03, 0.3, sst(8, 80, e)) + 0.2 * (feld(a, e, 40, 50, 60, 26) + feld(a, e, 160, 50, 60, 26) + feld(a, e, 280, 50, 60, 26)) : lerp(0.03, 0.012, -e / 90));
// faden = Fadenbreite in m, klar = Staerke des Klarlacks, dreh = Lage des Gewebes (rad), dunkel und hell = Farbe zwischen und auf den Faeden, tief = wie stark sich die Faeden woelben, oben und seite = wie viel Umgebung Flaechen zurueckwerfen, die in den Himmel bzw. zur Seite spiegeln
function sokCarbon({ faden = 0.0016, dreh = 0.5, dunkel = 0.008, hell = 0.046, tief = 0.42, oben = 1.7, seite = 1, env = 0.9, klar = 1 } = {}) { const z = v => v.toFixed(5), m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.4, clearcoat: klar, clearcoatRoughness: 0.04, ior: 1.5, envMap: sokRaum(), envMapIntensity: env }); Object.assign(m.userData, { env0: env, carbon: 1 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSkP; varying vec3 vSkN;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSkP = position; vSkN = normal;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
uniform mat3 normalMatrix; varying vec3 vSkP; varying vec3 vSkN; vec3 skU; vec3 skV; vec2 skT; float skH; float skNah;
// ein Faden: gewoelbt quer zum Faden, taucht an beiden Enden unter den naechsten; kette und schuss = Richtungen, v = Blick. Beide Lagen glaenzen verschieden, je nachdem wie man auf die Fasern schaut
void skWeb(vec2 p, vec3 v) { vec2 c = floor(p), f = (p - c) * 2.0 - 1.0; bool k = mod(c.x + c.y, 2.0) < 0.5; vec2 q = k ? f : f.yx; float r = sqrt(max(0.0, 1.0 - q.x * q.x)), l = 1.0 - 0.62 * q.y * q.y, g = abs(dot(v, k ? skV : skU)); skH = r * l * mix(1.0, 0.42, smoothstep(0.05, 0.75, g)); vec2 t = vec2(q.x * 0.62, q.y * 0.8); skT = k ? t : t.yx; }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
{ vec3 a = abs(normalize(vSkN)); vec2 p; if (a.y >= a.x && a.y >= a.z) { p = vSkP.xz; skU = vec3(1.0, 0.0, 0.0); skV = vec3(0.0, 0.0, 1.0); } else if (a.x >= a.z) { p = vSkP.zy; skU = vec3(0.0, 0.0, 1.0); skV = vec3(0.0, 1.0, 0.0); } else { p = vSkP.xy; skU = vec3(1.0, 0.0, 0.0); skV = vec3(0.0, 1.0, 0.0); }
mat2 R = mat2(${z(Math.cos(dreh))}, ${z(-Math.sin(dreh))}, ${z(Math.sin(dreh))}, ${z(Math.cos(dreh))}); vec3 u = skU * R[0][0] + skV * R[1][0], w = skU * R[0][1] + skV * R[1][1]; skU = normalize(normalMatrix * u); skV = normalize(normalMatrix * w);
p = (R * p) / ${z(faden)}; vec2 d = fwidth(p); skNah = 1.0 - smoothstep(0.24, 0.62, max(d.x, d.y)); skWeb(p, normalize(vViewPosition)); skH = mix(0.5, skH, skNah); skT *= skNah; diffuseColor.rgb *= mix(${z(dunkel)}, ${z(hell)}, skH); }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(0.62, 0.36, skH);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\nnormal = normalize(normal + (skU * skT.x + skV * skT.y) * ${z(tief)});`)
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.specularColor = vec3(mix(0.02, 0.075, skH)); material.specularF90 = mix(0.15, 0.5, skH); material.clearcoatF90 = 0.42;")
      .replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>
{ float h = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix).y, c = inverseTransformDirection(reflect(-geometryViewDir, geometryClearcoatNormal), viewMatrix).y; radiance *= mix(${z(seite)}, ${z(oben)}, smoothstep(0.1, 0.85, h)); clearcoatRadiance *= mix(${z(seite)}, ${z(oben)}, smoothstep(0.1, 0.85, c)); }`); };
  m.customProgramCacheKey = () => "sok" + [faden, dreh, dunkel, hell, tief, oben, seite].join(); return m; }
