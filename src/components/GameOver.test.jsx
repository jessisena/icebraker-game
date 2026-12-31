import { render, screen, within } from '@testing-library/react'
import { describe, it, expect, beforeEach } from 'vitest'
import { I18nextProvider } from 'react-i18next'
import i18n from '../i18n'
import GameOver from './GameOver'

const tally = { good: 1, neutral: 0, bad: 0 }
const players = [
  { name: 'Ana', avatar: 'eye', color: 'var(--player-1)', total: 4, tally },
  { name: 'Ben', avatar: 'key', color: 'var(--player-2)', total: 2, tally },
]

function renderGameOver(awards) {
  render(
    <I18nextProvider i18n={i18n}>
      <GameOver players={players} awards={awards} onReplay={() => {}} onReset={() => {}} />
    </I18nextProvider>
  )
}

describe('GameOver awards', () => {
  beforeEach(() => {
    i18n.changeLanguage('en')
  })

  it('shows each award with its title, description and winner', () => {
    renderGameOver([
      { key: 'crowdFavourite', playerName: 'Ana' },
      { key: 'braveSoul', playerName: 'Ben' },
    ])

    const section = screen.getByRole('region', { name: 'Awards' })
    const cards = within(section).getAllByRole('listitem')
    expect(cards).toHaveLength(2)
    expect(within(cards[0]).getByRole('heading', { name: 'Crowd favourite' })).toBeInTheDocument()
    expect(within(cards[0]).getByText('Most 👍 answers')).toBeInTheDocument()
    expect(within(cards[0]).getByText('Ana')).toBeInTheDocument()
    expect(within(cards[1]).getByRole('heading', { name: 'Brave soul' })).toBeInTheDocument()
    expect(within(cards[1]).getByText('Ben')).toBeInTheDocument()
  })

  it('renders no awards section for an empty list but keeps the standings', () => {
    renderGameOver([])

    expect(screen.queryByRole('region', { name: 'Awards' })).not.toBeInTheDocument()
    expect(screen.getByText('Ana')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Play again' })).toBeInTheDocument()
  })

  it('shows the awards in Spanish', () => {
    i18n.changeLanguage('es')
    renderGameOver([{ key: 'comeback', playerName: 'Ben' }])

    const section = screen.getByRole('region', { name: 'Premios' })
    expect(within(section).getByRole('heading', { name: 'Remontada' })).toBeInTheDocument()
    expect(within(section).getByText('La mayor subida en la última ronda')).toBeInTheDocument()
    expect(within(section).getByText('Ben')).toBeInTheDocument()
  })
})
