import { useState, useEffect, useRef } from 'react'
import { flushSync } from 'react-dom'
import { useTranslation } from 'react-i18next'
import {
  categories,
  spark,
  roots,
  mirror,
  heat,
  shadow,
  absurdista,
  atlasOfMe,
  dilemma,
  decadesTape,
  getSongsByDecade,
  getAvailableDecades,
} from '../assets/questions'
import useLocalStorage from './useLocalStorage'
import { avatars, colors } from '../data/options'
import { RATING, STORAGE_VERSION, ENTRY_KIND, ROUND_OPTIONS, DEFAULT_ROUNDS } from '../data/ratings'
import { rankPlayers, currentRound, countAnswers } from '../game/scoring'
import { feedbackMessage } from '../game/feedback'
import { schedulePredictions, predictionDue } from '../game/predictions'
import {
  formatForRound,
  shouldShowGroupCard,
  drawGroupCard,
  initialGroupPool,
} from '../game/groupCards'
import { computeAwards } from '../game/awards'
import { toRemainingIds, fromRemainingIds, questionKey } from '../game/pool'
import { exitApp, tap, buzz } from '../native/platform'

const EMPTY_GROUP_CARDS = { played: 0, mostLikely: {} }

const INITIAL_QUESTIONS = {
  spark: [...spark],
  roots: [...roots],
  mirror: [...mirror],
  heat: [...heat],
  shadow: [...shadow],
  absurdista: [...absurdista],
  atlasOfMe: [...atlasOfMe],
  dilemma: [...dilemma],
  decadesTape: [...decadesTape],
}

function withTransition(fn) {
  if (document.startViewTransition) {
    document.startViewTransition(() => flushSync(fn))
  } else {
    fn()
  }
}

