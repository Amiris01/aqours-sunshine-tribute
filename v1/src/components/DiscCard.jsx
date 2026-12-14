import { useReveal } from '../hooks'
import { useLang } from '../i18n/LanguageContext'
import { PlayIcon } from './Icons'

export default function DiscCard({ d, isPlaying, onPlay }) {
  const [ref, shown] = useReveal()
  const { t } = useLang()

  return (
    <button
      ref={ref}
      type="button"
      className={`disc-tile reveal${shown ? ' in' : ''}${isPlaying ? ' playing' : ''}`}
      onClick={onPlay}
      aria-label={t('disc.play', { title: d.title })}
    >
      <div className="disc-art">
        {d.cover ? (
          <img src={d.cover} alt="" loading="lazy" />
        ) : (
          <div className="disc-art-fallback" />
        )}
        <span className="disc-tint" />
        <span className="disc-play" aria-hidden="true">
          {isPlaying ? (
            // equalizer bars when this track is the one playing
            <span className="disc-eq">
              <i />
              <i />
              <i />
            </span>
          ) : (
            <PlayIcon />
          )}
        </span>
        <div className="disc-meta">
          <span className="disc-year">{d.year}</span>
          <span className="disc-title">{d.title}</span>
        </div>
      </div>
    </button>
  )
}
