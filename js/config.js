// Tous les réglages du jeu au même endroit, pour l'équilibrage.

export const WORLD = { w: 1280, h: 720 };

export const CONFIG = {
  level: {
    population: 70, // humains au départ
    timeLimit: 120, // secondes
  },

  virus: {
    start: 20, // énergie de départ
    max: 100,
    regen: 5, // énergie par seconde
    zombieCost: 12,
  },

  human: {
    r: 7,
    walkSpeed: 30,
    fleeSpeed: 47,
    panicRadius: 130,
  },

  zombie: {
    r: 7.5,
    walkSpeed: 16,
    chaseSpeed: 64,
    sightRadius: 340,
    biteTime: 0.5, // secondes pour convertir un humain
  },
};
