// La partie : population, énergie, argent, combo et conditions de victoire.

import { CONFIG, WORLD, ZOMBIE_TYPES } from "./config.js";
import { Human, Zombie } from "./entities.js";
import { buildMap, drawBackground } from "./world.js";
import { Save } from "./save.js";
import { clamp, rand, shuffle } from "./utils.js";

export class Game {
  constructor() {
    this.map = buildMap();
    this.state = "menu"; // menu | playing | paused | won | lost
    this.animTime = 0;
    this.hover = null;
    this.onEnd = null;
    this.selectedId = ZOMBIE_TYPES[0].id;
    this.reset();
  }

  get selectedType() {
    return ZOMBIE_TYPES.find((t) => t.id === this.selectedId) || ZOMBIE_TYPES[0];
  }

  select(id) {
    if (ZOMBIE_TYPES.some((t) => t.id === id)) this.selectedId = id;
  }

  // ---------- Améliorations du labo ----------

  get maxEnergy() {
    return CONFIG.virus.max + Save.level("pool") * 10;
  }

  get regen() {
    return CONFIG.virus.regen + Save.level("regen") * 1.2;
  }

  costOf(type) {
    return Math.round(type.cost * (1 - 0.06 * Save.level("dna")));
  }

  biteTimeOf(type) {
    return type.biteTime * (1 - 0.06 * Save.level("jaw"));
  }

  reset() {
    this.humans = [];
    this.zombies = [];
    this.pendingZombies = [];
    this.particles = [];
    this.popups = [];
    this.timeLeft = CONFIG.level.timeLimit;
    this.elapsed = 0;
    this.infections = 0;
    this.score = 0;
    this.timeBonus = 0;
    this.runCoins = 0;
    this.energy = CONFIG.virus.start + Save.level("pool") * 4;
    this.combo = 0;
    this.comboTimer = 0;

    this.decals = document.createElement("canvas");
    this.decals.width = WORLD.w;
    this.decals.height = WORLD.h;

    this.spawnPopulation(CONFIG.level.population);
    this.totalHumans = this.humans.length;
  }

  start() {
    this.reset();
    this.state = "playing";
  }

  // ---------- Population ----------

  spawnPopulation(count) {
    const cols = 12;
    const rows = 7;
    const cells = [];
    for (let gy = 0; gy < rows; gy++) {
      for (let gx = 0; gx < cols; gx++) cells.push({ gx, gy });
    }
    shuffle(cells);

    const cw = WORLD.w / cols;
    const ch = WORLD.h / rows;

    for (const cell of cells) {
      if (this.humans.length >= count) break;
      const x = clamp(cell.gx * cw + rand(12, cw - 12), 24, WORLD.w - 24);
      const y = clamp(cell.gy * ch + rand(12, ch - 12), 24, WORLD.h - 24);
      if (!this.canStand(x, y, CONFIG.human.r + 6)) continue;
      this.humans.push(new Human(x, y));
    }

    // Complète au hasard si des cellules étaient occupées par des bâtiments.
    let guard = 0;
    while (this.humans.length < count && guard < 3000) {
      guard++;
      const x = rand(30, WORLD.w - 30);
      const y = rand(30, WORLD.h - 30);
      if (!this.canStand(x, y, CONFIG.human.r + 6)) continue;
      this.humans.push(new Human(x, y));
    }
  }

  // ---------- Collisions ----------

  canStand(x, y, r) {
    if (x < r || y < r || x > WORLD.w - r || y > WORLD.h - r) return false;
    for (const b of this.map.buildings) {
      if (x > b.x - r && x < b.x + b.w + r && y > b.y - r && y < b.y + b.h + r) {
        return false;
      }
    }
    return true;
  }

  // Déplace sur chaque axe séparément : glisse le long des murs.
  moveEntity(e, dx, dy) {
    let moved = false;
    if (dx && this.canStand(e.x + dx, e.y, e.r)) {
      e.x += dx;
      moved = true;
    }
    if (dy && this.canStand(e.x, e.y + dy, e.r)) {
      e.y += dy;
      moved = true;
    }
    return moved;
  }

  // ---------- Actions du joueur ----------

