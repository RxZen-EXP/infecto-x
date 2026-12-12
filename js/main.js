// Point d'entrée : boucle de jeu, entrées joueur et interface.

import { CONFIG, WORLD } from "./config.js";
import { Game } from "./game.js";
import { formatTime } from "./utils.js";
import { initUpdater } from "./updater.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const game = new Game();

const els = {
  time: document.getElementById("hud-time"),
  humans: document.getElementById("hud-humans"),
  zombies: document.getElementById("hud-zombies"),
  energy: document.getElementById("hud-energy"),
  energyFill: document.getElementById("energy-fill"),
  energyText: document.getElementById("energy-text"),
  pause: document.getElementById("btn-pause"),
  overlay: document.getElementById("overlay"),
};

// ---------- Interface ----------

function showOverlay(html, cls = "") {
  els.overlay.className = `overlay ${cls}`.trim();
  els.overlay.innerHTML = html;
}

function hideOverlay() {
  els.overlay.className = "overlay hidden";
}

function updateHud() {
  const cost = CONFIG.virus.zombieCost;
  els.time.textContent = formatTime(game.timeLeft);
  els.humans.textContent = game.humans.length;
  els.zombies.textContent = game.zombies.length;
  els.energyFill.style.width = `${(game.energy / CONFIG.virus.max) * 100}%`;
  els.energyText.textContent = Math.floor(game.energy);
  els.energy.classList.toggle("low", game.energy < cost);
  els.pause.textContent = game.state === "paused" ? "▶" : "II";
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
        <div><span>Temps restant</span><b>${formatTime(game.timeLeft)}</b></div>
        <div><span>Score</span><b>${game.score}</b></div>
      </div>
      <button class="btn primary" data-action="start">REJOUER</button>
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
      <button class="btn" data-action="start">RECOMMENCER</button>
    </div>
  `;
}

// ---------- Actions ----------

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
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const action = button.dataset.action;
  if (action === "start") startGame();
  else if (action === "resume") resumeGame();
});

window.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    togglePause();
  } else if (event.key === "r" || event.key === "R") {
    startGame();
  } else if (event.key === "Enter" && game.state !== "playing") {
    if (game.state === "paused") resumeGame();
    else startGame();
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

// Mise à jour : ne fait rien dans un navigateur, agit seulement dans l'APK.
initUpdater();

// Pour déboguer depuis la console du navigateur : game.state, game.humans, game.zombies...
window.game = game;