import { describe, it, expect, beforeEach } from 'vitest'
import i18n from '../i18n'
import { RATING, ENTRY_KIND } from '../data/ratings'
import { rankPlayers } from './scoring'
import { feedbackMessage } from './feedback'

const roster = (...names) => names.map((name) => ({ name, avatar: 'eye', color: 'red' }))

const TRIO = roster('Ana', 'Ben', 'Cleo')
const PAIR = roster('Ana', 'Ben')

const answer = (value) => ({
  value,
  category: 'spark',
  questionId: 'spark-1',
  kind: ENTRY_KIND.answer,
})
const asEntries = (values) =>
  Object.fromEntries(Object.entries(values).map(([name, list]) => [name, list.map(answer)]))

function vote(players, values, name, value) {
  const ratings = asEntries(values)
  const next = { ...ratings, [name]: [...(ratings[name] ?? []), answer(value)] }
  return [rankPlayers(players, ratings), rankPlayers(players, next)]
}

describe('feedbackMessage', () => {
  beforeEach(() => {
    i18n.changeLanguage('en')
  })

  it('calls out a player who takes the sole lead from someone else', () => {
    const [prev, next] = vote(TRIO, { Ana: [1], Ben: [2] }, 'Ana', RATING.good)

    expect(feedbackMessage(prev, next, 'Ana', 'friends')).toEqual({
      key: 'feedback.takesLead',
      params: { name: 'Ana', points: 2 },
    })
  })

  it('calls out the first sole leader of the game', () => {
    const [prev, next] = vote(TRIO, {}, 'Ana', RATING.neutral)

    expect(feedbackMessage(prev, next, 'Ana', 'team').key).toBe('feedback.takesLead')
  })

  it('gives no lead callout when the vote only ties the leader', () => {
    const [prev, next] = vote(TRIO, { Ben: [2] }, 'Ana', RATING.good)

    expect(feedbackMessage(prev, next, 'Ana', 'friends')).toEqual({
      key: 'feedback.points',
      params: { name: 'Ana', count: 2 },
    })
  })

  it('calls out a player who breaks a tie at the top', () => {
    const [prev, next] = vote(TRIO, { Ana: [2], Ben: [2] }, 'Ana', RATING.neutral)

    expect(feedbackMessage(prev, next, 'Ana', 'friends').key).toBe('feedback.takesLead')
  })

  it('gives no lead callout when the leader keeps the lead', () => {
    const [prev, next] = vote(TRIO, { Ana: [2], Ben: [1] }, 'Ana', RATING.good)

    expect(feedbackMessage(prev, next, 'Ana', 'custom').key).toBe('feedback.points')
  })

  it('never calls out the lead in couples mode', () => {
    const [prev, next] = vote(PAIR, { Ben: [1] }, 'Ana', RATING.good)

    expect(feedbackMessage(prev, next, 'Ana', 'couples')).toEqual({
      key: 'feedback.points',
      params: { name: 'Ana', count: 2 },
    })
  })

  it('uses the zero message when the vote earns nothing', () => {
    const [prev, next] = vote(TRIO, { Ben: [2] }, 'Ana', RATING.bad)

    expect(feedbackMessage(prev, next, 'Ana', 'friends')).toEqual({
      key: 'feedback.zero',
      params: { name: 'Ana' },
    })
  })

  it('renders singular and plural point messages', () => {
    const [prev, one] = vote(TRIO, { Ben: [2] }, 'Ana', RATING.neutral)
    const [, two] = vote(TRIO, { Ben: [2] }, 'Ana', RATING.good)
    const msgOne = feedbackMessage(prev, one, 'Ana', 'friends')
    const msgTwo = feedbackMessage(prev, two, 'Ana', 'friends')

    expect(i18n.t(msgOne.key, msgOne.params)).toBe('+1 point for Ana')
    expect(i18n.t(msgTwo.key, msgTwo.params)).toBe('+2 points for Ana')
  })

  it('fails with the player name when the player is missing', () => {
    const ranked = rankPlayers(TRIO, {})

    expect(() => feedbackMessage(ranked, ranked, 'Zed', 'friends')).toThrow(/"Zed"/)
  })

  it('fails with the player name for a single-player ranking', () => {
    const ranked = rankPlayers(roster('Ana'), {})

    expect(() => feedbackMessage(ranked, ranked, 'Ana', 'friends')).toThrow(/"Ana"/)
  })
})
