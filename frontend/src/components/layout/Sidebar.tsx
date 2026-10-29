"use client"

import Link             from "next/link"
import { usePathname }  from "next/navigation"
import { useEffect, useState } from "react"
import { signOut }      from "next-auth/react"

export type UserRole = "ADMIN" | "MANAGER" | "OPERATOR" | "VIEWER"

interface NavItem {
  label:         string
  href:          string
  icon:          string
  allowedRoles?: UserRole[]
}

interface SidebarProps {
  role:       UserRole
  userName?:  string
  userSite?:  string
  avatarUrl?: string
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard",        href: "/dashboard",       icon: "dashboard"        },
  { label: "Plant View",       href: "/plant-view",      icon: "schema"           },
  { label: "Analytics",        href: "/analytics",       icon: "monitoring",       allowedRoles: ["ADMIN", "MANAGER"] },
  { label: "Assets",           href: "/assets",          icon: "inventory_2"      },
  { label: "User Management",  href: "/user-management", icon: "manage_accounts",  allowedRoles: ["ADMIN"] },
  { label: "Logbook",          href: "/logbook",         icon: "article"          },
  { label: "Stock/Production", href: "/production",      icon: "build_circle",     allowedRoles: ["ADMIN", "MANAGER", "OPERATOR"] },
  // { label: "Settings",         href: "/settings",        icon: "settings",         allowedRoles: ["ADMIN", "MANAGER"] },
  { label: "Reports",          href: "/reports",         icon: "bar_chart",        allowedRoles: ["ADMIN", "MANAGER"] },
]

const W_EXPANDED = 240
const W_COLLAPSED = 76
const STORAGE_KEY = "sidebar.collapsed"

