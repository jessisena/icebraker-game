import { renderHook, act } from '@testing-library/react'
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { I18nextProvider } from 'react-i18next'
import i18n from '../i18n'
import useGame from './useGame'
import { avatars, colors } from '../data/options'
import { RATING, STORAGE_VERSION, ENTRY_KIND } from '../data/ratings'
import * as questionBank from '../assets/questions'

const wrapper = ({ children }) => <I18nextProvider i18n={i18n}>{children}</I18nextProvider>

const makePlayer = (name, avatar = 'eye', color = '#e0525e') => ({ name, avatar, color })

const answer = (value, category = 'spark') => ({
  value,
  category,
  questionId: `${category}-1`,
  kind: ENTRY_KIND.answer,
})

const FOUR_PLAYERS = [
  makePlayer('Alice', 'eye', '#e0525e'),
  makePlayer('Bob', 'key', '#3fc1d4'),
  makePlayer('Carol', 'hand', '#42b48f'),
  makePlayer('Dan', 'wheel', '#edb140'),
]

// Provide a real in-memory localStorage if the test env's one is limited
let _store = {}
const localStorageMock = {
  getItem: (key) => _store[key] ?? null,
  setItem: (key, value) => {
    _store[key] = String(value)
  },
  removeItem: (key) => {
    delete _store[key]
  },
  clear: () => {
    _store = {}
  },
  get length() {
    return Object.keys(_store).length
  },
  key: (i) => Object.keys(_store)[i] ?? null,
}

beforeAll(() => {
  vi.stubGlobal('localStorage', localStorageMock)
})

// useGame persists to these keys; clear them between tests
const clearGameStorage = () => localStorageMock.clear()

describe('useGame — startGame', () => {
  beforeEach(() => {
    clearGameStorage()
    i18n.changeLanguage('en')
  })

  it('seeds ratings for all N players', () => {
    const { result } = renderHook(() => useGame(), { wrapper })

    act(() => {
      result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends' })
    })

    expect(Object.keys(result.current.ratings)).toEqual(['Alice', 'Bob', 'Carol', 'Dan'])
    for (const r of Object.values(result.current.ratings)) {
      expect(r).toEqual([])
    }
  })

  it('stores all players in the players array', () => {
    const { result } = renderHook(() => useGame(), { wrapper })

    act(() => {
      result.current.startGame({ players: FOUR_PLAYERS, mode: 'team' })
    })

    expect(result.current.players).toHaveLength(4)
    expect(result.current.players[0].name).toBe('Alice')
    expect(result.current.players[3].name).toBe('Dan')
  })

  it('sets currentPlayer to 0 and phase to selecting-category', () => {
    const { result } = renderHook(() => useGame(), { wrapper })

    act(() => {
      result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends' })
    })

    expect(result.current.currentPlayer).toBe(0)
    expect(result.current.phase).toBe('selecting-category')
  })
})

describe('useGame — session restore', () => {
  beforeEach(() => {
    clearGameStorage()
    i18n.changeLanguage('en')
    localStorage.setItem('storageVersion', String(STORAGE_VERSION))
  })

  it('restores a 5-player session from localStorage', () => {
    const fivePlayers = [
      makePlayer('A'),
      makePlayer('B'),
      makePlayer('C'),
      makePlayer('D'),
      makePlayer('E'),
    ]
    localStorage.setItem('gamePlayers', JSON.stringify(fivePlayers))
    localStorage.setItem('gameMode', JSON.stringify('friends'))

    const { result } = renderHook(() => useGame(), { wrapper })

    expect(result.current.gameStarted).toBe(true)
    expect(result.current.players).toHaveLength(5)
  })

  it('keeps saved ratings when the storage version matches', () => {
    const players = [makePlayer('Alice'), makePlayer('Bob', 'key', '#3fc1d4')]
    localStorage.setItem('gamePlayers', JSON.stringify(players))
    const saved = { Alice: [answer(2), answer(1)], Bob: [answer(0)] }
    localStorage.setItem('playerRatings', JSON.stringify(saved))
    localStorage.setItem('gameMode', JSON.stringify('couples'))

    const { result } = renderHook(() => useGame(), { wrapper })

    expect(result.current.ratings).toEqual(saved)
    expect(result.current.players).toEqual(players)
  })

  it('does not restore a session with fewer than 2 players', () => {
    localStorage.setItem('gamePlayers', JSON.stringify([makePlayer('A')]))
    localStorage.setItem('gameMode', JSON.stringify('friends'))

    const { result } = renderHook(() => useGame(), { wrapper })

    expect(result.current.gameStarted).toBe(false)
  })

  it('does not restore a session with more than 6 players', () => {
    const sevenPlayers = Array.from({ length: 7 }, (_, i) => makePlayer(`P${i + 1}`))
    localStorage.setItem('gamePlayers', JSON.stringify(sevenPlayers))
    localStorage.setItem('gameMode', JSON.stringify('friends'))

    const { result } = renderHook(() => useGame(), { wrapper })

    expect(result.current.gameStarted).toBe(false)
  })
})

