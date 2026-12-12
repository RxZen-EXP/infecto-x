// Carte du monde : continents, puis pays à infecter un par un.

import { WORLD } from "./config.js";

// Continents dans l'ordre. Chaque continent s'ouvre quand le précédent est terminé.
// cx/cy = position du pays dans la vue du continent (0..1).
export const CONTINENTS = [
  {
    id: "afrique",
    name: "Afrique",
    x: 0.492,
    y: 0.38,
    countries: [
      { id: "maroc", name: "Maroc", city: "Tanger", cx: 0.24, cy: 0.18, pop: 28, time: 75, goal: 0.6, reward: 120, tutorial: true },
      { id: "egypte", name: "Égypte", city: "Le Caire", cx: 0.66, cy: 0.24, pop: 40, time: 75, goal: 0.62, reward: 160 },
      { id: "nigeria", name: "Nigéria", city: "Lagos", cx: 0.38, cy: 0.56, pop: 54, time: 80, goal: 0.64, reward: 200 },
      { id: "afrique-sud", name: "Afrique du Sud", city: "Le Cap", cx: 0.6, cy: 0.84, pop: 66, time: 80, goal: 0.66, reward: 240 },
    ],
  },
  {
    id: "europe",
    name: "Europe",
    x: 0.472,
    y: 0.175,
    countries: [
      { id: "france", name: "France", city: "Paris", cx: 0.3, cy: 0.38, pop: 72, time: 80, goal: 0.66, reward: 280 },
      { id: "espagne", name: "Espagne", city: "Madrid", cx: 0.17, cy: 0.66, pop: 82, time: 80, goal: 0.68, reward: 320 },
      { id: "italie", name: "Italie", city: "Rome", cx: 0.5, cy: 0.58, pop: 92, time: 85, goal: 0.68, reward: 360 },
      { id: "russie", name: "Russie", city: "Moscou", cx: 0.78, cy: 0.26, pop: 104, time: 85, goal: 0.7, reward: 400 },
    ],
  },
  {
    id: "amerique-nord",
    name: "Amérique du Nord",
    x: 0.168,
    y: 0.235,
    countries: [
      { id: "canada", name: "Canada", city: "Toronto", cx: 0.3, cy: 0.2, pop: 112, time: 85, goal: 0.7, reward: 440 },
      { id: "usa", name: "États-Unis", city: "New York", cx: 0.36, cy: 0.5, pop: 128, time: 90, goal: 0.7, reward: 500 },
      { id: "mexique", name: "Mexique", city: "Mexico", cx: 0.26, cy: 0.8, pop: 140, time: 90, goal: 0.72, reward: 550 },
    ],
  },
  {
    id: "amerique-sud",
    name: "Amérique du Sud",
    x: 0.282,
    y: 0.55,
    countries: [
      { id: "colombie", name: "Colombie", city: "Bogotá", cx: 0.26, cy: 0.2, pop: 150, time: 90, goal: 0.72, reward: 600 },
      { id: "bresil", name: "Brésil", city: "São Paulo", cx: 0.52, cy: 0.48, pop: 164, time: 90, goal: 0.74, reward: 650 },
      { id: "argentine", name: "Argentine", city: "Buenos Aires", cx: 0.4, cy: 0.82, pop: 176, time: 95, goal: 0.74, reward: 700 },
    ],
  },
  {
    id: "asie",
    name: "Asie",
    x: 0.762,
    y: 0.235,
    countries: [
      { id: "turquie", name: "Turquie", city: "Istanbul", cx: 0.14, cy: 0.44, pop: 188, time: 95, goal: 0.75, reward: 760 },
      { id: "inde", name: "Inde", city: "Mumbai", cx: 0.36, cy: 0.64, pop: 200, time: 95, goal: 0.75, reward: 820 },
      { id: "chine", name: "Chine", city: "Pékin", cx: 0.58, cy: 0.36, pop: 214, time: 100, goal: 0.78, reward: 880 },
      { id: "japon", name: "Japon", city: "Tokyo", cx: 0.8, cy: 0.32, pop: 226, time: 100, goal: 0.78, reward: 940 },
      { id: "indonesie", name: "Indonésie", city: "Jakarta", cx: 0.66, cy: 0.78, pop: 240, time: 100, goal: 0.8, reward: 1000 },
    ],
  },
  {
    id: "oceanie",
    name: "Océanie",
    x: 0.852,
    y: 0.565,
    countries: [
      { id: "australie", name: "Australie", city: "Sydney", cx: 0.36, cy: 0.46, pop: 256, time: 100, goal: 0.8, reward: 1100 },
      { id: "nouvelle-zelande", name: "Nouvelle-Zélande", city: "Auckland", cx: 0.7, cy: 0.74, pop: 270, time: 105, goal: 0.82, reward: 1200 },
    ],
  },
];

