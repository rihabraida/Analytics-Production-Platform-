"use client"

import { useState } from "react"
import { User, UserRole, ROLE_STYLES,fullName } from "./types"

interface PersonnelTableProps {
  users:         User[]
  onRemoveUser:  (id: string) => void
  onEditUser:    (user: User) => void
}

const COLUMNS = [
  "USER IDENTITY",
  "PLATFORM ROLE",
  "PRIMARY SITE",
  "SYSTEM STATUS",
  "LAST ACTIVITY",
  "ACTIONS",
]

const COL_WIDTHS = "2.6fr 1.2fr 1.2fr 1.1fr 1.1fr 1fr"

function Avatar({ name }: { name: string }) {
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map(n => n[0])
    .join("")
    .toUpperCase()

  return (
    <div style={{
      width:          38,
      height:         38,
      borderRadius:   "50%",
      background:     "#d4e8d8",
      display:        "flex",
      alignItems:     "center",
      justifyContent: "center",
      fontSize:       12,
      fontWeight:     700,
      color:          "#1a4d2e",
      flexShrink:     0,
      fontFamily:     "'DM Mono', monospace",
      letterSpacing:  "0.04em",
    }}>
      {initials}
    </div>
  )
}

function RoleBadge({ role }: { role: UserRole }) {
  const s = ROLE_STYLES[role]
  return (
    <span style={{
      display:       "inline-flex",
      alignItems:    "center",
      padding:       "4px 10px",
      borderRadius:  4,
      fontSize:      10,
      fontWeight:    700,
      letterSpacing: "0.08em",
      background:    s.bg,
      color:         s.text,
      border:        `1px solid ${s.border}`,
      fontFamily:    "'DM Mono', monospace",
    }}>
      {role}
    </span>
  )
}

function StatusIndicator({ status }: { status: "ACTIVE" | "INACTIVE" }) {
  const active = status === "ACTIVE"
  return (
    <span style={{
      display:    "flex",
      alignItems: "center",
      gap:        7,
      fontSize:   13,
      color:      active ? "#1a1a1a" : "#aaa",
      fontWeight: 500,
    }}>
      <span style={{
        width:        7,
        height:       7,
        borderRadius: "50%",
        background:   active ? "#22c55e" : "#ccc",
        flexShrink:   0,
        /* subtle pulse for active */
        boxShadow:    active ? "0 0 0 2px #dcfce7" : "none",
      }} />
      {status}
    </span>
  )
}

const PAGE_SIZE = 8

