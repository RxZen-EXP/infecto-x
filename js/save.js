// Sauvegarde locale : argent et améliorations du labo, gardés entre deux parties.

import { UPGRADES } from "./config.js";

const KEY = "infectoX.save.v1";

function blank() {
  const upgrades = {};
  for (const u of UPGRADES) upgrades[u.id] = 0;
  return { coins: 0, upgrades };
}

export const Save = {
  data: blank(),

  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return this;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.coins !== "number") return this;
      this.data = blank();
      this.data.coins = Math.max(0, Math.floor(parsed.coins));
      for (const u of UPGRADES) {
        const level = parsed.upgrades ? Math.floor(parsed.upgrades[u.id] || 0) : 0;
        this.data.upgrades[u.id] = Math.min(u.max, Math.max(0, level));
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
      // Stockage plein ou bloqué : l'argent reste seulement en mémoire.
    }
  },

  get coins() {
    return this.data.coins;
  },

  level(id) {
    return this.data.upgrades[id] || 0;
  },

  addCoins(amount) {
    this.data.coins = Math.max(0, this.data.coins + Math.round(amount));
    this.persist();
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
    const price = this.price(upgrade);
    if (this.data.coins < price) return false;
    this.data.coins -= price;
    this.data.upgrades[upgrade.id] += 1;
    this.persist();
    return true;
  },
};

Save.load();
