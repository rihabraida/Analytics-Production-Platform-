// src/app/(admin)/admin/page.tsx

import { auth } from "@/lib/auth"

export default async function AdminPage() {
  const session = await auth()

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div>
        <h1 style={{ fontSize: "20px", fontWeight: 700, color: "#0f172a", letterSpacing: "-0.02em" }}>
          Panneau d'administration
        </h1>
        <p style={{ fontSize: "13px", color: "#64748b", marginTop: "3px" }}>
          Bonjour, {session?.user?.email} — Gestion des accès, utilisateurs et configuration.
        </p>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px" }}>
        {[
          { label: "Utilisateurs actifs", value: "24", color: "#15803d" },
          { label: "Rôles",              value: "2",  color: "#7c3aed" },
          { label: "Sites",              value: "3",  color: "#2563eb" },
          { label: "Actions audit (7j)", value: "142",color: "#d97706" },
        ].map(s => (
          <div key={s.label} style={{
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderTop: `3px solid ${s.color}`,
            borderRadius: "10px",
            padding: "16px 18px",
          }}>
            <div style={{ fontSize: "10px", fontWeight: 600, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "8px" }}>
              {s.label}
            </div>
            <div style={{ fontSize: "28px", fontWeight: 700, color: s.color, fontFamily: "'IBM Plex Mono', monospace" }}>
              {s.value}
            </div>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "10px", overflow: "hidden" }}>
        <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0", fontSize: "12px", fontWeight: 700, color: "#0f172a", background: "#fdfdfd" }}>
          Actions rapides
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1px", background: "#e2e8f0" }}>
          {[
            { label: "Ajouter utilisateur", href: "/admin/users", icon: "👤", color: "#15803d" },
            { label: "Gérer les rôles",     href: "/admin/roles", icon: "🔑", color: "#7c3aed" },
            { label: "Journal d'audit",     href: "/admin/audit", icon: "📋", color: "#d97706" },
            { label: "Voir le dashboard",   href: "/dashboard",   icon: "📊", color: "#2563eb" },
          ].map(a => (
            <a key={a.label} href={a.href} style={{
              background: "#fff",
              padding: "20px 16px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "8px",
              textDecoration: "none",
              transition: "background 0.12s",
            }}
          //  onMouseEnter={e => ((e.target as HTMLElement).closest('a')!.style.background = "#f8fafc")}
            // onMouseLeave={e => ((e.target as HTMLElement).closest('a')!.style.background = "#fff")}
            >
              <span style={{ fontSize: "24px" }}>{a.icon}</span>
              <span style={{ fontSize: "12px", fontWeight: 500, color: a.color, textAlign: "center" }}>{a.label}</span>
            </a>
          ))}
        </div>
      </div>

      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px", color: "#64748b", fontSize: "13px", textAlign: "center" }}>
        🛠 Les modules admin (utilisateurs, rôles, audit) seront ajoutés ici.
      </div>
    </div>
  )
}