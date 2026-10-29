import { redirect }         from "next/navigation"
import { auth }      from "@/lib/auth"
import Sidebar               from "@/components/layout/Sidebar"

// This is the ONE shared layout for every page all roles can reach:
//   /dashboard, /user-management, /analytics, /assets, /logbook, /settings
//
// The Sidebar filters its tabs by role — admins see User Management,
// operators and viewers do not. Page-level guards handle the rest.

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  if (!session) redirect("/login")

  // Support both `role` and `roleName` depending on your NextAuth config
  const role =
    (session.user as { roleName?: string }).roleName ??
    (session.user as { role?: string }).role ??
    "VIEWER"

  const userName = session.user?.firstName ?? "User"

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#f7f7f5" }}>
      <Sidebar
        role={role.toUpperCase() as "ADMIN" | "MANAGER" | "OPERATOR" | "VIEWER"}
        userName={userName}
        userSite="Main Office"
      />
      <main style={{
        flex: 1, overflow: "auto", minWidth: 0,
        marginLeft: "var(--sidebar-width, 240px)",
        transition: "margin-left 0.22s cubic-bezier(0.4, 0, 0.2, 1)",
      }}>
        {children}
      </main>
    </div>
  )
}