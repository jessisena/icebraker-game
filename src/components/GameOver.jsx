import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import AvatarGlyph from './AvatarGlyph'
import Button from './primitives/Button'
import styles from './GameOver.module.css'

const MEDALS = ['🥇', '🥈', '🥉']

const AWARD_EMOJI = {
  crowdFavourite: '👏',
  onFire: '🔥',
  explorer: '🧭',
  braveSoul: '🦁',
  comeback: '🚀',
  mindReader: '🔮',
  mostLikely: '😏',
}

function Awards({ awards, players }) {
  const { t } = useTranslation()
  if (awards.length === 0) return null

  return (
    <section className={styles.awards} aria-labelledby="awards-heading">
      <h2 id="awards-heading" className={styles.awardsHeading}>
        {t('awards.heading')}
      </h2>
      <ul className={styles.awardList}>
        {awards.map(({ key, playerName }) => {
          const winner = players.find((p) => p.name === playerName)
          return (
            <li key={key} className={styles.award}>
              <span className={styles.awardEmoji} aria-hidden="true">
                {AWARD_EMOJI[key]}
              </span>
              <div className={styles.awardText}>
                <h3 className={styles.awardTitle}>{t(`awards.${key}.title`)}</h3>
                <p className={styles.awardDescription}>{t(`awards.${key}.description`)}</p>
              </div>
              <div className={styles.winner}>
                <AvatarGlyph name={winner.avatar} color={winner.color} size="sm" />
                <span className={styles.winnerName} style={{ color: winner.color }}>
                  {winner.name}
                </span>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

const rankedPlayerShape = PropTypes.shape({
  name: PropTypes.string.isRequired,
  avatar: PropTypes.string.isRequired,
  color: PropTypes.string.isRequired,
  total: PropTypes.number.isRequired,
  tally: PropTypes.shape({
    good: PropTypes.number.isRequired,
    neutral: PropTypes.number.isRequired,
    bad: PropTypes.number.isRequired,
  }).isRequired,
})

const awardShape = PropTypes.shape({
  key: PropTypes.oneOf(Object.keys(AWARD_EMOJI)).isRequired,
  playerName: PropTypes.string.isRequired,
})

Awards.propTypes = {
  awards: PropTypes.arrayOf(awardShape).isRequired,
  players: PropTypes.arrayOf(rankedPlayerShape).isRequired,
}

export default function GameOver({ players, awards, onReplay, onReset }) {
  const { t } = useTranslation()

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>{t('gameOver.title')}</h1>
      <p className={styles.subtitle}>{t('gameOver.subtitle')}</p>

      <ol className={styles.standings}>
        {players.map((player, i) => (
          <li key={player.name} className={styles.row}>
            <span className={styles.medal}>{MEDALS[i] ?? `${i + 1}.`}</span>
            <AvatarGlyph name={player.avatar} color={player.color} size="md" />
            <div className={styles.info}>
              <span className={styles.name} style={{ color: player.color }}>
                {player.name}
              </span>
              <span className={styles.score}>{t('vote.points', { count: player.total })}</span>
              <span className={styles.tally} role="img" aria-label={t('vote.tally', player.tally)}>
                👍 {player.tally.good} · 😐 {player.tally.neutral} · 👎 {player.tally.bad}
              </span>
            </div>
          </li>
        ))}
      </ol>

      <Awards awards={awards} players={players} />

      <div className={styles.actions}>
        <Button onClick={onReplay}>{t('gameOver.replay')}</Button>
        <Button variant="ghost" onClick={onReset}>
          {t('gameOver.changePlayers')}
        </Button>
      </div>
    </div>
  )
}

GameOver.propTypes = {
  players: PropTypes.arrayOf(rankedPlayerShape).isRequired,
  awards: PropTypes.arrayOf(awardShape).isRequired,
  onReplay: PropTypes.func.isRequired,
  onReset: PropTypes.func.isRequired,
}
