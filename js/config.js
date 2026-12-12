// Tous les réglages du jeu au même endroit, pour l'équilibrage.

export const WORLD = { w: 1280, h: 720 };

// Les zombies qu'on peut lâcher. Chacun a son prix, sa vitesse et son look.
export const ZOMBIE_TYPES = [
  {
    id: "walker",
    name: "Rôdeur",
    key: "1",
    cost: 12,
    coins: 3,
    r: 7.5,
    scale: 1,
    walkSpeed: 16,
    chaseSpeed: 64,
    biteTime: 0.5,
    desc: "Lent. Le zombie de base.",
    skins: ["#8fbf6a", "#7aa85a", "#9ccf74", "#6f9a52", "#a8d47e"],
    shirts: ["#3f4a3a", "#4a4438", "#394452", "#513b3b", "#3b4a46"],
  },
  {
    id: "runner",
    name: "Coureur",
    key: "2",
    cost: 20,
    coins: 4,
    r: 6.8,
    scale: 0.9,
    walkSpeed: 26,
    chaseSpeed: 100,
    biteTime: 0.42,
    desc: "Très rapide, mord vite.",
    skins: ["#b6de8c", "#a8d47e", "#c2e79b", "#9acb6f"],
    shirts: ["#5c3b3b", "#3b505c", "#4c3b5c", "#3b5c48"],
  },
  {
    id: "brute",
    name: "Colosse",
    key: "3",
    cost: 30,
    coins: 5,
    r: 10.5,
    scale: 1.55,
    walkSpeed: 13,
    chaseSpeed: 48,
    biteTime: 0.95,
    desc: "Énorme. Il écrase tout sur son passage.",
    skins: ["#5f8a45", "#547a3d", "#6a9750"],
    shirts: ["#2f3830", "#3a2f2f", "#31363f"],
  },
];

// Améliorations permanentes achetées dans le labo. Elles restent d'une partie à l'autre.
export const UPGRADES = [
  { id: "regen", name: "Récolte virale", desc: "+1,2 virus par seconde", max: 5, cost: 60, step: 1.4 },
  { id: "dna", name: "ADN économe", desc: "-6 % sur le coût des zombies", max: 5, cost: 75, step: 1.4 },
  { id: "jaw", name: "Mâchoires", desc: "-6 % sur le temps de morsure", max: 5, cost: 70, step: 1.4 },
  { id: "pool", name: "Réserve virale", desc: "+10 virus max, +4 au départ", max: 5, cost: 85, step: 1.4 },
];

export const CONFIG = {
  level: {
    population: 70, // humains au départ
    timeLimit: 120, // secondes
  },

  virus: {
    start: 20, // énergie de départ
    max: 100,
    regen: 5, // énergie par seconde
  },

  human: {
    r: 7,
    walkSpeed: 30,
    fleeSpeed: 47,
    panicRadius: 130,
  },

  zombie: {
    sightRadius: 340,
  },

  // Enchaîner les infections fait monter le combo : plus d'argent par morsure.
  combo: {
    window: 2.2, // secondes pour garder le combo
    max: 3, // multiplicateur maximum
    step: 0.2, // gain de multiplicateur par infection
  },
};
