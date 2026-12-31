import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import i18n from './i18n'
import useGame from './hooks/useGame'
import useLocalStorage from './hooks/useLocalStorage'
import { useBackHandler, handleBack } from './native/backHandler'
import { onBackButton, exitApp, matchSystemBarsToTheme } from './native/platform'
import Onboarding from './components/onboarding/Onboarding'
import ModeSelector from './components/ModeSelector'
import CustomCategoryPicker from './components/CustomCategoryPicker'
import CategorySelector from './components/CategorySelector'
import DecadeSelector from './components/DecadeSelector'
import QuestionCard from './components/QuestionCard'
import RatingPanel from './components/RatingPanel'
import Leaderboard from './components/Leaderboard'
import ScoreStrip from './components/ScoreStrip'
import PredictionPanel from './components/PredictionPanel'
import GroupCard from './components/GroupCard'
import GameOver from './components/GameOver'
import PrefsToggles from './components/PrefsToggles'
import Button from './components/primitives/Button'
import Modal from './components/primitives/Modal'
import Toast from './components/primitives/Toast'
import styles from './App.module.css'

function App() {
  const [lang, setLang] = useLocalStorage('lang', 'es')
  const [themeMode, setThemeMode] = useLocalStorage('themeMode', 'dark')
  const { t } = useTranslation()

  useEffect(() => {
    document.documentElement.dataset.theme = themeMode
    matchSystemBarsToTheme(themeMode)
  }, [themeMode])
  useEffect(() => {
    i18n.changeLanguage(lang)
    document.documentElement.lang = lang
  }, [lang])

  const game = useGame()
  useBackHandler(() => game.goBack() || game.offerExit())
  useEffect(
    () =>
      onBackButton(() => {
        if (!handleBack()) exitApp()
      }),
    []
  )

  const toggleLang = () => setLang((l) => (l === 'es' ? 'en' : 'es'))
  const toggleTheme = () => setThemeMode((m) => (m === 'dark' ? 'light' : 'dark'))

  if (!game.gameStarted) {
    return (
      <Onboarding
        onComplete={game.startGame}
        prefsSlot={
          <PrefsToggles
            lang={lang}
            onLangToggle={toggleLang}
            themeMode={themeMode}
            onThemeToggle={toggleTheme}
          />
        }
      />
    )
  }

  const currentPlayerData = game.players[game.currentPlayer]
  const nextIdx = (game.currentPlayer + 1) % game.players.length
  const nextPlayerData = game.players[nextIdx]
  const raters = game.players.filter((_, i) => i !== game.currentPlayer)

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <ScoreStrip
          players={game.players}
          ranked={game.sortedPlayers}
          currentPlayerName={currentPlayerData.name}
          scoreEvent={game.scoreEvent}
          leaderName={game.leaderName}
        />
        <h1 className={styles.playerNames}>
          {game.players.map((p, i) => (
            <span key={p.name}>
              {i > 0 && ' + '}
              <span style={{ color: p.color }}>{p.name}</span>
            </span>
          ))}
        </h1>
        {game.phase !== 'game-over' && (
          <p className={styles.roundPill}>
            {game.isFinalRound
              ? t('game.finalRound')
              : t('game.round', { round: game.round, rounds: game.rounds })}
          </p>
        )}
        <div className={styles.headerActions}>
          <Button onClick={() => game.setShowLeaderboard(true)}>{t('game.leaderboard')}</Button>
          <Button variant="ghost" onClick={game.showModeSelector}>
            {t('game.changeMode')}
          </Button>
          <Button variant="ghost" onClick={game.resetGame}>
            {t('game.changePlayers')}
          </Button>
          <PrefsToggles
            lang={lang}
            onLangToggle={toggleLang}
            themeMode={themeMode}
            onThemeToggle={toggleTheme}
          />
        </div>
      </header>

      <div className={styles.phaseContent}>
        {game.phase === 'selecting-mode' && (
          <ModeSelector
            currentMode={game.mode}
            onModeSelect={game.selectMode}
            playerCount={game.players.length}
          />
        )}

        {game.phase === 'selecting-custom-categories' && (
          <CustomCategoryPicker
            defaultSelected={game.customCategories}
            onConfirm={game.confirmCustomCategories}
            confirmLabel={t('customMode.save')}
            counts={game.calculateAvailableCounts()}
            onBack={game.showModeSelector}
            framed
          />
        )}

        {game.phase === 'selecting-category' && (
          <CategorySelector
            currentPlayerData={currentPlayerData}
            onCategorySelect={game.handleCategorySelect}
            availableCounts={game.calculateAvailableCounts()}
            categories={game.filteredCategories}
          />
        )}

        {game.phase === 'selecting-decade' && (
          <DecadeSelector
            opponentData={nextPlayerData}
            onDecadeSelect={game.handleDecadeSelect}
            availableSongsByDecade={game.calculateSongsByDecade()}
          />
        )}

        {game.phase === 'showing-question' && (
          <>
            <div className={styles.turnBanner}>
              <p className={styles.turnNext}>
                {t('game.nextTurn')}:{' '}
                <strong style={{ color: nextPlayerData.color }}>{nextPlayerData.name}</strong>
              </p>
              <p className={styles.turnNow}>
                {t('game.nowPlaying')}:{' '}
                <strong style={{ color: currentPlayerData.color }}>{currentPlayerData.name}</strong>
              </p>
            </div>
            <QuestionCard
              currentQuestion={game.currentQuestion}
              currentPlayerData={currentPlayerData}
              proceedToRating={game.proceedToRating}
              handleSkip={game.handleSkip}
              selectedCategory={game.selectedCategory}
              timerActive={game.timerActive}
              onTimerComplete={game.handleTimerComplete}
              prediction={game.prediction}
              surpriseSource={game.selectedCategory === 'all' ? game.questionSource : null}
            />
          </>
        )}

        {game.phase === 'showing-rating' && (
          <>
            <div className={styles.sheetBackdrop} />
            <RatingPanel
              playerWhoAnswered={game.playerWhoAnswered}
              raters={raters}
              submitRating={game.submitRating}
              categoryKey={game.selectedCategory}
            />
          </>
        )}

        {game.phase === 'showing-prediction-rating' && game.pendingPrediction && (
          <>
            <div className={styles.sheetBackdrop} />
            <PredictionPanel
              guesser={game.pendingPrediction.guesser}
              answerer={game.pendingPrediction.answerer}
              onSubmit={game.submitPrediction}
            />
          </>
        )}

        {game.phase === 'showing-group-card' && game.groupCard && (
          <GroupCard
            card={game.groupCard.card}
            format={game.groupCard.format}
            players={game.players}
            mode={game.mode}
            starterName={currentPlayerData.name}
            onSubmit={game.submitGroupCard}
            onSkip={game.skipGroupCard}
          />
        )}

        {game.phase === 'game-over' && (
          <GameOver
            players={game.sortedPlayers}
            awards={game.awards}
            onReplay={game.replayGame}
            onReset={game.resetGame}
          />
        )}
      </div>

      {game.showLeaderboard && (
        <div className={styles.overlay} onClick={() => game.setShowLeaderboard(false)}>
          <div className={styles.overlayContent} onClick={(e) => e.stopPropagation()}>
            <Leaderboard
              players={game.sortedPlayers}
              onClose={() => game.setShowLeaderboard(false)}
              onReset={game.resetGame}
            />
          </div>
        </div>
      )}

      <Modal
        open={!!game.confirmModal}
        title={game.confirmModal?.title ?? ''}
        message={game.confirmModal?.message}
        confirmLabel={game.confirmModal?.confirmLabel ?? 'Confirmar'}
        onConfirm={game.confirmModal?.onConfirm ?? (() => game.setConfirmModal(null))}
        onCancel={() => game.setConfirmModal(null)}
      />

      <Toast message={game.toast} onDismiss={() => game.setToast('')} />
    </div>
  )
}

export default App
