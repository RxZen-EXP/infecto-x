// Humains et zombies : logique + dessin.

import { CONFIG } from "./config.js";
import { dist2, pick, rand, roundRect } from "./utils.js";

const SHIRTS = [
  "#c94f4a", "#4f9dc9", "#d9a13c", "#8e5fc0", "#47a06b",
  "#dcdcdc", "#d97b2f", "#4b5bab", "#b03a3a", "#2f8f8a",
];

const SKINS = ["#f0c49c", "#dfab86", "#c9895f", "#ab6a40", "#7f4d2c"];

export class Human {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.r = CONFIG.human.r;
    this.speed = rand(0.85, 1.15) * CONFIG.human.walkSpeed;
    this.dir = rand(0, Math.PI * 2);
    this.wanderTimer = rand(0.4, 2.4);
    this.panic = 0;
    this.state = "walk"; // walk | bitten
    this.biteProgress = 0;
    this.shirt = pick(SHIRTS);
    this.skin = pick(SKINS);
    this.phase = rand(0, Math.PI * 2);
    this.moving = true;
    this.dead = false;
    this.animTime = 0;
  }

  update(dt, game) {
    this.animTime += dt;

    if (this.state === "bitten") {
      this.moving = false;
      this.panic = Math.max(0, this.panic - dt);
      return;
    }

    // Un zombie proche fait paniquer l'humain.
    let threat = null;
    let best = CONFIG.human.panicRadius ** 2;
    for (const z of game.zombies) {
      const d = dist2(this, z);
      if (d < best) {
        best = d;
        threat = z;
      }
    }

    let dir = this.dir;
    let speed = this.speed;

    if (threat) {
      this.panic = 1.1;
      dir =
        Math.atan2(this.y - threat.y, this.x - threat.x) +
        Math.sin(this.animTime * 7 + this.phase) * 0.3;
      speed = CONFIG.human.fleeSpeed;
      this.moving = true;
      // Regarde vers la fuite
      this.dir = dir;
    } else {
      this.panic = Math.max(0, this.panic - dt);
      this.wanderTimer -= dt;
      if (this.wanderTimer <= 0) {
        this.wanderTimer = rand(0.9, 2.8);
        this.dir = rand(0, Math.PI * 2);
        this.moving = Math.random() > 0.2;
      }
      dir = this.dir;
      if (!this.moving) speed = 0;
    }

    if (speed > 0) {
      const step = speed * dt;
      const moved = game.moveEntity(this, Math.cos(dir) * step, Math.sin(dir) * step);
      if (!moved) {
        // Obstacle : nouvelle direction
        this.dir = dir + rand(1.6, 4.7);
        this.wanderTimer = rand(0.2, 0.7);
      }
    }
  }

  draw(ctx, t) {
    const swing = this.state === "bitten" ? 0 : Math.sin(t * 9 + this.phase) * (this.moving ? 1 : 0.12);
    const bob = Math.abs(Math.sin(t * 9 + this.phase)) * (this.moving ? 1.3 : 0);
    const shake = this.state === "bitten" ? Math.sin(t * 45) * 1.6 : 0;
    const x = this.x + shake;
    const y = this.y;
    const r = this.r;

    // Ombre
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(x, y + 1, r * 0.95, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Jambes
    ctx.strokeStyle = "#232c35";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 2.2, y - 10);
    ctx.lineTo(x - 2.2 + swing * 3.2, y - 0.5);
    ctx.moveTo(x + 2.2, y - 10);
    ctx.lineTo(x + 2.2 - swing * 3.2, y - 0.5);
    ctx.stroke();

    // Torse
    ctx.fillStyle = this.shirt;
    roundRect(ctx, x - 4.6, y - 19 + bob, 9.2, 10.5, 3);
    ctx.fill();

    // Bras
    ctx.strokeStyle = this.skin;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x - 4.4, y - 17 + bob);
    ctx.lineTo(x - 6.6 - swing * 1.6, y - 11 + bob);
    ctx.moveTo(x + 4.4, y - 17 + bob);
    ctx.lineTo(x + 6.6 + swing * 1.6, y - 11 + bob);
    ctx.stroke();

    // Tête
    ctx.fillStyle = this.skin;
    ctx.beginPath();
    ctx.arc(x, y - 22.5 + bob, r * 0.72, 0, Math.PI * 2);
    ctx.fill();

    // Cheveux
    ctx.fillStyle = "rgba(32, 24, 20, 0.8)";
    ctx.beginPath();
    ctx.arc(x, y - 23.2 + bob, r * 0.68, Math.PI, Math.PI * 2);
    ctx.fill();

    // Panique
    if (this.panic > 0.15 && this.state !== "bitten") {
      ctx.fillStyle = "#ffd166";
      ctx.font = "bold 13px 'Trebuchet MS', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("!", x, y - 30);
    }

    // Morsure en cours
    if (this.state === "bitten") {
      ctx.strokeStyle = "rgba(0,0,0,0.5)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y - 33, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#ff5f5f";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y - 33, 5.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.biteProgress);
      ctx.stroke();
    }
  }
}

