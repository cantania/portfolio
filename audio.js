/* Música de fondo: empieza con el primer clic/tecla (los navegadores no dejan sonar antes),
   sigue entre páginas retomando por donde iba y se puede silenciar con el botón SOUND.
   Sigue sonando al abrir proyectos. */
(() => {
  if (window.top !== window) return;           // dentro del iframe de la transición no
  const SRC = "audio/music.mp3", VOL = 0.45;
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const sget = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const sset = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };

  const audio = new Audio(SRC);
  window.portfolioAudio = audio;   // para poder inspeccionarlo desde la consola
  audio.loop = true; audio.volume = 0; audio.preload = "auto";
  let wanted = get("music") !== "off";   // el usuario no la ha silenciado
  let ducked = false, started = false;

  const btn = document.createElement("button");
  btn.className = "sound-btn";
  btn.type = "button";
  btn.setAttribute("aria-label", "Toggle sound");
  btn.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true">' +
    '<filter id="vinyl-grain" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="1" result="n"/>' +
    '<feColorMatrix in="n" type="saturate" values="0" result="g"/>' +
    '<feComponentTransfer in="g" result="g2"><feFuncR type="linear" slope="1.5" intercept=".2"/><feFuncG type="linear" slope="1.5" intercept=".2"/><feFuncB type="linear" slope="1.5" intercept=".2"/></feComponentTransfer>' +
    '<feComposite in="g2" in2="SourceAlpha" operator="in"/></filter>' +
    '<g filter="url(#vinyl-grain)">' +
    '<g class="disc"><circle cx="42" cy="56" r="34"/><circle cx="42" cy="56" r="27" class="g"/><circle cx="42" cy="56" r="21" class="g"/>' +
    '<circle cx="42" cy="56" r="11"/><circle cx="42" cy="49" r="1.6" class="dot"/></g>' +
    '<g class="arm"><circle cx="88" cy="14" r="5"/><path d="M88 14 L62 50 L57 56"/></g></g></svg>';
  document.body.append(btn);

  let target = 0, raf = 0;
  function fade() {
    cancelAnimationFrame(raf);
    const step = () => {
      const d = target - audio.volume;
      if (Math.abs(d) < .02) { audio.volume = target; if (!target) audio.pause(); return; }
      audio.volume = Math.max(0, Math.min(1, audio.volume + Math.sign(d) * .03));
      raf = requestAnimationFrame(step);
    };
    step();
  }
  function ui() {
    const on = wanted && !ducked;
    btn.classList.toggle("on", wanted);
    btn.classList.toggle("away", ducked);
  }
  function apply() {
    ui();
    if (!started) return;
    target = wanted && !ducked ? VOL : 0;
    if (target && audio.paused) audio.play().catch(() => {});
    fade();
  }
  // Intenta arrancar. Si el navegador no lo deja todavía (sin gesto previo) no pasa nada:
  // se vuelve a intentar con cada clic/tecla hasta que suene
  let trying = false;
  function start() {
    if (started || trying || !wanted) return;
    trying = true;
    const t = parseFloat(sget("musicTime"));
    const seek = () => { if (t > 0) { try { audio.currentTime = t % audio.duration; } catch (e) {} } };
    if (audio.readyState >= 1) seek(); else audio.addEventListener("loadedmetadata", seek, { once: true });
    audio.volume = 0;
    audio.play().then(() => { started = true; trying = false; apply(); })
      .catch(() => { trying = false; });
  }

  // Si ya sonaba en la página anterior, intenta seguir sin esperar un clic
  if (wanted && sget("musicTime") !== null) { start(); audio.addEventListener("canplay", start, { once: true }); }

  // Gestos del usuario: el primero que el navegador acepte pone la música
  const gesture = e => {
    if (btn.contains(e.target)) return;
    start();
    if (started) ["pointerdown", "keydown", "touchstart"].forEach(ev => removeEventListener(ev, gesture, true));
  };
  ["pointerdown", "keydown", "touchstart"].forEach(ev => addEventListener(ev, gesture, true));

  btn.addEventListener("click", () => {
    wanted = !wanted; set("music", wanted ? "on" : "off");
    started = true; apply();
  });

  // Guarda por dónde va para seguir en la página siguiente
  const save = () => { if (started && !audio.paused) sset("musicTime", String(audio.currentTime)); };
  setInterval(save, 500);
  addEventListener("pagehide", save);
  addEventListener("beforeunload", save);

  // Baja la música mientras suena un vídeo con sonido o YouTube en la ventana del proyecto
  let watching = false;
  function watch() {
    const m = document.getElementById("modal-media");
    if (!m || watching) return;
    watching = true;
    new MutationObserver(() => {
      ducked = false;   // la música no se baja ni se para al abrir un proyecto
      apply();
    }).observe(m, { childList: true });
  }
  watch();
  if (!watching) addEventListener("DOMContentLoaded", () => setTimeout(watch, 0));
  addEventListener("load", watch);

  // Grano que cambia (como el de los textos) y glitch de vez en cuando o al pasar el ratón
  const turb = btn.querySelector("feTurbulence");
  let seed = 1;
  setInterval(() => { seed = seed % 40 + 1; turb.setAttribute("seed", seed); }, 450);
  const glitch = () => { btn.classList.add("gl"); setTimeout(() => btn.classList.remove("gl"), 220); };
  btn.addEventListener("mouseenter", glitch);
  (function loop() { setTimeout(() => { glitch(); loop(); }, 2500 + Math.random() * 4500); })();

  ui();
})();
