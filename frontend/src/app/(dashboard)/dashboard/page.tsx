// src/app/(dashboard)/dashboard/page.tsx

import { auth } from "@/lib/auth"

export default async function DashboardPage() {
  const session = await auth()
  const role    = session?.user?.roleName
  const name    = session?.user?.firstName

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>

      {/* Welcome banner */}
      <div style={{
        background: "#fff",
        border: "1px solid #e2e8f0",
        borderRadius: "10px",
        padding: "20px 24px",
        borderLeft: "4px solid #15803d",
      }}>
        <h1 style={{ fontSize: "20px", fontWeight: 700, color: "#0f172a", marginBottom: "4px" }}>
          Bonjour, {name} 👋
        </h1>
        <p style={{ fontSize: "13px", color: "#64748b" }}>
          {role === "admin"
            ? "Vous êtes connecté en tant qu'Administrateur. Vous avez accès complet à la plateforme."
            : "Vous êtes connecté en tant qu'Opérateur. Bonne journée de travail."}
        </p>
      </div>

      {/* Role indicator — useful during development */}
      <div style={{
        background: role === "admin" ? "#fffbeb" : "#f0fdf4",
        border: `1px solid ${role === "admin" ? "#fde68a" : "#bbf7d0"}`,
        borderRadius: "8px",
        padding: "12px 16px",
        fontSize: "12px",
        color: role === "admin" ? "#92400e" : "#15803d",
        display: "flex",
        alignItems: "center",
        gap: "8px",
      }}>
        <span style={{ fontWeight: 600 }}>Rôle actuel :</span>
        <span style={{
          padding: "2px 10px",
          borderRadius: "20px",
          background: role === "admin" ? "#fef3c7" : "#dcfce7",
          fontWeight: 700,
          fontSize: "11px",
        }}>
          {role === "admin" ? "Administrateur" : "Opérateur"}
        </span>
        {role === "admin" && (
          <a href="/admin" style={{ marginLeft: "auto", color: "#d97706", fontWeight: 600, textDecoration: "none", fontSize: "11px" }}>
            Accéder au panneau admin →
          </a>
        )}
      </div>

      {/* Placeholder KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px" }}>
        {[
          { label: "TRS / OEE",      value: "78.4%", color: "#15803d" },
          { label: "Production",     value: "1 240 t", color: "#2563eb" },
          { label: "Temps d'arrêt",  value: "3.2 h",  color: "#d97706" },
          { label: "Incidents",      value: "3",      color: "#dc2626" },
        ].map(kpi => (
          <div key={kpi.label} style={{
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderTop: `3px solid ${kpi.color}`,
            borderRadius: "10px",
            padding: "16px 18px",
          }}>
            <div style={{ fontSize: "10px", fontWeight: 600, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "8px" }}>
              {kpi.label}
            </div>
            <div style={{ fontSize: "26px", fontWeight: 700, color: kpi.color, fontFamily: "'IBM Plex Mono', monospace" }}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px", color: "#64748b", fontSize: "13px", textAlign: "center" }}>
        📊 Le contenu complet du dashboard sera ajouté ici.
      </div>
    </div>
  )
}