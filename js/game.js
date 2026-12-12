// Une zone à infecter : population, spawns limités, pouvoir d'infection, victoire.

import { CONFIG, WORLD } from "./config.js";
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
    this.region = null;
    this.loadout = [];
    this.selectedIndex = 0;
    this.infectionArmed = false;
    this.tutorial = false;
    this.reset();
  }

  get selectedType() {
    return this.loadout[this.selectedIndex] || this.loadout[0] || null;
  }

  select(index) {
    if (this.loadout[index]) {
      this.selectedIndex = index;
      this.infectionArmed = false;
    }
  }

  get maxSpawns() {
    const base = this.region ? this.region.spawns : CONFIG.level.spawns;
    return base + Save.level("reserve") * 2;
  }

  get infectRadius() {
    return CONFIG.infection.radius * (1 + Save.level("contagion") * 0.15);
  }

  biteTimeOf(type) {
    return type.biteTime * (1 - 0.07 * Save.level("jaw"));
  }

  speedOf(type) {
    return type.chaseSpeed * (1 + 0.05 * Save.level("fury"));
  }

  reset() {
    this.humans = [];
    this.zombies = [];
    this.pendingZombies = [];
    this.particles = [];
    this.popups = [];

    this.timeLeft = this.region ? this.region.time : CONFIG.level.timeLimit;
    this.goal = this.region ? this.region.goal : CONFIG.level.goal;
    this.elapsed = 0;
    this.infected = 0;
    this.runAdn = 0;
    this.score = 0;
    this.spawnsLeft = this.maxSpawns;
    this.infectsLeft = 1;
    this.infectionArmed = false;
    this.combo = 0;
    this.comboTimer = 0;
    this.selectedIndex = 0;

    this.decals = document.createElement("canvas");
    this.decals.width = WORLD.w;
    this.decals.height = WORLD.h;

    this.spawnPopulation(this.region ? this.region.pop : CONFIG.level.population);
    this.totalHumans = this.humans.length;
    this.goalCount = Math.max(1, Math.ceil(this.totalHumans * this.goal));
  }

  start(region, loadout, tutorial = false) {
    this.region = region;
    if (loadout && loadout.length) this.loadout = loadout;
    this.tutorial = tutorial;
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

    let guard = 0;
    while (this.humans.length < count && guard < 4000) {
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

  canSpawnAt(x, y, type) {
    return this.spawnsLeft > 0 && !!type && this.canStand(x, y, type.r + 4);
  }

  trySpawnZombie(x, y) {
    if (this.state !== "playing") return false;
    const type = this.selectedType;
    if (!this.canSpawnAt(x, y, type)) return false;

    this.spawnsLeft--;
    this.zombies.push(new Zombie(x, y, type));
    this.burst(x, y - 12, "#9bea7d", 14, 130);
    this.popups.push({ x, y: y - 52, text: type.name.toUpperCase(), color: "#a6f283", life: 0.9, max: 0.9 });
    return true;
  }

  toggleInfection() {
    if (this.state !== "playing" || this.infectsLeft <= 0) return false;
    this.infectionArmed = !this.infectionArmed;
    return this.infectionArmed;
  }

  // Pouvoir d'infection : contamine d'un coup tous les humains de la zone.
  useInfection(x, y) {
    if (this.state !== "playing" || this.infectsLeft <= 0) return 0;
    this.infectsLeft--;
    this.infectionArmed = false;

    const type = this.selectedType;
    const r2 = this.infectRadius ** 2;
    let count = 0;
    for (const h of this.humans.slice()) {
      if (h.dead || h.state === "bitten") continue;
      const dx = h.x - x;
      const dy = h.y - y;
      if (dx * dx + dy * dy > r2) continue;
      this.infect(h, type);
      count++;
    }

    this.burst(x, y, "#c8ff9a", 26, 210);
    this.popups.push({
      x,
      y: y - 60,
      text: count ? `INFECTION ×${count}` : "ZONE VIDE",
      color: count ? "#c8ff9a" : "#ff9a9a",
      life: 1.4,
      max: 1.4,
    });
    return count;
  }

  infect(human, type) {
    if (human.dead) return;
    human.dead = true;
    this.infected++;
    this.pendingZombies.push(new Zombie(human.x, human.y, type));

    this.combo = this.comboTimer > 0 ? this.combo + 1 : 1;
    this.comboTimer = CONFIG.combo.window;
    const mult = Math.min(CONFIG.combo.max, 1 + CONFIG.combo.step * (this.combo - 1));

    const gain = Math.max(1, Math.round(type.adn * mult));
    this.runAdn += gain;
    Save.addCoins(gain);
    this.score += Math.round(10 * mult);

    this.bloodSplat(human.x, human.y);
    this.burst(human.x, human.y - 14, "#b3202c", 12, 110);
    this.popups.push({ x: human.x, y: human.y - 52, text: "+" + gain, color: "#ffd166", life: 0.9, max: 0.9 });
  }

  // ---------- Mise à jour ----------

  update(dt) {
    this.animTime += dt;
    if (this.state !== "playing") return;

    this.elapsed += dt;
    this.timeLeft = Math.max(0, this.timeLeft - dt);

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

    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 210 * dt;
      p.vx *= 0.96;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const p of this.popups) {
      p.life -= dt;
      p.y -= 26 * dt;
    }
    this.popups = this.popups.filter((p) => p.life > 0);

    if (this.infected >= this.goalCount) this.end("won");
    else if (this.timeLeft <= 0) this.end("lost");
  }

  end(result) {
    if (this.state !== "playing") return;
    this.state = result;
    this.combo = 0;
    this.infectionArmed = false;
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
        life: rand(0.35, 0.9),
        max: 0.9,
        color,
        size: rand(1.4, 3.6),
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

    for (const p of this.particles) {
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = "center";
    ctx.font = "bold 15px 'Trebuchet MS', sans-serif";
    for (const p of this.popups) {
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = "#0b120c";
      ctx.fillText(p.text, p.x + 1, p.y + 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;

    if (this.state === "playing" && this.hover) {
      const { x, y } = this.hover;

      if (this.infectionArmed) {
        // Aperçu du pouvoir d'infection
        ctx.fillStyle = "rgba(200, 255, 154, 0.12)";
        ctx.beginPath();
        ctx.arc(x, y, this.infectRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(200, 255, 154, 0.9)";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([7, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
        return;
      }

      const type = this.selectedType;
      if (!type) return;
      const ok = this.canSpawnAt(x, y, type);
      ctx.strokeStyle = ok ? "rgba(155,234,125,0.9)" : "rgba(224,82,82,0.9)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(x, y, 14 * type.scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}
