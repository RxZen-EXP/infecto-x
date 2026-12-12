// Point d'entrée : écrans (titre, monde, continent, niveau, labo), boucle et entrées.

import { WORLD, ZOMBIE_TYPES, UPGRADES } from "./config.js";
import { Game } from "./game.js";
import { Save } from "./save.js";
import {
  CONTINENTS,
  TOTAL_COUNTRIES,
  drawWorld,
  drawContinent,
  hitContinent,
  hitCountry,
  isContinentOpen,
  isCountryOpen,
} from "./worldmap.js";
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
  zombies: document.getElementById("hud-zombies"),
  infectBtn: document.getElementById("btn-infect"),
  infectCount: document.getElementById("infect-count"),
  pause: document.getElementById("btn-pause"),
  team: document.getElementById("team"),
  combo: document.getElementById("combo"),
  hint: document.getElementById("hint"),
  overlay: document.getElementById("overlay"),
  mapDna: document.getElementById("map-dna"),
  mapProgress: document.getElementById("map-progress"),
  mapTitle: document.getElementById("map-title"),
  regionCard: document.getElementById("region-card"),
  btnLab: document.getElementById("btn-lab"),
  btnMenu: document.getElementById("btn-menu"),
  btnBack: document.getElementById("btn-back"),
};

let screen = "title";
let openContinent = null;
let selectedCountry = null;
let hoverContinent = null;
let hoverCountry = null;
let lastCountry = null;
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
  openContinent = null;
  selectedCountry = null;
  showOverlay(titleCard(), "title-open");
}

function showMap() {
  setScreen("map");
  game.state = "menu";
  openContinent = null;
  selectedCountry = null;
  hoverCountry = null;
  hideOverlay();
  refreshMapUi();
}

function showContinent(continent) {
  if (!continent) return showMap();
  setScreen("continent");
  game.state = "menu";
  openContinent = continent;
  selectedCountry = null;
  hoverContinent = null;
  hideOverlay();
  refreshMapUi();
}

function refreshMapUi() {
  els.mapDna.textContent = Save.coins;
  els.mapProgress.textContent = `${Save.data.cleared.length} / ${TOTAL_COUNTRIES}`;
  els.mapTitle.textContent = openContinent ? openContinent.name.toUpperCase() : "CARTE DU MONDE";
  els.btnBack.hidden = !openContinent;
  renderCountryCard();
}

function renderCountryCard() {
  if (!selectedCountry || !openContinent) {
    els.regionCard.hidden = true;
    return;
  }

  const country = selectedCountry;
  const done = Save.isCleared(country.id);
  const open = isCountryOpen(openContinent, country, Save.data.cleared);
  const team = Save.equippedTypes().map((t) => t.name).join(", ") || "équipe vide";

  let action;
  if (done) {
    action = `<button class="btn primary small" data-country-id="${country.id}">REJOUER</button>`;
  } else if (open) {
    action = `<button class="btn primary small" data-country-id="${country.id}">INFECTER</button>`;
  } else {
    const index = openContinent.countries.indexOf(country);
    const before = openContinent.countries[index - 1];
    action = `<span class="rc-lock">Verrouillé — infecte ${before ? before.name : "le pays précédent"} d'abord</span>`;
  }

  els.regionCard.hidden = false;
  els.regionCard.innerHTML = `
    <div class="rc-head"><b>${country.name}</b><span>${country.city}</span></div>
    <div class="rc-info">${country.pop} humains · objectif ${Math.round(country.goal * 100)} % · ${country.time} s</div>
    <div class="rc-info">Équipe : ${team} · Récompense : ${country.reward} ADN</div>
    ${action}
  `;
}

// ---------- Niveau ----------

