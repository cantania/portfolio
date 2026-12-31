/* Funciones compartidas por la portada y las páginas de sección */

const COLORS = { vfx: "#ff3d7f", anim: "#36e4ff", game: "#b6ff3b" };
const LABELS = { vfx: "VFX", anim: "Animation", game: "Videogames" };
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FIREFOX_BROWSER = /firefox|fxios/i.test(navigator.userAgent);
if (FIREFOX_BROWSER) document.documentElement.classList.add("firefox-css-glow");
const FIREFOX_DEBUG = window.top === window && FIREFOX_BROWSER &&
  new URLSearchParams(location.search).get("dbg") === "1";   // el panel solo sale con ?dbg=1
// Firefox: en las secciones se usa WebGL (plano al hacer scroll, curvo al parar); la portada, filtro SVG
const SECTION_PAGE = !!(document.body && document.body.dataset.cat);
function fxEnabled(name) {
  if (window.portfolioDebug) return window.portfolioDebug.enabled(name);
  return !(FIREFOX_BROWSER && (name === "scroll" || (name === "webgl" && !SECTION_PAGE)));
}
if (FIREFOX_DEBUG) {
  const debugScript = document.createElement("script");
  debugScript.src = "firefox-debug.js";
  document.head.append(debugScript);
}

// ---------- Texturas de ruido ----------
// El mismo ruido orgánico de siempre (feTurbulence de SVG), pero pintado UNA vez en un
// canvas y guardado como PNG: --noise (grano dentro de las letras) y --grain-img (grano de
// toda la pantalla). Así el navegador no recalcula el filtro SVG en cada repintado
(function makeNoiseTextures() {
  const svg = (size, freq, octaves, extra = "") => "data:image/svg+xml," + encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'><filter id='n'>` +
    `<feTurbulence type='fractalNoise' baseFrequency='${freq}' numOctaves='${octaves}' stitchTiles='stitch'/>${extra}` +
    `</filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`);
  // fade: cuánto se aclara el ruido hacia blanco (0,25 = 25 % menos de contraste)
  const bake = (cssVar, size, src, fade = 0) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      if (fade) { ctx.globalAlpha = fade; ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, size, size); }
      try { document.documentElement.style.setProperty(cssVar, `url(${c.toDataURL()})`); }
      catch (e) { document.documentElement.style.setProperty(cssVar, `url("${src}")`); }
    };
    img.src = src;
  };
  bake("--noise", 160, svg(160, 1.1, 2, "<feColorMatrix type='saturate' values='0'/>"), SECTION_PAGE ? .25 : .625); // grano de las letras (portada: la mitad)
  bake("--grain-img", 200, svg(200, .9, 3));
  if (FIREFOX_BROWSER) {
    // Texturas nativas: ruido visible sin renderizador WebGL ni filtros SVG de ruido en vivo.
    const noise = document.createElement("canvas");
    noise.width = noise.height = 160;
    const ctx = noise.getContext("2d");
    const data = ctx.createImageData(160, 160);
    for (let i = 0; i < data.data.length; i += 4) {
      const value = Math.random() < .5 ? 0 : 255;
      data.data[i] = data.data[i + 1] = data.data[i + 2] = value;
      data.data[i + 3] = Math.round(Math.random() * 255);
    }
    ctx.putImageData(data, 0, 0);
    document.documentElement.style.setProperty("--firefox-grain-img", `url(${noise.toDataURL()})`);
    for (let i = 0; i < data.data.length; i += 4) {
      const value = SECTION_PAGE ? 80 + Math.round(Math.random() * 175) : 168 + Math.round(Math.random() * 87);
      data.data[i] = data.data[i + 1] = data.data[i + 2] = value;
      data.data[i + 3] = 255;
    }
    ctx.putImageData(data, 0, 0);
    document.documentElement.style.setProperty("--firefox-text-noise", `url(${noise.toDataURL()})`);
  }
})();

// ---------- Pantalla de TV de tubo (ojo de pez) ----------
// En escritorio toda la página va dentro de .crt, que se deforma con un filtro SVG
// (distorsión de barril, como un tubo de rayos catódicos); el scroll pasa a .crt-scroll.
// Lo que se añade después a la página debe ir en screenRoot() para que también se deforme.
const CRT_ON = true;
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) || new URLSearchParams(location.search).get("fx") === "curve";
const CRT_K = .0975; // Barrel distortion strength (0 = flat).
const CRT_ZOOM = 1 + CRT_K * 1.6; // amplía para que los bordes no queden vacíos al curvar

