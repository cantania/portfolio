/* Glitch analógico: la imagen se rompe en tiras horizontales finas que se desplazan,
   con píxeles estirados (smear) y vetas de color apagado, como una señal de vídeo
   antigua que falla. Lo usan los títulos, PEPO, el rastro del ratón y la transición. */

const AG_DPR = Math.min(devicePixelRatio || 1, 2);
const agRnd = (a, b) => a + Math.random() * (b - a);

// Color de las vetas, como los errores de color de un VHS: morados apagados, el desajuste
// magenta/verde típico de la crominancia, algo de cian sucio y bastantes grises (luminancia).
// Un 25 % son los colores vivos de antes (morado, magenta y cian de neón)
const AG_PALETTE = [
  [.25,  ["#7a22c2", "#9433d6", "#b04de0", COLORS.vfx, "#1fb5a8", COLORS.anim]], // vivos
  [.24,  ["#5b3a8a", "#6e4aa3", "#4a2f6e", "#7d5aa8"]], // morados apagados
  [.105, ["#a84a7f", "#c2649a", "#8a3d68"]],            // magenta
  [.105, ["#3f8f6a", "#2f6f5a", "#5fae7f"]],            // verde
  [.075, ["#3a8a95", "#2c6e7a", "#6aa8b0"]],            // cian sucio
  [.18,  ["#d8d6d2", "#9a9894", "#6a6866", "#f2f0ea"]], // grises y blancos
  [.045, ["#1a1420", "#0d0b10"]],                       // casi negro
];
function agColor() {
  let r = Math.random();
  for (const [p, list] of AG_PALETTE) {
    if ((r -= p) < 0) return list[(Math.random() * list.length) | 0];
  }
  return "#9a9894";
}

// Alto de una línea de glitch: casi todas finas y, 1 de cada 8 más o menos, una gorda
const agLineH = (thin, fat) => Math.random() < .125 ? agRnd(...fat) : agRnd(...thin);

// Vetas horizontales por toda la superficie; darken oscurece las filas que toca
function drawStreaks(ctx, W, H, density, darken = 0) {
  let y = 0;
  while (y < H) {
    const h = agLineH([1, 6], [8, 22]);
    if (Math.random() < density) {
      if (darken) {
        ctx.globalAlpha = darken;
        ctx.fillStyle = "#05030a";
        ctx.fillRect(0, y, W, h);
      }
      const n = 1 + ((Math.random() * 4) | 0);
      for (let i = 0; i < n; i++) {
        const len = 20 + Math.pow(Math.random(), 2) * W * .6;
        ctx.globalAlpha = agRnd(.25, .9);
        ctx.fillStyle = agColor();
        ctx.fillRect(Math.random() * W - len * .2, y, len, Math.max(1, h * Math.random()));
      }
    }
    y += h;
  }
  ctx.globalAlpha = 1;
}

// Pinta en un canvas el texto de un elemento tal y como se ve (fuente, tamaño, espaciado).
// Admite varias líneas separadas por saltos de línea
function agTextCanvas(el, text, align = "left", color = "#fff") {
  const cs = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  const c = document.createElement("canvas");
  c.width = Math.max(1, r.width * AG_DPR);
  c.height = Math.max(1, r.height * AG_DPR);
  const ctx = c.getContext("2d");
  ctx.scale(AG_DPR, AG_DPR);
  ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
  ctx.textBaseline = "middle";
  ctx.textAlign = align;
  ctx.fillStyle = color;
  const fs = parseFloat(cs.fontSize);
  const lines = text.split("\n");
  const lh = parseFloat(cs.lineHeight) || fs;
  const y0 = (r.height - lines.length * lh) / 2 + lh / 2;
  lines.forEach((line, i) =>
    ctx.fillText(line.trim(), align === "center" ? r.width / 2 : 0, y0 + i * lh + fs * .04));
  return { canvas: c, w: r.width, h: r.height };
}

