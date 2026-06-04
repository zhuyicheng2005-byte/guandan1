import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateExpectedScore,
  calculateMarginBonus,
  calculateConfidence,
  applyMatchResult,
} from '../rating.js';

function createPlayer(id, rating = 1000, gamesPlayed = 0, recentDeltas = []) {
  return {
    id,
    name: id,
    rating,
    confidence: 0,
    gamesPlayed,
    wins: 0,
    recentDeltas,
  };
}

test('expected score is 0.5 for equal team ratings', () => {
  const expected = calculateExpectedScore(2000, 2000);

  assert.equal(expected, 0.5);
});

test('stronger team has higher expected score', () => {
  const expected = calculateExpectedScore(2200, 1800);

  assert.ok(expected > 0.5);
  assert.ok(expected < 1);
});

test('margin bonus grows with margin ratio but stays capped', () => {
  const small = calculateMarginBonus(0.2);
  const large = calculateMarginBonus(0.8);
  const capped = calculateMarginBonus(10);

  assert.ok(large > small);
  assert.equal(capped, calculateMarginBonus(1));
});

test('winning team gains rating and losing team loses rating', () => {
  const players = [
    createPlayer('A1'),
    createPlayer('A2'),
    createPlayer('B1'),
    createPlayer('B2'),
    createPlayer('S1'),
    createPlayer('S2'),
  ];

  const result = applyMatchResult({
    players,
    teamA: ['A1', 'A2'],
    teamB: ['B1', 'B2'],
    winner: 'A',
    marginRatio: 0.3,
  });

  assert.ok(result.playersById.A1.rating > 1000);
  assert.ok(result.playersById.A2.rating > 1000);
  assert.ok(result.playersById.B1.rating < 1000);
  assert.ok(result.playersById.B2.rating < 1000);
});

test('upset win causes larger rating swing than expected win', () => {
  const favoritePlayers = [
    createPlayer('A1', 1100),
    createPlayer('A2', 1100),
    createPlayer('B1', 900),
    createPlayer('B2', 900),
  ];

  const expectedWin = applyMatchResult({
    players: favoritePlayers,
    teamA: ['A1', 'A2'],
    teamB: ['B1', 'B2'],
    winner: 'A',
    marginRatio: 0.3,
  });

  const upsetWin = applyMatchResult({
    players: favoritePlayers,
    teamA: ['A1', 'A2'],
    teamB: ['B1', 'B2'],
    winner: 'B',
    marginRatio: 0.3,
  });

  const expectedSwing = Math.abs(expectedWin.ratingChanges.B1);
  const upsetSwing = Math.abs(upsetWin.ratingChanges.B1);

  assert.ok(upsetSwing > expectedSwing);
});

test('inactive players remain unchanged', () => {
  const players = [
    createPlayer('A1'),
    createPlayer('A2'),
    createPlayer('B1'),
    createPlayer('B2'),
    createPlayer('S1', 1030, 4),
    createPlayer('S2', 970, 2),
  ];

  const result = applyMatchResult({
    players,
    teamA: ['A1', 'A2'],
    teamB: ['B1', 'B2'],
    winner: 'A',
    marginRatio: 0.3,
  });

  assert.equal(result.playersById.S1.rating, 1030);
  assert.equal(result.playersById.S1.gamesPlayed, 4);
  assert.equal(result.playersById.S2.rating, 970);
  assert.equal(result.playersById.S2.gamesPlayed, 2);
});

test('confidence increases with games played', () => {
  const low = calculateConfidence(1, [12]);
  const high = calculateConfidence(12, [4, 3, 2, 5, 6]);

  assert.ok(high > low);
  assert.ok(high <= 100);
});
