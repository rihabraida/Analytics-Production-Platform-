// src/app/(admin)/layout.tsx
//
// Layout for the ADMIN space.
// Only accessible by users with role === "admin".
// Middleware already blocks operators, but we double-check here as well.
//
// Both admin spaces share the same sidebar style but admin
// has extra navigation items (Users, Roles, Sites, Audit).

import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  if (!session?.user)             redirect("/login")
  if (session.user.roleName !== "admin") redirect("/dashboard")

  return (
    <div style={{
      display: "flex",
      minHeight: "100vh",
      background: "#f8fafc",
      fontFamily: "'Sora', system-ui, sans-serif",
    }}>
      {/*
        TODO: Replace with your actual Sidebar component.
        The Sidebar will show the full admin nav automatically
        because it reads role === "admin" from useSession().
      */}

      {/* Placeholder admin sidebar */}
      <aside style={{
        width: "228px",
        background: "#15803d",
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        padding: "16px 8px",
        color: "#fff",
      }}>
        <div style={{ padding: "8px 10px 16px", borderBottom: "1px solid rgba(255,255,255,0.1)", marginBottom: "8px" }}>
          <div style={{ fontWeight: 700, fontSize: "14px" }}>IndustrOps</div>
          <div style={{ fontSize: "10px", background: "#fef3c7", color: "#92400e", borderRadius: "4px", padding: "2px 8px", display: "inline-block", marginTop: "4px", fontWeight: 600 }}>
            Administrateur
          </div>
        </div>

        {/* Shared nav — same as operator dashboard */}
        <div style={{ fontSize: "9px", color: "rgba(255,255,255,0.38)", letterSpacing: "0.1em", textTransform: "uppercase", padding: "8px 8px 4px" }}>
          Vue générale
        </div>
        <a href="/dashboard" style={{ padding: "8px 10px", borderRadius: "7px", color: "rgba(255,255,255,0.65)", textDecoration: "none", fontSize: "12px" }}>
          Tableau de bord
        </a>
        <a href="/downtime" style={{ padding: "8px 10px", borderRadius: "7px", color: "rgba(255,255,255,0.65)", textDecoration: "none", fontSize: "12px" }}>
          Arrêts & Pannes
        </a>

        {/* Admin-only nav */}
        <div style={{ height: "1px", background: "rgba(255,255,255,0.1)", margin: "10px 0" }} />
        <div style={{ fontSize: "9px", color: "#fbbf24", letterSpacing: "0.1em", textTransform: "uppercase", padding: "0 8px 5px", fontWeight: 600 }}>
          Administration
        </div>
        <a href="/admin" style={{ padding: "8px 10px", borderRadius: "7px", color: "#fbbf24", textDecoration: "none", fontSize: "12px", background: "rgba(251,191,36,0.15)" }}>
          Vue d'ensemble
        </a>
        <a href="/admin/users" style={{ padding: "8px 10px", borderRadius: "7px", color: "rgba(251,191,36,0.75)", textDecoration: "none", fontSize: "12px" }}>
          Utilisateurs
        </a>
        <a href="/admin/roles" style={{ padding: "8px 10px", borderRadius: "7px", color: "rgba(251,191,36,0.75)", textDecoration: "none", fontSize: "12px" }}>
          Rôles & Accès
        </a>
        <a href="/admin/audit" style={{ padding: "8px 10px", borderRadius: "7px", color: "rgba(251,191,36,0.75)", textDecoration: "none", fontSize: "12px" }}>
          Journal d'audit
        </a>
      </aside>

      {/* Main area */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        {/* Topbar */}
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
            <div style={{ fontSize: "10px", color: "#94a3b8" }}>Administration</div>
            <div style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>Panneau Admin</div>
          </div>
          <div style={{ fontSize: "11px", padding: "5px 12px", borderRadius: "20px", background: "#fef3c7", color: "#92400e", fontWeight: 600, border: "1px solid #fde68a" }}>
            ⬤ &nbsp;{session.user.email}
          </div>
          <form action="/api/auth/signout" method="POST">
            <button style={{ padding: "5px 14px", borderRadius: "7px", border: "1px solid #e2e8f0", background: "#f1f5f9", color: "#334155", fontSize: "12px", cursor: "pointer" }}>
              Déconnexion
            </button>
          </form>
        </header>

        {/* Admin zone banner */}
        <div style={{
          background: "#fffbeb",
          borderBottom: "1px solid #fde68a",
          padding: "8px 24px",
          fontSize: "11px",
          color: "#92400e",
          fontWeight: 500,
          display: "flex",
          alignItems: "center",
          gap: "8px",
          flexShrink: 0,
        }}>
          <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor">
            <path d="M8 1L1 14h14zm0 4v4H7V5zm-.5 5.5h1v1h-1z"/>
          </svg>
          Zone Administration — Accès réservé aux administrateurs système
        </div>

        <main style={{ flex: 1, padding: "20px 24px", overflowY: "auto" }}>
          {children}
        </main>
      </div>
    </div>
  )
}