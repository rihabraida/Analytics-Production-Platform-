

import { Providers } from "@/components/providers/SessionProvider"
import { auth } from "@/lib/auth"
import { redirect } from "next/dist/client/components/navigation"

export default async function LoginLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  if (session) {
    // If the user is already authenticated, redirect to the dashboard
    // This is a fallback in case middleware misses it
    if (session.user.roleName === "admin") {
      redirect("/admin")
    } else {
      redirect("/dashboard")
    }
  }

  return (
    <html lang="fr">
      <body>
        <Providers session={session}>
          {children}
        </Providers>
      </body>         
    </html>
  )
}   