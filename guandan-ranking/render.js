function confidenceClass(confidence) {
  if (confidence >= 70) {
    return 'badge badge-high';
  }
  if (confidence >= 40) {
    return 'badge badge-mid';
  }
  return 'badge badge-low';
}

function formatDelta(delta) {
  const sign = delta >= 0 ? '+' : '';
  return `${sign}${delta.toFixed(2)}`;
}

export function renderLeaderboard(players, selectedPlayerId) {
  const rows = players
    .map((player, index) => {
      const winRate = player.gamesPlayed === 0 ? '—' : `${Math.round((player.wins / player.gamesPlayed) * 100)}%`;
      const selected = selectedPlayerId === player.id ? ' style="font-weight:700"' : '';
      return `
        <tr>
          <td>${index + 1}</td>
          <td><button class="player-button" data-player-id="${player.id}"${selected}>${player.name}</button></td>
          <td>${player.rating.toFixed(2)}</td>
          <td><span class="${confidenceClass(player.confidence)}">${player.confidence}</span></td>
          <td>${player.gamesPlayed}</td>
          <td>${winRate}</td>
          <td>${player.recentDeltas.length === 0 ? '—' : player.recentDeltas.slice(-3).map((delta) => delta.toFixed(1)).join(' / ')}</td>
        </tr>
      `;
    })
    .join('');

  return `
    <table class="table">
      <thead>
        <tr>
          <th>排名</th>
          <th>选手</th>
          <th>实力分</th>
          <th>可信度</th>
          <th>场次</th>
          <th>胜率</th>
          <th>最近波动</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

export function renderHistory(matches, playersById) {
  if (matches.length === 0) {
    return '<div class="empty-state">还没有记录。先录入一场对局试试看。</div>';
  }

  return `
    <div class="history-list">
      ${matches
        .slice()
        .reverse()
        .map((match) => {
          const winnerLabel = match.winner === 'A' ? 'Team A' : 'Team B';
          return `
            <article class="history-card">
              <div class="history-top">
                <strong>${winnerLabel} 获胜</strong>
                <span class="history-meta">${new Date(match.playedAt).toLocaleString('zh-CN')}</span>
              </div>
              <div class="history-teams">
                <div>Team A：${match.teamA.map((id) => playersById[id]?.name || id).join(' / ')}</div>
                <div>Team B：${match.teamB.map((id) => playersById[id]?.name || id).join(' / ')}</div>
                <div class="history-meta">分差比例：${match.marginRatio}</div>
              </div>
              <div class="history-changes">
                ${Object.entries(match.ratingChanges)
                  .map(([playerId, delta]) => `<span class="delta-chip">${playersById[playerId]?.name || playerId} ${formatDelta(delta)}</span>`)
                  .join('')}
              </div>
              <div class="card-actions">
                <button class="secondary-button" data-edit-match="${match.id}">编辑</button>
                <button class="danger-button" data-delete-match="${match.id}">删除</button>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

export function renderPlayerDetail(player, matches) {
  if (!player) {
    return '<div class="empty-state">点击排行榜中的选手查看详情。</div>';
  }

  const playerMatches = matches.filter(
    (match) => match.teamA.includes(player.id) || match.teamB.includes(player.id),
  );
  const winRate = player.gamesPlayed === 0 ? '—' : `${Math.round((player.wins / player.gamesPlayed) * 100)}%`;

  return `
    <div class="detail-grid">
      <div class="detail-card"><span class="eyebrow">Rating</span><strong>${player.rating.toFixed(2)}</strong></div>
      <div class="detail-card"><span class="eyebrow">Confidence</span><strong>${player.confidence}</strong></div>
      <div class="detail-card"><span class="eyebrow">Games</span><strong>${player.gamesPlayed}</strong></div>
      <div class="detail-card"><span class="eyebrow">Win Rate</span><strong>${winRate}</strong></div>
    </div>
    <div class="detail-card">
      <span class="eyebrow">Recent matches</span>
      <div style="margin-top:10px; display:grid; gap:8px;">
        ${playerMatches.length === 0 ? '<div class="empty-state">暂无对局。</div>' : playerMatches.slice(-5).reverse().map((match) => {
          const delta = match.ratingChanges[player.id] ?? 0;
          return `<div>${new Date(match.playedAt).toLocaleDateString('zh-CN')} · ${match.winner === 'A' ? 'A胜' : 'B胜'} · ${formatDelta(delta)}</div>`;
        }).join('')}
      </div>
    </div>
  `;
}
