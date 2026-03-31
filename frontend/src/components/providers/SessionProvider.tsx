"use client"

// Wraps the app so useSession() works in any client component.
// We put this in a separate file because layout.tsx is a server
// component and can't directly use "use client" directives.

import { SessionProvider } from "next-auth/react"

export function Providers({ children, session }: {
  children: React.ReactNode
  session: any
}) {
  return (
    <SessionProvider session={session}>
      {children}
    </SessionProvider>
  )
}