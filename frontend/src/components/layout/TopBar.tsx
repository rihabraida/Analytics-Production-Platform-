"use client"

interface TopBarProps {
  title:       string
  search?:     { value: string; onChange: (v: string) => void; placeholder?: string }
  badge?:      React.ReactNode   // e.g. live shift badge
  actions?:    React.ReactNode   // right-side buttons
}

export default function TopBar({ title, search, badge, actions }: TopBarProps) {
  return (
    <header style={{
      position: "sticky", top: 0, zIndex: 40,
      height: 64, background: "rgba(248,250,246,0.88)",
      backdropFilter: "blur(12px)",
      borderBottom: "1px solid rgba(190,202,188,0.25)",
      display: "flex", alignItems: "center",
      justifyContent: "space-between",
      padding: "0 48px",
      fontFamily: "'Plus Jakarta Sans', sans-serif",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 900, letterSpacing: "-0.03em", color: "#191c1a" }}>
          {title}
        </h2>

        {badge && (
          <>
            <div style={{ width: 1, height: 28, background: "rgba(190,202,188,0.35)" }}/>
            {badge}
          </>
        )}

        {search && (
          <>
            <div style={{ width: 1, height: 28, background: "rgba(190,202,188,0.35)" }}/>
            <div style={{ position: "relative" }}>
              <span className="material-symbols-outlined" style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", fontSize: 16, color: "#6f7a6e" }}>
                search
              </span>
              <input
                value={search.value}
                onChange={e => search.onChange(e.target.value)}
                placeholder={search.placeholder ?? "Search..."}
                style={{
                  background: "#f2f4f1", border: "none", borderRadius: 999,
                  padding: "7px 16px 7px 34px", fontSize: 13, width: 240,
                  outline: "none", color: "#191c1a",
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                }}
              />
            </div>
          </>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {actions ?? (
          <>
            <button style={iconBtnStyle}>
              <span className="material-symbols-outlined" style={{ fontSize: 22, color: "#3f493f" }}>notifications</span>
            </button>
            <button style={iconBtnStyle}>
              <span className="material-symbols-outlined" style={{ fontSize: 22, color: "#3f493f" }}>account_circle</span>
            </button>
          </>
        )}
      </div>
    </header>
  )
}

const iconBtnStyle: React.CSSProperties = {
  width: 38, height: 38, display: "flex", alignItems: "center", justifyContent: "center",
  borderRadius: "50%", border: "none", background: "transparent", cursor: "pointer",
}