export const TOTAL_COUNTRIES = CONTINENTS.reduce((n, c) => n + c.countries.length, 0);

// Contours très simplifiés des continents pour la carte du monde (0..1).
const LAND = [
  { name: "Amérique du Nord", points: [[0.055, 0.155], [0.1, 0.12], [0.17, 0.098], [0.238, 0.12], [0.268, 0.168], [0.252, 0.21], [0.232, 0.246], [0.238, 0.3], [0.212, 0.33], [0.196, 0.386], [0.17, 0.368], [0.15, 0.312], [0.12, 0.3], [0.088, 0.262], [0.06, 0.22]] },
  { name: "Amérique du Sud", points: [[0.238, 0.442], [0.286, 0.428], [0.322, 0.47], [0.33, 0.52], [0.306, 0.59], [0.278, 0.66], [0.252, 0.7], [0.234, 0.64], [0.226, 0.56], [0.23, 0.49]] },
  { name: "Europe", points: [[0.436, 0.15], [0.48, 0.126], [0.52, 0.132], [0.548, 0.16], [0.54, 0.196], [0.508, 0.226], [0.47, 0.234], [0.442, 0.208], [0.428, 0.18]] },
  { name: "Afrique", points: [[0.446, 0.256], [0.51, 0.244], [0.56, 0.262], [0.578, 0.32], [0.566, 0.39], [0.54, 0.46], [0.506, 0.54], [0.478, 0.56], [0.456, 0.5], [0.442, 0.42], [0.434, 0.34], [0.43, 0.292]] },
  { name: "Asie", points: [[0.556, 0.12], [0.64, 0.086], [0.72, 0.084], [0.8, 0.104], [0.86, 0.136], [0.882, 0.19], [0.878, 0.244], [0.842, 0.3], [0.8, 0.33], [0.744, 0.344], [0.7, 0.33], [0.664, 0.36], [0.634, 0.33], [0.606, 0.276], [0.572, 0.236], [0.556, 0.18]] },
  { name: "Océanie", points: [[0.786, 0.512], [0.842, 0.492], [0.888, 0.52], [0.896, 0.572], [0.862, 0.618], [0.806, 0.606], [0.784, 0.56]] },
];

const sx = (v) => v * WORLD.w;
const sy = (v) => v * WORLD.h;

const worldBg = (() => {
  let cache = null;
  return () => {
    if (cache) return cache;
    const cv = document.createElement("canvas");
    cv.width = WORLD.w;
    cv.height = WORLD.h;
    const c = cv.getContext("2d");

    const ocean = c.createLinearGradient(0, 0, 0, WORLD.h);
    ocean.addColorStop(0, "#0d1d26");
    ocean.addColorStop(1, "#08121a");
    c.fillStyle = ocean;
    c.fillRect(0, 0, WORLD.w, WORLD.h);

    c.strokeStyle = "rgba(120, 200, 220, 0.05)";
    c.lineWidth = 1;
    for (let x = 0; x < WORLD.w; x += 80) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, WORLD.h);
      c.stroke();
    }
    for (let y = 0; y < WORLD.h; y += 80) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(WORLD.w, y);
      c.stroke();
    }

    for (const cont of LAND) {
      c.beginPath();
      cont.points.forEach(([px, py], i) => {
        const x = sx(px);
        const y = sy(py);
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      });
      c.closePath();
      c.fillStyle = "#22303a";
      c.fill();
      c.strokeStyle = "rgba(126, 217, 87, 0.2)";
      c.lineWidth = 2;
      c.stroke();
    }

    cache = cv;
    return cache;
  };
})();

// ---------- État de progression ----------

