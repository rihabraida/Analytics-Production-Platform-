"use client"

import { useEffect, useRef, useState } from "react"
import DropdownSelect from "@/components/ui/DropdownSelect"
import {
  NewUserForm, EMPTY_FORM, User,
  RoleOption, SiteOption, ZoneOption, Permission,
  FALLBACK_ROLES, FALLBACK_SITES, FALLBACK_ZONES, FALLBACK_PERMISSIONS,
} from "./types"

interface AddUserModalProps {
  onClose:      () => void
  onSubmit:     (form: NewUserForm) => void
  editingUser?: User | null
  roles?:       RoleOption[]
  sites?:       SiteOption[]
  zones?:       ZoneOption[]
  permissions?: Permission[]
}

const C = {
  surface:           "#ffffff",
  surfaceSoft:       "#f7f8f5",
  surfaceCard:       "#fbfbf9",
  surfaceContHigh:   "#eef0eb",
  onSurface:         "#191c1a",
  onSurfaceVar:      "#3f493f",
  outline:           "#6f7a6e",
  outlineVar:        "rgba(190,202,188,0.45)",
  outlineSoft:       "rgba(190,202,188,0.20)",
  primary:           "#00612c",
  primarySoft:       "rgba(0,97,44,0.08)",
  primaryFocus:      "rgba(0,97,44,0.12)",
  error:             "#ba1a1a",
  errorSoft:         "rgba(186,26,26,0.10)",
}

function Icon({ name, size = 18, color = "currentColor" }: { name: string; size?: number; color?: string }) {
  return (
    <span className="material-symbols-outlined"
      style={{ fontSize: size, color, lineHeight: 1, flexShrink: 0 }}>
      {name}
    </span>
  )
}

function Field({
  label, error, required, children,
}: { label: string; error?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{
        display: "flex", alignItems: "baseline", justifyContent: "space-between",
        gap: 8, paddingLeft: 2,
      }}>
        <span style={{
          fontSize: 10.5, fontWeight: 700, color: C.onSurfaceVar,
          letterSpacing: "0.10em", textTransform: "uppercase",
        }}>
          {label}{required && <span style={{ color: C.primary, marginLeft: 4 }}>•</span>}
        </span>
        {error && (
          <span style={{ fontSize: 10.5, fontWeight: 600, color: C.error }}>{error}</span>
        )}
      </div>
      {children}
    </div>
  )
}

function StyledInput(
  props: React.InputHTMLAttributes<HTMLInputElement> & { hasError?: boolean }
) {
  const { hasError, style, onFocus, onBlur, ...rest } = props
  const [focused, setFocused] = useState(false)
  return (
    <input
      {...rest}
      onFocus={e => { setFocused(true); onFocus?.(e) }}
      onBlur={e => { setFocused(false); onBlur?.(e) }}
      style={{
        width: "100%", boxSizing: "border-box",
        background: C.surface,
        border: `1px solid ${
          hasError ? C.error : focused ? C.primary : C.outlineVar
        }`,
        borderRadius: 10,
        padding: "11px 14px",
        fontSize: 14,
        color: C.onSurface,
        outline: "none",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        boxShadow: focused
          ? `0 0 0 3px ${hasError ? C.errorSoft : C.primaryFocus}`
          : "none",
        transition: "border-color 0.15s, box-shadow 0.15s",
        ...style,
      }}
    />
  )
}

