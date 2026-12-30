/* Página de una sección (VFX, Animation o Videogames): collage de piezas sobre negro que se
   solapan unas con otras, con el título arriba y un pie de texto bajo cada pieza.
   Los vídeos están siempre en reproducción (solo los que se ven en pantalla).
   La sección la marca <body data-cat="...">; el contenido se edita en data.js */

const cat = document.body.dataset.cat;
const sec = SECTIONS[cat];
// Al bajar, después de esta sección vienen las otras dos en este orden
const ORDER = { anim: ["anim", "vfx", "game"], vfx: ["vfx", "anim", "game"], game: ["game", "vfx", "anim"] }[cat];
const pad = n => String(n).padStart(3, "0");

document.title = `${LABELS[cat]} — Josep Ismael`;
document.documentElement.style.setProperty("--accent", COLORS[cat]);

// Imagen o vídeo de cada pieza. Si el proyecto aún no tiene miniatura se usa un fotograma
// distinto del clip de la sección (provisional)
function pieceMedia(p, i, n) {
  // Las secciones que vienen después no llevan archivo (data-src) hasta que te acercas a ellas
  const at = p.cat === cat ? "src" : "data-src", auto = p.cat === cat ? "autoplay" : "";
  if (p.banner) return `<video ${at}="${mv(p.banner[0])}" data-seq="${p.banner.map(mv).join("|")}" muted playsinline ${IPHONE ? "" : auto} preload="auto"></video>`;
  const loop = src => `<video ${at}="${mv(src)}" muted loop playsinline ${IPHONE ? "" : auto} preload="auto"></video>`;
  if (p.thumb && /\.(mp4|webm)$/i.test(p.thumb)) return loop(p.thumb);
  if (p.thumb) return thumbHTML(p, i);
  const clip = HERO_VIDEOS[p.cat];
  return clip ? loop(clip) : placeholder(p, i);
}

// Colocación de las piezas, en unidades de ancho de pantalla (vw): x e y son la esquina
// superior izquierda, w el ancho y a la proporción ancho/alto. Se reparten de forma que unas
// queden parcialmente encima de otras; cada 6 piezas se repite el patrón
const SLOTS = [
  { x: 0,  y: 0,  w: 50, a: 16 / 9 },
  { x: 44, y: 4,  w: 56, a: 3 / 2 },
  { x: 8,  y: 31, w: 52, a: 21 / 9 },
  { x: 64, y: 37, w: 36, a: 3 / 4 },
  { x: 0,  y: 56, w: 38, a: 1 },
  { x: 30, y: 66, w: 46, a: 16 / 10 },
];
const NARROW = innerWidth <= 700;   // móvil: piezas más separadas y un poco de aire arriba
const SPREAD = NARROW ? 1.45 : 1;
const TOP = NARROW ? 30 : 0;
const CYCLE = 90 * SPREAD;     // desplazamiento vertical de cada repetición del patrón
// Un collage por sección: primero la de esta página y debajo las otras dos (ORDER)
function collageHTML(c) {
  const indices = PROJECTS.map((p, i) => p.cat === c ? i : -1).filter(i => i >= 0);
  let collageH = 40;     // alto total del collage en vw
  const pieces = indices.map((idx, n) => {
    const p = PROJECTS[idx];
    const sl = SLOTS[n % SLOTS.length];
    const y = TOP + sl.y * SPREAD + Math.floor(n / SLOTS.length) * CYCLE;
    collageH = Math.max(collageH, y + sl.w / sl.a + 3.6 + (NARROW ? 6 : 0));
    const role = [p.tags && p.tags[0], p.year].filter(Boolean).join(" · ");
    return `
    <article class="piece" data-i="${idx}" tabindex="0" role="button" aria-label="${p.title}"
      style="--x:${sl.x}; --y:${y}; --w:${sl.w}; --a:${sl.a}; --z:${n + 1}">
      <div class="piece-media reveal">${pieceMedia(p, idx, n)}</div>
      <p class="cap reveal"><span class="cap-role">${role}</span> <b class="${CURVE ? "" : "paint"}" data-text="${p.title}">${p.title}</b> <i>${pad(n + 1)}</i></p>
    </article>`;
  }).join("");
  // Las secciones siguientes llevan su título encima: sube con el scroll hasta el sitio del de arriba
  const t0 = (SECTIONS[c].titles || [SECTIONS[c].title])[0];
  return `${c === cat ? "" : `
    <h2 class="glitch sec-title sec-head manual" data-sec="${c}" data-text="${t0}">${t0}</h2>`}
    <section class="collage" ${c === cat ? 'id="collage"' : ""} data-sec="${c}" style="--H:${collageH}; --top:${TOP}">
      ${NARROW ? "" : `<p class="intro">${SECTIONS[c].intro}</p>`}
      ${pieces || `<p class="empty">New projects coming soon.</p>`}
    </section>`;
}

