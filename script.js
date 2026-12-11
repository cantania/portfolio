/* Portada: tres paneles con vídeo, tu nombre y, al hacer scroll, solo el email.
   El contenido se edita en data.js */

// ---------- Paneles de la portada ----------
document.querySelectorAll(".panel-media").forEach(el => {
  const src = mv(HERO_VIDEOS[el.dataset.video]);
  if (src) {
    el.innerHTML = `<video src="${src}" muted loop playsinline autoplay preload="auto"></video>`;
    if (reduceMotion) el.querySelector("video").removeAttribute("autoplay");
  }
});

// ---------- Líneas entre los paneles ----------
// Línea blanca fina con aberración (borde magenta y cian) que de vez en cuando se rompe
// en tiras desplazadas con vetas moradas, como el resto de glitches de la web.
// [arriba, abajo] en fracción del ancho; deben coincidir con los clip-path de .panel en styles.css
const PANEL_SPLITS = [[.43, .23], [.77, .57]];
const linesCanvas = document.querySelector(".panel-lines");

function drawPanelLines(k = 0) {
  const r = linesCanvas.getBoundingClientRect();
  if (!r.width) return;
  const W = r.width, H = r.height;
  if (linesCanvas.width !== Math.round(W * AG_DPR)) {
    linesCanvas.width = W * AG_DPR; linesCanvas.height = H * AG_DPR;
  }
  const ctx = linesCanvas.getContext("2d");
  ctx.setTransform(AG_DPR, 0, 0, AG_DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);

  for (const [top, bottom] of PANEL_SPLITS) {
    const xAt = y => (top + (bottom - top) * (y / H)) * W;
    let y = 0;
    while (y < H) {
      // En reposo la línea va en tramos largos; en glitch, en tiras finas desplazadas
      const h = k ? 2 + Math.random() * 10 : 40;
      const dx = k && Math.random() < .35 ? (Math.random() - .5) * 60 * k : 0;
      if (!(k && Math.random() < .08)) {
        const seg = (off, color, alpha, width) => {
          ctx.beginPath();
          ctx.moveTo(xAt(y) + dx + off, y);
          ctx.lineTo(xAt(y + h) + dx + off, y + h);
          ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.lineWidth = width;
          ctx.stroke();
        };
        seg(-2, COLORS.vfx, .55, 1.5);
        seg(2, COLORS.anim, .55, 1.5);
        seg(0, "#fff", .7, 1.5);
        // Veta horizontal que sale de la línea
        if (k && Math.random() < .3 * k) {
          const len = 30 + Math.random() * 240 * k;
          ctx.globalAlpha = .7;
          ctx.fillStyle = agColor();
          ctx.fillRect(xAt(y) + dx - (Math.random() < .5 ? len : 0), y, len, Math.max(1, h * .4));
        }
      }
      y += h;
    }
  }
  ctx.globalAlpha = 1;
}

if (linesCanvas) {
  drawPanelLines();
  addEventListener("resize", () => drawPanelLines());
  // Ráfagas de glitch de vez en cuando
  (function linesGlitch() {
    if (!reduceMotion && !document.hidden && fxEnabled("lines") && fxEnabled("glitches")) {
      const start = performance.now(), dur = 180 + Math.random() * 160;
      let tick = 0;
      (function frame(now) {
        const p = (now - start) / dur;
        if (p >= 1) return drawPanelLines();
        if (tick++ % 2 === 0) drawPanelLines(Math.sin(Math.PI * p) * .8 + .2);
        requestAnimationFrame(frame);
      })(start);
    }
    setTimeout(linesGlitch, 1400 + Math.random() * 2600);
  })();
}

// ---------- Nombre: de vez en cuando se rompe y aparece PEPO ----------
// Glitch analógico (analog.js): las filas del nombre y de PEPO se mezclan, se desplazan y se
// estiran; PEPO se queda 0,4 s y vuelve igual.
const nameEl = document.querySelector(".hero .name");
const namesEl = nameEl && nameEl.querySelector(".names");
const pepoEl = nameEl && nameEl.querySelector(".pepo");
const NONE = "path('M0 0Z')";
const PEPO_RED = "#d4142a"; // rojo de neón tipo Wong Kar-wai (igual que --wkw en styles.css)

