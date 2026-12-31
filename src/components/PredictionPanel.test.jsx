import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { I18nextProvider } from 'react-i18next'
import i18n from '../i18n'
import PredictionPanel from './PredictionPanel'

const SAM = { name: 'Sam', color: '#3fc1d4' }
const ANA = { name: 'Ana', color: '#42b48f' }

function renderPanel(onSubmit = vi.fn()) {
  render(
    <I18nextProvider i18n={i18n}>
      <PredictionPanel guesser={SAM} answerer={ANA} onSubmit={onSubmit} />
    </I18nextProvider>
  )
  return onSubmit
}

describe('PredictionPanel', () => {
  beforeEach(() => {
    i18n.changeLanguage('en')
  })

  it('asks the answerer to judge the guesser', () => {
    renderPanel()

    expect(
      screen.getByRole('heading', { name: "Ana, how close was Sam's guess?" })
    ).toBeInTheDocument()
  })

  it('renders the three judge buttons', () => {
    renderPanel()

    expect(screen.getAllByRole('button')).toHaveLength(3)
    expect(screen.getByRole('button', { name: 'Spot on' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Way off' })).toBeInTheDocument()
  })

  it.each([
    ['Spot on', 2],
    ['Close', 1],
    ['Way off', 0],
  ])('submits %s as %i points', async (name, value) => {
    const user = userEvent.setup()
    const onSubmit = renderPanel()

    await user.click(screen.getByRole('button', { name }))

    expect(onSubmit).toHaveBeenCalledOnce()
    expect(onSubmit).toHaveBeenCalledWith(value)
  })

  it('uses Spanish text when the language is Spanish', async () => {
    await i18n.changeLanguage('es')
    renderPanel()

    expect(
      screen.getByRole('heading', { name: 'Ana, ¿qué tan cerca estuvo Sam?' })
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'En el blanco' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cerca' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ni de lejos' })).toBeInTheDocument()
  })
})
