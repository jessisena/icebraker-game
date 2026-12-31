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

function strip({ players, ratings = {}, currentPlayerName = 'Ana', scoreEvent, leaderName }) {
  return (
    <I18nextProvider i18n={i18n}>
      <ScoreStrip
        players={players}
        ranked={rankPlayers(players, asEntries(ratings))}
        currentPlayerName={currentPlayerName}
        scoreEvent={scoreEvent}
        leaderName={leaderName}
      />
    </I18nextProvider>
  )
}

function renderStrip(props) {
  render(strip(props))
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

  it('floats the points just earned from the scorer only', () => {
    const scoreEvent = { id: 1, name: 'Ben', points: 2, message: '+2 for Ben' }
    const items = renderStrip({ players: roster(3), ratings: { Ben: [2] }, scoreEvent })

    expect(within(items[1]).getByText('+2')).toBeInTheDocument()
    expect(within(items[0]).queryByText(/^\+/)).not.toBeInTheDocument()
    expect(within(items[2]).queryByText(/^\+/)).not.toBeInTheDocument()
  })

  it('shows no badge for zero points', () => {
    const scoreEvent = { id: 1, name: 'Ana', points: 0, message: 'No points this time, Ana' }
    const items = renderStrip({ players: roster(2), scoreEvent })

    expect(within(items[0]).queryByText(/^\+/)).not.toBeInTheDocument()
  })

  it('replays the badge when the same player scores again', () => {
    const players = roster(2)
    const first = { id: 1, name: 'Ana', points: 2, message: '+2 points for Ana' }
    const { rerender } = render(strip({ players, ratings: { Ana: [2] }, scoreEvent: first }))
    const badge = screen.getByText('+2')

    rerender(strip({ players, ratings: { Ana: [2, 2] }, scoreEvent: { ...first, id: 2 } }))

    expect(screen.getByText('+2')).not.toBe(badge)
  })

  it('reads the feedback sentence in a live region', () => {
    const scoreEvent = { id: 1, name: 'Ana', points: 2, message: '+2 · Ana takes the lead!' }
    renderStrip({ players: roster(2), ratings: { Ana: [2] }, scoreEvent })

    expect(screen.getByRole('status')).toHaveTextContent('+2 · Ana takes the lead!')
  })

  it('crowns the sole leader and says so in its label', () => {
    const items = renderStrip({ players: roster(3), ratings: { Cleo: [2] }, leaderName: 'Cleo' })

    expect(within(items[2]).getByText('👑')).toBeInTheDocument()
    expect(items[2]).toHaveAttribute('aria-label', 'Cleo, 2 points, in the lead')
    expect(within(items[0]).queryByText('👑')).not.toBeInTheDocument()
  })

  it('shows no crown without a leader', () => {
    renderStrip({ players: roster(2), ratings: { Ana: [2], Ben: [2] } })

    expect(screen.queryByText('👑')).not.toBeInTheDocument()
  })
})
