/* On-device profile theme and banner painter. No network, no API key. */
(function () {
  "use strict";

  const KEY = "ha_profile_theme_v1";
  const W = 1920;
  const H = 640;

  const FONTS = {
    cyber: { family: "Orbitron", weight: 700, bodyFamily: "Exo 2", bodyWeight: 600, display: '"Orbitron", sans-serif', body: '"Exo 2", sans-serif' },
    rave: { family: "Bungee", weight: 400, bannerFamily: "Monoton", bannerWeight: 400, bodyFamily: "Archivo", bodyWeight: 600, display: '"Bungee", sans-serif', body: '"Archivo", sans-serif' },
    chrome: { family: "Audiowide", weight: 400, bodyFamily: "Sora", bodyWeight: 600, display: '"Audiowide", sans-serif', body: '"Sora", sans-serif' },
    storm: { family: "Russo One", weight: 400, bodyFamily: "Exo 2", bodyWeight: 600, display: '"Russo One", sans-serif', body: '"Exo 2", sans-serif' },
    temple: { family: "Cinzel Decorative", weight: 700, bodyFamily: "Inter", bodyWeight: 500, display: '"Cinzel Decorative", Georgia, serif', body: '"Inter", system-ui, sans-serif' },
    maat: { family: "Cinzel", weight: 700, bodyFamily: "Inter", bodyWeight: 500, display: '"Cinzel", Georgia, serif', body: '"Inter", system-ui, sans-serif' }
  };

  const SWATCH = {
    gold: "#f0c14d", purple: "#a855f7", violet: "#8b5cf6", neon: "#39ff14",
    pink: "#ff4d9a", magenta: "#ff2bd6", teal: "#2ee6d6", cyan: "#22d3ee",
    blue: "#3b82f6", lapis: "#6d8bff", red: "#ef4444", blood: "#e11d48",
    emerald: "#10b981", green: "#22c55e", chrome: "#d5dde8", silver: "#cbd5e1",
    orange: "#fb923c", amber: "#f59e0b", rain: "#7dd3fc", plasma: "#d946ef",
    flame: "#ff5a1f", flames: "#ff5a1f", fire: "#ff5a1f", pharaoh: "#e8b84a", desert: "#e7c27a",
    sand: "#e7c27a", white: "#f8f1de", black: "#221c18"
  };

  const MOODS = [
    { re: /neon|cyber|matrix|synth/, colors: ["#14001f", "#5b0a8a", "#00f0ff", "#ff2bd6", "#eaff6a"] },
    { re: /plasma|rave|90s|disco/, colors: ["#1a0530", "#7c3aed", "#f472b6", "#22d3ee", "#fde68a"] },
    { re: /chrome|silver|metal/, colors: ["#10141c", "#94a3b8", "#f8fafc", "#38bdf8", "#e2e8f0"] },
    { re: /blood/, colors: ["#1a0508", "#9f1239", "#fb7185", "#f59e0b", "#fecdd3"] },
    { re: /emerald|garden|jungle/, colors: ["#041410", "#047857", "#34d399", "#d4a843", "#d1fae5"] },
    { re: /egypt|pharaoh|temple|ankh|pyramid|maat/, colors: ["#140e06", "#1d4ed8", "#e8b84a", "#f7dc8a", "#2ee6d6"] },
    { re: /desert|dune|sand/, colors: ["#1a1006", "#c2410c", "#fbbf24", "#fdba74", "#fff7ed"] },
    { re: /rain|storm|birmingham/, colors: ["#0b1220", "#1d4ed8", "#7dd3fc", "#e0f2fe", "#f8fafc"] }
  ];

  const MOTIF_RULES = [
    ["egypt", /pharaoh|egypt|ankh|maat|temple|feather|pyramid|nile|scarab|hieroglyph|oasis/],
    ["grid", /cyber|neon|grid|matrix|digital|synth|laser/],
    ["rain", /rain|storm|drizzle|birmingham/],
    ["lightning", /lightning|thunder|\bbolt/],
    ["skyline", /birmingham|skyline|urban|\bcity/],
    ["flames", /flame|flames|fire|burn/],
    ["orbs", /plasma|rave|90s|disco|party|\bglow/],
    ["chrome", /chrome|silver|metal|mirror/],
    ["moon", /moon|\bnight/],
    ["dunes", /desert|dune|\bsand/],
    ["garden", /garden|vine|lotus|emerald|jungle/]
  ];

  const ROOT_KEYS = [
    "--ink", "--ink2", "--stone", "--sand", "--gold", "--gold2", "--goldD",
    "--lapis", "--lapis2", "--teal", "--txt", "--mut", "--line", "--glow", "--f-d", "--f-b"
  ];

  const inspiration = [
    "Neon cyber Pharaoh in Birmingham rain with gold lightning",
    "90s purple plasma rave with chrome flames",
    "Lapis temple at sunrise with a gold feather",
    "Emerald ankh garden under a blood moon",
    "Chrome desert storm with teal lightning"
  ];

  let draft = null;
  let pendingPhoto = null;
  let pendingColors = [];
  let paintToken = 0;
  let bannerCanvas = null;

  function hashString(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexToRgb(hex) {
    const h = String(hex).replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgbToHex(r, g, b) {
    const c = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
    return "#" + c(r) + c(g) + c(b);
  }

  function mix(a, b, t) {
    const A = hexToRgb(a);
    const B = hexToRgb(b);
    const p = Math.max(0, Math.min(1, t));
    return rgbToHex(A.r + (B.r - A.r) * p, A.g + (B.g - A.g) * p, A.b + (B.b - A.b) * p);
  }

  function lighten(hex, t) { return mix(hex, "#ffffff", t); }
  function darken(hex, t) { return mix(hex, "#000000", t); }

  function hexAlpha(hex, a) {
    const { r, g, b } = hexToRgb(hex);
    return "rgba(" + r + "," + g + "," + b + "," + a + ")";
  }

  function hsl(h, s, l) {
    s /= 100;
    l /= 100;
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return rgbToHex(255 * f(0), 255 * f(8), 255 * f(4));
  }

  function relLuma(hex) {
    const { r, g, b } = hexToRgb(hex);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }

  function saturation(hex) {
    const { r, g, b } = hexToRgb(hex);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (!max) return 0;
    return (max - min) / max;
  }

  function readableAccent(hex) {
    let c = hex;
    for (let i = 0; i < 6 && relLuma(c) < 0.42; i++) c = lighten(c, 0.16);
    return c;
  }

  function dedupe(hexes) {
    const seen = new Set();
    const out = [];
    hexes.forEach((hex) => {
      if (!hex) return;
      const { r, g, b } = hexToRgb(hex);
      const key = (r >> 3) + "," + (g >> 3) + "," + (b >> 3);
      if (seen.has(key)) return;
      seen.add(key);
      out.push(rgbToHex(r, g, b));
    });
    return out;
  }

  function tokens(prompt) {
    return (String(prompt).toLowerCase().match(/[a-z0-9]+/g) || []);
  }

  function collectPalette(prompt, seed) {
    const p = String(prompt).toLowerCase();
    const found = [];
    MOODS.forEach((m) => { if (m.re.test(p)) found.push.apply(found, m.colors); });
    tokens(p).forEach((t) => { if (SWATCH[t]) found.push(SWATCH[t]); });
    if (!found.length) {
      const rnd = mulberry32(seed);
      const hue = Math.floor(rnd() * 360);
      found.push(hsl(hue, 78, 58), hsl((hue + 36) % 360, 82, 62), hsl((hue + 200) % 360, 70, 52), "#f0c14d");
    }
    return dedupe(found);
  }

  function motifsFor(prompt, seed) {
    const p = String(prompt).toLowerCase();
    const motifs = [];
    MOTIF_RULES.forEach((rule) => { if (rule[1].test(p)) motifs.push(rule[0]); });
    if (!motifs.length) {
      const all = ["egypt", "orbs", "grid", "dunes", "moon", "garden"];
      const rnd = mulberry32(seed);
      motifs.push(all[Math.floor(rnd() * all.length)]);
      const extra = all[Math.floor(rnd() * all.length)];
      if (extra !== motifs[0]) motifs.push(extra);
    }
    return motifs;
  }

  function fontKeyFor(prompt) {
    const p = String(prompt).toLowerCase();
    if (/cyber|neon|matrix|synth/.test(p)) return "cyber";
    if (/plasma|rave|90s|disco|party/.test(p)) return "rave";
    if (/chrome|silver|metal/.test(p)) return "chrome";
    if (/storm|lightning|thunder|rain/.test(p)) return "storm";
    if (/egypt|pharaoh|temple|ankh|maat|feather|pyramid/.test(p)) return "temple";
    return "maat";
  }

  function patternFor(motifs) {
    if (motifs.indexOf("grid") !== -1) return "mesh";
    if (motifs.indexOf("egypt") !== -1) return "chevron";
    if (motifs.indexOf("orbs") !== -1) return "dots";
    return "stripe";
  }

  function animFor(prompt, motifs) {
    const p = String(prompt).toLowerCase();
    if (/lightning|storm|flicker|thunder/.test(p) || motifs.indexOf("lightning") !== -1) return "flicker";
    if (/rave|plasma|neon|party|90s|glow/.test(p) || motifs.indexOf("orbs") !== -1) return "pulse";
    return "drift";
  }

  function buildTheme(palette) {
    const source = palette.length ? palette : ["#e8b84a", "#2ee6d6", "#1d4ed8"];
    const scored = source.map((hex) => ({ hex: hex, l: relLuma(hex), s: saturation(hex) }));
    const vivid = scored.filter((c) => c.l > 0.22 && c.l < 0.9 && c.s > 0.18);
    const pool = (vivid.length ? vivid : scored).slice().sort((a, b) => b.s - a.s);
    const accent = readableAccent(pool[0].hex);
    const second = readableAccent((pool[1] || pool[0]).hex);
    const third = (pool[2] || pool[0]).hex;
    const darkest = scored.slice().sort((a, b) => a.l - b.l)[0].hex;
    const gold = accent;
    const teal = second;
    const ink = mix("#07060a", darkest, 0.34);
    return {
      ink: ink,
      ink2: mix(ink, gold, 0.16),
      stone: mix("#1a1420", gold, 0.28),
      sand: lighten(gold, 0.28),
      gold: gold,
      gold2: lighten(gold, 0.28),
      goldD: darken(gold, 0.28),
      lapis: mix("#0c1228", third, 0.55),
      lapis2: darken(mix("#0c1228", third, 0.45), 0.25),
      teal: teal,
      txt: "#f7f1e4",
      mut: mix("#f3e6c8", lighten(gold, 0.35), 0.32),
      line: hexAlpha(lighten(gold, 0.1), 0.55),
      glow: lighten(pool[0].hex, 0.18),
      banner: [
        mix("#05030a", darkest, 0.72),
        (pool[1] || pool[0]).hex,
        gold,
        teal,
        lighten(third, 0.12)
      ]
    };
  }

  function compose(prompt, photoColors, usePhoto, seed) {
    const text = String(prompt || "").trim() || "My picture, with glow and a frame";
    const colorsIn = dedupe(photoColors || []);
    const colorSeed = hashString(text + "|" + colorsIn.join(","));
    const layoutSeed = seed == null ? (colorSeed ^ (Math.floor(Math.random() * 0xffffffff))) >>> 0 : (seed >>> 0);
    const palette = dedupe(colorsIn.concat(collectPalette(text, colorSeed)));
    const theme = buildTheme(palette);
    const named = [];
    tokens(text).forEach((word) => { if (SWATCH[word]) named.push(SWATCH[word]); });
    const punch = named.length ? named[named.length - 1] : null;
    if (punch) {
      theme.gold = readableAccent(punch);
      theme.gold2 = lighten(theme.gold, 0.24);
      theme.goldD = darken(theme.gold, 0.32);
      theme.sand = lighten(theme.gold, 0.3);
      theme.line = hexAlpha(lighten(theme.gold, 0.08), 0.58);
      theme.glow = lighten(punch, 0.2);
      theme.banner[3] = punch;
      theme.banner[4] = lighten(punch, 0.22);
    }
    const motifs = motifsFor(text, colorSeed);
    return {
      v: 1,
      prompt: text,
      seed: layoutSeed,
      usePhoto: !!usePhoto,
      photo: null,
      photoColors: colorsIn,
      motifs: motifs,
      fontKey: fontKeyFor(text),
      anim: animFor(text, motifs),
      pattern: patternFor(motifs),
      spark: (theme.banner && theme.banner[4]) || theme.glow,
      colors: {
        ink: theme.ink, ink2: theme.ink2, stone: theme.stone, sand: theme.sand,
        gold: theme.gold, gold2: theme.gold2, goldD: theme.goldD,
        lapis: theme.lapis, lapis2: theme.lapis2, teal: theme.teal,
        txt: theme.txt, mut: theme.mut, line: theme.line, glow: theme.glow
      },
      banner: theme.banner
    };
  }

  function buildBg(spec) {
    const c = spec.colors;
    const layers = [
      "radial-gradient(900px 480px at 100% -10%, " + hexAlpha(c.teal, 0.38) + ", transparent 60%)",
      "radial-gradient(740px 420px at -8% 24%, " + hexAlpha(c.gold, 0.22) + ", transparent 58%)"
    ];
    let size = "auto, auto, auto";
    if (spec.pattern === "dots") {
      layers.push("radial-gradient(" + hexAlpha(c.gold, 0.28) + " 1.1px, transparent 1.5px)");
      size = "auto, auto, 18px 18px, auto";
    } else if (spec.pattern === "mesh") {
      layers.push("linear-gradient(" + hexAlpha(c.gold, 0.09) + " 1px, transparent 1px)");
      layers.push("linear-gradient(90deg, " + hexAlpha(c.teal, 0.08) + " 1px, transparent 1px)");
      size = "auto, auto, 32px 32px, 32px 32px, auto";
    } else if (spec.pattern === "chevron") {
      layers.push("repeating-linear-gradient(45deg, " + hexAlpha(c.gold, 0.1) + " 0 2px, transparent 2px 16px)");
      size = "auto, auto, auto, auto";
    } else {
      layers.push("repeating-linear-gradient(180deg, " + hexAlpha(c.gold, 0.07) + " 0 2px, transparent 2px 46px)");
      size = "auto, auto, auto, auto";
    }
    layers.push("linear-gradient(165deg, " + c.ink2 + ", " + c.ink + " 46%, " + c.lapis2 + ")");
    return { image: layers.join(", "), size: size };
  }

  function fontOf(spec) {
    return FONTS[spec.fontKey] || FONTS.maat;
  }

  function applyVars(el, spec) {
    const c = spec.colors;
    const font = fontOf(spec);
    const map = {
      "--ink": c.ink, "--ink2": c.ink2, "--stone": c.stone, "--sand": c.sand,
      "--gold": c.gold, "--gold2": c.gold2, "--goldD": c.goldD,
      "--lapis": c.lapis, "--lapis2": c.lapis2, "--teal": c.teal,
      "--txt": c.txt, "--mut": c.mut, "--line": c.line, "--glow": c.glow,
      "--f-d": font.display, "--f-b": font.body
    };
    Object.keys(map).forEach((k) => el.style.setProperty(k, map[k]));
  }

  function applyToPage(spec) {
    applyVars(document.documentElement, spec);
    const bg = buildBg(spec);
    document.documentElement.style.backgroundColor = spec.colors.ink;
    document.body.classList.add("ha-themed");
    document.body.dataset.haAnim = spec.anim || "drift";
    document.body.style.backgroundColor = "transparent";
    document.body.style.backgroundImage = "none";
    let amb = document.getElementById("ha-ambient");
    if (!amb) {
      amb = document.createElement("div");
      amb.id = "ha-ambient";
      amb.setAttribute("aria-hidden", "true");
      document.body.prepend(amb);
    }
    amb.style.backgroundColor = spec.colors.ink;
    amb.style.backgroundImage = bg.image;
    amb.style.backgroundSize = bg.size;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", spec.colors.ink);
  }

  function clearPage() {
    ROOT_KEYS.forEach((k) => document.documentElement.style.removeProperty(k));
    document.documentElement.style.backgroundColor = "";
    document.body.classList.remove("ha-themed");
    delete document.body.dataset.haAnim;
    document.body.style.backgroundColor = "";
    document.body.style.backgroundImage = "";
    document.body.style.backgroundSize = "";
    const amb = document.getElementById("ha-ambient");
    if (amb) amb.remove();
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", "#0b0906");
  }

  function styleStage(spec, applied) {
    const stage = document.getElementById("profile-stage");
    if (!stage || !spec) return;
    stage.classList.add("is-themed");
    applyVars(stage, spec);
    stage.style.color = spec.colors.txt;
    if (applied) {
      stage.style.backgroundImage = "";
      stage.style.backgroundColor = "";
      stage.style.backgroundSize = "";
      delete stage.dataset.preview;
    } else {
      const bg = buildBg(spec);
      stage.style.backgroundImage = bg.image;
      stage.style.backgroundSize = bg.size;
      stage.style.backgroundColor = spec.colors.ink;
      stage.dataset.preview = "1";
    }
  }

  function showSwatches(spec) {
    const el = document.getElementById("theme-swatches");
    if (!el) return;
    el.hidden = false;
    el.replaceChildren();
    [spec.colors.gold, spec.colors.gold2, spec.colors.teal, spec.colors.lapis, spec.colors.glow].forEach((hex) => {
      const s = document.createElement("span");
      s.className = "swatch";
      s.style.background = hex;
      s.title = hex;
      el.appendChild(s);
    });
  }

  function toast(m) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = m;
    t.classList.add("on");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("on"), 2400);
  }

  function setStatus(m) {
    const el = document.getElementById("theme-status");
    if (el) el.textContent = m;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || data.v !== 1 || !data.colors || !data.banner || !data.prompt) return null;
      return data;
    } catch (e) {
      return null;
    }
  }

  function save(spec) {
    const data = {
      v: 1,
      prompt: spec.prompt,
      seed: spec.seed,
      usePhoto: !!spec.usePhoto && !!spec.photo,
      photo: spec.photo || null,
      photoColors: spec.photoColors || [],
      motifs: spec.motifs,
      fontKey: spec.fontKey,
      anim: spec.anim,
      pattern: spec.pattern,
      spark: spec.spark,
      colors: spec.colors,
      banner: spec.banner
    };
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      try {
        data.photo = null;
        data.usePhoto = false;
        localStorage.setItem(KEY, JSON.stringify(data));
        spec.photo = null;
        spec.usePhoto = false;
        return false;
      } catch (e2) {
        return false;
      }
    }
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("image"));
      img.src = src;
    });
  }

  function readFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(reader.error || new Error("read"));
      reader.readAsDataURL(file);
    });
  }

  function shrink(dataUrl) {
    return loadImage(dataUrl).then((img) => {
      const max = 1600;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#0b0906";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", 0.82);
    });
  }

  function sampleColors(dataUrl) {
    return loadImage(dataUrl).then((img) => {
      const c = document.createElement("canvas");
      c.width = 40;
      c.height = 24;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, 40, 24);
      const data = ctx.getImageData(0, 0, 40, 24).data;
      const buckets = new Map();
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        if (max < 22) continue;
        const key = (r >> 4) + "," + (g >> 4) + "," + (b >> 4);
        const cur = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0, spread: 0 };
        cur.n += 1;
        cur.r += r;
        cur.g += g;
        cur.b += b;
        cur.spread += max - min;
        buckets.set(key, cur);
      }
      let ranked = Array.from(buckets.values()).filter((b) => b.spread / b.n > 18);
      if (ranked.length < 2) ranked = Array.from(buckets.values());
      ranked.sort((a, b) => b.n - a.n);
      return ranked.slice(0, 4).map((b) => rgbToHex(b.r / b.n, b.g / b.n, b.b / b.n));
    });
  }

  function drawCover(ctx, img, w, h) {
    const ir = img.width / img.height;
    const r = w / h;
    let dw;
    let dh;
    let dx;
    let dy;
    if (ir > r) {
      dh = h;
      dw = h * ir;
      dx = (w - dw) / 2;
      dy = 0;
    } else {
      dw = w;
      dh = w / ir;
      dx = 0;
      dy = (h - dh) / 2;
    }
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  function paintPlasma(ctx, w, h, colors, rnd) {
    const pw = 480;
    const ph = 160;
    const off = document.createElement("canvas");
    off.width = pw;
    off.height = ph;
    const o = off.getContext("2d");
    const img = o.createImageData(pw, ph);
    const cols = colors.map(hexToRgb);
    const f1 = 0.02 + rnd() * 0.035;
    const f2 = 0.025 + rnd() * 0.04;
    const f3 = 0.012 + rnd() * 0.02;
    const phase = rnd() * 6;
    for (let y = 0; y < ph; y++) {
      for (let x = 0; x < pw; x++) {
        const v = Math.sin(x * f1 + phase) + Math.sin(y * f2 - phase) + Math.sin((x + y) * f3 + phase * 0.5);
        const t = (v + 3) / 6;
        const idx = t * (cols.length - 1);
        const i0 = Math.max(0, Math.min(cols.length - 1, Math.floor(idx)));
        const i1 = Math.min(cols.length - 1, i0 + 1);
        const f = idx - i0;
        const a = cols[i0];
        const b = cols[i1];
        const p = (y * pw + x) * 4;
        img.data[p] = a.r + (b.r - a.r) * f;
        img.data[p + 1] = a.g + (b.g - a.g) * f;
        img.data[p + 2] = a.b + (b.b - a.b) * f;
        img.data[p + 3] = 255;
      }
    }
    o.putImageData(img, 0, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, 0, 0, w, h);
    ctx.restore();
  }

  function paintEgypt(ctx, w, h, colors, rnd) {
    const base = h * 0.9;
    for (let i = 0; i < 4; i++) {
      const cx = w * (0.08 + i * 0.2) + rnd() * 30;
      const bw = 200 + rnd() * 180;
      const bh = 160 + rnd() * 210;
      const g = ctx.createLinearGradient(cx, base - bh, cx, base);
      g.addColorStop(0, hexAlpha(colors[3] || "#f7dc8a", 0.15));
      g.addColorStop(1, hexAlpha(colors[2] || "#d4a843", 0.55));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx - bw / 2, base);
      ctx.lineTo(cx, base - bh);
      ctx.lineTo(cx + bw / 2, base);
      ctx.closePath();
      ctx.fill();
    }
    const sx = w * (0.62 + rnd() * 0.2);
    const sy = h * (0.22 + rnd() * 0.12);
    const sr = 54 + rnd() * 28;
    const sun = ctx.createRadialGradient(sx, sy, 8, sx, sy, sr * 2.6);
    sun.addColorStop(0, "#fff6d0");
    sun.addColorStop(0.35, colors[4] || "#f7dc8a");
    sun.addColorStop(1, "transparent");
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(sx, sy, sr * 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hexAlpha("#fff6d0", 0.75);
    ctx.lineWidth = 3;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * (sr + 6), sy + Math.sin(a) * (sr + 6));
      ctx.lineTo(sx + Math.cos(a) * (sr + 34), sy + Math.sin(a) * (sr + 34));
      ctx.stroke();
    }
    drawAnkh(ctx, w * 0.8, h * 0.46, 130 + rnd() * 30, colors[4] || "#f7dc8a");
    ctx.strokeStyle = hexAlpha(colors[3] || "#f7dc8a", 0.8);
    ctx.lineWidth = 4;
    for (let x = 48; x < w - 48; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 48);
      ctx.lineTo(x + 12, 64);
      ctx.lineTo(x + 24, 48);
      ctx.stroke();
    }
  }

  function drawAnkh(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = color;
    ctx.fillStyle = hexAlpha(color, 0.28);
    ctx.lineWidth = 10;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, -s * 0.28, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.1);
    ctx.lineTo(0, s * 0.46);
    ctx.moveTo(-s * 0.26, 0);
    ctx.lineTo(s * 0.26, 0);
    ctx.stroke();
    ctx.restore();
  }

  function paintGrid(ctx, w, h, color) {
    ctx.save();
    ctx.strokeStyle = hexAlpha(color, 0.4);
    ctx.lineWidth = 1.5;
    const horizon = h * 0.58;
    const vanish = w * 0.55;
    for (let i = 0; i <= 18; i++) {
      const x = (i / 18) * w;
      ctx.beginPath();
      ctx.moveTo(vanish, horizon - 70);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const y = horizon + (h - horizon) * Math.pow(i / 8, 1.55);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(0,0,0,.16)";
    for (let y = 0; y < h; y += 5) ctx.fillRect(0, y, w, 1);
    ctx.restore();
  }

  function paintRain(ctx, w, h, rnd) {
    ctx.save();
    ctx.strokeStyle = "rgba(214,232,255,.5)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 110; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const len = 16 + rnd() * 34;
      ctx.globalAlpha = 0.25 + rnd() * 0.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 10, y + len);
      ctx.stroke();
    }
    ctx.restore();
  }

  function paintLightning(ctx, w, h, rnd, color) {
    const bolts = 1 + Math.floor(rnd() * 3);
    for (let n = 0; n < bolts; n++) {
      let x = w * (0.35 + rnd() * 0.5);
      const y2 = h * (0.45 + rnd() * 0.4);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 22;
      ctx.lineWidth = 3 + rnd() * 2;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(x, 0);
      let y = 0;
      while (y < y2) {
        y += 16 + rnd() * 28;
        x += (rnd() - 0.5) * 70;
        ctx.lineTo(x, Math.min(y, y2));
      }
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.8;
      ctx.stroke();
      ctx.restore();
    }
  }

  function paintFlames(ctx, w, h, rnd, c1, c2) {
    ctx.save();
    for (let i = 0; i < 12; i++) {
      const x = (i + 0.35) * (w / 11) + (rnd() - 0.5) * 24;
      const fh = 120 + rnd() * 220;
      const g = ctx.createLinearGradient(x, h, x, h - fh);
      g.addColorStop(0, c1);
      g.addColorStop(0.45, c2);
      g.addColorStop(1, "transparent");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - 46, h + 10);
      ctx.quadraticCurveTo(x - 20, h - fh * 0.45, x - 8, h - fh * 0.72);
      ctx.quadraticCurveTo(x, h - fh, x + 10, h - fh * 0.7);
      ctx.quadraticCurveTo(x + 28, h - fh * 0.4, x + 52, h + 10);
      ctx.fill();
    }
    ctx.restore();
  }

  function paintOrbs(ctx, w, h, rnd, colors) {
    for (let i = 0; i < 8; i++) {
      const x = rnd() * w;
      const y = rnd() * h * 0.75;
      const r = 50 + rnd() * 140;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, hexAlpha(colors[i % colors.length], 0.85));
      g.addColorStop(1, "transparent");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function paintSkyline(ctx, w, h, rnd, color) {
    ctx.save();
    let x = 0;
    const ground = h * 0.92;
    while (x < w) {
      const bw = 36 + rnd() * 70;
      const bh = 50 + rnd() * 180;
      ctx.fillStyle = hexAlpha(color, 0.35 + rnd() * 0.35);
      ctx.fillRect(x, ground - bh, bw - 4, bh);
      ctx.fillStyle = hexAlpha("#fff6d0", 0.35);
      for (let wy = ground - bh + 10; wy < ground - 12; wy += 16) {
        for (let wx = x + 6; wx < x + bw - 12; wx += 12) {
          if (rnd() > 0.45) ctx.fillRect(wx, wy, 5, 7);
        }
      }
      x += bw;
    }
    ctx.restore();
  }

  function paintChrome(ctx, w, h, rnd) {
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const y = rnd() * h;
      const g = ctx.createLinearGradient(0, y, w, y + 30);
      g.addColorStop(0, "transparent");
      g.addColorStop(0.42, "rgba(255,255,255,.15)");
      g.addColorStop(0.5, "rgba(255,255,255,.75)");
      g.addColorStop(0.58, "rgba(170,184,204,.25)");
      g.addColorStop(1, "transparent");
      ctx.fillStyle = g;
      ctx.fillRect(0, y, w, 22 + rnd() * 16);
    }
    ctx.restore();
  }

  function paintMoon(ctx, w, h, color, rnd) {
    const x = w * (0.74 + rnd() * 0.12);
    const y = h * (0.24 + rnd() * 0.08);
    const r = 68 + rnd() * 24;
    const g = ctx.createRadialGradient(x - 16, y - 16, 8, x, y, r);
    g.addColorStop(0, "#fffaf0");
    g.addColorStop(1, color);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hexAlpha("#1a0a12", 0.18);
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(x - 20 + rnd() * 40, y - 16 + rnd() * 36, 4 + rnd() * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function paintDunes(ctx, w, h, color, rnd) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const y = h * (0.62 + i * 0.1);
      ctx.fillStyle = hexAlpha(color, 0.25 + i * 0.12);
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 40) {
        const wave = Math.sin(x * 0.008 + i + rnd()) * (24 + i * 10);
        ctx.lineTo(x, y + wave);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function paintGarden(ctx, w, h, color, rnd) {
    ctx.save();
    ctx.strokeStyle = hexAlpha(color, 0.85);
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const x = rnd() * w;
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.bezierCurveTo(x + (rnd() - 0.5) * 180, h * 0.65, x + (rnd() - 0.5) * 160, h * 0.4, x + (rnd() - 0.5) * 80, h * 0.22);
      ctx.stroke();
      ctx.fillStyle = hexAlpha(color, 0.7);
      ctx.beginPath();
      ctx.arc(x, h * 0.24, 8 + rnd() * 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function paintLights(ctx, w, h, colors, rnd) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < 4; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = 160 + rnd() * 280;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, hexAlpha(colors[i % colors.length], 0.55));
      g.addColorStop(1, "transparent");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function paintFrame(ctx, w, h, color, glow) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.shadowColor = glow;
    ctx.shadowBlur = 18;
    ctx.lineWidth = 3;
    ctx.strokeStyle = glow;
    ctx.strokeRect(34, 34, w - 68, h - 68);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    const cs = 42;
    [[46, 46, 1, 1], [w - 46, 46, -1, 1], [46, h - 46, 1, -1], [w - 46, h - 46, -1, -1]].forEach((c) => {
      ctx.beginPath();
      ctx.moveTo(c[0] + c[2] * cs, c[1]);
      ctx.lineTo(c[0], c[1]);
      ctx.lineTo(c[0], c[1] + c[3] * cs);
      ctx.stroke();
    });
    ctx.restore();
  }

  function fitFont(ctx, text, weight, family, maxW, start, min) {
    let size = start;
    ctx.font = weight + " " + size + "px " + family;
    while (size > min && ctx.measureText(text).width > maxW) {
      size -= 4;
      ctx.font = weight + " " + size + "px " + family;
    }
    return size;
  }

  function paintText(ctx, w, h, spec) {
    const font = fontOf(spec);
    const bannerFamily = font.bannerFamily ? '"' + font.bannerFamily + '", sans-serif' : font.display;
    const bannerWeight = font.bannerWeight || font.weight;
    const maxW = Math.min(w * 0.7, 1100);
    const top = ctx.createLinearGradient(0, 0, 0, h * 0.46);
    top.addColorStop(0, "rgba(0,0,0,.5)");
    top.addColorStop(1, "transparent");
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, w, h * 0.46);
    const scrim = ctx.createLinearGradient(0, h * 0.62, 0, h);
    scrim.addColorStop(0, "transparent");
    scrim.addColorStop(1, "rgba(0,0,0,.5)");
    ctx.fillStyle = scrim;
    ctx.fillRect(0, h * 0.62, w, h * 0.38);

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#fff8e8";
    ctx.shadowColor = spec.spark || spec.colors.glow;
    ctx.shadowBlur = 16;
    fitFont(ctx, "HOODLUM ASYLUM", 600, font.body, maxW, 26, 16);
    ctx.fillText("HOODLUM ASYLUM", 64, 46);

    ctx.shadowBlur = 24;
    const nameSize = fitFont(ctx, "CODE", bannerWeight, bannerFamily, 720, 84, 46);
    ctx.fillText("CODE", 60, 80);

    ctx.shadowBlur = 8;
    ctx.font = "600 22px " + font.body;
    const lines = wrapLines(ctx, spec.prompt, 640);
    lines.forEach((line, i) => ctx.fillText(line, 64, 96 + nameSize + i * 28));
    ctx.shadowBlur = 0;
  }

  function wrapLines(ctx, text, maxW) {
    const words = String(text).split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    let i = 0;
    while (i < words.length && lines.length < 2) {
      const next = line ? line + " " + words[i] : words[i];
      if (line && ctx.measureText(next).width > maxW) {
        lines.push(line);
        line = "";
      } else {
        line = next;
        i += 1;
      }
    }
    if (line && lines.length < 2) lines.push(line);
    if (i < words.length && lines.length) {
      let last = lines[lines.length - 1];
      while (last.length > 1 && ctx.measureText(last + "…").width > maxW) last = last.slice(0, -1);
      lines[lines.length - 1] = last.replace(/\s+$/, "") + "…";
    }
    return lines;
  }

  function draw(ctx, w, h, spec, photoImg) {
    if (!spec.motifs) spec.motifs = [];
    const rnd = mulberry32(spec.seed || 1);
    const banner = spec.banner && spec.banner.length ? spec.banner : ["#140e06", "#1d4ed8", "#e8b84a", "#2ee6d6", "#f7dc8a"];
    const photoMode = !!(photoImg && spec.usePhoto);
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, banner[0]);
    g.addColorStop(0.48, banner[1]);
    g.addColorStop(1, banner[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    if (photoMode) {
      drawCover(ctx, photoImg, w, h);
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    } else {
      paintPlasma(ctx, w, h, banner, rnd);
    }

    paintLights(ctx, w, h, banner, rnd);

    const structural = photoMode ? 0.38 : 1;
    ctx.save();
    ctx.globalAlpha *= structural;
    if (spec.motifs.indexOf("dunes") !== -1) paintDunes(ctx, w, h, banner[2], rnd);
    if (spec.motifs.indexOf("egypt") !== -1) paintEgypt(ctx, w, h, banner, rnd);
    if (spec.motifs.indexOf("skyline") !== -1) paintSkyline(ctx, w, h, rnd, banner[0]);
    if (spec.motifs.indexOf("garden") !== -1) paintGarden(ctx, w, h, banner[3] || banner[2], rnd);
    if (spec.motifs.indexOf("moon") !== -1) paintMoon(ctx, w, h, banner[4] || "#f7dc8a", rnd);
    ctx.restore();

    if (spec.motifs.indexOf("orbs") !== -1) {
      ctx.save();
      ctx.globalAlpha = photoMode ? 0.55 : 0.9;
      paintOrbs(ctx, w, h, rnd, banner);
      ctx.restore();
    }
    if (spec.motifs.indexOf("chrome") !== -1) paintChrome(ctx, w, h, rnd);
    if (spec.motifs.indexOf("grid") !== -1) paintGrid(ctx, w, h, banner[3] || "#7dd3fc");
    if (spec.motifs.indexOf("flames") !== -1) paintFlames(ctx, w, h, rnd, banner[2], banner[4] || "#fff1c2");
    if (spec.motifs.indexOf("rain") !== -1) paintRain(ctx, w, h, rnd);
    if (spec.motifs.indexOf("lightning") !== -1) paintLightning(ctx, w, h, rnd, spec.spark || banner[4] || "#fff6c2");

    const vignette = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.62);
    vignette.addColorStop(0, "transparent");
    vignette.addColorStop(1, "rgba(0,0,0,.55)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    paintText(ctx, w, h, spec);
    paintFrame(ctx, w, h, spec.colors.gold2 || banner[4], spec.colors.glow || "#fff6d0");
  }

  async function ensureFonts(spec) {
    if (!document.fonts || !document.fonts.load) return;
    const font = fontOf(spec);
    const jobs = [
      document.fonts.load(font.weight + " 96px \"" + font.family + "\""),
      document.fonts.load(font.bodyWeight + " 30px \"" + font.bodyFamily + "\"")
    ];
    if (font.bannerFamily) jobs.push(document.fonts.load((font.bannerWeight || 400) + " 96px \"" + font.bannerFamily + "\""));
    await Promise.race([
      Promise.all(jobs),
      new Promise((resolve) => setTimeout(resolve, 1600))
    ]);
  }

  async function paint(spec) {
    const token = ++paintToken;
    if (!bannerCanvas) bannerCanvas = document.createElement("canvas");
    bannerCanvas.width = W;
    bannerCanvas.height = H;
    let photoImg = null;
    if (spec.usePhoto && spec.photo) {
      try { photoImg = await loadImage(spec.photo); } catch (e) { photoImg = null; }
    }
    if (token !== paintToken) return;
    try { await ensureFonts(spec); } catch (e) { /* draw with fallback fonts */ }
    if (token !== paintToken) return;
    const ctx = bannerCanvas.getContext("2d");
    draw(ctx, W, H, spec, photoImg);
    const img = document.getElementById("banner-img");
    if (!img) return;
    img.src = bannerCanvas.toDataURL("image/jpeg", 0.86);
    img.hidden = false;
    img.alt = "Profile banner for " + spec.prompt;
    const fallback = document.getElementById("banner-fallback");
    if (fallback) fallback.hidden = true;
    const banner = document.getElementById("profile-banner");
    if (banner) banner.classList.add("is-live");
    const download = document.getElementById("theme-download");
    const applyBtn = document.getElementById("theme-apply");
    if (download) download.disabled = false;
    if (applyBtn) applyBtn.disabled = false;
    showSwatches(spec);
  }

  function showThumb(src) {
    const wrap = document.getElementById("file-preview");
    const img = document.getElementById("file-thumb");
    if (!wrap || !img) return;
    img.src = src;
    wrap.hidden = false;
  }

  function clearPhotoInput() {
    pendingPhoto = null;
    pendingColors = [];
    const input = document.getElementById("theme-file");
    if (input) input.value = "";
    const wrap = document.getElementById("file-preview");
    if (wrap) wrap.hidden = true;
    const box = document.getElementById("use-photo");
    if (box) {
      box.checked = false;
      box.disabled = true;
    }
  }

  async function generate() {
    const field = document.getElementById("theme-prompt");
    const prompt = field ? field.value.trim() : "";
    if (!prompt && !pendingPhoto) {
      toast("Describe a vibe, or add a picture first.");
      return;
    }
    const box = document.getElementById("use-photo");
    const usePhoto = !!(pendingPhoto && box && box.checked);
    const spec = compose(prompt || "My picture, with glow and a frame", pendingColors, usePhoto);
    spec.usePhoto = usePhoto;
    spec.photo = pendingPhoto;
    draft = spec;
    const go = document.getElementById("theme-go");
    if (go) {
      go.disabled = true;
      go.textContent = "Painting…";
    }
    setStatus("Painting your banner…");
    try {
      styleStage(spec, false);
      await paint(spec);
      setStatus("Preview ready. Apply to keep this look on your profile.");
      if (go) go.textContent = "Generate again";
    } catch (e) {
      setStatus("That one didn't paint. Try a shorter prompt or a different picture.");
      toast("Could not paint that banner.");
      if (go) go.textContent = "Generate";
    } finally {
      if (go) go.disabled = false;
    }
  }

  function apply() {
    const spec = draft;
    if (!spec) {
      toast("Generate a theme first.");
      return;
    }
    const stored = save(spec);
    applyToPage(spec);
    draft = null;
    styleStage(spec, true);
    setStatus("Applied. Your theme stays in this browser after a reload.");
    toast(stored ? "Applied to your profile." : "Applied, but the picture was too big to store.");
  }

  function reset() {
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    draft = null;
    pendingPhoto = null;
    pendingColors = [];
    paintToken++;
    bannerCanvas = null;
    clearPage();
    toast("Back to the Maat default.");
    if (typeof window.HAStudio.requestRender === "function") window.HAStudio.requestRender();
  }

  function download() {
    if (!bannerCanvas) {
      toast("Generate a banner first.");
      return;
    }
    if (typeof bannerCanvas.toBlob !== "function") {
      const link = document.createElement("a");
      link.href = bannerCanvas.toDataURL("image/png");
      link.download = "hoodlum-asylum-banner.png";
      link.click();
      return;
    }
    bannerCanvas.toBlob((blob) => {
      if (!blob) {
        toast("Could not prepare the PNG.");
        return;
      }
      const a = document.createElement("a");
      const url = URL.createObjectURL(blob);
      a.href = url;
      a.download = "hoodlum-asylum-banner.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2500);
    }, "image/png");
  }

  function attach() {
    const prompt = document.getElementById("theme-prompt");
    const go = document.getElementById("theme-go");
    const applyBtn = document.getElementById("theme-apply");
    const downloadBtn = document.getElementById("theme-download");
    const resetBtn = document.getElementById("theme-reset");
    const file = document.getElementById("theme-file");
    const clearBtn = document.getElementById("file-clear");
    const useBox = document.getElementById("use-photo");
    if (!prompt || !go) return;

    document.querySelectorAll("[data-chip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const text = inspiration[+btn.dataset.chip];
        if (!text) return;
        prompt.value = text;
        generate();
      });
    });
    go.addEventListener("click", () => generate());
    prompt.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        generate();
      }
    });
    if (applyBtn) applyBtn.addEventListener("click", apply);
    if (downloadBtn) downloadBtn.addEventListener("click", download);
    if (resetBtn) resetBtn.addEventListener("click", reset);
    if (clearBtn) clearBtn.addEventListener("click", () => {
      clearPhotoInput();
      if (draft) draft.photo = null;
    });
    if (useBox) useBox.addEventListener("change", () => {
      if (pendingPhoto && (prompt.value.trim() || draft)) generate();
    });
    if (file) file.addEventListener("change", async () => {
      const chosen = file.files && file.files[0];
      if (!chosen) return;
      if (!/^image\//.test(chosen.type)) {
        toast("Choose a PNG, JPG, WebP, or GIF.");
        file.value = "";
        return;
      }
      try {
        const raw = await readFile(chosen);
        const shrunk = await shrink(raw);
        pendingPhoto = shrunk;
        pendingColors = await sampleColors(shrunk);
        showThumb(shrunk);
        if (useBox) {
          useBox.disabled = false;
          useBox.checked = true;
        }
        if (!prompt.value.trim()) prompt.value = "My picture, with glow and a frame";
        await generate();
      } catch (e) {
        toast("That picture didn't open. Try a different one.");
      }
    });

    const spec = draft || load();
    if (!spec) {
      setStatus("Painted in your browser. Apply saves it on this device.");
      return;
    }
    prompt.value = spec.prompt;
    if (spec.photo) {
      pendingPhoto = spec.photo;
      pendingColors = spec.photoColors || [];
      showThumb(spec.photo);
      if (useBox) {
        useBox.disabled = false;
        useBox.checked = !!spec.usePhoto;
      }
    }
    const applied = !draft && !!load();
    styleStage(spec, applied);
    setStatus(applied ? "This theme is applied on your profile." : "Preview ready. Apply to keep this look on your profile.");
    go.textContent = "Generate again";
    paint(spec);
  }

  function boot() {
    const saved = load();
    if (saved) applyToPage(saved);
  }

  window.HAStudio = {
    inspiration: inspiration,
    compose: compose,
    attach: attach,
    boot: boot,
    requestRender: null
  };

  boot();
})();