document.body.insertAdjacentHTML("beforeend", `
  <header class="nav sec-nav">
    <a class="badge badge-back" href="index.html" aria-label="Back to home"><canvas aria-hidden="true"></canvas></a>
    <h1 class="glitch sec-title manual" data-text="${sec.title}">${sec.title}</h1>
    <a class="badge badge-mail" href="mailto:josepismaeltrias@gmail.com" aria-label="Email me"><canvas aria-hidden="true"></canvas></a>
  </header>

  <main>
    ${ORDER.map(collageHTML).join("")}
  </main>

  <!-- Final de la página: lo mismo que en la portada (email y demo reel) -->
  <section class="mail-section sec-end">
    <a class="mail paint reveal" href="mailto:josepismaeltrias@gmail.com" data-text="josepismaeltrias@gmail.com">josepismaeltrias@gmail.com</a>
    <div class="reel-section">
      <h2 class="paint reel-title" data-text="DEMO REEL">DEMO REEL</h2>
      <div class="reel">
        <iframe src="https://player.vimeo.com/video/1216328675?title=0&byline=0&portrait=0&dnt=1" title="Demo reel - Josep Ismael Trias"
          allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>
      </div>
    </div>
  </section>

  <div class="modal" id="modal" aria-hidden="true">
    <div class="modal-backdrop" data-close></div>
    <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <button class="modal-close" data-close aria-label="Close">✕</button>
      <div class="modal-media" id="modal-media"></div>
      <div class="modal-body">
        <span class="modal-tag" id="modal-tag"></span>
        <h3 class="paint modal-title manual" id="modal-title"></h3>
        <ul class="modal-meta" id="modal-meta"></ul>
        <p id="modal-desc"></p>
      </div>
    </div>
  </div>
`);

// Ninguna pieza puede tapar el título de otra anterior: si cae encima, baja hasta dejarlo libre.
function clearCaptions() {
  const vw = innerWidth / 100;
  document.querySelectorAll(".collage").forEach(col => {
    const done = [];
    let bottom = 0;
    col.querySelectorAll(".piece").forEach(el => {
      el.style.setProperty("--y", el.dataset.y);   // sitio original antes de medir
      const media = el.querySelector(".piece-media"), cap = el.querySelector(".cap");
      const x = el.offsetLeft, w = el.offsetWidth, h = media.offsetHeight;
      let y = el.offsetTop;
      // ancho real del texto del pie (la caja ocupa toda la pieza; el número del final no cuenta)
      const parts = [...cap.querySelectorAll("span, b")];
      const l = x + cap.offsetLeft + Math.min(...parts.map(p => p.offsetLeft));
      const r = x + cap.offsetLeft + Math.max(...parts.map(p => p.offsetLeft + p.offsetWidth));
      const ct = cap.offsetTop, ch = cap.offsetHeight;
      for (let moved = true; moved;) {
        moved = false;
        done.forEach(o => {
          // ni su imagen tapa un título anterior, ni su título cae sobre una imagen anterior
          if (x < o.r && x + w > o.l && y < o.b && y + h > o.t) { y = o.b; moved = true; }
          if (l < o.x2 && r > o.x1 && y + ct < o.y2 && y + ct + ch > o.y1) { y = o.y2 - ct + 1; moved = true; }
          // ni dos títulos se pisan entre sí
          if (l < o.r && r > o.l && y + ct < o.b && y + ct + ch > o.t) { y = o.b - ct + 1; moved = true; }
          // y nunca tapa más de una cuarta parte de la imagen de una pieza anterior
          const ix = Math.min(x + w, o.x2) - Math.max(x, o.x1), iy = Math.min(y + h, o.y2) - Math.max(y, o.y1);
          const max = (o.x2 - o.x1) * (o.y2 - o.y1) * .25;
          if (ix > 0 && iy > 0 && ix * iy > max + 1) { y = o.y2 - max / ix; moved = true; }
        });
      }
      el.style.setProperty("--y", y / vw);
      done.push({ l, r, t: y + ct, b: y + ct + ch, x1: x, x2: x + w, y1: y, y2: y + h });
      bottom = Math.max(bottom, y + el.offsetHeight);
    });
    if (bottom) col.style.setProperty("--H", bottom / vw);
  });
}
document.querySelectorAll(".piece").forEach(el => el.dataset.y = el.style.getPropertyValue("--y"));
document.fonts.ready.then(clearCaptions);
addEventListener("resize", clearCaptions);

