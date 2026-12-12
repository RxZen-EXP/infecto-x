// Point d'entrée : écrans (titre, carte du monde, niveau, labo), boucle et entrées.

import { WORLD, ZOMBIE_TYPES, UPGRADES } from "./config.js";
import { Game } from "./game.js";
import { Save } from "./save.js";
import { REGIONS, drawWorld, regionAt, nextOpenRegion, isOpen } from "./worldmap.js";
import { formatTime } from "./utils.js";
import { initUpdater } from "./updater.js";

const stage = document.getElementById("stage");
const levelCanvas = document.getElementById("game");
const mapCanvas = document.getElementById("worldmap");
const ctx = levelCanvas.getContext("2d");
const mapCtx = mapCanvas.getContext("2d");
const game = new Game();

const els = {
  time: document.getElementById("hud-time"),
  humans: document.getElementById("hud-humans"),
  infected: document.getElementById("hud-infected"),
  adn: document.getElementById("hud-adn"),
  spawns: document.getElementById("hud-spawns"),
  infectBtn: document.getElementById("btn-infect"),
  infectCount: document.getElementById("infect-count"),
  pause: document.getElementById("btn-pause"),
  bar: document.getElementById("zombie-bar"),
  combo: document.getElementById("combo"),
  hint: document.getElementById("hint"),
  overlay: document.getElementById("overlay"),
  mapDna: document.getElementById("map-dna"),
  mapProgress: document.getElementById("map-progress"),
  regionCard: document.getElementById("region-card"),
  btnLab: document.getElementById("btn-lab"),
  btnMenu: document.getElementById("btn-menu"),
};

let screen = "title";
let selectedRegion = null;
let hoverRegion = null;
let lastRegion = null;
let lastResult = null;
let labBack = null;

// ---------- Écrans ----------

function setScreen(name) {
  screen = name;
  stage.dataset.screen = name;
}

function showOverlay(html, cls = "") {
  els.overlay.className = `overlay ${cls}`.trim();
  els.overlay.innerHTML = html;
}

function hideOverlay() {
  els.overlay.className = "overlay hidden";
}

function showTitle() {
  setScreen("title");
  game.state = "menu";
  game.infectionArmed = false;
  selectedRegion = null;
  showOverlay(titleCard(), "title-open");
}

function showMap() {
  setScreen("map");
  game.state = "menu";
  selectedRegion = null;
  hideOverlay();
  refreshMapUi();
}

function refreshMapUi() {
  els.mapDna.textContent = Save.coins;
  els.mapProgress.textContent = `${Save.data.cleared.length} / ${REGIONS.length}`;
  renderRegionCard();
}

function renderRegionCard() {
  if (!selectedRegion) {
    els.regionCard.hidden = true;
    return;
  }

  const region = selectedRegion;
  const cleared = Save.isCleared(region.id);
  const open = isOpen(region, Save.data.cleared);
  els.regionCard.hidden = false;

  let action = "";
  if (cleared) {
    action = `<button class="btn primary small" data-region-id="${region.id}">REJOUER</button>`;
  } else if (open) {
    action = `<button class="btn primary small" data-region-id="${region.id}">INFECTER</button>`;
  } else {
    const next = nextOpenRegion(Save.data.cleared);
    action = `<span class="rc-lock">Verrouillée — infecte ${next ? next.name : "la zone précédente"} d'abord</span>`;
  }

  els.regionCard.innerHTML = `
    <div class="rc-head"><b>${region.name}</b><span>${region.country}</span></div>
    <div class="rc-info">${region.pop} humains · objectif ${Math.round(region.goal * 100)} % · ${region.spawns + Save.level("reserve") * 2} zombies</div>
    ${action}
  `;
}

// ---------- Niveau ----------

function buildZombieBar() {
  els.bar.innerHTML = "";
  game.loadout.forEach((type, index) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "zcard";
    card.dataset.index = String(index);
    card.innerHTML = `<span class="zkey">${index + 1}</span><span class="zname">${type.name}</span>`;
    els.bar.appendChild(card);
  });
}

function startRegion(region) {
  const types = Save.equippedTypes();
  if (!types.length) {
    openLab(showMap);
    return;
  }

  lastRegion = region;
  selectedRegion = null;
  const tutorial = !!region.tutorial && !Save.data.tutorialDone;
  game.start(region, types, tutorial);
  buildZombieBar();
  setScreen("level");
  hideOverlay();
}