export default function PersonnelTable({
  users,
  onRemoveUser,
  onEditUser,
}: PersonnelTableProps) {
  const [page,           setPage]    = useState(1)
  const [hoveredRow,     setHovered] = useState<string | null>(null)
  const [confirmDelete,  setConfirm] = useState<string | null>(null)

  const totalPages = Math.max(1, Math.ceil(users.length / PAGE_SIZE))
  const paginated  = users.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const handleRemove = (id: string) => {
    if (confirmDelete === id) {
      onRemoveUser(id)
      setConfirm(null)
    } else {
      setConfirm(id)
      // auto-reset confirm state after 3s
      setTimeout(() => setConfirm(null), 3000)
    }
  }

  return (
    <div style={{
      background:   "#ffffff",
      border:       "1px solid #ebebeb",
      borderRadius: 14,
      overflow:     "hidden",
    }}>

      {/* ── Header ─────────────────────────────────────────── */}
      <div style={{
        display:        "flex",
        alignItems:     "center",
        justifyContent: "space-between",
        padding:        "20px 26px",
        borderBottom:   "1px solid #f0f0ee",
      }}>
        <h3 style={{
          margin:        0,
          fontSize:      16,
          fontWeight:    700,
          letterSpacing: "-0.01em",
          color:         "#111",
        }}>
          Personnel Directory
        </h3>

        <div style={{ display: "flex", gap: 6 }}>
          {/* Filter icon */}
          <button style={iconBtnStyle}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
            </svg>
          </button>
          {/* More icon */}
          <button style={iconBtnStyle}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="5"  r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>
            </svg>
          </button>
        </div>
      </div>

      {/* ── Column headers ──────────────────────────────────── */}
      <div style={{
        display:             "grid",
        gridTemplateColumns: COL_WIDTHS,
        padding:             "10px 26px",
        background:          "#fafaf8",
        borderBottom:        "1px solid #f0f0ee",
      }}>
        {COLUMNS.map(col => (
          <span key={col} style={{
            fontSize:      10,
            fontWeight:    700,
            color:         "#bbb",
            letterSpacing: "0.09em",
            fontFamily:    "'DM Mono', monospace",
          }}>
            {col}
          </span>
        ))}
      </div>

      {/* ── Rows ─────────────────────────────────────────────── */}
      {paginated.length === 0 ? (
        <div style={{
          padding:        "48px 26px",
          textAlign:      "center",
          color:          "#bbb",
          fontSize:       14,
        }}>
          No users found
        </div>
      ) : (
        paginated.map((user, i) => (
          <div
            key={user.id}
            onMouseEnter={() => setHovered(user.id)}
            onMouseLeave={() => setHovered(null)}
            style={{
              display:             "grid",
              gridTemplateColumns: COL_WIDTHS,
              padding:             "15px 26px",
              alignItems:          "center",
              borderBottom:        i < paginated.length - 1 ? "1px solid #f5f5f3" : "none",
              background:          hoveredRow === user.id ? "#fafaf8" : "transparent",
              transition:          "background 0.12s ease",
            }}
          >
            {/* Identity */}
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Avatar name={fullName(user)} />
              <div>
                <div style={{
                  fontSize:   14,
                  fontWeight: 600,
                  color:      "#111",
                  lineHeight: 1.3,
                }}>
                  {fullName(user)}
                </div>
                <div style={{
                  fontSize: 12,
                  color:    "#aaa",
                  marginTop: 1,
                }}>
                  {user.email}
                </div>
              </div>
            </div>

            {/* Role */}
            <div><RoleBadge role={user.role} /></div>

            {/* Site */}
            <div style={{ fontSize: 13, color: "#444" }}>{user.primarySite}</div>

            {/* Status */}
            <div><StatusIndicator status={user.status} /></div>

            {/* Last activity */}
            <div style={{
              fontSize: 13,
              color:    user.status === "INACTIVE" ? "#bbb" : "#666",
            }}>
              {user.lastActivity}
            </div>

            {/* Actions */}
            <div style={{ display: "flex", gap: 6 }}>
              <button
                onClick={() => onEditUser(user)}
                style={actionBtnStyle}
              >
                Edit
              </button>
              <button
                onClick={() => handleRemove(user.id)}
                style={{
                  ...actionBtnStyle,
                  border:  confirmDelete === user.id ? "1px solid #ef4444" : "1px solid #f5dada",
                  color:   "#ef4444",
                  background: confirmDelete === user.id ? "#fef2f2" : "transparent",
                }}
              >
                {confirmDelete === user.id ? "Confirm?" : "Remove"}
              </button>
            </div>
          </div>
        ))
      )}

      {/* ── Footer / Pagination ──────────────────────────────── */}
      <div style={{
        display:        "flex",
        alignItems:     "center",
        justifyContent: "space-between",
        padding:        "14px 26px",
        borderTop:      "1px solid #f0f0ee",
        background:     "#fafaf8",
      }}>
        <span style={{
          fontSize:      11,
          color:         "#bbb",
          letterSpacing: "0.07em",
          fontFamily:    "'DM Mono', monospace",
        }}>
          SHOWING {Math.min((page - 1) * PAGE_SIZE + 1, users.length)}–
          {Math.min(page * PAGE_SIZE, users.length)} OF {users.length} USERS
        </span>

        <div style={{ display: "flex", gap: 4 }}>
          {/* Prev */}
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            style={paginationBtnStyle(false, page === 1)}
          >
            ‹
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              onClick={() => setPage(p)}
              style={paginationBtnStyle(p === page, false)}
            >
              {p}
            </button>
          ))}

          {/* Next */}
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            style={paginationBtnStyle(false, page === totalPages)}
          >
            ›
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Style helpers ──────────────────────────────────────────────────────────────

const iconBtnStyle: React.CSSProperties = {
  width:        30,
  height:       30,
  display:      "flex",
  alignItems:   "center",
  justifyContent: "center",
  border:       "1px solid #ebebeb",
  borderRadius: 7,
  background:   "transparent",
  cursor:       "pointer",
  color:        "#888",
  transition:   "all 0.12s",
}

const actionBtnStyle: React.CSSProperties = {
  padding:      "5px 12px",
  border:       "1px solid #e8e8e4",
  borderRadius: 6,
  background:   "transparent",
  fontSize:     11,
  fontWeight:   600,
  cursor:       "pointer",
  color:        "#666",
  letterSpacing: "0.02em",
  transition:   "all 0.12s",
}

const paginationBtnStyle = (active: boolean, disabled: boolean): React.CSSProperties => ({
  width:        30,
  height:       30,
  borderRadius: 7,
  border:       active ? "none" : "1px solid #e8e8e4",
  background:   active ? "#1a4d2e" : "transparent",
  color:        active ? "#fff" : disabled ? "#ddd" : "#555",
  fontSize:     13,
  fontWeight:   active ? 700 : 400,
  cursor:       disabled ? "not-allowed" : "pointer",
  display:      "flex",
  alignItems:   "center",
  justifyContent: "center",
  transition:   "all 0.12s",
})