// Un fotograma de glitch. A y B son canvas del mismo tamaño (w × h);
// cov es la parte de B que se ve (para pasar de un texto a otro). k = intensidad 0–1.
function agFrame(ctx, A, B, cov, k, ox, oy) {
  const { w, h } = A;
  let y = 0;
  while (y < h) {
    const bh = agLineH([1, 3 + 8 * k], [10, 16 + 20 * k]); // alguna tira gorda
    const src = B && Math.random() < cov ? B : A;
    if (Math.random() < .08 * k) { y += bh; continue; } // fila perdida
    // La mayoría de filas se mueven poco; algunas saltan mucho
    const dx = Math.random() < .35 * k ? (Math.random() - .5) * w * .5 * k : (Math.random() - .5) * 8 * k;
    ctx.drawImage(src.canvas, 0, y * AG_DPR, w * AG_DPR, bh * AG_DPR, ox + dx, oy + y, w, bh);

    // Teñido de la fila
    if (Math.random() < .28 * k) {
      ctx.globalCompositeOperation = "source-atop";
      ctx.globalAlpha = .75;
      ctx.fillStyle = agColor();
      ctx.fillRect(ox + dx - w, oy + y, w * 3, bh);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
    }
    // Smear: una columna de 1–3 px estirada en horizontal
    if (Math.random() < .2 * k) {
      const sx = Math.random() * w, sw = 1 + Math.random() * 3;
      const len = 40 + Math.random() * w * .8 * k;
      const toLeft = Math.random() < .5;
      ctx.globalAlpha = .85;
      ctx.drawImage(src.canvas, sx * AG_DPR, y * AG_DPR, sw * AG_DPR, bh * AG_DPR,
        ox + dx + (toLeft ? sx - len : sx), oy + y, len, bh);
      ctx.globalAlpha = 1;
    }
    y += bh;
  }
}

// Ráfaga de glitch sobre un elemento de texto (el texto real se oculta mientras dura)
function agBurst(el, dur = 220, k = 1) {
  if (el._ag || reduceMotion || !fxEnabled("glitches")) return;
  const r = el.getBoundingClientRect();
  if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
  el._ag = true;

  const A = agTextCanvas(el, el.dataset.text || el.textContent.trim(), el.classList.contains("pepo") ? "center" : "left");
  const px = A.w * .35 + 40, py = A.h * .35;
  const layer = document.createElement("canvas");
  layer.className = "ag-layer";
  const LW = A.w + px * 2, LH = A.h + py * 2;
  layer.width = LW * AG_DPR; layer.height = LH * AG_DPR;
  Object.assign(layer.style, { left: `${-px}px`, top: `${-py}px`, width: `${LW}px`, height: `${LH}px` });
  const ctx = layer.getContext("2d");
  ctx.scale(AG_DPR, AG_DPR);
  el.append(layer);
  el.classList.add("ag-hide");

  const start = performance.now();
  let tick = 0;
  (function frame(now) {
    const p = (now - start) / dur;
    if (p >= 1) {
      layer.remove();
      el.classList.remove("ag-hide");
      el._ag = false;
      return;
    }
    if (tick++ % 2 === 0) {
      ctx.clearRect(0, 0, LW, LH);
      const kk = k * Math.max(.3, Math.sin(Math.PI * p));
      if (Math.random() < .15) ctx.drawImage(A.canvas, px, py, A.w, A.h); // fotograma limpio
      else agFrame(ctx, A, null, 0, kk, px, py);
      drawStreaks(ctx, LW, LH, .06 * kk);
    }
    requestAnimationFrame(frame);
  })(start);
}

