interface KpiCardProps {
  label:       string
  value:       string | number
  sub:         string
  subColor?:   string
  icon:        string
  valueColor?: string
  bar?:        { pct: number; color: string }   // optional progress bar
}

export default function KpiCard({ label, value, sub, subColor = "#3f493f", icon, valueColor, bar }: KpiCardProps) {
  return (
    <div
      style={{ background: "#f2f4f1", padding: "28px 28px 24px", borderRadius: 12, display: "flex", flexDirection: "column", gap: 14, transition: "background 0.2s", cursor: "default" }}
      onMouseEnter={e => (e.currentTarget.style.background = "#fff")}
      onMouseLeave={e => (e.currentTarget.style.background = "#f2f4f1")}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <span style={{ fontSize: 10, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.12em", color: "#3f493f" }}>{label}</span>
        <span className="material-symbols-outlined" style={{ fontSize: 22, color: "rgba(0,97,44,0.25)" }}>{icon}</span>
      </div>

      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
        <span style={{ fontSize: 34, fontWeight: 700, letterSpacing: "-0.04em", color: valueColor ?? "#191c1a", lineHeight: 1 }}>
          {value}
        </span>
        <span style={{ fontSize: 11, fontWeight: 700, color: subColor }}>{sub}</span>
      </div>

      {bar && (
        <div style={{ height: 4, background: "#e1e3e0", borderRadius: 999, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${bar.pct}%`, background: bar.color, borderRadius: 999 }}/>
        </div>
      )}
    </div>
  )
}