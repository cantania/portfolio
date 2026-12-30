/* =========================================================
   EDITA AQUÍ TU CONTENIDO (lo usan todas las páginas)
   ========================================================= */

// Demo reel (YouTube, Vimeo o .mp4)
const SHOWREEL = "https://vimeo.com/1216328675";

// Vídeos de fondo de los tres paneles de la portada.
// Usa clips .mp4 cortos (5–15 s), sin audio y ligeros (< 5 MB), p. ej. "video/vfx.mp4".
// Vacío = degradado animado.
const HERO_VIDEOS = {
  vfx:  "video/vfx.mp4",        // provisional (02_ROF_MAIN...)
  anim: "video/animation.mp4",  // provisional (SYB_ONLINE_WIP...)
  game: "video/videogames.mp4", // provisional (LOL_WRLD23...)
};

// Textos de la cabecera de cada página de sección
const SECTIONS = {
  vfx:  { page: "vfx.html",        title: "VFX",        titles: ["VFX", "VIRTUAL\nPRODUCTION", "FEATURE\nFILMS"], intro: "Photorealistic texturing, LookDev and virtual production for film and visual effects." },
  anim: { page: "animation.html",  title: "ANIMATION",  titles: ["ANIMATION", "TEASERS"], intro: "Leading 3D departments on high-end animation for some of the biggest game brands." },
  game: { page: "videogames.html", title: "VIDEOGAMES", titles: ["VIDEOGAMES", "TRAINING\nSIMULATORS"], intro: "Assets and vehicles built for real-time engines and simulation games." },
};

/* Proyectos
   - cat:    "vfx" | "anim" | "game"
   - year:   opcional
   - thumb:  ruta a una imagen o .mp4 (p. ej. "img/lol.jpg"); vacío = placeholder
   - video:  enlace de YouTube, Vimeo o archivo .mp4; vacío = se muestra la miniatura
   - tags:   disciplinas; la primera sale en el pie de la pieza
   - role:   lo que hice en el proyecto (la línea pequeña que sale al abrirlo) */
