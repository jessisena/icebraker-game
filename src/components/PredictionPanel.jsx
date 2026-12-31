import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { RATING } from '../data/ratings'
import styles from './PredictionPanel.module.css'

const JUDGE_OPTIONS = [
  { key: 'spotOn', value: RATING.good, emoji: '🎯' },
  { key: 'close', value: RATING.neutral, emoji: '🤏' },
  { key: 'wayOff', value: RATING.bad, emoji: '🙈' },
]

export default function PredictionPanel({ guesser, answerer, onSubmit }) {
  const { t } = useTranslation()

  return (
    <div className={styles.container}>
      <div className={styles.handle} aria-hidden="true" />
      <h2 className={styles.title}>
        {t('prediction.judgeTitle', { answerer: answerer.name, guesser: guesser.name })}
      </h2>

      <div className={styles.voteGrid}>
        {JUDGE_OPTIONS.map((option) => (
          <button
            key={option.key}
            type="button"
            className={styles.voteButton}
            onClick={() => onSubmit(option.value)}
          >
            <span className={styles.voteEmoji} aria-hidden="true">
              {option.emoji}
            </span>
            <span className={styles.voteLabel}>{t(`prediction.${option.key}`)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

const playerShape = PropTypes.shape({
  name: PropTypes.string.isRequired,
  color: PropTypes.string,
})

PredictionPanel.propTypes = {
  guesser: playerShape.isRequired,
  answerer: playerShape.isRequired,
  onSubmit: PropTypes.func.isRequired,
}