// Pasa de JOSEP ISMAEL a PEPO (to = 1) o al revés (to = 0)
function glitchSwap(to, dur, done) {
  if (!fxEnabled("glitches")) {
    pepoEl.style.clipPath = to ? "none" : NONE;
    namesEl.style.clipPath = to ? NONE : "none";
    if (done) done();
    return;
  }
  const spans = [...nameEl.querySelectorAll(".real"), pepoEl];
  spans.forEach(s => { s._ag = true; });   // pausa los glitches sueltos mientras tanto

  // Las dos imágenes, del tamaño de la caja de PEPO (la más ancha)
  const base = pepoEl.getBoundingClientRect();
  const B = agTextCanvas(pepoEl, "PEPO", "center", PEPO_RED);
  const A = { canvas: document.createElement("canvas"), w: B.w, h: B.h };
  A.canvas.width = B.canvas.width; A.canvas.height = B.canvas.height;
  const actx = A.canvas.getContext("2d");
  nameEl.querySelectorAll(".real").forEach(s => {
    const r = s.getBoundingClientRect();
    const t = agTextCanvas(s, s.dataset.text);
    actx.drawImage(t.canvas, (r.left - base.left) * AG_DPR, (r.top - base.top) * AG_DPR);
  });

  // Capa donde se dibuja el glitch, encima del nombre
  const h1 = nameEl.getBoundingClientRect();
  const px = 60, py = B.h * .25;
  const LW = B.w + px * 2, LH = B.h + py * 2;
  const layer = document.createElement("canvas");
  layer.className = "ag-layer";
  layer.width = LW * AG_DPR; layer.height = LH * AG_DPR;
  Object.assign(layer.style, {
    left: `${base.left - h1.left - px}px`, top: `${base.top - h1.top - py}px`,
    width: `${LW}px`, height: `${LH}px`,
  });
  const ctx = layer.getContext("2d");
  ctx.scale(AG_DPR, AG_DPR);
  nameEl.append(layer);
  spans.forEach(s => s.classList.add("ag-hide"));

  const start = performance.now();
  let tick = 0;
  (function frame(now) {
    const p = Math.min((now - start) / dur, 1);
    if (p >= 1) {
      layer.remove();
      spans.forEach(s => { s.classList.remove("ag-hide"); s._ag = false; });
      pepoEl.style.clipPath = to ? "none" : NONE;
      namesEl.style.clipPath = to ? NONE : "none";
      return done && done();
    }
    if (tick++ % 2 === 0) {
      ctx.clearRect(0, 0, LW, LH);
      agFrame(ctx, A, B, to ? p : 1 - p, 1, px, py);
      drawStreaks(ctx, LW, LH, .12);
    }
    requestAnimationFrame(frame);
  })(start);
}

function pepo() {
  if (!fxEnabled("name")) { setTimeout(pepo, 500); return; }
  glitchSwap(1, 300, () =>
    setTimeout(() => glitchSwap(0, 300, () =>
      setTimeout(pepo, 7000 + Math.random() * 5000)), 400));
}
if (nameEl && !reduceMotion) setTimeout(pepo, 3500);

// ---------- Roles bajo el nombre: cambian cada 0,6 s con glitch ----------
const ROLES = ["3D Lead", "3D Generalist", "Lighting Artist", "Texture and LookDev Artist"];
const roleEl = document.querySelector(".hero .role");
if (roleEl) {
  let roleI = 0;
  setInterval(() => {
    if (document.hidden || !fxEnabled("roles")) return;
    roleI = (roleI + 1) % ROLES.length;
    agSwap(roleEl, ROLES[roleI], { align: "center" });
  }, 600);
}

// ---------- Textos de los paneles: cambian en cada glitch (analog.js) ----------
// Usa un salto de línea (\n) para partir los textos largos en dos líneas
const PANEL_TEXTS = {
  vfx:  ["VFX", "VIRTUAL\nPRODUCTION", "FEATURE\nFILMS"],
  anim: ["ANIMATION", "TEASERS"],
  game: ["VIDEOGAMES", "TRAINING\nSIMULATORS"],
};
const panelLabels = [...document.querySelectorAll(".panel")].map(p => ({
  label: p.querySelector(".panel-label"),
  texts: PANEL_TEXTS[p.dataset.strike],
}));
panelLabels.forEach(({ label, texts }) => { if (label && texts) label._cycle = texts; });

