import KpiCard from "@/components/ui/KpiCard"
import { User }  from "@/components/user-management/types"

export default function StatsCards({ users }: { users: User[] }) {
  const active = users.filter(u => u.status === "ACTIVE").length

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 20, marginBottom: 28 }}>
      <KpiCard label="Total Users"       value={users.length.toLocaleString()} sub="+4.2%"    subColor="#00612c"  icon="group"           />
      <KpiCard label="Active Operators"  value={String(active)}                sub="Live Now" subColor="#3f493f"  icon="precision_manufacturing" />
      <KpiCard label="Platform Licenses" value="1,500"                         sub="Enterprise" subColor="#3f493f" icon="verified_user"  />
      <KpiCard label="Unassigned Roles"  value="12"                            sub="Pending"  subColor="rgba(186,26,26,0.6)" icon="assignment_late" valueColor="#ba1a1a" />
    </div>
  )
}