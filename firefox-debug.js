/* Diagnostico local de Firefox. No se carga en los demas navegadores. */
(() => {
  if (window.portfolioDebug) return;
  const section = !!document.body.dataset.cat;
  // los ajustes de la portada y de las secciones se guardan por separado (sus valores normales difieren)
  const key = "portfolio-firefox-debug-v4" + (section ? "-sec" : "");
  const groups = [
    ["Imagen", [
      ["svgcurve", "Ojo de pez SVG (sin WebGL)"],
      ["curve", "Ojo de pez WebGL"], ["grain", "Grain de pantalla"],
      ["textgrain", "Grain de textos"], ["glow", "Glow de textos"],
      ["chromatic", "Bordes de texto magenta y cian"], ["tv", "TV: líneas, reflejo y viñeta"],
      ["lines", "Líneas diagonales"], ["smear", "Estelas bajo el email"],
      ["backgrounds", "Fondos y resplandor de ratón"],
    ]],
    ["Animación", [
      ["glitches", "Glitches de textos e iconos"], ["roles", "Cambio de roles"],
      ["name", "Cambio JOSEP / PEPO"], ["transitions", "Transiciones entre páginas"],
      ["cursor", "Cursor y rastro"], ["vinyl", "Animación del vinilo"], ["audio", "Música"],
    ]],
    ["Renderizado y scroll", [
      ["webgl", "Render WebGL (OFF muestra HTML)"], ["text", "Textos y capas superpuestas"],
      ["videos", "Reproducir vídeos"], ["uploads", "Copiar vídeos a la GPU"],
      ["scroll", "Scroll programado (OFF = nativo)"], ["pauseVideos", "Pausar vídeos durante el scroll"],
      ["lightCSS", "Modo CSS ligero de Firefox"],
    ]],
  ];
  const original = Object.fromEntries(groups.flatMap(([, entries]) => entries.map(([id]) => [id, true])));
  original.svgcurve = false;
  // secciones: WebGL (plano al hacer scroll, curvo al parar). Portada: filtro SVG
  const defaults = { ...original, svgcurve: !section, webgl: section, scroll: false };
  let saved;
  try { saved = JSON.parse(sessionStorage.getItem(key)); } catch (_) {}
  const state = { ...defaults };
  for (const id of Object.keys(state)) if (saved && typeof saved[id] === "boolean") state[id] = saved[id];
  const root = document.documentElement;
  let panel, stats, status, previous = 0, elapsed = 0, count = 0, worst = 0, slow = 0;
  const inputs = new Map();
  const nativePlay = HTMLMediaElement.prototype.play;
  const decorative = media => media.matches(".piece-media video, .panel-media video");
  HTMLMediaElement.prototype.play = function (...args) {
    if (!state.videos && decorative(this)) return Promise.resolve();
    return nativePlay.apply(this, args);
  };
  function apply(changed) {
    for (const id of Object.keys(state)) {
      root.classList.toggle(`fxdbg-no-${id}`, !state[id]);
      if (inputs.has(id)) inputs.get(id).checked = state[id];
    }
    // Esta opcion permite comparar tambien las restricciones CSS originales de Firefox.
    if (typeof IS_FIREFOX !== "undefined" && IS_FIREFOX) {
      root.classList.toggle("ff", state.lightCSS);
      root.classList.toggle("lite", state.lightCSS);
    }
    if (window.portfolioAudio) window.portfolioAudio.muted = !state.audio;
    document.querySelectorAll(".piece-media video, .panel-media video").forEach(v => {
      if (!state.videos) v.pause();
      else if (changed === "videos" || changed === "reset") {
        const r = v.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight) v.play().catch(() => {});
      }
    });
    try { sessionStorage.setItem(key, JSON.stringify(state)); } catch (_) {}
    dispatchEvent(new CustomEvent("fxdebugchange", { detail: { key: changed } }));
    if (status) status.textContent = `Modo: ${state.webgl ? "WebGL" : state.svgcurve ? "HTML + SVG" : "HTML plano"}. Ajustes guardados en esta pestaña.`;
    previous = elapsed = count = worst = slow = 0;
  }
  const api = window.portfolioDebug = {
    enabled: id => state[id] !== false,
    get state() { return { ...state }; },
    renderMs: 0,
    set(id, value) {
      if (!(id in defaults)) throw new Error(`Opcion desconocida: ${id}`);
      state[id] = !!value;
      if (id === "webgl" && value) state.svgcurve = false;
      if (id === "svgcurve" && value) { state.webgl = false; state.scroll = false; }
      apply(id);
    },
    reset() { Object.assign(state, original); apply("reset"); },
    native() { Object.assign(state, defaults, { svgcurve: false, webgl: false }); apply("reset"); },
    svg() { Object.assign(state, { svgcurve: true, glow: true, webgl: false, scroll: false }); apply("reset"); },
  };
  const css = document.createElement("style");
  css.textContent = `
    .fx-debug {position:fixed;right:12px;bottom:12px;z-index:2147483647;width:min(350px,calc(100vw - 24px));
      color:#eee;background:#101214;border:1px solid #626970;border-radius:12px;box-shadow:0 8px 30px #0009;
      font:13px/1.4 system-ui,sans-serif;letter-spacing:normal;text-transform:none;text-shadow:none;
      pointer-events:auto;isolation:isolate;touch-action:auto;color-scheme:dark;}
    .fx-debug * {box-sizing:border-box;animation:none!important;transition:none!important;text-shadow:none!important;}
    .fx-debug summary {cursor:pointer;padding:12px 14px;font-weight:700;user-select:none;}
    .fx-debug .fx-content {padding:0 14px 14px;max-height:65vh;overflow:auto;overscroll-behavior:contain;touch-action:auto;}
    .fx-debug output {display:block;background:#20272b;color:#aaf2c8;font:12px/1.6 ui-monospace,monospace;
      padding:8px;border-radius:5px;min-height:54px;font-variant-numeric:tabular-nums;white-space:pre-line;}
    .fx-debug p {margin:8px 0;color:#b8bec4;font-size:11px;}
    .fx-debug fieldset {margin:12px 0;border:0;border-top:1px solid #353c42;padding:7px 0 0;}
    .fx-debug legend {padding-right:8px;color:#b9d8ee;font-weight:600;}
    .fx-debug label {display:flex;align-items:center;gap:9px;padding:5px 0;cursor:pointer;}
    .fx-debug input {width:16px;height:16px;margin:0;flex:none;accent-color:#89dcac;}
    .fx-debug .fx-actions {display:flex;gap:6px;flex-wrap:wrap;margin:10px 0;}
    .fx-debug button {font:12px system-ui,sans-serif;color:#eee;border:1px solid #596168;background:#292f35;
      border-radius:5px;padding:7px 9px;cursor:pointer;}
    .fx-debug button:focus-visible,.fx-debug input:focus-visible {outline:2px solid #89dcac;outline-offset:2px;}
    html.fxdbg-no-tv .crt-frame,html.fxdbg-no-tv body::after,
    html.fxdbg-no-grain .grain {display:none!important;}
    html.fxdbg-no-textgrain {--noise:none!important;}
    html.fxdbg-no-backgrounds .aurora,html.fxdbg-no-backgrounds .glow,
    html.fxdbg-no-cursor .cursor,html.fxdbg-no-cursor .trail {display:none!important;}
    html.fxdbg-no-lines .panel-lines,html.fxdbg-no-smear .smear {visibility:hidden!important;}
    html.fxdbg-no-glow .paint,html.fxdbg-no-glow .glitch,html.fxdbg-no-glow .badge canvas,
    html.fxdbg-no-glow .sound-btn {filter:none!important;text-shadow:none!important;}
    html.fxdbg-no-chromatic body {text-shadow:none!important;}
    html.fxdbg-no-vinyl .sound-btn * {animation-play-state:paused!important;}
    html.fxdbg-no-glitches .paint,html.fxdbg-no-glitches .glitch {animation:none!important;}
    html.fxdbg-no-text:not(.gl) .paint,html.fxdbg-no-text:not(.gl) .glitch,
    html.fxdbg-no-text:not(.gl) .cap,html.fxdbg-no-text:not(.gl) .intro,
    html.fxdbg-no-text:not(.gl) .badge {opacity:0!important;}
  `;
  document.head.append(css);
  function init() {
    panel = document.createElement("details");
    panel.className = "fx-debug keep-out";
    panel.open = true;
    const heading = document.createElement("summary");
    heading.textContent = "Debug Firefox";
    panel.append(heading);
    const content = document.createElement("div");
    content.className = "fx-content";
    stats = document.createElement("output");
    stats.textContent = "Midiendo fotogramas...";
    const help = document.createElement("p");
    help.textContent = "Prueba SVG + glow con scroll nativo, sin WebGL. Desactiva Ojo de pez SVG y compara los FPS al hacer scroll. SVG y WebGL son alternativas: activar uno apaga el otro. El modo CSS ligero conserva las restricciones originales de Firefox.";
    const actions = document.createElement("div");
    actions.className = "fx-actions";
    const button = (text, fn) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = text; b.onclick = fn; actions.append(b);
    };
    button("Modo fluido (HTML)", () => api.native());
    button("Probar SVG + glow", () => api.svg());
    button("Restaurar original", () => api.reset());
    button("Todo OFF", () => {
      for (const id of Object.keys(state)) state[id] = id === "lightCSS";
      apply("reset");
    });
    button("Copiar diagnóstico", async () => {
      const report = JSON.stringify({ page:location.href, browser:navigator.userAgent, metrics:stats.textContent, settings:state }, null, 2);
      try { await navigator.clipboard.writeText(report); status.textContent = "Diagnóstico copiado."; }
      catch (_) { status.textContent = "No se pudo copiar. Disponible en window.portfolioDebug.state."; }
    });
    content.append(stats, help, actions);
    for (const [title, entries] of groups) {
      const fieldset = document.createElement("fieldset"), legend = document.createElement("legend");
      legend.textContent = title; fieldset.append(legend);
      for (const [id, text] of entries) {
        const label = document.createElement("label"), input = document.createElement("input");
        input.type = "checkbox"; input.checked = state[id]; input.dataset.effect = id;
        input.onchange = () => api.set(id, input.checked);
        label.append(input, document.createTextNode(text));
        inputs.set(id, input); fieldset.append(label);
      }
      content.append(fieldset);
    }
    status = document.createElement("p");
    content.append(status); panel.append(content); document.body.append(panel);
    apply("reset");
    requestAnimationFrame(tick);
  }
  function tick(now) {
    requestAnimationFrame(tick);
    if (document.hidden) { previous = 0; return; }
    if (previous) {
      const dt = now - previous;
      elapsed += dt; count++; worst = Math.max(worst, dt); if (dt > 25) slow++;
    }
    previous = now;
    if (elapsed < 700 || !count) return;
    stats.textContent = `FPS ${(count * 1000 / elapsed).toFixed(0)} | frame ${(elapsed / count).toFixed(1)} ms\nJS render ${api.renderMs.toFixed(1)} ms | peor ${worst.toFixed(0)} ms | lentos ${slow}`;
    elapsed = count = worst = slow = 0;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once:true });
  else init();
})();