// Firefox pinta sin aceleración varios de los efectos (texto recortado con textura, mezclas,
// sombras de color) y la web va muy lenta: allí se usa una versión aligerada de esos efectos,
// pero con el ojo de pez. Si aun así va a menos de 24 fps, el ojo de pez se desactiva solo.
// Para comparar en cualquier navegador: ?fx=lite fuerza el modo ligero total (sin ojo de pez),
// ?fx=full lo evita y ?fx=nofish deja los efectos de Firefox pero sin ojo de pez
const FX = new URLSearchParams(location.search).get("fx");
const FX_LITE = FX === "lite";
// PRUEBA: Firefox va igual que Chrome (filtro SVG del ojo de pez, scroll nativo, todos los efectos).
// Para volver a la versión de Firefox con WebGL (curve.js), poner FF_AS_CHROME = false
const FF_AS_CHROME = false;
const IS_FIREFOX = FX_LITE || FX === "nofish" || (!FF_AS_CHROME && FX !== "full" && /firefox/i.test(navigator.userAgent));
if (IS_FIREFOX) document.documentElement.classList.add("ff", "lite");
// iPhone/iPad: pantalla curva siempre (curve.js), con scroll nativo, más curva y viñeta negra
const IPHONE = IOS && !IS_FIREFOX;
if (IPHONE) document.documentElement.classList.add("iphone");

// Móvil: los clips silenciados (collage, portada, tarjetas) usan su versión ligera de video/m/
// (960 px de ancho, sin audio, ~1,2 Mbps). Los vídeos del proyecto con sonido siguen siendo los originales
const MOBILE_VIDS = new Set(["vfx", "animation", "videogames", "garfield-movie", "heartsteel", "subway-surfers-2",
  "captain-kit-0160", "captain-kit-0162", "pepsi-where-theres-a-ball", "la-bola-negra-clip", "fury-vs-usyk", "here",
  "nerf", "pepsi-football-nation", "el-corte-ingles-2024-clip", "el-corte-ingles-2025-clip", "mcdonalds-uae-clip",
  "king-salman-gate-clip", "f1-williams-clip", "gatorade-clip", "powerade-clip",
  ...["02", "03", "05", "11", "13", "14"].map(n => "la-bola-negra-bd-" + n),
  ...["01", "02", "03", "05", "06", "07", "08"].map(n => "here-bd-" + n)]);
const IS_TOUCH = matchMedia("(hover: none)").matches;
function mv(src) {
  // también en Firefox: allí los vídeos se descodifican a menudo por CPU, y los ligeros cuestan la mitad
  if (!(IS_TOUCH || IS_FIREFOX) || !src) return src;
  const m = /^video\/([^/]+)\.mp4$/.exec(src);
  return m && MOBILE_VIDS.has(m[1]) ? `video/m/${m[1]}.mp4` : src;
}
// Pantalla curva con WebGL (curve.js): iPhone/iPad y Firefox, donde el filtro SVG no sirve o va lento
const CURVE = IOS || (IS_FIREFOX && FX !== "nofish" && FX !== "lite");

// Quita solo el ojo de pez (la parte más pesada de la pantalla de TV)
function disableFisheye() {
  const crt = document.querySelector(".crt");
  if (crt) crt.style.filter = "none";
}

// Modo ligero: sin ojo de pez, sin aberración en los títulos y con el grano más simple.
// Se activa en los navegadores que no llegan a una velocidad mínima
function enableLite() {
  document.documentElement.classList.add("lite");
  disableFisheye();
}

const screenRoot = () => document.querySelector(".crt-scroll") || document.body;
const scroller = () => document.querySelector(".crt-scroll") || document.documentElement;

// Firefox arranca sobre HTML. El renderizador solo se carga si se activa en el panel.
function initCurveRenderer() {
  if (!document.documentElement.classList.contains("curve")) return;
  function load() {
    if (!fxEnabled("webgl") || window.__curveRendererReady || window.__curveRendererLoading) return;
    window.__curveRendererLoading = true;
    const script = document.createElement("script");
    script.src = "curve.js";
    script.onload = script.onerror = () => { window.__curveRendererLoading = false; };
    document.body.append(script);
  }
  addEventListener("fxdebugchange", load);
  load();
}

function initFirefoxSVG(crt) {
  function apply() {
    const on = !fxEnabled("webgl") && fxEnabled("svgcurve");
    if (on) createBarrelFilter();
    crt.style.filter = on ? "url(#crt-barrel)" : "none";
    document.documentElement.classList.toggle("firefox-svg", on);
  }
  addEventListener("fxdebugchange", apply);
  apply();
}

