// Point d'entrée : boucle de jeu, entrées joueur et interface.

import { WORLD, ZOMBIE_TYPES, UPGRADES } from "./config.js";
import { Game } from "./game.js";
import { Save } from "./save.js";
import { formatTime } from "./utils.js";
import { initUpdater } from "./updater.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const game = new Game();

const els = {
  time: document.getElementById("hud-time"),
  humans: document.getElementById("hud-humans"),
  zombies: document.getElementById("hud-zombies"),
  money: document.getElementById("hud-money"),
  energy: document.getElementById("hud-energy"),
  energyLabel: document.getElementById("energy-label"),
  energyFill: document.getElementById("energy-fill"),
  energyText: document.getElementById("energy-text"),
  pause: document.getElementById("btn-pause"),
  bar: document.getElementById("zombie-bar"),
  combo: document.getElementById("combo"),
  overlay: document.getElementById("overlay"),
};

// ---------- Barre des zombies ----------

for (const type of ZOMBIE_TYPES) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "zcard";
  card.dataset.zombie = type.id;
  card.innerHTML = `
    <span class="zkey">${type.key}</span>
    <span class="zname">${type.name}</span>
    <span class="zcost">${game.costOf(type)}</span>
  `;
  els.bar.appendChild(card);
}

els.bar.addEventListener("click", (event) => {
  const card = event.target.closest("[data-zombie]");
  if (!card) return;
  game.select(card.dataset.zombie);
});

// ---------- Interface ----------

function showOverlay(html, cls = "") {
  els.overlay.className = `overlay ${cls}`.trim();
  els.overlay.innerHTML = html;
}

function hideOverlay() {
  els.overlay.className = "overlay hidden";
}

function updateHud() {
  const type = game.selectedType;
  const cost = game.costOf(type);

  els.time.textContent = formatTime(game.timeLeft);
  els.humans.textContent = game.humans.length;
  els.zombies.textContent = game.zombies.length;
  els.money.textContent = "$" + Save.coins;
  els.energyLabel.textContent = `VIRUS · COÛT ${cost}`;
  els.energyFill.style.width = `${(game.energy / game.maxEnergy) * 100}%`;
  els.energyText.textContent = Math.floor(game.energy);
  els.energy.classList.toggle("low", game.energy < cost);
  els.pause.textContent = game.state === "paused" ? "▶" : "II";

  for (const card of els.bar.children) {
    const cardType = ZOMBIE_TYPES.find((t) => t.id === card.dataset.zombie);
    card.classList.toggle("active", cardType.id === game.selectedId);
    card.classList.toggle("broke", game.energy < game.costOf(cardType));
    card.querySelector(".zcost").textContent = game.costOf(cardType);
  }

  const showCombo = game.state === "playing" && game.combo > 1;
  els.combo.hidden = !showCombo;
  if (showCombo) {
    const mult = Math.min(3, 1 + 0.2 * (game.combo - 1));
    els.combo.textContent = `COMBO ×${mult.toFixed(1).replace(".", ",")}`;
  }
}

function menuCard() {
  return `
    <div class="card">
      <p class="kicker">clone d'Infectonator 3</p>
      <h1>APOCALYPSE <span>Z</span></h1>
      <p class="lead">Infecte toute la ville avant la fin du temps.</p>
      <ul class="rules">
        <li>Choisis un zombie en bas, puis tape la ville</li>
        <li>Chaque infection rapporte de l'argent</li>
        <li>Enchaîne vite les morsures pour gagner un combo</li>
        <li>Dépense l'argent au <b>labo</b> pour devenir plus fort</li>
      </ul>
      <p class="wallet">Argent : <b>$${Save.coins}</b></p>
      <button class="btn primary" data-action="start">COMMENCER</button>
      <button class="btn" data-action="shop">LABO</button>
    </div>
  `;
}

function resultCard(result) {
  const won = result === "won";
  const infected = game.totalHumans - game.humans.length;
  return `
    <div class="card ${won ? "win" : "lose"}">
      <p class="kicker">${won ? "niveau terminé" : "temps écoulé"}</p>
      <h1>${won ? "VILLE INFECTÉE" : "ÉCHEC"}</h1>
      <div class="stats">
        <div><span>Infectés</span><b>${infected} / ${game.totalHumans}</b></div>
        <div><span>Argent gagné</span><b>$${game.runCoins}</b></div>
        <div><span>Score</span><b>${game.score}</b></div>
      </div>
      <button class="btn primary" data-action="start">REJOUER</button>
      <button class="btn" data-action="shop">LABO</button>
    </div>
  `;
}

