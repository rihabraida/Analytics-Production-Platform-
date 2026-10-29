"use client"

export default function Icon({ name, size = 18, color = "currentColor", fill = false }: {
  name: string; size?: number; color?: string; fill?: boolean
}) {
  return (
    <span className="material-symbols-outlined" style={{
      fontSize: size, color, lineHeight: 1, flexShrink: 0, display: "inline-block",
      fontVariationSettings: fill ? "'FILL' 1, 'wght' 400" : "'FILL' 0, 'wght' 300",
    }}>{name}</span>
  )
}
