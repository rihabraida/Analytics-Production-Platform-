"use client"

// Wraps the app so useSession() and useQuery() work in any client component.

import { SessionProvider } from "next-auth/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useState } from "react"
import { ConfirmDialogProvider } from "@/components/ui/ConfirmDialog"

export function Providers({ children, session }: {
  children: React.ReactNode
  session: any
}) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
      },
    },
  }))

  return (
    <SessionProvider session={session}>
      <QueryClientProvider client={queryClient}>
        <ConfirmDialogProvider>
          {children}
        </ConfirmDialogProvider>
      </QueryClientProvider>
    </SessionProvider>
  )
}
