const DEFAULT_RATING = 1000;
const SCALE = 400;
const BASE_K = 28;
const MIN_K = 14;
const MAX_MARGIN_BONUS = 0.2;
const WIN_BASE = 0.7;
const LOSS_BASE = 0.3;
const RECENT_WINDOW = 10;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function roundRating(value) {
  return Math.round(value * 100) / 100;
}

export function calculateExpectedScore(teamRatingA, teamRatingB) {
  const exponent = (teamRatingB - teamRatingA) / SCALE;
  const expected = 1 / (1 + 10 ** exponent);
  return roundRating(expected);
}

export function calculateMarginBonus(marginRatio) {
  const boundedMargin = clamp(Number(marginRatio) || 0, 0, 1);
  return roundRating(boundedMargin * MAX_MARGIN_BONUS);
}

export function calculateConfidence(gamesPlayed, recentDeltas = []) {
  const volumeScore = Math.min(85, gamesPlayed * 7);
  if (recentDeltas.length === 0) {
    return Math.round(clamp(volumeScore, 5, 100));
  }

  const mean = recentDeltas.reduce((sum, value) => sum + value, 0) / recentDeltas.length;
  const variance = recentDeltas.reduce((sum, value) => sum + (value - mean) ** 2, 0) / recentDeltas.length;
  const volatilityPenalty = Math.min(20, Math.sqrt(variance) / 2);

  return Math.round(clamp(volumeScore - volatilityPenalty + 5, 5, 100));
}

function calculateKFactor(gamesPlayed) {
  return Math.max(MIN_K, BASE_K - Math.min(gamesPlayed, 10));
}

function buildPlayersById(players) {
  return Object.fromEntries(players.map((player) => [player.id, { ...player }]));
}

function sumTeamRating(playersById, team) {
  return team.reduce((sum, playerId) => sum + (playersById[playerId]?.rating ?? DEFAULT_RATING), 0);
}

function buildActualScore(winner, marginBonus) {
  if (winner === 'A') {
    return WIN_BASE + marginBonus;
  }
  return LOSS_BASE - marginBonus;
}

function updateRecentDeltas(player, delta) {
  const next = [...(player.recentDeltas || []), Math.abs(delta)];
  return next.slice(-RECENT_WINDOW);
}

export function applyMatchResult({ players, teamA, teamB, winner, marginRatio }) {
  const playersById = buildPlayersById(players);
  const teamRatingA = sumTeamRating(playersById, teamA);
  const teamRatingB = sumTeamRating(playersById, teamB);
  const expectedA = calculateExpectedScore(teamRatingA, teamRatingB);
  const marginBonus = calculateMarginBonus(marginRatio);
  const actualA = buildActualScore(winner, marginBonus);
  const gamesPlayedA = Math.max(...teamA.map((id) => playersById[id]?.gamesPlayed ?? 0));
  const gamesPlayedB = Math.max(...teamB.map((id) => playersById[id]?.gamesPlayed ?? 0));
  const kFactor = Math.round((calculateKFactor(gamesPlayedA) + calculateKFactor(gamesPlayedB)) / 2);
  const deltaA = roundRating(kFactor * (actualA - expectedA));
  const deltaB = roundRating(-deltaA);
  const ratingChanges = {};

  for (const playerId of teamA) {
    const player = playersById[playerId];
    player.rating = roundRating(player.rating + deltaA);
    player.gamesPlayed += 1;
    if (winner === 'A') {
      player.wins += 1;
    }
    player.recentDeltas = updateRecentDeltas(player, deltaA);
    player.confidence = calculateConfidence(player.gamesPlayed, player.recentDeltas);
    ratingChanges[playerId] = deltaA;
  }

  for (const playerId of teamB) {
    const player = playersById[playerId];
    player.rating = roundRating(player.rating + deltaB);
    player.gamesPlayed += 1;
    if (winner === 'B') {
      player.wins += 1;
    }
    player.recentDeltas = updateRecentDeltas(player, deltaB);
    player.confidence = calculateConfidence(player.gamesPlayed, player.recentDeltas);
    ratingChanges[playerId] = deltaB;
  }

  for (const player of Object.values(playersById)) {
    if (player.confidence === 0) {
      player.confidence = calculateConfidence(player.gamesPlayed, player.recentDeltas || []);
    }
  }

  return {
    expectedA,
    marginBonus,
    ratingChanges,
    playersById,
  };
}