  trySpawnZombie(x, y) {
    if (this.state !== "playing") return false;
    const type = this.selectedType;
    const cost = this.costOf(type);
    if (this.energy < cost) return false;
    if (!this.canStand(x, y, type.r + 4)) return false;

    this.energy -= cost;
    this.zombies.push(new Zombie(x, y, type));
    this.burst(x, y - 10, "#9bea7d", 14, 130);
    this.popups.push({ x, y: y - 34, text: type.name.toUpperCase(), color: "#a6f283", life: 0.9, max: 0.9 });
    return true;
  }

  infect(human, zombie) {
    if (human.dead) return;
    human.dead = true;
    this.infections++;
    this.pendingZombies.push(new Zombie(human.x, human.y, zombie.type));

    // Combo : des infections rapprochées rapportent plus.
    this.combo = this.comboTimer > 0 ? this.combo + 1 : 1;
    this.comboTimer = CONFIG.combo.window;
    const mult = Math.min(CONFIG.combo.max, 1 + CONFIG.combo.step * (this.combo - 1));

    const gain = Math.max(1, Math.round(zombie.type.coins * mult));
    this.runCoins += gain;
    Save.addCoins(gain);
    this.score += Math.round(10 * mult);

    this.bloodSplat(human.x, human.y);
    this.burst(human.x, human.y - 12, "#b3202c", 12, 110);
    this.popups.push({ x: human.x, y: human.y - 34, text: "+$" + gain, color: "#ffd166", life: 0.9, max: 0.9 });
  }

  // ---------- Mise à jour ----------

  update(dt) {
    this.animTime += dt;
    if (this.state !== "playing") return;

    this.elapsed += dt;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    this.energy = Math.min(this.maxEnergy, this.energy + this.regen * dt);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    for (const h of this.humans) h.update(dt, this);

    for (const z of this.zombies) z.update(dt, this);

    this.humans = this.humans.filter((h) => !h.dead);
    if (this.pendingZombies.length) {
      this.zombies.push(...this.pendingZombies);
      this.pendingZombies.length = 0;
    }

    // Particules
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 210 * dt;
      p.vx *= 0.96;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    // Textes flottants
    for (const p of this.popups) {
      p.life -= dt;
      p.y -= 26 * dt;
    }
    this.popups = this.popups.filter((p) => p.life > 0);

    if (this.humans.length === 0) this.end("won");
    else if (this.timeLeft <= 0) this.end("lost");
  }

  end(result) {
    if (this.state !== "playing") return;
    this.state = result;
    this.combo = 0;
    this.timeBonus = Math.round(this.timeLeft * 5);
    this.score += this.timeBonus;
    if (this.onEnd) this.onEnd(result);
  }

  // ---------- Effets ----------

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const v = rand(speed * 0.3, speed);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 25,
        life: rand(0.35, 0.8),
        max: 0.8,
        color,
        size: rand(1.4, 3.4),
      });
    }
  }

  bloodSplat(x, y) {
    const c = this.decals.getContext("2d");
    c.fillStyle = "rgba(120,16,24,0.32)";
    for (let i = 0; i < 8; i++) {
      const a = rand(0, Math.PI * 2);
      const d = rand(0, 13);
      c.beginPath();
      c.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, rand(3, 8), rand(2, 5), a, 0, Math.PI * 2);
      c.fill();
    }
  }

  // ---------- Dessin ----------

  draw(ctx) {
    const t = this.animTime;
    ctx.clearRect(0, 0, WORLD.w, WORLD.h);
    drawBackground(ctx, this.map);
    ctx.drawImage(this.decals, 0, 0);

    const entities = this.humans.concat(this.zombies).sort((a, b) => a.y - b.y);
    for (const e of entities) e.draw(ctx, t);

    // Particules
    for (const p of this.particles) {
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Textes flottants
    ctx.textAlign = "center";
    ctx.font = "bold 14px 'Trebuchet MS', sans-serif";
    for (const p of this.popups) {
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = "#0b120c";
      ctx.fillText(p.text, p.x + 1, p.y + 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;

    // Curseur : montre où le zombie va apparaître.
    if (this.state === "playing" && this.hover) {
      const { x, y } = this.hover;
      const type = this.selectedType;
      const ok = this.energy >= this.costOf(type) && this.canStand(x, y, type.r + 4);
      ctx.strokeStyle = ok ? "rgba(155,234,125,0.9)" : "rgba(224,82,82,0.9)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(x, y, 16 * type.scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}
