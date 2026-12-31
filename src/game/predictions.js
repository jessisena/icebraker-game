import { ENTRY_KIND } from '../data/ratings'

/* Categories where a guess makes no sense: music trivia and improv */
export const PREDICTION_EXCLUDED = ['decadesTape', 'absurdista']

const PLAYER_COUNT = 2
const WINDOW_SIZE = 2
const FIRST_ROUND = 2

function randomRoundInWindow(windowIndex, rounds, random) {
  const start = FIRST_ROUND + windowIndex * WINDOW_SIZE
  const end = Math.min(start + WINDOW_SIZE - 1, rounds)
  return start + Math.floor(random() * (end - start + 1))
}

/**
 * Picks the turns on which each Couples player guesses their partner's answer.
 *
 * Each player guesses `Math.floor(rounds / 2)` times, once per 2-round window starting at round 2
 * (window k covers rounds 2+2k to min(3+2k, rounds)). The slot is the turn in the picked round
 * where the partner answers.
 *
 * Args:
 *   players: Roster array of `{ name }` objects in turn order. Must have exactly 2 entries.
 *   rounds: Number of rounds in the game.
 *   random: Function returning a number in [0, 1). Defaults to `Math.random`.
 *
 * Returns:
 *   A `PredictionSchedule` keyed by guesser name, each list of 0-based turn indexes ascending.
 *
 * Raises:
 *   Error: When `players` does not have exactly 2 entries.
 */
export function schedulePredictions(players, rounds, random = Math.random) {
  if (players?.length !== PLAYER_COUNT) {
    throw new Error(
      `schedulePredictions needs exactly ${PLAYER_COUNT} players (Couples mode), ` +
        `got ${players?.length ?? 'none'}`
    )
  }
  const guessesPerPlayer = Math.floor(rounds / 2)
  return Object.fromEntries(
    players.map((guesser, guesserIndex) => {
      const partnerIndex = 1 - guesserIndex
      const slots = Array.from({ length: guessesPerPlayer }, (_, windowIndex) => {
        const round = randomRoundInWindow(windowIndex, rounds, random)
        return (round - 1) * PLAYER_COUNT + partnerIndex
      })
      return [guesser.name, slots.sort((a, b) => a - b)]
    })
  )
}

/**
 * Says whether the guesser should make a prediction on this turn.
 *
 * A guess is used once the guesser has a `prediction` entry for it, so a guess whose question
 * was left, or that was interrupted by a reload, comes up again on a later turn. A due guess
 * that lands on an excluded category carries over to the next turn that qualifies.
 *
 * Args:
 *   schedule: The `PredictionSchedule`, or null/undefined when the game has none.
 *   ratings: Object mapping player names to arrays of `RatingEntry`.
 *   guesser: Name of the player who would guess (the partner of the one answering).
 *   turnIndex: 0-based index of the current turn (see `countAnswers`).
 *   category: Real category key of the question being asked.
 *
 * Returns:
 *   True when the guesser's next unused slot is at or before `turnIndex` and the category allows
 *   guesses.
 */
export function predictionDue({ schedule, ratings, guesser, turnIndex, category }) {
  const slots = schedule?.[guesser]
  if (!slots) return false
  const used = (ratings?.[guesser] ?? []).filter((e) => e.kind === ENTRY_KIND.prediction).length
  return used < slots.length && slots[used] <= turnIndex && !PREDICTION_EXCLUDED.includes(category)
}
