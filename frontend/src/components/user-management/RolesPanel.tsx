"use client"

import { useState } from "react"
import { RoleOption, Permission } from "./types"

// ─────────────────────────────────────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────────────────────────────────────
interface RolesPanelProps {
  roles:               RoleOption[]
  permissions:         Permission[]
  onRolesChange:       (roles: RoleOption[]) => void
  onPermissionsChange: (permissions: Permission[]) => void
}

// ─────────────────────────────────────────────────────────────────────────────
// Design tokens
// ─────────────────────────────────────────────────────────────────────────────
const C = {
  primary:    "#00612c",
  primaryBg:  "rgba(0,97,44,0.06)",
  primaryBdr: "rgba(0,97,44,0.18)",
  text:       "#1b1c1c",
  textMuted:  "#3f493f",
  textFaint:  "#6f7a6e",
  surface:    "#fbf9f8",
  white:      "#ffffff",
  border:     "rgba(190,202,188,0.25)",
  error:      "#ba1a1a",
  errorBg:    "#fff1f0",
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
function Icon({ name, size = 18, color = C.primary }: { name: string; size?: number; color?: string }) {
  return (
    <span className="material-symbols-outlined" style={{ fontSize: size, color, lineHeight: 1, flexShrink: 0 }}>
      {name}
    </span>
  )
}

function Badge({ count }: { count: number }) {
  return (
    <span style={{
      fontSize: 10, fontWeight: 700, color: C.primary,
      background: C.primaryBg, padding: "2px 7px",
      borderRadius: 4, letterSpacing: "0.04em",
    }}>
      {count}
    </span>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Role form data type
// ─────────────────────────────────────────────────────────────────────────────
interface RoleFormData {
  label:              string
  value:              string
  description:        string
  defaultPermissions: string[]
}

const EMPTY_ROLE_FORM: RoleFormData = {
  label: "", value: "", description: "", defaultPermissions: [],
}

// ─────────────────────────────────────────────────────────────────────────────
// Role form modal
// ─────────────────────────────────────────────────────────────────────────────
function RoleFormModal({
  initial,
  permissions,
  onSave,
  onClose,
}: {
  initial?:    RoleOption | null
  permissions: Permission[]
  onSave:      (data: RoleFormData) => void
  onClose:     () => void
}) {
  const [form, setForm] = useState<RoleFormData>(
    initial
      ? {
          label:              initial.label,
          value:              initial.value,
          description:        (initial as any).description ?? "",
          defaultPermissions: initial.defaultPermissions,
        }
      : EMPTY_ROLE_FORM
  )
  const [errors, setErrors] = useState<Partial<Record<keyof RoleFormData, string>>>({})

  const set = (k: keyof RoleFormData, v: string | string[]) => {
    setForm(f => ({ ...f, [k]: v }))
    setErrors(e => ({ ...e, [k]: undefined }))
  }

  const togglePerm = (id: string) =>
    set(
      "defaultPermissions",
      form.defaultPermissions.includes(id)
        ? form.defaultPermissions.filter(p => p !== id)
        : [...form.defaultPermissions, id]
    )

  const validate = () => {
    const e: typeof errors = {}
    if (!form.label.trim()) e.label = "Required"
    if (!form.value.trim()) e.value = "Required"
    setErrors(e)
    return !Object.keys(e).length
  }

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 50,
      background: "rgba(251,249,248,0.85)", backdropFilter: "blur(16px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 24,
    }}>
      <div style={{
        background: C.white, borderRadius: 20, width: "min(680px,100%)",
        maxHeight: "85vh", display: "flex", flexDirection: "column",
        boxShadow: "0 16px 40px rgba(27,28,28,0.1)",
        border: `1px solid ${C.border}`, overflow: "hidden",
      }}>

        {/* Header */}
        <div style={{ padding: "24px 28px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: C.primary, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon name="shield" size={18} color="#fff"/>
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: C.text }}>{initial ? "Edit Role" : "Create Role"}</div>
              <div style={{ fontSize: 12, color: C.textFaint }}>Define permissions for this role</div>
            </div>
          </div>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: "50%", border: "none", background: C.surface, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon name="close" size={16} color={C.textFaint}/>
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px", display: "flex", flexDirection: "column", gap: 20 }}>

          {/* Name + key */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <label style={labelSt}>
                Role Name {errors.label && <span style={{ color: C.error }}>*</span>}
              </label>
              <input
                value={form.label}
                onChange={e => set("label", e.target.value)}
                placeholder="e.g. Site Manager"
                style={{ ...inputSt, boxShadow: errors.label ? `0 0 0 2px ${C.error}40` : "none" }}
              />
            </div>
            <div>
              <label style={labelSt}>
                Role Key {errors.value && <span style={{ color: C.error }}>*</span>}
              </label>
              <input
                value={form.value}
                onChange={e => set("value", e.target.value.toUpperCase().replace(/\s/g, "_"))}
                placeholder="e.g. SITE_MANAGER"
                style={{ ...inputSt, fontFamily: "'IBM Plex Mono', monospace", fontSize: 13 }}
              />
            </div>
          </div>

          <div>
            <label style={labelSt}>Description</label>
            <input
              value={form.description}
              onChange={e => set("description", e.target.value)}
              placeholder="Short description of this role's responsibilities"
              style={inputSt}
            />
          </div>

          {/* Permissions flat list — no groups, action + description */}
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <label style={{ ...labelSt, margin: 0 }}>Default Permissions</label>
              <Badge count={form.defaultPermissions.length}/>
            </div>

            {permissions.length === 0 ? (
              <div style={{ fontSize: 13, color: C.textFaint, padding: "12px 0" }}>
                No permissions available — create some first.
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                {permissions.map(p => {
                  const on = form.defaultPermissions.includes(p.id)
                  return (
                    <label key={p.id} style={{
                      display: "flex", alignItems: "flex-start", gap: 8,
                      padding: "10px 12px", borderRadius: 8, cursor: "pointer",
                      background: on ? C.primaryBg : C.surface,
                      border: `1px solid ${on ? C.primaryBdr : "transparent"}`,
                      transition: "all 0.12s",
                    }}>
                      <span style={{
                        width: 15, height: 15, borderRadius: 4, flexShrink: 0, marginTop: 2,
                        border: `1.5px solid ${on ? C.primary : "#becabc"}`,
                        background: on ? C.primary : C.white,
                        display: "flex", alignItems: "center", justifyContent: "center",
                      }}>
                        {on && (
                          <svg width="8" height="8" viewBox="0 0 12 12">
                            <polyline points="2,6 5,9 10,3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </span>
                      <input type="checkbox" checked={on} onChange={() => togglePerm(p.id)} style={{ display: "none" }}/>
                      <div style={{ minWidth: 0 }}>
                        <div style={{
                          fontSize: 12, fontFamily: "'IBM Plex Mono', monospace",
                          color: on ? C.primary : C.textMuted,
                          fontWeight: on ? 600 : 400,
                        }}>
                          {p.action}
                        </div>
                        {p.description && (
                          <div style={{ fontSize: 11, color: C.textFaint, marginTop: 2 }}>
                            {p.description}
                          </div>
                        )}
                      </div>
                    </label>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: "16px 28px", borderTop: `1px solid ${C.border}`, display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button onClick={onClose} style={ghostBtn}>Cancel</button>
          <button onClick={() => { if (validate()) onSave(form) }} style={solidBtn}>
            <Icon name="save" size={15} color="#fff"/>
            {initial ? "Save Changes" : "Create Role"}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Permission form modal — action + description only
// ─────────────────────────────────────────────────────────────────────────────
function PermissionFormModal({
  initial,
  onSave,
  onClose,
}: {
  initial?: Permission | null
  onSave:   (data: { action: string; description: string }) => void
  onClose:  () => void
}) {
  const [form, setForm] = useState({
    action:      initial?.action      ?? "",
    description: initial?.description ?? "",
  })
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({})

  const validate = () => {
    const e: typeof errors = {}
    if (!form.action.trim()) e.action = "Required"
    setErrors(e)
    return !Object.keys(e).length
  }

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 60,
      background: "rgba(251,249,248,0.85)", backdropFilter: "blur(16px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 24,
    }}>
      <div style={{
        background: C.white, borderRadius: 16, width: "min(440px,100%)",
        boxShadow: "0 12px 32px rgba(27,28,28,0.1)",
        border: `1px solid ${C.border}`, overflow: "hidden",
      }}>
        {/* Header */}
        <div style={{ padding: "20px 24px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 30, height: 30, borderRadius: 8, background: C.primary, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon name="key" size={15} color="#fff"/>
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: C.text }}>
              {initial ? "Edit Permission" : "New Permission"}
            </div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", display: "flex" }}>
            <Icon name="close" size={16} color={C.textFaint}/>
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={labelSt}>
              Action {errors.action && <span style={{ color: C.error }}>*</span>}
            </label>
            <input
              value={form.action}
              onChange={e => setForm(f => ({
                ...f,
                action: e.target.value
                  .toLowerCase()
                  .replace(/\s+/g, "_")
                  .replace(/[^a-z0-9_:]/g, ""),
              }))}
              placeholder="e.g. create_user"
              style={{
                ...inputSt,
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 13,
                boxShadow: errors.action ? `0 0 0 2px ${C.error}40` : "none",
              }}
            />
            <div style={{ fontSize: 11, color: C.textFaint, marginTop: 5, marginLeft: 2 }}>
              snake_case only — e.g.{" "}
              <code style={{ fontFamily: "'IBM Plex Mono', monospace" }}>read_report</code>
              {" "}or{" "}
              <code style={{ fontFamily: "'IBM Plex Mono', monospace" }}>delete_user</code>
            </div>
          </div>

          <div>
            <label style={labelSt}>Description</label>
            <input
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              placeholder="e.g. Allows creating new user accounts"
              style={inputSt}
            />
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: "14px 24px", borderTop: `1px solid ${C.border}`, display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button onClick={onClose} style={ghostBtn}>Cancel</button>
          <button onClick={() => { if (validate()) onSave(form) }} style={solidBtn}>
            <Icon name="save" size={15} color="#fff"/>
            {initial ? "Save" : "Create"}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Main RolesPanel
// ─────────────────────────────────────────────────────────────────────────────
export default function RolesPanel({
  roles,
  permissions,
  onRolesChange,
  onPermissionsChange,
}: RolesPanelProps) {
  const [selectedRole,  setSelectedRole]  = useState<RoleOption | null>(roles[0] ?? null)
  const [roleModal,     setRoleModal]     = useState<"create" | "edit" | null>(null)
  const [permModal,     setPermModal]     = useState<"create" | "edit" | null>(null)
  const [editingPerm,   setEditingPerm]   = useState<Permission | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<{ type: "role" | "perm"; id: string } | null>(null)
  const [saving,        setSaving]        = useState(false)
  const [error,         setError]         = useState<string | null>(null)

  // ── Role CRUD ──────────────────────────────────────────────────────────────
  const handleSaveRole = async (data: RoleFormData) => {
    setSaving(true)
    setError(null)
    try {
      if (roleModal === "create") {
        const res = await fetch("/api/roles", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        })
        if (!res.ok) throw new Error("Failed to create role")
        const created: RoleOption = await res.json()
        onRolesChange([...roles, created])
        setSelectedRole(created)
      } else if (roleModal === "edit" && selectedRole) {
        const res = await fetch(`/api/roles/${selectedRole.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        })
        if (!res.ok) throw new Error("Failed to update role")
        const updated: RoleOption = await res.json()
        onRolesChange(roles.map(r => r.id === selectedRole.id ? updated : r))
        setSelectedRole(updated)
      }
      setRoleModal(null)
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  const handleDeleteRole = async (id: string) => {
    setSaving(true)
    try {
      const res = await fetch(`/api/roles/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete role")
      const next = roles.filter(r => r.id !== id)
      onRolesChange(next)
      setSelectedRole(next[0] ?? null)
      setConfirmDelete(null)
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  // ── Permission CRUD ────────────────────────────────────────────────────────
  const handleSavePerm = async (data: { action: string; description: string }) => {
    setSaving(true)
    setError(null)
    try {
      if (permModal === "create") {
        const res = await fetch("/api/permissions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        })
        if (!res.ok) throw new Error("Failed to create permission")
        const created: Permission = await res.json()
        onPermissionsChange([...permissions, created])
      } else if (permModal === "edit" && editingPerm) {
        const res = await fetch(`/api/permissions/${editingPerm.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        })
        if (!res.ok) throw new Error("Failed to update permission")
        const updated: Permission = await res.json()
        onPermissionsChange(permissions.map(p => p.id === editingPerm.id ? updated : p))
      }
      setPermModal(null)
      setEditingPerm(null)
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  const handleDeletePerm = async (id: string) => {
    setSaving(true)
    try {
      const res = await fetch(`/api/permissions/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete permission")
      onPermissionsChange(permissions.filter(p => p.id !== id))
      onRolesChange(roles.map(r => ({
        ...r,
        defaultPermissions: r.defaultPermissions.filter(pid => pid !== id),
      })))
      setConfirmDelete(null)
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet"/>

      {/* Error banner */}
      {error && (
        <div style={{
          marginBottom: 16, padding: "10px 16px", borderRadius: 8,
          background: C.errorBg, border: `1px solid ${C.error}30`,
          color: C.error, fontSize: 13,
          display: "flex", justifyContent: "space-between", alignItems: "center",
        }}>
          <span>⚠ {error}</span>
          <button onClick={() => setError(null)} style={{ background: "none", border: "none", cursor: "pointer", color: C.error, fontSize: 16 }}>✕</button>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 20, alignItems: "start" }}>

        {/* ── Left: Roles list ─────────────────────────────────────── */}
        <div style={{ background: C.white, borderRadius: 14, border: "1px solid #ebebeb", overflow: "hidden" }}>
          <div style={{ padding: "16px 18px", borderBottom: "1px solid #f0f0ee", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>Roles</div>
              <div style={{ fontSize: 11, color: C.textFaint }}>{roles.length} defined</div>
            </div>
            <button onClick={() => setRoleModal("create")} style={{ ...solidBtn, padding: "7px 12px", fontSize: 11, gap: 5 }}>
              <Icon name="add" size={14} color="#fff"/>
              New
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            {roles.map((role, i) => {
              const sel = selectedRole?.id === role.id
              return (
                <div
                  key={role.id}
                  onClick={() => setSelectedRole(role)}
                  style={{
                    display: "flex", alignItems: "center", gap: 12,
                    padding: "13px 18px", cursor: "pointer",
                    borderBottom: i < roles.length - 1 ? "1px solid #f5f5f3" : "none",
                    background: sel ? C.primaryBg : "transparent",
                    borderLeft: `3px solid ${sel ? C.primary : "transparent"}`,
                    transition: "all 0.12s",
                  }}
                >
                  <div style={{
                    width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                    background: sel ? C.primary : "#f0f0ee",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    transition: "background 0.12s",
                  }}>
                    <Icon name="shield" size={15} color={sel ? "#fff" : C.textFaint}/>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: sel ? C.primary : C.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {role.label}
                    </div>
                    <div style={{ fontSize: 10, color: C.textFaint, fontFamily: "'IBM Plex Mono', monospace", marginTop: 1 }}>
                      {role.defaultPermissions.length} permissions
                    </div>
                  </div>
                  {sel && <Icon name="chevron_right" size={16} color={C.primary}/>}
                </div>
              )
            })}
            {roles.length === 0 && (
              <div style={{ padding: "28px 18px", textAlign: "center", color: C.textFaint, fontSize: 13 }}>
                No roles yet
              </div>
            )}
          </div>
        </div>

        {/* ── Right: Role detail + permissions ─────────────────────── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {selectedRole ? (
            <>
              {/* Role card */}
              <div style={{ background: C.white, borderRadius: 14, border: "1px solid #ebebeb", padding: "20px 24px" }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                      <div style={{ width: 38, height: 38, borderRadius: 10, background: C.primary, display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Icon name="shield" size={18} color="#fff"/>
                      </div>
                      <div>
                        <div style={{ fontSize: 18, fontWeight: 700, color: C.text }}>{selectedRole.label}</div>
                        <code style={{ fontSize: 10, color: C.textFaint, fontFamily: "'IBM Plex Mono', monospace", background: C.surface, padding: "2px 6px", borderRadius: 4 }}>
                          {selectedRole.value}
                        </code>
                      </div>
                    </div>
                    {(selectedRole as any).description && (
                      <p style={{ margin: "8px 0 0", fontSize: 13, color: C.textMuted, lineHeight: 1.6 }}>
                        {(selectedRole as any).description}
                      </p>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                    <button onClick={() => setRoleModal("edit")} style={outlineBtnSm}>
                      <Icon name="edit" size={14} color={C.textMuted}/>
                      Edit
                    </button>
                    <button
                      onClick={() => setConfirmDelete({ type: "role", id: selectedRole.id })}
                      style={{ ...outlineBtnSm, color: C.error, borderColor: `${C.error}30` }}
                    >
                      <Icon name="delete" size={14} color={C.error}/>
                      Delete
                    </button>
                  </div>
                </div>
              </div>

              {/* Permissions panel */}
              <div style={{ background: C.white, borderRadius: 14, border: "1px solid #ebebeb", overflow: "hidden" }}>
                <div style={{ padding: "16px 22px", borderBottom: "1px solid #f0f0ee", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Icon name="key" size={17}/>
                    <span style={{ fontSize: 14, fontWeight: 700, color: C.text }}>All Permissions</span>
                    <Badge count={permissions.length}/>
                  </div>
                  <button onClick={() => setPermModal("create")} style={{ ...solidBtn, padding: "7px 14px", fontSize: 11, gap: 5 }}>
                    <Icon name="add" size={14} color="#fff"/>
                    New Permission
                  </button>
                </div>

                <div style={{ padding: "16px 22px" }}>
                  {permissions.length === 0 ? (
                    <div style={{ textAlign: "center", color: C.textFaint, fontSize: 13, padding: "24px 0" }}>
                      No permissions defined yet
                    </div>
                  ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                      {permissions.map(p => {
                        const active = selectedRole.defaultPermissions.includes(p.id)
                        return (
                          <div key={p.id} style={{
                            display: "flex", alignItems: "center", justifyContent: "space-between",
                            padding: "10px 12px", borderRadius: 8,
                            background: active ? C.primaryBg : C.surface,
                            border: `1px solid ${active ? C.primaryBdr : "transparent"}`,
                          }}>
                            <div style={{ display: "flex", alignItems: "flex-start", gap: 7, minWidth: 0 }}>
                              <div style={{ width: 6, height: 6, borderRadius: "50%", background: active ? C.primary : "#ccc", flexShrink: 0, marginTop: 4 }}/>
                              <div style={{ minWidth: 0 }}>
                                <div style={{
                                  fontSize: 12, fontFamily: "'IBM Plex Mono', monospace",
                                  color: active ? C.primary : C.textMuted,
                                  fontWeight: active ? 600 : 400,
                                  whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                                }}>
                                  {p.action}
                                </div>
                                {p.description && (
                                  <div style={{ fontSize: 10, color: C.textFaint, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                    {p.description}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div style={{ display: "flex", gap: 4, flexShrink: 0, marginLeft: 6 }}>
                              <button
                                onClick={() => { setEditingPerm(p); setPermModal("edit") }}
                                style={iconMini}
                                title="Edit"
                              >
                                <Icon name="edit" size={12} color={C.textFaint}/>
                              </button>
                              <button
                                onClick={() => setConfirmDelete({ type: "perm", id: p.id })}
                                style={iconMini}
                                title="Delete"
                              >
                                <Icon name="delete" size={12} color={C.error}/>
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div style={{
              background: C.white, borderRadius: 14, border: "1px solid #ebebeb",
              padding: "60px 24px", textAlign: "center",
            }}>
              <Icon name="shield" size={36} color="#ccc"/>
              <div style={{ fontSize: 15, fontWeight: 600, color: "#bbb", marginTop: 12 }}>Select a role</div>
              <div style={{ fontSize: 13, color: "#ccc", marginTop: 4 }}>or create one to get started</div>
            </div>
          )}
        </div>
      </div>

      {/* ── Confirm delete dialog ────────────────────────────────────── */}
      {confirmDelete && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 70,
          background: "rgba(0,0,0,0.3)", display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <div style={{ background: C.white, borderRadius: 14, padding: "28px 32px", width: 360, boxShadow: "0 8px 24px rgba(0,0,0,0.12)" }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 8 }}>Confirm Delete</div>
            <p style={{ fontSize: 13, color: C.textMuted, margin: "0 0 20px", lineHeight: 1.6 }}>
              {confirmDelete.type === "role"
                ? "This will permanently delete the role and remove it from all users."
                : "This permission will be removed from all roles that use it."}
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button onClick={() => setConfirmDelete(null)} style={ghostBtn}>Cancel</button>
              <button
                disabled={saving}
                onClick={() =>
                  confirmDelete.type === "role"
                    ? handleDeleteRole(confirmDelete.id)
                    : handleDeletePerm(confirmDelete.id)
                }
                style={{ ...solidBtn, background: C.error, opacity: saving ? 0.6 : 1 }}
              >
                {saving ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Role modal ───────────────────────────────────────────────── */}
      {roleModal && (
        <RoleFormModal
          initial={roleModal === "edit" ? selectedRole : null}
          permissions={permissions}
          onSave={handleSaveRole}
          onClose={() => setRoleModal(null)}
        />
      )}

      {/* ── Permission modal ─────────────────────────────────────────── */}
      {permModal && (
        <PermissionFormModal
          initial={permModal === "edit" ? editingPerm : null}
          onSave={handleSavePerm}
          onClose={() => { setPermModal(null); setEditingPerm(null) }}
        />
      )}
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared styles
// ─────────────────────────────────────────────────────────────────────────────
const labelSt: React.CSSProperties = {
  display: "block", fontSize: 10, fontWeight: 600,
  textTransform: "uppercase", letterSpacing: "0.1em",
  color: "#3f493f", marginBottom: 6,
}
const inputSt: React.CSSProperties = {
  width: "100%", background: "#fbf9f8", border: "none",
  borderRadius: 10, padding: "11px 14px", fontSize: 14,
  color: "#1b1c1c", outline: "none",
  fontFamily: "'Plus Jakarta Sans', sans-serif",
  boxSizing: "border-box", transition: "box-shadow 0.15s",
}
const solidBtn: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 6,
  padding: "9px 18px", borderRadius: 8, border: "none",
  background: "#00612c", color: "#fff",
  fontSize: 12, fontWeight: 700, cursor: "pointer",
  fontFamily: "'Plus Jakarta Sans', sans-serif",
  transition: "all 0.12s",
}
const ghostBtn: React.CSSProperties = {
  padding: "9px 18px", borderRadius: 8,
  border: "1px solid rgba(190,202,188,0.4)",
  background: "transparent", color: "#3f493f",
  fontSize: 12, fontWeight: 600, cursor: "pointer",
  fontFamily: "'Plus Jakarta Sans', sans-serif",
  transition: "all 0.12s",
}
const outlineBtnSm: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 5,
  padding: "7px 12px", borderRadius: 7,
  border: "1px solid rgba(190,202,188,0.4)",
  background: "transparent", color: "#3f493f",
  fontSize: 12, fontWeight: 600, cursor: "pointer",
  fontFamily: "'Plus Jakarta Sans', sans-serif",
  transition: "all 0.12s",
}
const iconMini: React.CSSProperties = {
  width: 22, height: 22, borderRadius: 5, border: "none",
  background: "transparent", cursor: "pointer",
  display: "flex", alignItems: "center", justifyContent: "center",
  transition: "background 0.1s",
}