function startCountry(country) {
  const types = Save.equippedTypes();
  if (!types.length) {
    openLab(() => showContinent(openContinent));
    return;
  }

  lastCountry = country;
  const tutorial = !!country.tutorial && !Save.data.tutorialDone;
  game.start(country, types, tutorial);
  const police = [game.copCount ? `POLICE ${game.copCount}` : "", game.swatCount ? `SWAT ${game.swatCount}` : ""]
    .filter(Boolean)
    .join(" · ");
  els.team.textContent = "ÉQUIPE · " + types.map((t) => t.name).join("  ·  ") + (police ? "   |   " + police : "");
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
  const country = game.country;

  let bonus = 0;
  if (result === "won" && country) {
    if (!Save.isCleared(country.id)) {
      bonus = country.reward;
      Save.addCoins(bonus);
    }
    Save.clearRegion(country.id);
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
  els.zombies.textContent = game.zombies.length;
  els.pause.textContent = game.state === "paused" ? "▶" : "II";

  els.infectCount.textContent = game.infectsLeft ? "×1" : "×0";
  els.infectBtn.disabled = game.infectsLeft <= 0;
  els.infectBtn.classList.toggle("armed", game.infectionArmed);

  // Consigne
  let text = "";
  if (game.state === "playing") {
    if (game.infectsLeft > 0 && game.infectionArmed) {
      text = "Tape une zone avec beaucoup d'humains.";
    } else if (game.infectsLeft > 0) {
      text = game.tutorial
        ? "1. Tape INFECTION en haut à droite."
        : "Tape INFECTION, puis une zone dense de la ville.";
    } else if (game.infected < game.goalCount && game.zombies.length > 0) {
      const armed = game.copCount + game.swatCount;
      text = game.tutorial
        ? `3. Les zombies contaminent les autres. Atteins ${Math.round(game.goal * 100)} % avant la fin.`
        : armed > 0
        ? `La police tire sur tes zombies. Atteins ${Math.round(game.goal * 100)} % vite.`
        : `Atteins ${Math.round(game.goal * 100)} % avant la fin du temps.`;
    }
  }
  els.hint.hidden = !text;
  if (text) els.hint.textContent = text;

  const showCombo = game.state === "playing" && game.combo > 1;
  els.combo.hidden = !showCombo;
  if (showCombo) {
    const mult = Math.min(3, 1 + 0.2 * (game.combo - 1));
    els.combo.textContent = `COMBO ×${mult.toFixed(1).replace(".", ",")}`;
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
      <p class="lead">Un virus. Un continent. Puis le monde entier.</p>
      <p class="wallet">Zones infectées : <b>${zones} / ${TOTAL_COUNTRIES}</b> · ADN : <b>${Save.coins}</b></p>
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
  const country = game.country;
  return `
    <div class="card ${won ? "win" : "lose"}">
      <p class="kicker">${country ? country.name + " · " + country.city : "zone"} · ${won ? "infecté" : "temps écoulé"}</p>
      <h1>${won ? "PAYS INFECTÉ" : "ÉCHEC"}</h1>
      <p class="lead">${pct} % d'infectés — objectif ${Math.round(game.goal * 100)} %.</p>
      <div class="stats">
        <div><span>Infectés</span><b>${game.infected} / ${game.totalHumans}</b></div>
        <div><span>ADN gagné</span><b>+${earned}</b></div>
        <div><span>Abattus</span><b>${game.killed}</b></div>
        <div><span>Bonus pays</span><b>${won ? "+" + (game.rewardEarned || 0) : "0"}</b></div>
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
      <p class="lead">${game.infected} infecté(s) sur ${game.goalCount} · ${formatTime(game.timeLeft)} restant</p>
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
      <p class="wallet">La horde envoyée au point d'infection : ${Save.equippedTypes().length + Save.level("horde")} zombie(s).</p>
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
});

els.infectBtn.addEventListener("click", () => {
  if (game.state === "paused") return;
  game.toggleInfection();
});

els.pause.addEventListener("click", togglePause);

els.btnLab.addEventListener("click", () => openLab(() => showContinent(openContinent)));
els.btnMenu.addEventListener("click", showTitle);
els.btnBack.addEventListener("click", () => showMap());

mapCanvas.addEventListener("pointermove", (event) => {
  const p = toWorld(mapCanvas, event);
  if (screen === "continent" && openContinent) hoverCountry = hitCountry(openContinent, p.x, p.y);
  else if (screen === "map") hoverContinent = hitContinent(p.x, p.y);
});

mapCanvas.addEventListener("pointerleave", () => {
  hoverContinent = null;
  hoverCountry = null;
});

mapCanvas.addEventListener("pointerdown", (event) => {
  const p = toWorld(mapCanvas, event);
  if (screen === "map") {
    const continent = hitContinent(p.x, p.y);
    if (continent && isContinentOpen(continent, Save.data.cleared)) showContinent(continent);
  } else if (screen === "continent" && openContinent) {
    const country = hitCountry(openContinent, p.x, p.y);
    if (country) {
      selectedCountry = country;
      renderCountryCard();
    }
  }
});

els.regionCard.addEventListener("click", (event) => {
  const button = event.target.closest("[data-country-id]");
  if (!button) return;
  const country = openContinent
    ? openContinent.countries.find((c) => c.id === button.dataset.countryId)
    : null;
  if (country) startCountry(country);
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
      showContinent(openContinent);
      break;
    case "retry":
      if (lastCountry) startCountry(lastCountry);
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
          showContinent(openContinent);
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
      showContinent(openContinent);
    } else if (screen === "continent") {
      showMap();
    } else if (screen === "map") {
      showTitle();
    }
  } else if (screen === "level") {
    if (event.key === "r" || event.key === "R") {
      if (lastCountry) startCountry(lastCountry);
      return;
    }
    if (event.key === "i" || event.key === "I") game.toggleInfection();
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
  } else if (screen === "continent" && openContinent) {
    drawContinent(mapCtx, openContinent, Save.data.cleared, hoverCountry ? hoverCountry.id : null, now / 1000);
  } else {
    drawWorld(mapCtx, Save.data.cleared, hoverContinent ? hoverContinent.id : null, now / 1000);
  }

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

showTitle();

// Mise à jour : ne fait rien dans un navigateur, agit seulement dans l'APK.
initUpdater();

// Pour déboguer depuis la console : game, Save, CONTINENTS.
window.game = game;
window.save = Save;
window.continents = CONTINENTS;