function initCRT() {
  if (!CRT_ON || document.querySelector(".crt")) return;

  // Marco: esquinas redondeadas, sombra interior, brillo del cristal y líneas de escaneo
  const frame = document.createElement("div");
  frame.className = "crt-frame";
  frame.setAttribute("aria-hidden", "true");
  document.body.append(frame);

  if (FX_LITE) { enableLite(); return; } // ?fx=lite: solo el marco, sin deformar la página

  const crt = document.createElement("div");
  crt.className = "crt";
  const scroll = document.createElement("div");
  scroll.className = "crt-scroll";
  // Mueve el contenido dentro de la pantalla. El cursor y el modal se quedan fuera
  // (sin deformar) para que lo que se ve coincida exactamente con dónde se hace clic
  // Firefox: el grano va fuera de la capa con el filtro SVG del ojo de pez; dentro, Firefox anima el
  // movimiento en la tarjeta gráfica pero no vuelve a pintar el filtro, y el grano se veía congelado
  const keepOut = n => n.nodeName === "SCRIPT" ||
    (n.matches && n.matches(".cursor, .modal, .keep-out, .grain"));
  [...document.body.childNodes].forEach(n => { if (!keepOut(n)) scroll.append(n); });
  crt.append(scroll);
  document.body.prepend(crt);
  document.documentElement.classList.add("crt-on");

  // iPhone/iPad: WebKit no aplica el filtro de desplazamiento a contenido HTML, así que
  // la curvatura se simula inclinando en 3D cada pieza según su posición (ver section.js)
  if (CURVE) {
    document.documentElement.classList.add("curve");
    crt.style.filter = "none";
    if (FIREFOX_BROWSER) initFirefoxSVG(crt);
    return;
  }

  createBarrelFilter();

  if (FX === "nofish") disableFisheye();

  if (FX === "full") return;
  if (IS_FIREFOX) fishAdaptive(); else lowFpsGuard();
}

function createBarrelFilter() {
  if (document.getElementById("crt-barrel")) return;
  // Filtro SVG con el mapa de desplazamiento
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "crt-defs");
  svg.innerHTML = `<filter id="crt-barrel" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse"
      color-interpolation-filters="sRGB" x="0" y="0">
      <feImage result="map" preserveAspectRatio="none" x="0" y="0" />
      <feDisplacementMap in="SourceGraphic" in2="map" xChannelSelector="R" yChannelSelector="G" />
    </filter>`;
  document.body.append(svg);

  const filter = svg.querySelector("filter");
  const img = svg.querySelector("feImage");
  const disp = svg.querySelector("feDisplacementMap");

  // Mapa: cada píxel toma el color del punto uv · (1 + k·r²) / zoom, así el centro se ve
  // abombado, los bordes se comprimen y el zoom evita que en los lados quede hueco
  function build() {
    const W = innerWidth, H = innerHeight, N = 256;
    const offs = new Float32Array(N * N * 2);
    let max = 1;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = i / (N - 1) * 2 - 1, v = j / (N - 1) * 2 - 1;
      const f = (1 + CRT_K * (u * u + v * v)) / CRT_ZOOM - 1;
      const dx = u * f * W / 2, dy = v * f * H / 2;
      offs[(j * N + i) * 2] = dx; offs[(j * N + i) * 2 + 1] = dy;
      max = Math.max(max, Math.abs(dx), Math.abs(dy));
    }
    const S = max * 2;
    const c = document.createElement("canvas");
    c.width = c.height = N;
    const ctx = c.getContext("2d");
    const data = ctx.createImageData(N, N);
    for (let k = 0; k < N * N; k++) {
      data.data[k * 4] = Math.round((offs[k * 2] / S + .5) * 255);
      data.data[k * 4 + 1] = Math.round((offs[k * 2 + 1] / S + .5) * 255);
      data.data[k * 4 + 2] = 128;
      data.data[k * 4 + 3] = 255;
    }
    ctx.putImageData(data, 0, 0);
    filter.setAttribute("width", W); filter.setAttribute("height", H);
    img.setAttribute("width", W); img.setAttribute("height", H);
    img.setAttribute("href", c.toDataURL());
    disp.setAttribute("scale", S);
  }
  build();
  let rt;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(build, 150); });

}

// ---------- Rendimiento del ojo de pez ----------
// Medir los fotogramas por segundo (rAF) durante ms milisegundos
const measureFps = ms => new Promise(res => {
  let n = 0; const t0 = performance.now();
  (function f(now) { n++; if (now - t0 < ms) requestAnimationFrame(f); else res(n * 1000 / (now - t0)); })(t0);
});
const wait = ms => new Promise(r => setTimeout(r, ms));
const fishPref = () => { try { return localStorage.getItem("fisheye"); } catch (e) { return null; } };
const setFishPref = v => { try { v ? localStorage.setItem("fisheye", v) : localStorage.removeItem("fisheye"); } catch (e) {} };
const enableFisheye = () => { const crt = document.querySelector(".crt"); if (crt) crt.style.filter = ""; };

// Chrome y demás: si la página va a menos de ~28 fps, pasa al modo ligero
function lowFpsGuard() {
  setTimeout(async () => {
    const fps = await measureFps(1500);
    if (!document.hidden && fps < 28 && !matchMedia("(hover: none)").matches) enableLite(); // en móvil se mantiene el ojo de pez
  }, 1200);
}