// Cambia el texto de un elemento con glitch: durante dur ms se mezclan filas del texto
// anterior y del nuevo. Los dos se alinean abajo (y a la izquierda o al centro)
// onText(text) se llama al poner el texto nuevo y antes de medirlo (para ajustar el tamaño)
// fromColor / toColor: color del texto que sale y del que entra (por defecto, blanco)
// from: texto de partida (con "" el texto aparece desde la nada, con glitch)
// blankTo: el texto desaparece con glitch en vez de cambiar; onDone se llama al terminar
function agSwap(el, text, { dur = 180, align = "left", onText, fromColor = "#fff", toColor = "#fff", from, blankTo = false, onDone } = {}) {
  if (el._ag || reduceMotion || !fxEnabled("glitches") || el.getBoundingClientRect().bottom < 0) {
    if (!blankTo) { el.textContent = el.dataset.text = text; onText && onText(text); }
    onDone && onDone();
    return;
  }
  el._ag = true;
  const oldT = agTextCanvas(el, from !== undefined ? from : (el.dataset.text || el.textContent), align, fromColor);
  if (!blankTo) { el.textContent = el.dataset.text = text; onText && onText(text); }
  const newT = agTextCanvas(el, blankTo ? "" : text, align, toColor);

  // Lienzos del mismo tamaño con cada texto colocado en su sitio
  const W = Math.max(oldT.w, newT.w), H = Math.max(oldT.h, newT.h);
  const place = t => {
    const c = document.createElement("canvas");
    c.width = W * AG_DPR; c.height = H * AG_DPR;
    c.getContext("2d").drawImage(t.canvas, (align === "center" ? (W - t.w) / 2 : 0) * AG_DPR, (H - t.h) * AG_DPR);
    return { canvas: c, w: W, h: H };
  };
  const A = place(oldT), B = place(newT);

  const px = 40, py = H * .3;
  const LW = W + px * 2, LH = H + py * 2;
  const layer = document.createElement("canvas");
  layer.className = "ag-layer";
  layer.width = LW * AG_DPR; layer.height = LH * AG_DPR;
  Object.assign(layer.style, {
    left: `${-px - (align === "center" ? (W - newT.w) / 2 : 0)}px`,
    top: `${-py - (H - newT.h)}px`,
    width: `${LW}px`, height: `${LH}px`,
  });
  const ctx = layer.getContext("2d");
  ctx.scale(AG_DPR, AG_DPR);
  el.append(layer);
  el.classList.add("ag-hide");

  const start = performance.now();
  (function frame(now) {
    const p = Math.min((now - start) / dur, 1);
    if (p >= 1) { onDone && onDone(); layer.remove(); el.classList.remove("ag-hide"); el._ag = false; return; }
    ctx.clearRect(0, 0, LW, LH);
    agFrame(ctx, A, B, p, .9, px, py);
    drawStreaks(ctx, LW, LH, .1);
    requestAnimationFrame(frame);
  })(start);
}

// Glitch en reposo: cada texto con efecto se rompe de vez en cuando, y sin parar mientras
// el ratón está encima (de su tarjeta, panel o enlace). Si el elemento tiene una lista de
// textos en el._cycle, en cada glitch de reposo pasa al siguiente

function initAnalog() {
  if (reduceMotion) return;
  document.querySelectorAll(".glitch:not(.pepo):not(.manual), .paint:not(.role):not(.manual)").forEach(el => {
    const hero = el.closest(".hero");
    function idle() {
      if (!document.hidden && !el._hover && fxEnabled("glitches")) {
        if (el._cycle) {
          el._ci = ((el._ci || 0) + 1) % el._cycle.length;
          agSwap(el, el._cycle[el._ci], { dur: 240 });
        } else agBurst(el, agRnd(120, 300), agRnd(.5, 1));
      }
      setTimeout(idle, agRnd(1800, 4500) * (hero ? .8 : 1.5));
    }
    setTimeout(idle, agRnd(300, 2500));

    const host = el.closest(".card, .panel, .jump, .piece") || el;
    host.addEventListener("mouseenter", () => {
      el._hover = true;
      (function hoverLoop() {
        if (!el._hover) return;
        agBurst(el, agRnd(150, 260), .7);
        setTimeout(hoverLoop, agRnd(280, 520));
      })();
    });
    host.addEventListener("mouseleave", () => { el._hover = false; });
  });
}

// ---------- Insignias de canvas: iconos y frases que cambian con glitch ----------
// Una insignia es un <a> de tamaño fijo con un <canvas> encima. Tiene varios estados (un
// icono, una palabra...) y pasa de uno a otro mezclando filas con el mismo glitch analógico.
// Los estados rojos (red: true) llevan el resplandor rojo de PEPO.
const AG_RED = "#d4142a";
const AG_ICON_MAIL = "M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z";
const AG_ICON_PHONE = "M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z";

