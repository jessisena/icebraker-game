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
 * Args:
 *   players: Roster in turn order; sets the chip order.
 *   ranked: `rankPlayers` output; supplies each player's total.
 *   currentPlayerName: Name of the player whose turn it is; their chip is
 *     highlighted and marked with `aria-current`.
 */
export default function ScoreStrip({ players, ranked, currentPlayerName }) {
  const { t } = useTranslation()
  const totals = new Map(ranked.map((p) => [p.name, p.total]))

  return (
    <ul className={styles.strip} aria-label={t('scoreStrip.label')}>
      {players.map((player) => {
        const total = totals.get(player.name) ?? 0
        const isCurrent = player.name === currentPlayerName
        return (
          <li
            key={player.name}
            className={isCurrent ? `${styles.chip} ${styles.current}` : styles.chip}
            style={{ color: player.color }}
            aria-label={t('scoreStrip.chip', { name: player.name, count: total })}
            aria-current={isCurrent ? 'true' : undefined}
          >
            <AvatarGlyph
              name={player.avatar}
              color={player.color}
              size="sm"
              className={styles.glyph}
            />
            <span className={styles.total} aria-hidden="true">
              {total}
            </span>
          </li>
        )
      })}
    </ul>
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
}