// Firefox pinta el filtro del ojo de pez con el procesador, así que se decide por medición:
//  · primera visita: mide los fps sin ojo de pez y con él; si con él pierde más de un 20 %
//    o baja de 40 fps, se queda sin ojo de pez y lo recuerda (localStorage)
//  · después: usa lo que se decidió, y si estando activo va a menos de 30 fps dos veces
//    seguidas, lo quita y lo recuerda
//  ?fx=fish borra lo recordado y lo fuerza activo; ?fx=nofish lo quita
async function fishAdaptive() {
  if (FX === "nofish") return;
  if (FX === "fish") { setFishPref(null); return; }
  const pref = fishPref();
  if (pref === "off") { disableFisheye(); return; }

  await wait(1500);                    // deja que arranquen los vídeos
  if (document.hidden) return;
  if (pref !== "on") {
    disableFisheye(); await wait(300);
    const base = await measureFps(1200);
    enableFisheye(); await wait(300);
    const withFx = await measureFps(1500);
    if (document.hidden) { enableFisheye(); return; }
    if (withFx < 40 || withFx < base * .8) { disableFisheye(); setFishPref("off"); return; }
    setFishPref("on");
  }
  // Vigilancia: durante los primeros segundos de cada visita
  let bad = 0;
  for (let i = 0; i < 6; i++) {
    await wait(3000);
    if (document.hidden) continue;
    bad = (await measureFps(1000)) < 30 ? bad + 1 : 0;
    if (bad >= 2) { disableFisheye(); setFishPref("off"); return; }
  }
}

// ---------- Utilidades de medios ----------
function placeholder(p, i, label) {
  const c = COLORS[p.cat];
  const angle = (i * 67) % 360;
  return `<div class="ph" style="background:
    radial-gradient(circle at ${20 + (i * 23) % 60}% ${30 + (i * 17) % 50}%, ${c}aa, transparent 55%),
    conic-gradient(from ${angle}deg at 70% 60%, #1b1730, ${c}55, #0b0a14, #1b1730)">${label ?? String(i + 1).padStart(2, "0")}</div>`;
}

function thumbHTML(p, i) {
  if (!p.thumb) return placeholder(p, i);
  if (/\.(mp4|webm)$/i.test(p.thumb)) {
    return `<video src="${mv(p.thumb)}#t=1" muted loop playsinline preload="metadata"></video>`;
  }
  return `<img src="${p.thumb}" alt="${p.title}" loading="lazy">`;
}

function embedHTML(url) {
  let m;
  if ((m = url.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/))) {
    return `<iframe src="https://www.youtube.com/embed/${m[1]}?autoplay=1&rel=0" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
  }
  if ((m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/))) {
    return `<iframe src="https://player.vimeo.com/video/${m[1]}?autoplay=1" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
  }
  return `<video src="${url}" controls autoplay playsinline></video>`;
}

const tagText = p => p.year ? `${LABELS[p.cat]} · ${p.year}` : LABELS[p.cat];

// ---------- Modal ----------
const $ = id => document.getElementById(id);

function openModal({ media, tag, color, title, desc, meta = [], portrait = false }) {
  const modal = $("modal");
  clearTimeout(closeModal.t); // si se reabre justo al cerrar, no borrar el vídeo nuevo
  $("modal-media").innerHTML = media;
  $("modal-tag").textContent = tag;
  $("modal-title").textContent = title;
  $("modal-title").dataset.text = title;
  $("modal-desc").textContent = desc;
  $("modal-meta").innerHTML = meta.map(m => `<li>${m}</li>`).join("");
  const full = media.includes("class=\"scatter\"");
  modal.querySelector(".modal-box").classList.toggle("scatter-mode", full);
  modal.classList.toggle("modal-full", full);
  modal.querySelector(".modal-box").classList.toggle("portrait", portrait);
  const sc = full && $("modal-media").querySelector(".scatter");
  $("modal-media").style.height = sc ? sc.dataset.h + "vw" : "";
  if (sc) watchScatter(modal.querySelector(".modal-box")); else if (scatterObs) { scatterObs.disconnect(); scatterObs = null; }
  modal.querySelector(".modal-box").scrollTop = 0;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  scroller().style.overflow = "hidden";
  modal.querySelector(".modal-close").focus({ preventScroll: true });
  const box = modal.querySelector(".modal-box");
  box.scrollTop = 0;
  requestAnimationFrame(() => { box.scrollTop = 0; setTimeout(() => { box.scrollTop = 0; }, 80); });
}

