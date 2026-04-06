"use client"

import { useState }       from "react"
import { redirect }       from "next/navigation"
import StatsCards          from "@/components/user-management/StatsCards"
import PersonnelTable      from "@/components/user-management/PersonnelTable"
import AddUserModal        from "@/components/user-management/AddUserModal"
import {
  User,
  NewUserForm,
  FALLBACK_SITES,
  FALLBACK_ZONES,
  FALLBACK_ROLES,
  FALLBACK_PERMISSIONS,
  fullName,
} from "@/components/user-management/types"

// ─────────────────────────────────────────────────────────────────────────────
// Seed data — replace with a real fetch() / server action later
// ─────────────────────────────────────────────────────────────────────────────

const SEED_USERS: User[] = [
  {
    id: "1", firstName: "Amine",   lastName: "El Mansouri",
    email: "a.elmansouri@ocp.ma",  phone: "+212 661 000 001",
    role: "ADMIN",    primarySite: "Jorf Lasfar", zone: "Global",
    status: "ACTIVE", lastActivity: "14 mins ago",
  },
  {
    id: "2", firstName: "Sara",    lastName: "Benani",
    email: "sara.benani@ocp.ma",   phone: "+212 661 000 002",
    role: "MANAGER",  primarySite: "Khouribga",   zone: "Milling",
    status: "ACTIVE", lastActivity: "2 hours ago",
  },
  {
    id: "3", firstName: "Mehdi",   lastName: "Tazi",
    email: "mehdi.tazi@ocp.ma",    phone: "+212 661 000 003",
    role: "OPERATOR", primarySite: "Benguerir",   zone: "Flotation",
    status: "ACTIVE", lastActivity: "Yesterday",
  },
  {
    id: "4", firstName: "Laila",   lastName: "Chraibi",
    email: "l.chraibi@ocp.ma",     phone: "+212 661 000 004",
    role: "VIEWER",   primarySite: "Safi",        zone: "Logistics",
    status: "INACTIVE", lastActivity: "3 months ago",
  },
  {
    id: "5", firstName: "Youssef", lastName: "Alami",
    email: "y.alami@ocp.ma",       phone: "+212 661 000 005",
    role: "OPERATOR", primarySite: "Jorf Lasfar", zone: "Milling",
    status: "ACTIVE", lastActivity: "1 hour ago",
  },
  {
    id: "6", firstName: "Fatima Zahra", lastName: "Idrissi",
    email: "fz.idrissi@ocp.ma",    phone: "+212 661 000 006",
    role: "MANAGER",  primarySite: "Khouribga",   zone: "Global",
    status: "ACTIVE", lastActivity: "3 days ago",
  },
]

// ─────────────────────────────────────────────────────────────────────────────
// Icons (kept local — no extra icon lib needed)
// ─────────────────────────────────────────────────────────────────────────────

const DownloadIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
)

const AddUserIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <line x1="19" y1="8" x2="19" y2="14"/>
    <line x1="22" y1="11" x2="16" y2="11"/>
  </svg>
)

const SearchIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8"/>
    <line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>
)

const BellIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
    <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
  </svg>
)

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export default function UserManagementPage() {
  const [users,       setUsers]       = useState<User[]>(SEED_USERS)
  const [showModal,   setShowModal]   = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [search,      setSearch]      = useState("")

  // ── Search filter ─────────────────────────────────────────────────────────
  const filtered = users.filter(u => {
    const q = search.toLowerCase().trim()
    if (!q) return true
    return (
      fullName(u).toLowerCase().includes(q)  ||
      u.email.toLowerCase().includes(q)      ||
      u.primarySite.toLowerCase().includes(q)||
      u.role.toLowerCase().includes(q)
    )
  })

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleAddUser = (form: NewUserForm) => {
    const site = FALLBACK_SITES.find(s => s.id === form.siteId)?.label ?? form.siteId
    const zone = FALLBACK_ZONES.find(z => z.id === form.zoneId)?.label ?? form.zoneId

    setUsers(prev => [{
      id:           String(Date.now()),
      firstName:    form.firstName.trim(),
      lastName:     form.lastName.trim(),
      email:        form.email.trim(),
      phone:        form.phone.trim() || undefined,
      role:         form.roleName as User["role"],
      primarySite:  site,
      zone:         zone || undefined,
      status:       "ACTIVE",
      lastActivity: "Just now",
    }, ...prev])
  }

  const handleEditUser = (form: NewUserForm) => {
    if (!editingUser) return
    const site = FALLBACK_SITES.find(s => s.id === form.siteId)?.label ?? form.siteId
    const zone = FALLBACK_ZONES.find(z => z.id === form.zoneId)?.label ?? form.zoneId

    setUsers(prev => prev.map(u =>
      u.id !== editingUser.id ? u : {
        ...u,
        firstName:   form.firstName.trim(),
        lastName:    form.lastName.trim(),
        email:       form.email.trim(),
        phone:       form.phone.trim() || undefined,
        role:        form.roleName as User["role"],
        primarySite: site,
        zone:        zone || undefined,
      }
    ))
    setEditingUser(null)
  }

  const handleRemoveUser = (id: string) => {
    setUsers(prev => prev.filter(u => u.id !== id))
  }

  const openEdit = (user: User) => {
    setEditingUser(user)
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingUser(null)
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div style={{
      fontFamily: "'DM Sans', 'Outfit', sans-serif",
      color:      "#111",
      minHeight:  "100vh",
      background: "#f7f7f5",
    }}>

      {/* ── Top bar ──────────────────────────────────────────────────────── */}
      <div style={{
        display:        "flex",
        alignItems:     "center",
        justifyContent: "space-between",
        padding:        "0 36px",
        height:         62,
        borderBottom:   "1px solid #ebebeb",
        background:     "#ffffff",
        position:       "sticky",
        top:            0,
        zIndex:         10,
      }}>
        <h1 style={{
          margin:        0,
          fontSize:      17,
          fontWeight:    700,
          letterSpacing: "-0.01em",
          color:         "#111",
        }}>
          User Management
        </h1>

        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {/* Search bar */}
          <div style={{
            display:      "flex",
            alignItems:   "center",
            gap:          8,
            padding:      "8px 14px",
            background:   "#f5f5f3",
            borderRadius: 9,
            border:       "1px solid #e8e8e4",
            width:        224,
          }}>
            <span style={{ color: "#bbb", flexShrink: 0, display: "flex" }}>
              <SearchIcon />
            </span>
            <input
              placeholder="Search directory..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                border: "none", background: "transparent",
                fontSize: 13, outline: "none", color: "#333",
                width: "100%", fontFamily: "inherit",
              }}
            />
          </div>

          {/* Bell */}
          <button style={{
            background: "none", border: "none",
            cursor: "pointer", padding: 6,
            color: "#888", display: "flex", alignItems: "center",
          }}>
            <BellIcon />
          </button>

          {/* Avatar */}
          <div style={{
            width: 34, height: 34, borderRadius: "50%",
            background: "#1a4d2e",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 12, fontWeight: 700, color: "#fff",
            letterSpacing: "0.04em", fontFamily: "'DM Mono', monospace",
          }}>
            SA
          </div>
        </div>
      </div>

      {/* ── Page body ─────────────────────────────────────────────────────── */}
      <div style={{ padding: "34px 36px", maxWidth: 1140, margin: "0 auto" }}>

        {/* Header row */}
        <div style={{
          display:        "flex",
          alignItems:     "flex-start",
          justifyContent: "space-between",
          marginBottom:   32,
          gap:            16,
        }}>
          <div>
            <h2 style={{
              margin:        "0 0 6px",
              fontSize:      28,
              fontWeight:    800,
              letterSpacing: "-0.025em",
              color:         "#111",
              lineHeight:    1.1,
            }}>
              System Governance
            </h2>
            <p style={{ margin: 0, fontSize: 14, color: "#888", maxWidth: 440 }}>
              Manage organizational hierarchy and operator permissions across global sites.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, flexShrink: 0 }}>
            <button
              style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "10px 18px",
                border: "1px solid #e8e8e4", borderRadius: 9,
                background: "#ffffff", fontSize: 13,
                cursor: "pointer", color: "#444",
                fontWeight: 500, fontFamily: "inherit",
                transition: "all 0.12s",
              }}
              onMouseEnter={e => { e.currentTarget.style.background = "#f5f5f3" }}
              onMouseLeave={e => { e.currentTarget.style.background = "#ffffff" }}
            >
              <DownloadIcon />
              Export Directory
            </button>

            <button
              onClick={() => { setEditingUser(null); setShowModal(true) }}
              style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "10px 20px",
                border: "none", borderRadius: 9,
                background: "#1a4d2e", color: "#fff",
                fontSize: 13, fontWeight: 600,
                cursor: "pointer", fontFamily: "inherit",
                transition: "background 0.12s",
                letterSpacing: "0.01em",
              }}
              onMouseEnter={e => { e.currentTarget.style.background = "#143d24" }}
              onMouseLeave={e => { e.currentTarget.style.background = "#1a4d2e" }}
            >
              <AddUserIcon />
              Add User
            </button>
          </div>
        </div>

        {/* ── StatsCards component ──────────────────────────────────────── */}
        <StatsCards users={users} />

        {/* ── PersonnelTable component ──────────────────────────────────── */}
        <PersonnelTable
          users={filtered}
          onRemoveUser={handleRemoveUser}
          onEditUser={openEdit}
        />
      </div>

      {/* ── AddUserModal component ────────────────────────────────────────── */}
      {showModal && (
        <AddUserModal
          onClose={closeModal}
          onSubmit={editingUser ? handleEditUser : handleAddUser}
          editingUser={editingUser}
          // When API is ready, replace these with fetched data:
          roles={FALLBACK_ROLES}
          sites={FALLBACK_SITES}
          zones={FALLBACK_ZONES}
          permissions={FALLBACK_PERMISSIONS}
        />
      )}
    </div>
  )
}