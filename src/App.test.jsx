import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, beforeEach } from 'vitest'
import App from './App'
import i18n from './i18n'

async function startGame(user, { mode = /friends/i, rounds = '3' } = {}) {
  await user.click(screen.getByRole('button', { name: mode }))
  await user.click(screen.getByRole('button', { name: /next/i }))
  await screen.findByText(/step 2 of 2/i)
  await user.click(screen.getByRole('radio', { name: new RegExp(rounds) }))
  await user.type(screen.getByLabelText(/your name/i), 'Alice')
  await user.click(screen.getByRole('button', { name: /player 2/i }))
  await user.type(screen.getByLabelText(/your name/i), 'Bob')
  await user.click(screen.getByRole('button', { name: /let's play/i }))
}

async function answerTurn(user, vote = /good/i) {
  await user.click(await screen.findByRole('button', { name: 'The Spark' }))
  await user.click(await screen.findByRole('button', { name: /i answered/i }))
  await user.click(await screen.findByRole('button', { name: vote }))
}

describe('App — a full game', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('lang', JSON.stringify('en'))
    i18n.changeLanguage('en')
  })

  it('plays rounds with feedback, group cards and awards through to game over', async () => {
    const user = userEvent.setup()
    render(<App />)
    await startGame(user)

    expect(await screen.findByText('Round 1 of 3')).toBeInTheDocument()
    const strip = screen.getByRole('list', { name: /scores/i })
    expect(within(strip).getByLabelText('Alice, 0 points')).toHaveAttribute('aria-current', 'true')

    await answerTurn(user)
    expect(await screen.findByRole('status')).toHaveTextContent('+2 · Alice takes the lead!')
    expect(within(strip).getByLabelText('Alice, 2 points, in the lead')).toBeInTheDocument()
    expect(within(strip).getByText('+2')).toBeInTheDocument()

    await answerTurn(user, /bad/i)
    expect(await screen.findByRole('heading', { name: /who among us/i })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /skip card/i }))

    expect(await screen.findByText('Round 2 of 3')).toBeInTheDocument()
    await answerTurn(user)
    await answerTurn(user)
    await user.click(await screen.findByRole('button', { name: /next/i }))

    expect(await screen.findByText('Final round')).toBeInTheDocument()
    await answerTurn(user)
    await answerTurn(user)
    const pick = await screen.findByRole('group', { name: /last one standing/i })
    await user.click(within(pick).getByRole('button', { name: /bob/i }))

    expect(await screen.findByRole('heading', { name: /game over/i })).toBeInTheDocument()
    expect(screen.queryByText(/round \d of 3/i)).not.toBeInTheDocument()
    expect(screen.getByText('Awards')).toBeInTheDocument()
    expect(screen.getByText('Crowd favourite')).toBeInTheDocument()
  })

  it('asks the partner to guess and judge in Couples mode', async () => {
    const user = userEvent.setup()
    render(<App />)
    await startGame(user, { mode: /couple/i, rounds: '3' })

    let guessed = false
    for (let turn = 0; turn < 6 && !guessed; turn++) {
      if (screen.queryByRole('button', { name: /skip card/i })) {
        await user.click(screen.getByRole('button', { name: /skip card/i }))
      }
      await user.click(await screen.findByRole('button', { name: 'The Spark' }))
      guessed = !!screen.queryByText(/guess first/i)
      await user.click(await screen.findByRole('button', { name: /i answered/i }))
      await user.click(await screen.findByRole('button', { name: /good/i }))
    }

    expect(guessed).toBe(true)
    expect(await screen.findByText(/how close was/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /spot on/i }))
    expect(screen.queryByText(/how close was/i)).not.toBeInTheDocument()
  })
})