function leaveLevel() {
  game.state = "menu";
  game.infectionArmed = false;
  game.tutorial = false;
}

game.onEnd = (result) => {
  lastResult = result;
  const region = game.region;

  let bonus = 0;
  if (result === "won" && region) {
    if (!Save.isCleared(region.id)) {
      bonus = region.reward;
      Save.addCoins(bonus);
    }
    Save.clearRegion(region.id);
    if (game.tutorial) {
      Save.data.tutorialDone = true;
      Save.persist();
    }
  }

  game.rewardEarned = bonus;
  showOverlay(resultCard(result));
};

function updateHud() {
  const pct = game.totalHumans ? Math.round((game.infected / game.totalHumans) * 100) : 0;

  els.time.textContent = formatTime(game.timeLeft);
  els.humans.textContent = game.humans.length;
  els.infected.textContent = `${pct} %`;
  els.adn.textContent = Save.coins;
  els.spawns.textContent = `${game.spawnsLeft}/${game.maxSpawns}`;
  els.pause.textContent = game.state === "paused" ? "▶" : "II";

  els.infectCount.textContent = `×${game.infectsLeft}`;
  els.infectBtn.disabled = game.infectsLeft <= 0;
  els.infectBtn.classList.toggle("armed", game.infectionArmed);

  for (const card of els.bar.children) {
    const index = Number(card.dataset.index);
    card.classList.toggle("active", index === game.selectedIndex);
    card.classList.toggle("empty", game.spawnsLeft <= 0);
  }

  const showCombo = game.state === "playing" && game.combo > 1;
  els.combo.hidden = !showCombo;
  if (showCombo) {
    const mult = Math.min(3, 1 + 0.2 * (game.combo - 1));
    els.combo.textContent = `COMBO ×${mult.toFixed(1).replace(".", ",")}`;
  }

  // Tutoriel
  if (game.tutorial && game.state === "playing") {
    let text;
    if (game.zombies.length === 0) {
      text = "Choisis un zombie en bas, puis tape la ville pour le lâcher.";
    } else if (game.infected === 0) {
      text = "Attends : ton zombie mord un humain, et l'humain devient zombie.";
    } else if (game.infectsLeft > 0) {
      text = "Tape INFECTION, puis tape la ville : toute la zone est contaminée d'un coup.";
    } else {
      text = `Infecte ${Math.round(game.goal * 100)} % de la ville avant la fin du temps.`;
    }
    els.hint.hidden = false;
    els.hint.textContent = text;
  } else {
    els.hint.hidden = true;
  }
}

// ---------- Cartes (HTML) ----------

function titleCard() {
  const started = Save.data.started;
  const zones = Save.data.cleared.length;
  return `
    <div class="card title">
      <p class="kicker">clone d'Infectonator 3</p>
      <h1>INFECTO <span>X</span></h1>
      <p class="lead">Un virus. Une ville. Puis le monde entier.</p>
      <p class="wallet">Zones infectées : <b>${zones} / ${REGIONS.length}</b> · ADN : <b>${Save.coins}</b></p>
      <button class="btn primary" data-action="continue">${started ? "CONTINUER" : "NOUVELLE PARTIE"}</button>
      ${started ? `<button class="btn" data-action="new">NOUVELLE PARTIE</button>` : ""}
    </div>
  `;
}

function confirmNewCard() {
  return `
    <div class="card">
      <p class="kicker">nouvelle partie</p>
      <h1>TOUT EFFACER ?</h1>
      <p class="lead">L'ADN, le labo et les zones infectées seront perdus.</p>
      <button class="btn primary" data-action="new-yes">EFFACER</button>
      <button class="btn" data-action="title">ANNULER</button>
    </div>
  `;
}

