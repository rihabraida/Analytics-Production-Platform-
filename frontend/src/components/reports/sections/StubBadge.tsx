"use client"

interface Props { text?: string }

export default function StubBadge({ text = "Backend module pending — values are reference data." }: Props) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 8,
      padding: "6px 10px", borderRadius: 6,
      background: "#fff3cd",
      border: "1px solid rgba(204,106,0,0.3)",
      fontSize: 10, fontWeight: 600,
      color: "#7a5200",
    }}>
      <span style={{
        fontSize: 8, fontWeight: 900, letterSpacing: "0.1em",
        padding: "2px 6px", borderRadius: 3,
        background: "#7a5200", color: "#fff",
      }}>DATA STUB</span>
      <span>{text}</span>
    </div>
  )
}
