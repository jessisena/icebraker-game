/* Group consensus vote values; also the 2/1/0 scale for predictions and the group-card win */
export const RATING = { good: 2, neutral: 1, bad: 0 }

/* What earned a rating entry: an answered question, a Couples guess, or a group-card win */
export const ENTRY_KIND = { answer: 'answer', prediction: 'prediction', group: 'group' }

/* Game length choices, in rounds; every player answers once per round */
export const ROUND_OPTIONS = [3, 5, 8]
export const DEFAULT_ROUNDS = 5

/* Bump when the persisted localStorage shape changes; useGame clears stale ratings */
export const STORAGE_VERSION = 3

/**
 * One scored event, stored in order in `playerRatings[playerName]`.
 *
 * @typedef {Object} RatingEntry
 * @property {number} value - Points earned: a `RATING` value.
 * @property {string} category - The question's real category key (never `'all'`). For a group
 *   entry, the group-card format.
 * @property {string|null} questionId - `questionKey()` of the question (see `src/game/pool.js`),
 *   or the group card's id.
 * @property {'answer'|'prediction'|'group'} kind - One of `ENTRY_KIND`.
 */

/**
 * Group-card progress, persisted as `gameGroupCards`.
 *
 * @typedef {Object} GroupCardsState
 * @property {number} played - Group cards finished this game, skipped ones included.
 * @property {Object<string, number>} mostLikely - "Who among us" picks per player name.
 */

/**
 * Couples prediction slots, persisted as `gamePredictions`: for each player name, the earliest
 * turn index (0-based, counted in answers across all players) each of their guesses may happen on.
 *
 * @typedef {Object<string, number[]>} PredictionSchedule
 */
