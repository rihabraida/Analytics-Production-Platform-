"use client"

import { useEffect, useRef, useState, createContext, useContext, useCallback } from "react"

type Tone = "neutral" | "danger" | "warning"

interface ConfirmOptions {
  title?:        string
  message:       string
  confirmLabel?: string
  cancelLabel?:  string
  tone?:         Tone
}

interface ConfirmCtx {
  confirm: (opts: ConfirmOptions) => Promise<boolean>
  alert:   (opts: Omit<ConfirmOptions, "cancelLabel">) => Promise<void>
}

const Ctx = createContext<ConfirmCtx | null>(null)

const C = {
  surface:      "#ffffff",
  onSurface:    "#1b1c1c",
  onSurfaceVar: "#3f493f",
  outline:      "#6f7a6e",
  outlineVar:   "#becabc",
  primary:      "#00612c",
  primarySoft:  "rgba(0,97,44,0.08)",
  danger:       "#ba1a1a",
  dangerSoft:   "rgba(186,26,26,0.08)",
  warning:      "#a36b00",
  warningSoft:  "rgba(163,107,0,0.10)",
}

interface State extends ConfirmOptions {
  open:        boolean
  isAlert:     boolean
  resolve:     (v: boolean) => void
}

export function ConfirmDialogProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State | null>(null)
  const overlayRef = useRef<HTMLDivElement>(null)

  const close = useCallback((value: boolean) => {
    setState(s => {
      if (s) s.resolve(value)
      return null
    })
  }, [])

  useEffect(() => {
    if (!state?.open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(false)
      if (e.key === "Enter")  close(true)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [state?.open, close])

  const confirm = useCallback((opts: ConfirmOptions) =>
    new Promise<boolean>(resolve => {
      setState({ ...opts, isAlert: false, open: true, resolve })
    }),
  [])

  const alert = useCallback((opts: Omit<ConfirmOptions, "cancelLabel">) =>
    new Promise<void>(resolve => {
      setState({ ...opts, isAlert: true, open: true, resolve: () => resolve() })
    }),
  [])

  const tone = (state?.tone ?? "neutral") as Tone
  const accent = tone === "danger" ? C.danger : tone === "warning" ? C.warning : C.primary
  const accentSoft = tone === "danger" ? C.dangerSoft : tone === "warning" ? C.warningSoft : C.primarySoft
  const icon = tone === "danger" ? "delete_forever" : tone === "warning" ? "warning" : "info"

  return (
    <Ctx.Provider value={{ confirm, alert }}>
      {children}
      {state?.open && (
        <div
          ref={overlayRef}
          onClick={e => { if (e.target === overlayRef.current) close(false) }}
          style={{
            position: "fixed", inset: 0, zIndex: 200,
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: 16,
            background: "rgba(15,30,20,0.32)",
            backdropFilter: "blur(6px)",
            animation: "ocp-fade-in 0.12s ease-out",
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            style={{
              width: "min(440px, 100%)",
              background: C.surface,
              borderRadius: 18,
              boxShadow: "0 24px 48px rgba(15,30,20,0.22), 0 2px 8px rgba(15,30,20,0.08)",
              border: `1px solid ${C.outlineVar}33`,
              overflow: "hidden",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              animation: "ocp-pop-in 0.14s cubic-bezier(0.4,0,0.2,1)",
            }}
          >
            <div style={{
              padding: "22px 22px 0",
              display: "flex", gap: 14, alignItems: "flex-start",
            }}>
              <div style={{
                width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                background: accentSoft,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: 24, color: accent }}>
                  {icon}
                </span>
              </div>
              <div style={{ flex: 1, minWidth: 0, paddingTop: 2 }}>
                {state.title && (
                  <h3 style={{
                    margin: 0, fontSize: 16, fontWeight: 700,
                    color: C.onSurface, letterSpacing: "-0.01em",
                  }}>
                    {state.title}
                  </h3>
                )}
                <p style={{
                  margin: state.title ? "6px 0 0" : 0,
                  fontSize: 13.5, lineHeight: 1.55,
                  color: C.onSurfaceVar,
                }}>
                  {state.message}
                </p>
              </div>
            </div>

            <div style={{
              padding: "22px 22px 22px",
              display: "flex", justifyContent: "flex-end", gap: 10,
              marginTop: 18,
            }}>
              {!state.isAlert && (
                <button
                  onClick={() => close(false)}
                  style={{
                    padding: "10px 18px", borderRadius: 10, border: "none",
                    background: "transparent", cursor: "pointer",
                    fontSize: 13, fontWeight: 600, color: C.onSurfaceVar,
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                    transition: "background 0.12s, color 0.12s",
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = "#f3f4f1"
                    e.currentTarget.style.color = C.onSurface
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = "transparent"
                    e.currentTarget.style.color = C.onSurfaceVar
                  }}
                >
                  {state.cancelLabel ?? "Cancel"}
                </button>
              )}
              <button
                onClick={() => close(true)}
                autoFocus
                style={{
                  padding: "10px 20px", borderRadius: 10, border: "none",
                  background: accent, color: "#fff",
                  cursor: "pointer", fontSize: 13, fontWeight: 700,
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  boxShadow: `0 4px 14px ${accent}33`,
                  transition: "transform 0.08s, box-shadow 0.15s",
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.boxShadow = `0 6px 18px ${accent}55`
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.boxShadow = `0 4px 14px ${accent}33`
                }}
                onMouseDown={e => { e.currentTarget.style.transform = "scale(0.98)" }}
                onMouseUp={e => { e.currentTarget.style.transform = "scale(1)" }}
              >
                {state.confirmLabel ?? (state.isAlert ? "OK" : "Confirm")}
              </button>
            </div>
          </div>

          <style>{`
            @keyframes ocp-fade-in { from { opacity: 0 } to { opacity: 1 } }
            @keyframes ocp-pop-in {
              from { opacity: 0; transform: translateY(8px) scale(0.97) }
              to   { opacity: 1; transform: translateY(0)   scale(1)    }
            }
          `}</style>
        </div>
      )}
    </Ctx.Provider>
  )
}

export function useConfirm() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error("useConfirm must be used inside <ConfirmDialogProvider>")
  return ctx
}