export function allCountries() {
  return CONTINENTS.flatMap((c) => c.countries);
}

export function continentCleared(continent, cleared) {
  return continent.countries.every((c) => cleared.includes(c.id));
}

export function isContinentOpen(continent, cleared) {
  const index = CONTINENTS.indexOf(continent);
  if (index <= 0) return true;
  return continentCleared(CONTINENTS[index - 1], cleared);
}

export function isCountryOpen(continent, country, cleared) {
  if (!isContinentOpen(continent, cleared)) return false;
  const index = continent.countries.indexOf(country);
  if (index === 0) return true;
  return cleared.includes(continent.countries[index - 1].id);
}

export function nextCountry(cleared) {
  for (const continent of CONTINENTS) {
    for (const country of continent.countries) {
      if (!cleared.includes(country.id)) return { continent, country };
    }
  }
  return null;
}

// ---------- Dessin ----------

function pulse(t) {
  return 0.5 + 0.5 * Math.sin(t * 3);
}

function node(ctx, x, y, r, state, t) {
  if (state === "open") {
    const glow = 0.3 + pulse(t) * 0.5;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, r * 3.4);
    grad.addColorStop(0, `rgba(126, 217, 87, ${0.3 * glow})`);
    grad.addColorStop(1, "rgba(126, 217, 87, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = state === "done" ? "rgba(38, 74, 38, 0.96)" : state === "open" ? "rgba(26, 46, 30, 0.96)" : "rgba(20, 26, 30, 0.92)";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = state === "done" ? "#8fe86b" : state === "open" ? "#e8a52e" : "rgba(150, 170, 180, 0.35)";
  ctx.stroke();
}

function label(ctx, text, x, y, size, color) {
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `bold ${size}px 'Trebuchet MS', sans-serif`;
  ctx.fillStyle = "rgba(6, 12, 8, 0.75)";
  ctx.fillText(text, x + 1, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawWorld(ctx, cleared, hoverId, t) {
  ctx.clearRect(0, 0, WORLD.w, WORLD.h);
  ctx.drawImage(worldBg(), 0, 0);

  for (const continent of CONTINENTS) {
    const x = sx(continent.x);
    const y = sy(continent.y);
    const done = continentCleared(continent, cleared);
    const open = isContinentOpen(continent, cleared);
    const count = continent.countries.filter((c) => cleared.includes(c.id)).length;
    const state = done ? "done" : open ? "open" : "locked";

    node(ctx, x, y, hoverId === continent.id ? 22 : 19, state, t);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 13px 'Trebuchet MS', sans-serif";
    ctx.fillStyle = done ? "#c8ffb0" : open ? "#f2f7e8" : "rgba(190, 205, 212, 0.5)";
    ctx.fillText(`${count}/${continent.countries.length}`, x, y + 1);

    label(ctx, continent.name.toUpperCase(), x, y - 30, 14, done ? "#c8ffb0" : open ? "#f2f7e8" : "rgba(190, 205, 212, 0.45)");
    label(ctx, done ? "terminé" : open ? "clique" : "verrouillé", x, y + 40, 11, done ? "rgba(160, 240, 150, 0.8)" : open ? "rgba(255, 209, 102, 0.9)" : "rgba(180, 200, 210, 0.35)");
  }
}

export function hitContinent(x, y) {
  let best = null;
  let bestDist = 34 * 34;
  for (const continent of CONTINENTS) {
    const dx = x - sx(continent.x);
    const dy = y - sy(continent.y);
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      best = continent;
    }
  }
  return best;
}

// ---------- Vue d'un continent ----------

// Chaque continent remplit la vue : on étire ses pays sur toute la zone dessinable.
function bounds(continent) {
  const xs = continent.countries.map((c) => c.cx);
  const ys = continent.countries.map((c) => c.cy);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  };
}

function countryPoint(continent, country) {
  const b = bounds(continent);
  const spanX = Math.max(0.001, b.maxX - b.minX);
  const spanY = Math.max(0.001, b.maxY - b.minY);
  const nx = (country.cx - b.minX) / spanX;
  const ny = (country.cy - b.minY) / spanY;
  return {
    x: sx(0.18 + nx * 0.64),
    y: sy(0.3 + ny * 0.44),
  };
}

export function hitCountry(continent, x, y) {
  let best = null;
  let bestDist = 32 * 32;
  for (const country of continent.countries) {
    const p = countryPoint(continent, country);
    const dx = x - p.x;
    const dy = y - p.y;
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      best = country;
    }
  }
  return best;
}

