// Sauvegarde locale : ADN, améliorations, zombies débloqués, équipe et progression.

import { UPGRADES, ZOMBIE_TYPES } from "./config.js";
import { allCountries } from "./worldmap.js";

const KEY = "infectoX.save.v2";

function blank() {
  const upgrades = {};
  for (const u of UPGRADES) upgrades[u.id] = 0;
  return {
    adn: 0,
    upgrades,
    unlocked: ZOMBIE_TYPES.filter((t) => t.starter).map((t) => t.id),
    loadout: ["walker", null, null, null],
    cleared: [],
    tutorialDone: false,
    started: false,
  };
}

export const Save = {
  data: blank(),

  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return this;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.adn !== "number") return this;

      this.data = blank();
      this.data.adn = Math.max(0, Math.floor(parsed.adn));
      this.data.tutorialDone = !!parsed.tutorialDone;
      this.data.started = !!parsed.started;

      for (const u of UPGRADES) {
        const level = parsed.upgrades ? Math.floor(parsed.upgrades[u.id] || 0) : 0;
        this.data.upgrades[u.id] = Math.min(u.max, Math.max(0, level));
      }

      if (Array.isArray(parsed.unlocked)) {
        const known = parsed.unlocked.filter((id) => ZOMBIE_TYPES.some((t) => t.id === id));
        this.data.unlocked = Array.from(new Set([...blank().unlocked, ...known]));
      }

      if (Array.isArray(parsed.loadout)) {
        const loadout = parsed.loadout.slice(0, 4).map((id) => (this.owns(id) ? id : null));
        while (loadout.length < 4) loadout.push(null);
        if (!loadout.some(Boolean)) loadout[0] = this.data.unlocked[0];
        this.data.loadout = loadout;
      }

      if (Array.isArray(parsed.cleared)) {
        const known = allCountries().map((c) => c.id);
        this.data.cleared = parsed.cleared.filter((id) => typeof id === "string" && known.includes(id));
      }
    } catch (error) {
      // Sauvegarde illisible : on repart de zéro.
    }
    return this;
  },

  persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch (error) {
      // Stockage plein ou bloqué : la partie reste en mémoire.
    }
  },

  // ---------- Argent ----------

  get coins() {
    return this.data.adn;
  },

  addCoins(amount) {
    this.data.adn = Math.max(0, this.data.adn + Math.round(amount));
    this.persist();
  },

  spend(amount) {
    if (this.data.adn < amount) return false;
    this.data.adn -= amount;
    this.persist();
    return true;
  },

  // ---------- Zombies ----------

  owns(id) {
    return this.data.unlocked.includes(id);
  },

  unlock(id) {
    const type = ZOMBIE_TYPES.find((t) => t.id === id);
    if (!type || this.owns(id)) return false;
    if (!this.spend(type.price)) return false;
    this.data.unlocked.push(id);
    this.persist();
    return true;
  },

  equip(id) {
    if (!this.owns(id)) return false;
    const slot = this.data.loadout.indexOf(null);
    if (slot === -1) return false;
    this.data.loadout[slot] = id;
    this.persist();
    return true;
  },

  unequip(slot) {
    const equipped = this.data.loadout.filter(Boolean);
    if (equipped.length <= 1) return false;
    if (!this.data.loadout[slot]) return false;
    this.data.loadout[slot] = null;
    this.persist();
    return true;
  },

  equipped() {
    return this.data.loadout.filter(Boolean);
  },

  equippedTypes() {
    return this.equipped()
      .map((id) => ZOMBIE_TYPES.find((t) => t.id === id))
      .filter(Boolean);
  },

  // ---------- Améliorations ----------

  level(id) {
    return this.data.upgrades[id] || 0;
  },

  price(upgrade) {
    return Math.round(upgrade.cost * Math.pow(upgrade.step, this.level(upgrade.id)));
  },

  maxed(upgrade) {
    return this.level(upgrade.id) >= upgrade.max;
  },

  buy(id) {
    const upgrade = UPGRADES.find((u) => u.id === id);
    if (!upgrade || this.maxed(upgrade)) return false;
    if (!this.spend(this.price(upgrade))) return false;
    this.data.upgrades[upgrade.id] += 1;
    this.persist();
    return true;
  },

  // ---------- Progression ----------

  isCleared(regionId) {
    return this.data.cleared.includes(regionId);
  },

  clearRegion(regionId) {
    if (!this.isCleared(regionId)) {
      this.data.cleared.push(regionId);
      this.persist();
    }
  },

  reset() {
    this.data = blank();
    this.persist();
  },
};

Save.load();
