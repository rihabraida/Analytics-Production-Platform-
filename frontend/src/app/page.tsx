// src/app/page.tsx
// The root "/" route. Middleware already handles the redirect,
// but this is a fallback in case middleware misses it.

import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"

export default async function RootPage() {
  const session = await auth()

  if (!session) redirect("/login")

  if (session.user.roleName === "admin") {
    redirect("/admin")
  } else {
    redirect("/dashboard")
  }
}