function SectionCard({
  step, title, subtitle, icon, children,
}: { step: number; title: string; subtitle?: string; icon: string; children: React.ReactNode }) {
  return (
    <section style={{
      background: C.surfaceCard,
      border: `1px solid ${C.outlineSoft}`,
      borderRadius: 16,
      padding: 22,
    }}>
      <div style={{ display: "flex", gap: 12, alignItems: "flex-start", marginBottom: 18 }}>
        <div style={{
          width: 32, height: 32, flexShrink: 0,
          borderRadius: 9, background: C.primarySoft,
          display: "flex", alignItems: "center", justifyContent: "center",
          position: "relative",
        }}>
          <Icon name={icon} size={17} color={C.primary}/>
          <span style={{
            position: "absolute", top: -5, right: -5,
            width: 16, height: 16, borderRadius: "50%",
            background: C.primary, color: "#fff",
            fontSize: 9, fontWeight: 800,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            boxShadow: "0 0 0 2px " + C.surfaceCard,
          }}>{step}</span>
        </div>
        <div style={{ flex: 1 }}>
          <h3 style={{
            margin: 0, fontSize: 14.5, fontWeight: 700, color: C.onSurface,
            letterSpacing: "-0.01em",
          }}>{title}</h3>
          {subtitle && (
            <p style={{
              margin: "3px 0 0", fontSize: 12, color: C.onSurface + "99",
              lineHeight: 1.45,
            }}>{subtitle}</p>
          )}
        </div>
      </div>
      {children}
    </section>
  )
}