function pauseCard() {
  return `
    <div class="card">
      <p class="kicker">pause</p>
      <h1>PAUSE</h1>
      <p class="lead">La ville attend.</p>
      <button class="btn primary" data-action="resume">REPRENDRE</button>
      <button class="btn" data-action="shop">LABO</button>
      <button class="btn" data-action="start">RECOMMENCER</button>
    </div>
  `;
}

function shopCard() {
  const rows = UPGRADES.map((upgrade) => {
    const level = Save.level(upgrade.id);
    const maxed = Save.maxed(upgrade);
    const price = Save.price(upgrade);
    const can = !maxed && Save.coins >= price;
    const pips = Array.from({ length: upgrade.max }, (_, i) => `<i class="${i < level ? "on" : ""}"></i>`).join("");
    return `
      <div class="shop-row">
        <div class="shop-info">
          <b>${upgrade.name}</b>
          <span>${upgrade.desc}</span>
          <div class="pips">${pips}</div>
        </div>
        <button class="btn small" data-buy="${upgrade.id}" ${can ? "" : "disabled"}>${
          maxed ? "MAX" : "$" + price
        }</button>
      </div>
    `;
  }).join("");

  return `
    <div class="card shop">
      <p class="kicker">laboratoire</p>
      <h1>BOUTIQUE</h1>
      <p class="wallet">Argent : <b>$${Save.coins}</b></p>
      <div class="shop-list">${rows}</div>
      <button class="btn primary" data-action="close-shop">RETOUR</button>
    </div>
  `;
}

// ---------- Actions ----------

let shopBack = null;

function startGame() {
  game.start();
  hideOverlay();
}

function pauseGame() {
  if (game.state !== "playing") return;
  game.state = "paused";
  showOverlay(pauseCard());
}

function resumeGame() {
  if (game.state !== "paused") return;
  game.state = "playing";
  hideOverlay();
}

function togglePause() {
  if (game.state === "playing") pauseGame();
  else if (game.state === "paused") resumeGame();
}

function openShop(back) {
  shopBack = back || (() => showOverlay(menuCard()));
  showOverlay(shopCard(), "shop-open");
}

game.onEnd = (result) => showOverlay(resultCard(result));

// ---------- Entrées ----------

function toWorld(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (WORLD.w / rect.width),
    y: (event.clientY - rect.top) * (WORLD.h / rect.height),
  };
}

canvas.addEventListener("pointermove", (event) => {
  game.hover = toWorld(event);
});

canvas.addEventListener("pointerleave", () => {
  game.hover = null;
});

canvas.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;
  const p = toWorld(event);
  game.trySpawnZombie(p.x, p.y);
});

els.pause.addEventListener("click", togglePause);

els.overlay.addEventListener("click", (event) => {
  const buy = event.target.closest("[data-buy]");
  if (buy) {
    if (Save.buy(buy.dataset.buy)) showOverlay(shopCard(), "shop-open");
    return;
  }

  const button = event.target.closest("[data-action]");
  if (!button) return;
  const action = button.dataset.action;

  if (action === "start") startGame();
  else if (action === "resume") resumeGame();
  else if (action === "shop") {
    const state = game.state;
    openShop(() => {
      if (state === "paused") showOverlay(pauseCard());
      else if (state === "won" || state === "lost") showOverlay(resultCard(state));
      else showOverlay(menuCard());
    });
  } else if (action === "close-shop") {
    const back = shopBack;
    shopBack = null;
    if (back) back();
  }
});

window.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    togglePause();
  } else if (event.key === "r" || event.key === "R") {
    startGame();
  } else if (event.key === "Enter" && game.state !== "playing") {
    const shopOpen = els.overlay.classList.contains("shop-open");
    if (shopOpen) return;
    if (game.state === "paused") resumeGame();
    else startGame();
  } else {
    const type = ZOMBIE_TYPES.find((t) => t.key === event.key);
    if (type) game.select(type.id);
  }
});

// ---------- Boucle ----------

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  game.update(dt);
  game.draw(ctx);
  updateHud();

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

showOverlay(menuCard());
updateHud();

// Mise à jour : ne fait rien dans un navigateur, agit seulement dans l'APK.
initUpdater();

// Pour déboguer depuis la console du navigateur : game.state, game.humans, game.zombies...
window.game = game;
window.save = Save;