function resultCard(result) {
  const won = result === "won";
  const pct = game.totalHumans ? Math.round((game.infected / game.totalHumans) * 100) : 0;
  const earned = game.runAdn + (game.rewardEarned || 0);
  return `
    <div class="card ${won ? "win" : "lose"}">
      <p class="kicker">${game.region ? game.region.name : "zone"} · ${won ? "infectée" : "temps écoulé"}</p>
      <h1>${won ? "ZONE INFECTÉE" : "ÉCHEC"}</h1>
      <p class="lead">${pct} % d'infectés — objectif ${Math.round(game.goal * 100)} %.</p>
      <div class="stats">
        <div><span>Infectés</span><b>${game.infected} / ${game.totalHumans}</b></div>
        <div><span>ADN gagné</span><b>+${earned}</b></div>
        <div><span>Bonus zone</span><b>${won ? "+" + (game.rewardEarned || 0) : "0"}</b></div>
      </div>
      <button class="btn primary" data-action="map">CARTE</button>
      <button class="btn" data-action="retry">REJOUER</button>
      <button class="btn" data-action="lab">LABO</button>
    </div>
  `;
}

function pauseCard() {
  return `
    <div class="card">
      <p class="kicker">pause</p>
      <h1>PAUSE</h1>
      <p class="lead">${game.spawnsLeft} zombie(s) restant(s) · ${game.infectsLeft} infection(s)</p>
      <button class="btn primary" data-action="resume">REPRENDRE</button>
      <button class="btn" data-action="retry">RECOMMENCER</button>
      <button class="btn" data-action="lab">LABO</button>
      <button class="btn" data-action="map">CARTE</button>
    </div>
  `;
}

