"use client"

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts"

const CFG: Record<string, { label: string; color: string }> = {
  PRODUCTIVE:         { label: "Productive",         color: "#00612c" },
  PLANNED_DOWNTIME:   { label: "Planned Downtime",   color: "#3b82f6" },
  UNPLANNED_DOWNTIME: { label: "Unplanned Downtime", color: "#ba1a1a" },
  IDLE:               { label: "Idle",               color: "#f59e0b" },
  NO_DEMAND:          { label: "No Demand",           color: "#9ca3af" },
}

interface Props {
  data: { category: string; minutes: number }[]
}

const fmtMin = (m: number) =>
  m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`

export default function TimeUsageChart({ data }: Props) {
  const chartData = data
    .filter(d => d.minutes > 0)
    .map(d => ({
      name:  CFG[d.category]?.label ?? d.category,
      value: d.minutes,
      color: CFG[d.category]?.color ?? "#becabc",
    }))

  const total = chartData.reduce((s, d) => s + d.value, 0)

  if (total === 0) {
    return (
      <div style={{
        display: "flex", flexDirection: "column", alignItems: "center",
        justifyContent: "center", height: 200, color: "#6f7a6e", fontSize: 13, gap: 8,
      }}>
        <span className="material-symbols-outlined" style={{ fontSize: 36, opacity: 0.25 }}>
          donut_large
        </span>
        <span>No events logged yet</span>
      </div>
    )
  }

  return (
    <div>
      {/* Donut */}
      <div style={{ position: "relative" }}>
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              innerRadius={58}
              outerRadius={84}
              paddingAngle={2}
              startAngle={90}
              endAngle={-270}
              strokeWidth={0}
            >
              {chartData.map((d, i) => (
                <Cell key={i} fill={d.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => [fmtMin(Number(value) || 0), ""]}
              contentStyle={{
                borderRadius: 10,
                border: "1px solid rgba(190,202,188,0.4)",
                fontSize: 12,
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
              }}
            />
          </PieChart>
        </ResponsiveContainer>

        {/* Center label */}
        <div style={{
          position: "absolute", top: "50%", left: "50%",
          transform: "translate(-50%, -50%)",
          textAlign: "center", pointerEvents: "none",
        }}>
          <div style={{ fontSize: 17, fontWeight: 700, color: "#191c1a", lineHeight: 1 }}>
            {fmtMin(total)}
          </div>
          <div style={{
            fontSize: 9, fontWeight: 700, textTransform: "uppercase",
            letterSpacing: "0.1em", color: "#6f7a6e", marginTop: 4,
          }}>
            Logged
          </div>
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
        {chartData.map(d => (
          <div key={d.name} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{
                width: 8, height: 8, borderRadius: "50%",
                background: d.color, display: "inline-block", flexShrink: 0,
              }} />
              <span style={{ fontSize: 12, color: "#3f493f" }}>{d.name}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: "#191c1a", fontFamily: "monospace" }}>
                {fmtMin(d.value)}
              </span>
              <span style={{
                fontSize: 10, color: "#6f7a6e",
                background: "#eaece9", borderRadius: 4, padding: "1px 5px",
              }}>
                {Math.round((d.value / total) * 100)}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