// Piezas con varios clips principales: se reproducen uno tras otro
document.querySelectorAll("video[data-seq]").forEach(v => {
  const list = v.dataset.seq.split("|");
  let k = 0;
  v.addEventListener("ended", () => { k = (k + 1) % list.length; v.src = list[k]; v.play().catch(() => {}); });
});

// Piezas: al hacer clic se abre el proyecto
document.querySelectorAll(".piece").forEach(piece => {
  const open = () => openProject(+piece.dataset.i);
  piece.addEventListener("click", open);
  piece.addEventListener("keydown", e => { if (e.key === "Enter") open(); });
});

// Los vídeos siempre se reproducen; solo se pausan los que quedan fuera de la pantalla.
// Los de las secciones de abajo reciben su archivo cuando están a menos de una pantalla y media.
// (Los observadores se crean tras initCRT: la página se desplaza dentro de .crt-scroll)
function initVideos() {
  const root = document.querySelector(".crt-scroll");
  const near = new WeakSet();   // vídeos en pantalla (o a menos de 200 px)
  const vidObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
      const v = e.target;
      if (e.isIntersecting) { near.add(v); if (v.getAttribute("src")) v.play().catch(() => {}); }
      else { near.delete(v); v.pause(); }
    });
  }, { root, rootMargin: IS_TOUCH ? "50% 0px" : "200px 0px" });   // móvil: el HTML se coloca al parar el scroll, así que se arrancan antes
  // iPhone: no puede descodificar tantos a la vez; solo suenan los 4 más cercanos al centro de la
  // pantalla (el resto muestra su último fotograma o su foto en el lienzo)
  if (!IPHONE) document.querySelectorAll(".piece video").forEach(v => vidObserver.observe(v));
  else setInterval(() => {
    const mid = innerHeight / 2;
    const list = [...document.querySelectorAll(".piece video")].map(v => {
      const r = v.parentElement.getBoundingClientRect();
      return { v, seen: r.bottom > 0 && r.top < innerHeight, d: Math.abs((r.top + r.bottom) / 2 - mid) };
    }).sort((a, b) => a.d - b.d);
    let n = 0;
    list.forEach(({ v, seen }) => {
      if (seen && v.getAttribute("src") && n < 4) { n++; near.add(v); if (v.paused) v.play().catch(() => {}); }
      else { near.delete(v); if (!v.paused) v.pause(); }
    });
  }, 250);

  const lazy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const v = e.target;
      lazy.unobserve(v);
      v.src = v.dataset.src;
      v.removeAttribute("data-src");
      if (near.has(v)) v.play().catch(() => {}); else v.load();   // se prepara; empieza al llegar
    });
  }, { root, rootMargin: "150% 0px" });
  document.querySelectorAll(".piece video[data-src]").forEach(v => lazy.observe(v));
}

// ---------- Título: cambia de nombre con glitch ----------
const titleEl = document.querySelector(".sec-title");
let titles = sec.titles || [sec.title];
const allTitles = ORDER.flatMap(c => SECTIONS[c].titles || [SECTIONS[c].title]);
const measureCtx = document.createElement("canvas").getContext("2d");

