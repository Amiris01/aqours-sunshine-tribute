/**
 * The selected single as the thing itself: a CD jacket, with the disc (its label printed
 * with the same art) sliding out from behind it when the song is chosen and spinning
 * while it plays. Pausing stops the disc where it is. All motion is CSS transform,
 * so the compositor does it; under reduced motion the disc sits out, still.
 */
export function CdStage({ id, cover, alt, spinning, className = '' }: { id: string; cover: string; alt: string; spinning: boolean; className?: string }) {
  return (
    <div data-testid="cd-stage" data-spinning={spinning ? 'true' : 'false'} className={`relative ${className}`}>
      {/* The disc, behind the jacket. Keyed so it slides out again for each new choice. */}
      <div key={`disc-${id}`} aria-hidden="true" className="cd-out absolute left-[32%] top-[13%] aspect-square w-[66%]">
        <div className={`cd-spin relative size-full rounded-full ${spinning ? '' : '[animation-play-state:paused]'}`}>
          {/* The playing surface: silver, with the faint colour a CD throws back. */}
          <span className="absolute inset-0 rounded-full bg-[conic-gradient(from_30deg,#cfd6df,#eef1f4,#c9d7e6,#e9e3ee,#d3dbe4,#f1f3f5,#cfd6df)]" />
          {/* The printed label: the single's art. */}
          <img src={cover} alt="" decoding="async" className="absolute inset-[3%] size-[94%] rounded-full object-cover" />
          {/* Clear plastic hub and the centre hole. */}
          <span className="absolute inset-[36%] rounded-full bg-[#dfe4ea]/85 ring-1 ring-black/10" />
          <span className="absolute inset-[45.5%] rounded-full bg-night" />
        </div>
      </div>
      {/* The jacket, in front. */}
      <img
        key={`jacket-${id}`}
        src={cover}
        alt={alt}
        decoding="async"
        className="jacket-in absolute left-0 top-[8%] aspect-square w-[78%] object-cover shadow-[0_2px_6px_rgba(0,0,0,0.5)]"
      />
    </div>
  )
}
