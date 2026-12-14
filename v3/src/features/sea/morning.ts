/**
 * Where the hero's sun stands, in pixels, for a screen of w x h. It never touches the Aqours
 * logo or the series logo: on wide screens it hangs in the sky to the right of the logo,
 * low over the bay; on phones and upright tablets (the logo spans the width) it sits just
 * above the horizon, under the logo and right of the tagline. The drawn sun (Hero) and the
 * three.js one (MORNING_SUN) both use this box, so they change over without a jump.
 */
export function heroSunBox(w: number, h: number): { left: number; top: number; size: number } {
  const wide = w >= 768 && w > h
  if (wide) {
    const logo = Math.min(0.46 * w, 0.66 * h) // as the h1: w-[min(46vw,66svh)]
    const side = (w - logo) / 2 // free sky right of the logo
    const horizon = 0.6 * h
    // Clear of the series logo above (ends ~140px down) and of the horizon below.
    const size = Math.max(96, Math.min(300, 0.62 * side, horizon - 0.06 * h - 148))
    return { left: w - side / 2 - size / 2, top: horizon - 0.06 * h - size, size }
  }
  const size = Math.min((w >= 768 ? 0.2 : 0.3) * w, 220)
  const horizon = 0.47 * h
  return { left: 0.9 * w - size, top: horizon - 0.03 * h - size, size }
}

/**
 * The hero's sun as shares of the screen, for the three.js bay.
 * `p`: how far the hero has been scrolled away (0..1); the sun lags behind a little.
 */
export function MORNING_SUN(p: number, w: number, h: number): { x: number; y: number; r: number } {
  const b = heroSunBox(w, h)
  return { x: (b.left + b.size / 2) / w, y: (b.top + b.size / 2 + 0.6 * b.size * p) / h, r: b.size / 2 / h }
}