// Tamaño de letra grande y fijo: el máximo que deja caber la línea más larga de todos los
// nombres entre las insignias (así el título no cambia de tamaño al rotar)
function fitTitle() {
  const W = innerWidth, mobile = W <= 700;
  measureCtx.font = "900 100px " + getComputedStyle(titleEl).fontFamily;
  if ("letterSpacing" in measureCtx) measureCtx.letterSpacing = "-2px";
  const lines = allTitles.flatMap(t => t.split("\n"));   // mismo tamaño en las tres secciones
  const widest = Math.max(...lines.map(l => measureCtx.measureText(l).width)) / 100;
  const maxW = mobile ? W * .8 : Math.max(240, Math.min(W * .55, W - 560));
  const cap = mobile ? 44 : Math.min(W * .075, 110);
  const fs = Math.floor(Math.min(cap, maxW / widest)) + "px";
  document.querySelectorAll(".sec-title").forEach(t => t.style.fontSize = fs);
}
let titleI = 0;
document.fonts.ready.then(() => {
  fitTitle();
  if (reduceMotion || titles.length < 2) return;
  // Cambia de nombre cada 2–3 s y, entre medias, da una ráfaga de glitch sobre el mismo texto
  (function next() {
    setTimeout(() => {
      if (!document.hidden) {
        titleI = (titleI + 1) % titles.length;
        agSwap(titleEl, titles[titleI], { align: "center", dur: 300, onText: fitTitle });
        setTimeout(() => agSwap(titleEl, titles[titleI], { align: "center", dur: 220, onText: fitTitle }), 1200);
      }
      next();
    }, 2300 + Math.random() * 1200);
  })();
});
addEventListener("resize", fitTitle);

// Al bajar, el título de la siguiente sección sube con el contenido; cuando llega al sitio del
// título de arriba, el anterior desaparece y el nuevo se queda fijo arriba (lo arrastramos con nosotros).
// Al volver a subir pasa lo contrario
let curSec = cat;
function enterSection(c) {
  if (c === curSec) return;
  curSec = c;
  const s = SECTIONS[c];
  titles = s.titles || [s.title];
  titleI = 0;
  titleEl.textContent = titleEl.dataset.text = titles[0];
  document.documentElement.style.setProperty("--accent", COLORS[c]);
}
const heads = [...document.querySelectorAll(".sec-head")];
let headsRaf = 0;
function checkHeads() {
  headsRaf = 0;
  const top = titleEl.getBoundingClientRect().top;
  // móvil: mientras haces scroll el dibujo va por delante del HTML (curve.js → __vsDelta)
  const delta = window.__vsDelta ? window.__vsDelta() : 0;
  let c = cat;
  heads.forEach(h => {
    const passed = h.getBoundingClientRect().top - delta <= top + .5;
    h.style.visibility = passed ? "hidden" : "";
    if (passed) c = h.dataset.sec;
  });
  enterSection(c);
}
// scroll de cualquier contenedor (la página va dentro de .crt-scroll)
document.addEventListener("scroll", () => { if (!headsRaf) headsRaf = requestAnimationFrame(checkHeads); }, { capture: true, passive: true });
addEventListener("resize", checkHeads);
window.__onVScroll = checkHeads;   // scroll propio del móvil (curve.js)

// ---------- Insignias: <<< (volver) y email/teléfono (contacto) ----------
// Cada cierto tiempo se rompen con glitch en rojo y enseñan, muy poco rato, una frase
const HELP_BACK = ["TAKE ME BACK HOME", "GET ME OUT OF HERE", "HELP ME PLEASE", "LET ME OUT",
  "I WANT TO GO HOME", "SOMEONE HELP ME", "SAVE ME", "DON'T LEAVE ME HERE"];
const HELP_CALL = ["CALL ME", "CALL FOR HELP", "PICK UP", "ANSWER ME", "DON'T HANG UP",
  "CALL ME BACK", "PLEASE ANSWER"];

