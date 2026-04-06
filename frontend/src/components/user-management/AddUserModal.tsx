"use client"

import { useState, useEffect, useRef } from "react"
import {
  NewUserForm, EMPTY_FORM, User,
  RoleOption, SiteOption, ZoneOption, Permission,
  FALLBACK_ROLES, FALLBACK_SITES, FALLBACK_ZONES, FALLBACK_PERMISSIONS,
  fullName,
} from "./types"

// ─────────────────────────────────────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────────────────────────────────────

interface AddUserModalProps {
  onClose:      () => void
  onSubmit:     (form: NewUserForm) => void
  editingUser?: User | null
  // When API is ready, pass fetched data here.
  // Until then the modal falls back to FALLBACK_* constants.
  roles?:       RoleOption[]
  sites?:       SiteOption[]
  zones?:       ZoneOption[]
  permissions?: Permission[]
}

// ─────────────────────────────────────────────────────────────────────────────
// Small icons
// ─────────────────────────────────────────────────────────────────────────────

const Icon = ({ d, size = 14 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d}/>
  </svg>
)

const EyeIcon     = () => <Icon d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />
const EyeOffIcon  = () => <Icon d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22" />
const CloseIcon   = () => <Icon d="M18 6L6 18M6 6l12 12" />
const UserPlusIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <line x1="19" y1="8" x2="19" y2="14"/>
    <line x1="22" y1="11" x2="16" y2="11"/>
  </svg>
)
const PinIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
    <circle cx="12" cy="10" r="3"/>
  </svg>
)

// ─────────────────────────────────────────────────────────────────────────────
// Section header
// ─────────────────────────────────────────────────────────────────────────────