function convexHull(points) {
  const pts = points.slice().sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

function shapes(continent) {
  const pts = continent.countries.map((c) => countryPoint(continent, c));
  let hull;
  if (pts.length >= 3) {
    hull = convexHull(pts);
  } else if (pts.length === 2) {
    const [a, b] = pts;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    hull = [a, b, { x: mx + (-dy / len) * 150, y: my + (dx / len) * 150 }, { x: mx - (-dy / len) * 150, y: my - (dx / len) * 150 }];
  } else {
    hull = pts;
  }

  const cx = hull.reduce((s, p) => s + p.x, 0) / hull.length;
  const cy = hull.reduce((s, p) => s + p.y, 0) / hull.length;

  const expanded = hull.map((p) => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const d = Math.hypot(dx, dy) || 1;
    const push = 120;
    return { x: p.x + (dx / d) * push, y: p.y + (dy / d) * push };
  });

  return { expanded, cx, cy, pts };
}

export function drawContinent(ctx, continent, cleared, hoverId, t) {
  ctx.clearRect(0, 0, WORLD.w, WORLD.h);

  const ocean = ctx.createLinearGradient(0, 0, 0, WORLD.h);
  ocean.addColorStop(0, "#0e2029");
  ocean.addColorStop(1, "#08131b");
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);

  ctx.strokeStyle = "rgba(120, 200, 220, 0.05)";
  ctx.lineWidth = 1;
  for (let x = 0; x < WORLD.w; x += 70) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, WORLD.h);
    ctx.stroke();
  }
  for (let y = 0; y < WORLD.h; y += 70) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD.w, y);
    ctx.stroke();
  }

  const { expanded, cx, cy, pts } = shapes(continent);

  // Masse terrestre lissée
  const n = expanded.length;
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const start = mid(expanded[n - 1], expanded[0]);
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  for (let i = 0; i < n; i++) {
    const cur = expanded[i];
    const next = expanded[(i + 1) % n];
    const m = mid(cur, next);
    ctx.quadraticCurveTo(cur.x, cur.y, m.x, m.y);
  }
  ctx.closePath();

  const land = ctx.createLinearGradient(0, sy(0.2), 0, sy(0.9));
  land.addColorStop(0, "#24343c");
  land.addColorStop(1, "#1a2830");
  ctx.fillStyle = land;
  ctx.fill();
  ctx.strokeStyle = "rgba(126, 217, 87, 0.28)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Relief
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
  for (let i = 0; i < 34; i++) {
    const a = (i * 2.399) % (Math.PI * 2);
    const d = 40 + ((i * 53) % 260);
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, 20 + (i % 4) * 12, 12 + (i % 3) * 9, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Liens entre pays
  ctx.setLineDash([7, 9]);
  ctx.strokeStyle = "rgba(126, 217, 87, 0.25)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  pts.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);

  // Pays
  for (const country of continent.countries) {
    const p = countryPoint(continent, country);
    const done = cleared.includes(country.id);
    const open = isCountryOpen(continent, country, cleared);
    const state = done ? "done" : open ? "open" : "locked";
    const hover = hoverId === country.id;

    node(ctx, p.x, p.y, hover ? 20 : 17, state, t);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 12px 'Trebuchet MS', sans-serif";
    ctx.fillStyle = done ? "#c8ffb0" : open ? "#f2f7e8" : "rgba(190, 205, 212, 0.5)";
    ctx.fillText(done ? "✓" : open ? "!" : "×", p.x, p.y + 1);

    label(ctx, country.name, p.x, p.y - 26, 14, done ? "#c8ffb0" : open ? "#f2f7e8" : "rgba(190, 205, 212, 0.45)");
    label(ctx, `${country.pop} hab.`, p.x, p.y + 36, 11, done ? "rgba(160, 240, 150, 0.75)" : open ? "rgba(255, 209, 102, 0.9)" : "rgba(180, 200, 210, 0.35)");
  }
}
