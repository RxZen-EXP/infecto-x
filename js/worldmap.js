// Carte du monde : les zones à infecter, leur progression et leur dessin.

import { WORLD } from "./config.js";

// Zones dans l'ordre de progression : la suivante s'ouvre quand la précédente est infectée.
export const REGIONS = [
  { id: "tanger", name: "Tanger", country: "Maroc", x: 0.452, y: 0.288, pop: 34, time: 100, goal: 0.7, spawns: 4, reward: 120, tutorial: true },
  { id: "lecaire", name: "Le Caire", country: "Égypte", x: 0.536, y: 0.318, pop: 46, time: 100, goal: 0.75, spawns: 5, reward: 160 },
  { id: "paris", name: "Paris", country: "France", x: 0.470, y: 0.196, pop: 58, time: 105, goal: 0.75, spawns: 6, reward: 200 },
  { id: "lagos", name: "Lagos", country: "Nigéria", x: 0.486, y: 0.398, pop: 70, time: 110, goal: 0.8, spawns: 7, reward: 250 },
  { id: "sao", name: "São Paulo", country: "Brésil", x: 0.286, y: 0.546, pop: 84, time: 110, goal: 0.8, spawns: 8, reward: 300 },
  { id: "moscou", name: "Moscou", country: "Russie", x: 0.562, y: 0.168, pop: 96, time: 115, goal: 0.82, spawns: 9, reward: 350 },
  { id: "mumbai", name: "Mumbai", country: "Inde", x: 0.656, y: 0.352, pop: 110, time: 115, goal: 0.82, spawns: 10, reward: 400 },
  { id: "pekin", name: "Pékin", country: "Chine", x: 0.756, y: 0.256, pop: 124, time: 120, goal: 0.85, spawns: 11, reward: 460 },
  { id: "tokyo", name: "Tokyo", country: "Japon", x: 0.856, y: 0.278, pop: 138, time: 120, goal: 0.85, spawns: 12, reward: 520 },
  { id: "sydney", name: "Sydney", country: "Australie", x: 0.846, y: 0.586, pop: 152, time: 125, goal: 0.86, spawns: 13, reward: 580 },
  { id: "ny", name: "New York", country: "États-Unis", x: 0.190, y: 0.246, pop: 170, time: 130, goal: 0.88, spawns: 14, reward: 650 },
];

// Contours très simplifiés des continents (coordonnées 0..1).
const CONTINENTS = [
  {
    name: "Amérique du Nord",
    points: [
      [0.055, 0.155], [0.100, 0.120], [0.170, 0.098], [0.238, 0.120], [0.268, 0.168],
      [0.252, 0.210], [0.232, 0.246], [0.238, 0.300], [0.212, 0.330], [0.196, 0.386],
      [0.170, 0.368], [0.150, 0.312], [0.120, 0.300], [0.088, 0.262], [0.060, 0.220],
    ],
  },
  {
    name: "Amérique du Sud",
    points: [
      [0.238, 0.442], [0.286, 0.428], [0.322, 0.470], [0.330, 0.520], [0.306, 0.590],
      [0.278, 0.660], [0.252, 0.700], [0.234, 0.640], [0.226, 0.560], [0.230, 0.490],
    ],
  },
  {
    name: "Europe",
    points: [
      [0.436, 0.150], [0.480, 0.126], [0.520, 0.132], [0.548, 0.160], [0.540, 0.196],
      [0.508, 0.226], [0.470, 0.234], [0.442, 0.208], [0.428, 0.180],
    ],
  },
  {
    name: "Afrique",
    points: [
      [0.446, 0.256], [0.510, 0.244], [0.560, 0.262], [0.578, 0.320], [0.566, 0.390],
      [0.540, 0.460], [0.506, 0.540], [0.478, 0.560], [0.456, 0.500], [0.442, 0.420],
      [0.434, 0.340], [0.430, 0.292],
    ],
  },
  {
    name: "Asie",
    points: [
      [0.556, 0.120], [0.640, 0.086], [0.720, 0.084], [0.800, 0.104], [0.860, 0.136],
      [0.882, 0.190], [0.878, 0.244], [0.842, 0.300], [0.800, 0.330], [0.744, 0.344],
      [0.700, 0.330], [0.664, 0.360], [0.634, 0.330], [0.606, 0.276], [0.572, 0.236],
      [0.556, 0.180],
    ],
  },
  {
    name: "Océanie",
    points: [
      [0.786, 0.512], [0.842, 0.492], [0.888, 0.520], [0.896, 0.572], [0.862, 0.618],
      [0.806, 0.606], [0.784, 0.560],
    ],
  },
];

const sx = (v) => v * WORLD.w;
const sy = (v) => v * WORLD.h;

