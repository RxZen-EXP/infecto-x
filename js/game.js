// Une zone à infecter : une seule infection, puis les zombies se propagent seuls.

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
    this.country = null;
    this.loadout = [];
    this.infectionArmed = false;
    this.tutorial = false;
    this.reset();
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

  // Les zombies envoyés au point d'infection : l'équipe + les bonus de Horde.
  get hordeTypes() {
    const list = this.loadout.slice();
    for (let i = 0; i < Save.level("horde"); i++) {
      list.push(this.loadout[i % this.loadout.length]);
    }
    return list;
  }

  reset() {
    this.humans = [];
    this.zombies = [];
    this.pendingZombies = [];
    this.particles = [];
    this.popups = [];

    this.timeLeft = this.country ? this.country.time : CONFIG.level.timeLimit;
    this.goal = this.country ? this.country.goal : CONFIG.level.goal;
    this.elapsed = 0;
    this.infected = 0;
    this.runAdn = 0;
    this.killed = 0;
    this.tracers = [];
    this.score = 0;
    this.infectsLeft = 1;
    this.infectionArmed = false;
    this.combo = 0;
    this.comboTimer = 0;

    this.decals = document.createElement("canvas");
    this.decals.width = WORLD.w;
    this.decals.height = WORLD.h;

    this.spawnPopulation(this.country ? this.country.pop : CONFIG.level.population);
    this.assignRoles();
    this.totalHumans = this.humans.length;
    this.goalCount = Math.max(1, Math.ceil(this.totalHumans * this.goal));
  }

  // Plus le pays est peuplé, plus il y a de policiers et de SWAT.
  assignRoles() {
    const P = CONFIG.police;
    const n = this.humans.length;
    const threat = clamp((n - P.threatFrom) / P.threatPop, 0, 1);
    this.copCount = Math.min(n, Math.round(P.minCops + threat * P.copRatio));
    this.swatCount = n >= P.swatFrom ? Math.min(n - this.copCount, Math.round(1 + threat * P.swatRatio)) : 0;

    const pool = shuffle(this.humans.slice());
    for (let i = 0; i < this.copCount; i++) pool[i].setRole("cop");
    for (let i = this.copCount; i < this.copCount + this.swatCount; i++) pool[i].setRole("swat");
  }

  // ---------- Tir ----------

  shoot(shooter, target) {
    const spec = shooter.weapon;
    shooter.ammo -= 1;
    shooter.fireTimer = spec.interval;

    const mx = shooter.x + Math.cos(shooter.dir) * 12;
    const my = shooter.y - 26 + Math.sin(shooter.dir) * 6;
    this.tracers.push({ x1: mx, y1: my, x2: target.x, y2: target.y - 26, life: 0.1, max: 0.1 });

    if (Math.random() > spec.accuracy) return;

    target.hp -= spec.damage;
    target.hitFlash = 0.12;
    this.burst(target.x, target.y - 26, "#8b1f27", 5, 70);

    if (target.hp <= 0) this.killZombie(target);
  }

  // Un zombie abattu par balle ne se transforme pas en allié : il tombe.
  killZombie(z) {
    if (z.dead) return;
    z.dead = true;
    if (z.victim) {
      z.victim.state = "walk";
      z.victim.biteProgress = 0;
      z.victim.panic = 1.2;
      z.victim = null;
    }
    this.killed += 1;
    this.bloodSplat(z.x, z.y);
    this.burst(z.x, z.y - 20, "#6f9a52", 12, 120);
    this.popups.push({ x: z.x, y: z.y - 50, text: "ABATTU", color: "#ff8f8f", life: 0.7, max: 0.7 });
  }

  start(country, loadout, tutorial = false) {
    this.country = country;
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
    while (this.humans.length < count && guard < 5000) {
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

  // ---------- Le pouvoir d'infection ----------

  toggleInfection() {
    if (this.state !== "playing" || this.infectsLeft <= 0) return false;
    this.infectionArmed = !this.infectionArmed;
    return this.infectionArmed;
  }

  findSpot(x, y, r, index) {
    if (this.canStand(x, y, r)) return { x, y };
    const angle = (index * 2.399) % (Math.PI * 2);
    for (let d = 18; d < 120; d += 14) {
      for (const a of [angle, angle + Math.PI / 2, angle - Math.PI / 2, angle + Math.PI]) {
        const px = x + Math.cos(a) * d;
        const py = y + Math.sin(a) * d;
        if (this.canStand(px, py, r)) return { x: px, y: py };
      }
    }
    return { x, y };
  }

  // Contamine d'un coup tous les humains de la zone. Une seule fois par niveau.
  useInfection(x, y) {
    if (this.state !== "playing" || this.infectsLeft <= 0) return -1;
    if (!this.canStand(x, y, 14)) return -1;

    this.infectsLeft = 0;
    this.infectionArmed = false;

    let converted = 0;
    const r2 = this.infectRadius ** 2;
    for (const h of this.humans.slice()) {
      if (h.dead || h.state === "bitten") continue;
      const dx = h.x - x;
      const dy = h.y - y;
      if (dx * dx + dy * dy > r2) continue;
      this.infect(h, this.loadout[converted % this.loadout.length]);
      converted++;
    }

    // La horde débarque sur le point d'infection.
    let index = 0;
    for (const type of this.hordeTypes) {
      const spot = this.findSpot(x + rand(-6, 6), y + rand(-6, 6), type.r + 2, index);
      this.zombies.push(new Zombie(spot.x, spot.y, type));
      index++;
    }

    this.burst(x, y, "#c8ff9a", 30, 230);
    this.popups.push({
      x,
      y: y - 60,
      text: converted ? `INFECTION ×${converted}` : "ZONE VIDE",
      color: converted ? "#c8ff9a" : "#ff9a9a",
      life: 1.5,
      max: 1.5,
    });
    return converted;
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
    this.burst(human.x, human.y - 14, "#b3202c", 10, 100);

    if (this.combo > 1) {
      this.popups.push({ x: human.x, y: human.y - 56, text: "+" + gain, color: "#ffd166", life: 0.8, max: 0.8 });
    }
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

    for (const tr of this.tracers) tr.life -= dt;
    this.tracers = this.tracers.filter((tr) => tr.life > 0);

    this.humans = this.humans.filter((h) => !h.dead);
    this.zombies = this.zombies.filter((z) => !z.dead);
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

    // Traces des balles
    for (const tr of this.tracers) {
      ctx.globalAlpha = clamp(tr.life / tr.max, 0, 1);
      ctx.strokeStyle = "#ffe9a8";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tr.x1, tr.y1);
      ctx.lineTo(tr.x2, tr.y2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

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

    // Curseur d'infection
    if (this.state === "playing" && this.hover && this.infectionArmed) {
      const { x, y } = this.hover;
      const ok = this.canStand(x, y, 14);
      ctx.fillStyle = ok ? "rgba(200, 255, 154, 0.12)" : "rgba(224, 82, 82, 0.12)";
      ctx.beginPath();
      ctx.arc(x, y, this.infectRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ok ? "rgba(200, 255, 154, 0.9)" : "rgba(224, 82, 82, 0.9)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}
