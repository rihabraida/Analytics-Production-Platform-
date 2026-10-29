"use client"

import { useState, useEffect, useCallback } from "react"
import apiClient from "@/lib/api-client"
import TopBar        from "@/components/layout/TopBar"
import PersonnelTable from "@/components/user-management/PersonnelTable"
import AddUserModal   from "@/components/user-management/AddUserModal"
import RolesPanel     from "@/components/user-management/RolesPanel"
import {
  User, NewUserForm,
  RoleOption, SiteOption, ZoneOption, Permission,
  FALLBACK_SITES, FALLBACK_ZONES,
  fullName,
} from "@/components/user-management/types"

// ─────────────────────────────────────────────────────────────────────────────
// Design tokens
// ─────────────────────────────────────────────────────────────────────────────
const C = {
  bg:          "#f8faf6",
  primary:     "#00612c",
  primaryDark: "#1a7c3e",
  text:        "#191c1a",
  textMuted:   "#3f493f",
  border:      "rgba(190,202,188,0.35)",
  white:       "#ffffff",
}

type Tab = "users" | "roles"

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────
export default function UserManagementPage() {
  const [tab,         setTab]         = useState<Tab>("users")
  const [users,       setUsers]       = useState<User[]>([])
  const [roles,       setRoles]       = useState<RoleOption[]>([])
  const [permissions, setPermissions] = useState<Permission[]>([])
  const [sites]                       = useState<SiteOption[]>(FALLBACK_SITES)
  const [zones]                       = useState<ZoneOption[]>(FALLBACK_ZONES)
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [loadingMeta,  setLoadingMeta]  = useState(true)
  const [showModal,    setShowModal]    = useState(false)
  const [editingUser,  setEditingUser]  = useState<User | null>(null)
  const [search,       setSearch]       = useState("")
  const [error,        setError]        = useState<string | null>(null)

  // ── Fetch users ────────────────────────────────────────────────────────────
  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true)
    setError(null)
    try {
      const { data } = await apiClient.get("/api/users")
      console.log("Fetched users:", data)
      setUsers(data)
    } catch (e: any) {
      setError(e.message || "Failed to load users")
    } finally {
      setLoadingUsers(false)
    }
  }, [])

  // ── Fetch roles + permissions ──────────────────────────────────────────────
  const fetchMeta = useCallback(async () => {
    setLoadingMeta(true)
    try {
      const [rolesRes, permsRes] = await Promise.all([
        apiClient.get("/api/roles"),
        apiClient.get("/api/permissions"),
      ])
      setRoles(rolesRes.data)
      setPermissions(permsRes.data)
    } catch (e: any) {
      setError(e.message || "Failed to load metadata")
    } finally {
      setLoadingMeta(false)
    }
  }, [])

  useEffect(() => { fetchUsers(); fetchMeta() }, [fetchUsers, fetchMeta])

  // ── Search filter ──────────────────────────────────────────────────────────
  const filtered = users.filter(u => {
    const q = search.toLowerCase().trim()
    if (!q) return true
    return fullName(u).toLowerCase().includes(q)
        || u.email.toLowerCase().includes(q)
        || u.primarySite.toLowerCase().includes(q)
        || u.role.toLowerCase().includes(q)
  })

  // ── User CRUD ──────────────────────────────────────────────────────────────
  const handleAdd = async (form: NewUserForm) => {
    const site = sites.find(s => s.id === form.siteId)?.label ?? form.siteId
    const zone = zones.find(z => z.id === form.zoneId)?.label ?? form.zoneId
    try {
      const { data: created } = await apiClient.post("/api/users", form)
      setUsers(prev => [{
        id:          created.id,
        firstName:   form.firstName.trim(),
        lastName:    form.lastName.trim(),
        email:       form.email.trim(),
        phone:       form.phone || undefined,
        role:        form.roleName as User["role"],
        primarySite: site,
        zone:        zone || undefined,
        status:      "ACTIVE",
        lastActivity:"Just now",
      }, ...prev])
    } catch (e: any) { setError(e.message || "Failed to create user") }
  }

  const handleEdit = async (form: NewUserForm) => {
    if (!editingUser) return
    const site = sites.find(s => s.id === form.siteId)?.label ?? form.siteId
    const zone = zones.find(z => z.id === form.zoneId)?.label ?? form.zoneId
    try {
      await apiClient.patch(`/api/users/${editingUser.id}`, form)
      setUsers(prev => prev.map(u => u.id !== editingUser.id ? u : {
        ...u,
        firstName:   form.firstName.trim(),
        lastName:    form.lastName.trim(),
        email:       form.email.trim(),
        phone:       form.phone || undefined,
        role:        form.roleName as User["role"],
        primarySite: site,
        zone:        zone || undefined,
      }))
      setEditingUser(null)
    } catch (e: any) { setError(e.message || "Failed to update user") }
  }

  const handleRemove = async (id: string) => {
    try {
      await apiClient.delete(`/api/users/${id}`)
      setUsers(prev => prev.filter(u => u.id !== id))
    } catch (e: any) { setError(e.message || "Failed to delete user") }
  }

  const openEdit   = (u: User) => { setEditingUser(u); setShowModal(true) }
  const closeModal = ()        => { setShowModal(false); setEditingUser(null) }

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>

      <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", minHeight: "100vh", background: C.bg, color: C.text }}>
        <TopBar
          title="User Management"
          search={{ value: search, onChange: setSearch, placeholder: "Search directory..." }}
        />

        <div style={{ padding: "40px 48px" }}>

          {/* ── Page header ─────────────────────────────────────── */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 32 }}>
            <div>
              <h3 style={{ margin: "0 0 5px", fontSize: 28, fontWeight: 800, letterSpacing: "-0.03em" }}>System Governance</h3>
              <p style={{ margin: 0, fontSize: 14, color: C.textMuted, fontWeight: 500 }}>
                Manage personnel, roles and access permissions across all OCP sites.
              </p>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              {tab === "users" && (
                <>
                  <button style={outlineBtn}>
                    <span className="material-symbols-outlined" style={{ fontSize: 17 }}>download</span>
                    Export
                  </button>
                  <button onClick={() => { setEditingUser(null); setShowModal(true) }} style={primaryBtn}>
                    <span className="material-symbols-outlined" style={{ fontSize: 17 }}>person_add</span>
                    Add User
                  </button>
                </>
              )}
            </div>
          </div>

          {/* ── Error banner ─────────────────────────────────────── */}
          {error && (
            <div style={{
              marginBottom: 20, padding: "12px 18px", borderRadius: 10,
              background: "#fff1f1", border: "1px solid #fca5a5",
              color: "#b91c1c", fontSize: 13, fontWeight: 500,
              display: "flex", alignItems: "center", justifyContent: "space-between",
            }}>
              <span>⚠ {error}</span>
              <button onClick={() => setError(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "#b91c1c", fontSize: 16 }}>✕</button>
            </div>
          )}

          {/* ── Tabs ─────────────────────────────────────────────── */}
          <div style={{ display: "flex", gap: 0, marginBottom: 28, borderBottom: `2px solid ${C.border}` }}>
            {([
              { key: "users",  icon: "group",          label: "Personnel Directory" },
              { key: "roles",  icon: "admin_panel_settings", label: "Roles & Permissions" },
            ] as { key: Tab; icon: string; label: string }[]).map(t => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                style={{
                  display:     "flex",
                  alignItems:  "center",
                  gap:         8,
                  padding:     "12px 22px",
                  border:      "none",
                  borderBottom: tab === t.key ? `2px solid ${C.primary}` : "2px solid transparent",
                  marginBottom: -2,
                  background:  "transparent",
                  cursor:      "pointer",
                  fontSize:    14,
                  fontWeight:  tab === t.key ? 700 : 500,
                  color:       tab === t.key ? C.primary : C.textMuted,
                  fontFamily:  "'Plus Jakarta Sans', sans-serif",
                  transition:  "all 0.15s",
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>

          {/* ── Tab content ──────────────────────────────────────── */}
          {tab === "users" && (
            loadingUsers
              ? <LoadingSkeleton rows={6}/>
              : <PersonnelTable
                  users={filtered}
                  onRemoveUser={handleRemove}
                  onEditUser={openEdit}
                />
          )}

          {tab === "roles" && (
            loadingMeta
              ? <LoadingSkeleton rows={4}/>
              : <RolesPanel
                  roles={roles}
                  permissions={permissions}
                  onRolesChange={setRoles}
                  onPermissionsChange={setPermissions}
                />
          )}

          <footer style={{ textAlign: "center", paddingTop: 40 }}>
            <p style={{ fontSize: 10, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.2em", color: "rgba(63,73,63,0.22)", margin: 0 }}>
              OCP IndustrOps Global Directory — All Rights Reserved 2024
            </p>
          </footer>
        </div>
      </div>

      {showModal && (
        <AddUserModal
          onClose={closeModal}
          onSubmit={editingUser ? handleEdit : handleAdd}
          editingUser={editingUser}
          roles={roles}
          sites={sites}
          zones={zones}
          permissions={permissions}
        />
      )}
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Loading skeleton
// ─────────────────────────────────────────────────────────────────────────────
function LoadingSkeleton({ rows }: { rows: number }) {
  return (
    <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #ebebeb", overflow: "hidden" }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} style={{
          display: "flex", gap: 16, alignItems: "center",
          padding: "18px 26px",
          borderBottom: i < rows - 1 ? "1px solid #f5f5f3" : "none",
        }}>
          <div style={{ width: 38, height: 38, borderRadius: "50%", background: "#f0f0ee", flexShrink: 0, animation: "pulse 1.4s ease-in-out infinite" }}/>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ height: 13, width: "40%", borderRadius: 6, background: "#f0f0ee", animation: "pulse 1.4s ease-in-out infinite" }}/>
            <div style={{ height: 11, width: "25%", borderRadius: 6, background: "#f5f5f3", animation: "pulse 1.4s ease-in-out infinite 0.2s" }}/>
          </div>
          <div style={{ height: 22, width: 70, borderRadius: 4, background: "#f0f0ee", animation: "pulse 1.4s ease-in-out infinite 0.1s" }}/>
          <div style={{ height: 22, width: 90, borderRadius: 4, background: "#f0f0ee", animation: "pulse 1.4s ease-in-out infinite 0.15s" }}/>
        </div>
      ))}
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}`}</style>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────────
const outlineBtn: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 7,
  padding: "11px 22px", borderRadius: 4,
  border: "1px solid rgba(190,202,188,0.35)",
  background: "#fff", color: "#00612c",
  fontSize: 13, fontWeight: 700, cursor: "pointer",
  fontFamily: "'Plus Jakarta Sans', sans-serif",
  letterSpacing: "-0.01em", transition: "all 0.12s",
}
const primaryBtn: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 7,
  padding: "11px 24px", borderRadius: 4,
  border: "none", background: "#00612c", color: "#fff",
  fontSize: 13, fontWeight: 700, cursor: "pointer",
  fontFamily: "'Plus Jakarta Sans', sans-serif",
  letterSpacing: "-0.01em", transition: "all 0.12s",
  boxShadow: "0 4px 14px rgba(0,97,44,0.18)",
}