import { RATING, ENTRY_KIND } from '../data/ratings'

const isAnswer = (entry) => entry.kind === ENTRY_KIND.answer

function tallyVotes(answers) {
  return {
    good: answers.filter((e) => e.value === RATING.good).length,
    neutral: answers.filter((e) => e.value === RATING.neutral).length,
    bad: answers.filter((e) => e.value === RATING.bad).length,
  }
}

/**
 * Ranks players by total points from every rating entry.
 *
 * Args:
 *   players: Roster array of `{ name, avatar, color }` objects, in turn order.
 *   ratings: Object mapping player names to arrays of `RatingEntry`. Missing entries are treated
 *     as none.
 *
 * Returns:
 *   A new array of `{ ...player, total, tally: { good, neutral, bad }, turns }` sorted by `total`
 *   descending. `total` counts every entry; `tally` and `turns` count answers only. Ties go to the
 *   player with fewer turns, then to the player earlier in the roster (sort is stable).
 */
export function rankPlayers(players, ratings) {
  return players
    .map((player) => {
      const entries = ratings?.[player.name] ?? []
      const answers = entries.filter(isAnswer)
      return {
        ...player,
        total: entries.reduce((sum, e) => sum + e.value, 0),
        tally: tallyVotes(answers),
        turns: answers.length,
      }
    })
    .sort((a, b) => b.total - a.total || a.turns - b.turns)
}

/**
 * Counts answered questions across all players.
 *
 * Args:
 *   ratings: Object mapping player names to arrays of `RatingEntry`.
 *
 * Returns:
 *   The number of `answer` entries, which is also the 0-based index of the next turn.
 */
export function countAnswers(ratings) {
  return Object.values(ratings ?? {}).reduce(
    (sum, entries) => sum + entries.filter(isAnswer).length,
    0
  )
}

/**
 * Works out the 1-based round being played from the answers so far.
 *
 * Args:
 *   ratings: Object mapping player names to arrays of `RatingEntry`.
 *   playerCount: Number of players; each answers once per round.
 *
 * Returns:
 *   The current round. Once the last round is complete this is `rounds + 1`.
 */
export function currentRound(ratings, playerCount) {
  if (playerCount < 1) return 1
  return Math.floor(countAnswers(ratings) / playerCount) + 1
}