// Mismo tamaño de letra en los tres paneles: el mayor que deja caber el texto más largo de
// cada uno. El texto puede pasar por encima de la línea diagonal, pero no llegar al del panel
// siguiente
function fitPanelLabels() {
  const panels = document.querySelector(".panels");
  panels.style.removeProperty("--label-size");
  const W = innerWidth;
  const mobile = matchMedia("(max-width: 0px)").matches;
  const ctx = document.createElement("canvas").getContext("2d");
  let size = Infinity;
  panelLabels.forEach(({ label, texts }, i) => {
    const cs = getComputedStyle(label);
    const base = parseFloat(cs.fontSize);
    ctx.font = `${cs.fontWeight} 100px ${cs.fontFamily}`;
    ctx.letterSpacing = `${(parseFloat(cs.letterSpacing) || 0) / base * 100}px`;
    const widest = Math.max(...texts.flatMap(t => t.split("\n")).map(l => ctx.measureText(l).width)) / 100;
    // Ancho libre: en móvil la franja entera; en escritorio, hasta donde empieza el texto siguiente
    const next = panelLabels[i + 1];
    const avail = mobile
      ? label.parentElement.getBoundingClientRect().width - 40
      : (next ? next.label.offsetLeft : W * .97) - label.offsetLeft - 28;
    size = Math.min(size, base * 1.15, avail / widest);
  });
  if (isFinite(size)) panels.style.setProperty("--label-size", `${Math.floor(size)}px`);
}
document.fonts.ready.then(fitPanelLabels);
addEventListener("resize", fitPanelLabels);

// ---------- Deslizamiento de color bajo el email ----------
// Al bajar, el borde inferior de los tres vídeos "se escurre" hacia abajo en líneas finas de color,
// como un datamosh / una tele antigua. Se dibuja detrás del email y crece con el scroll.
(function smear() {
  const section = document.querySelector(".mail-section");
  const hero = document.querySelector(".hero");
  const videos = [...document.querySelectorAll(".panel-media video")];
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
    const p = Math.min(Math.max(scrollTop() / (hero.offsetHeight * .8), 0), 1);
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
})();

initCRT();
initCursor();
initStrikeLinks();
initReveal();
initAnalog();

// iPhone/iPad: pantalla curva con WebGL (ver curve.js)
initCurveRenderer();

// ---------- Reel en Firefox ----------
// El reproductor de Vimeo dentro del filtro del ojo de pez puede quedarse en blanco en Firefox.
// Allí se muestra la miniatura (curvada) y al pulsarla el vídeo se abre fuera del filtro
(function reelFirefox() {
  const box = document.querySelector(".reel");
  if (!box || !FIREFOX_BROWSER) return;
  const THUMB = "https://i.vimeocdn.com/video/2188860766-fd72ab7d459d379875504b19de97a38ab2b14c8e3a8620025635a195ca43c8bc-d_1280";
  box.innerHTML = '<button type="button" class="reel-play" aria-label="Play demo reel"><img src="' + THUMB + '" alt="Demo reel"><span>▶</span></button>';
  box.firstChild.addEventListener("click", () => {
    const view = document.createElement("div");
    view.className = "reel-view keep-out";
    view.innerHTML = '<button type="button" class="reel-close" aria-label="Close">✕</button>' +
      '<iframe src="https://player.vimeo.com/video/1216328675?autoplay=1&title=0&byline=0&portrait=0&dnt=1" title="Demo reel" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>' +
      '<a href="https://vimeo.com/1216328675" target="_blank" rel="noopener">Watch on Vimeo</a>';
    const close = () => { view.remove(); removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    view.addEventListener("click", e => { if (e.target === view || e.target.closest(".reel-close")) close(); });
    addEventListener("keydown", esc);
    document.body.append(view);
  });
})();