describe('useGame — resuming an in-progress game', () => {
  beforeEach(() => {
    clearGameStorage()
    i18n.changeLanguage('en')
    localStorage.setItem('storageVersion', String(STORAGE_VERSION))
  })

  const playOneTurn = (result, category = 'spark') => {
    act(() => result.current.handleCategorySelect(category))
    act(() => result.current.proceedToRating())
    act(() => result.current.submitRating(RATING.good))
  }

  it('resumes on the same turn without returning used questions', () => {
    const first = renderHook(() => useGame(), { wrapper })
    act(() => first.result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends' }))
    playOneTurn(first.result)
    playOneTurn(first.result)
    const remaining = first.result.current.categoryQuestions.spark
    first.unmount()

    const { result } = renderHook(() => useGame(), { wrapper })

    expect(result.current.gameStarted).toBe(true)
    expect(result.current.phase).toBe('selecting-category')
    expect(result.current.currentPlayer).toBe(2)
    expect(result.current.categoryQuestions.spark).toEqual(remaining)
    expect(result.current.ratings).toMatchObject({
      Alice: [{ value: 2, kind: ENTRY_KIND.answer }],
      Bob: [{ value: 2, kind: ENTRY_KIND.answer }],
      Carol: [],
    })
  })

  it('keeps the turn when the app is closed mid-question', () => {
    const first = renderHook(() => useGame(), { wrapper })
    act(() => first.result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends' }))
    playOneTurn(first.result)
    act(() => first.result.current.handleCategorySelect('spark'))
    first.unmount()

    const { result } = renderHook(() => useGame(), { wrapper })

    expect(result.current.phase).toBe('selecting-category')
    expect(result.current.currentPlayer).toBe(1)
  })

  it('resumes at game over when every pool in the mode is empty', () => {
    localStorage.setItem('gamePlayers', JSON.stringify(FOUR_PLAYERS))
    localStorage.setItem('gameMode', JSON.stringify('custom'))
    localStorage.setItem('gameCustomCategories', JSON.stringify(['dilemma']))
    localStorage.setItem('gameRemaining', JSON.stringify({ dilemma: [] }))

    const { result } = renderHook(() => useGame(), { wrapper })

    expect(result.current.phase).toBe('game-over')
  })

  it('falls back to the first player when the saved index is out of range', () => {
    localStorage.setItem('gamePlayers', JSON.stringify(FOUR_PLAYERS.slice(0, 2)))
    localStorage.setItem('gameMode', JSON.stringify('friends'))
    localStorage.setItem('gameCurrentPlayer', '5')

    const { result } = renderHook(() => useGame(), { wrapper })

    expect(result.current.currentPlayer).toBe(0)
  })

  it('drops saved question ids that no longer exist', () => {
    localStorage.setItem('gamePlayers', JSON.stringify(FOUR_PLAYERS))
    localStorage.setItem('gameMode', JSON.stringify('friends'))
    localStorage.setItem('gameRemaining', JSON.stringify({ spark: ['spark-1', 'spark-deleted'] }))

    const { result } = renderHook(() => useGame(), { wrapper })

    expect(result.current.categoryQuestions.spark.map((q) => q.id)).toEqual(['spark-1'])
  })

  it('replayGame restores the full pool and the first player in storage', () => {
    const { result } = renderHook(() => useGame(), { wrapper })
    act(() => result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends' }))
    playOneTurn(result)

    act(() => result.current.replayGame())

    expect(localStorage.getItem('gameCurrentPlayer')).toBe('0')
    const saved = JSON.parse(localStorage.getItem('gameRemaining'))
    expect(saved.spark).toHaveLength(result.current.categoryQuestions.spark.length)
    expect(result.current.categoryQuestions.spark.length).toBeGreaterThan(0)
    expect(saved.spark).toContain(result.current.categoryQuestions.spark[0].id)
  })

  it('resetGame clears the saved turn and pool', () => {
    const { result } = renderHook(() => useGame(), { wrapper })
    act(() => result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends' }))
    playOneTurn(result)

    act(() => result.current.resetGame())
    act(() => result.current.confirmModal.onConfirm())

    expect(localStorage.getItem('gameCurrentPlayer')).toBeNull()
    expect(localStorage.getItem('gameRemaining')).toBeNull()
  })

  it('does not save a pool before a game starts', () => {
    renderHook(() => useGame(), { wrapper })

    expect(localStorage.getItem('gameRemaining')).toBeNull()
  })
})

describe('useGame — goBack', () => {
  beforeEach(() => {
    clearGameStorage()
    i18n.changeLanguage('en')
    localStorage.setItem('storageVersion', String(STORAGE_VERSION))
  })

  const startFriends = () => {
    const hook = renderHook(() => useGame(), { wrapper })
    act(() => hook.result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends' }))
    return hook
  }

  const goBack = (result) => {
    let handled
    act(() => {
      handled = result.current.goBack()
    })
    return handled
  }

  it('does nothing before a game starts', () => {
    const { result } = renderHook(() => useGame(), { wrapper })

    expect(goBack(result)).toBe(false)
  })

  it('closes the confirm modal before anything else', () => {
    const { result } = startFriends()
    act(() => result.current.setShowLeaderboard(true))
    act(() => result.current.resetGame())

    expect(goBack(result)).toBe(true)
    expect(result.current.confirmModal).toBeNull()
    expect(result.current.showLeaderboard).toBe(true)
  })

  it('closes the leaderboard and stays on the same screen', () => {
    const { result } = startFriends()
    act(() => result.current.setShowLeaderboard(true))

    expect(goBack(result)).toBe(true)
    expect(result.current.showLeaderboard).toBe(false)
    expect(result.current.phase).toBe('selecting-category')
  })

  it('leaves a question, returns it to its pool and keeps the turn', () => {
    const { result } = startFriends()
    const poolSize = result.current.categoryQuestions.spark.length
    act(() => result.current.handleCategorySelect('spark'))
    const shown = result.current.currentQuestion

    expect(goBack(result)).toBe(true)
    expect(result.current.phase).toBe('selecting-category')
    expect(result.current.currentPlayer).toBe(0)
    expect(result.current.categoryQuestions.spark).toHaveLength(poolSize)
    expect(result.current.categoryQuestions.spark).toContain(shown)
  })

  it('returns a question drawn from "all" to the category it came from', () => {
    const { result } = startFriends()
    const before = result.current.calculateAvailableCounts()
    act(() => result.current.handleCategorySelect('all'))
    const shown = result.current.currentQuestion

    goBack(result)

    expect(result.current.calculateAvailableCounts()).toEqual(before)
    const owner = Object.values(result.current.categoryQuestions).find((pool) =>
      pool.includes(shown)
    )
    expect(owner).toBeDefined()
  })

  it('returns a song to the music pool', () => {
    const { result } = startFriends()
    act(() => result.current.handleCategorySelect('decadesTape'))
    const [decade] = Object.keys(result.current.calculateSongsByDecade())
    const songs = result.current.categoryQuestions.decadesTape.length
    act(() => result.current.handleDecadeSelect(Number(decade)))

    goBack(result)

    expect(result.current.categoryQuestions.decadesTape).toHaveLength(songs)
    expect(result.current.selectedDecade).toBeNull()
  })

  it('steps back from the decade picker to the category pick', () => {
    const { result } = startFriends()
    act(() => result.current.handleCategorySelect('decadesTape'))

    expect(goBack(result)).toBe(true)
    expect(result.current.phase).toBe('selecting-category')
  })

  it('steps back from the custom picker to the mode picker, then to the category pick', () => {
    const { result } = startFriends()
    act(() => result.current.showModeSelector())
    act(() => result.current.selectMode('custom'))

    goBack(result)
    expect(result.current.phase).toBe('selecting-mode')
    goBack(result)
    expect(result.current.phase).toBe('selecting-category')
  })

  it('stays on the mode picker when no mode has been chosen yet', () => {
    localStorage.setItem('gamePlayers', JSON.stringify(FOUR_PLAYERS))
    const { result } = renderHook(() => useGame(), { wrapper })

    expect(result.current.phase).toBe('selecting-mode')
    expect(goBack(result)).toBe(false)
  })

  it.each([
    ['the category pick', () => {}],
    [
      'the rating panel',
      (result) => {
        act(() => result.current.handleCategorySelect('spark'))
        act(() => result.current.proceedToRating())
      },
    ],
  ])('has nothing to step back to on %s', (_, reach) => {
    const { result } = startFriends()
    reach(result)
    const phase = result.current.phase

    expect(goBack(result)).toBe(false)
    expect(result.current.phase).toBe(phase)
  })
})

describe('useGame — offerExit', () => {
  beforeEach(() => {
    clearGameStorage()
    i18n.changeLanguage('en')
  })

  it('opens an exit confirm during a game, which back then closes', () => {
    const { result } = renderHook(() => useGame(), { wrapper })
    act(() => result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends' }))

    let opened
    act(() => {
      opened = result.current.offerExit()
    })

    expect(opened).toBe(true)
    expect(result.current.confirmModal.title).toBe('Leave the game?')
    act(() => result.current.goBack())
    expect(result.current.confirmModal).toBeNull()
  })

  it('does not ask outside a game', () => {
    const { result } = renderHook(() => useGame(), { wrapper })

    expect(result.current.offerExit()).toBe(false)
    expect(result.current.confirmModal).toBeNull()
  })
})

describe('useGame — storage version migration', () => {
  beforeEach(() => {
    clearGameStorage()
    i18n.changeLanguage('en')
  })

  const legacyPlayers = [
    makePlayer('Alice', 'sun', '#e8615c'),
    makePlayer('Bob', 'moon', '#4fa8e8'),
    makePlayer('Carol', 'star', '#5fb37a'),
  ]

  const seedLegacySession = () => {
    localStorage.setItem('gamePlayers', JSON.stringify(legacyPlayers))
    localStorage.setItem('playerRatings', JSON.stringify({ Alice: [5, 4], Bob: [3], Carol: [] }))
    localStorage.setItem('gameMode', JSON.stringify('friends'))
  }

  it('clears saved ratings when the storage version is missing', () => {
    seedLegacySession()

    const { result } = renderHook(() => useGame(), { wrapper })

    expect(result.current.ratings).toEqual({ Alice: [], Bob: [], Carol: [] })
    expect(JSON.parse(localStorage.getItem('playerRatings'))).toEqual({
      Alice: [],
      Bob: [],
      Carol: [],
    })
  })

  it('remaps avatars and colors by index and keeps names and mode', () => {
    seedLegacySession()

    const { result } = renderHook(() => useGame(), { wrapper })

    expect(result.current.players).toEqual(
      legacyPlayers.map((p, i) => ({
        name: p.name,
        avatar: avatars[i].name,
        color: colors[i].value,
      }))
    )
    expect(result.current.mode).toBe('friends')
    expect(result.current.gameStarted).toBe(true)
    expect(result.current.phase).toBe('selecting-category')
  })

  it('treats an outdated storage version like a missing one', () => {
    seedLegacySession()
    localStorage.setItem('storageVersion', String(STORAGE_VERSION - 1))

    const { result } = renderHook(() => useGame(), { wrapper })

    expect(result.current.ratings.Alice).toEqual([])
    expect(result.current.players[0].avatar).toBe(avatars[0].name)
  })

  it('writes the current storage version', () => {
    seedLegacySession()

    renderHook(() => useGame(), { wrapper })

    expect(localStorage.getItem('storageVersion')).toBe(String(STORAGE_VERSION))
  })

  it('writes the version on a fresh install without touching other keys', () => {
    const { result } = renderHook(() => useGame(), { wrapper })

    expect(localStorage.getItem('storageVersion')).toBe(String(STORAGE_VERSION))
    expect(localStorage.getItem('gamePlayers')).toBeNull()
    expect(result.current.gameStarted).toBe(false)
  })
})

describe('useGame — sortedPlayers', () => {
  beforeEach(() => {
    clearGameStorage()
    i18n.changeLanguage('en')
    localStorage.setItem('storageVersion', String(STORAGE_VERSION))
  })

  it('ranks 3 players by total points descending', () => {
    const threePlayers = [makePlayer('Alice'), makePlayer('Bob'), makePlayer('Carol')]
    const ratings = {
      Alice: [answer(2), answer(1), answer(2)],
      Bob: [answer(1), answer(0), answer(1)],
      Carol: [answer(2), answer(2), answer(2)],
    }
    localStorage.setItem('gamePlayers', JSON.stringify(threePlayers))
    localStorage.setItem('playerRatings', JSON.stringify(ratings))
    localStorage.setItem('gameMode', JSON.stringify('friends'))

    const { result } = renderHook(() => useGame(), { wrapper })

    const sorted = result.current.sortedPlayers
    expect(sorted.map((p) => p.name)).toEqual(['Carol', 'Alice', 'Bob'])
    expect(sorted.map((p) => p.total)).toEqual([6, 5, 2])
  })

  it('reflects a submitted vote in the ranking', () => {
    const { result } = renderHook(() => useGame(), { wrapper })

    act(() => {
      result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends' })
    })
    act(() => {
      result.current.handleCategorySelect('spark')
    })
    act(() => {
      result.current.submitRating(RATING.good)
    })

    const [leader] = result.current.sortedPlayers
    expect(leader).toMatchObject({ name: 'Alice', total: 2, turns: 1 })
    expect(leader.tally).toEqual({ good: 1, neutral: 0, bad: 0 })
  })
})

describe('useGame — replayGame', () => {
  beforeEach(() => {
    clearGameStorage()
    i18n.changeLanguage('en')
  })

  it('resets all ratings for N players and returns to selecting-category', () => {
    const { result } = renderHook(() => useGame(), { wrapper })

    act(() => {
      result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends' })
    })

    act(() => {
      result.current.replayGame()
    })

    expect(result.current.phase).toBe('selecting-category')
    expect(result.current.currentPlayer).toBe(0)
    for (const name of ['Alice', 'Bob', 'Carol', 'Dan']) {
      expect(result.current.ratings[name]).toEqual([])
    }
  })
})

describe('useGame — custom mode', () => {
  beforeEach(() => {
    clearGameStorage()
    i18n.changeLanguage('en')
  })

  it('limits filteredCategories to the custom selection', () => {
    const { result } = renderHook(() => useGame(), { wrapper })

    act(() => {
      result.current.startGame({
        players: FOUR_PLAYERS,
        mode: 'custom',
        customCategories: ['heat'],
      })
    })

    expect(Object.keys(result.current.filteredCategories)).toEqual(['heat'])
    expect(JSON.parse(localStorage.getItem('gameCustomCategories'))).toEqual(['heat'])
  })

  it('ignores customCategories for non-custom modes', () => {
    const { result } = renderHook(() => useGame(), { wrapper })

    act(() => {
      result.current.startGame({ players: FOUR_PLAYERS, mode: 'team', customCategories: ['heat'] })
    })

    expect(result.current.customCategories).toEqual([])
    expect(result.current.filteredCategories.heat).toBeUndefined()
  })

  it('routes mid-game Custom to the category picker and keeps the previous selection', () => {
    const { result } = renderHook(() => useGame(), { wrapper })

    act(() => {
      result.current.startGame({
        players: FOUR_PLAYERS,
        mode: 'custom',
        customCategories: ['spark', 'roots'],
      })
    })
    act(() => result.current.showModeSelector())
    act(() => result.current.selectMode('custom'))

    expect(result.current.phase).toBe('selecting-custom-categories')
    expect(result.current.customCategories).toEqual(['spark', 'roots'])
  })

  it('confirming a new selection switches to custom mode', () => {
    const { result } = renderHook(() => useGame(), { wrapper })

    act(() => {
      result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends' })
    })
    act(() => result.current.selectMode('custom'))
    act(() => result.current.confirmCustomCategories(['dilemma', 'heat']))

    expect(result.current.mode).toBe('custom')
    expect(result.current.phase).toBe('selecting-category')
    expect(Object.keys(result.current.filteredCategories).sort()).toEqual(['dilemma', 'heat'])
  })

  it('ends the game early once the custom pools are exhausted', () => {
    const players = FOUR_PLAYERS.slice(0, 2)
    localStorage.setItem('storageVersion', String(STORAGE_VERSION))
    localStorage.setItem('gamePlayers', JSON.stringify(players))
    localStorage.setItem('gameMode', JSON.stringify('custom'))
    localStorage.setItem('gameCustomCategories', JSON.stringify(['dilemma']))
    localStorage.setItem(
      'gameRemaining',
      JSON.stringify({ dilemma: [questionBank.dilemma[0].id, questionBank.dilemma[1].id] })
    )
    const { result } = renderHook(() => useGame(), { wrapper })

    for (let i = 0; i < 2; i++) {
      expect(result.current.phase).toBe('selecting-category')
      act(() => result.current.handleCategorySelect('dilemma'))
      act(() => result.current.proceedToRating())
      act(() => result.current.submitRating(RATING.neutral))
    }

    expect(result.current.categoryQuestions.dilemma).toHaveLength(0)
    expect(result.current.phase).toBe('showing-group-card')
    act(() => result.current.skipGroupCard())
    expect(result.current.phase).toBe('game-over')
  })

  it('resetGame clears the custom selection', () => {
    const { result } = renderHook(() => useGame(), { wrapper })

    act(() => {
      result.current.startGame({
        players: FOUR_PLAYERS,
        mode: 'custom',
        customCategories: ['spark'],
      })
    })
    act(() => result.current.resetGame())
    act(() => result.current.confirmModal.onConfirm())

    expect(result.current.customCategories).toEqual([])
    expect(localStorage.getItem('gameCustomCategories')).toBeNull()
  })
})

describe('useGame — blocked storage', () => {
  it('still renders when localStorage throws on access', () => {
    const blocked = () => {
      throw new DOMException('blocked', 'SecurityError')
    }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked })
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const { result } = renderHook(() => useGame(), { wrapper })
    expect(result.current.gameStarted).toBe(false)

    vi.unstubAllGlobals()
    warnSpy.mockRestore()
  })
})

describe('useGame — rounds', () => {
  beforeEach(() => {
    clearGameStorage()
    i18n.changeLanguage('en')
    localStorage.setItem('storageVersion', String(STORAGE_VERSION))
  })

  const playTurn = (result, category = 'spark', value = RATING.good) => {
    act(() => result.current.handleCategorySelect(category))
    act(() => result.current.proceedToRating())
    act(() => result.current.submitRating(value))
    if (result.current.phase === 'showing-group-card') {
      act(() => result.current.skipGroupCard())
    }
  }

  it('defaults to 5 rounds and starts in round 1', () => {
    const { result } = renderHook(() => useGame(), { wrapper })
    act(() => result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends' }))

    expect(result.current.rounds).toBe(5)
    expect(result.current.round).toBe(1)
    expect(result.current.isFinalRound).toBe(false)
  })

  it('rejects a round count that is not an option', () => {
    const { result } = renderHook(() => useGame(), { wrapper })

    expect(() =>
      act(() => result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends', rounds: 4 }))
    ).toThrow(/rounds must be one of 3, 5, 8 \(got 4\)/)
  })

  it('advances the round once every player has answered', () => {
    const { result } = renderHook(() => useGame(), { wrapper })
    act(() => result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends', rounds: 3 }))

    for (let i = 0; i < 3; i++) playTurn(result)
    expect(result.current.round).toBe(1)
    playTurn(result)
    expect(result.current.round).toBe(2)
    expect(result.current.currentPlayer).toBe(0)
  })

  it('ends the game after the chosen number of rounds', () => {
    const players = FOUR_PLAYERS.slice(0, 2)
    const { result } = renderHook(() => useGame(), { wrapper })
    act(() => result.current.startGame({ players, mode: 'friends', rounds: 3 }))

    for (let turn = 0; turn < 5; turn++) {
      playTurn(result)
      expect(result.current.phase).toBe('selecting-category')
    }
    expect(result.current.isFinalRound).toBe(true)

    playTurn(result)

    expect(result.current.phase).toBe('game-over')
    expect(result.current.round).toBe(3)
    expect(result.current.sortedPlayers.map((p) => p.turns)).toEqual([3, 3])
  })

  it('resumes at game over when the saved rounds are complete', () => {
    const players = FOUR_PLAYERS.slice(0, 2)
    localStorage.setItem('gamePlayers', JSON.stringify(players))
    localStorage.setItem('gameMode', JSON.stringify('couples'))
    localStorage.setItem('gameRounds', JSON.stringify(3))
    localStorage.setItem('gameGroupCards', JSON.stringify({ played: 3, mostLikely: {} }))
    localStorage.setItem(
      'playerRatings',
      JSON.stringify({
        Alice: [answer(2), answer(2), answer(2)],
        Bob: [answer(1), answer(1), answer(1)],
      })
    )

    const { result } = renderHook(() => useGame(), { wrapper })

    expect(result.current.rounds).toBe(3)
    expect(result.current.phase).toBe('game-over')
  })

  it('falls back to the default when the saved rounds are not an option', () => {
    localStorage.setItem('gamePlayers', JSON.stringify(FOUR_PLAYERS))
    localStorage.setItem('gameMode', JSON.stringify('friends'))
    localStorage.setItem('gameRounds', JSON.stringify(42))

    const { result } = renderHook(() => useGame(), { wrapper })

    expect(result.current.rounds).toBe(5)
  })

  it('replayGame keeps the rounds and starts again from round 1', () => {
    const players = FOUR_PLAYERS.slice(0, 2)
    const { result } = renderHook(() => useGame(), { wrapper })
    act(() => result.current.startGame({ players, mode: 'couples', rounds: 8 }))
    playTurn(result)
    playTurn(result)

    act(() => result.current.replayGame())

    expect(result.current.rounds).toBe(8)
    expect(result.current.round).toBe(1)
  })

  it('resetGame forgets the rounds', () => {
    const { result } = renderHook(() => useGame(), { wrapper })
    act(() => result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends', rounds: 3 }))

    act(() => result.current.resetGame())
    act(() => result.current.confirmModal.onConfirm())

    expect(localStorage.getItem('gameRounds')).toBeNull()
  })
})

describe('useGame — rating entries', () => {
  beforeEach(() => {
    clearGameStorage()
    i18n.changeLanguage('en')
    localStorage.setItem('storageVersion', String(STORAGE_VERSION))
  })

  it('stores the vote with its category and question id', () => {
    const { result } = renderHook(() => useGame(), { wrapper })
    act(() => result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends' }))

    act(() => result.current.handleCategorySelect('roots'))
    const questionId = result.current.currentQuestion.id
    act(() => result.current.submitRating(RATING.neutral))

    expect(result.current.ratings.Alice).toEqual([
      { value: RATING.neutral, category: 'roots', questionId, kind: ENTRY_KIND.answer },
    ])
  })

  it('stores the category a surprise question came from, not "all"', () => {
    const { result } = renderHook(() => useGame(), { wrapper })
    act(() => result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends' }))

    act(() => result.current.handleCategorySelect('all'))
    const questionId = result.current.currentQuestion.id
    act(() => result.current.submitRating(RATING.good))

    const [entry] = result.current.ratings.Alice
    expect(entry.category).not.toBe('all')
    expect(questionBank[entry.category].map((q) => q.id)).toContain(questionId)
  })

  it('stores a song with the music category and its song key', () => {
    const { result } = renderHook(() => useGame(), { wrapper })
    act(() => result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends' }))

    act(() => result.current.handleCategorySelect('decadesTape'))
    act(() => result.current.handleDecadeSelect(1980))
    act(() => result.current.submitRating(RATING.bad))

    const [entry] = result.current.ratings.Alice
    expect(entry.category).toBe('decadesTape')
    expect(entry.questionId).toMatch(/^198\d\|.+\|.+$/)
  })
})

describe('useGame — Couples prediction', () => {
  const COUPLE = FOUR_PLAYERS.slice(0, 2)

  beforeEach(() => {
    clearGameStorage()
    i18n.changeLanguage('en')
    localStorage.setItem('storageVersion', String(STORAGE_VERSION))
    // With random 0, a 3-round game puts both guesses in round 2: Bob guesses on turn 2
    vi.spyOn(Math, 'random').mockReturnValue(0)
  })

  afterEach(() => vi.restoreAllMocks())

  const playTurn = (result, category = 'spark', value = RATING.good) => {
    act(() => result.current.handleCategorySelect(category))
    act(() => result.current.proceedToRating())
    act(() => result.current.submitRating(value))
    if (result.current.phase === 'showing-group-card') {
      act(() => result.current.skipGroupCard())
    }
  }

  const startCouple = (rounds = 3) => {
    const hook = renderHook(() => useGame(), { wrapper })
    act(() => hook.result.current.startGame({ players: COUPLE, mode: 'couples', rounds }))
    return hook.result
  }

  it('schedules guesses for Couples and none for other modes', () => {
    const result = startCouple()
    expect(JSON.parse(localStorage.getItem('gamePredictions'))).toEqual({ Alice: [3], Bob: [2] })

    act(() => result.current.startGame({ players: COUPLE, mode: 'friends', rounds: 3 }))
    expect(JSON.parse(localStorage.getItem('gamePredictions'))).toBeNull()
  })

  it('asks the partner to guess first on a scheduled turn', () => {
    const result = startCouple()
    playTurn(result)
    playTurn(result)

    act(() => result.current.handleCategorySelect('spark'))

    expect(result.current.prediction).toMatchObject({
      guesser: { name: 'Bob' },
      answerer: { name: 'Alice' },
    })
  })

  it('goes from the answer vote to judging the guess, then to the next turn', () => {
    const result = startCouple()
    playTurn(result)
    playTurn(result)

    playTurn(result, 'spark', RATING.neutral)
    expect(result.current.phase).toBe('showing-prediction-rating')
    expect(result.current.pendingPrediction.guesser.name).toBe('Bob')

    act(() => result.current.submitPrediction(RATING.good))

    expect(result.current.phase).toBe('selecting-category')
    expect(result.current.currentPlayer).toBe(1)
    const bobsLast = result.current.ratings.Bob.at(-1)
    expect(bobsLast).toMatchObject({ value: RATING.good, kind: ENTRY_KIND.prediction })
    expect(result.current.ratings.Alice.at(-1)).toMatchObject({
      value: RATING.neutral,
      kind: ENTRY_KIND.answer,
    })
  })

  it('keeps the guess due when the question is left', () => {
    const result = startCouple()
    playTurn(result)
    playTurn(result)

    act(() => result.current.handleCategorySelect('spark'))
    act(() => result.current.goBack())
    expect(result.current.prediction).toBeNull()

    act(() => result.current.handleCategorySelect('roots'))
    expect(result.current.prediction?.guesser.name).toBe('Bob')
  })

  it('carries the guess past an excluded category', () => {
    const result = startCouple()
    playTurn(result)
    playTurn(result)

    act(() => result.current.handleCategorySelect('absurdista'))

    expect(result.current.prediction).toBeNull()
  })

  it('does not ask for guesses outside Couples mode', () => {
    const hook = renderHook(() => useGame(), { wrapper })
    act(() => hook.result.current.startGame({ players: COUPLE, mode: 'friends', rounds: 3 }))
    playTurn(hook.result)
    playTurn(hook.result)

    act(() => hook.result.current.handleCategorySelect('spark'))

    expect(hook.result.current.prediction).toBeNull()
  })

  it('ends the game after the last guess of the final round is judged', () => {
    const result = startCouple()
    for (let turn = 0; turn < 6; turn++) {
      playTurn(result)
      if (result.current.phase === 'showing-prediction-rating') {
        act(() => result.current.submitPrediction(RATING.bad))
      }
      if (result.current.phase === 'showing-group-card') {
        act(() => result.current.skipGroupCard())
      }
    }

    expect(result.current.phase).toBe('game-over')
    expect(result.current.sortedPlayers.map((p) => p.turns)).toEqual([3, 3])
  })
})

describe('useGame — score feedback', () => {
  it('gives each score event a new id and never crowns in Couples', () => {
    localStorage.clear()
    localStorage.setItem('storageVersion', String(STORAGE_VERSION))
    const { result } = renderHook(() => useGame(), { wrapper })
    act(() => result.current.startGame({ players: FOUR_PLAYERS.slice(0, 2), mode: 'couples' }))

    act(() => result.current.handleCategorySelect('spark'))
    act(() => result.current.submitRating(RATING.good))
    const firstId = result.current.scoreEvent.id
    act(() => result.current.handleCategorySelect('spark'))
    act(() => result.current.submitRating(RATING.good))

    expect(result.current.scoreEvent.id).toBeGreaterThan(firstId)
    expect(result.current.scoreEvent.message).toBe('+2 points for Bob')
    expect(result.current.leaderName).toBeNull()
  })

  beforeEach(() => {
    clearGameStorage()
    i18n.changeLanguage('en')
    localStorage.setItem('storageVersion', String(STORAGE_VERSION))
  })

  it('announces the points and a new leader after a vote', () => {
    const { result } = renderHook(() => useGame(), { wrapper })
    act(() => result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends' }))

    act(() => result.current.handleCategorySelect('spark'))
    act(() => result.current.submitRating(RATING.good))

    expect(result.current.scoreEvent).toMatchObject({
      name: 'Alice',
      points: 2,
      message: '+2 · Alice takes the lead!',
    })
    expect(result.current.toast).toBe('')
    expect(result.current.leaderName).toBe('Alice')
  })

  it('announces zero points without a lead callout', () => {
    const { result } = renderHook(() => useGame(), { wrapper })
    act(() => result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends' }))

    act(() => result.current.handleCategorySelect('spark'))
    act(() => result.current.submitRating(RATING.bad))

    expect(result.current.scoreEvent).toMatchObject({
      name: 'Alice',
      points: 0,
      message: 'No points this time, Alice. Next one!',
    })
    expect(result.current.leaderName).toBeNull()
  })
})

describe('useGame — surprise source', () => {
  beforeEach(() => {
    clearGameStorage()
    i18n.changeLanguage('en')
    localStorage.setItem('storageVersion', String(STORAGE_VERSION))
  })

  it('exposes where a surprise question came from until the vote', () => {
    const { result } = renderHook(() => useGame(), { wrapper })
    act(() => result.current.startGame({ players: FOUR_PLAYERS, mode: 'friends' }))

    act(() => result.current.handleCategorySelect('all'))
    const source = result.current.questionSource
    expect(Object.keys(result.current.filteredCategories)).toContain(source)

    act(() => result.current.submitRating(RATING.good))
    expect(result.current.questionSource).toBeNull()
  })
})

describe('useGame — group cards', () => {
  beforeEach(() => {
    clearGameStorage()
    i18n.changeLanguage('en')
    localStorage.setItem('storageVersion', String(STORAGE_VERSION))
  })

  const answerTurn = (result) => {
    act(() => result.current.handleCategorySelect('spark'))
    act(() => result.current.submitRating(RATING.neutral))
  }

  const playRound = (result) => {
    for (let i = 0; i < result.current.players.length; i++) answerTurn(result)
  }

  const start = (players = FOUR_PLAYERS.slice(0, 3), rounds = 5) => {
    const hook = renderHook(() => useGame(), { wrapper })
    act(() => hook.result.current.startGame({ players, mode: 'friends', rounds }))
    return hook.result
  }

  it('shows a group card after exactly one answer per player', () => {
    const result = start()
    answerTurn(result)
    answerTurn(result)
    expect(result.current.phase).toBe('selecting-category')

    answerTurn(result)

    expect(result.current.phase).toBe('showing-group-card')
    expect(result.current.groupCard.format).toBe('whoAmongUs')
  })

  it('rotates the format each round', () => {
    const result = start()
    const formats = []
    for (let r = 0; r < 4; r++) {
      playRound(result)
      formats.push(result.current.groupCard.format)
      act(() => result.current.skipGroupCard())
    }

    expect(formats).toEqual(['whoAmongUs', 'wouldYouRather', 'roundOf', 'whoAmongUs'])
  })

  it('gives +2 to the "Round of" winner as a group entry', () => {
    const result = start()
    for (let r = 0; r < 2; r++) {
      playRound(result)
      act(() => result.current.skipGroupCard())
    }
    playRound(result)
    const { card } = result.current.groupCard

    act(() => result.current.submitGroupCard({ winner: 'Bob' }))

    expect(result.current.ratings.Bob.at(-1)).toEqual({
      value: 2,
      category: 'roundOf',
      questionId: card.id,
      kind: ENTRY_KIND.group,
    })
    const bob = result.current.sortedPlayers.find((p) => p.name === 'Bob')
    expect(bob).toMatchObject({ total: 5, turns: 3 })
    expect(result.current.scoreEvent).toMatchObject({ name: 'Bob', points: 2 })
    expect(result.current.phase).toBe('selecting-category')
  })

  it('counts "Who among us" picks and gives no points for them', () => {
    const result = start()
    playRound(result)

    act(() => result.current.submitGroupCard({ mostLikely: 'Carol' }))

    expect(JSON.parse(localStorage.getItem('gameGroupCards'))).toEqual({
      played: 1,
      mostLikely: { Carol: 1 },
    })
    expect(result.current.sortedPlayers.map((p) => p.total)).toEqual([1, 1, 1])
  })

  it('counts a skipped card as played without points', () => {
    const result = start()
    playRound(result)

    act(() => result.current.skipGroupCard())

    expect(JSON.parse(localStorage.getItem('gameGroupCards')).played).toBe(1)
    expect(result.current.round).toBe(2)
    expect(result.current.phase).toBe('selecting-category')
  })

  it('does not repeat a card within a game', () => {
    const result = start(FOUR_PLAYERS.slice(0, 2), 8)
    const seen = new Set()
    for (let r = 0; r < 8; r++) {
      playRound(result)
      seen.add(result.current.groupCard.card.id)
      act(() => result.current.skipGroupCard())
    }

    expect(seen.size).toBe(8)
  })

  it('shows the card again after a reload mid-card', () => {
    const first = renderHook(() => useGame(), { wrapper })
    act(() =>
      first.result.current.startGame({ players: FOUR_PLAYERS.slice(0, 2), mode: 'friends' })
    )
    playRound(first.result)
    expect(first.result.current.phase).toBe('showing-group-card')
    first.unmount()

    const { result } = renderHook(() => useGame(), { wrapper })

    expect(result.current.phase).toBe('showing-group-card')
    expect(result.current.groupCard.format).toBe('whoAmongUs')
  })

  it("plays the final round's card before game over", () => {
    const result = start(FOUR_PLAYERS.slice(0, 2), 3)
    for (let r = 0; r < 2; r++) {
      playRound(result)
      act(() => result.current.skipGroupCard())
    }
    playRound(result)
    expect(result.current.phase).toBe('showing-group-card')

    act(() => result.current.submitGroupCard({ winner: 'Alice' }))

    expect(result.current.phase).toBe('game-over')
  })

  it('does not step back from a group card', () => {
    const result = start()
    playRound(result)

    let handled
    act(() => {
      handled = result.current.goBack()
    })

    expect(handled).toBe(false)
    expect(result.current.phase).toBe('showing-group-card')
  })

  it('replayGame starts the group cards over', () => {
    const result = start()
    playRound(result)
    act(() => result.current.submitGroupCard({ mostLikely: 'Alice' }))

    act(() => result.current.replayGame())

    expect(JSON.parse(localStorage.getItem('gameGroupCards'))).toEqual({
      played: 0,
      mostLikely: {},
    })
  })
})

describe('useGame — awards', () => {
  beforeEach(() => {
    clearGameStorage()
    i18n.changeLanguage('en')
    localStorage.setItem('storageVersion', String(STORAGE_VERSION))
  })

  it('computes awards only at game over', () => {
    const { result } = renderHook(() => useGame(), { wrapper })
    act(() =>
      result.current.startGame({ players: FOUR_PLAYERS.slice(0, 2), mode: 'friends', rounds: 3 })
    )
    expect(result.current.awards).toEqual([])

    for (let r = 0; r < 3; r++) {
      act(() => result.current.handleCategorySelect('heat'))
      act(() => result.current.submitRating(RATING.good))
      act(() => result.current.handleCategorySelect('spark'))
      act(() => result.current.submitRating(RATING.bad))
      act(() => result.current.submitGroupCard({ mostLikely: 'Bob' }))
    }

    expect(result.current.phase).toBe('game-over')
    expect(result.current.awards).toEqual(
      expect.arrayContaining([
        { key: 'crowdFavourite', playerName: 'Alice' },
        { key: 'mostLikely', playerName: 'Bob' },
      ])
    )
  })
})
