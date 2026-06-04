import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMatchRecord,
  createState,
  applyMatchToState,
  deleteMatchFromState,
  replaceMatchInState,
} from '../store.js';

function equalMatchInput(overrides = {}) {
  return {
    playedAt: '2026-06-04T10:00:00.000Z',
    teamA: ['player-1', 'player-2'],
    teamB: ['player-3', 'player-4'],
    winner: 'A',
    marginRatio: 0.3,
    ...overrides,
  };
}

test('create state seeds exactly six players with equal ratings', () => {
  const state = createState();

  assert.equal(state.players.length, 6);
  assert.ok(state.players.every((player) => player.rating === 1000));
});

test('adding a match updates players and appends history', () => {
  const state = createState();
  const match = createMatchRecord(equalMatchInput());

  const nextState = applyMatchToState(state, match);

  assert.equal(nextState.matches.length, 1);
  assert.ok(nextState.players.find((player) => player.id === 'player-1').rating > 1000);
  assert.ok(nextState.players.find((player) => player.id === 'player-5').rating === 1000);
});

test('deleting a match recomputes standings deterministically', () => {
  const state = createState();
  const first = createMatchRecord(equalMatchInput({ playedAt: '2026-06-04T10:00:00.000Z' }));
  const second = createMatchRecord(equalMatchInput({ playedAt: '2026-06-04T11:00:00.000Z', winner: 'B', marginRatio: 0.5 }));

  const withTwo = applyMatchToState(applyMatchToState(state, first), second);
  const withoutSecond = deleteMatchFromState(withTwo, second.id);

  assert.equal(withoutSecond.matches.length, 1);
  assert.deepEqual(
    withoutSecond.players.map((player) => player.rating),
    applyMatchToState(state, first).players.map((player) => player.rating),
  );
});

test('editing a historical match recomputes standings deterministically', () => {
  const state = createState();
  const first = createMatchRecord(equalMatchInput({ playedAt: '2026-06-04T10:00:00.000Z' }));
  const second = createMatchRecord(equalMatchInput({ playedAt: '2026-06-04T11:00:00.000Z', winner: 'A', marginRatio: 0.2 }));
  const withTwo = applyMatchToState(applyMatchToState(state, first), second);
  const editedSecond = { ...second, winner: 'B', marginRatio: 0.7 };

  const edited = replaceMatchInState(withTwo, editedSecond);

  assert.equal(edited.matches.length, 2);
  assert.notDeepEqual(
    edited.players.map((player) => player.rating),
    withTwo.players.map((player) => player.rating),
  );
});
