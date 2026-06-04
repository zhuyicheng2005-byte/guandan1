import {
  createMatchRecord,
  createState,
  applyMatchToState,
  deleteMatchFromState,
  replaceMatchInState,
  loadState,
  saveState,
} from './store.js';
import { renderLeaderboard, renderHistory, renderPlayerDetail } from './render.js';

const elements = {
  leaderboard: document.getElementById('leaderboard'),
  history: document.getElementById('history'),
  playerDetail: document.getElementById('player-detail'),
  matchForm: document.getElementById('match-form'),
  playedAt: document.getElementById('played-at'),
  teamA1: document.getElementById('team-a-1'),
  teamA2: document.getElementById('team-a-2'),
  teamB1: document.getElementById('team-b-1'),
  teamB2: document.getElementById('team-b-2'),
  winner: document.getElementById('winner'),
  marginRatio: document.getElementById('margin-ratio'),
  formError: document.getElementById('form-error'),
};

let state = canUseBrowserStorage() ? loadState() : createState();
let selectedPlayerId = null;
let editingMatchId = null;

function canUseBrowserStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function playersById() {
  return Object.fromEntries(state.players.map((player) => [player.id, player]));
}

function sortedPlayers() {
  return [...state.players].sort((left, right) => right.rating - left.rating);
}

function setDefaultPlayedAt() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  elements.playedAt.value = now.toISOString().slice(0, 16);
}

function buildOptions(value) {
  return state.players
    .map((player) => `<option value="${player.id}"${player.id === value ? ' selected' : ''}>${player.name}</option>`)
    .join('');
}

function renderPlayerSelects() {
  const currentValues = [elements.teamA1.value, elements.teamA2.value, elements.teamB1.value, elements.teamB2.value];
  [elements.teamA1, elements.teamA2, elements.teamB1, elements.teamB2].forEach((select, index) => {
    const fallback = currentValues[index] || state.players[index]?.id;
    select.innerHTML = buildOptions(fallback);
    select.value = fallback;
  });
}

function resetForm() {
  editingMatchId = null;
  elements.matchForm.dataset.mode = 'create';
  elements.matchForm.querySelector('button[type="submit"]').textContent = '保存对局';
  elements.formError.textContent = '';
  setDefaultPlayedAt();
  renderPlayerSelects();
  elements.winner.value = 'A';
  elements.marginRatio.value = '0.3';
}

function validateForm() {
  const teamA = [elements.teamA1.value, elements.teamA2.value];
  const teamB = [elements.teamB1.value, elements.teamB2.value];
  const allPlayers = [...teamA, ...teamB];
  const distinctPlayers = new Set(allPlayers);
  const marginRatio = Number(elements.marginRatio.value);

  if (distinctPlayers.size !== 4) {
    return '每局必须选择 4 位不同选手。';
  }

  if (Number.isNaN(marginRatio) || marginRatio < 0 || marginRatio > 1) {
    return '分差比例必须在 0 到 1 之间。';
  }

  return '';
}

function syncState(nextState) {
  state = nextState;
  if (canUseBrowserStorage()) {
    saveState(state);
  }
  render();
}

function currentMatchInput() {
  return {
    playedAt: new Date(elements.playedAt.value).toISOString(),
    teamA: [elements.teamA1.value, elements.teamA2.value],
    teamB: [elements.teamB1.value, elements.teamB2.value],
    winner: elements.winner.value,
    marginRatio: Number(elements.marginRatio.value),
  };
}

function handleSubmit(event) {
  event.preventDefault();
  const error = validateForm();
  elements.formError.textContent = error;
  if (error) {
    return;
  }

  const payload = currentMatchInput();
  if (editingMatchId) {
    const existingMatch = state.matches.find((match) => match.id === editingMatchId);
    syncState(replaceMatchInState(state, { ...existingMatch, ...payload }));
  } else {
    syncState(applyMatchToState(state, createMatchRecord(payload)));
  }

  resetForm();
}

function handleLeaderboardClick(event) {
  const button = event.target.closest('[data-player-id]');
  if (!button) {
    return;
  }

  selectedPlayerId = button.dataset.playerId;
  render();
}

function populateFormForEdit(matchId) {
  const match = state.matches.find((entry) => entry.id === matchId);
  if (!match) {
    return;
  }

  editingMatchId = match.id;
  elements.matchForm.dataset.mode = 'edit';
  elements.matchForm.querySelector('button[type="submit"]').textContent = '保存修改';
  elements.playedAt.value = new Date(new Date(match.playedAt).getTime() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
  renderPlayerSelects();
  elements.teamA1.value = match.teamA[0];
  elements.teamA2.value = match.teamA[1];
  elements.teamB1.value = match.teamB[0];
  elements.teamB2.value = match.teamB[1];
  elements.winner.value = match.winner;
  elements.marginRatio.value = String(match.marginRatio);
  elements.formError.textContent = '正在编辑历史记录。保存后将重新计算全部排名。';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function handleHistoryClick(event) {
  const editButton = event.target.closest('[data-edit-match]');
  if (editButton) {
    populateFormForEdit(editButton.dataset.editMatch);
    return;
  }

  const deleteButton = event.target.closest('[data-delete-match]');
  if (deleteButton) {
    syncState(deleteMatchFromState(state, deleteButton.dataset.deleteMatch));
    if (editingMatchId === deleteButton.dataset.deleteMatch) {
      resetForm();
    }
  }
}

function render() {
  const sorted = sortedPlayers();
  elements.leaderboard.innerHTML = renderLeaderboard(sorted, selectedPlayerId);
  elements.history.innerHTML = renderHistory(state.matches, playersById());
  const selectedPlayer = selectedPlayerId
    ? state.players.find((player) => player.id === selectedPlayerId)
    : null;
  elements.playerDetail.innerHTML = renderPlayerDetail(selectedPlayer, state.matches);
}

function init() {
  setDefaultPlayedAt();
  renderPlayerSelects();
  render();
  elements.matchForm.addEventListener('submit', handleSubmit);
  elements.leaderboard.addEventListener('click', handleLeaderboardClick);
  elements.history.addEventListener('click', handleHistoryClick);
}

init();
