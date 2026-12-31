import { describe, it, expect } from 'vitest'
import { GROUP_FORMATS, groupCards } from '../assets/groupCards'
import { ENTRY_KIND } from '../data/ratings'
import { drawGroupCard, formatForRound, initialGroupPool, shouldShowGroupCard } from './groupCards'

const answer = { value: 2, category: 'spark', questionId: 'spark-1', kind: ENTRY_KIND.answer }
const group = { value: 2, category: 'roundOf', questionId: 'round-1', kind: ENTRY_KIND.group }

function ratingsWith(answersPerPlayer) {
  return Object.fromEntries(
    Object.entries(answersPerPlayer).map(([name, n]) => [name, Array(n).fill(answer)])
  )
}

describe('formatForRound', () => {
  it.each([
    [1, 'whoAmongUs'],
    [2, 'wouldYouRather'],
    [3, 'roundOf'],
    [4, 'whoAmongUs'],
    [5, 'wouldYouRather'],
    [6, 'roundOf'],
    [7, 'whoAmongUs'],
  ])('round %i plays %s', (round, format) => {
    expect(formatForRound(round)).toBe(format)
  })
})

describe('shouldShowGroupCard', () => {
  const none = { played: 0, mostLikely: {} }

  it('is false before anyone has answered', () => {
    expect(shouldShowGroupCard({}, 3, none)).toBe(false)
  })

  it('is false mid-round', () => {
    expect(shouldShowGroupCard(ratingsWith({ A: 1, B: 1, C: 0 }), 3, none)).toBe(false)
  })

  it('is true at the exact end of a round', () => {
    expect(shouldShowGroupCard(ratingsWith({ A: 1, B: 1, C: 1 }), 3, none)).toBe(true)
  })

  it('is false once that round has had its card', () => {
    const state = { played: 1, mostLikely: {} }
    expect(shouldShowGroupCard(ratingsWith({ A: 1, B: 1, C: 1 }), 3, state)).toBe(false)
  })

  it('is true again at the end of the next round', () => {
    const state = { played: 1, mostLikely: {} }
    expect(shouldShowGroupCard(ratingsWith({ A: 2, B: 2 }), 2, state)).toBe(true)
  })

  it('does not count group-card wins as answers', () => {
    const ratings = { A: [answer, group], B: [] }
    expect(shouldShowGroupCard(ratings, 2, none)).toBe(false)
  })

  it('is false with no players', () => {
    expect(shouldShowGroupCard(ratingsWith({ A: 3 }), 0, none)).toBe(false)
  })
})

describe('drawGroupCard', () => {
  it('draws the card the random number points at and removes it', () => {
    const pool = initialGroupPool()
    const { card, pool: next } = drawGroupCard(pool, 'roundOf', () => 0)

    expect(card).toBe(groupCards.roundOf[0])
    expect(next.roundOf).toHaveLength(29)
    expect(next.roundOf).not.toContain(card)
  })

  it('uses the injected random to pick the index', () => {
    const { card } = drawGroupCard(initialGroupPool(), 'whoAmongUs', () => 0.999)

    expect(card).toBe(groupCards.whoAmongUs[29])
  })

  it('never repeats a card until the format runs out', () => {
    let pool = initialGroupPool()
    const seen = new Set()
    for (let i = 0; i < 30; i++) {
      const result = drawGroupCard(pool, 'wouldYouRather')
      seen.add(result.card.id)
      pool = result.pool
    }

    expect(seen.size).toBe(30)
    expect(pool.wouldYouRather).toHaveLength(0)
  })

  it('refills an empty format from the full deck', () => {
    const pool = { ...initialGroupPool(), roundOf: [] }
    const { card, pool: next } = drawGroupCard(pool, 'roundOf', () => 0)

    expect(card).toBe(groupCards.roundOf[0])
    expect(next.roundOf).toHaveLength(29)
  })

  it('refills a format missing from the pool', () => {
    const { pool: next } = drawGroupCard({}, 'whoAmongUs', () => 0)

    expect(next.whoAmongUs).toHaveLength(29)
  })

  it('leaves other formats untouched', () => {
    const pool = initialGroupPool()
    const { pool: next } = drawGroupCard(pool, 'roundOf', () => 0)

    expect(next.whoAmongUs).toBe(pool.whoAmongUs)
    expect(next.wouldYouRather).toBe(pool.wouldYouRather)
  })

  it('does not mutate the pool it is given or the deck', () => {
    const pool = initialGroupPool()
    const before = structuredClone(pool)
    drawGroupCard(pool, 'roundOf', () => 0.5)
    drawGroupCard({ ...pool, roundOf: [] }, 'roundOf', () => 0.5)

    expect(pool).toEqual(before)
    expect(groupCards.roundOf).toHaveLength(30)
  })

  it('throws on an unknown format', () => {
    expect(() => drawGroupCard(initialGroupPool(), 'charades')).toThrow(/charades/)
  })
})

describe('initialGroupPool', () => {
  it('returns copies, so changing one leaves the deck intact', () => {
    const pool = initialGroupPool()
    pool.roundOf.pop()

    expect(groupCards.roundOf).toHaveLength(30)
    expect(initialGroupPool().roundOf).toHaveLength(30)
  })
})

describe('group-card deck', () => {
  it('has 30 cards per format and nothing else', () => {
    expect(Object.keys(groupCards).sort()).toEqual([...GROUP_FORMATS].sort())
    for (const format of GROUP_FORMATS) expect(groupCards[format]).toHaveLength(30)
  })

  it('has unique ids', () => {
    const ids = GROUP_FORMATS.flatMap((format) => groupCards[format].map((c) => c.id))

    expect(new Set(ids).size).toBe(ids.length)
  })

  it('has a prompt in both languages on every card', () => {
    for (const card of GROUP_FORMATS.flatMap((format) => groupCards[format])) {
      expect(card.en.q, card.id).toMatch(/\S/)
      expect(card.es.q, card.id).toMatch(/\S/)
    }
  })

  it('has a couples wording in both languages on every whoAmongUs card', () => {
    for (const card of groupCards.whoAmongUs) {
      expect(card.en.couples, card.id).toMatch(/\S/)
      expect(card.es.couples, card.id).toMatch(/\S/)
    }
  })
})
