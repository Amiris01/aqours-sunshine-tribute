// One inline SVG icon set: 16px box, 1.75 stroke, currentColor.
// Replaces the Unicode glyphs (▶ ❚❚ ⏮ ⏭ × ↓) that render differently per OS font.
function Icon({ children, filled = false }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

export const PlayIcon = () => (
  <Icon filled>
    <path d="M5 3.5v9l7-4.5z" />
  </Icon>
)

export const PauseIcon = () => (
  <Icon>
    <path d="M5.5 3.5v9M10.5 3.5v9" />
  </Icon>
)

export const PrevIcon = () => (
  <Icon>
    <path d="M4 3.5v9M12 3.5v9L6 8z" />
  </Icon>
)

export const NextIcon = () => (
  <Icon>
    <path d="M12 3.5v9M4 3.5v9L10 8z" />
  </Icon>
)

export const CloseIcon = () => (
  <Icon>
    <path d="M4 4l8 8M12 4l-8 8" />
  </Icon>
)

export const ArrowDownIcon = () => (
  <Icon>
    <path d="M8 3v10M4 9l4 4 4-4" />
  </Icon>
)
