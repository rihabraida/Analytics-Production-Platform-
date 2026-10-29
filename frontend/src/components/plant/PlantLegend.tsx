"use client"

import { INSTRUMENT_META, STREAM_META } from "./PlantSchema"
import type { InstrumentKind, StreamType } from "./layouts"

const STREAM_ORDER: StreamType[]      = ["slurry", "water", "reagent", "concentrate", "tailings", "filtrate", "feed"]
const INSTRUMENT_ORDER: InstrumentKind[] = ["particle", "bpl", "flow", "density", "turbidity", "humidity", "sampler"]

export default function PlantLegend() {
  return (
    <div style={{
      display: "flex", flexWrap: "wrap", gap: 24,
      padding: "12px 16px",
      background: "#fff",
      border: "1px solid rgba(190,202,188,0.25)",
      borderRadius: 10,
      fontFamily: "'Plus Jakarta Sans', sans-serif",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
        <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.12em", color: "#6f7a6e", textTransform: "uppercase" }}>
          Streams
        </span>
        {STREAM_ORDER.map(s => (
          <div key={s} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 18, height: 3, background: STREAM_META[s].color, borderRadius: 2 }}/>
            <span style={{ fontSize: 11, fontWeight: 600, color: "#3f493f" }}>{STREAM_META[s].label}</span>
          </div>
        ))}
      </div>

      <div style={{ width: 1, background: "rgba(190,202,188,0.4)" }}/>

      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.12em", color: "#6f7a6e", textTransform: "uppercase" }}>
          Instruments
        </span>
        {INSTRUMENT_ORDER.map(k => {
          const meta = INSTRUMENT_META[k]
          return (
            <div key={k} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{
                width: 16, height: 16, borderRadius: "50%",
                background: meta.color, color: "#fff",
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                fontSize: 9, fontWeight: 900,
              }}>{meta.letter}</span>
              <span style={{ fontSize: 11, fontWeight: 600, color: "#3f493f" }}>{meta.title}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