function PermissionsPanel({ all, selected, onChange }: {
  all: Permission[]; selected: string[]; onChange: (ids: string[]) => void
}) {
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter(s => s !== id) : [...selected, id])

  return (
    <div style={{
      display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8,
    }}>
      {all.map(p => {
        const on = selected.includes(p.id)
        return (
          <label
            key={p.id}
            style={{
              display: "flex", alignItems: "flex-start", gap: 10,
              padding: "10px 12px", borderRadius: 10, cursor: "pointer",
              background: on ? C.primarySoft : C.surface,
              border: `1px solid ${on ? "rgba(0,97,44,0.22)" : C.outlineSoft}`,
              transition: "all 0.12s",
            }}
          >
            <span style={{
              width: 16, height: 16, borderRadius: 4, flexShrink: 0, marginTop: 1,
              border: `1.5px solid ${on ? C.primary : C.outline}`,
              background: on ? C.primary : C.surface,
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "all 0.12s",
            }}>
              {on && (
                <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
                  <polyline points="2,6 5,9 10,3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
            </span>
            <input type="checkbox" checked={on} onChange={() => toggle(p.id)} style={{ display: "none" }}/>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                fontSize: 12.5,
                fontFamily: "'IBM Plex Mono', monospace",
                color: on ? C.primary : C.onSurface,
                fontWeight: on ? 700 : 500,
                wordBreak: "break-word",
              }}>
                {p.action}
              </div>
              {p.description && (
                <div style={{ fontSize: 11, color: C.onSurfaceVar + "cc", marginTop: 2, lineHeight: 1.4 }}>
                  {p.description}
                </div>
              )}
            </div>
          </label>
        )
      })}
    </div>
  )
}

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

  const [errors, setErrors] = useState<Partial<Record<keyof NewUserForm, string>>>({})
  const [showPwd, setShowPwd] = useState(false)

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    window.addEventListener("keydown", h)
    return () => window.removeEventListener("keydown", h)
  }, [onClose])

  const set = (k: keyof NewUserForm, v: string | string[]) => {
    setForm(f => ({ ...f, [k]: v }))
    setErrors(e => ({ ...e, [k]: undefined }))
  }

  const handleRoleChange = (val: string) => {
    set("roleName", val)
    const role = roles.find(r => r.value === val)
    if (role) set("permissionIds", role.defaultPermissions)
  }

  const validate = () => {
    const e: typeof errors = {}
    if (!form.firstName.trim())   e.firstName = "Required"
    if (!form.lastName.trim())    e.lastName  = "Required"
    if (!form.email.trim())       e.email     = "Required"
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = "Invalid email"
    if (!isEdit && !form.password.trim()) e.password = "Required"
    if (!form.roleName)           e.roleName  = "Select role"
    if (!form.siteId)             e.siteId    = "Select site"
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = () => { if (validate()) { onSubmit(form); onClose() } }

  const isReady = !!(form.firstName && form.lastName && form.email && form.roleName && form.siteId && (isEdit || form.password))

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>

      <div
        ref={overlayRef}
        onClick={e => { if (e.target === overlayRef.current) onClose() }}
        style={{
          position: "fixed", inset: 0, zIndex: 100,
          display: "flex", alignItems: "center", justifyContent: "center",
          padding: 24,
          background: "rgba(20,32,24,0.30)",
          backdropFilter: "blur(10px)",
          animation: "ocp-fade-in 0.15s ease-out",
        }}
      >
        <div style={{
          background: C.surface,
          width: "min(820px, 100%)",
          maxHeight: "min(92vh, 920px)",
          borderRadius: 20,
          boxShadow: "0 32px 64px rgba(15,30,20,0.18), 0 4px 16px rgba(15,30,20,0.06)",
          border: `1px solid ${C.outlineSoft}`,
          display: "flex", flexDirection: "column",
          overflow: "hidden",
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          animation: "ocp-modal-pop 0.18s cubic-bezier(0.4,0,0.2,1)",
        }}>

          {/* Header */}
          <header style={{
            padding: "22px 28px 20px",
            borderBottom: `1px solid ${C.outlineSoft}`,
            display: "flex", alignItems: "center", justifyContent: "space-between",
            gap: 16, flexShrink: 0,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{
                width: 42, height: 42, borderRadius: 12,
                background: `linear-gradient(135deg, ${C.primary}, #1a7c3e)`,
                display: "flex", alignItems: "center", justifyContent: "center",
                boxShadow: "0 4px 12px rgba(0,97,44,0.22)",
              }}>
                <Icon name={isEdit ? "edit" : "person_add"} size={20} color="#fff"/>
              </div>
              <div>
                <div style={{
                  fontSize: 10, fontWeight: 800, color: C.primary,
                  letterSpacing: "0.18em", textTransform: "uppercase", marginBottom: 2,
                }}>OCP Admin · User Management</div>
                <h2 style={{
                  margin: 0, fontSize: 20, fontWeight: 800, color: C.onSurface,
                  letterSpacing: "-0.02em", lineHeight: 1.1,
                }}>{isEdit ? "Edit User" : "Create New User"}</h2>
              </div>
            </div>

            <button
              onClick={onClose}
              aria-label="Close"
              style={{
                width: 36, height: 36, borderRadius: 10, border: "none",
                background: C.surfaceSoft, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "background 0.12s",
              }}
              onMouseEnter={e => (e.currentTarget.style.background = C.surfaceContHigh)}
              onMouseLeave={e => (e.currentTarget.style.background = C.surfaceSoft)}
            >
              <Icon name="close" size={18} color={C.onSurfaceVar}/>
            </button>
          </header>

          {/* Body */}
          <div style={{
            flex: 1, overflowY: "auto", padding: "24px 28px",
            display: "flex", flexDirection: "column", gap: 16,
            background: C.surfaceSoft,
          }}>

            {/* Section 1 — Identity */}
            <SectionCard step={1} title="Identity"
              subtitle="Personnel name, contact and login credentials"
              icon="badge">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <Field label="First name" required error={errors.firstName}>
                  <StyledInput placeholder="Amina" value={form.firstName}
                    hasError={!!errors.firstName}
                    onChange={e => set("firstName", e.target.value)}/>
                </Field>
                <Field label="Last name" required error={errors.lastName}>
                  <StyledInput placeholder="Mansouri" value={form.lastName}
                    hasError={!!errors.lastName}
                    onChange={e => set("lastName", e.target.value)}/>
                </Field>
                <Field label="Email" required error={errors.email}>
                  <StyledInput type="email" placeholder="a.mansouri@ocp.ma"
                    value={form.email} hasError={!!errors.email}
                    onChange={e => set("email", e.target.value)}/>
                </Field>
                <Field label="Phone">
                  <StyledInput type="tel" placeholder="+212 6XX XXX XXX"
                    value={form.phone}
                    onChange={e => set("phone", e.target.value)}/>
                </Field>
                <div style={{ gridColumn: "span 2" }}>
                  <Field
                    label={isEdit ? "New password (blank to keep)" : "Password"}
                    required={!isEdit}
                    error={errors.password}
                  >
                    <div style={{ position: "relative" }}>
                      <StyledInput
                        type={showPwd ? "text" : "password"}
                        placeholder={isEdit ? "Enter new password…" : "Min. 8 characters"}
                        value={form.password}
                        hasError={!!errors.password}
                        onChange={e => set("password", e.target.value)}
                        style={{ paddingRight: 44 }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwd(v => !v)}
                        aria-label={showPwd ? "Hide password" : "Show password"}
                        style={{
                          position: "absolute", right: 12, top: "50%",
                          transform: "translateY(-50%)",
                          background: "none", border: "none", cursor: "pointer",
                          padding: 4, color: C.outline, display: "flex",
                        }}
                      >
                        <Icon name={showPwd ? "visibility_off" : "visibility"} size={18} color={C.outline}/>
                      </button>
                    </div>
                  </Field>
                </div>
              </div>
            </SectionCard>

            {/* Section 2 — Access */}
            <SectionCard step={2} title="Role & Permissions"
              subtitle="Role pre-loads its default permission set — adjust as needed"
              icon="admin_panel_settings">
              <Field label="Role" required error={errors.roleName}>
                <DropdownSelect
                  value={form.roleName}
                  onChange={handleRoleChange}
                  options={roles.map(r => ({ value: r.value, label: r.label }))}
                  placeholder="Select operational role"
                />
              </Field>

              <div style={{ marginTop: 18 }}>
                <div style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  marginBottom: 10, paddingLeft: 2,
                }}>
                  <span style={{
                    fontSize: 10.5, fontWeight: 700, color: C.onSurfaceVar,
                    letterSpacing: "0.10em", textTransform: "uppercase",
                  }}>Permissions</span>
                  {form.permissionIds.length > 0 && (
                    <span style={{
                      fontSize: 10, fontWeight: 800, color: C.primary,
                      background: C.primarySoft, padding: "3px 10px",
                      borderRadius: 999, letterSpacing: "0.06em",
                    }}>
                      {form.permissionIds.length} selected
                    </span>
                  )}
                </div>
                <PermissionsPanel all={permissions} selected={form.permissionIds}
                  onChange={ids => set("permissionIds", ids)}/>
              </div>
            </SectionCard>

            {/* Section 3 + 4 — Location */}
            <SectionCard step={3} title="Site & Zone"
              subtitle="Geographic and operational scope for this user"
              icon="factory">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>

                <div>
                  <div style={{
                    fontSize: 10.5, fontWeight: 700, color: C.onSurfaceVar,
                    letterSpacing: "0.10em", textTransform: "uppercase",
                    marginBottom: 8, paddingLeft: 2,
                  }}>
                    Primary site{errors.siteId && <span style={{ color: C.error, marginLeft: 8 }}>{errors.siteId}</span>}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {sites.map(s => {
                      const sel = form.siteId === s.id
                      return (
                        <label
                          key={s.id}
                          style={{
                            display: "flex", alignItems: "center", gap: 10,
                            padding: "10px 12px", borderRadius: 10, cursor: "pointer",
                            background: sel ? C.primarySoft : C.surface,
                            border: `1px solid ${sel ? "rgba(0,97,44,0.30)" : C.outlineSoft}`,
                            transition: "all 0.12s",
                          }}
                        >
                          <div style={{
                            width: 16, height: 16, borderRadius: "50%", flexShrink: 0,
                            border: `1.5px solid ${sel ? C.primary : C.outline}`,
                            background: C.surface,
                            display: "flex", alignItems: "center", justifyContent: "center",
                          }}>
                            {sel && <div style={{ width: 8, height: 8, borderRadius: "50%", background: C.primary }}/>}
                          </div>
                          <input type="radio" name="site" checked={sel}
                            onChange={() => set("siteId", s.id)}
                            style={{ display: "none" }}/>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{
                              fontSize: 13, fontWeight: 600,
                              color: sel ? C.primary : C.onSurface,
                            }}>
                              {s.label}
                            </div>
                            <div style={{
                              fontSize: 9.5, color: C.outline,
                              fontFamily: "'IBM Plex Mono', monospace",
                              letterSpacing: "0.08em", textTransform: "uppercase",
                              marginTop: 1,
                            }}>{s.sub}</div>
                          </div>
                        </label>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <div style={{
                    fontSize: 10.5, fontWeight: 700, color: C.onSurfaceVar,
                    letterSpacing: "0.10em", textTransform: "uppercase",
                    marginBottom: 8, paddingLeft: 2,
                  }}>
                    Zone
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    {zones.map(z => {
                      const sel = form.zoneId === z.id
                      return (
                        <button
                          key={z.id}
                          type="button"
                          onClick={() => set("zoneId", z.id)}
                          style={{
                            padding: "11px 10px", borderRadius: 10, cursor: "pointer",
                            fontSize: 12.5, fontWeight: sel ? 700 : 600,
                            fontFamily: "'Plus Jakarta Sans', sans-serif",
                            background: sel ? C.primarySoft : C.surface,
                            border: `1px solid ${sel ? "rgba(0,97,44,0.30)" : C.outlineSoft}`,
                            color: sel ? C.primary : C.onSurfaceVar,
                            transition: "all 0.12s",
                          }}
                        >
                          {z.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </SectionCard>
          </div>

          {/* Footer */}
          <footer style={{
            padding: "16px 28px",
            borderTop: `1px solid ${C.outlineSoft}`,
            background: C.surface,
            display: "flex", alignItems: "center", justifyContent: "space-between",
            gap: 16, flexShrink: 0,
          }}>
            <div style={{
              display: "flex", alignItems: "center", gap: 8,
              fontSize: 12, color: C.onSurfaceVar, fontWeight: 600,
            }}>
              <span style={{
                width: 8, height: 8, borderRadius: "50%",
                background: isReady ? C.primary : C.outline,
                boxShadow: isReady ? `0 0 0 4px ${C.primarySoft}` : "none",
                transition: "all 0.2s",
              }}/>
              {isReady ? "Ready to save" : "Complete required fields"}
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={onClose}
                style={{
                  padding: "10px 18px", borderRadius: 10, border: "none",
                  background: "transparent", cursor: "pointer",
                  fontSize: 13, fontWeight: 600, color: C.onSurfaceVar,
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  transition: "background 0.12s, color 0.12s",
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = C.surfaceSoft
                  e.currentTarget.style.color = C.onSurface
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = "transparent"
                  e.currentTarget.style.color = C.onSurfaceVar
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={!isReady}
                style={{
                  display: "flex", alignItems: "center", gap: 8,
                  padding: "11px 22px", borderRadius: 10, border: "none",
                  background: isReady ? C.primary : C.surfaceContHigh,
                  color: isReady ? "#fff" : C.outline,
                  fontSize: 13, fontWeight: 700,
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  cursor: isReady ? "pointer" : "not-allowed",
                  boxShadow: isReady ? "0 4px 14px rgba(0,97,44,0.25)" : "none",
                  transition: "all 0.15s",
                }}
                onMouseEnter={e => {
                  if (isReady) e.currentTarget.style.boxShadow = "0 6px 20px rgba(0,97,44,0.35)"
                }}
                onMouseLeave={e => {
                  if (isReady) e.currentTarget.style.boxShadow = "0 4px 14px rgba(0,97,44,0.25)"
                }}
              >
                <Icon name={isEdit ? "save" : "person_add"} size={16} color={isReady ? "#fff" : C.outline}/>
                {isEdit ? "Save changes" : "Create user"}
              </button>
            </div>
          </footer>
        </div>
      </div>

      <style>{`
        .material-symbols-outlined {
          font-family: 'Material Symbols Outlined';
          font-weight: normal; font-style: normal;
          line-height: 1; letter-spacing: normal;
          text-transform: none; display: inline-block;
          white-space: nowrap; word-wrap: normal;
          direction: ltr; -webkit-font-smoothing: antialiased;
        }
        @keyframes ocp-fade-in { from { opacity: 0 } to { opacity: 1 } }
        @keyframes ocp-modal-pop {
          from { opacity: 0; transform: translateY(12px) scale(0.97) }
          to   { opacity: 1; transform: translateY(0)    scale(1)    }
        }
      `}</style>
    </>
  )
}
