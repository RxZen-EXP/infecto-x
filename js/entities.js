// Humains et zombies : logique + dessin (style cartoon à gros contours).

import { ARMED, CONFIG } from "./config.js";
import { dist2, pick, rand, roundRect } from "./utils.js";

const TAU = Math.PI * 2;
const OUTLINE = "rgba(9, 14, 10, 0.88)";

const SKINS = ["#f2c9a0", "#e0af88", "#c98d63", "#a86a42", "#7f4d2c"];
const SHIRTS = ["#c9524a", "#4f9dc9", "#d9a13c", "#8e5fc0", "#47a06b", "#dcdcdc", "#d97b2f", "#4b5bab", "#b03a3a", "#2f8f8a"];
const PANTS = ["#2b3340", "#3b3546", "#26303a", "#4a4136", "#2f3f3a"];
const HAIRS = ["#2b201a", "#4a3423", "#151515", "#6b4a2a", "#8a6a3a"];
const HATS = ["#c94f4a", "#2f6ea8", "#d9a13c"];

// Segment épais avec contour sombre.
function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineWidth = width + 2.2;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function head(ctx, x, y, r, skin) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
}

function eyes(ctx, x, y, gap, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x - gap, y, size, 0, TAU);
  ctx.arc(x + gap, y, size, 0, TAU);
  ctx.fill();
}

