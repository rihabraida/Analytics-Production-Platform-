export const C = {
  surface:           "#f8faf6",
  surfaceContLowest: "#ffffff",
  surfaceContLow:    "#f2f4f1",
  surfaceCont:       "#edeeeb",
  surfaceContHigh:   "#e7e9e5",
  onSurface:         "#191c1a",
  onSurfaceVar:      "#3f493f",
  outline:           "#6f7a6e",
  outlineVar:        "#becabc",
  primary:           "#00612c",
  primaryContainer:  "#1a7c3e",
  primaryFixed:      "#99f7ab",
  primaryFixedDim:   "#7eda91",
  secondary:         "#166c36",
  tertiary:          "#45584b",
  error:             "#ba1a1a",
  errorContainer:    "#ffdad6",
  warning:           "#7a5200",
  warningContainer:  "#ffddb3",
  white:             "#ffffff",
} as const

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10)
}