// Dibujantes de estados (devuelven una función draw(ctx, W, H))
function agText(text, { size = 12, align = "left", color = "#fff" } = {}) {
  return (ctx, W, H) => {
    ctx.font = `900 ${size}px Unbounded, system-ui, sans-serif`;
    if ("letterSpacing" in ctx) ctx.letterSpacing = size > 16 ? "-1px" : ".04em";
    ctx.textBaseline = "middle"; ctx.textAlign = align; ctx.fillStyle = color;
    ctx.fillText(text, align === "right" ? W : 0, H / 2 + size * .04);
  };
}
// n chevrones "<" de alto h y ancho w (más altos que anchos), con huecos gap y trazo stroke
function agChevrons(n, { h = 60, w = 17, gap = 9, stroke = 6, align = "left", color = "#fff" } = {}) {
  return (ctx, W, H) => {
    const total = n * w + (n - 1) * gap;
    const x0 = align === "right" ? W - total : 0, y0 = (H - h) / 2;
    ctx.strokeStyle = color; ctx.lineWidth = stroke; ctx.lineJoin = "miter"; ctx.lineCap = "butt"; ctx.miterLimit = 10;
    for (let i = 0; i < n; i++) {
      const x = x0 + stroke / 2 + i * (w + gap);
      ctx.beginPath();
      ctx.moveTo(x + w - stroke / 2, y0);
      ctx.lineTo(x, y0 + h / 2);
      ctx.lineTo(x + w - stroke / 2, y0 + h);
      ctx.stroke();
    }
  };
}
function agIcon(path, { size = 28, align = "left", color = "#fff" } = {}) {
  const p = new Path2D(path);
  return (ctx, W, H) => {
    ctx.save();
    ctx.translate(align === "right" ? W - size : 0, (H - size) / 2);
    ctx.scale(size / 24, size / 24);
    ctx.fillStyle = color; ctx.fill(p);
    ctx.restore();
  };
}
// Ancho que ocupa un texto dibujado con agText (para dimensionar la insignia)
function agMeasure(text, size) {
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.font = `900 ${size}px Unbounded, system-ui, sans-serif`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = ".04em";
  return ctx.measureText(text).width;
}

function agBadge(link, W, H, states) {
  const canvas = link.querySelector("canvas");
  const px = 40, py = 12, LW = W + px * 2, LH = H + py * 2;
  link.style.width = W + "px"; link.style.height = H + "px";
  canvas.width = LW * AG_DPR; canvas.height = LH * AG_DPR;
  Object.assign(canvas.style, { left: -px + "px", top: -py + "px", width: LW + "px", height: LH + "px" });
  const ctx = canvas.getContext("2d");
  ctx.scale(AG_DPR, AG_DPR);

  // Cada estado se pinta una vez en su propio canvas
  const cache = states.map(s => {
    const c = document.createElement("canvas");
    c.width = W * AG_DPR; c.height = H * AG_DPR;
    const x = c.getContext("2d");
    x.scale(AG_DPR, AG_DPR);
    s.draw(x, W, H);
    return { canvas: c, w: W, h: H };
  });

  let cur = 0;
  const show = i => {
    ctx.clearRect(0, 0, LW, LH);
    ctx.drawImage(cache[i].canvas, px, py, W, H);
    canvas.classList.toggle("red", !!states[i].red);
    cur = i;
  };
  show(0);

  // Pasa del estado actual a to con glitch (dur ms); devuelve una promesa
  const swap = (to, dur = 260, k = 1) => new Promise(resolve => {
    if (reduceMotion || document.hidden || !fxEnabled("glitches")) { show(to); return resolve(); }
    const A = cache[cur], B = cache[to], start = performance.now();
    let tick = 0;
    (function frame(now) {
      const p = Math.min((now - start) / dur, 1);
      if (p >= 1) { show(to); return resolve(); }
      if (tick++ % 2 === 0) {
        ctx.clearRect(0, 0, LW, LH);
        agFrame(ctx, A, B, p, k, px, py);
        drawStreaks(ctx, LW, LH, .05 * k);
        canvas.classList.toggle("red", !!states[p > .5 ? to : cur].red);
      }
      requestAnimationFrame(frame);
    })(start);
  });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  return { swap, wait, show, get cur() { return cur; } };
}
