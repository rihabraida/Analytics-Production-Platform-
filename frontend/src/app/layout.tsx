// src/app/layout.tsx
// Root layout — wraps every page in the app.
// Passes the server-side session to SessionProvider so
// useSession() works instantly in client components without a loading flash.

import type { Metadata } from "next"
import { auth } from "@/lib/auth"
import { Providers } from "@/components/providers/SessionProvider"

export const metadata: Metadata = {
  title: "OCP IndustrOps",
  description: "Plateforme de gestion industrielle OCP",
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Read the session on the server once — passed down to the client
  const session = await auth()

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