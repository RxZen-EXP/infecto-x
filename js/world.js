// Génération et dessin de la carte (routes, bâtiments, arbres).

import { WORLD } from "./config.js";
import { makeRng, roundRect } from "./utils.js";

const BUILDING_COLORS = ["#494054", "#3f4a54", "#54423f", "#44503f", "#4a4452", "#3d4a49"];

export function buildMap() {
  const rng = makeRng(90210);
  const w = WORLD.w;
  const h = WORLD.h;

  const roads = [
    { x: 0, y: 296, w, h: 120, dir: "h" },
    { x: 596, y: 0, w: 104, h, dir: "v" },
  ];

  const blocks = [
    { x: 40, y: 36, w: 520, h: 224 },
    { x: 736, y: 36, w: 504, h: 224 },
    { x: 40, y: 452, w: 520, h: 232 },
    { x: 736, y: 452, w: 504, h: 232 },
  ];

  const buildings = [];
  for (const b of blocks) {
    const cols = rng() > 0.35 ? 2 : 3;
    const gap = 22;
    const cw = (b.w - gap * (cols - 1)) / cols;
    for (let i = 0; i < cols; i++) {
      const padY = 6 + rng() * 24;
      buildings.push({
        x: b.x + i * (cw + gap),
        y: b.y + padY,
        w: cw - 6 - rng() * 10,
        h: b.h - padY * 2 - rng() * 40,
        color: BUILDING_COLORS[Math.floor(rng() * BUILDING_COLORS.length)],
        windows: rng() > 0.4,
      });
    }
  }

  // Arbres sur l'herbe, loin des routes et des bâtiments.
  const trees = [];
  let tries = 0;
  while (trees.length < 28 && tries < 800) {
    tries++;
    const tx = 30 + rng() * (w - 60);
    const ty = 30 + rng() * (h - 60);
    if (insideAny(tx, ty, roads, 30)) continue;
    if (insideAny(tx, ty, buildings, 18)) continue;
    trees.push({ x: tx, y: ty, r: 10 + rng() * 8 });
  }

  const map = { w, h, roads, buildings, trees };
  map.background = paintBackground(map, rng);
  return map;
}

function insideAny(x, y, rects, pad) {
  for (const r of rects) {
    if (x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad) {
      return true;
    }
  }
  return false;
}

function paintBackground(map, rng) {
  const { w, h, roads, buildings, trees } = map;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const c = cv.getContext("2d");

  // Herbe
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#33513a");
  g.addColorStop(1, "#28412f");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);

  for (let i = 0; i < 520; i++) {
    c.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.022)" : "rgba(0,0,0,0.05)";
    const gx = rng() * w;
    const gy = rng() * h;
    const r = 2 + rng() * 7;
    c.beginPath();
    c.ellipse(gx, gy, r * 1.7, r, 0, 0, Math.PI * 2);
    c.fill();
  }

  // Trottoirs
  for (const r of roads) {
    c.fillStyle = "#8d949b";
    c.fillRect(r.x - 14, r.y - 14, r.w + 28, r.h + 28);
  }
  // Chaussées
  for (const r of roads) {
    c.fillStyle = "#33383f";
    c.fillRect(r.x, r.y, r.w, r.h);
  }

  // Lignes pointillées (sauf sur le croisement)
  const hRoad = roads[0];
  const vRoad = roads[1];
  c.strokeStyle = "rgba(240,214,120,0.5)";
  c.lineWidth = 4;
  c.setLineDash([26, 22]);
  c.beginPath();
  c.moveTo(0, hRoad.y + hRoad.h / 2);
  c.lineTo(vRoad.x, hRoad.y + hRoad.h / 2);
  c.moveTo(vRoad.x + vRoad.w, hRoad.y + hRoad.h / 2);
  c.lineTo(w, hRoad.y + hRoad.h / 2);
  c.moveTo(vRoad.x + vRoad.w / 2, 0);
  c.lineTo(vRoad.x + vRoad.w / 2, hRoad.y);
  c.moveTo(vRoad.x + vRoad.w / 2, hRoad.y + hRoad.h);
  c.lineTo(vRoad.x + vRoad.w / 2, h);
  c.stroke();
  c.setLineDash([]);

  // Passages piétons
  paintCrosswalk(c, 520, hRoad.y, 56, hRoad.h);
  paintCrosswalk(c, vRoad.x + vRoad.w + 20, hRoad.y, 56, hRoad.h);

  // Bâtiments
  for (const b of buildings) {
    c.fillStyle = "rgba(0,0,0,0.32)";
    c.fillRect(b.x + 10, b.y + 12, b.w, b.h);

    c.fillStyle = b.color;
    roundRect(c, b.x, b.y, b.w, b.h, 6);
    c.fill();

    c.fillStyle = "rgba(255,255,255,0.06)";
    roundRect(c, b.x + 8, b.y + 8, b.w - 16, b.h - 16, 4);
    c.fill();

    c.strokeStyle = "rgba(0,0,0,0.45)";
    c.lineWidth = 3;
    roundRect(c, b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3, 6);
    c.stroke();

    if (b.windows) {
      c.fillStyle = "rgba(255,226,150,0.13)";
      for (let x = b.x + 14; x < b.x + b.w - 20; x += 26) {
        for (let y = b.y + 16; y < b.y + b.h - 20; y += 22) {
          c.fillRect(x, y, 9, 6);
        }
      }
    }
  }

  // Arbres
  for (const t of trees) {
    c.fillStyle = "rgba(0,0,0,0.32)";
    c.beginPath();
    c.ellipse(t.x + 5, t.y + 7, t.r, t.r * 0.8, 0, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = "#3c6b45";
    c.beginPath();
    c.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = "#4a8459";
    c.beginPath();
    c.arc(t.x - t.r * 0.25, t.y - t.r * 0.3, t.r * 0.6, 0, Math.PI * 2);
    c.fill();
  }

  return cv;
}

// Barres parallèles au sens de marche des piétons.
function paintCrosswalk(c, x, y, w, h) {
  if (!w) return;
  c.fillStyle = "rgba(228,232,235,0.7)";
  const bars = 5;
  const step = w / bars;
  for (let i = 0; i < bars; i++) {
    c.fillRect(x + i * step, y + 4, step * 0.5, h - 8);
  }
}

export function drawBackground(ctx, map) {
  ctx.drawImage(map.background, 0, 0);
}
