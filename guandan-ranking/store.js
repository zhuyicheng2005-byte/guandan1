import { applyMatchResult, calculateConfidence } from './rating.js';
import { createInitialState } from './seed.js';

let matchCounter = 0;

function createMatchId() {
  matchCounter += 1;
  return `match-${Date.now()}-${matchCounter}`;
}

export function createState() {
  return createInitialState();
}

export function createMatchRecord({ playedAt, teamA, teamB, winner, marginRatio }) {
  return {
    id: createMatchId(),
    playedAt,
    activePlayers: [...teamA, ...teamB],
    teamA: [...teamA],
    teamB: [...teamB],
    winner,
    marginRatio: Number(marginRatio),
    ratingChanges: {},
    snapshotAfter: {},
  };
}

function sortMatches(matches) {
  return [...matches].sort((left, right) => new Date(left.playedAt) - new Date(right.playedAt));
}

function enrichPlayers(players) {
  return players.map((player) => ({
    ...player,
    confidence: calculateConfidence(player.gamesPlayed, player.recentDeltas || []),
  }));
}

function replayMatches(matches) {
  let players = createInitialState().players;
  const computedMatches = [];

  for (const match of sortMatches(matches)) {
    const result = applyMatchResult({
      players,
      teamA: match.teamA,
      teamB: match.teamB,
      winner: match.winner,
      marginRatio: match.marginRatio,
    });

    players = Object.values(result.playersById);
    computedMatches.push({
      ...match,
      ratingChanges: result.ratingChanges,
      snapshotAfter: Object.fromEntries(
        players.map((player) => [player.id, { rating: player.rating, confidence: player.confidence }]),
      ),
    });
  }

  return {
    players: enrichPlayers(players),
    matches: computedMatches,
  };
}

export function applyMatchToState(state, match) {
  return replayMatches([...state.matches, match]);
}

export function deleteMatchFromState(state, matchId) {
  return replayMatches(state.matches.filter((match) => match.id !== matchId));
}

export function replaceMatchInState(state, updatedMatch) {
  return replayMatches(
    state.matches.map((match) => (match.id === updatedMatch.id ? updatedMatch : match)),
  );
}

export function saveState(state, storage = window.localStorage) {
  storage.setItem('guandan-ranking-state', JSON.stringify(state));
}

export function loadState(storage = window.localStorage) {
  const raw = storage.getItem('guandan-ranking-state');
  if (!raw) {
    return createState();
  }

  try {
    const parsed = JSON.parse(raw);
    return replayMatches(parsed.matches || []);
  } catch {
    return createState();
  }
}