// Clips esparcidos y solapados sobre negro (proyectos con varios clips)
const SCATTER = [
  [10.5, 0, 78, 0], [52.5, 31.2, 45.5, 0], [0, 49, 60, 0], [59.6, 52, 40, 0], [8, 71.7, 58, 0], [52, 74, 48, 0],
];
// Con más de 6 clips el patrón se repite hacia abajo (en bloques de 84 vw), alternando de lado
const SCATTER_BLOCK = 84;
// alto (vw) = hasta donde llega el último clip (alto de cada clip = ancho × 544/1278)
const scatterHeight = n => Math.max(...Array.from({ length: n }, (_, k) => {
  const [, y, w] = SCATTER[k % SCATTER.length];
  return y * .92 + Math.floor(k / SCATTER.length) * SCATTER_BLOCK + w * .4256 + 3.5;
}));
function scatterHTML(clips) {
  return `<div class="scatter" data-h="${scatterHeight(clips.length)}">${clips.map((src, k) => {
    const [x0, y, w] = SCATTER[k % SCATTER.length], blk = Math.floor(k / SCATTER.length);
    const x = blk % 2 ? Math.max(0, 100 - x0 - w) : x0;
    const j = n => (Math.random() - .5) * n;   // cada vez que se abre cae algo distinto
    // los clips de más allá del primer bloque no se cargan hasta que se acerca la pantalla (ver watchScatter)
    return `<video src="${mv(src)}" muted loop playsinline ${blk ? 'preload="none"' : "autoplay"} style="left:${x + j(1.5)}%;top:${y * .92 + blk * SCATTER_BLOCK + j(1.4)}vw;width:${w + j(2)}%;z-index:${k + 1}"></video>`;
  }).join("")}</div>`;
}
// Solo se reproducen los clips que están en pantalla (pueden ser muchos)
let scatterObs = null;
function watchScatter(box) {
  if (scatterObs) scatterObs.disconnect();
  scatterObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause();
  }), { root: box, rootMargin: "30% 0px" });
  box.querySelectorAll(".scatter video").forEach(v => scatterObs.observe(v));
}

function openProject(i) {
  const p = PROJECTS[i];
  openModal({
    media: p.clips ? scatterHTML(p.clips)
      : p.video ? embedHTML(p.video)
      : (!p.thumb && HERO_VIDEOS[p.cat])
        ? `<video src="${mv(HERO_VIDEOS[p.cat])}" muted loop playsinline autoplay></video>`
        : thumbHTML(p, i),
    tag: tagText(p),
    color: COLORS[p.cat],
    title: p.title,
    desc: p.desc,
    meta: p.role || p.tags,
    portrait: !!p.portrait,
  });
}

function closeModal() {
  const modal = $("modal");
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  scroller().style.overflow = "";
  clearTimeout(closeModal.t);
  closeModal.t = setTimeout(() => { $("modal-media").innerHTML = ""; if (scatterObs) { scatterObs.disconnect(); scatterObs = null; } }, 300); // detiene el vídeo
}

// Clic en un hueco (no en imagen, vídeo, botón ni texto): cierra el proyecto
function clickedEmpty(e) {
  const t = e.target;
  if (!t || t.closest("video, img, iframe, button, a, .ph")) return false;
  if (!t.textContent.trim()) return true;
  // solo cuenta donde hay letras: se miden los textos, no las cajas que los contienen
  const w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT), r = document.createRange();
  for (let n; (n = w.nextNode());) {
    if (!n.nodeValue.trim()) continue;
    r.selectNodeContents(n);
    if ([...r.getClientRects()].some(b => e.clientX >= b.left - 6 && e.clientX <= b.right + 6 && e.clientY >= b.top - 6 && e.clientY <= b.bottom + 6)) return false;
  }
  return true;
}

