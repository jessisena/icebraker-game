import { RATING, ENTRY_KIND } from '../data/ratings'
import { rankPlayers } from './scoring'

export const MAX_AWARDS = 4

const BRAVE_CATEGORIES = new Set(['heat', 'shadow'])

const entriesOf = (ratings, name) => ratings?.[name] ?? []
const answersOf = (ratings, name) =>
  entriesOf(ratings, name).filter((e) => e.kind === ENTRY_KIND.answer)

/* First player in roster order with the highest score, if that score reaches `min` */
function topPlayer(players, scoreOf, min) {
  let best = null
  let bestScore = min - 1
  for (const player of players) {
    const score = scoreOf(player.name)
    if (score > bestScore) {
      best = player.name
      bestScore = score
    }
  }
  return best
}

function longestGoodRun(answers) {
  let longest = 0
  let run = 0
  for (const answer of answers) {
    run = answer.value === RATING.good ? run + 1 : 0
    longest = Math.max(longest, run)
  }
  return longest
}

function crowdFavourite(players, ratings) {
  const goodCount = (name) => answersOf(ratings, name).filter((e) => e.value === RATING.good).length
  return topPlayer(players, goodCount, 1)
}

function onFire(players, ratings) {
  return topPlayer(players, (name) => longestGoodRun(answersOf(ratings, name)), 2)
}

function explorer(players, ratings) {
  const distinct = (name) => new Set(answersOf(ratings, name).map((e) => e.category)).size
  return topPlayer(players, distinct, 3)
}

function braveSoul(players, ratings) {
  const brave = (name) =>
    answersOf(ratings, name).filter((e) => BRAVE_CATEGORIES.has(e.category)).length
  return topPlayer(players, brave, 1)
}

function entriesBeforeLastAnswer(entries) {
  const lastAnswer = entries.findLastIndex((e) => e.kind === ENTRY_KIND.answer)
  return entries.slice(0, lastAnswer)
}

function comeback(players, ratings) {
  if (players.some((p) => answersOf(ratings, p.name).length < 2)) return null
  const before = Object.fromEntries(
    players.map((p) => [p.name, entriesBeforeLastAnswer(entriesOf(ratings, p.name))])
  )
  const rankBefore = rankPlayers(players, before).map((p) => p.name)
  const rankAfter = rankPlayers(players, ratings).map((p) => p.name)
  const climb = (name) => rankBefore.indexOf(name) - rankAfter.indexOf(name)
  return topPlayer(players, climb, 1)
}

function mindReader(players, ratings, mode) {
  if (mode !== 'couples') return null
  const predictionPoints = (name) =>
    entriesOf(ratings, name)
      .filter((e) => e.kind === ENTRY_KIND.prediction)
      .reduce((sum, e) => sum + e.value, 0)
  return topPlayer(players, predictionPoints, 1)
}

function mostLikely(players, ratings, mode, groupCards) {
  return topPlayer(players, (name) => groupCards?.mostLikely?.[name] ?? 0, 1)
}

/* Highest priority first; ties between awards for the same player follow this order too */
const AWARD_RULES = [
  ['crowdFavourite', crowdFavourite],
  ['mindReader', mindReader],
  ['mostLikely', mostLikely],
  ['braveSoul', braveSoul],
  ['onFire', onFire],
  ['explorer', explorer],
  ['comeback', comeback],
]

/* Pass 1 gives each player at most one award; pass 2 fills the free slots in priority order */
function pickSpread(candidates) {
  const picked = new Set()
  const winners = new Set()
  for (const award of candidates) {
    if (picked.size < MAX_AWARDS && !winners.has(award.playerName)) {
      picked.add(award)
      winners.add(award.playerName)
    }
  }
  for (const award of candidates) {
    if (picked.size < MAX_AWARDS) picked.add(award)
  }
  return candidates.filter((award) => picked.has(award))
}

/**
 * Picks the end-of-game awards. They are for recognition only and are worth no points.
 *
 * Args:
 *   players: Roster array of `{ name, avatar, color }` objects, in turn order. Ties on any award
 *     go to the player earliest in this order.
 *   ratings: Object mapping player names to arrays of `RatingEntry`, each in the order earned.
 *   mode: Game mode (`'couples' | 'friends' | 'team' | 'custom'`); `mindReader` is Couples only.
 *   groupCards: `GroupCardsState`, or undefined when no group cards were played.
 *
 * Returns:
 *   Up to `MAX_AWARDS` `{ key, playerName }` objects in priority order. Players without an award
 *   are served first, so recognition is spread out when possible.
 */
export function computeAwards(players, ratings, mode, groupCards) {
  const candidates = AWARD_RULES.map(([key, rule]) => ({
    key,
    playerName: rule(players, ratings, mode, groupCards),
  })).filter((award) => award.playerName !== null)
  return pickSpread(candidates)
}
