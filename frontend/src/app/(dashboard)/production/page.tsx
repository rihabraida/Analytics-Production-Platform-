"use client"

import { useEffect, useState } from "react"
import TopBar from "@/components/layout/TopBar"
import { C, todayKey } from "@/components/production/tokens"
import Icon from "@/components/production/Icon"
import StockLogTab from "@/components/production/StockLogTab"
import QualityTab from "@/components/production/QualityTab"
import ReagentsTab from "@/components/production/ReagentsTab"

type TabKey = "stock" | "quality" | "reagents"

interface TabDef {
  key: TabKey
  label: string
  icon: string
  caption: string
}

const TABS: TabDef[] = [
  { key: "stock",    label: "Stock & Production", icon: "inventory_2", caption: "Totalizer log" },
  { key: "quality",  label: "Quality Results",    icon: "science",     caption: "Lab chemistry" },
  { key: "reagents", label: "Reagent Consumption", icon: "experiment", caption: "Dosages vs target" },
]

export default function ProductionPage() {
  const [active, setActive] = useState<TabKey>("stock")
  const [clock, setClock]   = useState("")

  useEffect(() => {
    const tick = () => setClock(new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" }))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  const liveBadge = (
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "5px 14px", background: C.surfaceCont, borderRadius: 999, fontSize: 11, fontWeight: 600, color: C.onSurfaceVar }}>
      <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ width: 7, height: 7, borderRadius: "50%", background: C.primary, display: "inline-block" }}/>
        DAILY BBP · {todayKey()}
      </span>
      <span style={{ width: 1, height: 12, background: "rgba(190,202,188,0.4)" }}/>
      <span style={{ fontFamily: "monospace" }}>{clock}</span>
    </div>
  )

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>

      <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", minHeight: "100vh", background: C.surface, color: C.onSurface }}>
        <TopBar title="OCP Industrial Intelligence" badge={liveBadge}/>

        <main style={{ padding: "40px 48px", display: "flex", flexDirection: "column", gap: 28 }}>

          {/* Page header */}
          <section style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
            <div>
              <nav style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.16em", color: C.onSurfaceVar, marginBottom: 10 }}>
                <span>Modules</span>
                <Icon name="chevron_right" size={12} color={C.onSurfaceVar}/>
                <span style={{ color: C.primary }}>Production & Stock</span>
              </nav>
              <h1 style={{ margin: 0, fontSize: 34, fontWeight: 900, letterSpacing: "-0.04em", lineHeight: 1 }}>Daily BBP Inputs</h1>
              <p style={{ margin: "8px 0 0", fontSize: 13, color: C.onSurfaceVar, maxWidth: 720 }}>
                Operator and lab inputs feeding the daily BBP report — stock totalizer, quality chemistry, and reagent
                consumption. Production hours and downtime are captured separately under Logbook.
              </p>
            </div>
          </section>

          {/* Tab bar */}
          <div style={{
            display: "flex", gap: 8,
            background: C.surfaceContLowest,
            padding: 6,
            borderRadius: 12,
            border: `1px solid rgba(190,202,188,0.14)`,
            alignSelf: "flex-start",
          }}>
            {TABS.map(t => {
              const isActive = active === t.key
              return (
                <button
                  key={t.key}
                  onClick={() => setActive(t.key)}
                  style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "10px 18px",
                    background: isActive ? C.primary : "transparent",
                    border: "none",
                    borderRadius: 8,
                    cursor: "pointer",
                    color: isActive ? C.white : C.onSurfaceVar,
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                    transition: "all 0.15s",
                  }}
                >
                  <Icon name={t.icon} size={16} color={isActive ? C.white : C.onSurfaceVar}/>
                  <div style={{ textAlign: "left", lineHeight: 1.1 }}>
                    <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.02em" }}>{t.label}</div>
                    <div style={{ fontSize: 9, fontWeight: 600, opacity: isActive ? 0.85 : 0.6, marginTop: 2, textTransform: "uppercase", letterSpacing: "0.1em" }}>{t.caption}</div>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Active tab body */}
          {active === "stock"    && <StockLogTab/>}
          {active === "quality"  && <QualityTab/>}
          {active === "reagents" && <ReagentsTab/>}

        </main>
      </div>

      <style>{`
        .material-symbols-outlined{font-family:'Material Symbols Outlined';font-weight:normal;font-style:normal;line-height:1;letter-spacing:normal;text-transform:none;display:inline-block;white-space:nowrap;word-wrap:normal;direction:ltr;-webkit-font-smoothing:antialiased}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:#becabc;border-radius:10px}
        input[type="time"]::-webkit-calendar-picker-indicator{cursor:pointer;opacity:0.6}
        input[type="number"]{-moz-appearance:textfield}
        input[type="number"]::-webkit-outer-spin-button,input[type="number"]::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
      `}</style>
    </>
  )
}
