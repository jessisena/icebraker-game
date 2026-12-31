import { useId } from 'react'
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { GROUP_FORMATS } from '../assets/groupCards'
import AvatarGlyph from './AvatarGlyph'
import Button from './primitives/Button'
import styles from './GroupCard.module.css'

const FORMAT_EMOJI = { whoAmongUs: '👉', wouldYouRather: '🤔', roundOf: '🔁' }

function promptText(card, lang, useCouples) {
  const text = card[lang] ?? card.es
  return (useCouples && text.couples) || text.q
}

function PlayerPicker({ players, labelId, onPick }) {
  return (
    <div className={styles.players} role="group" aria-labelledby={labelId}>
      {players.map((player) => (
        <button
          key={player.name}
          type="button"
          className={styles.playerButton}
          onClick={() => onPick(player.name)}
        >
          <AvatarGlyph name={player.avatar} color={player.color} size="md" />
          <span className={styles.playerName} style={{ color: player.color }}>
            {player.name}
          </span>
        </button>
      ))}
    </div>
  )
}

PlayerPicker.propTypes = {
  players: PropTypes.arrayOf(PropTypes.object).isRequired,
  labelId: PropTypes.string.isRequired,
  onPick: PropTypes.func.isRequired,
}

/**
 * The group card the whole table plays at the end of a round.
 *
 * whoAmongUs submits `{ mostLikely: name }` (or `{}` on a tie), roundOf submits
 * `{ winner: name }`, and wouldYouRather submits `{}`. Skip calls `onSkip()`.
 */
export default function GroupCard({ card, format, players, mode, starterName, onSubmit, onSkip }) {
  const { t, i18n } = useTranslation()
  const pickLabelId = useId()
  const isCouples = mode === 'couples'

  const instructionKey = format === 'whoAmongUs' && isCouples ? 'whoAmongUsCouples' : format

  return (
    <section className={styles.card} aria-labelledby={`${pickLabelId}-title`}>
      <p className={styles.eyebrow}>{t('groupCard.eyebrow')}</p>
      <h2 id={`${pickLabelId}-title`} className={styles.title}>
        <span aria-hidden="true">{FORMAT_EMOJI[format]} </span>
        {t(`groupCard.formats.${format}`)}
      </h2>
      <p className={styles.prompt}>{promptText(card, i18n.language, isCouples)}</p>
      <p className={styles.instruction}>
        {t(`groupCard.instructions.${instructionKey}`, { name: starterName })}
      </p>

      {format === 'wouldYouRather' ? (
        <Button size="lg" className={styles.wide} onClick={() => onSubmit({})}>
          {t('groupCard.next')}
        </Button>
      ) : (
        <>
          <p id={pickLabelId} className={styles.pickLabel}>
            {t(`groupCard.pick.${format}`)}
          </p>
          <PlayerPicker
            players={players}
            labelId={pickLabelId}
            onPick={(name) =>
              onSubmit(format === 'roundOf' ? { winner: name } : { mostLikely: name })
            }
          />
          {format === 'whoAmongUs' && (
            <Button variant="ghost" size="lg" className={styles.wide} onClick={() => onSubmit({})}>
              {t('groupCard.tie')}
            </Button>
          )}
        </>
      )}

      <button type="button" className={styles.skip} onClick={onSkip}>
        {t('groupCard.skip')}
      </button>
    </section>
  )
}

GroupCard.propTypes = {
  card: PropTypes.shape({
    id: PropTypes.string.isRequired,
    en: PropTypes.shape({ q: PropTypes.string.isRequired, couples: PropTypes.string }).isRequired,
    es: PropTypes.shape({ q: PropTypes.string.isRequired, couples: PropTypes.string }).isRequired,
  }).isRequired,
  format: PropTypes.oneOf(GROUP_FORMATS).isRequired,
  players: PropTypes.arrayOf(
    PropTypes.shape({
      name: PropTypes.string.isRequired,
      avatar: PropTypes.string.isRequired,
      color: PropTypes.string.isRequired,
    })
  ).isRequired,
  mode: PropTypes.string,
  starterName: PropTypes.string,
  onSubmit: PropTypes.func.isRequired,
  onSkip: PropTypes.func.isRequired,
}