const PROJECTS = [
  {
    title: "The Garfield Movie",
    cat: "anim",
    year: "2024",
    short: "Feature film animation at DNEG. Clip: The Train Fight.",
    desc: "The Garfield Movie (2024), animated feature film. Clip from the Train Fight sequence.",
    tags: ["Feature Animation", "DNEG"],
    role: ["LookDev & Texture Artist"],
    thumb: "video/garfield-movie.mp4",
    video: "video/garfield-movie.mp4",
  },
  {
    title: "HEARTSTEEL: League of Legends",
    cat: "anim",
    year: "2023",
    short: "3D Lead on the HEARTSTEEL animation for League of Legends.",
    desc: "Led the 3D department on the animated HEARTSTEEL project for League of Legends.",
    tags: ["3D Lead", "3D Generalist", "Animation"],
    role: ["Lighting", "Texturing", "LookDev"],
    thumb: "video/heartsteel.mp4",
    video: "video/heartsteel.mp4",
  },
  {
    title: "Subway Surfers 2",
    cat: "anim",
    year: "",
    short: "3D Lead on the animated trailer for Subway Surfers.",
    desc: "Led the 3D department on a high-end animated trailer for Subway Surfers.",
    tags: ["3D Lead", "3D Generalist", "Animation"],
    role: ["Lighting", "Surfacing", "LookDev"],
    thumb: "video/subway-surfers-2.mp4",
    video: "video/subway-surfers-2.mp4",
  },
  {
    title: "The Twits",
    cat: "anim",
    year: "2025",
    short: "Netflix animated feature based on Roald Dahl's novel.",
    desc: "The Twits, an animated feature film for Netflix based on Roald Dahl's novel. Official trailer.",
    tags: ["Feature Animation", "Netflix"],
    role: ["Texturing", "LookDev"],
    thumb: "https://i.ytimg.com/vi/dMZI0FkYLEs/maxresdefault.jpg",
    video: "https://www.youtube.com/watch?v=dMZI0FkYLEs",
  },
  {
    title: "The Wondrous Adventures of Captain Kit",
    cat: "anim",
    short: "Shots from The Wondrous Adventures of Captain Kit.",
    desc: "Animation shots from The Wondrous Adventures of Captain Kit.",
    tags: ["Animation"],
    role: ["Surfacing", "Texturing", "Modeling"],
    // banner: clips que se turnan en la pieza principal; clips: los que salen esparcidos al abrir el proyecto
    banner: ["video/captain-kit-0160.mp4", "video/captain-kit-0162.mp4"],
    clips: ["video/captain-kit-0160.mp4", "video/captain-kit-0162.mp4", "video/captain-kit-0220.mp4", "video/captain-kit-0300.mp4", "video/captain-kit-0240.mp4", "video/captain-kit-0260.mp4"],
  },
  {
    title: "Pepsi — Where There’s A Ball There’s A Way",
    cat: "vfx",
    year: "2024",
    short: "VFX for Pepsi’s football campaign.",
    desc: "VFX work for Pepsi’s “Where There’s A Ball There’s A Way” football campaign.",
    tags: ["VFX", "Advertising"],
    role: ["Lighting", "Surfacing"],
    thumb: "video/pepsi-where-theres-a-ball.mp4",
    video: "video/pepsi-where-theres-a-ball.mp4",
  },
  {
    title: "La Bola Negra",
    cat: "vfx",
    year: "2026",
    short: "VFX for La Bola Negra.",
    desc: "VFX work for La Bola Negra.",
    tags: ["VFX"],
    role: ["3D Generalist", "Lighting", "Surfacing"],
    thumb: "video/la-bola-negra-clip.mp4",
    video: "video/la-bola-negra.mp4",
    // clips: los shots del breakdown, que salen esparcidos al abrir el proyecto
    clips: [
      "video/la-bola-negra-bd-02.mp4", "video/la-bola-negra-bd-03.mp4", "video/la-bola-negra-bd-05.mp4", "video/la-bola-negra-bd-11.mp4", "video/la-bola-negra-bd-13.mp4", "video/la-bola-negra-bd-14.mp4",
    ],
  },
  {
    title: "FURY vs USYK",
    cat: "vfx",
    year: "2024",
    short: "VFX for the Fury vs Usyk “Ring of Fire” promo.",
    desc: "VFX work for the Fury vs Usyk “Ring of Fire” boxing promo.",
    tags: ["VFX", "Promo"],
    role: ["Environment Artist", "Lighting", "Scene Assembly"],
    thumb: "video/fury-vs-usyk.mp4",
    video: "video/fury-vs-usyk-breakdown.mp4",   // breakdown vertical (storyboard, pases y final)
    portrait: true,                              // vídeo vertical: se ve entero, sin recortar
  },
  {
    title: "HERE",
    cat: "vfx",
    year: "2024",
    short: "VFX for the feature film Here.",
    desc: "Here (2024), feature film. Clip from the Dinosaurs, Ice Age and Humanity sequence.",
    tags: ["VFX", "Feature Film"],
    role: ["3D Generalist in Virtual Production"],
    thumb: "video/here.mp4",
    video: "video/here.mp4",
    // clips: shots del breakdown (las casas y ventanas), esparcidos al abrir el proyecto
    clips: [
      "video/here-bd-01.mp4", "video/here-bd-02.mp4", "video/here-bd-03.mp4", "video/here-bd-05.mp4", "video/here-bd-06.mp4", "video/here-bd-07.mp4", "video/here-bd-08.mp4",
    ],
  },
  {
    title: "NERF",
    cat: "vfx",
    year: "",
    short: "VFX for the Nerf commercial.",
    desc: "VFX work for a Nerf commercial.",
    tags: ["VFX", "Advertising"],
    role: ["Asset Artist"],
    thumb: "video/nerf.mp4",
    video: "video/nerf.mp4",
  },
  {
    title: "Pepsi Football Nation",
    cat: "vfx",
    short: "The Home of Football Banter & Rivalry.",
    desc: "VFX work for Pepsi Football Nation, the home of football banter and rivalry.",
    tags: ["VFX", "Advertising"],
    role: ["3D Generalist", "Asset Artist"],
    thumb: "video/pepsi-football-nation.mp4",
    video: "video/pepsi-football-nation.mp4",
  },
  {
    title: "GATORADE — Trust What’s Inside",
    cat: "vfx",
    short: "VFX for Gatorade’s “Trust What’s Inside”.",
    desc: "VFX work for Gatorade’s “Trust What’s Inside” campaign.",
    tags: ["VFX", "Advertising"],
    role: ["3D Generalist"],
    thumb: "video/gatorade-clip.mp4",
    video: "video/gatorade.mp4",
  },
  {
    title: "POWERADE — Power Your Fate",
    cat: "vfx",
    short: "VFX for Powerade’s “Power Your Fate”.",
    desc: "VFX work for Powerade’s “Power Your Fate” campaign.",
    tags: ["VFX", "Advertising"],
    role: ["3D Generalist"],
    thumb: "video/powerade-clip.mp4",
    video: "video/powerade.mp4",
    portrait: true,   // vídeo vertical: se ve entero
  },
  {
    title: "Control Room",
    cat: "vfx",
    year: "2025",
    short: "VFX for the sci-fi feature Control Room.",
    desc: "Control Room (2025), sci-fi feature film directed by Luiso Berdejo. Official trailer.",
    tags: ["VFX", "Feature Film"],
    role: ["Surfacing & LookDev for Virtual Production"],
    thumb: "https://i.ytimg.com/vi/fZRV4E43b4A/maxresdefault.jpg",
    video: "https://www.youtube.com/watch?v=fZRV4E43b4A",
  },
  {
    title: "El Corte Inglés — Navidad 2024",
    cat: "vfx",
    year: "2024",
    short: "VFX for El Corte Inglés Christmas 2024.",
    desc: "VFX work for El Corte Inglés Christmas 2024 campaign.",
    tags: ["VFX", "Advertising"],
    role: ["Environments", "Lighting"],
    thumb: "video/el-corte-ingles-2024-clip.mp4",
    video: "video/el-corte-ingles-2024.mp4",
  },
  {
    title: "El Corte Inglés — Navidad 2025",
    cat: "vfx",
    year: "2025",
    short: "VFX for El Corte Inglés Christmas 2025.",
    desc: "VFX work for El Corte Inglés Christmas 2025 campaign.",
    tags: ["VFX", "Advertising"],
    role: ["Environments", "Lighting"],
    thumb: "video/el-corte-ingles-2025-clip.mp4",
    video: "video/el-corte-ingles-2025.mp4",
  },
  {
    title: "McDonald’s UAE",
    cat: "vfx",
    short: "VFX for McDonald’s UAE.",
    desc: "VFX work for McDonald’s UAE.",
    tags: ["VFX", "Advertising"],
    role: ["Rigging", "Surfacing", "Lighting"],
    thumb: "video/mcdonalds-uae-clip.mp4",
    video: "video/mcdonalds-uae.mp4",
  },
  {
    title: "King Salman Gate",
    cat: "vfx",
    short: "VFX for King Salman Gate.",
    desc: "VFX work for King Salman Gate.",
    tags: ["VFX"],
    role: ["Lighting"],
    thumb: "video/king-salman-gate-clip.mp4",
    video: "video/king-salman-gate.mp4",
  },
  {
    title: "F1 Williams",
    cat: "vfx",
    short: "VFX for F1 Williams.",
    desc: "VFX work for F1 Williams.",
    tags: ["VFX"],
    thumb: "video/f1-williams-clip.mp4",
    video: "video/f1-williams.mp4",
  },
  {
    title: "Vehicles — eSimGames",
    cat: "game",
    year: "2025",
    short: "Assets and vehicles for simulation games.",
    desc: "Freelance asset and vehicle creation for eSimGames’ simulation titles.",
    tags: ["Asset Artist", "Vehicles", "Videogames"],
    role: ["Asset Artist"],
    thumb: "img/esimgames-vehicles.png",
    video: "",
  },
];

const EXPERIENCE = [
  { years: "2026 – now",  company: "StillKidz",              role: "3D Generalist",               note: "Freelance" },
  { years: "2025 – now",  company: "eSimGames",              role: "Asset / Vehicle Artist",      note: "Freelance" },
  { years: "2025",        company: "Super Duper",            role: "Texture Artist",              note: "Freelance · 3 months" },
  { years: "2023 – 2026", company: "Sauvage.tv",             role: "3D Generalist",               note: "" },
  { years: "2023 – 2024", company: "La Salle University",    role: "LookDev Professor",           note: "Freelance" },
  { years: "2023",        company: "Jellyfish Pictures",     role: "Surfacing Artist",            note: "Freelance · 4 months" },
  { years: "2022 – 2023", company: "DNEG (Double Negative)", role: "Texture & LookDev Artist",    note: "1 year" },
  { years: "2022",        company: "Sauvage.tv",             role: "3D Generalist",               note: "Freelance · 2 months" },
  { years: "2021",        company: "Orca Studios",           role: "Texture Artist",              note: "Freelance · 4 months" },
  { years: "2020 – 2021", company: "La Salle University",    role: "Teaching Assistant in LookDev, Lighting & Texturing", note: "8 months" },
];
