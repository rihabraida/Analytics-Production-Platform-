"use client"

import type { ReactNode } from "react"

// A4 landscape: 297mm × 210mm. Frame fills the whole printable area; the
// puppeteer call uses preferCSSPageSize so the @page rule (set in the
// print page) is the single source of truth for page geometry. Internal
// padding handles the document margins.
export const PAGE_W = 1060
export const PAGE_H = 720

interface Props {
  title?:    string
  date?:     string
  children:  ReactNode
}

/**
 * Reusable report page. Renders:
 * - Top-left brand bar (OCP · SBU Mining + the optional title)
 * - Body slot (children)
 * - Decorative organic shapes (light-green blobs) in the background
 * - Footer badges ("Future is Mine" / "Integrated Exploratory Mines")
 */
export default function Frame({ title, date, children }: Props) {
  return (
    <section className="report-page" style={{
      width: "297mm",
      height: "210mm",
      background: "#ffffff",
      color: "#191c1a",
      fontFamily: "'Plus Jakarta Sans', sans-serif",
      position: "relative",
      overflow: "hidden",
      breakAfter: "page",
      pageBreakAfter: "always",
      margin: "0 auto",
      boxShadow: "0 4px 24px rgba(0,0,0,0.06)",
      display: "flex", flexDirection: "column",
    }}>
      {/* Decorative organic shapes — pure visual, no content */}
      <DecorBlobs/>

      {/* Top bar */}
      <header style={{
        position: "relative", zIndex: 2,
        padding: "8mm 12mm 0",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        gap: 12, flexShrink: 0,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <OcpLogo/>
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.1 }}>
            <span style={{
              fontSize: 9, fontWeight: 700, letterSpacing: "0.06em",
              color: "#00612c", textTransform: "uppercase",
            }}>
              SBU Mining
            </span>
            {title && (
              <span style={{
                fontSize: 15, fontWeight: 800, color: "#0f172a",
                letterSpacing: "-0.01em", marginTop: 2,
              }}>
                {title}
              </span>
            )}
          </div>
        </div>
        {date && (
          <div style={{
            fontSize: 14, fontWeight: 700, color: "#0f172a",
            letterSpacing: "-0.01em",
          }}>
            {date}
          </div>
        )}
      </header>

      {/* Body */}
      <main style={{
        position: "relative", zIndex: 2,
        flex: 1, minHeight: 0,
        padding: "6mm 12mm 0",
        display: "flex", flexDirection: "column",
      }}>
        {children}
      </main>

      {/* Footer badges */}
      <footer style={{
        position: "relative", zIndex: 2,
        padding: "0 12mm 5mm",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        flexShrink: 0,
      }}>
        <FutureBadge/>
        <ExploratoryBadge/>
      </footer>
    </section>
  )
}

/** Green banner used as a section title. */
export function SectionBanner({ children }: { children: ReactNode }) {
  return (
    <div style={{
      background: "linear-gradient(180deg, #b6e1c4 0%, #92d1a8 100%)",
      border: "1px solid rgba(0,97,44,0.18)",
      borderRadius: 8,
      padding: "9px 16px",
      marginBottom: 14,
      textAlign: "center",
      boxShadow: "0 1px 0 rgba(255,255,255,0.5) inset",
    }}>
      <span style={{
        fontSize: 16, fontWeight: 800,
        color: "#0d2e6e",
        letterSpacing: "-0.01em",
      }}>
        {children}
      </span>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// Decorative SVG bits — kept inline so puppeteer never needs external files.
// ─────────────────────────────────────────────────────────────────────────

function DecorBlobs() {
  return (
    <svg
      viewBox="0 0 1500 1000"
      preserveAspectRatio="xMidYMid slice"
      style={{
        position: "absolute", inset: 0,
        width: "100%", height: "100%",
        zIndex: 0, pointerEvents: "none",
      }}
    >
      <defs>
        <linearGradient id="blob-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%"   stopColor="#d8edd5" stopOpacity="0.85"/>
          <stop offset="100%" stopColor="#bbe0b9" stopOpacity="0.35"/>
        </linearGradient>
        <linearGradient id="blob-b" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%"   stopColor="#cfe9d2" stopOpacity="0.75"/>
          <stop offset="100%" stopColor="#a8d3a8" stopOpacity="0.30"/>
        </linearGradient>
      </defs>
      <path
        d="M -200 -50 C 120 -90, 380 90, 360 320 C 340 540, 90 620, -100 540 C -260 470, -300 240, -260 100 Z"
        fill="url(#blob-a)"
      />
      <path
        d="M 1700 1050 C 1380 1090, 1120 910, 1140 680 C 1160 460, 1410 380, 1600 460 C 1760 530, 1800 760, 1760 900 Z"
        fill="url(#blob-b)"
      />
      <circle cx="750" cy="500" r="380" fill="#e8f3e3" opacity="0.30"/>
    </svg>
  )
}

function OcpLogo() {
  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src="/ocp/ocp-logo.svg"
      alt="OCP"
      style={{ height: 30, width: "auto", display: "block" }}
    />
  )
}

function FutureBadge() {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 4,
      padding: "4px 10px",
      background: "#2dd4a0",
      borderRadius: 4,
      color: "#0f3a26",
      fontSize: 11, fontWeight: 800,
      letterSpacing: "0.02em",
      lineHeight: 1.15,
    }}>
      <span style={{ fontStyle: "italic" }}>Future</span>
      <span>is Mine</span>
    </div>
  )
}

function ExploratoryBadge() {
  return (
    <div style={{
      padding: "4px 8px",
      background: "#c2efce",
      borderRadius: 3,
      color: "#0f3a26",
      fontSize: 8, fontWeight: 900,
      letterSpacing: "0.05em",
      textTransform: "uppercase",
      lineHeight: 1.2, textAlign: "center",
    }}>
      Integrated<br/>Exploratory<br/>Mines
    </div>
  )
}
