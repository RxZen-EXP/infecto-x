// Génération et dessin de la carte (routes, bâtiments, arbres, décor).

import { WORLD } from "./config.js";
import { makeRng, roundRect } from "./utils.js";

const BUILDING_COLORS = ["#4a4155", "#3f4a57", "#55423e", "#44503f", "#4a4455", "#3d4a4c"];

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
        windows: rng() > 0.3,
        ac: rng() > 0.5,
        door: rng() > 0.4,
      });
    }
  }

  // Arbres sur l'herbe, loin des routes et des bâtiments.
  const trees = [];
  let tries = 0;
  while (trees.length < 30 && tries < 900) {
    tries++;
    const tx = 30 + rng() * (w - 60);
    const ty = 30 + rng() * (h - 60);
    if (insideAny(tx, ty, roads, 34)) continue;
    if (insideAny(tx, ty, buildings, 20)) continue;
    trees.push({ x: tx, y: ty, r: 11 + rng() * 8, dark: rng() > 0.5 });
  }

  // Lampadaires et bouches d'égout le long des routes.
  const props = [];
  for (let x = 90; x < w; x += 190) {
    props.push({ kind: "lamp", x, y: 296 - 20 });
    props.push({ kind: "lamp", x: x + 95, y: 296 + 120 + 22 });
  }
  for (let y = 70; y < h; y += 170) {
    props.push({ kind: "lamp", x: 596 - 22, y });
    props.push({ kind: "lamp", x: 596 + 104 + 22, y: y + 80 });
  }
  for (let i = 0; i < 14; i++) {
    const horizontal = rng() > 0.5;
    if (horizontal) props.push({ kind: "drain", x: rng() * w, y: rng() > 0.5 ? 306 : 400 });
    else props.push({ kind: "drain", x: rng() > 0.5 ? 610 : 686, y: rng() * h });
  }

  const map = { w, h, roads, buildings, trees, props };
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
  const { w, h, roads, buildings, trees, props } = map;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const c = cv.getContext("2d");

  // Herbe
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#2f4a35");
  g.addColorStop(1, "#22392a");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);

  for (let i = 0; i < 620; i++) {
    c.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.024)" : "rgba(0,0,0,0.055)";
    const gx = rng() * w;
    const gy = rng() * h;
    const r = 2 + rng() * 8;
    c.beginPath();
    c.ellipse(gx, gy, r * 1.8, r, 0, 0, Math.PI * 2);
    c.fill();
  }

  // Petites touffes d'herbe
  c.strokeStyle = "rgba(20, 40, 24, 0.5)";
  c.lineWidth = 1.4;
  for (let i = 0; i < 220; i++) {
    const gx = rng() * w;
    const gy = rng() * h;
    c.beginPath();
    c.moveTo(gx, gy);
    c.lineTo(gx + rng() * 4 - 2, gy - 3 - rng() * 3);
    c.stroke();
  }

  // Trottoirs
  for (const r of roads) {
    c.fillStyle = "#7c848c";
    c.fillRect(r.x - 16, r.y - 16, r.w + 32, r.h + 32);
    c.strokeStyle = "rgba(30, 36, 42, 0.55)";
    c.lineWidth = 2;
    c.strokeRect(r.x - 16, r.y - 16, r.w + 32, r.h + 32);
  }
  // Bordures de trottoir (petits pavés)
  c.strokeStyle = "rgba(40, 48, 54, 0.25)";
  c.lineWidth = 1;
  for (const r of roads) {
    for (let x = r.x - 16; x < r.x + r.w + 16; x += 24) {
      c.beginPath();
      c.moveTo(x, r.y - 16);
      c.lineTo(x, r.y);
      c.moveTo(x, r.y + r.h);
      c.lineTo(x, r.y + r.h + 16);
      c.stroke();
    }
  }

  // Chaussées
  for (const r of roads) {
    c.fillStyle = "#2b3038";
    c.fillRect(r.x, r.y, r.w, r.h);
  }

  // Lignes pointillées (sauf sur le croisement)
  const hRoad = roads[0];
  const vRoad = roads[1];
  c.strokeStyle = "rgba(240, 206, 110, 0.55)";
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
  paintCrosswalk(c, 512, hRoad.y, 56, hRoad.h);
  paintCrosswalk(c, vRoad.x + vRoad.w + 22, hRoad.y, 56, hRoad.h);

  // Bâtiments
  for (const b of buildings) {
    c.fillStyle = "rgba(0,0,0,0.36)";
    roundRect(c, b.x + 11, b.y + 13, b.w, b.h, 7);
    c.fill();

    c.fillStyle = b.color;
    roundRect(c, b.x, b.y, b.w, b.h, 7);
    c.fill();

    // Toit : bord clair
    c.strokeStyle = "rgba(255,255,255,0.12)";
    c.lineWidth = 3;
    roundRect(c, b.x + 5, b.y + 5, b.w - 10, b.h - 10, 5);
    c.stroke();

    c.strokeStyle = "rgba(0,0,0,0.55)";
    c.lineWidth = 3;
    roundRect(c, b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3, 7);
    c.stroke();

    if (b.windows) {
      for (let x = b.x + 16; x < b.x + b.w - 24; x += 30) {
        for (let y = b.y + 18; y < b.y + b.h - 26; y += 26) {
          const lit = rng() > 0.55;
          c.fillStyle = lit ? "rgba(255, 214, 130, 0.35)" : "rgba(40, 52, 60, 0.55)";
          c.fillRect(x, y, 11, 7);
          c.strokeStyle = "rgba(0,0,0,0.35)";
          c.lineWidth = 1;
          c.strokeRect(x, y, 11, 7);
        }
      }
    }

    if (b.ac) {
      c.fillStyle = "#333b44";
      roundRect(c, b.x + b.w - 42, b.y + 14, 26, 20, 3);
      c.fill();
      c.strokeStyle = "rgba(0,0,0,0.5)";
      c.lineWidth = 2;
      c.stroke();
    }

    if (b.door) {
      c.fillStyle = "rgba(20, 26, 30, 0.8)";
      c.fillRect(b.x + b.w / 2 - 9, b.y + b.h - 16, 18, 16);
    }
  }

  // Arbres
  for (const t of trees) {
    c.fillStyle = "rgba(0,0,0,0.38)";
    c.beginPath();
    c.ellipse(t.x + 5, t.y + 8, t.r, t.r * 0.8, 0, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = t.dark ? "#2f5a39" : "#3a6a44";
    c.beginPath();
    c.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(16, 30, 20, 0.55)";
    c.lineWidth = 2;
    c.stroke();

    c.fillStyle = t.dark ? "#3d7048" : "#4a8459";
    c.beginPath();
    c.arc(t.x - t.r * 0.26, t.y - t.r * 0.3, t.r * 0.62, 0, Math.PI * 2);
    c.fill();
  }

  // Décor : lampadaires et bouches d'égout
  for (const p of props) {
    if (p.kind === "lamp") {
      c.fillStyle = "rgba(0,0,0,0.32)";
      c.beginPath();
      c.ellipse(p.x + 3, p.y + 4, 8, 4, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#20262c";
      c.fillRect(p.x - 2, p.y - 22, 4, 26);
      c.fillStyle = "#3a424b";
      c.beginPath();
      c.arc(p.x, p.y - 24, 5.5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "rgba(255, 220, 140, 0.55)";
      c.beginPath();
      c.arc(p.x, p.y - 25, 3, 0, Math.PI * 2);
      c.fill();
    } else {
      c.fillStyle = "rgba(14, 18, 22, 0.75)";
      roundRect(c, p.x - 9, p.y - 4, 18, 8, 2);
      c.fill();
      c.strokeStyle = "rgba(120, 130, 140, 0.35)";
      c.lineWidth = 1;
      c.stroke();
    }
  }

  // Vignette sombre pour le contraste
  const vignette = c.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.95);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.42)");
  c.fillStyle = vignette;
  c.fillRect(0, 0, w, h);

  return cv;
}

// Barres parallèles au sens de marche des piétons.
function paintCrosswalk(c, x, y, w, h) {
  if (!w) return;
  c.fillStyle = "rgba(232, 236, 240, 0.72)";
  const bars = 5;
  const step = w / bars;
  for (let i = 0; i < bars; i++) {
    c.fillRect(x + i * step, y + 4, step * 0.5, h - 8);
  }
}

export function drawBackground(ctx, map) {
  ctx.drawImage(map.background, 0, 0);
}