function initModal() {
  $("modal").querySelectorAll("[data-close]").forEach(el => el.addEventListener("click", closeModal));
  $("modal").addEventListener("click", e => { if (clickedEmpty(e)) closeModal(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });
}

// ---------- Cursor + resplandor que sigue al ratón ----------
let mx = innerWidth / 2, my = innerHeight / 2;

function initCursor() {
  const cursor = document.querySelector(".cursor");
  const glow = document.querySelector(".glow");
  let gx = mx, gy = my;
  addEventListener("mousemove", e => {
    mx = e.clientX; my = e.clientY;
    cursor.style.left = mx + "px";
    cursor.style.top = my + "px";
  });
  document.querySelectorAll("a, button, .card").forEach(el => {
    el.addEventListener("mouseenter", () => cursor.classList.add("hover"));
    el.addEventListener("mouseleave", () => cursor.classList.remove("hover"));
  });
  function follow() {
    gx += (mx - gx) * .08;
    gy += (my - gy) * .08;
    if (fxEnabled("backgrounds")) glow.style.transform = `translate(${gx}px, ${gy}px) translate(-50%, -50%)`;
    requestAnimationFrame(follow);
  }
  if (!reduceMotion) follow();
  if (!reduceMotion && matchMedia("(hover: hover)").matches) initGlitchTrail();
}

// ---------- Rastro de glitch del ratón ----------
// Al mover el ratón quedan vetas finas horizontales (moradas, magenta, cian, alguna blanca),
// como las de una señal de vídeo que falla; tiemblan un poco y se apagan rápido
function initGlitchTrail() {
  const canvas = document.createElement("canvas");
  canvas.className = "trail";
  screenRoot().append(canvas);
  const ctx = canvas.getContext("2d");
  const bits = [];
  let dpr = 1, running = false, lastX = null, lastY = null;

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  addEventListener("resize", resize);

  function spawn(x, y) {
    const w = 30 + Math.pow(Math.random(), 2) * 140;
    bits.push({
      x: x - w * Math.random(),
      y: y + (Math.random() - .5) * 12,
      w, h: Math.random() < .125 ? 4 + Math.random() * 4 : (Math.random() < .75 ? 1 : 2), // 1 de cada 8, gorda
      color: agColor(),
      life: 1,
      decay: .04 + Math.random() * .03,
      jx: 0,
    });
  }

  addEventListener("mousemove", e => {
    if (!fxEnabled("cursor")) return;
    if (lastX !== null) {
      // Cuantas más líneas cuanto más rápido se mueve el ratón (con un máximo)
      const dist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
      const n = Math.min(2, Math.floor(dist / 30));
      for (let i = 0; i < n; i++) {
        const t = i / Math.max(n, 1);
        spawn(lastX + (e.clientX - lastX) * t, lastY + (e.clientY - lastY) * t);
      }
    }
    lastX = e.clientX; lastY = e.clientY;
    if (!running && bits.length) { running = true; requestAnimationFrame(draw); }
  });

  let tick = 0;
  function draw() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const jump = tick++ % 4 === 0; // los saltos van a golpes, no suaves
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.life -= b.decay;
      if (b.life <= 0) { bits.splice(i, 1); continue; }
      if (jump) b.jx = Math.random() < .4 ? (Math.random() - .5) * 16 : 0;
      if (Math.random() < .06) continue; // parpadeo leve
      ctx.globalAlpha = b.life * .6;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x + b.jx, b.y, b.w * (.6 + b.life * .4), b.h);
    }
    ctx.globalAlpha = 1;
    if (bits.length) requestAnimationFrame(draw);
    else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }
}

// ---------- Aparición al hacer scroll ----------
function initReveal(onVisible) {
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("visible");
      onVisible && onVisible(entry.target);
      io.unobserve(entry.target);
    });
  }, { threshold: .15 });
  document.querySelectorAll(".reveal, [data-count]").forEach(el => io.observe(el));
}

// ---------- Transición de glitch ----------
// Glitch analógico a lo grande: la página actual se rompe (filas que desaparecen, tirones,
// bloques y vetas moradas, barra de tracking de VHS) y entre el caos va apareciendo la página
// de la sección (cargada detrás en un iframe) por filas que saltan, hasta quedar entera.
// Al terminar se navega a esa página, que se ve idéntica.
// Pantalla curva (iPhone, Firefox): sin iframe ni segunda pantalla WebGL detrás, que iban muy lentas.
// Solo se rompe la página actual (el lienzo WebGL se corta en franjas y tiembla) y salta a la nueva
function glitchTransitionLite({ url, done }) {
  const W = innerWidth, H = innerHeight;
  const wrap = document.createElement("div");
  wrap.className = "gt";
  wrap.innerHTML = "<canvas></canvas>";
  screenRoot().append(wrap);
  const canvas = wrap.querySelector("canvas");
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = W * dpr; canvas.height = H * dpr;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const target = window.__glCanvas;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const DUR = 380, start = performance.now();
  let tick = 0;
  (function frame(now) {
    const b = Math.min((now - start) / DUR, 1);
    if (tick++ % 2 === 0) {
      if (target) {
        let d = "", y = 0;
        while (y < H) { const h = rnd(4, 60); if (Math.random() < 1 - b * .6) d += "M-200 " + y + "H" + (W + 200) + "V" + (y + h) + "H-200Z"; y += h; }
        target.style.clipPath = "path('" + (d || "M0 0Z") + "')";
        target.style.translate = rnd(-90, 90) * b + "px " + rnd(-6, 6) * b + "px";
      }
      ctx.clearRect(0, 0, W, H);
      for (let i = 0, n = Math.round(rnd(4, 12) * b); i < n; i++) {
        ctx.globalAlpha = rnd(.4, .95);
        ctx.fillStyle = Math.random() < .5 ? "#05030a" : agColor();
        ctx.fillRect(rnd(-W * .2, W), rnd(0, H), rnd(W * .15, W * 1.1), rnd(6, 120) * (Math.random() < .3 ? 1 : .3));
      }
      ctx.globalAlpha = 1;
      drawStreaks(ctx, W, H, .35 + b * .65, .85 * b);
    }
    if (b >= 1) { done && done(wrap); } else requestAnimationFrame(frame);
  })(start);
}

