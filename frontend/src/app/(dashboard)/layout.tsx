// src/app/(dashboard)/layout.tsx
//
// Shared layout for the DASHBOARD space.
// Both admin and operator land here after login.
// The sidebar reads the role and shows different nav items for each.
//
// Admin can also reach this from /admin via a "View Dashboard" link.

import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  // Not logged in → go to login
  if (!session?.user) redirect("/login")

  // Both admin and operator are allowed here
  // No role check needed — middleware already blocked non-logged-in users

  return (
    <div style={{
      display: "flex",
      minHeight: "100vh",
      background: "#f8fafc",
      fontFamily: "'Sora', system-ui, sans-serif",
    }}>
      {/*
        TODO: Replace these placeholders with your actual Sidebar and Topbar components.
        They will read the role from useSession() and show the correct nav.

        Example:
        import { Sidebar } from "@/components/layout/Sidebar"
        import { Topbar }  from "@/components/layout/Topbar"
        <Sidebar />
      */}

      {/* Placeholder sidebar */}
      <aside style={{
        width: "228px",
        background: "#15803d",
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        padding: "16px 8px",
        gap: "4px",
        color: "#fff",
      }}>
        <div style={{ padding: "8px 10px 16px", borderBottom: "1px solid rgba(255,255,255,0.1)", marginBottom: "8px" }}>
          <div style={{ fontWeight: 700, fontSize: "14px" }}>IndustrOps</div>
          <div style={{ fontSize: "10px", opacity: 0.5, marginTop: "2px" }}>
            {session.user.roleName === "admin" ? "Administrateur" : "Opérateur"}
          </div>
        </div>
        <a href="/dashboard" style={{ padding: "8px 10px", borderRadius: "7px", color: "rgba(255,255,255,0.8)", textDecoration: "none", fontSize: "12px", background: "rgba(255,255,255,0.15)" }}>
          Tableau de bord
        </a>
        <a href="/downtime" style={{ padding: "8px 10px", borderRadius: "7px", color: "rgba(255,255,255,0.65)", textDecoration: "none", fontSize: "12px" }}>
          Arrêts & Pannes
        </a>
        <a href="/shifts" style={{ padding: "8px 10px", borderRadius: "7px", color: "rgba(255,255,255,0.65)", textDecoration: "none", fontSize: "12px" }}>
          Postes de travail
        </a>
        {/* Admin-only link back to admin panel */}
        {session.user.roleName === "admin" && (
          <>
            <div style={{ height: "1px", background: "rgba(255,255,255,0.1)", margin: "8px 0" }} />
            <a href="/admin" style={{ padding: "8px 10px", borderRadius: "7px", color: "#fbbf24", textDecoration: "none", fontSize: "12px", background: "rgba(251,191,36,0.12)" }}>
              ← Panneau admin
            </a>
          </>
        )}
      </aside>

      {/* Main content area */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        {/* Placeholder topbar */}
        <header style={{
          height: "52px",
          background: "#fff",
          borderBottom: "1px solid #e2e8f0",
          display: "flex",
          alignItems: "center",
          padding: "0 24px",
          gap: "12px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "10px", color: "#94a3b8" }}>Flotation · Zone A</div>
            <div style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>Tableau de Bord</div>
          </div>
          <div style={{ fontSize: "11px", padding: "5px 12px", borderRadius: "20px", background: "#dcfce7", color: "#15803d", fontWeight: 600 }}>
            ⬤ &nbsp;{session.user.email}
          </div>
          <form action="/api/auth/signout" method="POST">
            <button style={{ padding: "5px 14px", borderRadius: "7px", border: "1px solid #e2e8f0", background: "#f1f5f9", color: "#334155", fontSize: "12px", cursor: "pointer" }}>
              Déconnexion
            </button>
          </form>
        </header>

        <main style={{ flex: 1, padding: "20px 24px", overflowY: "auto" }}>
          {children}
        </main>
      </div>
    </div>
  )
}