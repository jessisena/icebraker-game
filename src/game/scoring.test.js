import { describe, it, expect } from 'vitest'
import { RATING, ENTRY_KIND } from '../data/ratings'
import { rankPlayers, countAnswers, currentRound } from './scoring'

const { good, neutral, bad } = RATING

const makePlayer = (name) => ({ name, avatar: 'eye', color: '#e0525e' })
const names = (ranked) => ranked.map((p) => p.name)

const answer = (value, category = 'spark') => ({
  value,
  category,
  questionId: `${category}-1`,
  kind: ENTRY_KIND.answer,
})
const prediction = (value) => ({
  value,
  category: 'spark',
  questionId: 'spark-2',
  kind: ENTRY_KIND.prediction,
})
const groupWin = () => ({
  value: 2,
  category: 'roundOf',
  questionId: 'g-1',
  kind: ENTRY_KIND.group,
})
const answers = (...values) => values.map((v) => answer(v))

describe('rankPlayers', () => {
  it('sorts players by total points descending', () => {
    const players = [makePlayer('Ana'), makePlayer('Ben'), makePlayer('Cleo')]
    const ratings = {
      Ana: answers(neutral, bad),
      Ben: answers(good, good),
      Cleo: answers(good, neutral),
    }

    const ranked = rankPlayers(players, ratings)

    expect(names(ranked)).toEqual(['Ben', 'Cleo', 'Ana'])
    expect(ranked.map((p) => p.total)).toEqual([4, 3, 1])
  })

  it('counts good, neutral and bad votes in the tally', () => {
    const ratings = { Ana: answers(good, neutral, bad, good, bad, bad) }

    const [ana] = rankPlayers([makePlayer('Ana')], ratings)

    expect(ana.tally).toEqual({ good: 2, neutral: 1, bad: 3 })
    expect(ana.turns).toBe(6)
    expect(ana.total).toBe(5)
  })

  it('adds prediction and group points to the total but not to the tally or turns', () => {
    const ratings = { Ana: [answer(neutral), prediction(good), groupWin()] }

    const [ana] = rankPlayers([makePlayer('Ana')], ratings)

    expect(ana.total).toBe(5)
    expect(ana.turns).toBe(1)
    expect(ana.tally).toEqual({ good: 0, neutral: 1, bad: 0 })
  })

  it('breaks ties with fewer answered turns, ignoring bonus entries', () => {
    const players = [makePlayer('Ana'), makePlayer('Ben')]
    const ratings = { Ana: answers(neutral, neutral), Ben: [answer(bad), groupWin()] }

    expect(names(rankPlayers(players, ratings))).toEqual(['Ben', 'Ana'])
  })

  it('gives zero totals and an empty tally to players without ratings', () => {
    const players = [makePlayer('Ana'), makePlayer('Ben')]

    const ranked = rankPlayers(players, { Ana: [] })

    for (const p of ranked) {
      expect(p.total).toBe(0)
      expect(p.turns).toBe(0)
      expect(p.tally).toEqual({ good: 0, neutral: 0, bad: 0 })
    }
    expect(names(ranked)).toEqual(['Ana', 'Ben'])
  })

  it('breaks full ties by original roster order', () => {
    const players = [makePlayer('Ana'), makePlayer('Ben'), makePlayer('Cleo')]
    const ratings = {
      Ana: answers(good, bad),
      Ben: answers(good, bad),
      Cleo: answers(neutral, neutral),
    }

    expect(names(rankPlayers(players, ratings))).toEqual(['Ana', 'Ben', 'Cleo'])
  })

  it('keeps player fields and does not mutate the inputs', () => {
    const players = [makePlayer('Ana'), makePlayer('Ben')]
    const ratings = { Ana: answers(bad), Ben: answers(good) }

    const ranked = rankPlayers(players, ratings)

    expect(ranked[0]).toMatchObject({ name: 'Ben', avatar: 'eye', color: '#e0525e' })
    expect(names(players)).toEqual(['Ana', 'Ben'])
    expect(players[0]).not.toHaveProperty('total')
  })
})

describe('countAnswers', () => {
  it('counts answers across players and skips bonus entries', () => {
    const ratings = { Ana: [answer(good), prediction(good)], Ben: [answer(bad), groupWin()] }

    expect(countAnswers(ratings)).toBe(2)
  })

  it('is zero for empty or missing ratings', () => {
    expect(countAnswers({})).toBe(0)
    expect(countAnswers(null)).toBe(0)
  })
})

describe('currentRound', () => {
  it('is round 1 before anyone answers', () => {
    expect(currentRound({ Ana: [], Ben: [] }, 2)).toBe(1)
  })

  it('stays in the round until every player has answered', () => {
    expect(currentRound({ Ana: answers(good), Ben: [] }, 2)).toBe(1)
  })

  it('moves to the next round on the exact boundary', () => {
    expect(currentRound({ Ana: answers(good), Ben: answers(bad) }, 2)).toBe(2)
  })

  it('counts rounds per player count, not per entry', () => {
    const six = Object.fromEntries(['A', 'B', 'C', 'D', 'E', 'F'].map((n) => [n, answers(good)]))
    six.A.push(prediction(good), groupWin())

    expect(currentRound(six, 6)).toBe(2)
  })

  it('treats a missing roster as round 1', () => {
    expect(currentRound({}, 0)).toBe(1)
  })
})
