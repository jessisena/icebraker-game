import { describe, it, expect } from 'vitest'
import { RATING, ENTRY_KIND } from '../data/ratings'
import { computeAwards, MAX_AWARDS } from './awards'

const { good, neutral, bad } = RATING

const makePlayer = (name) => ({ name, avatar: 'eye', color: 'var(--player-1)' })
const answer = (value, category = 'spark') => ({
  value,
  category,
  questionId: null,
  kind: ENTRY_KIND.answer,
})
const prediction = (value) => ({
  value,
  category: 'spark',
  questionId: null,
  kind: ENTRY_KIND.prediction,
})
const groupWin = () => ({ value: good, category: 'roundOf', questionId: 'g1', kind: 'group' })

const ana = makePlayer('Ana')
const ben = makePlayer('Ben')
const cleo = makePlayer('Cleo')

/* Winner of one award key, or undefined when it was not given */
function winnerOf(key, players, ratings, mode = 'friends', groupCards) {
  return computeAwards(players, ratings, mode, groupCards).find((a) => a.key === key)?.playerName
}

describe('computeAwards', () => {
  it('returns no awards for empty ratings', () => {
    expect(computeAwards([ana, ben], {}, 'friends', undefined)).toEqual([])
  })

  describe('crowdFavourite', () => {
    it('goes to the player with the most good answers', () => {
      const ratings = { Ana: [answer(good)], Ben: [answer(good), answer(good)] }
      expect(winnerOf('crowdFavourite', [ana, ben], ratings)).toBe('Ben')
    })

    it('needs at least one good answer', () => {
      const ratings = { Ana: [answer(neutral)], Ben: [answer(bad)] }
      expect(winnerOf('crowdFavourite', [ana, ben], ratings)).toBeUndefined()
    })

    it('ignores good prediction and group entries', () => {
      const ratings = { Ana: [answer(good)], Ben: [prediction(good), groupWin(), groupWin()] }
      expect(winnerOf('crowdFavourite', [ana, ben], ratings)).toBe('Ana')
    })

    it('breaks ties by roster order', () => {
      const ratings = { Ana: [answer(good)], Ben: [answer(good)] }
      expect(winnerOf('crowdFavourite', [ben, ana], ratings)).toBe('Ben')
      expect(winnerOf('crowdFavourite', [ana, ben], ratings)).toBe('Ana')
    })
  })

  describe('onFire', () => {
    it('goes to the longest run of good answers', () => {
      const ratings = {
        Ana: [answer(good), answer(good), answer(bad), answer(good)],
        Ben: [answer(good), answer(good), answer(good), answer(bad)],
      }
      expect(winnerOf('onFire', [ana, ben], ratings)).toBe('Ben')
    })

    it('needs a run of at least two', () => {
      const ratings = { Ana: [answer(good), answer(bad), answer(good)] }
      expect(winnerOf('onFire', [ana], ratings)).toBeUndefined()
    })

    it('is not broken by prediction or group entries between answers', () => {
      const ratings = { Ana: [answer(good), prediction(bad), groupWin(), answer(good)] }
      expect(winnerOf('onFire', [ana], ratings)).toBe('Ana')
    })

    it('is broken by a neutral answer', () => {
      const ratings = { Ana: [answer(good), answer(neutral), answer(good)] }
      expect(winnerOf('onFire', [ana], ratings)).toBeUndefined()
    })
  })

  describe('explorer', () => {
    it('goes to the player with the most distinct categories', () => {
      const ratings = {
        Ana: [answer(bad, 'spark'), answer(bad, 'heat'), answer(bad, 'shadow')],
        Ben: ['spark', 'heat', 'shadow', 'mirror'].map((c) => answer(bad, c)),
      }
      expect(winnerOf('explorer', [ana, ben], ratings)).toBe('Ben')
    })

    it('needs at least three categories', () => {
      const ratings = { Ana: [answer(bad, 'spark'), answer(bad, 'heat'), answer(bad, 'spark')] }
      expect(winnerOf('explorer', [ana], ratings)).toBeUndefined()
    })
  })

  describe('braveSoul', () => {
    it('goes to the player with the most heat and shadow answers', () => {
      const ratings = {
        Ana: [answer(bad, 'heat'), answer(bad, 'spark')],
        Ben: [answer(bad, 'heat'), answer(bad, 'shadow')],
      }
      expect(winnerOf('braveSoul', [ana, ben], ratings)).toBe('Ben')
    })

    it('needs at least one heat or shadow answer', () => {
      const ratings = { Ana: [answer(good, 'spark')] }
      expect(winnerOf('braveSoul', [ana], ratings)).toBeUndefined()
    })
  })

  describe('comeback', () => {
    it('goes to the player who climbed in the last round', () => {
      const ratings = {
        Ana: [answer(good), answer(bad)],
        Ben: [answer(neutral), answer(bad)],
        Cleo: [answer(bad), answer(good)],
      }
      expect(winnerOf('comeback', [ana, ben, cleo], ratings)).toBe('Cleo')
    })

    it('counts a group win after the last answer as part of the last round', () => {
      const ratings = {
        Ana: [answer(good), answer(bad)],
        Ben: [answer(bad), answer(bad), groupWin(), groupWin()],
      }
      expect(winnerOf('comeback', [ana, ben], ratings)).toBe('Ben')
    })

    it('is not given when nobody climbs', () => {
      const ratings = { Ana: [answer(good), answer(good)], Ben: [answer(bad), answer(good)] }
      expect(winnerOf('comeback', [ana, ben], ratings)).toBeUndefined()
    })

    it('needs at least two answers from every player', () => {
      const ratings = { Ana: [answer(good), answer(bad)], Ben: [answer(good)] }
      expect(winnerOf('comeback', [ana, ben], ratings)).toBeUndefined()
    })
  })

  describe('mindReader', () => {
    const ratings = { Ana: [prediction(neutral)], Ben: [prediction(good), prediction(neutral)] }

    it('goes to the most prediction points in Couples', () => {
      expect(winnerOf('mindReader', [ana, ben], ratings, 'couples')).toBe('Ben')
    })

    it('is only given in Couples', () => {
      expect(winnerOf('mindReader', [ana, ben], ratings, 'friends')).toBeUndefined()
    })

    it('needs at least one prediction point', () => {
      const missed = { Ana: [prediction(bad)], Ben: [prediction(bad)] }
      expect(winnerOf('mindReader', [ana, ben], missed, 'couples')).toBeUndefined()
    })
  })

  describe('mostLikely', () => {
    it('goes to the most "who among us" picks', () => {
      const groupCards = { played: 3, mostLikely: { Ana: 1, Ben: 2 } }
      expect(winnerOf('mostLikely', [ana, ben], {}, 'friends', groupCards)).toBe('Ben')
    })

    it('needs at least one pick', () => {
      const groupCards = { played: 1, mostLikely: { Ana: 0 } }
      expect(winnerOf('mostLikely', [ana, ben], {}, 'friends', groupCards)).toBeUndefined()
    })

    it('is not given when groupCards is missing', () => {
      expect(winnerOf('mostLikely', [ana, ben], {}, 'friends', undefined)).toBeUndefined()
    })
  })

  describe('picking', () => {
    /* Ana earns every award; Ben earns only explorer and comeback */
    const sweep = {
      Ana: [
        prediction(good),
        answer(good, 'heat'),
        answer(good, 'shadow'),
        answer(bad, 'spark'),
        answer(bad, 'mirror'),
      ],
      Ben: [
        answer(neutral, 'spark'),
        answer(bad, 'heat'),
        answer(bad, 'mirror'),
        answer(bad, 'atlasOfMe'),
        answer(good, 'dilemma'),
      ],
    }
    const groupCards = { played: 1, mostLikely: { Ana: 1 } }

    it('gives at most four awards', () => {
      const awards = computeAwards([ana, ben], sweep, 'couples', groupCards)
      expect(awards).toHaveLength(MAX_AWARDS)
    })

    it('spreads awards so both players get one, and returns them in priority order', () => {
      const awards = computeAwards([ana, ben], sweep, 'couples', groupCards)
      expect(awards).toEqual([
        { key: 'crowdFavourite', playerName: 'Ana' },
        { key: 'mindReader', playerName: 'Ana' },
        { key: 'mostLikely', playerName: 'Ana' },
        { key: 'explorer', playerName: 'Ben' },
      ])
    })

    it('fills the remaining slots when one player wins everything', () => {
      const solo = { Ana: sweep.Ana, Ben: [answer(bad)] }
      const awards = computeAwards([ana, ben], solo, 'couples', groupCards)
      expect(awards.map((a) => a.key)).toEqual([
        'crowdFavourite',
        'mindReader',
        'mostLikely',
        'braveSoul',
      ])
      expect(awards.every((a) => a.playerName === 'Ana')).toBe(true)
    })
  })
})
