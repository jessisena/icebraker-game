import { GROUP_FORMATS, groupCards } from '../assets/groupCards'
import { countAnswers } from './scoring'

/**
 * Picks the group-card format for a round; formats rotate in `GROUP_FORMATS` order.
 *
 * Args:
 *   round: 1-based round number.
 *
 * Returns:
 *   One of `GROUP_FORMATS`.
 */
export function formatForRound(round) {
  const count = GROUP_FORMATS.length
  const index = (((round - 1) % count) + count) % count
  return GROUP_FORMATS[index]
}

/**
 * Tells whether a finished round is still waiting for its group card.
 *
 * Args:
 *   ratings: Object mapping player names to arrays of `RatingEntry`.
 *   playerCount: Number of players; each answers once per round.
 *   groupCardsState: `GroupCardsState`; only `played` is read.
 *
 * Returns:
 *   True when more rounds are complete than group cards have been played.
 */
export function shouldShowGroupCard(ratings, playerCount, groupCardsState) {
  if (playerCount < 1) return false
  const finishedRounds = Math.floor(countAnswers(ratings) / playerCount)
  return finishedRounds > (groupCardsState?.played ?? 0)
}

/** A fresh copy of the full group-card deck, keyed by format. */
export function initialGroupPool() {
  return Object.fromEntries(GROUP_FORMATS.map((format) => [format, [...groupCards[format]]]))
}

/**
 * Draws a random card of one format without repeats.
 *
 * Args:
 *   pool: Remaining cards keyed by format, as from `initialGroupPool`. Not mutated.
 *   format: One of `GROUP_FORMATS`. An empty or missing pool for it is refilled from the deck.
 *   random: Returns a number in [0, 1); defaults to `Math.random`.
 *
 * Returns:
 *   `{ card, pool }`, where `pool` is a new pool without the drawn card.
 *
 * Raises:
 *   Error: If `format` is not one of `GROUP_FORMATS`.
 */
export function drawGroupCard(pool, format, random = Math.random) {
  if (!GROUP_FORMATS.includes(format)) {
    throw new Error(
      `Unknown group-card format "${format}"; expected one of ${GROUP_FORMATS.join(', ')}`
    )
  }
  const remaining = pool?.[format]?.length ? pool[format] : groupCards[format]
  const index = Math.floor(random() * remaining.length)
  return {
    card: remaining[index],
    pool: { ...pool, [format]: remaining.filter((_, i) => i !== index) },
  }
}
