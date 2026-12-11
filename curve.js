/* Pantalla curva con WebGL (iPhone/iPad).
   Safari no aplica el filtro SVG del ojo de pez a contenido HTML, así que aquí las piezas de la
   página (vídeos, imágenes, pies de foto y la intro) se dibujan sobre una malla 3D que se curva
   como el cristal de un tubo: cada pieza es una rejilla de 16×16 cuyos vértices se desplazan con
   la misma fórmula de barril que usa el ojo de pez de escritorio (CRT_K y CRT_ZOOM de common.js).
   El HTML original sigue en la página, invisible, para el scroll y los clics. */
(() => {
  const scroller = document.querySelector(".crt-scroll");
  const pieces = [...document.querySelectorAll(".piece")];
  const introEls = [...document.querySelectorAll(".intro")];   // una por sección
  const home = !!document.querySelector(".hero");   // portada
  if (!scroller || (!pieces.length && !home) || !fxEnabled("webgl")) return;

  // Móvil (pantalla táctil): el lienzo se pinta a 1,5× y sin antialias (casi la mitad de píxeles;
  // con la curva y el grano no se nota). Fuera de Firefox, el desenfoque de las esquinas del tubo
  // (antes un backdrop-filter de CSS, carísimo sobre un lienzo que cambia en cada fotograma) se hace aquí
  const TOUCH = matchMedia("(hover: none)").matches;
  // Diagnóstico (?dbg=1): cada parte se puede apagar desde un panel para ver qué frena
  const DBG = { on: /[?&]dbg=1/.test(location.search) && !FIREFOX_DEBUG, gl: true, vid: true, text: true, grain: true, domvid: true };
  // Secciones: mientras haces scroll se ve la página HTML (scroll nativo, sin WebGL); al parar, el
  // lienzo curvo la tapa y la curva se infla. ?hyb=0 vuelve al modo anterior (WebGL siempre)
  const HYB = !IPHONE && !!document.body.dataset.cat && !/[?&]hyb=0/.test(location.search);
  let flat = HYB, bend = HYB ? 0 : 1;   // flat: manda el HTML · bend: cuánta curva (0..1)
  const FF = document.documentElement.classList.contains("ff");
  // Firefox va como el móvil: 1,5× y sin antialias (pintar a 2× con antialias le cuesta mucho)
  const gdpr = Math.min(TOUCH || FF ? 1.5 : 2, window.devicePixelRatio || 1);
  // Móvil: sin desenfoque en las esquinas (más fluido)
  const BLUR = !TOUCH && !document.documentElement.classList.contains("ff") && !document.documentElement.classList.contains("lite");
  const cv = document.createElement("canvas");
  const gl = cv.getContext("webgl", { alpha: false, antialias: !TOUCH && !FF && !BLUR, premultipliedAlpha: true });
  if (!gl) return;
  window.__curveRendererReady = true;

  window.__glCanvas = cv;   // la transición de glitch (common.js) corta y mueve este lienzo
  const wrap = document.createElement("div");
  wrap.style.cssText = `position:${IPHONE ? "fixed;left:0" : "sticky"};top:0;height:0;z-index:${HYB ? 400 : 0};pointer-events:none`;
  cv.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;display:block";
  wrap.append(cv);
  scroller.prepend(wrap);
  document.documentElement.classList.add(HYB ? "hyb" : "gl");

  // ---------- Programa ----------
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, `
    attribute vec2 a;
    uniform vec4 uRect;   // x, y, ancho, alto en píxeles (origen arriba a la izquierda)
    uniform vec2 uView;
    uniform float uK, uZoom;
    varying vec2 vUv;
    void main() {
      vec2 p = uRect.xy + a * uRect.zw;
      vec2 s = vec2(p.x / uView.x * 2. - 1., 1. - p.y / uView.y * 2.);
      // barril: se resuelve el radio con Newton (converge también con curvas fuertes)
      vec2 f = s * uZoom;
      float r = length(f), t = r;
      for (int i = 0; i < 6; i++) t -= (t + uK * t * t * t - r) / (1. + 3. * uK * t * t);
      gl_Position = vec4(r > 0. ? f * (t / r) : f, 0., 1.);
      vUv = a;
    }`));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `
    precision mediump float;
    uniform sampler2D uTex;
    uniform vec4 uCrop;   // desplazamiento y escala del recorte (object-fit: cover)
    uniform float uSat, uAlpha, uUsePoly, uGrain, uScreen;
    uniform sampler2D uNoise;
    uniform vec2 uNoiseOff;
    uniform vec2 uPoly[4];   // recorte poligonal (clip-path de los paneles de la portada), en coordenadas 0..1
    varying vec2 vUv;
    void main() {
      // Grano de película de toda la pantalla: se mezcla como "overlay" (2 × origen × destino)
      if (uScreen > .5) {
        float n = texture2D(uNoise, gl_FragCoord.xy / ${(128 * gdpr).toFixed(1)} + uNoiseOff).r;
        gl_FragColor = vec4(vec3(.5 + (n - .5) * ${typeof IS_FIREFOX !== "undefined" && IS_FIREFOX ? ".06" : ".12"}), .5);   // Firefox: la mitad
        return;
      }
      if (uUsePoly > .5) {
        float s0 = 0., s1 = 0.;
        for (int i = 0; i < 4; i++) {
          vec2 a = uPoly[i], b = uPoly[i == 3 ? 0 : i + 1];
          float cr = (b.x - a.x) * (vUv.y - a.y) - (b.y - a.y) * (vUv.x - a.x);
          if (cr < 0.) s0 = 1.; else s1 = 1.;
        }
        if (s0 > .5 && s1 > .5) discard;
      }
      vec4 c = texture2D(uTex, uCrop.xy + vUv * uCrop.zw);
      if (uGrain > 0.) c.rgb *= 1. - uGrain * (1. - texture2D(uNoise, gl_FragCoord.xy / 128. + uNoiseOff).r);
      float g = dot(c.rgb, vec3(.299, .587, .114));
      gl_FragColor = vec4(mix(vec3(g * c.a), c.rgb, uSat), c.a) * uAlpha;
    }`));
  gl.bindAttribLocation(prog, 0, "a");
  gl.linkProgram(prog);

  // ---------- Paso final: desenfoque de las esquinas (como el .crt-frame::before de escritorio) ----------
  // La escena se pinta en una textura y aquí se mezcla con una versión desenfocada según una
  // máscara elíptica: nada en el centro y cada vez más hacia las esquinas
  // Para que cueste poco: el desenfoque se calcula a media resolución (¼ de píxeles) y solo donde
  // la máscara lo pide; luego la pasada final mezcla la escena nítida con esa versión borrosa
  const FULL_VS = `
    attribute vec2 a;
    varying vec2 vUv;
    void main() { vUv = vec2(a.x, 1. - a.y); gl_Position = vec4(a.x * 2. - 1., 1. - a.y * 2., 0., 1.); }`;
  const MASK = `
    uniform vec2 uView;    // tamaño de la pantalla en px
    uniform float uIcons;  // secciones: sin desenfoque alrededor de los iconos de las esquinas
    float ramp(vec2 d) { return clamp((length(d) - .55) / .45, 0., 1.); }
    float mask(vec2 uv) {
      float m = ramp((uv - .5) / vec2(.8, .78));
      if (uIcons > .5) {
        vec2 px = vec2(uv.x, 1. - uv.y) * uView;   // px desde arriba a la izquierda
        vec2 e = vec2(.09, .08) * uView.x;
        m *= ramp((px - vec2(.052, .07) * uView.x) / e);
        m *= ramp((px - vec2(.954, .07) * uView.x) / e);
      }
      return m;
    }`;
  const mkProg = fs => {
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, FULL_VS));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, "a");
    gl.linkProgram(p);
    return p;
  };
  // Desenfoque (a media resolución): 13 muestras en dos anillos, con las direcciones ya calculadas
  const blurP = mkProg(`
    precision mediump float;
    uniform sampler2D uScene;
    uniform vec2 uPx;      // 7 px en coordenadas de textura
    varying vec2 vUv;
    ${MASK}
    void main() {
      if (mask(vUv) < .01) { gl_FragColor = vec4(0.); return; }
      vec4 b = texture2D(uScene, vUv);
      b += .6 * (texture2D(uScene, vUv + vec2(1., 0.) * uPx) + texture2D(uScene, vUv + vec2(-1., 0.) * uPx)
               + texture2D(uScene, vUv + vec2(.5, .866) * uPx) + texture2D(uScene, vUv + vec2(-.5, .866) * uPx)
               + texture2D(uScene, vUv + vec2(.5, -.866) * uPx) + texture2D(uScene, vUv + vec2(-.5, -.866) * uPx));
      b += .3 * (texture2D(uScene, vUv + vec2(0., 2.) * uPx) + texture2D(uScene, vUv + vec2(0., -2.) * uPx)
               + texture2D(uScene, vUv + vec2(1.732, 1.) * uPx) + texture2D(uScene, vUv + vec2(-1.732, 1.) * uPx)
               + texture2D(uScene, vUv + vec2(1.732, -1.) * uPx) + texture2D(uScene, vUv + vec2(-1.732, -1.) * uPx));
      gl_FragColor = b / 6.4;
    }`);
  // Pasada final: escena nítida + versión borrosa según la máscara
  const post = mkProg(`
    precision mediump float;
    uniform sampler2D uScene, uBlur;
    varying vec2 vUv;
    ${MASK}
    void main() {
      vec4 c = texture2D(uScene, vUv);
      float m = mask(vUv);
      if (m > .01) c = mix(c, texture2D(uBlur, vUv), m);
      gl_FragColor = c;
    }`);
  const icons = document.body.dataset.cat ? 1 : 0;
  gl.useProgram(blurP);
  const uBlurPx = gl.getUniformLocation(blurP, "uPx"), uBlurView = gl.getUniformLocation(blurP, "uView");
  gl.uniform1i(gl.getUniformLocation(blurP, "uScene"), 2);
  gl.uniform1f(gl.getUniformLocation(blurP, "uIcons"), icons);
  gl.useProgram(post);
  const uPostView = gl.getUniformLocation(post, "uView");
  gl.uniform1i(gl.getUniformLocation(post, "uScene"), 2);
  gl.uniform1i(gl.getUniformLocation(post, "uBlur"), 3);
  gl.uniform1f(gl.getUniformLocation(post, "uIcons"), icons);
  let fbo = null, sceneTex = null, fboHalf = null, halfTex = null;

  gl.useProgram(prog);
  const U = n => gl.getUniformLocation(prog, n);
  const uK = U("uK"), uZoom = U("uZoom");
  const uRect = U("uRect"), uView = U("uView"), uCrop = U("uCrop"), uSat = U("uSat"), uAlpha = U("uAlpha"), uUsePoly = U("uUsePoly"), uPoly = U("uPoly"), uGrain = U("uGrain"), uNoiseOff = U("uNoiseOff"), uScreen = U("uScreen");
  gl.uniform1i(U("uTex"), 0); gl.uniform1i(U("uNoise"), 1);
  gl.uniform1f(U("uK"), CRT_K);
  gl.uniform1f(U("uZoom"), CRT_ZOOM);

  // Rejilla unidad de 16×16
  const N = 16, verts = [], idx = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) verts.push(i / N, j / N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);   // "a" está en la posición 0 en los dos programas
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const newTex = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  };
  // Grano de película para los textos: ruido que salta de posición a golpes (unidad de textura 1)
  const noiseTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d"), d = x.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0);
    gl.activeTexture(gl.TEXTURE1);
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.activeTexture(gl.TEXTURE0);
    return t;
  })();
  const upload = src => { try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); return true; } catch (e) { return false; } };

  // ---------- Texto del HTML → lienzo 2D (palabra a palabra, en su sitio exacto) ----------
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  function textCanvas(el, color, glow) {
    const box = el.getBoundingClientRect();
    const c = document.createElement("canvas");
    const P = 16;   // margen alrededor de la caja para que el glow no se corte (= it.pad)
    c.width = Math.max(1, Math.ceil((box.width + P * 2) * dpr)); c.height = Math.max(1, Math.ceil((box.height + P * 2) * dpr));
    const ctx = c.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.translate(P, P);
    ctx.textBaseline = "middle";
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n; (n = walker.nextNode());) {
      const cs = getComputedStyle(n.parentElement);
      ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      if ("letterSpacing" in ctx) ctx.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
      const col = cs.color;
      ctx.fillStyle = /rgba?\(\s*0,\s*0,\s*0,\s*0\)|transparent/.test(col) ? "#fff" : col;
      // Glow blanco suave como el de escritorio (o el color propio, p. ej. el rojo de PEPO)
      ctx.shadowColor = glow || "rgba(255,255,255,.45)";
      ctx.shadowBlur = fxEnabled("glow") ? (glow ? 14 : 10) : 0;
      if (color) ctx.fillStyle = color;
      const up = cs.textTransform === "uppercase";
      const re = /\S+/g; let m;
      while ((m = re.exec(n.nodeValue))) {
        const r = document.createRange();
        r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
        const rc = r.getClientRects()[0];
        if (!rc) continue;
        const word = up ? m[0].toUpperCase() : m[0];
        const x = rc.left - box.left, y = rc.top - box.top + rc.height / 2;
        let sx = 1;
        if (!("letterSpacing" in ctx)) { // sin soporte de letter-spacing: se ajusta el ancho de la palabra al del HTML
          const mw = ctx.measureText(word).width || 1;
          sx = Math.max(.7, Math.min(1.2, rc.width / mw));
        }
        const put = (dx, fill, blur) => {
          ctx.save(); ctx.translate(x + dx, y); ctx.scale(sx, 1);
          ctx.fillStyle = fill; if (blur === 0) ctx.shadowBlur = 0;
          ctx.fillText(word, 0, 0); ctx.restore();
        };
        // Aberración cromática como en la web: borde magenta a un lado y cian al otro
        if (!glow && fxEnabled("chromatic")) { put(-1.5, "rgba(255,61,127,.55)", 0); put(1.5, "rgba(54,228,255,.55)", 0); }
        put(0, color || (/^rgba\(0, 0, 0, 0\)$|transparent/.test(col) ? "#fff" : col));
      }
    }
    return c;
  }

  // ---------- Elementos que se dibujan ----------
  const items = [];   // { el, kind, tex, src, sat, layer }
  const mediaOf = p => {
    const m = p.querySelector(".piece-media");
    const v = m.querySelector("video"), im = m.querySelector("img");
    return { m, v, im, ph: m.querySelector(".ph") };
  };
  function build() {
    if (!fxEnabled("webgl")) return;
    items.forEach(it => gl.deleteTexture(it.tex));
    items.length = 0;
    if (home) buildHome();
    vinylItem();
    pieces.forEach(p => {
      const { m, v, im, ph } = mediaOf(p);
      const it = { el: m, sat: .5, layer: 0, tex: newTex() };
      if (v) it.video = v;
      else if (im) it.img = im;
      else if (ph) {
        const c = document.createElement("canvas"); c.width = 256; c.height = 160;
        const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 256, 160);
        g.addColorStop(0, "#26213f"); g.addColorStop(1, "#0b0a14");
        x.fillStyle = g; x.fillRect(0, 0, 256, 160);
        x.fillStyle = "#555"; x.font = "bold 40px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
        x.fillText(ph.textContent.trim(), 128, 80);
        gl.bindTexture(gl.TEXTURE_2D, it.tex); upload(c); it.w = 256; it.h = 160; it.done = true;
      }
      items.push(it);
    });
    const cap = (el, layer) => {
      const it = { el, sat: 1, layer, tex: newTex(), done: true, text: true, pad: 16 };
      const c = textCanvas(el);
      gl.bindTexture(gl.TEXTURE_2D, it.tex); upload(c); it.w = c.width; it.h = c.height;
      items.push(it);
    };
    pieces.forEach(p => { const c = p.querySelector(".cap"); if (c) cap(c, 1); });
    introEls.forEach(el => cap(el, 2));
    // Pie, título y las dos insignias (volver / correo): también van sobre la malla curva
    const foot = document.querySelector(".footer"); if (foot) cap(foot, 1);
    const title = document.querySelector(".sec-title");
    if (title) { cap(title, 3); items[items.length - 1].key = title.textContent; }
    // Títulos de las secciones siguientes (se ocultan al llegar arriba)
    document.querySelectorAll(".sec-head").forEach(h => {
      cap(h, 3);
      Object.assign(items[items.length - 1], { key: h.textContent, show: () => h.style.visibility !== "hidden" });
    });
    document.querySelectorAll(".badge").forEach(b => {
      const c = b.querySelector("canvas");
      if (c) items.push({ el: b, canvas: c, sat: 1, layer: 3, tex: newTex() });
    });
    items.forEach(it => {
      if (it.el && !it.ag) it.fixed = isFixed(it.el);   // menú, insignias y vinilo no se mueven con el scroll
      if (it.video) watchFrames(it);
      if (it.canvas && !it.paint && !it.ag) watchCanvas(it.canvas);
    });
    measure();
  }
  // Portada: paneles con vídeo recortados en diagonal, líneas, nombre, rol, etiquetas y correo
  const POLY = {
    vfx:  [.0, 0, 1, 0, .535, 1, 0, 1],
    anim: [.37, 0, 1, 0, .63, 1, 0, 1],
    game: [.465, 0, 1, 0, 1, 1, 0, 1],
  };
  function textItem(el, layer, opts = {}) {
    if (!el) return;
    const it = { el, sat: 1, layer, tex: newTex(), done: true, text: true, pad: 16, key: el.textContent, ...opts };
    const c = textCanvas(el, it.color, it.glow);
    gl.bindTexture(gl.TEXTURE_2D, it.tex); upload(c); it.w = c.width; it.h = c.height;
    items.push(it);
  }
  let agItem = null;
  function buildHome() {
    document.querySelectorAll(".panel").forEach(p => {
      const m = p.querySelector(".panel-media"), v = m && m.querySelector("video");
      if (v) items.push({ el: m, video: v, sat: 0, alpha: .35, layer: 0, tex: newTex(), poly: POLY[p.dataset.strike] });
    });
    const smear = document.querySelector(".smear");
    if (smear) items.push({ el: smear, canvas: smear, sat: 1.5, layer: 0, tex: newTex() });
    // Oscurecido radial detrás del texto (como .panels::before)
    const panels = document.querySelector(".panels");
    if (panels) {
      const c = document.createElement("canvas"); c.width = 256; c.height = 256;
      const x = c.getContext("2d");
      x.translate(128, 115); x.scale(1, 1.1);
      const g = x.createRadialGradient(0, 0, 0, 0, 0, 128);
      g.addColorStop(0, "rgba(10,10,10,.7)"); g.addColorStop(.55, "rgba(10,10,10,.25)"); g.addColorStop(.8, "rgba(10,10,10,0)");
      x.fillStyle = g; x.fillRect(-128, -128, 256, 256);
      const it = { el: panels, sat: 1, layer: 1, tex: newTex(), done: true, w: 256, h: 256 };
      gl.bindTexture(gl.TEXTURE_2D, it.tex); upload(c);
      items.push(it);
    }
    const lines = document.querySelector(".panel-lines");
    if (lines) items.push({ el: lines, canvas: lines, sat: 1, layer: 1, tex: newTex() });
    // Nombre y PEPO se intercambian como en escritorio: script.js recorta uno u otro con clip-path
    // y entre medias dibuja la capa de glitch (.ag-layer), que aquí también va sobre la malla
    const hidden = el => /path/.test(el.style.clipPath) || !!el.querySelector(".ag-hide") || el.classList.contains("ag-hide");
    const names = document.querySelector(".hero .names"), pepoEl = document.querySelector(".hero .pepo");
    if (names) textItem(names, 2, { show: () => !hidden(names) });
    if (pepoEl) textItem(pepoEl, 2, { color: "#d4142a", glow: "rgba(212,20,42,.9)", show: () => pepoEl.style.clipPath === "none" && !hidden(pepoEl) });
    agItem = { el: null, sat: 1, layer: 3, tex: newTex(), done: true, ag: true };
    items.push(agItem);
    textItem(document.querySelector(".hero .role"), 2);
    document.querySelectorAll(".panel-label").forEach(l => textItem(l, 2));
    const mailEl = document.querySelector(".mail");   // en el móvil la portada no lo muestra
    if (mailEl.getClientRects().length) textItem(mailEl, 2);
  }
  // Botón de música (vinilo): se dibuja a mano en un lienzo 2D (disco que gira y aguja) y se proyecta
  function vinylItem() {
    const btn = document.querySelector(".sound-btn");
    if (!btn) return;
    const c = document.createElement("canvas"); c.width = c.height = 200;
    const x = c.getContext("2d");
    let ang = 0, arm = -36, last = performance.now(), grainAt = 0;
    let painted = false;
    const paint = () => {
      const now = performance.now();
      if (painted && now - last < 32) return;   // 30 fps bastan para el disco
      const dt = Math.min(100, now - last); last = now;
      const on = btn.classList.contains("on");
      const gl = btn.classList.contains("gl");
      // quieto (música parada, aguja ya apartada y sin glitch): no hace falta repintar ni subir nada
      if (painted && !on && !gl && Math.abs(arm + 36) < .05) return;
      painted = true; item.dirty = true;
      if (on) ang = (ang + dt * 360 / 2400) % 360;
      arm += ((on ? 0 : -36) - arm) * Math.min(1, dt / 220);   // la aguja se acerca o se aparta
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 200, 200);
      const draw = (dx, col) => {
        x.save(); x.scale(2, 2); x.translate(dx + (gl ? (Math.random() - .5) * 6 : 0), 0);
        x.lineCap = "round"; x.lineJoin = "round"; x.strokeStyle = x.fillStyle = col;
        x.save(); x.translate(42, 56); x.rotate(ang * Math.PI / 180); x.translate(-42, -56);
        x.lineWidth = 3.2;
        [[34, 1], [11, 1]].forEach(([r]) => { x.beginPath(); x.arc(42, 56, r, 0, 7); x.stroke(); });
        x.lineWidth = 1.7; x.globalAlpha = .5;
        [27, 21].forEach(r => { x.beginPath(); x.arc(42, 56, r, 0, 7); x.stroke(); });
        x.globalAlpha = 1; x.beginPath(); x.arc(42, 49, 1.6, 0, 7); x.fill();
        x.restore();
        x.save(); x.translate(88, 14); x.rotate(arm * Math.PI / 180); x.translate(-88, -14);
        x.lineWidth = 3.2;
        x.beginPath(); x.arc(88, 14, 5, 0, 7); x.stroke();
        x.beginPath(); x.moveTo(88, 14); x.lineTo(62, 50); x.lineTo(57, 56); x.stroke();
        x.restore();
        x.restore();
      };
      const k = gl ? 4 : 1.5;
      draw(-k, "rgba(255,61,127,.6)"); draw(k, "rgba(54,228,255,.6)"); draw(0, "#fff");
    };
    const item = { el: btn, canvas: c, paint, sat: 1, alpha: .9, layer: 3, text: true, tex: newTex(), dirty: true };
    items.push(item);
  }
  // El título cambia de nombre cada pocos segundos: se vuelve a pintar cuando cambia el texto
  const syncText = () => {
    items.forEach(it => {
      if (it.key === undefined || it.el.textContent === it.key) return;
      it.key = it.el.textContent;
      const c = textCanvas(it.el, it.color, it.glow);
      gl.bindTexture(gl.TEXTURE_2D, it.tex); upload(c); it.w = c.width; it.h = c.height;
      it.r = null;   // el texto nuevo puede tener otro tamaño: se vuelve a medir
    });
  };
  setInterval(() => { if (fxEnabled("webgl") && !flat) syncText(); }, 120);

  // Las imágenes se pasan antes a un lienzo 2D (Safari no sube bien SVG directamente)
  function imgToCanvas(im) {
    const w = Math.min(1024, im.naturalWidth || 512), h = Math.round(w * (im.naturalHeight || 320) / (im.naturalWidth || 512)) || 320;
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    c.getContext("2d").drawImage(im, 0, 0, w, h);
    return c;
  }

  // ---------- Fotograma ----------
  let W = 0, H = 0;
  function size() {
    const w = scroller.clientWidth, h = scroller.clientHeight;
    if (w === W && h === H) return;
    W = w; H = h;
    cv.width = Math.round(W * gdpr); cv.height = Math.round(H * gdpr);
    cv.style.width = W + "px"; cv.style.height = H + "px";
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(uView, W, H);
    if (BLUR) {   // texturas de la escena (entera) y del desenfoque (a media resolución)
      if (!fbo) { fbo = gl.createFramebuffer(); sceneTex = gl.createTexture(); fboHalf = gl.createFramebuffer(); halfTex = gl.createTexture(); }
      const target = (unit, fb, tex, w, h) => {
        gl.activeTexture(unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      };
      target(gl.TEXTURE2, fbo, sceneTex, cv.width, cv.height);
      target(gl.TEXTURE3, fboHalf, halfTex, Math.ceil(cv.width / 2), Math.ceil(cv.height / 2));
      gl.activeTexture(gl.TEXTURE0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(blurP);
      gl.uniform2f(uBlurPx, 7 / W, 7 / H);
      gl.uniform2f(uBlurView, W, H);
      gl.useProgram(post);
      gl.uniform2f(uPostView, W, H);
      gl.useProgram(prog);
    }
  }

  // ---------- Posiciones ----------
  // Medir el HTML en cada fotograma obliga al navegador a recalcular la página. Se mide cada
  // 400 ms (y al reconstruir) y entre medias solo se resta lo que se ha movido el scroll
  let st = 0;
  function isFixed(el) {
    for (let e = el; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).position === "fixed") return true;
    return false;
  }
  function measure() {
    const s = scroller.scrollTop;
    items.forEach(it => {
      if (it.ag || !it.el) return;
      const r = it.el.getBoundingClientRect();
      it.r = { left: r.left, top: r.top, width: r.width, height: r.height, st: s };
    });
  }
  setInterval(() => { if (fxEnabled("webgl") && !flat) measure(); }, 400);
  function rectOf(it) {
    if (it.ag) return it.el.getBoundingClientRect();
    if (!it.r) measure();
    const r = it.r;
    if (it.fixed) return r;
    return { left: r.left, top: r.top - (st - r.st), width: r.width, height: r.height };
  }
  // Lienzos 2D (insignias, líneas, glitch de la portada): se marcan como cambiados cuando su código
  // dibuja en ellos, y solo entonces se vuelven a copiar al WebGL (copiar un lienzo es caro en Safari)
  function watchCanvas(c) {
    const x = c.getContext("2d");
    if (!x || x.__watched) return;
    x.__watched = true; c.__dirty = true;
    ["clearRect", "fillRect", "strokeRect", "drawImage", "fillText", "strokeText", "putImageData", "fill", "stroke"].forEach(m => {
      const o = x[m];
      if (typeof o === "function") x[m] = function () { c.__dirty = true; return o.apply(this, arguments); };
    });
  }
  // Vídeos: solo se suben a la tarjeta gráfica cuando hay un fotograma nuevo
  function watchFrames(it) {
    const v = it.video;
    it.fresh = true;
    if (!v.requestVideoFrameCallback) return;
    it.rvfc = true;
    const cb = () => { it.fresh = true; if (items.includes(it)) v.requestVideoFrameCallback(cb); };
    v.requestVideoFrameCallback(cb);
  }

  // iPhone: foto fija de cada clip (video/m/p/) que se ve al instante mientras el vídeo arranca, y como
  // mucho 2 copias de vídeo al WebGL por fotograma para que no haya picos
  const posters = new Map();
  function posterOf(v) {
    const src = v.getAttribute("src") || v.dataset.src || "";
    const url = src.replace(/^video\/(?:m\/)?([^/#]+)\.mp4.*$/, "video/m/p/$1.jpg");
    if (url === src) return null;
    let img = posters.get(url);
    if (!img) { img = new Image(); img.src = url; posters.set(url, img); }
    return img;
  }
  let budget = 0;
  function draw(it) {
    if (it.show && !it.show()) return;
    if (it.ag) {   // capa de glitch del cambio nombre ↔ PEPO: solo mientras existe
      const l = document.querySelector(".ag-layer");
      if (!l) return;
      it.el = it.canvas = l;
    }
    if ((!DBG.text || !fxEnabled("text")) && it.layer > 0) return;
    if (it.el && it.el.matches(".smear") && !fxEnabled("smear")) return;
    if (it.el && it.el.matches(".panel-lines") && !fxEnabled("lines")) return;
    const r = rectOf(it);
    if (r.top + r.height < -40 || r.top > H + 40 || r.width < 1) return;   // fuera de la pantalla: nada
    if (it.paint && (!it.up || fxEnabled("vinyl"))) it.paint();
    gl.bindTexture(gl.TEXTURE_2D, it.tex);
    if (it.video) {
      const v = it.video;
      const ready = v.readyState >= 2 && v.videoWidth;
      if (!IPHONE && !ready) return;
      // sin requestVideoFrameCallback: se sube cuando avanza el tiempo del vídeo
      if (!it.rvfc && v.currentTime !== it.t) it.fresh = true;
      // como mucho 30 subidas por segundo por vídeo (los clips van a 24–30 fps)
      // mientras haces scroll no se copian (se quedan en su último fotograma): copiar vídeo al WebGL es
      // lo más lento en Safari y Firefox, y al moverse cada fotograma perdido se ve como un tirón
      const wants = ready && (!it.up || (DBG.vid && fxEnabled("uploads") && !moving && it.fresh && tNow - it.upAt > 30));
      if (wants && (!IPHONE || budget > 0)) {
        if (!upload(v)) return;
        budget--;
        it.fresh = false; it.up = true; it.t = v.currentTime; it.upAt = tNow;
        it.w = v.videoWidth; it.h = v.videoHeight;
      } else if (!it.up) {   // todavía sin fotograma del vídeo: la foto
        if (!IPHONE) return;
        if (!it.postered) {
          const img = posterOf(v);
          if (!img || !img.complete || !img.naturalWidth || !upload(img)) return;
          it.postered = true; it.w = img.naturalWidth; it.h = img.naturalHeight;
        }
      }
    } else if (it.canvas) {
      // lienzos 2D (insignias, vinilo, líneas, glitch): subirlos obliga a copiarlos, así que se
      // suben como mucho a 30 fps, y el vinilo solo cuando cambia
      if (!it.canvas.width) return;
      const changed = it.paint ? it.dirty !== false : it.canvas.__dirty !== false;
      if (!it.up || (changed && tNow - it.upAt > 32)) {
        if (!upload(it.canvas)) return;
        it.up = true; it.upAt = tNow; if (it.paint) it.dirty = false; else it.canvas.__dirty = false;
      }
    } else if (it.img && !it.done) {
      if (!it.img.complete || !it.img.naturalWidth) return;
      const c = imgToCanvas(it.img);
      upload(c); it.w = c.width; it.h = c.height; it.done = true;
    } else if (!it.done) return;
    // object-fit: cover (solo para los medios; los textos ocupan su caja entera)
    let cx = 0, cy = 0, sx = 1, sy = 1;
    if (it.layer === 0 && it.w && it.h) {
      const boxA = r.width / r.height, medA = it.w / it.h;
      if (medA > boxA) { sx = boxA / medA; cx = (1 - sx) / 2; } else { sy = medA / boxA; cy = (1 - sy) / 2; }
    }
    const pad = it.pad || 0;   // textos: el lienzo lleva margen para el glow
    gl.uniform4f(uRect, r.left - pad, r.top - pad, r.width + pad * 2, r.height + pad * 2);
    gl.uniform4f(uCrop, cx, cy, sx, sy);
    gl.uniform1f(uSat, it.sat);
    gl.uniform1f(uGrain, it.text && fxEnabled("textgrain") ? (home ? .125 : .25) : 0);
    gl.uniform1f(uAlpha, it.alpha === undefined ? 1 : it.alpha);
    gl.uniform1f(uUsePoly, it.poly ? 1 : 0);
    if (it.poly) gl.uniform2fv(uPoly, it.poly);
    gl.drawElements(gl.TRIANGLES, N * N * 6, gl.UNSIGNED_SHORT, 0);
  }
  // ---------- Scroll propio (iPhone/iPad y Firefox) ----------
  // El scroll nativo del navegador va por su cuenta y el WebGL lo sigue con retraso, así que se ve a
  // trompicones. Aquí el dedo (con la inercia de iOS al soltar) o la rueda del ratón (suavizada)
  // mueven una posición propia, y en cada fotograma se pinta con ella. Mientras te mueves solo se
  // mueve el dibujo WebGL (desplazar la página HTML, con todos sus vídeos, es lo caro); el HTML se
  // coloca en su sitio cuando el scroll se para o vuelves a tocar
  const VS = HYB || IPHONE ? null : (() => {   // iPhone: scroll nativo
    const active = () => fxEnabled("scroll") && fxEnabled("webgl");
    document.documentElement.classList.toggle("vscroll", active());
    let pos = scroller.scrollTop, y = pos, v = 0, drag = false, lastY = 0, lastT = 0, max = 0, prev = 0, id = null, dirty = false;
    let wheelT = null, wv = 0;   // destino y velocidad de la rueda (null = sin rueda en marcha)
    const skip = e => e.target.closest && e.target.closest(".mail-pop, .modal");
    const getMax = () => { max = scroller.scrollHeight - scroller.clientHeight; };
    const clampPos = () => { if (pos < 0) { pos = 0; v = 0; } else if (pos > max) { pos = max; v = 0; } };
    const sync = () => { scroller.scrollTop = pos; dirty = false; };
    window.__vsDelta = () => y - scroller.scrollTop;   // lo que el dibujo va por delante del HTML
    let nativeScrollAt = -Infinity, wasActive = active();
    scroller.addEventListener("scroll", () => { nativeScrollAt = performance.now(); }, { passive: true });
    addEventListener("fxdebugchange", () => {
      const on = active();
      if (on === wasActive) return;
      if (!on) {
        const behavior = scroller.style.scrollBehavior;
        scroller.style.scrollBehavior = "auto";
        scroller.scrollTop = y;
        scroller.style.scrollBehavior = behavior;
      }
      pos = y = scroller.scrollTop;
      v = wv = 0; wheelT = null; drag = dirty = false;
      wasActive = on;
      document.documentElement.classList.toggle("vscroll", on);
    });

    // Dedo
    scroller.addEventListener("touchstart", e => {
      if (!active()) return;
      if (skip(e) || e.touches.length > 1) return;
      const t = e.touches[0];
      if (dirty) sync();   // el HTML se pone donde se ve, para que el toque caiga en su sitio
      drag = true; id = t.identifier; v = 0; wheelT = null; wv = 0;
      lastY = t.clientY; lastT = e.timeStamp;
      getMax();
      if (Math.abs(scroller.scrollTop - pos) > 1) pos = y = scroller.scrollTop;
    }, { passive: true });
    // No pasivo: Safari no hace caso de touch-action:none, así que el scroll nativo se bloquea aquí
    // (si no, se movían a la vez el nativo y el propio y se peleaban)
    scroller.addEventListener("touchmove", e => {
      if (!active()) return;
      if (!drag) return;
      e.preventDefault();
      const t = [...e.changedTouches].find(t => t.identifier === id);
      if (!t) return;
      const dt = Math.max(1, e.timeStamp - lastT), dy = lastY - t.clientY;
      pos += dy; clampPos();
      v = .8 * (dy / dt) + .2 * v;   // px por ms, suavizada
      lastY = t.clientY; lastT = e.timeStamp;
    }, { passive: false });
    const end = e => {
      if (!drag) return;
      drag = false;
      if (e.timeStamp - lastT > 80) v = 0;   // el dedo se paró antes de soltar: sin inercia
    };
    scroller.addEventListener("touchend", end, { passive: true });
    scroller.addEventListener("touchcancel", end, { passive: true });

    // Rueda del ratón / trackpad (Firefox)
    scroller.addEventListener("wheel", e => {
      if (!active()) return;
      if (skip(e) || e.ctrlKey) return;   // ctrl + rueda = zoom del navegador
      e.preventDefault();
      if (wheelT === null) {
        if (!dirty && Math.abs(scroller.scrollTop - pos) > 1) pos = y = scroller.scrollTop;
        wheelT = pos;
      }
      getMax();
      const k = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? scroller.clientHeight : 1;
      v = 0;
      wheelT = Math.max(0, Math.min(max, wheelT + e.deltaY * k));
    }, { passive: false });

    return {
      get y() { return y; },
      get moving() { return active() ? (drag || !!v || wheelT !== null) : performance.now() - nativeScrollAt < 120; },
      step(now) {
        if (!active()) { pos = y = scroller.scrollTop; return; }
        const dt = prev ? Math.min(50, now - prev) : 16; prev = now;
        const before = y;
        if (drag) {
          // los toques llegan a su ritmo, no al de la pantalla: se adelanta la posición con la
          // velocidad del dedo hasta este fotograma (como mucho 1 fotograma) para que avance parejo
          const since = now - lastT;
          const ahead = since > 40 ? 0 : Math.max(0, Math.min(16, since));   // dedo quieto: sin adelantar
          y = Math.max(0, Math.min(max, pos + v * ahead));
        } else if (v) {
          pos += v * dt;
          v *= Math.pow(.998, dt);   // misma deceleración que el scroll de iOS
          if (Math.abs(v) < .02) v = 0;
          clampPos();
          y = pos;
        } else if (wheelT !== null) {
            // Muelle amortiguado: la velocidad se conserva de un clic de rueda al siguiente, así que
            // el movimiento es continuo (antes cada clic arrancaba y frenaba y se veía a tirones)
            const W = .014, K = W * W, C = 2 * W;   // 14 rad/s con amortiguamiento crítico (sin rebote); medido en Firefox
            for (let t = dt; t > 0; t -= 8) {
              const h = Math.min(8, t);
              wv += (K * (wheelT - pos) - C * wv) * h;
              pos += wv * h;
            }
            if (Math.abs(wheelT - pos) < .5 && Math.abs(wv) < .02) { pos = wheelT; wheelT = null; wv = 0; }
          y = pos;
        } else if (dirty) {
          y = pos; sync();   // parado: el HTML se pone en su sitio
        } else if (Math.abs(scroller.scrollTop - pos) > 1) {
          pos = y = scroller.scrollTop;   // lo movió otro código (teclado, enlaces…)
        } else y = pos;
        if (y !== before) {
          if (drag || v || wheelT !== null) dirty = true;
          if (window.__onVScroll) window.__onVScroll();
        }
      },
    };
  })();

  let grainAt = 0, tNow = 0, moving = false;
  // Mientras haces scroll los vídeos se pausan: en el dibujo ya estaban congelados (no se copian), y
  // así el navegador deja de descodificarlos justo cuando necesita la CPU para el scroll (en Firefox y
  // en iPhone, con varios vídeos a la vez, la descodificación se comía el procesador y el scroll
  // tardaba segundos en responder). Al parar se reanudan los que están en pantalla
  let pausedByScroll = [];
  function pauseForScroll() {
    pausedByScroll = [...document.querySelectorAll(".piece-media video, .panel-media video")].filter(v => !v.paused);
    pausedByScroll.forEach(v => v.pause());
  }
  function resumeAfterScroll() {
    const h = innerHeight;
    pausedByScroll.forEach(v => {
      const r = v.getBoundingClientRect();
      if (r.bottom > -200 && r.top < h + 200) v.play().catch(() => {});
    });
    pausedByScroll = [];
  }
  let frameId = 0;
  function frame(now) {
    frameId = 0;
    if (!fxEnabled("webgl")) {
      if (window.portfolioDebug) window.portfolioDebug.renderMs = 0;
      return;
    }
    frameId = requestAnimationFrame(frame);
    if (document.hidden) return;
    const t0 = performance.now();
    if (HYB && !hybStep(t0)) { if (DBG.on) dbgTick(now, 0); return; }   // plano: no se pinta nada
    if (VS) {
      VS.step(now || t0);
      const was = moving;
      moving = VS.moving;
      if (moving && !was && fxEnabled("pauseVideos")) pauseForScroll();
      else if (!moving && was) resumeAfterScroll();
    }
    render(now);
    if (window.portfolioDebug) window.portfolioDebug.renderMs = performance.now() - t0;
    if (DBG.on) dbgTick(now, performance.now() - t0);
  }
  function render(now) {
    if (!DBG.gl || !fxEnabled("webgl")) return;
    tNow = now || performance.now();
    const k = fxEnabled("curve") ? (IPHONE ? .16 : CRT_K) * bend : 0;   // iPhone: más curva
    gl.uniform1f(uK, k);
    gl.uniform1f(uZoom, 1 + k * (IPHONE ? 1 : 1.6));   // iPhone: sin recortar los lados
    // El grano salta de posición unas 11 veces por segundo, como el de escritorio
    if (now - grainAt > 90) { grainAt = now; gl.uniform2f(uNoiseOff, Math.random(), Math.random()); }
    size();
    st = VS ? VS.y : scroller.scrollTop;   // una sola lectura del scroll por fotograma
    if (BLUR) gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    budget = 2;
    for (let l = 0; l <= 3; l++) items.forEach(it => { if (it.layer === l) draw(it); });
    // Grano de toda la pantalla en la propia GPU (el .grain de HTML con mezcla era muy lento en Firefox)
    // (en Firefox, con vista plana/curva, el grano es el del HTML: va fuera del lienzo y no cambia al parar)
    if (DBG.grain && fxEnabled("grain") && !IPHONE && !(HYB && IS_FIREFOX)) {   // iPhone: el grano es el del HTML
      gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR);
      gl.uniform1f(uScreen, 1);
      gl.uniform4f(uRect, -W * .3, -H * .3, W * 1.6, H * 1.6);
      gl.drawElements(gl.TRIANGLES, N * N * 6, gl.UNSIGNED_SHORT, 0);
      gl.uniform1f(uScreen, 0);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    if (BLUR) {   // escena → desenfoque a media resolución → pantalla, con las esquinas desenfocadas
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fboHalf);
      gl.viewport(0, 0, Math.ceil(cv.width / 2), Math.ceil(cv.height / 2));
      gl.useProgram(blurP);
      gl.drawElements(gl.TRIANGLES, N * N * 6, gl.UNSIGNED_SHORT, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, cv.width, cv.height);
      gl.useProgram(post);
      gl.drawElements(gl.TRIANGLES, N * N * 6, gl.UNSIGNED_SHORT, 0);
      gl.useProgram(prog);
      gl.enable(gl.BLEND);
    }
  }

  // ---------- Diagnóstico (?dbg=1): FPS y botones para apagar cada parte ----------
  // Sirve para ver en el iPhone qué es lo que frena: se apaga una cosa y se mira si sube el FPS
  let dbgEl = null, dbgLast = 0, dbgShow = 0, dbgN = 0, dbgSum = 0, dbgJs = 0, dbgWorst = 0, dbgLong = 0;
  function dbgTick(now, js) {
    if (dbgLast) {
      const d = now - dbgLast;
      dbgN++; dbgSum += d; dbgJs += js; dbgWorst = Math.max(dbgWorst, d); if (d > 25) dbgLong++;
    }
    dbgLast = now;
    if (now - dbgShow < 500 || !dbgN) return;
    dbgEl.firstChild.textContent =
      `FPS ${(1000 * dbgN / dbgSum).toFixed(0)} · JS ${(dbgJs / dbgN).toFixed(1)} ms · peor ${dbgWorst.toFixed(0)} ms · lentos ${dbgLong}`;
    dbgShow = now; dbgN = dbgSum = dbgJs = dbgWorst = dbgLong = 0;
  }
  if (DBG.on) {
    dbgEl = document.createElement("div");
    dbgEl.style.cssText = "position:fixed;left:8px;right:8px;top:50%;z-index:99999;background:rgba(0,0,0,.85);color:#0f0;" +
      "font:12px/1.4 monospace;padding:8px;border:1px solid #0f0;pointer-events:auto;opacity:1!important";
    dbgEl.innerHTML = "<div>…</div>";
    const opts = [
      ["gl", "WebGL"], ["vid", "subir vídeos"], ["text", "textos"], ["grain", "grano"], ["domvid", "vídeos HTML"],
    ];
    const pauseAll = () => document.querySelectorAll("video").forEach(v => v.pause());
    const realPlay = HTMLMediaElement.prototype.play;
    opts.forEach(([k, label]) => {
      const b = document.createElement("button");
      b.style.cssText = "margin:6px 6px 0 0;padding:6px 8px;font:12px monospace;color:#000;border:0";
      const paint = () => { b.textContent = label + (DBG[k] ? " ✓" : " ✗"); b.style.background = DBG[k] ? "#0f0" : "#f44"; };
      b.onclick = () => {
        DBG[k] = !DBG[k]; paint();
        if (k === "domvid") {   // apaga la reproducción de todos los vídeos (descodificar cuesta)
          HTMLMediaElement.prototype.play = DBG.domvid ? realPlay : function () { return Promise.resolve(); };
          if (DBG.domvid) document.querySelectorAll("video").forEach(v => realPlay.call(v).catch(() => {}));
          else pauseAll();
        }
        if (k === "gl") cv.style.visibility = DBG.gl ? "" : "hidden";
      };
      paint();
      dbgEl.append(b);
    });
    document.body.append(dbgEl);
  }

  // ---------- Plano al moverse, curvo al parar (secciones) ----------
  let touching = false, lastMove = -1e9, restAt = 0, outT = 0;
  // Con rueda de ratón los pasos llegan separados: se espera más, para no curvar y aplanar entre uno y otro
  const REST_MS = TOUCH ? 180 : 400;
  // Firefox descodifica los vídeos por CPU: mientras te mueves quedan en pausa (si no, el scroll va a tirones)
  const holding = () => IS_FIREFOX && fxEnabled("pauseVideos");
  const clips = () => document.querySelectorAll(".piece-media video");
  function goFlat() {
    lastMove = performance.now();
    if (flat) return;
    flat = true;
    if (holding()) clips().forEach(v => v.pause());
    document.documentElement.classList.remove("rest");
    cv.classList.add("rest-out");   // la imagen curva se rompe en franjas y deja ver el HTML
    outT = setTimeout(() => { cv.style.visibility = "hidden"; }, 170);
  }
  function hybStep(now) {
    if (flat) {
      if (touching || now - lastMove < REST_MS) return false;
      flat = false;
      clearTimeout(outT);
      document.documentElement.classList.add("rest");   // piezas ya colocadas, sin la animación de entrada
      cv.classList.remove("rest-out");
      cv.style.visibility = "";
      if (holding()) clips().forEach(v => {
        const r = v.getBoundingClientRect();
        if (v.getAttribute("src") && r.bottom > -200 && r.top < innerHeight + 200) v.play().catch(() => {});
      });
      syncText(); measure();
      restAt = now;
    }
    const t = Math.min(1, (now - restAt) / 350);
    bend = 1 - (1 - t) ** 3;   // empieza plana (igual que el HTML) y se infla
    return true;
  }
  if (HYB) {
    let x0 = 0, y0 = 0;
    scroller.addEventListener("scroll", goFlat, { passive: true });
    // un toque sin moverse no aplana: así se puede abrir un proyecto
    scroller.addEventListener("touchstart", e => { touching = true; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    scroller.addEventListener("touchmove", e => { if (Math.hypot(e.touches[0].clientX - x0, e.touches[0].clientY - y0) > 6) goFlat(); }, { passive: true });
    const lift = e => { touching = e.touches.length > 0; };
    addEventListener("touchend", lift, { passive: true });
    addEventListener("touchcancel", lift, { passive: true });
    // los vídeos que section.js arranca al entrar en pantalla también esperan a que pares
    document.addEventListener("play", e => {
      if (flat && lastMove > 0 && holding() && e.target.matches(".piece-media video")) e.target.pause();
    }, true);
  }

  let rt;
  addEventListener("fxdebugchange", e => {
    const on = fxEnabled("webgl");
    if (HYB) {   // a la vista plana; si WebGL sigue activo, el siguiente fotograma vuelve a curvar
      flat = true; lastMove = -1e9; bend = 0; clearTimeout(outT);
      document.documentElement.classList.remove("rest");
      cv.style.visibility = "hidden";
    } else {
      cv.style.visibility = on ? "" : "hidden";
      document.documentElement.classList.toggle("gl", on);
    }
    if (!fxEnabled("pauseVideos") || !on) resumeAfterScroll();
    if (!e.detail || ["glow", "chromatic", "webgl", "lightCSS", "reset"].includes(e.detail.key)) build();
    if (on && !frameId) frameId = requestAnimationFrame(frame);
  });
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(build, 250); });
  if (IPHONE) document.querySelectorAll(".piece video, .panel-media video").forEach(posterOf);   // fotos precargadas
  build();
  document.fonts.ready.then(() => setTimeout(build, 400)); // los textos se miden con la fuente ya cargada
  setTimeout(build, 1500);
  cv.style.visibility = fxEnabled("webgl") && !HYB ? "" : "hidden";
  document.documentElement.classList.toggle("gl", fxEnabled("webgl") && !HYB);
  frame();
})();
