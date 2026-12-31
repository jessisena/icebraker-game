import { render, screen, within } from '@testing-library/react'
import { describe, it, expect, beforeEach } from 'vitest'
import { I18nextProvider } from 'react-i18next'
import i18n from '../i18n'
import { rankPlayers } from '../game/scoring'
import { ENTRY_KIND } from '../data/ratings'
import ScoreStrip from './ScoreStrip'

const AVATARS = ['eye', 'key', 'hand', 'wheel', 'crown', 'moon']
const NAMES = ['Ana', 'Ben', 'Cleo', 'Dani', 'Eli', 'Fer']

const roster = (count) =>
  NAMES.slice(0, count).map((name, i) => ({
    name,
    avatar: AVATARS[i],
    color: 'var(--player-jade)',
  }))

const answer = (value) => ({
  value,
  category: 'spark',
  questionId: 'spark-1',
  kind: ENTRY_KIND.answer,
})
const asEntries = (values) =>
  Object.fromEntries(Object.entries(values).map(([name, list]) => [name, list.map(answer)]))

function renderStrip({ players, ratings = {}, currentPlayerName = 'Ana' }) {
  render(
    <I18nextProvider i18n={i18n}>
      <ScoreStrip
        players={players}
        ranked={rankPlayers(players, asEntries(ratings))}
        currentPlayerName={currentPlayerName}
      />
    </I18nextProvider>
  )
  return within(screen.getByRole('list', { name: 'Scores' })).getAllByRole('listitem')
}

describe('ScoreStrip', () => {
  beforeEach(() => {
    i18n.changeLanguage('en')
  })

  it('keeps roster order when the ranking differs', () => {
    const items = renderStrip({ players: roster(3), ratings: { Cleo: [2, 2], Ben: [1] } })

    expect(items.map((li) => li.getAttribute('aria-label'))).toEqual([
      'Ana, 0 points',
      'Ben, 1 point',
      'Cleo, 4 points',
    ])
  })

  it('shows each total', () => {
    const items = renderStrip({ players: roster(2), ratings: { Ana: [2, 1] } })

    expect(items.map((li) => li.textContent)).toEqual(['3', '0'])
  })

  it('marks only the current player', () => {
    const items = renderStrip({ players: roster(3), currentPlayerName: 'Ben' })

    expect(items.map((li) => li.getAttribute('aria-current'))).toEqual([null, 'true', null])
  })

  it('renders a chip for each of 6 players', () => {
    expect(renderStrip({ players: roster(6) })).toHaveLength(6)
  })
})
