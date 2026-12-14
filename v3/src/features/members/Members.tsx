import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { members } from '../../content/members'
import { SectionHeading } from '../../lib/SectionHeading'
import { ErrorBoundary } from '../../lib/ErrorBoundary'
import { useMemberView } from '../../store/memberView'
import { MemberPanel } from './MemberPanel'
import { morph } from '../../lib/morph'
import { whenIdle } from '../../lib/whenIdle'
import { profileGlyphs, warmGlyphs } from '../../lib/fontWarm'
import { useLang } from '../../store/lang'

// Radix Dialog + the spread load separately: while the page is idle, or on the first open.
const loadMemberView = () => import('./MemberView')
const MemberView = lazy(() => loadMemberView().then((mod) => ({ default: mod.MemberView })))

export function Members() {
  const openNum = useMemberView((s) => s.openNum)
  const cardRefs = useRef(new Map<string, HTMLButtonElement>())
  const everOpened = useRef(false)
  if (openNum) everOpened.current = true
  // Mount the (closed) view once its code has arrived in idle time, so the first open
  // renders at once, like every later one (no lazy-loading pause inside the morph).
  const [viewReady, setViewReady] = useState(false)
  useEffect(() => whenIdle(() => void loadMemberView().then(() => setViewReady(true))), [])
  // Her name and profile need font slices the page may not have loaded yet: fetch them
  // while idle, so a font swap never re-lays-out the page in the middle of the morph.
  const lang = useLang((s) => s.lang)
  useEffect(() => whenIdle(() => void warmGlyphs(profileGlyphs(lang), [400, 700])), [lang])

  // The profile's art area: where a member's card grows to when her page opens.
  const stage = () => document.querySelector<HTMLElement>('[data-testid="member-stage"]')
  // Return focus to whatever opened the view (a penlight), else her page.
  const returnFocus = (num: string) => {
    const opener = useMemberView.getState().opener
    ;(opener?.isConnected ? opener : cardRefs.current.get(num))?.focus()
  }

  return (
    <section id="members" className="relative scroll-mt-14 bg-[var(--color-noon)] pb-16 pt-24 text-ink md:pb-24 md:pt-32">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <SectionHeading title="members.h2" />
      </div>
      <ul
        className="mx-auto mt-10 grid max-w-[1440px] grid-cols-2 gap-x-3 gap-y-8 px-5 sm:mt-16 sm:grid-cols-3 sm:gap-4 md:px-10 lg:gap-6"
      >
        {members.map((m, i) => (
          <li key={m.num} className={i === members.length - 1 ? 'max-sm:col-span-2' : undefined}>
            <MemberPanel
              member={m}
              wide={i === members.length - 1}
              onOpen={() => morph('member', cardRefs.current.get(m.num) ?? null, () => useMemberView.getState().open(m.num), stage)}
              ref={(el) => {
                if (el) cardRefs.current.set(m.num, el)
                else cardRefs.current.delete(m.num)
              }}
            />
          </li>
        ))}
      </ul>
      {(everOpened.current || viewReady) && (
        <ErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <MemberView
              num={openNum}
              onNavigate={(num) => useMemberView.getState().navigate(num)}
              onClose={() => {
                // Shrink back into her card when it is on screen; otherwise just close.
                const num = useMemberView.getState().openNum
                const card = num ? cardRefs.current.get(num) : undefined
                const onScreen = card && card.getBoundingClientRect().bottom > 0 && card.getBoundingClientRect().top < innerHeight
                morph('member', onScreen ? stage() : null, () => useMemberView.getState().close(), () => card ?? null)
              }}
              returnFocus={returnFocus}
            />
          </Suspense>
        </ErrorBoundary>
      )}
    </section>
  )
}
