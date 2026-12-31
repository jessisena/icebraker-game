import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { I18nextProvider } from 'react-i18next'
import i18n from '../i18n'
import QuestionCard from './QuestionCard'

const ANA = { name: 'Ana', color: '#42b48f' }
const SAM = { name: 'Sam', color: '#3fc1d4' }
const QUESTION = {
  id: 'q1',
  en: { q: 'What is your favorite smell?', explanation: 'Any smell counts.' },
  es: { q: '¿Cuál es tu olor favorito?', explanation: 'Cualquier olor cuenta.' },
}

function renderCard(props = {}) {
  render(
    <I18nextProvider i18n={i18n}>
      <QuestionCard
        currentQuestion={QUESTION}
        currentPlayerData={ANA}
        proceedToRating={vi.fn()}
        handleSkip={vi.fn()}
        selectedCategory="spark"
        {...props}
      />
    </I18nextProvider>
  )
}

describe('QuestionCard', () => {
  beforeEach(() => {
    i18n.changeLanguage('en')
  })

  it('shows the question with neither banner nor chip by default', () => {
    renderCard()

    expect(screen.getByText('What is your favorite smell?')).toBeInTheDocument()
    expect(screen.queryByText(/🔮/)).not.toBeInTheDocument()
    expect(screen.queryByText(/🎲/)).not.toBeInTheDocument()
  })

  it('shows the guess banner when a prediction is due', () => {
    renderCard({ prediction: { guesser: SAM, answerer: ANA } })

    expect(
      screen.getByText('🔮 Sam, guess first! Say what you think Ana will answer.')
    ).toBeInTheDocument()
    expect(screen.getByText('What is your favorite smell?')).toBeInTheDocument()
  })

  it('shows the surprise chip with the source category', () => {
    renderCard({ surpriseSource: 'roots' })

    expect(screen.getByText('🎲 → 🌱 The Roots')).toBeInTheDocument()
  })

  it('uses Spanish text for the banner and the chip', async () => {
    await i18n.changeLanguage('es')
    renderCard({ prediction: { guesser: SAM, answerer: ANA }, surpriseSource: 'spark' })

    expect(
      screen.getByText('🔮 Sam, ¡adivina primero! Di lo que crees que responderá Ana.')
    ).toBeInTheDocument()
    expect(screen.getByText('🎲 → ✨ La Chispa')).toBeInTheDocument()
  })
})