export class Zombie {
  constructor(x, y, type) {
    this.type = type;
    this.x = x;
    this.y = y;
    this.r = type.r;
    this.scale = type.scale;
    this.walkSpeed = type.walkSpeed;
    this.chaseSpeed = type.chaseSpeed;
    this.dir = rand(0, Math.PI * 2);
    this.state = "idle"; // idle | chase | biting
    this.victim = null;
    this.cooldown = 0.25;
    this.wanderTimer = rand(0.2, 1.5);
    this.skin = pick(type.skins);
    this.shirt = pick(type.shirts);
    this.phase = rand(0, Math.PI * 2);
    this.moving = false;
    this.animTime = 0;
  }

  update(dt, game) {
    this.animTime += dt;
    if (this.cooldown > 0) this.cooldown -= dt;

    if (this.state === "biting") {
      const v = this.victim;
      if (!v || v.dead) {
        this.state = "idle";
        this.victim = null;
        return;
      }
      this.dir = Math.atan2(v.y - this.y, v.x - this.x);
      v.biteProgress += dt / game.biteTimeOf(this.type);
      if (v.biteProgress >= 1) {
        game.infect(v, this);
        this.state = "idle";
        this.victim = null;
        this.cooldown = 0.18;
      }
      return;
    }

    // Humain le plus proche à portée de vue.
    let target = null;
    let best = CONFIG.zombie.sightRadius ** 2;
    for (const h of game.humans) {
      if (h.dead || h.state === "bitten") continue;
      const d = dist2(this, h);
      if (d < best) {
        best = d;
        target = h;
      }
    }

    if (target && this.cooldown <= 0) {
      this.state = "chase";
      this.moving = true;
      this.dir = Math.atan2(target.y - this.y, target.x - this.x);

      const reach = this.r + target.r + 3;
      if (best <= reach * reach) {
        target.state = "bitten";
        target.biteProgress = 0;
        this.state = "biting";
        this.victim = target;
        this.moving = false;
        return;
      }

      const step = this.chaseSpeed * dt;
      const moved = game.moveEntity(this, Math.cos(this.dir) * step, Math.sin(this.dir) * step);
      if (!moved) {
        // Bloqué par un mur : glisse sur le côté.
        const side = Math.sin(this.animTime * 2 + this.phase) > 0 ? 1 : -1;
        game.moveEntity(
          this,
          Math.cos(this.dir + (side * Math.PI) / 2) * step,
          Math.sin(this.dir + (side * Math.PI) / 2) * step
        );
      }
      return;
    }

    // Errance
    this.state = "idle";
    this.wanderTimer -= dt;
    if (this.wanderTimer <= 0) {
      this.wanderTimer = rand(0.8, 2.4);
      this.dir = rand(0, Math.PI * 2);
      this.moving = Math.random() > 0.3;
    }
    if (this.moving) {
      const step = this.walkSpeed * dt;
      const moved = game.moveEntity(this, Math.cos(this.dir) * step, Math.sin(this.dir) * step);
      if (!moved) this.wanderTimer = 0;
    }
  }

  draw(ctx, t) {
    const moving = this.state !== "biting";
    const lurch = Math.sin(t * 7 + this.phase);
    const sway = moving ? lurch : 0;
    const bob = moving ? Math.abs(lurch) * 1.1 : 0;
    const lean = this.state === "biting" ? 3.5 : 0;
    const x = this.x;
    const y = this.y;
    const r = this.r;

    // Le colosse est dessiné plus grand, autour de ses pieds.
    ctx.save();
    if (this.scale !== 1) {
      ctx.translate(x, y);
      ctx.scale(this.scale, this.scale);
      ctx.translate(-x, -y);
    }

    // Ombre
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(x, y + 1, r, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Jambes
    ctx.strokeStyle = "#2a2f26";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 2.4, y - 10);
    ctx.lineTo(x - 2.4 + sway * 3.4, y - 0.5);
    ctx.moveTo(x + 2.4, y - 10);
    ctx.lineTo(x + 2.4 - sway * 3.4, y - 0.5);
    ctx.stroke();

    // Torse déchiré
    ctx.fillStyle = this.shirt;
    roundRect(ctx, x - 5, y - 18.5 + bob + lean, 10, 10, 3);
    ctx.fill();

    // Bras tendus
    ctx.strokeStyle = this.skin;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 4.6, y - 16.5 + bob + lean);
    ctx.lineTo(x - 9, y - 14.5 + bob + sway + lean);
    ctx.moveTo(x + 4.6, y - 16.5 + bob + lean);
    ctx.lineTo(x + 9, y - 14.5 + bob - sway + lean);
    ctx.stroke();

    // Mains
    ctx.fillStyle = this.skin;
    ctx.beginPath();
    ctx.arc(x - 9.4, y - 14.2 + bob + sway + lean, 1.9, 0, Math.PI * 2);
    ctx.arc(x + 9.4, y - 14.2 + bob - sway + lean, 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Tête
    const headY = y - 22.5 + bob + lean;
    ctx.fillStyle = this.skin;
    ctx.beginPath();
    ctx.arc(x, headY, r * 0.75, 0, Math.PI * 2);
    ctx.fill();

    // Yeux (regardent vers la cible)
    const ex = Math.cos(this.dir) * 1.7;
    const ey = Math.sin(this.dir) * 1.1;
    ctx.fillStyle = "#2a1c1c";
    ctx.beginPath();
    ctx.arc(x - 2 + ex, headY - 0.5 + ey, 1.15, 0, Math.PI * 2);
    ctx.arc(x + 2 + ex, headY - 0.5 + ey, 1.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