export default function Sidebar({ role, userName = "System Admin", userSite = "Main Office", avatarUrl }: SidebarProps) {
  const pathname = usePathname()
  const visible  = NAV_ITEMS.filter(i => !i.allowedRoles || i.allowedRoles.includes(role))

  const [collapsed, setCollapsed] = useState(false)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === "1") setCollapsed(true)
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    localStorage.setItem(STORAGE_KEY, collapsed ? "1" : "0")
    document.documentElement.style.setProperty(
      "--sidebar-width",
      `${collapsed ? W_COLLAPSED : W_EXPANDED}px`,
    )
  }, [collapsed, hydrated])

  const width = collapsed ? W_COLLAPSED : W_EXPANDED

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>

      <aside style={{
        width, flexShrink: 0,
        backgroundColor: "#00612c",
        height: "100vh",
        position: "fixed", top: 0, left: 0,
        display: "flex", flexDirection: "column",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        zIndex: 50,
        transition: "width 0.22s cubic-bezier(0.4, 0, 0.2, 1)",
        overflow: "hidden",
      }}>
        {/* Brand + collapse toggle */}
        <div style={{
          padding: collapsed ? "22px 0 22px" : "22px 22px",
          display: "flex", alignItems: "center",
          justifyContent: collapsed ? "center" : "space-between",
          gap: 8,
          minHeight: 76, boxSizing: "border-box",
          borderBottom: "1px solid rgba(255,255,255,0.07)",
        }}>
          {!collapsed && (
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 800, letterSpacing: "-0.02em", color: "#fff", textTransform: "uppercase", whiteSpace: "nowrap" }}>
                OCP IndustrOps
              </div>
              <div style={{ fontSize: 9, color: "rgba(236,253,245,0.45)", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", marginTop: 3 }}>
                v2.4
              </div>
            </div>
          )}

          <button
            onClick={() => setCollapsed(c => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            style={{
              width: 32, height: 32, borderRadius: 8, border: "none",
              background: "rgba(255,255,255,0.1)",
              color: "#fff", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "background 0.15s",
              flexShrink: 0,
            }}
            onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.18)")}
            onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,0.1)")}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
              {collapsed ? "chevron_right" : "chevron_left"}
            </span>
          </button>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: "12px 10px", display: "flex", flexDirection: "column", gap: 2, overflowY: "auto" }}>
          {visible.map(item => {
            const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                style={{
                  position: "relative",
                  display: "flex", alignItems: "center",
                  gap: 14,
                  padding: collapsed ? "11px 0" : "11px 14px",
                  justifyContent: collapsed ? "center" : "flex-start",
                  borderRadius: 10,
                  background: active ? "rgba(255,255,255,0.14)" : "transparent",
                  color: active ? "#fff" : "rgba(236,253,245,0.7)",
                  textDecoration: "none",
                  fontWeight: active ? 700 : 500,
                  fontSize: 13, letterSpacing: "-0.01em",
                  transition: "background 0.15s, color 0.15s",
                  whiteSpace: "nowrap", overflow: "hidden",
                }}
                onMouseEnter={e => { if (!active) { e.currentTarget.style.color = "#fff"; e.currentTarget.style.background = "rgba(255,255,255,0.06)" } }}
                onMouseLeave={e => { if (!active) { e.currentTarget.style.color = "rgba(236,253,245,0.7)"; e.currentTarget.style.background = "transparent" } }}
              >
                {/* Active accent bar */}
                {active && (
                  <span style={{
                    position: "absolute",
                    left: collapsed ? 6 : 0,
                    top: 6, bottom: 6,
                    width: 3, borderRadius: 2,
                    background: "#a7f3d0",
                  }}/>
                )}
                <span
                  className="material-symbols-outlined"
                  style={{
                    fontSize: 22,
                    fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0",
                    flexShrink: 0,
                  }}
                >
                  {item.icon}
                </span>
                {!collapsed && <span>{item.label}</span>}
              </Link>
            )
          })}
        </nav>

        {/* User */}
        <div style={{
          padding: collapsed ? "16px 0" : "16px 18px",
          borderTop: "1px solid rgba(255,255,255,0.07)",
          display: "flex", flexDirection: "column",
          alignItems: collapsed ? "center" : "stretch",
          gap: 12,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 11, minWidth: 0, justifyContent: collapsed ? "center" : "flex-start" }}>
            <div style={{
              width: 38, height: 38, borderRadius: "50%", background: "#1a7c3e",
              display: "flex", alignItems: "center", justifyContent: "center",
              overflow: "hidden", border: "1px solid rgba(255,255,255,0.12)", flexShrink: 0,
            }}>
              {avatarUrl
                ? <img src={avatarUrl} alt={userName} style={{ width: "100%", height: "100%", objectFit: "cover" }}/>
                : <span style={{ fontSize: 12, fontWeight: 700, color: "#fff" }}>{userName.split(" ").slice(0,2).map(n=>n[0]).join("")}</span>
              }
            </div>
            {!collapsed && (
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#fff", letterSpacing: "-0.01em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{userName}</div>
                <div style={{ fontSize: 9, color: "rgba(167,243,208,0.5)", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", marginTop: 2 }}>{userSite}</div>
              </div>
            )}
          </div>

          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            title={collapsed ? "Sign out" : undefined}
            style={{
              display: "flex", alignItems: "center",
              justifyContent: collapsed ? "center" : "flex-start",
              gap: 10,
              padding: collapsed ? "9px 0" : "9px 12px",
              width: collapsed ? 38 : "100%",
              alignSelf: collapsed ? "center" : "stretch",
              borderRadius: 8,
              border: "1px solid rgba(255,255,255,0.12)",
              background: "rgba(255,255,255,0.06)",
              color: "rgba(236,253,245,0.85)",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontSize: 12, fontWeight: 700, letterSpacing: "0.04em",
              cursor: "pointer",
              transition: "background 0.15s, color 0.15s",
            }}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.14)"; e.currentTarget.style.color = "#fff" }}
            onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.06)"; e.currentTarget.style.color = "rgba(236,253,245,0.85)" }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>logout</span>
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      <style>{`
        .material-symbols-outlined{font-family:'Material Symbols Outlined';font-weight:normal;font-style:normal;line-height:1;letter-spacing:normal;text-transform:none;display:inline-block;white-space:nowrap;word-wrap:normal;direction:ltr;-webkit-font-smoothing:antialiased}
        :root { --sidebar-width: ${W_EXPANDED}px; }
      `}</style>
    </>
  )
}