export class Human {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.r = CONFIG.human.r;
    this.speed = rand(0.85, 1.15) * CONFIG.human.walkSpeed;
    this.dir = rand(0, TAU);
    this.wanderTimer = rand(0.4, 2.4);
    this.panic = 0;
    this.state = "walk"; // walk | bitten
    this.biteProgress = 0;
    this.shirt = pick(SHIRTS);
    this.skin = pick(SKINS);
    this.pants = pick(PANTS);
    this.hair = pick(HAIRS);
    this.hat = Math.random() > 0.78 ? pick(HATS) : null;
    this.helmet = false;
    this.role = "civil"; // civil | cop | swat
    this.weapon = null;
    this.ammo = 0;
    this.fireTimer = rand(0.2, 1.1);
    this.target = null;
    this.phase = rand(0, TAU);
    this.moving = true;
    this.dead = false;
    this.animTime = 0;
  }

  // La police et le SWAT portent une arme et des balles en nombre limité.
  setRole(role) {
    this.role = role;
    const spec = ARMED[role];
    if (!spec) {
      this.weapon = null;
      this.ammo = 0;
      this.helmet = false;
      return;
    }
    this.weapon = spec;
    this.ammo = spec.ammo;
    this.helmet = true;
    this.shirt = spec.color;
    this.hat = spec.hat;
  }

  update(dt, game) {
    this.animTime += dt;

    if (this.state === "bitten") {
      this.moving = false;
      this.panic = Math.max(0, this.panic - dt);
      return;
    }

    // Tireur : il s'arrête, vise et tire tant qu'il a des balles.
    if (this.weapon) {
      this.fireTimer = Math.max(0, this.fireTimer - dt);
      let target = null;
      let best = this.weapon.range ** 2;
      for (const z of game.zombies) {
        if (z.dead) continue;
        const d = dist2(this, z);
        if (d < best) {
          best = d;
          target = z;
        }
      }
      this.target = target;

      // Trop près : il panique et fuit au lieu de tirer.
      if (target && best > 80 * 80) {
        this.dir = Math.atan2(target.y - this.y, target.x - this.x);
        this.moving = false;
        this.panic = 0;
        if (this.ammo > 0 && this.fireTimer <= 0) game.shoot(this, target);
        return;
      }
    } else {
      this.target = null;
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
      this.dir = dir;
    } else {
      this.panic = Math.max(0, this.panic - dt);
      this.wanderTimer -= dt;
      if (this.wanderTimer <= 0) {
        this.wanderTimer = rand(0.9, 2.8);
        this.dir = rand(0, TAU);
        this.moving = Math.random() > 0.2;
      }
      dir = this.dir;
      if (!this.moving) speed = 0;
    }

    if (speed > 0) {
      const step = speed * dt;
      const moved = game.moveEntity(this, Math.cos(dir) * step, Math.sin(dir) * step);
      if (!moved) {
        this.dir = dir + rand(1.6, 4.7);
        this.wanderTimer = rand(0.2, 0.7);
      }
    }
  }

  draw(ctx, t) {
    const fleeing = this.panic > 0.15;
    const moving = this.moving && this.state !== "bitten";
    const swing = Math.sin(t * 10 + this.phase) * (moving ? 1 : 0.08) * (fleeing ? 1.35 : 1);
    const bob = Math.abs(Math.sin(t * 10 + this.phase)) * (moving ? 1.5 : 0);
    const shake = this.state === "bitten" ? Math.sin(t * 45) * 1.7 : 0;

    ctx.save();
    ctx.translate(this.x + shake, this.y);

    // Ombre
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    ctx.beginPath();
    ctx.ellipse(0, 1, 9, 3.6, 0, 0, TAU);
    ctx.fill();

    // Jambes
    limb(ctx, -3, -17, -3.6 + swing * 5, -1.5, 4.4, this.pants);
    limb(ctx, 3, -17, 3.6 - swing * 5, -1.5, 4.4, this.pants);

    // Torse
    ctx.beginPath();
    roundRect(ctx, -6.5, -33 + bob, 13, 17, 4);
    ctx.fillStyle = this.shirt;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();

    // Bras
    limb(ctx, -6, -30 + bob, -8.6 - swing * 2.6, -18 + bob, 3.4, this.skin);
    limb(ctx, 6, -30 + bob, 8.6 + swing * 2.6, -18 + bob, 3.4, this.skin);

    // Arme du policier ou du SWAT
    if (this.weapon) {
      const flash = this.fireTimer > this.weapon.interval - 0.09;
      ctx.save();
      ctx.rotate(Math.sin(this.animTime * 2.2) * 0.05);
      if (this.role === "swat") {
        limb(ctx, 4, -26 + bob, 15, -27 + bob, 2.6, "#23282d");
        ctx.fillStyle = "#2c333a";
        ctx.fillRect(14, -30 + bob, 12, 3.4);
        ctx.fillRect(17, -34 + bob, 4, 5);
      } else {
        limb(ctx, 5, -27 + bob, 9, -24 + bob, 2.4, "#2c3238");
        ctx.fillStyle = "#2c3238";
        ctx.fillRect(8, -28 + bob, 7, 3.6);
      }
      if (flash) {
        ctx.fillStyle = "rgba(255, 226, 140, 0.95)";
        ctx.beginPath();
        ctx.arc(this.role === "swat" ? 27 : 16, this.role === "swat" ? -28 : -26, 4.2, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    // Tête
    const headY = -41 + bob;
    head(ctx, 0, headY, 7, this.skin);

    // Cheveux ou casquette
    if (this.helmet) {
      ctx.beginPath();
      ctx.ellipse(0, headY - 2.2, 7.6, 5.6, 0, Math.PI, TAU);
      ctx.fillStyle = this.hat;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = OUTLINE;
      ctx.stroke();
      ctx.fillStyle = "rgba(150, 190, 210, 0.45)";
      ctx.fillRect(-7, headY - 2.4, 14, 2);
    } else if (this.hat) {
      ctx.beginPath();
      ctx.ellipse(0, headY - 2.6, 7.1, 4.8, 0, Math.PI, TAU);
      ctx.fillStyle = this.hat;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = OUTLINE;
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-8, headY - 4, 16, 2.4, 1.2) : ctx.rect(-8, headY - 4, 16, 2.4);
      ctx.fillStyle = this.hat;
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, headY - 0.8, 7, Math.PI * 1.02, Math.PI * 1.98);
      ctx.fillStyle = this.hair;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = OUTLINE;
      ctx.stroke();
    }

    // Yeux
    eyes(ctx, 0, headY + 0.6, 2.5, 1, "#221a16");

    // Panique
    if (this.panic > 0.15 && this.state !== "bitten") {
      ctx.fillStyle = "#ffd166";
      ctx.font = "bold 15px 'Trebuchet MS', sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(10,14,10,0.75)";
      ctx.strokeText("!", 0, -54);
      ctx.fillText("!", 0, -54);
    }

    // Morsure en cours
    if (this.state === "bitten") {
      ctx.strokeStyle = "rgba(0,0,0,0.55)";
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, -57, 5.5, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = "#ff5f5f";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -57, 5.5, -Math.PI / 2, -Math.PI / 2 + TAU * this.biteProgress);
      ctx.stroke();
    }

    ctx.restore();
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
    this.dir = rand(0, TAU);
    this.state = "idle"; // idle | chase | biting
    this.victim = null;
    this.cooldown = 0.25;
    this.wanderTimer = rand(0.2, 1.5);
    this.skin = pick(type.skins);
    this.shirt = pick(type.shirts);
    this.phase = rand(0, TAU);
    this.moving = false;
    this.animTime = 0;
    this.wound = rand(0.2, 0.6);
    this.maxHp = type.hp;
    this.hp = type.hp;
    this.hitFlash = 0;
    this.dead = false;
  }

  update(dt, game) {
    if (this.dead) return;
    this.animTime += dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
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
        game.infect(v, this.type);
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

      const step = game.speedOf(this.type) * dt;
      const moved = game.moveEntity(this, Math.cos(this.dir) * step, Math.sin(this.dir) * step);
      if (!moved) {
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
      this.dir = rand(0, TAU);
      this.moving = Math.random() > 0.3;
    }
    if (this.moving) {
      const step = this.walkSpeed * dt;
      const moved = game.moveEntity(this, Math.cos(this.dir) * step, Math.sin(this.dir) * step);
      if (!moved) this.wanderTimer = 0;
    }
  }

  draw(ctx, t) {
    const biting = this.state === "biting";
    const moving = this.state !== "biting";
    const lurch = Math.sin(t * 7 + this.phase);
    const sway = moving ? lurch : 0;
    const bob = moving ? Math.abs(lurch) * 1.2 : 0;
    const lean = biting ? 3 : 0;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.scale, this.scale);

    // Ombre
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    ctx.beginPath();
    ctx.ellipse(0, 1, 9.5, 3.8, 0, 0, TAU);
    ctx.fill();

    // Jambes
    limb(ctx, -3.2, -17, -3.6 + sway * 4.6, -1.5, 4.6, "#26302a");
    limb(ctx, 3.2, -17, 3.6 - sway * 4.6, -1.5, 4.6, "#26302a");

    // Torse déchiré
    ctx.beginPath();
    roundRect(ctx, -7, -33 + bob + lean, 14, 17, 4);
    ctx.fillStyle = this.shirt;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();

    // Tache de sang
    ctx.fillStyle = "rgba(120, 18, 26, 0.65)";
    ctx.beginPath();
    ctx.ellipse(-2 + this.wound * 4, -26 + bob + lean, 2.6, 1.8, 0.4, 0, TAU);
    ctx.fill();

    // Bras tendus vers l'avant
    limb(ctx, -6.5, -30 + bob + lean, -11, -22 + bob + sway + lean, 3.6, this.skin);
    limb(ctx, 6.5, -30 + bob + lean, 11, -22 + bob - sway + lean, 3.6, this.skin);

    // Mains
    ctx.fillStyle = this.skin;
    ctx.beginPath();
    ctx.arc(-11.4, -21.6 + bob + sway + lean, 2.2, 0, TAU);
    ctx.arc(11.4, -21.6 + bob - sway + lean, 2.2, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();

    // Tête penchée
    const headY = -41 + bob + lean;
    head(ctx, 0, headY, 7.4, this.skin);

    // Cheveux en bataille
    ctx.beginPath();
    ctx.arc(0, headY - 1, 7.4, Math.PI * 1.04, Math.PI * 1.96);
    ctx.fillStyle = "rgba(28, 22, 18, 0.55)";
    ctx.fill();

    // Yeux blancs qui regardent la cible
    const ex = Math.cos(this.dir) * 1.6;
    const ey = Math.sin(this.dir) * 1.1;
    ctx.fillStyle = "#f4f7e6";
    ctx.beginPath();
    ctx.arc(-2.6 + ex, headY + 0.4 + ey, 2.1, 0, TAU);
    ctx.arc(2.6 + ex, headY + 0.4 + ey, 2.1, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#221a1a";
    ctx.beginPath();
    ctx.arc(-2.6 + ex * 1.6, headY + 0.4 + ey * 1.6, 1, 0, TAU);
    ctx.arc(2.6 + ex * 1.6, headY + 0.4 + ey * 1.6, 1, 0, TAU);
    ctx.fill();

    // Bouche
    ctx.strokeStyle = "rgba(40, 14, 16, 0.85)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-2.4, headY + 4.4);
    ctx.lineTo(2.4, headY + 4.4);
    ctx.stroke();

    ctx.restore();

    // Barre de vie : visible seulement quand le zombie est blessé.
    if (this.hp < this.maxHp) {
      const w = 22;
      const y = this.y - 58 * this.scale;
      ctx.fillStyle = "rgba(8, 12, 10, 0.75)";
      ctx.fillRect(this.x - w / 2 - 1, y - 1, w + 2, 5);
      ctx.fillStyle = "#e05252";
      ctx.fillRect(this.x - w / 2, y, w * Math.max(0, this.hp / this.maxHp), 3);
    }
  }
}
