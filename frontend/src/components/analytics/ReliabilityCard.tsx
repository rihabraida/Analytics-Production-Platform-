"use client"

interface Props {
  mtbf: number | null
  mttr: number | null
  failureCount: number
  mtbfTrend?: number[]      // recent values for sparkline
  mttrTrend?: number[]
}

const W = 200
const H = 36

function sparkline(points: number[], color: string) {
  if (points.length < 2) return null
  const min = Math.min(...points)
  const max = Math.max(...points)
  const range = max - min || 1
  const stepX = W / (points.length - 1)
  const path = points
    .map((p, i) => {
      const x = i * stepX
      const y = H - ((p - min) / range) * (H - 4) - 2
      return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(" ")

  // Area underneath the line
  const areaPath = `${path} L ${W} ${H} L 0 ${H} Z`

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id={`spark-${color.replace("#", "")}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.3}/>
          <stop offset="100%" stopColor={color} stopOpacity={0}/>
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#spark-${color.replace("#", "")})`}/>
      <path d={path} fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round"/>
    </svg>
  )
}

function Row({ label, value, unit, color, trend, hint }: {
  label: string; value: string; unit: string; color: string;
  trend?: number[]; hint?: string;
}) {
  return (
    <div style={{
      padding: "20px 22px",
      borderBottom: "1px solid #edeeeb",
      display: "flex", alignItems: "center", gap: 16,
    }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: "0.14em", color: "#6f7a6e", textTransform: "uppercase" }}>
          {label}
        </div>
        <div style={{ marginTop: 6, display: "flex", alignItems: "baseline", gap: 6 }}>
          <span style={{ fontSize: 32, fontWeight: 900, color: "#191c1a", letterSpacing: "-0.03em", fontFamily: "monospace", lineHeight: 1 }}>
            {value}
          </span>
          <span style={{ fontSize: 12, fontWeight: 700, color: "#6f7a6e" }}>{unit}</span>
        </div>
        {hint && <div style={{ marginTop: 4, fontSize: 11, color: "#6f7a6e" }}>{hint}</div>}
      </div>
      <div style={{ flexShrink: 0 }}>
        {trend && trend.length > 1
          ? sparkline(trend, color)
          : <div style={{ width: W, height: H, display: "flex", alignItems: "center", justifyContent: "center", color: "#cbd5e1", fontSize: 10, fontWeight: 700, letterSpacing: "0.1em" }}>NO TREND</div>
        }
      </div>
    </div>
  )
}

export default function ReliabilityCard({ mtbf, mttr, failureCount, mtbfTrend, mttrTrend }: Props) {
  return (
    <div style={{
      background: "#fff",
      borderRadius: 16,
      border: "1px solid rgba(190,202,188,0.25)",
      overflow: "hidden",
    }}>
      <div style={{ padding: "20px 22px", borderBottom: "1px solid #edeeeb" }}>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.16em", color: "#00612c", fontFamily: "monospace" }}>
          RELIABILITY
        </div>
        <h3 style={{ margin: "4px 0 0", fontSize: 18, fontWeight: 800, letterSpacing: "-0.02em" }}>
          MTBF · MTTR · Failures
        </h3>
      </div>

      <Row
        label="MTBF — Mean Time Between Failures"
        value={mtbf !== null ? mtbf.toFixed(1) : "—"}
        unit="hours"
        color="#00612c"
        trend={mtbfTrend}
        hint="Higher is better"
      />
      <Row
        label="MTTR — Mean Time To Repair"
        value={mttr !== null ? mttr.toFixed(1) : "—"}
        unit="hours"
        color="#ba1a1a"
        trend={mttrTrend}
        hint="Lower is better"
      />
      <div style={{ padding: "18px 22px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: "0.14em", color: "#6f7a6e", textTransform: "uppercase" }}>
            Failures in window
          </div>
          <div style={{ marginTop: 4, fontSize: 24, fontWeight: 900, color: failureCount > 0 ? "#ba1a1a" : "#191c1a", fontFamily: "monospace", letterSpacing: "-0.02em" }}>
            {String(failureCount).padStart(2, "0")}
          </div>
        </div>
        <div style={{
          padding: "5px 12px", borderRadius: 999,
          background: failureCount === 0 ? "rgba(0,97,44,0.10)" : "#ffdad6",
          color: failureCount === 0 ? "#00612c" : "#93000a",
          fontSize: 11, fontWeight: 700, letterSpacing: "0.04em",
        }}>
          {failureCount === 0 ? "No breakdowns" : `${failureCount} breakdown${failureCount > 1 ? "s" : ""}`}
        </div>
      </div>
    </div>
  )
}
