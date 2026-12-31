import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { I18nextProvider } from 'react-i18next'
import i18n from '../i18n'
import GroupCard from './GroupCard'

const PLAYERS = [
  { name: 'Alice', avatar: 'eye', color: 'var(--player-garnet)' },
  { name: 'Bob', avatar: 'key', color: 'var(--player-jade)' },
  { name: 'Carol', avatar: 'moon', color: 'var(--player-rose)' },
]

const CARDS = {
  whoAmongUs: {
    id: 'who-1',
    en: { q: 'Who among us would win a quiz?', couples: 'Which of us two would win a quiz?' },
    es: { q: '¿Quién de aquí ganaría un trivial?', couples: '¿Quién de la pareja ganaría?' },
  },
  wouldYouRather: {
    id: 'wyr-1',
    en: { q: 'Would you rather fly or be invisible?' },
    es: { q: '¿Qué prefieres: volar o ser invisible?' },
  },
  roundOf: {
    id: 'round-1',
    en: { q: 'Name fruits' },
    es: { q: 'Decid frutas' },
  },
}

function renderCard({ format, mode = 'friends', players = PLAYERS } = {}) {
  const onSubmit = vi.fn()
  const onSkip = vi.fn()
  render(
    <I18nextProvider i18n={i18n}>
      <GroupCard
        card={CARDS[format]}
        format={format}
        players={players}
        mode={mode}
        starterName="Bob"
        onSubmit={onSubmit}
        onSkip={onSkip}
      />
    </I18nextProvider>
  )
  return { onSubmit, onSkip }
}

describe('GroupCard', () => {
  beforeEach(() => {
    i18n.changeLanguage('en')
  })

  describe('whoAmongUs', () => {
    it('shows the format title and the prompt', () => {
      renderCard({ format: 'whoAmongUs' })

      expect(screen.getByRole('heading', { name: /who among us/i })).toBeInTheDocument()
      expect(screen.getByText('Who among us would win a quiz?')).toBeInTheDocument()
    })

    it('offers one button per player plus a tie', () => {
      renderCard({ format: 'whoAmongUs' })

      const group = screen.getByRole('group', { name: /most fingers/i })
      expect(group.querySelectorAll('button')).toHaveLength(3)
      expect(screen.getByRole('button', { name: 'Tie' })).toBeInTheDocument()
    })

    it('submits the picked player as mostLikely', async () => {
      const user = userEvent.setup()
      const { onSubmit } = renderCard({ format: 'whoAmongUs' })

      await user.click(screen.getByRole('button', { name: 'Carol' }))

      expect(onSubmit).toHaveBeenCalledOnce()
      expect(onSubmit).toHaveBeenCalledWith({ mostLikely: 'Carol' })
    })

    it('submits an empty result on a tie', async () => {
      const user = userEvent.setup()
      const { onSubmit } = renderCard({ format: 'whoAmongUs' })

      await user.click(screen.getByRole('button', { name: 'Tie' }))

      expect(onSubmit).toHaveBeenCalledWith({})
    })

    it('uses the couples wording in couples mode', () => {
      renderCard({ format: 'whoAmongUs', mode: 'couples', players: PLAYERS.slice(0, 2) })

      expect(screen.getByText('Which of us two would win a quiz?')).toBeInTheDocument()
      expect(screen.queryByText('Who among us would win a quiz?')).not.toBeInTheDocument()
      expect(screen.getByText(/both of you point/i)).toBeInTheDocument()
    })
  })

  describe('wouldYouRather', () => {
    it('shows only Next and Skip, and Next submits an empty result', async () => {
      const user = userEvent.setup()
      const { onSubmit } = renderCard({ format: 'wouldYouRather' })

      expect(screen.getAllByRole('button')).toHaveLength(2)
      await user.click(screen.getByRole('button', { name: 'Next' }))

      expect(onSubmit).toHaveBeenCalledWith({})
    })

    it('ignores couples mode for the prompt', () => {
      renderCard({ format: 'wouldYouRather', mode: 'couples' })

      expect(screen.getByText('Would you rather fly or be invisible?')).toBeInTheDocument()
    })
  })

  describe('roundOf', () => {
    it('names the starting player', () => {
      renderCard({ format: 'roundOf' })

      expect(screen.getByText(/starting with Bob/)).toBeInTheDocument()
    })

    it('submits the last player standing as winner, with no tie option', async () => {
      const user = userEvent.setup()
      const { onSubmit } = renderCard({ format: 'roundOf' })

      expect(screen.queryByRole('button', { name: 'Tie' })).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Alice' }))

      expect(onSubmit).toHaveBeenCalledWith({ winner: 'Alice' })
    })
  })

  it.each(['whoAmongUs', 'wouldYouRather', 'roundOf'])(
    'skips a %s card without submitting',
    async (format) => {
      const user = userEvent.setup()
      const { onSubmit, onSkip } = renderCard({ format })

      await user.click(screen.getByRole('button', { name: 'Skip card' }))

      expect(onSkip).toHaveBeenCalledOnce()
      expect(onSubmit).not.toHaveBeenCalled()
    }
  )

  it('renders in Spanish', async () => {
    await i18n.changeLanguage('es')
    renderCard({ format: 'roundOf' })

    expect(screen.getByText('Decid frutas')).toBeInTheDocument()
    expect(screen.getByText(/empezando por Bob/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Saltar carta' })).toBeInTheDocument()
  })

  it('uses the Spanish couples wording', async () => {
    await i18n.changeLanguage('es')
    renderCard({ format: 'whoAmongUs', mode: 'couples', players: PLAYERS.slice(0, 2) })

    expect(screen.getByText('¿Quién de la pareja ganaría?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Empate' })).toBeInTheDocument()
  })
})