function SectionHeader({ number, title, icon }: {
  number: string; title: string; icon: React.ReactNode
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
      <span style={{
        display: "flex", alignItems: "center", justifyContent: "center",
        width: 22, height: 22, borderRadius: 6,
        background: "#eef4f0", color: "#1a4d2e", flexShrink: 0,
      }}>
        {icon}
      </span>
      <span style={{ fontSize: 13, fontWeight: 700, color: "#111" }}>
        {number}. {title}
      </span>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Field wrapper
// ─────────────────────────────────────────────────────────────────────────────

function Field({ label, error, children }: {
  label: string; error?: string; children: React.ReactNode
}) {
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <label style={{
        display: "block", fontSize: 10, fontWeight: 700,
        color: "#aaa", letterSpacing: "0.09em", marginBottom: 6,
        fontFamily: "'DM Mono', monospace",
      }}>
        {label}
      </label>
      {children}
      {error && (
        <span style={{ display: "block", fontSize: 11, color: "#ef4444", marginTop: 4 }}>
          {error}
        </span>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared input style
// ─────────────────────────────────────────────────────────────────────────────

const base: React.CSSProperties = {
  width: "100%", padding: "10px 13px",
  border: "1px solid #e8e8e4", borderRadius: 8,
  fontSize: 13, color: "#111", background: "#fff",
  outline: "none", boxSizing: "border-box",
  fontFamily: "inherit", transition: "border-color 0.12s",
}
const inputStyle  = (err?: string): React.CSSProperties => ({
  ...base, borderColor: err ? "#ef4444" : "#e8e8e4",
})
const selectStyle = (err?: string): React.CSSProperties => ({
  ...base, appearance: "none", paddingRight: 36,
  borderColor: err ? "#ef4444" : "#e8e8e4",
  color: "#111",
})

// ─────────────────────────────────────────────────────────────────────────────
// Permissions panel
// ─────────────────────────────────────────────────────────────────────────────

function PermissionsPanel({ all, selected, onChange }: {
  all:      Permission[]
  selected: string[]
  onChange: (ids: string[]) => void
}) {
  // Group by group label
  const groups = all.reduce<Record<string, Permission[]>>((acc, p) => {
    if (!acc[p.group]) acc[p.group] = []
    acc[p.group].push(p)
    return acc
  }, {})

  const toggle = (id: string) => {
    onChange(
      selected.includes(id)
        ? selected.filter(s => s !== id)
        : [...selected, id]
    )
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {Object.entries(groups).map(([group, perms]) => (
        <div key={group}>
          <div style={{
            fontSize: 10, fontWeight: 700, color: "#bbb",
            letterSpacing: "0.08em", marginBottom: 7,
            fontFamily: "'DM Mono', monospace",
          }}>
            {group.toUpperCase()}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            {perms.map(p => {
              const checked = selected.includes(p.id)
              return (
                <label
                  key={p.id}
                  style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "8px 11px", borderRadius: 7, cursor: "pointer",
                    border: `1px solid ${checked ? "#a5c9b0" : "#ebebeb"}`,
                    background: checked ? "#f0f7f2" : "#fafaf8",
                    transition: "all 0.12s",
                  }}
                >
                  {/* Custom checkbox */}
                  <span style={{
                    width: 16, height: 16, borderRadius: 4, flexShrink: 0,
                    border: `1.5px solid ${checked ? "#1a4d2e" : "#ccc"}`,
                    background: checked ? "#1a4d2e" : "#fff",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    transition: "all 0.12s",
                  }}>
                    {checked && (
                      <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
                        <polyline points="2,6 5,9 10,3" stroke="#fff" strokeWidth="1.8"
                          strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(p.id)}
                    style={{ display: "none" }}
                  />
                  <span style={{ fontSize: 12, color: checked ? "#1a4d2e" : "#555", fontWeight: checked ? 600 : 400 }}>
                    {p.label}
                  </span>
                </label>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Main modal
// ─────────────────────────────────────────────────────────────────────────────

export default function AddUserModal({
  onClose, onSubmit, editingUser,
  roles       = FALLBACK_ROLES,
  sites       = FALLBACK_SITES,
  zones       = FALLBACK_ZONES,
  permissions = FALLBACK_PERMISSIONS,
}: AddUserModalProps) {
  const isEdit     = !!editingUser
  const overlayRef = useRef<HTMLDivElement>(null)

  const [form, setForm] = useState<NewUserForm>(() => {
    if (!editingUser) return EMPTY_FORM
    const role = roles.find(r => r.value === editingUser.role)
    return {
      firstName:     editingUser.firstName,
      lastName:      editingUser.lastName,
      email:         editingUser.email,
      password:      "",
      phone:         editingUser.phone ?? "",
      roleName:      editingUser.role,
      permissionIds: role?.defaultPermissions ?? [],
      siteId:        sites.find(s => s.label === editingUser.primarySite)?.id ?? "",
      zoneId:        zones.find(z => z.label === editingUser.zone)?.id ?? "",
    }
  })

  const [errors,       setErrors]      = useState<Partial<Record<keyof NewUserForm, string>>>({})
  const [showPassword, setShowPwd]     = useState(false)
  const [activeStep,   setActiveStep]  = useState<1 | 2 | 3>(1)

  // Escape to close
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    window.addEventListener("keydown", h)
    return () => window.removeEventListener("keydown", h)
  }, [onClose])

  const set = (k: keyof NewUserForm, v: string | string[]) => {
    setForm(f => ({ ...f, [k]: v }))
    setErrors(e => ({ ...e, [k]: undefined }))
  }

  // When role changes → auto-load that role's default permissions
  const handleRoleChange = (roleValue: string) => {
    set("roleName", roleValue)
    const role = roles.find(r => r.value === roleValue)
    if (role) set("permissionIds", role.defaultPermissions)
  }

  const validate = (): boolean => {
    const e: typeof errors = {}
    if (!form.firstName.trim())  e.firstName = "Required"
    if (!form.lastName.trim())   e.lastName  = "Required"
    if (!form.email.trim())      e.email     = "Required"
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = "Invalid email"
    if (!isEdit && !form.password.trim()) e.password = "Required"
    else if (!isEdit && form.password.length < 8) e.password = "Min 8 characters"
    if (!form.roleName)          e.roleName  = "Select a role"
    if (!form.siteId)            e.siteId    = "Select a site"
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = () => {
    if (!validate()) return
    onSubmit(form)
    onClose()
  }

  const isReady = form.firstName && form.lastName && form.email && form.roleName &&
    form.siteId && (isEdit || form.password)

  const STEPS = [
    { n: 1 as const, label: "Identity"    },
    { n: 2 as const, label: "Access"      },
    { n: 3 as const, label: "Location"    },
  ]

  return (
    <div
      ref={overlayRef}
      onClick={e => { if (e.target === overlayRef.current) onClose() }}
      style={{
        position: "fixed", inset: 0,
        background: "rgba(10,24,16,0.42)",
        backdropFilter: "blur(3px)",
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: 50, padding: "20px 16px",
      }}
    >
      <div style={{
        display: "flex", borderRadius: 18, overflow: "hidden",
        width: "min(920px, 100%)", maxHeight: "min(94vh, 820px)",
        background: "#ffffff",
        boxShadow: "0 32px 80px rgba(0,0,0,0.22), 0 0 0 1px rgba(0,0,0,0.06)",
      }}>

        {/* ══ LEFT PANEL ══════════════════════════════════════════════════════ */}
        <div style={{
          width: 272, flexShrink: 0,
          background: "#f4f3ef",
          display: "flex", flexDirection: "column",
          padding: "32px 28px", overflowY: "auto",
        }}>
          {/* Badge */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 28 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 9, background: "#1a4d2e",
              display: "flex", alignItems: "center", justifyContent: "center", color: "#fff",
            }}>
              <UserPlusIcon />
            </div>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#1a4d2e", letterSpacing: "0.02em" }}>
              OCP Admin
            </span>
          </div>

          <h2 style={{
            margin: "0 0 10px", fontSize: 24, fontWeight: 800,
            color: "#111", lineHeight: 1.2, letterSpacing: "-0.02em",
          }}>
            {isEdit ? "Edit User" : "Create New User"}
          </h2>
          <p style={{ margin: "0 0 28px", fontSize: 13, color: "#888", lineHeight: 1.65 }}>
            {isEdit
              ? "Update personnel details, role, permissions and site assignment."
              : "Onboard new personnel to the Phosphate Industrial Hub. Fill all sections to create a verified account."}
          </p>

          {/* Step indicators */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 28 }}>
            {STEPS.map(s => {
              const done    = s.n < activeStep
              const current = s.n === activeStep
              return (
                <button
                  key={s.n}
                  onClick={() => setActiveStep(s.n)}
                  style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "10px 12px", borderRadius: 9, cursor: "pointer",
                    border: "none",
                    background: current ? "#1a4d2e" : done ? "#eef4f0" : "transparent",
                    transition: "all 0.15s", textAlign: "left",
                  }}
                >
                  <span style={{
                    width: 22, height: 22, borderRadius: "50%", flexShrink: 0,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 11, fontWeight: 700,
                    background: current ? "#fff" : done ? "#1a4d2e" : "#e8e8e4",
                    color:      current ? "#1a4d2e" : done ? "#fff" : "#999",
                  }}>
                    {done ? "✓" : s.n}
                  </span>
                  <span style={{
                    fontSize: 13, fontWeight: current ? 700 : 500,
                    color: current ? "#fff" : done ? "#1a4d2e" : "#888",
                  }}>
                    {s.label}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Info bullets */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginBottom: 28 }}>
            {[
              { title: "SITE MAPPING",      desc: "Users are geo-locked to specific OCP operational zones." },
              { title: "ROLE DEFINITIONS",  desc: "Permission levels inherit global OCP security protocols." },
              { title: "SECURE ACCOUNTS",   desc: "Passwords must meet OCP complexity requirements." },
            ].map(item => (
              <div key={item.title} style={{ display: "flex", gap: 10 }}>
                <div style={{
                  width: 6, height: 6, borderRadius: "50%",
                  background: "#1a4d2e", marginTop: 5, flexShrink: 0,
                }} />
                <div>
                  <p style={{
                    fontSize: 10, fontWeight: 700, color: "#1a4d2e",
                    letterSpacing: "0.09em", margin: "0 0 3px",
                    fontFamily: "'DM Mono', monospace",
                  }}>
                    {item.title}
                  </p>
                  <p style={{ fontSize: 12, color: "#888", margin: 0, lineHeight: 1.55 }}>
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Industrial image */}
          <div style={{
            marginTop: "auto", borderRadius: 12, overflow: "hidden",
            height: 130, background: "#c8d5cc", position: "relative", flexShrink: 0,
          }}>
            <div style={{
              position: "absolute", inset: 0,
              background: "linear-gradient(160deg, #2a5c3a 0%, #1a3d28 60%, #0f2419 100%)",
              opacity: 0.85,
            }} />
            <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.07 }}
              viewBox="0 0 272 130">
              {[0,1,2,3,4,5,6].map(i => (
                <line key={`v${i}`} x1={i*40} y1="0" x2={i*40} y2="130" stroke="#fff" strokeWidth="0.5"/>
              ))}
              {[0,1,2,3,4].map(i => (
                <line key={`h${i}`} x1="0" y1={i*32} x2="272" y2={i*32} stroke="#fff" strokeWidth="0.5"/>
              ))}
            </svg>
            <div style={{
              position: "absolute", bottom: 12, left: 14,
              fontSize: 10, color: "rgba(255,255,255,0.5)",
              fontWeight: 700, letterSpacing: "0.12em",
              fontFamily: "'DM Mono', monospace",
            }}>
              INDUSTRIAL OPERATIONS
            </div>
          </div>
        </div>

        {/* ══ RIGHT PANEL ═════════════════════════════════════════════════════ */}
        <div style={{
          flex: 1, overflowY: "auto",
          padding: "32px 34px 28px",
          position: "relative", minWidth: 0,
        }}>
          {/* Close */}
          <button
            onClick={onClose}
            style={{
              position: "absolute", top: 18, right: 18,
              width: 32, height: 32, borderRadius: 8,
              border: "1px solid #e8e8e4", background: "transparent",
              cursor: "pointer", color: "#888",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "all 0.12s",
            }}
            onMouseEnter={e => { e.currentTarget.style.background = "#f5f5f3"; e.currentTarget.style.color = "#333" }}
            onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#888" }}
          >
            <CloseIcon />
          </button>

          {/* ── STEP 1: Personnel Identity ─────────────────────────────────── */}
          {activeStep === 1 && (
            <div>
              <SectionHeader number="1" title="Personnel Identity" icon={
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="5" width="20" height="14" rx="2"/>
                  <line x1="2" y1="10" x2="22" y2="10"/>
                </svg>
              } />

              {/* Row 1: first + last name */}
              <div style={{ display: "flex", gap: 14, marginBottom: 14 }}>
                <Field label="FIRST NAME" error={errors.firstName}>
                  <input
                    placeholder="Amina"
                    value={form.firstName}
                    onChange={e => set("firstName", e.target.value)}
                    style={inputStyle(errors.firstName)}
                  />
                </Field>
                <Field label="LAST NAME" error={errors.lastName}>
                  <input
                    placeholder="Mansouri"
                    value={form.lastName}
                    onChange={e => set("lastName", e.target.value)}
                    style={inputStyle(errors.lastName)}
                  />
                </Field>
              </div>

              {/* Row 2: email + phone */}
              <div style={{ display: "flex", gap: 14, marginBottom: 14 }}>
                <Field label="EMAIL ADDRESS" error={errors.email}>
                  <input
                    type="email"
                    placeholder="a.mansouri@ocp.ma"
                    value={form.email}
                    onChange={e => set("email", e.target.value)}
                    style={inputStyle(errors.email)}
                  />
                </Field>
                <Field label="PHONE NUMBER">
                  <input
                    type="tel"
                    placeholder="+212 6XX XXX XXX"
                    value={form.phone}
                    onChange={e => set("phone", e.target.value)}
                    style={inputStyle()}
                  />
                </Field>
              </div>

              {/* Row 3: password */}
              <div style={{ marginBottom: 28 }}>
                <Field label={isEdit ? "NEW PASSWORD (LEAVE BLANK TO KEEP)" : "PASSWORD"} error={errors.password}>
                  <div style={{ position: "relative" }}>
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder={isEdit ? "Enter new password…" : "Min. 8 characters"}
                      value={form.password}
                      onChange={e => set("password", e.target.value)}
                      style={{ ...inputStyle(errors.password), paddingRight: 40 }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd(v => !v)}
                      style={{
                        position: "absolute", right: 11, top: "50%",
                        transform: "translateY(-50%)",
                        background: "none", border: "none",
                        cursor: "pointer", color: "#bbb", padding: 0,
                        display: "flex", alignItems: "center",
                      }}
                    >
                      {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>
                </Field>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button onClick={() => setActiveStep(2)} style={nextBtnStyle}>
                  Next: Access →
                </button>
              </div>
            </div>
          )}

          {/* ── STEP 2: Access Governance ───────────────────────────────────── */}
          {activeStep === 2 && (
            <div>
              <SectionHeader number="2" title="Access Governance" icon={
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                </svg>
              } />

              {/* Role selector */}
              <div style={{ marginBottom: 20 }}>
                <Field label="OPERATIONAL ROLE" error={errors.roleName}>
                  <div style={{ position: "relative" }}>
                    <select
                      value={form.roleName}
                      onChange={e => handleRoleChange(e.target.value)}
                      style={{ ...selectStyle(errors.roleName), width: "100%", color: form.roleName ? "#111" : "#bbb" }}
                    >
                      <option value="" disabled>Select Operational Role</option>
                      {roles.map(r => (
                        <option key={r.id} value={r.value}>{r.label}</option>
                      ))}
                    </select>
                    <span style={{
                      position: "absolute", right: 12, top: "50%",
                      transform: "translateY(-50%)", pointerEvents: "none", color: "#bbb",
                    }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="6 9 12 15 18 9"/>
                      </svg>
                    </span>
                  </div>
                </Field>
              </div>

              {/* Permissions */}
              <div>
                <div style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  marginBottom: 12,
                }}>
                  <label style={{
                    fontSize: 10, fontWeight: 700, color: "#aaa",
                    letterSpacing: "0.09em", fontFamily: "'DM Mono', monospace",
                  }}>
                    PERMISSIONS
                    {form.roleName && (
                      <span style={{ color: "#1a4d2e", marginLeft: 6 }}>
                        — pre-loaded from {form.roleName.toLowerCase()} role
                      </span>
                    )}
                  </label>
                  {form.permissionIds.length > 0 && (
                    <span style={{
                      fontSize: 11, color: "#1a4d2e", fontWeight: 600,
                      background: "#eef4f0", padding: "2px 8px", borderRadius: 4,
                    }}>
                      {form.permissionIds.length} selected
                    </span>
                  )}
                </div>
                <PermissionsPanel
                  all={permissions}
                  selected={form.permissionIds}
                  onChange={ids => set("permissionIds", ids)}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 24 }}>
                <button onClick={() => setActiveStep(1)} style={backBtnStyle}>← Back</button>
                <button onClick={() => setActiveStep(3)} style={nextBtnStyle}>Next: Location →</button>
              </div>
            </div>
          )}

          {/* ── STEP 3: Site & Zone ─────────────────────────────────────────── */}
          {activeStep === 3 && (
            <div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }}>

                {/* Site */}
                <div>
                  <SectionHeader number="3" title="Site Assignment" icon={
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/>
                    </svg>
                  } />
                  {errors.siteId && (
                    <span style={{ fontSize: 11, color: "#ef4444", display: "block", marginBottom: 8 }}>
                      {errors.siteId}
                    </span>
                  )}
                  <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                    {sites.map(site => {
                      const sel = form.siteId === site.id
                      return (
                        <label
                          key={site.id}
                          style={{
                            display: "flex", alignItems: "center",
                            justifyContent: "space-between",
                            padding: "10px 12px", borderRadius: 9, cursor: "pointer",
                            border: `1.5px solid ${sel ? "#1a4d2e" : "#e8e8e4"}`,
                            background: sel ? "#f0f7f2" : "#fff",
                            transition: "all 0.12s",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <span style={{
                              width: 28, height: 28, borderRadius: 7, flexShrink: 0,
                              background: sel ? "#1a4d2e" : "#f0f0ee",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              color: sel ? "#fff" : "#888", transition: "all 0.12s",
                            }}>
                              <PinIcon />
                            </span>
                            <div>
                              <div style={{ fontSize: 13, fontWeight: 600, color: "#111", lineHeight: 1.3 }}>
                                {site.label}
                              </div>
                              <div style={{
                                fontSize: 9, color: "#bbb", letterSpacing: "0.08em",
                                fontFamily: "'DM Mono', monospace", marginTop: 1,
                              }}>
                                {site.sub}
                              </div>
                            </div>
                          </div>
                          <input
                            type="radio" name="site" checked={sel}
                            onChange={() => set("siteId", site.id)}
                            style={{ accentColor: "#1a4d2e" }}
                          />
                        </label>
                      )
                    })}
                  </div>
                </div>

                {/* Zone */}
                <div>
                  <SectionHeader number="4" title="Zone Specificity" icon={
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polygon points="12 2 2 7 12 12 22 7 12 2"/>
                      <polyline points="2 17 12 22 22 17"/>
                      <polyline points="2 12 12 17 22 12"/>
                    </svg>
                  } />
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    {zones.map(zone => {
                      const sel = form.zoneId === zone.id
                      return (
                        <button
                          key={zone.id}
                          onClick={() => set("zoneId", zone.id)}
                          style={{
                            padding: "12px 10px", borderRadius: 9, cursor: "pointer",
                            border: `1.5px solid ${sel ? "#1a4d2e" : "#e8e8e4"}`,
                            background: sel ? "#1a4d2e" : "#fff",
                            color: sel ? "#fff" : "#555",
                            fontSize: 13, fontWeight: sel ? 600 : 400,
                            transition: "all 0.15s", textAlign: "center",
                          }}
                          onMouseEnter={e => {
                            if (!sel) { e.currentTarget.style.background = "#f0f7f2"; e.currentTarget.style.borderColor = "#a5c9b0" }
                          }}
                          onMouseLeave={e => {
                            if (!sel) { e.currentTarget.style.background = "#fff"; e.currentTarget.style.borderColor = "#e8e8e4" }
                          }}
                        >
                          {zone.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div style={{
                display: "flex", alignItems: "center",
                justifyContent: "space-between",
                paddingTop: 20, borderTop: "1px solid #f0f0ee",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#888" }}>
                  <span style={{
                    width: 8, height: 8, borderRadius: "50%",
                    background: isReady ? "#22c55e" : "#e8e8e4",
                    display: "inline-block", transition: "all 0.2s",
                    boxShadow: isReady ? "0 0 0 2px #dcfce7" : "none",
                  }} />
                  {isReady ? "Status: System Ready" : "Status: Incomplete"}
                </div>

                <div style={{ display: "flex", gap: 10 }}>
                  <button onClick={() => setActiveStep(2)} style={backBtnStyle}>← Back</button>
                  <button
                    onClick={handleSubmit}
                    style={{
                      display: "flex", alignItems: "center", gap: 8,
                      padding: "10px 22px", border: "none", borderRadius: 9,
                      background: isReady ? "#1a4d2e" : "#c8d5cc",
                      color: "#fff", fontSize: 13, fontWeight: 600,
                      cursor: isReady ? "pointer" : "not-allowed",
                      transition: "all 0.15s", fontFamily: "inherit",
                    }}
                    onMouseEnter={e => { if (isReady) e.currentTarget.style.background = "#143d24" }}
                    onMouseLeave={e => { e.currentTarget.style.background = isReady ? "#1a4d2e" : "#c8d5cc" }}
                  >
                    <UserPlusIcon />
                    {isEdit ? "Save Changes" : "Create User"}
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Button styles
// ─────────────────────────────────────────────────────────────────────────────

const nextBtnStyle: React.CSSProperties = {
  padding: "10px 22px", border: "none",
  borderRadius: 9, background: "#1a4d2e",
  color: "#fff", fontSize: 13, fontWeight: 600,
  cursor: "pointer", fontFamily: "inherit",
  transition: "background 0.12s",
}

const backBtnStyle: React.CSSProperties = {
  padding: "10px 22px",
  border: "1px solid #e8e8e4", borderRadius: 9,
  background: "transparent", fontSize: 13,
  cursor: "pointer", color: "#555",
  fontWeight: 500, fontFamily: "inherit",
  transition: "all 0.12s",
}