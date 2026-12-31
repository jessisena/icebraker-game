import { describe, it, expect } from 'vitest'
import { ENTRY_KIND, RATING } from '../data/ratings'
import { PREDICTION_EXCLUDED, predictionDue, schedulePredictions } from './predictions'

const PLAYERS = [{ name: 'Ana' }, { name: 'Sam' }]
const roundOf = (turnIndex) => Math.floor(turnIndex / 2) + 1
const answererOf = (turnIndex) => turnIndex % 2

function seeded(seed) {
  let state = seed
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648
    return state / 2147483648
  }
}

const SEEDS = Array.from({ length: 50 }, (_, i) => i + 1)

describe('schedulePredictions', () => {
  it.each([
    [3, 1],
    [5, 2],
    [8, 4],
  ])('gives each player floor(%i / 2) = %i guesses', (rounds, count) => {
    const schedule = schedulePredictions(PLAYERS, rounds)

    expect(Object.keys(schedule)).toEqual(['Ana', 'Sam'])
    expect(schedule.Ana).toHaveLength(count)
    expect(schedule.Sam).toHaveLength(count)
  })

  it.each(SEEDS)('never schedules round 1 and stays on the partner turns (seed %i)', (seed) => {
    const schedule = schedulePredictions(PLAYERS, 8, seeded(seed))

    PLAYERS.forEach(({ name }, guesserIndex) => {
      schedule[name].forEach((slot) => {
        expect(roundOf(slot)).toBeGreaterThanOrEqual(2)
        expect(roundOf(slot)).toBeLessThanOrEqual(8)
        expect(answererOf(slot)).toBe(1 - guesserIndex)
      })
    })
  })

  it.each([3, 5, 8])('puts slot k inside window k for %i rounds', (rounds) => {
    SEEDS.forEach((seed) => {
      const schedule = schedulePredictions(PLAYERS, rounds, seeded(seed))

      Object.values(schedule).forEach((slots) => {
        slots.forEach((slot, k) => {
          expect(roundOf(slot)).toBeGreaterThanOrEqual(2 + 2 * k)
          expect(roundOf(slot)).toBeLessThanOrEqual(Math.min(3 + 2 * k, rounds))
        })
      })
    })
  })

  it('returns slots sorted ascending', () => {
    const schedule = schedulePredictions(PLAYERS, 8, seeded(7))

    Object.values(schedule).forEach((slots) => {
      expect(slots).toEqual([...slots].sort((a, b) => a - b))
    })
  })

  it('is deterministic with an injected random', () => {
    expect(schedulePredictions(PLAYERS, 5, () => 0)).toEqual({ Ana: [3, 7], Sam: [2, 6] })
    expect(schedulePredictions(PLAYERS, 5, () => 0.99)).toEqual({ Ana: [5, 9], Sam: [4, 8] })
    expect(schedulePredictions(PLAYERS, 5, seeded(3))).toEqual(
      schedulePredictions(PLAYERS, 5, seeded(3))
    )
  })

  it('uses the single round of a short last window', () => {
    expect(schedulePredictions(PLAYERS, 8, () => 0.99).Ana).toEqual([5, 9, 13, 15])
  })

  it.each([[[]], [[{ name: 'Ana' }]], [[{ name: 'A' }, { name: 'B' }, { name: 'C' }]], [null]])(
    'throws unless there are exactly 2 players (%j)',
    (players) => {
      expect(() => schedulePredictions(players, 5)).toThrow(/exactly 2 players/)
    }
  )
})

describe('predictionDue', () => {
  const schedule = { Ana: [3, 7], Sam: [2, 6] }
  const guess = {
    value: RATING.good,
    category: 'spark',
    questionId: 'q1',
    kind: ENTRY_KIND.prediction,
  }
  const answer = {
    value: RATING.good,
    category: 'spark',
    questionId: 'q2',
    kind: ENTRY_KIND.answer,
  }
  const due = (overrides) =>
    predictionDue({
      schedule,
      ratings: {},
      guesser: 'Ana',
      turnIndex: 3,
      category: 'spark',
      ...overrides,
    })

  it('is due on the slot turn', () => {
    expect(due()).toBe(true)
  })

  it('is not due before the slot', () => {
    expect(due({ turnIndex: 1 })).toBe(false)
  })

  it.each(PREDICTION_EXCLUDED)('is not due on the excluded category %s', (category) => {
    expect(due({ category })).toBe(false)
  })

  it('carries over to a later turn after the slot', () => {
    expect(due({ turnIndex: 5 })).toBe(true)
  })

  it('moves to the next slot once a guess is used', () => {
    const ratings = { Ana: [answer, guess] }

    expect(due({ ratings, turnIndex: 5 })).toBe(false)
    expect(due({ ratings, turnIndex: 7 })).toBe(true)
  })

  it('ignores answer entries when counting used guesses', () => {
    expect(due({ ratings: { Ana: [answer, answer] } })).toBe(true)
  })

  it('is not due once every slot is used', () => {
    expect(due({ ratings: { Ana: [guess, guess] }, turnIndex: 20 })).toBe(false)
  })

  it('is false without a schedule or for an unknown guesser', () => {
    expect(due({ schedule: null })).toBe(false)
    expect(due({ schedule: undefined })).toBe(false)
    expect(due({ guesser: 'Zoe' })).toBe(false)
  })
})