function buildBackground() {
  const cv = document.createElement("canvas");
  cv.width = WORLD.w;
  cv.height = WORLD.h;
  const c = cv.getContext("2d");

  // Océan
  const ocean = c.createLinearGradient(0, 0, 0, WORLD.h);
  ocean.addColorStop(0, "#0d1d26");
  ocean.addColorStop(1, "#08121a");
  c.fillStyle = ocean;
  c.fillRect(0, 0, WORLD.w, WORLD.h);

  // Grille discrète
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

  // Continents
  for (const cont of CONTINENTS) {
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
    c.strokeStyle = "rgba(126, 217, 87, 0.22)";
    c.lineWidth = 2;
    c.stroke();

    // Relief : quelques taches
    c.save();
    c.clip();
    c.fillStyle = "rgba(255, 255, 255, 0.026)";
    for (let i = 0; i < 26; i++) {
      const p = cont.points[Math.floor(Math.random() * cont.points.length)];
      c.beginPath();
      c.ellipse(sx(p[0]) + Math.random() * 90 - 45, sy(p[1]) + Math.random() * 60 - 30, 14 + Math.random() * 26, 9 + Math.random() * 18, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  // Routes entre les zones
  c.setLineDash([6, 8]);
  c.strokeStyle = "rgba(126, 217, 87, 0.22)";
  c.lineWidth = 2;
  c.beginPath();
  REGIONS.forEach((region, i) => {
    const x = sx(region.x);
    const y = sy(region.y);
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  });
  c.stroke();
  c.setLineDash([]);

  return cv;
}

let background = null;

function pulse(t) {
  return 0.5 + 0.5 * Math.sin(t * 3);
}

// Dessine la carte. `cleared` = liste des identifiants déjà infectés.
export function drawWorld(ctx, cleared, hoverId, t) {
  if (!background) background = buildBackground();
  ctx.clearRect(0, 0, WORLD.w, WORLD.h);
  ctx.drawImage(background, 0, 0);

  // Zone ouverte : la première non terminée.
  let nextId = null;
  for (const region of REGIONS) {
    if (!cleared.includes(region.id)) {
      nextId = region.id;
      break;
    }
  }

  for (const region of REGIONS) {
    const x = sx(region.x);
    const y = sy(region.y);
    const done = cleared.includes(region.id);
    const open = region.id === nextId;
    const hover = region.id === hoverId;

    if (open) {
      const glow = 0.35 + pulse(t) * 0.45;
      const grad = ctx.createRadialGradient(x, y, 4, x, y, 46);
      grad.addColorStop(0, `rgba(126, 217, 87, ${0.35 * glow})`);
      grad.addColorStop(1, "rgba(126, 217, 87, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, 46, 0, Math.PI * 2);
      ctx.fill();
    }

    // Anneau
    ctx.beginPath();
    ctx.arc(x, y, hover ? 15 : 12, 0, Math.PI * 2);
    ctx.fillStyle = done ? "rgba(38, 74, 38, 0.95)" : open ? "rgba(24, 44, 30, 0.95)" : "rgba(20, 26, 30, 0.9)";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = done ? "#8fe86b" : open ? "#e8a52e" : "rgba(150, 170, 180, 0.35)";
    ctx.stroke();

    // Pictogramme
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (done) {
      ctx.fillStyle = "#c8ffb0";
      ctx.font = "bold 13px 'Trebuchet MS', sans-serif";
      ctx.fillText("✓", x, y + 1);
    } else if (open) {
      ctx.fillStyle = "#ffd166";
      ctx.font = "bold 12px 'Trebuchet MS', sans-serif";
      ctx.fillText("!", x, y + 1);
    } else {
      ctx.fillStyle = "rgba(180, 200, 210, 0.5)";
      ctx.font = "bold 11px 'Trebuchet MS', sans-serif";
      ctx.fillText("×", x, y + 1);
    }

    // Étiquette
    ctx.textBaseline = "alphabetic";
    ctx.font = done || open ? "bold 15px 'Trebuchet MS', sans-serif" : "13px 'Trebuchet MS', sans-serif";
    ctx.fillStyle = done ? "#c8ffb0" : open ? "#f2f7e8" : "rgba(190, 205, 212, 0.45)";
    ctx.fillText(region.name, x, y - 22);
    ctx.font = "11px 'Trebuchet MS', sans-serif";
    ctx.fillStyle = done || open ? "rgba(200, 220, 210, 0.7)" : "rgba(180, 200, 210, 0.3)";
    ctx.fillText(region.country, x, y + 28);
  }
}

// Trouve la zone sous le doigt (coordonnées du canvas 1280x720).
export function regionAt(x, y) {
  let best = null;
  let bestDist = 30 * 30;
  for (const region of REGIONS) {
    const dx = x - sx(region.x);
    const dy = y - sy(region.y);
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      best = region;
    }
  }
  return best;
}

export function nextOpenRegion(cleared) {
  return REGIONS.find((r) => !cleared.includes(r.id)) || null;
}

export function isOpen(region, cleared) {
  const next = nextOpenRegion(cleared);
  return !!next && next.id === region.id;
}