function glitchTransition({ url, done }) {
  if (typeof CURVE !== "undefined" && CURVE) return glitchTransitionLite({ url, done });
  const W = innerWidth, H = innerHeight;

  const wrap = document.createElement("div");
  wrap.className = "gt";
  wrap.innerHTML = `<iframe src="${url}" tabindex="-1" aria-hidden="true"></iframe><canvas></canvas>`;
  screenRoot().append(wrap);
  document.documentElement.classList.add("glitching");
  const page = [...document.querySelectorAll("main, .nav")];

  const frameEl = wrap.querySelector("iframe");
  const canvas = wrap.querySelector("canvas");
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = W * dpr; canvas.height = H * dpr;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  frameEl.style.clipPath = "path('M0 0Z')";

  // La página de detrás tiene que estar cargada antes de formarse (máx. 1,5 s de espera)
  let loaded = false;
  frameEl.addEventListener("load", () => { loaded = true; });
  setTimeout(() => { loaded = true; }, 1500);

  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp01 = t => Math.min(Math.max(t, 0), 1);
  // Franjas horizontales al azar: devuelve un path con las que "entran" según prob
  const bands = (prob, minH, maxH) => {
    let d = "", y = 0;
    while (y < H) {
      const h = rnd(minH, maxH);
      if (Math.random() < prob) d += `M-200 ${y}H${W + 200}V${y + h}H-200Z`;
      y += h;
    }
    return `path('${d || "M0 0Z"}')`;
  };

  // Fases: la página actual se rompe → la sección se forma entre el caos → asentado
  const T = { break: 300, form: 400, settle: 180 };
  const start = performance.now();
  let formStart = null, tick = 0;

  function frame(now) {
    const t = now - start;
    if (formStart === null && t >= T.break && loaded) formStart = now;
    const f = formStart === null ? 0 : (now - formStart) / T.form;   // 0 → 1 mientras se forma
    const coverage = clamp01(f);
    const intensity = 1 - clamp01((f * T.form - T.form) / T.settle) * .9; // baja al asentarse
    const b = clamp01(t / T.break);

    // Los cambios van a golpes: cada dos fotogramas
    if (tick++ % 2 === 0) {
      // Página actual: filas que desaparecen y tirones laterales
      page.forEach(el => {
        el.style.clipPath = bands(1 - b * .45, 4, 60);
        el.style.translate = `${rnd(-90, 90) * b}px ${rnd(-6, 6) * b}px`;
      });

      // Página nueva: entra por franjas de grosor muy variable que saltan mucho
      if (coverage >= 1 && intensity < .3) frameEl.style.clipPath = "none";
      else frameEl.style.clipPath = coverage >= 1 ? bands(.97, 3, 90) : bands(coverage * 1.1, 2, 8 + coverage * 90);
      frameEl.style.translate = coverage >= 1 && intensity < .3
        ? ""
        : `${rnd(-220, 220) * intensity * (Math.random() < .5 ? .3 : 1)}px ${rnd(-12, 12) * intensity}px`;
      frameEl.style.scale = Math.random() < .25 * intensity ? `${rnd(1.02, 1.12)} 1` : "";

      ctx.clearRect(0, 0, W, H);
      const k = formStart === null ? b : intensity * (1 - coverage * .6);

      // Bloques grandes oscuros y morados que tapan trozos
      for (let i = 0, n = Math.round(rnd(4, 12) * k); i < n; i++) {
        ctx.globalAlpha = rnd(.4, .95);
        ctx.fillStyle = Math.random() < .5 ? "#05030a" : agColor();
        const bw = rnd(W * .15, W * 1.1);
        ctx.fillRect(rnd(-W * .2, W), rnd(0, H), bw, rnd(6, 120) * (Math.random() < .3 ? 1 : .3));
      }
      ctx.globalAlpha = 1;

      // Vetas: dos capas, una densa que oscurece y otra encima
      const density = formStart === null ? .35 + b * .65 : .95 * k;
      drawStreaks(ctx, W, H, density, formStart === null ? .85 * b : .55 * (1 - coverage));
      drawStreaks(ctx, W, H, density * .6);

      // Barra de tracking de VHS que baja por la pantalla
      const ty = ((t * 1.6) % (H + 200)) - 100;
      ctx.globalAlpha = .18 * k + .05;
      ctx.fillStyle = "#fff";
      for (let i = 0; i < 40; i++) ctx.fillRect(rnd(0, W), ty + rnd(0, 70), rnd(20, 300), rnd(1, 3));
      ctx.globalAlpha = 1;
    }

    if (formStart !== null && now - formStart >= T.form + T.settle) {
      ctx.clearRect(0, 0, W, H);
      frameEl.style.translate = frameEl.style.scale = "";
      frameEl.style.clipPath = "none";
      done && done(wrap);
    } else requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Al volver atrás con el botón del navegador, quita la transición que quedó a medias
addEventListener("pageshow", () => {
  document.querySelectorAll(".gt").forEach(el => el.remove());
  document.documentElement.classList.remove("glitching");
  document.querySelectorAll("main, .nav").forEach(el => { el.style.clipPath = el.style.translate = ""; });
  if (window.__glCanvas) window.__glCanvas.style.clipPath = window.__glCanvas.style.translate = "";
});

// Enlaces con data-strike="vfx|anim|game": transición y luego navegar
function initStrikeLinks() {
  document.querySelectorAll("[data-strike]").forEach(link => {
    const url = link.getAttribute("href");
    // Precarga la página al pasar el ratón para que la transición no espere
    link.addEventListener("pointerenter", () => {
      if (document.querySelector(`link[rel="prefetch"][href="${url}"]`)) return;
      document.head.insertAdjacentHTML("beforeend", `<link rel="prefetch" href="${url}">`);
    }, { once: true });
    link.addEventListener("click", e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; // abrir en pestaña nueva normal
      e.preventDefault();
      if (reduceMotion || !fxEnabled("transitions") || document.querySelector(".gt")) { location.href = url; return; }
      glitchTransition({ url, done: () => { location.href = url; } });
    });
  });
}

// ---------- Deslizamiento de color bajo el email ----------
// Al bajar, el borde inferior de los tres vídeos "se escurre" hacia abajo en líneas finas de color,
// como un datamosh / una tele antigua. Se dibuja detrás del email y crece con el scroll.
// progress(scrollTop) → 0..1: cuánto se han estirado las líneas
function initSmear(section, videos, progress) {
  if (!section || !videos.length || reduceMotion) return;

  const canvas = document.createElement("canvas");
  canvas.className = "smear";
  canvas.setAttribute("aria-hidden", "true");
  section.prepend(canvas);
  const ctx = canvas.getContext("2d");
  const strip = document.createElement("canvas");   // una fila de píxeles con el color de cada columna
  const sctx = strip.getContext("2d");
  const isLite = () => document.documentElement.classList.contains("lite");

  let W = 0, H = 0, COLS = 0, CW = 2, len = [], visible = false, last = 0;

  // Altura fija de cada línea (no cambia mientras se ve la página): grupos muy cortos de
  // columnas contiguas con alturas parecidas, para que no sea un ruido uniforme
  function roll() {
    let c = 0;
    while (c < COLS) {
      const w = 1 + ((Math.random() * 3) | 0), v = Math.pow(Math.random(), 1.4);
      for (let j = 0; j < w && c + j < COLS; j++) len[c + j] = v * (.85 + Math.random() * .3);
      c += w;
    }
  }
  function size() {
    W = section.clientWidth; H = section.clientHeight;
    CW = isLite() ? 4 : 2;       // líneas finas (2 px) y muchísimas (más de 700 en pantalla grande)
    COLS = Math.ceil(W / CW);
    canvas.width = COLS * CW; canvas.height = H;
    strip.width = COLS; strip.height = 1;
    len = new Array(COLS).fill(.5);
    roll();
  }

  // Color de cada columna: la fila inferior de cada vídeo, repartida por su franja de pantalla
  function sample() {
    const cuts = innerWidth <= 0 ? [1 / 3, 2 / 3] : [.23, .57];
    const bounds = [0, cuts[0], cuts[1], 1];
    sctx.fillStyle = "#000"; sctx.fillRect(0, 0, COLS, 1);
    videos.forEach((v, i) => {
      if (v.readyState < 2 || !v.videoWidth) return;
      const sw = v.videoWidth * .5, sx = (v.videoWidth - sw) / 2;
      const c0 = Math.floor(bounds[i] * COLS), c1 = Math.ceil(bounds[i + 1] * COLS);
      sctx.drawImage(v, sx, v.videoHeight - 3, sw, 3, c0, 0, c1 - c0, 1);
    });
  }

  const scrollTop = () => (document.querySelector(".crt-scroll") || document.scrollingElement).scrollTop;

  function frame(t) {
    if (!visible) return;
    requestAnimationFrame(frame);
    if (!fxEnabled("smear")) return;
    if (t - last < (isLite() ? 66 : 33)) return;
    last = t;

    // Cuanto más se baja, más se estira
    const p = Math.min(Math.max(progress(scrollTop()), 0), 1);
    const base = H * (.3 + .7 * p);

    sample();
    ctx.clearRect(0, 0, canvas.width, H);
    for (let c = 0; c < COLS; c++) {
      ctx.drawImage(strip, c, 0, 1, 1, c * CW, 0, CW, Math.max(2, base * len[c]));
    }
    // Se desvanece hacia abajo
    ctx.globalCompositeOperation = "destination-in";
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#000"); g.addColorStop(.5, "rgba(0,0,0,.75)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, H);
    ctx.globalCompositeOperation = "source-over";
  }

  size();
  addEventListener("resize", size);
  new IntersectionObserver(([e]) => {
    const was = visible;
    visible = e.isIntersecting;
    if (visible && !was) requestAnimationFrame(frame);
  }, { rootMargin: "300px" }).observe(section);
}
