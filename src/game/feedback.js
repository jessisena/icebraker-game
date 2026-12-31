function soleLeader(ranked) {
  const [first, second] = ranked
  return first.total > second.total ? first.name : null
}

function findTotal(ranked, playerName, label) {
  const entry = ranked.find((p) => p.name === playerName)
  if (!entry) {
    throw new Error(`feedbackMessage: player "${playerName}" is missing from the ${label} ranking`)
  }
  return entry.total
}

/**
 * Picks the toast message shown after the group votes on a player's answer.
 *
 * Args:
 *   prevRanked: `rankPlayers` output before the vote.
 *   nextRanked: `rankPlayers` output after the vote.
 *   playerName: Name of the player whose answer was rated.
 *   mode: Game mode. Couples never gets lead callouts.
 *
 * Returns:
 *   `{ key, params }` where `key` is a full i18n key under `feedback.` and
 *   `params` holds its interpolation values (`name`, plus `count` or `points`).
 *
 * Raises:
 *   Error: If either ranking has fewer than 2 players or lacks `playerName`.
 */
export function feedbackMessage(prevRanked, nextRanked, playerName, mode) {
  if (prevRanked.length < 2 || nextRanked.length < 2) {
    throw new Error(
      `feedbackMessage: rankings need at least 2 players to rate "${playerName}", ` +
        `got ${prevRanked.length} before and ${nextRanked.length} after`
    )
  }
  const points =
    findTotal(nextRanked, playerName, 'next') - findTotal(prevRanked, playerName, 'prev')

  if (points === 0) {
    return { key: 'feedback.zero', params: { name: playerName } }
  }

  const leaderNow = soleLeader(nextRanked)
  const tookLead = leaderNow === playerName && soleLeader(prevRanked) !== playerName
  if (mode !== 'couples' && tookLead) {
    return { key: 'feedback.takesLead', params: { name: playerName, points } }
  }

  return { key: 'feedback.points', params: { name: playerName, count: points } }
}