function labCard() {
  const slots = [0, 1, 2, 3]
    .map((index) => {
      const id = Save.data.loadout[index];
      const type = ZOMBIE_TYPES.find((t) => t.id === id);
      return `
        <button class="slot ${type ? "filled" : ""}" data-slot="${index}">
          <span class="slot-num">${index + 1}</span>
          <span class="slot-name">${type ? type.name : "vide"}</span>
        </button>
      `;
    })
    .join("");

  const teamFull = !Save.data.loadout.includes(null);

  const roster = ZOMBIE_TYPES.map((type) => {
    const owned = Save.owns(type.id);
    const inTeam = Save.data.loadout.includes(type.id);
    let action;
    if (owned) {
      action = `<button class="btn small" data-equip="${type.id}" ${inTeam || teamFull ? "disabled" : ""}>${
        inTeam ? "ÉQUIPÉ" : "ÉQUIPER"
      }</button>`;
    } else {
      action = `<button class="btn small" data-unlock="${type.id}" ${Save.coins < type.price ? "disabled" : ""}>${type.price} ADN</button>`;
    }
    return `
      <div class="roster-row ${owned ? "" : "locked"}">
        <div class="roster-info">
          <b>${type.name}</b>
          <span>${type.desc}</span>
        </div>
        ${action}
      </div>
    `;
  }).join("");

  const upgrades = UPGRADES.map((upgrade) => {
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
        <button class="btn small" data-buy="${upgrade.id}" ${can ? "" : "disabled"}>${maxed ? "MAX" : price + " ADN"}</button>
      </div>
    `;
  }).join("");

  return `
    <div class="card lab">
      <p class="kicker">laboratoire</p>
      <h1>LABO</h1>
      <div class="lab-cols">
        <section>
          <h2>Équipe <span>4 slots</span></h2>
          <div class="slots">${slots}</div>
          <h2>Zombies</h2>
          <div class="roster">${roster}</div>
        </section>
        <section>
          <h2>Améliorations</h2>
          <div class="shop-list">${upgrades}</div>
        </section>
      </div>
      <div class="lab-foot">
        <span class="wallet">ADN : <b>${Save.coins}</b></span>
        <button class="btn primary" data-action="close-lab">RETOUR</button>
      </div>
    </div>
  `;
}

function renderLab() {
  showOverlay(labCard(), "lab-open");
}

function openLab(back) {
  labBack = back || showMap;
  renderLab();
}

// ---------- Actions ----------

function startNewGame() {
  Save.reset();
  Save.data.started = true;
  Save.persist();
  showMap();
}

function togglePause() {
  if (game.state === "playing") {
    game.state = "paused";
    game.infectionArmed = false;
    showOverlay(pauseCard());
  } else if (game.state === "paused") {
    game.state = "playing";
    hideOverlay();
  }
}

// ---------- Entrées ----------

function toWorld(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (WORLD.w / rect.width),
    y: (event.clientY - rect.top) * (WORLD.h / rect.height),
  };
}

levelCanvas.addEventListener("pointermove", (event) => {
  game.hover = toWorld(levelCanvas, event);
});

levelCanvas.addEventListener("pointerleave", () => {
  game.hover = null;
});

levelCanvas.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || screen !== "level") return;
  const p = toWorld(levelCanvas, event);
  if (game.infectionArmed) game.useInfection(p.x, p.y);
  else game.trySpawnZombie(p.x, p.y);
});

els.bar.addEventListener("click", (event) => {
  const card = event.target.closest("[data-index]");
  if (!card) return;
  game.select(Number(card.dataset.index));
});

els.infectBtn.addEventListener("click", () => {
  if (game.state === "paused") return;
  game.toggleInfection();
});

els.pause.addEventListener("click", togglePause);

mapCanvas.addEventListener("pointermove", (event) => {
  const p = toWorld(mapCanvas, event);
  hoverRegion = regionAt(p.x, p.y);
});

mapCanvas.addEventListener("pointerleave", () => {
  hoverRegion = null;
});

mapCanvas.addEventListener("pointerdown", (event) => {
  if (screen !== "map") return;
  const p = toWorld(mapCanvas, event);
  selectedRegion = regionAt(p.x, p.y);
  renderRegionCard();
});

els.btnLab.addEventListener("click", () => openLab(showMap));
els.btnMenu.addEventListener("click", showTitle);

els.regionCard.addEventListener("click", (event) => {
  const button = event.target.closest("[data-region-id]");
  if (!button) return;
  const region = REGIONS.find((r) => r.id === button.dataset.regionId);
  if (region) startRegion(region);
});

els.overlay.addEventListener("click", (event) => {
  const buy = event.target.closest("[data-buy]");
  if (buy) {
    if (Save.buy(buy.dataset.buy)) renderLab();
    return;
  }

  const equip = event.target.closest("[data-equip]");
  if (equip) {
    Save.equip(equip.dataset.equip);
    renderLab();
    return;
  }

  const slot = event.target.closest("[data-slot]");
  if (slot) {
    Save.unequip(Number(slot.dataset.slot));
    renderLab();
    return;
  }

  const unlock = event.target.closest("[data-unlock]");
  if (unlock) {
    Save.unlock(unlock.dataset.unlock);
    renderLab();
    return;
  }

  const button = event.target.closest("[data-action]");
  if (!button) return;

  switch (button.dataset.action) {
    case "continue":
      Save.data.started = true;
      Save.persist();
      showMap();
      break;
    case "new":
      showOverlay(confirmNewCard());
      break;
    case "new-yes":
      startNewGame();
      break;
    case "title":
      showTitle();
      break;
    case "map":
      leaveLevel();
      showMap();
      break;
    case "retry":
      if (lastRegion) startRegion(lastRegion);
      break;
    case "resume":
      togglePause();
      break;
    case "lab":
      openLab(() => {
        if (screen === "level") {
          if (game.state === "paused") showOverlay(pauseCard());
          else if (lastResult) showOverlay(resultCard(lastResult));
        } else {
          showMap();
        }
      });
      break;
    case "close-lab":
      if (labBack) labBack();
      break;
    default:
      break;
  }
});

window.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    if (screen === "level") togglePause();
  } else if (event.key === "Escape") {
    if (screen === "level") {
      leaveLevel();
      showMap();
    }
  } else if (screen === "level") {
    if (event.key === "r" || event.key === "R") {
      if (lastRegion) startRegion(lastRegion);
      return;
    }
    if (event.key === "i" || event.key === "I") {
      game.toggleInfection();
      return;
    }
    const index = Number(event.key) - 1;
    if (index >= 0 && index < game.loadout.length) game.select(index);
  }
});

// ---------- Boucle ----------

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (screen === "level") {
    game.update(dt);
    game.draw(ctx);
    updateHud();
  } else {
    drawWorld(mapCtx, Save.data.cleared, hoverRegion, now / 1000);
  }

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

showTitle();

// Mise à jour : ne fait rien dans un navigateur, agit seulement dans l'APK.
initUpdater();

// Pour déboguer depuis la console : game, Save, REGIONS.
window.game = game;
window.save = Save;
window.regions = REGIONS;
