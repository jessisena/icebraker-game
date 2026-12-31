import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import AvatarGlyph from './AvatarGlyph'
import styles from './ScoreStrip.module.css'

const playerShape = PropTypes.shape({
  name: PropTypes.string.isRequired,
  avatar: PropTypes.string.isRequired,
  color: PropTypes.string.isRequired,
})

/**
 * Compact score chips for the game header, one per player in roster order.
 *
 * Points just earned float up from the scorer's chip as "+N", the sole leader wears a crown, and
 * a visually hidden live region reads the full feedback sentence to screen readers.
 *
 * Args:
 *   players: Roster in turn order; sets the chip order.
 *   ranked: `rankPlayers` output; supplies each player's total.
 *   currentPlayerName: Name of the player whose turn it is; their chip is
 *     highlighted and marked with `aria-current`.
 *   scoreEvent: The last points earned, `{ id, name, points, message }`, or null. A new `id`
 *     replays the animation even when the same player scores twice in a row.
 *   leaderName: Name of the sole leader to crown, or null for a tie or Couples mode.
 */
export default function ScoreStrip({
  players,
  ranked,
  currentPlayerName,
  scoreEvent = null,
  leaderName = null,
}) {
  const { t } = useTranslation()
  const totals = new Map(ranked.map((p) => [p.name, p.total]))

  return (
    <div className={styles.wrapper}>
      <ul className={styles.strip} aria-label={t('scoreStrip.label')}>
        {players.map((player) => {
          const total = totals.get(player.name) ?? 0
          const isCurrent = player.name === currentPlayerName
          const isLeader = player.name === leaderName
          const scored = scoreEvent?.name === player.name && scoreEvent.points > 0
          const label = t('scoreStrip.chip', { name: player.name, count: total })
          return (
            <li
              key={player.name}
              className={isCurrent ? `${styles.chip} ${styles.current}` : styles.chip}
              style={{ color: player.color }}
              aria-label={isLeader ? `${label}, ${t('scoreStrip.leading')}` : label}
              aria-current={isCurrent ? 'true' : undefined}
            >
              {isLeader && (
                <span className={styles.crown} aria-hidden="true">
                  👑
                </span>
              )}
              <AvatarGlyph
                name={player.avatar}
                color={player.color}
                size="sm"
                className={styles.glyph}
              />
              <span
                key={scored ? `total-${scoreEvent.id}` : 'total'}
                className={scored ? `${styles.total} ${styles.bumped}` : styles.total}
                aria-hidden="true"
              >
                {total}
              </span>
              {scored && (
                <span key={scoreEvent.id} className={styles.delta} aria-hidden="true">
                  +{scoreEvent.points}
                </span>
              )}
            </li>
          )
        })}
      </ul>
      <p className={styles.srOnly} role="status" aria-live="polite">
        {scoreEvent?.message ?? ''}
      </p>
    </div>
  )
}

ScoreStrip.propTypes = {
  players: PropTypes.arrayOf(playerShape).isRequired,
  ranked: PropTypes.arrayOf(
    PropTypes.shape({
      name: PropTypes.string.isRequired,
      total: PropTypes.number.isRequired,
    })
  ).isRequired,
  currentPlayerName: PropTypes.string,
  scoreEvent: PropTypes.shape({
    id: PropTypes.number.isRequired,
    name: PropTypes.string.isRequired,
    points: PropTypes.number.isRequired,
    message: PropTypes.string.isRequired,
  }),
  leaderName: PropTypes.string,
}
