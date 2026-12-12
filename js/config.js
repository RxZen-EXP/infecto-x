// Tous les réglages du jeu au même endroit, pour l'équilibrage.

export const WORLD = { w: 1280, h: 720 };

// Les zombies qu'on peut débloquer au labo et équiper dans l'équipe (4 slots).
export const ZOMBIE_TYPES = [
  {
    id: "walker",
    name: "Rôdeur",
    starter: true,
    price: 0,
    adn: 1,
    r: 9,
    scale: 1,
    walkSpeed: 18,
    chaseSpeed: 68,
    biteTime: 0.55,
    desc: "Le zombie de base. Lent mais efficace.",
    skins: ["#8fbf6a", "#7aa85a", "#9ccf74", "#6f9a52"],
    shirts: ["#3f4a3a", "#4a4438", "#394452", "#513b3b"],
  },
  {
    id: "runner",
    name: "Coureur",
    price: 150,
    adn: 1,
    r: 8.5,
    scale: 0.94,
    walkSpeed: 30,
    chaseSpeed: 112,
    biteTime: 0.42,
    desc: "Rapide. Il rattrape les fuyards.",
    skins: ["#b6de8c", "#a8d47e", "#c2e79b"],
    shirts: ["#5c3b3b", "#3b505c", "#4c3b5c"],
  },
  {
    id: "crawler",
    name: "Rampeur",
    price: 240,
    adn: 1,
    r: 8,
    scale: 0.78,
    walkSpeed: 26,
    chaseSpeed: 60,
    biteTime: 0.85,
    desc: "Petit et discret. Il passe partout.",
    skins: ["#9ad46f", "#87c25f", "#a9de82"],
    shirts: ["#4a3f33", "#38403a", "#3c3746"],
  },
  {
    id: "brute",
    name: "Colosse",
    price: 380,
    adn: 2,
    r: 12,
    scale: 1.5,
    walkSpeed: 14,
    chaseSpeed: 52,
    biteTime: 1.0,
    desc: "Énorme. Il écrase tout sur son passage.",
    skins: ["#6a9750", "#5f8a45", "#74a259"],
    shirts: ["#2f3830", "#3a2f2f", "#31363f"],
  },
  {
    id: "fury",
    name: "Furie",
    price: 520,
    adn: 2,
    r: 8.5,
    scale: 1,
    walkSpeed: 34,
    chaseSpeed: 136,
    biteTime: 0.3,
    desc: "La terreur du labo. Personne ne la sème.",
    skins: ["#c9ef9f", "#bde58f", "#d3f5ac"],
    shirts: ["#6b2f3b", "#5c2f4a", "#3b3b6b"],
  },
];

// Améliorations permanentes achetées dans le labo.
export const UPGRADES = [
  { id: "reserve", name: "Réserve", desc: "+2 zombies par zone", max: 4, cost: 150, step: 1.5 },
  { id: "jaw", name: "Mâchoires", desc: "-7 % sur le temps de morsure", max: 5, cost: 120, step: 1.45 },
  { id: "fury", name: "Furie", desc: "+5 % de vitesse pour les zombies", max: 5, cost: 130, step: 1.45 },
  { id: "contagion", name: "Contagion", desc: "+15 % de rayon d'infection", max: 3, cost: 200, step: 1.6 },
];

export const CONFIG = {
  // Valeurs par défaut d'une zone ; la carte du monde les remplace.
  level: {
    population: 60,
    timeLimit: 100,
    goal: 0.8,
    spawns: 5,
  },

  virus: {
    start: 0,
    max: 100,
    regen: 5,
  },

  human: {
    r: 8,
    walkSpeed: 34,
    fleeSpeed: 52,
    panicRadius: 130,
  },

  zombie: {
    sightRadius: 340,
  },

  infection: {
    radius: 105, // rayon du pouvoir d'infection
  },

  combo: {
    window: 2.2,
    max: 3,
    step: 0.2,
  },
};
