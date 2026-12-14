import type { Face } from '../lib/arrange'

/**
 * Where each girl's face sits in her card render (fractions of the square: centre x,
 * centre y, face width). Measured by eye on a 10% grid for every card that is
 * placed by face on the page (see CAST in cards.ts); checked by drawing them back.
 */
export const FACES: Record<number, Face> = {
  // Thanksgiving Pick-up URs — the day hero (white summer dresses)
  2955: { x: 0.5, y: 0.36, w: 0.12 }, 2959: { x: 0.51, y: 0.34, w: 0.12 }, 2956: { x: 0.5, y: 0.35, w: 0.12 },
  2961: { x: 0.51, y: 0.36, w: 0.12 }, 2963: { x: 0.5, y: 0.38, w: 0.12 }, 2960: { x: 0.5, y: 0.36, w: 0.12 },
  2957: { x: 0.51, y: 0.36, w: 0.12 }, 2958: { x: 0.5, y: 0.36, w: 0.12 }, 2962: { x: 0.5, y: 0.37, w: 0.12 },
  // Fantastic Departure! — the night stage
  2830: { x: 0.51, y: 0.35, w: 0.13 }, 2831: { x: 0.52, y: 0.35, w: 0.13 }, 2841: { x: 0.505, y: 0.37, w: 0.13 },
  2835: { x: 0.51, y: 0.37, w: 0.13 }, 2832: { x: 0.5, y: 0.35, w: 0.13 }, 2842: { x: 0.5, y: 0.38, w: 0.13 },
  2833: { x: 0.51, y: 0.36, w: 0.12 }, 2834: { x: 0.5, y: 0.39, w: 0.12 }, 2843: { x: 0.51, y: 0.38, w: 0.12 },
  // 6th Anniversary Limited URs — the unit trios
  2034: { x: 0.5, y: 0.33, w: 0.13 }, 2036: { x: 0.51, y: 0.33, w: 0.13 }, 2035: { x: 0.5, y: 0.31, w: 0.13 },
  1952: { x: 0.5, y: 0.33, w: 0.13 }, 1953: { x: 0.51, y: 0.33, w: 0.13 }, 1951: { x: 0.49, y: 0.37, w: 0.13 },
  2005: { x: 0.5, y: 0.38, w: 0.13 }, 2006: { x: 0.51, y: 0.38, w: 0.13 }, 2007: { x: 0.48, y: 0.4, w: 0.13 },
  // Awaken the power — school uniforms, the member pages
  2627: { x: 0.51, y: 0.32, w: 0.13 }, 2632: { x: 0.52, y: 0.31, w: 0.13 }, 2628: { x: 0.5, y: 0.31, w: 0.12 },
  2634: { x: 0.51, y: 0.31, w: 0.13 }, 2636: { x: 0.49, y: 0.34, w: 0.12 }, 2633: { x: 0.49, y: 0.34, w: 0.13 },
  2629: { x: 0.49, y: 0.34, w: 0.12 }, 2630: { x: 0.5, y: 0.36, w: 0.12 }, 2635: { x: 0.5, y: 0.35, w: 0.12 },
}

/** Her face in a card; an unmeasured card gets the typical position of an Aqours UR render. */
export const faceOf = (id: number): Face => FACES[id] ?? { x: 0.5, y: 0.34, w: 0.13 }
