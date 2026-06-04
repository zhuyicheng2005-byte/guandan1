export const STORAGE_KEY = 'guandan-ranking-state';

export function createSeedPlayers() {
  return ['选手A', '选手B', '选手C', '选手D', '选手E', '选手F'].map((name, index) => ({
    id: `player-${index + 1}`,
    name,
    rating: 1000,
    confidence: 5,
    gamesPlayed: 0,
    wins: 0,
    recentDeltas: [],
  }));
}

export function createInitialState() {
  return {
    players: createSeedPlayers(),
    matches: [],
  };
}
