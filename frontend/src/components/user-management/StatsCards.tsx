"use client"

import { User } from "./types"

interface StatsCardsProps {
  users: User[]
}

const UserIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
)

const OperatorIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M12 2L2 7l10 5 10-5-10-5z"/>
    <path d="M2 17l10 5 10-5"/>
    <path d="M2 12l10 5 10-5"/>
  </svg>
)

const ShieldIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>
)

const AlertIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
    <line x1="12" y1="9" x2="12" y2="13"/>
    <line x1="12" y1="17" x2="12.01" y2="17"/>
  </svg>
)

export default function StatsCards({ users }: StatsCardsProps) {
  const totalUsers    = users.length
  const activeOps     = users.filter(u => u.status === "ACTIVE").length
  const licenses      = 1500
  const unassigned    = 12

  const cards = [
    {
      label:      "TOTAL USERS",
      value:      totalUsers.toLocaleString(),
      sub:        "+4.2%",
      subColor:   "#22c55e",
      icon:       <UserIcon />,
      iconColor:  "#6aab80",
    },
    {
      label:      "ACTIVE OPERATORS",
      value:      activeOps.toString(),
      sub:        "Live Now",
      subColor:   "#888882",
      icon:       <OperatorIcon />,
      iconColor:  "#6aab80",
    },
    {
      label:      "PLATFORM LICENSES",
      value:      licenses.toLocaleString(),
      sub:        "Enterprise",
      subColor:   "#888882",
      icon:       <ShieldIcon />,
      iconColor:  "#6aab80",
    },
    {
      label:      "UNASSIGNED ROLES",
      value:      unassigned.toString(),
      sub:        "Pending",
      subColor:   "#ef4444",
      valueColor: "#ef4444",
      icon:       <AlertIcon />,
      iconColor:  "#ef4444",
    },
  ]

  return (
    <div style={{
      display:             "grid",
      gridTemplateColumns: "repeat(4, 1fr)",
      gap:                 16,
      marginBottom:        32,
    }}>
      {cards.map(card => (
        <div
          key={card.label}
          style={{
            background:   "#ffffff",
            border:       "1px solid #ebebeb",
            borderRadius: 12,
            padding:      "20px 22px",
          }}
        >
          {/* Label + icon row */}
          <div style={{
            display:        "flex",
            alignItems:     "center",
            justifyContent: "space-between",
            marginBottom:   14,
          }}>
            <span style={{
              fontSize:      10,
              fontWeight:    700,
              color:         "#aaa",
              letterSpacing: "0.09em",
              fontFamily:    "'DM Mono', monospace",
            }}>
              {card.label}
            </span>
            <span style={{ color: card.iconColor, opacity: 0.8 }}>
              {card.icon}
            </span>
          </div>

          {/* Value + sub */}
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <span style={{
              fontSize:      32,
              fontWeight:    800,
              letterSpacing: "-0.03em",
              lineHeight:    1,
              color:         card.valueColor ?? "#111",
              fontFamily:    "'DM Sans', sans-serif",
            }}>
              {card.value}
            </span>
            <span style={{
              fontSize:   12,
              fontWeight: 600,
              color:      card.subColor,
            }}>
              {card.sub}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}