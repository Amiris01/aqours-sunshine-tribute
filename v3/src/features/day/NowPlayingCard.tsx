import { useShallow } from 'zustand/react/shallow'
import { releases } from '../../content/discography'
import { PauseIcon, PlayIcon } from '../../lib/icons'
import { useT } from '../../i18n'
import { usePlayer } from '../../store/player'

/** A small ticket stub in the hero's corner: the first track, then whatever is playing. */
export function NowPlayingCard({ className = '' }: { className?: string }) {
  const t = useT()
  const { track, playing, active } = usePlayer(
    useShallow((s) => ({ track: s.index >= 0 ? s.queue[s.index] : undefined, playing: s.status === 'playing', active: s.index >= 0 })),
  )
  const shown = track ?? releases[0]!
  return (
    <div data-testid="np-card" className={`flex w-80 items-stretch border border-ink/80 bg-paper text-ink ${className}`}>
      <img src={shown.cover} alt="" width={64} height={64} className="size-16 shrink-0 object-cover" />
      <div className="min-w-0 flex-1 px-3 py-2">
        <p className="text-sm text-ink-soft">{active ? t('np.nowPlaying') : t('hero.firstTrack')}</p>
        <p className="mt-1 line-clamp-2 text-sm font-bold leading-tight">{shown.title}</p>
      </div>
      <button
        type="button"
        onClick={() => (active ? usePlayer.getState().toggle() : usePlayer.getState().playAt(0))}
        aria-label={active ? (playing ? t('np.pause') : t('np.play')) : t('hero.play')}
        className="grid w-12 shrink-0 place-items-center border-l border-ink/80 transition hover:bg-ink hover:text-paper"
      >
        {playing ? <PauseIcon /> : <PlayIcon />}
      </button>
    </div>
  )
}
