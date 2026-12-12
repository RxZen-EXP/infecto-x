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
    hp: 100,
    walkSpeed: 18,
    chaseSpeed: 66,
    biteTime: 0.9,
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
    hp: 78,
    walkSpeed: 30,
    chaseSpeed: 108,
    biteTime: 0.6,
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
    hp: 70,
    walkSpeed: 26,
    chaseSpeed: 58,
    biteTime: 0.95,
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
    hp: 320,
    walkSpeed: 14,
    chaseSpeed: 60,
    biteTime: 1.5,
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
    hp: 84,
    walkSpeed: 34,
    chaseSpeed: 132,
    biteTime: 0.45,
    desc: "La terreur du labo. Personne ne la sème.",
    skins: ["#c9ef9f", "#bde58f", "#d3f5ac"],
    shirts: ["#6b2f3b", "#5c2f4a", "#3b3b6b"],
  },
];

// Améliorations permanentes achetées dans le labo.
export const UPGRADES = [
  { id: "horde", name: "Horde", desc: "+1 zombie au point d'infection", max: 3, cost: 150, step: 1.5 },
  { id: "jaw", name: "Mâchoires", desc: "-7 % sur le temps de morsure", max: 5, cost: 120, step: 1.45 },
  { id: "fury", name: "Furie", desc: "+5 % de vitesse pour les zombies", max: 5, cost: 130, step: 1.45 },
  { id: "contagion", name: "Contagion", desc: "+15 % de rayon d'infection", max: 3, cost: 200, step: 1.6 },
];

// Humains armés : la police et le SWAT tirent sur les zombies.
// Ils ont peu de balles, puis ils fuient comme les civils.
export const ARMED = {
  cop: {
    name: "Police",
    range: 240,
    interval: 1.5,
    damage: 38,
    ammo: 9,
    accuracy: 0.8,
    color: "#33557f",
    hat: "#1d3557",
  },
  swat: {
    name: "SWAT",
    range: 300,
    interval: 0.62,
    damage: 22,
    ammo: 24,
    accuracy: 0.78,
    color: "#2b3138",
    hat: "#20262c",
  },
};

export const CONFIG = {
  // Valeurs par défaut d'une zone ; la carte du monde les remplace.
  level: {
    population: 30,
    timeLimit: 75,
    goal: 0.6,
  },

  human: {
    r: 8,
    walkSpeed: 34,
    fleeSpeed: 50,
    panicRadius: 150,
  },

  zombie: {
    sightRadius: 320,
  },

  // Le seul pouvoir du joueur : une infection par zone.
  infection: {
    radius: 95,
  },

  // Plus le pays est peuplé, plus il y a de policiers et de SWAT.
  police: {
    minCops: 2,
    copRatio: 10,
    threatPop: 240,
    threatFrom: 24,
    swatFrom: 90,
    swatRatio: 4,
  },

  combo: {
    window: 2.2,
    max: 3,
    step: 0.2,
  },
};
