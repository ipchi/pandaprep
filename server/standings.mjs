// Competition ranks: 1, 1, 3. Equal scores keep room join order for display.
function rank(rows) {
  const sorted = [...rows].sort((a, b) => b.score - a.score || a.joinOrder - b.joinOrder);
  return sorted.map((player, index) => ({
    ...player,
    rank: 1 + sorted.filter(other => other.score > player.score).length,
    tied: sorted.some(other => other.id !== player.id && other.score === player.score),
    position: index + 1
  }));
}

export function buildStandings(room, round, closed = false) {
  const rows = room.players.map((player, joinOrder) => {
    let streak = 0, bestStreak = 0;
    for (const answer of player.answers) {
      streak = answer?.correct ? streak + 1 : 0;
      bestStreak = Math.max(bestStreak, streak);
    }
    return {
      id: player.id, name: player.name, animal: player.animal, joinOrder,
      score: player.score, roundPoints: closed ? room.gameMode === 'gold-quest' && room.goldRoundDeltas?.round === round ? room.goldRoundDeltas.players[player.id] || 0 : player.answers[round]?.points || 0 : 0,
      correct: player.answers.filter(answer => answer?.correct).length,
      percent: room.ids.length ? Math.round(player.answers.filter(answer => answer?.correct).length / room.ids.length * 100) : 0,
      bestStreak
    };
  });
  const captured = closed && room.standingsBeforeRound?.round === round ? room.standingsBeforeRound.players : null;
  // New rounds preserve the actual order before points are applied. Older saved rooms
  // can reconstruct that same order, since their roster stays fixed after starting.
  const previousStandings = captured?.length === rows.length && captured.every(player => rows.some(row => row.id === player.id))
    ? captured
    : rank(rows.map(player => ({ ...player, score: player.score - player.roundPoints })));
  const standings = rank(rows).map(player => ({ ...player, previousRank: previousStandings.find(other => other.id === player.id).rank }));
  return { standings, previousStandings };
}