export default function useGame() {
  const { t } = useTranslation(['ui'])
  const [players, setPlayers, removePlayers] = useLocalStorage('gamePlayers', null)
  const [ratings, setRatings, removeRatings] = useLocalStorage('playerRatings', {})
  const [mode, setMode, removeMode] = useLocalStorage('gameMode', null)
  const [storedCustomCategories, setCustomCategories, removeCustomCategories] = useLocalStorage(
    'gameCustomCategories',
    []
  )
  const customCategories = storedCustomCategories ?? []
  const [storedRounds, setRounds, removeRounds] = useLocalStorage('gameRounds', DEFAULT_ROUNDS)
  const rounds = ROUND_OPTIONS.includes(storedRounds) ? storedRounds : DEFAULT_ROUNDS
  const [predictionSchedule, setPredictionSchedule, removePredictionSchedule] = useLocalStorage(
    'gamePredictions',
    null
  )
  const [gameStarted, setGameStarted] = useState(false)
  const [phase, setPhase] = useState('selecting-mode')
  const [storedCurrentPlayer, setCurrentPlayer, removeCurrentPlayer] = useLocalStorage(
    'gameCurrentPlayer',
    0
  )
  const playerCount = Array.isArray(players) ? players.length : 0
  const currentPlayer =
    Number.isInteger(storedCurrentPlayer) && storedCurrentPlayer < playerCount
      ? storedCurrentPlayer
      : 0
  const [storedGroupCards, setGroupCards, removeGroupCards] = useLocalStorage(
    'gameGroupCards',
    EMPTY_GROUP_CARDS
  )
  const groupCardsState = storedGroupCards ?? EMPTY_GROUP_CARDS
  const [savedGroupPool, setSavedGroupPool, removeSavedGroupPool] = useLocalStorage(
    'gameGroupPool',
    null
  )
  const [groupPool, setGroupPool] = useState(() =>
    fromRemainingIds(initialGroupPool(), savedGroupPool)
  )
  /* The group card on screen: { card, format } */
  const [groupCard, setGroupCard] = useState(null)
  const [savedRemaining, setSavedRemaining, removeSavedRemaining] = useLocalStorage(
    'gameRemaining',
    null
  )
  const [currentQuestion, setCurrentQuestion] = useState(null)
  const [playerWhoAnswered, setPlayerWhoAnswered] = useState(null)
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [selectedDecade, setSelectedDecade] = useState(null)
  const [categoryQuestions, setCategoryQuestions] = useState(() =>
    fromRemainingIds(INITIAL_QUESTIONS, savedRemaining)
  )
  /* The question on screen and the pool it came from, so going back can return it */
  const drawn = useRef(null)
  /* Category the on-screen question really came from (never 'all'), for the chip and the vote */
  const [questionSource, setQuestionSource] = useState(null)
  /* The Couples guess waiting to be judged after the answer vote */
  const [pendingPrediction, setPendingPrediction] = useState(null)
  const [timerActive, setTimerActive] = useState(false)
  const [confirmModal, setConfirmModal] = useState(null)
  const [toast, setToast] = useState('')
  /* Last points earned, shown on the score strip: { id, name, points, message } */
  const [scoreEvent, setScoreEvent] = useState(null)
  const scoreEventId = useRef(0)
  const [showLeaderboard, setShowLeaderboard] = useState(false)

  // Saved data from an older storage version: drop ratings, remap identity to current options
  useEffect(() => {
    try {
      if (localStorage.getItem('storageVersion') === String(STORAGE_VERSION)) return
      localStorage.setItem('storageVersion', String(STORAGE_VERSION))
    } catch (e) {
      console.warn('useGame: storage unavailable, skipping saved-data upgrade:', e)
      return
    }
    if (Array.isArray(players) && players.length <= avatars.length) {
      setPlayers(players.map((p, i) => ({ ...p, avatar: avatars[i].name, color: colors[i].value })))
      setRatings(Object.fromEntries(players.map((p) => [p.name, []])))
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Restore game session from localStorage
  useEffect(() => {
    if (!Array.isArray(players) || players.length < 2 || players.length > 6) return
    setGameStarted(true)
    if (!ratings || Object.keys(ratings).length === 0) {
      setRatings(Object.fromEntries(players.map((p) => [p.name, []])))
    }
    if (!mode) {
      setPhase('selecting-mode')
      return
    }
    if (shouldShowGroupCard(ratings, players.length, groupCardsState)) {
      showGroupCard()
      return
    }
    setPhase(isGameOver(ratings, categoryQuestions) ? 'game-over' : 'selecting-category')
  }, [players]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (gameStarted) setSavedGroupPool(toRemainingIds(groupPool))
  }, [gameStarted, groupPool]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (gameStarted) setSavedRemaining(toRemainingIds(categoryQuestions))
  }, [gameStarted, categoryQuestions]) // eslint-disable-line react-hooks/exhaustive-deps

  const isInMode = ([key, cat]) =>
    mode === 'custom' ? customCategories.includes(key) : cat.modes?.includes(mode)
  const filteredCategories = mode
    ? Object.fromEntries(Object.entries(categories).filter(isInMode))
    : categories

  function remainingInMode(pool) {
    return Object.keys(filteredCategories).reduce((sum, key) => sum + (pool[key]?.length || 0), 0)
  }

  /* The Couples guess for the question on screen: the partner guesses before the answer */
  function currentPrediction() {
    if (mode !== 'couples' || playerCount !== 2 || !questionSource) return null
    const answerer = players[currentPlayer]
    const guesser = players[1 - currentPlayer]
    const due = predictionDue({
      schedule: predictionSchedule,
      ratings,
      guesser: guesser.name,
      turnIndex: countAnswers(ratings),
      category: questionSource,
    })
    return due ? { guesser, answerer } : null
  }

  function isGameOver(nextRatings, pool) {
    return currentRound(nextRatings, playerCount) > rounds || remainingInMode(pool) === 0
  }

  const calculateAvailableCounts = () => {
    const counts = Object.fromEntries(
      Object.entries(categoryQuestions).map(([k, v]) => [k, v.length])
    )
    counts.all = Object.keys(filteredCategories)
      .filter((k) => categories[k]?.specialBehavior !== 'music-trivia')
      .reduce((sum, k) => sum + (categoryQuestions[k]?.length || 0), 0)
    return counts
  }

  const calculateSongsByDecade = () =>
    Object.fromEntries(
      getAvailableDecades().map((decade) => {
        const available = getSongsByDecade(decade).filter((song) =>
          categoryQuestions.decadesTape.some(
            (q) => q[0] === song[0] && q[1] === song[1] && q[2] === song[2]
          )
        )
        return [decade, available.length]
      })
    )

  const getRandomQuestion = (category) => {
    const nonMusicKeys = Object.keys(filteredCategories).filter(
      (k) => categories[k]?.specialBehavior !== 'music-trivia'
    )
    const available =
      category === 'all'
        ? nonMusicKeys.flatMap((k) => categoryQuestions[k] || [])
        : categoryQuestions[category] || []

    if (available.length === 0) {
      setToast(t('toast.categoryExhausted'))
      setPhase('selecting-category')
      return
    }

    const idx = Math.floor(Math.random() * available.length)
    const selected = available[idx]

    const source =
      category === 'all'
        ? nonMusicKeys.find((k) => categoryQuestions[k]?.some((q) => q.id === selected.id))
        : category

    withTransition(() => {
      setCurrentQuestion(selected)
      drawn.current = { category: source, question: selected }
      setQuestionSource(source)
      setCategoryQuestions((prev) => ({
        ...prev,
        [source]: prev[source].filter((q) => q !== selected),
      }))

      setPlayerWhoAnswered(players[currentPlayer].name)
      setPhase('showing-question')
    })
  }

  const startGame = ({
    players: playerArray,
    mode: gameMode,
    customCategories: picked = [],
    rounds: pickedRounds = DEFAULT_ROUNDS,
  }) => {
    if (!ROUND_OPTIONS.includes(pickedRounds)) {
      throw new Error(
        `startGame: rounds must be one of ${ROUND_OPTIONS.join(', ')} (got ${pickedRounds})`
      )
    }
    setPlayers(playerArray)
    setRounds(pickedRounds)
    setPredictionSchedule(
      gameMode === 'couples' ? schedulePredictions(playerArray, pickedRounds) : null
    )
    setRatings(Object.fromEntries(playerArray.map((p) => [p.name, []])))
    setMode(gameMode)
    setCustomCategories(gameMode === 'custom' ? picked : [])
    setGameStarted(true)
    setGroupCards(EMPTY_GROUP_CARDS)
    setGroupPool(initialGroupPool())
    setCategoryQuestions({ ...INITIAL_QUESTIONS })
    setCurrentPlayer(0)
    setPhase('selecting-category')
  }

  const selectMode = (selectedMode) => {
    if (selectedMode === 'custom') {
      withTransition(() => setPhase('selecting-custom-categories'))
      return
    }
    setMode(selectedMode)
    if (selectedMode === 'couples' && !predictionSchedule && playerCount === 2) {
      setPredictionSchedule(schedulePredictions(players, rounds))
    }
    withTransition(() => setPhase('selecting-category'))
  }

  const confirmCustomCategories = (picked) => {
    setCustomCategories(picked)
    setMode('custom')
    withTransition(() => setPhase('selecting-category'))
  }

  const showModeSelector = () => withTransition(() => setPhase('selecting-mode'))

  const doReset = () => {
    setGameStarted(false)
    removePlayers()
    removeRatings()
    removeMode()
    removeCustomCategories()
    removeCurrentPlayer()
    removeSavedRemaining()
    removeRounds()
    removePredictionSchedule()
    setScoreEvent(null)
    removeGroupCards()
    removeSavedGroupPool()
    setGroupPool(initialGroupPool())
    setGroupCard(null)
    setPendingPrediction(null)
    setCategoryQuestions({ ...INITIAL_QUESTIONS })
    setPhase('selecting-mode')
    setPlayerWhoAnswered(null)
    setShowLeaderboard(false)
    setSelectedCategory(null)
    setSelectedDecade(null)
  }

  const resetGame = () => {
    setConfirmModal({
      title: t('modal.changePlayers.title'),
      message: t('modal.changePlayers.message'),
      confirmLabel: t('modal.changePlayers.confirm'),
      onConfirm: () => {
        setConfirmModal(null)
        doReset()
      },
    })
  }

  const replayGame = () => {
    if (!players) return
    setGroupCards(EMPTY_GROUP_CARDS)
    setGroupPool(initialGroupPool())
    setGroupCard(null)
    setCategoryQuestions({ ...INITIAL_QUESTIONS })
    setRatings(Object.fromEntries(players.map((p) => [p.name, []])))
    setPredictionSchedule(mode === 'couples' ? schedulePredictions(players, rounds) : null)
    setScoreEvent(null)
    setPendingPrediction(null)
    setCurrentPlayer(0)
    setSelectedCategory(null)
    setSelectedDecade(null)
    setPlayerWhoAnswered(null)
    withTransition(() => setPhase('selecting-category'))
  }

  const handleCategorySelect = (categoryKey) => {
    tap()
    setSelectedCategory(categoryKey)
    const meta = categories[categoryKey]
    if (meta?.specialBehavior === 'music-trivia') {
      setPhase('selecting-decade')
      return
    }
    setTimerActive(!!meta?.timerSeconds)
    getRandomQuestion(categoryKey)
  }

  const handleDecadeSelect = (decade) => {
    setSelectedDecade(decade)
    const songsInDecade = getSongsByDecade(decade).filter((song) =>
      categoryQuestions.decadesTape.some(
        (q) => q[0] === song[0] && q[1] === song[1] && q[2] === song[2]
      )
    )

    if (songsInDecade.length === 0) {
      setToast(t('toast.decadeExhausted', { decade }))
      return
    }

    const idx = Math.floor(Math.random() * songsInDecade.length)
    const song = songsInDecade[idx]

    withTransition(() => {
      setCurrentQuestion({
        id: `music-${song[0]}-${song[1].replace(/\s+/g, '-')}`,
        en: { q: `🎵 ${song[2]}`, explanation: `Artist: ${song[1]} | Year: ${song[0]}` },
        es: { q: `🎵 ${song[2]}`, explanation: `Artista: ${song[1]} | Año: ${song[0]}` },
      })
      drawn.current = { category: 'decadesTape', question: song }
      setQuestionSource('decadesTape')
      setCategoryQuestions((prev) => ({
        ...prev,
        decadesTape: prev.decadesTape.filter(
          (q) => !(q[0] === song[0] && q[1] === song[1] && q[2] === song[2])
        ),
      }))
      setPlayerWhoAnswered(players[currentPlayer].name)
      setPhase('showing-question')
    })
  }

  const proceedToRating = () => {
    setTimerActive(false)
    setPhase('showing-rating')
  }

  const handleTimerComplete = () => {
    buzz()
    setTimerActive(false)
    setPhase('showing-rating')
  }

  const announcePoints = (prevRatings, nextRatings, playerName) => {
    const prev = rankPlayers(players, prevRatings)
    const next = rankPlayers(players, nextRatings)
    const message = feedbackMessage(prev, next, playerName, mode)
    const totalOf = (ranked) => ranked.find((p) => p.name === playerName).total
    scoreEventId.current += 1
    setScoreEvent({
      id: scoreEventId.current,
      name: playerName,
      points: totalOf(next) - totalOf(prev),
      message: t(message.key, message.params),
    })
  }

  const endTurn = (nextRatings) => {
    if (shouldShowGroupCard(nextRatings, players.length, groupCardsState)) {
      withTransition(showGroupCard)
      return
    }
    withTransition(() => {
      setPhase(isGameOver(nextRatings, categoryQuestions) ? 'game-over' : 'selecting-category')
    })
  }

  function showGroupCard() {
    const format = formatForRound(groupCardsState.played + 1)
    const { card, pool } = drawGroupCard(groupPool, format)
    setGroupPool(pool)
    setGroupCard({ card, format })
    setPhase('showing-group-card')
  }

  /**
   * Record the group card's result and move on to the next round or game over.
   *
   * @param {{ winner?: string, mostLikely?: string }} result - The "Round of" winner gets +2;
   *   the "Who among us" pick is counted for the award. An empty object records nothing.
   */
  const submitGroupCard = ({ winner, mostLikely } = {}) => {
    tap()
    let nextRatings = ratings
    if (winner) {
      const entry = {
        value: RATING.good,
        category: groupCard.format,
        questionId: groupCard.card.id,
        kind: ENTRY_KIND.group,
      }
      nextRatings = { ...ratings, [winner]: [...(ratings[winner] || []), entry] }
      setRatings(nextRatings)
      announcePoints(ratings, nextRatings, winner)
    }
    const picks = groupCardsState.mostLikely
    setGroupCards({
      played: groupCardsState.played + 1,
      mostLikely: mostLikely ? { ...picks, [mostLikely]: (picks[mostLikely] ?? 0) + 1 } : picks,
    })
    setGroupCard(null)
    withTransition(() => {
      setPhase(isGameOver(nextRatings, categoryQuestions) ? 'game-over' : 'selecting-category')
    })
  }

  const skipGroupCard = () => submitGroupCard({})

  const submitRating = (value) => {
    tap()
    const { category, question } = drawn.current ?? {}
    const entry = {
      value,
      category: category ?? selectedCategory,
      questionId: question ? questionKey(question) : null,
      kind: ENTRY_KIND.answer,
    }
    const nextRatings = {
      ...ratings,
      [playerWhoAnswered]: [...(ratings[playerWhoAnswered] || []), entry],
    }
    setRatings(nextRatings)
    announcePoints(ratings, nextRatings, playerWhoAnswered)

    drawn.current = null
    setQuestionSource(null)
    setCurrentPlayer((currentPlayer + 1) % players.length)
    setPlayerWhoAnswered(null)
    setSelectedDecade(null)

    if (prediction) {
      setPendingPrediction({
        ...prediction,
        category: entry.category,
        questionId: entry.questionId,
      })
      withTransition(() => setPhase('showing-prediction-rating'))
      return
    }
    endTurn(nextRatings)
  }

  const submitPrediction = (value) => {
    tap()
    const { guesser, category, questionId } = pendingPrediction
    const entry = { value, category, questionId, kind: ENTRY_KIND.prediction }
    const nextRatings = {
      ...ratings,
      [guesser.name]: [...(ratings[guesser.name] || []), entry],
    }
    setRatings(nextRatings)
    announcePoints(ratings, nextRatings, guesser.name)
    setPendingPrediction(null)
    endTurn(nextRatings)
  }

  const handleSkip = () => {
    const meta = categories[selectedCategory]
    if (meta?.specialBehavior === 'music-trivia' && selectedDecade) {
      handleDecadeSelect(selectedDecade)
    } else {
      getRandomQuestion(selectedCategory)
    }
  }

  const leaveQuestion = () => {
    const { category, question } = drawn.current ?? {}
    if (category) {
      setCategoryQuestions((prev) => ({ ...prev, [category]: [...prev[category], question] }))
    }
    drawn.current = null
    setQuestionSource(null)
    setTimerActive(false)
    setPlayerWhoAnswered(null)
    setSelectedDecade(null)
  }

  const backFromPhase = () => {
    switch (phase) {
      case 'showing-question':
        leaveQuestion()
        withTransition(() => setPhase('selecting-category'))
        return true
      case 'selecting-decade':
        withTransition(() => setPhase('selecting-category'))
        return true
      case 'selecting-custom-categories':
        withTransition(() => setPhase('selecting-mode'))
        return true
      case 'selecting-mode':
        if (!mode) return false
        withTransition(() => setPhase('selecting-category'))
        return true
      default:
        return false
    }
  }

  /**
   * Undo one step of navigation, for the Android back button.
   *
   * Closes the confirm modal or leaderboard first, then steps back one screen. A question that is
   * left goes back into its pool and the turn stays with the same player. Votes are never undone.
   *
   * @returns {boolean} False on screens with nothing to step back to (category pick, rating,
   *   game over), so the caller can offer to exit.
   */
  const goBack = () => {
    if (!gameStarted) return false
    if (confirmModal) {
      setConfirmModal(null)
      return true
    }
    if (showLeaderboard) {
      setShowLeaderboard(false)
      return true
    }
    return backFromPhase()
  }

  /**
   * Ask before closing the app so a game in progress isn't left by accident.
   *
   * @returns {boolean} True if the confirm opened; false outside a game, where exiting is harmless.
   */
  const offerExit = () => {
    if (!gameStarted) return false
    setConfirmModal({
      title: t('modal.exitApp.title'),
      message: t('modal.exitApp.message'),
      confirmLabel: t('modal.exitApp.confirm'),
      onConfirm: () => {
        setConfirmModal(null)
        exitApp()
      },
    })
    return true
  }

  const sortedPlayers = Array.isArray(players) ? rankPlayers(players, ratings) : []
  const prediction = currentPrediction()
  const [first, second] = sortedPlayers
  const leaderName =
    mode !== 'couples' && first && second && first.total > second.total ? first.name : null
  const awards =
    phase === 'game-over' && Array.isArray(players)
      ? computeAwards(players, ratings, mode, groupCardsState)
      : []
  const round = Math.min(currentRound(ratings, playerCount), rounds)

  return {
    gameStarted,
    players,
    phase,
    currentPlayer,
    currentQuestion,
    playerWhoAnswered,
    selectedCategory,
    selectedDecade,
    categoryQuestions,
    timerActive,
    confirmModal,
    toast,
    showLeaderboard,
    ratings,
    mode,
    customCategories,
    rounds,
    round,
    prediction,
    pendingPrediction,
    questionSource,
    groupCard,
    awards,
    scoreEvent,
    leaderName,
    isFinalRound: round === rounds,
    filteredCategories,
    sortedPlayers,
    startGame,
    selectMode,
    confirmCustomCategories,
    showModeSelector,
    resetGame,
    replayGame,
    handleCategorySelect,
    handleDecadeSelect,
    proceedToRating,
    handleTimerComplete,
    submitRating,
    submitPrediction,
    submitGroupCard,
    skipGroupCard,
    handleSkip,
    goBack,
    offerExit,
    calculateAvailableCounts,
    calculateSongsByDecade,
    setConfirmModal,
    setToast,
    setShowLeaderboard,
  }
}