document.fonts.load("900 20px Unbounded").then(() => {
  const small = innerWidth <= 700;
  // Insignias un 125 % más grandes que antes (2,25 ×): icono 30 → 66 px, flechas 62 px de alto.
  // En móvil crecen menos para que quepan las dos en una fila
  const BADGE_SCALE = small ? 1.4 : 2.25;
  const icon = Math.round(30 * BADGE_SCALE), chevH = Math.round(27.5 * BADGE_SCALE);
  const chevW = Math.round(7.5 * BADGE_SCALE), chevGap = Math.round(4 * BADGE_SCALE), chevStroke = Math.max(3, Math.round(2.7 * BADGE_SCALE));
  const H = Math.max(icon, chevH) + 12;
  const chevTotal = 3 * chevW + 2 * chevGap;
  // Frases: lo más grandes posible sin invadir el título (hueco de cada lado)
  const sideW = small ? (innerWidth - 48) / 2 : Math.max(140, (innerWidth - Math.min(innerWidth * .55, 1100)) / 2 - 40);
  const widestEm = Math.max(...HELP_BACK.concat(HELP_CALL).map(t => agMeasure(t, 100))) / 100;
  const fs = Math.floor(Math.min(small ? 14 : 30, sideW / widestEm));
  const widest = list => Math.ceil(Math.max(...list.map(t => agMeasure(t, fs)))) + 6;
  const pick = list => list[(Math.random() * list.length) | 0];
  const rnd = (a, b) => a + Math.random() * (b - a);

  // Volver: "<<<" blanco; de vez en cuando una frase en rojo
  const back = agBadge(document.querySelector(".badge-back"), Math.max(widest(HELP_BACK), chevTotal + 6), H, [
    { draw: agChevrons(3, { h: chevH, w: chevW, gap: chevGap, stroke: chevStroke }) },
    ...HELP_BACK.map(t => ({ draw: agText(t, { size: fs, color: AG_RED }), red: true })),
  ]);
  // Contacto: sobre, teléfono y frases en rojo (alineado a la derecha)
  const mail = agBadge(document.querySelector(".badge-mail"), Math.max(widest(HELP_CALL), icon + 6), H, [
    { draw: agIcon(AG_ICON_MAIL, { size: icon, align: "right" }) },
    { draw: agIcon(AG_ICON_PHONE, { size: icon, align: "right" }) },
    ...HELP_CALL.map(t => ({ draw: agText(t, { size: fs, align: "right", color: AG_RED }), red: true })),
  ]);
  if (reduceMotion) return;

  (async function loopBack() {
    for (;;) {
      await back.wait(rnd(3500, 7000));
      if (document.hidden) continue;
      if (Math.random() < .55) {
        const i = 1 + ((Math.random() * HELP_BACK.length) | 0);
        await back.swap(i, 240);       // glitch a la frase en rojo
        await back.wait(400);          // se queda muy poco
        await back.swap(0, 240);
      } else {
        await back.swap(0, 200, .8);   // ráfaga sobre la flecha
      }
    }
  })();

  (async function loopMail() {
    let icon = 0;
    for (;;) {
      await mail.wait(rnd(1300, 2200));
      if (document.hidden) continue;
      icon = 1 - icon;
      if (Math.random() < .4) {
        const i = 2 + ((Math.random() * HELP_CALL.length) | 0);
        await mail.swap(i, 220);       // entre un icono y otro, una frase en rojo
        await mail.wait(400);
      }
      await mail.swap(icon, 240);
    }
  })();
});

// ---------- Email: al pulsar el icono aparece en el centro con glitch ----------
// Sin recorrido: el email se forma de la nada con el glitch analógico en el centro de la
// pantalla y se deshace igual al cerrar. Una vez en el centro, cada 1,2 s se rompe con glitch
// en rojo y dice CLICK ME TO COPY; al pulsarlo se copia el email.
(function mailPop() {
  const badge = document.querySelector(".badge-mail");
  if (!badge) return;
  const MAIL = "josepismaeltrias@gmail.com";
  const pop = document.createElement("div");
  pop.className = "mail-pop";
  pop.innerHTML = '<a class="mail-pop-link paint manual" href="mailto:' + MAIL + '" data-text="' + MAIL + '">' + MAIL + '</a>' +
    '<button class="mail-pop-close" type="button" aria-label="Close">✕</button>';
  document.body.append(pop);
  const link = pop.querySelector(".mail-pop-link");
  const measure = document.createElement("canvas").getContext("2d");

  let state = "closed";

  // Tamaño de letra: el mayor que cabe en el ancho (hasta 96 px)
  function layout() {
    measure.font = "900 100px Unbounded, system-ui, sans-serif";
    const em = measure.measureText(MAIL).width / 100;
    const fs = Math.floor(Math.min(96, innerWidth * (innerWidth <= 700 ? .8 : .78) / em));
    link.style.fontSize = fs + "px";
  }

  // Cambia el texto del email con glitch; las frases van en rojo. now = sin glitch
  const PHRASE = "CLICK ME TO COPY", COPIED = "COPIED!";
  function setText(text, now) {
    const redFrom = link.classList.contains("wkw-on");
    const red = text !== MAIL;
    if (now || reduceMotion) {
      link.textContent = link.dataset.text = text;
      link.classList.toggle("wkw-on", red);
      return;
    }
    agSwap(link, text, {
      align: "center", dur: 180,
      fromColor: redFrom ? AG_RED : "#fff", toColor: red ? AG_RED : "#fff",
      onText: () => link.classList.toggle("wkw-on", red),
    });
  }

  // Cada 1,2 s: glitch a CLICK ME TO COPY (en rojo), se queda 0,4 s y vuelve el email
  let cycleT = 0, busyUntil = 0;
  function startCycle() {
    stopCycle();
    if (reduceMotion) return;
    cycleT = setTimeout(function loop() {
      if (state !== "open") return;
      if (performance.now() < busyUntil) { cycleT = setTimeout(loop, 300); return; }
      setText(PHRASE);
      cycleT = setTimeout(() => {
        if (state === "open" && performance.now() >= busyUntil) setText(MAIL);
        cycleT = setTimeout(loop, 800);
      }, 400);
    }, 1200);
  }
  function stopCycle() { clearTimeout(cycleT); }

  // Pulsar el email lo copia al portapapeles (si el navegador no lo permite, abre el correo)
  async function copyMail() {
    // Primero el método clásico (síncrono, funciona dentro del clic en todos los navegadores)
    let ok = false;
    const t = document.createElement("textarea");
    t.value = MAIL; t.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.append(t); t.select();
    try { ok = document.execCommand("copy"); } catch (e2) {}
    t.remove();
    if (!ok) {
      try {
        await Promise.race([navigator.clipboard.writeText(MAIL), new Promise((_, no) => setTimeout(no, 600))]);
        ok = true;
      } catch (e3) {}
    }
    if (!ok) { location.href = "mailto:" + MAIL; return; }
    busyUntil = performance.now() + 1500;   // pausa el ciclo mientras se ve COPIED!
    setText(COPIED);
    setTimeout(() => { if (state === "open") setText(MAIL); }, 1100);
  }
  link.addEventListener("click", e => { e.preventDefault(); copyMail(); });

  function open() {
    if (state !== "closed") return;
    state = "opening";
    layout();
    setText(MAIL, true);
    pop.classList.add("open");
    requestAnimationFrame(() => pop.classList.add("shown"));
    link.classList.add("settled");
    // El email se forma de la nada, con glitch, en el centro
    if (!reduceMotion) agSwap(link, MAIL, { from: "", align: "center", dur: 380 });
    setTimeout(() => { state = "open"; link.focus({ preventScroll: true }); startCycle(); }, reduceMotion ? 0 : 400);
  }
  function close() {
    if (state !== "open") return;
    state = "closing";
    stopCycle();
    setText(MAIL, true);
    pop.classList.remove("shown");
    const end = () => { link.classList.remove("settled"); pop.classList.remove("open"); state = "closed"; badge.focus({ preventScroll: true }); };
    // Se deshace con glitch hasta desaparecer
    if (reduceMotion) end(); else agSwap(link, "", { blankTo: true, align: "center", dur: 300, onDone: end });
  }

  badge.addEventListener("click", e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    open();
  });
  pop.addEventListener("click", e => { if (e.target === pop || e.target.closest(".mail-pop-close")) close(); });
  addEventListener("keydown", e => { if (e.key === "Escape") close(); });
  addEventListener("resize", () => { if (state === "open") layout(); });
})();

initCRT();
initVideos();
initModal();
initCursor();
initStrikeLinks();
initReveal();
initAnalog();

// Color escurrido tras el email, con los colores de los últimos vídeos del collage
const endEl = document.querySelector(".sec-end");
initSmear(endEl, [...document.querySelectorAll(".piece video")].slice(-3), () => (innerHeight - endEl.getBoundingClientRect().top) / (innerHeight * .8));

// ---------- Pantalla curva en iPhone/iPad ----------
// Safari no aplica el filtro de ojo de pez, así que curve.js dibuja las piezas con WebGL en una malla curva
initCurveRenderer();
